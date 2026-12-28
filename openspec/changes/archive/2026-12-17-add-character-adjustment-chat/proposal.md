# Proposal

## Why

Moving backstory from a character description to a lorebook currently requires separate edits in different workshops. Authors need a single conversation where they can refine both sides of the move and review them together before removing anything from the card.

## What Changes

- Add **Adjust with AI** to the character editor. Save one conversation and one pending preview per character in the Studio project.
- Let authors ask questions, revise card text and greetings, and add or revise linked lorebook entries without leaving that conversation.
- Show the destination, trigger keys and complete before/after changes. Ask when the destination is ambiguous and offer to create and link a book when none exists.
- Require explicit approval even in hands-free mode. Apply the reviewed changes as one undoable edit or discard them together. Block stale or invalid edits without losing unrelated work.
- Keep existing per-field assistance, playtesting and live publishing separate. Do not export the conversation or pending edits with the card or lorebook.

## Capabilities

### New Capabilities

- `character-adjustment-chat`: Conversational editing and joint review of a character and its linked lorebook in Creative Studio.

### Modified Capabilities

## Impact

The change affects the character editor, AI writing requests, project persistence, proposal review, history and undo. Card and lorebook exports must preserve their existing formats. No new server API or dependency is proposed.
