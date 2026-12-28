import { html, useState, useEffect, useMemo, useRef, Button, TextArea, Select } from './kit.js';
import { useAiTask, AiStatus } from './ai.js';
import { CARD_FIELDS } from '../ai/tasks.js';
import { adjustmentChat } from '../core/project.js';
import { captureAdjustment, reviseAdjustment, validateAdjustment } from '../core/character-adjustment.js';
import { recordAdjustment, approveAdjustment } from './adjustment-actions.js';

function Comparison({ change }) {
    const { target, before, after } = change;
    const [kind, index] = target.split(':');
    const title = CARD_FIELDS[target] ?? (kind === 'alt' ? `Alternate greeting ${Number(index) + 1}`
        : kind === 'newGreeting' ? 'New alternate greeting' : kind === 'entry' ? `Lore entry ${index}` : 'New lore entry');
    const value = v => typeof v === 'string' ? v || html`<em>Empty</em>` : html`<strong>${v.comment}</strong>
        <div>Trigger keys: ${v.key.join(', ')}</div><div>${v.content}</div>`;
    return html`<section class="cs-stack"><strong>${title}</strong>
        <div class="cs-adjust-pair">
            ${before !== null && html`<div><small>Before</small>${value(before)}</div>`}
            <div><small>${before === null ? 'Addition' : 'After'}</small>${value(after)}</div>
        </div></section>`;
}

export function AdjustmentChat({ store, project, ch, env, message, setMessage }) {
    const ai = useAiTask(store);
    const chat = adjustmentChat(project, ch.id);
    const draft = chat?.preview;
    const dest = draft?.destination;
    const books = project.lorebooks.filter(b => ch.links?.lorebooks?.includes(b.id));
    const [choice, setChoice] = useState('');
    const [error, setError] = useState('');
    const [save, setSave] = useState(env.saveState);
    useEffect(() => env.onSaveState(setSave), [env]);
    const log = useRef(null);
    const editor = useRef(null);
    useEffect(() => ai.cancel, [ai.cancel]);
    useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [chat]);
    const conflict = useMemo(() => {
        try { if (draft) validateAdjustment(project, ch.id, draft); }
        catch (e) { return e.message; }
        return '';
    }, [project, ch.id, draft]);
    const send = async (regenerate = false) => {
        setError('');
        try {
            const request = regenerate ? draft.request : message.trim();
            const selected = choice || (regenerate && books.find(b => b.id === dest?.id)?.id);
            const source = captureAdjustment(store.get(), ch.id, request, selected, regenerate);
            const result = await ai.run('character.adjust', { source, characterId:ch.id, voiceDirection:ch.voiceDirection });
            if (!result || !editor.current?.isConnected) return;
            const preview = reviseAdjustment(source, result.value) ?? (regenerate ? draft : null);
            const turns = [{ role: 'user', text: request }, { role: 'assistant', text: result.value.reply }];
            recordAdjustment(store, source, turns, preview);
            if (!regenerate) setMessage(current => current === message ? '' : current);
        } catch (e) { setError(e.message); }
    };
    const decide = apply => {
        setError('');
        try {
            if (ai.busy) ai.cancel();
            if (apply) approveAdjustment(store, ch.id, draft);
            else recordAdjustment(store, { projectId: project.id, characterId: ch.id, chat }, [{ role: 'decision', text: 'Discarded changes' }], null);
            setChoice('');
        } catch (e) { setError(e.message); }
    };
    return html`<div class="cs-adjust cs-stack" ref=${editor}>
        ${chat?.turns.length > 0 && html`<div role="log" aria-label="Editing conversation" tabindex="0" ref=${log} class="cs-stack">
            ${chat.turns.map(t => html`<div class=${`cs-turn-${t.role}`}>
                ${t.role !== 'decision' && html`<strong>${t.role === 'user' ? 'You' : 'Writing assistant'}</strong>`}
                <div>${t.text}</div></div>`)}
        </div>`}
        ${books.length > 1 && (!dest || conflict) && html`<${Select} label="Lorebook for edits" value=${choice} onChange=${setChoice}
            options=${[{ value: '', label: 'Choose when needed' }, ...books.map(b => ({ value: b.id, label: b.name }))]} />`}
        <${TextArea} label="Message" rows=${3} stats=${false} value=${message} onChange=${setMessage}
            placeholder="Move the shipwreck story into a lore entry, but keep her fear of deep water in Description." />
        <div class="cs-row"><${Button} label="Send" icon="paper-plane" kind="ai" disabled=${!message.trim() || ai.busy || !!conflict} onClick=${() => send()} />
            <${AiStatus} ai=${ai} /></div>
        ${error && html`<div role="alert" class="cs-err-text">${error}</div>`}
        ${save.status === 'error' && html`<div role="alert" class="cs-row">
            <span>${save.label}: ${save.detail}</span><${Button} label="Retry save" onClick=${env.saveNow} />
        </div>`}
        ${conflict && html`<div role="alert" class="cs-row">
            <span>${conflict} Regenerate from current content or discard this preview.</span>
            <${Button} label="Regenerate" disabled=${ai.busy} onClick=${() => send(true)} />
        </div>`}
        ${draft && !conflict && html`<section class="cs-adjust-review cs-stack" aria-label="Review changes">
            <h4>Review changes for ${ch.card.data.name}</h4>
            ${dest && html`<div>${dest.create ? 'Create and link lorebook' : 'Lorebook'}: <strong>${dest.name}</strong>
                ${dest.shared && html`<div class="cs-warn">Shared lorebook: changes also affect other characters.</div>`}</div>`}
            ${draft.changes.map(change => html`<${Comparison} key=${change.target} change=${change} />`)}
        </section>`}
        ${draft && html`<div class="cs-row">
            <${Button} kind="primary" icon="check" label="Apply changes" onClick=${() => decide(true)} disabled=${!!conflict} />
            <${Button} label="Discard" onClick=${() => decide(false)} />
        </div>`}
    </div>`;
}
