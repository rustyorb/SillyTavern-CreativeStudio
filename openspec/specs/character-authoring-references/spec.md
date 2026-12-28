# character-authoring-references Specification

## Purpose

Give writers targeted knowledge and varied examples without sending entire libraries or changing inspiration halfway through a generation.

## Requirements

### Requirement: Separate knowledge and illustrative examples
Studio SHALL allow named groups with a description, entries, use guidance, applicable stages and fields, and a selection strategy. Requests SHALL distinguish knowledge and illustrative examples from instructions and author facts. Excluded groups SHALL NOT contribute entries, selection cues or directives.

#### Scenario: Do not turn examples into required facts
- **WHEN** a personality example mentions a sailor and a knowledge group applies only to lore
- **THEN** a personality request identifies the sailor as illustrative rather than assigned biography, contains no lore-only text and requests no copying of the example

### Requirement: Select applicable entries locally
Studio SHALL support Always, Random N, Weighted random N, Keyword matching and Manual without retrieval calls. Random modes SHALL sample distinct entries without replacement up to the eligible count. Weights SHALL be finite and positive. Keyword selection SHALL use case-insensitive literal matching against authorized initiating context only.

#### Scenario: Select all or sample a small pool
- **WHEN** Always or Random N with N larger than the pool is used
- **THEN** every eligible entry appears once and no unrelated entry fills a gap

#### Scenario: Weight selection
- **WHEN** two entries have weights one and three and one item is requested
- **THEN** the latter receives three times the selection probability of the former, and invalid weights are reported before generation

#### Scenario: Match only permitted input
- **WHEN** a keyword is present only in an unchecked field or generated later in a run
- **THEN** it does not activate that group for the scoped request, while a matching keyword in the permitted initiating brief does

#### Scenario: Choose manually or leave empty
- **WHEN** the author selects two entries manually or explicitly selects none
- **THEN** only those entries or no entries respectively are supplied, without automatic substitution or another model call

### Requirement: Preserve choices throughout one run
Studio SHALL keep the applicable selections for one run across stages, gap filling, retries, repair and resume after reload without crossing field exclusions. A new generation can draw afresh. Incompatible library changes SHALL stop continuation with an explanation rather than silently changing the selections.

#### Scenario: Resume after a failed opening
- **WHEN** a card used a sampled cue, opening generation failed and the unchanged run resumes after reload
- **THEN** eligible opening requests reuse the original cue and a critique-only group stays absent until critique

#### Scenario: An entry disappears
- **WHEN** a selected entry is removed before resume
- **THEN** no changed continuation is submitted, completed results remain accessible and the author can initiate a new run with current definitions

### Requirement: Bound reference input
Studio SHALL reject invalid group configuration and identify oversized contributions before submission rather than silently dropping instructions or author requirements.

#### Scenario: Reference budget exceeded
- **WHEN** selected examples exceed the supported request budget
- **THEN** Studio identifies the affected group and sends nothing until the input is reduced
