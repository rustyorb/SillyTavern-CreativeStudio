// A bounded, immutable view of the live conversation; never select a character by name alone.
import { hashString } from './bytes.js';
import { linkedStAvatar } from './project.js';

const bounded = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Math.trunc(Number(value)))) : fallback;
const textOf = message => String(message.mes ?? '')
    .replace(/<(think|thinking|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(think|thinking)\b[^>]*>[\s\S]*$/gi, '')
    .replace(/<[^>]*>/g, '').trim();
const visible = message => !message.is_system && !message.is_hidden && !message.extra?.isHidden;

function liveIdentity(ctx) {
    if (ctx.groupId != null && ctx.groupId !== '') throw new Error('Scene illustration currently supports one-character chats, not group chats.');
    if (ctx.characterId == null || !ctx.characters?.[ctx.characterId]?.avatar) throw new Error('Open a chat with a character first.');
    const avatar = ctx.characters[ctx.characterId].avatar;
    const chatId = ctx.getCurrentChatId?.();
    if (chatId == null || chatId === '') throw new Error('Open a saved chat before illustrating its scene.');
    return { avatar, chatId: String(chatId) };
}

function turn(message) {
    if (!message || !visible(message)) return null;
    const text = textOf(message);
    return text ? { role: message.is_user ? 'user' : 'assistant', name: String(message.name ?? '').slice(0, 120), text, swipe: message.swipe_id ?? 0 } : null;
}

// Only illustration requests need the full prefix; Pictures also calls captureScene during render.
export function sceneTurns(ctx) {
    return ctx.chat.map(turn).filter(Boolean);
}

async function digestTurns(turns) {
    try {
        const bytes = new TextEncoder().encode(JSON.stringify(turns));
        const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    } catch { return null; }
}

export async function sceneEvidence(turns, snapshot, saved) {
    const count = turns.length;
    const digest = await digestTurns(turns);
    const reused = !!digest && !!saved && saved.count <= count && saved.digest ===
        (saved.count === count ? digest : await digestTurns(turns.slice(0, saved.count)));
    return { count, digest, reused, messages: reused ? turns.slice(saved.count) : snapshot.messages };
}

export function sceneBatches(messages, limits) {
    const batches = [];
    let batch, remaining = 0;
    for (const [index, message] of messages.entries()) {
        for (let offset = 0; offset < message.text.length;) {
            let end = Math.min(message.text.length, offset + Math.min(limits.maxChars, 6000));
            if (end < message.text.length && /[\uD800-\uDBFF]/.test(message.text[end - 1])) end--;
            const text = message.text.slice(offset, end);
            if (!batch || offset || remaining < text.length || batch.length >= limits.messages) {
                batch = [];
                batches.push(batch);
                remaining = limits.maxChars;
            }
            batch.push({ ...message, turn: index, offset, text });
            remaining -= text.length;
            offset = end;
        }
    }
    return batches;
}

function dialogue(ctx, messages, maxChars) {
    const out = [];
    let remaining = maxChars;
    for (let i = (ctx.chat?.length ?? 0) - 1; i >= 0 && out.length < messages && remaining > 0; i--) {
        const message = turn(ctx.chat[i]);
        if (!message) continue;
        message.text = message.text.slice(-Math.min(remaining, 6000));
        out.push(message);
        remaining -= message.text.length;
    }
    return out.reverse();
}

const sceneAvatar = character => linkedStAvatar(character) ?? character.portraitSource?.avatar;

export function captureScene(ctx, character, { messages = 12, maxChars = 18000 } = {}) {
    const identity = liveIdentity(ctx);
    const linkedAvatar = sceneAvatar(character);
    if (!linkedAvatar) throw new Error('Link a SillyTavern character in Export & use before illustrating this chat.');
    if (linkedAvatar !== identity.avatar) throw new Error('Open a chat with the same character as this Pictures workspace; a different character is active.');
    const limits = { messages: bounded(messages, 12, 1, 40), maxChars: bounded(maxChars, 18000, 1000, 30000) };
    const selected = dialogue(ctx, limits.messages, limits.maxChars);
    if (!selected.length) throw new Error('The current chat has no visible text messages to illustrate.');
    return { ...identity, characterId: character.id, messages: selected, limits, fingerprint: hashString(JSON.stringify(selected)) };
}

export function assertSceneCurrent(ctx, snapshot, character) {
    if (character && sceneAvatar(character) !== snapshot.avatar) {
        throw new Error('The character link changed. Start scene illustration again.');
    }
    let current;
    try { current = liveIdentity(ctx); } catch { throw new Error('The active chat changed. Start scene illustration again.'); }
    if (current.avatar !== snapshot.avatar || current.chatId !== snapshot.chatId
        || hashString(JSON.stringify(dialogue(ctx, snapshot.limits.messages, snapshot.limits.maxChars))) !== snapshot.fingerprint) {
        throw new Error('The active chat changed while illustrating. Start again for the current scene.');
    }
}
