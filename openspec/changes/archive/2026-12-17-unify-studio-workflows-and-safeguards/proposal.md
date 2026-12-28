# Proposal

## Why

Authors can lose unsaved work when switching projects, publish without a promised snapshot, or share private drafts in a ZIP. The same Studio also changes character context between entry points, hides pending reviews and can leave almost no room to write on a phone.

## What Changes

The numbers below refer to the original UX and architecture review. Address safety first, then make the same actions behave consistently across the shell.

### Protect work and distinguish backup from publication

- **#1 and #13 — Save before replacing a project.** Give the save indicator and every New, Open, switch and import path the same outcome for the latest edits: saved to SillyTavern, browser-only, or failed. Never treat a completed request as proof of success. Keep the current project and undo history on failure; offer Retry, Cancel or explicit discard. Explain browser-only recovery before allowing a switch. Do not lose edits made while saving.
- **#2 — Make live-write promises enforceable.** Stop a bulk apply before its first live write if the required project snapshot fails. Offer retry or cancel. Show backup coverage per selected operation before confirmation, including the Quick Reply replacement exception. Distinguish a Studio snapshot from a restorable copy of live data.
- **#3 — Restore a backup as a separate copy.** When importing an existing project ID, preserve valid conversations and pending previews belonging to that backup under the new project ID. Validate original ownership before rebinding and recheck targets before approval. Never transfer by name, revive a foreign preview or mutate the original project.
- **#4 — Make export contents explicit.** Label the full ZIP as a private, re-importable backup. Warn before download about history, conversations and pending edits, and direct authors to approved native files for sharing. Exclude orphaned adjustment records for deleted characters from newly built backups without breaking in-session Undo. Prevent silent file replacement when two names produce the same export path; either preserve distinct files, links and manifest entries or stop with an actionable naming error.

### Keep authors oriented

- **#5 and #12 — Resolve navigation once.** Use the same character for the editor, Pictures, Try a conversation, Help, shortcuts and palette. Prefer a valid explicit target, then the working character, then the sole available character. Ask when ambiguous rather than choosing the first item. Keep transient routes out of content history and clear stale targets on deletion or project replacement.
- **#6 — Show what awaits approval.** Scope direct-edit wording to ordinary field assistance. Mark pending adjustments on the character tile and tab and link to the correct review from the Inspector, even when there are no ordinary proposals. Keep the full comparison readable and retain one explicit Apply or Discard decision for the entire preview, including in hands-free mode. No partial acceptance or implicit publishing.
- **#7 — Give navigation levels distinct roles.** Keep workspaces global, project items in the library, editing in character tabs and review in the Inspector. Show the working character and distinguish project-wide World and Pictures from character-specific actions. Make progress contextual and move infrequent, advanced and destructive actions out of the primary writing controls without removing access or confirmations.
- **#8 — Preserve writing space.** Collapse secondary actions and use a compact navigation row and overlay menus at constrained sizes. Keep menus on screen, focus visible and the editor usable with Advanced tools open in short landscape as well as narrow portrait.
- **#9 and #10 — Make directions actionable.** Progress controls open the correct tab, reveal and focus the actual field. Match labels such as Scenario and First message across progress and forms. Use the same names for Home, World, Pictures, Project checks, Export & use and Generate with AI in navigation, Help, recovery messages and documentation.
- **#11 — Preserve intent across interruptions.** Escape dismisses only the innermost open surface and restores focus before it can close Studio. Retain unsent adjustment text across tab switches within the editor session, isolated by project and character. Never send, persist or export it implicitly.

### Keep the integration independent of rendered editors

- **#14 — Restore the documented module boundary.** Move shared nonvisual store, media, opening-asset, character-pull and portrait operations used by SillyTavern out of UI modules. Preserve background chat operations without mounting Studio. Align the architecture documentation and dependency checks with the resulting imports.

## Capabilities

### New Capabilities

- `project-persistence`: Save outcomes, recovery and safe replacement of the active project (#1, #13).
- `live-application-safety`: Snapshot prerequisites and accurate backup coverage for live operations (#2).
- `project-portability`: Private backup contents, safe copy restoration and collision-free native exports (#3, #4).
- `studio-navigation`: Working character, destination ownership, field targeting and consistent terminology (#5, #7, #9, #10, #12).
- `studio-review-surfaces`: Direct-edit messaging, pending review discovery and session-only composer text (#6, #11).
- `studio-shell`: Responsive controls, viewport containment, keyboard dismissal and focus return (#7, #8, #11).

### Modified Capabilities

## Impact

- Affects `src/st/`, `src/core/project.js`, `src/core/bundle.js`, `src/core/workflow.js`, the UI shell, workshops, Inspector, importer, help, `style.css`, README and architecture notes. Finding #14 is an implementation constraint across these capabilities, not a separate user feature.
- Builds on `add-character-adjustment-chat` without reopening it. The only identity exception proposed is a validated whole-project copy, never a character copy. Preserve existing project imports, native formats, atomic review, undo, theme integration and the shared component kit. No new framework, server API or dependency.
- Verify with storage failures and delayed saves, a blocked snapshot with zero live writes, actual ZIP re-import through the importer, duplicate lorebook names and deleted-character privacy checks. Exercise the full browser shell with Kit and Mira, pending review, keyboard-only navigation, and desktop, tablet, 390x844, 320x568 and 667x375 layouts. Check background operations without an editor. Distinguish fixture evidence from live SillyTavern testing.
