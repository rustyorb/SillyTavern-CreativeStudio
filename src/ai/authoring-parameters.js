import { keyOf, requireValid, shape, text, unique, scope } from './authoring-validation.js';

export const types = ['choice','multiple','short','long','number','toggle','slider'];
function validate(c, value) {
    const valid = () => {
        switch (c.type) {
            case 'choice': return c.options.includes(value);
            case 'multiple': return unique(value).every(v => c.options.includes(v));
            case 'toggle': return typeof value === 'boolean';
            case 'short': case 'long': return typeof value === 'string' && value.length <= (c.type === 'short' ? 500 : 8000);
            default: return Number.isFinite(value) && value >= c.min && value <= c.max;
        }
    };
    requireValid(valid(), `value for ${c.label}. Check the available choices or range.`);
}

export function controls(parts) {
    const list = [];
    for (const part of parts) {
        for (const c of unique(part.parameters, p => keyOf(p.key))) {
            const numeric = ['number','slider'].includes(c.type), choice = ['choice','multiple'].includes(c.type);
            shape(c, ['type','key','label','help','guidance','default','required','when','stages','fields',
                ...(numeric ? ['min','max'] : []), ...(choice ? ['options'] : [])]);
            text(c.label,'label',true,150); text(c.help,'help'); text(c.guidance,'guidance'); scope(c);
            requireValid(types.includes(c.type) && [undefined,true,false].includes(c.required), c.label);
            if (numeric) requireValid(Number.isFinite(c.min) && Number.isFinite(c.max) && c.min < c.max, `bounds for ${c.label}`);
            if (choice) {
                requireValid(unique(c.options).length, `options for ${c.label}`);
                for (const option of c.options) text(option,'option',true,150);
            }
            if (c.when !== undefined) {
                shape(c.when,['key','equals']);
                const prior = list.find(x => x.key === c.when.key);
                requireValid(prior && prior.type !== 'multiple', `visibility for ${c.label}: choose an earlier single value`);
                validate(prior,c.when.equals);
            }
            if (c.default !== undefined) validate(c,c.default);
            list.push({ ...c, owner:part.id, key:`${part.id}/${c.key}` });
        }
        for (const o of unique(part.overrides, x => x.key)) {
            shape(o,['key','hidden','default']);
            const c = list.find(x => x.key === o.key && x.owner !== part.id);
            requireValid(c && [undefined,true,false].includes(o.hidden), `linked control: ${o.key}`);
            if (o.default !== undefined) validate(c,o.default);
            Object.assign(c,o);
        }
    }
    return list;
}

export function answers(list, values = {}, visible = null) {
    const result = {};
    for (const c of list) {
        if (c.hidden || (c.when && result[c.when.key] !== c.when.equals)) continue;
        const v = values[c.key] ?? c.default;
        if (visible) visible.push({ ...c, value:v });
        const empty = v === undefined || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);
        if (!visible) {
            if (empty && c.required) throw new Error(`${c.label} is required`);
            if (!empty) validate(c,v);
        }
        if (!empty) result[c.key] = v;
    }
    return result;
}
