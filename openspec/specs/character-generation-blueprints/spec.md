# character-generation-blueprints Specification

## Purpose

Plan characters around their intended use before drafting fields, while keeping generated planning notes private and subordinate to the author.

## Requirements

### Requirement: Plan automatically within the concept stage
Studio SHALL generate one internal blueprint for the automatic main concept within the existing concept request, without an additional mandatory model call, editor or review stop. Profiles and their modules SHALL be able to contribute named sections with natural-language instructions without supplying executable logic or output schemas.

#### Scenario: Change the planning questions
- **WHEN** the same idea starts a Living Character run and an Adventure Encounter run
- **THEN** the former plans independent activities, relationships and behavioral range while the latter plans objectives, tactics, limitations and outcomes
- **AND** neither requires a user to edit or approve a blueprint before card drafting

#### Scenario: Add a custom section or use no modules
- **WHEN** a profile adds a section about public duties or an independent profile requests no extra sections
- **THEN** the former receives the requested section and the latter needs only the basic identity and summary, not built-in biography or conflict fields

#### Scenario: Missing required planning data
- **WHEN** the model omits a requested section and structured repair fails
- **THEN** Studio reports an incomplete planning step, does not create a partially planned character and leaves the step retryable

### Requirement: Use private planning context selectively
Studio SHALL keep the original brief separate from generated planning data and use compatible sections for drafting the card, openings, character-linked lore and critique. Private project saves SHALL preserve planning data by character identity. Native cards, shared lore, profile packages and live chat SHALL NOT contain internal planning records.

#### Scenario: Preserve an instruction absent from the premise
- **WHEN** a brief says the baker has no tragic past and the generated premise omits this instruction
- **THEN** the original constraint remains available through planning, full drafting and polish, and only the authored result belongs in shared card fields

#### Scenario: Restore a private project
- **WHEN** a saved project with two namesakes is restored as a copy
- **THEN** each blueprint belongs to its own copied character, and neither copy changes the original project's notes

### Requirement: Prefer current authorized facts
A blueprint SHALL NOT override a later edit, a locked fact, a different profile assignment or author-selected context boundaries. Studio SHALL omit stale or inseparable restricted planning material rather than use it as a hidden source for later writing. A missing blueprint SHALL NOT prevent working with an existing card.

#### Scenario: Remove a generated trait
- **WHEN** the author removes the planned fear of water and later develops an opening
- **THEN** neither the obsolete plan nor the original seed reinstates that trait in the request, while eligible current facts remain available

#### Scenario: Exclude an earlier field
- **WHEN** an earlier field containing a private fact is unchecked and the blueprint repeats that fact
- **THEN** the scoped request does not reintroduce the fact through the blueprint, brief, parameter derivation or reference matching

#### Scenario: Existing character has no plan
- **WHEN** the author develops a native import or a legacy character with only a concept
- **THEN** Studio uses permitted existing material, preserves populated fields and does not insert a mandatory blueprint call
