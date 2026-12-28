# Start with a character

Open Creative Studio with the feather in SillyTavern’s top bar, or **Ctrl+Shift+S**.

## Choose a starting point on Home

**Characters → From composition…** (also under **Project items → Add to characters & scenarios**) uses a saved project identity. Choose a situation if needed, select a Character profile, then **Generate card**. The new card opens in Write. **Save adaptation** adds a reusable edition only; **Generate card** writes a separate draft from it. Neither publishes anything. Use **Export & use** when you’re ready to share.

To reuse a card, open **Character tools → Decompose character…**. Check each passage (including individual greetings); start with **Balanced** and **Grounded**, then **Extract components**. In **Review extraction**, keep pride in tea under Identity, put the landlord negotiation in Source edition, and assign or reject uncertain claims. Split a claim and edit both parts, merge with the previous claim, or change its category. **Re-extract passages** sends only that claim’s quotes using Re-extraction options; accept the replacement or keep the original. **Save composition** adds the selected writing to This project without editing the card. Inspector → Review → All takes you back to a pending decision.

For reusable identities open **Advanced tools → Creative Library** (also in Find and Help). Start in **This project**. Open a Character and choose **Create adaptation…**. Use **Manual** offline, **Reviewed** for a comparison, or **Automatic** to save valid results unless a conflict needs your input. After saving, choose **Open saved adaptation → Generate card**. Character Profiles controls writing methodology; World edits lorebooks and Project items lists the current project’s artifacts.

- **Import a card** opens a PNG, CHARX or JSON character file. Dropping a card on the studio works too.
- **From SillyTavern** brings a copy of an existing character, its world information and expressions into your project.
- **Write a character** starts a blank character you can fill in yourself.
- **Generate with AI** turns an idea into a character. Choose **Character & openings** for a focused start, **Character & world** to add lore and image prompts, or **Complete toolkit** for presets, text cleanup and Quick Replies too. Customize tone and individual steps if needed. Your idea and scope are saved when you leave the page.

AI generation uses the connection selected in **Studio tools → AI setup** and your provider’s normal usage terms. Importing, editing and exporting do not need an AI connection.

## Create the first portrait with NanoGPT (1.3.5 fork)

Select NanoGPT in Image settings, save your key, and choose a generation-capable image model. No portrait upload is needed for a new character. Write a picture prompt and press **Generate picture**; the first portrait is saved and selected as the avatar. Subsequent pictures can use it as their reference, or you can explicitly uncheck the reference option to generate a fresh picture from text. The regular creation pipeline can also run its selected **Portrait** step through NanoGPT. Image/provider/save failures are not automatically retried. Model-specific prompt limits are checked before image submission; shorten an overlong prompt rather than losing its identity/style constraints to silent truncation.

## Save illustrated openings in the character card (1.4.0 fork)

Open a character → **Openings**. With a selected portrait, NanoGPT editing model and creation text connection configured, press **Generate illustration** beside the first message or an alternate greeting. No chat needs to be open. The character stays visible; the user stays off-screen. Use **Replace illustration** to regenerate deliberately or **Remove illustration** to unlink it. Text/portrait edits show an outdated warning without spending credits.

Use **Export & use → Review & apply to SillyTavern…**, or **Create as new SillyTavern character**, to put the saved pictures into the native card's future openings. Existing chat history is not changed. Moving/removing alternate rows preserves the correct image association, even for identical text; undo works normally.

For sharing or another installation, **Download CHARX**: it bundles and relinks the pictures. PNG/JSON only retain local links and cannot carry the extra files. Applying, exporting and importing reuse saved images without generating again. Missing images must be replaced/removed or restored from the original CHARX.

## Illustrate the current chat with NanoGPT (1.3.5 fork)

After importing the active character through **From SillyTavern**, keep that character's chat open and go to **Pictures → Image settings → NanoGPT**. Enter your key and press **Save key**, choose an image-editing model (for example `bytedance/seedream-v5.5` or `hidream-o1-image`), and leave output resolution on **Auto** to use a supported size. Your existing creation text connection is used for scene analysis; it can also be NanoGPT.

After initial configuration, return to your normal chat and choose **More menu → Illustrate current scene** (after Continue). It creates or reuses the character/project in the background, uses the portrait and LLM-written scene instructions, and attaches the result to the latest visible character message. **It does not open Studio.** The button is disabled if that reply already has an image, including inline images. The original avatar and message text stay unchanged; no new chat message is created. Missing setup reports an error with no paid image request. The separate **Pictures → Illustrate current scene** button remains a gallery-only preview action, with optional visual direction. Both use your viewpoint and ask the model to hide your face. Your body usually stays out of frame, but your hands or arms can appear naturally during interactions.

The default context is 12 messages (configurable up to 40, also text-bounded). The action currently supports one-character chats, and refuses a chat belonging to another character. Missing references and unsupported models never fall back to a fresh text-to-image person. In the Pictures preview, **Cancel scene illustration** stops further stages; the background chat action cancels when its chat/message changes. An image request already submitted may still be billed. There are no automatic image retries.

**Save key** stores the key for this ST account in this browser and reuses it after reload/restart. **Forget saved key** removes it; other devices/browsers need their own key. It is separate from projects/exports/settings, but same-site scripts/extensions can read browser storage—it is not an encrypted vault. Optional ST vault selection still requires API-key exposure already enabled on that server; Studio never enables it. The strict whole-chat/metadata comparison was removed in 1.3.3; native reply ownership and duplicate-image checks remain.

## Remix two characters (1.2.0)

Open **Characters → Remix two characters**, then choose two cards already imported into your project. Studio
uses both as inspiration for one complete new identity: name, description, personality, scenario, opening and
example dialogue. It creates a separate character; both originals remain unchanged. Undo removes the new character.

Choose optional rules for age, species and gender. **Average both** calculates age locally and rounds to a whole
year: 30 and 40 become 35. Source details fill in only when clear; correct the displayed values or choose **Let AI
choose** if an age is unknown. Use the direction box for other requirements, setting, voice or details to keep.

Each text field has an editable **Minimum words** value (0 disables the minimum, up to 5000 per field). Minimums
are remembered in this project. Alternate and group-only greeting minimums apply to each greeting. Large requests
may exceed your model's output limit. **Generate new character** creates the card, counts the words, and tries one
expansion per short field. If an expansion fails, the completed draft is kept with a visible shortfall report;
cancelling the operation adds nothing. No portraits or expression jobs run automatically.

The resulting character's **Remix · word counts** panel shows live counts and editable minimums. **Ask AI** on
its writing fields also carries those minimums and locked facts into later edits. Review the model's prose for
consistency; automatic age checks catch explicit numeric age conflicts, not every possible semantic contradiction.

Choose **Character profile** on **Write** or when generating. **Advanced tools → Character Profiles** lets you
duplicate a writer, tune dialogue under **Guidance by fields → mes_example**, or start with no shared modules.
Existing examples stay intact until you change them. Use **Voice → Ask AI → Rewrite** to draft a replacement.

## Make the character yours

**Write** holds the name, description, personality and current situation. **Openings** holds the first message and optional alternate starts. **Voice** gives the AI examples of how the character speaks.

The basics checklist helps you see what remains to write. It is guidance, not a requirement to fill every possible field. Pictures, lorebooks, presets and scripts are optional.

Beside a text field, **Ask AI** opens a place for your directions:

- **Write it** fills an empty field.
- **Add to it** keeps the current text and adds new detail.
- **Rewrite** replaces it with a revised version.
- **3 takes** gives you versions to compare.

**Use earlier fields** lets you choose the context for that field, with every box checked initially. Personality
gets Name and Description; Scenario adds Personality; later fields build on the preceding writing fields in the
same way. Your direction and the current field's text are always included. Uncheck anything you do not want used.
These choices are remembered separately for each field and character.

For an accent, spoken quirk or specific dialogue rule, open **Voice** and fill **Voice direction — highest priority**.
It leads over other voice/style instructions for AI-written dialogue and openings. The AI controls and context
boxes work in both **Structured** and **Raw text**. For example: “Clipped London accent; questions end in ‘yeah?’;
keep slang light.” This is writing guidance, not a text-to-speech setting.

**Studio tools** shows whether ordinary AI field edits apply directly or wait for review. **Adjust with AI** always waits for approval. You can undo project changes with **Ctrl+Z** outside text fields. **Advanced tools → AI instructions** lets you inspect, change and reset the writing instructions.

## Add a portrait and world details

Open a character, then **Pictures**. Both the character tab and the main Pictures button stay with that character. Choose a picture type, write a **Picture prompt**, then press **Generate picture**. **Help write prompt** can draft the words from the character card; you can edit them before generating. Each character keeps its own prompt draft. **Image settings** opens the generator setup directly.

The character’s **current portrait** appears at the top automatically and becomes the reference for expressions. Studio reuses its saved picture or recovers a linked/matching PNG from SillyTavern when an older import lost the image link. A name alone is never enough to choose another character’s face. Your selected portrait is kept, and deliberately deleted portraits stay deleted.

Use **Choose avatar** at the top of Pictures: click the saved image you want. Exactly one is marked **Current avatar**. **Upload portrait…** selects an image from your computer. Previous portraits stay available, generating more pictures keeps your current choice, and Undo restores the previous avatar. Your chosen portrait travels with PNG and CHARX exports. Each image has its own **Details** and **Delete picture** controls, with confirmation and Undo for deletion. **Delete character** removes the whole character instead.

Changing the avatar changes the reference for new expressions. Saved expressions keep their existing images until you regenerate them. The expression preview is labeled separately and never layers your avatar behind a saved expression.

For expressions, follow the three steps in **Expressions — same character, different moods**: check the reference portrait, choose **IP-Adapter Plus Face** for illustrations or **FaceID Plus v2** for photographic faces, and **Generate one expression**. If the face looks right, generate the missing moods. These require ComfyUI and the adapter models listed in the README. Generation never switches to a new person if the adapter fails. **Install in SillyTavern** uploads the results; enable SillyTavern's Character Expressions extension to display them in chat. **Delete expression** removes an unwanted mood from the project.

**Pictures → Project picture library** collects all project pictures. Search by picture or character name, filter expressions or unused pictures, and open a picture to see its uses or remove it. Removal is undoable. Returning to Pictures keeps your working character selected.

If expression background removal fails, Studio can retry once with the background kept, retaining the same face reference. The result tells you when this happened. If the GPU runs out of memory, generation stops; free memory before trying one expression again. **Image settings → Transparent expression sprites** lets you turn background removal off yourself.

**World** holds lorebooks. Each entry needs a title, trigger words and facts to recall. Link a book from the character’s World tab. Advanced matching, placement and activation settings are available in expandable sections.

## Try it and use it

**Try a conversation** opens a separate test inside the studio. Select a character and a connection, then **Start conversation** to show its opening. Sending a message asks the selected model for a reply.

In **Export & use**, **Download PNG card** is the usual choice for SillyTavern. **Download CHARX** includes additional assets and expressions. Other formats are in an expandable section.

Use **Create as new SillyTavern character**, or **Review & apply** for an existing linked character. Home’s **Use in SillyTavern** reviews the entire project before applying it. Autosave saves studio work; it does not apply changes to your chat.

## Find the rest

**Advanced tools** contains writing presets, text cleanup (regex), Quick Replies and AI instructions. In the character editor, **Character tools** reveals prompt overrides, metadata, extension data and compatibility checks.

To remove an advanced item, use **Delete** beside its name in the project library or workshop list. **Delete set** removes a whole Quick Reply set; **Delete button** removes only the selected reply. **Delete preset** removes the whole preset; custom prompts have their own Delete control. The confirmation names the item and explains what is included. These actions affect the project copy, leaving installed SillyTavern items alone. Choose **Undo** in the notification to restore it. **Studio tools → Undo** remains available after the notification closes. Built-in prompt slots can be disabled with their checkbox instead of deleted.

**Help** is searchable, works without AI, and has buttons that open the relevant screen. **Find** / **Ctrl+K** jumps to workshops, characters and actions. **Project items** shows or hides the project library.
