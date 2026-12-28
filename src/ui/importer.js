// Bringing files into the studio: character cards (PNG, CHARX, JSON) and Creative Studio projects or bundles.
// Every way in (Import card…, the tree's + menu, the folder menu, Ctrl+K, Open file…, dropping a file) ends up here.
import { fileBytes } from './kit.js';
import { isolateCreative } from '../core/creative-backup.js';
import { saveMedia } from '../st/media.js';
import { importCardFile } from '../core/cardio.js';
import { detectImportKind, isStudioProjectFile } from '../core/bundle.js';
import { newCharacter, upsertArtifact, removeArtifact, findArtifact, isUntouchedBlank, migrateProject, ownedAdjustmentChats, logHistory } from '../core/project.js';
import { uid, utf8Decode } from '../core/bytes.js';
import { unzipSync, strFromU8 } from '../../vendor/fflate.mjs';
import {openingEntries} from '../core/opening-illustrations.js';
import {hydrateOpeningMedia} from '../st/opening-assets.js';

/** What the card picker offers. */
export const CARD_FILES = '.png,.json,.charx';

/**
 * What the studio does with a drag over it. It always keeps the drag from SillyTavern, whose page-wide handler imports
 * whatever is dropped there (files and links) into its own character list. Files are the studio's to import; text
 * dragged into a field is left to the browser; anything else is swallowed, so the page never navigates away.
 * @returns {{ stop: boolean, prevent: boolean, accept: boolean }} stopPropagation, preventDefault, import + overlay
 */
export function dragDecision({ files, editable }) {
    return { stop: true, prevent: files || !editable, accept: files };
}

/**
 * Ask the studio to pick a card file and import it. The app listens and opens the file dialog while the click is
 * still being handled, so browsers allow it.
 * @param {{ replaceId?: string }} [detail] an untouched blank character the import takes the place of
 */
export function openCardImport(detail = {}) {
    globalThis.dispatchEvent(new CustomEvent('cs-import-card', { detail }));
}

/**
 * Import one card as a new character with its picture and CHARX files, as one undo step: Ctrl+Z takes the
 * character and its pictures out together.
 * @returns {Promise<object|null>} the new character, or null (a toast says why)
 */
export async function importCard(store, env, bytes, fileName, { replaceId } = {}) {
    const projectId=store.get().id;
    const guard=()=>{if(store.get().id!==projectId)throw new Error('The project changed while importing this card.')};
    let imported;
    try {
        imported = importCardFile(bytes, fileName);
    } catch (e) {
        env.toast(`Couldn't import ${fileName}: ${e.message}`, 'error', 8000);
        return null;
    }
    const art = newCharacter(imported.card.data.name, imported.card, {
        topLevelExtras: imported.topLevelExtras,
        origin: { kind: 'import', file: fileName, format: imported.format, report: imported.report, diagnostics: imported.diagnostics, at: new Date().toISOString() },
    });
    const adds = [];
    try {
        if (imported.image) {
            const pic = await saveMedia(env, store.get(), imported.image, { name: `${art.card.data.name} avatar`, role: 'avatar' });
            adds.push(pic.apply);
            art.avatarMediaId = pic.media.id;
            art.links.media = [pic.media.id];
        }
        const extraFiles = Object.entries(imported.assetFiles ?? {});
        const openingPaths=new Set(Object.values(openingEntries(art.card)).map(e=>e.assetPath).filter(Boolean));
        if (extraFiles.length) art.assetFiles = {};
        for (const [path, data] of extraFiles) {
            guard();if(openingPaths.has(path))continue;
            const file = await saveMedia(env, store.get(), data, { name: path, role: 'charx-asset', mime: 'application/octet-stream' });
            adds.push(file.apply);
            art.assetFiles[path] = file.media.id;
        }
        const restored=await hydrateOpeningMedia(art,imported,env,store.get(),{guard});
        adds.push(...restored.saves.map(saved=>saved.apply));
        art.origin.diagnostics.push(...restored.notes);guard();
    } catch (e) {
        env.toast(`Couldn't save the pictures in ${fileName}: ${e.message}`, 'error', 8000);
        return null;
    }
    store.update(p => {
        let next = adds.reduce((acc, apply) => apply(acc), p);
        next = upsertArtifact(next, 'characters', art, { action: 'create', actor: 'import', summary: `Imported ${fileName} (${imported.format})` });
        const blank = replaceId ? findArtifact(next, 'characters', replaceId) : null;
        return blank && isUntouchedBlank(blank, next) ? removeArtifact(next, 'characters', replaceId) : next;
    }, `import ${art.card.data.name || fileName}`, { merge: false });
    env.toast(`Imported ${art.card.data.name || fileName}. Ctrl+Z takes it back out.`, 'ok', 5000);
    return art;
}

// Capture intent before file reading, host lookup, or a destination load can be overtaken.
export function beginOpen(store, env, guard = () => {}) {
    env.cancelOpen?.();
    let id = store.get().id;
    const cancel = () => { env.cancelOpen = null; env.cancelDecision?.(); };
    env.cancelOpen = cancel;
    const current = () => env.cancelOpen === cancel && store.get().id === id;
    async function replace(next) {
        if (!current() || next.id === id) return false;
        guard();
        while (current()) {
            const edit = env.generation();
            const saved = await env.saveNow();
            if (!current() || edit !== env.generation()) return false;
            guard();
            if (saved.where !== 'server') {
                const local = saved.where === 'browser' && await env.storage.canRecover(id, saved.revision);
                if (!current() || edit !== env.generation()) return false;
                const choice = await env.decideSave({ name: store.get().name, saved, local });
                if (!current() || edit !== env.generation()) return false;
                guard();
                if (choice === 'retry') continue;
                if (choice !== 'discard' && !(local && choice === 'local')) return false;
            }
            if (env.leaveCreative?.() === false) return false;
            id = next.id;
            store.reset(next);
            await env.saveNow();
            return current();
        }
        return false;
    }
    return { current, replace };
}

/** Restore a full backup, separate from ordinary card import. */
export async function openProjectBytes(store, env, bytes, fileName, request = beginOpen(store, env)) {
    try {
        let json;
        if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
            const z = unzipSync(bytes, { filter: f => f.name === 'project.studio.json' });
            if (!z['project.studio.json']) throw new Error('This zip is not a Creative Studio bundle (no project.studio.json)');
            json = JSON.parse(strFromU8(z['project.studio.json']));
        } else json = JSON.parse(utf8Decode(bytes));
        if (!isStudioProjectFile(json)) throw new Error('Not a Creative Studio project');
        const p = migrateProject(json);
        const existing = (await env.storage.listProjects()).some(x => x.id === p.id) || store.get().id === p.id;
        const copy = existing || !/^[a-zA-Z0-9_-]+$/.test(p.id);
        const id = copy ? `prj_${uid()}` : p.id;
        const chats = ownedAdjustmentChats(p, id);
        const dropped=isolateCreative(p,id);
        const ignored = Object.keys(p.adjustmentChats ?? {}).length - Object.keys(chats).length;
        p.adjustmentChats = chats;
        if (copy) { p.id = id; p.name = `${p.name} (imported)`; }
        delete p.revision;
        delete p._loadedFrom;
        const opened = await request.replace(logHistory(p, { actor: 'import', action: 'import-project', summary: `Imported project from ${fileName}` }));
        if (!opened) return false;
        if(dropped)env.toast(`Ignored ${dropped} invalid Creative Library review(s).`,'error');
        if (ignored) env.toast(`Ignored ${ignored} invalid editing conversation(s).`, 'error');
        else if (env.saveState().where === 'server') env.toast(`Opened “${p.name}”`, 'ok');
        return true;
    } catch (e) {
        env.toast(`Couldn't open ${fileName}: ${e.message}`, 'error', 7000);
        return false;
    }
}

/**
 * Bring in whatever file this is: a card becomes a character in the open project, a project or bundle opens,
 * anything else gets a toast that says what the studio can open.
 * @returns {Promise<{ kind: string, character?: object|null }>}
 */
export async function importAnyFile(store, env, file, { replaceId, request = beginOpen(store, env) } = {}) {
    let bytes;
    let kind;
    try {
        bytes = await fileBytes(file);
        if (!request.current()) return { kind: 'cancelled' };
        kind = detectImportKind(bytes, file.name);
    } catch (e) {
        env.toast(`Couldn't open ${file.name}: ${e.message}`, 'error', 8000);
        return { kind: 'error' };
    }
    if (kind === 'card') return { kind, character: await importCard(store, env, bytes, file.name, { replaceId }) };
    if (kind === 'project') {
        return { kind: await openProjectBytes(store, env, bytes, file.name, request) ? kind : 'cancelled' };
    }
    env.toast(kind === 'image'
        ? `${file.name} is a picture with no character card inside. To make it an avatar, open a character's Pictures tab.`
        : `Creative Studio can't open ${file.name}. It takes character cards (PNG, CHARX or JSON) and Creative Studio projects.`, 'error', 8000);
    return { kind };
}
