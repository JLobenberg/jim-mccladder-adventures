# Dungeon testing

Open **Development → Dungeons → Dungeon Sandbox**. Adventure uses its original
named slots. The sandbox uses `jim-mccladder.save.v1.sandbox` and a separate
tab session. Use Save Game, F9 or Save and exit for durable progress. Travel
checkpoints alone are temporary.

## Play route

Use arrows or the left stick to walk. Melee, guard and Beer Blast face north,
south, east or west. Diagonals keep the previous aim axis. Walking and dodging
can still travel diagonally. Use E, Enter or controller A while facing an object.

- At preparation, interact with the bench or open Pause (M or Start) and choose
  Developer panel. Cycle all five weapons and four drinks. Restore refills
  hearts, mug charges and cooldowns. Beer Blast has unlimited shots. Stock
  backpack tops up supplies without deleting existing items.
- Go north to the hub. West leads to a single opponent and a mixed wave.
  Clear both to test the optional Guardian. Return east.
- North leads to the pressure puzzle. Interact with the cask four times,
  following it east. Stand on the gold plate. Pull the lever and take the
  key from the stump. Green plates stay latched. The north vault opens.
- East leads to vents. Red warns before a steam burst. Green pools hurt
  immediately. The south edge is safe. The east valve disables both local
  hazards. The puzzle lever independently disables steam from another room.
- The left hub sign leads to exploration. Inspect the northeast stone,
  go through the northwest passage and unbolt the shortcut in the cache.
- The right sign leads directly to Last Orders. Clear both waves, claim the
  north chest and take the east shortcut. The south retreat is always open.

The panel can display live collision bounds, inspect flags, toggle immunity
and reset this room. A room reset keeps inventory, player settings and other
rooms' flags, including remote overrides. It resets local mechanisms, loot
and combat. **Reset sandbox** asks before erasing only the sandbox run.

## Authoring

Start with the site helpers in [WORLD.md](WORLD.md) and see
`src/data/world/sandbox.js` for working data. Register production sites in
their own campaign. Give each room a safe playerStart checkpoint for retries.
Use unique lower-case snake_case flag and enemy names. Declare the following
fields on dungeon rooms as needed.

| Field | Meaning |
| --- | --- |
| interactables[].device | Optional when conditions, flag, extra set effects, message, item or to destination. Successful items latch only after insertion. A chest prop references the same flag. |
| blocks | id stores the number of steps along a unit dx,dy rail from x,y. Push with the interaction button. The collision box follows the cask. |
| plates | x,y, flag and requires of player or block. Contact latches the flag. |
| rules | when is a story condition. Each rule sets its flag once and emits a message. Pair with gate and the exit condition. |
| emitters | kind, x,y, r, damage, optional period, offset, delay and life in simulation ticks. Omit period for continuous pools. off and remote name independent shutdown flags. |
| keepEncounter | Carry spawned enemies' HP and wave progress through retreats. Health is saved per room and enemy. Enemies return to their posts. Omit to restart unfinished fights on reentry. |
| resetFlags | Explicit ownership for chamber resets. Include placed pickup got_ flags, keys, rules, device states and the victory flag. |

Install mechanisms before restoring player collision. Tick them before combat
at 60 Hz. Use the regular story conditions, wave triggers, inventory, snapshot
and save pipeline. Only the sandbox injects the developer panel. Run
`npm test` for mechanism, combat, navigation and storage tests.

## The Forgotten Underworks

Start **Development → Dungeons → Dungeon Crawl V2 · Forgotten Underworks**
or open [a fresh run](https://jlobenberg.github.io/jim-mccladder-adventures/?campaign=dungeon-crawl-v2&newgame=1).
The original Dungeon Crawl remains a separate benchmark. This run uses the
per-tab session only. A refresh resumes it. Returning to title or choosing
Restart Underworks clears the run. Use the Journal’s Floor map to view
visited chambers. The survey desk adds documented areas on each floor.

### Building a continuous floor

- `freightFloor` in `src/data/world/freightFloor.js` compiles half-open tile
  rectangles for chambers and multi-part passages. Cut interior masonry
  with `finish`. The resulting cells drive native 16px terrain, merged
  collider boxes and journal geometry. Give chambers globally distinct IDs.
  The `secret_` prefix hides rooms and connecting routes from the survey.
- `group` associates each enemy with its chamber. Sight and obstructions
  gate engagement. A `requires` flag can defer attacks until a partition opens.
  A `bossReward` pairs one enemy ID, protected inventory item and victory flag.
  Set a checkpoint rectangle and safe landing outside the combat region.
- Connected switches use ordinary device flags, `revealWhen`, gate
  `openWhen` and rules with multiple conditions. Indicators read the same
  flags. Breakable gates use a target and a matching pry interaction.
- Rotary stations share an ordered node list, initial settings, per-node
  ports and a goal. Each pipe carries a required prefix of node positions
  and a polyline. Set the downstream drain to require the latched output.
- Weighted rails pair a block ID with its own plate. Interact to send cargo
  to the other end, or operate the reset. Weight derives from current
  occupancy. Only a matching sum permanently latches the mechanism.
- Ordered devices share a flag, prefix and ordered symbols. The step,
  mistakes and socket lights are independent of earlier floors. The
  optional journal clue appears after two misses.
- V2 loads the B through H manifests from `assets/art-staging/forgotten-underworks/`
  via `src/render/underworksArt.js`. Keep the PNGs and manifests together when
  deploying. Wild Labyrinth also loads the monumental gateway from A.
  Static tile layers decode before painting. Nearby sheets use the simulation
  clock, native frame anchors and manifest timing. Restored broken casks
  display settled debris without replaying the burst.
- `freightFloor.js` defines solid doorposts around each aperture. The existing
  gate flag releases the passage. Check the aperture against both door states
  when changing families. The lift remains a solid landmark on completion.
  Cart warnings, scale readings and the valve path overlay stay tied to the
  simulation. Campaign progression remains independent.

### Regression route (spoilers)

1. Strike or pry the casks in the western warehouse. Pull the Hook.
   Seat the eastern cask with four pushes and pull the Wheel. Check both
   orders. The optional Keeper’s Key and Survey never gate the stairs.
2. Route the inlet through A, B and C to the wheel. Operate its crank.
   In the opposite wing load 2 and 3. Check the regulator from both
   approaches. Defeat the Foreman and take the northern lift.
3. Follow the loading scenes from south to north. Use Cask, Hook, Wheel,
   Bell. Either steam bank can be isolated before facing the Warden.
   Ride the north hoist and use the original lift pedestal to complete.
4. Check reload, defeat and backtracking at each stage. Run
   `node --test test/underworks.test.js` for geometry, puzzle and boss
   regression tests and `npm test` for the full suite.

## Wild Labyrinth V2

New Adventure slots enter `wild_halls` after the pub scene.
Development → Dungeons → Wild Labyrinth starts at the awakening chamber
with a separate temporary session. Preserve the seven old Wild room IDs
for existing slots and the Fork combat test. Both versions use the same
Valley reveal and meadow.

The two maps in `src/data/world/wildHalls.js` share the floor compiler,
survey, collision, regional encounters, checkpoints and machinery with
Underworks. Seal items live in the key pocket. The corresponding story
flags drive the sockets and north gate. Check both floors in the journal
after reading the survey. Hidden rooms appear only after a visit.

### Validation route (spoilers)

- Break or pry the starting barrel. The survey is in a side passage west
  of the first encounter. All three seals can be recovered in any order.
- In the west, reveal the lever behind the middle cask. Push the rail
  cask east five times. Either mechanism can be completed first. Use
  the nearby lever to return an unseated cask. Take Stone.
- Each torch flips itself and its clockwise neighbour. Starting with
  North and South lit, use East then South, or West then North. The
  reset lever works until the gate opens. Take Flame.
- The southeast stair is open from the start. Explore the Catacombs and Archive.
  In Resonance, sound Vessel, Flame, Stone and Echo. Defeat the Custodian
  for Echoes. Return via the arch or the stairs.
- Activate the centre pedestal in the Rotunda. Defeat the Guardian,
  then open the daylight gateway to continue into the Valley.

### Compatibility and assets

The 104 × 88 upper plan retains the prototype anchors. The Depths are
72 × 56. Old Depths saves resume at the new landing. Incomplete legacy
torch and bell sequences restart. Completed locks and seals carry over.
Development → Dungeons → Original Labyrinth runs the earlier layout
in a temporary session. Neither development route uses named slots.

The two floors use the existing Underworks masonry, doors, plinths,
bookshelves and props, Underkeep flames, and the monumental gateway.
The Custodian shares Guardian art. The existing component and wheel
icons stand in for Flame and Echoes. Links, indicators, spring markings
and the barred window are drawn in the floor overlay. Puzzle flags and
per-barrel rolls are stored in the normal story save. See
`test/prologue.test.js` for all six orders, circuit and migration checks.

## Root Cellar V2

Open **Development → Dungeons → Root Cellar V2** or use
`?campaign=root-cellar-v2&newgame=1`. This session-only preview owns
the cellar, Rotten Woods and Receiving Dock. The village exit is disabled.
Restart from pause to clear the temporary run, including both adjoining areas.
The 104 × 88 floor shares the freight compiler, floor art, camera,
collision, visit tracking and survey clipping. The office desk charts
the public spaces. Reserve the uncarved northwestern rock for future
secrets. Use the compiler's `secret_` chamber prefix and separate passages
when adding them so the survey does not disclose them.

### Walkthrough and anchors

Walk east and take the Keeper’s Brass Key from the stump. The south
office desk sets `root_survey` and `nell_marks`. Cyan marks floodwater.
The optional stores west of the pumps retain the three `got_root_cache_*`
claims. Push the short rail cask twice for the tap. Pry the north wall
for the Oak Stave. Each reward has its own receipt and can be retried.

In the Pump House, break the two casks under VENT. Pull the handle, turn
A and B to direct pressure to the wheel and turn the east crank. The
`root_drain` flag is sufficient to restore a solved circuit. Take the
supplies on the exposed walk and clear both Vat Floor crews. Steam on
the east edge is optional. No other patrol is required for `root_waves`.

Enter Settling from the south. The west bolt opens the return passage.
Push the west rail cask five times and pull the exposed handle north of
the tanks. Take the Guardian Key from the drained tank. The outer lock
opens onto a checkpoint at (80, 23). The Guardian marks Jim’s position
before steam erupts. At half health
it alternates rows and columns. Move perpendicular to the marks.
Victory sets `root_done` and powers the north hoist. The northeast apron
chest remains available until the item fits. Finish reading the northwest
dispatch ledger to open the east gate. At the Dock, divert the water and
check the freight tally. The collapsed lower malt store remains the endpoint.

| Area | Safe tile (x, y) | Purpose |
|---|---|---|
| Woods approach | 7, 61 | Preview start and arrival from Woods east |
| Entrance Hall | 41, 62 | Central fallback |
| Survey Office | 42, 79 | Desk approach |
| Pump House | 41, 41 | Upper loop |
| Bonded Stores | 17, 35 | Optional branch |
| Vat Floor | 70, 62 | Eastern loop |
| Settling Chamber | 68, 38 | Retry point after entry |
| Deep Vault | 80, 17 | Guardian approach |
| Dock approach | 94, 12 | From Receiving Dock west after ledger |
| Hoist approach | 80, 7 | Two-way Woods north lift after boss |

### Save boundary

Keep `dry_root`, its connected legacy rooms and their original handlers
registered for existing Adventure slots. Continue those runs in their
original rooms. Preserve the existing flags, pickup receipts, inventory,
guardian outcome and ledger state. Never import temporary `rc2_` state.
First entries from Rotten Woods east land in `dry_root_v2` and set
`root_v2` on the transition. The marker persists through the shared Dock
and Woods. The Woods north hoist descends to the Vault north landing.
Earlier slots with a legacy chamber, visit, progress, loot or encounter
record retain the old graph and coordinates. No save conversion is needed.
See `test/rootCellarV2.test.js` for the route and compatibility checks.

## Claude Dungeon

Open **Development → Dungeons → Claude Dungeon** or use
`?campaign=claude-dungeon&newgame=1`. It is a temporary per-tab session.
Adventure, the test campaigns and their saves are untouched.

One rule drives every room: **a shoved barrel rolls until something stops it.**
Smack it, use the interaction button, or hit it with a Beer Blast from up to
six tiles away. Walls, stones, shut gates, other barrels and Jim all stop one.
Doorway sills stop barrels only. A channel swallows the first barrel to reach
it and becomes a crossing. A shutter is open only while a barrel, or Jim, is on its plate.
Each bell sends that room's barrels home. Chalk notes give a stronger hint each time they are read.

### Room order (spoilers)

| Room | What it asks |
|---|---|
| Loading Bay | Roll one barrel onto one plate. Rolled north instead, it breaks into the Snug. |
| Skittle Alley | Six sleeping hens and one barrel. |
| The Long Cellar | Two plates at once. Impossible until both wings have raised their stones. |
| West: The Soak, The Deep End | Sink a barrel to cross. Then blast one across water Jim can't cross. |
| East: The Held Door, The Long Shot | Stop one barrel with another. Then hold a door from its plate and shoot through it. |
| Last Orders | Barrels do 5 damage to the Cellarman and are hoisted back in after they break. |

### Changing a puzzle

- `PLANS` in `src/data/world/claudeDungeon.js` holds each room as text. The
  floor, walls, plates and shutters are all built from it.
- `src/sim/casks.js` has the rules and `src/render/casks.js` the drawing.
  Any room can opt in with a `casks` block.
- `test/caskSolver.js` searches every arrangement. The dungeon test fails if a
  room can't be solved, changes its shortest solution, or can strand Jim away
  from a bell. It then replays each answer in the real simulation.

## Boss Design: Claude Boss 1

Open **Development → Boss Design → Claude Boss 1** or use
`?campaign=claude-boss-1&newgame=1`. It is a temporary per-tab session.
Bartley McCask is the keg lobber's existing art at boss size.

He takes a quarter of a normal hit until something makes him stumble:

| Opening | How |
|---|---|
| Return | Smack or foam a rolling keg back at him. From phase 2 he can swat it back, so rally. |
| Crash | Lead his charge into one of the four barrel stacks. |
| Slip | Lead his charge across beer his kegs have spilled. |
| Scald | Open a steam valve (use, smack or Beer Blast) while he stands on its grates. It recharges in 13 seconds. |
| Clash | Raise the guard in the last quarter second of a slam or charge. |
| Winded | A short breath after he slams, leaps or hits a wall. |

Amber lanes can be smacked back. Red ones must be avoided or caught. Targets
lock about a third of a second before the blow. At two thirds and one third
health he roars, restocks the barrels and changes his moves: steam and doubled
attacks in phase 2, leaps and shock rings in phase 3. Dodge a ring, block it or
stand behind a stack.

- `src/sim/kegmaster.js`: the fight. `TUNING`, `PLAN` and `MOVES` at the top
  hold every number. His health is in `ENEMIES.kegmaster`.
- `src/data/world/claudeBoss1.js`: the room. `src/render/kegmaster.js` and
  `kegmasterPose.js`: drawing. `src/ui/bossBar.js`: the named health bar.
- `test/brawlBot.js` plays the fight with different reaction times and error
  rates. Rerun it after tuning; standing still and mashing should lose.
- Add the next boss to `DUNGEON_TEMPLATES` and the `boss-design` group in
  `src/ui/titleMenu.js`.

## Dungeon2.0 · The Thirteenth Hour

Choose **Development → Dungeons → Dungeon2.0** or launch
`?campaign=dungeon-2-0&newgame=1`. Starting again discards the test run.
It uses a separate tab session. Adventure slots and the standalone Kegmaster
fight stay independent. Use Tab or View for the journal and floor map.

The floor definitions live in `src/data/world/dungeon20.js`. Each uses
`freightFloor` for collision, discovery and interactions. The optional survey
shows public passages only. The clock overlay reads the same flags as the
gates. A dial has a numeric stop index and a list of gate flags. Initialize
exactly the first flag, and put the crank clear of every gate it moves.
Turning the dial changes all the flags together. Shortcuts use separate
permanent flags so a player who retraces a wing can always get back.

The cellar and Boss Design share the arena factory in `claudeBoss1.js`.
Keep the arena bounds, cover and steam controls in sync with the Kegmaster
simulation. Only the dungeon adds the north office and the return lift.
Completion and the payout happen together at the office bell, independently
of inventory capacity.

Run `node --test test/dungeon20.test.js` to check branch order, secret access,
collision and interaction reach, the puzzle hint and reload, stair landings,
the boss simulation and the one-time payout.

## Claude Dungeon 2: The Long Way Down

Development → Dungeons → **Claude Dungeon 2** (`src/data/world/longWayDown.js`). An inn built downwards: Front of House, the Guest Halls, the corridor to Room 7, the Dig, then the Kegmaster. Its mechanics are data in `room.inn`, run by `src/sim/inn.js` and drawn by `src/render/inn.js`.

- **Bells** (`inn.bells`) flip `inn_night` everywhere: smack, Interact or Beer Blast. Doors (`inn.doors`) follow a story condition and never close on anybody. Enemies with `requires: "inn_night"` sleep by day.
- **Turning bridge** (`inn.turn`), **planks** and **drops**: `inn.chasm` cells block Jim, not shots.
- **Barred rooms** (`inn.fights`): doors with `inn_busy: false` shut until the waves are beaten. Losing opens them again, and the next try starts at the wave that won.
- **False walls** (`inn.veils`) are drawn as wall until walked into. Footprints on the floor lead into each one.
- **The corridor** (`inn.walk`) repeats until Jim takes the exit with the dark lamp four times. South always leads out.
- **Darkness** (`inn.dark`) and rooms nobody has entered are one see-through layer over the picture.

`test/longWayDown.test.js` uses `test/innSolver.js` to search every order the floors can be played in, on the real collision boxes, and fails if any of them leaves Jim stuck. Fights count as winnable there. The boss room is shared: `kegmasterCellar()` in `claudeBoss1.js` builds every copy.

`inn-bell.wav` and `inn-knock.wav` are synthesized placeholders.

## Claude Dungeon 3 (WL): The Temporary House

Development → Dungeons → **Claude Dungeon 3 (WL)** (`src/data/world/temporaryHouse.js`). A guest house built to lose witnesses in, over a straight road. All its lore is provisional. Story, mechanics, route and what needs approval: `docs/TEMPORARY_HOUSE.md`.

A dungeon template with `autosave: true` keeps an ordinary save, so Continue works. The rest stay session-only.

## Blackthorn Keep

Open **Development → Dungeons → Blackthorn Keep** or start a fresh run with
`?campaign=blackthorn-keep&newgame=1`. This is a self-contained story experiment.
Progress between floors and checkpoints belongs to the test session. Adventure
slots are untouched. The Journal tracks the objective, next step and tickets.

- **The Bawn** offers two break-ins. Look for watch orders, copy the public map
  and lower the bridge from inside. The map omits secret rooms.
- **Customs** accepts its two proofs in either order. Freight records and
  corrections to Lot 17 explain the puzzles. The journal helps after mistakes.
- **The abbey** teaches the stamp before the fight. Wait on gold until red
  appears, then move. After three misses the ring itself releases the lock.
- **The High Hall** uses that lesson twice. The lift returns Jim to the
  public hearth. Bring all three optional tickets before choosing the first
  passengers for a third ending. Read the coach board for the epilogue.

Floor layouts, gates and encounter data live in `src/data/world/blackthorn.js`.
Dialogue and choices live in `keepStory.js` alongside it. The trial and boss
share the stamp simulation in `src/sim/blackthorn.js`. Run the route, ending
and combat checks with `node --test test/blackthorn.test.js`.
