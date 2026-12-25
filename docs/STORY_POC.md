# Proof of concept: "clearing_01" story

How the opening story (premise, three quests, discoveries, exit gate) is built. The **words** are in
`assets/dialogue/dialogue.json` (art/story side, currently placeholder). The **rules** are flags, in the data.

## Big picture
- A **story flag** is a named true/false or number (`q_ledger_started`, `discoveries`). Unset flags read as false / 0.
- Every conversation can have **variants**: the first one whose `when` holds is played; when you hear it to the end, its `set` changes flags.
  Repeat visits can **cycle** through line groups. So quests are just flags flipped by conversations, no quest code.
- **Inspect points** (`interactables` in `src/data/room01.js`) are invisible boxes on props: press E facing one and its conversation plays, same as an NPC.
- The **journal** (`Q`) reads `assets/story/quests.json` and the flags. `C` checks the tankard. The world pauses while any text is open.
- The **road north** is closed by a hedgerow and a barricade (a gate). Setting `exit_unlocked` opens it; walking into the zone beyond plays `poc-complete`.

## The three quests
| Quest | Do this | Flags |
|---|---|---|
| The Mason's Missing Ledger | Talk to Melvin; search the unfinished wall, the big rock and the bushes (the third spot finds the ledger); report to Melvin | `q_ledger_started`, `ledger_clues` (0-3), `q_ledger_found`, `q_ledger_done` |
| Cottage Perimeter Check | Talk to Mr. Farty Pants; check the southeast fence and the stone path east (any order); report back | `q_fence_started`, `fence_checked`, `path_checked`, `q_fence_checked`, `q_farty_paid` |
| Signpost Audit | Read the signpost; knock at the cottage, then re-read the sign (the back appears); check the road north and the stone path; tell Melvin | `sign_front_read`, `cottage_checked`, `sign_back_read`, `trail_north_checked`, `path_checked`, `q_audit_done`, `exit_unlocked` |

The stone path counts for both the fence and the audit quests. `exit_unlocked` only needs the audit, not the other two.

## Discoveries (`discoveries`, 0-3)
The trinket behind the tree northeast of the sign (`trinket_found`), the jammed fence latch (`fence_checked`), the first tankard check (`tankard_checked`).
Extra touches: Melvin's lore line after the wall is checked (`melvin_lore`), Farty's remark when both wall and fence were checked (`two_spot_said`), rotating repeat lines for both NPCs.

## Other flags
`met_melvin`, `met_farty`, `poc_complete` (set when the road north is entered).

## Where things are
| Thing | File |
|---|---|
| Words, variants, flag effects | `assets/dialogue/dialogue.json` (format in `docs/DIALOGUE_SPEC.md`) |
| Journal text | `assets/story/quests.json` |
| Inspect points, barricade, exit zone, hedge | `src/data/room01.js` (`interactables`, `gates`, `exits`) |
| Flag rules | `src/story/story.js` |
| Checks | `npm run check-assets` rejects flag typos (a flag read but never set), bad shapes, a missing fallback variant |
| Full playthrough test | `test/poc.test.js` |

## Decisions and differences from the written design
- **Branches are flag-gated lines, not player choices.** There is no choice menu yet (the choice frame art exists but is not wired).
- **Conversation ids are kebab-case** (`melvin-greeting`), not `melvin_intro_01`: the asset checker requires it. The existing ids were kept.
- **Combat stays (director's decision).** The design says to defer tankard combat, but it already exists (swing, two grunts, a training dummy). The director chose to keep the grunts in the proof of concept.
- **Jim spawns near the signpost** (20, 15), not on it. The sign is at (22.5, 13).
- **The north is sealed with a hedgerow** (bushes at y = 2.5) so the barricade is the only way out; the stone wall alone could be walked around.
- **Progress is saved automatically** in the browser (see below), so reloading continues where you were.
- Both quests' paying-out and the wording are placeholders for the story side to rewrite; keep the ids and flags (or tell the engine side if they change).

## Continuity flag (log before Act 3 locks)
**Current Adventure and Test 5.** John McGuffin loves his pints. The wind they give him earned him the local nickname “Farty Pants”, or “Mr. Pants” for short. He introduces himself by name at the cottage. His party and dialogue label remains “Mr. Farty Pants”.

The v0.2 doc frames **Mr. Farty Pants** as a banished courtier / boss at Castle Fartyshire. In `clearing_01` he is a jovial local eccentric beside the eastern cottage. For the proof of concept he plays as an early patron, and his surname is deflected as "an unfortunate acoustic legacy". Decide before Act 3 whether this is an impostor, a cousin, or a pre-banishment flashback.

## Saving
- Saved in the browser's `localStorage` (key `jim-mccladder.save.v1`) by `src/save/save.js`: story flags and visit counts, Jim's position and health, and which enemies / dummies are already beaten. Living enemies return to their posts; open dialogue and music position are not saved.
- When: right after a conversation ends, every 5 seconds (only if something changed), and when the tab is hidden or closed. Not while Jim is defeated.
- Loaded at start with every value checked first (bad flag names, impossible health, a position outside the room are dropped; a spot that is now inside a wall is pushed out). A save from a different room or version is ignored.
- It lives in one browser on one device: clearing site data, a private window, or another browser starts fresh. Saves are not synced between devices.
- New game: open the journal (`Q`) and press `N` twice, or open the page with `?newgame=1`.
- If you change flag names or room layout, old saves still load (unknown flags just sit unused); bump `SAVE_VERSION` if the shape changes.

## Dialogue choices (added)
Branching now exists in the dialogue system (`docs/DIALOGUE_SPEC.md`, "Choices"). Two placeholder uses: Melvin's first meeting ends in a hub (ask why / who, then "Sure, I'll look around" starts the ledger quest), and Mr. Farty Pants' payment lets Jim accept the coupon or demand real payment (`farty_haggled`, which changes his later line). Choices don't change quest outcomes yet.

## Title screen (added)
Opening the page shows a title with Continue / New Game. Continue is offered only when a save passes validation; New Game over a save asks "Erase and start over" vs "Keep my progress" (the safe one is pre-selected). Nothing is saved before a choice is made. Placeholder styling only.
