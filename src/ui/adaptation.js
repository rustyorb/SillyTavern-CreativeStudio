import {html,useState,useEffect} from './kit.js';
import {action,input,label,useLeave} from './creative-controls.js';
import {useCreativeOperation} from './creative-operation.js';
import {uid} from '../core/bytes.js';
import {categories,resolve,maxReviewRows} from '../core/creative.js';
import {changes,modes,actions,adaptation,defaultMode,saveEdition} from '../core/adaptation.js';
import {proposedEdition} from '../ai/adaptation.js';
import {reviewFor,setReview} from '../core/creative-review.js';

export function Adaptation(props){
    const {project:p,selection,store,env,setArea}=props;
    const id=selection.id, head=p.creative.heads[id], prior=reviewFor(p,'adaptation',id);
    const [draft,set]=useState(null), [saved,done]=useState('');
    const op=useCreativeOperation(props), review=prior&&!draft&&!saved;
    useLeave(env,!saved&&(!!draft||op.busy));
    useEffect(()=>{document.querySelector('.cs-creative h2')?.focus();},[!!review,saved]);
    const back=()=>setArea('creative',{type:'creative',id:saved||id});
    let plan,graph;
    try{
        plan=draft??prior??adaptation(p,id);
        graph=resolve(p.creative,plan.base);
    }catch(e){return html`<section class="cs-creative"><p role="alert">${e.message} Reopen a valid composition.</p>${action('Creative Library',()=>setArea('creative'))}</section>`;}
    const manual=plan.mode==='Manual', stale=plan.base!==head;
    const update=patch=>review?setReview(store,prior,{...prior,...patch}):set({...plan,...patch});
    const rows=plan.rows;
    const changeMode=mode=>({mode,rows:rows.map(x=>mode==='Manual'&&x.action==='Suggest'?{...x,action:'Preserve'}:x)});
    function compare(x,i){
        const source=graph.facts.find(f=>f.id===x.id);
        const edit=patch=>update({rows:rows.map(y=>x===y?{...x,...patch,authored:true}:y)});
        const modify=['Adapt','Replace','Add'].includes(x.action);
        return html`<article key=${i}><h3>${i+1}. ${source?label(source):'New component'}</h3>
            <div class="cs-creative-grid"><div><strong>Before</strong><p>${source?.text??'Not in base'}</p></div>
            <div><strong>After</strong>
                ${source?input('Decision '+(i+1),x.action,action=>edit({action,text:['Preserve','Suggest'].includes(action)?source.text:x.text}),review||manual?actions:['Suggest',...actions]):input('Category '+(i+1),x.category,category=>edit({category}),categories)}
                ${modify?input('Result '+(i+1),x.text,text=>edit({text}),true):html`<p>${x.action==='Remove'?'Removed':source?.text}</p>`}
                ${!source&&action('Drop addition '+(i+1),()=>update({rows:rows.filter(y=>y!==x)}))}
            </div></div>
            ${x.reason&&html`<p>${x.authored?'Authored · original reason':'Proposed reason'}: ${x.reason}</p>`}
            ${x.conflict&&html`<div tabindex="-1" data-conflict=${i} role="alert">Conflict: ${x.conflict}. Revise or explicitly confirm your choice. ${action('Confirm decision '+(i+1),()=>edit({conflict:''}))}</div>`}
        </article>`;
    }
    function submit(){
        if(!plan.name.trim()||plan.name.length>120)return op.reveal('Enter an edition name up to 120 characters.','[aria-label="Edition name"]');
        const empty=rows.findIndex(x=>['Add','Adapt','Replace'].includes(x.action)&&!x.text.trim());
        if(empty>=0)return op.reveal('Write a result or change this decision.',`[aria-label="Result ${empty+1}"]`);
        const invalid=rows.findIndex(x=>x.conflict);
        if(invalid>=0)return op.reveal('Resolve the conflict first.',`[data-conflict="${invalid}"]`);
        if(!manual&&!review&&!plan.target.trim())return op.reveal('Describe the target first.','[aria-label="Target"]');
        op.run(async(send,guard)=>{
            let result=plan;
            if(!manual&&!review){
                const response=await send('creative.adapt',{project:p,plan});
                if(!response)return;
                result=proposedEdition(p,plan,response);
                if(plan.mode==='Reviewed'||result.rows.some(x=>x.conflict)){
                    setReview(store,prior,result);set(null);return;
                }
            }
            guard();
            setReview(store,prior,null,q=>{guard();return saveEdition(q,result);},result);
            done(Object.keys(store.get().creative.heads).at(-1));set(null);
        },!manual);
    }
    if(saved)return html`<section class="cs-area-body cs-creative"><h2 tabindex="-1">${p.creative.heads[saved]?'Adaptation saved':'Adaptation removed'} · This project</h2>${p.creative.heads[saved]?action('Open saved adaptation',back):action('Creative Library',()=>setArea('creative'))}</section>`;
    return html`<section class="cs-area-body cs-creative"><h2 tabindex="-1">${review?'Review adaptation':'Create adaptation'} · This project</h2>
        <p>Base: ${label(graph.nodes[0])}</p>
        ${stale&&html`<p role="alert">Base changed. Restart adaptation to compare again.</p>`}
        <fieldset class="cs-creative-body" disabled=${op.busy}>${action('Back to library',back)}
        ${prior&&action('Restart adaptation',()=>set(adaptation(p,id)))}
        ${draft&&prior&&action('Resume review',()=>set(null))}
        ${review?html`<p>${plan.mode} · ${plan.change} · ${plan.target}</p>`:html`
            <div class="cs-creative-grid">${input('Change',plan.change,change=>update({change,...changeMode(defaultMode(change))}),changes)}
            ${input('Mode',plan.mode,mode=>update(changeMode(mode)),modes)}</div>
            ${manual?html`<p>Offline: edit or add components directly.</p>`:input('Target',plan.target,target=>update({target}),true)}
            <p>${manual?'No analysis.':plan.mode==='Automatic'?'Saves unless a decision is needed.':'Waits for your approval.'} This will not generate a card.</p>`}
        ${input('Edition name',plan.name,name=>update({name}))}
        ${rows.map(compare)}
        ${action('Add component',()=>update({rows:[...rows,{id:uid('p'),action:'Add',category:'Situation',text:'',authored:true}]}),rows.length>=maxReviewRows)}
        ${action(review||manual?'Save adaptation':'Analyze adaptation',submit,stale,'primary')}
        ${review&&action('Discard',()=>op.run(()=>{setReview(store,prior,null);back();}))}
        </fieldset>${op.status}
    </section>`;
}
