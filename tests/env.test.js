import test from 'node:test';
import assert from 'node:assert/strict';
import { createEnvironment } from '../src/st/env.js';
import { createStore } from '../src/core/store.js';

async function setup() {
    globalThis.SillyTavern = { getContext: () => ({}) };
    const env = await createEnvironment();
    delete globalThis.SillyTavern;
    const store = createStore({ id: 'a', _loadedFrom: 'browser cache' });
    env.attachStore(store);
    return { env, store };
}

test('unconfirmed loads, browser fallback and failures require real retries; clean saves reuse confirmation', async () => {
    const { env } = await setup();
    let writes = 0;
    env.storage.saveProject = async () => {
        if (++writes === 1) return { where: 'browser', revision: 'local', error: 'offline' };
        if (writes === 2) throw Error('quota');
        return { where: 'server', revision: 'confirmed' };
    };
    assert.notEqual(env.saveState().where, 'server');
    assert.equal((await env.flush()).where, 'browser');
    assert.equal(env.saveState().status, 'error');
    assert.equal((await env.saveNow()).where, 'failed');
    assert.match(env.saveState().detail, /quota/);
    assert.equal((await env.flush()).where, 'server');
    assert.equal(await env.saveNow(), env.saveState());
    assert.equal(writes, 3);
});

test('delayed writes cannot clear later typing, non-history edits or a reset; flushes join', async () => {
    const { env, store } = await setup();
    const writes = [];
    env.storage.saveProject = (p, opts) => new Promise(resolve => writes.push({ p, opts, resolve }));
    const first = env.flush();
    store.update(p => ({ ...p, notes: 'typed' }));
    store.update(p => ({ ...p, adjustmentChats: { marker: true } }), 'chat', { history: false });
    const both = Promise.all([env.flush(), env.flush()]);
    writes[0].resolve({ where: 'server', revision: 'old' });
    assert.notEqual((await first).where, 'server');
    assert.notEqual(env.saveState().status, 'idle');
    assert.equal(writes.length, 2);
    assert.equal(writes[1].opts.baseRevision, 'old');
    assert.equal(writes[1].p.notes, 'typed');
    assert.ok(writes[1].p.adjustmentChats.marker);
    store.reset({ id: 'b' });
    writes[1].resolve({ where: 'server', revision: 'a' });
    await both;
    assert.equal(env.saveState().status, 'dirty');
    const last = env.flush();
    assert.equal(writes[2].opts.baseRevision, undefined);
    writes[2].resolve({ where: 'server', revision: 'b' });
    assert.equal((await last).revision, 'b');
});
