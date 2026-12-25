import { playlists } from "./music.js";
// The Rotten Woods (pilot area 2): a cramped, foggy borderland south of the Brewery of Doom.
// 36 x 28 tiles, same conventions as room01.js. Bushes still stand in for mushrooms.
//
// Route: arrive at the south (from the clearing) -> Melvin's glade -> the patrol clearing with the
// toppled cart (defeat the patrol to open the thicket) -> the hollow stump in the west alcove
// (Master Tap Key) -> the Brewery gate in the north wall (opens with the key).
const hedge = (x0, x1, y) => Array.from({ length: Math.round(x1 - x0) + 1 }, (_, i) => ({ id: "bush-a", x: x0 + i, y }));
const vhedge = (x, y0, y1) => Array.from({ length: Math.round(y1 - y0) + 1 }, (_, i) => ({ id: "bush-a", x, y: y0 + i }));

// Terrain: grass everywhere, a dirt track from the south up the middle, a wider dirt patch for the clearing.
const W = 36, H = 28;
const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => {
  if (x >= 16 && x <= 19) return "d";                      // the track, north to south
  if (y >= 12 && y <= 18 && x >= 12 && x <= 23) return "d"; // the patrol clearing
  if (y >= 6 && y <= 10 && x >= 3 && x <= 10) return "p";   // the stump alcove (path stone)
  return "g";
}).join(""));

export default {
  id: "rotten_woods_01",
  bounds: { minX: 0, minY: 0, maxX: W, maxY: H },
  playerStart: { x: 18, y: 25.2 },
  spawns: { from_village_south: { x: 18, y: 25.2 }, from_brewery_north: { x: 18, y: 3.8 } },
  portalZones: { // doorways, generated into exits by the world graph
    south: { id: "back-to-clearing", x: 18, y: 27.25, w: 8, h: 1.5 },
    north: { id: "brewery-road", x: 18, y: 1, w: 4, h: 1.8 }, // down into the Brewery cellar once the gate is open
    west: { x: 0.6, y: 25.5, w: 1.2, h: 4 }
  },
  musicPlaylist: playlists.woods,

  targets: [],
  enemies: [
    { id: "chicken-1", kind: "chicken", x: 13.5, y: 14.5 },
    { id: "chicken-2", kind: "chicken", x: 22.5, y: 14 },
    { id: "chicken-3", kind: "chicken", x: 19.5, y: 12.5 },
    { id: "shambler-1", kind: "shambler", x: 14, y: 17.5 }
  ],

  // Story effects that fire from the world: the thicket opens once the whole patrol is down.
  triggers: [
    { id: "patrol-cleared", whenDefeated: ["chicken-1", "chicken-2", "chicken-3", "shambler-1"], set: { woods_patrol_cleared: true } }
  ],

  terrain: { legend: { g: "grass", d: "dirt", p: "path" }, rows },

  props: [
    // Dense trunks along both flanks and scattered through the glade (the fog is imaginary, for now).
    ...[2, 5, 8, 11, 14, 17, 20, 23].flatMap((y, i) => [
      { id: i % 2 ? "tree-large-a" : "tree-small-a", x: 1.5, y: y + 0.5 },
      { id: i % 2 ? "tree-small-a" : "tree-large-a", x: 34.5, y: y + 1 }
    ]),
    { id: "tree-large-a", x: 9.5, y: 22.5 }, { id: "tree-small-a", x: 26, y: 22.5 }, { id: "tree-large-a", x: 28.5, y: 19.5 },
    { id: "tree-small-a", x: 7, y: 16.5 }, { id: "tree-large-a", x: 30, y: 12.5 }, { id: "tree-small-a", x: 26.5, y: 8.5 },
    { id: "tree-small-a", x: 22.5, y: 6.5 }, { id: "tree-large-a", x: 13.5, y: 5.5 },
    // Mushroom ring (stand-in: bushes) and a warning sign at the glade.
    { id: "bush-a", x: 24.5, y: 24.5 }, { id: "bush-a", x: 25.5, y: 25.5 }, { id: "bush-a", x: 26.5, y: 24.5 },
    { id: "sign-a", x: 15, y: 22 },
    { id: "bush-a", x: 11.5, y: 24.5 }, // the tavern tap's barrel (stand-in)
    // One cart sprite spans the three original collision shapes.
    { id: "fence-h-a", collisionOnly: true, x: 17.5, y: 16 }, { id: "fence-h-a", art: "toppled-cart", x: 18.5, y: 16 }, { id: "rock-small-a", collisionOnly: true, x: 19.8, y: 16.3 },
    // The stump alcove: walled by hedge, one opening on the south side (the thicket gate).
    ...hedge(0.5, 11.5, 5.5), ...hedge(0.5, 8.5, 11.5), ...vhedge(12.5, 6.5, 11.5),
    { id: "tree-small-a", art: "stump-with-key", x: 6, y: 8.5 }, // the hollow stump
    // The brewery wall across the north: the only gap is the gate.
    ...hedge(0.5, 15.5, 2.5), ...hedge(20.5, 35.5, 2.5)
  ],

  // Forgotten pints: each tops the mug up by 3 once, ever (the flag got_<id> remembers).
  pickups: [
    { id: "pint_woods_1", kind: "forgotten_pint", x: 29.5, y: 21.5 },
    { id: "pint_woods_2", kind: "forgotten_pint", x: 4.5, y: 9.5 }
  ],

  gates: [
    { id: "woods-thicket", x: 10.5, y: 11.25, w: 3, h: 0.5, openWhen: "woods_patrol_cleared" },
    { id: "brewery-gate", x: 18, y: 2.25, w: 4, h: 0.5, openWhen: "brewery_gate_unlocked" }
  ],

  interactables: [
    { id: "warning-sign", x: 15, y: 22.2, w: 1, d: 0.6, name: "Sign", dialogue: "woods-sign", prompt: "read the sign" },
    { id: "mushroom-ring", x: 25.5, y: 25.5, w: 3, d: 1.4, dialogue: "woods-mushrooms", prompt: "look at the mushrooms" },
    { id: "tavern-tap", x: 11.5, y: 24.75, w: 1.4, d: 0.9, name: "Tavern Tap", dialogue: "tavern-tap", prompt: "use the tap" },
    { id: "toppled-cart", x: 18.5, y: 16, w: 3.4, d: 0.8, dialogue: "woods-cart", prompt: "search the cart" },
    { id: "hollow-stump", x: 6, y: 8.5, w: 1.2, d: 0.8, dialogue: "woods-stump", prompt: "search the stump" },
    { id: "thicket", x: 10.5, y: 11.5, w: 3, d: 0.8, dialogue: "woods-thicket", prompt: "look at the thicket" },
    { id: "brewery-gate", x: 18, y: 3.2, w: 4, d: 0.8, name: "Gate", dialogue: "brewery-gate", prompt: "inspect the gate" }
  ],

  // Walk-in zones. `when` limits a zone to certain story states; `to` moves Jim to another room;
  // `dialogue` plays first (a `to` happens when it ends); `summary` shows the pilot summary after it.
  exits: [
    { id: "woods-entry", x: 18, y: 24, w: 8, h: 3, dialogue: "woods-entry", when: { q_woods_started: false } },
  ],

  npcs: [
    { id: "melvin-woods", name: "Melvin", character: "melvin", x: 14.5, y: 23.5, facing: "east", dialogue: "melvin-woods" }
  ],

  obstacles: []
};
