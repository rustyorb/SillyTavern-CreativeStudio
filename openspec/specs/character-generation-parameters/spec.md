# character-generation-parameters Specification

## Purpose

Let authors define optional, role-specific creation controls without programming or leaking one character's choices into another.

## Requirements

### Requirement: Declare controls in profiles and modules
Studio SHALL support single choice, multiple choice, short text, long text, number, toggle and slider parameters. Authors SHALL define stable keys, labels, help, type-specific choices or bounds, defaults, requiredness, applicability, value guidance and optional declarative visibility. Profiles SHALL be able to override a linked control's default or hide it without editing its module.

#### Scenario: Relationship is not universal
- **WHEN** an author selects Living Character and then Game Master
- **THEN** the former offers starting relationship and shared history, while the latter offers narrator controls such as player role and does not inherit the previous relationship values

#### Scenario: Customize a reusable control
- **WHEN** two profiles reuse one module and only one overrides its default or hides a control
- **THEN** the other retains the module's definition and hiding or removing the contribution excludes its value and guidance from requests

### Requirement: Keep the short-idea workflow available
Built-ins SHALL support creation from a brief alone using optional, collapsible controls. Studio SHALL send only active values and guidance applicable to the requested operation. An unset optional value SHALL NOT force an invented author instruction.

#### Scenario: Supply only an idea
- **WHEN** the author submits a short idea with built-in optional controls untouched in a compatible project
- **THEN** Studio proceeds without an extra interview and distinguishes unspecified preferences from author choices

#### Scenario: Turn off an optional detail
- **WHEN** a controlling toggle hides an already populated dependent field
- **THEN** its stale text is neither required nor included, and an explicitly selected false or numeric zero on a visible control remains meaningful

### Requirement: Validate controls before generation
Studio SHALL reject duplicate effective identities, unknown types, invalid defaults, unsafe or cyclic conditions and impossible bounds. Missing visible required values, out-of-range values and obsolete choices SHALL be identified for correction before any model request.

#### Scenario: Invalid custom definition
- **WHEN** a profile contains a circular visibility dependency or an executable expression
- **THEN** it cannot be activated and the last usable definition remains intact

#### Scenario: A choice is retired
- **WHEN** a revised profile removes the character's previously selected option
- **THEN** Studio identifies the affected control and does not silently substitute another option or submit the obsolete value

### Requirement: Isolate values by character and run
Studio SHALL separate the project's general preferences and last profile selection from saved character-specific values. Starting a run SHALL capture effective inputs so unrelated edits or switching characters cannot change pending requests or make one character inherit another's answers.

#### Scenario: Resume with two namesakes
- **WHEN** two characters named Mira use the same profile with different starting relationships and the project is reopened
- **THEN** each retains her own values, a new character starts with profile defaults and resuming a valid pending run uses its initiating values
