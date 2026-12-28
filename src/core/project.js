// The PROJECT is the studio's first-class object: characters/scenarios, lorebooks, prompt & sampler
// presets, connection-profile references, regex scripts, Quick Reply sets, media, playtests, AI
// proposals, history (provenance) and snapshots. All functions here are pure: they return new objects.

import { clone, uid, stableStringify, hashString } from './bytes.js';
import { emptyCardV3 } from './card.js';
import { emptyLibrary } from './creative.js';
import { embeddedPath } from './charx.js';
import { openingEntries, normalizeOpeningCard, reconcileOpeningCards, decorateOpeningCard, clearOpeningMedia } from './opening-illustrations.js';
import { getPath, setPath, jsonDiff } from './diff.js';

export const PROJECT_SCHEMA = 'st-creative-studio/project';
export const PROJECT_VERSION = 1;

/** Artifact collections in a project and what they hold. */
export const COLLECTIONS = {
    characters: 'Characters & scenarios (Character Card V3)',
    lorebooks: 'World Info / lorebooks (SillyTavern world format)',
    presets: 'Prompt & sampler presets (Chat Completion, Text Completion, instruct, context, system prompt, reasoning)',
    connectionProfiles: 'Connection profiles (references to presets/APIs, never secrets)',
    regexScripts: 'Regex scripts (global, character-scoped or preset-scoped)',
    qrSets: 'Quick Reply sets and STscript',
    media: 'Images and other media',
};

export function now() {
    return new Date().toISOString();
}

/** @returns {any} a new, empty project */
export function createProject(name = 'Untitled project') {
    const t = now();
    return {
        schema: PROJECT_SCHEMA,
        version: PROJECT_VERSION,
        id: uid('prj'),
        name,
        premise: '',
        notes: '',
        created: t,
        modified: t,
        characters: [],
        lorebooks: [],
        presets: [],
        connectionProfiles: [],
        regexScripts: [],
        qrSets: [],
        media: [],
        playtests: [],
        proposals: [],
        adjustmentChats: {},
        creative: emptyLibrary(),
        creativeReviews: [],
        creativeEvidence: {},
        history: [],
        liveBackups: [],
        regexFixtures: [],
        playtestScenarios: [],
        settings: { creationProfileId: '', roleplayProfileId: '' },
    };
}

/** Upgrade/repair a loaded project document, keeping unknown keys. */
export function migrateProject(doc) {
    if (!doc || doc.schema !== PROJECT_SCHEMA) throw new Error('Not a Creative Studio project file');
    const p = clone(doc);
    const base = createProject(p.name);
    for (const k of Object.keys(base)) if (p[k] === undefined) p[k] = base[k];
    if (p.version > PROJECT_VERSION) p._newerVersionWarning = `Saved by a newer studio (v${p.version}); unknown data is preserved but may not be editable.`;
    return p;
}

export function adjustmentChat(p, id) {
    const chats = p.adjustmentChats;
    if (!chats || typeof chats !== 'object' || Array.isArray(chats) || !Object.hasOwn(chats, id)) return null;
    const chat = chats[id];
    if (chat?.projectId !== p.id || chat.characterId !== id || !Array.isArray(chat.turns)
        || !chat.turns.every(t => ['user', 'assistant', 'decision'].includes(t?.role) && typeof t.text === 'string')) return null;
    const draft = chat.preview;
    if (draft !== null && (draft?.projectId !== p.id || draft.characterId !== id || typeof draft.request !== 'string'
        || !['edit', 'move'].includes(draft.mode) || !Array.isArray(draft.changes) || !draft.changes.length
        || !draft.changes.every(c => typeof c?.target === 'string' && Object.hasOwn(c, 'before') && Object.hasOwn(c, 'after')))) return null;
    return chat;
}

// Only whole-project restoration can transfer a conversation to another project ID.
export function ownedAdjustmentChats(p, projectId = p.id) {
    const chats = [];
    for (const id of Object.keys(p.adjustmentChats ?? {})) {
        const chat = adjustmentChat(p, id);
        if (!id || !chat || p.characters.filter(c => c.id === id).length !== 1) continue;
        chats.push([id, { ...chat, projectId, preview: chat.preview && { ...chat.preview, projectId } }]);
    }
    return Object.fromEntries(chats);
}

export function pendingAdjustment(p, id) {
    return adjustmentChat(p, id)?.preview ?? null;
}

export function withAdjustment(p, id, turns, preview) {
    const previous = adjustmentChat(p, id)?.turns ?? [];
    const chat = { projectId: p.id, characterId: id, turns: [...previous, ...turns], preview };
    return { ...p, modified: now(), adjustmentChats: { ...p.adjustmentChats, [id]: chat } };
}

/** Find an artifact anywhere in a project. */
export function findArtifact(project, type, id) {
    return project[type]?.find(a => a.id === id) ?? null;
}

/** Log an entry in project history (provenance). */
export function logHistory(project, entry) {
    const last = project.history[project.history.length - 1];
    const full = { id: uid('h'), time: now(), actor: 'user', ...entry };
    // Coalesce a burst of manual edits to the same field (typing) into one history entry.
    if (last && full.action === 'edit' && last.action === 'edit' && full.actor === 'user' && last.actor === 'user'
        && last.path === full.path && last.target?.id === full.target?.id && Date.parse(full.time) - Date.parse(last.time) < 60_000) {
        return { ...project, history: [...project.history.slice(0, -1), { ...last, time: full.time }] };
    }
    const p = { ...project, history: [...project.history, full] };
    // Keep history bounded; snapshots cover long-term restore.
    if (p.history.length > 2000) p.history = p.history.slice(-2000);
    return p;
}

/** Insert or replace an artifact; returns the new project. */
export function upsertArtifact(project, type, artifact, historyEntry) {
    if (!COLLECTIONS[type]) throw new Error(`Unknown artifact type ${type}`);
    const list = project[type];
    const idx = list.findIndex(a => a.id === artifact.id);
    if(type==='characters'&&artifact.card)artifact={...artifact,card:normalizeOpeningCard(idx>=0?reconcileOpeningCards(list[idx].card,artifact.card):artifact.card)};
    const next = idx >= 0 ? list.map(a => (a.id === artifact.id ? artifact : a)) : [...list, artifact];
    let p = { ...project, [type]: next, modified: now() };
    if (historyEntry) p = logHistory(p, { target: { type, id: artifact.id }, ...historyEntry });
    return p;
}

export function removeArtifact(project, type, id, historyEntry) {
    let p = { ...project, [type]: project[type].filter(a => a.id !== id), modified: now() };
    // Drop links pointing at the removed artifact.
    p.characters = p.characters.map(c => ({
        ...c,
        links: Object.fromEntries(Object.entries(c.links ?? {}).map(([k, ids]) => [k, (ids ?? []).filter(x => x !== id)])),
    }));
    if (historyEntry) p = logHistory(p, { target: { type, id }, action: 'remove', ...historyEntry });
    return p;
}

/**
 * Put a new picture in a character's sprite slot. The picture it replaces leaves the project in the same step (undo
 * brings both back) unless something else still shows it: an avatar, a gallery link or another sprite slot.
 */
export function setSprite(project, characterId, label, mediaId, meta = {}) {
    const c = findArtifact(project, 'characters', characterId);
    const old = c?.sprites?.[label];
    let p = editArtifactField(project, 'characters', characterId, 'sprites', { ...(c?.sprites ?? {}), [label]: mediaId }, meta);
    const used = id => p.characters.some(x => mediaIdsUsedBy(x).includes(id));
    if (old && old !== mediaId && !used(old) && findArtifact(p, 'media', old)) p = removeArtifact(p, 'media', old);
    return p;
}

/** The pictures a character shows: its avatar, gallery, sprite slots and CHARX asset files. */
function mediaIdsUsedBy(c) {
    return [c.avatarMediaId, ...(c.links?.media ?? []), ...Object.values(c.sprites ?? {}), ...Object.values(c.assetFiles ?? {}), ...Object.values(openingEntries(c.card)).map(e=>e.mediaId)].filter(Boolean);
}

/**
 * Every place a picture is used. An avatar usually sits in the gallery too; it is listed once, as the avatar.
 * @returns {{ characterId: string, name: string, how: 'avatar'|'gallery'|'sprite'|'asset', label?: string, path?: string }[]}
 */
export function mediaUsage(project, mediaId) {
    const out = [];
    for (const c of project.characters) {
        const who = { characterId: c.id, name: c.card?.data?.name ?? '' };
        if (c.avatarMediaId === mediaId) out.push({ ...who, how: 'avatar' });
        else if ((c.links?.media ?? []).includes(mediaId)) out.push({ ...who, how: 'gallery' });
        for (const [label, id] of Object.entries(c.sprites ?? {})) if (id === mediaId) out.push({ ...who, how: 'sprite', label });
        for (const [path, id] of Object.entries(c.assetFiles ?? {})) if (id === mediaId) out.push({ ...who, how: 'asset', path });
        for (const [key, entry] of Object.entries(openingEntries(c.card))) if(entry.mediaId===mediaId)out.push({...who,how:'opening',label:key});
    }
    return out;
}

/** Pictures no character uses (left behind by an earlier removal, a failed import or an undo). */
export function unusedMedia(project) {
    const used = new Set(project.characters.flatMap(mediaIdsUsedBy));
    return project.media.filter(m => !used.has(m.id));
}

/**
 * A character with every reference to the gone pictures cleared: avatar, gallery, sprite slots, CHARX asset files and
 * the card's own asset entries for those files (a stale icon entry would keep a CHARX export from using the avatar).
 */
function withoutMedia(c, gone) {
    let next = {...c,card:clearOpeningMedia(c.card,gone)};
    if (gone.has(c.avatarMediaId)) next = { ...next, avatarMediaId: '', portraitAutoLoadBlocked: true };
    const gallery = c.links?.media;
    if (gallery?.some(id => gone.has(id))) next = { ...next, links: { ...next.links, media: gallery.filter(id => !gone.has(id)) } };
    if (c.sprites && Object.values(c.sprites).some(id => gone.has(id))) {
        next = { ...next, sprites: Object.fromEntries(Object.entries(c.sprites).filter(([, id]) => !gone.has(id))) };
    }
    if (c.assetFiles && Object.values(c.assetFiles).some(id => gone.has(id))) {
        const lost = new Set(Object.entries(c.assetFiles).filter(([, id]) => gone.has(id)).map(([path]) => path));
        next = { ...next, assetFiles: Object.fromEntries(Object.entries(c.assetFiles).filter(([path]) => !lost.has(path))) };
        const assets = c.card?.data?.assets;
        if (assets?.some(a => lost.has(embeddedPath(a.uri)))) {
            next = { ...next, card: { ...next.card, data: { ...next.card.data, assets: assets.filter(a => !lost.has(embeddedPath(a.uri))) } } };
        }
    }
    return next;
}

/** Clear every character's references to these pictures (the pictures themselves are the caller's to remove). */
export function forgetMedia(project, mediaIds) {
    const gone = new Set(mediaIds);
    return gone.size ? { ...project, characters: project.characters.map(c => withoutMedia(c, gone)) } : project;
}

/** Remove a picture and every place that shows it, as one history entry. */
export function removeMedia(project, mediaId, historyEntry = {}) {
    const m = findArtifact(project, 'media', mediaId);
    const p = forgetMedia(removeArtifact(project, 'media', mediaId), [mediaId]);
    return logHistory(p, { target: { type: 'media', id: mediaId }, action: 'remove', summary: `Removed picture ${m?.name ?? mediaId}`, ...historyEntry });
}

/** Remove a character and the pictures only it used, as one history entry (undo brings both back). */
export function removeCharacter(project, characterId, historyEntry = {}) {
    const c = findArtifact(project, 'characters', characterId);
    if (!c) return project;
    let p = removeArtifact(project, 'characters', characterId);
    const stillUsed = new Set(p.characters.flatMap(mediaIdsUsedBy));
    const own = new Set(mediaIdsUsedBy(c).filter(id => !stillUsed.has(id)));
    if (own.size) p = { ...p, media: p.media.filter(m => !own.has(m.id)) };
    const name = c.card?.data?.name || '(unnamed)';
    const summary = own.size ? `Removed ${name} and ${own.size} picture${own.size === 1 ? '' : 's'} only it used` : `Removed ${name}`;
    return logHistory(p, { target: { type: 'characters', id: characterId }, action: 'remove', summary, ...historyEntry });
}

const BLANK_NAMES = new Set(['New character', 'New scenario']);

/**
 * Made with New character / New scenario and never touched, so an import can take its place: exactly what
 * newCharacter makes (any added field, even an AI-written appearance, is work) and, given the project, nothing else
 * points at it: no proposal waiting for it, no build filling it, no playtest using it. Its own history entry is only a
 * record.
 */
export function isUntouchedBlank(c, project = null) {
    const name = c?.card?.data?.name;
    if (!c || !BLANK_NAMES.has(name)) return false;
    const fresh = newCharacter(name, null, { kind: c.kind });
    if (stableStringify({ ...c, id: '' }) !== stableStringify({ ...fresh, id: '' })) return false;
    if (!project) return true;
    const { history, characters, ...rest } = project;
    return !JSON.stringify(rest).includes(c.id) && !characters.some(x => x.id !== c.id && JSON.stringify(x).includes(c.id));
}

export const newLorebookArtifact = name => ({ id: uid('lb'), name, data: { entries: {} }, origin: { kind: 'new' } });

// Only new creations use the project picker. Existing cards never inherit another card’s answers.
export function authoringFor(ch, map, project) {
    const id = ch?.authoring?.id || (!ch && project?.lastAuthoringId) || (map.has('profile:legacy') ? 'profile:legacy'
        : ch?.kind === 'scenario' ? 'profile:studio-gm' : 'profile:studio-general');
    return { ...ch?.authoring?.byProfile?.[id], id };
}

export function assigned(ch, { id, values = {}, manual = {} }) {
    return { ...ch, authoring:{ id, byProfile:{ ...ch.authoring?.byProfile, [id]:{ values, manual } } } };
}

export function setAuthoring(project, characterId, assignment) {
    const ch = findArtifact(project,'characters',characterId);
    if (!ch) throw new Error('Character no longer available.');
    return editArtifactField(project,'characters',characterId,'authoring',assigned(ch,assignment).authoring,{summary:'Character profile'});
}

/** New character artifact wrapper. */
export function newCharacter(name = 'New character', card = null, extras = {}) {
    return {
        id: uid('chr'),
        kind: 'character', // or 'scenario' (narrator/multi-character scenario card)
        card: card ?? emptyCardV3(name),
        topLevelExtras: {},
        origin: { kind: 'new' },
        avatarMediaId: '',
        links: { lorebooks: [], presets: [], regexScripts: [], qrSets: [], media: [], connectionProfiles: [] },
        ...extras,
    };
}

// Missing means a legacy import; an empty string explicitly disconnects even that original card.
export function linkedStAvatar(ch) {
    return ch.stAvatar ?? (ch.origin?.kind === 'st' ? ch.origin.avatar : undefined);
}

export function assertStTarget(project, projectId, ch, avatar = linkedStAvatar(ch)) {
    const current = findArtifact(project, 'characters', ch.id);
    if (project.id !== projectId || !current || linkedStAvatar(current) !== linkedStAvatar(ch)) {
        throw new Error('The project or character link changed. Check the link in Export & use before continuing.');
    }
    if (avatar && project.characters.some(c => c.id !== ch.id && linkedStAvatar(c) === avatar)) {
        throw new Error(`${avatar} is already linked to another character in this project. Unlink one draft in Export & use first.`);
    }
    return current;
}

export function setStAvatar(project, projectId, ch, avatar) {
    assertStTarget(project, projectId, ch, avatar);
    return editArtifactField(project, 'characters', ch.id, 'stAvatar', avatar, {
        summary: avatar ? `Linked to ${avatar}` : `Unlinked from ${linkedStAvatar(ch)}`,
    });
}

/** Update a field of an artifact by path with provenance. */
export function editArtifactField(project, type, id, path, value, meta = {}) {
    const art = findArtifact(project, type, id);
    if (!art) throw new Error(`No ${type} ${id}`);
    const before = getPath(art, path);
    if (stableStringify(before) === stableStringify(value)) return project;
    const updated = setPath(clone(art), path, clone(value));
    return upsertArtifact(project, type, updated, { action: 'edit', path, summary: meta.summary ?? `Edited ${path}`, actor: meta.actor ?? 'user', proposalId: meta.proposalId });
}

// ---------------------------------------------------------------------------------------------
// AI proposals: reviewable at field or artifact level, never applied automatically.
// ---------------------------------------------------------------------------------------------

/**
 * @param {object} p
 * @param {string} p.task task id that produced it (e.g. 'character.rewrite-field')
 * @param {{type: string, id: string|null, path: string|null}} p.target null id = create new artifact
 * @param {any} p.after proposed value (field value, or whole artifact when path is null)
 * @param {string} [p.rationale]
 * @param {string} [p.title]
 * @param {object} [p.generation] {profileId, api, model, preset, promptHash, raw}
 */
export function createProposal(project, { task, target, after, rationale = '', title = '', generation = {}, group = null }) {
    let before;
    if (target.id) {
        const art = findArtifact(project, target.type, target.id);
        before = art ? (target.path ? getPath(art, target.path) : art) : undefined;
    }
    return {
        id: uid('prop'),
        created: now(),
        status: 'pending', // pending | accepted | rejected | superseded
        task,
        title,
        group, // proposals produced together (e.g. several candidates) share a group id
        target: { type: target.type, id: target.id ?? null, path: target.path ?? null },
        before: clone(before),
        after: clone(after),
        rationale,
        generation: { ...generation, promptHash: generation.promptHash ?? (generation.prompt ? hashString(generation.prompt) : undefined) },
        consequences: [],
    };
}

export function addProposals(project, proposals) {
    return { ...project, proposals: [...project.proposals, ...proposals], modified: now() };
}

/** Did the target change since the proposal was generated? (stale proposal detection) */
export function isProposalStale(project, proposal) {
    if (!proposal.target.id) return false;
    const art = findArtifact(project, proposal.target.type, proposal.target.id);
    if (!art) return true;
    const current = proposal.target.path ? getPath(art, proposal.target.path) : art;
    return stableStringify(current) !== stableStringify(proposal.before);
}

/**
 * Accept a proposal, optionally with the user's revised value.
 * @returns {any} new project
 */
export function acceptProposal(project, proposalId, revisedValue) {
    const prop = project.proposals.find(x => x.id === proposalId);
    if (!prop) throw new Error('Unknown proposal');
    if (prop.status !== 'pending') throw new Error(`Proposal is already ${prop.status}`);
    const value = revisedValue === undefined ? prop.after : revisedValue;
    const revised = revisedValue !== undefined && stableStringify(revisedValue) !== stableStringify(prop.after);
    let p = project;
    const summary = `${revised ? 'Accepted (revised)' : 'Accepted'} AI proposal: ${prop.title || prop.task}`;
    if (!prop.target.id) {
        const artifact = { ...clone(value), id: value?.id ?? uid(prop.target.type.slice(0, 3)) };
        p = upsertArtifact(p, prop.target.type, artifact, { action: 'create', actor: 'ai', summary, proposalId });
    } else if (prop.target.path) {
        p = editArtifactField(p, prop.target.type, prop.target.id, prop.target.path, value, { actor: 'ai', summary, proposalId });
    } else {
        p = upsertArtifact(p, prop.target.type, { ...clone(value), id: prop.target.id }, { action: 'replace', actor: 'ai', summary, proposalId });
    }
    // Alternatives for the same field are superseded; "create" candidates (several concepts) stay open.
    const siblingsSuperseded = prop.group && prop.target.id
        ? p.proposals.map(x => (x.group === prop.group && x.id !== prop.id && x.status === 'pending' && sameTarget(x, prop) ? { ...x, status: 'superseded', decided: now() } : x))
        : p.proposals;
    return {
        ...p,
        proposals: siblingsSuperseded.map(x => (x.id === proposalId ? { ...x, status: 'accepted', decided: now(), revised, finalValue: revised ? clone(value) : undefined } : x)),
    };
}

function sameTarget(a, b) {
    return a.target.type === b.target.type && a.target.id === b.target.id && a.target.path === b.target.path;
}

export function rejectProposal(project, proposalId, reason = '') {
    return {
        ...project,
        proposals: project.proposals.map(x => (x.id === proposalId ? { ...x, status: 'rejected', decided: now(), reason } : x)),
    };
}

/** Field-level diff of a proposal (for the review UI). */
export function proposalDiff(proposal) {
    return jsonDiff(proposal.before, proposal.after, proposal.target.path ?? '');
}

// ---------------------------------------------------------------------------------------------
// Snapshots: whole-project restore points (stored separately by the storage layer).
// ---------------------------------------------------------------------------------------------

export function makeSnapshot(project, label = '', kind = 'manual') {
    const { proposals, history, ...content } = project;
    return { id: uid('snap'), projectId: project.id, time: now(), label, kind, hash: hashString(stableStringify(content)), project: clone(project) };
}

/** Restore a snapshot, recording the restore in history (history itself is kept, not rolled back). */
export function restoreSnapshot(current, snapshot) {
    const restored = migrateProject(snapshot.project);
    if (restored.id !== current.id) throw Error('Snapshot belongs to another project');
    restored.creativeReviews = current.creativeReviews ?? [];
    restored.history = current.history;
    restored.proposals = current.proposals;
    return logHistory({ ...restored, modified: now() }, { action: 'restore', summary: `Restored snapshot "${snapshot.label || snapshot.time}"` });
}

// ---------------------------------------------------------------------------------------------
// Dependencies and manifest
// ---------------------------------------------------------------------------------------------

/**
 * Compute what a roleplay setup expects, per character.
 * @returns {{ characterId: string, name: string, needs: {type: string, id: string, name: string, how: string}[], missing: string[] }[]}
 */
export function dependencyReport(project) {
    const byId = (type, id) => findArtifact(project, type, id);
    return project.characters.map(c => {
        const needs = [];
        const missing = [];
        const links = c.links ?? {};
        for (const [type, ids] of Object.entries(links)) {
            for (const id of ids ?? []) {
                const a = byId(type, id);
                if (!a) missing.push(`${type}:${id}`);
                else needs.push({ type, id, name: artifactName(type, a), how: installHint(type, a) });
            }
        }
        if (c.card?.data?.character_book?.entries?.length) needs.push({ type: 'embedded', id: `${c.id}:book`, name: c.card.data.character_book.name || 'Embedded lorebook', how: 'Travels inside the card; SillyTavern offers to import it on character import.' });
        const scoped = project.regexScripts.filter(r => r.scope === 'character' && r.ownerId === c.id);
        for (const r of scoped) if (!(links.regexScripts ?? []).includes(r.id)) needs.push({ type: 'regexScripts', id: r.id, name: artifactName('regexScripts', r), how: installHint('regexScripts', r) });
        const extNames = Object.keys(c.card?.data?.extensions ?? {}).filter(k => !['talkativeness', 'fav', 'world', 'depth_prompt', 'regex_scripts'].includes(k));
        for (const k of extNames) needs.push({ type: 'extension-data', id: k, name: k, how: 'Card carries data for this extension; the extension must be installed for it to do anything.' });
        return { characterId: c.id, name: c.card?.data?.name ?? '(unnamed)', needs, missing };
    });
}

export function artifactName(type, a) {
    switch (type) {
        case 'characters': return a.card?.data?.name || '(unnamed character)';
        case 'lorebooks': return a.name || '(unnamed lorebook)';
        case 'presets': return `${a.name || '(unnamed preset)'} [${a.kind}]`;
        case 'connectionProfiles': return a.name || a.data?.name || '(profile)';
        case 'regexScripts': return a.script?.scriptName || '(unnamed regex)';
        case 'qrSets': return a.data?.name || a.name || '(QR set)';
        case 'media': return a.name || '(media)';
        default: return a.name || a.id;
    }
}

/** The name SillyTavern files a lorebook under (sanitize-filename drops these characters); pulled books keep their ST name. */
export function stWorldName(lb) {
    const name = lb?.origin?.kind === 'st' && lb.origin.name ? lb.origin.name : lb?.name ?? '';
    return String(name).replace(/[/?<>\\:*|"\x00-\x1f\x80-\x9f]/g, '');
}

/**
 * The card as SillyTavern should receive it. ST links a character to its lorebook by name (data.extensions.world),
 * so the first lorebook linked in the project becomes that link, unless the card already names one.
 */
export function cardForSt(project, ch, nameOf = stWorldName) {
    const decorated=decorateOpeningCard(ch.card,entry=>{
        if(entry.missing)throw new Error('Opening illustration is missing. Import its CHARX file, replace it or remove it before applying the card.');
        const media=entry.mediaId?findArtifact(project,'media',entry.mediaId):null;
        if(entry.mediaId&&!media)throw new Error('Opening illustration media is missing. Restore or remove the illustration before applying the card.');
        return media?.url??entry.url;
    });
    for(const [key,entry] of Object.entries(openingEntries(decorated)))decorated.data.extensions.creative_studio.openingIllustrations.entries[key]={...entry,staleReference:!!entry.staleReference||!!entry.referenceMediaId&&entry.referenceMediaId!==ch.avatarMediaId};
    if (decorated?.data?.extensions?.world) return decorated;
    const lb = (ch?.links?.lorebooks ?? []).map(id => findArtifact(project, 'lorebooks', id)).find(Boolean);
    const name = lb ? nameOf(lb) : '';
    if (!name) return decorated;
    const card = clone(decorated);
    card.data.extensions = { ...(card.data.extensions ?? {}), world: name };
    return card;
}

export function installHint(type, a) {
    switch (type) {
        case 'lorebooks': return 'World Info panel → Import (JSON). Characters from this project already name it as their lorebook, so the link is made as soon as it is imported.';
        case 'presets': return {
            cc: 'AI Response Configuration (Chat Completion) → Import preset.',
            textgen: 'AI Response Configuration (Text Completion) → Import preset.',
            instruct: 'Advanced Formatting → Instruct Template → Import.',
            context: 'Advanced Formatting → Context Template → Import.',
            sysprompt: 'Advanced Formatting → System Prompt → Import.',
            reasoning: 'Advanced Formatting → Reasoning → Import.',
        }[a.kind] ?? 'Import through the matching preset panel.';
        case 'connectionProfiles': return 'Recreate in Connection Profiles (profiles reference presets by name; API keys are never exported).';
        case 'regexScripts': return a.scope === 'character' ? 'Travels in the card (data.extensions.regex_scripts); SillyTavern asks to allow scoped scripts on first use.'
            : a.scope === 'preset' ? 'Travels inside the Chat Completion preset it is scoped to.' : 'Extensions → Regex → Import script (global).';
        case 'qrSets': return 'Extensions → Quick Reply → Import set (JSON), then enable it globally, per chat or per character.';
        case 'media': return 'Copy into the character gallery or backgrounds as described in the bundle README.';
        default: return '';
    }
}
