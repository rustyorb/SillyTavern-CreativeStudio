import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,newCharacter,assigned,cardForSt} from '../src/core/project.js';
import {createStore} from '../src/core/store.js';
import {pin,save} from '../src/core/creative.js';
import {planBasis,resolveAuthoring} from '../src/ai/authoring-context.js';
import {characterContext} from '../src/ui/field-context.js';
import {writingRequest,currentLibrary} from '../src/ui/authoring.js';
import {runStructured} from '../src/ai/gateway.js';
import {contentOf} from '../src/core/content.js';
import {captureAdjustment} from '../src/core/character-adjustment.js';
import {prepareTask} from '../src/ai/tasks.js';

test('scoped standalone openings exclude inseparable facts, cues, plans and evidence even during repair',async t=>{
    const calls=[];
    const profile={id:'profile:test',name:'Test',version:1,groups:[{kind:'knowledge',strategy:'keyword',name:'Facts',key:'g',entries:[{key:'f',keywords:['HIDDEN'],text:'TRIGGERED'}]}]};
    const ctx={extensionSettings:{creativeStudio:{authoring:{version:1,revision:1,items:[profile]}}},mainApi:'openai',generateRaw:async a=>{
        calls.push(JSON.stringify(a));return calls.length===1?'{}':JSON.stringify({greetings:['a','b','c'].map(text=>({text,situation:text}))});
    }};
    globalThis.SillyTavern={getContext:()=>ctx};t.after(()=>delete globalThis.SillyTavern);
    const p=createProject(),ch=assigned(newCharacter('Same'),{id:profile.id});p.characters=[ch];
    const voice={version:1,id:'p_v',revision:1,name:'Keeper',category:'Voice',text:'HIDDEN voice'};
    const root={version:1,id:'p_r',revision:1,name:'Keeper',type:'Character',refs:[pin(voice)]};
    p.creative=[voice,root].reduce(save,p.creative);p.creativeEvidence[pin(voice)]={quote:'PRIVATE EVIDENCE'};
    ch.edition=pin(root);ch.card.data.mes_example='HIDDEN example';ch.card.data.description='Visible';
    const writer=resolveAuthoring(currentLibrary(),{id:profile.id},contentOf(p));
    ch.plan={basis:planBasis(ch,writer),brief:'HIDDEN brief',sections:{x:'HIDDEN plan'}};
    const store=createStore(p);
    const opening=()=>writingRequest('character.greetings',characterContext({store,project:p,ch,field:'alternate_greetings'}).args(),p).request;
    assert.match(opening().user,/HIDDEN voice/);assert.doesNotMatch(opening().user,/EVIDENCE/);
    ch.aiContextExcluded={alternate_greetings:['mes_example']};ch.plan.basis=planBasis(ch,writer);
    await runStructured(ctx,opening());assert.equal(calls.length,2);
    assert.doesNotMatch(calls.join(''),/HIDDEN|TRIGGERED|EVIDENCE/);assert.match(calls[0],/Visible/);
    ch.card.data.description='My manual edit';ch.aiContextExcluded={};
    assert.match(opening().user,/My manual edit/);assert.doesNotMatch(opening().user,/HIDDEN (voice|plan|brief)/);
    const outputs=[cardForSt(p,ch),captureAdjustment(p,ch.id,'Improve'),prepareTask('media.prompts',{card:ch.card}),
        prepareTask('playtest.user-turn',{transcript:'Hi'}),writingRequest('playtest.scenarios',{characterId:ch.id,card:ch.card},p).request];
    assert.doesNotMatch(JSON.stringify(outputs),/EVIDENCE|HIDDEN (voice|plan|brief)/);
});
