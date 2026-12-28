import { exportStCharacterPng, getStWorld, listStWorlds, stSpriteFolder, listStSprites, importIntoSt, getStCharacter } from './live.js';
import { importCardFile } from '../core/cardio.js';
import { newCharacter, upsertArtifact, stWorldName, linkedStAvatar, assertStTarget, setStAvatar, logHistory } from '../core/project.js';
import { normalizeWorld } from '../core/lorebook.js';
import { pickSprites } from '../core/sprites.js';
import { uid } from '../core/bytes.js';
import { saveMedia } from './media.js';
import {hydrateOpeningMedia} from './opening-assets.js';

const pulls = new WeakMap();

/** The project character that stands for a SillyTavern character (pulled from it, or created in it). */
export function characterFromSt(project, avatar) {
    return avatar ? project.characters.find(c => linkedStAvatar(c) === avatar) ?? null : null;
}

/** Use ST's returned filename, not the draft name (duplicate names are common). */
export async function createLinkedStCharacter(store, projectId, ch, bytes, fileName) {
    assertStTarget(store.get(), projectId, ch, '');
    const avatar = await importIntoSt(bytes, 'png', fileName);
    try {
        store.update(p => logHistory(setStAvatar(p, projectId, ch, avatar), {
            actor: 'st', action: 'create-live', target: { type: 'characters', id: ch.id }, summary: `Created ${avatar} in SillyTavern`,
        }), 'create in ST', { merge: false });
        return { avatar, stored: await getStCharacter(avatar) };
    } catch (e) {
        throw new Error(`Created ${avatar} in SillyTavern. Check the link and card before retrying. ${e.message}`);
    }
}

/**
 * Copy a SillyTavern character into the project together with its lorebook and sprites (one undo step).
 * A character already in the project is returned as it is, never duplicated.
 * @returns {Promise<{ character: object, existing?: boolean, lorebook: string, sprites: number, notes: string[] }>}
 */
export function pullStCharacter(store, env, avatar, options = {}) {
    const project = store.get();
    const have = characterFromSt(project, avatar);
    if (have) {
        assertStTarget(project, project.id, have);
        return Promise.resolve({ character: have, existing: true, lorebook: '', sprites: 0, notes: [] });
    }
    let pending = pulls.get(store);
    if (!pending) pulls.set(store, pending = new Map());
    const key = `${project.id}/${avatar}`;
    const guard = options.guard ?? (() => true);
    if (pending.has(key)) {
        const entry = pending.get(key);
        entry.guards.push(guard);
        return entry.promise;
    }
    const entry = { guards: [guard], promise: null };
    const assertWanted = () => {
        if (!entry.guards.some(check => { try { return check() !== false; } catch { return false; } })) {
            throw new Error('This character-opening request expired or was cancelled. No character was attached.');
        }
    };
    const promise = pullCharacterIntoProject(store, env, avatar, project, { ...options, assertWanted }).finally(() => pending.delete(key));
    entry.promise = promise;
    pending.set(key, entry);
    return promise;
}

async function pullCharacterIntoProject(store, env, avatar, project, { onStep = () => {}, assertWanted = () => {} } = {}) {
    const assertProject = () => {
        assertWanted();
        if (store.get().id !== project.id) throw new Error('The project changed while importing the character. Nothing was attached to the new project.');
    };
    assertProject();
    const notes = [];
    onStep('Reading the card…');
    const png = await exportStCharacterPng(avatar);
    assertProject();
    const imported = importCardFile(png, avatar);
    const name = imported.card.data.name;
    const at = new Date().toISOString();
    const art = newCharacter(name, imported.card, {
        topLevelExtras: imported.topLevelExtras,
        origin: { kind: 'st', avatar, format: imported.format, diagnostics: imported.diagnostics, at },
    });
    const media = [];
    const pic = await saveMedia(env, project, png, { name: `${name} avatar`, role: 'avatar' });
    assertProject();
    media.push(pic);
    art.avatarMediaId = pic.media.id;
    art.links.media = [pic.media.id];
    const restoredOpenings=await hydrateOpeningMedia(art,imported,env,project,{guard:assertProject});
    media.push(...restoredOpenings.saves);notes.push(...restoredOpenings.notes);

    // Its lorebook: SillyTavern links a character to a World Info book by name.
    let lorebook = null;
    const worldName = String(imported.card.data.extensions?.world ?? '');
    if (worldName) {
        onStep(`Reading its lorebook “${worldName}”…`);
        const inProject = store.get().lorebooks.find(lb => stWorldName(lb) === worldName);
        if (inProject) art.links.lorebooks = [inProject.id];
        else {
            try {
                if (!(await listStWorlds()).includes(worldName)) throw new Error('it is not in SillyTavern any more');
                const { world } = normalizeWorld(await getStWorld(worldName));
                lorebook = { id: uid('lb'), name: worldName, data: world, origin: { kind: 'st', name: worldName, at } };
                art.links.lorebooks = [lorebook.id];
            } catch (e) {
                notes.push(`Its lorebook “${worldName}” could not be read: ${e.message}.`);
            }
        }
    }

    // Its expression sprites (Character Expressions folder, override respected).
    try {
        const found = Object.entries(pickSprites(await listStSprites(stSpriteFolder(avatar, name))));
        if (found.length) art.sprites = {};
        for (const [i, [label, path]] of found.entries()) {
            onStep(`Copying expression sprites… ${i + 1} of ${found.length}`);
            const res = await fetch(path);
            if (!res.ok) continue;
            const m = await saveMedia(env, project, new Uint8Array(await res.arrayBuffer()), { name: `${name} — ${label}`, role: 'sprite' });
            m.media.label = label;
            media.push(m);
            art.sprites[label] = m.media.id;
        }
    } catch (e) {
        notes.push(`Its sprites could not be read: ${e.message}.`);
    }

    assertProject();
    const addedMeanwhile = characterFromSt(store.get(), avatar);
    if (addedMeanwhile) return { character: addedMeanwhile, existing: true, lorebook: '', sprites: 0, notes: [] };
    store.update(p => {
        let n = media.reduce((acc, m) => m.apply(acc), p);
        if (lorebook) n = upsertArtifact(n, 'lorebooks', lorebook, { action: 'create', actor: 'import', summary: `Pulled lorebook ${worldName} from SillyTavern` });
        return upsertArtifact(n, 'characters', art, { action: 'create', actor: 'import', summary: `Pulled ${name} from SillyTavern` });
    }, `Pulled ${name} from SillyTavern`);
    return { character: art, lorebook: art.links.lorebooks.length ? worldName : '', sprites: Object.keys(art.sprites ?? {}).length, notes };
}
