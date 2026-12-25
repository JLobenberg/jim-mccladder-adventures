# The Last Round — Adventure and Development

Start the Adventure creates a named slot with the `last-round` route.
Existing untagged saves and tab checkpoints follow the original story.
Room travel and reloads use the same slot and route. Save Game commits
progress to that slot. Returning to the title without saving leaves
the named save alone.

Development → Test Campaigns → Test Campaign 2 runs the previous Adventure, including
Root Cellar V2. Use `?campaign=test2&skiptitle=1` for direct access.
Its independent keys are `jim-mccladder.save.v1.test2` and
`jim.play.test2.0`. Both development campaigns save on room arrivals
and allow confirmed reset of their own data only.

## Test Campaign 3

Open Development → Test Campaigns → Test Campaign 3. The direct link
`?campaign=test3&skiptitle=1` resumes the test campaign or starts at the pub
if no checkpoint exists. New Game asks for confirmation before reset.

Test Campaign 3 uses `jim-mccladder.save.v1.test3` for room arrivals, manual
saves, supper and each optional quest completion. The tab checkpoint is `jim.play.test3.0`.
Use Save Game for progress within a room before leaving. Test Campaign 3
does not set the last campaign preference or use Adventure slots.

## Main playtest route

1. Finish the pint and three-seal prologue. Meet Melvin in the meadow,
   examine the Returning Hare seal together and clear Bridge Road.
2. Visit the Dry Tap and the Eastern Cottage. Clear both flocks in the
   Common Fields, then take the recipe number to the Village Office.
3. Search the cart at the western logging camp after clearing it and
   visit the spring to the north. Take the east road into the Underworks.
   The southern entrance remains available for retreat.
4. Open the Twin Gate, drain the reservoir, balance the scales and beat
   the Foreman. Solve the Warden’s sequence and defeat the Warden.
   Ride the emergency hoist and activate the Great Freight Lift. Finish
   Melvin’s delivery dialogue to bring the jug back to the woods.
5. Brew at the cottage, return the first pour to the spring and speak
   to the publican for supper. Check the completed journal after reload.

The journal records the quest ingredients separately from backpack
supplies so crafting or a full bag cannot consume the story items.
Test Campaign 3 builds its own room graph in `src/data/lastRound.js`. Local
room IDs match the originals for rendering and simulation. The two versions of The Last Round share story code only.

Run `node --test test/lastRound.test.js` for the scripted route,
checkpoint, graph, collision and storage tests. The scenario supplies
enemy defeats directly and does not measure difficulty or playtime.

## Stage 2 optional detours

Continue an existing Test Campaign 3 save. Both detours remain available
after supper. Open the journal with Tab or the controller View button
to check leads. Neither quest changes a door condition or the ending.

- **Lost Unmentionables** — Inspect the washing line just east of the
  cottage. Look at the pillar immediately east of the woodland shrine,
  then mend the seam at the line. Finding the linen first works too.
  Read at your own pace. Escape or B during the memory restores the
  village playlist and leaves the conversation available. Finishing it
  saves the memory once. Rechecking the line gives a short reply.
- **The Bottomless Cask** — Talk to the publican across the bar after
  showing the seal. Decline and return later, or accept and sample the
  west cask inside, the porter’s flask west of the pub and the water on
  the Bridge Road cart in any order. Confront the seller east of the
  square and report back for four Schnitzelcoins and nonexclusive membership.
  Check that repeat visits after a reload give no additional payment.

## A Matter of Taste · Test Campaign 3 only

Development → Quest & Systems → Tasting Vault · Practice starts at the Dry Tap with both
companions and the freight road available. Its URL is
`?campaign=test3&slice=taste&skiptitle=1`. Progress stays in the tab under
`jim.play.test3.taste`. Reload during play to resume. Start Practice
again from the menu for a clean run. The healing lesson is skipped in
this seed so it won't interrupt the duel.

For normal progression, use Development → Test Campaigns → Test Campaign 3. Once Farty
joins, speak to either brewer at the east table, including after supper.
Declining leaves the offer available. The usual requirements for freight
still apply. Get Granny’s recipe, visit the mayor, then collect the hops
and spring water in the Rotten Woods.

### Playtest route

1. Take the eastern freight road. From the Receiving Halls entrance,
   head northeast to the Survey Office. Follow the tasting inscription
   south. The annex occupies the same floor. Check map discovery before
   and after entering.
2. Read the docket in the east alcove and set the cask. A wrong setting
   permits another try. The gallery lies west. Retreat through the open
   grille to disengage, then try blocking or dodging the steward’s swing
   and countering. The steward drops no loot.
3. Inspect the west locker with a full backpack. Check the notebook
   under Key Items and listen to the party. Draw the bolt from inside
   and continue west to the entrance or return through Survey.
4. Return to the Dry Tap. Choose a verdict, reload and speak to the other
   brewer. Check the follow-up and a net gain of seven Schnitzelcoins.

`src/data/bitterRivals.js` extends a private copy of The Last Round only
for the resolved test3 campaign. `src/data/tastingVault.js` adds geometry
and a local encounter to that copy after acceptance. The journal uses
the existing optional quest list. No compass override is installed.
The notebook is protected story evidence. No inventory slot or change
to the shared item catalog is needed.

The normal Test Campaign 3 checkpoints cover `tc3_bitter_` flags for
accepted, clue, calibrated, fight, book, spoken, bolt and paid. The
verdict is saved with payment. Existing Underworks loot flags and
`uw_complete` cannot substitute for these milestones. Run
`node --test test/bitterRivals.test.js` for the focused regression suite.
