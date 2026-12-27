# Claude's Rewritten Campaign

Development > Test Campaigns > **Claude's Rewritten Campaign**. Its own save (`rewritten`), its own chapter list. Tests 1-7 are untouched.

It replaces the stretch from the stone arch in Barstool Meadow to the road into Trade Town. The Ireland opening (Test 7's shorter lines), the Temporary House and Trade Town are the existing ones.

## The idea: one verb

**Knock.** (`E` on a cask. `Z` rolls an empty one.)

| Where | What the knock is for |
|---|---|
| Barstool Meadow | An empty rings, and it rolls. It clears the crates out of the hollow. |
| North Road | Bowl the hens over. The Old Drayman gives the rule in one line: rings, it's empty; doesn't, it's beer. |
| Common Fields | Two lanes, three empties, a lot of hens. |
| Odo's gate | One of the empties coughs. It's Trudi. |
| Receiving Halls | Find the empty among full ones; then two plates, one empty, and another cough. |
| Warden's Floor | A rolled cask hits for 9. The Wooden Tankard hits for 1. |
| The lift | Three knocks on a pipe, and somebody knocks back. |

Nobody explains the crime. The player has been taught to tell an empty cask from a full one, so they notice when one is neither.

## The map folds back

- The **shut lane** is in view a minute after the arch. It opens from the far side, out of the Rotten Woods.
- **The barstool** is the first thing Jim sees. The brass tally that opens Odo's gate is under its short leg.
- Peg is outside at the start. Her cottage matters once Jim is carrying Colm's spoon.
- Both dungeon side rooms open straight onto the Twin Gate, so nothing is walked twice.
- **Granny's five lead hares** are in full casks that rattle, one in each outdoor area. All five, brought back to Farty's shelf, earn her Pewter Stein.
- Drinking the saucers of stout changes what Peg and the woman with the basket say.

## What is revealed, and when

| Beat | The player learns | The player does not learn |
|---|---|---|
| Meadow | The valley says "Ireland" where we'd say "died". Peg's Colm "went to Ireland". | That it's a lie |
| Road | The company carts empties uphill. A checker used to wave them by. | Who the checker was |
| Village board | A list of people GONE TO IRELAND, with dates. | That the dates matter |
| Farty's cottage | Eight places laid by a man who lives alone. | Why |
| Fields | Fintan's coat, without Fintan. | Where he went |
| Odo's gate | People go through as empties. | Who runs it |
| Oak | Melvin had a life here. | The rest of it |
| The plan by the road | A drawing of a pub, from Jim's own wall. | Who drew it |
| Halls | The stamp was ordered a week before the first name on the board. Jim was booked in as a barrel. Melvin signed for the jug. | Who ordered it |
| Pipe | Small Eamon is alive, and was moved on this morning. | Where |
| Supper | Eight people for eight places. The pint doesn't take Jim home. | |

Held back entirely: McGuffin, the Grandmaster, the guild, the cult, the wind mages, the Expanse, how the Lost Roads work, O'Body and the leprechauns. A test fails if any of them is named before Trade Town.

## Odds and ends

78 things to poke at, in `oddments.js`. Press `E` and one line appears in a small box over Jim's head. He can keep walking; nothing pauses. Some have a second line for a second look, four hide a few coins, and a few change with the story. One cat is always ahead of him.

To add one, add a row: `[id, x, y, width, [lines], { art or prop, solid, gift, later }]`. Keep it to 75 characters (a test checks). None of it is ever needed, and a person or a lever in reach always wins over an oddment.

## Words

The required scenes run to about 1,900 words in 187 boxes. Test 7's equivalents are about 3,960 words in 370. No scene is longer than 18 boxes.

Scenes kept from Test 6 keep their exact text, so their voices and pictures still play (`cuts` in `script.js` drops whole lines). Everything else is new and has **no recorded voice**: Peg, the Old Drayman, Odo, Trudi in the cask, the clerk, the plan, the lids, the Halls' opening line, and the new half of supper. Two sounds, `cask-ring.wav` and `cask-cough.wav`, are synthesised placeholders.

## Files

- `src/data/rewritten/`: `land.js` (outdoor maps drawn as shapes), `world.js`, `halls.js`, `script.js` (the words), `chapters.js`, `index.js` (journal, prompts, pictures)
- `src/sim/knocks.js`: what a cask says back. `src/sim/casks.js` is the shared rolling-cask machinery.
- `test/rewritten.test.js`

Flags start with `rw_`. `settled` in `script.js` sets the older facts that Trade Town and its journal expect.

## Art still borrowed

Trudi and the clerk use Trade Town and Kilderkin villagers. Peg and Odo use the cottage villagers. The saucers, carts, scales and drawing board are existing props.
