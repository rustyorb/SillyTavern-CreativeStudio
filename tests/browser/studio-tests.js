// Full shell with isolated files, cache and host. No live requests.
import { mountStudio, unmountStudio, openStCharacter } from '../../src/ui/app.js';
import { getStudioRuntime } from '../../src/st/studio-runtime.js';
import { createStorage } from '../../src/st/storage.js';
import { createProject, newCharacter, newLorebookArtifact } from '../../src/core/project.js';

const root = document.querySelector('#cs-root');
const f = window.fixture = { calls: [], unexpected: [], closed: 0, mode: 'server', files: new Map(), downloads: [], openStCharacter };
const ctx = f.ctx = { mainApi: 'openai', characters: [], extensionSettings: {}, getRequestHeaders: () => ({}),
    generateRaw: async args => { f.calls.push(args); return JSON.stringify(await f.answer(args)); } };
window.SillyTavern = { getContext: () => ctx };
window.fetch = async url => {
    if (url === '/api/users/me') return Response.json({ handle: 'fixture' });
    if (url.startsWith('/user/files/')) return new Response(null, { status: 404 });
    f.unexpected.push(url); throw Error('Unexpected request: ' + url);
};
const blobs = new Map(), create = URL.createObjectURL;
URL.createObjectURL = blob => { const url = create(blob); blobs.set(url, blob); return url; };
HTMLAnchorElement.prototype.click = function () { f.downloads.push(blobs.get(this.href)); };
const { env, store } = await getStudioRuntime();
const cache = new Map();
Object.assign(env.storage, createStorage({
    upload: async (name, data) => {
        if (f.mode !== 'server') throw Error('offline');
        f.files.set('user/files/' + name, Uint8Array.from(atob(data), c => c.charCodeAt(0)));
        return 'user/files/' + name;
    },
    fetch: async path => f.files.has(path) ? new Response(f.files.get(path)) : new Response(null, { status: 404 }),
    cache: { getItem: async k => structuredClone(cache.get(k)), setItem: async (k, v) => {
        if (f.mode === 'failed') throw Error('quota');
        cache.set(k, structuredClone(v));
    } },
}));
env.prompt = async () => 'Fresh';
const source = createProject('Harbor'), kit = newCharacter('Kit'), mira = newCharacter('Mira');
source.characters.push(kit, mira);
source.lorebooks.push(newLorebookArtifact('Shoals'));
for (const c of source.characters) c.links.lorebooks = [source.lorebooks[0].id];
mira.card.data.description = 'She survived a shipwreck.';
const other = createProject('Other');
await env.storage.saveProject(other);
store.reset(source);
await env.flush();
const mount = () => mountStudio(root, { onClose: () => { f.closed++; unmountStudio(root); } });
Object.assign(f, { env, store, source, other, kit, mira, mount, createProject });
await mount();
const tick = () => new Promise(resolve => setTimeout(resolve, 70));
const $ = selector => root.querySelector(selector);
const button = (text, selector = 'button') => [...root.querySelectorAll(selector)].find(b => b.textContent.trim().startsWith(text));
const check = (ok, message) => { if (!ok) throw Error(message); };
async function click(el) { (typeof el === 'string' ? button(el) : el).click(); await tick(); }
async function choose(name) { await click($('.cs-projsw-btn')); await click(button(name, '.cs-projsw-item')); }
async function switches() {
    await click(button('Mira', '.cs-character-tile'));
    const edit = notes => store.update(p => ({ ...p, notes, modified: new Date().toISOString() }));
    edit('keep'); f.mode = 'failed';
    const before = store.get();
    await choose('Other'); await click('Cancel');
    check(store.get() === before && store.canUndo() && $('.cs-main').textContent.includes('Mira'), 'lost selection or undo');
    await choose('Other'); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' })); await tick();
    check(!$('.cs-modal') && store.get() === before && !f.closed, 'dismissal');
    await choose('New project'); edit('later'); await click('Discard unsaved edits');
    check(store.get().notes === 'later', 'stale discard');
    const load = env.storage.loadProject;
    env.storage.loadProject = async () => { throw Error('broken'); };
    await choose('Other'); check(store.get().notes === 'later' && $('.cs-toast').textContent.includes('broken'), 'load failed');
    let release;
    env.storage.loadProject = () => new Promise(resolve => { release = resolve; });
    await choose('Other'); await choose('New project'); await click('Discard unsaved edits');
    release(other); await tick(); env.storage.loadProject = load;
    check(store.get().name === 'Fresh' && $('.cs-save').textContent.includes('Save failed'), 'initial save or stale open');
    await choose('Other'); f.mode = 'server'; await click('Retry');
    check(store.get().id === other.id && env.saveState().where === 'server', 'retry');
    edit('local'); f.mode = 'browser'; await choose('Harbor'); await click('Continue with browser copy');
    check(store.get().id === source.id && (await load(other.id)).notes === 'local', 'local continuation');
    edit('again'); f.mode = 'failed';
    const dt = new DataTransfer(); dt.items.add(new File([JSON.stringify(other)], 'project.studio.json'));
    $('.cs-studio').dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: dt })); await tick(); await click('Cancel');
    check(store.get().notes === 'again' && store.canUndo(), 'cancelled drop');
    const list = env.storage.listProjects;
    env.storage.listProjects = () => new Promise(resolve => { release = resolve; });
    openStCharacter('late.png'); await click(button('Mira', '.cs-character-tile'));
    release([{ id: other.id, stAvatars: ['late.png'] }]); await tick(); env.storage.listProjects = list;
    check(store.get().id === source.id && !$('.cs-modal') && $('.cs-main').textContent.includes('Mira'), 'late shortcut');
}
async function bulk() {
    f.mode = 'server';
    const writes = [];
    const mixed = { ...source, qrSets: [{ id: 'q', data: { version: 2, name: 'Sail', qrList: [] } }] };
    store.reset(mixed); await tick(); await click('Home');
    let worlds = null;
    ctx.getWorldInfoNames = () => { if (!worlds) throw Error('lookup'); return worlds; };
    ctx.loadWorldInfo = async () => ({ entries: {}, marker: 'live' });
    ctx.saveWorldInfo = async name => writes.push(name);
    window.quickReplyApi = { listSets: () => ['Sail'], settingsUi: { importSingleQrSet: async () => { writes.push('qr'); throw Error('refused'); } } };
    await click('Use in SillyTavern');
    check(button('Run').disabled && $('.cs-modal').textContent.includes('Cannot verify'), 'unknown target');
    await click($('.cs-modal input')); check(!button('Run').disabled, 'exclude unknown');
    worlds = ['Shoals']; await click('Retry lookup'); await click($('.cs-modal input'));
    const text = $('.cs-modal').textContent;
    for (const word of ['Replace World Info', 'Restorable live backup', 'Create character Mira', 'Replace Quick Reply', 'No live backup']) check(text.includes(word), word);
    for (const box of root.querySelectorAll('.cs-modal input[aria-label^="Create character"]')) await click(box);
    const { saveSnapshot, listSnapshots } = env.storage;
    env.storage.saveSnapshot = async () => { throw Error('offline'); };
    await click('Run 2'); check(!writes.length && $('.cs-modal [role=alert]'), 'snapshot failure');
    env.storage.saveSnapshot = async () => ({ id: 'missing' });
    await click('Retry'); check(!writes.length && $('.cs-modal [role=alert]'), 'missing listing');
    env.storage.saveSnapshot = async () => { worlds = []; return { id: 'changed' }; };
    env.storage.listSnapshots = async () => [{ id: 'changed' }];
    await click('Retry'); check(!writes.length && $('.cs-modal [role=alert]').textContent.includes('targets'), 'changed target');
    worlds = ['Shoals']; env.storage.saveSnapshot = saveSnapshot; env.storage.listSnapshots = listSnapshots;
    await click('Retry');
    check(writes.join() === 'Shoals,qr' && store.get().liveBackups.at(-1).data.marker === 'live', 'live backup and selected writes');
    check(button('Run').disabled && $('.cs-modal').textContent.includes('refused'), 'partial failure cannot replay');
    await click(button('Close', '.cs-modal-foot button'));
    await click('Use in SillyTavern');
    env.storage.saveSnapshot = async () => { store.reset(other); return { id: 'late' }; };
    await click('Run'); check(writes.length === 2, 'project changed');
    env.storage.saveSnapshot = saveSnapshot;
    delete window.quickReplyApi;
}

async function backup() {
    store.reset(source); await tick();
    await click('Project details'); await click('Download private');
    const warning = $('.cs-modal').textContent;
    check(warning.includes('editing conversations') && warning.includes('World Info') && !f.downloads.length, 'privacy warning');
    await click(button('Close', '.cs-modal-foot button'));
    const history = store.get().history;
    store.update(p => ({ ...p, lorebooks: [...p.lorebooks, newLorebookArtifact('SHOALS')] })); await tick();
    await click('Download private'); await click('Build & download');
    check(!f.downloads.length && store.get().history === history && $('.cs-modal [role=alert]').textContent.includes('Rename'), 'collision wrote output');
    store.undo(); await tick(); await click('Build & download');
    await restoreDownload();
}

async function restoreDownload() {
    check(f.downloads.length === 1, 'private ZIP');
    await click(button('Close', '.cs-modal-foot button'));
    const dt = new DataTransfer(); dt.items.add(new File(f.downloads, 'backup.zip'));
    $('.cs-studio').dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: dt })); await tick();
    check(store.get().id !== source.id && store.get().characters[1].id === mira.id, 'restored copy');
}

async function miraJourney() {
    const describe = () => store.get().characters[1].card.data.description;
    const entry = () => store.get().lorebooks[0].data.entries[0];
    const openMira = () => click(button('Mira', '.cs-character-tile'));
    const review = () => click($('.cs-tab[title="Adjust with AI"]'));
    function type(selector, value) {
        const field = $(selector);
        field.value = value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const story = 'Mira survived a shipwreck at Grey Shoals.';
    f.answer = () => ({ mode: 'move', reply: 'Review the move.', edits: [
        { target: 'description', text: 'Survivor' },
        { target: 'newEntry:0', comment: 'Wreck', key: ['shipwreck'], content: story },
    ] });
    await openMira();
    type('[data-card-field=description] textarea', story); await tick();
    await review();
    type('.cs-adjust textarea', 'Move the shipwreck into lore'); await tick();
    f.mode = 'failed';
    await click(button('Send', '.cs-adjust button'));
    check(button('Apply changes') && describe() === story && !entry(), 'premature change');
    await choose('Other');
    check(store.get().id === source.id && store.canUndo() && $('.cs-adjust-review'), 'lost review on save failure');
    f.mode = 'server'; await click(button('Retry', '.cs-modal button'));
    check(store.get().id === other.id, 'retry did not switch');
    await choose('Harbor');
    await click('Project details'); await click('Download private'); await click('Build & download');
    await restoreDownload();
    await openMira(); await review();
    check($('.cs-adjust-review').textContent.includes(story) && !entry(), 'missing restored review');
    await click('Apply changes');
    check(describe() === 'Survivor' && entry()?.content === story, 'partial approval');
    const original = await env.storage.loadProject(source.id);
    check(original.adjustmentChats[mira.id].preview && !original.lorebooks[0].data.entries[0], 'changed original');
    store.undo(); await tick();
    check(describe() === story && !entry() && !button('Apply changes'), 'partial undo or revived draft');
    ctx.getWorldInfoNames = () => [];
    ctx.saveWorldInfo = async () => f.unexpected.push('world write');
    await click('Home'); await click('Use in SillyTavern');
    f.mode = 'failed'; await click('Run');
    check($('.cs-modal [role=alert]')?.textContent.includes('Snapshot preflight stopped'), 'did not block apply');
    check(!f.unexpected.length && f.calls.length === 1 && f.calls[0].jsonSchema.name === 'character_adjustment', 'unexpected requests');
}

async function fromPicture(scenario) {
    const { writeCardChunks, readCardChunks } = await import('../../src/core/png.js');
    const { base64ToBytes, bytesToBase64 } = await import('../../src/core/bytes.js');
    const canvas = document.createElement('canvas');
    canvas.width = 600; canvas.height = 1200;
    canvas.getContext('2d').fillRect(90, 100, 420, 650);
    const original = writeCardChunks(base64ToBytes(canvas.toDataURL().split(',')[1]), { chara: '{"name":"PRIVATE_CARD"}' });
    const file = new File([original], 'portrait.png', { type: 'image/png' });
    const inputClick = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
        if (this.type !== 'file') return inputClick.call(this);
        const dt = new DataTransfer(); dt.items.add(file);
        this.files = dt.files; this.dispatchEvent(new Event('change'));
    };
    const requests = [];
    const fields = { name: 'Iris', description: 'A green-eyed sailor.' };
    // Wait for the intended boundary, not the speed of the browser's image codec.
    async function until(ready, stage) {
        for(let i=0;i<60&&!ready();i++) await tick();
        check(ready(),`Portrait did not reach ${stage}`);
    }
    ctx.chat = [{ mes: 'PRIVATE_CHAT' }];
    ctx.chatCompletionSettings = { chat_completion_source: 'deepseek' };
    ctx.getChatCompletionModel = () => 'deepseek-flash';
    ctx.ChatCompletionService = {
        presetToGeneratePayload: async (_, __, payload) => ({ ...ctx.chatCompletionSettings, ...payload }),
        sendRequest: async payload => {
            requests.push(payload);
            if (scenario === 'repair' && requests.length === 1) {
                ctx.getChatCompletionModel = () => 'different-model';
                return 'bad';
            }
            return JSON.stringify(fields);
        },
    };
    await click('Characters');
    const writer = $('.cs-writer select');
    writer.value = 'profile:studio-living';
    writer.dispatchEvent(new Event('change',{bubbles:true}));
    await tick();
    if (scenario === 'dismiss') {
        const save = env.storage.saveMedia, pending = Promise.withResolvers();
        env.storage.saveMedia = async (...args) => { await pending.promise; return save(...args); };
        await click('From picture');
        await until(()=>$('.cs-ai-status')?.textContent.includes('Saving picture'),'media save');
        HTMLInputElement.prototype.click = function () { this.dispatchEvent(new Event('cancel')); };
        await click('From picture');
        pending.resolve(); await tick();
    } else if (!['success','repair'].includes(scenario)) {
        const service = ctx.ChatCompletionService, pending = Promise.withResolvers();
        let sends = 0, saves = 0, active;
        const incomplete = { blank: { ...fields, name: '  ' }, missing: { name: 'Iris' }, invalid: { ...fields, description: {} } };
        service.sendRequest = async (_, __, signal) => {
            sends++; active = signal;
            if (scenario === 'provider') throw Error('private payload');
            if (scenario in incomplete) return sends === 1 ? 'bad' : JSON.stringify(incomplete[scenario]);
            if (['cancel', 'timeout', 'switch'].includes(scenario)) await pending.promise;
            return JSON.stringify(fields);
        };
        if (scenario === 'setup') delete ctx.ChatCompletionService;
        if (scenario === 'connector' || scenario === 'profile') {
            ctx.extensionSettings.connectionManager = { profiles: [{ id: 'alternate', mode: 'cc', model: 'other' }] };
            ctx.ConnectionManagerRequestService = { sendRequest: service.sendRequest };
            file.arrayBuffer = async () => {
                if (scenario === 'connector') ctx.chatCompletionSettings.chat_completion_source = 'custom';
                else store.update(p => ({ ...p, settings: { ...p.settings, creationProfileId: 'alternate' } }));
                return original.buffer;
            };
        }
        env.storage.saveMedia = async () => {
            saves++;
            if (scenario === 'storage') throw Error('offline');
            await pending.promise;
            return 'user/files/late.png';
        };
        const timer = window.setTimeout;
        if (scenario === 'timeout') window.setTimeout = (fn, ms, ...args) => timer(fn, ms === 250000 ? 1 : ms, ...args);
        await click('From picture');
        if(['cancel-save','switch-save','supersede','leave'].includes(scenario)) await until(()=>saves>0,'media save');
        if(['cancel','switch'].includes(scenario)) await until(()=>sends>0,'request');
        if(scenario==='timeout') await until(()=>active?.aborted,'timeout');
        window.setTimeout = timer;
        if (scenario === 'cancel' || scenario === 'cancel-save') await click(button('Cancel', '.cs-ai-status button'));
        if (scenario === 'switch' || scenario === 'switch-save') { store.reset(other); store.reset(source); }
        if (scenario === 'supersede') {
            service.sendRequest = async () => { sends++; throw Error('second request'); };
            await click('From picture');
            await until(()=>sends===2,'second request');
        }
        if (scenario === 'leave') await click(button('Mira', '.cs-character-tile'));
        pending.resolve(); await tick();
        HTMLInputElement.prototype.click = inputClick;
        const status = $('.cs-ai-status')?.textContent ?? '', toast = $('.cs-toast')?.textContent ?? '';
        if (scenario in incomplete) check(sends === 2 && /name and description/.test(toast), 'invalid fields after repair');
        if (scenario === 'storage') check(toast.includes('offline'), 'storage error');
        if (scenario === 'setup') check(!sends && status.includes('Creation model'), 'setup guidance');
        if (scenario === 'connector' || scenario === 'profile') check(!sends && toast.includes('Creation model'), 'portrait redirected during preparation');
        if (scenario === 'provider') check(sends === 1 && /failed.*vision/.test(status) && !status.includes('private'), 'provider guidance');
        if (scenario === 'timeout') check(status.includes('No answer after') && active.aborted, 'timeout');
        if (scenario === 'cancel') check(active.aborted, 'cancel');
        if (scenario === 'supersede') check(sends === 2, 'replacement not started');
        check(saves === Number(['storage', 'cancel-save', 'switch-save', 'supersede', 'leave'].includes(scenario)), 'wrong save count');
        const p = store.get();
        check(p.characters.length === source.characters.length && !p.media.length && !f.calls.length && !f.unexpected.length, 'unexpected edit or fallback');
        check(p.workspace?.characterId === (scenario === 'leave' ? mira.id : source.workspace?.characterId), 'selection stolen');
        return;
    } else await click('From picture');
    HTMLInputElement.prototype.click = inputClick;
    await until(()=>store.get().characters.length>source.characters.length,'character creation');
    check(requests.length === (scenario === 'repair' ? 2 : 1) && !f.calls.length && !f.unexpected.length && !ctx.characters.length, 'unexpected dispatch or publication');
    const { messages } = requests[0];
    check(messages.map(m => m.role).join() === 'system,user' && !/PRIVATE_CHAT|PRIVATE_CARD/.test(JSON.stringify(requests)), 'unrelated content');
    const [text, image] = messages[1].content;
    check(messages[1].content.length === 2 && text.type === 'text' && text.text.includes('portrait') && image.type === 'image_url', 'multipart portrait');
    const clean = base64ToBytes(image.image_url.url.split(',')[1]);
    const bitmap = await createImageBitmap(new Blob([clean]));
    check(bitmap.height === 1024 && bitmap.width === 512 && !readCardChunks(clean).winner, 'portrait size or metadata');
    bitmap.close();
    const p = store.get(), ch = p.characters.at(-1), media = p.media[0];
    check(p.characters.length === source.characters.length + 1 && ch.card.data.name === fields.name && ch.card.data.description === fields.description, 'character fields');
    (await import('./portrait-tests.js')).verifyPortraitWriter(requests,ch);
    check(p.workspace.characterId === ch.id && $('.cs-main').textContent.includes(fields.name), 'new character did not open');
    check(p.media.length === 1 && ch.avatarMediaId === media.id && ch.links.media.includes(media.id), 'avatar/reference');
    check(bytesToBase64(f.files.get(media.url.slice(1))) === bytesToBase64(original), 'original portrait changed');
}

await tick();
f.ready = true;
if (location.search.startsWith('?boundaries=')) {
    const {boundaries}=await import('./composition-boundaries.js');
    await boundaries({f,store,kit,click,check,$,button,tick},new URLSearchParams(location.search).get('boundaries'));
    check(!f.unexpected.length&&!f.closed,'Unexpected host request or dismissal');
    document.title='PASS';
}
if (location.search==='?kotone') {
    document.body.className=location.hash==='#light'?'light':'dark';
    const {kotone}=await import('./kotone-tests.js');
    await kotone({f,store,env,click,check,$,button,tick});
    document.title='PASS';
}
if (location.search==='?creative') {
    document.body.className=location.hash==='#light'?'light':'dark';
    const {creativeShell}=await import('./creative-tests.js');
    await creativeShell({store,kit,click,check,$,button,tick});
    document.title='PASS';
}
if (location.search==='?reviews') {
    const {withAdjustment}=await import('../../src/core/project.js');
    const {save,pin}=await import('../../src/core/creative.js');
    const voice={version:1,id:'p_voice',category:'Voice',revision:1,name:'Voice',text:'Kind'};
    const base={version:1,id:'p_base',type:'Character',revision:1,name:'Kit',refs:[pin(voice)]};
    const id=kit.id;
    await click('Characters');await click($('.cs-character-tile'));
    store.update(p=>({...withAdjustment(p,id,[],{projectId:p.id,characterId:id,request:'a',mode:'edit',changes:[{target:'name',before:'A',after:'B'}]}),
        creative:[voice,base,{...voice,revision:2,text:'Update'}].reduce(save,p.creative),
        proposals:[{id:'p',title:'Change',target:{type:'characters',id,path:'card.data.name'},before:'Kit',after:'New',status:'pending'}],
        creativeReviews:[{projectId:p.id,kind:'extraction',owner:id,name:'Kit'},{projectId:p.id,kind:'adaptation',owner:base.id,name:'Kit',base:pin(base),rows:[{id:voice.id,category:'Voice',action:'Preserve',text:voice.text}]}]}));
    await tick();
    check(button('All (4)')&&button('Review extraction')&&!button('Review adaptation')&&button('Review adjustment'),'Selection scope');
    await click('All (4)');check(button('Review adaptation')&&!$('.cs-insp-body .cs-empty'),'All scope');
    await click('Review adaptation');check(!$('.cs-inspector')&&$('.cs-creative'),'owner uncovered');
    document.title='PASS';
}
if (location.search.startsWith('?vision')) {
    await fromPicture(new URLSearchParams(location.search).get('vision') || 'success');
    document.title = 'PASS';
}
if (location.search === '?mira') {
    await miraJourney();
    document.title = 'PASS';
}
if (location.search === '?test' && location.pathname.endsWith('/studio.html')) {
    await switches();
    await bulk();
    await backup();
    check(!f.unexpected.length && !f.calls.length, 'unexpected host calls');
    document.title = 'PASS';
}
