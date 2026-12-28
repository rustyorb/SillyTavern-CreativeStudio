import { defaults } from './authoring-defaults.js';
import { controls } from './authoring-parameters.js';
import { validateGroups } from './authoring-references.js';
import { keyOf, requireValid, shape, text, unique, fields, stages } from './authoring-validation.js';

export const builtIn = id => /^(module|profile):studio-/.test(id);
export const isProfile = d => d.id.startsWith('profile:');
export const dependents = (items,id) => items.filter(d => d.modules?.includes(id)).map(d => d.name);

function freeze(d) {
    if (d && typeof d === 'object') Object.values(d).forEach(freeze);
    return Object.freeze(d);
}
freeze(defaults);

export function partsFor(map, id) {
    const item = map.get(id);
    if (!item || !isProfile(item)) throw new Error(`Missing character profile ${id}. Restore it or choose another profile.`);
    return [...(item.modules ?? []).map(key => {
        const m = map.get(key);
        if (!m || isProfile(m)) throw new Error(`Missing module ${key} for ${item.name}`);
        return m;
    }),item];
}

function validateDefinition(d) {
    requireValid(typeof d?.id === 'string' && /^(profile|module):[\w-]{1,90}$/.test(d.id), 'definition ID');
    shape(d,['id','name','version','author','description','general','fields','stages','sections','groups','parameters',
        ...(isProfile(d) ? ['modules','overrides','openings','rating','role'] : [])]);
    text(d.name,'name',true,150); text(d.author,'author',false,200); text(d.description,'description'); text(d.general,'direction');
    requireValid(Number.isSafeInteger(d.version) && d.version > 0, 'version');
    unique(d.modules);
    requireValid([undefined,'sfw','adult','project'].includes(d.rating) && [undefined,'character','scenario'].includes(d.role), 'rating or role');
    if (d.openings !== undefined) requireValid(Number.isInteger(d.openings) && d.openings >= 1 && d.openings <= 10,'opening count (1–10)');
    for (const [data,allowed] of [[d.stages,stages],[d.fields,fields]]) {
        if (data === undefined) continue;
        shape(data,allowed);
        for (const [k,v] of Object.entries(data)) text(v,k);
    }
    for (const s of unique(d.sections,x => keyOf(x.key))) {
        shape(s,['key','name','instruction']); text(s.name,'section',true,150); text(s.instruction,s.name,true);
    }
    validateGroups(d.groups);
}

export function validateDefinitions(items) {
    const map = new Map();
    for (const d of unique(items,x => x.id)) {
        validateDefinition(d);
        map.set(d.id,d);
    }
    for (const d of items) {
        const parts = isProfile(d) ? partsFor(map,d.id) : [d];
        controls(parts);
        unique(parts.flatMap(p => p.sections ?? []),s => s.key);
    }
    return map;
}

export function registry(custom = []) {
    for (const d of custom) requireValid(!builtIn(d?.id),'reserved built-in identity');
    return validateDefinitions([...defaults,...custom]);
}

export function changeLibrary(items, item, remove = false) {
    requireValid(!builtIn(item.id),'reserved built-in identity');
    const used = dependents(items,item.id);
    if (remove && used.length) throw new Error(`Unlink first from: ${used.join(', ')}`);
    const next = items.filter(d => d.id !== item.id);
    if (!remove) next.push(item);
    registry(next);
    return next;
}
