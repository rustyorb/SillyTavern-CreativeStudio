# Studio workflow verification

`npm run test` on Node v24.15.0: 370 tests, 369 passed, 0 failed, 1 skipped. The optional Deus ex Machina reference preset was absent. The suite includes project recovery, native export privacy, delayed saves, headless chat, shared pull/portrait cancellation and module boundaries.

## Isolated browser checks

Serve with `npm run test:browser:serve`. Use fresh Chromium contexts and the routes below under `/tests/browser/`. The shell uses the actual Studio components with simulated theme variables and icon widths. Host storage, SillyTavern, model and image responses were fixtures. Playwright restricted network traffic to the loopback fixture server. No unexpected host writes, model requests, off-server attempts, page errors or HTTP errors were observed in the final runs. No live account, paid model or physical device was tested.

- `studio.html?test` → PASS. Retry, cancellation, stale switches, browser recovery, snapshot and target failures, partial apply, privacy warning, collision refusal and ZIP drop. No model calls. The mixed plan attempted only its selected fake World Info and Quick Reply writes after successful preflight, none on blocked attempts.
- `studio.html?mira` → PASS. Edited Mira’s description, requested one joint card/lore move, failed a switch with both stores unavailable, retried and reopened Harbor. Downloaded and dropped its private ZIP with the original present. The copy showed the pending review. Approval changed both artifacts and left the original pending; one Undo restored both without reviving the preview. Failed server persistence blocked bulk apply. One scripted adjustment request, no live writes.
- `adjustment.html?test` → PASS. In a fresh tab, `adjustment.html?shipwreck` reloaded to Review ready. Enter on Apply changes followed by `fixture.verify()` verified one lore entry, the revised description and atomic Undo/Redo with zero requests or writes after reload.
- `scene.html` → `runSceneTests()` passed, including cancellation and provider failure. Fresh loads passed `runMoreMenuTests` for existing, absent, elsewhere, already-image, missing-key, provider-error and save-error without opening Studio. `runPortraitTests()` (dual), `runOpeningPortabilityTests()` (including the editor) and `runOpeningCorruptionTests()` passed.
- Additional Playwright checks on `studio.html`: Kit/Mira routing and field focus, late conversation replies, cross-project scene shortcut, namesake and mixed reviews, unsent input isolation (including saved state and ZIP), keyboard tools and deletion cancellation. At 390 px in light and dark fixture themes, Tab reached the end of a 45-project menu, and nested Escape restored focus one surface at a time.

## Full shell measurements

With Mira’s review open, Inspector closed and default fixture typography, these are `.cs-main.clientHeight` values in CSS pixels. Each exceeded half the viewport height. One workshop row, contained menus and no page-level horizontal overflow at all sizes. After dismissal the composer and review actions remained reachable. Toggling Project items and Inspector preserved the editor and typed text.

| Viewport | Advanced tools closed | Open |
| --- | ---: | ---: |
| 320×568 | 437 | 437 |
| 390×844 | 713 | 713 |
| 667×375 | 276 | 276 |
| 768×1024 | 925 | 925 |
| 1024×768 | 669 | 669 |
| 1440×900 | 800 | 800 |
