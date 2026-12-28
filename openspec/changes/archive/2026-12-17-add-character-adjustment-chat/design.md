# Design

## Context

See `proposal.md` for motivation and `specs/character-adjustment-chat/spec.md` for acceptance scenarios. Studio's `acceptProposal` changes one target. `pushProposals` can force review, but the Inspector still exposes each pending proposal separately. A move split across proposals could remove the source without creating the destination.

The existing store already supports atomic project updates, undo/redo and autosaved bookkeeping. The writing gateway, unlike a strict command parser, can coerce values, retry malformed output and return schema warnings.

## Goals / Non-Goals

**Goals:** Make the preview the sole input to approval. Keep validation and project transformations in pure core code so the editor, restored drafts and tests use the same rules.

**Non-Goals:** No general patch language, new persistence service, changes to ordinary proposal acceptance, or automatic publishing. No new dependency or SillyTavern endpoint.

## Decisions

### Keep the conversation in the project, outside the artifacts

Add `adjustmentChats` to `createProject`, keyed by character ID within that project. Each record holds the transcript and at most one pending preview, bound to project and character IDs. Use own-key lookups and validate restored records. Never match by name or copy a thread to a new identity. Keep request handles and unsent input in the editor, not in saved data.

Use `store.update` with `history: false` for discussion, preview replacement and discard. Include the map in the runtime's sticky keys alongside `workspace` so undoing content cannot revive a consumed preview or lose later discussion. An empty map must remain present after clearing the last draft. A project reset loads the incoming project's own map. Unlike component state, this survives navigation; unlike card extensions, it stays out of native exports.

### Send a writing task, not a roleplay turn

Register a structured task in `src/ai/tasks.js` and run it through `useAiTask` with the existing creation profile, prompt overrides and content rules. Build an explicit text projection: author request, relevant turns, current character writing and numbered openings, linked book identities and relevant entry text/keys, and the active draft. Separate instructions from quoted reference data. Keep macro syntax literal through transport so reference text cannot pull in live context. Never serialize the whole project, live chat, media, credentials or arbitrary extensions. If required text cannot fit, ask the author to narrow the request rather than draft from a cut-off source.

Use a task-specific strict path: disable model repair, validate the original JSON before coercion, and reject the entire response on unknown properties, invalid types, conflicting targets or unsupported operations. Keep existing tasks' permissive behavior. The model supplies either discussion/clarification without edits or proposed values, never executable paths, authoritative before-values or project IDs to write.

### Build one cumulative comparison

Capture the source values at request start. Apply proposed revisions to a copy of the pending draft, not to the project. Identify each existing target by field, greeting slot, or book ID and entry UID. Give proposed additions stable local handles so a follow-up can revise the same new entry. Preserve the first baseline for every retained target, take newly affected values from the request snapshot, and omit changes that return to baseline. Validate the combined result before replacing the preview. Discussion leaves it intact. After discard or apply, retain the conversation but mark the decision and use actual project content, not old proposed values, for the next draft.

Represent a move as a paired source revision and destination entry change, not independent operations. Require both sides, including the resulting content and trigger keys, before offering any removal. Instruct the writer to keep always-needed traits on the card unless directed otherwise. Resolve destinations from `links.lorebooks`, never from an arbitrary model-supplied name. With multiple candidates, require an unambiguous author choice; otherwise ask and leave the preview alone. Compute shared use from other characters' links. With no linked book, stage a named new book, link and entries together. An explicit embedded-only request gets directions to **Edit as project lorebook**, not an implicit conversion.

### Review and commit the same values

Expose **Adjust with AI** in the character editor using `CHARACTER_TABS`. Show the transcript and one comparison with the character, destination, shared-use warning, proposed link, complete before/after text and keys, and full additions. Render text inertly. Use labeled, keyboard-operable **Apply changes** and **Discard** buttons and announce conflicts and request status. Neither control calls the model. Do not enqueue ordinary proposals, even with `forceReview`.

Inside one `store.update` with `merge: false`, verify the displayed preview is still current and revalidate it against the latest project before writing anything. Require unique project-scoped targets, matching affected values, unchanged destination identity, links and sharing status, and valid creation preconditions. For existing entries check both the map key and UID and compare the targeted entry. For openings verify the slot, original text and illustration identity; block ambiguous remapping. Report the specific conflict and offer regeneration from current content without losing the previous preview on failure. A project-wide revision check would reject unrelated edits.

Build the result immutably from current artifacts, not saved copies:

- Write only `description`, `personality`, `scenario`, `first_mes` and `mes_example` under `card.data`. Replace individual alternate strings in place or append. Preserve slot associations explicitly: generic `reconcileOpeningCards` can rematch equal text when revising and appending together.
- Patch only `comment`, `key` and `content` on existing entries. Use `newEntry` against the progressively updated world for fresh UIDs and defaults. Share the existing `newLorebookArtifact` factory from core rather than importing UI into core. Append a proposed link without replacing other links.
- Clear the matching preview, update `modified` and call `logHistory` once with actor `ai` and a summary of affected targets. Return the complete result or no change. Store snapshots then undo and redo the entire edit without regeneration.

## Risks / Trade-offs

- Late or cancelled replies → Bind each request to the editor instance, project, character and preview revision. Invalidate it on cancellation, navigation, replacement or decision. Check again in the store updater; abort alone is insufficient. Failed or invalid replies never replace a valid preview.
- In-memory approval mistaken for durable storage → Use `src/st/env.js` save state, not the resolution of `flush()` alone: it catches failures. Distinguish unsaved, local-only and failed saves from server success; retain work for retry.
- Plausible but inaccurate moves → Structural validation cannot judge story fidelity. Show both sides in full for explicit review, even in hands-free mode.
- Private drafts in backups → Native card and World Info files contain only approved artifact data. A full Studio backup, including `project.studio.json` in a bundle, retains the conversation; document this distinction.

## Migration Plan

`migrateProject` fills missing top-level defaults, so existing projects start with no chats and need no format rewrite. Verify old-project loading, pending-preview round trips, native exports before and after approval, and one-step undo/redo with the existing Node suite. Exercise keyboard review, cancellation, switching characters and save errors in the browser harness. Rolling back the extension leaves approved edits in standard card and world fields; older builds ignore the extra project key and cannot review pending drafts.
