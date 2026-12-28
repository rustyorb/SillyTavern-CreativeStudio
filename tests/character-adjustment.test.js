import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, newCharacter, withAdjustment, adjustmentChat } from '../src/core/project.js';
import { captureAdjustment, reviseAdjustment } from '../src/core/character-adjustment.js';

function fixture() {
    const p = createProject(), c = newCharacter('Kit');
    p.characters.push(c);
    c.card.data.description = 'She survived a shipwreck with her sister. She fears deep water.';
    p.lorebooks.push({ id: 'sea', name: 'Grey Shoals', data: { entries: {} } });
    c.links.lorebooks.push('sea');
    return { p, c, id: c.id };
}
const text = (value, target = 'description') => ({ target, text: value });
const entry = { target: 'newEntry:1', comment: 'Shipwreck', key: ['shipwreck', 'Grey Shoals'], content: 'Kit survived with her sister.' };
const edit = (...edits) => ({ reply: 'Review this.', mode: 'edit', edits });
const move = { ...edit(text('She fears deep water.'), entry), mode: 'move' };
const discuss = { reply: 'They trigger the memory.', mode: 'discuss', edits: [] };

test('refine a move, discuss keys and revert an extra field without changing either artifact', () => {
    const { p, id } = fixture(), original = structuredClone(p);
    const first = reviseAdjustment(captureAdjustment(p, id, 'Move the shipwreck to lore'), move);
    const saved = withAdjustment(p, id, [], first);
    const revised = reviseAdjustment(captureAdjustment(saved, id, 'Keep her sister'), edit(
        text('She loves her sister and fears deep water.'), { ...entry, content: 'Both survived.' }, text('Shy', 'personality')));
    const last = reviseAdjustment(captureAdjustment(withAdjustment(saved, id, [], revised), id, 'Reset personality'), edit(text('', 'personality')));
    const current = withAdjustment(saved, id, [], last);
    assert.equal(last.changes.length, 2);
    assert.equal(last.changes[0].before, p.characters[0].card.data.description);
    assert.match(last.changes[0].after, /sister/);
    assert.equal(last.changes[1].after.content, 'Both survived.');
    assert.equal(reviseAdjustment(captureAdjustment(current, id, 'Why these keys?'), discuss), last);
    assert.equal(adjustmentChat(current, id).preview, last);
    assert.equal(current.proposals.length, 0);
    assert.deepEqual(p, original);
    assert.deepEqual(current.characters, p.characters);
    assert.deepEqual(current.lorebooks, p.lorebooks);
});

test('a move needs a resolved destination, content and keys; shared use follows the links', () => {
    const { p, c, id } = fixture();
    const other = newCharacter('Kit');
    other.links.lorebooks.push('sea');
    p.characters.push(other);
    p.lorebooks.push({ id: 'sky', name: 'Clouds', data: { entries: {} } });
    assert.throws(() => captureAdjustment(p, id, 'Move it', 'sky'), /linked/);
    c.links.lorebooks.push('sky');
    assert.throws(() => reviseAdjustment(captureAdjustment(p, id, 'Move to lore'), move), /Which/);
    const source = captureAdjustment(p, id, 'Move it', 'sea');
    assert.deepEqual(reviseAdjustment(source, move).destination, { id: 'sea', name: 'Grey Shoals', shared: true });
    assert.equal(reviseAdjustment(captureAdjustment(p, id, 'Move to Grey Shoals'), move).destination.id, 'sea');
    for (const edits of [[entry], [text('Short')], [text('Short'), { ...entry, key: [] }], [text('Short'), { ...entry, content: ' ' }]]) {
        assert.throws(() => reviseAdjustment(source, { ...move, edits }));
    }
    assert.throws(() => reviseAdjustment(captureAdjustment(p, id, 'Move to lore', 'sea'), edit(text('Short'))), /move/i);
    c.links.lorebooks.push('missing');
    assert.throws(() => captureAdjustment(p, id, 'Move it'), /missing/);
});

test('new book and link stay staged; explicit embedded edits require conversion', () => {
    const { p, c, id } = fixture();
    c.links.lorebooks = [];
    c.card.data.character_book = { entries: [{ content: 'Existing' }] };
    const before = structuredClone(p);
    assert.throws(() => captureAdjustment(p, id, 'Edit the embedded book'), /Edit as project lorebook/);
    const source = captureAdjustment(p, id, 'Move into a new book');
    assert.throws(() => reviseAdjustment(source, move), /name/);
    const draft = reviseAdjustment(source, { ...move, newBook: 'Voyages' });
    assert.deepEqual(draft.destination, { name: 'Voyages', create: true });
    const discarded = withAdjustment(withAdjustment(p, id, [], draft), id, [], null);
    assert.deepEqual(discarded.characters, before.characters);
    assert.deepEqual(discarded.lorebooks, before.lorebooks);
});

test('invalid edits invalidate the whole answer, never the existing preview', () => {
    const { p, id } = fixture();
    const draft = reviseAdjustment(captureAdjustment(p, id, 'Move it'), move);
    const saved = withAdjustment(p, id, [], draft), copy = structuredClone(saved);
    const source = captureAdjustment(saved, id, 'More');
    for (const invalid of [null, text(1, 'scenario'), text('Duplicate'), text('a', 'alt:0'), text('b', '__proto__'),
        text('c', 'card.data.name'), text('x', 'preset'), text('x', 'delete'), text('x', 'publish'), text('x', 'image'),
        { ...entry, bookId: 'other' }, { ...entry, target: 'entry:12' }, { ...entry, key: 'bad' }, { ...entry, target: 'newEntry:01' }]) {
        assert.throws(() => reviseAdjustment(source, edit(text('Shorter'), invalid)));
    }
    for (const bad of [{ ...discuss, edits: [text('x')] }, { ...move, publish: true }, { ...move, newBook: 'Other' }, edit(), { ...discuss, reply: '' }]) {
        assert.throws(() => reviseAdjustment(source, bad));
    }
    assert.deepEqual(saved, copy);
});

function pending(p, id, response, request = 'Adjust') {
    const draft = reviseAdjustment(captureAdjustment(p, id, request), response);
    return withAdjustment(p, id, [{ role: 'user', text: request }], draft);
}

test('validate the actual reviewed targets, not a whole-project timestamp', async () => {
    const { validateAdjustment } = await import('../src/core/character-adjustment.js');
    const { p, id, c } = fixture();
    const book = p.lorebooks[0];
    book.data.entries[0] = { uid: 0, comment: 'Old', key: ['old'], content: 'Old', disable: true };
    const source = captureAdjustment(p, id, 'Move it');
    const changed = structuredClone(p);
    changed.lorebooks[0].data.entries[0].content = 'During generation';
    const draft = reviseAdjustment(source, { ...move, edits: [text('Short'), { ...entry, target: 'entry:0' }] });
    const save = q => withAdjustment(q, id, [], draft);
    assert.throws(() => validateAdjustment(save(changed), id, draft), /entry:0/);
    c.card.data.personality = 'Unrelated';
    assert.doesNotThrow(() => validateAdjustment(save(p), id, draft));
    for (const mutate of [q => q.id = 'other', q => q.characters.push(c), q => q.characters.pop(),
        q => q.characters[0].card.data.description = 'Manual', q => q.characters[0].links.lorebooks = [],
        q => q.lorebooks.pop(), q => q.lorebooks.push(book), q => q.lorebooks[0].data.entries[0].uid++,
        q => q.lorebooks[0].data.entries[1] = book.data.entries[0], q => q.lorebooks[0].data.entries[0].disable = false,
        q => q.characters.push({ ...c, id: 'sharing' })]) {
        const q = structuredClone(p); mutate(q);
        assert.throws(() => validateAdjustment(save(q), id, draft));
    }
    assert.throws(() => validateAdjustment(save(p), id, structuredClone(draft)), /current/);
    const corrupt = structuredClone(draft);
    corrupt.changes[0].target = 'extensions';
    assert.throws(() => validateAdjustment(withAdjustment(p, id, [], corrupt), id, corrupt));
});

test('opening associations and creation preconditions are checked again', async () => {
    const { validateAdjustment } = await import('../src/core/character-adjustment.js');
    const { p, c, id } = fixture();
    c.card.data.alternate_greetings = ['One'];
    const saved = pending(p, id, edit(text('Two', 'alt:0')));
    const draft = adjustmentChat(saved, id).preview;
    c.card.data.extensions.creative_studio = { openingIllustrations: { version: 1, entries: { 'alt:0': { id: 'art', sourceText: 'One' } } } };
    assert.throws(() => validateAdjustment(saved, id, draft), /alt:0/);
    c.links.lorebooks = [];
    const staged = pending(p, id, { ...move, newBook: 'Voyages' });
    c.links.lorebooks.push('sea');
    assert.throws(() => validateAdjustment(staged, id, adjustmentChat(staged, id).preview), /linked/);
});

test('apply preserves slot identity, unrelated edits and lore settings while allocating fresh UIDs', async () => {
    const { applyAdjustment } = await import('../src/core/character-adjustment.js');
    const { p, id, c } = fixture(), d = c.card.data;
    d.alternate_greetings = ['Same', 'Same'];
    d.extensions.extra = { custom: true };
    d.extensions.creative_studio = { openingIllustrations: { version: 1, entries: {
        'alt:0': { id: 'a', sourceText: 'Same' }, 'alt:1': { id: 'b', sourceText: 'Same' },
    } } };
    p.media.push({ id: 'photo' });
    const old = { uid: 3, comment: 'Boat', key: ['boat'], content: 'Was afloat', constant: true, extra: 7 };
    p.lorebooks[0].data.entries = { 3: old, 4: { ...old, uid: 4 } };
    const saved = pending(p, id, edit(text('Changed', 'alt:0'), text('Same', 'newGreeting:0'), text('Hi', 'first_mes'),
        text('Once', 'scenario'), text('Dialogue', 'mes_example'), { ...entry, target: 'entry:3' }, entry, { ...entry, target: 'newEntry:2', comment: 'Two' }));
    d.personality = 'Manual';
    const before = structuredClone(saved);
    const next = applyAdjustment(saved, id, adjustmentChat(saved, id).preview);
    assert.deepEqual(next.characters[0].card.data, { ...d, first_mes: 'Hi', scenario: 'Once', mes_example: 'Dialogue', alternate_greetings: ['Changed', 'Same', 'Same'] });
    assert.deepEqual(next.media, p.media);
    assert.deepEqual(next.characters[0].links, c.links);
    const entries = next.lorebooks[0].data.entries;
    assert.deepEqual(entries[3], { ...old, comment: entry.comment, key: entry.key, content: entry.content });
    assert.deepEqual(entries[4], p.lorebooks[0].data.entries[4]);
    assert.deepEqual(Object.values(entries).map(e => e.uid), [0, 1, 3, 4]);
    assert.deepEqual(saved, before);
});

test('each approval is one independent undo step, including book creation and linking', async () => {
    const { createStore } = await import('../src/core/store.js');
    const { approveAdjustment } = await import('../src/ui/adjustment-actions.js');
    for (const create of [false, true]) {
        const { p, c, id } = fixture();
        if (create) c.links.lorebooks = [];
        const store = createStore(pending(p, id, create ? { ...move, newBook: 'Voyages' } : move), { sticky: ['adjustmentChats'] });
        const draft = adjustmentChat(store.get(), id).preview;
        approveAdjustment(store, id, draft);
        assert.throws(() => approveAdjustment(store, id, draft));
        const applied = store.get();
        assert.equal(applied.history.length, 1);
        assert.equal(applied.history[0].actor, 'ai');
        assert.equal(applied.characters[0].card.data.description, draft.changes[0].after);
        assert.equal(applied.characters[0].links.lorebooks[0], applied.lorebooks.at(-1).id);
        assert.equal(Object.keys(applied.lorebooks.at(-1).data.entries).length, 1);
        store.update(q => pending(q, id, edit(text('Shy', 'personality'))), 'review', { history: false });
        approveAdjustment(store, id, adjustmentChat(store.get(), id).preview);
        store.undo();
        assert.deepEqual(store.get().characters, applied.characters);
        store.undo();
        assert.deepEqual(store.get().characters, p.characters);
        assert.deepEqual(store.get().lorebooks, p.lorebooks);
        assert.equal(adjustmentChat(store.get(), id).preview, null);
        store.redo();
        assert.deepEqual(store.get().characters, applied.characters);
        assert.deepEqual(store.get().lorebooks, applied.lorebooks);
        assert.equal(adjustmentChat(store.get(), id).preview, null);
        store.redo();
        assert.equal(store.get().characters[0].card.data.personality, 'Shy');
    }
});

test('a clarification cannot turn a requested move into a standalone removal', () => {
    const { p, c, id } = fixture();
    p.lorebooks.push({ id: 'a', name: 'A', data: { entries: {} } });
    c.links.lorebooks.push('a');
    const request = 'Move the shipwreck from Description to a lorebook';
    const source = captureAdjustment(p, id, request);
    assert.equal(source.book, null);
    const clarified = withAdjustment(p, id, [{ role: 'user', text: request }, { role: 'assistant', text: 'Which book?' }], null);
    const selected = captureAdjustment(clarified, id, 'Grey Shoals');
    assert.throws(() => reviseAdjustment(selected, edit(text('Shorter'))), /move/i);
    const draft = reviseAdjustment(selected, move);
    assert.equal(draft.destination.id, 'sea');
    const discarded = withAdjustment(clarified, id, [{ role: 'decision', text: 'Discarded changes' }], null);
    assert.equal(reviseAdjustment(captureAdjustment(discarded, id, 'Rewrite'), edit(text('Shorter'))).mode, 'edit');
});
