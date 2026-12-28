# project-portability Specification

## Purpose

Let authors restore private work as an independent project and share approved content without exposing drafts or silently dropping files.

## Requirements

### Requirement: Explain the private backup boundary
Studio SHALL identify a full project ZIP as a private, re-importable backup before download. It SHALL explain that history, editing conversations and pending changes can be included and direct authors to native card and World Info files for sharing approved content.

#### Scenario: Choose what to share
- **WHEN** an author opens the backup download dialog with an adjustment pending
- **THEN** the privacy explanation and sharing alternative are visible before download and cancellation downloads nothing
- **AND** a confirmed backup includes the valid conversation and preview in project.studio.json but neither the native card nor World Info contains the thread or unapproved edits

### Requirement: Omit orphaned adjustment records from new backups
Studio SHALL exclude adjustment records for deleted characters from newly built backups without modifying the active project, its undo history or other characters' conversations.

#### Scenario: Delete, back up and undo
- **WHEN** one of two same-named characters with separate conversations is deleted and the project is backed up
- **THEN** the backup contains only the surviving character's adjustment record
- **AND** Undo in the open project restores the deleted character with its own conversation

### Requirement: Restore only identity-bound conversations
When importing a complete Studio backup as a new project because its ID already exists, Studio SHALL preserve valid conversations and previews belonging to that backup under the new identity. It SHALL validate the original ownership first, keep the original project independent and require the usual target checks and explicit approval in the copy.

#### Scenario: Re-import an existing project
- **WHEN** an author imports a ZIP or project JSON with an existing project ID, one pending preview and another conversation without a preview
- **THEN** both threads reopen on their respective characters in the new copy after saving and reloading
- **AND** approving the preview affects only the copy, with no live update or change to the original project

#### Scenario: Reject mismatched ownership
- **WHEN** a thread or preview names another project, a different character or an ambiguous character identity
- **THEN** it is not adopted, displayed as that character's conversation or made applicable by importing the copy
- **AND** matching names alone never establish ownership

#### Scenario: A valid owner has a stale preview
- **WHEN** a copied preview's original lore entry no longer matches the imported book
- **THEN** Studio blocks the entire approval, identifies the conflict and allows regeneration or discard

#### Scenario: Compatible older input
- **WHEN** an author opens an older project without adjustment conversations or imports a native character card
- **THEN** the existing import still works without inheriting a conversation from another project or character

### Requirement: Prevent ambiguous bundle output
Studio SHALL preserve distinct native files and consistent manifest paths and links, or block the download with an error identifying the conflicting items and how to rename them. It SHALL NOT silently overwrite a file after sanitization, truncation or case folding.

#### Scenario: Two lorebooks resolve to one path
- **WHEN** two linked books named New lorebook would both produce worlds/New lorebook.json
- **THEN** no incomplete ZIP is downloaded and the author is told which names to change
- **AND** after renaming, both distinct entries and the corresponding card links and manifest paths survive export

#### Scenario: Existing character disambiguation
- **WHEN** same-named characters are exported together with optional CHARX copies
- **THEN** each character retains distinct native files and matching manifest entries without changing the displayed character names

### Requirement: Restore private edition state without installing account assets
A private Studio backup SHALL disclose and preserve local definitions, accepted dependency revisions, source evidence, decisions, card associations and valid project reviews. Restoration SHALL validate original ownership, isolate a restored copy and retain usable local snapshots without installing, updating or silently matching account definitions. Unsent input and unrelated account material SHALL be excluded.

#### Scenario: Restore elsewhere with no matching library
- **WHEN** a private backup contains two same-named cards bound to different editions, a valid pending review and a linked species absent from the destination account
- **THEN** a restored copy can inspect and reuse each complete accepted snapshot, labels disconnected links and offers explicit reconnection or detachment
- **AND** the review belongs only to its copied owner, changes affect neither the original nor the account and mismatched or orphaned reviews are not adopted

#### Scenario: Recover without a usable definition
- **WHEN** a required accepted snapshot is missing or corrupt
- **THEN** Studio identifies the affected dependency and blocks dependent composition work without substituting a namesake, while valid standalone cards remain editable and exportable
- **AND** older projects and native imports without composition records open without a new dependency

### Requirement: Separate playable cards from creative source material
Native card, World Info and live payloads SHALL exclude composition records, private evidence, draft transformations and review data. Only explicitly selected reusable definition content and its dependencies SHALL enter creative packages. Profile packages SHALL NOT gain character material. A card SHALL remain usable independently of the library or Studio.

#### Scenario: Export a family of adaptations
- **WHEN** the original, temple and human editions share a display name and are exported individually and together
- **THEN** their native artifacts are distinct, preserve the correct playable fields and legitimate card assets, and re-import independently without a library or reconstructing a private link
- **AND** private markers appear only in authorized private backup data, never in shared files, generated installation instructions, manifest, native apply payloads or profile packages

#### Scenario: Share a reusable identity only
- **WHEN** an author packages an identity with shared components but no private source situation
- **THEN** the recipient can use the selected composition without receiving the original card, excluded edition history, source excerpts, local review records, media, chat or connection settings
