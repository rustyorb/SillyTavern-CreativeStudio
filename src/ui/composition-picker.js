import {html,Modal,useEffect,useRef,useState,Toggle} from './kit.js';
import {action,input,label} from './creative-controls.js';
import {useWriter} from './authoring.js';
import {startGeneration,cancelGeneration} from './generator.js';
import {newRun} from '../ai/pipeline.js';
import {resolve,idOf} from '../core/creative.js';

export function CompositionPicker({store,env,project,select,initial,close}) {
    const lib=project.creative;
    const choices=Object.values(lib.heads).filter(k=>lib.snapshots[k]?.type==='Character').map(value=>({value,label:label(lib.snapshots[value])}));
    const [key,choose]=useState(initial||choices[0]?.value), [idea,describe]=useState(''), [lore,include]=useState(false);
    const [error,fail]=useState(''), [busy,working]=useState(false), active=useRef(null);
    const writer=useWriter(store,project);
    function stop(){if(active.current)cancelGeneration(active.current);active.current=null;}
    useEffect(()=>stop,[]);
    let graph,issue;
    try {
        if(!key)throw Error('Create or copy a Character in Creative Library → This project first.');
        if(lib.heads[idOf(key)]!==key)throw Error('Revision changed. Select the current edition.');
        graph=resolve(lib,key);
    } catch(e){issue=e.message;}
    async function generate(){
        if(active.current)return;
        fail('');
        try {
            const run=newRun({project,edition:key,idea,map:writer.map,assignment:writer.assignment,
                steps:['premise','concept','card','greetings',...(lore?['lore']:[]),'polish']});
            active.current=run.id;working(true);
            const result=await startGeneration(store,env,run);
            if(active.current!==run.id||store.get().id!==project.id)return;
            if(result.status!=='done')throw Error((Object.values(result.steps).find(s=>s.status==='failed')?.error??'Cancelled.')+' Resume in Home or start another card.');
            close();select('characters',result.state.characterId,'core');
        } catch(e){fail(e.message);}
        finally{active.current=null;working(false);}
    }
    function cancel(){stop();close();}
    return html`<${Modal} title="From composition… · This project" onClose=${cancel}>
        <section class="cs-creative cs-stack">
        <fieldset class="cs-creative-body" disabled=${busy}>
            ${choices.length>0&&input('Character composition',key,choose,issue?[{label:'Choose edition',value:''},...choices]:choices)}
            ${issue?html`<p role="alert">${issue}</p>`:html`
                ${input('Situation (optional)',idea,describe,true)}${writer.picker}
                <details><summary>Components and options</summary>
                    <${Toggle} label="Generate linked lore" checked=${lore} onChange=${include}/>
                    ${graph.facts.map(f=>html`<article><strong>${f.category}</strong><p>${f.text}</p></article>`)}
                </details>
                <p>Writes a new draft. No pictures or publication.</p>
                ${action('Generate card',generate,busy,'primary')}`}
        </fieldset>
        ${busy&&html`<p role="status">Generating card…</p>`}${error&&html`<p role="alert">${error}</p>`}
        ${action('Cancel',cancel)}
        </section>
    <//>`;
}
