# Act I · The Dry Valley

**Start the Adventure** launches a playable story draft. All new story beats are provisional.
Choose one of three browser-local slots and enter a name. Each occupied slot offers Continue,
Rename and Delete. Deletion requires confirmation. The original Adventure key
`jim-mccladder.save.v1.adventure` is slot one. Slots two and three append `.2` and `.3`.
The test campaigns remain separate. An older village save can reach Melvin across the southern bridge.

## Prologue · The Mysterious Pint

Use **Start the Adventure → Empty slot**, enter a name and start. Only new
Company slots begin in `wild_grove`. Continue loads the recorded room. Older
`dry_arrival` saves retain their opening and chicken practice. The temporary
travel checkpoint and the named save remain separate. Use Save Game or F9
to keep progress when returning to the menu.

1. Advance the pub exchange with E or A. Follow the worn path north to
   the standing stone and finish the interaction to open the grove.
2. Strike the casks with Z or X on a controller. Defeat the sentry.
3. The eastern trail reaches both enemies. The gold mushrooms to the west
   mark the optional Traveler’s Alcove. Taking the pretzel opens a shortcut
   back to the northern trail. Clear the encounter to enter the court.
4. Stand west of the cask and use E or A five times, following it east.
   Pull the handle at the eastern end of the court. Either order works.
5. Defeat the eight-heart Guardian, then deliberately open the north gate.
   This one-way transition sets `wild_crossed` and leads to Barstool Meadow.
   The title and valley reveal play once. The chicken and Melvin still have
   their own story triggers.

Field hints allow movement and dodging. K, a held A or the Skip button
dismisses a hint. The journal keeps discovered pages. Healing waits for a
safe victory after injury. The optional pack and hints never gate the route.

For a temporary test run choose **Development → Dungeons → Wild Labyrinth**.
This starts in the Halls with movement enabled, skipping the pub and wake-up.
Travel keeps a separate tab checkpoint, including beyond the gate. Saving is
disabled. Exit to Main Menu discards this run. For the grove,
choose **Development → Dungeons → Original Labyrinth**.

The hood and amber glow are temporary canvas effects. The vessel carving,
traveler’s cart and pack, brass handle, threshold and Guardian reuse existing
art. A stranger portrait and bespoke art for these props can follow. The
wilderness uses the woodland playlist and shares its playhead across rooms.

## Company route and the Part II benchmark

After the prologue the Company route resumes in `dry_arrival`.
The graph below still serves earlier Dry Valley slots. Keep its IDs and
flags separate. The Dry Tap starts the search for Nell. Follow Eastern Lane to
the cottage, then speak to the mayor. Clear the eastern farms and answer
the knock (`co_knocking`) to open the north village gate. Read the sign
at the south fork of Timber Road (`nell_trail`). This is the current end
of the playable search. The Root Cellar is optional.

Journal → Quests derives progress from the same saved flags as the world.
Neither of these side quests is required for the search.

- Nell’s Rounds begins with the overturned cart on Bridge Road. Bring
  the note to the Dry Tap. Ask about the logging camp or orchard stores,
  or return to the bar later. The original cache and slip flags count
  even if the player found them before asking. Return for a callback.
- Kit’s Seedlings starts on accepting the southwest garden job. Helping
  freely earns pretzels. Negotiating earns foam refills. The payment
  waits for backpack space and does not repeat.

- From the south fork of the 80 × 64 Rotten Woods, go west through the
  logging camp to the shrine, or follow the carts northeast to the stone road.
  A smaller mushroom path rejoins the road. A spur south of the barrels
  leads to an iron band. Four groups have separate persistent victory flags.
For direct testing, choose **Development → Dungeons → Root Cellar** or open
`?campaign=cellar&newgame=1`. Each launch starts in the flooded entrance
hall with the party, a Wooden Tankard, two pretzels and brewing supplies.
Room travel uses a temporary checkpoint. Leaving for the main menu discards
it without saving to Adventure or Dungeon Sandbox.

- Follow the eastern cart road in the Rotten Woods into the Root Cellar.
  The entrance hall shows the flooded east channel. The optional Survey
  Office south of the hall adds unexplored rooms to Journal → Cellar.
  Visit flags are stored per room. The world map keeps one cellar marker.
- Inspect the stump for the Keeper’s Brass Key. North in the Pump House,
  vent west before draining east. The optional Bonded Stores west of the
  pumps retain the Brass Tap pickup and its original `got_root_cache_0`
  flag. A loose stone among the barrels conceals an Oak Stave.
- Return south to the drained hall. Cross the channel east to the Vat
  Floor and clear two waves. North in the Settling Chamber, divert the
  return pipe, then take the Guardian Key. Both keys use the protected
  key pocket. Lifting the west bolt opens a two-way pump shortcut.
- The Deep Vault lies north. The Guardian vents steam under Jim and
  alternates rows and columns at half health. Victory (`root_done`)
  opens the north hoist in both directions. The apron chest uses a
  separate `root_apron` claim. A full backpack leaves the chest intact.
  Carrying the apron raises guard capacity from five to six.
- Pre-expansion saves in the vault or with a completed cellar retain
  access through the new lock. The migration grants no optional loot.

### Adding sites

Use `src/data/world/sites.js` to build ordinary room data. Supply the ID,
dimensions, playlist, opening centers by compass side, entry side, and
optionally a shared dungeon object. The entry spawn is the retry point.
For a cellar use `{ id, style: "cellar", completion }` with the entrance
room ID and a unique completion flag. Attach the Company cast, register
every room and its name in company.js, and put the entrance on the world
map in ui/maps.js. All chambers share that discovery. Town buildings
still use the village door and indoor backdrop conventions.

Use `join` for paired roads with an optional lock on the outbound side,
or two `link` calls for independent conditions. Add `gate` on a locked
side for a physical barrier. Leave room to stand at the arrival anchor.
`inspect` binds a prop to a local conversation with ordinary dialogue
variants and effects. Use stable, globally unique flags for keys and
switches. Effects apply on dialogue completion. A full backpack cannot
block a mechanism. Use unique pickup IDs to prevent repeat loot.

Use `battle(room, flag, first, ...waves)` for a whole-room fight and set
`clearMessage` for the HUD. Use a unique enemy ID across waves. The slot
stores health for spawned waves inside the room. Leaving an unfinished
fight resets it. Completed rooms stay clear on travel, retry and reload.
For open maps use separate whenDefeated triggers per group. Keep the
story script separate from optional flags. Add tests in test/sites.test.js
and run npm test for reachability, spawn clearance, combat and saves.

The pump levers reuse fence-latch art and the store key uses the stump.
The Guardian uses its existing visual stand-in. Bespoke hoist, pump,
Guardian and cellar-entrance artwork would improve recognition.

## Legacy Dry Valley roads

The Arrival Clearing is the southern end of Barstool Meadow. The village includes the
Southern Bridge, Northern Gate and Eastern Lane. Follow the lane south to the adviser’s cottage
or east to the farm. The Abandoned Garden connects the west meadow road to the graveyard
once the contaminated trough has been investigated. Forest boundaries and their collision
boxes use the same portal spans in `src/data/valleyEdges.js`.

## Playtest route

Use E to talk or inspect, the arrow keys and Enter to pick a response, and Tab to review evidence.

1. **An Unexpected Departure** — Follow the pub cold open, fend off the chickens and meet Melvin at the bend and head north.
2. **A Pub Without Beer** — Enter the village. Look for the barrel pair outside the pub. Talk to McWuzzle and then Mr. Farty Pants outside the southeast cottage.
3. **Trouble on the Farms** — Go east. Dodge sideways when the rooster winds up. Clear the pen and sample the trough.
4. **The Dead Won't Rest** — Go west through the village to the Old Graveyard. After the fight inspect the broken stone. Decide with Melvin whether to share his past.
5. **The Toilet Wizard** — Return east. Meet Flushmore east of the crossroads.
6. **Into the Rotten Woods** — Leave by the Northern Gate. Salvage the cart, subdue the workers and inspect the eastern sign.
7. **The Guardian of the Rotten Woods** — Go east. Move off the marked ground. Rescue the Brewmaster and recover the Master Tap Key.
8. **The First Pint** — Go west, then south. Collect the mayor's reward and knock at the pub. Check the toast reflects Melvin's decision. The game saves here and allows further exploration.

The pub scenes use dialogue. The bosses borrow chicken and shambler art and the Brewmaster uses
Wimblydumf's pose pending dedicated art. Act II is a hook only.

The village lives in `src/data/room04.js`, the other six rooms in `src/data/dryValley.js`.
The chapter tracker in `src/story/dryValley.js` reads story flags and routes through the Adventure graph.

## Growing it, step by step
1. **Dress a room** by editing its data file: the `terrain.rows` map (g grass, d dirt, s stone, p path) and `props` (`{ id, x, y }`, ids from `assets/props/manifest.json` and `assets/buildings/manifest.json`).
2. **Add a room**: copy `room04.js`, change the `id`, register it in `src/data/rooms.js`.
3. **Link rooms through the world graph** (the real campaign's is `src/data/world/adventure_graph.js`; `valley_graph.js` is the test campaign's own map): a region lists its `portals` (north/east/south/west) with `target`, `spawnId` (a named arrival point in the target room's `spawns`), optional `unlockFlag` + `lockedMessage`, optional `set`. Each room says where its doorway is (`portalZones.<dir>`: x, y, w, h) and where you can arrive (`spawns`). `applyWorldGraph` (`src/world/graph.js`) turns that into ordinary walk-in exits at load. A region with `status: "stub"` is planned: its doorway stays shut and shows its message. Keep directions symmetrical (north out of one room = south doorway of the next); `test/world.test.js` fails on a one-way link, a missing spawn or an unplaced doorway. One-off walk-in zones (a conversation, a summary) still go in the room's `exits`.
4. **People and places to talk to**: `npcs` and `interactables`. The words live in `assets/dialogue/dialogue.json` (the art/story side writes them; see `docs/DIALOGUE_SPEC.md`).
5. **Fights**: `enemies` (kinds in `src/sim/enemies.js`), or waves and a clear-gate like `room03.js` (`docs/COMBAT_TEST.md`).
6. **Story state**: flags and quests (`docs/STORY_POC.md`); `initial` on the campaign sets a starter kit on a fresh start.

Keep rooms at least 24 x 13.5 units; all art here is placeholder until the art side replaces it (footprints stay the same, so rooms don't need rework).

See [Dungeon testing](DUNGEONS.md) for interactive devices, optional encounter checkpoints and the isolated sandbox.
