import {emptyLibrary,snapshot,check,keys,prose,categories,resolve,pin,maxReviewRows} from './creative.js';
import {basis,actions,changes,modes} from './adaptation.js';
import {verifySource,passages,destinations,origins} from './extraction.js';

// Validate against the original project, never the ID assigned to an imported copy.
function validReview(p,r){
    try {
        check(r.projectId===p.id&&prose(r.name,60000)&&Array.isArray(r.rows)&&r.rows.length<=maxReviewRows,'Invalid owner or rows');
        const common=['kind','owner','name','projectId','rows'];
        if(r.kind==='adaptation'){
            keys(r,[...common,'base','target','mode','change']);
            check(changes.includes(r.change)&&modes.includes(r.mode)&&typeof r.target==='string','Invalid operation');
            basis(p,r);
            return r.rows.every(x=>{
                keys(x,['id','category','action','text','authored','reason','conflict']);
                return [...actions,'Add'].includes(x.action)&&categories.includes(x.category)&&typeof x.text==='string'&&
                    typeof (x.reason??'')==='string'&&typeof (x.conflict??'')==='string';
            });
        }
        keys(r,[...common,'revision']);
        check(r.kind==='extraction'&&p.characters.filter(c=>c.id===r.owner).length===1,'Unknown owner');
        const source=passages(verifySource(p,r).card);
        return r.rows.every(x=>{
            keys(x,['id','text','category','destination','evidence','authored']);
            return typeof x.text==='string'&&categories.includes(x.category)&&[...destinations,'Reject'].includes(x.destination)&&
                /^p_[\w-]+$/.test(x.id)&&Array.isArray(x.evidence)&&x.evidence.length&&x.evidence.every(e=>{
                    keys(e,['origin','key','quote']);
                    return origins.includes(e.origin)&&(e.origin==='Invented'?e.key===''&&e.quote==='':prose(e.quote,60000)&&source.some(s=>s.key===e.key&&s.text.includes(e.quote)));
                });
        });
    } catch {return false;}
}

// Only touch a private clone. Preserve broken references for a useful error in the workshop.
export function isolateCreative(p,id=p.id){
    const old=p.creative, lib=emptyLibrary();
    const reviews=Array.isArray(p.creativeReviews)?p.creativeReviews:[];
    if(old?.version===1){
        for(const [owner,k] of Object.entries(old.heads??{})){
            if(/^p_[\w-]+$/.test(owner)&&typeof k==='string'&&k.startsWith(owner+':'))lib.heads[owner]=k;
        }
        const local=Object.keys(old.snapshots??{}).filter(k=>Object.hasOwn(lib.heads,k.split(':')[0]));
        const todo=[...local,...Object.values(lib.heads),...p.characters.map(c=>c.edition),...(p.generationRuns??[]).map(r=>r.state?.writing?.edition)];
        const visited=new Set();
        while(todo.length){
            const k=todo.pop();
            if(typeof k!=='string'||visited.has(k))continue;
            visited.add(k);
            let d;
            try{d=snapshot(old,k);}catch{continue;}
            lib.snapshots[k]=d;
            if (k.startsWith('a_')) {
                // Older links may carry excluded branches. Keep only the
                // accepted closure and the immediate comparison basis.
                try {
                    for (const node of resolve(old,k).nodes) {
                        lib.snapshots[pin(node)]=node;
                        if(node.category&&node.base&&old.snapshots[node.base])lib.snapshots[node.base]=snapshot(old,node.base);
                    }
                } catch { /* Leave a damaged link disconnected, not substituted. */ }
                continue;
            }
            todo.push(...d.refs??[],...d.requires??[],...d.decisions?.map(row=>row.use)??[],d.base);
        }
    }
    p.creative=lib;
    p.creativeEvidence=Object.fromEntries(Object.entries(p.creativeEvidence??{}).filter(([k])=>Object.hasOwn(lib.snapshots,k)));
    const valid=reviews.filter(r=>validReview(p,r));
    p.creativeReviews=valid.filter(r=>valid.filter(x=>x.kind===r.kind&&x.owner===r.owner).length===1).map(r=>({...r,projectId:id}));
    return reviews.length-p.creativeReviews.length;
}
