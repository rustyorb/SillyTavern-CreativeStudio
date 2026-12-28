import { uid } from './bytes.js';
import { check, keys, idOf, pin, snapshot, resolve, emptyLibrary, save, validate } from './creative.js';

// Store only the chosen closure, never the account catalog or its discovery pointers.
export function withAccountSnapshot(lib, account, key) {
    const snapshots={...lib.snapshots};
    for (const d of resolve(account,key).nodes) {
        snapshots[pin(d)]=d;
        if (d.category && d.base) snapshots[d.base]=snapshot(account,d.base);
    }
    return {...lib,snapshots};
}
export function linkAccount(lib, account, key) {
    const root=snapshot(account,key);
    return save(withAccountSnapshot(lib,account,key),{version:1,id:uid('p'),revision:1,name:root.name,type:root.type??'Custom',refs:[key]});
}

export const entries = lib => Object.values(lib.heads).map(k=>snapshot(lib,k));
export const dependents = (lib,id) => entries(lib).filter(d=>d.id!==id && resolve(lib,pin(d)).paths[id]);
export function remove(lib,key) {
    const {id} = snapshot(lib,key), heads={...lib.heads};
    check(heads[id]===key,'Stale selection');
    const uses=dependents(lib,id);
    check(!uses.length,`Still required by ${uses.map(d=>d.name).join(', ')}`);
    delete heads[id];
    return {...lib,heads}; // keep historical snapshots for pinned cards
}

// Materialize just effective edges: never carry an excluded source or private ancestry.
export function pack(lib, roots) {
    check(roots.length>0&&roots.length<=256,'Choose 1–256 definitions');
    const items=new Map();
    const ids=new Set(roots.flatMap(k=>resolve(lib,k).nodes.map(d=>d.id)));
    const selected=roots.map(key=>{
        const visit=(k,rules)=>{
            const id=idOf(k);
            if(rules.has(id)) {
                k=rules.get(id);
                if(!k) return null;
                if(idOf(k)!==id) return visit(k,rules);
            }
            const {base,decisions,...d}=snapshot(lib,k);
            const next=new Map(rules);
            for(const r of decisions??[]) if(!next.has(r.target)) next.set(r.target,r.use);
            for(const field of ['refs','requires']) if(d[field]) d[field]=d[field].map(x=>visit(x,next)).filter(Boolean);
            if(d.type&&!d.refs.length){
                if(!d.requires?.length)return null;
                d.refs=[...d.requires];
            }
            if(decisions) d.decisions=[];
            if(d.incompatible) d.incompatible=d.incompatible.filter(x=>ids.has(x));
            const out=pin(d);
            items.set(out,d);
            check(items.size<=256,'Package exceeds 256 definitions');
            return out;
        };
        return visit(key,new Map());
    });
    // A project override can materialize a local child under an Account
    // composition. Fork the affected ancestors, never relax Account validation.
    const forks=new Map();
    // A later root can fork another revision of an already visited child.
    let previous;
    do {
        previous=forks.size;
        for (const d of items.values()) {
            if (!d.id.startsWith('a_') || forks.has(d.id)) continue;
            const edges=[...d.refs??[],...d.requires??[]];
            if (edges.some(k=>k.startsWith('p_')||forks.has(idOf(k)))) forks.set(d.id,uid('p'));
        }
    } while (previous!==forks.size);
    const mapped=new Map();
    for (const [k,d] of items) {
        if (forks.has(d.id)) d.id=forks.get(d.id);
        for (const field of ['refs','requires']) if (d[field]) d[field]=d[field].map(x=>mapped.get(x));
        if (d.incompatible) d.incompatible=d.incompatible.map(id=>forks.get(id)??id);
        mapped.set(k,pin(d));
    }
    const pkg={version:1,roots:selected.map(x=>mapped.get(x)),items:[...items.values()]};
    unpack(pkg);
    return pkg;
}

function unpack(pkg) {
    keys(pkg,['version','roots','items']);
    check(pkg.version===1 && [pkg.items,pkg.roots].every(a=>Array.isArray(a)&&a.length&&a.length<=256) && new TextEncoder().encode(JSON.stringify(pkg)).length<=1000000,'Invalid or oversized package');
    const lib=emptyLibrary();
    for(const d of pkg.items) {
        validate(d);
        check(!d.base && !d.decisions?.length && !lib.snapshots[pin(d)],'Unexpected ancestry or duplicate');
        lib.snapshots[pin(d)]=d;
    }
    const used=new Set(pkg.roots.flatMap(k=>resolve(lib,k).nodes.map(pin)));
    check(used.size===pkg.items.length,'Unexpected unrelated material');
    return lib;
}

export function install(lib,pkg,scope,mode='reuse') {
    if(mode==='cancel') return lib;
    check(['p','a'].includes(scope) && ['reuse','copy','update'].includes(mode),'Choose destination');
    const source=unpack(pkg), mapped=new Map();
    // Incompatibilities can point forward or in both directions. Allocate copies before rewriting pins.
    const copies=new Map(), byId=new Map(), items=Object.entries(source.snapshots);
    for(const [k,d] of items){
        const old=lib.heads[d.id], versions=byId.get(d.id)??[];
        if(mode==='copy'||d.id[0]!==scope||versions.some(v=>!copies.has(v))||(old&&old!==k&&mode!=='update'))copies.set(k,uid(scope));
        byId.set(d.id,[...versions,k]);
    }
    // An otherwise identical parent needs its own copy when a child is remapped.
    if(mode==='reuse'){
        let count;
        do{
            count=copies.size;
            for(const [k,d] of items)if(!copies.has(k)&&lib.heads[d.id]===k){
                const edges=[...d.refs??[],...d.requires??[],...(d.incompatible??[]).flatMap(id=>byId.get(id)??[])];
                if(edges.some(v=>copies.has(v)))copies.set(k,uid(scope));
            }
        }while(count!==copies.size);
    }
    let next=lib;
    function add(k) {
        if(mapped.has(k)) return mapped.get(k);
        const d={...snapshot(source,k)};
        for(const field of ['refs','requires']) if(d[field]) d[field]=d[field].map(add);
        if(d.incompatible)d.incompatible=d.incompatible.flatMap(id=>{
            check(byId.has(id),'Unknown incompatible definition');
            return byId.get(id).map(v=>copies.get(v)??id);
        });
        const old=next.heads[d.id];
        if(copies.has(k)){
            d.id=copies.get(k);d.revision=1;
        } else if(old && old!==pin(d)) {
            check(mode==='update','Review changed dependencies');
            d.revision=snapshot(next,old).revision+1;
        }
        next=save(next,d);
        mapped.set(k,pin(d));
        return pin(d);
    }
    pkg.roots.forEach(add);
    return next;
}
