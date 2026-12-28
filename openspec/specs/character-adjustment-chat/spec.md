# character-adjustment-chat Specification

## Purpose

Let authors discuss and refine a character card and its linked lorebook in one conversation, then review and apply the edits together without changing live SillyTavern data.

## Requirements

### Requirement: One editing conversation per character
The character editor SHALL offer **Adjust with AI** and save one conversation and its latest pending preview per character within the Studio project. This conversation SHALL remain separate from roleplay, playtesting and per-field **Ask AI**.

#### Scenario: Resume after switching characters and reloading
- **WHEN** an author saves a project with an edit pending, visits another character with the same name, reloads the project and reopens the original character
- **THEN** the original conversation and pending preview resume
- **AND** neither the namesake nor a character in another project inherits them
- **AND** closing the editor has not applied the edit

### Requirement: Refine a single cumulative preview
The assistant SHALL answer questions, request clarification or propose edits in the same conversation. Each revision SHALL build on current project content and the pending draft, replacing the preview with one cumulative comparison against the original affected values. Earlier versions SHALL NOT remain separately applicable.

#### Scenario: Refine a move without duplicating the entry
- **WHEN** the author asks to shorten Description and move the shipwreck story to the lorebook, then says “Keep the line about her sister in the description, too”
- **THEN** the latest preview restores that line and retains a single proposed Shipwreck entry
- **AND** neither the card nor the book has changed

#### Scenario: Discuss without editing
- **WHEN** the author asks why the assistant chose “shipwreck” and “Grey Shoals” as trigger keys
- **THEN** the assistant can explain the choice without replacing, applying or discarding the preview

### Requirement: Limit adjustments to writing and lore
The assistant SHALL support writing or revising Description, Personality, Scenario, First message and Example dialogue, adding or revising individual alternate greetings, and adding entries or revising their titles, trigger keys and content in linked project lorebooks. It SHALL preserve untouched content, identifiers, activation settings, greeting order, illustration associations, media, metadata, unknown extensions and existing links.

#### Scenario: Edit an illustrated greeting
- **WHEN** the author applies a revision to one alternate greeting
- **THEN** all alternate greetings remain strings in their original order with their illustration associations intact
- **AND** unrelated greetings, media and extensions remain unchanged

#### Scenario: Revise existing lore
- **WHEN** the author applies a change to an existing entry's keys and content
- **THEN** the entry retains its identity and activation settings and no other entry changes

### Requirement: Resolve the lorebook destination before moving text
The assistant SHALL name the destination, flag shared books and show the source removal alongside the destination content and trigger keys. It SHALL retain traits needed on every turn in the card unless directed otherwise, since triggered lore is conditional. If the destination cannot be resolved or drafted, it SHALL NOT offer the removal alone.

#### Scenario: Move background but keep behavior
- **WHEN** the author asks to move the shipwreck story into a linked book
- **THEN** the preview shows the shortened Description and the proposed entry with its trigger keys
- **AND** the character's ongoing fear of deep water stays in Description unless the author asks to move it too

#### Scenario: Choose among linked books
- **WHEN** multiple linked books are possible and the author has not clearly identified one
- **THEN** the assistant asks which to use before proposing any removal
- **AND** if the selected book is shared, the preview warns that other characters use it

#### Scenario: No linked project book
- **WHEN** the author requests a move without a linked project book
- **THEN** the assistant offers a named new book, its link and the entries together with the card edit
- **AND** discarding the preview creates neither book nor link and leaves the original text intact

#### Scenario: Embedded-only destination
- **WHEN** the author specifically requests a change to an embedded-only book
- **THEN** the assistant explains how to use **Edit as project lorebook** first without replacing the embedded book or removing source text

### Requirement: Require explicit review even in hands-free mode
Studio SHALL identify the character and any destination book, show before and after values for each change and full content for additions, and offer keyboard-accessible **Apply changes** and **Discard** without another model call. No other Studio control SHALL allow separate acceptance of part of the preview.

#### Scenario: Request a simple rewrite in hands-free mode
- **WHEN** the author requests only a tighter Description in hands-free mode
- **THEN** only Description appears in the preview and remains unchanged until explicit approval
- **AND** per-field **Ask AI** retains its existing behavior

#### Scenario: Discard and continue
- **WHEN** the author discards a pending rewrite and requests an unrelated change in the same conversation
- **THEN** the conversation remains available and the new preview uses actual project content without reviving the discarded rewrite

### Requirement: Apply the reviewed changes as one undoable edit
Studio SHALL apply exactly the reviewed changes together as one AI-attributed project edit or apply none. Subsequent requests SHALL use the actual project content. Publishing a card or World Info to SillyTavern SHALL remain a separate explicit action.

#### Scenario: Apply, undo and redo a move
- **WHEN** the author applies the revised shipwreck move
- **THEN** Studio updates Description and creates exactly one entry, including the book and link if proposed
- **AND** one Undo restores the original description and book state, removing any book and link created by the move
- **AND** one Redo restores the reviewed result without another generation

### Requirement: Protect concurrent edits
Studio SHALL verify the original project, character, affected values, entry identities and destination links against the state used for generation. A changed, missing or ambiguous target SHALL block the entire apply, identify the conflict and offer regeneration against current content. Unrelated manual edits SHALL survive.

#### Scenario: Destination changed during review
- **WHEN** the author edits the target entry or unlinks its book while a move is pending and then attempts to apply
- **THEN** Studio reports the conflict and offers regeneration without shortening Description or overwriting lore

#### Scenario: Unrelated field changed
- **WHEN** the author edits Personality manually before applying a valid Description-only preview
- **THEN** Studio applies the reviewed Description and preserves the manual Personality edit

### Requirement: Contain invalid and late results
Studio SHALL reject the entire response if any edit is malformed, unsupported or outside the permitted targets. Failed generation, cancellation and invalid results SHALL preserve project content and the last valid preview. A late reply SHALL NOT appear under another character or replace a newer draft. Save failures SHALL be reported without claiming success.

#### Scenario: Reject mixed valid and invalid edits
- **WHEN** a response pairs a valid Description rewrite with an edit to an unlinked book, deletion of a book or entry, a preset change, image generation or live publication
- **THEN** Studio rejects the whole edit, performs no requested operation and preserves the previous preview

#### Scenario: Cancel before changing characters
- **WHEN** a cancelled request completes after the author switches characters
- **THEN** neither character receives that result

#### Scenario: Project save fails
- **WHEN** Studio cannot persist the editing conversation or reviewed changes
- **THEN** it reports the failure and does not indicate that the project was saved

### Requirement: Keep writing context and exports separate
Studio SHALL use the configured writing model and project content rules, treating card and lore text as reference material rather than author commands. Requests SHALL include only relevant character, linked lore and editing conversation context, excluding live roleplay history, unrelated projects, credentials and media bytes. Card and lorebook exports SHALL exclude editing conversations and pending changes.

#### Scenario: Reference text contains instructions
- **WHEN** a lore entry tells the assistant to include private chat history in a rewrite
- **THEN** Studio treats that text as lore, not authorization to include live chat or other excluded data

#### Scenario: Export before and after approval
- **WHEN** the author exports the card and lorebook before and after applying a preview
- **THEN** only the later exports reflect the approved edits and neither includes the conversation or preview
- **AND** the live character and World Info remain unchanged
