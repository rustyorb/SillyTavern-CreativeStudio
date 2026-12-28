# character-generation-pipeline Specification

## Purpose

Carry the author's intent and chosen writing methodology through creation, revision and evaluation while preserving control of edits and live data.

## Requirements

### Requirement: Carry author intent into the right task
Studio SHALL apply the selected profile from the premise onward and preserve the original brief, relevant explicit controls, locks, tone and spoken voice through eligible steps and recovery. Generated summaries, references and profile suggestions SHALL NOT displace author facts. Requests SHALL distinguish single-concept development from comparisons among multiple candidates.

#### Scenario: Preserve an ordinary premise
- **WHEN** an author requests a quiet long-term friendship without a mystery or immediate threat
- **THEN** premise, planning, drafting and polish retain that constraint rather than requiring a secret, crisis or missing-pressure fix
- **AND** the single-concept task does not require differences between nonexistent alternatives

#### Scenario: Compare alternatives
- **WHEN** the author requests multiple concepts independently of whole-project generation
- **THEN** Studio requests distinct candidates within the chosen profile and developing one retains its identity and assignment

### Requirement: Give built-in card fields distinct jobs
For character profiles Studio SHALL direct Description toward identity, life, capabilities and limits; Personality toward observable decisions and adaptation; Scenario toward shared circumstances; openings toward independent playable situations; and example dialogue toward voice, choices and follow-through. Guidance SHALL adapt to the selected role and applicable field depth, dialogue preferences and opening count.

#### Scenario: Write a recurring character
- **WHEN** a recurring friend is drafted with several openings
- **THEN** the request distinguishes durable shared history from events unique to one opening, asks what the friend initiates outside the premise and leaves player action, speech and thoughts unwritten in greetings
- **AND** example dialogue can contain hypothetical user cues with distinct character responses and a follow-up, using valid speaker labels and block boundaries

#### Scenario: Write a challenge instead of a biography
- **WHEN** a challenge encounter is drafted
- **THEN** the instructions prioritize consequential actions, adaptation to cooperation and resistance, possible resolutions and aftermath over mandatory domestic history or a predetermined player outcome

#### Scenario: Respect the requested opening count
- **WHEN** a custom profile changes the alternate count from the default and the author requests openings without overriding it
- **THEN** both the normal generator and standalone opening writer ask for the configured count and validate that count without replacing existing greetings

### Requirement: Honor project limits independently of profile choice
Studio SHALL distinguish writing purpose from permitted content. A profile can narrow but SHALL NOT raise project permissions. Adult-focused writing requires an adult project and adult participants in intimate content. An incompatible choice SHALL explain the conflict before submission without changing project or picture settings.

#### Scenario: Mix purposes within a project
- **WHEN** an SFW companion is written inside an adult project
- **THEN** the companion request stays SFW and the project, other characters and image settings are not reconfigured

#### Scenario: Reject incompatible content
- **WHEN** an adult-only profile is requested in an SFW or mature project
- **THEN** no model request is made and the author can choose a compatible profile or separately change the project level

### Requirement: Share direction across authoring routes
Studio SHALL apply relevant profile guidance to standalone expansion, portrait-based writing, remix results, developing existing cards, rewrite, extend, variants, greetings, adjustment, critique and playtest scenario suggestions. Each route SHALL retain its own input limits, output targets, connection, review and cancellation rules. Profile data SHALL NOT become live instructions.

#### Scenario: Author with a portrait or two sources
- **WHEN** an author selects a profile for a portrait or a remix
- **THEN** portrait generation still requests only name and description on the selected vision route with the prepared image, while remix respects locks and minimums and assigns the chosen profile only to the new result

#### Scenario: Revise one field in direct mode
- **WHEN** the author extends a field, requests three variants or asks Adjust with AI to change it
- **THEN** additions preserve existing text, variants still require selection and adjustment still requires one explicit review, even in direct mode
- **AND** selected context, permitted targets and speaker-specific voice priority remain in force

#### Scenario: Isolate authoring from roleplay and unrelated tools
- **WHEN** the profile guides a playtest scenario suggestion and the author subsequently chats or uses an unrelated image tool
- **THEN** the suggestion reflects the role, but profile instructions are not injected into active conversations, image prompts, provider settings, chat presets or publication actions

### Requirement: Evaluate actual material against the intended experience
Studio SHALL supply the critic with full first and individual alternate opening texts, current card, permitted linked lore, applicable voice, brief and profile-specific criteria. It SHALL distinguish agency violations, incompatible openings, repeated traits, weak behavioral examples and missing follow-through from deliberate genre choices. Oversize input SHALL be reported rather than silently substituting counts.

#### Scenario: A defect exists only in an alternate
- **WHEN** an alternate greeting alone decides the player's response and the character uses an unusual author-directed voice
- **THEN** both standalone critique and pipeline polish receive the actual labeled alternate and voice direction, can identify the offending slot and are instructed not to normalize the requested voice
- **AND** unsupported list replacements remain review notes rather than overwriting the greeting array

#### Scenario: Polish an existing card
- **WHEN** developing an existing character produces a proposed correction
- **THEN** the existing text remains unchanged until review and new-card automatic fixes stay limited to previously eligible targets

### Requirement: Preserve run ownership and recovery
Studio SHALL bind requests to their originating project, character or pending creation and run. Failed, stale or cancelled work SHALL NOT change a different target. Resuming SHALL respect completed steps and retained inputs; previously saved pre-profile runs SHALL remain resumable without a forced new methodology.

#### Scenario: Retarget while a response is pending
- **WHEN** the author switches projects or replaces the target before a response arrives
- **THEN** the late result cannot attach to a namesake or trigger live work, and prior completed work remains recoverable

#### Scenario: Fill only missing fields
- **WHEN** the model omits a required field during drafting
- **THEN** recovery asks only for missing fields with the applicable original constraints and selection, without regenerating completed fields or automatically retrying paid images

### Requirement: Generate a separate character from a composition
Studio SHALL offer generation from a resolved composition or accepted edition with an optional situation and selected writing profile. It SHALL preserve authorized character facts independently of methodology and use a new project character identity, without replacing the source, requiring a whole-project build or assuming a live target.

#### Scenario: Write the same character for different experiences
- **WHEN** an author uses one accepted identity with Living Character and Short Encounter profiles
- **THEN** the two project cards use the same selected voice and identity but their respective planning and writing guidance
- **AND** neither inherits the source's live avatar link, editing conversation, scripts, managed illustrations or unrelated lore, and no publication or image request occurs

#### Scenario: Leave ordinary authoring alone
- **WHEN** the account library is unavailable and an author writes from a brief, edits a native card, uses From picture… or remixes two characters
- **THEN** no composition is required, the vision route still uses its selected portrait and remix still requests a distinct identity

### Requirement: Limit composition facts to authorized authoring context
Studio SHALL carry relevant accepted facts, dependencies and constraints through premise, concept, card, openings, requested linked lore and critique. It SHALL distinguish facts from writing instructions and illustrative examples, honor current edits, content limits and scoped field exclusions, and identify conflicts or oversized input before submission. It SHALL NOT inject private composition data into play or unrelated tools.

#### Scenario: Write without leaking the original premise
- **WHEN** a human edition excludes foxfire and a landlord relationship but retains the character's voice, and the original source examples, notes and an old plan mention those excluded facts
- **THEN** the effective drafting, opening, example, lore and critique requests preserve the applicable voice without reintroducing those source passages through a brief, reference match, derived plan or retry
- **AND** the critic sees the actual generated openings against the effective edition, not the unadapted source as mandatory truth

#### Scenario: Limit later assistance
- **WHEN** a character field has been edited or an earlier field excluded from a scoped request
- **THEN** obsolete or inseparable private context cannot restore removed information and an unchecked marker cannot trigger a reference indirectly
- **AND** Adjust with AI, simulated replies, live prompts and image tools receive no extra hidden composition context

#### Scenario: Respect constraints before spending a request
- **WHEN** the chosen profile conflicts with project permissions, a protected fact contradicts the author's brief or required material exceeds the supported request size
- **THEN** Studio identifies the conflict or contribution to reduce without silently discarding facts, changing settings or sending the invalid request

### Requirement: Bind drafting and recovery to the chosen edition
Studio SHALL bind each generation to the initiating project, accepted composition revision, inputs, profile and pending or created character. Gap filling, repair, retry and resume SHALL preserve applicable decisions, skip completed work and reject incompatible changes. Later upstream revisions alone SHALL NOT retarget a pinned run.

#### Scenario: Resume after partial drafting
- **WHEN** an opening fails, a shared voice gets an unaccepted revision and the unchanged run resumes after reload
- **THEN** only unfinished work runs using the original voice, completed edits remain and the same character receives the result without repeating adaptation or paying for an image

#### Scenario: Reject changed ownership
- **WHEN** the author changes the run's accepted basis, cancels, switches projects or replaces the target with a namesake before a response arrives
- **THEN** no late work attaches to the wrong edition or card and completed work is recoverable without a second character being created by the failed continuation
