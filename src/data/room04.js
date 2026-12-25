import { playlists } from "./music.js";
import { actor, prop } from "./dryValley.js";
// The Dry Valley village and the last functioning pub.
// World units: 1 unit = 1 tile = 16 px. +x east, +y south. This map is 48 x 32 tiles.
const W = 48, H = 32;

// Build the ASCII map: grass everywhere, a dirt yard around the cottage, a path road running east-west.
const grid = Array.from({ length: H }, () => Array.from({ length: W }, () => "g"));
const paint = (ch, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y][x] = ch; };
paint("d", 9, 11, 19, 17);   // the yard in front of The village pub
paint("p", 0, 18, W - 1, 19); // the valley road, west to east
paint("p", 14, 17, 15, 17);   // a short track from the yard down to the road
paint("p", 23, 0, 24, H-1);
paint("d", 29, 12, 39, 17);
// Eastern Lane turns around the west wall and ends at the front step.
paint("d", 34, 20, 35, 26);
paint("d", 35, 26, 39, 27);
const rows = grid.map((r) => r.join(""));

// A straight run of one prop (trees, hedges, fences) from (x0, y) to (x1, y), one every `step` tiles.
const run = (id, x0, x1, y, step = 1) => Array.from({ length: Math.floor((x1 - x0) / step) + 1 }, (_, i) => ({ id, x: x0 + i * step, y }));

const westSign = prop("grave-waypost", 5.5, 18);
const bridgeSign = prop("barstool-waypost", 21, 27);

export default {
  id: "schnitzelfritz_01",
  bounds: { minX: 0, minY: 0, maxX: W, maxY: H },
  playerStart: { x: 15, y: 21 },
  // Named arrival points and doorways (the world graph, src/data/world/adventure_graph.js, decides where each portal leads).
  spawns: { west: { x: 3, y: 19 }, east: { x: 45, y: 19 }, north: { x: 24, y: 4 }, south: { x: 24, y: 26.5 } },
  portalZones: {
    north: { x: 24, y: 0.6, w: 4, h: 1.2 },
    south: { x: 24, y: 31.4, w: 4, h: 1.2 },
    east: { x: 47.4, y: 18.5, w: 1.2, h: 4 },
    west: { x: 0.6, y: 18.5, w: 1.2, h: 4 }
  },

  bridge: { x: 24, y: 28, width: 4, depth: 2 },
  musicPlaylist: playlists.valley,

  terrain: { legend: { g: "grass", d: "dirt", s: "stone", p: "path" }, rows },

  props: [
    bridgeSign, prop("woods-waypost", 26.75, 5.5),
    prop("lane-waypost", 37, 17.75), prop("farm-waypost", 43, 17.75),
    prop("trouser-line", 42.5, 25.5),
    prop("valley-oak", 31.5, 24), prop("valley-alder", 44.5, 23.25),
    prop("valley-oak", 18.5, 26), prop("valley-alder", 16, 24),
    prop("valley-oak", 29, 27), prop("valley-alder", 7, 24),
    prop("valley-alder", 20, 8), prop("valley-oak", 32, 6),
    ...[21.5,26.5].map(x => prop("rock-small-a", x, 3.5, "celtic-pillar")),
    ...run("fence-h-a", 17.5, 20.5, 3.5), ...run("fence-h-a", 27.5, 30.5, 3.5),
    westSign, prop("bush-a", 3.6, 17.6),
    ...run("fence-h-a", 1.5, 2.5, 17.5), ...run("fence-h-a", 1.5, 3.5, 21.8),
    prop("bush-a", 4.5, 22),
    prop("house-small-a", 34, 14), prop("house-small-a", 38, 26),
    prop("rock-small-a", 12, 15, "barrel-pair"), prop("sign-a", 32, 16),
    { id: "house-small-a", x: 14, y: 14 },                       // The village pub (door on its south side)
    { id: "sign-a", x: 17, y: 20.5 },                             // by the road
    ...run("fence-h-a", 9.5, 12.5, 17.5), ...run("fence-h-a", 16.5, 18.5, 17.5),
    { id: "valley-oak", x: 3, y: 12.5 }, { id: "valley-oak", x: 44, y: 11.5 },
    { id: "rock-large-a", x: 30.5, y: 10.5 }, { id: "rock-small-a", x: 28.5, y: 25.5 }, { id: "rock-small-a", x: 36.5, y: 22.5 },
    { id: "bush-a", x: 7.5, y: 14.5 }, { id: "bush-a", x: 21.5, y: 12.5 }, { id: "bush-a", x: 28.75, y: 6.5 }
  ],

  enemies: [], targets: [], gates: [], obstacles: [],
  npcs: [
    actor("dry-mayor", "Mayor McWuzzle", "mayor-mcwuzzle", 15, 16),
    actor("dry-adviser", "Mr. Farty Pants", "mr-farty-pants", 38, 27),
    actor("dry-wizard", "Flushmore", "grandmaster-flushmore", 34, 16)
  ],
  interactables: [
    { id: "lane-sign", x: 37, y: 17.75, w: 1.5, d: 0.25, dialogue: "dry-lane", prompt: "read the sign" },
    { id: "farm-sign", x: 43, y: 17.75, w: 1.5, d: 0.25, dialogue: "dry-farm-road", prompt: "read the sign" },
    { id: "laundry", x: 42.5, y: 25.5, w: 3.6, d: 0.25, dialogue: "dry-laundry", prompt: "inspect the washing" },
    { id: "bridge-sign", x: bridgeSign.x, y: bridgeSign.y, w: 1.5, d: 0.25, dialogue: "dry-bridge", prompt: "read the sign" },
    { id: "gate-sign", x: 26.75, y: 5.5, w: 1, d: 0.25, dialogue: "dry-gate", prompt: "read the notice" },
    { id: "west-sign", x: westSign.x, y: westSign.y, w: 1.5, d: 0.25, dialogue: "dry-west-sign", prompt: "read the sign" },
    { id: "pub", x: 14, y: 14, w: 4, d: 3, dialogue: "dry-pub", prompt: "knock at the pub" },
    { id: "roads", x: 17, y: 20.5, w: 1, d: 0.5, dialogue: "dry-roads", prompt: "read directions" },
    { id: "pipes", x: 32, y: 16, w: 1, d: 0.5, dialogue: "dry-pipes", prompt: "read the notice" }
  ],

  // Things to find (backpack items; collected once, remembered in the save). Scattered by the landmarks; the pack holds 10 slots.
  pickups: [
    { id: "find_pretzel", kind: "pub_pretzel", x: 18, y: 19.5 },        // by the road sign
    { id: "find_yeast", kind: "yeast_clump", x: 8.5, y: 15.5 },          // behind the west bush
    { id: "find_peat", kind: "spiced_peat", x: 22.5, y: 13.5 },
    { id: "find_stave", kind: "oak_stave", x: 4.5, y: 11.5 },            // under the lone west tree
    { id: "find_iron", kind: "iron_band", x: 31.5, y: 11.8 },            // at the big rock
    { id: "find_tap", kind: "brass_tap", x: 27.5, y: 7.5 },              // north bush
    { id: "find_sock", kind: "mismatched_sock", x: 25.5, y: 26.3 },      // by the south rock
    { id: "find_pebble", kind: "painted_pebble", x: 39.15, y: 27.45 },
    { id: "find_token", kind: "corkscrew_token", x: 43.5, y: 12.3 }      // under the lone east tree
  ],

  exits: []
};
