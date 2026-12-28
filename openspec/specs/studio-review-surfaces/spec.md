# studio-review-surfaces Specification

## Purpose

Show authors which AI edits need a decision and let them resume writing without unintentionally submitting private text.

## Requirements

### Requirement: Explain the scope of AI editing modes
Studio SHALL describe direct editing and proposal review as policies for ordinary field assistance. Mode controls, confirmations and Help SHALL make clear that Adjust with AI always requires review and that approving an adjustment does not publish to SillyTavern.

#### Scenario: Use both assistants in direct mode
- **WHEN** an author uses a direct field rewrite and then requests a change through Adjust with AI
- **THEN** the field rewrite retains its ordinary behavior and the adjustment waits for explicit approval even if the mode changes again

### Requirement: Lead authors to the owning review
Studio SHALL mark outstanding adjustments on the correct character tile and Adjust with AI tab. The Inspector SHALL distinguish them from ordinary proposals, link to the owning character's review, and not imply there is nothing to review when a matching adjustment is pending. Revisions SHALL replace, not duplicate, an outstanding review.

#### Scenario: A pending adjustment is the only review
- **WHEN** one of two same-named characters has a pending adjustment, the author leaves its tab and opens the whole-project Inspector
- **THEN** one adjustment link opens the correct character's full review even with zero ordinary proposals
- **AND** the other character's tile, tab and selection-specific review list do not claim that adjustment

#### Scenario: Two types of review coexist
- **WHEN** an ordinary proposal and an adjustment are both pending and the author resolves one
- **THEN** the other remains individually discoverable and only the resolved item's indicators disappear

### Requirement: Preserve one complete decision
Studio SHALL show complete before and after text, additions and applicable destination, trigger keys and shared-book warnings at the owning review. Inspector links SHALL NOT accept, discard or split adjustments. Only the owning review SHALL offer keyboard-accessible approval or discard of the whole preview, without generation or live publication.

#### Scenario: Review a joint move
- **WHEN** the author follows the Inspector link for a long card-to-lore move
- **THEN** they can read both sides and all proposed keys, apply both as one undoable edit or discard both
- **AND** Undo does not revive a consumed preview and a conflicting preview cannot be applied

### Requirement: Protect unsent composer text
Studio SHALL retain an unsent adjustment message across tab changes within the same character editor session. It SHALL isolate drafts by project and character and exclude unsent text from generation, persisted data, history, backups and exports. A successful send SHALL clear only the submitted text.

#### Scenario: Consult another tab while writing
- **WHEN** an author types a message, opens Write to check a detail and returns without sending
- **THEN** the exact text is available with no request or saved conversation turn
- **AND** the text never appears under another character, another project or a newly opened Studio session

#### Scenario: A reply arrives during composition
- **WHEN** a request fails, is cancelled, or completes after the author types a different message
- **THEN** the current unsent text remains intact and no late response reopens a dismissed review or updates another character

### Requirement: Count distinct pending decisions consistently
Studio SHALL use the same project-wide inventory for review totals in the shell, collapsed Inspector rail, Review tab and All filter. It SHALL distinguish field proposals, adjustments, extractions and reviewed adaptations. Selection and owner indicators SHALL reflect only matching work. A revision notice, unsent input or a running request SHALL NOT count as a pending approval.

#### Scenario: Mix decisions and notices
- **WHEN** a project has a field proposal, an adjustment, an extraction and an adaptation review plus an available upstream update
- **THEN** each project total shows four decisions, each is discoverable once, the notice is separate and revising the extraction does not inflate the count
- **AND** resolving one removes only that decision and the remaining work cannot be hidden behind a false empty state

#### Scenario: Only a library review remains
- **WHEN** the only pending decision belongs to a project adaptation with no card yet
- **THEN** it appears under All and the owning library item, never under an unrelated working card, and a filtered empty view offers a route to All
- **AND** a covering Inspector drawer does not obscure the owning review on navigation

### Requirement: Review and save at the owner
Inspector SHALL link to the exact **Review extraction** or **Review adaptation** surface without providing a second approval path. The owner SHALL show source, destination, full relevant evidence or before/after content, selected decisions and unresolved conflicts. **Save composition**, **Save adaptation** and **Discard** SHALL act on that review only, without generation or live publication. Direct field editing SHALL NOT bypass required review.

#### Scenario: Resume with duplicate names
- **WHEN** an author leaves a review, returns after saving and reloading and opens it from Inspector with two identically named sources
- **THEN** the correct comparison and saved selections appear, ambiguous rows are visibly distinguished, and the author can edit choices or discard by keyboard
- **AND** a stale target blocks saving, identifies the conflict and offers a way to restart without partial changes

#### Scenario: Apply once without affecting another review
- **WHEN** an author saves an approved selection while an adjustment is pending on the same card
- **THEN** the new material is committed together as one undoable project edit, the consumed review is not applicable again, and the adjustment keeps its independent approval and discard behavior
- **AND** cancelling or discarding a composition decision never deletes the source or publishes a card

### Requirement: Explain waiting and recovery
Studio SHALL distinguish unsent instructions, active analysis, pending approval, saved edition and card generation. It SHALL provide accessible progress and cancellation, prevent duplicate submissions and preserve recoverable work on failure. Only submitted data and explicit saved review choices SHALL enter persisted review state.

#### Scenario: Cancel while editing
- **WHEN** an author cancels analysis or a provider fails while a previous valid review exists
- **THEN** the previous review remains available, no late response reopens a dismissed surface, and the author sees whether to retry analysis or resume an already saved edition
- **AND** unsent instructions are not submitted, persisted or transferred to another owner
