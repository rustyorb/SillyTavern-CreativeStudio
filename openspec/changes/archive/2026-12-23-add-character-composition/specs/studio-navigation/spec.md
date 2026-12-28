# Spec Delta

## ADDED Requirements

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
