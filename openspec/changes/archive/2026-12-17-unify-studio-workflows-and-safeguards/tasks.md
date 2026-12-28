# Tasks

Use `design.md` for boundaries and `specs/<capability>/spec.md` for expected behavior. Numbers prefixed with # refer to the original review. Run focused regressions as each behavior lands. Serve the shared browser fixtures with `npm run test:browser:serve`; use the proposed `tests/browser/studio.html` full-shell fixture below alongside the existing adjustment and scene fixtures. Block live requests and use isolated fixture storage.

## 1. Protect project changes (#1, #13; project-persistence)

- [x] 1.1 Return consistent outcomes from `src/st/env.js` save and flush paths. Update `src/st/chat-scene.js` and affected mocks. Exercise server success, browser-only, both writes failing, no-op, retry and an unconfirmed initial load in environment/storage tests. Verify `tests/chat-scene-pipeline.test.js` refuses attachment without a confirmed server save.
- [x] 1.2 Tie save completion to the current project and edit generation. Add delayed-save tests for typing, a non-history adjustment update, concurrent flushes and project change; assert older completions cannot clear new edits or replace a new project's status and the latest revision is saved on retry.
- [x] 1.3 Guard New and switch in `src/ui/app.js`. Mount the real shell in `tests/browser/studio.html` with the existing fake host pattern and failing storage. Check Retry, Cancel, dismissal, explicit discard, stale confirmations, failed loads and superseded switches. Verify content, selection and Undo survive cancellation, and a failed initial save of a new project remains visible.
- [x] 1.4 Verify browser-only recovery before continued switching using `src/st/storage.js` and the normal project list/load path. Test an indexed recoverable revision, a cache-only project absent from the list, an unreadable index and a different loaded revision. Confirm only a verified copy permits acknowledged local continuation. Match README recovery instructions to the observed options.
- [x] 1.5 Route file picker, dropped project, project ZIP and SillyTavern character/scene replacement through the same gate in `src/ui/importer.js` and `src/ui/app.js`. Update `tests/importer.test.js` and the shell fixture to assert cancellation never resets or navigates, a late shortcut cannot hijack a newer selection, incoming save failures remain retryable and ordinary card import is still undoable.

## 2. Guard live changes (#2; live-application-safety)

- [x] 2.1 Make snapshot registration failures observable in `src/st/storage.js`. Extend `tests/storage.test.js` with failed file upload, missing project row, failed index read/write and successful fresh listing and restore. Verify no unrelated index rows disappear and failed writes are not presented as recoverable snapshots.
- [x] 2.2 In `src/ui/areas/project.js` describe each selected target and actual live backup coverage. With a mixed fixture, assert supported overwrite, creation and Quick Reply replacement are distinguished before confirmation, unknown lookup results require retry or exclusion, and deselection changes the executable plan. Align Help, README and `docs/ARCHITECTURE.md` with what the Inspector can restore.
- [x] 2.3 Require the current project's registered snapshot and current reviewed targets before running selected operations. Inject failed snapshot, missing listing, changed project and changed target during preflight. Assert zero live calls, Retry or Cancel, then exactly one call per selected step after successful retry. Check retained live backups and truthful partial-failure results without replaying successful steps.

## 3. Preserve backup integrity (#3, #4; project-portability)

- [x] 3.1 Validate original thread and preview ownership before rebinding a whole-project copy in `src/ui/importer.js` and `src/core/project.js`. In `tests/importer.test.js` import actual ZIP and JSON through `importAnyFile` against active and indexed ID collisions. Reload, review and approve in the copy only. Check discussion-only threads, namesakes, foreign IDs, ambiguous owners, stale lore, unknown collision status, legacy projects and native card isolation.
- [x] 3.2 Filter orphaned threads only in the cloned `src/core/bundle.js` backup. In `tests/bundle-playtest.test.js` delete one namesake, inspect the backup for both marker texts and Undo in the source. Check valid threads survive and `tests/formats.test.js` still excludes private and unapproved content from native files.
- [x] 3.3 Reject duplicate final bundle paths before replacement. Test identical, case-only, sanitized and truncated collisions for lorebooks, same-folder presets and Quick Replies; verify two distinct character basenames and separate directories still work. Inspect renamed books, native card links and manifest paths. Assert errors identify the conflicting items and produce no download or success history.
- [x] 3.4 Label full backups and explain native sharing in Home, the download dialog, generated bundle README and project README. In the shell verify the warning precedes building, cancellation downloads nothing and confirmation yields a re-importable private ZIP.

## 4. Resolve navigation consistently (#5, #7, #9, #10, #12; studio-navigation)

- [x] 4.1 Consolidate character resolution and route changes in `src/ui/app.js` and `src/ui/workspace.js` using `workingCharacter` and existing destination definitions. Extend `tests/pictures.test.js` and `tests/workflow.test.js` for explicit, working, sole, ambiguous and empty choices. Verify deletion cancels stale actions, project reset isolates selections, scene handoff stays on Pictures and route changes do not become content Undo steps.
- [x] 4.2 Connect Home, tree, palette, Help, keyboard shortcuts, Pictures, World and `src/ui/areas/playtest.js` to the same selection. In the full shell open Mira with Kit listed first; verify every character-focused entry point, explicit switch to Kit, scope labels, project library access and return. Delay a playtest response while changing characters and verify it cannot replace the new run.
- [x] 4.3 Make progress contextual in `src/ui/areas/characters.js` and target actual fields from `src/core/workflow.js`. Keyboard-test all basics including Scenario twice on Write and First message from another tab. Assert the input is visible, focused and unchanged, and typing does not cause refocus.
- [x] 4.4 Align visible destinations and directions in workshops, generator, importer, guide, Find and README. Cross-check Home, Generate with AI, Project checks, Pictures, World and Export & use against the rendered destinations, including a failed generation retry and a non-card image import. Keep provider Images distinct.

## 5. Make reviews discoverable (#6, #11; studio-review-surfaces)

- [x] 5.1 Clarify ordinary AI mode controls, notifications, Help and README. In both modes verify field assistance follows its existing policy while a pending adjustment never auto-applies on send or mode change. Check `tests/browser/adjustment.html?test` still passes.
- [x] 5.2 Derive adjustment indicators and Inspector links for `src/ui/character-library.js`, character tabs and `src/ui/inspector.js` without enqueuing proposals. Test namesakes, selection versus whole-project views, zero and mixed proposals, revisions and conflicts. Follow a link and verify complete long text, keys, destination and sharing warning; exercise keyboard Apply, Discard and Undo with no partial action, extra generation or live write.
- [x] 5.3 Keep the unsent message above the conditional tab in the identity-scoped character editor. In the shell type a marker, change tabs and return; inspect requests, persisted state, history and ZIP for absence of the unsent marker. Verify cancellation, failure, late completion after further typing, successful clearing and isolation on character/project change and close.

## 6. Keep the editor usable (#7, #8, #11; studio-shell)

- [x] 6.1 Reorganize secondary, advanced and destructive controls in the shell and character header using the existing kit. Verify all actions remain reachable once by keyboard, disabled states and shortcuts work, deleting names the target and cancellation preserves it. Update Help and README to match the new locations.
- [x] 6.2 Consolidate competing layout rules in `style.css` and constrain overlays. In the full shell at 320x568, 390x844, 667x375, 768x1024, 1024x768 and 1440x900 measure `.cs-main` with Advanced tools closed and open at default text size. Assert at least half the viewport height, one reachable navigation row on constrained screens, no page overflow and usable composer and review actions after dismissal.
- [x] 6.3 Handle Escape at the innermost surface before the shell. Check long project menus at 390px, nested tree menu and drawer, Advanced tools, Inspector overlay, modal and focused text input. Assert one dismissal per press, focus return, visible last item, keyboard access to offscreen tabs and no premature Studio close in light and dark fixture themes.

## 7. Restore module boundaries (#14; cross-cutting)

- [x] 7.1 Move the observable store into core, retain the UI hook and update runtime, background and test imports. Run `tests/store.test.js`, `tests/workflow.test.js` and `tests/chat-scene-pipeline.test.js` to verify sticky state, Undo, save subscriptions and background isolation without mounting Studio.
- [x] 7.2 Move shared media I/O and opening asset operations out of UI, retaining pure validators in core. Update live apply, illustration, NanoGPT, UI and fixture imports. Run media-related picture, opening, scene and NanoGPT suites; check byte validation, failed uploads and stale-target protection remain intact.
- [x] 7.3 Separate nonvisual character pull and portrait work from the picker and rendering code. Exercise `tests/st-pull.test.js`, `tests/portrait.test.js` and background chat fixtures without an editor. Verify guarded pulls, shared work and cancellation still behave correctly. Add a dependency regression for core-to-ST/UI and ST-to-UI imports and verify `docs/ARCHITECTURE.md` describes the resulting graph.

## 8. Verify the integrated authoring journey

- [x] 8.1 Run `npm run test` and the full-shell, adjustment shipwreck and scene browser fixtures. Follow Mira from editing through joint review, failed switch, retry, private ZIP re-import, approval, Undo and blocked bulk apply. Record results, skips and viewport evidence, distinguish fixture from live coverage and confirm no unexpected host writes or model requests.
