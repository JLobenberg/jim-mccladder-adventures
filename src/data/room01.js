import { playlists } from "./music.js";
// Starter clearing (v2: terrain map + props). Plain data, no logic.
// World units: 1 unit = 1 tile = 16 px. Axes: +x east, +y south. Map is 40 x 30 tiles.
//
// terrain.rows: one string per tile row, north to south; the character at column x of
//   row y is the tile at world (x..x+1, y..y+1). Legend maps characters to terrain names.
//   Edges between grass and dirt/stone/path are drawn automatically (autotile).
// props: { id, x, y } where (x, y) is the prop's ANCHOR = middle of the south edge of
//   its footprint. Collision comes from the prop's manifest footprint, not from the art.
//   Prop ids live in assets/props/manifest.json and assets/buildings/manifest.json.
// A straight row of bushes (one per tile) from x0 to x1 at south-edge y, for hedges.
const hedge = (x0, x1, y) => Array.from({ length: Math.round(x1 - x0) + 1 }, (_, i) => ({ id: "bush-a", x: x0 + i, y }));

export default {
  id: "clearing_01",
  bounds: { minX: 0, minY: 0, maxX: 40, maxY: 30 },
  playerStart: { x: 20, y: 15 },
  // Named arrival points (the world graph says which one a portal lands on) and where each doorway sits on the room's edge.
  spawns: { spawn_signpost: { x: 22, y: 14.5 }, from_woods_north: { x: 22, y: 3.8 } },
  portalZones: {
    north: { id: "north-road", x: 22, y: 1, w: 4, h: 1.8 },
    east: { x: 39.4, y: 15, w: 1.2, h: 8 },
    west: { x: 0.6, y: 15, w: 1.2, h: 8 }
  },
  musicPlaylist: playlists.clearing,

  // Training dummy: a solid target the tankard swing can hit (hp 3). Placeholder until enemies exist.
  targets: [{ id: "training-dummy", x: 23.5, y: 15, radius: 0.4, hp: 3 }],

  // Enemies (kinds and stats: src/sim/enemies.js). They notice Jim within 7 units.
  enemies: [
    { id: "grunt-1", kind: "grunt", x: 29, y: 21 },
    { id: "grunt-2", kind: "grunt", x: 12, y: 21 }
  ],

  terrain: {
    legend: { g: "grass", d: "dirt", s: "stone", p: "path" },
    rows: [
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggggdddggggggggggggggggg",
      "ggggggggggggggggggsssddggggggggggggggggg",
      "gggggggggggggggggsssssgggggggggggggggggg",
      "ggggggggggggggggsssssssggggggggggggggggg",
      "ggggggggggggggggsssssssppppppppppppggggg",
      "ggggggggggggggggsssssssppppppppppppggggg",
      "gggggggggggggggggsssssgggggggggggppggggg",
      "ggggggggggggggggggsssggggggggggggggggggg",
      "gggggggggggggggggggggggggggggggggggggggg",
      "gggggggggggddggggggggggggggggggggggggggg",
      "gggggggggddddddggggggggggggggggggggggggg",
      "gggggggggddddddggggggggggggggggggggggggg",
      "gggggggggddddddggggggggggggggggggggggggg",
      "gggggggggddddddggggggggggggggggggggggggg",
      "gggggggggggddggggggggggggggggggggggggggg",
      "gggggggggggggggggggggggggggggggggggggggg",
      "gggggggggggggggggggggggggggggggggggggggg",
      "gggggggggggggggggggggggggggggggggggggggg",
      "gggggggggggggggggggggggggggggggggggggggg",
      "gggggggggggggggggggggggggggggggggggggggg"
    ]
  },

  props: [
    { id: "wall-stone-a", x: 6.5, y: 6 },
    { id: "wall-stone-a", x: 7.5, y: 6 },
    { id: "wall-stone-a", x: 8.5, y: 6 },
    { id: "wall-stone-a", x: 9.5, y: 6 },
    { id: "wall-stone-a", x: 10.5, y: 6 },
    { id: "wall-stone-a", x: 11.5, y: 6 },
    { id: "wall-stone-a", x: 12.5, y: 6 },
    { id: "wall-stone-a", x: 13.5, y: 6 },
    { id: "wall-stone-a", x: 14.5, y: 6 },
    { id: "wall-stone-a", x: 15.5, y: 6 },
    { id: "wall-stone-a", x: 16.5, y: 6 },
    { id: "wall-stone-a", x: 17.5, y: 6 },
    { id: "wall-stone-a", x: 18.5, y: 6 },
    { id: "wall-stone-a", art: "half-built-stone-wall", x: 19.5, y: 6 },
    { id: "wall-stone-a", x: 24.5, y: 6 },
    { id: "wall-stone-a", x: 25.5, y: 6 },
    { id: "wall-stone-a", x: 26.5, y: 6 },
    { id: "wall-stone-a", x: 27.5, y: 6 },
    { id: "wall-stone-a", x: 28.5, y: 6 },
    { id: "wall-stone-a", x: 29.5, y: 6 },
    { id: "wall-stone-a", x: 30.5, y: 6 },
    { id: "wall-stone-a", x: 31.5, y: 6 },
    { id: "wall-stone-a", x: 6.5, y: 7 },
    { id: "wall-stone-a", x: 6.5, y: 8 },
    { id: "wall-stone-a", x: 6.5, y: 9 },
    { id: "wall-stone-a", x: 6.5, y: 10 },
    { id: "wall-stone-a", x: 6.5, y: 11 },
    { id: "tree-small-a", x: 14, y: 11.25 },
    { id: "tree-small-a", x: 16, y: 21.25 },
    { id: "tree-small-a", x: 27, y: 9.25 },
    { id: "tree-small-a", x: 10, y: 13.25 },
    { id: "tree-large-a", x: 8, y: 17.5 },
    { id: "tree-large-a", x: 30, y: 19.5 },
    { id: "tree-large-a", x: 37, y: 25.5 },
    { id: "bush-a", x: 31.5, y: 13.5 },
    { id: "bush-a", x: 31.5, y: 14.5 },
    { id: "rock-large-a", x: 26.5, y: 18.5 },
    { id: "rock-small-a", x: 11.5, y: 25.5 },
    { id: "rock-small-a", x: 33.5, y: 25.5 },
    { id: "rock-small-a", x: 5.5, y: 22.5 },
    { id: "sign-a", x: 22.5, y: 13 },
    { id: "fence-h-a", x: 25.5, y: 23 },
    { id: "fence-h-a", x: 26.5, y: 23 },
    { id: "fence-h-a", x: 27.5, y: 23 },
    { id: "fence-h-a", x: 28.5, y: 23 },
    { id: "fence-h-a", x: 29.5, y: 23 },
    { id: "fence-h-a", x: 25.5, y: 26 },
    { id: "fence-h-a", x: 26.5, y: 26 },
    { id: "fence-h-a", x: 27.5, y: 26 },
    { id: "fence-h-a", x: 28.5, y: 26 },
    { id: "fence-h-a", x: 29.5, y: 26 },
    { id: "fence-v-a", x: 25, y: 24 },
    { id: "fence-v-a", x: 30, y: 24 },
    { id: "fence-v-a", x: 25, y: 25 },
    { id: "fence-v-a", art: "jammed-fence-latch", x: 30, y: 25 },
    { id: "house-small-a", x: 34, y: 14 },
    // The overgrown hedgerow across the north end; the only way through is the road barricade (see gates).
    ...hedge(0.5, 19.5, 2.5),
    ...hedge(24.5, 39.5, 2.5)
  ],

  // The barricade across the north road (centre + size). Closed until the story flag
  // "exit_unlocked" is set (src/main.js syncs it). It fills the gap between the hedge ends.
  // Forgotten pints: each tops the mug up by 3 once, ever (the flag got_<id> remembers).
  pickups: [{ id: "pint_clearing_1", kind: "forgotten_pint", x: 5.5, y: 26.5 }],

  gates: [{ id: "north-barricade", x: 22, y: 2.25, w: 4, h: 0.5, openWhen: "exit_unlocked" }],

  // Inspect points (press E facing one). (x, y) = middle of the SOUTH edge, size w x d, like props.
  // `dialogue` is a conversation id (assets/dialogue/dialogue.json); `name` is the speaker shown on
  // the nameplate for plain lines (leave out for narration); `prompt` is the "E: ..." label.
  // Most sit exactly on a solid prop, so Jim can touch it; the two trails are open ground.
  interactables: [
    { id: "signpost", x: 22.5, y: 13.2, w: 1, d: 0.6, name: "Signpost", dialogue: "signpost", prompt: "read the sign" },
    { id: "cottage", x: 34, y: 14, w: 4, d: 3, name: "Cottage", dialogue: "cottage-door", prompt: "knock" },
    { id: "wall-gap", x: 19.5, y: 6, w: 1, d: 1, dialogue: "wall-gap", prompt: "inspect the wall" },
    { id: "rock-cluster", x: 26.5, y: 18.5, w: 1.75, d: 1, dialogue: "rock-cluster", prompt: "search the rocks" },
    { id: "bush-cluster", x: 31.5, y: 14.5, w: 1, d: 1, dialogue: "bush-cluster", prompt: "search the bushes" },
    { id: "pen-fence", x: 30, y: 25, w: 0.6, d: 1, dialogue: "pen-fence", prompt: "check the fence" },
    { id: "trail-east", x: 27.5, y: 15.6, w: 2, d: 1.2, dialogue: "trail-east", prompt: "check the stone path" },
    { id: "trail-north", x: 22, y: 5.6, w: 3, d: 1, dialogue: "trail-north", prompt: "check the road north" },
    { id: "tree-hollow", x: 28.1, y: 9, w: 0.8, d: 0.6, dialogue: "tree-trinket", prompt: "peek behind the tree" },
    { id: "barricade", x: 22, y: 3.2, w: 4, d: 0.8, name: "Barricade", dialogue: "exit-gate", prompt: "inspect the barricade" }
  ],

  // Walk-in zones (centre + size). Stepping into one starts its conversation and/or moves Jim:
  //   dialogue  conversation id, played first       when  story condition that must hold (see story.js)
  //   to        { room, x, y }: go to another room (after the dialogue, if any)
  exits: [ // the doorways to other regions are generated from the world graph (portalZones below, src/data/world/valley_graph.js)
    { id: "wake-up", x: 20, y: 15, w: 40, h: 30, dialogue: "wake-up", when: { woke_up: false } }, // the opening, once
  ],

  // NPCs: standing characters. (x, y) = feet = middle of the south edge of the footprint
  // (same anchor rule as props). `character` is a sheet id from assets/sprites/manifest.json;
  // `dialogue` is a conversation id from assets/dialogue/dialogue.json (press E facing them).
  npcs: [
    { id: "melvin", name: "Melvin", character: "melvin", x: 18, y: 9, facing: "east", dialogue: "melvin-greeting" },
    { id: "mr-farty-pants", name: "Mr. Farty Pants", character: "mr-farty-pants", x: 37, y: 15.2, facing: "west", dialogue: "mr-farty-pants-greeting" }
  ],

  // Extra raw collision boxes (centre + size) that have no art. Normally empty.
  obstacles: []
};
