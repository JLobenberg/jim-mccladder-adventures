// Test 6 only: a roomier Barstool Meadow and a long road to the village.
// Meadow grows east and south so every older trigger and save keeps its place.
// The road keeps today's Bridge Road as its southern end, moved down by SHIFT.
export const ROAD = { width: 32, height: 104 };
export const SHIFT = ROAD.height - 22;

const prop = (id, x, y, art) => ({ id, x, y, ...(art && { art }) });
const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 97;
const person = (id, name, character, x, y) => ({ id, name, character, x, y, facing: "south", dialogue: id });
const sign = (id, x, y, prompt, w = 1.2) => ({ id, gi: id, dialogue: id, prompt, x, y, w, d: .85 });
// A breakable crate and the gap it plugs.
function crate(room, id, x, y, message) {
  room.gates.push({ id, x, y, w: 1, h: 1, openWhen: id, art: "crate" });
  room.targets.push({ id, x, y, hp: 1, radius: .55, breakFlag: id, breakMessage: message });
}
const grid = (rows) => rows.map(r => [...r]);
function fill(cells, ch, x0, y0, x1, y1) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (cells[y]?.[x]) cells[y][x] = ch;
}

export function dressMeadow(source) {
  const room = structuredClone(source);
  room.bounds = { minX: 0, minY: 0, maxX: 48, maxY: 32 };
  const cells = grid(Array.from({ length: 32 }, (_, y) => (room.terrain.rows[y] ?? "").padEnd(48, "g")));
  fill(cells, "p", 22, 11, 40, 13);   // the lane on into the east glade
  fill(cells, "d", 36, 7, 43, 11);    // picnic oak
  fill(cells, "p", 39, 13, 41, 22);   // down to the saucers
  fill(cells, "d", 37, 20, 45, 24);
  fill(cells, "d", 15, 22, 20, 25);   // trodden ground below the arch
  room.terrain = { ...room.terrain, rows: cells.map(r => r.join("")) };
  room.barriers = [
    ...room.barriers.filter(b => !["north18", "south0", "west13", "east0"].includes(b.id)),
    { id: "north18", kind: "forest", x: 33, y: 0, w: 30, h: 3 },
    { id: "south0", kind: "forest", x: 24, y: 32, w: 48, h: 3 },
    { id: "west13", kind: "forest", x: 0, y: 22.5, w: 3, h: 19 },
    { id: "east0", kind: "forest", x: 48, y: 16, w: 3, h: 32 }
  ];
  room.edges = [
    { side: "north", start: 0, end: 14 }, { side: "north", start: 18, end: 48 },
    { side: "south", start: 0, end: 48 }, { side: "west", start: 0, end: 9 },
    { side: "west", start: 13, end: 32 }, { side: "east", start: 0, end: 32 }
  ];
  const props = [...room.props];
  // A tumbled field wall marks the old meadow's edge; the lane runs through the gap.
  for (const y of [3.5, 4.5, 6, 8, 9, 16.5, 18, 19, 21, 23]) props.push(prop(y % 1 ? "rock-small-a" : "bush-woodland-a", 31.5, y));
  // Old stones ring the sealed arch.
  props.push(prop("rock-moss-large-a", 22, 17.5), prop("rock-moss-large-b", 21.5, 21), prop("rock-moss-small-a", 13, 21),
    prop("rock-moss-small-b", 12, 24), prop("rock-moss-large-a", 22.5, 24),
    prop("mushrooms-gold-a", 21, 23), prop("mushrooms-red-a", 14, 23));
  // South garden.
  for (const [x, y] of [[6, 24], [9, 27], [27, 25], [29, 28], [4, 28]]) props.push(prop("bush-flowering-a", x, y), prop("fern-a", x + 1, y + .5));
  props.push(prop("fallen-log-a", 8, 23.5), prop("tree-willow-a", 26, 29), prop("tree-willow-b", 5, 26),
    prop("tree-oak-b", 14, 29), prop("tree-birch-a", 21, 29.5));
  // East glade: picnic oak, saucers, a half-mended wall and a nook.
  props.push(prop("tree-oak-a", 40, 7), prop("pie-table", 37, 9), prop("stump-a", 43, 10), prop("sign-a", 33.5, 9.5),
    prop("rock-small-a", 34.5, 15.5), prop("rock-small-a", 36, 16), prop("wall-stone-a", 37, 16),
    prop("rock-moss-large-a", 43, 20), prop("mushrooms-gold-a", 42, 21.5), prop("mushrooms-gold-a", 44, 21.5),
    prop("tree-woodland-a", 45, 5), prop("tree-woodland-b", 45, 15), prop("valley-alder", 35, 5),
    prop("tree-birch-b", 34, 27), prop("tree-oak-b", 45, 27.5), prop("bush-woodland-b", 46, 19));
  // Nook south of the glade, shut by one crate between two hedges.
  for (let x = 34.5; x < 47; x += 1) if (Math.floor(x) !== 40) props.push(prop("bush-woodland-a", x, 25));
  room.barriers.push({ id: "nook-west", kind: "forest", x: 37, y: 25, w: 6, h: 1 }, { id: "nook-east", kind: "forest", x: 44, y: 25, w: 6, h: 1 },
    { id: "nook-side", kind: "forest", x: 33.5, y: 28, w: 1, h: 7 });
  room.props = props;
  crate(room, "gi_meadow_crate", 40.5, 25, "Behind it, somebody’s picnic cupboard.");
  room.pickups = [...room.pickups,
    { id: "gi_meadow_hops", kind: "hops", x: 7, y: 25.5 }, { id: "gi_meadow_yeast", kind: "yeast_clump", x: 38, y: 28 },
    { id: "gi_meadow_water", kind: "water", x: 42, y: 28 }];
  room.npcs = [...room.npcs, person("gi_way_waller", "Waller", "mr-doofy", 35.5, 17)];
  room.interactables = [...room.interactables,
    sign("gi_way_stones", 22, 18.6, "Look at the standing stone", 1.6),
    sign("gi_way_picnic", 37, 9.9, "Look at the picnic table", 2),
    sign("gi_way_saucer", 43, 21.3, "Look at the saucers", 1.6)];
  return room;
}

// Walkable span of each row north of the old Bridge Road: [y, centre, half width].
const course = [[0, 16, 4], [10, 16, 4], [20, 16, 6], [30, 21, 5], [40, 21, 5], [50, 13, 5], [57, 11, 3], [62, 11, 4], [72, 11, 5], [82, 16, 6]];
export function courseAt(y) {
  const i = Math.max(1, course.findIndex(p => p[0] >= y));
  const [y0, c0, h0] = course[i - 1], [y1, c1, h1] = course[i];
  const t = (y - y0) / (y1 - y0);
  return { centre: c0 + (c1 - c0) * t, half: h0 + (h1 - h0) * t };
}
// Side pockets: hop yard, toll yard, the old lane (and its gap), farm yard.
const pockets = [[2, 66, 8, 75], [21, 36, 30, 45], [5, 29, 12, 37], [12, 32, 17, 34], [4, 12, 12, 24]];

export function dressRoad(source) {
  const room = structuredClone(source);
  const { width, height } = ROAD;
  const down = o => ({ ...o, y: o.y + SHIFT });
  room.bounds = { minX: 0, minY: 0, maxX: width, maxY: height };
  const cells = grid([...Array(SHIFT).fill("g".repeat(width)), ...room.terrain.rows]);
  const open = Array.from({ length: SHIFT }, (_, y) => {
    const { centre, half } = courseAt(y + .5), row = Array(width).fill(false);
    row.fill(true, Math.max(2, Math.round(centre - half)), Math.min(width - 2, Math.round(centre + half)));
    return row;
  });
  for (const [x0, y0, x1, y1] of pockets) {
    for (let y = y0; y < y1; y++) open[y].fill(true, x0, x1);
    fill(cells, "d", x0 + 1, y0 + 1, x1, y1 - 1);
  }
  for (let y = 0; y < SHIFT; y++) {
    const x = Math.round(courseAt(y + .5).centre);
    fill(cells, "p", x - 2, y, x + 1, y + 1);
  }
  room.terrain = { ...room.terrain, rows: cells.map(r => r.join("")) };

  room.props = room.props.map(down);
  room.interactables = room.interactables.map(down);
  room.enemies = room.enemies.map(down);
  room.gates = room.gates.map(down);
  room.targets = room.targets.map(down);
  room.cues = room.cues.map(down);
  room.ruts = room.ruts.map(([x, y]) => [x, y + SHIFT]);
  if (room.pickups) room.pickups = room.pickups.map(down);
  if (room.ordinary) room.ordinary = { ...room.ordinary, posts: room.ordinary.posts.map(set => set.map(([x, y]) => [x, y + SHIFT])) };

  // Hedge-and-wood walls either side, merged into as few rectangles as possible.
  const walls = [], active = new Map();
  for (let y = 0; y <= SHIFT; y++) {
    const spans = new Set();
    for (let x = 0; y < SHIFT && x < width;) {
      if (open[y][x]) { x++; continue; }
      const start = x; while (x < width && !open[y][x]) x++;
      spans.add(start + ":" + x);
    }
    for (const [key, y0] of active) if (!spans.has(key)) {
      const [a, b] = key.split(":").map(Number);
      walls.push({ id: "way" + walls.length, kind: "forest", x: (a + b) / 2, y: (y0 + y) / 2, w: b - a, h: y - y0 });
      active.delete(key);
    }
    for (const key of spans) if (!active.has(key)) active.set(key, y);
  }
  room.barriers = [
    ...room.barriers.filter(b => !["north0", "north18"].includes(b.id)).map(down),
    ...walls,
    { id: "north0", kind: "forest", x: 7, y: 0, w: 14, h: 3 }, { id: "north18", kind: "forest", x: 25, y: 0, w: 14, h: 3 },
    // The stream: only the bridge crosses it.
    { id: "stream-west", kind: "water", x: 4.5, y: 59, w: 9, h: 4 }, { id: "stream-east", kind: "water", x: 22.5, y: 59, w: 19, h: 4 }
  ];
  room.bridge = { x: 11, y: 57, width: 4, depth: 4 };
  room.edges = [
    { side: "north", start: 0, end: 14 }, { side: "north", start: 18, end: width },
    { side: "south", start: 0, end: 14 }, { side: "south", start: 18, end: width },
    { side: "west", start: 0, end: SHIFT + 9 }, { side: "west", start: SHIFT + 13, end: height },
    { side: "east", start: 0, end: height }
  ];

  const trees = ["tree-oak-a", "tree-woodland-a", "tree-birch-b", "tree-oak-b", "tree-woodland-b", "valley-alder"];
  const low = ["bush-woodland-a", "fern-a", "bush-woodland-b", "fern-b", "bush-flowering-a"];
  const wet = y => y >= 56 && y < 63;
  const shut = (x, y) => x >= 0 && x < width && y >= 0 && y < SHIFT && !open[y][x];
  // Low growth draws the edge of the walk; tall trees sit back from it.
  const beside = (x, y) => open[y]?.[x - 1] || open[y]?.[x + 1] || open[y - 1]?.[x] || open[y + 1]?.[x];
  for (let y = 0; y < SHIFT; y++) for (let x = 0; x < width; x++)
    if (!wet(y) && shut(x, y) && beside(x, y)) room.props.push(prop(low[hash(x, y) % low.length], x + .5, y + .7));
  for (let y = 2; y < SHIFT; y += 2) for (let x = 2 + (y % 4) / 2; x < width - 2; x += 3)
    if (!wet(y) && !wet(y + 1) && [-1, 0, 1].every(d => shut(x + d, y))) room.props.push(prop(trees[hash(x, y) % trees.length], x + .5, y + .8));

  // Hop yard: rows of poles.
  for (const y of [68, 72]) for (let x = 2.5; x < 6; x += 1) room.props.push(prop("fence-h-a", x, y));
  // The old toll road.
  room.props.push(prop("rock-large-a", 24.5, 47.5), prop("sign-a", 25, 34), prop("fallen-log-a", 28.5, 37.5));
  // The forgotten lane.
  room.props.push(prop("rock-large-a", 7, 31), prop("mushrooms-gold-a", 6, 32), prop("mushrooms-gold-a", 8.5, 32),
    prop("rock-moss-large-a", 6, 35.5), prop("stump-a", 10, 36));
  // Farm yard, then stone walls and boards as the village comes into sight.
  room.props.push(prop("house-small-a", 7, 16), prop("trouser-line", 6, 20.5), prop("pie-table", 9.5, 22));
  for (let x = 4.5; x < 8; x += 1) room.props.push(prop("fence-h-a", x, 23.5));
  for (const x of [8.5, 9.5, 10.5, 21.5, 22.5, 23.5]) room.props.push(prop("wall-stone-a", x, 7));
  room.props.push(prop("tap-board", 18.5, 12), prop("village-waypost", 18.5, 25), prop("sign-a", 14.5, 66));

  crate(room, "gi_road_crate_a", 14.5, 32.5, "An old lane, behind the freight.");
  crate(room, "gi_road_crate_b", 14.5, 33.5, "An old lane, behind the freight.");
  room.pickups = [...(room.pickups ?? []),
    { id: "gi_road_hops_a", kind: "hops", x: 4, y: 70 }, { id: "gi_road_hops_b", kind: "hops", x: 3, y: 73.5 },
    { id: "gi_road_yeast", kind: "yeast_clump", x: 28, y: 42 }, { id: "gi_road_water", kind: "water", x: 5, y: 13.5 }];
  room.enemies.push({ kind: "chicken", id: "gi_toll_hen_a", x: 27, y: 40, hp: 4, sight: 4 },
    { kind: "chicken", id: "gi_toll_hen_b", x: 28, y: 43, hp: 4, sight: 4 });
  room.npcs = [...room.npcs, person("gi_way_picker", "Hop Picker", "swiggity-swoggity", 7, 70.5),
    person("gi_way_drayman", "Old Drayman", "stagblat-ongadonx", 10, 21)];
  room.interactables.push(sign("gi_way_hops", 14.5, 66.8, "Read the hop board"),
    sign("gi_way_toll", 25, 34.8, "Read the toll post"),
    sign("gi_way_lane", 7, 31.8, "Look at the old marker", 1.6));

  room.playerStart = { x: 16, y: height - 3 };
  room.spawns = { ...room.spawns, south: { x: 16, y: height - 3 }, west: { x: 3, y: SHIFT + 11 }, north: { x: 16, y: 3 } };
  room.portalZones = { ...room.portalZones, south: { x: 16, y: height - .6, w: 4, h: 1.2 }, west: { x: .6, y: SHIFT + 11, w: 1.2, h: 4 } };
  delete room.portalZones.east;
  room.exits = room.exits.map(e => e.id === "south" ? { ...e, y: height - .6 } : e.id === "west" ? down(e) : e);
  return room;
}

// Saves written on the short Bridge Road keep their place on the long one.
export function migrateRoad(save) {
  if (!save || save.story?.flags?.gi_road2) return;
  if (save.room === "dry_crossing" && save.player && save.player.y <= 22) save.player.y += SHIFT;
  for (const k of save.ground ?? []) if (k.room === "dry_crossing" && k.y <= 22) k.y += SHIFT;
}

// Optional one-box remarks. Two hide a few coins, once each.
export function wayScenes(add, g) {
  const say = (who, text) => [who, text];
  const one = (id, who, text) => add(id, [say(who, text)]);
  const cache = (id, flag, first, after) => g(flag) ? one(id, "", after) :
    add(id, [say("", first)], { [flag]: true, schnitzel_coin: { add: 3 } });
  one("gi_way_waller", "Waller", "One stone a day. Any faster and it thinks you’re in a hurry.");
  one("gi_way_picker", "Hop Picker", "These go up to the Dry Tap. Mind the hens at the old toll.");
  // Melvin joins before the north road opens; old starts without him retain the bark.
  if(g("co_manifest")||!g("co_affliction"))one("gi_way_drayman","Old Drayman","Carted beer up this road thirty years. It was all uphill, both ways.");
  else if(!g("gi_way_drayman_met"))add("gi_way_drayman",[
    say("Old Drayman","Carted beer up this road thirty years. It was all uphill, both ways."),
    say("Jim","And who carts it now?"),
    say("Old Drayman","The company. Empties, mostly. You’ll have crossed the ruts by the old cart."),
    say("Jim","I nearly lost a boot in one. That’s a fierce weight of nothing."),
    say("Old Drayman","We’d a checker, in my day. Two knocks on every full one. Waved the empties by. We all did."),
    say("","Melvin has just knocked twice on the pie table. He looks at his hand."),
    say("Melvin","What became of him?"),
    say("Old Drayman","Stopped coming. I supposed he’d found something better."),
    say("Melvin","…I do hope so.")
  ],{gi_way_drayman_met:true});
  else if(g("gi_people")&&g("co_friends")&&!g("gi_ride")&&!g("gi_way_drayman_told"))add("gi_way_drayman",[
    say("Melvin","That checker. Did he ever look inside an empty?"),
    say("Old Drayman","Never. None of us did. Grand fella, though. Never took a drink. Tea. Black."),
    say("","Melvin straightens what’s left of his collar."),
    say("Mr. Farty Pants","I’d have given that man a pie."),
    say("Melvin","He’d have enjoyed that.")
  ],{gi_way_drayman_told:true});
  else one("gi_way_drayman","Old Drayman","Two knocks. You’d set your watch by him.");
  one("gi_way_stones", "", "Old stones, facing the arch. Somebody wanted to see who came out.");
  one("gi_way_picnic", "Melvin", "Laid for four. Nobody’s sat down in a while.");
  one("gi_way_hops", "", "HOPS FOR THE VILLAGE. Over the bridge, past the toll, keep the barrels upright.");
  one("gi_way_toll", "", "TOLL: ONE PENNY A CASK. Below, newer paint: EMPTIES FREE.");
  cache("gi_way_saucer", "gi_way_saucer_found", "A saucer of stout for the Irish. Under it, three coins and no note.", "A saucer of stout, left out for the Irish.");
  cache("gi_way_lane", "gi_way_lane_found", "THE OLD ROAD. Three coins wedged behind the marker.", "THE OLD ROAD. The rest has weathered off.");
}
