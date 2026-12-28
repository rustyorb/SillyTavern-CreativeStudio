import { keyOf, requireValid, shape, text, unique, scope } from './authoring-validation.js';

export const strategies = ['always','manual','random','weighted','keyword'];
export function validateGroups(groups) {
    for (const g of unique(groups, x => keyOf(x.key))) {
        shape(g,['key','name','description','guidance','kind','entries','strategy','count','stages','fields']);
        text(g.name,'group name',true,150); text(g.description,g.name); text(g.guidance,g.name); scope(g);
        requireValid(['knowledge','example'].includes(g.kind) && strategies.includes(g.strategy) && Array.isArray(g.entries), g.name);
        if (g.count !== undefined || ['random','weighted'].includes(g.strategy)) requireValid(Number.isSafeInteger(g.count) && g.count > 0, `count for ${g.name}`);
        for (const e of unique(g.entries, x => keyOf(x.key))) {
            shape(e,['key','text','weight','keywords']); text(e.text,g.name,true);
            if (e.weight !== undefined) requireValid(Number.isFinite(e.weight) && e.weight > 0, `weight for ${g.name}`);
            for (const k of unique(e.keywords)) text(k,'keyword',true,150);
        }
    }
}

export function selectEntries(group, input, manual = [], draw = Math.random) {
    const pool = group.entries.slice();
    if (group.strategy === 'manual') {
        requireValid(unique(manual).every(key => pool.some(e => e.key === key)), `selection for ${group.name}`);
        return manual.slice();
    }
    if (group.strategy === 'always') return pool.map(e => e.key);
    if (group.strategy === 'keyword') return pool.filter(e => e.keywords?.some(k => input.toLowerCase().includes(k.toLowerCase()))).map(e => e.key);
    const selected = [];
    while (pool.length && selected.length < group.count) {
        const weights = pool.map(e => group.strategy === 'weighted' ? e.weight ?? 1 : 1);
        const max = Math.max(...weights);
        let point = draw() * weights.reduce((sum,w) => sum + w / max, 0);
        const index = weights.findIndex(w => (point -= w / max) < 0);
        selected.push(pool.splice(index,1)[0].key);
    }
    return selected;
}
