import { pendingAdjustment, logHistory, now } from './project.js';
import { check, maxReviewRows } from './creative.js';

export const reviewFor = (p,kind,owner) => p.creativeReviews?.find(r=>r.kind===kind && r.owner===owner && r.projectId===p.id);
export function inventory(p) {
    const proposals=p.proposals.filter(x=>x.status==='pending');
    const adjustments=p.characters.filter(c=>pendingAdjustment(p,c.id));
    const creative=(p.creativeReviews??[]).filter(r=>r.projectId===p.id && reviewFor(p,r.kind,r.owner)===r &&
        (r.kind==='extraction'?p.characters.some(c=>c.id===r.owner):r.kind==='adaptation'&&p.creative.heads[r.owner]));
    return {proposals,adjustments,creative,total:proposals.length+adjustments.length+creative.length};
}

// Replacing a preview never creates an undo step. Only the graph is undoable.
export function setReview(store,previous,next,apply,r=previous??next) {
    check((next?.rows?.length ?? 0)<=maxReviewRows,`A review may contain at most ${maxReviewRows} rows. Keep the original or extract a smaller selection.`);
    store.update(p=>{
        check(p.id===r.projectId && reviewFor(p,r.kind,r.owner)===previous,'Review changed. Reopen it.');
        const creativeReviews=p.creativeReviews.filter(x=>x!==previous);
        if(next)creativeReviews.push(next);
        const changed={...p,modified:now(),creativeReviews};
        return apply?logHistory(apply(changed,previous),{actor:'ai',action:r.kind,summary:`Approved ${r.kind}`}):changed;
    },r.kind,{history:!!apply,merge:false});
}
