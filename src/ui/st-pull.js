import { html, useState, useMemo, Icon, Badge, Empty, Modal, cx } from './kit.js';
import { listStCharacters } from '../st/live.js';
import { characterFromSt, pullStCharacter } from '../st/st-pull.js';
import { setStAvatar } from '../core/project.js';

const MAX_SHOWN = 150;

/** Ask the studio shell to open the picker (from an area, the generator or the command palette). */
export function openPullPicker() {
    globalThis.dispatchEvent(new CustomEvent('cs-pull-open'));
}

/** One line for a toast: what came along with the character. */
export function pulledSummary(r) {
    const name = r.character.card.data.name;
    if (r.existing) return `${name} is already in this project; opened it.`;
    const extras = [r.lorebook && `lorebook “${r.lorebook}”`, r.sprites && `${r.sprites} expression sprite${r.sprites === 1 ? '' : 's'}`].filter(Boolean);
    return `Brought in ${name}${extras.length ? ` with ${extras.join(' and ')}` : ''}. ${r.notes.join(' ')}`.trim();
}

/** The character library of SillyTavern: the character of the current chat first, then by most recent chat. */
export function StCharacterPicker({ store, env, project, onClose, onDone, linkTo }) {
    const [q, setQ] = useState('');
    const [busy, setBusy] = useState(null); // { avatar, step }
    const list = useMemo(() => {
        let all = [];
        try { all = listStCharacters(); } catch { all = []; }
        return all.sort((a, b) => (b.current - a.current) || (b.lastChat - a.lastChat) || a.name.localeCompare(b.name));
    }, []);
    const needle = q.trim().toLowerCase();
    const matches = list.filter(c => c.avatar && (!needle || `${c.name} ${c.avatar} ${c.tags.join(' ')}`.toLowerCase().includes(needle)));
    const pick = async c => {
        if (busy) return;
        if (linkTo) {
            try {
                if (!listStCharacters().some(item => item.avatar === c.avatar)) throw new Error('That card is no longer available. Reopen the picker.');
                store.update(p => setStAvatar(p, project.id, linkTo, c.avatar), 'link ST character', { merge: false });
                onClose();
                env.toast(`Linked to ${c.avatar}`, 'ok');
            } catch (e) { env.toast(e.message, 'error'); }
            return;
        }
        setBusy({ avatar: c.avatar, step: 'Starting…' });
        try {
            onDone(await pullStCharacter(store, env, c.avatar, { onStep: step => setBusy({ avatar: c.avatar, step }) }));
        } catch (e) {
            env.toast(`Could not bring in ${c.name}: ${e.message}`, 'error', 8000);
            setBusy(null);
        }
    };
    return html`<${Modal} title=${linkTo ? 'Link SillyTavern character' : 'Bring in a character from SillyTavern'} onClose=${onClose}>
        <div class="cs-muted cs-small">${linkTo
            ? `Choose the card for future updates and chat illustrations for ${linkTo.card.data.name}. Your draft and pictures stay as they are. No card is changed.`
            : 'Its lorebook and expression sprites come along. The studio works on a copy: SillyTavern changes only when you apply it, and its current version is kept as a backup.'}</div>
        <input class="text_pole" placeholder="Search by name, filename or tag…" value=${q}
            onInput=${e => setQ(e.currentTarget.value)} aria-label="Search characters" />
        ${matches.length ? html`<ul class="cs-pull-list">${matches.slice(0, MAX_SHOWN).map(c => {
            const inProject = characterFromSt(project, c.avatar);
            const taken = linkTo && inProject;
            const working = busy?.avatar === c.avatar;
            const sub = working ? busy.step : [c.world && `lorebook: ${c.world}`, c.tags.slice(0, 3).join(', ')].filter(Boolean).join(' · ');
            return html`<li key=${c.avatar}>
                <button type="button" class=${cx('cs-pull-item', working && 'is-busy')} onClick=${() => pick(c)} disabled=${!!taken || (!!busy && !working)}
                    title=${taken ? `Linked to ${inProject.card.data.name}` : linkTo ? `Link to ${c.avatar}` : inProject ? `Open ${c.name} (already in this project)` : `Bring in ${c.name}`}>
                    <img src=${`/thumbnail?type=avatar&file=${encodeURIComponent(c.avatar)}`} alt="" width="40" height="40" loading="lazy" />
                    <span class="cs-pull-text"><strong>${c.name}</strong>${linkTo ? html`<small>${c.avatar}</small>` : sub && html`<span class="cs-muted cs-small">${sub}</span>`}</span>
                    ${working ? html`<span class="cs-spin"><${Icon} name="spinner" /></span>`
                        : taken ? html`<${Badge}>${inProject.id === linkTo.id ? 'current link' : 'already linked'}</${Badge}>`
                        : inProject ? html`<${Badge} kind="ok">in project</${Badge}>`
                        : c.current ? html`<${Badge} kind="accent">current chat</${Badge}>` : c.fav ? html`<${Icon} name="star" />` : ''}
                </button>
            </li>`;
        })}</ul>
        ${matches.length > MAX_SHOWN && html`<div class="cs-muted cs-small">${matches.length - MAX_SHOWN} more: search to narrow the list.</div>`}`
        : html`<${Empty} icon="user" title=${list.length ? 'No character matches' : 'No characters in SillyTavern yet'} />`}
    </${Modal}>`;
}
