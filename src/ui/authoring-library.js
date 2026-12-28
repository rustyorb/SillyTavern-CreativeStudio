import { html, useState, useEffect, Button, Modal, TextInput, Select, Toggle, downloadBlob, pickFile } from './kit.js';
import { stContext } from '../st/env.js';
import { personalLibrary, saveLibrary } from '../st/studio-settings.js';
import { registry, builtIn, changeLibrary, dependents, isProfile } from '../ai/authoring-library.js';
import { exportPackage, importPlan, remap, packageLimit } from '../ai/authoring-packages.js';
import { fields, stages } from '../ai/authoring-validation.js';
import { resolveAuthoring } from '../ai/authoring-context.js';
import { prepareTask } from '../ai/tasks.js';
import { uid } from '../core/bytes.js';
import { contentOf } from '../core/content.js';
import { DefinitionEditor } from './authoring-editor.js';
import { Preview, toggleItem, WriterPicker } from './authoring.js';

function Inspect({map,id,level}) {
    const [stage,setStage] = useState('premise');
    const [field,setField] = useState('description');
    const [idea,setIdea] = useState('');
    const [assignment,set] = useState({id});
    const [result,show] = useState(null);
    const preview = () => {
        try {
            const writer = resolveAuthoring(map,assignment,level);
            const task = {premise:'project.premise',blueprint:'character.ideate',lore:'lore.structure',scenarios:'playtest.scenarios'}[stage] ?? `character.${stage}`;
            const args = {writer,idea,premise:idea,concept:idea,instruction:idea,direction:idea,card:{data:{name:idea}},
                source:{request:idea,fields:{},greetings:[],books:[],conversation:[]},blueprint:stage==='blueprint'};
            if (stage.endsWith('-field')) args.field=field;
            show(prepareTask(task,args));
        } catch(e) { show(e.message); }
    };
    return html`<details onInput=${()=>show(null)}><summary>Test a writing request locally</summary>
        <${WriterPicker} map=${map} assignment=${assignment} level=${level} change=${set} />
        <${TextInput} label="Sample idea" value=${idea} onChange=${setIdea} />
        <${Select} label="Task" options=${stages} value=${stage} onChange=${setStage} />
        ${stage.endsWith('-field') && html`<${Select} label="Field" options=${fields} value=${field} onChange=${setField} />`}
        <${Button} label="Preview instructions" onClick=${preview} />
        ${typeof result==='string' ? html`<div role="alert">${result}</div>` : result && html`<${Preview} request=${result} />`}</details>`;
}

export function AuthoringLibrary({project,onClose}) {
    const [ctx] = useState(stContext);
    const [library,setLibrary] = useState(()=>personalLibrary(ctx));
    const [profiles,tab] = useState(true);
    const [filter,search] = useState('');
    const [id,select] = useState('');
    const [draft,edit] = useState(null);
    const [deleting,confirm] = useState(false);
    const [file,review] = useState(null);
    const [error,warn] = useState('');
    const [busy,wait] = useState(false);
    const {items} = library;
    const map = registry(items);
    const item = map.get(id);
    const rows = [...map.values()].filter(d=>isProfile(d)===profiles && d.name.toLowerCase().includes(filter.toLowerCase()));
    const used = dependents(items,id);
    const open = key => { select(key); edit(null); confirm(false); review(null); warn(''); };
    const type = profiles ? 'profile' : 'module';
    const create = source => {
        const key = `${type}:${uid()}`;
        open('');
        edit(source ? {...remap(source,new Map([[source.id,key]])),name:`${source.name} copy`,version:1} : {id:key,name:'',version:1});
    };
    const save = async () => {
        wait(true);
        try {
            const next = file ? file.items : changeLibrary(items,deleting ? item : {...draft,version:(item?.version ?? 0)+1},deleting);
            setLibrary(await saveLibrary(ctx,library,next));
            globalThis.dispatchEvent(new Event('cs-writers'));
            search(''); open(draft?.id ?? '');
        } catch(e) { warn(`Not saved: ${e.message}`); }
        finally { wait(false); }
    };
    const plan = (raw,updates=[]) => {
        try { const result=importPlan(raw,items,updates); open(''); review({...result,raw,updates}); }
        catch(e) { warn(e.message); }
    };
    const load = async () => {
        try {
            const f=await pickFile('.json');
            if (!f) return;
            if (f.size>packageLimit) throw new Error('Choose a package up to 1 MB.');
            plan(await f.text());
        } catch(e) { warn(e.message); }
    };
    const download = roots => {
        try { downloadBlob(exportPackage(map,roots),'character-library.json','application/json'); }
        catch(e) { warn(e.message); }
    };
    const editing = draft || deleting || file;
    useEffect(() => {
        const dialog = document.querySelector('[role="dialog"][aria-label="Character Profiles"]');
        if (!dialog?.contains(document.activeElement)) dialog?.querySelector('.cs-modal-body input, .cs-modal-body button, .cs-modal-head button')?.focus();
    },[!!editing,busy]);
    return html`<${Modal} title="Character Profiles" onClose=${()=>!busy && onClose()} wide footer=${editing && html`
        <${Button} label="Cancel" disabled=${busy} onClick=${()=>open(id)} />
        <${Button} kind=${deleting?'danger':'primary'} label=${file?'Install definitions':deleting?'Confirm deletion':'Save definition'} disabled=${busy} onClick=${save} />`}>
        ${error && html`<div role="alert" class="cs-err-text">${error}</div>`}
        ${file ? html`<h4>Review package · definitions only</h4>
            ${file.conflicts.map(c=>html`<${Toggle} label=${`Update ${c.name} (${c.id}) instead of copying · affects ${c.used.join(', ') || 'no linked profiles'}`}
                checked=${file.updates.includes(c.id)} onChange=${()=>plan(file.raw,toggleItem(file.updates,c.id))} />`)}
            <pre class="cs-pre">${file.actions.join('\n')}</pre><pre class="cs-pre">${JSON.stringify(JSON.parse(file.raw),null,2)}</pre>` : html`
        ${used.length>0 && html`<div role="note">Changes affect: ${used.join(', ')}. Unlink before deleting.</div>`}
        ${deleting ? html`<p>Delete ${item.name}? Assigned characters will need another profile.</p>` : draft ? html`
            <${DefinitionEditor} draft=${draft} onChange=${edit} map=${map} />` : html`
            <div class="cs-row">${[true,false].map(flag=>html`<${Button} label=${flag?'Profiles':'Modules'} ariaPressed=${profiles===flag} onClick=${()=>{tab(flag);search('');open('');}} />`)}
                <${Button} label=${`New ${type}`} icon="plus" onClick=${()=>create()} />
                <${Button} label="Import package" onClick=${load} />
                <${Button} label="Export collection" disabled=${!rows.length} onClick=${()=>download(rows.map(d=>d.id))} title="Export all matching results" /></div>
            <${TextInput} label="Search library" value=${filter} onChange=${search} />
            <${Select} label=${profiles?'Profiles':'Modules'} value=${id} onChange=${open} options=${[{value:'',label:'Inspect a definition…'},...rows.map(d=>({value:d.id,label:`${d.name} · ${d.id}`}))]} />
            ${item && html`<div class="cs-row"><strong>${item.name}</strong>${builtIn(id)?'Built-in · read only':'Custom'}
                <${Button} label="Duplicate" onClick=${()=>create(item)} /><${Button} label="Export" onClick=${()=>download([id])} />
                ${!builtIn(id) && html`<${Button} label="Edit" onClick=${()=>edit(structuredClone(item))} /><${Button} label="Delete" disabled=${!!used.length} onClick=${()=>confirm(true)} />`}</div>
                ${profiles && html`<${Inspect} key=${id} id=${id} map=${map} level=${contentOf(project)} />`}
                <pre class="cs-pre">${JSON.stringify(item,null,2)}</pre>`}`}`}
    </${Modal}>`;
}
