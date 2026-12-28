// One transaction-like user action: live scene -> LLM direction -> portrait edit -> owned gallery image.
import { captureScene, assertSceneCurrent, sceneTurns, sceneEvidence, sceneBatches } from '../core/scene.js';
import { applySceneChanges } from '../core/scene-state.js';
import { sceneAccount, sceneCheckpoint } from './scene-checkpoint.js';
import { SCENE_POV_RULE } from '../core/scene-composition.js';
import { pictureTarget } from '../core/pictures.js';
import { findArtifact, assertStTarget } from '../core/project.js';
import { contentOf } from '../core/content.js';
import { buildTask, getTask } from '../ai/tasks.js';
import { runStructured } from '../ai/gateway.js';
import { mediaBytes, saveCharacterPicture } from './media.js';
import { stContext } from './env.js';
import { promptOverrides } from './prompt-store.js';

const analyzing = new Set();
const unsaved = 'Scene continuity was not saved in this browser.';

async function analyzeScene({ handle, snapshot, turns, env, request, check, checkOwner, onStatus }) {
    const key = 'creative-studio:analysis:' + JSON.stringify([handle, snapshot.avatar, snapshot.chatId]);
    const busy = new Error('Scene analysis is already running for this chat.');
    const locks = globalThis.navigator?.locks;
    const run = async () => {
        const checkpoint = sceneCheckpoint(handle, snapshot);
        const evidence = await sceneEvidence(turns, snapshot, checkpoint?.saved);
        check();
        const batches = sceneBatches(evidence.messages, snapshot.limits);
        let state = evidence.reused ? checkpoint.saved.state : {};
        let warning = !checkpoint || !evidence.digest ? unsaved : locks ? '' : 'Scene continuity is available only in this tab.';
        if (batches.length > 1) {
            const consent = await env.confirm('Catch up on the scene?',
                `${evidence.messages.length} new messages need ${batches.length} text requests to update the scene, plus one for image direction (which may need repair). Text usage may cost extra. At most one paid image will be requested.`);
            if (consent !== true) throw new Error('Scene catch-up cancelled. No text or image request was sent.');
            check();
        }
        for (const [i, messages] of batches.entries()) {
            if (batches.length > 1) await checkOwner();
            const progress = `Updating scene facts ${i + 1}/${batches.length}…`;
            onStatus(progress, 'progress');
            try {
                const result = await request('media.sceneUpdate', { state, messages }, () => onStatus(progress));
                state = applySceneChanges(state, result.value);
            } catch (error) {
                throw new Error(`Scene analysis stopped (${i + 1}/${batches.length}): ${error.message} No image requested.`);
            }
        }
        await checkOwner();
        check();
        if (batches.length && evidence.digest && checkpoint && !checkpoint.save({ ...evidence, state })) warning = unsaved;
        if (warning) onStatus(warning, 'warning');
        return { state, warning };
    };
    if (locks) return locks.request(key, { ifAvailable: true }, lock => {
        if (!lock) throw busy;
        return run();
    });
    if (analyzing.has(key)) throw busy;
    analyzing.add(key);
    try { return await run(); } finally { analyzing.delete(key); }
}

export async function illustrateScene({ store, env, projectId, characterId, ctx, generate,
    signal, onStatus = () => {}, messages = 12, guidance = '', runLlm = runStructured, guard = () => {}, trace }) {
    // ST getContext() returns a snapshot wrapper: refresh it for ownership checks, not just once at job start.
    const context = () => ctx ?? stContext();
    const startedContext = context();
    const project = store.get();
    const character = pictureTarget(project, projectId, characterId);
    assertStTarget(project, projectId, character);
    const reference = findArtifact(project, 'media', character.avatarMediaId);
    if (!reference || reference.kind !== 'image') throw new Error('Choose or load this character’s original portrait before illustrating.');
    if (typeof generate !== 'function') throw new Error('Configure a reference-image editing backend first.');
    const snapshot = captureScene(startedContext, character, { messages });
    const turns = sceneTurns(startedContext);
    const history = JSON.stringify(turns);
    const portraitId = reference.id, portraitUrl = reference.url;
    const check = () => {
        if (signal?.aborted) throw new Error('Scene illustration cancelled.');
        guard();
        const current = pictureTarget(store.get(), projectId, characterId);
        const portrait = findArtifact(store.get(), 'media', portraitId);
        if (current.avatarMediaId !== portraitId || portrait?.kind !== 'image' || portrait.url !== portraitUrl) throw new Error('The reference portrait changed. Start scene illustration again.');
        const live = context();
        assertSceneCurrent(live, snapshot, current);
        assertStTarget(store.get(), projectId, character);
        if (live.extensionSettings !== startedContext.extensionSettings || JSON.stringify(sceneTurns(live)) !== history) {
            throw new Error('The active chat or account changed. Start scene illustration again.');
        }
    };
    check();
    if (trace) trace.stage = 'Portrait';
    onStatus('Loading the original character portrait…');
    const bytes = await mediaBytes(env, reference);
    check();
    if (!bytes?.length) throw new Error('The reference portrait could not be read.');
    const handle = await sceneAccount(startedContext);
    if (trace?.handle && trace.handle !== handle) throw new Error('The active account changed. Start scene illustration again.');
    if (trace) trace.handle = handle;
    check();
    const checkOwner = async () => {
        check();
        if (handle && await sceneAccount(context()) !== handle) throw new Error('The active account changed. Start scene illustration again.');
        check();
    };
    const options = { overrides: promptOverrides(startedContext), content: contentOf(project) };
    const request = async (id, args, status = onStatus) => {
        check();
        const { schema, schemaName, maxTokens, strict } = getTask(id);
        const result = await runLlm(startedContext, { ...buildTask(id, args, options), schema, schemaName, maxTokens, strict,
            disableReasoning: true, profileId: project.settings?.creationProfileId ?? '', signal, onStatus: status, trace });
        check();
        return result;
    };
    if (trace) trace.stage = 'Scene facts';
    const { state, warning } = await analyzeScene({ handle, snapshot, turns, env, request, check, checkOwner, onStatus });
    if (trace) trace.stage = 'Image direction';
    onStatus('Writing image instructions…');
    const result = await request('media.scene', { card: character.card, state, guidance });
    const description = typeof result?.value?.scene === 'string' ? result.value.scene.trim() : '';
    const rawInstruction = typeof result?.value?.instruction === 'string' ? result.value.instruction.trim() : '';
    // Structured repair can return partial values with schema warnings: never spend image credits on them.
    if (!description || description.length > 3000 || !rawInstruction || rawInstruction.length > 8000) {
        throw new Error('The LLM did not return a valid scene and editing instruction. No image request was sent.');
    }
    // Keep the required composition in the actual image request even with old overrides or imperfect LLM output.
    const instruction = `${rawInstruction}\n\n${SCENE_POV_RULE}`;
    if (trace) trace.stage = 'Image generation';
    onStatus('Editing the portrait into the current scene with NanoGPT…');
    const image = await generate({ reference: bytes, instruction, signal, beforeSubmit: checkOwner });
    await checkOwner();
    if (!image?.bytes?.length) throw new Error('The image provider returned no image.');
    if (trace) trace.stage = 'Gallery save';
    onStatus('Saving the scene illustration…');
    const media = await saveCharacterPicture(env, store, projectId, characterId, image.bytes, {
        purpose: 'scene', prompt: instruction, seed: image.seed ?? null, referenceMediaId: portraitId,
        scene: { description, chatId: snapshot.chatId, characterAvatar: snapshot.avatar,
            imageModel: image.model ?? '', textModel: result.meta?.model ?? '' },
        beforeAttach: check,
    });
    onStatus(`Scene illustration saved. The original avatar is unchanged. ${warning}`.trim());
    return { media, scene: description, instruction, warning };
}
