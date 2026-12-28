import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,newCharacter,withAdjustment} from '../src/core/project.js';
import {inventory,setReview} from '../src/core/creative-review.js';
import {createStore} from '../src/core/store.js';

test('one decision per owner; notices do not count and consumed reviews stay consumed',()=>{
    const p=createProject(), c=newCharacter('Same');
    p.characters=[c,newCharacter('Same')];
    p.creative.heads.p_base='revision-notice';
    p.proposals=[{target:{type:'characters',id:c.id},status:'pending'}];
    const store=createStore(withAdjustment(p,c.id,[],{projectId:p.id,characterId:c.id,request:'a',mode:'edit',changes:[{target:'name',before:'A',after:'B'}]}),{sticky:['creativeReviews']});
    const extraction={projectId:p.id,kind:'extraction',owner:c.id};
    setReview(store,undefined,extraction);
    setReview(store,undefined,{projectId:p.id,kind:'adaptation',owner:'p_base'});
    assert.throws(()=>setReview(store,extraction,{...extraction,rows:Array(2049).fill({})}),/2048/);
    const revised={...extraction,revision:2};
    setReview(store,extraction,revised);
    assert.equal(inventory(store.get()).total,4);
    assert.throws(()=>setReview(store,extraction,null));
    setReview(store,revised,null,p=>p);store.undo();
    assert.equal(inventory(store.get()).total,3);
    assert.equal(inventory(store.get()).creative[0].kind,'adaptation');
});
