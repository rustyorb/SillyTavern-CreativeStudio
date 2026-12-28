// Diagnostic summaries only. Never serialize a request, error, chat, or scene checkpoint.
const id = value => typeof value === 'string' && /^[\w./:+-]{1,120}$/.test(value) && !value.includes('://') ? value : undefined;
const number = value => Number.isSafeInteger(value) && value >= 0 ? value : undefined;
const flag = value => typeof value === 'boolean' ? value : undefined;
const finishes = ['stop', 'length', 'content_filter', 'tool_calls', 'function_call', 'insufficient_system_resource', 'error'];
const stages = ['Setup', 'Character', 'Portrait', 'Scene facts', 'Image direction', 'Image generation', 'Gallery save', 'Chat attachment'];
const problems = [
    [/Expected one complete JSON|Could not read JSON/, 'Invalid or missing JSON'],
    [/\$[.\[]|Invalid physical scene update/, 'Invalid scene fields'],
    [/valid scene and editing instruction/, 'Missing or invalid image direction'],
    [/could not be cloned|DataCloneError/i, 'SillyTavern could not clone the preset'],
    [/changed|swiped/i, 'Chat, connection or project changed'],
    [/already.*image/i, 'Reply already has an image'],
    [/No answer after|timed? out/i, 'Request timed out'],
    [/Configure NanoGPT|Save a NanoGPT key/i, 'Check NanoGPT setup'],
    [/persistence could not be verified/i, 'Could not verify the saved attachment'],
    [/Request failed/i, 'Request failed'],
];

// Rebuild diagnostics from known paths and rules, never from arbitrary model fields or error text.
const sceneRules = [
    'expected object', 'expected array', 'expected boolean', 'expected string', 'is required',
    'unsupported choice', 'duplicate field', 'missing confidence', 'missing value', 'blank value', 'value too long',
    'extra fields on clear', 'extra fields on set', 'extra fields on update', 'too many changes', 'invalid saved state',
];
function sceneProblem(message) {
    if (typeof message !== 'string') return;
    const issue = message.replace(/^Scene analysis stopped \(\d+\/\d+\): /, '').replace(/^Invalid physical scene update\. /, '');
    const match = /^(\$(?:\.reset|\.changes(?:\[\d{1,2}\](?:\.(?:field|op|value|confidence))?)?)?): (.+)/.exec(issue);
    if (!match) return;
    const [, path, detail] = match;
    const rule = detail.startsWith('must be one of ') ? 'unsupported choice'
        : detail.startsWith('must be at least ') ? 'blank value'
        : detail.startsWith('allows at most ') ? 'too many changes'
        : sceneRules.find(rule => detail.startsWith(rule));
    if (rule) return `${path}: ${rule}`;
}

function summary(entry) {
    if (!number(entry?.start) || !stages.includes(entry.stage) || !Array.isArray(entry.calls)) return null;
    return {
        start: entry.start, durationMs: number(entry.durationMs), source: entry.source === 'More' ? 'More' : 'Pictures',
        status: ['Saved', 'Cancelled', 'Failed'].includes(entry.status) ? entry.status : 'Failed', stage: entry.stage,
        problem: sceneProblem(entry.problem) ?? problems.find(([, label]) => label === entry.problem)?.[1], http: number(entry.http),
        imageModel: id(entry.imageModel), callCount: number(entry.callCount),
        calls: entry.calls.slice(-8).filter(Boolean).map(call => ({
            schema: id(call.schema), route: id(call.route), provider: id(call.provider), model: id(call.model),
            chatReasoning: flag(call.chatReasoning), includeReasoning: flag(call.includeReasoning),
            maxTokens: number(call.maxTokens), completionTokens: number(call.completionTokens), reasoningTokens: number(call.reasoningTokens),
            reasoningReturned: flag(call.reasoningReturned), replyChars: number(call.replyChars),
            finish: finishes.includes(call.finish) ? call.finish : undefined,
        })),
    };
}

export function sceneHistory(handle, { avatar, chatId }) {
    if (![handle, avatar, chatId].every(value => typeof value === 'string' && value.trim())) return null;
    const key = 'creative-studio:scene-debug:' + JSON.stringify([handle, avatar, chatId]);
    try {
        const raw = sessionStorage.getItem(key);
        let saved;
        try { saved = JSON.parse(raw); } catch { /* Discard malformed history. */ }
        const entries = Array.isArray(saved) ? saved.slice(0, 5).map(summary).filter(Boolean) : [];
        return {
            entries,
            add: entry => sessionStorage.setItem(key, JSON.stringify([summary(entry), ...entries].slice(0, 5))),
            clear: () => sessionStorage.removeItem(key),
        };
    } catch { return null; }
}

export async function traceScene(source, snapshot, run) {
    const trace = { source, start: Date.now(), stage: 'Setup', calls: [], callCount: 0 };
    try {
        const result = await run(trace);
        trace.status = 'Saved';
        return result;
    } catch (error) {
        const message = error?.message ?? '';
        trace.status = /cancelled|aborted/i.test(message) ? 'Cancelled' : 'Failed';
        trace.problem = sceneProblem(message) ?? problems.find(([pattern]) => pattern.test(message))?.[1];
        trace.http = Number(/\bHTTP (\d{3})\b/.exec(message)?.[1]);
        throw error;
    } finally {
        trace.durationMs = Date.now() - trace.start;
        try { sceneHistory(trace.handle, snapshot)?.add(trace); } catch { /* Diagnostics must never fail an illustration. */ }
    }
}
