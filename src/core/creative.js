// Heads are discovery pointers only. Reading a graph never follows a head.
import { clone, hashString, stableStringify, uid } from './bytes.js';

export const categories = 'Identity Personality Voice Appearance Physiology Abilities Preferences Background Relationships Setting Affiliation Situation Examples Custom'.split(' ');
export const types = 'Character Species Setting Organization Archetype Relationship Custom'.split(' ');
export const emptyLibrary = () => ({ version: 1, heads: {}, snapshots: {} });
export const maxReviewRows = 2048;
export const pin = d => `${d.id}:${d.revision}:${hashString(stableStringify(d))}`;
export const idOf = key => key.split(':')[0];
const identifier = /^[ap]_[a-zA-Z0-9_-]{1,64}$/;
const reference = /^[ap]_[a-zA-Z0-9_-]{1,64}:[1-9]\d{0,14}:[a-f0-9]{8}$/;
export function check(ok, reason) { if (!ok) throw Error(reason); }
export function keys(obj, fields) {
    check(obj && Object.getPrototypeOf(obj) === Object.prototype && Object.keys(obj).every(k => fields.includes(k)), 'Invalid or unsafe fields');
}
export const prose = (s, max = 12000) => typeof s === 'string' && !!s.trim() && s.length <= max && !s.includes('\0');
const list = (a, fn) => Array.isArray(a) && a.length <= 128 && a.every(fn);
export function validate(d) {
    const common = ['version','id','revision','name','tags','purpose','guidance','requires','incompatible','base'];
    keys(d, common.concat(d.type ? ['type','refs','decisions'] : ['category','text']));
    check(d.version === 1 && typeof d.id === 'string' && identifier.test(d.id) && Number.isSafeInteger(d.revision) && d.revision > 0 && d.revision < 1e15, 'Unsupported definition version, ID or revision');
    const valid = k => typeof k === 'string' && reference.test(k) && (d.id.startsWith('p_') || k.startsWith('a_'));
    check(prose(d.name, 160) && list(d.tags ?? [], t => prose(t,80)) && ['purpose','guidance'].every(k => d[k] === undefined || prose(d[k],2000)), 'Check name, tags and guidance');
    check(list(d.requires ?? [], valid) && list(d.incompatible ?? [], k => typeof k === 'string' && identifier.test(k)) && (!Object.hasOwn(d,'base') || valid(d.base)), 'Invalid dependency or scope');
    if (d.type) {
        check(types.includes(d.type) && list(d.refs, valid) && d.refs.length, 'Choose a composition type and at least one reference');
        check(list(d.decisions ?? [], row => {
            keys(row, ['target','use']);
            return typeof row.target === 'string' && identifier.test(row.target) && (row.use === null || valid(row.use));
        }), 'Invalid selection');
    } else check(categories.includes(d.category) && prose(d.text), 'Choose a category and enter component text');
    return d;
}
export function put(lib, d) {
    validate(d);
    const key = pin(d), old = lib.heads[d.id];
    check(!old || key === old || d.revision === lib.snapshots[old].revision + 1, 'Stale revision; refresh');
    check(!lib.snapshots[key] || stableStringify(lib.snapshots[key]) === stableStringify(d), 'Conflicting snapshot');
    return { ...lib, heads: {...lib.heads,[d.id]:key}, snapshots: {...lib.snapshots,[key]:clone(d)} };
}

export function snapshot(lib, key) {
    const d = lib.snapshots[key];
    check(d && pin(validate(d)) === key, `Missing or damaged snapshot ${key}`);
    return d;
}

// Track every path for inspection, but emit facts once. Outer decisions shadow
// inherited ones. Required edges cannot silently turn into unrelated material.
function walkGraph(lib, key) {
    const active = new Map(), paths = {}, choices = new Map();
    let visits = 0;
    function walk(k, stack, inherited, required = false) {
        const source = idOf(k), decision = inherited.get(source);
        const path = [...stack,source].join(' → ');
        check(++visits <= 2048 && stack.length < 16, `${path}: graph limit`);
        if (decision !== undefined) {
            check(!required || (decision && idOf(decision) === source), `${path}: required dependency lost`);
            if (!decision) return;
            if (idOf(decision) !== source) {
                check(!stack.includes(source), `${path}: replacement cycle`);
                return walk(decision,[...stack,source],inherited);
            }
            k = decision;
        }
        check(!stack.includes(source), `${path}: cycle`);
        let d;
        try { d = snapshot(lib,k); } catch (e) { throw Error(`${path}: ${e.message}`); }
        check(!active.has(source) || pin(active.get(source)) === k, `${path}: conflicting revision with ${paths[source]?.[0]}`);
        active.set(source,d);
        (paths[source] ??= []).push(path);
        const rules = new Map(inherited);
        for (const {target,use} of d.decisions ?? []) {
            if (inherited.has(target)) continue;
            check(!choices.has(target) || choices.get(target) === use, `${path}: competing decisions for ${target}`);
            choices.set(target,use);
            rules.set(target,use);
        }
        let contributes = !!d.category;
        for (const ref of d.refs ?? []) if (walk(ref,[...stack,source],rules)) contributes=true;
        for (const ref of d.requires ?? []) if (walk(ref,[...stack,source],rules,true)) contributes=true;
        check(!required || contributes, `${path}: required composition has no effective components`);
        return contributes;
    }
    walk(key,[],new Map());
    const nodes = [...active.values()];
    for (const d of nodes) for (const id of d.incompatible ?? []) {
        check(!active.has(id), `${paths[d.id][0]} incompatible with ${paths[id]?.[0]}`);
    }
    const facts = nodes.filter(d => d.category);
    return {facts, paths, nodes};
}

export function resolve(lib,key) {
    const graph=walkGraph(lib,key);
    check(graph.facts.length, `${key}: no effective components`);
    return graph;
}

// Rewriting a dependent can cut the only path to a separately approved fact.
// Promote only orphaned choices to direct references; validate the result again.
export function includeSelections(lib,root,selections) {
    const graph=walkGraph(put(lib,root),pin(root));
    const active=new Set(graph.facts.map(pin));
    const missing=selections.filter(k=>!active.has(k));
    return {...root,refs:[...root.refs,...missing]};
}

export function compare(lib, fact) {
    const accepted = fact.base ?? pin(fact), head = lib.heads[idOf(accepted)];
    if (head === accepted) return null;
    return { accepted, head, available: !!head, before: snapshot(lib,accepted), after: head && snapshot(lib,head) };
}

export function save(lib,d) {
    const next = put(lib,d);
    resolve(next,pin(d));
    return next;
}

export function decide(lib, key, fact, reviewed, action, text) {
    const root = snapshot(lib,key), source = fact.base ?? pin(fact);
    check(lib.heads[root.id] === key && lib.heads[idOf(source)] === reviewed &&
        resolve(lib,key).facts.some(d => pin(d) === pin(fact)), 'Comparison changed; refresh');
    if (action === 'keep') return lib;
    let use = reviewed;
    if (action === 'accept') check(reviewed && !fact.base,'Reconcile the adaptation first');
    else if (action === 'exclude') use = null;
    else if (action === 'replace') use = pin(snapshot(lib,text));
    else {
        check(['copy','detach','reconcile'].includes(action),'Unknown decision');
        const local = {...fact,id:uid(root.id[0]),revision:1};
        delete local.base;
        if (action === 'reconcile') {
            check(reviewed,'Source unavailable');
            local.text = text;
            local.base = reviewed;
        }
        lib = save(lib,local);
        use = pin(local);
    }
    const decisions = [...(root.decisions ?? []).filter(r => r.target !== fact.id),{target:fact.id,use}];
    return save(lib,{...root,revision:root.revision+1,decisions});
}
