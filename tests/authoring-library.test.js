import { test } from 'node:test';
import assert from 'node:assert/strict';

import { registry, changeLibrary } from '../src/ai/authoring-library.js';

test('reserved identities cannot be installed, mutated or deleted, even from a backup', () => {
    for (const id of ['profile:studio-general','module:studio-craft']) {
        const item = registry().get(id);
        assert.throws(() => { item.name = 'Mine'; });
        assert.throws(() => registry([{ ...item }]), /reserved/);
        assert.throws(() => changeLibrary([], item, true), /reserved/);
        assert.throws(() => changeLibrary([], item), /reserved/);
        assert.notEqual(registry().get(id).name, 'Mine');
    }
});
test('names are not keys; reject bad scopes, collisions and unknown behavior', () => {
    const item = { id:'profile:mine', name:'General Character', version:1 };
    assert.equal(registry([item]).get(item.id).name, item.name);
    assert.throws(() => registry([item,item]), /Duplicate/);
    for (const bad of [{ id:'invalid' }, { stages:{ chat:'no' } }, { fields:{ unknown:'no' } }, { script:'no' }, { modules:['module:gone'] }])
        assert.throws(() => registry([{ ...item, ...bad }]));
});

import { createProject, migrateProject, newCharacter, setAuthoring, authoringFor } from '../src/core/project.js';
import { createStore } from '../src/core/store.js';
import { partsFor } from '../src/ai/authoring-library.js';
test('assignments follow IDs through undo and restore; manual writing and native data are independent', () => {
    const one=newCharacter('Mira'), two=newCharacter('Mira',null,{kind:'scenario'});
    const store=createStore({...createProject(),characters:[one,two]});
    assert.equal(authoringFor(one,registry()).id,'profile:studio-general');
    assert.equal(authoringFor(two,registry()).id,'profile:studio-gm');
    const custom={id:'profile:legacy',name:'Legacy Custom',version:1};
    assert.equal(authoringFor(one,registry([custom])).id,custom.id);
    store.update(p=>setAuthoring(p,one.id,{id:custom.id,values:{x:1}}));
    const [a,b]=migrateProject(JSON.parse(JSON.stringify(store.get()))).characters;
    assert.equal(partsFor(registry([{...custom,name:'Renamed'}]),authoringFor(a,registry()).id)[0].name,'Renamed');
    assert.equal(authoringFor(b,registry()).id,'profile:studio-gm');
    assert.throws(()=>partsFor(registry(),authoringFor(a,registry()).id),/Restore.*choose/);
    a.card.data.description='manual';
    assert.doesNotMatch(JSON.stringify(a.card),/profile:legacy/);
    store.undo(); assert.deepEqual(store.get().characters[0],one);
});
