import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, newCharacter, setStAvatar, assertStTarget } from '../src/core/project.js';
import { characterFromSt, createLinkedStCharacter } from '../src/st/st-pull.js';
import { createStore } from '../src/core/store.js';
import { blankPng } from '../src/core/png.js';

function fixture() {
    const project = createProject('Links');
    const draft = newCharacter('Mara', null, {
        origin: { kind: 'st', avatar: 'Mara.png' }, avatarMediaId: 'original',
        pictureDraft: { prompt: 'A rainy day' },
    });
    project.characters = [draft, newCharacter('Mara', null, { stAvatar: 'taken.png' })];
    return { project, draft, store: createStore(project) };
}

test('link changes only the target, rejects conflicts, and cannot revive an unlinked import', () => {
    const { project, draft } = fixture();
    assert.throws(() => setStAvatar(project, project.id, draft, 'taken.png'), /already linked/);
    const changed = setStAvatar(project, project.id, draft, 'Mara2.png');
    assert.deepEqual(characterFromSt(changed, 'Mara2.png'), { ...draft, stAvatar: 'Mara2.png' });
    assert.equal(characterFromSt(changed, 'Mara.png'), null);
    const unlinked = setStAvatar(changed, project.id, changed.characters[0], '');
    assert.deepEqual(unlinked.characters[0], { ...draft, stAvatar: '' });
    assert.equal(characterFromSt(unlinked, 'Mara.png'), null);
    assert.equal(characterFromSt(unlinked, 'Mara2.png'), null);
    assert.throws(() => setStAvatar(unlinked, project.id, draft, 'late.png'), /link changed/);
    assert.throws(() => setStAvatar(project, 'another', draft, 'late.png'), /project/);
});

test('a project that also pulled the newly created card cannot write it twice, but can unlink', () => {
    const { project, draft } = fixture();
    draft.stAvatar = 'taken.png';
    for (const ch of project.characters) {
        assert.throws(() => assertStTarget(project, project.id, ch), /already linked/);
    }
    const fixed = setStAvatar(project, project.id, draft, '');
    assert.equal(assertStTarget(fixed, project.id, project.characters[1]), project.characters[1]);
});

test('create from a pulled draft follows the returned filename, not the import origin or display name', async t => {
    const { project, draft, store } = fixture();
    const old = globalThis.SillyTavern;
    t.after(() => { globalThis.SillyTavern = old; });
    globalThis.SillyTavern = { getContext: () => ({ getRequestHeaders: () => ({}) }) };
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        if (url === '/api/characters/import') return Response.json({ file_name: 'Mara1' });
        assert.equal(url, '/api/characters/get');
        assert.equal(JSON.parse(options.body).avatar_url, 'Mara1.png');
        return Response.json({ avatar: 'Mara1.png', data: draft.card.data });
    });
    await createLinkedStCharacter(store, project.id, draft, blankPng(), 'Mara.png');
    assert.deepEqual(characterFromSt(store.get(), 'Mara1.png'), { ...draft, stAvatar: 'Mara1.png' });
    assert.equal(characterFromSt(store.get(), 'Mara.png'), null);
    store.undo();
    assert.deepEqual(characterFromSt(store.get(), 'Mara.png'), draft);
});
