# chat-scene-continuity Specification

## Purpose

Keep live-chat illustrations consistent with the participants' last established physical situation, even when later dialogue does not repeat it.

## Requirements

### Requirement: Establish physical state only when illustrating
Studio SHALL reconstruct the current physical situation on the first eligible illustration request for a saved single-character chat using the configured recent visible conversation. It SHALL distinguish the user from the character and established facts from uncertain or unknown details. Ordinary chat activity SHALL NOT trigger scene inference or inject state into roleplay.

#### Scenario: First illustration after a conversation
- **WHEN** the recent messages establish that both people are seated on a couch, the character is on the user's right in a green coat and they are holding hands
- **THEN** the state supplied to image direction includes the location, both postures, relative placement, clothing and contact
- **AND** it does not assert which hands are touching without evidence

#### Scenario: No background inference
- **WHEN** the user sends messages, receives replies or reopens a chat without requesting an illustration
- **THEN** Studio issues no scene model requests and supplies no checkpoint to the roleplay model

#### Scenario: Respect the initial context boundary
- **WHEN** older events fall outside the configured context or appear only in hidden, system or reasoning content
- **THEN** initial reconstruction uses only the bounded visible text in chronological order and does not present excluded events as known

### Requirement: Advance from the last covered message
For a valid checkpoint Studio SHALL use only the saved physical state and subsequent eligible messages as narrative evidence, including user turns after the latest character reply. It SHALL process changes in order, retain compatible facts unless superseded and remove incompatible facts. With no new evidence it SHALL reuse the checkpoint without physical reconstruction.

#### Scenario: Dialogue outlasts the window
- **WHEN** the character was seated beside the user holding their hand, then fifteen dialogue-only messages arrive with a recent-message limit of twelve and the user approves catching up
- **THEN** the updates cover those fifteen messages in order without replaying checkpointed dialogue
- **AND** image direction still places the character beside the user, seated and holding hands

#### Scenario: Actions change specific relationships
- **WHEN** the character lets go, stands and walks to the window, and the still-seated user then turns toward the character
- **THEN** image direction places the character standing at the window, no longer holding hands, viewed from the seated user's new orientation
- **AND** unchanged clothing persists and the user's turn is not applied again on the next request

#### Scenario: A new scene replaces the old staging
- **WHEN** the chat jumps from the couch to the next morning at a railway station
- **THEN** the new state drops the couch, prior seating and unsupported contact rather than combining the two moments

#### Scenario: Repeat an unchanged illustration
- **WHEN** the author requests another image in Pictures with no new visible text or changed swipe
- **THEN** Studio skips physical reconstruction and derives fresh image direction from the same state, even if a different crop is requested

### Requirement: Bound and disclose catch-up work
Studio SHALL respect configured message and text bounds per analysis request. If new evidence exceeds one window, it SHALL disclose the extent of the additional text processing and obtain confirmation before sending it. It SHALL NOT silently drop intervening actions or advance a checkpoint past an unprocessed gap.

#### Scenario: A move near the start of a long gap
- **WHEN** the user approves multiple windows and the character moves to a balcony in the first window before a long conversation
- **THEN** subsequent windows use the balcony state, including when a long message spans windows, and only the final state is illustrated

#### Scenario: Declined or interrupted catch-up
- **WHEN** the author declines the extra processing or an intermediate update fails validation
- **THEN** no image request is made and no partial progress replaces the previous checkpoint
- **AND** declining sends no dialogue for that request and a failure explains why the image was not generated

### Requirement: Reuse only matching private chat state
Pictures and the More action SHALL share a browser-local checkpoint for the same SillyTavern account, character avatar and chat across reloads. Studio SHALL verify the covered visible history before reuse. It SHALL NOT persist a transcript in the checkpoint or add the checkpoint to messages, card data, project backups, exported assets or other chats.

#### Scenario: Switch entry points across a reload
- **WHEN** More illustrates a reply, the browser reloads and the author uses Pictures on that chat after a new line of dialogue
- **THEN** the checkpoint survives and only the new line is processed; native image attachments, rendering caches and unrelated metadata do not invalidate it

#### Scenario: Previously covered text changes
- **WHEN** an earlier covered message is edited, deleted, hidden, reordered or swiped, even outside the current recent window
- **THEN** Studio discards the mismatched state as evidence and reconstructs from the current bounded window without stale physical facts

#### Scenario: Account, character or chat changes
- **WHEN** a different account, avatar or chat has matching display names or identical text
- **THEN** it receives no state from the other owner, and project exports contain no continuity record

#### Scenario: No trustworthy local record
- **WHEN** a checkpoint is missing, malformed, incompatible or unreadable
- **THEN** Studio uses a bounded first reconstruction instead of adopting unverified state
- **AND** if storage or account identification is unavailable it reports that continuity cannot be saved without blocking an otherwise valid illustration or writing an unscoped record

### Requirement: Separate physical evidence from image composition
Studio SHALL derive image instructions from the resolved state, keeping both participants' actions and contact unambiguous. Rendering choices, optional guidance and generated output SHALL NOT update physical facts. The image provider SHALL receive the original reference portrait and final instruction, not the conversation or stored checkpoint as separate inputs.

#### Scenario: Compose from the user's eyes
- **WHEN** the character takes the viewer's hand and the author requests a close shot
- **THEN** the instruction describes the visible interaction from first-person user POV with the character in focus, permits natural hand or arm visibility and forbids the user's face even in reflections
- **AND** a hand chosen for composition when the side is unknown remains unspecified in the saved state

#### Scenario: A rendering mistake is not a story event
- **WHEN** a generated picture omits a chair or depicts the wrong pose and the next dialogue does not move anyone
- **THEN** the next instruction uses the established physical state, not the previous image, caption, editing instruction or crop

#### Scenario: Opening illustrations stay independent
- **WHEN** the same character's greeting is illustrated in the editor
- **THEN** the greeting uses only its existing opening context and off-screen user rule, without reading or updating live-chat continuity

### Requirement: Commit only current validated analysis and preserve image safeguards
Studio SHALL publish only complete, validated physical updates for the still-current request and chat. Once published, a checkpoint describes conversation evidence regardless of subsequent rendering success. Studio SHALL preserve cancellation, target checks, gallery ownership, duplicate protection and at most one image submission per explicit request.

#### Scenario: Invalid analysis or obsolete work
- **WHEN** the model returns invalid physical changes or the request is cancelled, superseded or its target changes before publication
- **THEN** that work cannot replace a checkpoint or submit an image, and a late response cannot overwrite a newer update

#### Scenario: Rendering fails after valid analysis
- **WHEN** analysis succeeds but the image provider fails
- **THEN** the user sees the rendering failure, no image is automatically retried or attached, and an explicit retry on unchanged text can reuse the completed state

#### Scenario: Preserve the two destinations
- **WHEN** a valid render finishes in Pictures or through More
- **THEN** Pictures saves to the gallery without changing chat and More additionally attaches only to the verified latest eligible character reply, leaving the original avatar intact
- **AND** a More request for an already illustrated reply stops before either model is called
