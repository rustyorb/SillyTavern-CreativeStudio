# Tasks

Use failing regressions first. Run focused files with `node --test` and serve browser fixtures with `npm run test:browser:serve`. Use isolated test settings, synthetic cards and captured requests, never live accounts or billable generation. New file names below are proposed locations.

## 1. Library identity and compatibility

- [x] 1.1 Add the typed profile/module registry and definition validator in `src/ai/authoring-library.js`. Verify in `tests/authoring-library.test.js` that a custom item or restored backup cannot shadow, mutate or delete a built-in, and duplicate labels resolve by ID.
- [x] 1.2 Add custom library persistence and one-time legacy override adoption beside `src/st/prompt-store.js` and `src/st/studio-settings.js`. Extend `tests/studio-settings.test.js` for reload, account changes, failed save, stale backup recovery, intentional deletion without resurrection, untouched unrelated keys and no connection-profile registration.
- [x] 1.3 Add optional project and character authoring metadata in `src/core/project.js`. Verify undo, save/reopen, different assignments for namesakes, current revision after rename, fallback for unassigned legacy/narrator cards and actionable missing-ID errors without blocking manual edits or export.
- [x] 1.4 Document the distinction between authoring, chat and connection profiles and legacy behavior in `README.md`; verify each upgrade path against the preceding fixtures.

## 2. Composition and independent profiles

- [x] 2.1 Build the pure scoped resolver in `src/ai/authoring-context.js`. Test a linked built-in and custom module in two profiles, later edits, ordering, unlink, local precedence, duplicate IDs and blocked deletion with named dependents in `tests/authoring-context.test.js`.
- [x] 2.2 Split technical contracts from creative defaults on both sides of `src/ai/tasks.js` requests. Extend `tests/prompts.test.js` and `tests/dialogue.test.js` to prove zero-module/empty sections omit default craft, stock premise, secret and dialogue rules, while output shape, macros, rating, voice, author locks and unrelated editable tasks survive.
- [x] 2.3 Add profile and module library views alongside `src/ui/prompt-settings.js` with inert inspection, new, duplicate, compose, edit, rename, delete and dependency warnings. Verify in `tests/browser/authoring.html` that keyboard-only users can fork, save and reopen independent and linked definitions, cancel deletion and never edit a built-in. Document the two creation paths in `README.md`.

## 3. Parameters and reference selection

- [x] 3.1 Implement profile/module control validation and value resolution in `src/ai/authoring-parameters.js`. Cover all seven types, invalid bounds/options, duplicate keys, invalid visibility dependencies, removed options, hidden defaults, zero and false with `tests/authoring-parameters.test.js`.
- [x] 3.2 Render collapsible type-specific controls, profile overrides, visibility and manual selections in the editor and generator. Verify the browser fixture can submit just an idea, blocks invalid visible inputs before requests, drops hidden guidance and restores distinct values for two characters without leaking them via `lastDials`. Document authoring a conditional control.
- [x] 3.3 Add local group filtering and sampling in `src/ai/authoring-references.js`. Test always, manual/none, distinct random N, oversubscribed pools, weighted intervals with controlled draws, literal keyword matches, empty pools, excluded source facts, invalid weights and zero retrieval calls in `tests/authoring-references.test.js`.
- [x] 3.4 Add knowledge/example group editing, contribution labels and bounded request preparation. In the browser fixture verify group selection by stage and field, inert example text, useful oversized-input errors with no submission and local preview matching the prepared selection. Document strategies and supported size limits.

## 4. Role-specific writing and evaluation

- [x] 4.1 Author shipped modules and profiles in `src/ai/authoring-defaults.js`. In `tests/authoring-defaults.test.js` verify the exact nine-profile inventory, resolving every module and section, no mandatory extra answers and no source-game dependency. Document the profile chooser and role differences.
- [x] 4.2 Cover General Character, SFW — Short Encounter and SFW — Living Character using the same shrine keeper brief. Compare prepared premise, blueprint, field and critique instructions for distinct objectives, observable decisions, shared history versus temporary situations, initiative outside a specialty and no imposed crisis.
- [x] 4.3 Cover NSFW — Short Encounter, NSFW — Challenge Encounter and NSFW — Living Character. Assert ordinary adult interaction has no compulsory contest, only Challenge requires counterplay and differentiated outcomes, and Living covers ordinary and intimate contexts, boundaries and redirection.
- [x] 4.4 Cover Adventure Encounter, Adventure Companion and Game Master. Verify obstacles and alternative resolutions, traveling companion goals after a quest, and narrator identity with multiple actors and world consequences respectively. Check the actual role of the resulting project artifact.
- [x] 4.5 Enforce role compatibility in `src/core/content.js` and authoring preflight. Extend `tests/prompts.test.js` for SFW narrowing, incompatible adult choices blocked before generation and no implicit change to project, other characters or image rating. Document the explicit project-level choice.

## 5. Blueprint and run lifecycle

- [x] 5.1 Replace automatic concept planning in `src/ai/tasks.js` and `src/ai/pipeline.js` with validated section output plus a compatible summary. Extend `tests/pipeline.test.js` to compare independent, custom and composed plans, reject omitted required sections after repair, count calls and verify no extra review or planning request. Preserve standalone multi-candidate selection.
- [x] 5.2 Keep the initiating brief distinct from the generated premise and bind the blueprint to its authoring basis. Trace an omitted negative constraint through card, lore, openings and critique; test manual trait removal, reassignment, absent plan, partial fill and unchecked sources in `tests/pipeline.test.js` and `tests/field-context.test.js`. Document private planning and invalidation.
- [x] 5.3 Capture effective inputs, revision checks and reference selections per run. Exercise `newRun`, step retries, field recovery, gateway repair, persisted resume and fresh runs with a controlled selector; verify no redraw, no pending request on incompatible revision and successful legacy-run continuation without a new blueprint.
- [x] 5.4 Integrate the picker and prepared requests into `src/ui/generator.js` and `src/ui/ai.js`. Verify preview versus actual system/user/schema inputs, stale-preview invalidation, switching projects mid-request, cancellation, preserving completed work and no automatic paid retries in browser and pipeline fixtures.

## 6. Authoring routes and critique

- [x] 6.1 Connect standalone ideation, expansion, field rewrite, extend, variants and openings in `src/ui/areas/characters.js` and `src/ui/field-context.js`. Test field-specific guidance, speaker voice, additions, variant review, meaningful alternate instructions and configured opening counts in both manual and pipeline requests, including output validation and preservation of old greetings.
- [x] 6.2 Thread the result profile through `src/ui/character-remix.js` and `src/ai/remix.js`, and writing direction through the portrait launcher. Verify locks, minimums and untouched source cards in `tests/remix.test.js`; verify name/description only, image retention, repair routing and no extra calls in `tests/browser/portrait-tests.js`.
- [x] 6.3 Integrate `src/ui/character-adjustment.js` and scenario suggestions in `src/ui/areas/playtest.js`. Verify review remains mandatory, cancellation and ownership checks hold, and scenario guidance reaches neither simulated user turns nor live chat, image generation or preset installation. Extend adjustment and `tests/bundle-playtest.test.js` fixtures.
- [x] 6.4 Give both critique routes scoped full labeled greetings, linked lore, brief, role criteria and voice instead of the count-only digest. Use alternate-only defects and unusual voice markers in `tests/prompts.test.js` and `tests/pipeline.test.js`; verify oversize rejection, no unsupported array overwrite, existing-card review and eligible new-card fixes. Document which actions consume profile guidance.

## 7. Package exchange and private data

- [x] 7.1 Add versioned definition-only serialization in `src/ai/authoring-packages.js`. Test single module, independent profile, shipped root and collection with one dependency shared twice in `tests/authoring-packages.test.js`; compare equivalent prepared instructions after clean import and assert no private sentinels.
- [x] 7.2 Validate bounded inert packages and prepare an atomic import plan. Verify unsupported versions, unsafe keys, scripts, missing or duplicate IDs and oversized input leave no partial writes. Test identical reuse, built-in conflicts, distinct-copy link/control remapping and explicit custom updates with impacted dependents.
- [x] 7.3 Add package preview, download and import decisions to the library. Exercise actual file round trips, cancellation, save failure, inert markup, no external retrieval, no automatic activation and successful reload in the browser fixture. Document dependency conflicts and private backup differences.
- [x] 7.4 Check `src/core/bundle.js` and native export paths with seeded private values in `tests/bundle-playtest.test.js`. Verify restored copies preserve assignments, answers and scoped plans without installing definitions, missing libraries require resolution, and native JSON, PNG, CHARX and World Info exclude internal records while retaining approved prose.

## 8. Cross-feature verification

- [x] 8.1 Run `npm run test` and `git diff --check`; confirm full-suite success and no whitespace errors. Exercise the integrated browser flow from profile import to generation, reload, shared module update, manual correction, critique and export at desktop and constrained widths; verify keyboard focus, no cross-character leakage and no live writes.
- [x] 8.2 Review the effective request comparison for all nine profiles, a zero-module writer and a mixed custom composition against the design matrix. Verify positive and absent instructions, not just profile names. Report fixture coverage separately from any separately authorized live-model quality evaluation.
