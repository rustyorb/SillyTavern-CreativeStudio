import { html, useState, useRef, useEffect, Button, Modal, downloadBlob } from './kit.js';
import { uid } from '../core/bytes.js';
import { categories, types, check, pin, snapshot, resolve, save, idOf, compare, decide } from '../core/creative.js';
import { linkAccount, withAccountSnapshot, pack, install, dependents, remove } from '../core/creative-package.js';
import { logHistory, now } from '../core/project.js';
import { identify, label, action, input, useLeave } from './creative-controls.js';
export function projectEdit(store,creative,summary) {
    store.update(p=>logHistory({...p,creative,modified:now()},{action:'creative',summary}),summary,{merge:false});
}
const scopeName = scope => scope==='a'?'Account':'This project';
const focus = selector => queueMicrotask(()=> (document.querySelector(selector)??document.querySelector('.cs-creative h2'))?.focus());
const filters = {q:'',type:'Character',tag:''};

function Editor({draft:d,setDraft,items,lib,commit,back}) {
    const change=(k,v)=>setDraft({...d,[k]:v});
    const fields=d.type?'type':'category';
    function choices(field,title) {
        const list=d[field]??[], byId=field==='incompatible';
        const options=new Map(items.filter(x=>x.id!==d.id).map(x=>[byId?x.id:pin(x),label(x)]));
        for(const value of list) if(!options.has(value)) {
            try { options.set(value,label(snapshot(lib,value))+' · pinned'); }
            catch { options.set(value,value+' · unavailable'); }
        }
        return html`<fieldset><legend>${title}</legend>${[...options].map(([value,name])=>{
            const others=list.filter(t=>idOf(t)!==idOf(value));
            return html`<label key=${value}><input type="checkbox" checked=${list.includes(value)} onChange=${e=>change(field,e.target.checked?[...others,value]:list.filter(t=>t!==value))}/>${name}</label>`;
        })}</fieldset>`;
    }
    const submit=e=>{
        e.preventDefault();
        const item={...d,tags:typeof d.tags==='string'?d.tags.split(',').map(s=>s.trim()).filter(Boolean):d.tags??[]};
        for(const key of ['purpose','guidance']) if(!item[key]?.trim()) delete item[key];
        commit(item);
    };
    return html`<form onSubmit=${submit}>
        ${input('Name',d.name,v=>change('name',v))}
        ${input(d.type?'Composition type':'Category',d[fields],v=>change(fields,v),d.type?types:categories)}
        ${d.type?choices('refs','Include in order of selection'):input('Text',d.text,v=>change('text',v),true)}
        ${input('Tags',Array.isArray(d.tags)?d.tags.join(', '):d.tags,v=>change('tags',v))}
        <details><summary>Purpose, field guidance and dependencies</summary>
        ${input('Purpose',d.purpose,v=>change('purpose',v))}${input('Field guidance',d.guidance,v=>change('guidance',v))}
        ${choices('requires','Requires')}${choices('incompatible','Incompatible with')}</details>
        <${Button} type="submit" label="Save definition" kind="primary"/>${action('Cancel',back)}
    </form>`;
}

export function CreativeLibrary(props) {
    const {store,project,env}=props;
    const [scope,setScope]=useState('p'), [account,setAccount]=useState(null), [message,tell]=useState('');
    const [filter,filterBy]=useState(filters), [trail,visit]=useState(()=>[project.creative.heads[props.selection?.id]].filter(Boolean)), [draft,setDraft]=useState(null);
    const [busy,setBusy]=useState(false), [error,fail]=useState('');
    const [review,inspect]=useState(null);
    const [dialog,show]=useState(null);
    const [locked,lockDraft]=useState(false);
    useLeave(env,!!draft||!!review||busy);
    const live=useRef(true), lock=useRef(false), owner=useRef(null);
    const shared=scope==='a', lib=shared?account?.library:project.creative;
    const service=env.storage.creative(identify);
    const key=trail.at(-1), d=lib?.snapshots[key];
    const reset=()=>{visit([]);filterBy(filters);setDraft(null);inspect(null);tell('');fail('');};
    function invalidate(){reset();show(null);setAccount(null);owner.current=null;lockDraft(false);fail('Account changed. Reload Studio.');}
    async function verify() {
        const expected=owner.current;
        if(!expected)return true;
        const current=await identify();
        if(!live.current||owner.current!==expected)return false;
        if(current===expected)return true;
        if(current)invalidate();
        else {
            lockDraft(true);
            fail('Account unavailable. Draft retained. Refresh and compare before retrying.');
        }
        return false;
    }
    useEffect(()=>{
        window.addEventListener('focus',verify);
        return ()=>{live.current=false;window.removeEventListener('focus',verify);};
    },[]);
    async function run(fn){
        if(lock.current)return;
        lock.current=true;setBusy(true);fail('');tell('');
        try{await fn();}catch(e){if(await verify()&&live.current)fail(e.message);}
        finally{lock.current=false;if(live.current)setBusy(false);}
    }
    async function refresh(){
        const result=await service.read();
        if((owner.current && result.owner!==owner.current)||env.creativeOwner!==result.owner){invalidate();return;}
        lockDraft(false);
        owner.current=result.owner;setAccount(result);return result;
    }
    function switchScope(to){
        reset();setScope(to);
        if(to==='p'){owner.current=null;setAccount(null);lockDraft(false);}
        if(to==='a')run(refresh);
    }
    async function commit(next,summary,target=scope){
        check(live.current && store.get().id===project.id,'Project changed');
        if(target==='a'){
            const result=await service.save(account,next);
            check(live.current && result.owner===owner.current,'Account changed');
            setAccount(result);tell(`Account saved · revision ${result.revision}`);
        }else{
            check(store.get().creative===project.creative,'Project library changed. Refresh and compare.');
            projectEdit(store,next,summary);tell('This project updated · see project save status');
        }
        setDraft(null);
    }
    function edit(isRoot,old){
        setDraft(old?{...old,revision:old.revision+1}:{version:1,id:uid(scope),revision:1,name:'',...(isRoot?{type:'Character',refs:[]}:{category:'Personality',text:''})});
    }
    function open(item){props.setSelection({type:'creative',id:item.id});visit([...trail,pin(item)]);focus('.cs-creative h2');}
    function back(){props.setSelection(trail.length>1?{type:'creative',id:idOf(trail.at(-2))}:null);visit(trail.slice(0,-1));focus(`[data-definition="${key}"]`);}
    const items=[], issues=[];
    for(const k of Object.values(lib?.heads??{}))try{items.push(snapshot(lib,k));}catch(e){issues.push(e.message);}
    const matches=items.filter(x=>(filter.type==='All'||[x.category,x.type].includes(filter.type)) && x.name.toLowerCase().includes(filter.q.toLowerCase()) && (!filter.tag||x.tags?.some(t=>t.toLowerCase().includes(filter.tag.toLowerCase()))));
    const link=x=>html`<button class="cs-btn cs-def" data-definition=${pin(x)} onClick=${()=>open(x)}>${label(x)}</button>`;
    const update=(k,v)=>filterBy({...filter,[k]:v});
    let graph;
    if(d)try{graph=resolve(lib,key);}catch(e){issues.push(e.message);}
    const editable=d&&lib.heads[d.id]===key;
    const examine=fact=>run(()=>{
        const change=compare(lib,fact);
        inspect({fact,change,head:lib.heads[idOf(fact.base??pin(fact))],key,text:fact.text});
    });
    const reconnect=()=>run(async()=>{
        const {fact}=review, accepted=fact.base??pin(fact), id=idOf(accepted);
        const source=(await refresh())?.library, head=source?.heads[id];
        check(head&&source.snapshots[accepted],'Matching Account history unavailable. Keep or detach the local revision.');
        const after=snapshot(source,head);
        inspect({...review,remote:true,head,change:{available:true,before:snapshot(lib,accepted),after}});
    });
    const choose=mode=>run(async()=>{
        const {key:root,fact,head,text,replacement}=review;
        let basis=lib;
        if(review.remote&&['accept','reconcile'].includes(mode)){
            const source=(await refresh())?.library;
            check(source?.heads[idOf(head)]===head,'Account changed. Compare again.');
            basis=withAccountSnapshot(lib,source,head);
            basis.heads={...lib.heads,[idOf(head)]:head};
        }
        const next=decide(basis,root,fact,basis===lib&&review.remote?undefined:head,mode,mode==='replace'?replacement:text);
        if(basis!==lib)delete next.heads[idOf(head)];
        if(next!==lib) await commit(next,'Revise composition');
        inspect(null);visit([next.heads[idOf(root)]]);
    });
    function transfer(kind,target=scope,file){
        run(async()=>{
            if(file)check(file.size<=1000000,'Package exceeds 1 MB');
            const pkg=file?JSON.parse(await file.text()):pack(lib,key?[key]:matches.map(pin));
            const to=target==='a'?(shared?account:await refresh())?.library:project.creative;
            check(to,'Destination unavailable');
            if(kind==='Import')install(to,pkg,target);
            const conflicts=pkg.items.filter(x=>to.heads[x.id]&&to.heads[x.id]!==pin(x));
            const affected=new Set(pkg.items.flatMap(x=>dependents(to,x.id).map(label)));
            show({kind,target,to,pkg,conflicts,affected,from:lib});
        });
    }
    function confirm(mode){
        run(async()=>{
            const {kind,target,to,pkg,from}=dialog;
            check(from===lib&&to===(target==='a'?account.library:project.creative),'Library changed. Preview again.');
            if(shared && !await verify())return;
            if(kind==='Export') downloadBlob(JSON.stringify(pkg),'creative.json','application/json');
            else {
                const next=kind==='Delete'?remove(to,key):kind==='Link'?linkAccount(to,lib,key):install(to,pkg,target,mode);
                await commit(next,kind+' definition',target);
                if(kind==='Delete')visit([]);
            }
            show(null);
        });
    }
    if(locked)return html`<section class="cs-area-body cs-creative"><p role="alert">${error||'Account unavailable. Refresh to recover your draft.'}</p>${action('Refresh and compare',()=>run(refresh),busy)}</section>`;
    let usage;
    if(draft&&d) {
        try { usage=dependents(lib,d.id).map(label).join(', ')||'none'; }
        catch(e){ usage='Unknown — '+e.message; }
    }
    const content=d?html`<div>${action(trail.length>1?'Back':'Back to list',back)}
        <h3>${label(d)}</h3><p>${d.text}</p><p>${d.purpose} ${d.guidance} ${d.tags?.join(', ')}</p>
        ${editable&&action('Edit',()=>edit(!!d.type,d))}
        ${editable&&!shared&&graph&&d.type==='Character'&&action('Generate card',()=>props.fromComposition(key))}
        ${editable&&!shared&&graph&&d.type==='Character'&&!project.creativeReviews.some(r=>r.kind==='adaptation'&&r.owner===d.id)&&action('Create adaptation…',()=>props.setArea('creative',{type:'adaptation',id:d.id}))}
        ${project.creativeReviews.some(r=>r.kind==='adaptation'&&r.owner===d.id)&&action('Review adaptation',()=>props.setArea('creative',{type:'adaptation',id:d.id}))}
        ${editable&&action('Delete',()=>transfer('Delete'))}
        ${graph&&action('Export package',()=>transfer('Export'))}
        ${graph&&action(shared?'Copy to project':'Promote to Account',()=>transfer('Copy',shared?'p':'a'))}
        ${graph&&shared&&action('Link to project',()=>transfer('Link','p'))}
        ${graph&&action('Duplicate',()=>run(async()=>{
            const next=install(lib,pack(lib,[key]),scope,'copy');
            await commit(next,'Duplicate definition');visit([Object.values(next.heads).at(-1)]);
        }))}
        ${graph&&d.type&&html`<h3>Effective content & sources</h3>${graph.nodes.slice(1).map(x=>{
            const source=x.base??pin(x), head=lib.heads[idOf(source)];
            return html`<article>${link(x)}<p>${x.text}</p>${graph.paths[x.id].map(p=>html`<small>${p}</small>`)}
                ${editable&&x.category&&action(`${!head?(source.startsWith('a_')?'Disconnected Account':'Source unavailable'):head!==source?'Update available':'Review reuse'} · ${x.name} (${x.id})`,()=>examine(x))}</article>`;
        })}`}
        <details><summary>References and revisions</summary>
            ${items.filter(x=>!x.base&&[...x.refs??[],...x.requires??[]].some(k=>idOf(k)===d.id)).map(link)}
            ${Object.entries(lib.snapshots).filter(([k,x])=>x?.id===d.id&&k!==key&&pin(x)===k).map(([,x])=>link(x))}
        </details>
        <h3>Project adaptations</h3>${Object.values(project.creative.heads).map(k=>project.creative.snapshots[k]).filter(x=>x?.type&&typeof x.base==='string'&&idOf(x.base)===d.id).map(x=>shared?html`<p>${label(x)}</p>`:link(x))}
    </div>`:html`<div>
        <div class="cs-creative-grid">${input('Search library',filter.q,v=>update('q',v))}${input('Type',filter.type,v=>update('type',v),[...new Set(['All',...types,...categories])])}${input('Tag',filter.tag,v=>update('tag',v))}</div>
        ${action('Clear filters',()=>filterBy({...filters,type:'All'}))}${action('New component',()=>edit(false))}${action('New composition',()=>edit(true))}
        ${action('Export filtered collection',()=>transfer('Export'),!matches.length)}
        <label>Import package<input type="file" accept=".json" onChange=${e=>{const file=e.target.files[0];e.target.value='';if(file)transfer('Import',scope,file);}}/></label>
        ${!matches.length&&html`<p>${items.length?'No matches. Clear filters to see all definitions.':'Start with one component or decompose a card in Characters.'}</p>`}
        <div class="cs-creative-grid">${matches.map(link)}</div></div>`;
    return html`<section class="cs-area-body cs-creative"><h2 tabIndex="-1">Creative Library · ${scopeName(scope)}</h2>
        ${!draft&&['p','a'].map(s=>action(scopeName(s),()=>switchScope(s),busy||s===scope))}
        ${shared&&action('Refresh and compare',()=>run(refresh),busy)}
        <div role="status">${busy?'Working…':message}</div>
        ${(error||issues.length>0)&&html`<p role="alert">${error||issues.join('; ')}</p>`}
        ${draft&&d&&html`<p>Editing ${label(d)} · Used by: ${usage}. Existing pins stay unchanged.</p>`}
        <fieldset disabled=${busy} class="cs-creative-body">${lib&&(draft?html`<${Editor} draft=${draft} setDraft=${setDraft} items=${items} lib=${lib} back=${()=>env.leaveCreative?.()!==false&&setDraft(null)} commit=${item=>run(async()=>{await commit(save(lib,item),'Save definition');visit([pin(item)]);})}/>`:content)}</fieldset>
        ${dialog&&html`<${Modal} title=${dialog.kind+' · '+scopeName(dialog.target)} onClose=${()=>!busy&&show(null)}>
            <p>${dialog.kind==='Delete'?'Delete only '+label(d):'Selected material and dependencies'} · Used here by: ${[...dialog.affected].join(', ')||'none'}</p>
            ${dialog.pkg.items.map(x=>html`<p>${label(x)} — ${x.text||x.refs.join(', ')}</p>`)}
            ${dialog.kind==='Import'&&dialog.conflicts.map(x=>html`<p>Conflict with ${label(snapshot(dialog.to,dialog.to.heads[x.id]))} — ${snapshot(dialog.to,dialog.to.heads[x.id]).text}</p>`)}
            ${action('Cancel',()=>show(null),busy)}
            ${action(({Delete:'Confirm deletion',Copy:'Confirm copy',Link:'Confirm link',Export:'Download package',Import:'Reuse identical and copy conflicts'})[dialog.kind],()=>confirm(dialog.kind==='Copy'?'copy':'reuse'),busy)}
            ${dialog.kind==='Import'&&dialog.conflicts.length>0&&action('Install as new revisions',()=>confirm('update'),busy)}
            ${error&&html`<p role="alert">${error}</p>`}
        <//>`}
        ${review&&html`<${Modal} title=${'Review reuse · '+scopeName(scope)+' · '+d?.name} onClose=${()=>inspect(null)}>
            <p>${label(review.fact)} · Current: ${review.fact.text}</p>
            ${!shared&&!review.head&&(review.fact.base??pin(review.fact)).startsWith('a_')&&action('Reconnect and compare Account',reconnect,busy)}
            ${review.change&&html`<p>Accepted source: ${review.change.before.text}</p><p>New source: ${review.change.after?.text??'Unavailable — accepted snapshot retained'}</p>`}
            <p>These choices affect only this composition, not existing cards.</p>
            ${action('Keep revision',()=>choose('keep'))}${action('Detach',()=>choose('detach'))}${action('Exclude',()=>choose('exclude'))}
            ${review.change?.available&&!review.fact.base&&action('Accept revision',()=>choose('accept'))}
            ${input('Replacement',review.replacement??'',replacement=>inspect({...review,replacement}),[{value:'',label:'Choose a component'},...items.filter(x=>x.category&&x.id!==review.fact.id).map(x=>({value:pin(x),label:label(x)}))])}
            ${action('Replace',()=>choose('replace'),!review.replacement)}
            ${review.head&&input('Local adaptation',review.text,text=>inspect({...review,text}),true)}
            ${review.head&&action('Reconcile',()=>choose('reconcile'))}
            ${error&&html`<p role="alert">${error} Close and compare again.</p>`}
        <//>`}
    </section>`;
}
