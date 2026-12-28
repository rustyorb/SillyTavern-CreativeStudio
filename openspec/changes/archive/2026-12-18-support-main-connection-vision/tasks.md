# Tasks

## 1. Route portrait requests through the selected connection

Run `node --test tests/ai.test.js` for the checks in this group.

- [x] 1.1 Replace the blanket main-route refusal in `src/ai/gateway.js` with the host Chat Completion service for main image requests only. Extend the existing image test with a DeepSeek main connection and no profiles: assert the prepared text/image parts, active source and model, task budget, schema, non-streaming raw response, parsed result and main route metadata. Verify no profile call, settings mutation or `generateRaw` call. Document the host API and evidence in `docs/ARCHITECTURE.md` and `docs/COMPATIBILITY.md`.
- [x] 1.2 Preserve explicit profile precedence and text-only behavior. Assert Chat Completion profiles still receive image parts, text tasks retain their previous routes, and both Text Completion routes, a missing profile and missing main service fail before transmission with actionable guidance. Assert provider rejection neither discloses payload data nor triggers fallback.
- [x] 1.3 Bound preparation and sending with the existing timeout and cancellation handling. Assert cancellation during preparation prevents dispatch, in-flight timeout aborts the request, and invalid JSON allows only one repair retaining the image and original destination even when the active connector changes.

## 2. Verify character creation from the selected portrait

Use `npm run test:browser:serve` and the mounted Studio browser fixture in `tests/browser/` for this group.

- [x] 2.1 Exercise **Characters → From picture…** with an isolated portrait containing a metadata marker. Verify only the prepared image and task text reach the simulated vision service, no chat history or marker is sent, and one character opens with the returned fields and original avatar/reference. Check that no live character is published. Update `README.md` to describe both Chat Completion options and distinguish vision from image generation.
- [x] 2.2 In `src/ui/areas/characters.js`, guard the media save and project edit against unusable fields and stale operations. Verify blank or missing fields after repair, storage failure, cancellation, timeout, superseding requests and project changes do not add a character, attach project media or steal selection. Check setup failures and provider rejection display distinct recovery guidance.

## 3. Verify release readiness

- [x] 3.1 Check the actual SillyTavern DeepSeek request path with a non-sensitive test portrait and no profile, intercepting the outgoing request before provider transmission. Confirm the image survives host processing and the selected model is retained. Record host version and evidence separately from any explicitly authorized live vision check; do not claim model recognition from a fixture.
- [x] 3.2 Prepare the next unused minor version in `manifest.json`, `package.json` and both displays in `src/ui/app.js`. Run `npm run test` including `tests/version.test.js`, check `git diff --check` and validate the change with `openspec validate support-main-connection-vision --type change --strict --no-interactive`.

## Workflow follow-up

- Review and archive the verified change through OpenSpec, then confirm the new capability is present in the main specs.
- Submit the feature branch as a PR to the verified fork and check the exact head. After authorized merge, verify the default-branch commit, release from that commit with a fresh tag, and confirm the published release and tagged manifest agree.
