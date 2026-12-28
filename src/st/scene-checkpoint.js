import { validSceneState } from '../core/scene-state.js';

export async function sceneAccount(ctx, fetcher = globalThis.fetch) {
    try {
        const response = await fetcher('/api/users/me', { method: 'GET', cache: 'no-store', credentials: 'same-origin', headers: ctx.getRequestHeaders() });
        if (!response.ok) return null;
        const { handle } = await response.json();
        return typeof handle === 'string' && handle.trim() ? handle : null;
    } catch { return null; }
}

export function sceneCheckpoint(handle, { avatar, chatId }, storage) {
    if (![handle, avatar, chatId].every(value => typeof value === 'string' && value.trim())) return null;
    const owner = [handle, avatar, chatId];
    const key = 'creative-studio:scene:' + JSON.stringify(owner);
    const valid = record => record?.version === 1 && Object.keys(record).length === 5
        && JSON.stringify(record.owner) === JSON.stringify(owner)
        && Number.isSafeInteger(record.count) && record.count > 0
        && typeof record.digest === 'string' && /^[a-f0-9]{64}$/.test(record.digest) && validSceneState(record.state);
    let raw, saved = null;
    try {
        if (storage === undefined) storage = globalThis.navigator?.locks ? globalThis.localStorage : globalThis.sessionStorage;
        raw = storage.getItem(key);
    } catch { return null; }
    try {
        const record = JSON.parse(raw);
        if (valid(record)) saved = record;
    } catch { /* Rebuild from recent messages, leaving the old entry until analysis succeeds. */ }
    return {
        saved,
        save({ count, digest, state }) {
            const record = { version: 1, owner, count, digest, state };
            if (!valid(record)) return false;
            try {
                const value = JSON.stringify(record);
                storage.setItem(key, value);
                return storage.getItem(key) === value;
            } catch { return false; }
        },
    };
}
