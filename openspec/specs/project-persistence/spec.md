# project-persistence Specification

## Purpose

Let authors know where their latest edits are stored and prevent project replacement from silently losing work.

## Requirements

### Requirement: Report the latest save outcome consistently
Studio SHALL distinguish pending edits, a save in progress, confirmed server storage, a browser-only copy and failure. Save actions and the visible indicator SHALL agree about the same project and edits, including when a repeated save has no new work.

#### Scenario: Only the browser accepts a save
- **WHEN** a server save fails but the browser retains the latest copy
- **THEN** Studio reports browser-only storage, explains its device and browser limits and offers a server retry
- **AND** a repeated save cannot report server success without confirmation

#### Scenario: Neither destination accepts a save
- **WHEN** both storage destinations fail during an autosave or explicit save
- **THEN** Studio reports failure, keeps the edits accessible and permits retry without another edit

#### Scenario: Save succeeds after a failure
- **WHEN** the server confirms the retry for the current edits
- **THEN** Studio clears the failure and reports server storage

### Requirement: Guard every project replacement
Studio SHALL protect the current project before creating, opening, switching to or importing another project, including file drops and SillyTavern shortcuts. On failure it SHALL require successful retry or explicit discard to proceed. Cancel or dismissal SHALL preserve the current project, selection and undo history.

#### Scenario: Cancel a failed switch
- **WHEN** a replacement encounters a failed save and the author cancels
- **THEN** Studio stays on the current edits with Undo available and does not report the destination as opened

#### Scenario: Discard deliberately
- **WHEN** the author explicitly confirms losing the identified unsaved edits after a failed save
- **THEN** Studio proceeds to the requested destination without reporting the outgoing edits as saved

#### Scenario: Leave a local copy
- **WHEN** a project being replaced has only a browser copy
- **THEN** Studio explains how that copy can be recovered and offers retry or cancellation before leaving
- **AND** continuing without discard requires explicit acknowledgement and a recoverable copy, not merely a successful cache write

#### Scenario: New project cannot be saved
- **WHEN** a new or imported project becomes active but its first save fails
- **THEN** the incoming project remains editable and retryable with the actual failure visible, not a save success

### Requirement: Keep replacement decisions current
Studio SHALL NOT treat an earlier save or discard decision as covering later edits, or allow a superseded request to replace the active project.

#### Scenario: Edit while waiting for a switch
- **WHEN** an edit arrives while the outgoing save, destination load or confirmation is pending
- **THEN** the new edit remains protected until saved or explicitly covered by a new decision
- **AND** completion of the older save does not mark that edit saved

#### Scenario: A late destination arrives
- **WHEN** a cancelled or superseded switch finishes loading after another project becomes active
- **THEN** neither the active project nor its save state changes in response
