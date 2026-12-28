# Design

## Context

`CharacterHome.fromPicture` prepares a re-encoded portrait at a 1024 px limit and keeps the original for `saveMedia`. `useAiTask` sends the project's creation profile ID (empty means Main connection) and the prepared image to `runStructured`. `buildMessages` already creates text and image parts. The guard in `src/ai/gateway.js:159` rejects all main routes. Simply deleting it would feed those parts to `generateRaw`, whose `createRawPrompt` performs string substitution on message content.

## Goals / Non-Goals

**Goals:** Change only the image-bearing structured request path. Keep the active connector, model, authentication and request settings under SillyTavern's control. Preserve the existing writing task and character output.

**Non-Goals:** No model catalogue, automatic provider selection, temporary profile, new key storage, direct DeepSeek/NanoGPT client or change to image rendering, `runChat` or ordinary text requests.

## Decisions

1. **Dispatch by selection and input, not model name.** Keep explicit Chat Completion profiles on `ConnectionManagerRequestService`. Reject missing selected profiles and non-chat routes without fallback. For images with no profile, require the main Chat Completion API (`mainApi === 'openai'`, also used by DeepSeek), a resolved source/model and the host service below. A Chat Completion route is not proof of vision. Distinguish missing host support from a provider error; do not infer vision from a model suffix or a successful text test.
2. **Build once from live settings.** SillyTavern 1.19.0 exposes `ChatCompletionService`, `chatCompletionSettings` and `getChatCompletionModel` in `public/scripts/st-context.js:227,289-292`. In `public/scripts/custom-request.js:575-605`, `presetToGeneratePayload` starts from a clone of current settings. Use empty preset inputs, the resolved model and multipart messages, non-streaming output, the task's token budget and existing `json_schema` override. Respect the provider's token field rather than emitting conflicting limits. Send via `ChatCompletionService.sendRequest(payload, false, signal)` (lines 462-479). This keeps host-specific configuration without copying credentials into Studio settings or using the roleplay abort controller. Do not log or persist the payload.
3. **Reuse the structured response path.** Use the existing bounded request, abort relay and `textFromRaw` handling for both Chat Completion transports. Cover asynchronous payload preparation with the timeout and check cancellation before sending. Keep main route metadata. For the existing single JSON repair, reuse the request-local main payload with the repair messages, not freshly read connection settings. Do not retry transport errors as text. No extra vision probe or automatic provider fallback.
4. **Gate the project edit.** The general parser can return a value with validation warnings. Before saving media, require usable nonblank name and description for this task after any repair. Preserve cancellation and original-project checks through image preparation, generation and storage; discard superseded results. Keep the prepared copy in the request only, and use the original as the new character's avatar and reference. No changes to unrelated tasks' tolerance for partial responses.

## Risks / Trade-offs

- Provider support varies → test the actual outgoing multipart shape, including repair, and distinguish host-level evidence from a live provider result. Give actionable guidance without echoing image data or secrets.
- Host API differences → feature-check the service before sending; offer a compatible Chat Completion profile if unavailable. Do not fall back to `generateRaw` for pictures.
- A repair can send the portrait again → retain the existing one-repair limit and original destination. Never trigger a paid request merely to check availability.

## Migration Plan

No stored-data migration. Ship the documented behavior with the next verified minor release. Reverting the transport change restores the prior profile-only restriction without altering existing characters or settings.
