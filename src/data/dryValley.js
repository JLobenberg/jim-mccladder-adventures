// Act I draft. All coordinates are in tiles. Inspectable clues share their prop's feet.
import { playlists } from "./music.js";

export const actor = (id, name, character, x, y) => ({ id, dialogue: id, name, character, x, y, facing: "south" });
export const prop = (id, x, y, art) => ({ id, x, y, art });
const foe = (kind, x, y, id = kind) => ({ id, kind, x, y });
const line = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const clear = (flag, enemies) => ({ id: flag, whenDefeated: enemies.map(e => e.id), set: { [flag]: true } });
const melvin = (id, x, y) => actor(id, "Melvin", "melvin", x, y);

function area(id, musicPlaylist, entry, terrain, enemies, props, npcs, clues, flag) {
  const spawns = { west: { x: 3, y: 11 }, east: { x: 29, y: 11 }, south: { x: 16, y: 19 }, north: { x: 16, y: 3 } };
  const rows = line(22, y => line(32, x => terrain(x, y)).join(""));
  return {
    id, musicPlaylist, playerStart: spawns[entry], spawns,
    bounds: { minX: 0, minY: 0, maxX: 32, maxY: 22 },
    portalZones: {
      west: { x: 0.6, y: 11, w: 1.2, h: 4 }, east: { x: 31.4, y: 11, w: 1.2, h: 4 },
      north: { x: 16, y: 0.6, w: 4, h: 1.2 }, south: { x: 16, y: 21.4, w: 4, h: 1.2 }
    },
    terrain: { legend: { g: "grass", d: "dirt", p: "path", s: "stone" }, rows },
    enemies, npcs, props: [...props, ...clues.map(c => c.prop)],
    interactables: clues.map(({ id, prompt, prop: p }) => ({ id, prompt, dialogue: id, x: p.x, y: p.y, w: 1, d: 0.5 })),
    triggers: flag ? [clear(flag, enemies)] : [], gates: [], targets: [], obstacles: [], exits: []
  };
}
const clue = (id, prompt, prop) => ({ id, prompt, prop });
const road = (x, y) => x < 20 && Math.abs(y - 11) <= 1 ? "p" : "g";
const meadow = area("dry_meadow", playlists.valley, "south",
  (x,y) => (y<15 && Math.abs(x-16)<2) || (x<22 && Math.abs(y-11)<2) ? "p" :
    Math.hypot(x-16,y-17)<3.8 ? "d" : "g",
  [foe("chicken", 9, 11.25, "hen-1"), foe("chicken", 13, 12, "hen-2"), foe("chicken", 17, 11.25, "hen-3")],
  [prop("valley-oak", 9, 18.5), prop("valley-alder", 11, 20), prop("valley-oak", 22, 19),
    prop("valley-alder", 24, 17), prop("valley-oak", 26, 8), prop("valley-alder", 10, 5),
    prop("house-small-a", 6, 7), prop("bush-a", 8, 15), prop("rock-large-a", 22, 6),
    ...line(8, i => prop("fence-h-a", i < 4 ? 9+i : 16+i, 15))],
  [melvin("dry-guide", 19, 11.25)],
  [clue("dry-stool", "turn over the stool", prop("fallen-stool", 14, 17.5)),
    clue("dry-garden-road", "read the sign", prop("garden-waypost", 5, 9.75)),
    clue("dry-north-sign", "read the sign", prop("village-waypost", 18.75, 5))], "dry_hens");
meadow.exits.push({ id: "fall", x: 16, y: 11, w: 32, h: 22, dialogue: "dry-fall", when: { dry_fell: false } });

const garden = area("dry_garden", playlists.valley, "east",
  (x,y) => (y<=11 && Math.abs(x-16)<2) || (x>=16 && Math.abs(y-11)<2) ? "p" :
    x>5 && x<26 && [6,7,14,15,16].includes(y) ? "d" : "g",
  [], [prop("valley-alder", 5, 10), prop("rock-small-a", 24, 5, "toppled-cart"), prop("valley-oak", 10, 5), prop("valley-oak", 27, 18),
    ...[7,16].flatMap(y => [7,9,12,20,22,25].map(x => prop("bush-a",x,y))),
    ...line(7, i => prop("fence-h-a", 7+i, 18))], [],
  [clue("dry-meadow-road", "read the sign", prop("meadow-waypost", 27, 9.75)),
    clue("dry-garden", "read the garden plaque", prop("sign-a", 13, 10))]);

const farm = area("dry_farm", playlists.clearing, "west",
  (x, y) => x > 8 && x < 27 && y > 4 && y < 18 ? "d" : road(x, y),
  [foe("rooster", 19, 11), foe("chicken", 11, 9)],
  [prop("house-small-a", 7, 7), ...[6,17].flatMap(y => line(15, i => prop("fence-h-a", 10+i, y))),
    prop("bush-a", 8, 14), prop("rock-large-a", 28, 15)],
  [], [clue("dry-water", "sample the trough", prop("rock-large-a", 25, 11, "fermentation-vat"))], "dry_flock");

const graves = area("dry_graves", playlists.woods, "east",
  (x, y) => (y>=6 && Math.abs(x-16) < 2) || (x>=16 && Math.abs(y-11) < 2) ? "s" : "g",
  [foe("shambler", 14, 12, "sexton"), foe("shambler", 19, 9, "warden")],
  [prop("valley-alder", 5, 10), prop("valley-alder", 26, 16),
    ...[6,14].flatMap(y => [8,11,21,24].map(x => prop("rock-small-a", x, y, "celtic-pillar")))],
  [melvin("dry-memory", 13, 7)], [clue("dry-grave", "read the inscription", prop("rock-large-a", 16, 6, "half-built-stone-wall"))], "dry_rest");

const woods = area("dry_woods", playlists.woods, "south",
  (x, y) => (y >= 10 && Math.abs(x-16) <= 1) || (x >= 10 && Math.abs(y-11) <= 1) ? "d" : "g",
  [foe("brewhand", 18, 10, "hand-1"), foe("brewhand", 24, 12, "hand-2")],
  [...[4,8,14,18].flatMap(y => [4,8,12,20,24,28].map(x => prop("valley-alder", x, y))),
    prop("bush-a", 17, 16)],
  [], [clue("dry-cart", "recover brewing supplies", prop("rock-large-a", 12, 10, "toppled-cart")),
    clue("dry-sign", "check the tally marks", prop("sign-a", 27, 10))], "dry_workers");

const hollow = area("dry_hollow", playlists.brewery, "west",
  (x, y) => Math.hypot(x-18, y-11) < 9 ? "s" : road(x, y),
  [foe("guardian", 18, 11)], [prop("rock-large-a", 12, 6), prop("rock-large-a", 12, 16),
    ...[6,16].flatMap(y => [20,24,28].map(x => prop("valley-alder", x, y)))],
  [actor("dry-rescue", "Brewmaster", "wimblydumf", 27, 11)], [], "dry_guardian");
hollow.gates.push({ id: "roots", openWhen: "dry_guardian", x: 25, y: 11, w: 0.6, h: 9 });
export const dryRooms = [meadow, garden, farm, graves, woods, hollow];
