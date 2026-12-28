# Studio review surfaces

## Purpose

Show authors which AI edits need a decision and let them resume writing without unintentionally submitting private text.

## ADDED Requirements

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
