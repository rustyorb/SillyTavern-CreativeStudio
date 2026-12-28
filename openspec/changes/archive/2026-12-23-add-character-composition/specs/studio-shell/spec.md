# Spec Delta

## ADDED Requirements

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
