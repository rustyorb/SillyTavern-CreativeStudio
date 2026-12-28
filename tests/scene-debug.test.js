import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneHistory, traceScene } from '../src/st/scene-debug.js';
import { runStructured } from '../src/ai/gateway.js';
import { getTask } from '../src/ai/tasks.js';

const snapshot = { avatar: 'mara.png', chatId: 'private-chat', messages: [{ text: 'private-dialogue' }] };
function session(t) {
    const items = new Map();
    const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
        getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), removeItem: key => items.delete(key),
    } });
    t.after(() => original ? Object.defineProperty(globalThis, 'sessionStorage', original) : delete globalThis.sessionStorage);
    return items;
}

test('debug keeps five newest attempts in this tab, isolated by account, avatar and chat', async t => {
    const items = session(t);
    for (let i = 0; i < 7; i++) await traceScene('More', snapshot, async trace => {
        trace.handle = 'account'; trace.imageModel = `editor-${i}`;
    });
    const history = sceneHistory('account', snapshot);
    assert.deepEqual(history.entries.map(e => e.imageModel), ['editor-6', 'editor-5', 'editor-4', 'editor-3', 'editor-2']);
    assert.equal(sceneHistory('other', snapshot).entries.length, 0);
    for (const patch of [{ avatar: 'other.png' }, { chatId: 'other' }]) assert.equal(sceneHistory('account', { ...snapshot, ...patch }).entries.length, 0);
    assert.equal(sceneHistory(null, snapshot), null);
    assert.doesNotMatch(JSON.stringify(history.entries), /private-|mara.png|account/);
    history.clear();
    assert.equal(items.size, 0);
    sessionStorage.setItem = () => { throw Error('quota'); };
    assert.equal(await traceScene('More', snapshot, async trace => { trace.handle = 'account'; return 42; }), 42);
});

test('failed scene diagnostics keep finish and usage but never payloads, reasoning text or provider errors', async t => {
    const items = session(t);
    const ctx = { mainApi: 'openai', getChatCompletionModel: () => 'deepseek-v4-flash',
        chatCompletionSettings: { chat_completion_source: 'deepseek', show_thoughts: true, proxy_password: 'private-password' },
        ChatCompletionService: {
            presetToGeneratePayload: (_, __, overrides) => ({ chat_completion_source: 'deepseek', ...overrides }),
            sendRequest: async () => ({ choices: [{ finish_reason: 'length', message: { content: 'private-invalid', reasoning_content: 'private-thoughts' } }],
                usage: { completion_tokens: 2400, completion_tokens_details: { reasoning_tokens: 2300 }, other: 'private-usage' } }),
        } };
    const attempt = () => traceScene('More', snapshot, async trace => {
        trace.handle = 'account'; trace.stage = 'Scene facts';
        return runStructured(ctx, { ...getTask('media.sceneUpdate'), user: 'private-chat', system: 'private-prompt', disableReasoning: true, trace });
    });
    await assert.rejects(attempt(), /complete JSON/);
    ctx.ChatCompletionService.sendRequest = async () => { throw Error('private-error'); };
    await assert.rejects(attempt(), /private-error/);
    const [error, failed] = sceneHistory('account', snapshot).entries;
    assert.equal(error.status, 'Failed');
    assert.match(failed.problem, /JSON/);
    assert.equal(failed.calls[0].finish, 'length');
    assert.equal(failed.calls[0].reasoningTokens, 2300);
    assert.equal(failed.calls[0].reasoningReturned, true);
    assert.equal(failed.calls[0].includeReasoning, false);
    assert.equal(failed.calls[0].chatReasoning, true);
    ctx.ChatCompletionService.presetToGeneratePayload = (_, __, overrides) => ({ ...overrides, chat_completion_source: 'deepseek', include_reasoning: true });
    ctx.ChatCompletionService.sendRequest = async () => ({ choices: [{ finish_reason: 'private-marker', message: { content: '' } }] });
    await assert.rejects(attempt(), /complete JSON/);
    const [call] = sceneHistory('account', snapshot).entries[0].calls;
    assert.equal(call.includeReasoning, true);
    assert.equal(call.reasoningReturned, false);
    assert.doesNotMatch(JSON.stringify([...items.values()]), /private-|proxy_password/);
});
