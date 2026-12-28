import { stableStringify } from './bytes.js';
import { openingEntries } from './opening-illustrations.js';
import { adjustmentChat, findArtifact, logHistory, newLorebookArtifact, upsertArtifact, withAdjustment } from './project.js';
import { newEntry } from './lorebook.js';

const writingFields = ['description', 'personality', 'scenario', 'first_mes', 'mes_example'];
const same = (a, b) => stableStringify(a) === stableStringify(b);
const lore = target => /^(entry|newEntry):/.test(target);
const addition = target => /^new(Entry|Greeting):/.test(target);
const numberOf = target => Number(target.split(':')[1]);
const writing = ({ comment, key, content }) => ({ comment, key, content });

function unique(list, id, label) {
    const matches = list.filter(item => item.id === id);
    if (matches.length !== 1) throw new Error(`${label} is missing or ambiguous.`);
    return matches[0];
}

export function captureAdjustment(p, id, request, choice = '', regenerate = false) {
    const ch = unique(p.characters, id, 'Character');
    const chat = adjustmentChat(p, id);
    const previous = regenerate ? null : chat?.preview;
    const turns = chat?.turns ?? [];
    const conversation = turns.slice(turns.findLastIndex(t => t.role === 'decision') + 1).slice(-12);
    const books = (ch.links?.lorebooks ?? []).map(bookId => {
        const book = unique(p.lorebooks, bookId, 'Linked lorebook');
        const shared = p.characters.some(c => c.id !== id && c.links?.lorebooks?.includes(bookId));
        return { id: bookId, name: book.name, shared, entries: structuredClone(book.data.entries) };
    });
    if (ch.card.data.character_book && /\bembedded\b/i.test(request)) {
        throw new Error('Use “Edit as project lorebook” in World first. The embedded book is unchanged.');
    }
    // A passing mention (or a book named “A”) is not a destination choice.
    const direction = request.trim().toLowerCase().replace(/[.!?]+$/, '');
    const named = books.filter(b => {
        const name = b.name?.trim().toLowerCase();
        return name && (direction === name || direction.endsWith(` to ${name}`) || direction.endsWith(` into ${name}`)
            || direction === `use ${name}` || direction.includes(`"${name}"`) || direction.includes(`“${name}”`));
    });
    const selected = choice || previous?.destination?.id;
    const book = selected ? unique(books, selected, 'The linked lorebook')
        : books.length === 1 ? books[0] : named.length === 1 ? named[0] : null;
    const data = ch.card.data;
    const fields = Object.fromEntries(writingFields.map(k => [k, data[k] ?? '']));
    const greetings = [...(data.alternate_greetings ?? [])];
    const art = Object.fromEntries(Object.entries(openingEntries(ch.card)).map(([k, v]) => [k, v.id]));
    return { projectId: p.id, characterId: id, name: data.name, request, chat, conversation, previous,
        fields, greetings, art, books, book, bookNames: p.lorebooks.map(b => b.name) };
}

function baseline(source, target) {
    if (addition(target)) return { before: null, ...(!lore(target) && { position: source.greetings.length }) };
    const index = numberOf(target);
    if (lore(target)) {
        const entry = source.book?.entries[index];
        if (!entry || entry.uid !== index || Object.values(source.book.entries).filter(e => e.uid === index).length !== 1) {
            throw new Error(`Missing or ambiguous entry ${index}.`);
        }
        return { before: writing(entry), entry };
    }
    if (target.startsWith('alt:')) {
        if (typeof source.greetings[index] !== 'string') throw new Error(`Missing greeting ${index + 1}.`);
        return { before: source.greetings[index], art: source.art[target] ?? null };
    }
    if (!writingFields.includes(target)) throw new Error(`Unsupported field: ${target}.`);
    return { before: source.fields[target], ...(target === 'first_mes' && { art: source.art.first ?? null }) };
}

function destinationFor(source, newBook) {
    if (source.books.length) {
        if (newBook) throw new Error('Choose a linked lorebook instead of creating another.');
        if (!source.book) throw new Error('Which linked lorebook should receive the entry? Choose one and send again.');
        const { id, name, shared } = source.book;
        return { id, name, shared };
    }
    const name = newBook ?? source.previous?.destination?.name;
    if (!name?.trim()) throw new Error('The new lorebook needs a name.');
    if (source.bookNames.includes(name)) throw new Error('That lorebook name already exists. Choose a new name.');
    return { name, create: true };
}

const nonempty = s => typeof s === 'string' && !!s.trim();
const only = (obj, keys) => obj && typeof obj === 'object' && !Array.isArray(obj) && Object.keys(obj).every(k => keys.includes(k));

function checkResponse({ mode, edits, reply, newBook, ...extra }) {
    if (Object.keys(extra).length || !nonempty(reply) || !Array.isArray(edits) || !['discuss', 'edit', 'move'].includes(mode)
        || (mode === 'discuss') !== (edits.length === 0)) throw new Error('Invalid adjustment response.');
    const seen = new Set();
    for (const edit of edits) {
        const target = edit?.target;
        if (!nonempty(target) || seen.has(target) || (!writingFields.includes(target)
            && (!/^(alt|entry|newGreeting|newEntry):(0|[1-9]\d*)$/.test(target) || !Number.isSafeInteger(numberOf(target))))) {
            throw new Error(`Unknown or repeated adjustment target: ${target}.`);
        }
        seen.add(target);
        if (lore(target)) {
            if (!only(edit, ['target', 'comment', 'content', 'key']) || typeof edit.comment !== 'string'
                || !nonempty(edit.content) || !Array.isArray(edit.key) || !edit.key.every(nonempty)
                || (addition(target) && (!nonempty(edit.comment) || !edit.key.length))) throw new Error('Invalid lore entry or trigger keys.');
        } else if (!only(edit, ['target', 'text']) || typeof edit.text !== 'string' || (addition(target) && !nonempty(edit.text))) {
            throw new Error(`Invalid text for ${target}.`);
        }
    }
    if (newBook !== undefined && (!nonempty(newBook) || !edits.some(e => e.target.startsWith('newEntry:')))) {
        throw new Error('A new lorebook needs a name and entries.');
    }
}

export function reviseAdjustment(source, response) {
    checkResponse(response);
    const { projectId, characterId, request, previous } = source;
    if (response.mode === 'discuss') return previous ?? null;
    const pending = new Map(previous?.changes.map(c => [c.target, c]));
    for (const edit of response.edits) {
        const { target } = edit;
        const original = pending.get(target) ?? baseline(source, target);
        const after = lore(target) ? writing(edit) : edit.text;
        if (same(original.before, after)) pending.delete(target);
        else pending.set(target, { ...original, target, after });
    }
    const changes = [...pending.values()];
    const moveRequest = /\b(move|transfer|relocate|extract|shift)\b[\s\S]*\b(lore(book)?|book|world info|entry)\b/i;
    const lastRequest = source.conversation.findLast(t => t.role === 'user')?.text;
    const moving = previous?.mode === 'move' || response.mode === 'move' || moveRequest.test(request)
        || (!previous && source.book && source.books.length > 1 && moveRequest.test(lastRequest));
    const entries = changes.filter(c => lore(c.target));
    if (moving && (!entries.length || !changes.some(c => !lore(c.target) && !addition(c.target) && c.before)
        || !entries.some(c => c.after.content !== c.before?.content && c.after.key.length))) {
        throw new Error('A move needs both the card revision and the destination text with trigger keys.');
    }
    const destination = entries.length ? destinationFor(source, response.newBook) : null;
    if (previous?.destination && destination && !same(previous.destination, destination)) {
        throw new Error('The destination changed. Regenerate against current content.');
    }
    return changes.length ? { projectId, characterId, request, mode: moving ? 'move' : 'edit', changes, destination } : null;
}

// Rebuild from current targets, never treat a restored preview as a trusted patch.
export function validateAdjustment(p, id, draft) {
    if (!draft || adjustmentChat(p, id)?.preview !== draft) throw new Error('This preview is no longer current.');
    const source = captureAdjustment(p, id, draft.request, draft.destination?.id, true);
    const edits = draft.changes.map(({ target, after }) => lore(target) ? { ...after, target } : { target, text: after });
    const rebuilt = reviseAdjustment(source, {
        mode: draft.mode, edits, reply: 'Review', newBook: draft.destination?.create ? draft.destination.name : undefined,
    });
    if (!same(rebuilt?.destination, draft.destination)) throw new Error('The lorebook destination or its sharing changed.');
    for (const [i, change] of draft.changes.entries()) {
        if (!same(change, rebuilt?.changes[i])) throw new Error(`The target ${change.target} changed since generation.`);
    }
    if (!same(rebuilt, draft)) throw new Error('The saved preview is invalid.');
}

export function applyAdjustment(p, id, draft) {
    validateAdjustment(p, id, draft);
    const { destination, changes } = draft;
    const ch = structuredClone(findArtifact(p, 'characters', id));
    const data = ch.card.data;
    let book;
    if (destination?.create) {
        book = newLorebookArtifact(destination.name);
        ch.links = { ...ch.links, lorebooks: [...(ch.links?.lorebooks ?? []), book.id] };
    } else if (destination) {
        book = structuredClone(findArtifact(p, 'lorebooks', destination.id));
    }
    for (const { target, after } of changes) {
        if (lore(target)) {
            const entry = addition(target) ? newEntry(book.data, after) : { ...book.data.entries[numberOf(target)], ...after };
            book.data.entries[entry.uid] = entry;
        } else if (target.startsWith('alt:')) {
            data.alternate_greetings[numberOf(target)] = after;
        } else if (addition(target)) {
            (data.alternate_greetings ??= []).push(after);
        } else {
            data[target] = after;
        }
    }
    // Slot IDs are authoritative here; whole-card reconciliation can reassign art between identical greetings.
    const next = { ...p, characters: p.characters.map(c => c.id === id ? ch : c) };
    const result = book ? upsertArtifact(next, 'lorebooks', book) : next;
    const summary = `Adjusted ${data.name}${book ? ` and ${book.name}` : ''}: ${changes.map(c => c.target).join(', ')}`;
    return logHistory(withAdjustment(result, id, [{ role: 'decision', text: 'Applied changes' }], null), {
        action: 'edit', actor: 'ai', target: { type: 'characters', id }, summary,
    });
}
