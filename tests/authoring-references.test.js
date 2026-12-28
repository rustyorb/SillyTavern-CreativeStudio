import { test } from 'node:test';
import assert from 'node:assert/strict';

import { selectEntries, validateGroups } from '../src/ai/authoring-references.js';
const entries = [1,3].map((weight,i) => ({key:'e'+i,weight,text:'Sample '+i,keywords:[i?'hidden':'a.b']}));
const group = {key:'g',name:'sample',kind:'example',entries,count:1,strategy:'weighted'};
test('local strategies only consult permitted inputs, sampling without replacement', () => {
    const pick = (strategy, count=1, draw=0, manual=[]) => selectEntries({...group,strategy,count},'A.B',manual,()=>draw);
    assert.deepEqual(pick('weighted',1,0.249),['e0']);
    assert.deepEqual(pick('weighted',1,0.25),['e1']);
    for (const strategy of ['always','random','weighted']) assert.deepEqual(pick(strategy,5),['e0','e1']);
    assert.deepEqual(pick('keyword'),['e0']);
    assert.deepEqual(selectEntries({...group,strategy:'keyword'},'axb'),[]);
    assert.deepEqual(pick('manual'),[]);
    assert.deepEqual(pick('manual',1,0,['e1']),['e1']);
    assert.deepEqual(selectEntries({...group,entries:[]},''),[]);
    for (const weight of [0,-1,Infinity,NaN]) assert.throws(() => validateGroups([{...group,entries:[{...entries[0],weight}]}]));
});
