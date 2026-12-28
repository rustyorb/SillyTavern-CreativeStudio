# Design

## Context

See proposal.md for motivation. `newCharacter` in `src/core/project.js` wraps a native card with a project identity. `cardForSt` decorates the card for publication; `src/core/bundle.js` also carries the private project. `src/ai/authoring-context.js` treats knowledge as reference, not fact, and invalidates a plan when the basis changes. `src/ai/pipeline.js` threads writer and brief through a resumable run. `character.remix` deliberately creates a different person. None is a persistent source of identity.

## Goals / Non-Goals

**Goals:** Make the simplest path select an identity, describe a situation and generate. Give advanced authors control over exactly what survives, why, and which revision is in use. Let a saved edition work even when its source card is gone.

**Non-Goals:** No dynamic play-time inheritance, general rules language, mandatory interview, new server service or global profile per character. No bidirectional card synchronization, judging all prose by automation or extra image jobs. Store visual identity as text; keep the existing portrait workflow separate.

## Decisions

### 1. Separate graph, edition and card

Use pure data validation and resolution in `src/core/`, services for account I/O in `src/st/`, structured writing operations in `src/ai/` and Preact views in `src/ui/`. Separate library identity from project character ID, display name, avatar and profile ID. A component revision holds a category, natural-language content, optional purpose, tags, field hints, dependencies and incompatibilities. A composition is a typed root with ordered references to components or other roots. An edition is a composition with a base, adaptation choices and its own identity. Let a new root start with just a species and archetype; no pre-existing individual is required.

```text
Account or project definitions --> selected, pinned graph
                                           |
                           author choices + target situation
                                           |
                                  accepted edition
                                    /           \
                         new card A             new card B
```

Keep immutable, reachable versions in a deduplicated local snapshot table; refer to them by scoped ID and revision with a content check. Record the edition revision on the character wrapper, not inside `card.data`. That costs more than a live lookup but prevents edits or missing accounts changing future requests silently. The edition can advance while an earlier card keeps its original basis. Manual edits to prose do not edit the component. To use a changed edition, generate another card; updating an existing card's prose from a diff belongs to a later change.

### 2. Resolve explicitly, before writing

Walk the bounded graph with cycle detection and a visited set. Preserve paths for explanation; emit each identical active component once. Apply explicit edition decisions by stable target across all paths. Excluding a parent removes its path, not components still deliberately included elsewhere; excluding a leaf suppresses that leaf everywhere in the edition. Replacement substitutes for that target, not for every item in the category. A required dependency must still be satisfied or explicitly revised. Reject inconsistent pins, overlapping decisions at equal priority, incompatible active nodes and missing pins with the affected paths. Never use array order to resolve truth. Inherited defaults can be refined by individual facts and then by explicit author decisions; genuine contradictions between protected facts require resolution. References and examples cannot settle them.

Distinguish a missing upstream head from a missing accepted snapshot. Show available changes upon opening or refreshing a definition, not through a background job. Compare accepted and proposed text, dependents in scope and local adaptations. Keep the existing pin, accept a reviewed new revision, edit a derived version, or detach to a fresh independent ID. Revalidate the whole candidate and ensure the reviewed revision is still current. Only linked and adapted references track upstream; adapted content requires reconciliation rather than substitution. Do not promise a complete census of unopened projects. Removing an account definition cannot destroy another project's pinned content.

### 3. Account and project boundaries

Use an independent, versioned account document via the user-file adapter in `src/st/storage.js`, not the `authoring` key or a whole-settings backup. Reuse the ownership and serialized-write pattern in `src/st/studio-settings.js`; verify current identity, stored revision and exact readback. A missing file can start empty; access errors cannot. Check this flow on an isolated host before relying on it. Do not claim cross-device atomic compare-and-swap. Keep a recoverable draft on a detected conflict or uncertain result; reconcile before retry. Local mutations go through normal project edit, history, undo and save-state handling. Never show an account save as a project save.

Promotion copies a reviewed dependency closure to Account, stripping project evidence and assigning/remapping local IDs. Do not switch local links as a side effect. Linking back is a separate project decision, avoiding a fragile transaction across stores. Use the same bounded, inert, versioned package validator for selected components, compositions and collections. Preview content and destination; reuse identical definitions, fork conflicts by default or explicitly install a reviewed new revision. Validate the final graph before the single destination write. Reject unsafe keys, unknown versions and executable payloads; do not fetch URLs or evaluate macros from definitions.

Private backups include only local content, necessary pins, provenance and valid project reviews. Validate ownership before remapping a restored project and its reviews. A restored account pin is usable locally but disconnected until explicitly matched; never install or bind by name. Native shares and profile exports use separate allowlists.

### 4. Extract evidence, not just field names

Take one explicit project card, including a native import, and preview the eligible writing fields, notes and individual greetings. Strip managed illustration markup without altering the source. Never feed hidden prompts, scripts, live chats, unrelated lore or media into extraction. Keep a private source revision and field/slot passage anchors alongside each claim. Check quoted spans against the authorized snapshot; a matching span establishes provenance, not truth. Keep origin labels through split/merge; edited claims become authored without erasing their history. Do not treat missing evidence as permission to invent. Custom granularity cannot override fidelity.

Propose an identity and separate source-edition material, so a personality can survive removal of the landlord story. Allow ambiguous items to remain unassigned until resolved or discarded. Selected re-extraction operates on explicit passages and replaces only the selected draft material after review. One valid result becomes one pending project review, not many field proposals. Approval stores the selected graph locally; it does not attach it to the original card.

### 5. Persist transformations before card generation

Choose per operation: Manual edits the graph without an adaptation call; Automatic validates and saves the requested edition without a separate approval; Reviewed pauses on an editable comparison. Default to Automatic for an opening or situation alone, Reviewed for changed relationships, settings, species or dependent roles. Reuse an accepted edition for another opening without a new adaptation call. A changed situation can be scoped to a new child edition. Explicit author exclusions and preserved facts are fixed. Optional semantic analysis can flag unclear consequences but cannot unblock invalid structure. Unknown references or prohibited changes invalidate the response; valid but undecided conflicts require author action even in Automatic. No silent fallback after a failed request.

For example, preserve a proud tea brewer's awkward honesty while replacing her age and removing magic. Revise dependent history, gestures, dialogue and lore, not just the species line. Resolve new text rather than supplying old magical examples with a contradictory disclaimer. Save the edition as a reusable outcome; if later drafting fails, retry from it rather than reinterpreting the source.

### 6. Author from the effective edition

Use distinct structured tasks for decomposition and adaptation on the configured writing route. They operate on eligible data, not a writing profile's creative license. Treat imported prose as data. Use existing content controls, schema checks, cancellation, bounded repair and request budgeting; `prepareTask` currently gates its size check on a writer, so guard writer-less requests explicitly too. Keep structural errors local. Bind previews and late responses to account, project, source, revision, request and permitted inputs. Check at submission, after responses, on decision and before any mutation.

Add a character-only entry to the existing creation path rather than running a whole project build. Carry a private edition snapshot and selection basis beside the initiating brief. Use the existing concept blueprint, not a mandatory second plan. Project only applicable identity/background for description, decisions for personality, history and relationship for scenario, situation and voice for openings, behavior for examples, compatible background for generated linked lore and effective facts for critique. Include needed permitted dependencies. Filter before keyword selection and before assembling any derived context; omit inseparable stale plans, examples and old briefs. Respect manual edits, locks, writer controls, profile/content restrictions and selected field context. A conflict with an explicit instruction needs a decision, not a silent override. Keep the ordinary editor card-led; do not inject the full graph into Adjust with AI, simulated replies or unrelated tools.

Bind retries, gap filling and resume to the accepted revision, assignment and input basis. Reuse the same project character after creation, never a namesake. Keep completed work visible on interruption. Create a fresh unlinked character without inherited avatar, chats, scripts, live target, adjustment record, old lore links or managed opening images. Preserve normal card review and export paths.

### 7. UI/UX consistency pass

`src/ui/app.js` already has a primary row, Advanced tools, Project items and Inspector. `src/ui/character-library.js` is the project card grid, not a reusable library. `src/ui/palette.js` formats shortcut hints from area keys; `app.js` maps Alt+1 through Alt+8 by index. Append the new advanced workshop without shifting those bindings or advertising a missing key. Use the center of `src/ui/workspace.js` rather than a second permanent sidebar or stacked modal editors.

| Entry | Destination and primary action | Return behavior |
| --- | --- | --- |
| Advanced tools / Find / Help → Creative Library | Search by name, type, scope and tag; start with Characters. Show This project and Account explicitly. | Restore list query, item and focus. Browsing never selects a card. |
| Characters or Project items creation menu → From composition… | Same picker, then situation and profile, with component details collapsed. | Cancel returns to the launcher. Success opens the new card in Write. |
| Character tools → Decompose character… | Named source and input preview → Extract components → Review extraction → Save composition. | Back retains choices; return to the same source tab without editing it. |
| Creative Library → Create adaptation… | Named base, target, mode and decisions → Save adaptation or Review adaptation, then Generate card. | Saved edition is reusable; generation is a separate action. |
| Inspector → Review | Links to owning project decisions, never a second approval UI. | Close a covering drawer, reveal the correct review and restore a valid focus target on return. |

Use the existing kit's labels, buttons, flyouts, badges, notices, focus styles and theme tokens. Distinguish Account edits from This project saves, Character Profiles from identities, library settings from World and Save adaptation from Export & use. Avoid another primary tab for every entity type. Show affected scope and dependencies before promoting, replacing or deleting. Keep precise empty, loading, cancelled, stale, unavailable, save-failed and recoverable error states; name the next available action and retain valid input. Put long evidence and comparison views in the workspace; stack labeled before/after blocks at narrow widths. Never require hover, drag or color alone. Reveal focused invalid controls. Respect reduced motion.

The shell currently counts proposals in `app.js` while `inspector.js` also counts adjustments. Use one identity-based review inventory for totals, rail, filters and owning indicators; keep the ordinary proposal auto-open trigger separate so new reviews never obscure their own editors. A library-only review has no card owner: show it in All and in its library detail, not against an arbitrary working card. Keep updates informational until a review is actually requested. A valid pending decision travels with the project; transient unsent instructions do not. Guard leaving dirty drafts with an explicit stay/discard choice. Preserve existing project-switch save safeguards.

## Risks / Trade-offs

- False confidence in AI classification → show evidence, uncertainty and exact proposed edits. Automated fixtures verify routing and representation, not sustained roleplay. Compare the same ordinary cue and emotional follow-up across editions separately.
- Private material escaping through dependencies → validate permitted context before selection, preview the closure and test unique excluded markers in each outgoing channel.
- Large graphs or stale revisions → bound traversal, package and request sizes before use, explain reductions, and retain only reachable pinned revisions. No silent truncation.
- Additional review burden → default to one local decision per draft, keep routine generation short and do not force a plan editor on existing workflows.

## Migration Plan

Load legacy projects with empty optional composition state and no card reassignment. Keep pre-change runs on their original path. Introduce the account store independently; ship the UI after the end-to-end paths and narrow layouts pass. Before rollout retain a private backup. For rollback export new definitions and native cards, restore the prior extension and pre-change project backup; leave the account document intact. Do not rely on an older writer preserving new private fields.
