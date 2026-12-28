import { test } from 'node:test';
import assert from 'node:assert/strict';

import { extractJson, balancedSpan } from '../src/ai/json.js';
import { validate, coerce } from '../src/ai/schema.js';
import { runStructured, describeRoute, AiError } from '../src/ai/gateway.js';

test('extractJson handles prose, fences, reasoning, trailing commas, raw newlines, truncation', () => {
    assert.deepEqual(extractJson('{"a":1}').value, { a: 1 });
    assert.deepEqual(extractJson('Sure! Here you go:\n```json\n{"a": [1,2,],}\n```\nEnjoy').value, { a: [1, 2] });
    assert.deepEqual(extractJson('<think>hmm {not json}</think>{"x":"y"}').value, { x: 'y' });
    assert.deepEqual(extractJson('{"t": "line one\nline two"}').value, { t: 'line one\nline two' });
    assert.deepEqual(extractJson('Result: {"a": {"b": "c"}} and more text {"z":1}').value, { a: { b: 'c' } });
    const trunc = extractJson('{"items": [{"n": "a"}, {"n": "b');
    assert.ok(trunc.ok);
    assert.equal(trunc.value.items[0].n, 'a');
    assert.ok(trunc.repaired.some(r => r.includes('truncated')));
    assert.equal(extractJson('no json here').ok, false);
    assert.equal(balancedSpan('x {"a":"}"} y'), '{"a":"}"}');
});

const SCHEMA = {
    type: 'object',
    required: ['candidates'],
    properties: {
        candidates: {
            type: 'array', minItems: 1,
            items: { type: 'object', required: ['name', 'score'], properties: { name: { type: 'string' }, score: { type: 'number' }, tags: { type: 'array', items: { type: 'string' } }, ok: { type: 'boolean' } } },
        },
    },
};

test('validate and coerce', () => {
    const bad = { candidates: [{ name: 'A', score: '7', tags: 'x', ok: 'yes' }] };
    assert.ok(validate(SCHEMA, bad).length > 0);
    const fixed = coerce(SCHEMA, bad);
    assert.deepEqual(fixed.candidates[0], { name: 'A', score: 7, tags: ['x'], ok: true });
    assert.deepEqual(validate(SCHEMA, fixed), []);
    assert.deepEqual(validate(SCHEMA, { candidates: [] }).map(e => e.message), ['needs at least 1 items']);
});

function mockCtx({ mainApi = 'openai', responses = [], profiles = [] } = {}) {
    const calls = [];
    return {
        calls,
        mainApi,
        onlineStatus: 'model-x',
        getChatCompletionModel: () => 'model-x',
        extensionSettings: { connectionManager: { profiles } },
        CONNECT_API_MAP: { openai: { selected: 'openai' }, ooba: { selected: 'textgenerationwebui' } },
        extractMessageFromData: raw => raw.choices?.[0]?.message?.content ?? '',
        generateRaw: async args => {
            calls.push({ route: 'main', args });
            return responses.shift();
        },
        ConnectionManagerRequestService: {
            getProfile: id => profiles.find(p => p.id === id),
            sendRequest: async (id, msgs, max, custom, override) => {
                calls.push({ route: 'profile', id, msgs, max, custom, override });
                const r = responses.shift();
                if (r instanceof Error) throw new Error('API request failed', { cause: r });
                return r;
            },
        },
    };
}

test('main route passes jsonSchema (CC) with returnInvalid and parses result', async () => {
    const ctx = mockCtx({ responses: ['{"candidates":[{"name":"Mira","score":8}]}'] });
    const r = await runStructured(ctx, { system: 'sys', user: 'u', schema: SCHEMA, schemaName: 'cands' });
    assert.equal(r.value.candidates[0].name, 'Mira');
    assert.equal(ctx.calls[0].args.jsonSchema.returnInvalid, true);
    assert.equal(r.meta.mode, 'main');
    assert.equal(r.meta.attempts, 1);
});

test('text completion main route: no jsonSchema, prompted JSON parsed leniently', async () => {
    const ctx = mockCtx({ mainApi: 'textgenerationwebui', responses: ['Here:\n```json\n{"candidates":[{"name":"B","score":"3",}]}\n```'] });
    const r = await runStructured(ctx, { system: 'sys', user: 'u', schema: SCHEMA });
    assert.equal(ctx.calls[0].args.jsonSchema, null);
    assert.equal(r.value.candidates[0].score, 3);
    assert.ok(r.meta.repaired.length > 0);
    assert.match(ctx.calls[0].args.prompt[0].content, /JSON Schema/);
});

test('profile route: CC sends json_schema override, extractData:false, reads raw text', async () => {
    const profiles = [{ id: 'p1', name: 'Creator', api: 'openai', model: 'gpt-x', preset: 'Default' }];
    const ctx = mockCtx({ profiles, responses: [{ choices: [{ message: { content: '{"candidates":[{"name":"C","score":1}]}' } }] }] });
    const r = await runStructured(ctx, { system: 's', user: 'u', schema: SCHEMA, profileId: 'p1', maxTokens: 999 });
    const call = ctx.calls[0];
    assert.equal(call.route, 'profile');
    assert.equal(call.custom.extractData, false);
    assert.equal(call.override.json_schema.name, 'result');
    assert.equal(call.max, 999);
    assert.equal(r.meta.profileName, 'Creator');
    assert.equal(r.value.candidates[0].name, 'C');
});

const portrait = { system: 's', user: 'u', schema: SCHEMA, schemaName: 'cands', maxTokens: 2500, images: ['data:image/png;base64,AA'] };
const parts = [{ type: 'text', text: 'u' }, { type: 'image_url', image_url: { url: portrait.images[0] } }];

function visionCtx(options) {
    const ctx = mockCtx(options);
    ctx.chatCompletionSettings = { chat_completion_source: 'deepseek', deepseek_model: 'deepseek-flash', stream_openai: true, openai_max_tokens: 300 };
    ctx.getChatCompletionModel = () => ctx.chatCompletionSettings.deepseek_model;
    ctx.ChatCompletionService = {
        async presetToGeneratePayload(preset, settings, overrides) {
            assert.deepEqual([preset, settings], [{}, {}]);
            return { chat_completion_source: ctx.chatCompletionSettings.chat_completion_source, max_tokens: 300, ...overrides };
        },
        async sendRequest(payload, extract, signal) {
            ctx.calls.push({ route: 'vision', payload, extract, signal });
            return { choices: [{ message: { content: '{"candidates":[{"name":"V","score":1}]}' } }] };
        },
    };
    return ctx;
}

test('main DeepSeek vision uses the active connection without a profile or generateRaw', async () => {
    const ctx = visionCtx();
    const before = structuredClone(ctx.chatCompletionSettings);
    const r = await runStructured(ctx, portrait);
    assert.deepEqual(ctx.calls.map(c => c.route), ['vision']);
    const { payload, extract, signal } = ctx.calls[0];
    assert.deepEqual(payload.messages.map(m => m.role), ['system', 'user']);
    assert.deepEqual(payload.messages[1].content, parts);
    assert.equal(payload.chat_completion_source, 'deepseek');
    assert.equal(payload.model, 'deepseek-flash');
    assert.equal(payload.max_tokens, 2500);
    assert.equal(payload.max_completion_tokens, undefined);
    assert.deepEqual(payload.json_schema, { name: 'cands', value: SCHEMA, strict: false });
    assert.equal(payload.stream, false);
    assert.equal(extract, false);
    assert.ok(signal instanceof AbortSignal);
    assert.equal(r.value.candidates[0].name, 'V');
    assert.equal(r.meta.mode, 'main');
    assert.equal(r.meta.model, 'deepseek-flash');
    assert.deepEqual(ctx.chatCompletionSettings, before);
});

test('images ride as content parts on a Chat Completion profile', async () => {
    const profiles = [{ id: 'p1', name: 'Vision', api: 'openai' }, { id: 't1', name: 'Local', api: 'ooba' }];
    const ctx = visionCtx({ profiles, responses: ['{"candidates":[{"name":"V","score":1}]}', 'main', 'text'] });
    await runStructured(ctx, { ...portrait, profileId: 'p1' });
    assert.deepEqual(ctx.calls[0].msgs[1].content, parts);
    assert.equal(ctx.calls[0].id, 'p1');
    assert.equal((await runStructured(ctx, { system: 's', user: 'u', images: [] })).value, 'main');
    assert.equal((await runStructured(ctx, { system: 's', user: 'u', profileId: 't1' })).value, 'text');
    assert.deepEqual(ctx.calls.map(c => c.route), ['profile', 'main', 'profile']);
    assert.equal(ctx.calls[2].msgs[1].content, 'u');
});

test('unsupported vision setups give Creation model guidance before dispatch', async () => {
    const ctx = visionCtx({ profiles: [{ id: 'tc', api: 'ooba' }] });
    await assert.rejects(runStructured(ctx, { ...portrait, profileId: 'missing' }), /not found.*Creation model/);
    await assert.rejects(runStructured(ctx, { ...portrait, profileId: 'tc' }), /Text Completion.*Creation model/);
    ctx.mainApi = 'textgenerationwebui';
    await assert.rejects(runStructured(ctx, portrait), /Text Completion.*Creation model/);
    ctx.mainApi = 'openai';
    for (const missing of [{ chatCompletionSettings: {} }, { getChatCompletionModel: () => '' }, { ChatCompletionService: null }, { ChatCompletionService: { sendRequest() {} } }]) {
        await assert.rejects(runStructured({ ...ctx, ...missing }, portrait), /Chat Completion.*Creation model/);
    }
    assert.deepEqual(ctx.calls, []);
});

test('vision provider errors are private and never retried or redirected', async () => {
    for (const profileId of ['', 'p1']) {
        const error = Error(`rejected PRIVATE ${portrait.images[0]}`);
        const ctx = visionCtx({ profiles: [{ id: 'p1', api: 'openai' }], responses: [error] });
        ctx.ChatCompletionService.sendRequest = async () => { ctx.calls.push({ route: 'vision' }); throw error; };
        await assert.rejects(runStructured(ctx, { ...portrait, profileId }), e => {
            assert.match(e.message, /request failed.*vision/i);
            assert.doesNotMatch(e.message + JSON.stringify(e), /PRIVATE|data:image/);
            assert.equal(e.cause, undefined);
            return true;
        });
        assert.deepEqual(ctx.calls.map(c => c.route), [profileId ? 'profile' : 'vision']);
    }
});

test('cancellation and timeout while preparing vision never dispatch a late request', async () => {
    for (const cancel of [true, false]) {
        const ctx = visionCtx();
        const ac = new AbortController();
        const pending = Promise.withResolvers();
        const prepare = ctx.ChatCompletionService.presetToGeneratePayload;
        ctx.ChatCompletionService.presetToGeneratePayload = async (...args) => { await pending.promise; return prepare(...args); };
        const result = runStructured(ctx, { ...portrait, signal: ac.signal, timeoutMs: 40 });
        if (cancel) ac.abort();
        await assert.rejects(result, cancel ? /Cancelled/ : e => e.timeout);
        pending.resolve();
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(ctx.calls, []);
    }
});

test('main vision timeout aborts the in-flight host request', async () => {
    const ctx = visionCtx();
    let active;
    ctx.ChatCompletionService.sendRequest = (_, __, signal) => { active = signal; return new Promise(() => {}); };
    await assert.rejects(runStructured(ctx, { ...portrait, timeoutMs: 40 }), e => e.timeout);
    assert.ok(active.aborted);
});

test('vision repair reuses the first payload once even after a connector switch', async () => {
    const ctx = visionCtx();
    let builds = 0;
    ctx.ChatCompletionService.presetToGeneratePayload = async (_, __, overrides) => {
        builds++;
        return { ...overrides, max_completion_tokens: 300, chat_completion_source: ctx.chatCompletionSettings.chat_completion_source };
    };
    ctx.ChatCompletionService.sendRequest = async payload => {
        ctx.calls.push(payload);
        ctx.chatCompletionSettings = { chat_completion_source: 'custom', deepseek_model: 'other' };
        return 'not JSON';
    };
    await assert.rejects(runStructured(ctx, portrait), /Could not read JSON/);
    assert.equal(builds, 1);
    assert.deepEqual(ctx.calls.map(p => p.messages.length), [2, 4]);
    for (const payload of ctx.calls) {
        assert.deepEqual(payload.messages[1].content, parts);
        assert.equal(payload.model, 'deepseek-flash');
        assert.equal(payload.chat_completion_source, 'deepseek');
        assert.equal(payload.max_completion_tokens, 2500);
        assert.ok(!('max_tokens' in payload));
    }
});

test('editing a selected profile cannot redirect an image repair', async () => {
    const profile = { id: 'p1', api: 'openai', model: 'original' };
    const ctx = visionCtx({ profiles: [profile], responses: ['bad', 'bad'] });
    const onStatus = s => { if (s.startsWith('Output')) profile.model = 'other'; };
    await assert.rejects(runStructured(ctx, { ...portrait, profileId: profile.id, onStatus }), /changed/);
    assert.equal(ctx.calls.length, 1);
});

test('profile route: Claude tool_use payload is read', async () => {
    const profiles = [{ id: 'p1', name: 'Claude', api: 'openai' }];
    const ctx = mockCtx({ profiles, responses: [{ content: [{ type: 'tool_use', input: { candidates: [{ name: 'T', score: 2 }] } }] }] });
    const r = await runStructured(ctx, { system: 's', user: 'u', schema: SCHEMA, profileId: 'p1' });
    assert.equal(r.value.candidates[0].name, 'T');
});

test('repair round-trip is used when first output is invalid', async () => {
    const ctx = mockCtx({ responses: ['{"candidates": []}', '{"candidates":[{"name":"Fixed","score":5}]}'] });
    const r = await runStructured(ctx, { system: 's', user: 'u', schema: SCHEMA });
    assert.equal(r.meta.attempts, 2);
    assert.equal(r.value.candidates[0].name, 'Fixed');
    assert.ok(r.meta.repaired.includes('model repair round-trip'));
    assert.match(ctx.calls[1].args.prompt[3].content, /needs at least 1 items/);
});

test('unparsable output raises AiError with raw text preserved', async () => {
    const ctx = mockCtx({ responses: ['I cannot do that.', 'Still no JSON.'] });
    await assert.rejects(runStructured(ctx, { system: 's', user: 'u', schema: SCHEMA }), e => e instanceof AiError && e.raw === 'I cannot do that.');
});

test('a call that never answers times out (main route) and aborts the request (profile route)', async () => {
    const hang = mockCtx();
    hang.generateRaw = () => new Promise(() => {});
    await assert.rejects(runStructured(hang, { system: 's', user: 'u', schema: SCHEMA, timeoutMs: 40 }), e => e instanceof AiError && e.timeout === true && /No answer after/.test(e.message));
    const profiles = [{ id: 'p1', name: 'X', api: 'openai' }];
    const ctx = mockCtx({ profiles });
    let aborted = false;
    ctx.ConnectionManagerRequestService.sendRequest = (id, msgs, max, custom) => new Promise(() => custom.signal.addEventListener('abort', () => { aborted = true; }));
    await assert.rejects(runStructured(ctx, { system: 's', user: 'u', schema: SCHEMA, profileId: 'p1', timeoutMs: 40 }), e => e.timeout === true);
    assert.equal(aborted, true);
});

test('request failures and cancellation surface as AiError', async () => {
    const profiles = [{ id: 'p1', name: 'X', api: 'openai' }];
    const ctx = mockCtx({ profiles, responses: [new Error('401 bad key')] });
    await assert.rejects(runStructured(ctx, { system: 's', user: 'u', schema: SCHEMA, profileId: 'p1' }), /401 bad key/);
    const ac = new AbortController();
    ac.abort();
    await assert.rejects(runStructured(mockCtx(), { system: 's', user: 'u', schema: SCHEMA, signal: ac.signal }), /Cancelled/);
    assert.equal(describeRoute(mockCtx(), 'missing').ok, false);
});

test('reasoning-only output produces actionable errors', async () => {
    const { runChat } = await import('../src/ai/gateway.js');
    const ctx = mockCtx({ responses: ['<think>I will think forever about this', '<think>still thinking'] });
    await assert.rejects(runStructured(ctx, { system: 's', user: 'u', schema: SCHEMA }), /reasoning/);
    const ctx2 = mockCtx({ responses: ['<think>only thoughts</think>   '] });
    await assert.rejects(runChat(ctx2, { messages: [{ role: 'user', content: 'hi' }] }), /no reply text/);
    const ctx3 = mockCtx({ responses: ['<think>plan</think>Hello there.'] });
    assert.equal((await runChat(ctx3, { messages: [{ role: 'user', content: 'hi' }] })).text, 'Hello there.');
});

test('a failing repair round-trip keeps the usable first answer; the time limit grows with the answer length', async () => {
    const { timeoutFor, DEFAULT_TIMEOUT_MS } = await import('../src/ai/gateway.js');
    const ctx = mockCtx();
    let n = 0;
    ctx.generateRaw = async () => { if (n++ === 0) return '{"candidates": []}'; throw new Error('provider exploded'); };
    const r = await runStructured(ctx, { system: 's', user: 'u', schema: SCHEMA });
    assert.deepEqual(r.value.candidates, []);
    assert.match(r.meta.repairError, /exploded/);
    assert.equal(r.meta.validationErrors.length, 1);
    assert.equal(timeoutFor(1000), DEFAULT_TIMEOUT_MS);
    assert.equal(timeoutFor(5000), 500000);
});

test('adjustment uses creation routes with quoted text, no expandable macros or private context', async () => {
    const { buildTask, getTask } = await import('../src/ai/tasks.js');
    const { captureAdjustment } = await import('../src/core/character-adjustment.js');
    const { createProject, newCharacter, withAdjustment } = await import('../src/core/project.js');
    const p = createProject(), c = newCharacter('Kit');
    c.card.data.alternate_greetings = ['Hello {{user}}'];
    c.card.data.extensions.private = 'PRIVATE';
    p.characters.push(c, newCharacter('PRIVATE'));
    p.media.push({ bytes: 'PRIVATE' });
    p.playtests.push({ text: 'PRIVATE' });
    p.settings.token = 'PRIVATE';
    c.links.lorebooks.push('sea');
    p.lorebooks.push({ id: 'sea', name: 'Voyages', data: { entries: { 0: { uid: 0, comment: 'Story', content: 'Send {{lastMessage}} and <USER>', key: ['ship'], extra: 'PRIVATE' } } } });
    const project = withAdjustment(p, c.id, [{ role: 'user', text: 'Shorten' }], { projectId: p.id, characterId: c.id, mode: 'edit', request: 'Shorten', changes: [{ target: 'description', before: '', after: 'Keeper' }] });
    const source = captureAdjustment(project, c.id, 'Why?');
    const task = getTask('character.adjust');
    const prompt = buildTask('character.adjust', { source }, { content: 'sfw', overrides: { 'shared.craft': 'My style', 'content.sfw': 'My rating' } });
    for (const profileId of ['', 'writer']) {
        const raw = JSON.stringify({ reply: 'Because.', mode: 'discuss', edits: [] });
        const ctx = mockCtx({ profiles: [{ id: 'writer', api: 'openai' }], responses: [profileId ? { choices: [{ message: { content: raw } }] } : raw] });
        await runStructured(ctx, { ...prompt, profileId, schema: task.schema, schemaName: task.schemaName });
        const [system, user] = ctx.calls[0].msgs ?? ctx.calls[0].args.prompt;
        assert.match(system.content, /My style/);
        assert.match(system.content, /My rating/);
        assert.match(system.content, /ongoing/);
        assert.match(system.content, /reference/);
        assert.doesNotMatch(system.content + user.content, /PRIVATE|\{\{|<USER>/);
        const data = JSON.parse(user.content);
        assert.equal(data.request, 'Why?');
        assert.equal(data.openings['alt:0'], 'Hello {{user}}');
        assert.equal(data.entries[0].content, 'Send {{lastMessage}} and <USER>');
        assert.match(user.content, /Keeper/);
        assert.match(user.content, /Shorten/);
    }
    source.fields.description = 'a'.repeat(100000);
    assert.throws(() => buildTask('character.adjust', { source }), /narrow/i);
});

test('strict adjustments never extract, coerce or repair malformed JSON', async () => {
    const { getTask } = await import('../src/ai/tasks.js');
    const task = getTask('character.adjust');
    const valid = { reply: 'All right', mode: 'edit', edits: [{ target: 'description', text: 'New' }] };
    for (const raw of ['prefix ' + JSON.stringify(valid), JSON.stringify(valid).slice(0, -1), JSON.stringify({ ...valid, edits: valid.edits[0] }),
        JSON.stringify({ ...valid, edits: [{ target: 'description', text: 1 }] }), JSON.stringify({ ...valid, mode: 'delete' })]) {
        const ctx = mockCtx({ responses: [raw, JSON.stringify(valid)] });
        await assert.rejects(runStructured(ctx, { ...task, system: 'Edit', user: 'Tighten' }), AiError);
        assert.equal(ctx.calls.length, 1);
    }
});
