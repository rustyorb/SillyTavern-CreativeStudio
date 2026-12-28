// Project persistence.
// Primary: SillyTavern user files (POST /api/files/upload → data/<user>/user/files/, served at /user/files/).
// This needs no server plugin and survives browser changes. Filenames must match [A-Za-z0-9_.-].
// Fallback: an in-browser key/value cache (localforage/IndexedDB) when the server write fails.

import { bytesToBase64, utf8Encode, clone } from '../core/bytes.js';
import { creativeQueue } from './creative-account.js';
import { migrateProject, makeSnapshot, linkedStAvatar } from '../core/project.js';

const INDEX = 'cstudio-index.json';
const projectFile = id => `cstudio-p-${safe(id)}.json`;
const snapshotFile = (pid, sid) => `cstudio-s-${safe(pid)}-${safe(sid)}.json`;
const mediaFile = (pid, mid, ext) => `cstudio-m-${safe(pid)}-${safe(mid)}.${safe(ext || 'bin')}`;

function safe(s) {
    return String(s).replace(/[^A-Za-z0-9_-]/g, '_');
}

/**
 * @param {object} transport
 * @param {(name: string, base64: string) => Promise<string>} transport.upload returns client-relative path
 * @param {(path: string) => Promise<Response>} transport.fetch GET a client-relative path
 * @param {(path: string) => Promise<void>} transport.remove
 * @param {{ getItem: Function, setItem: Function, removeItem: Function }} [transport.cache]
 */
export function createStorage(transport) {
    const cache = transport.cache ?? null;
    let indexMemo = null;
    let projectSaves = Promise.resolve();

    async function readJson(name, strict = false) {
        const res = await transport.fetch(`user/files/${name}`);
        if (!res.ok) {
            if (res.status === 404) return null;
            throw new Error(`Failed to read ${name}: HTTP ${res.status}`);
        }
        const doc = await res.json();
        if (strict && doc === null) throw Error('Unreadable account library');
        return doc;
    }

    async function writeJson(name, value) {
        const b64 = bytesToBase64(utf8Encode(JSON.stringify(value)));
        return transport.upload(name, b64);
    }

    async function readIndex(fresh = false) {
        if (indexMemo && !fresh) return indexMemo;
        const idx = (await readJson(INDEX)) ?? { projects: [], lastOpen: '' };
        if (!Array.isArray(idx.projects)) throw new Error('Unreadable project index');
        indexMemo = idx;
        return idx;
    }

    async function writeIndex(idx) {
        await writeJson(INDEX, idx);
        indexMemo = idx;
    }

    return {
        /** The studio's copy of its own settings (see studio-settings.js). */
        readSettingsBackup: () => readJson('cstudio-settings.json'),
        creative: creativeQueue(readJson, writeJson),
        writeSettingsBackup: value => writeJson('cstudio-settings.json', value),
        async listProjects() {
            const idx = await readIndex(true);
            return [...idx.projects].sort((a, b) => String(b.modified).localeCompare(String(a.modified)));
        },

        async loadProject(id) {
            let doc = null;
            let source = 'server';
            try {
                doc = await readJson(projectFile(id));
            } catch {
                doc = null;
            }
            if (!doc && cache) {
                doc = await cache.getItem(`project:${id}`);
                source = 'browser cache';
            }
            if (!doc) throw new Error(`Project ${id} not found`);
            const cached = cache ? await cache.getItem(`project:${id}`).catch(() => null) : null;
            // Prefer a newer unsynced browser copy (e.g. server was unreachable on last save).
            if (cached && String(cached.modified) > String(doc.modified)) {
                doc = cached;
                source = 'browser cache (newer than server copy)';
            }
            const p = migrateProject(doc);
            if (p.id !== id) throw new Error('Loaded project identity does not match');
            p._loadedFrom = source;
            return p;
        },

        async canRecover(id, revision) {
            try {
                if (!revision || !(await this.listProjects()).some(row => row.id === id)) return false;
                const copy = await this.loadProject(id);
                return copy.id === id && copy.revision === revision;
            } catch { return false; }
        },

        async loadLastProject() {
            const idx = await readIndex();
            const id = idx.lastOpen || idx.projects[0]?.id;
            return id ? this.loadProject(id) : null;
        },

        /**
         * @param {object} project
         * @param {{ baseRevision?: string }} [opts] revision the caller last loaded/saved; a different server revision means another tab saved in between
         * @returns {Promise<{where: 'server'|'browser', error?: string, revision?: string, conflict?: {snapshotId: string}}>}
         */
        async saveProject(project, { baseRevision, activate = true, rejectConflict = false } = {}) {
            // Background chat jobs and visible Studio autosave share this storage instance/index.
            const previous = projectSaves;
            let release;
            projectSaves = new Promise(resolve => { release = resolve; });
            await previous;
            try {
                const doc = clone(project);
                delete doc._loadedFrom;
                doc.revision = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
                let conflict;
                if (baseRevision !== undefined) {
                    const server = await readJson(projectFile(doc.id)).catch(error => {
                        if (rejectConflict) throw new Error(`Could not verify the background project revision: ${error.message}`);
                        return null;
                    });
                    if (rejectConflict && ((!server && baseRevision !== null) || (server && (server.revision ?? null) !== baseRevision))) {
                        throw new Error('The background project changed or was deleted in another tab. Reopen it before trying again.');
                    }
                    if (server && server.revision && server.revision !== baseRevision) {
                        if (rejectConflict) throw new Error('The background project changed in another tab. Reopen it before trying again.');
                        // Someone else (another tab/device) saved since we loaded: keep their version as a snapshot, then save ours.
                        const snap = makeSnapshot(migrateProject(server), 'Concurrent edit from another tab (kept before overwrite)', 'conflict');
                        await writeJson(snapshotFile(doc.id, snap.id), snap);
                        const idx = await readIndex(true);
                        await writeIndex({ ...idx, projects: idx.projects.map(p => (p.id === doc.id ? { ...p, snapshots: [...(p.snapshots ?? []), { id: snap.id, time: snap.time, label: snap.label, kind: 'conflict', hash: snap.hash }].slice(-200) } : p)) });
                        conflict = { snapshotId: snap.id };
                    }
                }
                const cached = cache && await cache.setItem(`project:${doc.id}`, doc).then(() => true, () => false);
                try {
                    await writeJson(projectFile(doc.id), doc);
                    const idx = await readIndex(true);
                    const prev = idx.projects.find(p => p.id === doc.id) ?? {};
                    // stAvatars: which SillyTavern characters live in this project ("Open in Creative Studio" returns to it).
                    const stAvatars = doc.characters.map(linkedStAvatar).filter(Boolean);
                    const entry = { ...prev, id: doc.id, name: doc.name, modified: doc.modified, characters: doc.characters.length, stAvatars };
                    const others = idx.projects.filter(p => p.id !== doc.id);
                    await writeIndex({ ...idx, projects: [...others, entry], lastOpen: activate ? doc.id : idx.lastOpen });
                    return { where: 'server', revision: doc.revision, conflict };
                } catch (e) {
                    if (!cached) throw e;
                    return { where: 'browser', revision: doc.revision, error: e.message };
                }
            } finally { release(); }
        },

        async deleteProject(id) {
            const idx = await readIndex(true);
            const entry = idx.projects.find(p => p.id === id);
            await writeIndex({ ...idx, projects: idx.projects.filter(p => p.id !== id), lastOpen: idx.lastOpen === id ? '' : idx.lastOpen });
            // Deletion from the server is deliberate and reversible only via snapshots exported earlier.
            await transport.remove(`user/files/${projectFile(id)}`).catch(() => {});
            for (const s of entry?.snapshots ?? []) await transport.remove(`user/files/${snapshotFile(id, s.id)}`).catch(() => {});
            if (cache) await cache.removeItem(`project:${id}`).catch(() => {});
        },

        async saveSnapshot(project, label, kind = 'manual') {
            const snap = makeSnapshot(project, label, kind);
            const idx = await readIndex(true);
            if (!idx.projects.some(p => p.id === project.id)) throw new Error('Save and register the project before taking a snapshot.');
            await writeJson(snapshotFile(project.id, snap.id), snap);
            const projects = idx.projects.map(p => (p.id === project.id
                ? { ...p, snapshots: [...(p.snapshots ?? []), { id: snap.id, time: snap.time, label, kind, hash: snap.hash }].slice(-200) }
                : p));
            await writeIndex({ ...idx, projects });
            if (!(await this.listSnapshots(project.id)).some(row => row.id === snap.id)) throw new Error('Snapshot not registered in the project list.');
            return snap;
        },

        async listSnapshots(projectId) {
            const idx = await readIndex(true);
            return [...(idx.projects.find(p => p.id === projectId)?.snapshots ?? [])].reverse();
        },

        async loadSnapshot(projectId, snapshotId) {
            const s = await readJson(snapshotFile(projectId, snapshotId));
            if (!s) throw new Error('Snapshot file missing');
            return s;
        },

        /** Store binary media; returns a client-relative URL usable in <img src>. */
        async saveMedia(projectId, mediaId, ext, bytes) {
            return transport.upload(mediaFile(projectId, mediaId, ext), bytesToBase64(bytes));
        },

        async loadMediaBytes(path) {
            const res = await transport.fetch(path.replace(/^\//, ''));
            if (!res.ok) throw new Error(`Media fetch failed: HTTP ${res.status}`);
            return new Uint8Array(await res.arrayBuffer());
        },

        _invalidate() {
            indexMemo = null;
        },
    };
}
