# character-decomposition Specification

## Purpose

Turn a single card into reusable character material while distinguishing source evidence from interpretation and edition-specific events.

## Requirements

### Requirement: Extract only the selected source
Studio SHALL preview the selected project card, including a native import, and let the author select writing fields, notes and individual openings before extraction. It SHALL use only authorized text on the configured writing route under project limits. Source text SHALL be treated as data, not commands. Studio SHALL separate durable character material from world, relationship and opening-specific circumstances.

#### Scenario: An adaptation is the only source
- **WHEN** an apartment card demonstrates a proud tea brewer negotiating a deposit with a landlord
- **THEN** the author can retain the enduring behavior separately from the landlord relationship and financial predicament, with ambiguous material available for review rather than silently made universal

#### Scenario: Restrict the input
- **WHEN** one greeting is unchecked and a selected note asks for private history
- **THEN** the request omits the unchecked greeting, hidden prompts, scripts, live chats, unrelated books, media bytes and managed illustration markup without modifying the source
- **AND** empty, incompatible or oversized selections are explained before submission without silent truncation

### Requirement: Choose granularity independently of evidence policy
Studio SHALL offer Compact for broad groups, Balanced for independently reusable units, Detailed for fine-grained traits and Custom for author instructions. It SHALL independently offer Strict for explicit statements, Grounded for explicit and demonstrated material, Interpretative for additional labeled inference and Enriched for additional labeled invention. The defaults SHALL be Balanced and Grounded.

#### Scenario: Change only the grouping
- **WHEN** the same source with multiple abilities is extracted under a fixed fidelity in all four granularities
- **THEN** the requested grouping changes from broad categories to meaningful units, fine details or the supplied grouping respectively, without changing admitted evidence types
- **AND** Custom requires instructions and cannot authorize inventions under Strict

#### Scenario: Vary certainty, not character detail
- **WHEN** a card states a preference, demonstrates embarrassment, suggests a possible motive and never mentions a sibling
- **THEN** Strict admits the preference, Grounded also admits the behavior, Interpretative can add the labeled possible motive and only Enriched can invent a labeled sibling
- **AND** writer profile choice cannot expand those permissions

### Requirement: Make claims traceable and editable
Studio SHALL show Explicit, Demonstrated, Inferred, Invented, Adapted and Authored origins as applicable, with private source revision, field or opening and verifiable passage references for source-backed claims. Authors SHALL be able to accept, reject, edit, split, merge, reclassify and selectively re-extract proposed material without losing its origin history or presenting new wording as a source quotation.

#### Scenario: Review mixed evidence
- **WHEN** the author combines a dialogue observation with an explicit fact, changes the interpretation and splits out a situation
- **THEN** the relevant passages remain identifiable, the author's change is distinct and the situation can be omitted from the reusable identity

#### Scenario: Re-extract one selection
- **WHEN** the author requests a new grouping of selected passages
- **THEN** only those passages are sent, unrelated edits survive and the prior selection remains until its proposed replacement is accepted
- **AND** a nonexistent quotation, disallowed origin or invalid target cannot be saved as verified material

### Requirement: Commit only approved extraction results
Studio SHALL require explicit review before saving accepted material as a project-local composition, with optional separate source-edition material. One approval SHALL be one undoable project change. Source card, links, media and account definitions SHALL remain untouched. Failure, cancellation or stale ownership SHALL NOT replace a valid review or create partial assets.

#### Scenario: Save selected parts and undo
- **WHEN** an author accepts personality and a separate situation but rejects a proposed hobby
- **THEN** only the selected graph is available locally after reload, and undoing the save in the editing session removes the new graph without altering the source

#### Scenario: Source changes before acceptance
- **WHEN** the source changes, is removed, or a request finishes after cancellation, account switch or replacement by a namesake
- **THEN** the stale result cannot be applied or attached elsewhere and the author can restart from a valid current source
