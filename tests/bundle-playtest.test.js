import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, zipSync, strFromU8 } from '../vendor/fflate.mjs';

import { createProject, newCharacter, upsertArtifact } from '../src/core/project.js';
import { buildBundle } from '../src/core/bundle.js';
import { buildSandboxTurn, processReply, newScenario } from '../src/core/playtest.js';
import { newEntry } from '../src/core/lorebook.js';
import { defaultScript } from '../src/core/regex.js';
import { emptyCcPreset } from '../src/core/preset.js';
import { newSet, addQr } from '../src/core/qr.js';
import { importCardFile } from '../src/core/cardio.js';

function sampleProject() {
    let p = createProject('Lighthouse');
    const c = newCharacter('Eirik');
    c.card.data.description = 'A lighthouse keeper.';
    c.card.data.first_mes = 'The lamp gutters. (OOC: hi)';
    c.card.data.extensions.regex_scripts = [{ ...defaultScript('hide ooc'), findRegex: '/\\(OOC:.*?\\)/g', replaceString: '', markdownOnly: false, promptOnly: false, placement: [2] }];
    const world = { entries: {} };
    const e = newEntry(world, { comment: 'Smugglers', key: ['smuggler'], content: 'Smugglers use the north cove.' });
    world.entries[e.uid] = e;
    const lb = { id: 'lb1', name: 'Coast', data: world };
    c.links.lorebooks = ['lb1'];
    p = upsertArtifact(p, 'characters', c);
    p = upsertArtifact(p, 'lorebooks', lb);
    p = upsertArtifact(p, 'presets', { id: 'pr1', kind: 'cc', name: 'RP', data: emptyCcPreset(), versions: [] });
    const qs = addQr(newSet('Tools'), { label: 'Roll', message: '/echo {{roll:d20}}' }).set;
    p = upsertArtifact(p, 'qrSets', { id: 'q1', name: 'Tools', data: qs, links: { global: true, characters: [c.id] } });
    p = upsertArtifact(p, 'regexScripts', { id: 'rx1', scope: 'global', script: defaultScript('g') });
    return { p, c };
}

test('bundle contains ST-native files, manifest and README that round-trip', () => {
    const { p } = sampleProject();
    const { files, manifest } = buildBundle(p, { includeCharx: true });
    const paths = Object.keys(files).sort();
    for (const want of ['characters/Eirik.png', 'characters/Eirik.charx', 'worlds/Coast.json', 'presets/OpenAI Settings/RP.json', 'quick-replies/Tools.json', 'regex/global-regex.json', 'manifest.json', 'README.md', 'project.studio.json']) {
        assert.ok(paths.includes(want), `bundle has ${want}`);
    }
    const back = unzipSync(zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, [v, { level: 0 }]]))));
    const card = importCardFile(back['characters/Eirik.png'], 'Eirik.png');
    assert.equal(card.card.data.name, 'Eirik');
    assert.equal(JSON.parse(strFromU8(back['worlds/Coast.json'])).entries[0].comment, 'Smugglers');
    const readme = strFromU8(back['README.md']);
    assert.match(readme, /World Info panel → Import/);
    assert.match(readme, /character “Eirik”/);
    assert.equal(manifest.entries.find(e => e.type === 'character').scopedRegex, 1);
});

test('sandbox turn: prompt-stage regex, lore activation and reproducible config', () => {
    const { p, c } = sampleProject();
    const base = { characterId: c.id, presetId: 'pr1' };
    // ST stores the greeting after the AI-output "saved" regex stage (script.js first-message call site).
    const greeting = processReply(p, base, c.card.data.first_mes).stored;
    const cfg = { ...base, chat: [{ role: 'assistant', text: greeting }, { role: 'user', text: 'Tell me about the smuggler boats.' }] };
    const t = buildSandboxTurn(p, cfg);
    assert.ok(t.activation.activated.some(a => a.comment === 'Smugglers'));
    assert.ok(t.messages.some(m => m.content.includes('Smugglers use the north cove.')));
    assert.ok(!t.messages.some(m => m.content.includes('(OOC: hi)')));
    assert.equal(t.config.preset.name, 'RP');
    assert.ok(t.config.character.cardHash);
    const r = processReply(p, cfg, 'Fine. (OOC: brb) The boats.');
    assert.equal(r.stored, 'Fine.  The boats.');
    assert.ok(newScenario('Opening', c.id).userTurns.length >= 2);
});

test('bundle keeps the editing conversation only in the Studio backup', async () => {
    const { adjustmentChat, withAdjustment, migrateProject } = await import('../src/core/project.js');
    const { captureAdjustment, reviseAdjustment, applyAdjustment } = await import('../src/core/character-adjustment.js');
    const { p, c } = sampleProject();
    const draft = reviseAdjustment(captureAdjustment(p, c.id, 'Private request'), {
        mode: 'move', reply: 'Review', edits: [{ target: 'description', text: 'Keeper' },
            { target: 'newEntry:0', comment: 'Lamp', key: ['lamp'], content: 'New lore' }],
    });
    const saved = withAdjustment(p, c.id, [{ role: 'user', text: 'Private request' }], draft);
    for (const [approved, project] of [[false, saved], [true, applyAdjustment(saved, c.id, draft)]]) {
        const { files } = buildBundle(project);
        const card = importCardFile(files['characters/Eirik.png'], 'Eirik.png').card;
        const world = JSON.parse(strFromU8(files['worlds/Coast.json']));
        assert.equal(card.data.description, approved ? 'Keeper' : c.card.data.description);
        assert.equal(world.entries[1]?.content, approved ? 'New lore' : undefined);
        assert.doesNotMatch(JSON.stringify({ card, world }), /Private request|adjustmentChats|newEntry:0/);
        const back = migrateProject(JSON.parse(strFromU8(files['project.studio.json'])));
        assert.deepEqual(adjustmentChat(back, c.id), adjustmentChat(project, c.id));
    }
});

test('backup drops only the deleted namesake’s chat, not its sticky Undo record', async () => {
    const { removeArtifact, withAdjustment } = await import('../src/core/project.js');
    const { createStore } = await import('../src/core/store.js');
    const { p, c } = sampleProject(), twin = newCharacter('Eirik'); p.characters.push(twin);
    const chat = (p, id, text) => withAdjustment(p, id, [{ role: 'user', text }], null);
    const store = createStore(chat(chat(p, c.id, 'deleted marker'), twin.id, 'valid marker'), { sticky: ['adjustmentChats'] });
    store.update(q => removeArtifact(q, 'characters', c.id));
    const backup = strFromU8(buildBundle(store.get()).files['project.studio.json']);
    assert.match(backup, /valid marker/); assert.doesNotMatch(backup, /deleted marker/);
    store.undo(); assert.equal(store.get().adjustmentChats[c.id].turns[0].text, 'deleted marker');
});

test('native paths reject collisions after normalization; renamed books retain distinct links', () => {
    for (const type of ['lorebooks', 'presets', 'qrSets']) {
        for (const names of [['Sea','Sea'], ['Sea','SEA'], ['A/B','A:B'], ['S'.repeat(81),'S'.repeat(80)]]) {
            const { p } = sampleProject();
            p[type] = names.map((name, id) => ({ ...p[type][0], id, name, data: { ...p[type][0].data, name } }));
            assert.throws(() => buildBundle(p), e => /rename/i.test(e.message) && names.every(n => e.message.includes(n)));
        }
    }
    const { p, c } = sampleProject(), twin = newCharacter('Eirik');
    twin.links.lorebooks = ['lb2']; p.characters.push(twin);
    p.lorebooks.push({ id: 'lb2', name: 'Tools', data: { entries: {} } });
    const { files, manifest } = buildBundle(p, { includeCharx: true });
    for (const [base, book] of [['Eirik', 'Coast'], ['Eirik-2', 'Tools']]) {
        for (const path of [`worlds/${book}.json`, `characters/${base}.charx`, `characters/${base}.png`]) {
            assert.ok(files[path] && manifest.entries.some(e => e.path === path));
        }
        assert.equal(importCardFile(files[`characters/${base}.png`], 'c.png').card.data.extensions.world, book);
    }
});

import { registry } from '../src/ai/authoring-library.js';
import { resolveAuthoring, compatiblePlan, planBasis } from '../src/ai/authoring-context.js';
import { assigned, authoringFor } from '../src/core/project.js';
import { exportCard } from '../src/core/cardio.js';
import { prepareTask } from '../src/ai/tasks.js';

test('private writing survives restoring a copy but never leaves through native files or chat',async()=>{
    const {openProjectBytes}=await import('../src/ui/importer.js');
    const {p,c}=sampleProject();const id='profile:private';
    const map=registry([{id,version:1,name:'Private',general:'PRIVATE_DIRECTIVE',parameters:[{key:'one',label:'One',type:'short'}]}]);
    const ch=assigned(c,{id,values:{[id+'/one']:'PRIVATE_ANSWER'}});
    const w=resolveAuthoring(map,authoringFor(ch,map),'mature');
    ch.plan={brief:'PRIVATE_BRIEF',sections:{x:'PRIVATE_PLAN'},basis:planBasis(ch,w)};
    p.characters=[ch];const {files}=buildBundle(p,{includeCharx:true});
    const bytes=zipSync(files);
    for (const [name,data] of Object.entries(files)) if(name.endsWith('.charx') || name.endsWith('.png')) {
        const native=importCardFile(data,name).card;
        assert.equal(native.data.description,c.card.data.description);assert.doesNotMatch(JSON.stringify(native),/PRIVATE_/);
    }
    assert.ok(files['characters/Eirik.charx']);
    for (const kind of ['json-v3','json-v2','json-st']) assert.doesNotMatch(strFromU8(exportCard(kind,ch).bytes),/PRIVATE_/);
    assert.doesNotMatch(strFromU8(files['worlds/Coast.json']),/PRIVATE_/);
    let restored;
    const env={storage:{listProjects:async()=>[p]},toast:()=>{},saveState:()=>({where:'server'})};
    assert.ok(await openProjectBytes({get:()=>p},env,bytes,'copy.zip',{replace:v=>{restored=v;return true;}}));
    assert.notEqual(restored.id,p.id);const back=restored.characters[0];
    assert.deepEqual(back.authoring,ch.authoring);assert.deepEqual(compatiblePlan(back,w),ch.plan);
    assert.throws(()=>resolveAuthoring(registry(),authoringFor(back,registry()),'mature'),/Restore/);
    assert.doesNotMatch(JSON.stringify(restored),/PRIVATE_DIRECTIVE/);
    assert.match(prepareTask('playtest.scenarios',{writer:w,card:ch.card}).system,/PRIVATE_DIRECTIVE/);
    const turn=buildSandboxTurn(p,{characterId:ch.id,presetId:'pr1',chat:[{role:'user',text:'Good morning.'}]});
    assert.doesNotMatch(JSON.stringify(turn.messages),/PRIVATE_/);
    assert.doesNotMatch(JSON.stringify(p.presets),/PRIVATE_/);
    for(const task of ['playtest.user-turn','media.prompts','preset.generate-cc']) assert.doesNotMatch(JSON.stringify(prepareTask(task,{card:ch.card})),/PRIVATE_/);
});
