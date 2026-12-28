# character-authoring-modules Specification

## Purpose

Let authors reuse writing guidance across profiles, or supply an entirely independent methodology while retaining Studio's technical safeguards.

## Requirements

### Requirement: Maintain shared modules without modifying defaults
Studio SHALL offer inspectable, reusable, exportable and duplicable code-owned modules and allow authors to create, install, edit, rename, duplicate, export and delete custom modules. Built-ins SHALL NOT be editable, replaceable or deletable through user actions. Studio SHALL identify dependent profiles before a shared change and prevent unresolved deletions.

#### Scenario: Share a custom module alongside a built-in
- **WHEN** an author links a built-in and the same installed custom module in two profiles, then revises the custom module
- **THEN** both profiles use the new guidance on their next operation and the original built-in and unrelated profiles are unchanged
- **AND** deleting the custom module is blocked until its dependents unlink or replace it

### Requirement: Compose optional instructions by scope
An author SHALL be able to order and remove module links and provide local instructions. General, stage-specific and field-specific guidance, references, examples, parameters and blueprint sections SHALL be optional. Applicable guidance SHALL appear once in declared order, with later modules refining earlier ones and profile-local direction taking creative precedence.

#### Scenario: Target one field
- **WHEN** a module contains general, greeting and dialogue guidance and the author requests only a greeting
- **THEN** the request includes the general and greeting guidance but not example-dialogue-only material
- **AND** removing the module removes its contributions from new requests without affecting the author's local text

#### Scenario: Combine a role and an optional specialization
- **WHEN** a Living profile adds an abilities module then removes it
- **THEN** only the combined version includes its capability questions, examples and blueprint sections, and both versions retain the Living methodology

### Requirement: Allow zero inherited creative rules
A custom profile SHALL work with no modules and intentionally empty sections. Studio SHALL NOT silently insert shared craft, narrative style, obligatory conflict, secrets, dialogue rhythm or global character overrides. Technical output, supported targets, agency, author constraints, privacy and content requirements SHALL still apply.

#### Scenario: Independent minimalist writer
- **WHEN** a blank profile specifies only terse structured descriptions and leaves other guidance empty
- **THEN** premise, planning, writing and critique requests contain no implicit creative defaults in any message, still request the required structured output and honor the project's restrictions

### Requirement: Inspect effective instructions before sending
Studio SHALL provide a keyboard-accessible preview by task and field that distinguishes fixed requirements, ordered contributions, selected references, parameter guidance and permitted author context without a model request. Unchanged inputs SHALL yield the same prepared instructions and selections on submission.

#### Scenario: Compare a preview with submission
- **WHEN** the author previews a rewrite, reorders modules and previews again
- **THEN** the second preview shows the revised order and scope, and submitting it uses that composition without a second selection draw
