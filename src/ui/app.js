// Creative Studio workbench shell: project tree | focused editor | inspector (AI proposals, history, diagnostics).
import { render } from '../../vendor/preact-htm.mjs';
import { html, useState, useEffect, useCallback, useMemo, useRef, Button, Modal, Flyout, Icon, Badge, cx, pickFile } from './kit.js';
import { useStore } from './store.js';
import { getStudioRuntime, withDefaultCreationModel } from '../st/studio-runtime.js';
import { createProject, findArtifact, isUntouchedBlank } from '../core/project.js';
import { workingCharacter } from '../core/pictures.js';
import { Workspace, AREA_FOR_TYPE } from './workspace.js';
import { inventory } from '../core/creative-review.js';
import { Palette } from './palette.js';
import { isHandsFree } from './proposals.js';
import { AiSetup } from './providers-panel.js';
import { StCharacterPicker, pulledSummary, openPullPicker } from './st-pull.js';
import { pullStCharacter, characterFromSt } from '../st/st-pull.js';
import { AuthoringLibrary } from './authoring-library.js';
import { PromptSettings, ContentPill } from './prompt-settings.js';
import { CARD_FILES, beginOpen, importAnyFile, openCardImport, dragDecision } from './importer.js';
import { Guide } from './guide.js';
import { queueSceneShortcut } from './scene-shortcut.js';
import { assertSceneCurrent } from '../core/scene.js';


let store = null;
let studioEnv = null;
let pendingStCharacter = null;

/**
 * "Open in Creative Studio" from SillyTavern's character panel: the studio opens that character, in the project
 * that already holds it if there is one, otherwise in a fresh project named after it.
 */
export function openStCharacter(avatar, { sceneShortcut = null } = {}) {
    pendingStCharacter?.sceneShortcut?.fail(new Error('Another character was opened before scene illustration could start.'));
    pendingStCharacter = { avatar, sceneShortcut };
    globalThis.dispatchEvent(new CustomEvent('cs-open-st-character'));
}

const isEmptyProject = p => !['characters', 'lorebooks', 'presets', 'regexScripts', 'qrSets'].some(k => p[k]?.length);

/** Mount (or re-show) the studio into the given root element. */
export async function mountStudio(root, { route, onClose }) {
    if (!studioEnv || !store) {
        const runtime = await getStudioRuntime();
        ({ env: studioEnv, store } = runtime);
        if (runtime.restored?.length) setTimeout(() => studioEnv.toast(`Restored ${runtime.restored.join(', ')}: another SillyTavern tab had saved older settings over them.`, 'ok', 9000), 1200);
    }
    render(html`<${Studio} store=${store} env=${studioEnv} initialRoute=${route} onClose=${onClose} />`, root);
}

export function unmountStudio(root) {
    studioEnv?.flush?.();
    render(null, root);
}

export const AREAS = [
    { id: 'project', label: 'Home', icon: 'house', key: '1' },
    { id: 'characters', label: 'Characters', icon: 'user-pen', key: '2' },
    { id: 'lore', label: 'World', icon: 'book-atlas', key: '3' },
    { id: 'prompts', label: 'Writing presets', icon: 'sliders', key: '4', advanced: true },
    { id: 'regex', label: 'Text cleanup', icon: 'code', key: '5', advanced: true },
    { id: 'scripts', label: 'Quick Replies', icon: 'terminal', key: '6', advanced: true },
    { id: 'playtest', label: 'Try a conversation', icon: 'flask', key: '7' },
    { id: 'media', label: 'Pictures', icon: 'images', key: '8' },
    { id: 'creative', label: 'Creative Library', icon: 'book', advanced: true },
];

function Studio({ store, env, initialRoute, onClose }) {
    const project = useStore(store);
    const [area, setArea] = useState(AREAS.some(a => a.id === initialRoute) ? initialRoute : 'project');
    const [selection, setSelectionState] = useState(null); // { type, id }
    const setSelection = useCallback(next => {
        env.cancelOpen?.();
        if (next?.type === 'characters' && !workingCharacter(store.get(), next.id)) return;
        setSelectionState(next);
        if (next?.type !== 'characters') return;
        store.update(p => !findArtifact(p, 'characters', next.id) || p.workspace?.characterId === next.id ? p : {
            ...p, workspace: { ...p.workspace, characterId: next.id },
        }, 'working character', { history: false });
    }, [store]);
    const [inspector, setInspector] = useState('proposals');
    // 'auto' = open only while proposals are pending (an empty rail wastes a quarter of the screen).
    const [inspectorMode, setInspectorMode] = useState('auto');
    const [saveState, setSaveState] = useState(env.saveState());
    const [toast, setToast] = useState(null);
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [aiSetupOpen, setAiSetupOpen] = useState(false);
    const [pullOpen, setPullOpen] = useState(false);
    const [writersOpen, setWritersOpen] = useState(false);
    const [promptsOpen, setPromptsOpen] = useState(false);
    const [guideOpen, setGuideOpen] = useState(false);
    const narrow = useMemo(() => matchMedia('(max-width: 800px)'), []);
    const [libraryOpen, setLibraryOpen] = useState(!narrow.matches);
    useEffect(() => {
        const resize = () => setLibraryOpen(!narrow.matches);
        narrow.addEventListener('change', resize);
        return () => narrow.removeEventListener('change', resize);
    }, [narrow]);
    const dismissLibrary = () => { setLibraryOpen(false); document.querySelector('.cs-library-toggle')?.focus(); };
    const advanced = AREAS.find(a => a.id === area && a.advanced);

    const goArea = (next, target = null) => {
        if (env.leaveCreative?.() === false) return;
        if (!AREAS.some(a => a.id === next)) return;
        const p = store.get();
        if (target?.type === 'characters' || (!target && ['media', 'playtest'].includes(next))) {
            const ch = workingCharacter(p, target?.id);
            if (!ch && target?.id) return;
            target = ch ? { ...target, type: 'characters', id: ch.id } : null;
        }
        setArea(next);
        setSelection(target);
        if (narrow.matches) setLibraryOpen(false);
    };
    useEffect(() => {
        const navigate = e => goArea(e.detail?.area, e.detail?.selection);
        globalThis.addEventListener('cs-navigate', navigate);
        return () => globalThis.removeEventListener('cs-navigate', navigate);
    }, []);
    const previousProject = useRef(project.id);
    const sceneProjectNavigation = useRef(null);
    useEffect(() => {
        const id = project.workspace?.characterId;
        if (id && !workingCharacter(project)) {
            env.cancelOpen?.();
            store.update(p => p !== project ? p : { ...p, workspace: { ...p.workspace, characterId: '' } }, 'clear deleted character', { history: false });
        }
        if (selection?.type === 'characters' && !workingCharacter(project, selection.id)) setSelectionState(null);
    }, [project.characters, project.id]);
    useEffect(() => {
        if (previousProject.current === project.id) return;
        previousProject.current = project.id;
        setSelectionState(null);
        // A shortcut can load the character's existing project. Do not let this later reset effect
        // overwrite its explicit Pictures destination with Home before the handoff is claimed.
        setArea(sceneProjectNavigation.current === project.id ? 'media' : 'project');
        sceneProjectNavigation.current = null;
        if (narrow.matches) setLibraryOpen(false);
    }, [project.id]);

    const [decision, setDecision] = useState(null);
    useEffect(() => {
        env.decideSave = info => new Promise(resolve => {
            const choose = choice => { env.cancelDecision = null; setDecision(null); resolve(choice); };
            env.cancelDecision = () => choose('cancel');
            setDecision({ ...info, choose });
        });
        return () => { env.cancelOpen?.(); delete env.decideSave; };
    }, [env]);
    useEffect(() => env.onSaveState(setSaveState), [env]);
    useEffect(() => {
        const open = () => setAiSetupOpen(true);
        globalThis.addEventListener('cs-ai-setup', open);
        return () => globalThis.removeEventListener('cs-ai-setup', open);
    }, []);
    const showPulled = (r, where = '') => {
        setPullOpen(false);
        goArea('characters', { type: 'characters', id: r.character.id });
        env.toast(r.existing && where ? `Opened ${r.character.card.data.name} in its project “${where}”.` : pulledSummary(r), r.notes.length ? 'error' : 'ok', 9000);
    };
    useEffect(() => {
        const open = () => setPullOpen(true);
        globalThis.addEventListener('cs-pull-open', open);
        return () => globalThis.removeEventListener('cs-pull-open', open);
    }, []);
    useEffect(() => {
        const open = () => setPromptsOpen(true);
        const writers = () => setWritersOpen(true);
        globalThis.addEventListener('cs-prompt-settings', open);
        globalThis.addEventListener('cs-authoring-library', writers);
        return () => {
            globalThis.removeEventListener('cs-prompt-settings', open);
            globalThis.removeEventListener('cs-authoring-library', writers);
        };
    }, []);

    // Cards come in from Import card… (buttons, menus, Ctrl+K) or by dropping files on the studio; the new character opens.
    const openCharacter = c => goArea('characters', { type: 'characters', id: c.id });
    const blankInView = () => {
        const p = store.get();
        return selection?.type === 'characters' && isUntouchedBlank(findArtifact(p, 'characters', selection.id), p) ? selection.id : undefined;
    };
    useEffect(() => {
        const onImport = async e => {
            const request = beginOpen(store, env);
            const file = await pickFile(CARD_FILES);
            if (!file) return;
            const r = await importAnyFile(store, env, file, { request, replaceId: e.detail?.replaceId });
            if (r.character) openCharacter(r.character);
        };
        globalThis.addEventListener('cs-import-card', onImport);
        return () => globalThis.removeEventListener('cs-import-card', onImport);
    }, []);
    const [dropping, setDropping] = useState(false);
    const decide = e => dragDecision({
        files: Array.from(e.dataTransfer?.types ?? []).includes('Files'),
        editable: !!e.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])'),
    });
    const onDragOver = e => {
        const d = decide(e);
        if (d.stop) e.stopPropagation();
        if (d.prevent) e.preventDefault();
        if (e.dataTransfer && d.prevent) e.dataTransfer.dropEffect = d.accept ? 'copy' : 'none';
        if (d.accept && !dropping) setDropping(true);
    };
    const onDragLeave = e => { if (!e.currentTarget.contains(e.relatedTarget)) setDropping(false); };
    const onDrop = async e => {
        const d = decide(e);
        if (d.stop) e.stopPropagation();
        if (d.prevent) e.preventDefault();
        setDropping(false);
        if (!d.accept) return;
        let replaceId = blankInView();
        let last = null;
        for (const file of Array.from(e.dataTransfer.files)) {
            const r = await importAnyFile(store, env, file, { replaceId });
            if (r.kind === 'cancelled') return;
            if (r.kind === 'project') last = null;
            if (r.character) { last = r.character; replaceId = undefined; }
        }
        if (last) openCharacter(last);
    };
    useEffect(() => {
        const openingShortcuts = new Set();
        const take = async () => {
            const request = pendingStCharacter;
            pendingStCharacter = null;
            if (!request?.avatar) return;
            const { avatar, sceneShortcut } = request;
            if (sceneShortcut) openingShortcuts.add(sceneShortcut);
            const intent = beginOpen(store, env, () => assertRequest());
            const assertRequest = () => {
                if (!intent.current()) throw new Error('Opening cancelled.');
                if (!sceneShortcut) return;
                if (sceneShortcut.state === 'finished') throw new Error('The scene shortcut expired or was cancelled before opening this character.');
                assertSceneCurrent(globalThis.SillyTavern.getContext(), sceneShortcut.snapshot);
            };
            try {
                assertRequest();
                const stChar = (globalThis.SillyTavern.getContext().characters ?? []).find(c => c.avatar === avatar);
                const current = store.get();
                let where = '';
                if (!characterFromSt(current, avatar)) {
                    const home = (await env.storage.listProjects()).find(x => (x.stAvatars ?? []).includes(avatar));
                    assertRequest();
                    if (home && home.id !== current.id || !home && !isEmptyProject(current)) {
                        const next = home ? await env.storage.loadProject(home.id) : withDefaultCreationModel(createProject(stChar?.name ?? 'From SillyTavern'));
                        assertRequest();
                        if (sceneShortcut) sceneProjectNavigation.current = next.id;
                        if (!await intent.replace(next)) throw new Error('Opening cancelled.');
                        assertRequest();
                        where = home?.name ?? '';
                    } else if (stChar?.name && /^(My first project|Untitled project)$/.test(current.name)) {
                        store.update(p => ({ ...p, name: stChar.name }), 'rename project');
                    }
                }
                const pulled = await pullStCharacter(store, env, avatar, {
                    onStep: step => env.toast(step, '', 30000),
                    guard: () => { assertRequest(); return true; },
                });
                assertRequest();
                showPulled(pulled, where);
                if (sceneShortcut) {
                    queueSceneShortcut(sceneShortcut, store.get().id, pulled.character.id, globalThis.SillyTavern.getContext());
                    goArea('media', { type: 'characters', id: pulled.character.id, tab: 'images' });
                }
            } catch (e) {
                sceneShortcut?.fail(e);
                env.toast(`Could not open that character: ${e.message}`, 'error', 8000);
            } finally { if (sceneShortcut) openingShortcuts.delete(sceneShortcut); }
        };
        take();
        globalThis.addEventListener('cs-open-st-character', take);
        return () => {
            globalThis.removeEventListener('cs-open-st-character', take);
            for (const shortcut of openingShortcuts) shortcut.fail(new Error('Studio closed before the character could be opened.'));
        };
    }, []);
    useEffect(() => env.onToast(t => {
        setToast(t);
        clearTimeout(env._toastTimer);
        env._toastTimer = setTimeout(() => setToast(null), t.ms ?? 4000);
    }), [env]);

    const reviews = inventory(project);
    const pending = reviews.total;
    const handsFree = isHandsFree(project);
    const toggleMode = () => {
        store.update(p => ({ ...p, settings: { ...p.settings, aiMode: handsFree ? 'review' : 'auto' } }), 'AI mode');
        env.toast(`${handsFree ? 'Field suggestions wait in Inspector.' : 'AI field edits now apply directly.'} Adjust with AI always needs approval and never publishes.`, 'ok', 5000);
    };
    const inspectorOpen = inspectorMode === 'open' || (inspectorMode === 'auto' && reviews.proposals.length > 0 && area !== 'creative');
    const setInspectorOpen = v => setInspectorMode((typeof v === 'function' ? v(inspectorOpen) : v) ? 'open' : 'closed');
    const openInspectorAt = tab => { setInspector(tab); setInspectorMode('open'); };

    const onKey = useCallback(e => {
        const mod = e.ctrlKey || e.metaKey;
        if (e.defaultPrevented || e.target.closest?.('.cs-modal')) return;
        if (e.key === 'Escape') {
            e.stopPropagation();
            if (libraryOpen && narrow.matches) dismissLibrary();
            else if (inspectorOpen && matchMedia('(max-width: 1150px)').matches) {
                setInspectorOpen(false);
                document.querySelector('.cs-inspector-toggle')?.focus();
            } else if (!e.target.closest?.('textarea, input, select, [contenteditable=true]') && env.leaveCreative?.() !== false) onClose();
        } else if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.closest?.('textarea, input')) {
            e.preventDefault();
            const l = store.undo();
            if (l) env.toast(`Undid: ${l}`);
        } else if (mod && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z')) && !e.target.closest?.('textarea, input')) {
            e.preventDefault();
            const l = store.redo();
            if (l) env.toast(`Redid: ${l}`);
        } else if (mod && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            setPaletteOpen(true);
        } else if (mod && e.key.toLowerCase() === 's') {
            e.preventDefault();
            env.saveNow();
        } else if (e.altKey && /^[1-8]$/.test(e.key)) {
            e.preventDefault();
            goArea(AREAS[Number(e.key) - 1].id);
        } else if (e.altKey && e.key.toLowerCase() === 'i') {
            e.preventDefault();
            setInspectorOpen(o => !o);
        }
    }, [store, env, onClose, inspectorOpen, libraryOpen]);

    return html`<div class="cs-studio" onKeyDown=${onKey} tabIndex="-1" role="application" aria-label="Creative Studio"
        onDragEnter=${onDragOver} onDragOver=${onDragOver} onDragLeave=${onDragLeave} onDrop=${onDrop}>
        <header class="cs-topbar">
            <div class="cs-brand" title="Creative Studio 1.15.0"><${Icon} name="feather-pointed" /> Creative Studio <small class="cs-muted">1.15.0</small></div>
            <${ProjectSwitcher} store=${store} env=${env} project=${project} />
            <div class="cs-spacer"></div>
            <div class="cs-topbar-right">
                <${Flyout} label="Studio tools" icon="ellipsis" menuClass="cs-studio-tools">
                <button class=${cx('cs-mode', handsFree ? 'is-auto' : 'is-review')} onClick=${toggleMode}
                    title="Toggle direct editing for field assistance. Adjust with AI always requires review and never publishes."
                    aria-pressed=${handsFree}>
                    <${Icon} name=${handsFree ? 'bolt' : 'list-check'} /><span>${handsFree ? 'Direct field edits' : 'Review field edits'}</span>
                </button>
                <${ContentPill} project=${project} />
                <${Button} small icon="plug" label="AI setup" title="AI for creation: choose the model or add a provider" onClick=${() => setAiSetupOpen(true)} />
                <${Button} small icon="circle-question" label="Help" onClick=${() => setGuideOpen(true)} />
                <${Button} small icon="magnifying-glass" label="Find" title="Find anything (Ctrl+K)" onClick=${() => setPaletteOpen(true)} />
                <${Button} small icon="rotate-left" label="Undo" title=${store.canUndo() ? `Undo: ${store.peekUndo()} (Ctrl+Z)` : 'Nothing to undo'} disabled=${!store.canUndo()} onClick=${() => store.undo()} />
                <${Button} small icon="rotate-right" label="Redo" title=${store.canRedo() ? `Redo: ${store.peekRedo()} (Ctrl+Y)` : 'Nothing to redo'} disabled=${!store.canRedo()} onClick=${() => store.redo()} />
                <//>
                <button class=${cx('cs-save', `cs-save-${saveState.status}`)} title=${saveState.detail ?? 'Save project'} onClick=${env.saveNow}>${saveState.label}${saveState.status === 'error' && ' · Retry save'}</button>
                <button class="cs-btn cs-btn-sm cs-inspector-toggle" title="Inspector (Alt+I)" aria-label=${pending ? `Inspector · ${pending} pending` : 'Inspector'} aria-expanded=${inspectorOpen} onClick=${() => { if (narrow.matches) setLibraryOpen(false); setInspectorOpen(!inspectorOpen); }}><${Icon} name="table-columns" />${pending || ''}</button>
                <${Button} small icon="xmark" title="Close (Esc)" onClick=${() => env.leaveCreative?.() !== false && onClose()} />
            </div>
        </header>
        <div class="cs-navigation">
            <button class="cs-library-toggle cs-btn" aria-expanded=${libraryOpen} onClick=${() => setLibraryOpen(!libraryOpen)}><${Icon} name="folder-open" /> Project items</button>
            <nav class="cs-areas" aria-label="Workshops">
                ${['project', 'characters', 'lore', 'media', 'playtest'].map(id => {
                    const a = AREAS.find(a => a.id === id);
                    return html`<button key=${a.id} class=${cx('cs-area', area === a.id && 'active')} onClick=${() => goArea(a.id)}
                        title=${`${a.label} (Alt+${a.key})`} aria-current=${area === a.id ? 'page' : undefined}><${Icon} name=${a.icon} /><span>${a.label}</span></button>`;
                })}
                <${Flyout} label="Advanced tools" icon="sliders" buttonClass=${cx('cs-area', advanced && 'active')}
                    trigger=${advanced ? `Advanced tools · ${advanced.label}` : 'Advanced tools'} menuClass="cs-advanced-nav">
                    ${AREAS.filter(a => a.advanced).map(a => html`<button class="cs-area" onClick=${() => goArea(a.id)} aria-current=${area === a.id ? 'page' : undefined}><${Icon} name=${a.icon} />${a.label}</button>`)}
                    <${Button} small icon="book" label="Character Profiles" onClick=${() => setWritersOpen(true)} />
                    <${Button} small icon="scroll" label="AI instructions" onClick=${() => setPromptsOpen(true)} />
                <//>
            </nav>
        </div>
        <${Workspace} store=${store} env=${env} project=${project} area=${area} setArea=${goArea} working=${workingCharacter(project)}
            libraryOpen=${libraryOpen} closeLibrary=${dismissLibrary}
            selection=${selection} setSelection=${setSelection}
            closeInspector=${() => setInspectorOpen(false)} inspector=${inspector} setInspector=${setInspector} inspectorOpen=${inspectorOpen} pending=${pending} openInspectorAt=${openInspectorAt} />
        ${decision && html`<${Modal} title=${`Unsaved changes in “${decision.name}”`} onClose=${env.cancelDecision}
            footer=${html`<${Button} label="Cancel" onClick=${env.cancelDecision} />
                <${Button} label="Retry" onClick=${() => decision.choose('retry')} />
                ${decision.local && html`<${Button} label="Continue with browser copy" onClick=${() => decision.choose('local')} />`}
                <${Button} kind="danger" label="Discard unsaved edits" onClick=${() => decision.choose('discard')} />`}>
            <p>${decision.saved.detail}</p>
            <p>${decision.local ? 'Reopen from the project list in this same browser, device and account. Clearing site data can erase this copy.' : 'Recovery is not verified. Discarding can permanently lose these edits.'}</p>
        <//>`}
        ${paletteOpen && html`<${Palette} project=${project} areas=${AREAS} onClose=${() => setPaletteOpen(false)} onPick=${async i => {
            if (i.kind === 'area') goArea(i.id);
            else if (i.kind === 'artifact') goArea(AREA_FOR_TYPE[i.type] ?? area, { type: i.type, id: i.id });
            else if (i.id === 'undo') store.undo();
            else if (i.id === 'redo') store.redo();
            else if (i.id === 'save') env.saveNow();
            else if (i.id === 'snapshot') { await env.saveNow(); await env.storage.saveSnapshot(store.get(), `Snapshot ${new Date().toLocaleString()}`); env.toast('Snapshot saved', 'ok'); }
            else if (i.id === 'proposals') openInspectorAt('proposals');
            else if (i.id === 'inspector') setInspectorOpen(!inspectorOpen);
            else if (i.id === 'pull') setPullOpen(true);
            else if (i.id === 'import-card') openCardImport();
            else if (i.id === 'prompts') setPromptsOpen(true);
        }} />`}
        ${pullOpen && html`<${StCharacterPicker} store=${store} env=${env} project=${project} onClose=${() => setPullOpen(false)} onDone=${showPulled} />`}
        ${writersOpen && html`<${AuthoringLibrary} project=${project} onClose=${() => setWritersOpen(false)} />`}
        ${promptsOpen && html`<${PromptSettings} store=${store} env=${env} project=${project} onClose=${() => setPromptsOpen(false)} />`}
        ${aiSetupOpen && html`<${AiSetup} store=${store} env=${env} project=${project} onClose=${() => setAiSetupOpen(false)} />`}
        ${guideOpen && html`<${Guide} project=${project} selection=${selection} onClose=${() => setGuideOpen(false)} />`}
        ${toast && html`<div class=${cx('cs-toast', toast.kind && `cs-toast-${toast.kind}`)} role="status">
            <span>${toast.text}</span>
            ${toast.action && html`<${Button} label=${toast.action.label} disabled=${!toast.action.available()} title=${toast.action.available() ? 'Restore the deleted item' : 'Use Studio tools → Undo to undo newer changes first'} onClick=${toast.action.run} />
                <${Button} small icon="xmark" title="Dismiss notification" onClick=${() => setToast(null)} />`}
        </div>`}
        ${dropping && html`<div class="cs-drop-overlay" aria-hidden="true">
            <div class="cs-drop-card"><${Icon} name="file-import" /> Drop a character card to import it into “${project.name}”</div>
        </div>`}
    </div>`;
}

function ProjectSwitcher({ store, env, project }) {
    const [list, setList] = useState([]);
    const refresh = () => env.storage.listProjects().then(setList).catch(() => setList([]));
    const switchTo = async id => {
        const request = beginOpen(store, env);
        if (id === project.id) return;
        try { await request.replace(await env.storage.loadProject(id)); }
        catch (e) { if (request.current()) env.toast(`Could not open project: ${e.message}`, 'error'); }
    };
    const create = async () => {
        const request = beginOpen(store, env);
        const name = await env.prompt('New project name', 'Untitled project');
        if (name) await request.replace(withDefaultCreationModel(createProject(name)));
    };
    const rename = async () => {
        const name = await env.prompt('Rename project', project.name);
        if (name) store.update(p => ({ ...p, name }), 'rename project');
    };
    return html`<${Flyout} label="Switch project" icon="folder-open" buttonClass="cs-projsw-btn" onOpen=${refresh}
        trigger=${html`<span class="cs-projsw-name">${project.name}</span><${Icon} name="caret-down" />`}>
            ${list.map(p => html`<button class=${cx('cs-projsw-item', p.id === project.id && 'active')} onClick=${() => switchTo(p.id)}>
                <span>${p.name}</span><small>${new Date(p.modified).toLocaleString()}</small>
            </button>`)}
            <hr />
            <button class="cs-projsw-item cs-menu-action" onClick=${() => { openCardImport(); }}><span><${Icon} name="file-import" /> Import a character card…</span></button>
            <button class="cs-projsw-item cs-menu-action" onClick=${() => { openPullPicker(); }}><span><${Icon} name="user-plus" /> Bring in from SillyTavern…</span></button>
            <hr />
            <button class="cs-projsw-item cs-menu-action" onClick=${create}><span><${Icon} name="plus" /> New project…</span></button>
            <button class="cs-projsw-item cs-menu-action" onClick=${rename}><span><${Icon} name="i-cursor" /> Rename…</span></button>
    <//>`;
}
