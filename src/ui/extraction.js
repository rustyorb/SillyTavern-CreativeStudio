import {html,useState,useEffect} from './kit.js';
import {uid} from '../core/bytes.js';
import {categories,check,maxReviewRows} from '../core/creative.js';
import {reviewFor,setReview} from '../core/creative-review.js';
import {passages,sourceRevision,extractRows,verifySource,approveExtraction,groupings,fidelity,destinations} from '../core/extraction.js';
import {action,input,useLeave} from './creative-controls.js';
import {useCreativeOperation} from './creative-operation.js';

export function Extraction(props){
    const {project:p,selection,store,env,select,setArea}=props;
    const {id,tab}=selection, ch=p.characters.find(c=>c.id===id);
    const r=reviewFor(p,'extraction',id), op=useCreativeOperation(props);
    const [grouping,group]=useState('Balanced'),[policy,rate]=useState('Grounded'),[direction,direct]=useState('');
    const [omit,skip]=useState(['creator_notes']),[preview,show]=useState(!r),[replacement,offer]=useState(null);
    useLeave(env,!!direction||op.busy||!!replacement);
    useEffect(()=>{document.querySelector('.cs-creative h2')?.focus();},[preview]);
    if(!ch)return html`<p role="alert">Source unavailable. ${action('Characters',()=>setArea('characters'))}</p>`;
    const name=ch.card.data.name, all=passages(ch.card), stale=r&&r.revision!==sourceRevision(ch);
    const back=()=>{select('characters',id,tab);requestAnimationFrame(()=>document.querySelector('[aria-label="Character tools"], [title="Character tools"]')?.focus());};
    const edit=rows=>setReview(store,r,{...r,rows});
    function extract(row){
        if(grouping==='Custom'&&!direction.trim())return op.reveal('Enter custom grouping instructions.','[aria-label="Custom grouping"]');
        op.run(async(send,guard)=>{
            const source=row?row.evidence.filter(e=>e.quote).map(e=>({key:e.key,text:e.quote})):all.filter(s=>!omit.includes(s.key));
            const args={source,grouping,policy,direction};
            if(row)verifySource(p,r);
            const result=await send('creative.extract',args);
            if(!result)return;
            const rows=extractRows(result,args);
            guard();
            if(row)offer({basis:r,row,rows});
            else {
                setReview(store,r,{kind:'extraction',projectId:p.id,owner:id,name:name.trim()||'Character',revision:sourceRevision(ch),rows});
                offer(null);
            }
            direct('');show(false);
        });
    }
    function save(){
        const i=r.rows.findIndex(x=>x.destination==='Unassigned'||(!x.text.trim()&&x.destination!=='Reject'));
        if(i>=0)return op.reveal('Assign a destination and text or reject this claim.',`[aria-label="${r.rows[i].destination==='Unassigned'?'Destination':'Claim'} ${i+1}"]`);
        op.run(()=>{setReview(store,r,null,approveExtraction);env.toast('Composition saved in This project.');back();});
    }
    const options=html`<div class="cs-creative-grid">${input('Granularity',grouping,group,Object.keys(groupings))}${input('Fidelity',policy,rate,fidelity)}</div>
        ${grouping==='Custom'&&input('Custom grouping',direction,direct,true)}<p>${groupings[grouping]} · ${['Statements only','Statements and demonstrated behavior','Also allow labeled inference','Also allow labeled invention'][fidelity.indexOf(policy)]}</p>`;
    function claim(x,i){
        const replace=(...items)=>edit([...r.rows.slice(0,i),...items,...r.rows.slice(i+1)]);
        const prev=r.rows[i-1];
        return html`<article key=${x.id}>
            <h3>Claim ${i+1}${x.authored?' · Authored':''}</h3>
            ${x.evidence.map(e=>html`<p>${e.origin} · ${e.key} ${e.quote&&'“'+e.quote+'”'}</p>`)}
            ${input('Claim '+(i+1),x.text,text=>replace({...x,text,authored:true}),true)}
            <div class="cs-creative-grid">${input('Category '+(i+1),x.category,category=>replace({...x,category,authored:true}),categories)}
            ${input('Destination '+(i+1),x.destination,destination=>replace({...x,destination}),[...destinations,'Reject'])}</div>
            ${action(`Split claim ${i+1}`,()=>replace({...x,authored:true},{...x,id:uid('p'),text:'',authored:true}),r.rows.length>=maxReviewRows)}
            ${prev&&action(`Merge claim ${i+1} with previous`,()=>edit([...r.rows.slice(0,i-1),{...prev,text:prev.text+'\n'+x.text,authored:true,evidence:[...prev.evidence,...x.evidence]},...r.rows.slice(i+1)]))}
            ${action(`Re-extract passages for claim ${i+1}`,()=>extract(x),!x.evidence.some(e=>e.quote))}
        </article>`;
    }
    return html`<section class="cs-area-body cs-creative">
        <h2 tabindex="-1">${preview||!r?'Decompose character':'Review extraction'} · ${name} (${id}) → This project</h2>
        ${stale&&html`<p role="alert">Source changed. Restart extraction before saving.</p>`}
        <fieldset class="cs-creative-body" disabled=${op.busy}>
        ${action('Back to character',back)}
        ${preview||!r?html`${options}<h3>Send only checked passages</h3>
            ${all.map(x=>html`<label><input type="checkbox" checked=${!omit.includes(x.key)} onChange=${e=>skip(e.target.checked?omit.filter(k=>k!==x.key):[...omit,x.key])}/>${x.label||x.key}<p>${x.text}</p></label>`)}
            ${action(r?'Replace review with new extraction':'Extract components',()=>extract(),false,'primary')}
            ${r&&action('Resume review',()=>show(false))}`:html`
            <p>Source revision ${r.revision}. Changes to these decisions save with the project. Only Identity is reusable by default.</p>
            ${action('Restart extraction',()=>show(true))}
            <details><summary>Re-extraction options</summary>${options}</details>
            <fieldset disabled=${!!replacement||stale}>${r.rows.map(claim)}</fieldset>
            ${replacement&&html`<article><h3>Proposed replacement</h3>${replacement.rows.map(x=>html`<p>${x.destination} · ${x.category} · ${x.text}</p>`)}
                ${action('Accept replacement',()=>op.run(()=>{check(r===replacement.basis,'Review changed');verifySource(p,r);edit(r.rows.flatMap(x=>x===replacement.row?replacement.rows:x));offer(null);}))}
                ${action('Keep original',()=>offer(null))}</article>`}
            ${action('Save composition',save,stale||!!replacement,'primary')}
            ${action('Discard',()=>op.run(()=>{setReview(store,r,null);show(true);offer(null);}))}`}
        </fieldset>${op.status}
    </section>`;
}
