# Design

## Context

See `proposal.md` for review numbers and `specs/` for the six behavior contracts. The repository has an in-flight `add-character-adjustment-chat` change, not a published capability to replace. This design assumes its working-tree behavior: a project-scoped conversation, a single preview outside ordinary proposals, validation at approval and sticky conversation state across Undo. Preserve those guarantees.

The full-shell review exposed failures that component tests miss. A failed save still allowed `store.reset`, an imported copy kept unreadable conversation IDs, and opening Advanced tools at 667x375 left only 12 CSS pixels for `.cs-main` in the fixture. The isolated adjustment fixture does not mount that shell.

## Goals / Non-Goals

**Goals:** Make the same decision at every project replacement, separate recovery of Studio data from recovery of live data, and give the mounted shell sole responsibility for resolving navigation. Keep observable behavior testable without writing to a live account.

**Non-Goals:** No replacement store, router, generic event bus, new server calls outside existing storage and host contracts, automatic publication, new share archive format, or recovery guarantee for operations that lack a live backup. No changes to AI prompts, generation policy or existing on-disk project schema.

## Decisions

### 1. Return save outcomes, not a success-shaped promise (#1, #13)

`src/st/storage.js` already distinguishes server and browser writes. Have `src/st/env.js` return that outcome or an explicit failure through `saveNow` and `flush`, and derive notifications and the save indicator from the same result. Preserve project revision/conflict tracking, timers and existing error consumers. Distinguish an untouched new project from a confirmed server save. A clean no-op reuses the known outcome, never upgrades a cache load or failure to server success. Explicit retries must actually retry. Keep background scene attachment server-only; it cannot use a human discard decision.

Use the existing subscription to advance a session-local edit counter on every emitted change, including non-history updates. Tag pending work with project identity and counter. Serialize saves, join in-flight work, and do not let an older completion clear a newer dirty state. `undoRevision` alone misses `history: false` edits. Avoid parsing status strings or globally throwing from autosave, which would break unattended callers.

Use one replacement operation shared by `ProjectSwitcher`, the SillyTavern character/scene handoff in `app.js`, and `openProjectBytes` in `importer.js`. Prepare the destination without committing it; hold a request identity from the start, not just at reset. Check it, the current project, edits and any scene guard after awaits and immediately before the single reset. Cancel or supersede stale requests rather than applying a late result. Do not reset on a failed load or on selecting the already active project. Keep incoming save errors visible; propagate cancellation or failure through file handling so it does not navigate or toast success.

    Current edits --> save latest --> server ----------------------> replace
                              |----> browser --> verify + confirm --> replace
                              |----> failed  --> retry / stay / explicit discard
    Any later edit invalidates the outgoing decision before replacement.

Browser cache entries are addressed by ID but the switcher lists the server index. Only offer a non-discard local continuation if the project is discoverable there and the normal load path can recover the exact saved revision. Explain reopening in the same browser and account when the project list is available. If recovery is unverified, offer retry, stay or explicit discard, not a reassuring cache message. Do not add a second index. Treat an unreadable index as unknown, not an empty project list, for decisions that could overwrite data.

### 2. Gate the bulk plan on a recoverable snapshot (#2)

In `src/ui/areas/project.js`, give each plan item its actual operation, destination and recovery description alongside its run action. Derive the review and execution from the same selected items. A failed lookup is not evidence that a preset or book is new. Allow retry or deselection of uncertain targets. Explain the Quick Reply importer's replacement prompt and lack of an Inspector backup. Preserve supported `recordBackup` results and per-step outcomes; no implication of transactional rollback.

Ensure the active project is registered before snapshotting. `saveSnapshot` currently maps an existing index row; it can upload a file without registering it. Require successful snapshot file and index writes and a fresh lookup of that project's snapshot ID before starting the loop. Do not let a failed index read synthesize an empty index for this operation. Reject a changed project, reviewed inputs, destination identity or operation type before starting. On failure release busy state, show the error and retry from preflight or cancel. Do not retry completed live steps. Keep the existing live target checks during execution. Guarding only the confirmation text would leave a path to unprotected writes.

### 3. Treat restoration and native output as different boundaries (#3, #4)

In `src/ui/importer.js`, parse and migrate the full backup with its original identity first. Check for collisions with the open project as well as saved projects. On collision assign a fresh project ID and name to a copy. Rebuild only its adjustment map from own records with a unique matching character ID and a valid `adjustmentChat` result under the original ID. Rebind only the thread and non-null preview project IDs. Keep target IDs, original values and stale comparisons intact; never globally replace strings or bypass `validateAdjustment`. Report ignored invalid records without revealing their contents. An unknown collision check must not overwrite an existing project. A normal card import never enters this path.

This narrows the earlier design's prohibition on identity transfer to permit restoring an entire backup as an isolated copy. It does not let unrelated characters inherit a thread. Unsent input remains editor-only. Do not try to repair already broken imports by guessing identities; re-import from a valid original backup.

In `src/core/bundle.js`, filter orphaned adjustment records only on the cloned backup, not on deletion or the live sticky map. Keep native exports independent of working data. Use the existing download dialog to warn before building, with native sharing directions. A private backup is not encrypted or anonymized. Do not silently redact unrelated history or modify past backups.

Keep the existing distinct character basenames. Reject other duplicate final paths at the common file insertion point using case-insensitive comparison after the existing path transformations. Identify both source items and destination and request a rename. This avoids silently rewriting lore links or preset references; abort before ZIP creation, success history or download. Verify unique filenames in separate directories remain valid.

### 4. Resolve destinations in the shell (#5, #7, #9, #10, #12)

Converge `goArea`, workspace selection, `cs-navigate`, palette, Help, shortcuts, Home and playtest choice on one operation in `src/ui/app.js`. Reuse `AREAS`, `AREA_FOR_TYPE`, `CHARACTER_TABS` and `workingCharacter`. Keep area, selected item, tab and one-shot focus intent transient; persist only the existing working ID without an undo step. Separate a list destination from a request to act on a character. A fresh, untargeted visit can use the sole character. A deleted or invalid target invalidates the old route and any in-flight action; never substitute the survivor for that action. Preserve `tests/pictures.test.js`'s stale-ID guard. Clear stale selections on reset, respecting an explicit scene shortcut into Pictures.

Replace Playtest's first-item default with the resolved choice, including changes while mounted. Clear an obsolete run and ignore delayed replies when its character changes. Preserve independent profile and scenario controls. Distinguish the existing project picture library and World list from character-owned content. Keep a way back to the working character. Do not duplicate the picture editor.

Use the workflow step IDs to reveal and focus the actual input under `data-card-field` after tab rendering, including repeat activation on the same tab. Consume the intent once so typing does not refocus. Reuse visible labels for forms and directions, leaving storage keys and provider-specific Images terminology intact. Show progress on demand or as a next step, not a permanent second tab bar.

### 5. Link to reviews; do not copy them (#6, #11)

Derive pending adjustments from valid conversations for current characters, not from `project.proposals`. Reuse that projection for tiles, tabs and Inspector links with type-and-ID scope, separate counts and accurate empty states. A conflicted but owned preview still needs a decision. A link navigates to the character's Adjust tab; it is not a proposal card. Keep ordinary proposal auto-open behavior separate so opening a preview does not cover its own editor. Clarify mode labels, tooltips, toast and Help together. Keep the complete comparison and existing single approval/undo path.

Lift only unsent text to the character editor above the conditional tab, keyed by project and character. Leave cancellation and late-result guards in `AdjustmentChat`. A matching successful send clears its submitted text only; switching tabs cancels active work without erasing input. Remounting for a new identity or closing Studio ends that editor session. Persisting the composer in workspace or keeping an invisible AI component mounted would violate privacy or cancellation guarantees.

### 6. Budget space and route Escape locally (#7, #8, #11)

Reuse the existing themed shell and controls. At narrow widths or short heights, collapse secondary actions into an accessible menu, keep one horizontally scrollable workshop row and position advanced choices outside the row's clipping container as overlays. Keep the current advanced destination visible without forcing the menu open. Place destructive actions under named secondary controls, retaining confirmation. Bound menus against viewport edges, constrain long names and scroll within tall menus. Prefer one set of focusable controls to parallel desktop/mobile copies.

Use existing modal focus behavior and local dismissal handlers: innermost open surface consumes Escape, closes and restores focus. Respect handled events and editing controls at the shell. Treat temporary drawers differently from persistent desktop panels. Reveal focused items in overflow rows. The proposed half-height minimum is a regression floor for the full shell at default fixture typography, not a fixed CSS height or a claim about physical devices. Measure actual scrollport bounds, menu containment and keyboard usability, not just screenshots.

### 7. Make shared work independent of UI imports (#14)

Move the observable `createStore` logic to core; leave the Preact subscription hook in UI. Place media I/O, opening asset verification and hydration, host character pull and portrait work in `src/st/`, keeping pure format checks in core and picker rendering in UI. Update direct consumers in runtime, chat scenes, scene and opening illustration, live apply, NanoGPT, UI and tests. Preserve shared state for deduplication and cancellation. Avoid UI re-export chains as a way to satisfy an import check. Verify relative module dependencies against `docs/ARCHITECTURE.md`: core cannot depend on ST or UI and ST cannot depend on UI. Exercise background work without a mounted editor; browser image APIs are still allowed at the integration boundary.

## Risks / Trade-offs

- [Blocked switches during outages] → Keep edits and retry visible. Explain restrictions instead of promising recovery from an unreachable cache entry.
- [Host state changes after review] → Recheck targets before writes, distinguish partial completion from preflight failure and retain supported live backups. No cross-system transaction is promised.
- [Hidden mobile controls] → Preserve keyboard shortcuts, accessible labels, visible focus and task completion tests with the actual shell.
- [Module moves change initialization order] → Move nonvisual logic with its existing tests, check all consumers and exercise both mounted and background paths.

## Migration Plan

Land save and snapshot guards first, then backup handling, navigation, review and responsive shell behavior. Move shared operations in small verified groups and reconcile documentation before release. Run the existing Node suite and full-shell fixtures before shipping. No persistent migration is required. Roll back by restoring the prior extension files together; existing projects remain readable, but older clients lack the new safeguards. Reverting code cannot undo a live apply or retract a shared ZIP.
