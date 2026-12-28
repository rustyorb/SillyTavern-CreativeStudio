import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, newCharacter } from '../src/core/project.js';
import { createStore } from '../src/core/store.js';
import { generateNanoImage, setNanoSessionKey } from '../src/st/nanogpt.js';
import { illustrateScene } from '../src/st/scene-illustration.js';
import { sceneHistory, traceScene } from '../src/st/scene-debug.js';

function fixture() {
    const project = createProject('Scene test');
    const character = newCharacter('Mara');
    character.origin = { kind: 'st', avatar: 'mara.png' };
    character.avatarMediaId = 'original';
    project.characters = [character];
    project.media = [{ id: 'original', kind: 'image', url: '/mara.png' }];
    const store = createStore(project);
    const calls = [];
    const png = new Uint8Array([137,80,78,71,13,10,26,10]);
    const env = { storage: {
        loadMediaBytes: async () => { calls.push('portrait'); return png; },
        saveMedia: async () => { calls.push('save'); return 'user/files/scene.png'; },
    } };
    const ctx = { characterId: 0, characters: [{ avatar: 'mara.png' }], getCurrentChatId: () => 'chat-a', chat: [{ name: 'Mara', mes: 'She waits at the rainy platform in a black coat.' }] };
    const llm = async (_ctx, args) => {
        if (args.schemaName === 'scene_update') {
            calls.push('update');
            assert.equal(args.strict, true);
            return { value: { reset: false, changes: [{ op: 'set', field: 'environment', value: 'rainy platform', confidence: 'established' }] } };
        }
        calls.push('llm'); assert.match(args.user, /rainy platform/); return { value: { scene: 'Rainy railway platform.', instruction: 'Use the attached portrait as the identity reference. Put her in a black coat at the rainy platform.' }, meta: { model: 'text-model' } }; };
    const generate = async args => { calls.push('image'); assert.deepEqual(args.reference, png); assert.match(args.instruction, /black coat/); return { bytes: png, positive: args.instruction, model: 'image-model' }; };
    const run = options => illustrateScene({ projectId: project.id, characterId: character.id, store, env, ctx, runLlm: llm, generate, ...options });
    return { project, character, store, env, ctx, calls, run, llm, png };
}

function remembered(t, tabOnly = false) {
    const f = fixture(), items = new Map(), statuses = [];
    const storage = { getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
    const install = (object, key, value) => {
        const descriptor = Object.getOwnPropertyDescriptor(object, key);
        Object.defineProperty(object, key, { configurable: true, value });
        t.after(() => descriptor ? Object.defineProperty(object, key, descriptor) : delete object[key]);
    };
    if (tabOnly) install(navigator, 'locks', undefined);
    install(globalThis, navigator.locks ? 'localStorage' : 'sessionStorage', storage);
    f.account = 'fixture';
    f.ctx.getRequestHeaders = () => ({});
    t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, '/api/users/me');
        return Response.json({ handle: f.account });
    });
    const run = f.run;
    f.run = options => run({ onStatus: text => statuses.push(text), ...options });
    return Object.assign(f, { items, statuses, storage, saved: () => JSON.parse([...items.values()][0]) });
}

test('scene debug identifies rejected rules without retaining model data or retrying', async t => {
    const f = remembered(t, true);
    const snapshot = { avatar: 'mara.png', chatId: 'chat-a' };
    const set = { field: 'contact', op: 'set', value: 'private-value', confidence: 'established' };
    const clear = { field: 'contact', op: 'clear' };
    for (const [changes, problem] of [
        [[{ ...set, confidence: 'private-guess' }], '$.changes[0].confidence: unsupported choice'],
        [[{ ...set, field: 'private-field' }], '$.changes[0].field: unsupported choice'],
        [[set, clear], '$.changes[1].field: duplicate field'],
        [[{ ...clear, value: 'private-extra', reason: 'private-reason' }], '$.changes[0]: extra fields on clear'],
        [[{ ...set, confidence: undefined }], '$.changes[0].confidence: missing confidence'],
        [[{ ...set, value: 'x'.repeat(301) }], '$.changes[0].value: value too long'],
    ]) {
        f.ctx.generateRaw = async () => JSON.stringify({ reset: false, changes });
        await assert.rejects(traceScene('More', snapshot, trace => f.run({ runLlm: undefined, trace })), /Scene analysis stopped/);
        const [entry] = sceneHistory(f.account, snapshot).entries;
        assert.equal(entry.problem, problem);
        assert.equal(entry.callCount, 1);
        assert.doesNotMatch(JSON.stringify([...f.items.values()]), /private-|rainy platform/);
    }
    assert.ok(f.calls.every(call => call === 'portrait'));
    assert.equal(f.items.size, 1);
});

test('concurrent analysis is excluded and stale work cannot publish or submit', async t => {
    const f = remembered(t);
    await f.run();
    const first = f.saved();
    f.ctx.chat.push(...Array.from({ length: 13 }, () => ({ mes: 'dialogue' })));
    f.env.confirm = async () => true;
    const ac = new AbortController();
    const started = Promise.withResolvers(), delayed = Promise.withResolvers();
    const pending = f.run({ signal: ac.signal, runLlm: () => { started.resolve(); return delayed.promise; } });
    await started.promise;
    await assert.rejects(f.run(), /already/i);
    ac.abort(); delayed.resolve({ value: { reset: true, changes: [] } });
    await assert.rejects(pending, /cancel/i);
    for (const change of [() => f.ctx.chat[0].mes += ' edited', () => f.account = 'other',
        () => f.store.get().media[0].url = '/new', () => f.store.reset(createProject('other'))]) {
        await assert.rejects(f.run({ runLlm: async () => { change(); return { value: { reset: true, changes: [] } }; } }), /changed|project|portrait|target/i);
        f.account = 'fixture';
        f.ctx.chat[0].mes = 'She waits at the rainy platform in a black coat.';
        if (f.store.get().media.length) f.store.get().media[0].url = '/mara.png';
        assert.deepEqual(f.saved(), first);
    }
    assert.equal(f.calls.filter(c => c === 'image').length, 1);
});

test('tab-only and failed persistence are disclosed without losing a valid illustration', async t => {
    const f = remembered(t, true);
    assert.match((await f.run()).warning, /this tab/i);
    const first = f.saved();
    f.ctx.chat.push({ mes: 'more' });
    f.storage.setItem = () => { throw Error('quota'); };
    assert.match((await f.run()).warning, /not saved/i);
    assert.deepEqual(f.saved(), first);
    f.account = null;
    assert.match((await f.run()).warning, /not saved/i);
    assert.equal(f.items.size, 1);
});

test('a chat change during consent or account switch between batches stops further disclosure', async t => {
    const f = remembered(t);
    await f.run();
    const saved = f.saved();
    f.ctx.chat.push(...Array.from({ length: 15 }, () => ({ mes: 'new turn' })));
    f.env.confirm = async () => { f.ctx.chat[0].swipe_id = 1; return true; };
    await assert.rejects(f.run(), /changed/i);
    assert.equal(f.calls.filter(c => c === 'update').length, 1);
    f.ctx.chat[0].swipe_id = 0;
    f.env.confirm = async () => true;
    let batches = 0;
    await assert.rejects(f.run({ runLlm: async () => {
        batches++; f.account = 'other';
        return { value: { reset: false, changes: [] } };
    } }), /account changed/i);
    assert.equal(batches, 1);
    assert.deepEqual(f.saved(), saved);
});

test('digest failure falls back to the bounded window without overwriting the checkpoint', async t => {
    const f = remembered(t);
    await f.run();
    const saved = f.saved();
    t.mock.method(crypto.subtle, 'digest', async () => { throw Error('unavailable'); });
    f.ctx.chat.push({ mes: 'new turn' });
    const result = await f.run({ messages: 1, runLlm: async (ctx, args) => {
        if (args.schemaName === 'scene_update') {
            const input = JSON.parse(args.user);
            assert.deepEqual(input.state, {});
            assert.deepEqual(input.messages.map(m => m.text), ['new turn']);
        }
        return f.llm(ctx, args);
    } });
    assert.match(result.warning, /not saved/);
    assert.deepEqual(f.saved(), saved);
});

test('ordered catch-up is consented, atomic, and reusable after a failed render', async t => {
    const f = remembered(t), inputs = [], directions = [], confirmations = [];
    f.store.get().settings.creationProfileId = 'creation';
    let consent, failSecond = false, paid = 0;
    f.env.confirm = async (_, text) => { confirmations.push(text); return consent; };
    const run = () => f.run({ runLlm: async (_ctx, req) => {
        assert.equal(req.profileId, 'creation');
        if (req.schemaName === 'scene_illustration') {
            directions.push(req.user);
            return { value: { scene: 'View', instruction: 'Use portrait' } };
        }
        assert.equal(req.strict, true);
        const input = JSON.parse(req.user);
        inputs.push(input);
        const first = input.messages[0].text;
        if (failSecond && first === 'talk 12') return { value: { reset: false, changes: [{ op: 'clear', field: 'unknown' }] } };
        const value = input.messages.some(m => m.text.includes('platform')) ? 'platform' : first.includes('move') ? 'balcony' : null;
        return { value: { reset: false, changes: value ? [{ op: 'set', field: 'environment', value, confidence: 'established' }] : [] } };
    }, generate: async () => {
        if (++paid === 2) throw Error('render failed');
        return { bytes: f.png };
    } });
    f.ctx.chat.unshift(...Array.from({ length: 12 }, (_, i) => ({ mes: `old ${i}` })));
    await run();
    assert.equal(inputs[0].messages.length, 12);
    assert.equal(inputs[0].messages[0].text, 'old 1');
    assert.deepEqual(inputs[0].state, {});
    assert.equal(confirmations.length, 0);
    const checkpoint = f.saved();
    const gap = Array.from({ length: 15 }, (_, i) => i ? `talk ${i}` : 'move to balcony');
    f.ctx.chat.push(...gap.map(mes => ({ mes })));
    for (consent of [false, undefined]) await assert.rejects(run(), /cancel/i);
    assert.match(confirmations[0], /15 new messages.*2 text requests.*one for image direction.*one paid image/);
    assert.deepEqual([inputs.length, directions.length, paid], [1, 1, 1]);
    consent = true; failSecond = true;
    await assert.rejects(run(), /2\/2.*No image/);
    assert.deepEqual(f.saved(), checkpoint);
    assert.deepEqual([directions.length, paid], [1, 1]);
    failSecond = false;
    await assert.rejects(run(), /render failed/);
    assert.equal(paid, 2);
    assert.deepEqual(inputs.slice(1, 3), inputs.slice(3));
    assert.deepEqual(inputs.slice(3).map(i => i.messages.length), [12, 3]);
    assert.deepEqual(inputs.slice(3).flatMap(i => i.messages.map(m => m.text)), gap);
    assert.equal(inputs[3].state.environment.value, 'platform');
    assert.equal(inputs[4].state.environment.value, 'balcony');
    assert.match(directions[1], /balcony/);
    assert.doesNotMatch(directions[1], /talk 12|platform/);
    assert.equal(f.saved().state.environment.value, 'balcony');
    f.storage.setItem = () => { throw Error('unexpected rewrite'); };
    await run();
    assert.deepEqual([inputs.length, directions.length, paid], [5, 3, 3]);
    assert.doesNotMatch(f.statuses.at(-1), /not saved/);
});

test('legacy direction and prior output cannot rewrite posture or invent contact sides', async t => {
    const f = remembered(t), payloads = [];
    f.ctx.extensionSettings = { creativeStudio: { prompts: { 'media.scene': 'Legacy framing' } } };
    f.ctx.chat[0].mes = 'Fixture evidence only';
    const facts = { userPosture: 'seated', characterPosture: 'seated', characterPlacement: 'on your right',
        contact: 'Mara holds the user’s hand', characterClothing: 'green coat' };
    setNanoSessionKey('fixture', f.ctx);
    const fetcher = async (url, opts) => {
        if (url.endsWith('/endpoints')) return Response.json({ id: 'editor', architecture: { input_modalities: ['text', 'image'] } });
        assert.ok(url.endsWith('/images'));
        payloads.push(JSON.parse(opts.body));
        return Response.json({ data: [{ b64_json: 'iVBORw0KGgo=' }] });
    };
    let updates = 0;
    for (const guidance of ['close crop', 'wide crop']) {
        const result = await f.run({ guidance, runLlm: async (_, req) => {
            if (req.schemaName === 'scene_update') {
                updates++;
                assert.doesNotMatch(req.user, /crop|Legacy/);
                return { value: { reset: false, changes: Object.entries(facts).map(([field, value]) =>
                    ({ field, value, op: 'set', confidence: 'established' })) } };
            }
            for (const rule of [/Legacy framing/, /alone governs staging/, /who touches whom/, /first-person user POV/, /never show the user's face/]) assert.match(req.system, rule);
            for (const text of [...Object.values(facts), guidance]) assert.ok(req.user.includes(text));
            assert.doesNotMatch(req.user, /Fixture evidence|wrong pose|left hand/);
            return { value: { scene: 'wrong pose', instruction: 'Both seated. Mara holds the user’s hand on your right.' } };
        }, generate: args => generateNanoImage({ ...args, ctx: f.ctx, settings: { nanoModel: 'editor' }, fetcher,
            prepare: async bytes => {
                assert.equal(bytes, f.png);
                return { dataUrl: 'data:image/png;base64,iVBORw0KGgo=', width: 512, height: 768, mime: 'image/png', bytes };
            } }) });
        const body = payloads.at(-1);
        assert.equal(body.prompt, result.media.prompt);
        assert.match(body.prompt, /seated.*Mara holds the user’s hand/);
        assert.match(body.prompt, /first-person user POV/);
        assert.match(body.prompt, /never show the user's face/);
        assert.deepEqual(body.input_references, ['data:image/png;base64,iVBORw0KGgo=']);
        assert.doesNotMatch(JSON.stringify(body), /Fixture evidence|characterPosture/);
        assert.equal(f.saved().state.contact.value, facts.contact);
    }
    assert.equal(updates, 1);
    assert.equal(payloads.length, 2);
});

test('live scene requests disable reasoning locally on both main and profile Chat Completion', async () => {
    for (const [profileId, show_thoughts] of [['', true], ['', false], ['writer', false]]) {
        const f = fixture(), requests = [];
        f.store.update(p => ({ ...p, settings: { ...p.settings, creationProfileId: profileId } }));
        const settings = Object.freeze({ chat_completion_source: 'deepseek', show_thoughts });
        const answer = ({ include_reasoning, json_schema }, max) => {
            requests.push([json_schema.name, include_reasoning, max]);
            return JSON.stringify(json_schema.name === 'scene_update'
                ? { reset: false, changes: [{ field: 'contact', op: 'clear', value: 'released', confidence: 'established' }] }
                : { scene: 'Platform', instruction: 'Show her black coat.' });
        };
        Object.assign(f.ctx, {
            mainApi: 'openai', chatCompletionSettings: settings, getChatCompletionModel: () => 'deepseek-flash',
            generateRaw: args => answer({ json_schema: args.jsonSchema, include_reasoning: settings.show_thoughts }, args.responseLength),
            ChatCompletionService: {
                presetToGeneratePayload: (_, __, overrides) => ({ chat_completion_source: 'deepseek', include_reasoning: true, ...overrides }),
                sendRequest: payload => answer(payload, payload.max_tokens),
            },
            ConnectionManagerRequestService: {
                getProfile: () => ({ mode: 'cc', api: 'deepseek' }),
                sendRequest: (id, msgs, max, custom, override) => answer({ include_reasoning: true, ...override }, max),
            },
        });
        await f.run({ runLlm: undefined });
        assert.deepEqual(requests, [['scene_update', false, 2400], ['scene_illustration', false, 1600]]);
        assert.equal(f.ctx.chatCompletionSettings, settings);
    }
});

test('one action loads the original portrait, runs the LLM, edits with its instructions and saves a scene, not an avatar', async () => {
    const f = fixture();
    const result = await f.run();
    assert.deepEqual(f.calls, ['portrait', 'update', 'llm', 'image', 'save']);
    assert.equal(f.store.get().characters[0].avatarMediaId, 'original');
    assert.equal(result.media.purpose, 'scene');
    assert.equal(result.media.referenceMediaId, 'original');
    assert.equal(result.media.scene.chatId, 'chat-a');
    assert.equal(result.media.scene.description, 'Rainy railway platform.');
    assert.equal(f.store.get().media.length, 2);
    f.store.undo();
    assert.equal(f.store.get().media.length, 1);
    assert.equal(f.store.get().characters[0].avatarMediaId, 'original');
});

test('chat framing permits natural contact but hides the user face even when the LLM staging conflicts',async()=>{
    const f=fixture();let sent;
    const result=await f.run({runLlm:async(_ctx,args)=>{
        if (args.schemaName === 'scene_update') return f.llm(_ctx, args);
        assert.match(args.system,/first-person user POV/i);
        return {value:{scene:'Mara hands the viewer an umbrella.',instruction:'Use the portrait as identity reference. Show Mara and the user from behind the user.'}};
    },generate:async args=>{sent=args.instruction;return {bytes:f.png}}});
    assert.match(sent,/first-person user POV/i);assert.match(sent,/hands or arms may appear/i);
    assert.match(sent,/never show the user's face/i);assert.match(sent,/overrides conflicting/i);
    assert.match(sent,/crop|obscure/i);assert.doesNotMatch(sent,/entirely off-screen/i);
    assert.equal(result.instruction,sent);assert.equal(result.media.prompt,sent);assert.ok(sent.length<=12000);
    assert.equal(f.store.get().characters[0].avatarMediaId,'original');
});

test('maximum valid LLM instructions still fit the image API bound with the fixed POV rule appended',async()=>{
    const f=fixture();let length;
    await f.run({runLlm:async(ctx, args)=>args.schemaName === 'scene_update' ? f.llm(ctx, args) : ({value:{scene:'Platform',instruction:'x'.repeat(8000)}}),generate:async args=>{length=args.instruction.length;assert.match(args.instruction,/first-person user POV/);return {bytes:f.png}}});
    assert.ok(length>8000&&length<=12000);
});

test('missing portrait or changed chat fails before a paid image request', async () => {
    const f = fixture();
    f.store.get().characters[0].avatarMediaId = '';
    await assert.rejects(f.run(), /portrait/i);
    assert.deepEqual(f.calls, []);
    const g = fixture();
    await assert.rejects(g.run({ runLlm: async (...args) => { const r = await g.llm(...args); g.ctx.chat.push({ mes: 'The scene changed.' }); return r; } }), /chat.*changed/i);
    assert.deepEqual(g.calls, ['portrait', 'update']);
});

test('invalid or whitespace-only LLM output is never submitted to the image provider', async () => {
    for (const value of [{}, { scene: 'x', instruction: '  ' }, { scene: 'x', instruction: 'x'.repeat(8001) }]) {
        const f = fixture();
        await assert.rejects(f.run({ runLlm: async (ctx, args) => args.schemaName === 'scene_update' ? f.llm(ctx, args) : ({ value }) }), /instruction|scene/i);
        assert.deepEqual(f.calls, ['portrait', 'update']);
    }
});

test('cancelled jobs and portrait changes do not generate or attach an unrelated result', async () => {
    const f = fixture();
    const ac = new AbortController(); ac.abort();
    await assert.rejects(f.run({ signal: ac.signal }), /cancel/i);
    assert.deepEqual(f.calls, []);
    const g = fixture();
    await assert.rejects(g.run({ runLlm: async (...args) => { const r = await g.llm(...args); g.store.get().characters[0].avatarMediaId = 'new'; return r; } }), /portrait.*changed/i);
    assert.deepEqual(g.calls, ['portrait', 'update']);
    const relink = fixture();
    await assert.rejects(relink.run({ runLlm: async (...args) => {
        const r = await relink.llm(...args);
        relink.store.get().characters[0].stAvatar = 'different.png';
        return r;
    } }), /link.*changed/i);
    assert.deepEqual(relink.calls, ['portrait', 'update']);
    const h = fixture();
    await assert.rejects(h.run({ generate: async () => { h.ctx.getCurrentChatId = () => 'chat-b'; return { bytes: h.png }; } }), /chat.*changed/i);
    assert.equal(h.store.get().media.length, 1);
});

test('ownership checks refresh the real ST context instead of retaining its snapshot wrapper', async () => {
    const f = fixture();
    let active = f.ctx;
    globalThis.SillyTavern = { getContext: () => ({ ...active }) };
    try {
        await assert.rejects(f.run({ ctx: undefined, runLlm: async (...args) => {
            const result = await f.llm(...args);
            active = { ...f.ctx, characterId: 1, characters: [{ avatar: 'mara.png' }, { avatar: 'other.png' }] };
            return result;
        } }), /chat.*changed/i);
        assert.ok(!f.calls.includes('image'));
    } finally { delete globalThis.SillyTavern; }
});

test('the provider receives a live ownership guard for changes during its own preparation', async () => {
    const f = fixture();
    let submitted = false;
    await assert.rejects(f.run({ generate: async args => {
        await Promise.resolve(); // Simulate metadata/portrait encoding after the LLM stage.
        f.store.get().characters[0].avatarMediaId = 'replacement';
        await args.beforeSubmit();
        submitted = true;
        return { bytes: f.png };
    } }), /portrait.*changed/i);
    assert.equal(submitted, false);
});

test('a chat change during file upload cannot attach the result to the gallery', async () => {
    const f = fixture();
    f.env.storage.saveMedia = async () => { f.ctx.getCurrentChatId = () => 'chat-b'; return 'user/files/orphan.png'; };
    await assert.rejects(f.run(), /chat.*changed/i);
    assert.equal(f.store.get().media.length, 1);
    assert.equal(f.store.get().characters[0].avatarMediaId, 'original');
});

test('provider failures never fall back to text-to-image or save a fake success', async () => {
    const f = fixture();
    await assert.rejects(f.run({ generate: async () => { throw new Error('Reference unsupported'); } }), /Reference unsupported/);
    assert.equal(f.store.get().media.length, 1);
    assert.ok(!f.calls.includes('save'));
});
