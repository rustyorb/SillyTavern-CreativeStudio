import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/creative.js';
const leaf = (id, text = id, props = {}) => ({ version: 1, id: 'p_'+id, revision: 1, name: 'Same', category: 'Voice', text, ...props });
const root = (id, refs, decisions = []) => ({ version: 1, id: 'p_'+id, revision: 1, name: 'Same', type: 'Character', refs: refs.map(C.pin), decisions });
const library = (...items) => items.reduce((l,d) => C.put(l,d), C.emptyLibrary());
const voice = leaf('voice', '{{user}} /say Hello', {tags:['gentle'], purpose:'speech', guidance:'dialogue'});
const character = root('one',[voice]);
test('all types, categories, single component and inert namesakes', () => {
    for (const category of 'Identity Personality Voice Appearance Physiology Abilities Preferences Background Relationships Setting Affiliation Situation Examples Custom'.split(' ')) C.validate({...voice,category});
    for (const type of 'Character Species Setting Organization Archetype Relationship Custom'.split(' ')) C.validate({...character,type});
    for (const bad of [{version:2},{id:'__proto__'},{id:'https://remote'},{category:'Bad'},{script:'hi'},{text:''}]) assert.throws(()=>C.validate({...voice,...bad}));
    const l = library(voice,character);
    assert.equal(Object.keys(l.heads).length,2);
    assert.equal(l.snapshots[C.pin(voice)].text,voice.text);
});
const species = {...root('species',[voice]),type:'Species'};
const job = root('job',[voice]);
const other = leaf('other');
const graph = library(voice, species, job, other);
const resolve = (d,l=graph) => C.resolve(C.put(l,d),C.pin(d));
const exclude = target => ({target:target.id,use:null});
test('diamond has two paths but one contribution; parent vs leaf and replacement', () => {
    const run = decisions => resolve(root('d',[job,species,other],decisions));
    assert.deepEqual(run().facts.map(d=>d.id),[voice.id,other.id]);
    assert.equal(run().paths[voice.id].length,2);
    assert.equal(run([exclude(job)]).paths[voice.id].length,1);
    assert.deepEqual(run([exclude(voice)]).facts,[other]);
    assert.deepEqual(run([{target:voice.id,use:C.pin(other)}]).facts,[other]);
    assert.throws(()=>run([exclude(voice),{target:voice.id,use:C.pin(other)}]),/p_d.*competing/);
});
test('conflicts are path errors, not last-write-wins',()=>{
    const req = leaf('req','depends',{requires:[C.pin(voice)]});
    const bad = leaf('bad','incompatible',{incompatible:[voice.id]});
    const v2 = {...voice,revision:2};
    const l = [req,bad,v2].reduce(C.put,graph);
    assert.throws(()=>resolve(root('d',[req],[exclude(voice)]),l),/p_req.*required/);
    assert.throws(()=>resolve(root('d',[bad,species]),l),/p_bad.*incompatible.*p_voice/);
    assert.throws(()=>resolve(root('d',[v2,job]),l),/p_job.*revision/);
    assert.throws(()=>resolve({...job,revision:2,refs:[C.pin(job)]}),/p_job.*cycle/);
    let deep=job, data=graph;
    for(let i=0;i<20;i++){deep=root('r'+i,[deep]);data=C.put(data,deep);}
    assert.throws(()=>resolve(deep,data),/p_r19.*limit/);
});
