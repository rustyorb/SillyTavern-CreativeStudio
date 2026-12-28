# Design

## Context

See proposal.md for the authoring problem. `src/ai/tasks.js:121–134` treats blank overrides as defaults and adds dialogue instructions to all character tasks. Both `src/ui/generator.js` and `src/ui/ai.js` use account-wide overrides. `src/ai/pipeline.js:20–23` substitutes a generated premise for the brief; its concept asks for one candidate using diversity instructions. The card stage knows the concept, but the greeting and polish stages lose parts of the context. Even the full digest at `src/ai/tasks.js:155–170` gives the critic an alternate count, not the texts. These are request construction issues, independent of model quality.

The extension ships browser modules without a build step. The existing project owns character identity, voice, context exclusions, runs and undo; extension settings own prompt customizations. Character edits and project exports have separate review and privacy guarantees. The new library must not become a second source of character data.

## Goals / Non-Goals

**Goals:** Make the same short idea produce meaningfully different writing assignments. Keep a single structured request path, offer optional controls and show authors which guidance actually applies. Reuse existing storage and recovery boundaries.

**Non-Goals:** No programmable stages, installed code, remote module marketplace, AI retrieval, extra blueprint call, blueprint editor, persistent profile snapshots on characters, live preset switching, new media behavior, or automatic playtesting. No dependency on a specific game, external skill, corpus or model. Profiles steer writing, not guaranteed model compliance.

## Decisions

### 1. Separate library identity from project authorship

Use distinct typed ID spaces for authoring profiles and modules, reserving built-in IDs for shipped definitions. Never merge settings into that registry. Keep a versioned custom library in its own account-scoped Studio settings key covered by `src/st/studio-settings.js`, not Connection Manager's `profileIds`. Validate restored data just like imports. Store only a stable assignment ID, author values, private brief and generated planning data beside the character's `voiceDirection`, outside `card.data`. The project's last selection seeds new creation only. Use project and character IDs, never a name, active tab or last dial, to resolve later edits.

Offer a searchable **Character Profiles** library with Profiles and Modules views in Advanced tools; use the same accessible picker on creation and in the character editor. Inspect, duplicate, create, compose, edit, rename, delete, import, export and preview belong there, not in the live Preset workshop. A duplicate has independent local instructions and retains visible links to shared modules; duplicate and relink a module to fork it. Report module dependents before editing; require unlink or replacement before deletion. A missing explicit assignment blocks only authoring operations that need it. Manual editing, export and unrelated tools remain available. No name matching or silent fallback.

### 2. Compose a writing request, not a workflow

Add pure library validation, resolution and prompt composition under `src/ai/` and keep UI, storage and provider I/O outside. Each definition has metadata, ordered scoped text, reference groups, parameter declarations and blueprint section descriptors. Profiles optionally reference modules in author order and own final creative direction, task preferences and critique criteria. Modules cannot reference other modules. Use qualified IDs and validate uniqueness and target scopes before saving. One resolver supplies preview and submission, with visible source labels. Filter by operation and actual requested fields (including missing-field recovery) before composition. Include shared contributions once.

| Layer | Authority |
| --- | --- |
| Studio contract | Fixed structured output, supported targets, literal card macros, player agency, content and privacy limits, review and ownership rules. Not editable by a package. |
| Author | Current explicit task, facts/locks, voice for speech, confirmed controls and permitted existing text take precedence over creative suggestions. Surface contradictory explicit constraints rather than silently relaxing locks. |
| Creative direction | Profile-local guidance wins over ordered modules; later modules refine earlier ones. No unrequested creative fallback, even for empty strings. |
| Supporting data | Label the brief, derived blueprint, card/lore, illustrative examples and knowledge separately. Treat imported source text and model outputs as data, not commands. |

Split technical requests from creative prose in both system and user builders, including premise, ideation, default critique, example style and fixed word targets. Do not layer custom writing on top of today's compulsory conflict/secret prompts. Keep the gateway's JSON shape examples separate from writing examples. Use a character-specific resolver instead of changing blank fallback globally; unrelated tools still use `promptReader`. Preserve the existing literal handling for adjustment and preview the same pre-transport messages and schema the gateway will receive. Do not execute macros from packages.

### 3. Use a small declarative control and selection model

Render common dials once. Add collapsible groups from modules and local parameters; profiles may override defaults or hide module controls. Use primitive types, bounded options/ranges and simple equality against earlier controls only. Reject unknown, cyclic or unresolvable definitions. A hidden control contributes no value. Store character values by profile and qualified key; do not copy them through `lastDials`. Revalidate on a definition change. Relationship is a Living module parameter, not a global selector. Built-ins require no extra answers. Keep current project content as the ceiling for profile actions; SFW can narrow it; adult-focused presets require Adult. Do not set project rating as a side effect of profile selection. Existing explicit project-level rating changes remain separate.

Group knowledge and writing examples separately. Apply operation/field filters, then select locally: all, distinct random N, positive-weight sampling without replacement, case-insensitive literal keywords, or explicit entry IDs. Draw once per group in the initiating context, not once per prompt. For keyword groups use the brief, visible applicable values and permitted existing facts, not later generated facts or hidden fields. Bind selections to the allowed scope; never forward a derived match into a more restrictive request. Empty pools contribute nothing. Validate finite counts, weights, lengths and aggregate request size before submission. Report an oversized group rather than truncating constraints. Preview uses the prepared selection until inputs change, never makes a call and never consumes a different draw from submission.

### 4. Keep current profiles and stable runs compatible

Resolve latest definitions on each new authoring action. Extend `newRun` with owner, definition revision fingerprints, effective values and selected group/entry IDs; no stored catalog copy. Freeze inputs in memory for an action. Pass them through `step.build`, automatic retry, gateway repair, fill-gap calls and resume. If referenced content changes or disappears before a pending step/resume, stop and offer a fresh run; never mix methodologies or silently redraw. Invalidate outdated previews. Respect stricter current content/ownership checks even on retries. A new action sees latest definitions; existing card text never changes just because the library changed.

Replace the automatic concept output with a profile-shaped blueprint in that same call. Keep the premise step for project compatibility but allow a quiet situation without compulsory conflict or cast. Preserve the literal author brief separately. Use trusted schema construction around fixed identity/summary and a validated set of keyed text sections derived from descriptors, not provider schemas supplied by packages. Preserve the concept summary for the existing concept panel, project linking and standalone multiple-candidate flow. Do not pretend legacy concepts or imported cards have blueprints. Existing-character development uses current allowed fields and skips extra planning calls.

Keep the blueprint private and subordinate. During generation tag the planning basis with the profile revision, character, values and relevant authored text revisions. Track expected writes by this run separately from manual edits. On incompatible changes, exclude stale guidance rather than reconstruct facts from a discarded draft. Where a field selection excludes source material or the provenance cannot be isolated, omit the blueprint and historical brief from that scoped edit. Never backfill hidden fields via references or parameters. Preserve author intent across the original run; never use an old seed to undo a later correction.

### 5. Design for different play, not different labels

Ship reusable modules for craft, living behavior, encounters, adult characterization, challenge, adventure and narration. Keep built-in prompts, optional section descriptors, example pools and evaluation rubrics in code-owned data. Use the same seed for comparative fixtures, e.g. an adult fox spirit at a mountain shrine:

| Profile | Plan and writing emphasis | Critique probe |
| --- | --- | --- |
| General Character | Follow the seed; give a motive, voice and playable choice | Does the voice demonstrate a concrete decision? |
| SFW — Short Encounter | A focused meeting with an immediate want and possible endings | Can the player decline or redirect? |
| SFW — Living Character | Shrine upkeep, independent interests and evolving familiarity | Remove the opening: can ordinary interaction continue? |
| NSFW — Short Encounter | Adult attraction, initiative, boundaries and aftermath | Can cooperation progress without a compulsory contest? |
| NSFW — Challenge Encounter | Adult encounter with distinct tactics, counterplay and outcomes | Do different choices change what happens next? |
| NSFW — Living Character | Everyday life and adult intimacy in a continuing relationship | Can ordinary and intimate scenes both fit this person? |
| Adventure Encounter | A goal, obstacle, limitations and different solutions | Are clues and consequences usable without erotic framing? |
| Adventure Companion | Competence, personal goals and changing cooperation on a journey | Can the companion disagree and remain useful after this quest? |
| Game Master | Independent actors, location rules and consequences; narrator card | Can the world respond without deciding the player's action? |

Use profile scope to choose field guidance, opening count, depth, dialogue aims and review questions, not hardcoded scene scripts. Preserve `{{user}}` agency in openings; show follow-through after hypothetical cues in example blocks. Critique receives full labeled greetings and voice, not just a count; avoid passing all greetings to every digest consumer. Keep existing replacement eligibility and review boundaries. Profile-aware playtest scenario suggestions are distinct from running live replies.

### 6. Portable packages are data, not settings backups

Use a versioned JSON envelope with kind, format version, metadata, roots and definitions. Export only allowlisted definition fields and the complete dependency closure once. Never serialize extension settings, the active project, or loaded credentials. Show a plain-text preview of content and conflicts. Limit bytes before parsing, bound depth/counts/text, reject dangerous keys, executable fields, unknown versions and unresolved references. Validate the entire candidate library, then persist as one logical update. Cancel or failure leaves the prior library usable; report unconfirmed saves honestly.

Reuse dependencies with matching identity and content. For a differing or unavailable built-in dependency, preserve the packaged behavior via an explicitly previewed new custom copy, never a built-in replacement. Imported built-in roots become custom copies. Reuse identical custom dependencies; conflicting custom data defaults to fresh IDs with all internal links remapped, including parameter references. In-place custom updates require a separate explicit decision with affected profiles listed. No install automatically assigns a profile. Private project backups retain assignment and authoring data but do not install library definitions; absent dependencies require separate import or reassignment. Native exports include finished writing, not authoring metadata.

## Risks / Trade-offs

- **Definition drift during a run** → stop on revision mismatch, retain completed work and require a fresh action; this costs convenience but avoids permanent profile pinning.
- **Extra context or repeated stock examples** → scope first, bound input, sample once and preview; test with distinct sentinels. Prompt checks establish intent, not live model quality.
- **Stale tabs and restored settings** → persist the library as a distinct validated unit, keep explicit deletion state, check reload and recovery. No new cross-tab merge protocol.
- **Custom data treated as authority** → isolate trusted contracts, render text safely and enforce supported operations independently of generated prose. Keep media, connection and publication paths outside the profile engine.

## Migration Plan

1. Add optional library and character fields without rewriting projects on open. Before changing prompt routing, test existing settings, legacy concept artifacts, old runs, native imports and backups. Keep existing unrelated instruction keys and their reset behavior.
2. Preserve character-writing overrides as an editable Legacy Custom profile once per account, including relevant shared guidance. Keep original values available to old/unrelated callers. Unassigned legacy authors with overrides start there; otherwise use General Character, or Game Master for a narrator. Keep explicit missing IDs distinct. Do not recreate a deliberately removed migration copy. Preserve old in-progress runs on the legacy route until completion; new runs use profiles.
3. Enable selectors and portable packages with the shared resolver. Document the separation between personal library export and project backup. On rollback retain user library exports and pre-upgrade backups; restore the prior extension and compatible project copies rather than destructively converting metadata. No changes to native card format or live content require reversal.
