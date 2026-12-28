<div align="center">

<img src="docs/assets/banner.webp" alt="Creative Studio: a quill in an inkwell whose ink rises into a lighthouse, masked travellers, a castle, a dragon and a neon harbour" width="100%" />

<br />

### *Start with a character. Build the world around them.*

**Fixed in 1.2.1:** choose one avatar directly from your saved pictures, with clear selection, separate buttons,
and the chosen portrait carried into card exports. Expression previews no longer layer a portrait behind a saved expression.
**Also in 1.2:** remix two imported characters into one original character, lock details such as average age,
set editable word minimums per field, and generate dialogue with varied speech, action and narration.
**[Start here: the short guide](docs/QUICKSTART.md).** Advanced tools remain available when you need them.

**New in 1.4.0: reusable opening illustrations.** Open a character → **Openings** to generate, replace or remove an image for the first message or any alternate greeting, without a live chat. Apply the card to show it in future openings; export **CHARX** to bundle the image files. [How it works and portability limits](#persistent-opening-illustrations).

**This fork also adds one-click NanoGPT scene illustration.** In the chat **More menu** (beside Regenerate/Continue), choose **Illustrate current scene**. It reuses or creates the character's project **in the background**, generates from the portrait and current scene, and attaches the image to the **latest visible character message**—without opening Studio or creating a new chat message. The action is disabled if that reply already contains an image. The separate Pictures button still generates gallery-only previews. [Setup and limitations](#nanogpt-scene-illustration).

Based on [rustyorb's Creative Studio](https://github.com/rustyorb/SillyTavern-CreativeStudio), under the same AGPL-3.0 license. Install this fork **instead of**, not alongside, another Creative Studio copy.

<sub>Feature screenshots show earlier releases. Follow the <a href="#-start-here">current navigation guide</a> below.</sub>

A SillyTavern extension for importing, writing and improving characters, with optional AI help.
Start with a character and its openings, add a world, or choose **Complete toolkit** to generate a linked roleplay:
the premise, card, openings, lorebook, writing preset, formatting regex, Quick Replies and image prompts.
You choose how much to build and what to change.

<br />

[![SillyTavern 1.19+](https://img.shields.io/badge/SillyTavern-1.19%2B-e7b46a?style=for-the-badge&labelColor=1b1612)](https://github.com/SillyTavern/SillyTavern)
[![No build step](https://img.shields.io/badge/install-paste%20one%20URL-5fe0cc?style=for-the-badge&labelColor=1b1612)](#-install-in-thirty-seconds)
[![Tests](https://img.shields.io/badge/tests-node%3Atest-58b56b?style=for-the-badge&labelColor=1b1612)](docs/TESTING-SCENES.md)
[![License AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-d6be96?style=for-the-badge&labelColor=1b1612)](LICENSE)

**[Install](#-install-in-thirty-seconds)** &nbsp;·&nbsp;
**[Start here](#-start-here)** &nbsp;·&nbsp;
**[How it works](#-how-it-works)** &nbsp;·&nbsp;
**[Tour](#-the-tour)** &nbsp;·&nbsp;
**[Which AI?](#-which-ai-does-it-use)** &nbsp;·&nbsp;
**[FAQ](#-faq)**

</div>

<br />

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## ✦ The pitch

Writing a good SillyTavern roleplay is a lot of work: a card with a voice, a first message that hands you a
scene, alternate openings, a lorebook with keys that trigger, a preset that keeps the model in line, regex to
tidy the output, a few Quick Reply buttons… Most people have one good idea and none of the patience.

**Creative Studio can build the whole toolkit.** Open **Home → Generate with AI**, choose **Complete toolkit**,
then type a sentence or press **Surprise me**. Prefer a smaller start? **Character & openings** is the default.

<div align="center">
  <img src="docs/assets/timelapse.gif" alt="Timelapse: pressing Surprise me with an empty idea box; ten steps tick from premise to self-critique while a real model writes the roleplay" width="92%" />
  <br />
  <sub><i>A real run recorded before the 0.3 redesign: DeepSeek V3.1 through OpenRouter came up with</i> The Glitch That Gnaws <i>(a scavenger, a paranoid engineer, a city run by a failing AI) in 2 min 20 s. Sped up; nothing staged. Timing depends on the model and selected steps.</i></sub>
</div>

<br />

Every piece lands as a real, editable artifact, already linked together: the lorebook to the character, the
preset to the story, the Quick Replies to the card. When you like it, **Home → Use in SillyTavern…** opens a plan
you review before applying. The studio backs up items it would overwrite.

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## ✦ Install in thirty seconds

You need **SillyTavern 1.19.0 or newer**. No server plugin, no build step, no `npm install`.

1. In SillyTavern, open **Extensions** (the stacked-blocks icon in the top bar).
2. Click **Install extension** and paste this URL:

   ```
   https://github.com/SirEdvin/SillyTavern-CreativeStudio
   ```

3. Pick *Install just for me* or *for all users*. SillyTavern downloads it and reloads.
4. Open it with the **feather** in SillyTavern's top bar (next to the Extensions icon), press **Ctrl + Shift + S**, or type `/studio`.

Importing, manual editing and exporting work without an AI connection. For generation, use your existing
SillyTavern connection or choose one in **AI setup** (see [Which AI?](#-which-ai-does-it-use)).

> **Updating:** Extensions → *Manage extensions* → Creative Studio → **Update**.
> **Removing:** the same menu → **Delete**. Your projects stay in your SillyTavern user files.

<details>
<summary><b>Manual install with git</b></summary>

<br />

```bash
cd SillyTavern/data/default-user/extensions
git clone https://github.com/SirEdvin/SillyTavern-CreativeStudio
```

Use `public/scripts/extensions/third-party/` instead to install it for every user. Then reload SillyTavern.
</details>

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## What’s new in 1.15.0

Since 1.13.2, **Character Profiles** let you choose how Studio plans and writes a card. The **Creative Library** lets you choose who the character is. Keep reusable details in one project or share them across projects in your account. Review changes to shared material before adopting them.

Start with a card and review its source passages, or build an identity by hand. Save a new interpretation without changing the original, then generate a separate playable draft when you’re ready. Share native cards and their linked World Info, not the private project backup. [Read about editions and backup safety](#creative-library).

## ✦ Start here

Home gives you four starting points: **Import a card**, **From SillyTavern**, **Write a character**, and
**Generate with AI**. For a first character, fill in **Write**, **Openings**, and **Voice**. Add pictures and world
details when you need them, then use **Export & use** to download a card or send it to SillyTavern.

| I want to… | Go here |
|---|---|
| Import a PNG, CHARX or JSON card | **Home → Import a card**, or drop the file into the studio |
| Improve a character already in SillyTavern | **Home → From SillyTavern**, or the feather in ST's character panel |
| Retry a failed generation step | **Home → Generate with AI → Retry** beside the failed step. Review issues under **Home → Project checks**. |
| Generate from an idea | **Home → Generate with AI**; choose **Character & openings**, **Character & world**, or **Complete toolkit** |
| Change which SillyTavern card a draft updates | **Export & use → Change linked character…**. Search by name, filename or tag. **Unlink character** keeps the draft independent. |
| Create someone new from two existing characters | **Characters → Remix two characters**; choose two imported cards, set optional locks and word minimums, then **Generate new character** |
| Create a character from a picture | In **Creation model**, choose **Main connection** (Chat Completion) or a saved Chat Completion profile with a vision-capable writing model. **Characters → From picture…** sends a resized, metadata-free copy to that model for a name and description. The original becomes the avatar and appearance reference. This reads a picture; it does not use your image generator. |
| Write or revise a field with AI | **Ask AI** beside the field; enter your direction, check which earlier fields to include, and choose **Add to it**, **Rewrite**, or **3 takes** |
| Revise a character and its lore together | Open **Adjust with AI** on the character. Ask a question or describe a change. Review the card and linked lorebook together, then choose **Apply changes** or **Discard**, even in hands-free mode. One **Undo** reverses the whole edit. Publishing to SillyTavern is separate. |
| Set an accent or speech quirk | **Voice → Voice direction — highest priority**. This steers AI-written dialogue and openings ahead of other voice/style clues. |
| Check or adjust a remix's length | Open the new character → **Remix · word counts**. Actual counts update as you edit; short fields are marked **Below minimum**. |
| Upload a portrait or generate pictures | Open a character → **Pictures**. Write a **Picture prompt** (or use **Help write prompt**) and press **Generate picture**. **Upload portrait…** adds an existing image. |
| Choose what the AI reads for a picture prompt | **Pictures → Help write prompt** starts with only **Name** and **Description** checked. Select any populated fields to send in full, optionally include the current draft as style guidance, then press **Write prompt**. |
| Choose how a picture looks | In **Pictures** or **Help write prompt**, choose an **Art style** such as Anime, Gothic fantasy anime, Cartoon or Photograph. Edit the **Style prompt** or write your own. The style stays with this character’s draft and applies to new pictures, reference edits and **Generate all saved prompts**. Choose **No preset** to clear it. |
| Make expression sprites | **Pictures → Expressions — same character, different moods**. Check the reference portrait, choose a face adapter, then **Generate one expression** before making a set. Needs ComfyUI and adapter models. |
| Set up an image generator | **AI setup → Images**; select ComfyUI or SillyTavern Image Generation |
| Keep poses and contact consistent across illustrations | Use **Illustrate current scene** in Pictures or chat More. Both remember this chat in your browser; changing the crop doesn’t move anyone. |
| Check why a scene failed | **Chat → More → Scene debug** shows saved facts and up to five recent illustration attempts for this chat in this tab, including after reload. **Copy report** includes model IDs, stages and available token and reasoning details, not chat, prompts, replies, pictures or scene facts. **Clear history** leaves the scene intact. Opening the panel makes no model requests. |
| Illustrate the current conversation from the character's portrait | **AI setup → Images → NanoGPT**, then the linked character's **Pictures → Illustrate current scene** |
| Browse or clean up project images | **Pictures → Project picture library** shows every character's images; normal **Pictures** stays with the character you are working on |
| Edit a lorebook | **World** |
| Edit presets, regex or STscript | **Advanced tools → Writing presets**, **Text cleanup** (regex), or **Quick Replies** (includes STscript) |
| Choose how Studio writes a character | **Character Profiles** in Advanced tools; select a writer in the generator or on an existing character. |
| Keep a character’s voice in a different setting | **Character tools → Decompose character…** to review one card, then **Advanced tools → Creative Library → Create adaptation…**. Use **From composition…** in Characters to draft a separate card. [How editions work](#creative-library) |
| Edit the studio's AI instructions | **Advanced tools → AI instructions** |
| Try a character before exporting | **Try a conversation**; select a character and connection, then **Start conversation** |

**Studio tools** holds AI setup, Undo, Redo, the field edit mode, content level, Help and Find. **Character tools** holds the writing model, advanced tabs and Delete character. **Project items** shows or hides the library.

**Help** is searchable and can take you to the relevant screen. **Find** / **Ctrl+K** jumps to items and actions.
Open **Character tools** for prompt
overrides, metadata, extension data and compatibility checks.

### Delete an item and undo it

In Advanced tools, **Delete** appears beside items in the project sidebar and workshop lists. **Delete set**
removes a whole Quick Reply set; **Delete button** removes one reply. **Delete preset** removes the preset and its
saved versions; custom prompts and regex have their own Delete controls. The confirmation names the item and
explains what is included. Built-in prompt slots can be disabled with their checkbox instead of deleted.

These actions remove the **project copy**; they do not delete installed SillyTavern items. Choose **Undo** in the
notification to restore the deletion. **Studio tools → Undo** remains available after the notification closes.
Undo history is for the current open project session; snapshots and project bundles preserve project data for
longer-term recovery. They still reference media files stored in SillyTavern: back up those files separately too.

For a short walkthrough, see **[the quick-start guide](docs/QUICKSTART.md)**.

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## ✦ How it works

<div align="center">
  <img src="docs/assets/pipeline.svg" alt="The pipeline: your idea, premise, character, card, openings, lorebook, preset, regex, Quick Replies, images, polish" width="100%" />
</div>

<br />

The generator starts with **Character & openings**. **Character & world** adds a lorebook and image prompts;
**Complete toolkit** includes the full sequence below. **Customize tone & steps** lets you adjust the selection.
Your draft idea and chosen scope are saved when you leave the page.

The full sequence has ten writing stages plus an optional portrait stage. Stages may make additional calls for
retries or repair:

| Step | What the AI writes | Where it ends up |
|---|---|---|
| **Premise** | Title, logline, setting, tone, *your* role, the conflict already in motion | Project brief (every later step reads it) |
| **Character** | A concept with a voice, a contradiction, a motive, a secret and pressure | New character |
| **Card** | Description, personality, scenario, first message, example dialogue, tags | Character Card V3 fields |
| **Openings** | Alternate greetings, each a *different* situation | `alternate_greetings` (swipes on the first message) |
| **Lorebook** | Places, people, factions and rules, with keys that fire in real chat | Linked World Info book |
| **Preset** | Prompt Manager prompts that fit this story, with placement | Chat Completion preset |
| **Regex** | Formatting helpers (hide thinking, strip OOC…), each with test cases | Character-scoped regex; the tests become fixtures |
| **Quick Replies** | Story tools as STscript buttons, checked by SillyTavern's own parser | Quick Reply set linked to the character |
| **Images** | Avatar, full-body and scene prompts | Ready for ST's Image Generation, or any image tool |
| **Polish** | A strict self-critique; concrete fixes get applied | Revised fields + notes you can read (on a character you wrote yourself, the fixes wait for your OK) |
| **Portrait** *(with an image generator configured)* | Paints the avatar from the image prompts | The character's avatar, plus a gallery |

**It is built to finish.** If the model skips part of an answer, the step asks again for exactly what is missing.
If a provider hangs, the call times out and the step retries once. (On SillyTavern's main connection, where a request
can't be cancelled, it stops and waits for you to press **Retry** instead.) If something still fails, only the steps
that depend on it wait, and **Resume** picks up where it stopped. Every change a run makes is one **Ctrl+Z** away,
and **Discard** removes everything it made.

### Choose how AI edits land

| | **Direct field edits** (default) | **Review field edits** |
|---|---|---|
| Field edits and other proposal-based AI actions | Land in your project immediately | Wait as proposals in the inspector |
| You | Read, play, undo anything with Ctrl+Z | Accept, revise or reject each change, with a diff |
| Good for | "Just make me something good" | Polishing a card you care about |

Toggle the mode with **Direct field edits / Review field edits** in Studio tools. **3 takes** always offers a choice. **Adjust with AI** always requires one decision for the entire preview and never publishes to SillyTavern.
The multi-step generator writes its selected stages into the project in either mode; it takes a snapshot before
starting and supports Undo and Discard. When **Build the rest for me** develops an existing character, its final
polish offers fixes for review instead of replacing your writing. AI changes record their model and prompt history.

### Steer it when you feel like it

Supported card fields and lorebook entry content have an **Ask AI** button. Open it, say what you want in plain
words, and pick what happens to the text that's already there:

<div align="center">
  <img src="docs/assets/shots/steer.webp" alt="Seraphina's description with the AI box open: a direction typed in (her fear of deep water, and why), and the buttons Add to it, Rewrite, 3 takes, More detail, Tighter and Punchier" width="100%" />
</div>

| Button | What happens to what you wrote |
|---|---|
| **Add to it** | Stays word for word. The AI writes only the new part, in the field's own format (W++ brackets, dialogue, prose), as a new paragraph, a new line or the end of the last sentence |
| **Rewrite** | Replaced by a new version that follows your direction. Ctrl+Z brings the old one back |
| **3 takes** | Three different versions side by side; keep the one you like |
| **More detail · Tighter · Punchier** | Adds the quick direction to anything you typed |

An empty field gets **Write it** instead. **Use earlier fields** shows checkboxes, all on by default, in card
authoring order: Name → Description → Personality → Scenario → First message → Example dialogue → Creator notes
→ System prompt → Post-history instructions → Alternate greetings. Personality can use Name and Description;
Scenario can use those plus Personality. Only checked earlier fields are sent, in full, alongside your direction
and the field's current text. Later fields are excluded. Choices are remembered per character and per target field;
they also apply to **3 takes** and quick directions. Empty fields remain selectable for when you fill them in.

On **Voice**, **Voice direction — highest priority** holds accents, speech quirks and dialogue rules, such as
“clipped London accent; end questions with ‘yeah?’; keep slang light.” It overrides conflicting voice/style
directions in the checked fields or the ordinary edit instruction while keeping other character facts intact.
It applies to example dialogue, first messages, alternate openings and dialogue drafted by **Build the rest for me**.
Both **Structured** and **Raw text** expose the same AI controls. Context choices and voice direction are Studio
preferences; the generated card text exports normally without adding nonstandard fields to the V2/V3 card.

### Character Profiles

An authoring profile guides Studio’s writing. It is not a chat preset (how you play) or a Connection Manager profile (where a request goes). Changing it leaves your card, live chat, image settings and connection alone.

- **General Character** follows the brief. **SFW — Short Encounter** plans a focused social meeting; **SFW — Living Character** develops independent interests and shared history. SFW narrows writing even in an Adult project.
- **NSFW — Short Encounter** explores attraction and boundaries. **NSFW — Challenge Encounter** adds counterplay and outcomes. **NSFW — Living Character** balances everyday and intimate life. These require adults and an explicit **Adult** project level under **AI instructions**. Selecting one never raises the level for you.
- **Adventure Encounter** gives an obstacle multiple solutions. **Adventure Companion** has goals after the quest. **Game Master** creates a narrator with several actors and world rules.

Cards without an assignment use **General Character** (or **Game Master** for narrators). Existing character instructions instead become one editable **Legacy Custom** profile on upgrade. Deleting it is permanent; original instructions remain for old runs and unrelated tools. A missing assigned ID needs an explicit replacement or library import before writing with AI. Manual editing and exports still work. Renaming or editing a writer affects future requests, never existing prose.

The automatic concept step also makes a private blueprint. The original brief stays separate from the model’s premise. Card, opening, linked lore and critique requests can use these notes until you change the card, assignment, answers or writing method. Restricted edits omit inseparable history. If a pending run’s inputs change, keep its completed work and start a fresh run. Old runs finish with their original instructions.

In **Advanced tools → Character Profiles**, choose **New profile** for a blank writer. Link modules in order or leave them out; local direction wins. Or inspect a built-in and **Duplicate** it. Copies keep shared links. To fork a link, duplicate the module, then unlink the old one and link your copy. Changes affect all named dependents.

**Export** saves a JSON definition with its linked modules. **Export collection** uses the filtered list. Review packages of up to 1 MB before installing. Identical dependencies are reused; conflicting definitions get separate copies unless you explicitly update a custom item and its listed dependents. Built-in roots always copy. Packages do not include private work. Project ZIPs contain private answers and plans, not library definitions; move those separately.

Under **Creation controls**, add a toggle, then a short text control. Set **Show when** to that toggle and **Equals** to Yes. Hidden answers stay private and are not required. Override or hide a linked default on a profile without editing the shared module. Expand options under the picker to answer; each character remembers its own choices.

In **Knowledge and examples**, limit a group by stage and field. **always** includes everything, **manual** uses only checked entries, **keyword** matches literal text without case sensitivity, and **random** or **weighted** draws distinct entries up to your count. A larger positive weight makes an entry more likely. A run reuses its draws. Examples illustrate style, not facts. **Test a writing request locally** shows the instructions, context and schema without sending anything.

Allow up to 256 entries per group and 16,000 characters per entry. Selected groups must fit 12,000 characters each including labels, all guidance 32,000, and the prepared system, user text and JSON schema together 60,000. Reduce the named contribution rather than relying on truncation.

The chosen writer guides ideas, card drafts, writing from a picture, remix results, field edits, opening generation, **Adjust with AI**, **Build the rest for me**, and **Invent 3** test scenarios. **Critique & fix** reads the actual openings, voice direction and linked lore. Fixes to existing cards wait for review; unsupported list edits stay notes. Only a new card’s automatic polish can apply eligible fixes directly. Picture generation, simulated replies, live chats and chat presets do not receive the profile.

### Your instructions, your rating

The studio's editable writing instructions are on **Advanced tools → AI instructions** (also available through
**Find** / `Ctrl` `K`). Read an instruction, rewrite it, or put it back with **Reset**. Your
versions are kept in SillyTavern's extension settings and used in every project.

<div align="center">
  <img src="docs/assets/shots/instructions.webp" alt="The AI instructions page: three content levels (Keep it SFW, Mature themes selected, Adult explicit allowed), a search box, and the instruction groups with the Mature themes rule open for editing" width="92%" />
</div>

Each project has a content level, and it goes into every writing task and every picture:

| | **Keep it SFW** | **Mature themes** (default) | **Adult, explicit allowed** |
|---|---|---|---|
| Writing | Romance stays affectionate; no nudity or graphic gore | Romance, desire, violence, dark themes, strong language; sex stays implied | As explicit as the story calls for |
| Pictures | Safe tags, nudity kept out | Only nudity kept out | Nothing kept out |

Mature and adult tell the model it is fiction by and for adults, with no disclaimers and no toning it down, and the
critique judges craft, not morality. One line is fixed and always added: *"Anyone in romantic or sexual content is an
adult."*

> The model still has its own rules. If a cloud model refuses something your project allows, try another one (the
> **AI setup** lets you pick a separate model for writing), or a local model.

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## ✦ What one line made

The idea we typed:

> *A lighthouse keeper on a storm-bound northern island who secretly helps smugglers, and I am the new coast guard
> inspector who just arrived.*

About five minutes later, with DeepSeek V3.1 via OpenRouter:

- **Premise:** *The Keeper's Signal*. A coast guard inspector has to uncover the truth about a reclusive keeper
  who is secretly the linchpin of a smuggling operation on a remote, storm-lashed island.
- **Character:** **Cillian Valour**. Late fifties, "carved by the sea and solitude", loyal to the islanders,
  morally flexible for a cause he thinks is just. Plus three alternate openings.
- **Lorebook:** ten entries, including *Serpent's Maw* (the hidden mooring), *Captain Rostov*, the *Sea-Serpent*,
  the light signals, and the VHF radio "that poses a constant eavesdropping risk".
- **Preset:** a main prompt plus *Keeper Directive* and *Tone & Continuity Reminder* prompts.
- **Regex:** *Hide Model Thinking* and *Strip User OOC Notes*, both with passing tests.
- **Quick Replies:** *Continue*, *Summarize Scene*, *Log Suspected Drop*, *Roll Storm Severity*.
- **Images:** avatar, full-body and background prompts.
- **Polish:** a self-critique that caught the first message giving away the smugglers' captain too early.

A taste of the first message:

> The storm hammered against the thick glass of the lantern room, each gust making the ancient iron frame groan.
> (…) *"So. Are you going to help me keep the light burning, Inspector, or are you just going to watch?"*

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## Persistent opening illustrations

In **Characters → Openings**, the first message and each alternate greeting have **Generate illustration**, **Replace illustration** and **Remove illustration** controls. Configure NanoGPT image editing and the normal creation text connection first; choose/upload the character's original portrait in **Pictures**. No active chat or user reply is needed. The selected opening and card details supply the scene; the selected original portrait anchors identity/style. First-person user POV keeps the character visible and the user completely off-screen.

Generation saves a reusable picture with that opening without changing the avatar. Editing text or choosing another portrait marks it potentially outdated; nothing regenerates automatically. Images follow explicit alternate row moves/removals, including duplicate greeting text. Remove clears only the managed illustration, not the opening or hand-written image markup. Undo restores the association. Images remain in the project picture library until explicitly deleted.

Use **Export & use → Review & apply to SillyTavern…** (or **Create as new SillyTavern character**) to write native inline Markdown into the saved first/alternate greetings. Project-wide apply/create and exports use the same associations. Saved pictures are reused without another image request. Existing historical chat messages are not rewritten: start a new chat/select the updated card opening to see it. Opening images in Markdown can contribute local URL text to prompts; binary image data is never inserted into greeting text.

**Portable sharing: choose CHARX.** It includes validated, content-addressed PNG assets and native ST 1.19-compatible destination links. Importing into Studio restores clean editing text and fresh local image IDs/URLs. The default ST CHARX importer can extract those images without this extension rendering the greetings. Destination folders follow the card's sanitized display name (not its avatar filename); different images for duplicate names have distinct hash filenames. After import, ordinary native renames keep the already materialized links; if another tool rewrites/strips assets or Markdown, portability cannot be guaranteed.

**PNG and JSON do not bundle extra image files.** They retain local links and show a warning: those links need the original files on the same installation. Use CHARX to move an illustrated card to another installation. Missing/corrupt images fail apply/export rather than silently discarding them. Apply reads back the exact native greeting fields; a verification failure is reported with the live backup retained. Imported assets and owned local images have URL/size/PNG validation; CHARX expansion is bounded.

One explicit generation click submits at most one image request; there are no automatic paid retries. Cancellation cannot guarantee a refund for a request already submitted. Test fixtures verify payloads, persistence and portability logic, not live model visual quality. Group-only greetings are not illustrated by these controls.

## NanoGPT scene illustration

One button illustrates the **current live conversation**, not only a fixed emotion. The original portrait anchors identity and drawing style; the scene can change clothes, surroundings, pose, expression and framing.

**First portraits and ordinary pictures (1.3.5):** NanoGPT also supports deliberate text-to-image generation. A new character needs no uploaded portrait: **Generate picture** paints from the written appearance/prompt, saves it, and selects the first portrait as the avatar. Later ordinary pictures use that selected portrait when reference use is enabled; uncheck **Use this character’s portrait as a reference when supported** to deliberately paint from text instead. Text-only models are valid for first/new pictures, but cannot edit an existing reference. Choose a model that supports the requested mode. NanoGPT is also available for the selected **Portrait** step in the regular character-creation pipeline; failed image requests or image saves are never automatically retried. Expression packs still require ComfyUI.

**Chat framing (1.7.1):** The chat shortcut and Pictures scene preview use your viewpoint and keep the character in focus. The prompts prefer to keep your body out of frame but allow natural contact, such as a hand taking an umbrella. Both the scene writer and the image model are told to keep your face hidden, even in reflections, using framing or natural obstructions. Opening illustrations still keep you entirely off-screen.

1. Open a one-character SillyTavern chat. Bring that exact character into Studio with the character-panel feather or **Home → From SillyTavern**, then open **Pictures**. Its portrait must be loaded or selected.
2. Under **AI setup → Images** (or **Image settings**) select **NanoGPT**. Set a **browser-saved API key** and an editing-capable model ID. **Load image models** discovers supported models without spending image credits. Examples include `bytedance/seedream-v5.5`, `hidream-o1-image` and `hidream-o1-image-dev`; availability is controlled by NanoGPT.
3. Choose **Auto** output resolution or a size advertised by the selected model. Choose the initial context and per-update message limit (default 12, maximum 40). The first illustration, or a rebuild after a covered edit, deletion, visibility change, reorder or swipe, reads only the most recent visible text. It cannot recover omitted events. Each window allows 18,000 characters, up to 6,000 per message. Later requests process all new visible turns in order, splitting long messages as needed.
4. Return to **Pictures** and click **Illustrate current scene**. Optional visual direction can specify framing or emphasis. The normal creation connection/profile supplies the text LLM, including a NanoGPT text connection if that is what you already use.
5. The new image and its scene description appear in a preview and the character gallery. Expand **Generated editing instructions** to inspect the actual prompt. The avatar, card, chat messages and existing expressions are not replaced. This action does not insert the image into chat or update the Character Expressions sidebar.

**Chat quick action (1.3.4):** once NanoGPT is configured, use **More menu → Illustrate current scene**, directly after **Continue**. It finds or imports the exact active character, reuses its existing project or creates one if needed, and runs entirely in the background. It adds a native image attachment to the latest visible character reply (not a later user/system message) and saves the chat. Studio stays closed; the active project/navigation is not switched. The gallery also retains the result. Existing native, legacy or inline images disable/refuse the action before LLM/image work; a saved image from another tab is checked too. Duplicate clicks and concurrent same-browser-tab actions are blocked. Message edits, swipes, deletions and chat changes invalidate the target; it never silently retargets a newer message. Missing setup produces an error without opening Studio. Native chat save failures are read back and reported rather than treated as success; a visible attachment is kept so clicking again cannot incur another image charge.

**Scene memory and privacy:** Pictures and More share the latest physical facts, eligible turn count and history digest for each account handle, character avatar and saved chat in this browser. The checkpoint contains no transcript, image or editing prompt. It is not written to chat, cards, Studio projects or exports. Gallery images still keep their own generated instructions. This local storage is unencrypted, readable by same-origin scripts and can outlive a deleted chat. Clear the site’s storage to remove it (this also removes browser-saved keys), or remove only entries starting with `creative-studio:scene:`. Without Web Locks, memory is limited to this tab’s session. Without account identity, usable storage or secure hashing, Studio warns and works from recent messages without saving continuity.

**Credentials and privacy:** **Save key** always saves the NanoGPT API key in this browser's local storage for the current ST account, separately from projects, extension settings, backups and exports. It survives reloads/restarts until **Forget saved key** or clearing site storage. Other browsers/devices require entering their own key. The storage namespace comes from the stable current account handle (`/api/users/me`); saving a key does not write account metadata or depend on a delayed settings save. Browser storage is readable by same-site scripts/extensions and is not an encrypted server vault. Optional ST vault selection still requires a server already permitting key exposure; Studio does not enable exposure or rotate keys. NanoGPT is called directly at `https://api.nano-gpt.com`. Portraits are re-encoded to strip embedded card metadata. Bounded card/chat text goes to the creation LLM; the prepared portrait and editing instruction go to NanoGPT.

**Limits and cost:** one click submits at most one paid image-generation request; there are no automatic image retries. Text is billed separately by your creation provider. Each new batch needs one scene update; unchanged scenes skip that step. Before multiple updates, Studio shows the message and request counts. Declining sends nothing to either model. Image direction takes a separate text request and may need a repair call. Completed updates survive a failed render. Ordinary chat never runs scene analysis or injects these facts into roleplay. Cancellation stops waiting and prevents subsequent steps, but cannot guarantee a submitted provider job is cancelled or refunded. Image-input capability and supported resolutions are checked before generation. Missing/invalid portraits and unsupported models fail rather than falling back to text-to-image. Chat changes cancel the action and stale results are not attached. Group chats are not supported by this action. No model guarantees perfect identity retention, particularly when a close-up reference must become a full-body scene. Background-removal/expression-pack generation still uses ComfyUI. The whole-chat/metadata equality guard was removed at user request in 1.3.3: native integrity/cache/plugin bookkeeping can legitimately differ from disk. Reply/chat/swipe ownership and already-image protection remain. Chat saving uses native whole-chat persistence; avoid simultaneous editing from another tab/device because remote full-chat conflict protection is no longer provided.

[Verification instructions](docs/TESTING-SCENES.md). Automated and browser integration tests use explicitly labeled service fixtures; they do not establish live model quality or account billing entitlements.

## ✦ Pictures, too

<div align="center">
  <img src="docs/assets/pictures.webp" alt="One generated character: an avatar, a full-body picture and a workshop scene, and below them eight transparent expression sprites (neutral, joy, love, surprise, embarrassment, fear, sadness, anger) that all share one face" width="100%" />
  <br />
  <sub><i>Real output: Tinker from</i> The Glitch That Gnaws<i>, painted on a laptop RTX 5070 Ti through ComfyUI. About 30 s for a portrait, then about 16 s per sprite.</i></sub>
</div>

<br />

Connect **ComfyUI** through **AI setup → Images → ComfyUI → your address → Connect**, then choose a checkpoint.
Open a character, then **Pictures**. The main navigation and the character's Pictures tab open the same workspace,
locked to the character you last opened. Its name stays visible, and its prompt draft follows it across pages.
Choose **Picture type**, write a **Picture prompt**, and press **Generate picture**. **Help write prompt** is an
optional writing step beside the same prompt box; it does not generate an image. **Image settings** opens the
image generator settings directly. If no generator is configured, the Generate button remains visible with setup guidance.

The character's **current portrait** appears at the top of Pictures automatically. An existing card image is reused;
if an older import lost its portrait link, Studio can recover the PNG from SillyTavern using its saved source or a
unique match of the original name, description and first message. It never chooses by name alone or replaces a
portrait you already selected. Deliberately deleted portraits stay deleted.

At the top of Pictures, **Choose avatar** shows your saved pictures. Click the image you want: exactly one is marked
**Current avatar**. **Upload portrait…** selects a new image from your computer. Previous portraits remain available,
and Undo restores the previous choice. The selected image is used for PNG and CHARX exports, including cards with an older imported icon.
The **Expressions** section shows the exact portrait used as the face reference. Existing expressions keep their images
until you regenerate them; their preview is separate from the avatar and never puts the avatar behind an expression. Start with
**Generate one expression**, inspect it, then generate the missing moods. **Delete picture** and
**Delete expression** are directly below each image, with confirmation and Undo. **Delete character** removes
the whole character instead.
The first generated portrait becomes the avatar if the character has none. Further pictures appear in that character's
gallery. **Project picture library** is the separate view of all project images, including unused files.
**You never touch a workflow:** the studio builds them in code.

- **Portraits, full body and scenes.** The AI writes the prompts in the style your checkpoint wants: score tags for
  Pony, booru tags for Illustrious, plain sentences for realistic SDXL. Fast DMD2/Lightning checkpoints get fast
  sampling, and a second 1.5× pass sharpens portraits.
- **Expressions with a face reference.** One test mood, 8 core moods or all 28 of SillyTavern's. The selected
  portrait conditions both the starting image and the sampling model. **IP-Adapter Plus Face** is the default
  for illustrated/anime faces; **FaceID Plus v2** is available for photographic faces. Identity and expression
  strength still vary with the portrait and checkpoint, so inspect one result first. The studio stops on adapter
  failure instead of silently generating an unconditioned person. Background removal is optional. If its node
  fails during generation, Studio retries once with the background kept and the same portrait, adapter and seed,
  then keeps backgrounds for the rest of that run and reports the change. GPU out-of-memory errors stop without
  retrying that failure; free GPU memory before trying again. You can also turn off **Transparent expression sprites**
  in **Image settings**.
- **Adapter setup.** Install [ComfyUI IPAdapter Plus](https://github.com/cubiq/ComfyUI_IPAdapter_plus), a compatible
  SDXL/SD1.5 checkpoint, the matching Plus Face or FaceID adapter, and CLIP Vision. FaceID also requires InsightFace
  and its matching LoRA. Custom text-to-image workflows do not replace the expression adapter workflow.
  Old expression sets are marked for regeneration when their reference or method differs from the current choice.
- **Other pictures from the avatar.** When FLUX Kontext is available, new portraits, full-body pictures and scenes
  can use the avatar as a reference edit. Without it, those ordinary picture requests use their written prompts.
- **Straight into SillyTavern.** *Install in SillyTavern* fills Character Expressions, and CHARX exports carry
  the sprites as V3 emotion assets.
- **Your own workflow, if you like.** Export it from ComfyUI with *Export (API)*, then choose *Use my own…*. The prompts, size,
  seed and checkpoint are filled in for you. Workflows with SillyTavern's `%prompt%` placeholders work too.
- **Your content level.** Pictures follow the project's content level: SFW keeps them safe, mature keeps only nudity out, adult keeps nothing out.

<div align="center">
  <img src="docs/assets/moods.webp" alt="SillyTavern's default character Seraphina: her original anime avatar, animated so that only her face changes through her moods, beside twelve expression sprites made from it (joy, amusement, pride, relief, embarrassment, surprise, fear, nervousness, sadness, grief, anger, disgust) in exactly the same art style, and below them a full-body picture and an empty forest scene, both made from the same avatar" width="100%" />
  <br />
  <sub><i>Historical output from the earlier FLUX Kontext expression workflow: ST's Seraphina, about 40 s per mood. The current expression controls use the face-reference adapters described above.</i></sub>
</div>

<br />

It goes through SillyTavern's own ComfyUI connection, so there's no CORS setup: any ComfyUI your SillyTavern can
reach works. Prefer SillyTavern's Image Generation extension? Pick it instead. Sprites need ComfyUI.

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## Creative Library

**Create adaptation…** on a project Character makes a reusable edition, not a playable card. An opening or situation defaults to Automatic (save a valid result); a dependent role, relationship, setting or species defaults to Reviewed. Override per operation, or choose Manual to edit offline. Preserve protects a fact; Adapt retains ancestry, Replace creates independent text, Remove excludes the fact and Add component supplies new material. Resolve conflicts and revise affected dependencies before saving. Inspector → Review → All resumes comparisons even in direct field mode.

Open **Advanced tools → Creative Library**, Find or Help. This project saves with your draft; Account is shared across your projects. Promotion copies the selected dependency tree without relinking. A creative JSON package contains selected definitions and effective dependencies only (up to 256 definitions and 1 MB), not private evidence, excluded history, cards, drafts, connections or media. Read the actual writing before sharing. Import reuses matching revisions and copies conflicts unless you explicitly confirm an update.

A **component** is one reusable piece of writing, such as a voice, habit or ability. A **composition** groups components and other compositions. Two Characters can share a Species without sharing their histories. Start with one Personality if that’s all you need. Names are labels: references use stable IDs and accepted revisions, not the latest similarly named item.

**Share a card, not your workspace.** Generate card creates a new draft. Use **Export & use** separately for approved native JSON, PNG or CHARX and share the linked World Info file if needed. CHARX carries embedded assets. Native imports do not reconnect to your sources. In a bundle, same-name cards have numbered filenames; check their contents before installing.

Keep the entire backup ZIP and `project.studio.json` private. They can contain source excerpts, writing plans, revisions, reviews and conversations. Opening a copy restores its own decisions and accepted snapshots, not your Account catalog. Use **Disconnected Account → Reconnect and compare Account** to review a match, or **Detach** to keep a local copy. If a snapshot is damaged, restore a good backup before reusing that composition; its playable card still works.

Before upgrading, keep a private backup. To roll back, first export any new reusable definitions and playable cards. Restore the earlier extension and pre-upgrade backup; an older writer may drop new private fields. Leave the separate Account document intact. Restoring a project does not undo live SillyTavern changes.

## ✦ Already have characters?

<div align="center">
  <img src="docs/assets/bring.webp" alt="SillyTavern's character panel with the Creative Studio feather circled, and an arrow to the studio showing the same character on its stage, with its lorebook and its sprites already in the project" width="100%" />
  <br />
  <sub><i>SillyTavern's own Seraphina: one click brought her in with her lorebook “Eldoria” and all 28 of her sprites, in under three seconds.</i></sub>
</div>

<br />

Your SillyTavern library is the other way in. Click the **feather** in SillyTavern's character panel (next to
Export), or choose **Home → From SillyTavern**.

- **Everything comes along.** The card and its avatar, the lorebook the character is linked to, and its expression
  sprites (from its Character Expressions folder, even one you have overridden).
- **Improve it.** In **Write**, expand **Build more or review this character with AI** for *Critique & fix*.
  Use **Ask AI** beside a writing field for *Add to it*, *Rewrite* or *3 takes*.
- **Or add what it lacks.** *Build the rest for me* says up front what it will add (openings, a lorebook, a preset,
  regex, Quick Replies, image prompts, a portrait) and never overwrites what is already there.
- **Apply when ready.** In **Export & use**, *Review & apply to SillyTavern…* shows a field-by-field diff for a
  linked character and backs up what it replaces. *Create as new SillyTavern character* links your draft to the new card, leaving the original untouched.
- **Choose the link.** In **Export & use**, check the filename beside *Linked to*. Use *Change linked character…* or
  *Link to SillyTavern character…* to choose the target for future updates, chat illustrations and the feather shortcut.
  Linking or unlinking never copies card text or replaces your pictures. If another draft in this project already uses a card,
  unlink it there first. Project-wide Apply offers to create a new card for an unlinked draft, not update the old one.

Characters the studio sends to SillyTavern arrive already linked to their lorebook, so nothing needs wiring up by hand.

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## ✦ The tour

It is a full workbench, not just a generator. Everything the AI makes stays editable by hand, and every
workshop has its own **AI buttons** for when you only want one piece.

> **About the visuals:** the feature screenshots and generated-image demonstrations in this README were captured before
> the 0.3 redesign. Their layouts and some labels differ from the current app. Follow the
> [current navigation above](#-start-here) and the captions here to find each feature. Recorded generation times
> are examples from those earlier runs, not benchmarks for the current release.

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/assets/shots/generate.webp" alt="Project view with the Generate a complete roleplay panel and a finished run" />
<b>Home → Generate with AI</b>: choose a scope, enter an idea (or none), and optionally customize tone and steps.
</td>
<td width="50%" valign="top">
<img src="docs/assets/shots/character.webp" alt="Character editor with the concept panel and card fields" />
<b>Characters</b>: Write, Openings, Voice, Pictures, World and Export &amp; use. <i>Ask AI</i> opens writing controls; <i>Build the rest for me</i> and <i>Critique &amp; fix</i> are in Write's expandable AI section.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/assets/shots/greetings.webp" alt="Greetings tab with a first message and three alternate openings" />
<b>Openings</b>: generate alternate greetings that each start somewhere new.
</td>
<td valign="top">
<img src="docs/assets/shots/activation.webp" alt="Lorebook activation preview showing which entries fire and why" />
<b>World</b>: edit lorebooks, then type a test chat to see which entries fire, what beat them, and exactly what reaches the model.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/assets/shots/preset.webp" alt="Chat Completion preset in the Prompt Manager editor" />
<b>Advanced tools → Writing presets</b>: a full Prompt Manager editor, an assembled-prompt preview, a live dry run of ST's real prompt, and generation from goals (or from the project, if you leave the goals empty).
</td>
<td valign="top">
<img src="docs/assets/shots/regex.webp" alt="Regex Lab with a character-scoped script" />
<b>Advanced tools → Text cleanup</b>: the Regex lab, with recipes, a stage-by-stage preview in a sandboxed worker, and checks for common mistakes.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/assets/shots/quick-replies.webp" alt="Quick Reply set editor with generated buttons" />
<b>Advanced tools → Quick Replies</b>: the STscript editor, story-tool recipes, SillyTavern's own parser, and a review of side effects before a test run.
</td>
<td valign="top">
<img src="docs/assets/shots/compatibility.webp" alt="Compatibility table comparing V3 spec validity with SillyTavern support" />
<b>Character → Advanced → Compatibility</b>: see which valid V3 fields SillyTavern actually uses.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/assets/shots/stage.webp" alt="Pictures tab: the character's transparent joy sprite standing inside the painted workshop scene, above the prompts" />
<b>Character → Pictures</b>: the earlier screenshot shows the stage. The current page starts with the character's current portrait, followed by an editable prompt and <i>Generate picture</i>; the stage is inside <i>Expression sprites</i>.
</td>
<td valign="top">
<img src="docs/assets/shots/sprites.webp" alt="Eight expression sprites on a transparency checkerboard with Paint missing, New face and Install in SillyTavern" />
<b>Character → Pictures → Expression sprites</b>: eight (or 28) moods, with background removal when supported, and an <i>Install in SillyTavern</i> action.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/assets/shots/ai-setup.webp" alt="AI for creation panel with the provider list and OpenRouter's model list" />
<b>AI setup</b>: choose a writing connection, add a provider, and configure Images. Keys live in SillyTavern's vault.
</td>
<td valign="top">
<img src="docs/assets/shots/palette.webp" alt="Command palette searching for lore" />
<b>Ctrl+K</b>: jump to any workshop, character, lorebook or preset, or run an action.
</td>
</tr>
</table>

<details>
<summary><b>Everything each workshop can do</b></summary>

<br />

| Area | What you can do |
|---|---|
| **Home** | Import, bring in, write or generate a character; choose generation scope; review project checks and links. **Project details & notes → Download private backup…** exports ST-native files plus a re-importable project. **Use in SillyTavern…** opens the application plan; supported updates record live backups. |
| **Characters** | Write, Openings, Voice, Pictures, World and Export & use; a basics checklist; **Ask AI** for additive edits, rewrites or three takes; **Build the rest for me** and **Critique & fix**. Advanced tabs retain the full V3 fields, embedded lore, metadata, assets, extensions and compatibility checks. Import PNG/CHARX/JSON; upload a portrait; export PNG, CHARX or JSON; create or update a SillyTavern character with linked lore. |
| **World** | Build linked lorebooks; steer entry content with **Ask AI**; entry controls, checks and **activation preview**; extraction from text or chat; contradiction and gap audit; trigger-word suggestions. |
| **Advanced tools → Writing presets** | Generate a preset from goals or from the project; Chat Completion Prompt Manager editor (order, enable, roles, relative/in-chat depth, triggers, forbid overrides, divider markers used by large community presets); samplers and formatting; assembled-prompt preview with token counts from ST's tokenizer; **live dry run**; AI critique; versions and compare; Text Completion instruct/context/system-prompt/reasoning templates rendered by **SillyTavern's own functions**; connection profiles shown as *selections*, separate from preset contents |
| **Advanced tools → Text cleanup** | One-click recipes; global, preset-scoped and character-scoped scripts in engine order; **stage preview** (saved text, display, prompt, edit, World Info, reasoning) with fixtures, in a worker with a timeout; lint; order-sensitivity detection; direct-edit mode adds only scripts that pass their own tests |
| **Advanced tools → Quick Replies / STscript** | Story-tool recipes; every v2 option; source editor + readable outline; syntax check with **SillyTavern's real parser**; argument checks from the live command registry; effects and dependency panel; command reference; reviewed test run; live install through Quick Reply's own importer |
| **Try a conversation** | Sandbox runs built from project artifacts through any connection profile; AI-played user turns; *Invent 3* test scenarios; the exact prompt of each reply; capture of the live ST chat with its active configuration; ratings, notes and side-by-side comparison. Every run records model, profile, preset hash, card hash, activated lore and regex |
| **Pictures** | Follows the working character. Edit a saved prompt, optionally ask AI to draft it, then **Generate picture**. Upload a portrait, browse that character's gallery, or expand **Expression sprites**. **Project picture library** searches all project images, filters expressions or unused pictures, and offers usage details and removal with Undo. |
| **Inspector** | Pending proposals, provenance history, snapshots, live-SillyTavern backups with restore |

</details>

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## ✦ Which AI does it use?

**Whatever SillyTavern is already connected to.** If SillyTavern
can chat, the studio can create.

- **Best results:** a **Chat Completion** connection (OpenRouter, OpenAI, Claude, DeepSeek, Google, Mistral, or a
  local server through *Custom (OpenAI-compatible)*). The studio sends a JSON schema, which most providers honour,
  and it parses and repairs the answer either way.
- **Text Completion** works too. The studio asks for JSON by instruction and repairs what comes back.
- **Want a different model for writing than for playing?** Click **Studio tools → AI setup** (or
  *＋ Add a provider…* in any *Creation model* menu). Pick OpenRouter, OpenAI, Claude, Google AI Studio, DeepSeek,
  Mistral, Groq, xAI, **LM Studio**, **Ollama** or any OpenAI-compatible server. Paste a key, or reuse one already
  stored in SillyTavern, then load the provider's real model list, pick one and save. A **Test** button checks the
  round trip. Your chat connection stays untouched.
- **Local models:** they work. Bigger instruct models with solid JSON do much better, and on CPU a full run takes a while.

> 🔒 **Keys entered through the provider form go to SillyTavern's vault.** The studio stores a normal
> *Connection Manager* profile referring to that key by id, rather than copying the key into the project.
> SillyTavern's active chat key is preserved. Project bundles can contain imported connection-profile fields,
> including custom URLs: do not put credentials in URLs, and inspect those fields before sharing a bundle.
> The private, re-importable ZIP (`project.studio.json`) includes history and keeps **Adjust with AI** conversations and pending edits.
> Share the native card and World Info files instead if you only want to share approved content.

**Earlier end-to-end runs:** DeepSeek V3.1 via OpenRouter (full roleplay in about five minutes), and a local qwen3 8B
through Ollama (slow on CPU, but complete). The 0.3 usability checks did not make paid model or image-generation
requests; see [verification details](docs/STATUS.md).

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## ✦ Safe by design

- **Projects first.** Editing a project does not update installed SillyTavern characters or tools. Applying a
  project, creating or updating a character, and installing sprites or scripts are explicit actions.
- **Backups.** Home requires a listed Studio project snapshot before bulk apply. It does not roll back live data. Restore supported live updates separately from Inspector → Snapshots → Live SillyTavern backups. Expression-sprite
  installation and Quick Reply installation through Home's application plan do not save the previous files or set;
  back up existing expressions and Quick Reply sets before replacing them through those paths.
- **Undo project edits.** Use **Studio tools → Undo**, or Ctrl+Z / Ctrl+Y outside text fields. Advanced-item
  deletion also offers Undo in its notification. Undo history resets when loading a project; snapshots provide
  longer-term recovery. Undo does not reverse an install or update in SillyTavern; restore a live backup where one
  was recorded, or your own backup for the installation exceptions above.
- **Scripts never run on their own.** Quick Replies are added, not executed. Test runs are explicit and list
  their side effects first. Regex previews run in a sandboxed worker with a timeout.
- **Provenance.** Every AI change records the model, the prompt and when it was made.
- **Two tabs, one project?** Saves detect the conflict instead of silently overwriting.

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## ✦ FAQ

<details>
<summary><b>Where did STscript, image generation and expressions go?</b></summary>
<br />
They are still included. <b>Advanced tools → Quick Replies</b> opens the Quick Reply and STscript workshop.
For pictures and expressions, open a character and choose <b>Pictures</b>. The main <b>Pictures</b> button follows
that same character. Write a prompt and press <b>Generate picture</b>; use the <b>Expressions</b> steps for moods.
<b>Image settings</b> opens the generator configuration. <b>Project picture library</b> shows all project images.
</details>

<details>
<summary><b>How do I delete a preset, script or Quick Reply?</b></summary>
<br />
Use <b>Delete</b> beside its name in the project sidebar or workshop list. The editor also labels the scope:
<b>Delete set</b> removes a whole set, while <b>Delete button</b> removes one reply. Confirm the named item, then use
<b>Undo</b> if needed. Deleting the project copy does not remove an installed SillyTavern item.
</details>

<details>
<summary><b>I have zero ideas. Does it still work?</b></summary>
<br />
Open <b>Home → Generate with AI</b>, choose what to create, leave the idea box empty and press <b>Surprise me</b>.
The optional dials under <b>Customize tone &amp; steps</b> (genre, tone, point of view, reply length) nudge it without asking you to write anything.
</details>

<details>
<summary><b>It keeps toning my story down. Can I change what it tells the AI?</b></summary>
<br />
Yes. Set the project's content level with the pill in Studio tools (<i>Mature themes</i> is the default, <i>Adult</i>
allows explicit content), and open <b>Advanced tools → AI instructions</b> to read or rewrite the editable writing instructions. Your
versions apply to every project; <b>Reset</b> brings the studio's own back. A cloud model can still refuse on its own
account; if one does, pick another writing connection in <b>AI setup</b>.
</details>

<details>
<summary><b>Will it mess with my existing characters, presets or lorebooks?</b></summary>
<br />
Pulling something from SillyTavern makes a project copy. Editing or deleting that copy leaves the installed item
alone. Use <b>Home → Use in SillyTavern…</b> to review a project application plan, or a character's
<b>Export &amp; use → Review &amp; apply to SillyTavern…</b> to inspect its changes. Workshops also have explicit
save/install actions. Supported updates record live backups; expression installation and Quick Reply installation
through the project plan require your own backup of existing items before replacement.
</details>

<details>
<summary><b>Can I use it on a character I already have?</b></summary>
<br />
Yes. Click the feather in SillyTavern's character panel, or <b>Home → From SillyTavern</b>. Its lorebook and sprites
come along. In the character's <b>Write</b> tab, expand <b>Build more or review this character with AI</b>.
<b>Critique &amp; fix</b> revises the card or proposes changes according to your AI edit mode.
<b>Build the rest for me</b> fills missing pieces and offers final polish for review, keeping your existing writing.

A card file works too (PNG, CHARX or JSON): use <b>Home → Import a card</b> or drop it into the studio.
<b>Import card…</b> is also on Characters, under the <b>+</b> next to <i>Characters &amp; scenarios</i>, in the project menu at the top
left and in Ctrl+K. Opened an empty character by mistake? It offers <b>Import card…</b> right at the top, and the card
takes its place.
</details>

<details>
<summary><b>How do I get rid of pictures I don't need?</b></summary>
<br />
Use <b>Delete picture</b> directly under a gallery image, or <b>Delete expression</b> under a mood. The named
confirmation explains shared uses; deletion clears the picture's project references. <b>Delete character</b>
removes the whole character instead. <b>Pictures → Project picture library</b> also has direct delete buttons,
and opening an image shows which characters use it. The <b>Unused</b> filter finds pictures no character uses;
<b>Remove unused</b> offers to clear them together. Removing a character also removes pictures only it used.
Use <b>Studio tools → Undo</b> to restore a removal.
</details>

<details>
<summary><b>Do I need ComfyUI?</b></summary>
<br />
No. Without it the studio still writes the image prompts, and you can paint them anywhere. With SillyTavern's Image
Generation extension it can paint through that. ComfyUI adds the built-in workflows, the checkpoint-aware prompts and
the expression sprites. If ComfyUI runs on another machine, start it with <code>--listen</code> so SillyTavern can reach it.
</details>

<details>
<summary><b>My character already has a picture. Will the sprites look like it?</b></summary>
<br />
Yes: they are made from it. The studio sends the avatar to ComfyUI and, if you have a FLUX Kontext model, edits only
the expression, so the art style, outfit and pose are the picture's own. The studio finds what your ComfyUI can do by
itself (Kontext, FaceDetailer, background removal, a node that takes the picture inline) and remembers it. For the
picture to go in without an upload, ComfyUI needs <i>ComfyUI-Easy-Use</i> or <i>comfyui-tool-nodes</i>; otherwise start
ComfyUI with <code>--enable-cors-header</code>.
</details>

<details>
<summary><b>How many model calls does a full roleplay take?</b></summary>
<br />
About a dozen: one per step, plus the occasional retry or repair. With a fast cloud model it takes a few minutes.
</details>

<details>
<summary><b>Where are my projects stored?</b></summary>
<br />
In your SillyTavern user files (<code>data/&lt;user&gt;/user/files/cstudio-*.json</code>), saved automatically, with media
next to them. They follow you across browsers on the same SillyTavern. Under <b>Home → Project details &amp; notes</b>,
<b>Download private backup…</b> exports project data and ST-native files; <b>Open project or bundle…</b> imports one.
The bundle is not a complete portable media backup: the project JSON retains media URLs, and not every gallery
image or expression is embedded or remapped. Back up the SillyTavern media files too when moving installations.
Individual PNG cards embed their avatar, and CHARX exports can carry their packaged assets. Autosave saves your
Studio project; it does not apply its changes to your SillyTavern chat.
If saving fails, use Retry save or Ctrl+S. Cancel keeps your edits and Undo. Only continue with a browser
copy when Studio has verified the exact revision: reopen it from the project list in the same browser,
device and account when the list is available. Clearing site data can erase it. Discard can lose edits.
</details>

<details>
<summary><b>Keyboard shortcuts?</b></summary>
<br />

| Keys | Does |
|---|---|
| `Ctrl` `Shift` `S` | Open / close the studio |
| `Ctrl` `K` | Command palette: jump to any workshop or artifact |
| `Alt` `1`…`8` | Switch workshop (8 opens Pictures) |
| `Alt` `I` | Toggle the inspector |
| `Ctrl` `Z` / `Ctrl` `Y` | Undo / redo (outside text fields) |
| `Ctrl` `S` | Save now |
| `Esc` | Close |

</details>

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

## ✦ For tinkerers

Plain ES modules, no build step. The UI is Preact + htm, and zip handling is fflate (both vendored in `vendor/`).

```bash
npm test
```

For the full Studio shell with synthetic services, run `npm run test:browser:serve`. Open `/tests/browser/studio.html?creative` for the responsive review checks or `/tests/browser/studio.html?kotone` for the apartment, temple and human editions. Append `#light` for light colors. Wait for the tab title `PASS`; the console lists the native files inspected by the Kotone test. Scripted answers test request boundaries and file contents, not roleplay quality.

The Node tests cover card formats (PNG chunks, V1/V2/V3, CHARX), the lorebook engine, the regex engine, presets,
STscript and Quick Reply analysis, bundles, playtests, the AI instructions and content levels, the AI gateway (routes, lenient JSON, repair, timeouts) and the
generation pipeline, workflow guidance, draft persistence, and deletion/Undo behavior. A live suite runs inside a
SillyTavern tab against its server and creates then removes `CSTEST_*` items. Run it on a separate local test
instance; this project's development checks use `http://127.0.0.1:8123/`:

```js
const m = await import('/scripts/extensions/third-party/SillyTavern-CreativeStudio/tests/live/live-integration.js');
await m.runLiveTests();
```

Adjust the folder name if you installed it under a different one, or per user (`/scripts/extensions/third-party/`
serves both locations).

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): how it is put together, and why
- [`docs/COMPATIBILITY.md`](docs/COMPATIBILITY.md): each feature ↔ SillyTavern source and runtime evidence ↔ limitations
- [`docs/STATUS.md`](docs/STATUS.md): what is verified, and the known gaps

<div align="center"><img src="docs/assets/divider.svg" width="520" alt="" /></div>

<div align="center">

**AGPL-3.0**, the same as SillyTavern. Vendored libraries keep their own licenses (`vendor/LICENSE-*`).

<sub>Banner art generated with Z-Image Turbo · title set in Cinzel and Cormorant Garamond (SIL OFL)<br />
Made for people with great ideas and no patience for lorebooks.</sub>

</div>
