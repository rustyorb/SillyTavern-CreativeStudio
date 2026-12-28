# Proposal

## Why

**Characters → From picture…** rejects **Main connection** before the selected model sees the portrait, even when SillyTavern is already configured for vision through its DeepSeek connector. Authors should not have to duplicate that connection in a saved profile.

## What Changes

- Let authors create a character from a portrait through the active Chat Completion connection, including DeepSeek Flash, without another profile or key.
- Keep explicit profile selection authoritative. Preserve text-only generation and the existing avatar and appearance-reference workflow.
- Distinguish an unsupported connection or host from a provider rejecting an image. Never silently omit the picture or send it to a different model.
- Update setup guidance and prepare the feature for a versioned release after verification.

## Capabilities

### New Capabilities

- `portrait-character-creation`: Use the selected writing connection to read a portrait, create the character and handle unsupported or failed requests safely.

### Modified Capabilities

None.

## Impact

The structured gateway in `src/ai/gateway.js`, the From picture action in `src/ui/areas/characters.js`, their tests, user documentation and release metadata. Use SillyTavern's existing Chat Completion service. No new dependencies, direct provider calls, image-generation settings, project migrations or changes to roleplay and adjustment chat.
