import { stableStringify, clone } from '../core/bytes.js';
import { check, keys, emptyLibrary, resolve, snapshot } from '../core/creative.js';

const filename = 'cstudio-creative-v1.json';
function validate(doc, owner) {
    keys(doc,['version','revision','owner','library']);
    const l=doc.library;
    check(doc.owner === owner && doc.version === 1 && Number.isSafeInteger(doc.revision) && doc.revision >= 0,'Invalid account document');
    keys(l,['version','heads','snapshots']);
    check(l.version === 1 && JSON.stringify(l).length <= 4000000 && [l.heads,l.snapshots].every(o=>o && Object.getPrototypeOf(o)===Object.prototype),'Invalid account library');
    for (const k of Object.keys(l.snapshots)) check(snapshot(l,k).id.startsWith('a_'),'Local reference in account');
    for (const [id,k] of Object.entries(l.heads)) {
        check(snapshot(l,k).id===id,'Invalid head');
        resolve(l,k);
    }
    return doc;
}

// A fresh server comparison, not a cross-device CAS. Do not retry an uncertain POST.
export function creativeQueue(readJson, writeJson) {
    let writes = Promise.resolve();
    return identify => {
        async function current(owner) {
            check(owner && owner === await identify(),'Account changed or unavailable; reopen Creative Library');
        }
        async function read() {
            const owner = await identify();
            check(owner,'Account unavailable');
            const doc = await readJson(filename,true);
            await current(owner);
            return validate(doc === null ? {owner,version:1,revision:0,library:emptyLibrary()} : doc,owner);
        }
        function save(previous, library) {
            const basis = clone(previous), owner = basis.owner;
            const next = validate({...basis,revision:basis.revision+1,library:clone(library)},owner);
            const pending = writes.then(async()=>{
                await current(owner);
                check(stableStringify(await read()) === stableStringify(basis),'Account library changed; refresh and compare');
                await current(owner);
                try {
                    await writeJson(filename,next);
                    await current(owner);
                    check(stableStringify(await read()) === stableStringify(next),'Readback differs');
                    return next;
                } catch (e) { throw Error(`Account save unconfirmed. Refresh and compare before retrying. ${e.message}`); }
            });
            writes=pending.catch(()=>{});
            return pending;
        }
        return {read,save};
    };
}
