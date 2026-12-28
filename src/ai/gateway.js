// AI gateway: one entry point for every structured creation task.
//
// Routes (verified against SillyTavern 1.19.0 source, see docs/COMPATIBILITY.md):
//  1. Creation profile → ConnectionManagerRequestService.sendRequest(profileId, messages, maxTokens, {extractData:false}, override)
//     Uses the profile's API/model/preset without switching the user's active connection. Cancellable.
//     Chat Completion: json_schema is passed (native enforcement where the source supports it).
//     Text Completion: no ST-level schema support; we rely on prompted JSON (+ optional backend hints).
//  2. Main Chat Completion with images or a reasoning override → ChatCompletionService.
//  3. Main API text → generateRaw({prompt: messages, jsonSchema (CC only, returnInvalid:true), responseLength}).
//     Not cancellable in ST; a cancelled call is detached and its result discarded.
// We always request raw text and parse it ourselves because ST replaces unparsable JSON with "{}".

import { extractJson } from './json.js';
import { validate, coerce, schemaToPrompt } from './schema.js';
import { hashString } from '../core/bytes.js';

export class AiError extends Error {
    constructor(message, { raw = '', meta = {}, cause, timeout = false } = {}) {
        super(message, { cause });
        this.raw = raw;
        this.meta = meta;
        this.timeout = timeout;
    }
}

/** Default time limit for one model call. Providers occasionally accept a request and never answer. */
export const DEFAULT_TIMEOUT_MS = 240000;

/** The limit grows with the answer length so slow local models (about 10 tokens/s) can finish long answers. */
export function timeoutFor(maxTokens = 2048) {
    return Math.max(DEFAULT_TIMEOUT_MS, Math.round(maxTokens * 100));
}

/** Describe the route that would be used, for the UI. */
export function describeRoute(ctx, profileId) {
    if (profileId) {
        const profile = safeGetProfile(ctx, profileId);
        if (!profile) return { ok: false, label: 'Creation profile not found', mode: 'profile' };
        const api = profile.api ?? '';
        const cc = isChatCompletionProfile(ctx, profile);
        return {
            ok: true,
            mode: 'profile',
            label: `${profile.name} (${cc ? 'Chat Completion' : 'Text Completion'}${profile.model ? ` · ${profile.model}` : ''})`,
            api,
            model: profile.model ?? '',
            preset: profile.preset ?? '',
            schemaEnforced: cc,
            profileName: profile.name,
        };
    }
    const cc = ctx.mainApi === 'openai';
    let model = '';
    try { model = cc ? ctx.getChatCompletionModel?.() ?? '' : ctx.onlineStatus ?? ''; } catch { /* ignore */ }
    return {
        ok: ctx.onlineStatus !== 'no_connection',
        mode: 'main',
        label: `Main connection (${cc ? 'Chat Completion' : ctx.mainApi || 'none'}${model ? ` · ${model}` : ''})`,
        api: ctx.mainApi,
        model,
        preset: '',
        schemaEnforced: cc,
    };
}

function safeGetProfile(ctx, id) {
    try {
        return ctx.ConnectionManagerRequestService?.getProfile?.(id) ?? ctx.extensionSettings?.connectionManager?.profiles?.find(p => p.id === id) ?? null;
    } catch {
        return ctx.extensionSettings?.connectionManager?.profiles?.find(p => p.id === id) ?? null;
    }
}

/** Request-local comparison only: changing a destination must not redirect a portrait. */
export function visionDestination(ctx, profileId) {
    if (profileId) return JSON.stringify([profileId, safeGetProfile(ctx, profileId)]);
    const s = ctx.chatCompletionSettings ?? {};
    return JSON.stringify([ctx.mainApi, s.chat_completion_source, describeRoute(ctx).model, s.reverse_proxy, s.custom_url,
        s.azure_base_url, s.azure_deployment_name, s.vertexai_region, s.zai_endpoint, s.siliconflow_endpoint, s.minimax_endpoint, s.pollinations_endpoint]);
}

function isChatCompletionProfile(ctx, profile) {
    const map = ctx.CONNECT_API_MAP?.[profile.api];
    if (map) return map.selected === 'openai';
    return profile.mode === 'cc';
}

/** List connection profiles usable for creation (never exposes secrets; we only read names/ids). */
export function listProfiles(ctx) {
    const profiles = ctx.extensionSettings?.connectionManager?.profiles ?? [];
    return profiles.map(p => ({ id: p.id, name: p.name, api: p.api, model: p.model ?? '', mode: p.mode, preset: p.preset ?? '' }));
}

function buildMessages({ system, user, schema, schemaName, examples, images = [] }) {
    const jsonRules = schema
        ? `\n\nRespond with ONE JSON value only — no prose before or after, no code fences. It must match this JSON Schema (named "${schemaName}"):\n${schemaToPrompt(schema)}${examples ? `\n\nExample of the expected shape:\n${JSON.stringify(examples)}` : ''}`
        : '';
    return [
        { role: 'system', content: `${system}${jsonRules}` },
        { role: 'user', content: images.length ? [{ type: 'text', text: user }, ...images.map(url => ({ type: 'image_url', image_url: { url } }))] : user },
    ];
}

function textFromRaw(ctx, raw, api) {
    if (raw == null) return '';
    if (typeof raw === 'string') return raw;
    // Claude forced tool call
    const tool = Array.isArray(raw.content) ? raw.content.find(x => x?.type === 'tool_use') : null;
    if (tool?.input) return JSON.stringify(tool.input);
    try {
        const t = ctx.extractMessageFromData?.(raw, api);
        if (typeof t === 'string' && t) return t;
    } catch { /* fall through */ }
    return raw.choices?.[0]?.message?.content ?? raw.choices?.[0]?.text ?? raw.content ?? raw.results?.[0]?.text ?? JSON.stringify(raw);
}

/**
 * Send an already-assembled message list (roleplay playtests). Returns the model text.
 * Chat Completion routes receive the messages as-is; Text Completion profiles format them with the profile's instruct template.
 */
export async function runChat(ctx, { messages, profileId = '', maxTokens = 400, signal }) {
    const route = describeRoute(ctx, profileId);
    if (!route.ok && route.mode === 'profile') throw new AiError(route.label, { meta: route });
    const started = Date.now();
    let text;
    if (route.mode === 'profile') {
        try {
            const raw = await ctx.ConnectionManagerRequestService.sendRequest(profileId, messages, maxTokens, { stream: false, signal, extractData: false });
            text = textFromRaw(ctx, raw, route.schemaEnforced ? 'openai' : 'textgenerationwebui');
        } catch (e) {
            throw new AiError(signal?.aborted ? 'Cancelled' : `Request failed: ${e?.cause?.message ?? e?.message}`, { meta: route, cause: e });
        }
    } else {
        const gen = ctx.generateRaw({ prompt: messages, responseLength: maxTokens });
        const abort = new Promise((_, rej) => signal?.addEventListener('abort', () => rej(new AiError('Cancelled', { meta: route })), { once: true }));
        text = String(await Promise.race([gen, abort]));
    }
    const clean = String(text ?? '').replace(/<(think|thinking)>[\s\S]*?<\/\1>\s*/gi, '').replace(/^<(think|thinking)>[\s\S]*$/i, '').trim();
    if (!clean) {
        throw new AiError('The model returned no reply text. Reasoning models can spend the whole response budget thinking: raise “Max reply tokens” or turn reasoning off for this connection.', { raw: String(text ?? ''), meta: route });
    }
    return { text: clean, meta: { ...route, durationMs: Date.now() - started } };
}

/**
 * Run one structured task.
 * @param {object} ctx SillyTavern context
 * @param {object} req
 * @param {string} req.system
 * @param {string} req.user
 * @param {object} [req.schema] JSON schema for the result
 * @param {string} [req.schemaName]
 * @param {string} [req.profileId] creation profile id ('' = main connection)
 * @param {number} [req.maxTokens]
 * @param {AbortSignal} [req.signal]
 * @param {(s: string) => void} [req.onStatus]
 * @param {boolean} [req.repair] one repair round-trip when output is invalid
 * @param {boolean} [req.disableReasoning] request no reasoning for this Chat Completion only
 * @param {number} [req.timeoutMs] give up on a single call after this long (0 = never)
 * @param {string[]} [req.images] image data URLs sent with the user message (Chat Completion only)
 * @returns {Promise<{ value: any, raw: string, meta: object }>}
 */
export async function runStructured(ctx, req) {
    const { schema, schemaName = 'result', profileId = '', maxTokens = 2048, signal, onStatus = () => {}, repair = true } = req;
    const timeoutMs = req.timeoutMs ?? timeoutFor(maxTokens);
    const route = describeRoute(ctx, profileId);
    const vision = !!req.images?.length;
    const chat = ctx.ChatCompletionService;
    // Profiles can enable reasoning independently of the active preset. Never toggle shared settings.
    const disableReasoning = req.disableReasoning && route.schemaEnforced && (route.mode === 'profile' || ctx.chatCompletionSettings?.show_thoughts);
    const source = !profileId && ctx.chatCompletionSettings?.chat_completion_source;
    const selectedProfile = vision && profileId ? visionDestination(ctx, profileId) : null;
    if (vision) {
        const setup = problem => new AiError(`${problem}. Choose a vision-capable Chat Completion connection or profile in “Creation model”.`, { meta: route });
        if (profileId && !route.ok) throw setup(route.label);
        if (!route.schemaEnforced) throw setup('Text Completion cannot send pictures');
        if (profileId && typeof ctx.ConnectionManagerRequestService?.sendRequest !== 'function') throw setup('Connection Manager is unavailable');
        if (!profileId && (!source?.trim() || !route.model?.trim())) throw setup('The main Chat Completion source or model is missing');
        if (!profileId && (typeof chat?.presetToGeneratePayload !== 'function' || typeof chat.sendRequest !== 'function')) {
            throw setup('This SillyTavern version cannot send pictures over the main connection');
        }
    }
    if (!route.ok && route.mode === 'profile') throw new AiError(route.label, { meta: route });
    const messages = buildMessages(req);
    const promptHash = hashString(JSON.stringify(messages));
    const started = Date.now();
    const meta = { ...route, promptHash, attempts: 0, repaired: [], startedAt: new Date(started).toISOString() };

    /** Reject after timeoutMs; onTimeout lets the caller abort the underlying request where it can. */
    const limited = (promise, onTimeout) => {
        if (!timeoutMs) return promise;
        let timer;
        const expired = new Promise((_, rej) => {
            timer = setTimeout(() => {
                onTimeout?.();
                rej(new AiError(`No answer after ${Math.round(timeoutMs / 1000)} s: the model or provider seems stuck. Try again, or choose a faster model.`, { meta, timeout: true }));
            }, timeoutMs);
        });
        return Promise.race([promise, expired]).finally(() => clearTimeout(timer));
    };

    // Keep the original connector and model if the user switches connections before a repair.
    let payload;
    const sendMainChat = async (msgs, override, signal, call) => {
        payload ??= await chat.presetToGeneratePayload({}, {}, { model: route.model, messages: msgs, stream: false, ...override });
        signal.throwIfAborted();
        if (payload?.chat_completion_source !== source || payload.model !== route.model) {
            throw new AiError('Chat Completion destination changed. Check “Creation model” and try again.', { meta });
        }
        const limit = 'max_completion_tokens' in payload ? 'max_completion_tokens' : 'max_tokens';
        if (call) call.includeReasoning = payload.include_reasoning;
        return chat.sendRequest({ ...payload, messages: msgs, [limit]: maxTokens }, false, signal);
    };

    const callOnce = async msgs => {
        req.check?.();
        meta.attempts++;
        if (signal?.aborted) throw new AiError('Cancelled', { meta });
        const trace = req.trace;
        const call = trace && {
            schema: schemaName, route: profileId ? 'profile' : vision || disableReasoning ? 'ChatCompletionService' : 'generateRaw',
            provider: profileId || !route.schemaEnforced ? route.api : source, model: route.model, maxTokens,
            chatReasoning: ctx.chatCompletionSettings?.show_thoughts,
            includeReasoning: profileId && disableReasoning ? false : undefined,
        };
        if (trace) {
            trace.callCount++;
            trace.calls.push(call);
            if (trace.calls.length > 8) trace.calls.shift();
        }
        if (selectedProfile && visionDestination(ctx, profileId) !== selectedProfile) {
            throw new AiError('The selected profile changed. Check “Creation model” and try again.', { meta });
        }
        if (route.mode === 'profile' || vision || disableReasoning) {
            const override = {};
            if (disableReasoning) override.include_reasoning = false;
            if (schema && route.schemaEnforced) override.json_schema = { name: schemaName, value: schema, strict: false };
            const inner = new AbortController();
            const abort = () => inner.abort();
            const cancelled = new Promise((_, reject) => {
                inner.signal.addEventListener('abort', () => reject(new AiError('Cancelled', { meta })), { once: true });
            });
            signal?.addEventListener('abort', abort, { once: true });
            let raw;
            try {
                const request = profileId
                    ? ctx.ConnectionManagerRequestService.sendRequest(profileId, msgs, maxTokens, { stream: false, signal: inner.signal, extractData: false }, override)
                    : sendMainChat(msgs, override, inner.signal, call);
                raw = await limited(Promise.race([request, cancelled]), abort);
                if (vision && raw?.error) throw new Error();
            } catch (e) {
                if (e instanceof AiError) throw e;
                if (vision) throw new AiError(signal?.aborted ? 'Cancelled' : 'Picture request failed. Check that the selected model and provider support vision.', { meta });
                const cause = e?.cause?.message ?? e?.message;
                throw new AiError(signal?.aborted ? 'Cancelled' : `Request failed: ${cause}`, { meta, cause: e });
            } finally {
                signal?.removeEventListener('abort', abort);
            }
            const text = textFromRaw(ctx, raw, route.schemaEnforced ? 'openai' : 'textgenerationwebui');
            if (call) {
                call.finish = raw?.choices?.[0]?.finish_reason;
                const message = raw?.choices?.[0]?.message;
                if (message) call.reasoningReturned = !!(message.reasoning_content || message.reasoning);
                call.completionTokens = raw?.usage?.completion_tokens;
                call.reasoningTokens = raw?.usage?.completion_tokens_details?.reasoning_tokens;
                call.replyChars = text?.length;
            }
            return text;
        }
        // Main API route; not abortable inside ST, so race it against our signal and the time limit.
        const gen = ctx.generateRaw({
            prompt: msgs,
            responseLength: maxTokens,
            jsonSchema: schema && route.schemaEnforced ? { name: schemaName, value: schema, strict: false, returnInvalid: true } : null,
        });
        const abort = new Promise((_, rej) => signal?.addEventListener('abort', () => rej(new AiError('Cancelled (the request may still finish in the background)', { meta })), { once: true }));
        try {
            const text = String(await limited(Promise.race([gen, abort])));
            if (call) call.replyChars = text.length;
            return text;
        } catch (e) {
            if (e instanceof AiError) throw e;
            throw new AiError(`Request failed: ${e?.message ?? e}`, { meta, cause: e });
        }
    };

    onStatus(`Generating via ${route.label}…`);
    let raw = await callOnce(messages);
    if (!schema) {
        meta.durationMs = Date.now() - started;
        return { value: raw, raw, meta };
    }
    if (req.strict) {
        let value;
        try { value = JSON.parse(raw); }
        catch { throw new AiError('Expected one complete JSON response.', { raw, meta }); }
        const [error] = validate(schema, value);
        if (error) throw new AiError(`${error.path}: ${error.message}`, { raw, meta });
        meta.durationMs = Date.now() - started;
        return { value, raw, meta };
    }
    let parsed = extractJson(raw);
    // Never stringify a missing or malformed portrait field into a character name or description.
    const normalize = value => vision || req.uncoerced ? value : coerce(schema, value);
    let value = parsed.ok ? normalize(parsed.value) : undefined;
    let errors = parsed.ok ? validate(schema, value) : [{ path: '$', message: parsed.error }];
    if (parsed.ok) meta.repaired.push(...parsed.repaired);

    if (errors.length && repair && !signal?.aborted) {
        onStatus('Output did not match the expected structure; asking the model to fix it…');
        const fixMsgs = [
            ...messages,
            { role: 'assistant', content: String(raw).slice(0, 12000) },
            { role: 'user', content: `That response is not valid for the required JSON Schema. Problems:\n${errors.slice(0, 12).map(e => `- ${e.path}: ${e.message}`).join('\n')}\nReturn the corrected JSON only.` },
        ];
        let raw2 = null;
        try {
            raw2 = await callOnce(fixMsgs);
        } catch (e) {
            // A failed repair must not throw away a usable first answer (it may only break a soft rule).
            if (vision || signal?.aborted || value === undefined) throw e;
            meta.repairError = e?.message ?? String(e);
        }
        const p2 = raw2 === null ? { ok: false } : extractJson(raw2);
        if (p2.ok) {
            const v2 = normalize(p2.value);
            const e2 = validate(schema, v2);
            if (e2.length < errors.length || !e2.length || (vision && value === undefined)) {
                raw = raw2;
                value = v2;
                errors = e2;
                meta.repaired.push('model repair round-trip', ...p2.repaired);
            }
        }
    }
    meta.durationMs = Date.now() - started;
    meta.validationErrors = errors;
    if (value === undefined) {
        if (vision) throw new AiError('Could not read JSON from the picture request. Try a vision model that supports structured responses.', { meta });
        const onlyThinking = /^\s*<(think|thinking)>/i.test(String(raw)) && !String(raw).replace(/<(think|thinking)>[\s\S]*?(<\/\1>|$)/gi, '').trim();
        throw new AiError(onlyThinking
            ? 'The model used the whole response budget on reasoning and returned no JSON. Use a creation profile without reasoning, or a larger budget.'
            : `Could not read JSON from the model output (${errors[0]?.message ?? 'unknown error'})`, { raw, meta });
    }
    return { value, raw, meta };
}
