import { precedingFields } from '../core/field-context.js';
import { resolve, idOf, check } from '../core/creative.js';
import { stableStringify, hashString } from '../core/bytes.js';
import { authoringContent } from '../core/content.js';
import { partsFor } from './authoring-library.js';
import { controls, answers } from './authoring-parameters.js';
import { selectEntries } from './authoring-references.js';
import { applies } from './authoring-validation.js';

export function resolveAuthoring(map, assignment, level, choices = {}, draw = Math.random) {
    const parts = partsFor(map,assignment.id);
    const profile = parts.at(-1);
    const content = authoringContent(level,profile.rating);
    const list = controls(parts);
    const values = answers(list,assignment.values);
    const sections = parts.flatMap(p => p.sections ?? []);
    return { parts, profile, content, list, values, sections, choices, draw, manual:assignment.manual ?? {}, revision:hashString(stableStringify(parts)) };
}

export function contributions(ctx, stage, targets, input) {
    const out = [];
    const active = ctx.list.filter(c => Object.hasOwn(ctx.values,c.key) && applies(c,stage,targets));
    const cues = [input,...active.map(c => ctx.values[c.key])].join('\n');
    for (const p of ctx.parts) {
        const lines = [p.general, p.stages?.[stage]];
        if (stage === 'blueprint') for (const s of p.sections ?? []) lines.push(`${s.key} (${s.name}): ${s.instruction}`);
        for (const f of new Set(targets)) if (p.fields?.[f]) lines.push(`${f}: ${p.fields[f]}`);
        for (const c of active.filter(c => c.owner === p.id)) lines.push(`Parameter ${c.label}: ${JSON.stringify(ctx.values[c.key])} ${c.guidance ?? ''}`);
        for (const g of p.groups ?? []) {
            if (!applies(g,stage,targets)) continue;
            const id = `${p.id}/${g.key}`;
            const keys = g.strategy === 'keyword' ? selectEntries(g,cues) :
                ctx.choices[id] ??= selectEntries(g,cues,ctx.manual[id],ctx.draw);
            if (!keys.length) continue;
            const selected = keys.map(key => {
                const e = g.entries.find(e => e.key === key);
                if (!e) throw new Error(`Missing selection in ${g.name}. Start a new run.`);
                return e.text;
            });
            const label = g.kind === 'example' ? 'Illustrative examples (not facts; do not copy)' : 'Knowledge (reference only)';
            const block = `${label} — ${g.name}: ${g.guidance ?? ''}\n${JSON.stringify(selected)}`;
            if (block.length > 12000) throw new Error(`Reduce group ${g.name} to 12000 characters including labels.`);
            lines.push(block);
        }
        if (lines.some(Boolean)) out.push(`${p === ctx.profile ? 'Profile' : 'Module'} — ${p.name}:\n${lines.filter(Boolean).join('\n')}`);
        if (out.join('\n').length > 32000) throw new Error(`Reduce guidance or groups in ${p.name} (${(p.groups ?? []).map(g => g.name).join(', ')}): 32000 characters total.`);
    }
    return out.join('\n\n');
}

const uses = {
    description:'Identity Appearance Physiology Abilities Background Affiliation',
    personality:'Personality Preferences Voice Relationships',
    scenario:'Situation Setting Background Relationships Affiliation',
    first_mes:'Situation Voice Personality Relationships Setting',
    mes_example:'Examples Voice Personality Preferences Relationships',
    lore:'Setting Background Affiliation Abilities Physiology Relationships',
};
export function editionFacts(project,key,targets=[],idea='') {
    const {facts,nodes}=resolve(project.creative,key);
    const wanted=new Set(['Identity','Custom',...targets.flatMap(k=>uses[k]?.split(' ')??[])]);
    const selected=new Set();
    function include(node){
        if(!node||selected.has(node.id))return;
        selected.add(node.id);
        for(const ref of [...node.requires??[],...node.refs??[]])include(nodes.find(n=>n.id===idOf(ref)));
    }
    // Detect explicit negations, not arbitrary prose contradictions. The picker also exposes the full comparison.
    const normalize=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    const brief=` ${normalize(idea)} `;
    for(const fact of facts){
        const text=normalize(fact.text);
        if(idea.trim()&&text&&fact.category!=='Examples'){
            const denied=text.match(/^(?:no|never|without|not) (.+)$/u)?.[1];
            check(!['no','not','never','without','remove','exclude'].some(word=>brief.includes(` ${word} ${text} `))&&
                !(denied&&brief.includes(` ${denied} `)&&!brief.includes(` ${text} `)),`Situation conflicts with ${fact.name}: ${fact.text}. Revise it or create an adaptation.`);
        }
        if(!targets.length||wanted.has(fact.category))include(fact);
    }
    return facts.filter(f=>selected.has(f.id)).map(({category,text,guidance})=>({category,text,guidance}));
}

export function planBasis(ch, writer) {
    return hashString(stableStringify([ch.id,ch.card.data,ch.voiceDirection,ch.concept,ch.authoring,ch.remix,writer.revision,writer.values,writer.content,...(ch.edition?[ch.edition,ch.aiContextExcluded]:[])]));
}

export function compatiblePlan(ch, writer, args = {}) {
    if (!ch?.plan || ch.plan.basis !== planBasis(ch,writer)) return null;
    if (args.field && args.field !== 'alternate_greetings') return null;
    if (args.contextFields && precedingFields('alternate_greetings').some(([key]) => !args.contextFields.includes(key))) return null;
    return ch.plan;
}
