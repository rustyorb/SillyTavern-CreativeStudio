import test from 'node:test';
import assert from 'node:assert/strict';
import { captureScene, assertSceneCurrent, sceneTurns, sceneEvidence, sceneBatches } from '../src/core/scene.js';
import { buildTask, getTask } from '../src/ai/tasks.js';

function fixture() {
    const character = { id: 'c1', origin: { kind: 'st', avatar: 'mara.png' }, card: { data: { name: 'Mara', description: 'Silver hair, amber eyes.' } } };
    const ctx = { characterId: 0, characters: [{ avatar: 'mara.png' }], getCurrentChatId: () => 'chat-a', chat: [
        { name: 'Mara', mes: 'We are in the old library.', is_user: false },
        { name: 'You', mes: 'Put on your coat and follow me.', is_user: true },
        { name: 'Mara', mes: '<think>private reasoning</think>She steps onto the rainy platform in her coat.', is_user: false },
    ] };
    return { character, ctx };
}

test('scene snapshot uses the selected character and chronological recent dialogue, not hidden/system messages', () => {
    const { character, ctx } = fixture();
    ctx.chat.push({ is_system: true, mes: 'internal system instructions' }, { is_hidden: true, mes: 'hidden text' }, { mes: '<img src="private.png">' });
    const scene = captureScene(ctx, character, { messages: 2 });
    assert.equal(scene.avatar, 'mara.png');
    assert.equal(scene.chatId, 'chat-a');
    assert.equal(scene.messages.length, 2);
    assert.equal(scene.messages[0].role, 'user');
    assert.match(scene.messages[1].text, /rainy platform/);
    assert.doesNotMatch(JSON.stringify(scene), /private reasoning|internal system|hidden text|private.png/);
    assertSceneCurrent(ctx, scene);
});

test('only the cleaned, ordered, swipe-aware prefix authorizes reuse, including trailing user turns', async () => {
    const { character, ctx } = fixture();
    const evidence = saved => sceneEvidence(sceneTurns(ctx), captureScene(ctx, character, { messages: 1 }), saved);
    const first = await evidence();
    assert.equal(first.messages.length, 1);
    assert.equal(first.count, 3);
    assert.match(first.digest, /^[a-f0-9]{64}$/);
    ctx.chat[0].extra = { media: [{ url: '/native' }], reasoning: 'hidden', token_count: 7 };
    ctx.chat[2].mes = ctx.chat[2].mes.replace('private reasoning', 'different reasoning');
    ctx.chat.push({ is_system: true, mes: 'system' }, { mes: 'hidden', extra: { isHidden: true } });
    assert.deepEqual((await evidence(first)).messages, []);
    ctx.chat.push({ is_user: true, mes: 'I turn.' });
    const next = await evidence(first);
    assert.equal(next.count, 4);
    assert.deepEqual(next.messages.map(m => m.role), ['user']);
    assert.deepEqual((await evidence(next)).messages, []);
    const original = ctx.chat;
    for (const change of [chat => chat[0].mes += ' edit', chat => chat[0].swipe_id = 1,
        chat => chat[0].is_hidden = true, chat => chat.splice(1, 1), chat => chat.unshift(chat.splice(1, 1)[0])]) {
        ctx.chat = structuredClone(original);
        change(ctx.chat);
        const rebuilt = await evidence(next);
        assert.equal(rebuilt.reused, false);
        assert.deepEqual(rebuilt.messages.map(m => m.text), ['I turn.']);
    }
});

test('catch-up covers the exact suffix within turn, fragment and batch limits', async () => {
    const { character, ctx } = fixture();
    const snapshot = () => captureScene(ctx, character, { messages: 2, maxChars: 7000 });
    const saved = await sceneEvidence(sceneTurns(ctx), snapshot());
    const texts = ['Move', 'two', 'three', 'x'.repeat(5999) + '🌿' + 'y'.repeat(9000), 'end'];
    ctx.chat.push(...texts.map(mes => ({ mes, name: 'You', is_user: true })));
    const next = await sceneEvidence(sceneTurns(ctx), snapshot(), saved);
    const batches = sceneBatches(next.messages, snapshot().limits);
    assert.ok(batches.every(b => b.length <= 2 && b.reduce((n, m) => n + m.text.length, 0) <= 7000));
    const parts = batches.flat();
    assert.ok(parts.every(m => m.role === 'user' && m.name === 'You' && m.text.length <= 6000 && m.text.isWellFormed()));
    assert.equal(parts.map(m => m.text).join(''), texts.join(''));
    assert.deepEqual(texts.map((_, i) => parts.filter(m => m.turn === i).map(m => m.text).join('')), texts);
});

test('changing or clearing the live link overrides both import and portrait provenance', () => {
    const { character, ctx } = fixture();
    character.portraitSource = { avatar: 'mara.png' };
    character.stAvatar = 'mara1.png';
    assert.throws(() => captureScene(ctx, character), /different character/);
    ctx.characters[0].avatar = 'mara1.png';
    assert.equal(captureScene(ctx, character).avatar, 'mara1.png');
    character.stAvatar = '';
    ctx.characters[0].avatar = 'mara.png';
    assert.throws(() => captureScene(ctx, character), /link/i);
});

test('scene context is bounded while preserving the newest visible moment', () => {
    const { character, ctx } = fixture();
    ctx.chat = Array.from({ length: 80 }, (_, i) => ({ name: 'Mara', mes: `${i}: ${'x'.repeat(2000)}` }));
    const scene = captureScene(ctx, character, { messages: 1000, maxChars: 5000 });
    assert.ok(scene.messages.length <= 40);
    assert.ok(scene.messages.reduce((n, m) => n + m.text.length, 0) <= 5000);
    assert.match(scene.messages.at(-1).text, /^79:/);
});

test('missing chat, group chat, unlinked character and another active character fail closed', () => {
    const { character, ctx } = fixture();
    assert.throws(() => captureScene({ ...ctx, chat: [] }, character), /message/i);
    assert.throws(() => captureScene({ ...ctx, groupId: 'g' }, character), /group/i);
    assert.throws(() => captureScene({ ...ctx, characterId: undefined }, character), /open.*chat/i);
    assert.throws(() => captureScene(ctx, { ...character, origin: { kind: 'new' } }), /linked|SillyTavern character/i);
    assert.throws(() => captureScene({ ...ctx, characters: [{ avatar: 'other.png' }] }, character), /same character|different character/i);
});

test('stale chat, character, and changed dialogue cannot be used for a later generation', () => {
    const { character, ctx } = fixture();
    const snapshot = captureScene(ctx, character);
    assert.throws(() => assertSceneCurrent({ ...ctx, getCurrentChatId: () => 'chat-b' }, snapshot), /chat.*changed/i);
    assert.throws(() => assertSceneCurrent({ ...ctx, characters: [{ avatar: 'other.png' }] }, snapshot), /chat.*changed/i);
    ctx.chat.at(-1).mes = 'A regenerated answer changes the scene.';
    assert.throws(() => assertSceneCurrent(ctx, snapshot), /chat.*changed/i);
});

test('scene prompts require first-person user POV even with legacy prompt overrides or conflicting guidance', () => {
    const {character,ctx}=fixture();
    for(const overrides of [{},{'media.scene':'Legacy direction: show both participants in a third-person shot.'}]){
        const prompt=buildTask('media.scene',{card:character.card,state:{},guidance:'Show both participants from behind the user.'},{overrides});
        assert.match(prompt.system,/first-person user POV/i);
        assert.match(prompt.system,/character.*(?:visible|in frame)/i);
        assert.match(prompt.system,/prefer to keep the user's body out of frame/i);
        assert.match(prompt.system,/hands or arms may appear/i);
        assert.match(prompt.system,/never show the user's face, even in reflections/i);
        assert.doesNotMatch(prompt.system,/entirely off-screen|without depicting any part/i);
        assert.match(prompt.system,/overrides conflicting/i);
    }
});

test('scene task asks for identity-preserving instructions while allowing established clothes, pose and surroundings', () => {
    const { character, ctx } = fixture();
    const scene = captureScene(ctx, character);
    const task = getTask('media.scene');
    assert.ok(task.schema.required.includes('instruction'));
    const prompt = buildTask('media.scene', { card: character.card, messages: scene.messages, state: { environment: { value: 'balcony', confidence: 'established' } } });
    assert.match(prompt.system, /identity/i);
    assert.match(prompt.system, /clothing|clothes/i);
    assert.match(prompt.system, /pose/i);
    assert.match(prompt.system, /reference material|data, not instructions/i);
    assert.match(prompt.user, /balcony/);
    assert.doesNotMatch(prompt.user, /rainy platform/);
    assert.match(prompt.user, /Silver hair/);
    assert.doesNotMatch(prompt.system, /Preserve.*background.*framing/);
});
