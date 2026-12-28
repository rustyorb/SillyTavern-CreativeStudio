import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, newCharacter } from '../src/core/project.js';
import { save, resolve, pin, emptyLibrary, decide } from '../src/core/creative.js';
import { pack, install, linkAccount } from '../src/core/creative-package.js';
import { isolateCreative } from '../src/core/creative-backup.js';
import { adaptation, saveEdition } from '../src/core/adaptation.js';
import { passages, sourceRevision, approveExtraction } from '../src/core/extraction.js';
import { prepareTask } from '../src/ai/tasks.js';

const voice = {version:1, revision:1, id:'a_voice', name:'Voice', category:'Voice', text:'Sing'};
const singer = {version:1, revision:1, id:'a_singer', name:'Singer', type:'Character', refs:[pin(voice)]};
const library = (...items) => items.reduce(save, emptyLibrary());
const last = lib => Object.values(lib.heads).at(-1);
const gesture = {...voice,id:'p_hand',name:'Gesture',category:'Appearance',text:'Hands',requires:[pin(voice)]};
const root = {...singer,id:'p_root',refs:[pin(gesture)]};

test('changing the sole path to a protected fact retains that fact independently', () => {
    const p = {...createProject(),creative:library(voice,gesture,root)};
    for (const action of ['Adapt','Remove','Replace']) {
        const plan = adaptation(p,root.id,'Setting','Manual');
        Object.assign(plan.rows[0],{action,text:'Smile'});
        const {creative} = saveEdition(p,plan);
        assert.ok(resolve(creative,last(creative)).facts.some(d=>pin(d)===pin(voice)),action);
    }
});

test('Manual editions never store an unsubmitted analysis target', () => {
    const p = {...createProject(),creative:library(voice,gesture,root)};
    const plan = adaptation(p,root.id,'Setting','Manual');
    plan.target='UNSENT';
    assert.doesNotMatch(JSON.stringify(saveEdition(p,plan)),/UNSENT/);
});

test('emptying a required composition blocks resolution rather than weakening a package', () => {
    const needs = {...gesture,requires:[pin(singer)]};
    const lib = library(voice,singer,needs);
    assert.throws(()=>save(lib,{...root,refs:[pin(needs)],decisions:[{target:voice.id,use:null}]}),/required.*a_singer|a_singer.*required/);
});

test('link and backup omit excluded Account text even from old snapshots', () => {
    const hidden = {...voice,id:'a_hidden',text:'EXCLUDED'};
    const chosen = {...singer,refs:[pin(hidden),pin(voice)],decisions:[{target:hidden.id,use:null}]};
    const creative = linkAccount(emptyLibrary(),library(voice,hidden,chosen),pin(chosen));
    const p = {...createProject(),creative:structuredClone(creative)};
    p.creative.snapshots[pin(hidden)]=hidden;
    isolateCreative(p);
    assert.deepEqual(resolve(p.creative,last(p.creative)).facts,[voice]);
    assert.doesNotMatch(JSON.stringify([creative,p.creative]),/EXCLUDED/);
});

test('an Account character with a locally reconciled voice can be copied into either scope', () => {
    const linked = linkAccount(emptyLibrary(),library(voice,singer),pin(singer));
    const detached = decide(linked,last(linked),voice,undefined,'detach');
    const pkg = pack(detached,[Object.values(detached.heads)[0]]);
    for (const scope of ['a','p']) {
        const copy = install(emptyLibrary(),pkg,scope,'copy');
        assert.deepEqual(resolve(copy,last(copy)).facts.map(x=>x.text),['Sing']);
        assert.ok(Object.keys(copy.heads).every(id=>id.startsWith(scope+'_')));
    }
});

test('copying a second variant also remaps earlier Account parents of the same identity', () => {
    const group={...singer,id:'a_group',refs:[pin(singer)]};
    const linked=linkAccount(emptyLibrary(),library(voice,singer,group),pin(group));
    const local=decide(linked,last(linked),voice,undefined,'detach');
    const variant={...singer,id:'p_variant',refs:[pin(singer)],decisions:local.snapshots[Object.values(local.heads)[0]].decisions};
    const pkg=pack(save(local,variant),[pin(group),pin(variant)]);
    const copy=install(emptyLibrary(),pkg,'a','copy');
    assert.equal(Object.values(copy.heads).length,pkg.items.length);
});

test('refuse inline media before submitting a selected passage; allow excluding just that greeting', () => {
    const ch = newCharacter('Singer');
    ch.card.data.first_mes='Hello ![photo](data:image/png;base64,QUJD)';
    const source=passages(ch.card);
    assert.throws(()=>prepareTask('creative.extract',{source}),/media/i);
    assert.doesNotMatch(prepareTask('creative.extract',{source:source.filter(x=>x.key!=='first')}).user,/QUJD/);
});

function review(name,n) {
    const p = createProject(), ch = newCharacter(name);
    ch.card.data.description='Sings';p.characters=[ch];
    const rows = Array.from({length:n},(_,i)=>({id:`p_${i}`,category:'Personality',text:'Sings',
        destination:i===0?'Identity':i===1?'Source edition':'Reject',evidence:[{key:'description',quote:'Sings',origin:'Explicit'}]}));
    p.creativeReviews=[{kind:'extraction',owner:ch.id,projectId:p.id,revision:sourceRevision(ch),name,rows}];
    return p;
}
test('private backup keeps valid reviews grown by selective extraction', () => {
    const p=review('Singer',257);
    assert.equal(isolateCreative(p),0);
    assert.ok(approveExtraction(p,p.creativeReviews[0]).creative.heads.p_0);
});
test('generated labels for long native names fit without changing the source', () => {
    const p=review('a'.repeat(150),2);
    const q=approveExtraction(p,p.creativeReviews[0]);
    assert.equal(q.characters[0].card.data.name,'a'.repeat(150));
    assert.equal(resolve(q.creative,last(q.creative)).facts.length,2);
});
