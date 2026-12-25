import { playlists } from "./music.js";
// The Brewery of Doom, entry cellar (`brewery_dungeon_01`): a dungeon-clearing COMBAT TESTBED beyond the
// north gate of the Rotten Woods. Everything tunable is data here or in
// src/sim/enemies.js and src/sim/attacks.js.
//
//   y 24-31  ENTRY VESTIBULE  (path stone): safe spawn, a few supplies, a cue before the door
//   y 23     the cellar door: a wall with a 4-tile gap
//   y  5-22  MAIN VAT FLOOR   (stone): obstacles to kite around and shove enemies into; three waves
//   y  4     the CLEAR GATE: stays sealed until every wave is beaten, then opens (banner + sound-free cue)
//   y  0-3   beyond the gate: walking in shows the "Dungeon Cleared" summary
// Waves: `enemies` is wave 1 (standing there from the start); `waves` arrive one after another when the floor is clear.
const W = 40, H = 32;
const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, () => (y >= 23 ? "p" : "s")).join(""));
// A straight row of stone wall pieces (1 tile each) along y (their south edge), leaving the tiles in `gap`.
const wallRow = (y, gapFrom, gapTo) => Array.from({ length: W }, (_, i) => i)
  .filter((i) => i < gapFrom || i > gapTo).map((i) => ({ id: "wall-stone-a", x: i + 0.5, y }));
const vat = (x, y) => ({ id: `vat-${x}-${y}`, kind: "vat", x, y, w: 2, h: 2 });
const barrel = (x, y) => ({ id: `barrel-${x}-${y}`, kind: "barrel", x, y, w: 0.9, h: 0.9 });
const pillar = (x, y) => ({ id: `pillar-${x}-${y}`, kind: "pillar", x, y, w: 1, h: 1 });

export default {
  id: "brewery_dungeon_01",
  bounds: { minX: 0, minY: 0, maxX: W, maxY: H },
  playerStart: { x: 20, y: 29.5 },
  spawns: { from_woods_south: { x: 20, y: 29.5 } },
  portalZones: { south: { id: "back-to-woods", x: 20, y: 31.25, w: 10, h: 1.5 } }, // the north way on (the marshes) is not built yet; the cleared-exit summary stands in
  musicPlaylist: playlists.dungeon,
  // A defeat here shows Retry Room / Exit to Main Menu instead of respawning by itself.
  retryOnDefeat: true,
  // Story flag the room's trigger sets when everything is beaten (and the exit gate waits for).
  clearFlag: "brewery_test_cleared",

  terrain: { legend: { s: "stone", p: "path" }, rows },

  props: [...wallRow(23, 18, 21), ...wallRow(4, 18, 21)],

  // Solid scenery (boxes in top-down debug view): fermentation vats, barrels, pillars.
  obstacles: [
    vat(9, 10), vat(31, 10), vat(20, 13),
    pillar(14, 17), pillar(26, 17), pillar(14, 7.5), pillar(26, 7.5), pillar(5, 16), pillar(35, 16),
    barrel(3.5, 8), barrel(4.5, 8.9), barrel(36.5, 8), barrel(35.5, 8.9), barrel(11, 20.5), barrel(29, 20.5)
  ],

  targets: [],

  // WAVE 1: a swarmer pack on the floor, asleep until Jim comes through the door (they notice at 9 units).
  enemies: [
    { id: "w1-swarmer-1", kind: "swarmer", x: 16, y: 16 }, { id: "w1-swarmer-2", kind: "swarmer", x: 24, y: 16 },
    { id: "w1-swarmer-3", kind: "swarmer", x: 18, y: 19 }, { id: "w1-swarmer-4", kind: "swarmer", x: 22, y: 19 }
  ],
  waves: [
    { id: "w2", enemies: [ // two bruisers and a keg lobber behind them
      { id: "w2-brewhand-1", kind: "brewhand", x: 12, y: 14 }, { id: "w2-brewhand-2", kind: "brewhand", x: 28, y: 14 },
      { id: "w2-lobber-1", kind: "lobber", x: 6, y: 6 }
    ] },
    { id: "w3", enemies: [ // everything at once
      { id: "w3-swarmer-1", kind: "swarmer", x: 10, y: 18 }, { id: "w3-swarmer-2", kind: "swarmer", x: 30, y: 18 }, { id: "w3-swarmer-3", kind: "swarmer", x: 20, y: 9 },
      { id: "w3-brewhand-1", kind: "brewhand", x: 20, y: 7 },
      { id: "w3-lobber-1", kind: "lobber", x: 34, y: 6 }, { id: "w3-lobber-2", kind: "lobber", x: 6, y: 6 }
    ] }
  ],

  triggers: [{ id: "brewery-cleared", whenCleared: true, set: { brewery_test_cleared: true } }],

  // Supplies in the vestibule so the brew-on-the-go loop can be tried before the fight (each taken once).
  pickups: [
    { id: "pint_cellar_1", kind: "forgotten_pint", x: 13, y: 27.5 },
    { id: "hops_cellar_1", kind: "hops", x: 25, y: 27 }, { id: "hops_cellar_2", kind: "hops", x: 26, y: 28.2 },
    { id: "water_cellar_1", kind: "water", x: 27.2, y: 27 }, { id: "water_cellar_2", kind: "water", x: 28.2, y: 28.2 }
  ],

  gates: [{ id: "clear-gate", x: 20, y: 3.5, w: 4, h: 1, openWhen: "brewery_test_cleared" }],

  // On-screen text when Jim first steps into a zone (once per visit). `keys` / `pad` follow the active device.
  cues: [
    { id: "vestibule", x: 20, y: 27, w: 40, h: 8, keys: "The cellar door is ajar. Something sloshes inside.", pad: "The cellar door is ajar. Something sloshes inside." },
    { id: "doorway", x: 20, y: 22.5, w: 6, h: 2, keys: "They have noticed you.", pad: "They have noticed you." }
  ],

  interactables: [],
  exits: [
    { id: "cleared-exit", x: 20, y: 1.5, w: 4, h: 2.5, when: { brewery_test_cleared: true }, summary: "combat" }
  ],
  npcs: []
};
