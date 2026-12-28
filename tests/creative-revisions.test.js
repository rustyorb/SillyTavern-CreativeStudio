import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/creative.js';
const v = n => ({id:'p_voice',revision:n,version:1,name:'Voice',category:'Voice',text:`version ${n}`});
const card={text:'older'};
test('linked, kept, adapted, detached and independent voices compare to their own pins',()=>{
    const root={version:1,id:'p_one',name:'One',revision:1,type:'Character',refs:[C.pin(v(1))]};
    const l=[v(1),root,v(2)].reduce(C.put,C.emptyLibrary());
    const choose=(lib,action,text)=>C.decide(lib,lib.heads.p_one,C.resolve(lib,lib.heads.p_one).facts[0],C.pin(v(2)),action,text);
    for (const [action,text,basis] of [['keep','version 1',1],['accept','version 2',2],['reconcile','my voice',2],['detach','version 1',0],['copy','version 1',0]]) {
        const next=C.put(JSON.parse(JSON.stringify(choose(l,action,'my voice'))),v(3));
        const fact=C.resolve(next,next.heads.p_one).facts[0];
        assert.equal(fact.text,text);
        assert.equal(C.compare(next,fact)?.accepted,basis ? C.pin(v(basis)) : undefined);
        assert.equal(C.resolve(next,C.pin(root)).facts[0].text,'version 1');
        assert.equal(card.text,'older');
    }
    assert.throws(()=>choose(C.put(l,v(3)),'accept'),/refresh/);
    delete l.heads.p_voice;
    assert.equal(C.compare(l,v(1)).available,false);
    assert.equal(C.resolve(l,C.pin(root)).facts.length,1);
    delete l.snapshots[C.pin(v(1))];
    assert.throws(()=>C.resolve(l,C.pin(root)),/snapshot/);
});
