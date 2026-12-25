# Build plan

*Part of [Gone to Ireland](README.md). A proposal: not approved, and not in the game.*

Build it as a campaign of its own, **Development → Test Campaigns → Gone to Ireland**, with its own save. Test Campaign 5 and the Adventure stay exactly as they are until the director has played this and said yes.

It should offer two ways in. **From the arch** starts at scene 1, for judging the chapter. **From the Temporary House** starts one dungeon earlier, so the seven carry-overs can be earned and seen.

## Who does what

- **Claude** wrote and revised this proposal, and answers questions about what a clue is for.
- **Astra** builds it, one step at a time, in the order below.
- **Audit** checks each step against the [audit sheet](audit-sheet.md): continuity, progression, and nobody getting stranded.
- **The director** plays Part One before Part Two gets built, and has the last word on everything.

## How it plugs in

Test Campaign 5 already grows this way. `emptyRun.js` and `witnessRoad.js` each add people, scenes and goals on top of the same rooms without copying them. This would be a third layer, switched on only for the new campaign.

| File | What it holds |
| --- | --- |
| `src/data/goneToIreland/index.js` | Calls Test 5’s `buildTrial`, then adds the layer. Decides which scene is next |
| `src/data/goneToIreland/lines.js` | Every line from the four script files, and nothing else |
| `src/data/goneToIreland/places.js` | Who stands where, and what can be looked at |
| `src/data/goneToIreland/journal.js` | Objectives, the slate, the side pages |
| `src/data/goneToIreland/chapters.js` | The two starting points, plus one per part for testing |
| `src/data/goneToIreland/gap.js` | The wood of signs. The only new room |

Shared files that need a small edit:

- `campaigns.js` and `titleMenu.js`: one entry each.
- `main.js`: it checks for the name `test5` in about seven places. Give campaigns a `base` field and check that instead, so the new one behaves like Test 5 without a second list of exceptions.
- `game.html`: the new files need a version tag, like the others.

## What’s already there to use

| Needed for | Already in the game |
| --- | --- |
| Walking talk (7, 12, 43) | The Adventure has it: `eligibleExchanges` in `story/company.js`, with lines in `data/roadTalk.js`. **Test Campaign 5 doesn’t use it**, because it runs its scenes through `performance.js`. Wiring it in is the one real piece of engine work here |
| Asking people things | Dialogue choices, up to four at a time. Three topics and a way out |
| Two-step journal help | `puzzleHelp` in `test5/index.js` |
| Parcels behind the bar (16) | The collection shelf in the Dry Tap, around 7, 7.5. Return to Sender uses it later, so the parcels have to be gone by then |
| Hook, Wheel and Twin Gate (54, 56, 57) | The levers `uw_hook` and `uw_wheel`, and the rule that opens `uw_twin`. The new scenes play after the flag is set, and change nothing about it |
| Roadblock (48) | Enemies the woods already have |

No change to combat, movement, the save format or the dialogue box. Lines stay under 220 characters and choices under 40, checked against the scripts.

## Where things go

Positions are from the current maps, in tiles. Treat them as a starting point.

| Room | What | Around |
| --- | --- | --- |
| `dry_arrival` | Arch 17.5, 16.5 and stool 14, 17.5 | Already there |
| | The hedge scene | 19, 11 |
| | Three saucers, then Peg | Along the road north, ending at 12.5, 10.5 |
| | Nessa and the cart | 14, 6 |
| `dry_crossing` | Chalk squares | The last stretch before the north exit |
| | Three casks | By the overturned cart |
| `dry_tap` | Four parcels, postcard by the mirror | Behind the bar |
| | Cloak and peg, envelope on the east table, Dermot | Along the walls |
| `dry_office` | The clerk’s corner: desk, coat, book, stamp box | The south-west corner, clear of the freight records |
| `dry_village` | Notice board | 17.5, 9 |
| | The guessing game | 30, 16 |
| `dry_fields` | The scarecrow | 22, 14, inside the fence |
| `dry_forest` | Odo, floor plate, dial, six casks | 42, 54 |
| | Three oaks | West clearing, 22, 31 |
| | End of the short cut | By the Twin Gate sign, 67 to 79, 15 to 22 |
| `uw_1` | Lids and bench | The Guardroom, near the desk at 18, 53.5 |
| | Caps and comment box | The Hook lever, 26.5, 19 |
| | The red-wax casks | The Cask Hall’s south wall |
| | Board and cuff | The Survey Office, near the desk at 82, 63.5 |
| | Three new casks | The Wheel lever, 84, 22 |
| | The book on its string | The Twin Gate, 48, 14 |
| | Chalk and pipe | The stairs, 76, 6 |

## Art

**Already in the game and ready to use:** the elder woman (Peg), the market woman, the tradesman, the hen and Dermot, the lit and unlit lamps, the floor plate, saucers, the cart and horse from Trade Town, Coddington’s and Trudi’s portraits, and the code-drawn cloak, envelopes and signs from the Temporary House.

**Needed from the art side.** Everything here can start as a placeholder:

| Piece | Why it matters |
| --- | --- |
| **Nessa** | She and the Egg Seller share one sprite today. She now carries two of the chapter’s most serious scenes |
| **Odo** | He and the Fitter share one too. A player could easily think they’re the same man |
| **Three made-to-measure casks** | Scene 56 is a joke and then a chill, and both are in the picture: a tankard hook, a cushion, no air holes |
| **Coddington** | He’s only ever been a portrait. Scene 14 wants him standing at the bar |
| **Trudi** | Only a portrait too. She also needs a head-and-shoulders in a barrel |
| Scarecrow | Four looks: hat, bareheaded, cabbage, roofer’s bill |
| Comment box and cards, lids, caps, four parcels, tin box, Biddy’s hollow | Small props |
| A dark road from the cart, for scene 47 | One picture. If there isn’t one, black with moving lamplight is fine |

New sounds: CLANG, THUD, SLOSH, one cough, and somebody humming badly down a pipe.

## In what order

Each step can be played before the next one starts, and Audit checks each one before the next begins.

1. **The empty campaign.** The menu entry, its own save, both starting points, and walking talk switched on. *Done when it plays exactly like Test 5 and Test 5’s tests still pass.*
2. **Part One.** Scenes 1 to 13 and the new journal text. *Done when you’ve met Melvin and Peg and want to know about Colm.* **Stop here for the director to play it.** If the meeting isn’t funny, nothing after it will save it.
3. **The Dry Tap.** Scenes 14 to 18 and the slate.
4. **The village and the fields.** Scenes 21 to 23 and 26 to 29. *Done when Part Two can be finished with no optional scenes.*
5. **The woods.** Scenes 34 to 42, in all six orders of the three jobs.
6. **Back south and through the gate.** Scenes 43 to 49.
7. **The Receiving Halls.** Scenes 50 to 58, with the Hook first and with the Wheel first. *Done when the whole main road plays from the arch to the stairs.*
8. **People to ask, and the optional letters.** Scenes 19, 20, 24, 25, 30 and 31, and both Ask lists.
9. **The round and the wood of signs.** Scenes 32 and 33.
10. **The new art**, as it arrives.

After step 7 there’s a complete chapter. Steps 8 to 10 only make it richer.

## Tests

- Every line and choice fits its box, and every choice leads somewhere.
- A scripted player finishes with no optional scenes, and another finishes with all of them.
- The three woods jobs in all six orders, with Trudi found first, last and never.
- The Hook first, and the Wheel first.
- Save, close and reload at the start and in the middle of every scene.
- No carry-over line is spoken by a Jim who didn’t earn it. No line that depends on one is missing when he did.
- Every required puzzle: stand still, guess wrong every time, and open the journal twice. All three have to get the player through.
- The weights add up everywhere they’re mentioned.
- Test Campaign 5 and the Adventure behave exactly as before, checked against their existing tests.
- One real run in a browser, looking at each scene.
