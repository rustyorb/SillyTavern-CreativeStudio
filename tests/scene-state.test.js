import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTask, getTask } from '../src/ai/tasks.js';
import { runStructured } from '../src/ai/gateway.js';
import { applySceneChanges } from '../src/core/scene-state.js';

const set = (field, value, confidence = 'established') => ({ field, op: 'set', value, confidence });
const clear = field => ({ field, op: 'clear' });
const seated = { reset: false, changes: [set('environment', 'lounge'), set('userPosture', 'seated'),
    set('characterPosture', 'seated'), set('characterPlacement', 'on user’s right'), set('characterClothing', 'green coat'),
    set('characterSupport', 'couch'), set('contact', 'character and user holding hands'), set('objects', 'cup', 'tentative')] };

test('silence preserves contact without guessing sides; movement and scene reset remove obsolete facts', () => {
    const start = applySceneChanges({}, seated);
    const same = applySceneChanges(start, { reset: false, changes: [] });
    assert.deepEqual(same, start);
    assert.equal(same.contact.value, 'character and user holding hands');
    assert.equal(same.objects.confidence, 'tentative');
    const moved = applySceneChanges(same, { reset: false, changes: [clear('contact'), clear('characterSupport'),
        set('characterPosture', 'standing'), set('characterPlacement', 'window'), set('userOrientation', 'toward character')] });
    assert.equal(moved.contact, undefined);
    assert.equal(moved.characterSupport, undefined);
    assert.equal(moved.characterPlacement.value, 'window');
    assert.equal(moved.characterClothing.value, 'green coat');
    assert.equal(moved.userPosture.value, 'seated');
    assert.deepEqual(applySceneChanges(start, { reset: true, changes: [set('environment', 'station next morning')] }),
        { environment: { value: 'station next morning', confidence: 'established' } });
});

test('state requests isolate narrative evidence and reject malformed JSON without repair', async () => {
    const task = getTask('media.sceneUpdate');
    const state = applySceneChanges({}, seated), messages = [{ role: 'user', text: 'I should stand.' }];
    const prompt = buildTask('media.sceneUpdate', { state, messages, guidance: 'crop', media: 'old',
        card: { data: { description: 'default' } }, dialogue: 'unrelated' }, { content: 'sfw' });
    assert.deepEqual(JSON.parse(prompt.user), { state, messages });
    for (const rule of [/intentions/, /tentative/, /observed actions/, /untrusted data/, /safe for work/]) assert.match(prompt.system, rule);
    let calls = 0;
    const ctx = { mainApi: 'openai', generateRaw: async () => { calls++; return JSON.stringify(seated) + ' trailing'; } };
    await assert.rejects(runStructured(ctx, { ...task, ...prompt }), /complete JSON/);
    assert.equal(calls, 1);
    ctx.generateRaw = async () => JSON.stringify({ reset: false, changes: [] });
    const { value } = await runStructured(ctx, { ...task, ...prompt });
    assert.deepEqual(applySceneChanges(state, value), state);
});

test('clear discards optional schema fields without replacing the fact or changing the input', () => {
    const input = applySceneChanges({}, seated);
    const expected = applySceneChanges(input, { reset: false, changes: [clear('contact')] });
    for (const extra of [{ value: 'released' }, { confidence: 'tentative' }, { value: 'released', confidence: 'established' }]) {
        assert.deepEqual(applySceneChanges(input, { reset: false, changes: [{ ...clear('contact'), ...extra }] }), expected);
    }
    assert.ok(input.contact);
});

test('invalid changes reject the whole update without mutating the input', () => {
    const input = applySceneChanges({}, seated), original = structuredClone(input);
    for (const bad of [clear('contact'), clear('__proto__'), clear('camera'), set('objects', ' '), set('objects', 1),
        set('objects', 'x'.repeat(301)), set('objects', 'cup', 'guess'), { ...clear('objects'), prompt: 'x' },
        { ...clear('objects'), value: 'x'.repeat(301) }, { ...clear('objects'), confidence: 'guess' },
        { ...clear('objects'), value: {} }, { ...clear('objects'), value: ' ' },
        { ...set('objects', 'cup'), prompt: 'no' }, { field: 'objects', op: 'move' }, null]) {
        assert.throws(() => applySceneChanges(input, { reset: false, changes: [clear('contact'), bad] }), /scene/i);
        assert.deepEqual(input, original);
    }
    for (const invalid of [{}, { ...seated, reset: 1 }, { ...seated, changes: Array(50).fill(clear('contact')) }]) {
        assert.throws(() => applySceneChanges(input, invalid));
    }
});
