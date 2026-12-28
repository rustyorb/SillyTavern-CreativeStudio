# character-profile-portability Specification

## Purpose

Let authors exchange complete writing profiles and modules safely without transferring personal working data or overwriting another library.

## Requirements

### Requirement: Export self-contained versioned packages
Studio SHALL export a single module, a profile including all its dependencies, or a collection with each shared dependency included once. Human-readable JSON SHALL distinguish format version, package kind, identity, author metadata, definition version and complete creative definitions including ordered links, instructions, preferences, sections, controls, references and strategies.

#### Scenario: Move a collection to a fresh account
- **WHEN** two profiles using one shared module are exported together and installed in a fresh compatible library
- **THEN** the shared dependency occurs once, both imported profiles reference it and the same inputs and selected examples yield equivalent writing direction without fetching external data

#### Scenario: Share a standalone module or independent profile
- **WHEN** an author exports an unlinked module or a zero-module profile
- **THEN** either can be installed alone and the profile gains no implicit links or creative defaults

### Requirement: Keep packages separate from private work
Studio SHALL export only selected library definitions and their dependencies, excluding character and project records, assigned answers, blueprints, sampled run state, chat, credentials, connection settings and media. A private project backup SHALL preserve project assignments without silently installing or overwriting account definitions.

#### Scenario: Compare share and restore paths
- **WHEN** an author exports a used profile, the native character and a private project backup
- **THEN** the profile contains parameter definitions but not that character's answers, the native character contains the authored result but no authoring metadata, and the private copy retains the assignment and private values
- **AND** opening that copy without its custom library requires explicit dependency restoration or reassignment before affected authoring requests

### Requirement: Review and validate before installation
Studio SHALL show package metadata, instructions, included dependencies and the intended changes before explicit confirmation. It SHALL validate the whole package as bounded declarative data, reject invalid or unsupported definitions and never execute instructions, scripts, macros or network actions on import. Cancellation, invalid data and failed installation SHALL NOT partially change the active library or assignments.

#### Scenario: Reject an unsafe or incomplete collection
- **WHEN** any definition contains executable behavior, unsafe keys, invalid controls, duplicate identities, missing dependencies, excessive size or an unsupported format version
- **THEN** the author sees the reason, no definition is installed and existing items remain usable

#### Scenario: Inspect and cancel
- **WHEN** an author opens a valid package containing markup and chooses Cancel
- **THEN** Studio displays inert text, makes no generation or external retrieval call and leaves the library unchanged

### Requirement: Resolve identity conflicts without silent replacement
Studio SHALL reuse identical dependencies, distinguish names from identity and preserve all shipped items. Imported built-in roots become editable custom copies. Differing dependencies SHALL offer independent copies with remapped internal links. Replacing a custom definition SHALL require a separate explicit decision showing dependent profiles. Import SHALL NOT automatically select or activate a profile.

#### Scenario: Same identity but different shared module
- **WHEN** an author imports a profile containing a changed module used by another profile and chooses a separate copy
- **THEN** only imported links and dependent control references point to the new copy and the existing profile retains its original module

#### Scenario: Choose a shared update instead
- **WHEN** the author explicitly approves an in-place custom module update after reviewing affected profiles
- **THEN** all listed dependents see the new version on their next action and existing character text is untouched

#### Scenario: Imported data claims a shipped identity
- **WHEN** a package differs from a local built-in with the same identifier
- **THEN** Studio never grants shipped status or overwrites the local version, and installation requires approval of a custom copy for the differing item
