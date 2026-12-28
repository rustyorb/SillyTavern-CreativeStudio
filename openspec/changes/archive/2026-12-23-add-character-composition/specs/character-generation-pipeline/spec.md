# Spec Delta

## ADDED Requirements

### Requirement: Generate a separate character from a composition
Studio SHALL offer generation from a resolved composition or accepted edition with an optional situation and selected writing profile. It SHALL preserve authorized character facts independently of methodology and use a new project character identity, without replacing the source, requiring a whole-project build or assuming a live target.

#### Scenario: Write the same character for different experiences
- **WHEN** an author uses one accepted identity with Living Character and Short Encounter profiles
- **THEN** the two project cards use the same selected voice and identity but their respective planning and writing guidance
- **AND** neither inherits the source's live avatar link, editing conversation, scripts, managed illustrations or unrelated lore, and no publication or image request occurs

#### Scenario: Leave ordinary authoring alone
- **WHEN** the account library is unavailable and an author writes from a brief, edits a native card, uses From picture… or remixes two characters
- **THEN** no composition is required, the vision route still uses its selected portrait and remix still requests a distinct identity

### Requirement: Limit composition facts to authorized authoring context
Studio SHALL carry relevant accepted facts, dependencies and constraints through premise, concept, card, openings, requested linked lore and critique. It SHALL distinguish facts from writing instructions and illustrative examples, honor current edits, content limits and scoped field exclusions, and identify conflicts or oversized input before submission. It SHALL NOT inject private composition data into play or unrelated tools.

#### Scenario: Write without leaking the original premise
- **WHEN** a human edition excludes foxfire and a landlord relationship but retains the character's voice, and the original source examples, notes and an old plan mention those excluded facts
- **THEN** the effective drafting, opening, example, lore and critique requests preserve the applicable voice without reintroducing those source passages through a brief, reference match, derived plan or retry
- **AND** the critic sees the actual generated openings against the effective edition, not the unadapted source as mandatory truth

#### Scenario: Limit later assistance
- **WHEN** a character field has been edited or an earlier field excluded from a scoped request
- **THEN** obsolete or inseparable private context cannot restore removed information and an unchecked marker cannot trigger a reference indirectly
- **AND** Adjust with AI, simulated replies, live prompts and image tools receive no extra hidden composition context

#### Scenario: Respect constraints before spending a request
- **WHEN** the chosen profile conflicts with project permissions, a protected fact contradicts the author's brief or required material exceeds the supported request size
- **THEN** Studio identifies the conflict or contribution to reduce without silently discarding facts, changing settings or sending the invalid request

### Requirement: Bind drafting and recovery to the chosen edition
Studio SHALL bind each generation to the initiating project, accepted composition revision, inputs, profile and pending or created character. Gap filling, repair, retry and resume SHALL preserve applicable decisions, skip completed work and reject incompatible changes. Later upstream revisions alone SHALL NOT retarget a pinned run.

#### Scenario: Resume after partial drafting
- **WHEN** an opening fails, a shared voice gets an unaccepted revision and the unchanged run resumes after reload
- **THEN** only unfinished work runs using the original voice, completed edits remain and the same character receives the result without repeating adaptation or paying for an image

#### Scenario: Reject changed ownership
- **WHEN** the author changes the run's accepted basis, cancels, switches projects or replaces the target with a namesake before a response arrives
- **THEN** no late work attaches to the wrong edition or card and completed work is recoverable without a second character being created by the failed continuation
