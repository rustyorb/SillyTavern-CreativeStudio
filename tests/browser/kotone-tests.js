// Deterministic transport fixture, not a writing-quality or playtest evaluation.
import { createProject, newCharacter, cardForSt } from '../../src/core/project.js';
import { createStore } from '../../src/core/store.js';
import { resolve } from '../../src/core/creative.js';
import { buildBundle } from '../../src/core/bundle.js';
import { exportCard } from '../../src/core/cardio.js';
import { importCard } from '../../src/ui/importer.js';
import { zipSync, unzipSync, strFromU8 } from '../../vendor/fflate.mjs';

export async function kotone({f,store,env,click,check,$,button,tick}) {
    const cues='Proud of her cooking; loses her composure when praised.';
    const original=newCharacter('Kotone').card;
    Object.assign(original.data,{
        description:'Adult fox spirit, age 312. Lights the stove with foxfire.',personality:cues,
        scenario:'At the apartment viewing Kotone asks the landlord about rent.',first_mes:'My stew? She hides behind her tail.',
        mes_example:'<START>\n{{char}}: The rent is due? Try the soup first.'
    });
    store.reset(createProject('Kotone kitchen'));await tick();
    const source=await importCard(store,env,exportCard('json-v3',{card:original}).bytes,'Kotone.json');
    const before=JSON.stringify(source);await tick();
    const change=async(name,value)=>{
        const field=$(`[aria-label="${name}"]`);check(field,'Missing '+name);
        field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));await tick();
    };
    const wait=async ready=>{
        for(let i=0;i<60&&!ready();i++)await tick();
        check(ready(),$('.cs-creative [role=alert]')?.textContent||'Workflow did not advance');
    };
    const library=async()=>{await click($('.cs-areas .cs-flyout > button'));await click('Creative Library');};
    await click('Characters');await click($('.cs-character-tile'));await click('Character tools');await click('Decompose character…');
    check($('[aria-label="Granularity"]').value==='Balanced'&&$('[aria-label="Fidelity"]').value==='Grounded','extraction defaults');
    const claims=[['personality','Personality'],['description','Identity'],['scenario','Situation']].map(([key,category])=>({
        key,category,quote:original.data[key],text:original.data[key],origin:'Explicit',destination:key==='scenario'?'Unassigned':'Identity'
    }));
    f.answer=()=>({claims});await click('Extract components');await wait(()=>button('Save composition'));
    await change('Destination 3','Source edition');await click('Save composition');await library();
    const p=store.get(), base=Object.values(p.creative.heads).find(k=>p.creative.snapshots[k].type==='Character'&&!p.creative.snapshots[k].base);
    check(Object.keys(p.creativeEvidence).length===3&&p.characters.length===1,'private source evidence');
    let key=base;
    const rental=/\b(rent|landlord|apartment)\b/i, magic=/fox|spirit|\btails?\b|magic|\b312\b/i;
    for(const human of [false,true]){
        const title=human?'Human':'Temple', place=human?'Culinary school':'Temple kitchen';
        const identity=human?'Human cooking teacher, age 32.':original.data.description;
        await click($(`[data-definition="${key}"]`));await click('Create adaptation…');
        await change('Change',human?'Species':'Setting');await change('Target',place);await change('Edition name',title);
        const {facts}=resolve(store.get().creative,key);
        const decisions=facts.map(({id,category,text})=>{
            const replace=human&&category!=='Personality';
            return {id,category,action:replace?'Replace':'Preserve',text:replace?(category==='Identity'?identity:place):text,reason:'Keep the cooking cue; fit the setting.',conflict:''};
        });
        if(!human)decisions.push({id:'',category:'Situation',action:'Add',text:place,reason:'New workplace',conflict:''});
        f.answer=()=>({decisions});await click('Analyze adaptation');await wait(()=>button('Save adaptation'));
        await click('Save adaptation');await wait(()=>button('Open saved adaptation'));await click('Open saved adaptation');
        const lib=store.get().creative;
        key=Object.values(lib.heads).find(k=>lib.snapshots[k].name===title);
        const effective=resolve(lib,key).facts.map(x=>x.text);
        check([cues,identity,place].every(x=>effective.includes(x))&&effective.length===3,'edition projection');
        const start=f.calls.length;
        const answers=[{title,logline:place,premise:place,card_type:'character'},
            {candidates:[{name:'Kotone',hook:place,sections:{craft:cues}}]},
            {fields:{description:identity,personality:cues,scenario:place,first_mes:`At ${place}, she proudly serves stew.`,mes_example:'<START>\n{{char}}: You liked it? I... miscounted the spoons.',tags:['cooking']},rationale:'Cook'},
            {greetings:['Dawn','Noon','Dusk'].map(time=>({situation:time,text:`${time} at ${place}. Try my stew.`}))},
            {entries:[{title:place,keys:['stew'],content:`${place} serves stew at dawn.`}]},
            {strengths:['Voice'],issues:[]}];
        f.answer=()=>answers.shift();
        await click('Generate card');await click(button('Components and options','.cs-modal summary'));
        await click($('.cs-modal .cs-toggle input'));await click(button('Generate card','.cs-modal button'));
        await wait(()=>!$('.cs-modal'));
        const requests=JSON.stringify(f.calls.slice(start));
        check(!answers.length&&f.calls.length===start+6&&requests.includes(cues)&&requests.includes(identity)&&requests.includes(place)&&!rental.test(requests)&&(!human||!magic.test(requests)),title+' writing context');
        const ch=store.get().characters.at(-1);
        check(ch.edition===key&&!ch.stAvatar&&!ch.avatarMediaId&&ch.links.lorebooks.length===1,'draft ownership');
        if(!human)await library();
    }
    const final=store.get();
    check(final.characters.length===3&&JSON.stringify(final.characters[0])===before&&!final.creativeReviews.length,'source changed');
    const files=unzipSync(zipSync(buildBundle(final,{includeCharx:true}).files));
    f.inspected=[];
    for(const [i,ch] of final.characters.entries()){
        const stem=`characters/Kotone${i?'-'+(i+1):''}`;
        files[stem+'.json']=exportCard('json-v3',{card:cardForSt(final,ch)}).bytes;
        for(const ext of ['json','png','charx']){
            const path=stem+'.'+ext, fresh=createStore(createProject('Independent'));
            const reopened=await importCard(fresh,env,files[path],path);
            check(reopened&&!reopened.edition&&!reopened.stAvatar&&!Object.keys(fresh.get().creative.heads).length,path+' not independent');
            const data=reopened.card.data;
            check(data.personality===cues&&data.name==='Kotone'&&data.scenario===[original.data.scenario,'Temple kitchen','Culinary school'][i],path+' wrong edition');
            for(const field of ['description','first_mes','mes_example','alternate_greetings']){
                check(JSON.stringify(data[field])===JSON.stringify(ch.card.data[field]),path+' changed '+field);
            }
            if(i){
                const world=`worlds/${data.extensions.world}.json`, lore=strFromU8(files[world]);
                const text=JSON.stringify(data)+lore;
                check(lore.includes(data.scenario)&&data.alternate_greetings.length===3&&[data.first_mes,...data.alternate_greetings].every(s=>s.includes(data.scenario))&&data.mes_example.includes('spoons'),path+' missing writing');
                check(!rental.test(text)&&(i===1?magic.test(text):!magic.test(text)),path+' setting leakage');
                if(ext==='json')f.inspected.push(world);
            }
            f.inspected.push(path);
        }
    }
    check(!f.unexpected.length&&!f.closed&&f.inspected.length===11,'unexpected host access or missing exports');
    console.info('Inspected:',f.inspected.join(', '));
}
