import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,newCharacter,migrateProject} from '../src/core/project.js';
import {passages,sourceRevision,extractRows,approveExtraction} from '../src/core/extraction.js';
import {createStore} from '../src/core/store.js';
import {setReview} from '../src/core/creative-review.js';
import {resolve} from '../src/core/creative.js';

test('approved source edition survives reload; stale owner and consumed draft cannot save',()=>{
    const p=createProject(),ch=newCharacter('Same'),other=newCharacter('Same');
    p.characters=[ch,other];ch.card.data.description='Tea with landlord';
    const claim={category:'Voice',destination:'Identity',key:'description',quote:'Tea',origin:'Explicit',text:'Tea'};
    const rows=extractRows({claims:[claim,{...claim,category:'Situation',destination:'Source edition',text:'Visit landlord',quote:'landlord'},claim]},{source:passages(ch.card)});
    rows[2].destination='Reject';rows[2].text='REJECTED';
    const r={projectId:p.id,kind:'extraction',owner:ch.id,revision:sourceRevision(ch),name:'Same',rows};
    p.creativeReviews=[r];
    const store=createStore(migrateProject(JSON.parse(JSON.stringify(p))),{sticky:['creativeReviews']});
    const save=()=>setReview(store,store.get().creativeReviews[0]??r,null,approveExtraction);
    save();assert.throws(save);const lib=store.get().creative;
    const roots=Object.values(lib.heads).filter(k=>lib.snapshots[k].type);
    assert.deepEqual(roots.map(k=>resolve(lib,k).facts.length),[1,2]);
    assert.doesNotMatch(JSON.stringify(lib),/REJECTED/);
    assert.deepEqual(store.get().characters,p.characters);store.undo();assert.deepEqual(store.get().creative,p.creative);assert.deepEqual(store.get().creativeReviews,[]);
    assert.throws(()=>approveExtraction({...p,characters:[other]},r),/Source changed/);
    ch.card.data.description='changed';assert.throws(()=>approveExtraction(p,r),/Source changed/);
});
