import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,migrateProject} from '../src/core/project.js';
import {pin,save,resolve} from '../src/core/creative.js';
import {adaptation,saveEdition,changes,modes} from '../src/core/adaptation.js';
import {createStore} from '../src/core/store.js';
import {setReview} from '../src/core/creative-review.js';
const p=createProject();
const fact=(id,category,text)=>({version:1,revision:1,id:'p_'+id,name:'Kotone',category,text});
const tea=fact('tea','Personality','Proud of tea; flusters with praise');
const magic=fact('magic','Abilities','Foxfire');
const tail={...fact('tail','Appearance','Tail swishes'),requires:[pin(magic)]};
const house=fact('house','Situation','Landlord');
const root={version:1,id:'p_root',revision:1,name:'Kotone',type:'Character',refs:[tea,magic,tail,house].map(pin)};
p.creative=[tea,magic,tail,house,root].reduce(save,p.creative);
const facts=p=>resolve(p.creative,Object.values(p.creative.heads).at(-1)).facts.map(x=>x.text);
test('operation defaults and overrides are independent of field policy; manual editions are pure',()=>{
    const before=structuredClone(p);
    for(const change of changes){
        assert.equal(adaptation(p,root.id,change).mode,['Opening','Situation'].includes(change)?'Automatic':'Reviewed');
        for(const mode of modes)assert.equal(adaptation(p,root.id,change,mode).mode,mode);
    }
    const professor=adaptation(p,root.id,'Species','Manual');
    professor.rows[1].action='Remove';assert.throws(()=>saveEdition(p,professor),/required/);
    Object.assign(professor.rows[2],{action:'Replace',text:'Fidgets with sleeves'});
    Object.assign(professor.rows[3],{action:'Adapt',text:'Human professor'});
    const next=migrateProject(JSON.parse(JSON.stringify(saveEdition(p,professor))));
    const neighbor=adaptation(next,Object.keys(next.creative.heads).at(-1),'Dependent role','Manual');
    Object.assign(neighbor.rows.at(-1),{action:'Adapt',text:'Neighbor'});
    assert.deepEqual(facts(saveEdition(next,neighbor)),[tea.text,'Fidgets with sleeves','Neighbor']);
    assert.equal(facts(next).at(-1),'Human professor');assert.deepEqual(p,before);
});
test('one approved edition, no stale approvals or resurrected reviews',()=>{
    const store=createStore(p,{sticky:['creativeReviews']});
    const r=adaptation(p,root.id,'Setting','Manual');
    setReview(store,undefined,r);
    const edited={...r,name:'Professor'};
    setReview(store,r,edited);
    assert.throws(()=>setReview(store,r,null,saveEdition),/changed/);
    assert.throws(()=>saveEdition({...p,creative:save(p.creative,{...root,revision:2})},edited),/changed/);
    setReview(store,edited,null,saveEdition);
    assert.notDeepEqual(store.get().creative,p.creative);
    store.undo();assert.deepEqual(store.get().creative,p.creative);assert.deepEqual(store.get().creativeReviews,[]);
});
