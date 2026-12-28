import { test } from 'node:test';
import assert from 'node:assert/strict';

import { registry } from '../src/ai/authoring-library.js';
import { exportPackage, importPlan } from '../src/ai/authoring-packages.js';
import { contributions,resolveAuthoring } from '../src/ai/authoring-context.js';
const m={id:'module:m',name:'Shared',version:1,parameters:[{key:'one',label:'One',type:'toggle'}]};
const p={id:'profile:p',name:'Writer',version:1,modules:[m.id],overrides:[{key:'module:m/one',default:true}],parameters:[{key:'two',label:'Two',type:'short',when:{key:'module:m/one',equals:true}}]};
const q={...p,id:'profile:q'};
const items=[m,p,q,{id:'profile:blank',name:'Blank',version:1}];
const pack=ids=>exportPackage(registry(items),ids);
const prompt=(lib,id)=>contributions(resolveAuthoring(registry(lib),{id,values:{secret:'PRIVATE'}},'adult'),'premise',[],'');
test('closed definitions only, single or shared, independent or shipped',()=>{
    for (const roots of [[m.id],[p.id,q.id],['profile:blank'],['profile:studio-living'],['module:studio-craft']]) {
        const raw=pack(roots); assert.doesNotMatch(raw,/PRIVATE|profileIds|generationRuns/);
        const plan=importPlan(raw,[]);
        assert.equal(plan.items.length,roots.length===2?3:1);
        if(roots[0].startsWith('profile:')) assert.equal(prompt(plan.items,plan.roots[0]),prompt(items,roots[0]));
        if(roots[0].includes(':studio-')) assert.notEqual(plan.roots[0],roots[0]);
    }
});
test('copies remap controls and links; explicit replacement reports dependents; identical reused',()=>{
    const raw=pack([p.id]);
    assert.equal(importPlan(raw,items).items.length,4);
    const local=[{...m,general:'mine'},p,q];
    const copy=importPlan(raw,local);const imported=copy.items.find(d=>d.id===copy.roots[0]);
    assert.notEqual(imported.modules[0],m.id);
    assert.equal(imported.overrides[0].key,imported.modules[0]+'/one');
    assert.equal(imported.parameters[0].when.key,imported.overrides[0].key);
    assert.equal(copy.items.find(d=>d.id===q.id).modules[0],m.id);
    const update=importPlan(raw,local,[m.id]);assert.equal(update.items.length,3);assert.equal(update.conflicts[0].used.length,2);
    const built=JSON.parse(pack(['profile:studio-general']));built.definitions.find(d=>d.id==='module:studio-craft').general='different';
    const result=importPlan(JSON.stringify(built),[]);assert.equal(result.items.length,2);
    assert.throws(()=>importPlan(JSON.stringify(built),[],['module:studio-craft']));
});
test('bad packages never mutate the original library',()=>{
    const before=structuredClone(items);const raw=JSON.parse(pack([p.id]));
    for (const bad of [{version:99},{definitions:[p]},{definitions:[m,p,m]},{definitions:[m,{...p,script:'x'}]},
        {definitions:[m,{...p,parameters:[{type:'run'}]}]},{...JSON.parse('{"__proto__":{}}')},{kind:'module'}])
        assert.throws(()=>importPlan(JSON.stringify({...raw,...bad}),items));
    assert.throws(()=>importPlan(' '.repeat(1100000),items));
    assert.deepEqual(items,before);
});
