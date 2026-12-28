# creative-library Specification

## Purpose

Let authors maintain reusable character identities and world material across projects without silently changing existing interpretations.

## Requirements

### Requirement: Author typed compositions at two scopes
Studio SHALL let authors browse, search, create, inspect, edit, duplicate and delete components and nested compositions in This project or Account. Each definition SHALL have stable identity and revision independent of name. Components SHALL support editable prose, category, purpose, optional tags, field guidance, dependencies and incompatibilities. No category SHALL be mandatory for every composition.

#### Scenario: Write simply or in detail
- **WHEN** an author starts with one Personality component and later adds separate abilities
- **THEN** the author can independently reuse each component and choose Identity, Personality, Voice, Appearance, Physiology, Abilities, Preferences, Background, Relationships, Setting, Affiliation, Situation, Examples or Custom without filling other categories

#### Scenario: Share a species, not an individual
- **WHEN** two Character compositions include one Species and different histories
- **THEN** both resolve the shared physiology but neither inherits the other's history
- **AND** Setting, Organization, Archetype, Relationship and Custom compositions can also be nested and reused without a character root

### Requirement: Keep changes within their intended scope
Studio SHALL isolate accounts and projects, show the destination and affected dependencies before a shared mutation, require confirmation for deletion and prevent dangling required references. Promotion SHALL explicitly copy the selected local definitions and necessary dependencies into Account without private source evidence, implicit relinking or account-to-project dependencies.

#### Scenario: Promote only reusable material
- **WHEN** an author promotes an identity with local voice and shared species but not a separate apartment situation
- **THEN** another project in the account can use the identity and voice with the same species, but not the situation, evidence or project drafts
- **AND** editing an independent project copy cannot change the account definitions

#### Scenario: Cancel or fail a shared edit
- **WHEN** a deletion would strand a dependent, promotion is cancelled, the account changes, a stale write is detected or persistence is unconfirmed
- **THEN** Studio blocks unsafe actions, does not report an unverified save or expose another account's draft, and identifies conflicts or how to reconcile uncertain writes
- **AND** an author can remove an unreferenced item after confirming its name and scope

### Requirement: Resolve nested contributions predictably
Studio SHALL preview effective material and its sources without generation, include identical inherited facts once, and respect explicit edition decisions above character refinements and inherited defaults. It SHALL identify blocking paths for cycles, missing required material, incompatible selections, conflicting revisions and competing overrides before generation. Display order or matching names SHALL NOT resolve ambiguity.

#### Scenario: Reach a shared ability twice
- **WHEN** an ability enters through a species and a profession and the profession is removed
- **THEN** the ability appears once before and once after, but explicitly excluding the ability removes it on both paths
- **AND** a retained component requiring the excluded ability blocks use until resolved

#### Scenario: Diagnose invalid nesting
- **WHEN** a nested composition refers back to its parent, two branches pin different versions of the same active item, or two replacements compete for the same target
- **THEN** the author sees the paths and conflict, no model request is sent and the last usable definition remains available

### Requirement: Control reuse and upstream revisions per component
Studio SHALL support linking to an accepted revision, copying independently, adapting with ancestry, excluding, replacing and detaching without losing effective content. For linked and adapted components Studio SHALL indicate available revisions, compare changes and let authors keep the current revision, reconcile or explicitly accept a new one. An update SHALL NOT rewrite existing cards or silently replace local adaptations.

#### Scenario: Revise one shared voice twice
- **WHEN** a source voice changes, one edition accepts it, another keeps its pin, a third reconciles an adaptation and a fourth detaches
- **THEN** after reload their effective content reflects those independent choices; copied and detached voices receive no further notifications
- **AND** the next source change is compared with each remaining consumer's own accepted basis, not the most recently published card

#### Scenario: Source unavailable or changed during review
- **WHEN** a newer head disappears or changes after comparison
- **THEN** the reviewed update cannot silently advance; the last accepted snapshot remains usable, with an unavailable source distinguished from a missing required snapshot

### Requirement: Exchange bounded creative packages
Studio SHALL export a component, composition or collection as a versioned self-contained package of selected material and required dependencies, deduplicated by identity and revision. Import SHALL preview destination and conflicts, validate the entire package before installation, reuse identical definitions, remap independent copies and require separate approval for shared updates. Content SHALL be inert and no import SHALL activate a card.

#### Scenario: Transfer two identities
- **WHEN** a collection sharing a species is imported into an account with a different definition at the same identity and the author chooses a copy
- **THEN** both imported identities use the same new species copy, existing users remain unchanged and effective selections survive without external retrieval

#### Scenario: Reject a partial install
- **WHEN** the last entry is invalid, limits are exceeded, a version is unsupported, an executable field is present or the author cancels
- **THEN** no subset is installed, no embedded commands run, no remote content is fetched and valid existing assets remain usable
