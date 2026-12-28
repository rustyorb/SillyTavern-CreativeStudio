import { test } from 'node:test';
import assert from 'node:assert/strict';

import { controls, answers } from '../src/ai/authoring-parameters.js';
const id = 'module:test';
const params = ['toggle','choice','multiple','number','slider','short','long'].map((type,i) => ({
    type, key:type, label:type, default:[false,'one',['two'],0,2,'a','b'][i],
    ...([1,2].includes(i) && { options:['one','two'] }), ...([3,4].includes(i) && { min:0,max:3 }),
}));
const resolve = (parameters, overrides) => controls([{id,parameters},{id:'profile:test',overrides}]);
test('seven types, qualified defaults, hidden required values and explicit zero/false', () => {
    const list = resolve([...params,{key:'detail',type:'short',label:'Detail',required:true,when:{key:id+'/toggle',equals:true}}],
        [{key:id+'/number',default:3},{key:id+'/long',hidden:true}]);
    assert.equal(answers(list)[id+'/number'],3);
    assert.deepEqual(Object.values(answers(list,{[id+'/number']:0,[id+'/detail']:'hidden'})),[false,'one',['two'],0,2,'a']);
    assert.throws(() => answers(list,{[id+'/toggle']:true}),/Detail/);
    assert.throws(() => answers(list,{[id+'/choice']:'retired'}),/choice/);
});
test('invalid definitions and values fail closed', () => {
    for (const bad of [{type:'js'}, {type:'number',min:1,max:0}, {type:'choice',options:['x','x']}, {when:{key:id+'/toggle',equals:true}}, {when:'run()'}, {when:{key:'unknown',equals:false}}])
        assert.throws(() => resolve([{...params[0],...bad}]));
    assert.throws(() => resolve([...params,params[0]]));
    assert.throws(() => resolve(params,[{key:id+'/choice',default:'missing'}]));
    assert.throws(() => answers(resolve(params),{[id+'/slider']:4}));
});
