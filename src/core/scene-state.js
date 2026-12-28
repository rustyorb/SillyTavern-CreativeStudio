const attributes = ['Posture', 'Support', 'Placement', 'Orientation', 'Clothing', 'Action', 'Expression'];
export const sceneFields = ['environment', 'objects', 'contact',
    ...['user', 'character'].flatMap(role => attributes.map(key => role + key))];
export const confidenceLevels = ['established', 'tentative'];
export const factLimit = 300;

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function factProblem(fact, path, op = 'set') {
    if (!record(fact)) return `${path}: expected object`;
    if (Object.keys(fact).some(key => key !== 'value' && key !== 'confidence')) return `${path}: extra fields on ${op}`;
    // Both operations share a schema. Validate redundant clear metadata, but never store it.
    if (Object.hasOwn(fact, 'confidence')) {
        if (!confidenceLevels.includes(fact.confidence)) return `${path}.confidence: unsupported choice`;
    } else if (op === 'set') return `${path}.confidence: missing confidence`;
    if (!Object.hasOwn(fact, 'value')) return op === 'set' ? `${path}.value: missing value` : undefined;
    if (typeof fact.value !== 'string') return `${path}.value: expected string`;
    if (!fact.value.trim()) return `${path}.value: blank value`;
    if (fact.value.length > factLimit) return `${path}.value: value too long`;
}

export function validSceneState(state) {
    return record(state) && Object.entries(state).every(([field, fact]) => sceneFields.includes(field) && !factProblem(fact, field));
}

export function applySceneChanges(previous, update) {
    const invalid = detail => new Error(`Invalid physical scene update. ${detail}.`);
    if (!record(update)) throw invalid('$: expected object');
    if (typeof update.reset !== 'boolean') throw invalid('$.reset: expected boolean');
    if (!Array.isArray(update.changes)) throw invalid('$.changes: expected array');
    if (update.changes.length > sceneFields.length) throw invalid('$.changes: too many changes');
    if (Object.keys(update).length !== 2) throw invalid('$: extra fields on update');
    const state = update.reset ? {} : { ...previous };
    const seen = new Set();
    for (const [i, change] of update.changes.entries()) {
        const path = `$.changes[${i}]`;
        if (!record(change)) throw invalid(`${path}: expected object`);
        const { field, op, ...fact } = change;
        if (!sceneFields.includes(field)) throw invalid(`${path}.field: unsupported choice`);
        if (seen.has(field)) throw invalid(`${path}.field: duplicate field`);
        seen.add(field);
        if (op !== 'set' && op !== 'clear') throw invalid(`${path}.op: unsupported choice`);
        const problem = factProblem(fact, path, op);
        if (problem) throw invalid(problem);
        if (op === 'clear') delete state[field];
        else state[field] = fact;
    }
    if (!validSceneState(state)) throw invalid('$: invalid saved state');
    return state;
}
