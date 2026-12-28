import {basis,actions,changes,saveEdition} from '../core/adaptation.js';
import {check,prose,keys,categories,idOf} from '../core/creative.js';

export const operations=[...actions,'Add'];
export function adaptationInput({project,plan}) {
    const facts=basis(project,plan);
    check(changes.includes(plan.change)&&prose(plan.target,12000)&&prose(plan.name,120),'Enter an edition name and target');
    const rows=plan.rows.map(({id,category,action,text})=>{
        check(categories.includes(category)&&[...operations,'Suggest'].includes(action),'Choose a valid decision');
        const source=facts.find(x=>x.id===id);
        if(action==='Remove') return {id,action,category};
        if(action==='Preserve')for(const dep of source.requires??[]){
            check(!plan.rows.some(r=>r.id===idOf(dep)&&['Remove','Replace','Adapt'].includes(r.action)),`${id} requires ${idOf(dep)}. Revise the dependent component first.`);
        }
        if(action==='Suggest'||action==='Preserve')text=source.text;
        check(prose(text),'Enter component text');
        return {id,category,action,text,requires:source?.requires?.map(idOf)};
    });
    return {change:plan.change,target:plan.target,rows};
}
export function proposedEdition(project,plan,result){
    const {rows}=adaptationInput({project,plan});
    keys(result,['decisions']);
    const pending=new Map(rows.map(x=>[x.id,x]));
    check(Array.isArray(result.decisions)&&result.decisions.length<=128,'Invalid decisions');
    const next=result.decisions.map(row=>{
        keys(row,['id','action','category','text','reason','conflict']);
        const {id,action,category,text,reason,conflict}=row;
        const source=pending.get(id);
        check(operations.includes(action)&&categories.includes(category)&&prose(reason,2000)&&typeof conflict==='string'&&conflict.length<=2000,'Invalid transformation');
        check(action==='Remove'?text==='':prose(text),'Invalid result text');
        if(!source){check(id===''&&action==='Add','Unrelated or repeated target');return row;}
        pending.delete(id);
        check(source.category===category&&(source.action==='Suggest'?action!=='Add':action===source.action&&text===(source.text??''))&&
            (action!=='Preserve'||text===source.text),'Cannot change a protected choice');
        return row;
    });
    check(!pending.size,'Incomplete adaptation');
    const review={...plan,rows:next};
    if(!next.some(r=>r.conflict))saveEdition(project,review); // validate the whole graph before replacing a prior review
    return review;
}
