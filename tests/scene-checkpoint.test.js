import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneAccount, sceneCheckpoint } from '../src/st/scene-checkpoint.js';
import { createProject, newCharacter } from '../src/core/project.js';
import { buildBundle } from '../src/core/bundle.js';

const snapshot = { avatar: 'a.png', chatId: 'b:c', messages: [{ text: 'transcript' }] };
const data = { state: { environment: { value: 'private-place', confidence: 'established' } }, count: 1, digest: 'a'.repeat(64), prompt: 'crop' };
function fixture() {
    const items = new Map();
    const storage = { getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
    const open = (handle = 'account', scene = snapshot) => sceneCheckpoint(handle, scene, storage);
    return { items, storage, open };
}

test('account handle is independent of image credentials and missing identity cannot use storage', async () => {
    const ctx = { getRequestHeaders: () => ({}) };
    for (const handle of ['account', '', null, '  ']) {
        const owner = await sceneAccount(ctx, async url => {
            assert.equal(url, '/api/users/me');
            return Response.json({ handle, name: 'same' });
        });
        assert.equal(owner, handle?.trim() || null);
    }
    assert.equal(await sceneAccount(ctx, async () => { throw Error(); }), null);
    assert.equal(fixture().open(null), null);
    assert.equal(sceneCheckpoint('a', snapshot, null), null);
    assert.equal(sceneCheckpoint('a', snapshot, { getItem() { throw Error(); } }), null);
});

test('reload restores one bounded owner record, separate from chat, card and backup', () => {
    const { items, open, storage } = fixture();
    const project = createProject('Example');
    project.characters.push(newCharacter('Example'));
    const original = structuredClone(snapshot);
    assert.equal(open().save(data), true);
    assert.deepEqual(open().saved.state, data.state);
    assert.equal(items.size, 1);
    assert.doesNotMatch([...items.values()][0], /transcript|prompt|crop/);
    assert.deepEqual(snapshot, original);
    for (const bytes of Object.values(buildBundle(project).files)) assert.doesNotMatch(new TextDecoder().decode(bytes), /private-place/);
    assert.equal(open('other').saved, null);
    for (const change of [{ avatar: 'other' }, { chatId: 'other' }]) assert.equal(open('account', { ...snapshot, ...change }).saved, null);
    storage.setItem = () => { throw Error('quota'); };
    assert.equal(open().save({ ...data, count: 2 }), false);
    assert.equal(open().saved.count, 1);
});

test('bad or foreign records never seed analysis', () => {
    const { items, open } = fixture();
    open().save(data);
    const [[key, raw]] = items;
    const record = JSON.parse(raw);
    for (const patch of [{ version: 2 }, { owner: ['other', 'a.png', 'b:c'] }, { count: 0 }, { count: 1.5 },
        { digest: 'bad' }, { state: { camera: {} } }, { state: { environment: { value: 'x'.repeat(301), confidence: 'tentative' } } }, { transcript: [] }]) {
        items.set(key, JSON.stringify({ ...record, ...patch }));
        assert.equal(open().saved, null);
    }
    items.set(key, '{');
    assert.equal(open().saved, null);
});
