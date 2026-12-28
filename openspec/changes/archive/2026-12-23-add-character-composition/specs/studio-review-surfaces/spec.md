# Spec Delta

## ADDED Requirements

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
