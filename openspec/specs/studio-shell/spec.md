# studio-shell Specification

## Purpose

Keep the writing workspace usable on narrow and short screens while preserving keyboard access to secondary actions.

## Requirements

### Requirement: Keep writing controls primary
Studio SHALL keep project identity, save status, current workspace and character context apparent. Secondary and destructive actions SHALL remain accessible outside the main writing controls. Moving controls SHALL preserve their disabled states, confirmations, shortcuts and accessible names without duplicate focus stops.

#### Scenario: Reach secondary actions
- **WHEN** an author uses the compact layout with a character open
- **THEN** they can reach AI setup, Help, Find, Undo, Redo, Inspector, project items, advanced workshops and advanced character tabs
- **AND** deleting a character still identifies the target and requires confirmation, with cancellation leaving the character intact

### Requirement: Reserve usable space for editing
At constrained widths or heights Studio SHALL keep workshop navigation in a single reachable row and open advanced options over the workspace rather than adding fixed rows. At the default text size the editor SHALL retain at least half the viewport height at the specified regression sizes, including while Advanced tools is open.

#### Scenario: Rotate a small screen
- **WHEN** the full Studio shell displays a character at 320x568, 390x844 or 667x375 CSS pixels with Advanced tools closed and then open
- **THEN** the editor's scrollable region meets the height minimum in both states, and dismissing the overlay reveals the same editing context
- **AND** an author can scroll the message field and review actions into view and operate them without page-level horizontal scrolling

#### Scenario: Use a larger screen
- **WHEN** Studio is resized to 768x1024, 1024x768 or 1440x900 with the Inspector closed
- **THEN** the same height minimum holds, the project library and Inspector can each be opened and dismissed, and switching layouts preserves the active editor

### Requirement: Contain menus and reveal keyboard focus
Studio SHALL keep project, secondary and advanced menus within the available viewport, support scrolling when their contents exceed it and reveal the focused action. Keyboard users SHALL be able to reach overflowing navigation items and identify focus in light and dark themes.

#### Scenario: Open a long project list near the screen edge
- **WHEN** the switcher opens at 390x844 with long names and more projects than fit vertically
- **THEN** both horizontal edges remain visible and keyboard navigation reveals the last item without scrolling the whole page sideways

### Requirement: Dismiss one surface at a time
Escape SHALL close only the innermost active Studio menu, modal or temporary drawer and restore focus to its opener or a visible fallback. Only an unconsumed Escape outside an editing control with no such surface open SHALL close Studio.

#### Scenario: Dismiss the project switcher
- **WHEN** the author presses Escape in the open project switcher
- **THEN** Studio stays open on the same project and focus returns to the switcher button

#### Scenario: Nested dismissal
- **WHEN** a menu is open inside a temporary drawer and the author presses Escape twice
- **THEN** the first press closes just the menu and the second closes just the drawer, with visible focus after each press
- **AND** pressing Escape in a text input with no overlay does not close Studio

### Requirement: Fit composition work into the existing shell
Creative Library, its picker and owning review screens SHALL retain visible workspace and scope, one primary workshop row and a scrollable editing region at least half the viewport height at default text size. Advanced controls SHALL be progressively disclosed. Long names, evidence and before/after text SHALL wrap or stack with persistent labels, without clipping actions or requiring page-level horizontal scrolling.

#### Scenario: Compare a long adaptation on a phone
- **WHEN** an author opens the full shell at 320x568, 390x844 and 667x375 CSS pixels with Advanced tools closed and open
- **THEN** the height minimum holds, both sides of the comparison can be read in labeled order and the last conflict, Save and Discard can be reached without horizontal page scrolling or overlapping fixed controls
- **AND** dismissing the overlay returns to the same decision and preserves the author's edits

#### Scenario: Resize without losing decisions
- **WHEN** the workspace moves between 768x1024, 1024x768 and 1440x900 CSS pixels with Inspector closed, then Project items and Inspector are each opened and closed
- **THEN** the editing region meets the height minimum with the panels closed, the active item and choices survive and the author can reach the same actions without duplicate focus stops

### Requirement: Keep comparison and library actions accessible
Studio SHALL provide keyboard and touch access without hover or dragging, visible focus in light and dark themes, readable text labels in addition to color for origin, change and error states, and accessible names for actions on similar items. It SHALL respect reduced motion, reveal focused errors and dismiss only the innermost temporary surface on Escape.

#### Scenario: Resolve an error with the keyboard
- **WHEN** a keyboard user attempts to save with an unresolved decision below the fold
- **THEN** the affected item is revealed, the reason and remedy are accessible and the user can correct it and reach the primary action without a pointer

#### Scenario: Leave a menu inside a temporary drawer
- **WHEN** a menu is open over a drawer and the author presses Escape twice
- **THEN** only the menu closes first and only the drawer closes next, each restoring visible focus to its opener or a valid fallback without closing Studio or losing the draft
