import {uid} from './bytes.js';
import {prose,check,resolve,save,pin,categories,includeSelections} from './creative.js';

export const changes=['Opening','Situation','Dependent role','Relationship','Setting','Species'];
export const modes=['Manual','Automatic','Reviewed'];
export const defaultMode=change=>['Opening','Situation'].includes(change)?'Automatic':'Reviewed';
export const actions=['Preserve','Adapt','Remove','Replace'];
export function adaptation(p,owner,change='Situation',mode=defaultMode(change)) {
    const base=p.creative.heads[owner], {nodes,facts}=resolve(p.creative,base);
    check(nodes[0].type==='Character'&&changes.includes(change)&&modes.includes(mode),'Choose a character composition and mode');
    const rows=facts.map(f=>({id:f.id,category:f.category,action:mode==='Manual'?'Preserve':'Suggest',text:f.text}));
    return {projectId:p.id,kind:'adaptation',owner,base,change,mode,name:nodes[0].name,target:'',rows};
}
export function basis(p,r) {
    check(p.id===r.projectId&&p.creative.heads[r.owner]===r.base,'Base changed. Restart adaptation.');
    const {facts}=resolve(p.creative,r.base);
    const rows=r.rows.filter(x=>x.action!=='Add');
    check(rows.length===facts.length&&facts.every(f=>rows.filter(x=>x.id===f.id).length===1),'Unrelated or missing decision');
    return facts;
}
export function saveEdition(p,r) {
    const facts=basis(p,r),refs=[r.base],decisions=[],creativeEvidence={...p.creativeEvidence};
    let lib=p.creative;
    const selections=[];
    for(const row of r.rows){
        const {action,category,text,id}=row, fact=facts.find(x=>x.id===id);
        check(!row.conflict && (fact?actions.includes(action):action==='Add'),'Resolve every decision before saving.');
        if(action==='Preserve'){selections.push(pin(fact));continue;}
        if(action==='Remove'){decisions.push({target:id,use:null});continue;}
        check(categories.includes(category)&&prose(text),'Enter component text');
        const d={version:1,id:uid('p'),revision:1,name:`${r.name} · ${category}`,category,text};
        if(action==='Adapt')d.base=pin(fact);
        lib=save(lib,d);
        creativeEvidence[pin(d)]={origin:row.authored||r.mode==='Manual'?'Authored':'Adapted',reason:row.reason??''};
        if(fact)decisions.push({target:id,use:pin(d)});
        selections.push(pin(d));
    }
    const root=includeSelections(lib,{version:1,id:uid('p'),revision:1,type:'Character',name:r.name,refs,base:r.base,decisions},selections);
    lib=save(lib,root);
    const actual=new Set(resolve(lib,pin(root)).facts.map(pin));
    check(selections.every(k=>actual.has(k)),'Edition conflicts with selected facts. Review the affected dependencies.');
    creativeEvidence[pin(root)]={target:r.mode==='Manual'?'':r.target,change:r.change,mode:r.mode,decisions:r.rows.map(({id,action,reason})=>({id,action,reason}))};
    return {...p,creative:lib,creativeEvidence};
}
