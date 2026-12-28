import { html, useState, useEffect, Button, Toggle, TextInput, TextArea, Select, NumberInput } from './kit.js';
import { stContext } from '../st/env.js';
import { personalLibrary } from '../st/studio-settings.js';
import { registry, isProfile, partsFor } from '../ai/authoring-library.js';
import { answers, controls } from '../ai/authoring-parameters.js';
import { compatiblePlan, resolveAuthoring, editionFacts } from '../ai/authoring-context.js';
import { authoringFor, setAuthoring } from '../core/project.js';
import { contentOf } from '../core/content.js';
import { prepareTask } from '../ai/tasks.js';

export const currentLibrary = () => registry(personalLibrary(stContext()).items);
export const option = d => ({value:d.id,label:`${d.name} · ${d.id.split(':')[1]}`});
export const toggleItem = (list,key) => list.includes(key) ? list.filter(k => k !== key) : [...list,key];

export function Control({ c, value, onChange, label = c.label }) {
    const props = { label:label + (c.required ? ' *' : ''), value, onChange, hint:c.help };
    if (c.type === 'choice' || c.type === 'toggle') {
        const toggle = c.type === 'toggle';
        const options = toggle ? [{label:'Yes',value:'true'},{label:'No',value:'false'}] : c.options;
        return html`<${Select} ...${props} value=${value ?? ''} options=${[{label:'Not specified',value:''},...options]}
            onChange=${v => onChange(toggle && v ? v === 'true' : v)} />`;
    }
    if (c.type === 'multiple') return html`<fieldset><legend>${props.label}</legend>${c.help}<div class="cs-row">
        ${c.options.map(v => html`<${Toggle} label=${v} checked=${value?.includes(v)} onChange=${() => onChange(toggleItem(value ?? [],v))} />`)}
        <${Button} small label="Clear choices" onClick=${() => onChange([])} /></div></fieldset>`;
    if (c.type === 'slider') return html`<label>${props.label}: ${value ?? 'Not specified'}
        <input type="range" min=${c.min} max=${c.max} value=${value ?? c.min} step="any" onInput=${e => onChange(e.target.valueAsNumber)} /> ${c.help}
        <${Button} small label="Clear slider" onClick=${() => onChange('')} /></label>`;
    if (c.type === 'number') return html`<${NumberInput} ...${props} min=${c.min} max=${c.max} step="any" onChange=${v => onChange(v ?? '')} />`;
    return html`<${c.type === 'long' ? TextArea : TextInput} ...${props} rows=${3} stats=${false} />`;
}

export function useWriter(store,project,ch) {
    const [draft,setDraft] = useState(null);
    const [,refresh] = useState(0);
    useEffect(() => {
        const changed = () => refresh(n => n+1);
        window.addEventListener('cs-writers',changed);
        return () => window.removeEventListener('cs-writers',changed);
    },[]);
    let map, error;
    try { map = currentLibrary(); } catch (e) { error = e.message; map = registry(); }
    const initial = authoringFor(ch,map,project);
    const assignment = !ch && draft?.owner === project.id && draft.value.id === initial.id ? draft.value : initial;
    const change = value => {
        if (ch) store.update(p => p.id === project.id ? setAuthoring(p,ch.id,value) : p,'Character profile',{merge:false});
        else {
            setDraft({owner:project.id,value});
            if (value.id !== initial.id) store.update(p => ({...p,lastAuthoringId:value.id}),'New character profile');
        }
    };
    const select = id => change({ ...ch?.authoring?.byProfile?.[id], id });
    const picker = html`<${WriterPicker} ...${{map,assignment,change,select,error}} level=${contentOf(project)} />`;
    return { assignment, picker, map, reset:() => setDraft(null) };
}

export function WriterPicker({map,assignment,change,select,error,level}) {
    const {id,values = {},manual = {}} = assignment;
    let parts = [], visible = [];
    const options = [...map.values()].filter(isProfile).map(option);
    if (!map.has(id)) options.unshift({value:id,label:`Missing: ${id}`});
    try {
        parts = partsFor(map,id);
        answers(controls(parts),values,visible);
        resolveAuthoring(map,assignment,level);
    } catch (e) { error = e.message; }
    return html`<div class="cs-writer cs-stack">
        ${select && html`<${Select} label="Character profile" value=${id} options=${options} onChange=${select} />`}
        ${error && html`<div role="alert" class="cs-err-text">${error}</div>`}
        ${parts.map(p => {
            const params = visible.filter(c => c.owner === p.id);
            const groups = p.groups?.filter(g => g.strategy === 'manual') ?? [];
            if (!params.length && !groups.length) return null;
            return html`<details key=${p.id}><summary>${p.name} · options</summary><div class="cs-stack">
                ${params.map(c => html`<${Control} key=${c.key} c=${c} value=${c.value} onChange=${v => change({...assignment,values:{...values,[c.key]:v}})} />`)}
                ${groups.map(g => {
                    const key = `${p.id}/${g.key}`;
                    const selected = manual[key] ?? [];
                    const set = list => change({...assignment,manual:{...manual,[key]:list}});
                    return html`<fieldset><legend>${g.name}</legend>${g.description}
                        ${g.entries.map(e => html`<${Toggle} label=${e.text} checked=${selected.includes(e.key)} onChange=${() => set(toggleItem(selected,e.key))} />`)}
                        <${Button} small label="Select none" onClick=${() => set([])} /></fieldset>`;
                })}
            </div></details>`;
        })}
    </div>`;
}

export function CharacterWriter({store,project,ch}) {
    return useWriter(store,project,ch).picker;
}

export function writingRequest(task, args, project, choices = {}) {
    const map = currentLibrary();
    const ch = project.characters.find(c => c.id === args.characterId);
    if (args.characterId && !ch) throw new Error('Character no longer available.');
    const assignment = args.assignment ?? authoringFor(ch,map,project);
    const writer = resolveAuthoring(map,assignment,contentOf(project),choices);
    const plan = !args.cardOnly && ['character.expand','character.critique','character.greetings'].includes(task) && compatiblePlan(ch,writer,args);
    const input = {...args,writer,plan};
    if(plan&&ch.edition&&task==='character.greetings')input.facts=editionFacts(project,ch.edition,['first_mes']);
    if (ch?.plan && !plan) delete input.concept;
    return {request:prepareTask(task,input),input,assignment};
}

export function Preview({ request }) {
    return html`<div class="cs-stack"><strong>Writing request · system</strong><pre class="cs-pre">${request.system}</pre>
        <strong>Author context · user</strong><pre class="cs-pre">${request.user}</pre>
        <details><summary>Output schema</summary><pre class="cs-pre">${JSON.stringify(request.schema,null,2)}</pre></details></div>`;
}
