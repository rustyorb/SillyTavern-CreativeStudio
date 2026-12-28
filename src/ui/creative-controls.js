import { html, useEffect, Button } from './kit.js';
import { sceneAccount } from '../st/scene-checkpoint.js';

export const identify = () => sceneAccount(globalThis.SillyTavern.getContext());
export const label = d => `${d.name} · ${d.type || d.category} · ${d.id} v${d.revision}`;
export const action = (name, fn, disabled=false, kind='') => html`<${Button} label=${name} onClick=${fn} disabled=${disabled} kind=${kind}/>`;
export function input(name,value,set,options) {
    const props = {class:'text_pole',value:value??'',onInput:e=>set(e.currentTarget.value),'aria-label':name};
    return html`<label class="cs-creative-field">${name}${options===true ? html`<textarea rows="4" ...${props}/>` : options ? html`<select ...${props}>${options.map(o=>html`<option value=${o.value??o} selected=${(o.value??o)===value}>${o.label??o}</option>`)}</select>` : html`<input ...${props}/>`}</label>`;
}
export function useLeave(env,dirty) {
    useEffect(()=>{
        if(!dirty) return;
        const confirm=()=>window.confirm('Discard unsaved Creative Library changes? Cancel to stay.');
        env.leaveCreative=confirm;
        return ()=>{if(env.leaveCreative===confirm) delete env.leaveCreative;};
    },[env,dirty]);
}
