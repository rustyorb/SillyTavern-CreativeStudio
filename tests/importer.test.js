import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { createStore } from '../src/core/store.js';
import { importCard, importAnyFile, dragDecision } from '../src/ui/importer.js';
import { createProject, newCharacter, upsertArtifact } from '../src/core/project.js';
import { blankPng } from '../src/core/png.js';

const here = dirname(fileURLToPath(import.meta.url));
const seraphina = () => new Uint8Array(readFileSync(join(here, 'fixtures', 'seraphina.png')));

/** Just enough of the studio environment for imports: pictures "upload" to a made-up URL, toasts are recorded. */
function fakeEnv() {
    const toasts = [];
    return {
        toasts,
        toast: (text, kind) => toasts.push({ text, kind }),
        storage: { saveMedia: async (pid, mid, ext) => `user/files/cstudio-m-${pid}-${mid}.${ext}`, listProjects: async () => [] },
        saveNow: async () => ({ where: 'server' }), saveState: () => ({ where: 'server' }), generation: () => 0,
    };
}

test('importing a card adds the character and its picture as one undo step', async () => {
    const store = createStore(createProject('t'));
    const c = await importCard(store, fakeEnv(), seraphina(), 'seraphina.png');
    const p = store.get();
    assert.equal(c.card.data.name, 'Seraphina');
    assert.deepEqual(p.characters.map(x => x.id), [c.id]);
    assert.equal(p.media.length, 1);
    assert.equal(p.characters[0].avatarMediaId, p.media[0].id);
    store.undo();
    assert.equal(store.get().characters.length, 0);
    assert.equal(store.get().media.length, 0, 'undo takes the picture out together with the character');
});

test('an import takes the place of an untouched blank character, never of one with work in it', async () => {
    const blank = newCharacter('New character');
    const named = newCharacter('Mira');
    const store = createStore(upsertArtifact(upsertArtifact(createProject('t'), 'characters', blank), 'characters', named));
    await importCard(store, fakeEnv(), seraphina(), 'seraphina.png', { replaceId: blank.id });
    assert.deepEqual(store.get().characters.map(x => x.card.data.name), ['Mira', 'Seraphina']);
    await importCard(store, fakeEnv(), seraphina(), 'seraphina.png', { replaceId: named.id });
    assert.ok(store.get().characters.some(x => x.id === named.id), 'a named character is never replaced');
});

test('a file that is not a card changes nothing and says what the studio can open', async () => {
    const store = createStore(createProject('t'));
    const env = fakeEnv();
    const before = store.get();
    assert.equal((await importAnyFile(store, env, new File([blankPng()], 'photo.png'))).kind, 'image');
    assert.equal((await importAnyFile(store, env, new File(['{"entries":{}}'], 'world.json'))).kind, 'unknown');
    assert.equal(store.get(), before);
    assert.deepEqual(env.toasts.map(t => t.kind), ['error', 'error']);
    assert.match(env.toasts[0].text, /no character card inside.*Pictures tab/);
    assert.match(env.toasts[1].text, /character cards \(PNG, CHARX or JSON\)/);
});

test('a dropped card file goes to the card importer', async () => {
    const store = createStore(createProject('t'));
    const r = await importAnyFile(store, fakeEnv(), new File([seraphina()], 'seraphina.png'));
    assert.equal(r.kind, 'card');
    assert.equal(r.character.card.data.name, 'Seraphina');
});

test('a damaged card or an unreadable file gets a toast, never an exception, and changes nothing', async () => {
    const store = createStore(createProject('t'));
    const env = fakeEnv();
    const before = store.get();
    await importAnyFile(store, env, new File([seraphina().slice(0, 200)], 'half.png'));
    await importAnyFile(store, env, { name: 'Cards folder', arrayBuffer: () => Promise.reject(new Error('it is a folder')) });
    assert.equal(store.get(), before);
    assert.deepEqual(env.toasts.map(t => t.kind), ['error', 'error']);
    assert.match(env.toasts[0].text, /half\.png/);
    assert.match(env.toasts[1].text, /Cards folder/);
});

test('each import is its own undo step, even two in a row', async () => {
    const store = createStore(createProject('t'));
    await importCard(store, fakeEnv(), seraphina(), 'a.png');
    await importCard(store, fakeEnv(), seraphina(), 'b.png');
    assert.equal(store.get().characters.length, 2);
    store.undo();
    assert.equal(store.get().characters.length, 1, 'one Ctrl+Z takes out only the last card');
});

test('an import never replaces a blank that a running build points at', async () => {
    const blank = newCharacter('New character');
    const start = upsertArtifact(createProject('t'), 'characters', blank);
    const store = createStore({ ...start, generationRuns: [{ id: 'r', status: 'running', state: { characterId: blank.id } }] });
    await importCard(store, fakeEnv(), seraphina(), 'seraphina.png', { replaceId: blank.id });
    assert.ok(store.get().characters.some(c => c.id === blank.id));
});

test("drag policy: SillyTavern never sees a drag over the studio; files are the studio's, text into a field is the browser's", () => {
    assert.deepEqual(dragDecision({ files: true, editable: false }), { stop: true, prevent: true, accept: true });
    assert.deepEqual(dragDecision({ files: true, editable: true }), { stop: true, prevent: true, accept: true });
    assert.deepEqual(dragDecision({ files: false, editable: false }), { stop: true, prevent: true, accept: false }, 'a link dropped on the studio goes nowhere');
    assert.deepEqual(dragDecision({ files: false, editable: true }), { stop: true, prevent: false, accept: false }, 'text dragged into a field lands there');
});

test('cancelled project file preserves selection content and Undo; incoming failure is not success', async () => {
    const env = fakeEnv(), store = createStore(createProject('Keep'));
    store.update(p => ({ ...p, notes: 'mine' }));
    const before = store.get(), file = new File([JSON.stringify(createProject('Next'))], 'project.studio.json');
    env.saveNow = env.saveState = () => ({ where: 'failed' });
    env.decideSave = () => 'cancel';
    assert.equal((await importAnyFile(store, env, file)).kind, 'cancelled');
    assert.equal(store.get(), before);
    assert.ok(store.canUndo());
    env.decideSave = () => 'discard';
    assert.equal((await importAnyFile(store, env, file)).kind, 'project');
    assert.equal(store.get().name, 'Next');
    assert.equal(env.toasts.length, 0);
});

test('private restore rebinds only valid decisions and keeps disconnected editions independent', async () => {
    const { buildBundle } = await import('../src/core/bundle.js');
    const { zipSync } = await import('../vendor/fflate.mjs');
    const { save, pin, decide, resolve, emptyLibrary } = await import('../src/core/creative.js');
    const { linkAccount } = await import('../src/core/creative-package.js');
    const { adaptation, saveEdition } = await import('../src/core/adaptation.js');
    const { sourceRevision, approveExtraction } = await import('../src/core/extraction.js');
    const a = newCharacter('Same'), b = newCharacter('Same');
    a.card.data.description = 'Brews tea'; b.card.data.description = 'Cooks';
    const p = { ...createProject('Old'), characters: [a,b] };
    const voice = {version:1,id:'a_call',revision:1,category:'Voice',name:'Call',text:'Chirp'};
    const species = {...voice,id:'a_type',type:'Species',refs:[pin(voice)]};
    delete species.category; delete species.text;
    const account = save(save(emptyLibrary(),voice),species);
    p.creative = linkAccount(p.creative,account,pin(species));
    const roots = ['p_a','p_b'].map(id=>({id,revision:1,version:1,type:'Character',name:'Same',refs:Object.values(p.creative.heads)}));
    for (const root of roots) p.creative = save(p.creative,root);
    [a.edition,b.edition] = roots.map(pin);
    const extraction = {kind:'extraction',owner:a.id,projectId:p.id,revision:sourceRevision(a),name:'A',rows:[{
        id:'p_tea',category:'Preferences',text:'Tea',destination:'Identity',evidence:[{key:'description',quote:'tea',origin:'Explicit'}]}]};
    const plan = adaptation(p,'p_b','Species','Manual');
    p.creativeReviews = [extraction,plan,{...extraction,owner:'missing'},{...extraction,owner:b.id,projectId:'other'}, {...plan,owner:'p_a'}];
    p.creative.snapshots.unrelated = {text:'UNRELATED'};
    const before = JSON.stringify(p), env = fakeEnv();
    env.storage.creative = () => assert.fail('Unexpected account access');
    env.storage.listProjects = async () => [{id:p.id}];
    const store = createStore(createProject('Empty'));
    const files = buildBundle(p).files;
    assert.doesNotMatch(new TextDecoder().decode(files['project.studio.json']),/UNRELATED/);
    await importAnyFile(store,env,new File([zipSync(files)],'private.zip'));
    const copy = store.get();
    assert.notEqual(copy.id,p.id);
    assert.deepEqual(copy.creativeReviews,[extraction,plan].map(r=>({...r,projectId:copy.id})));
    assert.ok(approveExtraction(copy,copy.creativeReviews[0]).creative.heads.p_tea);
    assert.ok(saveEdition(copy,copy.creativeReviews[1]));
    assert.deepEqual(copy.characters.map(c=>c.edition),roots.map(pin));
    assert.equal(copy.creative.heads[voice.id],undefined);
    for(const c of copy.characters)assert.deepEqual(resolve(copy.creative,c.edition).facts,[voice]);
    const detached = decide(copy.creative,a.edition,voice,undefined,'detach');
    assert.match(resolve(detached,detached.heads.p_a).facts[0].id,/^p_/);
    assert.equal(JSON.stringify(p),before);
    for(const corrupt of [true,false]){
        const damaged = structuredClone(p);
        if(corrupt)damaged.creative.snapshots[pin(voice)].text='Wrong';
        else delete damaged.creative.snapshots[pin(voice)];
        await importAnyFile(store,env,new File([JSON.stringify(damaged)],'broken.json'));
        const opened = store.get();
        assert.throws(()=>resolve(opened.creative,a.edition),/a_call/);
        assert.deepEqual(opened.creativeReviews.map(r=>r.owner),[a.id]);
        opened.characters[0].card.data.description='Still playable';
        assert.ok(buildBundle(opened).files['characters/Same.png']);
    }
});

test('ZIP and JSON collisions restore only uniquely owned chats; approval stays in the reloaded copy', async () => {
    const { adjustmentChat, withAdjustment, migrateProject, newLorebookArtifact } = await import('../src/core/project.js');
    const { captureAdjustment, reviseAdjustment, applyAdjustment } = await import('../src/core/character-adjustment.js');
    const { buildBundle } = await import('../src/core/bundle.js');
    const { zipSync } = await import('../vendor/fflate.mjs');
    const a = newCharacter('Mira'), b = newCharacter('Mira'), book = newLorebookArtifact('Sea');
    book.data.entries[0] = { uid: 0, comment: 'Old', key: ['old'], content: 'Old' };
    a.card.data.description = 'Keeper after a shipwreck';
    a.links.lorebooks = [book.id];
    let p = { ...createProject('Original'), characters: [a, b], lorebooks: [book] };
    const preview = reviseAdjustment(captureAdjustment(p, a.id, 'Move'), { mode: 'move', reply: 'Review', edits: [
        { target: 'description', text: 'Keeper' }, { target: 'entry:0', comment: 'Storm', key: ['rain'], content: 'Shipwreck' }] });
    p = withAdjustment(withAdjustment(p, a.id, [], preview), b.id, [{ role: 'user', text: 'discussion' }], null);
    const file = q => new File([JSON.stringify(q)], 'project.studio.json');
    for (const zip of [false, true]) {
        const env = fakeEnv(), store = createStore(zip ? p : createProject());
        env.storage.listProjects = async () => zip ? [] : [{ id: p.id }];
        let saved;
        env.saveNow = async () => { saved = JSON.stringify(store.get()); return { where: 'server' }; };
        const original = JSON.stringify(p);
        const result = await importAnyFile(store, env, zip ? new File([zipSync(buildBundle(p).files)], 'copy.zip') : file(p));
        assert.equal(result.kind, 'project');
        const copy = migrateProject(JSON.parse(saved));
        assert.notEqual(copy.id, p.id);
        assert.equal(adjustmentChat(copy, b.id).turns[0].text, 'discussion');
        const draft = adjustmentChat(copy, a.id).preview;
        assert.equal(applyAdjustment(copy, a.id, draft).lorebooks[0].data.entries[0].content, 'Shipwreck');
        copy.lorebooks[0].data.entries[0].content = 'changed';
        assert.throws(() => applyAdjustment(copy, a.id, draft), /entry:0/);
        assert.equal(JSON.stringify(p), original);
    }
    for (const mutate of [q => q.characters.push(a), q => q.adjustmentChats[a.id].projectId = 'foreign',
        q => q.adjustmentChats[a.id].preview.characterId = b.id, q => q.adjustmentChats[a.id].preview.projectId = 'foreign']) {
        const q = structuredClone(p), store = createStore(p), env = fakeEnv(); mutate(q);
        await importAnyFile(store, env, file(q));
        assert.equal(store.get().adjustmentChats[a.id], undefined);
        assert.ok(env.toasts.some(t => /ignored/i.test(t.text)));
    }
    const env = fakeEnv(), store = createStore(p);
    env.storage.listProjects = async () => { throw Error('unknown'); };
    await importAnyFile(store, env, file(p)); assert.equal(store.get(), p);
    await importAnyFile(store, env, new File([JSON.stringify(a.card)], 'Mira.json'));
    assert.equal(adjustmentChat(store.get(), store.get().characters.at(-1).id), null);
    await importAnyFile(store, fakeEnv(), file({ ...p, adjustmentChats: undefined }));
    assert.deepEqual(store.get().adjustmentChats, {});
});
