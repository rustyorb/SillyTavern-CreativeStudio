import { html, render, useState } from '../../vendor/preact-htm.mjs';
import { Button } from './kit.js';
import { stContext } from '../st/env.js';
import { captureChatScene } from '../st/chat-scene-target.js';
import { sceneAccount, sceneCheckpoint } from '../st/scene-checkpoint.js';
import { sceneHistory } from '../st/scene-debug.js';
import { assertSceneCurrent, sceneEvidence, sceneTurns } from '../core/scene.js';

const toggle = value => value == null ? 'unknown' : value ? 'on' : 'off';
function callText(call) {
    const output = [call.replyChars == null ? 'No reply recorded' : `${call.replyChars} reply characters`];
    if (call.finish) output.push(`finish: ${call.finish}`);
    if (call.completionTokens != null) output.push(`${call.completionTokens} output tokens`);
    if (call.reasoningTokens != null) output.push(`${call.reasoningTokens} reasoning tokens`);
    if (call.reasoningReturned != null) output.push(`Reasoning text returned: ${call.reasoningReturned ? 'yes' : 'no'}`);
    return [
        [call.schema, call.provider, call.model, call.route].filter(Boolean).join(' · '),
        `Chat reasoning: ${toggle(call.chatReasoning)} · Requested reasoning: ${call.includeReasoning == null ? 'default' : toggle(call.includeReasoning)} · Limit: ${call.maxTokens} tokens`,
        output.join(' · '),
    ].join('\n');
}

function DebugBody({ history, facts, note, name }) {
    const [entries, setEntries] = useState(history?.entries ?? []);
    const [notice, setNotice] = useState('');
    const [manual, setManual] = useState('');
    const clear = () => {
        try { history.clear(); setEntries([]); setManual(''); setNotice('Request history cleared. Scene facts are unchanged.'); }
        catch { setNotice('Your browser did not allow clearing history.'); }
    };
    const copy = async () => {
        const report = JSON.stringify({ requests: entries }, null, 2);
        try { await navigator.clipboard.writeText(report); setNotice('Request report copied.'); }
        catch { setManual(report); setNotice('Select and copy the report below.'); }
    };
    return html`<section>
        <h3>Current scene · ${name}</h3>
        <p>${note}</p>
        ${facts.length > 0 && html`<dl>${facts.map(([field, fact]) => html`<div key=${field}>
            <dt>${field.replace(/[A-Z]/g, c => ' ' + c.toLowerCase())}</dt>
            <dd>${fact.value}${fact.confidence === 'tentative' && html` <em>(tentative)</em>`}</dd>
        </div>`)}</dl>`}
    </section>
    <section>
        <h3>Recent requests</h3>
        <p>${!history ? 'Request history is unavailable in this browser.' : !entries.length ? 'No requests recorded for this chat in this tab.' : 'Up to five attempts in this tab. The report excludes scene facts, prompts and replies.'}</p>
        ${entries.length > 0 && html`<div class="cs-debug-actions">
            <${Button} label="Copy report" icon="copy" onClick=${copy} />
            <${Button} label="Clear history" onClick=${clear} />
        </div>`}
        <div role="status">${notice}</div>
        ${manual && html`<textarea readonly aria-label="Request report" rows="6" value=${manual} onFocus=${e => e.target.select()} />`}
        ${entries.map((entry, i) => html`<details key=${entry.start} open=${i === 0}>
            <summary><strong>${entry.status}</strong> · ${entry.stage} · ${new Date(entry.start).toLocaleTimeString()}</summary>
            ${entry.problem && html`<strong>${entry.problem}</strong>`}${entry.http && ` (HTTP ${entry.http})`}
            <p>${entry.source} · ${(entry.durationMs / 1000).toFixed(1)} s${entry.imageModel && ` · ${entry.imageModel}`}</p>
            ${entry.callCount > entry.calls.length && html`<p>Showing the last ${entry.calls.length} of ${entry.callCount} text calls.</p>`}
            ${entry.calls.map(call => html`<div class="cs-debug-call">${callText(call)}</div>`)}
        </details>`)}
    </section>`;
}

export async function openSceneDebug() {
    if (document.getElementById('cs-scene-debug')) return;
    const ctx = stContext();
    const dialog = document.createElement('dialog');
    dialog.id = 'cs-scene-debug';
    dialog.setAttribute('aria-labelledby', 'cs-debug-title');
    const close = () => dialog.close();
    const changed = ctx.eventTypes?.CHAT_CHANGED;
    if (changed) ctx.eventSource?.on(changed, close);
    dialog.addEventListener('close', () => {
        if (changed) ctx.eventSource?.removeListener(changed, close);
        render(null, dialog);
        dialog.remove();
        document.getElementById('options_button')?.focus();
    }, { once: true });
    const show = body => render(html`<div class="cs-modal-head"><h2 id="cs-debug-title">Scene debug</h2>
        <${Button} label="Close" onClick=${close} /></div><div class="cs-debug-content">${body}</div>`, dialog);
    document.body.append(dialog);
    show('Checking saved scene…');
    dialog.showModal();
    try {
        const snapshot = captureChatScene(ctx);
        const handle = await sceneAccount(ctx);
        const checkpoint = sceneCheckpoint(handle, snapshot);
        const saved = checkpoint?.saved;
        const evidence = await sceneEvidence(sceneTurns(ctx), snapshot, saved);
        if (!dialog.open) return;
        assertSceneCurrent(stContext(), snapshot);
        const facts = evidence.reused ? Object.entries(saved.state) : [];
        const note = !checkpoint || !evidence.digest ? 'Saved scene unavailable. Check your account and browser storage.'
            : !saved ? 'No saved scene yet. Illustrate this chat to establish scene facts.'
            : !evidence.reused ? 'Earlier messages changed. Previous facts are hidden until the next illustration.'
            : evidence.messages.length ? `Last known facts · ${evidence.messages.length} new ${evidence.messages.length === 1 ? 'message' : 'messages'} not yet analyzed.`
            : `Up to date through ${saved.count} visible ${saved.count === 1 ? 'message' : 'messages'}.${facts.length ? '' : ' No physical facts established.'}`;
        show(html`<${DebugBody} history=${sceneHistory(handle, snapshot)} name=${ctx.characters[ctx.characterId].name} facts=${facts} note=${note} />`);
    } catch (error) {
        if (dialog.open) show(error.message);
    }
}
