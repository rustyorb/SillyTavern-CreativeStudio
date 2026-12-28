# character-authoring-profiles Specification

## Purpose

Let authors choose how Studio writes each character without changing how SillyTavern plays it or which connection performs the work.

## Requirements

### Requirement: Offer nine distinct built-in methodologies
Studio SHALL ship the nine named profiles below. Each SHALL shape planning, field directions, openings and critique for its intended play, rather than only changing the rating or displayed name.

#### Scenario: Write the same shrine keeper for different purposes
- **WHEN** an author previews the same short idea with General Character, SFW — Short Encounter and SFW — Living Character
- **THEN** General follows the brief without a mandatory plot, Short focuses on an immediate social objective, adaptation and resolution, and Living asks for independent interests, behavior across circumstances and evolving familiarity without forced crisis

#### Scenario: Distinguish adult experiences
- **WHEN** the project permits adult content and the author compares NSFW — Short Encounter, NSFW — Challenge Encounter and NSFW — Living Character
- **THEN** Short addresses attraction, initiative, boundaries, progression and aftermath without compulsory conflict
- **AND** Challenge adds setting-independent abilities, meaningful counterplay and different outcomes without assuming a specific game or overriding refusal
- **AND** Living develops everyday activity and adult intimacy together without requiring every interaction to become intimate

#### Scenario: Choose adventure or narration
- **WHEN** the author compares Adventure Encounter, Adventure Companion and Game Master
- **THEN** the first requests obstacles, limitations and alternative solutions without compulsory intimacy, the second sustained cooperation and independent goals beyond one quest, and the third a narrator role with multiple actors, world rules and consequences that leave player decisions open

### Requirement: Protect shipped profiles and support personal authorship
Studio SHALL allow inspection, duplication and export of shipped profiles but only application releases can change them. Authors SHALL be able to create a blank or composed profile, duplicate, rename, edit, export and delete their own profiles with persistent account isolation and confirmation for deletion.

#### Scenario: Fork a default
- **WHEN** an author duplicates a shipped profile, changes its direction and reopens Studio
- **THEN** the original is unchanged, the copy has a distinct identity and editable direction, and neither a settings reset nor an import can replace the original

#### Scenario: Protect other users and recover from failure
- **WHEN** saving a personal profile fails or the account changes
- **THEN** Studio does not report unconfirmed persistence and another account does not inherit the draft or library

### Requirement: Bind future assistance to the latest assigned profile
Studio SHALL offer profile selection before generation and on existing characters. Each new writing operation SHALL resolve the latest installed definition by stable identity. Changing a profile or assignment SHALL NOT itself generate text, rewrite existing fields, switch a live preset or change a connection.

#### Scenario: Update a shared definition
- **WHEN** two same-named characters have different assignments and the first profile is renamed and revised or updated by a release
- **THEN** after reload only the first character's next assistance uses the revised profile, with no snapshot approval required and both cards intact

#### Scenario: An assigned custom profile is missing
- **WHEN** an assigned profile is unavailable after deletion or project restore
- **THEN** Studio identifies the missing assignment and requires restoration or explicit replacement before profile-dependent generation, without selecting a namesake
- **AND** manual writing, ordinary export and unrelated tools remain usable

### Requirement: Preserve unassigned characters and prior customizations
Studio SHALL support old projects and native imports without requiring profile setup. Existing character-writing overrides SHALL remain available as editable legacy guidance without silently changing shipped definitions, duplicating on reload or resetting unrelated instructions.

#### Scenario: Upgrade with custom guidance
- **WHEN** a user with prior global character instructions opens an unassigned character twice
- **THEN** one editable Legacy Custom profile preserves the guidance, selecting a shipped profile excludes the legacy wording, and unrelated picture instructions remain available

#### Scenario: Start without overrides
- **WHEN** an unassigned ordinary or narrator card has no legacy guidance
- **THEN** General Character or Game Master respectively is offered without rewriting or publishing the imported card
