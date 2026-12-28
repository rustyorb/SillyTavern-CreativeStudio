# character-adaptation Specification

## Purpose

Let authors keep a recognizable individual across different worlds, bodies and relationships, and reuse each interpretation without mutating its source.

## Requirements

### Requirement: Select an adaptation mode for each operation
Studio SHALL offer Manual, Automatic and Reviewed independently of field editing policy. Manual SHALL require no model to compose or save. Automatic SHALL save a valid, unambiguous adaptation without a plan approval. Reviewed SHALL pause on an editable plan. Neither saving nor approving an edition SHALL generate a playable card, images or live changes without a separate request.

#### Scenario: Choose or override the default
- **WHEN** an author changes only an opening or immediate situation
- **THEN** Automatic is the default, whereas changes to species, world, relationship or a role with affected dependencies default to Reviewed
- **AND** the author can override either default without changing other operations or the field edit policy

#### Scenario: Use three paths for the same target
- **WHEN** the author creates a human edition manually, automatically and with review
- **THEN** Manual can succeed offline from available material, Automatic saves a valid result without a review stop, and Reviewed creates no edition until approval even in direct field mode
- **AND** all three preserve the source and expose the effective choices

### Requirement: Control what survives the change
Studio SHALL support preserving, adapting, removing, replacing and adding individual components with visible source, result, rationale for proposed transformations and unresolved decisions. Explicit author constraints SHALL outrank model suggestions. Structural conflicts SHALL block use. AI-assisted modes SHALL consider semantic consequences for active history, appearance, relationships, abilities, gestures, dialogue and lore rather than merely renaming the setting.

#### Scenario: Keep the person, change the premise
- **WHEN** a landlord becomes a temple visitor but species and voice are preserved
- **THEN** the temple edition retains the selected abilities and speech, and does not inherit the deposit negotiation or a shared history that only belonged to the apartment

#### Scenario: Reinterpret the same identity
- **WHEN** the author preserves pride in tea and loss of composure under praise but replaces supernatural longevity and excludes magic and fox physiology
- **THEN** the proposed human edition offers compatible age, history, gestures and examples, distinguishes a removed event from a former condition and exposes unresolved dependent material
- **AND** the original and the temple edition remain independently usable

#### Scenario: Conflicting protected facts
- **WHEN** a protected ability requires magic and an equally explicit setting rule forbids it
- **THEN** a detected conflict shows both facts and requires an author decision even in Automatic, rather than silently dropping a protected choice or saving contradictory material

### Requirement: Reuse an accepted edition across sessions
Studio SHALL persist the effective edition, its source revisions, local overrides and exclusions under a distinct identity. It SHALL be possible to derive another adaptation from it, change a situation without redoing settled decisions, and request another opening from the accepted edition without repeating adaptation analysis.

#### Scenario: Return to a human professor
- **WHEN** an author saves a human professor, reloads, writes a new opening and derives a neighbor edition
- **THEN** both operations start from the accepted human interpretation without a new species decision, and changing the neighbor's occupation leaves the professor intact

### Requirement: Protect adaptation decisions during failure and revision
AI adaptation SHALL use the configured writing route, permitted source and target data and project limits. Studio SHALL reject malformed transformations, stale approvals and superseded responses without modifying accepted content, switching modes silently or losing the last valid review. A failed subsequent card generation SHALL leave the saved edition reusable.

#### Scenario: Edit while comparing
- **WHEN** the selected base revision or explicit decisions change while a comparison is pending
- **THEN** Studio refuses the obsolete approval, explains what changed and offers a fresh comparison without applying part of the old one

#### Scenario: Cancel or receive an invalid operation
- **WHEN** a cancelled request returns late or a result targets an unrelated composition or attempts to change a locked fact
- **THEN** no new edition is installed and the prior valid work remains accessible to its original owner
