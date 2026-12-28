# live-application-safety Specification

## Purpose

Make the recovery options for a bulk update clear before the author changes live SillyTavern data.

## Requirements

### Requirement: Describe the protection for each operation
Before confirmation, Studio SHALL identify each selected target and whether the operation creates data, replaces data with a restorable live backup, or lacks that protection. It SHALL distinguish a Studio project snapshot from recovery of live data and SHALL NOT describe unknown targets as confirmed creations.

#### Scenario: Mixed protection in one plan
- **WHEN** a plan includes a supported existing World Info update, a new character and Quick Reply installation
- **THEN** the author can identify the World Info backup, the creation and the lack of automatic recovery for a replaced Quick Reply set
- **AND** the warning advises making a separate copy before replacement and the plan never promises universal rollback

#### Scenario: Target lookup fails
- **WHEN** Studio cannot determine whether a selected named target exists
- **THEN** Studio reports the uncertainty and prevents that operation until the target is verified or deselected

### Requirement: Require a recoverable snapshot before bulk application
Studio SHALL save a project snapshot accessible through the project's snapshot list before the first live operation in a confirmed bulk plan. Failure SHALL stop the entire plan, identify the snapshot error and offer Retry or Cancel. No live operation SHALL run on behalf of an obsolete plan.

#### Scenario: Snapshot creation or listing fails
- **WHEN** writing the snapshot or registering it for recovery fails
- **THEN** no selected operation starts, including creates and installations, and none is reported as successful
- **AND** cancelling leaves live data unchanged

#### Scenario: Retry a blocked plan
- **WHEN** the author retries the unchanged plan and the snapshot succeeds
- **THEN** the snapshot is available for that project before any live operation and only the selected steps execute once

#### Scenario: The project changes before the first write
- **WHEN** the active project or reviewed targets change while the snapshot is pending
- **THEN** Studio stops before writing and requires review of the current plan
