// Self-healing studio settings. SillyTavern saves its whole settings file from whichever tab saves last, so a tab that
// was opened long ago can silently wipe newer extension settings and Connection Manager profiles. The studio keeps
// a copy of what it owns in its own user file and puts back anything that went missing. The copy holds no secrets:
// profiles refer to keys by secret id only.

import { registry } from '../ai/authoring-library.js';
import { stages, shape } from '../ai/authoring-validation.js';

let active;
function checked(library) {
    shape(library,['version','revision','items']);
    if (library.version !== 1 || !Number.isSafeInteger(library.revision) || library.revision < 0 || !Array.isArray(library.items)) throw new Error('Invalid character library');
    registry(library.items);
    return library;
}

function adopt(prompts = {}) {
    const legacy = { id:'profile:legacy', name:'Legacy Custom', version:1, stages:{} };
    const items = [];
    for (const [key,value] of Object.entries(prompts)) {
        if (typeof value !== 'string' || !value.trim()) continue;
        if (key === 'shared.craft') legacy.general = value;
        else if (key === 'shared.dialogue') legacy.fields = { mes_example:value };
        else if (key === 'project.premise') legacy.stages.premise = value;
        else if (key.startsWith('character.') && stages.includes(key.slice(10))) {
            legacy.stages[key.slice(10)] = value;
            if (key === 'character.ideate') legacy.stages.blueprint = value;
        } else continue;
        if (!items.length) items.push(legacy);
    }
    return checked({version:1,revision:0,items});
}

export function personalLibrary(ctx) {
    const cs = ctx.extensionSettings?.creativeStudio;
    return cs?.authoring === undefined ? adopt(cs?.prompts) : checked(cs.authoring);
}

// Serialize the confirmed write with debounced settings backups. Never publish a failed candidate.
export async function saveLibrary(ctx, previous, items) {
    const account = active;
    const next = checked({version:1,revision:previous.revision+1,items:structuredClone(items)});
    const current = () => {
        if (!account || active !== account || ctx.extensionSettings !== account.settings || personalLibrary(ctx) !== previous)
            throw new Error('The account or library changed. Reopen Character Profiles.');
    };
    current();
    const save = account.writes.then(async () => {
        current();
        const snapshot = studioSnapshot(account.settings);
        snapshot.settings.authoring = next;
        await account.storage.writeSettingsBackup(snapshot);
        current();
        account.settings.creativeStudio.authoring = next;
        ctx.saveSettingsDebounced?.();
        return next;
    });
    account.writes = save.catch(() => {});
    return save;
}

/** What the studio owns: its settings plus the Connection Manager profiles it created. */
export function studioSnapshot(extensionSettings) {
    const cs = extensionSettings?.creativeStudio ?? {};
    const ids = new Set(cs.profileIds ?? []);
    const profiles = (extensionSettings?.connectionManager?.profiles ?? []).filter(p => ids.has(p.id)).map(p => ({ ...p }));
    return { version: 1, saved: new Date().toISOString(), settings: JSON.parse(JSON.stringify(cs)), profiles };
}

/**
 * Put back what a stale tab removed. Live values always win. Profiles come back only when the studio's own records
 * were wiped too (the stale-tab signature); a profile that is gone while the studio still lists it was deleted on
 * purpose in Connection Manager, so the studio forgets it instead.
 * @returns {string[]} what was restored
 */
export function healSettings(extensionSettings, backup) {
    const restored = [];
    extensionSettings.creativeStudio ??= {};
    const cs = extensionSettings.creativeStudio;
    const wiped = !Array.isArray(cs.profileIds) || (!cs.profileIds.length && (backup?.settings?.profileIds ?? []).length > 0);
    for (const [k, v] of Object.entries(backup?.settings ?? {})) {
        if (k === 'authoring') {
            try {
                checked(v);
                if (cs.authoring && checked(cs.authoring).revision >= v.revision) continue;
            } catch { continue; }
            cs.authoring = structuredClone(v);
            restored.push('character library');
            continue;
        }
        if (cs[k] === undefined || (k === 'profileIds' && wiped)) {
            cs[k] = JSON.parse(JSON.stringify(v));
            restored.push(`studio setting "${k}"`);
        }
    }
    const cm = extensionSettings.connectionManager;
    if (cm && Array.isArray(cm.profiles)) {
        const have = new Set(cm.profiles.map(p => p.id));
        if (wiped) {
            for (const p of backup?.profiles ?? []) {
                if (!have.has(p.id) && (cs.profileIds ?? []).includes(p.id)) {
                    cm.profiles.push({ ...p });
                    have.add(p.id);
                    restored.push(`profile "${p.name}"`);
                }
            }
        }
        // Deleted in Connection Manager: stop tracking it (and stop using it as the default).
        const gone = (cs.profileIds ?? []).filter(id => !have.has(id));
        if (gone.length) {
            cs.profileIds = cs.profileIds.filter(id => have.has(id));
            if (gone.includes(cs.defaultCreationProfileId)) delete cs.defaultCreationProfileId;
        }
    }
    return restored;
}

/** Called once when the studio opens: read the backup, heal, and save ST settings if anything came back. */
export async function attachSettingsBackup(ctx, store) {
    clearTimeout(active?.timer);
    const account = active = { settings:ctx.extensionSettings, storage:store, writes:Promise.resolve() };
    const backup = await store.readSettingsBackup();
    if (active !== account || account.settings !== ctx.extensionSettings) return [];
    const restored = healSettings(account.settings, backup);
    const cs = account.settings.creativeStudio;
    if (cs.authoring === undefined) {
        cs.authoring = adopt(cs.prompts);
        if (cs.authoring.items.length) restored.push('Legacy Custom');
    }
    if (restored.length) ctx.saveSettingsDebounced?.();
    scheduleSettingsBackup(ctx);
    return restored;
}

export function scheduleSettingsBackup(ctx) {
    const account = active;
    if (!account || account.settings !== ctx.extensionSettings) return;
    clearTimeout(account.timer);
    account.timer = setTimeout(() => {
        account.writes = account.writes.then(() => {
            if (active === account && ctx.extensionSettings === account.settings)
                return account.storage.writeSettingsBackup(studioSnapshot(account.settings));
        }).catch(() => {});
    }, 800);
}
