// Claude Dungeon. Five puzzle rooms built on one rule: a barrel rolls until something
// stops it (src/sim/casks.js). Each room asks a new question of the same rule.
// The wings hand back no keys. Each raises a stone in the Long Cellar, which can't be
// solved until both stand. test/claudeDungeon.test.js proves every room can be
// solved, that the Long Cellar needs both stones, and that nobody can be stranded.
//
// Room plans, one character per tile:
//   # wall   o stone   . floor   ~ channel   b barrel   R bell   H return hoist
//   a c  plates        A C  their shutters   P Q  stones raised by the wings
//   @ D  doorways (they stop barrels, never Jim)   s start   ! far side
import { freightFloor } from "./freightFloor.js";

export const PLANS = {
  bay: { x: 44, y: 63, rows: [
    "#######CCC#######",
    "#R..............#",
    "#...............#",
    "#..b..........co#",
    "#...............#",
    "#...............#",
    "#.......s.......#",
    "#...............#",
    "#################"] },
  soak: { x: 17, y: 35, mirror: true, rows: [
    "########DDD#",
    "#R.....~..!#",
    "D......~..!#",
    "@......~..!#",
    "D.b..o.~..!#",
    "#.o....~..!#",
    "############"] },
  deep: { x: 17, y: 22, rows: [
    "###################",
    "#R.o...b~..o~....!#",
    "D.......~o..~....!#",
    "@.......~...~....!#",
    "D...b.o.~.o.~....!#",
    "#....b..~.o.~....!#",
    "#....o..~...~....!#",
    "###############DDD#"] },
  doors: { x: 76, y: 35, rows: [
    "##########DDD##",
    "#R.......#...!#",
    "D........A...!#",
    "@...b...oA...!#",
    "D.o......A...!#",
    "#a.o.b...#...!#",
    "#........#.o.!#",
    "###############"] },
  shot: { x: 70, y: 23, mirror: true, rows: [
    "#######CCC!####",
    "#R........#..H#",
    "#.b..o.b..A...#",
    "D.a.......A.c.#",
    "@.....o...A...#",
    "D.o...o...#...#",
    "###############"] },
  long: { x: 44, y: 34, rows: [
    "#######DDD#######",
    "#...P.....ao..oR#",
    "#........o......#",
    "D...............D",
    "D...............D",
    "D...bQc.........D",
    "#....b..o.......#",
    "#...............#",
    "#######D@D#######"] }
};

// Every tile of a plan in floor coordinates.
export function tiles(id) {
  const { x, y, mirror, rows } = PLANS[id], w = rows[0].length;
  return rows.flatMap((row, j) => [...row].map((c, i) => ({ c, x: x + (mirror ? w - 1 - i : i), y: y + j, edge: !i || !j || i === w - 1 || j === rows.length - 1 })));
}
const find = (id, chars) => tiles(id).filter(t => chars.includes(t.c));
const inside = id => { const { x, y, rows } = PLANS[id]; return [x + 1, y + 1, x + rows[0].length - 1, y + rows.length - 1]; };
const mid = t => [t.x + .5, t.y + .5];
// The shot plan's "!" only marks the way out for the solver. Its tile is wall.
const solid = t => t.c === "#" || (t.c === "!" && t.edge);
const thresholds = id => [id, id, ...tiles(id).filter(t => t.edge && !solid(t)).map(t => [t.x, t.y, t.x + 1, t.y + 1])];

const { r, plan, finish, fixture, device, gate, group, posts } = freightFloor(1, "Claude Dungeon", 105, 74, 52.5, 69.5, [
  ["bay", "Loading Bay", ...inside("bay")], ["alley", "Skittle Alley", 47, 44, 57, 60],
  ["long", "The Long Cellar", ...inside("long")],
  ["soak", "The Soak", ...inside("soak")], ["deep", "The Deep End", ...inside("deep")],
  ["doors", "The Held Door", ...inside("doors")], ["shot", "The Long Shot", ...inside("shot")],
  ["store", "Stave Store", 69, 12, 84, 20],
  ["arena", "Last Orders", 40, 11, 64, 29], ["cask", "The Last Cask", 44, 2, 60, 8],
  ["secret_snug", "The Snug", 37, 55, 45, 62]
], [
  ...Object.keys(PLANS).map(thresholds),
  ["bay", "alley", [51, 60, 54, 63]], ["bay", "secret_snug", [47, 61, 48, 64], [44, 61, 48, 62]],
  ["alley", "long", [51, 43, 54, 44]],
  ["long", "soak", [29, 37, 44, 40]],
  ["soak", "deep", [18, 31, 21, 35], [12, 31, 21, 34], [12, 24, 15, 34], [12, 24, 17, 27]],
  ["deep", "long", [32, 30, 35, 38]],
  ["long", "doors", [61, 37, 76, 40]],
  ["doors", "shot", [86, 26, 89, 35], [85, 26, 89, 29]],
  ["shot", "store", [75, 20, 78, 23]],
  ["store", "long", [66, 15, 69, 38], [66, 15, 70, 18]],
  ["long", "arena", [50, 29, 54, 34]], ["arena", "cask", [50, 8, 54, 11]]
]);

Object.assign(r, { id: "claude_dungeon", dungeon: { id: "claude_dungeon", style: "cellar", completion: "cd_done" } });
Object.assign(plan, {
  title: "Claude Dungeon", survey: "cd_survey", compactLabels: true,
  finishes: { bay: 1, long: 3, soak: 0, deep: 0, doors: 1, shot: 1, arena: 3, cask: 3, alley: 1, store: 1 }
});

const zone = (id, extra = {}) => ({ id, homes: find(id, "b").map(t => [t.x, t.y]), ...extra });
const plate = (id, c, flag) => { const [t] = find(id, c); return { flag, x: t.x, y: t.y, gate: flag }; };
const pins = [[52.5, 49.6], [52.05, 48.7], [52.95, 48.7], [51.6, 47.8], [52.5, 47.8], [53.4, 47.8]];
const row = (x, y, n) => Array.from({ length: n }, (_, i) => [x + i, y]);
r.casks = {
  zones: [
    zone("bay"), { id: "alley", homes: [[52, 56]], wake: "cd_bowled", tally: pins },
    zone("soak", { keep: "seen_deep" }), zone("deep", { keep: "cd_post_p" }),
    zone("doors"), zone("shot"), zone("long"),
    { id: "arena", homes: [[46, 24], [57, 24], [46, 15], [57, 15]], refill: true }
  ],
  plates: [
    plate("bay", "c", "cd_bay_plate"), plate("doors", "a", "cd_doors_plate"),
    plate("shot", "a", "cd_shot_plate"), plate("shot", "c", "cd_shot_end"),
    plate("long", "a", "cd_long_north"), plate("long", "c", "cd_long_west")
  ],
  channels: ["soak", "deep"].flatMap(id => find(id, "~").map(t => [t.x, t.y])),
  lips: [...Object.keys(PLANS).flatMap(id => find(id, "@D").map(t => [t.x, t.y])),
    ...row(51, 60, 3), ...row(50, 29, 4), ...row(50, 10, 4)],
  posts: [{ ...pick("long", "P"), flag: "cd_post_p" }, { ...pick("long", "Q"), flag: "cd_post_q" }],
  cracks: [{ gate: "cd_crack", flag: "cd_crack", message: "The wall gives way. There’s a room back there!" }],
  stones: Object.keys(PLANS).flatMap(id => find(id, "o").map(t => [t.x, t.y])),
  // Brass lines set in the floor join each plate to the shutter it works.
  links: []
};
function pick(id, c) { const [t] = find(id, c); return { x: t.x, y: t.y }; }
for (const [x, y] of r.casks.stones) r.barriers.push({ kind: "stone", x: x + .5, y: y + .5, w: 1, h: 1 });

function shutter(id, room, c, openWhen, plateFlag) {
  const cells = find(room, c), xs = cells.map(t => t.x), ys = cells.map(t => t.y);
  const w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1;
  const x = Math.min(...xs) + w / 2, y = Math.min(...ys) + h / 2;
  gate(id, x, y, w, h, openWhen);
  const p = r.casks.plates.find(o => o.flag === plateFlag);
  const [px, py] = [p.x + .5, p.y + .5];
  // Leave the plate sideways for a door in a side wall, and upright for one overhead.
  const foot = w > h ? y + 1 : y;
  r.casks.links.push({ flag: plateFlag, points: w > h ? [[px, py], [px, foot], [x, foot], [x, y + .5]] : [[px, py], [px, foot], [x, foot]] });
}
shutter("cd_bay", "bay", "C", "cd_bay_open", "cd_bay_plate");
shutter("cd_doors", "doors", "A", "cd_doors_plate", "cd_doors_plate");
shutter("cd_shot", "shot", "A", "cd_shot_plate", "cd_shot_plate");
shutter("cd_shot_out", "shot", "C", "cd_shot_open", "cd_shot_end");
// Both Long Cellar plates run to the great door.
r.casks.links.push({ flag: "cd_long_north", points: [[54.5, 35.5], [52.8, 35.5], [52.8, 34]] },
  { flag: "cd_long_west", points: [[50.5, 39.5], [50.5, 35.5], [52.2, 35.5], [52.2, 34]] });
gate("cd_soak_back", 33.5, 33.5, 3, 1, "cd_post_p");
gate("cd_shot_back", 67.5, 33.5, 3, 1, "cd_post_q");
gate("cd_crack", 47.5, 63, 1, 2, "cd_crack", "rolled");
gate("cd_long", 52, 31.5, 4, 1, "cd_long_open", "bars", "seal");
gate("cd_last", 52, 9.5, 4, 1, "cd_boss", "bars", "boss");
r.rules.push(
  { flag: "cd_bay_open", when: { cd_bay_plate: true }, message: "The plate sinks. The north shutter locks open." },
  { flag: "cd_shot_open", when: { cd_shot_end: true }, message: "What a shot. The way north locks open." },
  { flag: "cd_long_open", when: { cd_long_north: true, cd_long_west: true }, message: "Both plates down. The great door is open." }
);

// Bells and chalk. The first reading nudges, the last one all but tells.
function bell(id, chars = "R") {
  const [t] = find(id, chars), [x, y] = mid(t);
  device("cd_bell_" + id, x, y, "handbell", "ring the barrels home", { flag: null, control: "recall", zone: id });
  fitTile();
}
// Standard fittings overhang their tile. Beside a puzzle that would steal standing room.
function fitTile() { Object.assign(r.barriers.at(-1), { w: 1, h: 1 }); }
function chalk(id, x, y, ...lines) {
  device("cd_chalk_" + id, x, y, "note", "read the cooper’s chalk", { flag: null, control: "chalk", zone: id, lines });
}
for (const id of Object.keys(PLANS)) bell(id);
{
  const [t] = find("shot", "H"), [x, y] = mid(t);
  device("cd_hoist", x, y, "lift", "ride the hoist back round", { flag: null, control: "recall", zone: "shot", to: [86.5, 27.5] });
  fitTile();
}
device("cd_bell_alley", 48.5, 57.5, "handbell", "ring the barrel home", { flag: null, control: "recall", zone: "alley" });

chalk("bay", 49.5, 69.5,
  "‘They don’t stop when you’d like. They stop when something stops them.’",
  "‘Mind the wall behind the third barrel. I bricked it up on a Friday.’");
chalk("alley", 55.5, 57.5, "‘Six hens asleep on the lane. I’m not a cruel man. I am a bored one.’");
chalk("soak", 31.5, 36.5,
  "‘Lost a good barrel in the channel. Walked home over it.’",
  "‘It can’t go straight in. The stone’s in the road. Come at it from the row below.’",
  "‘East side of it first and send it west. Then south, then west again.’");
chalk("deep", 14.4, 30.5,
  "‘Beer crosses water. I don’t.’",
  "‘Three barrels, two channels. Two go down in the first so the third can be steered.’",
  "‘Last one: over the crossing, down to the bottom corner, then blast it from this bank.’");
chalk("doors", 73.5, 36.5,
  "‘The door’s only as open as the plate is heavy. I’m heavy. I’m also on the wrong side of it.’",
  "‘No stone beside the plate? Bring your own. One barrel stops another.’",
  "‘One in the bottom corner on the plate’s side. The next one down lands on top of it.’");
chalk("shot", 88.4, 30.5,
  "‘I hold the door, and nobody’s left to push. Unless I needn’t be near it.’",
  "‘Stand on the plate. Line one up with the far plate. Let fly.’",
  "‘The first one rolls past. Leave it there. The second needs something to stop against.’");
chalk("long", 49.5, 45.5,
  "‘Two plates, two barrels, and nowhere to stop them. Forty years I’ve looked at this floor.’",
  "‘There’s a stone below each wing that wants raising. West and east. Either first.’",
  "‘With both stones up: the west barrel goes the long way round, north first.’");

device("cd_post_p", 33.5, 24.5, "lever", "haul the west lever", { message: "Stone grinds on stone. Something has risen in the Long Cellar." });
device("cd_post_q", 76.5, 14.5, "lever", "haul the east lever", { message: "Stone grinds on stone. Something has risen in the Long Cellar." });
device("cd_survey", 54.5, 45.5, "desk", "take the cooper’s plan", { message: "Cellar plan added to the Journal." });

device("cd_snug", 40.5, 57.5, "chest", "open the cooper’s private stock", { bundle: ["pub_pretzel", "pub_pretzel", "fresh_foam_refill"], coins: 12 });
device("cd_snug_note", 43.5, 57.5, "note", "read the ledger", { flag: null, message: "‘If you’re reading this you hit it the wrong way first. So did I. Best mistake I made.’" });
device("cd_store", 81.5, 14.5, "chest", "search the stave store", { bundle: ["oak_stave", "iron_band", "pub_pretzel"], coins: 5 });
posts("barrel", [71, 13], [72, 13], [71, 18], [82, 18]);
r.pickups.push({ id: "cd_pretzel", kind: "pub_pretzel", x: 52, y: 33 });

group("alley", ...pins.map(([x, y]) => ["swarmer", x, y, { requires: "cd_bowled", sight: 9 }]));
group("arena", ["guardian", 52, 16, { id: "cd_cellarman", hp: 30, sight: 15 }]);
posts("pillar", [43, 20], [61, 20]);
r.bossReward = { id: "cd_cellarman", flag: "cd_boss", name: "Cellarman", message: "The Cellarman’s down. Last orders, and it’s your round." };
plan.checkpoint = { flag: "cd_ready", x: 52, y: 30.3, rect: [50, 29, 54, 33], requires: "cd_long_open" };
chalk("arena", 48.5, 27.5, "‘Tankards only annoy him. He never could stand up to a barrel.’");

device("cd_done", 52.5, 4.5, "chest", "tap the last cask", { bundle: ["brass_tap", "cellar_apron"], coins: 25 });
device("cd_label", 47.5, 4.5, "note", "read the label", { flag: null, message: "‘Best before: I got tired of rolling it about.’" });
posts("barrel", [56, 3], [57, 3], [58, 3], [57, 5]);

r.hint = "Smack a barrel, shove it, or hit it with a Beer Blast. It rolls until something stops it.";
r.hints = [
  ["cd_boss", "The Last Cask is open, north of the arena."],
  ["cd_long_open", "The great door is open. The Cellarman is waiting. Bring barrels."],
  ["cd_ready_both", "Both stones are up. Hold both plates in the Long Cellar at once."],
  ["cd_post_p", "One stone is up in the Long Cellar. The other lever is past the east door."],
  ["cd_post_q", "One stone is up in the Long Cellar. The other lever is past the west door."],
  ["seen_long", "The Long Cellar has two plates and too few stones. Try the west and east wings, in either order."]
];
r.rules.push({ flag: "cd_ready_both", when: { cd_post_p: true, cd_post_q: true }, message: "Both stones stand. The Long Cellar can be solved." });
r.completeHint = "Claude Dungeon complete. Explore freely, or restart from the pause menu.";
r.cues = [
  { id: "cd_smack", x: 52.5, y: 69, w: 14, h: 6, when: { cd_bay_open: false }, keys: "Smack a barrel with Z, or shove it with E. It rolls until something stops it.", pad: "Smack a barrel with X, or shove it with A. It rolls until something stops it." },
  { id: "cd_bell", x: 47, y: 65.5, w: 4, h: 3, when: { cd_bay_open: false }, keys: "Made a mess? A bell brings that room’s barrels home.", pad: "Made a mess? A bell brings that room’s barrels home." },
  { id: "cd_blast", x: 14, y: 25.5, w: 5, h: 5, when: { cd_post_p: false }, keys: "Beer Blast (X) shoves a barrel from a distance.", pad: "Beer Blast (RB) shoves a barrel from a distance." }
];

finish(...Object.keys(PLANS).flatMap(id => tiles(id).filter(t => solid(t) && !t.edge).map(t => [t.x, t.y, t.x + 1, t.y + 1])));

// Torches hang on the walls. A puzzle tile should never look occupied when it isn't.
r.lights = [[49.5, 64], [56.5, 64], [49.5, 44], [56, 44], [46.5, 35], [57.5, 35], [22.5, 36], [42.5, 37],
  [23, 23], [28.5, 23], [32.5, 23], [15.5, 24], [79.5, 36], [83.5, 36], [63.5, 37], [80.5, 24], [73.5, 24], [86, 26],
  [72, 12], [79.5, 12], [44, 11], [48, 11], [56, 11], [60, 11], [47, 2], [55, 2], [39, 55], [42.5, 55]];

export const claudeDungeon = {
  id: "claude-dungeon", label: "Claude Dungeon", start: r.id, rooms: [r],
  initial: { mug_tier: 3 }, kit: { pub_pretzel: 3, water: 2, hops: 2 }
};
