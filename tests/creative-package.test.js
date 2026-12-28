import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/creative.js';
import * as P from '../src/core/creative-package.js';
const d={version:1,revision:1,name:'Tea',id:'p_tea',category:'Voice',text:'Kind'};
const species={version:1,revision:1,name:'Species',type:'Species',id:'p_s',refs:[C.pin(d)]};
const one={...species,id:'p_one',type:'Character',refs:[C.pin(species)]},two={...one,id:'p_two'};
const l=[d,species,one,two,{...d,id:'p_flat',text:'PRIVATE'}].reduce(C.put,C.emptyLibrary());
const pack=()=>P.pack(l,[C.pin(one),C.pin(two)]);
test('promotion closure, shared dependencies, independent copy and deletion',()=>{
    const a=P.install(C.emptyLibrary(),pack(),'a','copy');
    assert.equal(Object.keys(a.heads).length,4);
    assert.doesNotMatch(JSON.stringify(a),/PRIVATE|p_tea/);
    const keys=Object.values(a.heads);
    const voice=keys.find(k=>a.snapshots[k].category);
    assert.throws(()=>P.remove(a,voice),/required/);
    assert.equal(P.remove(l,l.heads.p_flat).heads.p_flat,undefined);
    const copy=P.install(C.emptyLibrary(),P.pack(a,[voice]),'p','copy');
    const local=Object.values(copy.snapshots)[0];
    C.save(copy,{...local,text:'different',revision:2});
    assert.equal(a.snapshots[voice].text,'Kind');
    assert.equal(P.install(l,pack(),'p','cancel'),l);
});
test('collection constraints follow copied IDs, not unrelated destination items',()=>{
    const other={...d,id:'p_other',text:'Loud',incompatible:[d.id,'p_flat']};
    const src=C.save(l,other), pkg=P.pack(src,[C.pin(other),C.pin(d)]);
    assert.deepEqual(pkg.items.find(x=>x.id===other.id).incompatible,[d.id]);
    for(const [scope,target] of [['a',C.emptyLibrary()],['p',C.save(C.emptyLibrary(),{...d,text:'Different'})]]){
        const installed=P.install(target,pkg,scope);
        const pair=P.entries(installed).filter(x=>x.text!=='Different');
        assert.throws(()=>C.save(installed,{...one,id:scope+'_test',refs:pair.map(C.pin)}),/incompatible/);
    }
});
test('export prunes an empty inherited branch without exporting its excluded fact',()=>{
    const root={...one,refs:[C.pin(species),l.heads.p_flat],decisions:[{target:d.id,use:null}]};
    const src=C.save(l,{...root,revision:2});
    const pkg=P.pack(src,[src.heads.p_one]);
    assert.deepEqual(pkg.items.map(x=>x.id),['p_flat','p_one']);
});
test('a remapped dependency forks its consumers without retargeting the existing roots',()=>{
    const target=C.save(l,{...d,revision:2,text:'Updated'});
    const result=P.install(target,pack(),'p');
    assert.deepEqual(result.heads.p_one,target.heads.p_one);
    const copies=P.entries(result).filter(x=>x.type==='Character'&&!target.heads[x.id]);
    assert.equal(copies.length,2);
    assert.equal(copies[0].refs[0],copies[1].refs[0]);
    assert.notEqual(copies[0].refs[0],target.heads.p_s);
    assert.equal(C.resolve(result,C.pin(copies[0])).facts[0].text,'Kind');
});
test('package conflict options, correct remapping and atomic validation',()=>{
    assert.deepEqual(P.install(l,pack(),'p'),l);
    const conflict=C.save(C.emptyLibrary(),{...d,text:'different'});
    const copied=P.install(conflict,pack(),'p');
    assert.equal(C.resolve(copied,copied.heads.p_one).facts[0].text,'Kind');
    assert.equal(Object.keys(copied.heads).length,5);
    const updated=P.install(conflict,pack(),'p','update');
    assert.equal(updated.snapshots[updated.heads.p_tea].revision,2);
    for(const bad of [{version:9},{script:'hi'},JSON.parse('{"__proto__":1}'),{refs:['https://example.invalid']},{text:'x'.repeat(2000000)}]) {
        const pkg=pack();pkg.items[pkg.items.length-1]={...pkg.items.at(-1),...bad};
        assert.throws(()=>P.install(conflict,pkg,'p'));
        assert.equal(Object.keys(conflict.heads).length,1);
    }
});
