# Proposal

## Why

A character who sat beside the viewer can appear standing across the room after several turns of dialogue. Studio currently asks the creation model to reconstruct the scene from a short chat window on every illustration, even when nothing physical has changed.

## What Changes

- On the first **Illustrate current scene** request, establish a physical snapshot from the configured recent visible chat. Remember where the participants are, how they face and touch each other, and which details are uncertain.
- On later requests, apply only new visible dialogue and actions to that snapshot in order. Retain compatible facts through silence, replace them on movement and clear obsolete staging on a scene change. Reuse unchanged state when rendering again.
- Share one browser-local checkpoint per SillyTavern account, character and chat between Pictures and the chat More action. Rebuild from recent dialogue if the previously covered history no longer matches.
- Derive each first-person image instruction from the resulting state. Keep framing guidance, the original reference portrait and generated images out of the physical record. Preserve existing gallery, chat attachment and duplicate-payment safeguards.
- Update state only on illustration requests, never on ordinary chat turns. Do not change roleplay prompts, greeting illustrations or group-chat support.

## Capabilities

### New Capabilities
- `chat-scene-continuity`: Maintain and safely reuse the physical situation across successive live-chat illustrations, independently of image composition.

### Modified Capabilities

None. The checkpoint is not project data, a project backup or a live card update.

## Impact

- Extend the shared scene capture and illustration path, structured AI tasks, browser storage and existing status/help text. No new backend, provider or library is required.
- Updating physical state adds a text-model step before image direction. Long gaps may require multiple bounded text requests; disclose the scope and ask before processing more than one window. Each explicit illustration still submits at most one paid image request.
- Cover incremental inputs, actual provider prompts, reloads, changed history, privacy and cancellation with Node and browser fixtures. Document that a first reconstruction cannot recover omitted history or guarantee image fidelity.
