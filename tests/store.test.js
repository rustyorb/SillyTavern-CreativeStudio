import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createStore } from '../src/core/store.js';

test('bookkeeping updates are not undo steps, and sticky keys survive undo/redo', () => {
    const s = createStore({ text: 'a', generationRuns: [] }, { sticky: ['generationRuns'] });
    s.update(p => ({ ...p, generationRuns: [{ id: 'r', status: 'running' }] }), 'generation progress', { history: false });
    assert.equal(s.canUndo(), false);
    s.update(p => ({ ...p, text: 'b' }), 'generate: card');
    s.update(p => ({ ...p, generationRuns: [{ id: 'r', status: 'done' }] }), 'generation progress', { history: false });
    assert.equal(s.undo(), 'generate: card');
    assert.equal(s.get().text, 'a');
    assert.equal(s.get().generationRuns[0].status, 'done', 'undo does not resurrect a "running" record');
    s.redo();
    assert.equal(s.get().text, 'b');
    assert.equal(s.get().generationRuns[0].status, 'done');
});

test('updates asked not to merge stay separate undo steps, even with the same label', () => {
    const s = createStore({ n: 0 });
    s.update(p => ({ n: p.n + 1 }), 'import card', { merge: false });
    s.update(p => ({ n: p.n + 1 }), 'import card', { merge: false });
    s.undo();
    assert.equal(s.get().n, 1);
});

test('adjustment threads are project-local, validated and independent of content undo', async () => {
    const { createProject, migrateProject, newCharacter, adjustmentChat } = await import('../src/core/project.js');
    const { recordAdjustment } = await import('../src/ui/adjustment-actions.js');
    const p = createProject(), a = newCharacter('Kit'), b = newCharacter('Kit');
    p.characters.push(a, b);
    delete p.adjustmentChats;
    const store = createStore(migrateProject(p), { sticky: ['adjustmentChats'] });
    assert.deepEqual(store.get().adjustmentChats, {});
    const draft = { projectId: p.id, characterId: a.id, request: 'Tighten', mode: 'edit', changes: [{ target: 'description', before: '', after: 'New' }] };
    recordAdjustment(store, { projectId: p.id, characterId: a.id, chat: null }, [{ role: 'user', text: 'Tighten' }], draft);
    assert.equal(store.canUndo(), false);
    const restored = migrateProject(JSON.parse(JSON.stringify(store.get())));
    assert.deepEqual(adjustmentChat(restored, a.id).preview, draft);
    assert.equal(adjustmentChat(restored, b.id), null);
    assert.equal(adjustmentChat(restored, 'constructor'), null);
    assert.equal(adjustmentChat({ ...restored, id: 'other' }, a.id), null);
    const bad = structuredClone(restored);
    bad.adjustmentChats[a.id].turns = [null];
    assert.equal(adjustmentChat(bad, a.id), null);
    store.reset(restored);
    store.update(p => ({ ...p, notes: 'edit' }));
    recordAdjustment(store, { projectId: p.id, characterId: a.id, chat: adjustmentChat(restored, a.id) }, [{ role: 'decision', text: 'Discarded' }], null);
    store.undo();
    assert.equal(store.get().notes, '');
    assert.equal(adjustmentChat(store.get(), a.id).preview, null);
    store.redo();
    assert.equal(adjustmentChat(store.get(), a.id).turns.length, 2);
    store.reset(createProject());
    assert.equal(adjustmentChat(store.get(), a.id), null);
});
