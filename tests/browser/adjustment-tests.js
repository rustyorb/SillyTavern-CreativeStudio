// Local fixture only. Open adjustment.html with test:browser:serve. No model or live writes.
import { html, render, useState } from '../../vendor/preact-htm.mjs';
import { CharactersArea } from '../../src/ui/areas/characters.js';
import { createEnvironment } from '../../src/st/env.js';
import { createStore } from '../../src/core/store.js';
import { useStore } from '../../src/ui/store.js';
import { createProject, newCharacter, newLorebookArtifact, migrateProject } from '../../src/core/project.js';

const p = createProject(), kit = newCharacter('Kit'), twin = newCharacter('Kit');
kit.card.data.description = 'She survived a shipwreck with her sister. She fears deep water.';
kit.card.data.first_mes = 'Good morning.';
kit.authoring = {id:'profile:studio-living'};
p.characters.push(kit, twin);
p.lorebooks.push(newLorebookArtifact('Grey Shoals'), newLorebookArtifact('Home'));
kit.links.lorebooks = p.lorebooks.map(b => b.id);
twin.links.lorebooks = [p.lorebooks[0].id];
const restored = location.search === '?test' ? null : sessionStorage.getItem('project');
const store = createStore(restored ? migrateProject(JSON.parse(restored)) : p, { sticky: ['adjustmentChats'] });
store.subscribe(project => sessionStorage.setItem('project', JSON.stringify(project)));
const calls = [], writes = [];
window.fetch = async url => { writes.push(url); throw new Error('Unexpected live request'); };
const edit = { reply: 'Here is a tighter version.', mode: 'edit', edits: [{ target: 'description', text: 'Keeper' }] };
const ctx = { mainApi: 'openai', extensionSettings: {}, generateRaw: async ({ prompt, jsonSchema }) => {
    calls.push(prompt);
    if (jsonSchema.name !== 'character_adjustment') return JSON.stringify({ variants: [{ text: 'Ordinary rewrite', label: 'New', rationale: 'Short' }] });
    return JSON.stringify(await fixture.answer(JSON.parse(prompt[1].content)));
} };
window.SillyTavern = { getContext: () => ctx };
const fixture = window.fixture = { store, calls, writes, edit, answer: () => edit };
const env = await createEnvironment();
env.storage.saveProject = async () => ({ where: 'server' });
env.attachStore(store);
function App() {
    const project = useStore(store);
    const [selection, setSelection] = useState({ type: 'characters', id: project.characters[0].id, tab: 'adjust' });
    fixture.open = i => setSelection({ type: 'characters', id: project.characters[i].id, tab: 'adjust' });
    fixture.close = () => setSelection(null);
    if (!selection) return null;
    return html`<${CharactersArea} store=${store} env=${env} project=${project} selection=${selection} setSelection=${setSelection} />`;
}
render(html`<${App} />`, document.querySelector('#root'));

// Add ?test for automated checks. The same buttons support Tab + Enter in manual runs.
const root = document.querySelector('#root');
const button = name => [...root.querySelectorAll('button')].find(b => b.textContent.trim() === name);
const check = (ok, message) => { if (!ok) throw new Error(message); };
const tick = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
async function send(message) {
    const input = root.querySelector('.cs-adjust textarea');
    input.value = message;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await tick();
    button('Send').click();
    await tick();
}
async function review() {
    await send('Tighten Description');
    check(calls[0][0].content.includes('independent interests'), 'Adjustment lost assigned guidance');
    check(store.get().characters[0].card.data.description.includes('shipwreck'), 'Hands-free applied a preview');
    check(!store.get().proposals.length && root.querySelectorAll('.cs-adjust-pair').length === 1, 'Expected one private preview');
    for (const name of ['Apply changes', 'Discard']) {
        button(name).focus();
        check(document.activeElement === button(name) && button(name).tabIndex === 0, 'Unreachable review button');
    }
    button('Discard').click();
    await tick();
    check(!button('Apply changes') && calls.length === 1, 'Discard should be local');
    await send('Try again');
    button('Apply changes').click();
    await tick();
    check(calls.length === 2 && store.get().characters[0].card.data.description === 'Keeper', 'Approval did not match preview');
    button('Write').click();
    await tick();
    root.querySelector('[data-card-field=description] button').click();
    await tick();
    button('Rewrite').click();
    await tick();
    check(store.get().characters[0].card.data.description === 'Ordinary rewrite', 'Ordinary Ask AI no longer applies');
    check(!store.get().playtests.length && !writes.length, 'Unexpected playtest or live request');
}
async function lateResults() {
    fixture.open(0);
    await tick();
    const chat = () => store.get().adjustmentChats[kit.id];
    const request = () => JSON.parse(calls.at(-1)[1].content);
    await send('Explain this');
    check(request().fields.description === 'Ordinary rewrite' && !request().draft, 'Approval was not cleared');
    const prior = chat().preview;
    fixture.answer = () => ({ ...edit, edits: [...edit.edits, { target: 'publish' }] });
    await send('Invalid');
    check(chat().preview === prior && root.querySelector('[role=alert]'), 'Invalid reply lost preview');
    fixture.answer = () => { throw new Error('Offline'); };
    await send('Offline');
    check(chat().preview === prior, 'Failed reply lost preview');
    let finish;
    fixture.answer = () => new Promise(resolve => { finish = resolve; });
    await send('Cancel');
    button('Cancel').click();
    fixture.open(1);
    await tick();
    finish(edit);
    await tick();
    check(chat().preview === prior && !store.get().adjustmentChats[twin.id], 'Cancelled response landed');
    await send('Leave before completion');
    fixture.open(0);
    await tick();
    finish(edit);
    await tick();
    check(!store.get().adjustmentChats[twin.id], 'Reply landed after navigation');
    await send('Discard during generation');
    button('Discard').click();
    await tick();
    fixture.answer = () => ({ ...edit, edits: [{ target: 'scenario', text: 'At sea' }] });
    await send('New request');
    check(!request().draft && !request().conversation.length, 'Discarded draft leaked into request');
    const latest = chat().preview;
    finish(edit);
    await tick();
    check(latest?.changes[0].target === 'scenario' && chat().preview === latest && chat().turns.length > 2, 'Late reply replaced latest preview');
}

async function recovery() {
    button('Discard').click();
    await tick();
    const book = store.get().lorebooks[0];
    const entry = { uid: 0, comment: 'Storm', content: 'Old story', key: ['storm'] };
    function manual(content) {
        store.update(q => ({ ...q, lorebooks: [{ ...book, data: { entries: { 0: { ...entry, content } } } }, q.lorebooks[1]] }));
    }
    manual('Original');
    const move = { mode: 'move', reply: 'Together', edits: [edit.edits[0],
        { target: 'entry:0', comment: 'Storm', key: ['storm'], content: 'Moved story' }] };
    fixture.answer = () => move;
    await send('Move story to Grey Shoals');
    const draft = store.get().adjustmentChats[kit.id].preview;
    manual('Manual version');
    await tick();
    check(button('Apply changes').disabled && root.textContent.includes('entry:0'), 'Stale move allowed');
    fixture.answer = () => { throw new Error('Offline'); };
    button('Regenerate').click();
    await tick();
    check(store.get().adjustmentChats[kit.id].preview === draft, 'Failed regeneration removed draft');
    fixture.answer = data => {
        check(!data.draft && data.entries[0].content === 'Manual version', 'Regeneration used stale data');
        return move;
    };
    button('Regenerate').click();
    await tick();
    check(!button('Apply changes').disabled && root.textContent.includes('Manual version'), 'Regeneration failed');
    env.storage.saveProject = async () => ({ where: 'browser', error: 'Offline' });
    fixture.answer = () => ({ mode: 'discuss', reply: 'The trigger is storm.', edits: [] });
    await send('Why storm?');
    await env.flush();
    await tick();
    check(root.textContent.includes('Saved locally only'), 'No local-only warning');
    env.storage.saveProject = async () => { throw new Error('Full'); };
    await send('Explain again');
    await env.flush();
    await tick();
    check(root.textContent.includes('Save failed') && button('Apply changes'), 'Discussion not retained');
    env.storage.saveProject = async () => { throw new Error('Full'); };
    button('Apply changes').click();
    await env.flush();
    await tick();
    check(root.textContent.includes('Save failed') && store.get().lorebooks[0].data.entries[0].content === 'Moved story', 'Approval save failure hidden');
    env.storage.saveProject = async () => ({ where: 'browser', error: 'Offline' });
    button('Retry save').click();
    await tick();
    check(root.textContent.includes('Saved locally only'), 'Approval not flagged local-only');
    env.storage.saveProject = async () => ({ where: 'server' });
    button('Retry save').click();
    await tick();
    check(env.saveState().status === 'idle' && !button('Retry save'), 'Retry failed');
}

if (location.search === '?test') {
    await review();
    await lateResults();
    await recovery();
    document.title = 'PASS';
}

// ?shipwreck runs the complete author workflow across an actual reload.
if (location.search === '?shipwreck') {
    const description = 'She loves her sister and fears deep water.';
    const story = 'The sisters survived a shipwreck.';
    if (!restored) {
        fixture.answer = ({ request, destination, draft }) => {
            if (!destination) return { mode: 'discuss', reply: 'Which book?', edits: [] };
            check(destination === 'Grey Shoals', 'Wrong destination');
            if (request.startsWith('Why')) return { mode: 'discuss', reply: 'Both keys recall the accident.', edits: [] };
            if (draft) return { mode: 'edit', reply: 'Kept the sister.', edits: [{ target: 'description', text: description }] };
            return { mode: 'move', reply: 'Review the move.', edits: [
                { target: 'description', text: 'She fears deep water.' },
                { target: 'newEntry:1', comment: 'Shipwreck', content: story, key: ['shipwreck', 'Grey Shoals'] },
            ] };
        };
        await send('Move the shipwreck to lore');
        check(root.textContent.includes('Which book?') && !button('Apply changes'), 'Missing clarification');
        const select = root.querySelector('.cs-adjust select');
        select.value = p.lorebooks[0].id;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        await send('Use this book');
        await send('Keep the sister line');
        await send('Why those keys?');
        check(root.textContent.includes('Shared lorebook') && root.textContent.includes(description), 'Incomplete preview');
        check(!store.get().lorebooks[0].data.entries[0] && store.get().characters[0].card.data.description.includes('shipwreck'), 'Premature write');
        fixture.close();
        await tick();
        fixture.open(1);
        await tick();
        check(!root.querySelector('[role=log]') && !button('Apply changes'), 'Namesake inherited draft');
        check(!writes.length && calls.length === 4, 'Unexpected requests');
        location.reload();
    } else {
        const original = store.get();
        check(root.textContent.includes('Both keys recall') && root.querySelectorAll('.cs-adjust-pair').length === 2, 'Did not resume');
        check(root.textContent.includes(story) && root.textContent.includes(description), 'Wrong preview');
        check(root.querySelector('.cs-adjust').scrollWidth <= root.querySelector('.cs-adjust').clientWidth, 'Review overflow');
        document.title = 'Review ready';
        fixture.verify = () => {
            const applied = store.get();
            const entries = Object.values(applied.lorebooks[0].data.entries);
            check(applied.characters[0].card.data.description === description && entries.length === 1 && entries[0].content === story, 'Wrong result');
            check(entries[0].key.join(', ') === 'shipwreck, Grey Shoals', 'Wrong keys');
            store.undo();
            check(store.get().characters === original.characters && store.get().lorebooks === original.lorebooks, 'Partial undo');
            store.redo();
            check(store.get().characters === applied.characters && store.get().lorebooks === applied.lorebooks, 'Partial redo');
            check(!calls.length && !writes.length, 'Unexpected publication or generation');
            sessionStorage.removeItem('project');
            return { description, entries: entries.length, calls: calls.length, writes: writes.length };
        };
    }
}
