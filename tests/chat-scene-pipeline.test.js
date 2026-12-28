import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject,newCharacter } from '../src/core/project.js';
import { createStore } from '../src/core/store.js';
import { blankPng,writeCardChunks } from '../src/core/png.js';
import { setNanoSessionKey } from '../src/st/nanogpt.js';
import { illustrateScene } from '../src/st/scene-illustration.js';
import { buildBundle } from '../src/core/bundle.js';
import { illustrateChatMessage } from '../src/st/chat-scene.js';

function fixture(){
    const project=createProject('Visible project'),character=newCharacter('Mara');
    character.origin={kind:'st',avatar:'mara.png'};character.avatarMediaId='original';project.characters=[character];project.media=[{id:'original',kind:'image',url:'/portrait.png'}];
    const ctx={getRequestHeaders:()=>({'Content-Type':'application/json'}),characterId:0,characters:[{avatar:'mara.png',name:'Mara'}],getCurrentChatId:()=> 'chat-a',chat:[{mes:'She waits on the rainy platform.',name:'Mara',is_user:false}],extensionSettings:{creativeStudio:{image:{backend:'nanogpt',nanoModel:'editing-model'}}},updateMessageBlock:()=>{}};
    let savedChat=structuredClone(ctx.chat);ctx.saveChat=async()=>{savedChat=structuredClone(ctx.chat)};
    globalThis.SillyTavern={getContext:()=>({...ctx})};setNanoSessionKey('fixture-only-not-a-real-key',ctx);
    const calls={updates:0,llm:0,paid:0,exports:0,saves:[]},store=createStore(project),png=blankPng();
    const env={toast:()=>{},saveNow:async()=>({where:'server'}),storage:{listProjects:async()=>[],saveProject:async(p,opts)=>{calls.saves.push({project:structuredClone(p),opts});return {where:'server',revision:'revision-'+calls.saves.length}},saveMedia:async(pid,mid)=>`user/files/${pid}-${mid}.png`,loadMediaBytes:async()=>png}};
    globalThis.fetch=async url=>{if(url==='/api/users/me')return Response.json({handle:'account'});if(url==='/api/characters/export'){calls.exports++;return new Response(writeCardChunks(png,{chara:JSON.stringify(character.card.data)}))}if(url.startsWith('/api/sprites/get?'))return Response.json([]);throw new Error('Unexpected request '+url)};
    const llm=async(_ctx,args)=>{
        if(args.schemaName==='scene_update'){calls.updates++;return {value:{reset:false,changes:[]}}}
        calls.llm++;return {value:{scene:'Rainy railway platform',instruction:'Use the portrait as identity reference; put her in a black coat on the rainy platform.'}}};
    const generate=async args=>{await args.beforeSubmit();calls.paid++;return {bytes:png,model:'editing-model'}};
    const readChat=async()=>structuredClone(savedChat);
    const run=opts=>illustrateChatMessage({runtime:{store,env},generate,runLlm:llm,readChat,...opts});
    return {project,character,ctx,store,env,calls,run,generate,llm,setSaved:chat=>{savedChat=chat},saved:()=>savedChat};
}
test('headless action reuses a character, generates once and attaches/persists on the character reply',async()=>{
    const f=fixture();try{
        const result=await f.run();assert.equal(result.messageIndex,0);assert.equal(f.calls.exports,0);assert.equal(f.calls.llm,1);assert.equal(f.calls.updates,1);assert.equal(f.calls.paid,1);
        assert.equal(f.store.get().characters.length,1);assert.equal(f.ctx.chat.length,1);assert.equal(f.saved()[0].extra.media[0].url,result.media.url);
        await assert.rejects(f.run(),/already.*image/i);assert.equal(f.calls.paid,1);
    }finally{delete globalThis.SillyTavern}
});
test('More and Pictures share an evidence cursor across restored chat and project instances', async t => {
    const storage = navigator.locks ? 'localStorage' : 'sessionStorage';
    const original = Object.getOwnPropertyDescriptor(globalThis, storage);
    const records = new Map(), updates = [];
    Object.defineProperty(globalThis, storage, { configurable: true, value: {
        getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value),
    } });
    t.after(() => {
        if (original) Object.defineProperty(globalThis, storage, original); else delete globalThis[storage];
        delete globalThis.SillyTavern;
    });
    const f = fixture();
    const runLlm = async (ctx, args) => {
        if (args.schemaName !== 'scene_update') return f.llm(ctx, args);
        const input = JSON.parse(args.user);
        updates.push(input.messages.map(m => m.text));
        if (updates.length > 1) assert.equal(input.state.objects.value, 'private-marker');
        return { value: { reset: false, changes: [{ field: 'objects', op: 'set', value: 'private-marker', confidence: 'tentative' }] } };
    };
    f.ctx.chat.push({ is_user: true, mes: 'I turn' });
    const first = await f.run({ runLlm });
    f.ctx.chat = structuredClone(f.saved());
    f.store.reset(structuredClone(f.store.get()));
    f.ctx.chat[0].extra.token_count = 45;
    f.ctx.chat.push({ is_user: true, mes: 'I wave' });
    const pictures = () => illustrateScene({ store: f.store, env: f.env, projectId: f.project.id,
        characterId: f.character.id, runLlm, generate: f.generate });
    await pictures(); await pictures();
    f.ctx.chat.push({ name: 'Mara', mes: 'She smiles' });
    await f.ctx.saveChat();
    const last = await f.run({ runLlm });
    assert.deepEqual(updates, [[f.ctx.chat[0].mes, 'I turn'], ['I wave'], ['She smiles']]);
    assert.equal(f.saved()[0].extra.media[0].url, first.media.url);
    assert.equal(f.saved()[3].extra.media[0].url, last.media.url);
    assert.equal(f.store.get().media.length, 5);
    assert.equal(f.store.get().characters[0].avatarMediaId, 'original');
    assert.equal(f.calls.paid, 4);
    assert.equal([...records.keys()].filter(key => key.startsWith('creative-studio:scene:')).length, 1);
    if (storage === 'sessionStorage') {
        assert.equal(records.size, 2);
        const history = [...records].find(([key]) => key.startsWith('creative-studio:scene-debug:'))[1];
        assert.deepEqual(JSON.parse(history).map(entry => entry.status), ['Saved', 'Saved']);
        assert.doesNotMatch(history, /private-marker|I wave|platform/);
    }
    assert.doesNotMatch(JSON.stringify(f.saved()), /private-marker/);
    for (const bytes of Object.values(buildBundle(f.store.get()).files)) assert.doesNotMatch(new TextDecoder().decode(bytes), /private-marker/);
});

test('an absent character is imported into a background project without switching the visible project',async()=>{
    const f=fixture();f.store.get().characters=[];f.store.get().media=[];
    try{
        const result=await f.run();assert.notEqual(result.projectId,f.project.id);assert.equal(f.store.get().id,f.project.id);assert.equal(f.store.get().characters.length,0);
        assert.equal(f.calls.exports,1);assert.equal(f.calls.saves.at(-1).project.characters.length,1);assert.ok(f.calls.saves.every(x=>x.opts.activate===false));
    }finally{delete globalThis.SillyTavern}
});
test('a saved character in another project is reused without importing or changing the visible project',async()=>{
    const f=fixture(),home=structuredClone(f.project);home.id='existing-home';home.revision='base';f.store.get().characters=[];
    f.env.storage.listProjects=async()=>[{id:home.id,stAvatars:['mara.png']}];f.env.storage.loadProject=async()=>home;
    try{const result=await f.run();assert.equal(result.projectId,home.id);assert.equal(result.characterId,f.character.id);assert.equal(f.calls.exports,0);assert.equal(f.store.get().id,f.project.id);assert.equal(f.calls.saves.at(-1).opts.activate,false)}finally{delete globalThis.SillyTavern}
});
test('a saved image from another tab blocks before imports, LLM or paid generation',async()=>{
    const f=fixture();f.setSaved([{...f.ctx.chat[0],extra:{media:[{type:'image',url:'/existing.png'}]}}]);
    try{await assert.rejects(f.run(),/already.*image/i);assert.equal(f.calls.llm,0);assert.equal(f.calls.updates,0);assert.equal(f.calls.paid,0);assert.equal(f.calls.exports,0);assert.equal(f.calls.saves.length,0)}finally{delete globalThis.SillyTavern}
});
test('an image arriving during provider preparation blocks the paid submission',async()=>{
    const f=fixture();try{
        await assert.rejects(f.run({generate:async args=>{f.setSaved([{...f.ctx.chat[0],extra:{image:'/existing.png'}}]);return f.generate(args)}}),/already.*image/i);
        assert.equal(f.calls.paid,0);assert.equal(f.ctx.chat[0].extra,undefined);
    }finally{delete globalThis.SillyTavern}
});
test('edits during LLM generation invalidate the target before image generation',async()=>{
    const f=fixture();try{await assert.rejects(f.run({runLlm:async(...args)=>{const r=await f.llm(...args);f.ctx.chat[0].mes='Changed reply';return r}}),/changed/i);assert.equal(f.calls.paid,0)}finally{delete globalThis.SillyTavern}
});
test('concurrent action is refused, and provider errors never retry or attach a placeholder',async()=>{
    const f=fixture();let release;try{
        const first=f.run({runLlm:async(...args)=>{if(!release)await new Promise(resolve=>{release=resolve});return f.llm(...args)}});
        while(!release)await new Promise(resolve=>setTimeout(resolve,1));
        await assert.rejects(f.run(),/already.*progress/i);release();await first;assert.equal(f.calls.paid,1);
    }finally{delete globalThis.SillyTavern}
    const g=fixture();try{await assert.rejects(g.run({generate:async()=>{g.calls.paid++;throw new Error('Provider failed')}}),/Provider failed/);assert.equal(g.calls.paid,1);assert.equal(g.ctx.chat[0].extra,undefined)}finally{delete globalThis.SillyTavern}
});
test('local bookkeeping updates during LLM work do not cause a false cross-device error',async()=>{
    const f=fixture();try{
        const result=await f.run({runLlm:async(...args)=>{const r=await f.llm(...args);f.ctx.chatMetadata={integrity:'native-local-id'};f.ctx.chat[0].extra={token_count:42};return r}});
        assert.equal(f.calls.paid,1);assert.equal(f.saved()[0].extra.media[0].url,result.media.url);
    }finally{delete globalThis.SillyTavern}
});
test('unverified chat persistence reports failure but keeps the visible image and blocks a second payment',async()=>{
    const f=fixture();f.ctx.saveChat=async()=>{};
    try{await assert.rejects(f.run(),/persist|sav|verif/i);assert.equal(f.ctx.chat[0].extra.media.length,1);await assert.rejects(f.run(),/already.*image/i);assert.equal(f.calls.paid,1)}finally{delete globalThis.SillyTavern}
});

test('a gallery save without server confirmation cannot attach an image', async () => {
    for (const where of ['browser', 'failed', undefined]) {
        const f = fixture();
        let count = 0;
        f.env.saveNow = async () => ({ where: ++count === 1 ? 'server' : where });
        try {
            await assert.rejects(f.run(), /No chat image was attached/);
            assert.equal(f.calls.paid, 1);
            assert.equal(f.ctx.chat[0].extra?.media, undefined);
        } finally { delete globalThis.SillyTavern; }
    }
});
