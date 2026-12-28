# Studio navigation

## Purpose

Make authoring destinations predictable across workshops, project items, keyboard shortcuts and character-specific actions.

## ADDED Requirements

### Requirement: Resolve the working character consistently
For character-focused destinations Studio SHALL use a valid explicit character, otherwise the current project's valid working character, otherwise its only character. It SHALL ask when multiple choices remain and offer creation or import when none exist. An explicit choice SHALL become the working character without creating a content undo step.

#### Scenario: Reach the same character by different routes
- **WHEN** an author opens Mira in a project listing Kit first, visits Pictures and enters Try a conversation from the editor, Home, navigation, keyboard shortcut or Find
- **THEN** each route identifies Mira, as do character-focused Help actions
- **AND** choosing Kit explicitly in the conversation picker makes Kit the working character for subsequent destinations

#### Scenario: Choose before acting
- **WHEN** the current project contains several characters but no valid working character
- **THEN** character-focused actions wait for a choice instead of targeting the first character
- **AND** the author can still browse the character list and project picture library without a choice

#### Scenario: Invalidate stale context
- **WHEN** a character is removed or the author replaces the active project
- **THEN** stale character, tab and playtest selections do not carry over, even to a namesake
- **AND** subsequent navigation uses only the destination project's valid choices, with no route changes inserted into Undo

### Requirement: Distinguish project and character scope
Studio SHALL separate workshop navigation, project item selection, character tabs and Inspector review. Character-specific operations SHALL identify their character. The project World and Pictures areas SHALL distinguish project-wide browsing from the current character's linked books and pictures.

#### Scenario: Switch scopes without losing context
- **WHEN** an author moves from Mira's World or Pictures tab to the corresponding project area
- **THEN** they can browse all project books or pictures, identify actions scoped to Mira and return to Mira without reselecting her

### Requirement: Focus the requested writing field
Studio SHALL offer contextual progress guidance without permanently repeating the tab navigation. Each progress action SHALL open the correct tab, reveal the control and focus it using the field's displayed name, including when its tab is already open.

#### Scenario: Navigate from another tab or within Write
- **WHEN** the author activates Scenario from another tab or from the top of Write
- **THEN** the Scenario input is focused and visible without manual scrolling or changes to its text
- **AND** activating First message does the same in Openings

### Requirement: Use the visible names of destinations
Instructions in Studio, Help, recovery messages and user documentation SHALL use the destination's current visible name. Where different scopes share a name, directions SHALL include enough context to choose the right control.

#### Scenario: Recover without guessing labels
- **WHEN** Studio directs an author to generation, checks, character pictures, linked lore or character export
- **THEN** the directions match Home, Generate with AI, Project checks, Pictures, World and Export & use as applicable
- **AND** they do not point to obsolete character tabs or confuse character Pictures with image provider settings
