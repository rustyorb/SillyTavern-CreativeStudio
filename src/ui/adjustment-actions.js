import { adjustmentChat, withAdjustment } from '../core/project.js';
import { applyAdjustment } from '../core/character-adjustment.js';

export function recordAdjustment(store, { projectId, characterId: id, chat }, turns, preview) {
    store.update(p => p.id === projectId && adjustmentChat(p, id) === chat && p.characters.filter(c => c.id === id).length === 1
        ? withAdjustment(p, id, turns, preview) : p, 'adjustment conversation', { history: false });
}

export function approveAdjustment(store, id, draft) {
    store.update(p => applyAdjustment(p, id, draft), 'adjust character', { merge: false });
}
