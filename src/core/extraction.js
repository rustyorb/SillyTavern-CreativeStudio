import { normalizeOpeningCard, openingSlots } from './opening-illustrations.js';
import { check, prose, categories, keys, pin, save } from './creative.js';
import { hashString, stableStringify, uid } from './bytes.js';

export const groupings={Compact:'broad groups',Balanced:'independently reusable units',Detailed:'individual traits and small details',Custom:'author grouping only'};
export const fidelity=['Strict','Grounded','Interpretative','Enriched'];
export const origins=['Explicit','Demonstrated','Inferred','Invented'];
export const destinations=['Identity','Source edition','Unassigned'];
export const sourceRevision=ch=>hashString(stableStringify(ch.card));
export function passages(card) {
    const clean=normalizeOpeningCard(card), d=clean.data;
    return [...['name','nickname','description','personality','scenario','mes_example','creator_notes'].map(key=>({key,text:d[key]})),
        ...openingSlots(clean),...(d.group_only_greetings??[]).map((text,i)=>({key:`group:${i}`,text}))]
        .filter(x=>typeof x.text==='string'&&x.text.trim()).map(({key,text})=>({key,text}));
}
export function extractionInput({source,grouping='Balanced',policy='Grounded',direction}) {
    check(Object.hasOwn(groupings,grouping)&&fidelity.includes(policy),'Choose grouping and fidelity');
    check(grouping!=='Custom'||prose(direction,2000),'Enter custom grouping instructions');
    check(Array.isArray(source)&&source.length&&source.every(s=>/^(name|nickname|description|personality|scenario|mes_example|creator_notes|first|(?:alt|group):\d+)$/.test(s.key)&&prose(s.text,60000)), 'Select writing passages or reduce long text');
    for (const {key,text} of source) {
        check(!/data:\s*(?:(?:image|audio|video|application)\/|[^,\s]*;base64\s*,)/i.test(text),
            `Embedded media in ${key}. Deselect the passage or remove the media before extraction.`);
    }
    return {grouping,goal:grouping==='Custom'?direction:groupings[grouping],policy,allowed:origins.slice(0,fidelity.indexOf(policy)+1),source:source.map(({key,text})=>({key,text}))};
}
export function extractRows(result,args) {
    const {allowed,source}=extractionInput(args);
    keys(result,['claims']);
    check(Array.isArray(result.claims)&&result.claims.length&&result.claims.length<=100,'Expected 1–100 claims');
    return result.claims.map(c=>{
        keys(c,['category','text','origin','destination','key','quote']);
        const {category,text,origin,destination,key,quote}=c;
        check(categories.includes(category)&&prose(text)&&destinations.includes(destination)&&allowed.includes(origin),'Invalid category, destination or fidelity');
        check(origin==='Invented'?key===''&&quote==='':prose(quote,60000)&&source.some(s=>s.key===key&&s.text.includes(quote)),'Passage not found in selected source');
        return {id:uid('p'),category,text,destination,evidence:[{origin,key,quote}]};
    });
}
export function verifySource(p,r) {
    const ch=p.characters.find(c=>c.id===r.owner);
    check(r.projectId===p.id&&ch&&sourceRevision(ch)===r.revision,'Source changed. Restart extraction.');
    return ch;
}
export function approveExtraction(p,r) {
    const source=passages(verifySource(p,r).card);
    const name=r.name.trim().slice(0,160).replace(/[\uD800-\uDBFF]$/,'') || 'Character';
    const label=suffix=>`${name.slice(0,157-suffix.length).replace(/[\uD800-\uDBFF]$/,'')} · ${suffix}`;
    const creativeEvidence={...p.creativeEvidence}, identity=[], edition=[];
    let lib=p.creative;
    for(const row of r.rows){
        if(row.destination==='Reject')continue;
        check(['Identity','Source edition'].includes(row.destination),'Assign or reject every claim');
        check(row.evidence.length&&row.evidence.every(e=>origins.includes(e.origin)&&(e.origin==='Invented'?e.quote===''&&e.key==='':prose(e.quote,60000)&&source.some(s=>s.key===e.key&&s.text.includes(e.quote)))),'Invalid evidence');
        const d={version:1,id:row.id,revision:1,category:row.category,text:row.text,name:label(row.category)};
        check(!lib.heads[d.id]&&d.id.startsWith('p_'),'Duplicate claim');
        lib=save(lib,d);
        creativeEvidence[pin(d)]={owner:r.owner,revision:r.revision,authored:!!row.authored,evidence:row.evidence};
        (row.destination==='Identity'?identity:edition).push(pin(d));
    }
    check(identity.length,'Keep at least one identity component');
    const root={id:uid('p'),version:1,revision:1,name,type:'Character',refs:identity};
    lib=save(lib,root);
    if(edition.length)lib=save(lib,{...root,id:uid('p'),name:label('Source edition'),base:pin(root),refs:[pin(root),...edition]});
    return {...p,creative:lib,creativeEvidence};
}
