# Quiet Moments: three script treatments for Test 6
**Review draft by Claude NPC Network, 25 December 2026.** Captured from the read-only Claude response based on `main` at `197b0fa`. No game files were edited or runtime-tested. This is not new canon until reviewed. Related: [Future story foundations](future-story-foundations.md).

## Big picture
- Bridge Road: the peace works, but the freight clue is only a sign. Add one optional chat with the Old Drayman that really develops Melvin.
- Village → Woods → Halls: the journal chases a jug while Jim should be chasing Fintan. Move the coat onto the main path, cut two repeats, and stop the shopping list blocking the rescue.
- Trade Town: three equal leads arrive together and Róisín's is the least tangible. Start with Róisín and a knot Jim recognizes to open the other leads.

Keep the walk back to Nessa as breathing room between the discovery of people in barrels and the emotional conversation with Peg. The straight-line timing and gameplay feel are unverified.

## 1. The Old Drayman
In `src/data/goneToIreland/countryRoad.js`, `wayScenes()`, replace `gi_way_drayman`. The character stands at (10,21) in `dry_crossing` beside the pie table; the toll sign says EMPTIES FREE.

First meeting when `gi_way_drayman_met` and `co_manifest` are unset; set `gi_way_drayman_met`:

**Old Drayman:** Carted beer up this road thirty years. It was all uphill, both ways.
**Jim:** And who carts it now?
**Old Drayman:** The company. Empties, mostly. You’ll have crossed the ruts by the old cart.
**Jim:** I nearly lost a boot in one. That’s a fierce weight of nothing.
**Old Drayman:** We’d a checker, in my day. Two knocks on every full one. Waved the empties by. We all did.
*Melvin has just knocked twice on the pie table. He looks at his hand.*
**Melvin:** What became of him?
**Old Drayman:** Stopped coming. I supposed he’d found something better.
**Melvin:** …I do hope so.

Repeat: **Old Drayman:** Two knocks. You’d set your watch by him.

On the walk back to Nessa, once when `gi_way_drayman_met` and `gi_people` set, `gi_ride` unset; set `gi_way_drayman_told`. Farty is present:

**Melvin:** That checker. Did he ever look inside an empty?
**Old Drayman:** Never. None of us did. Grand fella, though. Never took a drink. Tea. Black.
*Melvin straightens what's left of his collar.*
**Mr. Farty Pants:** I’d have given that man a pie.
**Melvin:** He’d have enjoyed that.

After `co_manifest`, original one-liner. Optional, no marker/reward/gate. No identification of Melvin, no reveal of twelve stone or people in casks. Existing ruts and tea reference set up later discoveries. **Question:** What's heavy enough to do that and still travels free? Verify exact actor presence on the first encounter before implementing, since the scene requires Melvin.

## 2. From shopping list to rescue

### 2a. Put Fintan’s coat on the main path
In `goneToIreland/scenes.js`, override `nest`; keep existing rows and `co_recipe`, move these from optional `gi_coat` and add `gi_coat` flag:
*The scarecrow’s wearing a decent coat. There’s a bus ticket in the pocket. Single.*
**Melvin:** What’s a bus?
**Jim:** A sort of rumour. That’s Fintan Daly’s coat. He owes me a fiver.
*Jim checks the other pocket. It’s not in it.*
**Jim:** First Nora and Dinny. Then himself and Small Eamon. I made a joke about the fairies.
**Melvin:** Perhaps the book remembers him as well.

Optional `gi_hat` → `gi_coat` keeps envelope text and `gi_env4`; show coat rows only if not already seen (legacy saves). **Question:** How does a man's coat get to a henhouse without the man?

### 2b. Make lift notice optional
Remove `gi_notice` and `gi_pointNotice` as required gates, keep wall scene (4,9). It repeats paperwork dated before events; stamp docket and Halls provide stronger payoff. In `gi_clerk` without `gi_finding`, first line: **Melvin:** A clerk would keep these in order. Mayor's response remains.
In `route`, replace first two lines:
**Mr. Farty Pants:** With the public lift we can move our own goods. Coddington's notice says it's finished. I'll lodge an objection.
**Jim:** So we fix the lift, fetch Granny's jug and brew the Hare. And see who else has gone down on it.
**Question:** Who looks inside an empty?

### 2c. Three casks instead of four
In `gi_dial`, remove “Other three casks” option; two ring and the third coughs, leading to `gi_trudi`, in any order.
**Odo:** An empty’s twelve stone. Give the rims a knock. CLANG. Twelve stone.
Ring, ring, cough is the joke; fourth weighing and explanatory dial delay can go. Legacy saves with `gi_knocks` at 3 must still reach Trudi, even if all three marked weighed.

### 2d. Parallel ingredients; don't gate rescue on hops/water
Odo currently won't stamp tally without `round_hops` and `round_water`. Make them separate parallel tasks before/after Halls; brew still needs both. Lift returns to Woods (77,18) en route home. Two dialogue variants:
**Otherworld Custodian**, in `water` if `round_vessel`: One bottle. You have found the jug. Good.
**Jim**, end of `hops` if `co_manifest` and `round_water`: Water and hops. Now for Farty's kettle.
This is the largest code change; preserve the main mystery, no rushed implementation.

### 2e. Point journal at people
In `roundGoal`: 
- `gi_weigh` summary (only if `gi_coat` set): Fintan’s coat is on a scarecrow. Fintan isn’t. Everything on this road goes past Odo.
- `gi_weigh` task: Weigh the three casks at Odo’s scales.
- `gi_supplies`: Optional note: Granny’s list. Hops at the camp, water at the spring. Before the Halls or after.
- `stamp`: Colm went in as an empty. So will we. Notch down.

Preserve Nessa gate until `gi_people`; don't spoil Melvin's sum. Trudi, oak, Peg, one road, Odo's spoon, caps, casks, book, Eamon’s song remain. Keep `gi_told_horse`, `gi_minute`/`gi_wait`, `gi_listened`, `gi_promise`/`gi_honest`, `gi_thursday` 1–3 and all six letters. After the sum: who drove the cart? After Peg: where do empties end up? After song: where does the pipe go?

## 3. The knot in Coopers' Court
In `goneToIreland/townContinuity.js` `changes` (Test6 only), `lotte_hello`, replace last line; set `so_start`, `ld_roisin`; delay `ld_brid`, `ld_ida`:
**Lotte:** Try Róisín first. She makes the barrels, down in Coopers’ Court. Then Bríd at the grocer’s, or Ida at the toll. Did you eat yet?

Replace `roisin_seal`: set `so_casks` as now plus `ld_brid`, `ld_ida`, `ld_fritz`. Keep kobold introduction first.
**Róisín:** The Returning Hare! Gran made the casks for that brewery. Said it meant they’d come home.
**Jim:** Who’s paying for them now?
**Róisín:** Mr. O’Body! Six small ones a month! That’s them roped up there. Mind the loose end!
*Six small casks, one rope, one loose end.*
- Choice: Pull it. One pull. The whole load comes free. Six casks go six ways. The cat doesn’t look up.
- Choice: What happens if you pull it? **Róisín:** This! One pull. The whole load comes free. Six casks go six ways. The cat doesn’t look up.
**Jim:** I know that knot. I saw it round a barrel behind my local.
**Róisín:** In IRELAND?
**Jim:** I told the whole bar about it. Then I woke up here.
**Róisín:** It only came this spring! He sent a drawing! Gran said never tie up a hare, but he pays in advance.
**Róisín:** So they DO get there! And not one’s ever come home?
**Jim:** No. I came instead.
*She looks him over, the way she'd look at a cask.*
**Róisín:** …You’ve held up very well.
**Jim:** Who comes for them?
**Róisín:** Fritz’s porters. After dark. I never look. It’s bad luck.

Player physically recognizes the Irish knot, ties freight to Trade Town, quietly establishes wilful ignorance. Other suppliers any order after Róisín. Keep later Anselm `so_hand` two-hands discovery (drawing is new, cask order old handwriting), `so_four`, archive, meeting, `so_choice`1–3, yard and three knocks. Róisín's first line is cited later and should stay. **Question:** Who sent the drawing?

## Implementation notes and limits
- 1 and 3 mostly text; 2d touches Woods east exit (`lastRound.js:108`, override Test6 only), offer trigger (`test5/scenes.js:156`), Odo's station branch, `roundGoal`, performance line `test5/performance.js:87`, tasting side quest (`questSelection.js:19`, `test5/sides.js:27`).
- Update `test/goneToIreland.test.js` notice/weighing tests. Add older saves at three knocks, entering Halls without ingredients, lead order, all existing choices and eventual full brew.
- No recorded pub or John's Tragedy line changes. Verify current actor presence, scene props (scarecrow, six casks) and current actual layout before implementing. Reuse props or reword descriptions to match art.
- Claude did not play the game or test changes; these are writing/programming proposals.
- Claude's recommendation: allow Halls before hops/water, because rescue should be primary. This is the riskiest change, and needs independent regression checks. Other subproposals work if this one is deferred.


## Test 6 implementation notes

- The drayman is optional, with two state-aware visits; no quest, currency or reward is attached.
- Fintan's coat is discovered while searching the nest and adjacent existing fence in the Common Fields (the fence substitutes for a new scarecrow prop). The separate hat/envelope remains optional, including for prior saves.
- The office notice remains readable but no longer blocks the clerk. Odo accepts three different casks; old saves already at three also advance. Halls rescue takes precedence over gathering the ingredients, which remain required for the brew afterward.
- Lotte now sends Jim to Róisín first. Her existing cask and a narrated rope demonstration supply the recognizable knot; the choice changes Jim’s approach, not whether he learns the clue. Both choices unlock the surrounding supplier leads. No new art, voices, or Test 5 dialogue were added.
