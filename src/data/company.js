import { addDetours } from "./world/detours.js";
import { prologue } from "./world/prologue.js";
import { rootCellar } from "./world/rootCellar.js";
import { rottenWoods } from "./world/woods.js";
import { link, join, battle } from "./world/sites.js";
// Separate IDs keep existing Dry Valley saves playable without reinterpreting their flags.
import { ROOMS } from "./rooms.js";
import { prop, actor } from "./dryValley.js";
import { frameValley } from "./valleyEdges.js";
import { playlists } from "./music.js";

export const START = "dry_arrival";
export const places = {
  dry_arrival: "Barstool Meadow",
  dry_crossing: "Bridge Road",
  dry_village: "Schnitzelfritz Village",
  dry_tap: "The Dry Tap",
  dry_office: "Village Office",
  dry_orchard: "Abandoned Garden",
  dry_fields: "Common Fields",
  dry_root_v2: "Root Cellar",
  dev_root_cellar_v2: "Root Cellar V2",
  dry_forest: "Rotten Woods"
};
export const cast = [
  { ...actor("melvin", "Melvin", "melvin", 19, 11.25), homeRoom: START, joinedWhen: "co_affliction" },
  { ...actor("pants", "Mr. Farty Pants", "mr-farty-pants", 38, 27), homeRoom: "dry_village", joinedWhen: "co_friends" }
];
function adapt(source, id) {
  const room = structuredClone(ROOMS[source]);
  return { ...room, id, cast, exits: [], triggers: [], npcs: [], interactables: [] };
}
const meadow = adapt("dry_meadow", START);
const village = adapt("schnitzelfritz_01", "dry_village");
const garden = adapt("dry_garden", "dry_orchard");
const farm = adapt("dry_farm", "dry_fields");
const road = adapt("dry_meadow", "dry_crossing");
const rooms = [meadow, road, village, garden, farm];
function encounter(room, enemies, flag) {
  room.enemies = enemies;
  room.triggers = [{ id: flag, whenDefeated: enemies.map((e) => e.id), set: { [flag]: true } }];
}
meadow.extraCast = [actor("bird", "Chicken", "chicken", 16, 12)];
meadow.props.push(
  prop("bush-woodland-a", 20, 11),
  prop("bush-woodland-b", 20.75, 10.5),
  prop("fern-b", 21.4, 11.2),
  prop("mushrooms-red-a", 19.7, 11.6),
  prop("fallen-log-a", 10.8, 16.6),
  prop("fern-a", 10, 17),
  prop("tree-birch-a", 24.7, 13.7),
  prop("bush-flowering-a", 22.1, 14.6),
  prop("fern-a", 20.85, 18.8),
  prop("mushrooms-gold-a", 9.6, 19),
  prop("stump-a", 11, 7.4),
  prop("fern-b", 11.6, 7.7)
);
// A guaranteed recipe on the north road, collected by walking over each
// ingredient. These use the same one-time pickup flags as the rest of the game.
meadow.pickups = [
  { id: "meadow_hops", kind: "hops", x: 16, y: 9 },
  { id: "meadow_water", kind: "water", x: 16, y: 8 },
  { id: "meadow_yeast", kind: "yeast_clump", x: 16, y: 5 },
  { id: "meadow_baking_water", kind: "water", x: 16, y: 6 }
];
meadow.encounterSight = 11;
encounter(meadow, [{ kind: "chicken", id: "poultry", x: 16, y: 12 }], "co_first");
meadow.interactables = ROOMS.dry_meadow.interactables;
link(meadow, "north", road, "south", "co_affliction", "Meet the fellow searching the bushes at the bend.");
link(meadow, "west", garden, "east", "co_affliction", "Meet Melvin at the bushes first.");
link(garden, "east", meadow, "west");
garden.interactables = ROOMS.dry_garden.interactables
  .filter((i) => i.id === "dry-meadow-road")
  .map((i) => ({ ...i, dialogue: "company-road" }));
frameValley(garden, { east: true, north: true });

road.terrain.rows = Array.from({ length: 22 }, (_, y) => {
  const center = 16 + Math.round(2 * Math.sin((y * Math.PI) / 10));
  return "g".repeat(center - 2) + "pppp" + "g".repeat(30 - center);
});
road.props = [prop("village-waypost", 20, 4), prop("barstool-waypost", 12.5, 18)];
const grove = ["tree-oak-a", "tree-woodland-a", "tree-birch-b", "tree-oak-b", "tree-woodland-b"];
for (let i = 0; i < 9; i++)
  for (const x of [5, 24]) {
    const root = x + ((i * 3) % 5);
    const side = x === 5 ? 1 : -1;
    road.props.push(
      prop(grove[(i + x) % grove.length], root, 3 + i * 2),
      prop(i % 3 === 0 ? "mushrooms-gold-a" : "fern-b", root + side * 0.85, 3.3 + i * 2)
    );
    if (i % 2) road.props.push(prop(i % 3 ? "rock-moss-small-b" : "rock-moss-large-b", root + side * 3, 3.7 + i * 2));
  }
frameValley(road, { west: true, north: true, south: true });
road.encounterSight = 13;
// The orchard spur is quiet during Melvin’s first crossing.
road.ordinary = {
  when: { co_walk: true, co_help: true, co_assist: true },
  members: [
    { id: "spur-hen", kind: "chicken", drops: ["water"] },
    { id: "spur-hen-2", kind: "chicken" }
  ],
  posts: [
    [[10, 11], [11, 14]],
    [[12, 11], [10, 13]]
  ]
};
encounter(
  road,
  [
    { kind: "chicken", id: "bridge-hen", x: 16, y: 8 },
    { kind: "chicken", id: "bridge-hen-2", x: 19, y: 6 }
  ],
  "co_help"
);
link(road, "south", meadow, "north");
link(road, "north", village, "south", "co_assist", "Stay with Melvin and clear the road.");
link(village, "south", road, "north");
link(village, "east", farm, "west", "co_business", "The mayor needs volunteers at the village office.");
link(farm, "west", village, "east");
frameValley(farm, { west: true });
farm.props = farm.props.filter((p) => p.art !== "fermentation-vat");
// Keep the two original IDs, HP and water drops for existing Adventure saves.
// The light birds take one wet Wooden Tankard hit. Both ends of the pen
// leave room above and below the flock for a dodge along the fence.
const pecker = (id,x,y,hp=1.5) => ({ id, kind:"chicken", x, y, hp, noDrops:true });
farm.encounterSight = 7;
farm.keepEncounter = true;
farm.clearMessage = "The pen falls quiet.";
battle(farm, "co_fields_clear", [
  { kind:"chicken", id:"hen", x:13, y:9 },
  { kind:"chicken", id:"pullet", x:18, y:12 },
  pecker("speckle",12,13), pecker("bantam",16,8.5)
], [
  pecker("redcomb",22,9), pecker("pepper",23,13),
  pecker("ginger",25,11,2), pecker("pip",26,14)
]);
// A returning player may have saved in the middle of either formation.
farm.reservePosts = farm.waves[0].enemies.map(({ x, y }) => [x, y]);
Object.assign(farm.waves[0], {
  warning:"A racket at the far end of the pen…",
  encounterSight:32,
  reservePosts:[[13,9],[12,13],[10,11],[10,14]]
});
// Reuse staged villagers as silent bystanders off the main paths.
village.npcs = [
  actor("porter", "Porter", "mr-doofy", 10, 15.5),
  actor("visitor", "Visitor", "swiggity-swoggity", 30, 16),
  actor("traveler", "Traveler", "stagblat-ongadonx", 22, 10)
].map((n) => ({ ...n, dialogue: null }));
village.props.push(
  prop("tree-willow-a", 18, 28),
  prop("tree-willow-b", 30, 28),
  prop("bush-flowering-a", 12.8, 7),
  prop("fern-b", 19, 27.6),
  prop("house-small-a", 15, 7),
  prop("office-board", 17.6, 8),
  prop("tap-board", 16.75, 14),
  prop("pie-table", 41, 27),
  prop("rock-small-a", 11, 7, "barrel-pair")
);
village.terrain.rows = village.terrain.rows.map((row, y) => {
  if (y < 7 || y > 18) return row;
  const cells = [...row];
  cells.fill("p", 18, 20);
  if (y === 8 || y === 9) cells.fill("p", 14, 24);
  return cells.join("");
});
village.interactables = ROOMS.schnitzelfritz_01.interactables
  .filter((i) => ["lane-sign", "laundry"].includes(i.id))
  .map((i) => ({ ...i }));
village.interactables.find((i) => i.id === "lane-sign").dialogue = "company-lane";
// The existing pie table is solid. Trade from its south edge.
village.interactables.push({ id:"village-market", x:41, y:27, w:2.8, d:.85,
  prompt:"trade at the village market", device:{ market:true } });
const forest = rottenWoods();
forest.cast = cast;
rooms.push(forest);
for (const room of rootCellar(forest)) {
  room.cast = cast;
  places[room.id] = room.name;
  rooms.push(room);
}
join(village, "north", forest, "south", "co_knocking", "The logging road opens after the trouble at the farms.");
for (const side of ["west"])
  village.exits.push({
    ...village.portalZones[side],
    id: side,
    blocked: true,
    lockedMessage: "The parish road is closed."
  });
function interior(id, x, y, inn) {
  const room = {
    id,
    cast,
    indoor: inn ? "tap" : "office",
    musicPlaylist: inn ? playlists.tavern : playlists.valley,
    bounds: { minX: 0, minY: 0, maxX: 24, maxY: 16 },
    playerStart: { x: 12, y: 12 },
    terrain: { rows: Array(16).fill("s".repeat(24)), legend: { s: "stone" } },
    barriers: [
      { x: 12, y: 1.5, w: 24, h: 4 },
      { x: 1, y: 8, w: 2, h: 16 },
      { x: 23, y: 8, w: 2, h: 16 },
      { x: 5, y: 15, w: 10, h: 2 },
      { x: 19, y: 15, w: 10, h: 2 },
      { x: 12, y: 6.5, w: inn ? 11 : 6, h: 1 }
    ],
    props: [
      prop("rock-small-a", 4, 5, "barrel-pair"),
      prop("rock-small-a", 20, 5, inn ? "barrel-pair" : "celtic-pillar")
    ],
    enemies: [],
    npcs: [
      inn
        ? actor("publican", "Publican", "wimblydumf", 12, 5.9)
        : actor("mayor", "Mayor McWuzzle", "mayor-mcwuzzle", 12, 5.9)
    ],
    gates: [],
    triggers: [],
    interactables: [],
    obstacles: [],
    targets: [],
    exits: [{ id: "door", x: 12, y: 15.45, w: 4, h: 1.1, to: { room: village.id, x, y: y + 1.25 } }]
  };
  room.npcs[0].dialogue = null;
  if (inn) for (const u of [5, 19]) room.barriers.push({ x: u, y: 10, w: 3, h: 1.5 });
  village.interactables.push({
    id,
    x,
    y,
    w: 3,
    d: 1,
    dialogue: id,
    prompt: inn ? "enter the tavern" : "enter the village office",
    door: { room: id, ...room.playerStart }
  });
  rooms.push(room);
}
interior("dry_tap", 14, 14, true);
interior("dry_office", 15, 7, false);
addDetours(meadow, garden, road, village);
// Apply woodland variants only to the new rooms. Custom scenery can
// override the base rock footprint in sim/props.js.
for (const r of prologue(meadow)) {
  rooms.push(r);
  places[r.id] = r.name;
}
const woodland = {
  "rock-small-a": "rock-moss-small-a",
  "rock-large-a": "rock-moss-large-a",
  "bush-a": "bush-woodland-a"
};
for (const room of rooms) for (const p of room.props) if (!p.art && woodland[p.id]) p.id = woodland[p.id];
export const companyRooms = Object.fromEntries(rooms.map((r) => [r.id, r]));
