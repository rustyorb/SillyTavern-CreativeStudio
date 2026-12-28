import { uid, utf8Encode, stableStringify } from '../core/bytes.js';
import { builtIn, registry, dependents, validateDefinitions, isProfile } from './authoring-library.js';
import { shape, unique, requireValid } from './authoring-validation.js';

export const packageLimit = 1000000;
const kind = roots => roots.length > 1 ? 'collection' : roots[0].split(':')[0];
function closure(map, roots) {
    requireValid(unique(roots).length && roots.every(id => map.has(id)), 'package roots');
    const ids = new Set(roots.flatMap(id => [...(map.get(id).modules ?? []),id]));
    return [...ids].map(id => map.get(id));
}
function bounded(raw) {
    requireValid(utf8Encode(raw).length <= packageLimit,'package size (maximum 1 MB)');
    return raw;
}
export function exportPackage(map, roots) {
    const definitions = closure(map,roots);
    validateDefinitions(definitions);
    return bounded(JSON.stringify({version:1,kind:kind(roots),roots,definitions},null,2));
}

export function remap(item, ids) {
    const change = id => ids.get(id) ?? id;
    const key = ref => {
        const [owner,name] = ref.split('/');
        return `${change(owner)}/${name}`;
    };
    const copy = structuredClone(item);
    copy.id = change(copy.id);
    if (copy.modules) copy.modules = copy.modules.map(change);
    for (const o of copy.overrides ?? []) o.key = key(o.key);
    for (const p of copy.parameters ?? []) if (p.when) p.when.key = key(p.when.key);
    return copy;
}

export function importPlan(raw, items, updates = []) {
    const data = JSON.parse(bounded(raw));
    shape(data,['version','kind','roots','definitions']);
    requireValid(data.version === 1,'package version');
    const incoming = validateDefinitions(data.definitions);
    const entries = closure(incoming,data.roots);
    requireValid(data.kind === kind(data.roots) && entries.length === incoming.size,'package kind or unused definitions');
    const local = registry(items);
    const ids = new Map(), conflicts = [], actions = [];
    const next = new Map(items.map(d => [d.id,d]));
    for (const d of entries.sort((a,b) => Number(isProfile(a))-Number(isProfile(b)))) {
        const old = local.get(d.id);
        const same = old && stableStringify(old) === stableStringify(remap(d,ids));
        const reserved = builtIn(d.id) || d.id === 'profile:legacy';
        const conflict = old && !same && !reserved;
        if (conflict) conflicts.push({id:d.id,name:d.name,used:dependents(items,d.id)});
        const update = updates.includes(d.id);
        if (same && !(reserved && data.roots.includes(d.id))) {
            actions.push(`Reuse ${d.name} (${d.id})`);
            continue;
        }
        if (reserved || (conflict && !update)) ids.set(d.id,`${d.id.split(':')[0]}:${uid()}`);
        const copy = remap(d,ids);
        actions.push(`${update ? 'Update' : ids.has(d.id) ? 'Copy' : 'Install'} ${d.name} (${copy.id})`);
        next.set(copy.id,copy);
    }
    requireValid(updates.every(id => conflicts.some(c => c.id === id)), 'update target');
    const candidate = [...next.values()];
    registry(candidate);
    return { items:candidate, actions, conflicts, roots:data.roots.map(id => ids.get(id) ?? id) };
}
