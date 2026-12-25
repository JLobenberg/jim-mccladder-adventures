# Dialogue: how to write it (story side) and how it works (engine side)

## For writers
All dialogue lives in **`assets/dialogue/dialogue.json`**. Edit the words freely; no code changes are needed.

```json
{
  "conversations": {
    "melvin-greeting": {
      "lines": [
        "Braaains... I mean, good morning.",
        "Don't mind the smell. It's cologne. Mostly.",
        { "speaker": "Jim", "text": "I'll just be on my way." }
      ]
    }
  }
}
```
- A **conversation** has an id (lowercase kebab-case) and a list of `lines`.
- A line is plain text, spoken by the NPC the player is talking to, or `{ "speaker": "Name", "text": "..." }` to give a line to someone else (e.g. Jim).
- **Max 220 characters per line.** The box shows about three lines of text; split anything longer into two lines.
- Each press of `E` / Space / Enter finishes the line that is typing, then moves to the next line. After the last line the box closes.
- Keep ids stable: rooms point at them. To change what an NPC says, edit the lines. To make an NPC say something new, add a conversation and ask the engine side to point the NPC at it (it is one field in the room data).
- The file's `"placeholder": true` flag marks the current words as stand-ins. Remove the flag when real dialogue replaces them.
- Run `npm run check-assets` after editing: it catches bad ids, empty or over-long lines.

## For the engine side
- NPCs in a room (`src/data/room01.js`) name a conversation with `dialogue: "<id>"`. The speaker label for plain lines is the NPC's `name`.
- The player can talk to an NPC when within 0.6 units (edge to edge) and facing within 60 degrees of it (`sim/interact.js`). An `E: talk to <name>` prompt shows when that is true.
- While a conversation is open the game sends **no movement** to the sim (Jim stands still), and the NPC turns to face Jim; both reset when it closes.
- The state machine is `src/dialogue/dialogue.js` (pure, tested); the box is DOM drawn inside the 16:9 `#stage` (`src/ui/dialogueView.js`, styles in `index.html`, sizes in multiples of the picture scale `--s`).
- Not built yet: choices/branching, conditions (what an NPC says depending on game state), per-character voices, portraits, touch input. Add them when a real scene needs them.

## Conditions, effects and repeat lines (story flags)
A conversation can react to what the player has done. Instead of `lines`, give `variants`; the **first** one whose `when` holds plays, so put the most specific first and finish with one that has no `when`:

```json
"melvin-greeting": {
  "variants": [
    { "when": { "q_ledger_found": true, "q_ledger_done": false },
      "set":  { "q_ledger_done": true },
      "lines": ["Zero bricks! Three pages of birds!"] },
    { "when": { "met_melvin": false }, "set": { "met_melvin": true, "q_ledger_started": true },
      "lines": ["Braaains... I mean, good morning."] },
    { "cycle": [ ["Still thinking about those birds."], ["Birds file complaints in triplicate."] ] }
  ]
}
```
- `when`: `{ "flag": true }`, `false`, a number, or `{ "counter": { ">=": 2 } }` (also `>`, `<=`, `<`, `!=`). All must hold. Flags never set read as false / 0.
- `set` happens only when the player hears the conversation **to the end**: `true`, `false`, a number, or `{ "counter": { "add": 1 } }`.
- `cycle`: a list of line groups; each visit plays the next group and wraps around.
- Flag names are lowercase letters, digits and underscores. `npm run check-assets` fails on a flag that is read but never set anywhere (almost always a typo), and on a last variant that still has a `when`.
- Which flags exist and what they do: `docs/STORY_POC.md`.

## Choices (player menus)

A line can carry a menu. The menu appears once the line has typed out; the player picks with
Up/Down (or W/S) and E / Space / Enter, or presses 1-4.

```json
{ "text": "Will you help?", "choices": [
    { "text": "Sure.",         "set": { "agreed": true } },
    { "text": "Why me?",       "lines": ["Nobody else has a tankard."], "again": true },
    { "text": "Not a chance.", "lines": ["Pity."], "end": true, "when": { "agreed": false } } ] }
```

- `{ "choices": [...] }` without `text` hangs the menu on the line before it.
- Each option: `text` (max 40 characters), optional `when` (hidden unless it holds, read when the menu appears), `set` (applied **immediately**, unlike a conversation's `set`, which waits for the end), `lines` (the reply, same format as `lines`, speaker defaults to the NPC; write Jim lines as `{ "speaker": "Jim", "text": ... }`).
- After the reply: `again: true` shows the same menu again (a hub; needs `lines`); `end: true` closes the conversation (its `set` still applies); neither continues with the lines after the menu. `again` + `end` is an error.
- 2-4 options; at least one must have no `when`. Options are not echoed as Jim's speech; start the reply with a Jim line if you want that.
- Make the first option the one that moves on, not the looping one.
