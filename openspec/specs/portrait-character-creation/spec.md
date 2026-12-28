# portrait-character-creation Specification

## Purpose

Let authors create a character from a portrait through their chosen vision-capable writing connection without duplicating connection settings.

## Requirements

### Requirement: Honor the selected vision connection
Studio SHALL support **Characters → From picture…** through either **Main connection** using Chat Completion or a selected Chat Completion profile. The request SHALL carry the task instructions and the prepared portrait as distinct text and image inputs to the selected destination, without changing roleplay settings or requiring a second connection.

#### Scenario: Main DeepSeek connection with no profiles
- **WHEN** an author selects **Main connection** with SillyTavern's DeepSeek connector and a vision-capable `deepseek-flash` model, has no saved profiles and picks a portrait
- **THEN** Studio requests a name and description from that model with the portrait attached, without requesting another key or a profile
- **AND** the request excludes embedded card metadata and live chat history

#### Scenario: Explicit profile wins
- **WHEN** the author selects a Chat Completion profile different from the active main connection and picks a portrait
- **THEN** only the selected profile receives the request and the main connection remains unchanged

#### Scenario: Text-only creation stays independent
- **WHEN** an author requests ordinary writing without a picture on a main connection or a profile
- **THEN** the selected writing route still works without requiring vision support or attaching a portrait

### Requirement: Keep the portrait on its original route
Studio SHALL NOT silently drop the image or redirect it. If the first response needs structured output repair, Studio SHALL make at most one repair request and only with the same portrait and original destination. Setup and provider errors SHALL be distinguishable without disclosing credentials or image data.

#### Scenario: Connection changed before repair
- **WHEN** the first response needs repair and the author has switched the main connection to a different provider or model
- **THEN** any repair goes only to the original destination with the image intact, never to the newly selected connection

#### Scenario: Unsupported connection or missing service
- **WHEN** the author requests picture input with a Text Completion connection, a missing selected profile or a host lacking the required main Chat Completion service
- **THEN** Studio sends no model request, identifies the setup problem and directs the author to a compatible option in **Creation model**

#### Scenario: Provider declines the picture
- **WHEN** the selected provider rejects image input
- **THEN** Studio reports a request failure and advises checking vision support rather than insisting on a saved profile
- **AND** no text-only retry, provider switch or character creation occurs

### Requirement: Create only from a usable portrait result
Studio SHALL create one project character from a nonblank name and description, preserving the original portrait for its avatar and appearance reference. Failed, cancelled, timed-out, superseded or stale requests SHALL NOT add a character or media entry to the project.

#### Scenario: Successful creation
- **WHEN** the model returns a valid name and description and portrait storage succeeds for the current project
- **THEN** the new character opens with those fields and the original image as avatar and appearance reference, without publishing to SillyTavern

#### Scenario: Incomplete response or storage failure
- **WHEN** a required field is still missing or blank after repair, or saving the portrait fails
- **THEN** Studio reports the failure and leaves the character list and project media unchanged

#### Scenario: Late result
- **WHEN** a request completes after cancellation, timeout, replacement by a newer request or a project switch
- **THEN** it neither updates a project nor selects a character