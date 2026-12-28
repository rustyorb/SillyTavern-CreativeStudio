# studio-navigation Specification

## Purpose

Make authoring destinations predictable across workshops, project items, keyboard shortcuts and character-specific actions.

## Requirements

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

### Requirement: Use one Creative Library destination
Studio SHALL expose **Creative Library** in Advanced tools, Find and Help as the same workspace, distinct from Project items, Characters, World and Character Profiles. It SHALL show This project or Account, default to the character view and offer search and type, scope and tag filtering without changing the working card or creating an undo step.

#### Scenario: Browse before creating a card
- **WHEN** an author enters from an empty project or with several potential working characters
- **THEN** browsing requires no card choice, the empty library offers creation, import or directions to decompose a card, and no search results offers clearing filters
- **AND** opening an identity reveals its components, references, revisions and available project adaptations without selecting a namesake card

#### Scenario: Follow consistent directions
- **WHEN** an author follows Find, Help, recovery guidance or the quick start
- **THEN** Creative Library identifies reusable assets, Character Profiles identifies writing methodology, Project items identifies current project artifacts and World remains the lorebook destination
- **AND** no new destination displays an unassigned shortcut or takes an existing Alt+1 through Alt+8 binding

### Requirement: Use contextual creation and return paths
**From composition…** in Characters and the Project items character creation menu SHALL enter the same picker. **Decompose character…** in Character tools SHALL name the exact source. **Create adaptation…** on a composition SHALL use that base. Routes SHALL retain valid return context and distinguish saving a definition from generating or publishing a card.

#### Scenario: Take the short path
- **WHEN** an author starts From composition… with a usable identity, adds a situation and chooses a profile
- **THEN** Generate card is reachable without opening the component tree or defining every category, success opens the new card in Write and cancellation creates no placeholder
- **AND** creation from a brief, a blank character, a picture, an imported card or a remix remains reachable

#### Scenario: Return after inspection
- **WHEN** an author inspects a dependency from a filtered list or returns from decomposition to a source card
- **THEN** the valid list query, item and focus or the source card and tab are restored; browsing alone does not change the working character
- **AND** project replacement, source deletion or account change invalidates stale returns instead of targeting another item by name

### Requirement: Make editing scope and persistence clear
Studio SHALL identify the affected scope and target before saving, promoting, replacing or deleting a definition. Account save outcomes SHALL be separate from project save status. Leaving unsaved changes SHALL offer staying or explicitly discarding them without bypassing existing project-save safeguards.

#### Scenario: Recover from failure without losing input
- **WHEN** a shared change cannot be confirmed while the project itself is saved
- **THEN** the account editor retains the recoverable draft for its owner, names the failed action, offers reconciliation and never claims the shared definition was saved
- **AND** leaving can be cancelled without losing text and other accounts cannot see that draft
