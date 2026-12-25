// The world graph of Schnitzelfritz Valley: which region connects to which, through which doorway, and what has to be true
// before it opens. Data only. (A .js module rather than .json so the browser and the tests import it the same way.)
//
//   regions.<id>.status   "active" (a room exists in src/data/rooms.js) or "stub" (planned, not built: its portals stay blocked)
//   portals.<dir>         north | east | south | west: where the doorway is on THIS region's edge. Its geometry is the room's
//                         `portalZones.<dir>`; the graph owns everything else.
//     target / spawnId    the region you arrive in, and the named anchor in THAT room's `spawns` where Jim appears
//     unlockFlag          story flag that must be true; until then touching the doorway shows `lockedMessage`
//     set                 story flags to set on the way through (optional)
// Keep directions symmetrical: walk north out of one room and you arrive in the next one's south doorway (validated in test/world.test.js).
// Region names below the pilot spine come from the design notes and are placeholders until the story side confirms them.
export default {
  startingRegion: "clearing_01",
  startingSpawn: "spawn_signpost",
  regions: {
    clearing_01: {
      name: "Schnitzelfritz Village", status: "active", biome: "village_clearing",
      portals: {
        north: { target: "rotten_woods_01", spawnId: "from_village_south", unlockFlag: "exit_unlocked",
          lockedMessage: "Melvin mentioned a ledger and Mr. Farty Pants wanted a perimeter check first." },
        east: { target: "bloopington_glade_01", spawnId: "from_village_west", unlockFlag: "phase2_bloopington_open",
          lockedMessage: "A banner reads: 'Bloopington Glade — Festival setup in progress.'" },
        west: { target: "cinderbock_hollow_01", spawnId: "from_village_east", unlockFlag: "phase2_cinderbock_open",
          lockedMessage: "Blocked by a half-built stone barricade and a note reading 'Nope.'" }
      }
    },
    rotten_woods_01: {
      name: "The Rotten Woods", status: "active", biome: "foggy_woods",
      portals: {
        south: { target: "clearing_01", spawnId: "from_woods_north" },
        north: { target: "brewery_dungeon_01", spawnId: "from_woods_south", unlockFlag: "brewery_gate_unlocked",
          set: { brewery_test_cleared: false },
          lockedMessage: "The brewery gate is bolted shut. Looks like it needs the Master Tap Key." },
        west: { target: "sudsbury_canal_01", spawnId: "from_woods_east", unlockFlag: "phase2_sudsbury_open",
          lockedMessage: "The canal bridge is out. Come back later." }
      }
    },
    brewery_dungeon_01: {
      name: "The Brewery of Doom", status: "active", biome: "brewery_cellar",
      portals: {
        south: { target: "rotten_woods_01", spawnId: "from_brewery_north" },
        north: { target: "flatulent_marshes_01", spawnId: "from_brewery_south", unlockFlag: "brewery_test_cleared",
          lockedMessage: "Clear the cellar before heading deeper toward the marshes." }
      }
    },
    bloopington_glade_01: { name: "Bloopington Glade", status: "stub", portals: {} },
    cinderbock_hollow_01: { name: "Cinderbock Hollow", status: "stub", portals: {} },
    sudsbury_canal_01: { name: "Sudsbury-on-Leek", status: "stub", portals: {} },
    flatulent_marshes_01: { name: "The Flatulent Marshes", status: "stub", portals: {} },
    castle_fartyshire_01: { name: "Castle Fartyshire", status: "stub", portals: {} }
  }
};
