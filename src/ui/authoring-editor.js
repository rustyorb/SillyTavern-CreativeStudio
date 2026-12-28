import { html, Button, TextInput, TextArea, NumberInput, Select, Toggle, StringList } from './kit.js';
import { option, Control, toggleItem } from './authoring.js';
import { isProfile } from '../ai/authoring-library.js';
import { fields, stages } from '../ai/authoring-validation.js';
import { types } from '../ai/authoring-parameters.js';
import { strategies } from '../ai/authoring-references.js';
import { uid } from '../core/bytes.js';

function rows(label, items = [], set, create, render) {
    return html`<div class="cs-stack">${items.map((item,i) => html`<fieldset class="cs-stack"><legend>${label} ${i+1}</legend>
        ${render(item, changes => set(items.map((x,j) => i===j ? {...x,...changes} : x)), i)}
        <div class="cs-row"><${Button} small label="Move up" disabled=${!i} onClick=${() => {
            const next = items.slice(); [next[i-1],next[i]] = [item,next[i-1]]; set(next);
        }} /><${Button} small label=${`Remove ${label}`} onClick=${() => set(items.filter((_,j) => i!==j))} /></div>
    </fieldset>`)}<${Button} small label=${`Add ${label}`} onClick=${() => set([...items,create()])} /></div>`;
}
const input = (label,value,onChange) => html`<${TextInput} ...${{label,value,onChange}} />`;
const area = (label,value,onChange) => html`<${TextArea} ...${{label,value,onChange}} rows=${2} stats=${false} />`;
const choose = (label,value,options,onChange) => html`<${Select} ...${{label,value,options,onChange}} />`;
const number = (label,value,onChange) => html`<${NumberInput} ...${{label,value,onChange}} />`;
const optional = (o,k,v) => { const next = {...o}; if (v === '' || v == null) delete next[k]; else next[k]=v; return next; };
function scope(item,set) {
    return html`<details><summary>Limit to stages or fields (empty means all)</summary>
        ${[['stages',stages],['fields',fields]].map(([k,keys]) => html`<fieldset><legend>${k}</legend><div class="cs-row">
            ${keys.map(key => html`<${Toggle} label=${key} checked=${item[k]?.includes(key)} onChange=${() => set({[k]:toggleItem(item[k] ?? [],key)})} />`)}
        </div></fieldset>`)}</details>`;
}
function parameter(type='short', key=uid('value'), label='') {
    return { type,key,label,...(['choice','multiple'].includes(type) && {options:['First','Second']}),
        ...(['number','slider'].includes(type) && {min:0,max:10}) };
}
function parameterEditor(d,linked,set) {
    const list = d.parameters ?? [];
    return rows('control',list,parameters => set({parameters}),()=>parameter(),(c,patch,i) => {
        const prior = [...linked,...list.slice(0,i).map(p=>({...p,key:`${d.id}/${p.key}`}))].filter(p=>p.type!=='multiple');
        const parent = prior.find(p=>p.key===c.when?.key);
        return html`${input('Label',c.label,label=>patch({label}))}${input('Stable key',c.key,key=>patch({key}))}
            ${choose('Type',c.type,types,type=>set({parameters:list.map((x,j)=>j===i ? parameter(type,c.key,c.label) : x)}))}
            ${c.options && html`<${StringList} label="Choices" items=${c.options} onChange=${options=>patch({options})} />`}
            ${c.min !== undefined && html`${number('Minimum',c.min,min=>patch({min}))}${number('Maximum',c.max,max=>patch({max}))}`}
            ${input('Help',c.help,help=>patch({help}))}${area('Value guidance',c.guidance,guidance=>patch({guidance}))}
            <${Control} c=${c} label="Default" value=${c.default} onChange=${v=>patch({default:v==='' ? undefined : v})} />
            <${Toggle} label="Required" checked=${c.required} onChange=${required=>patch({required})} />
            ${choose('Show when',c.when?.key ?? '',[{value:'',label:'Always'},...prior.map(p=>({value:p.key,label:p.label}))],key=>patch({when:key ? {key} : undefined}))}
            ${parent && html`<${Control} c=${parent} label="Equals" value=${c.when.equals} onChange=${equals=>patch({when:{key:parent.key,equals}})} />`}
            ${scope(c,patch)}`;
    });
}
function groupsEditor(d,set) {
    return rows('group',d.groups,groups=>set({groups}),()=>({key:uid('group'),kind:'knowledge',strategy:'always',entries:[]}), (g,patch)=>html`
        ${input('Group name',g.name,name=>patch({name}))}${input('Description',g.description,description=>patch({description}))}
        ${choose('Kind',g.kind,['knowledge','example'],kind=>patch({kind}))}
        ${area('Use guidance',g.guidance,guidance=>patch({guidance}))}${scope(g,patch)}
        ${choose('Selection',g.strategy,strategies,strategy=>patch({strategy}))}
        ${['random','weighted'].includes(g.strategy) && number('How many',g.count,count=>patch({count}))}
        ${rows('entry',g.entries,entries=>patch({entries}),()=>({key:uid('entry')}),(e,edit)=>html`
            ${area('Entry text',e.text,text=>edit({text}))}
            ${g.strategy==='weighted' && number('Weight',e.weight ?? 1,weight=>edit({weight}))}
            ${g.strategy==='keyword' && html`<${StringList} label="Literal keywords" items=${e.keywords ?? []} onChange=${keywords=>edit({keywords})} />`}`)}`);
}

export function DefinitionEditor({draft:d,onChange,map}) {
    const set = data => onChange({...d,...data});
    const modules = [...map.values()].filter(m=>!isProfile(m));
    const ids = d.modules ?? [];
    const linked = ids.flatMap(id=>(map.get(id)?.parameters ?? []).map(c=>({...c,key:`${id}/${c.key}`})));
    const overrides = d.overrides ?? [];
    const unlink = list => set({modules:list,overrides:overrides.filter(o=>list.includes(o.key.split('/')[0]))});
    return html`<div class="cs-stack cs-writer">
        ${input('Name',d.name,name=>set({name}))}${input('Author',d.author,author=>set({author}))}
        ${input('Description',d.description,description=>set({description}))}
        ${isProfile(d) && html`<div class="cs-row">
            ${choose('Content',d.rating ?? 'project',['project','sfw','adult'],rating=>set({rating}))}
            ${choose('Card role',d.role ?? 'character',['character','scenario'],role=>set({role}))}
            ${number('Alternate openings',d.openings ?? 3,openings=>set({openings}))}</div>
            ${choose('Link a module','',[{value:'',label:'Choose shared guidance…'},...modules.filter(m=>!ids.includes(m.id)).map(option)],id=>id && set({modules:[...ids,id]}))}
            ${ids.map((id,i)=>html`<div class="cs-row">${map.get(id)?.name}
                <${Button} small label="Move earlier" disabled=${!i} onClick=${()=>{const next=ids.slice(); [next[i-1],next[i]]=[id,next[i-1]];set({modules:next});}} />
                <${Button} small label="Unlink" onClick=${()=>unlink(ids.filter(k=>k!==id))} /></div>`)}
            ${linked.map(c=>{
                const override = overrides.find(o=>o.key===c.key);
                const rest = overrides.filter(o=>o.key!==c.key);
                const change = data => set({overrides:[...rest,{key:c.key,...override,...data}]});
                return html`<details><summary>Override ${c.label}</summary>
                    <${Toggle} label="Hide" checked=${override?.hidden} onChange=${hidden=>change({hidden})} />
                    <${Control} c=${c} value=${override?.default ?? c.default} label="Use by default" onChange=${v=>change({default:v})} />
                    <${Button} label="Use module settings" onClick=${()=>set({overrides:rest})} /></details>`;
            })}`}
        ${area('General direction',d.general,general=>set({general}))}
        ${[['stages',stages],['fields',fields]].map(([k,keys])=>html`<details><summary>Guidance by ${k}</summary>
            ${keys.map(key=>area(key,d[k]?.[key],v=>set({[k]:optional(d[k],key,v)})))}</details>`)}
        <details><summary>Blueprint sections</summary>${rows('section',d.sections,sections=>set({sections}),()=>({key:uid('section')}),(s,patch)=>html`
            ${input('Section name',s.name,name=>patch({name}))}${area('Question',s.instruction,instruction=>patch({instruction}))}`)}</details>
        <details><summary>Creation controls</summary>${parameterEditor(d,linked,set)}</details>
        <details><summary>Knowledge and examples</summary>${groupsEditor(d,set)}</details>
    </div>`;
}
