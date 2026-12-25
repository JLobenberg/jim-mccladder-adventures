// Claude Town 1: Kilderkin. A harbour village stacked on three terraces.
//
// One line runs up the middle: jetty, grand stair, the Great Cask, the pub, the
// round tower. Every shop is within a few seconds of that line, and nearly every
// place has a second way out. The village is built from the story flags each time
// Jim arrives, so evening, finished repairs and fair day are simply different
// villages on the same ground.
//
//   k_eve    evening (benches, and later the bell, pass the time)
//   k_bridge, k_mill, k_light, k_bell    the four jobs on the pub slate
//   k_fair   all four done and the bell rung
//
// ROADS lists the ways out. They are shut here. Give one a `to` and it opens.
import { counters } from "../../sim/market.js";
import { mended, JOBS } from "../../sim/village.js";
import { playlists } from "../music.js";
import { furnishedRoom, recessedWindow } from "../test5/cottages.js";
import { freightFloor } from "./freightFloor.js";

export const SQUARE = "kilderkin", ARRIVED = "k_arrived";
export const W = 66, H = 67;
const ARRIVAL = [{ speaker: "Jim", text: "Would you look at that. They ran out of flat and just kept going." }];
export const ROADS = [
  { id: "hill_road", name: "Hill Road", x: 23.5, y: .7, w: 5, h: 1.4, post: [27.5, 4], text: "HILL ROAD. Bogs, then more bogs, then a view of the bogs." },
  { id: "bog_road", name: "Bog Road", x: .7, y: 30, w: 1.4, h: 5, post: [3, 33.4], text: "BOG ROAD. Bring a second pair of boots. Bring them on your hands." },
  { id: "quarry_road", name: "Quarry Road", x: 65.3, y: 30, w: 1.4, h: 5, post: [62.6, 33.4], text: "QUARRY ROAD. Shut till the quarrymen come back. They went to look for the quarry." }
];

// ---- The ground ----------------------------------------------------------
// g grass  p path  s cobbles  m market stone  q quay flags  r wet rock
// W wall face  S stairs  w stream  f waterfall  o stepping stones
// B bridge  x broken bridge  k quay front  h harbour  j jetty
const TALL = 3;
const upper = x => x < 10 ? 13 : x < 20 ? 14 : x < 48 ? 15 : x < 56 ? 14 : 13;
const lower = x => x < 8 ? 35 : x < 18 ? 36 : x < 47 ? 37 : x < 57 ? 36 : 35;
export const SOLID = new Set("Wwfxkh");
export function ground(flags = {}) {
  const rows = Array.from({ length: H }, () => Array(W).fill("g"));
  const fill = (l, t, r, b, c) => { for (let y = t; y < b; y++) for (let x = l; x < r; x++) rows[y][x] = c; };
  // Lanes follow a line of points, so nothing in the village is quite straight.
  const lane = (c, width, ...points) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], u = points[i][0] - a, v = points[i][1] - b;
      const t = Math.max(0, Math.min(1, ((x + .5 - a) * u + (y + .5 - b) * v) / (u * u + v * v)));
      if (Math.hypot(x + .5 - a - t * u, y + .5 - b - t * v) < width) rows[y][x] = c;
    }
  };
  // The Crown
  lane("p", 1.7, [23.5, 0], [24, 6], [28, 12.6], [36, 12.8], [44, 11.6], [52, 11.5], [55.5, 9]);
  lane("p", 1.4, [13, 13.5], [16, 11.4], [28, 12.4]); lane("p", 1.4, [54, 13], [54, 10]);
  fill(29, 12, 36, 15, "s");
  // Back lane, then Middle Street and the square
  lane("p", 1.4, [3.5, 27], [3.5, 20], [9, 19.2], [42, 19.4]); lane("s", 1.5, [24, 19], [24, 28]);
  lane("p", 1.5, [54, 17], [48.6, 20], [48.6, 28]); lane("p", 1.5, [58, 28], [58, 35]);
  lane("s", 2.6, [0, 30], [14, 29.6], [33, 29.4], [48, 29.4], [66, 30]);
  fill(5, 27, 43, 29, "s"); fill(48, 27, 62, 29, "s");
  for (let y = 29; y < 37; y++) { const r = 11.5 - Math.abs(y - 33) * .8; fill(Math.round(33 - r), y, Math.round(33 + r), y + 1, "m"); }
  lane("p", 1.3, [10, 31], [10, 36]);
  // The Quay
  fill(2, 47, 64, 55, "q"); lane("q", 1.6, [10, 39], [10, 48]); lane("q", 1.6, [58, 38], [58, 48]); fill(30, 40, 37, 48, "q"); lane("q", 1.5, [27, 41], [30, 47]);
  lane("q", 1.3, [36, 44], [43, 41]);
  // Two retaining walls, stepping forward in the middle of the hill
  for (let x = 0; x < W; x++) for (const at of [upper, lower]) for (let i = 0; i < TALL; i++) rows[at(x) + i][x] = "W";
  const stair = (l, r, at) => { for (let x = l; x < r; x++) for (let i = 0; i < TALL; i++) rows[at(l) + i][x] = "S"; };
  stair(12, 15, upper); stair(52, 55, upper); stair(31, 35, lower); stair(9, 12, lower); stair(57, 60, lower);
  // Spring, stream and two falls
  for (let y = 4; y < 10; y++) for (let x = 41; x < 50; x++) if (((x + .5 - 45.5) / 4.2) ** 2 + ((y + .5 - 7) / 2.9) ** 2 < 1) rows[y][x] = "w";
  fill(44, 9, 47, 55, "w");
  for (const at of [upper, lower]) for (let x = 44; x < 47; x++) for (let i = 0; i < TALL; i++) rows[at(44) + i][x] = "f";
  fill(43, 40, 48, 42, "w"); fill(42, 40, 46, 41, "r"); // a pool, and a ledge that goes in behind the water
  fill(44, 11, 47, 13, "o"); fill(44, 28, 47, 32, flags.k_bridge ? "B" : "x"); fill(44, 50, 47, 53, "B");
  // Harbour
  fill(0, 55, W, 56, "k"); fill(0, 56, W, H, "h"); fill(44, 55, 47, 56, "w"); fill(31, 55, 35, 65, "j");
  return rows.map(r => r.join(""));
}

// ---- People --------------------------------------------------------------
const ART = "./assets/kilderkin/", jack = text => ({ speaker: "Jim", text });
const names = { k_bridge: "the street bridge", k_mill: "the mill", k_light: "the harbour light", k_bell: "the bell" };
const advice = {
  k_bridge: "The bridge wants one good oak stave. Tadhg sells them in Fittings, and I’ve heard there’s one lying spare under this very floor.",
  k_mill: "The millwheel’s stopped. Something’s stuck in the sluice, down in the Undercroft. The way down is behind me, past the barrels.",
  k_light: "The harbour light needs fire. The beacon up on the Crown never goes out, but a taper won’t burn long. Know your stairs before you run.",
  k_bell: "The bell has no tongue. Sorcha minds the tower. Ask her who took it, and don’t laugh."
};
export function slate(flags) {
  const left = JOBS.filter(job => !flags[job]);
  return left.length ? left.map(job => names[job]).join(", ") : "nothing";
}

export function goal(room, story) {
  const f = key => !!story.get(key), left = JOBS.filter(job => !f(job));
  const base = { test: true, title: room.id === SQUARE ? "Kilderkin" : "Kilderkin · " + room.name };
  if (f("k_fair")) return { ...base, text: "The whole village is out by the Great Cask.", task: "Stay as long as you like. Benches and the bell still pass the time." };
  if (!left.length) return { ...base, text: "All four jobs are done.", task: "Ring the bell in the round tower and see who comes." };
  if (!f("k_met")) return { ...base, text: "A harbour village that’s seen better weather.", task: "Up the grand stair to the pub. Dympna keeps the slate." };
  return { ...base, text: "Still on the slate: " + left.map(job => names[job]).join(", ") + ".", task: advice[left[0]].replace("this very floor", "the pub").replace("behind me, ", "in the pub, ") };
}

export function buildTown(characters) { return Object.defineProperty({}, "characters", { value: characters }); }
export function restoreTownLayout() {}

// Raise the village as these flags leave it.
export function dressTown(world, flags = {}) {
  const f = { ...flags }, eve = !!f.k_eve, fair = !!f.k_fair && eve, done = mended(f), lit = eve ? "-lit" : "";
  const characters = world.characters ?? {}, rows = ground(f);
  const town = world[SQUARE] = {
    id: SQUARE, name: fair ? "Fair Night" : eve ? "Evening" : "Kilderkin", quiet: true, mechanisms: true, bounds: { minX: 0, minY: 0, maxX: W, maxY: H }, playerStart: { x: 33, y: 62 },
    musicPlaylist: fair ? playlists.tavern : eve ? playlists.kilderkinEve : playlists.kilderkin,
    hill: { rows, eve, fair, mill: !!f.k_mill, glows: [], smoke: [], knots: [[33, 14], [33, 28.6], [33, 42.4], [33, 51.4]] },
    terrain: { legend: { g: "grass", p: "path", s: "stone", m: "stone", q: "stone", r: "stone", W: "stone", S: "stone", w: "stone", f: "stone", o: "stone", B: "path", x: "stone", k: "stone", h: "stone", j: "path" }, rows },
    enemies: [], props: [], obstacles: [], barriers: [], standing: [], signs: [], gates: [], triggers: [], targets: [], npcs: [], interactables: [], conversations: {}, exits: [], rules: []
  };
  // Walls and water: one box per run of solid cells.
  rows.forEach((row, y) => { for (const m of row.matchAll(/[WwfxkhM]+/g)) town.barriers.push({ kind: "channel", x: m.index + m[0].length / 2, y: y + .5, w: m[0].length, h: 1 }); });
  for (const [x, w, y, h] of [[30.8, .4, 60, 10], [35.2, .4, 60, 10], [33, 4.8, 65.2, .4]]) town.barriers.push({ x, y, w, h });

  const { hill } = town;
  function put(file, x, y, size, solid, extra = {}) {
    town.standing.push({ id: "kilderkin/" + file, url: ART + file + ".png", x, y, size, ...extra });
    if (solid) town.barriers.push({ x: x + (solid[2] || 0), y: y - solid[1] / 2, w: solid[0], h: solid[1] });
  }
  const loose = (path, x, y, size, solid) => { town.standing.push({ id: path, url: "./assets/" + path + ".png", x, y, size }); if (solid) town.barriers.push({ x, y: y - solid[1] / 2, w: solid[0], h: solid[1] }); };
  const glow = (x, y, r = 3.2) => hill.glows.push([x, y, r]);
  function talk(room, id, lines) { room.conversations[id] = Array.isArray(lines) ? { lines: lines.map(l => typeof l === "string" ? { text: l } : l) } : { variants: lines.variants.map(v => ({ ...v, lines: v.lines.map(l => typeof l === "string" ? { text: l } : l) })) }; }
  function person(room, id, name, sheet, x, y, facing, lines) {
    const character = "villager-" + sheet;
    characters[character] = ["elder-woman", "market-woman", "tradesman"].includes(sheet) ? "./assets/cottages/" + character + ".png" : ART + character + ".png";
    room.npcs.push({ id: "k_" + id, name, character, x, y, facing, dialogue: "k_" + id });
    talk(room, "k_" + id, lines);
  }
  function read(room, id, name, x, y, lines, prompt = "read it", w = 1.2, d = .7) { room.interactables.push({ id: "k_" + id, name, x, y, w, d, prompt, dialogue: "k_" + id }); talk(room, "k_" + id, lines); }
  const use = (room, id, x, y, prompt, device, w = 1.4, d = .8) => room.interactables.push({ id: "k_" + id, x, y, w, d, prompt, device });
  const shop = (room, key, x, y, w = 3, d = 1) => room.interactables.push({ id: "k_trade_" + key + x, x, y, w, d, prompt: "trade · " + counters[key].name, device: { market: key } });

  // ---- Buildings -----------------------------------------------------------
  // A terrace front is four tiles wide with its door one tile off centre.
  function front(kind, x, y, door) {
    put(kind + lit, x, y, [64, 112], [4, 5]);
    if (eve) glow(x - door * .7, y - 1, 2.6); hill.smoke.push([x + (door < 0 ? -1.3 : 1.3), y - 6.6]);
    return x + door;
  }
  const doors = [];
  function enter(id, name, x, y, sign = true) {
    town.interactables.push({ id, x, y: y + .45, w: 1.5, d: .7, door: { room: id, x: 12, y: 12.5 }, dialogue: id, prompt: "enter " + name });
    if (sign) town.signs.push({ x, y: y - 2.2, name }); doors.push({ id, name, x, y });
  }
  const knock = (id, x, y, lines) => read(town, id, "A closed door", x, y + .45, lines, "knock", 1.4, .7);

  knock("knock_sage", front("terrace-sage", 8, 27, 1), 27, eve ? ["A fiddle case leans in the hall. Nobody’s home. You can hear why, from across the street."] :
    ["Somebody inside plays the same eight notes. Stops. Swears. Plays them again."]);
  enter("k_provisions", "Provisions", front("terrace-teal", 12, 27, 1), 27);
  knock("knock_cream", front("terrace-cream", 16, 27, 1), 27, ["‘We’re out,’ says a voice.", jack("I can hear you."), "‘You can hear us being out.’"]);
  enter("k_fittings", "Fittings", front("terrace-navy", 20, 27, -1), 27);
  put("pub" + lit, 33, 27, [128, 128], [8, 5.5]); hill.smoke.push([29.8, 19.4], [36.1, 19.4]); if (eve) { glow(29.5, 26, 3.6); glow(36.5, 26, 3.6); glow(33, 27, 3); }
  enter("k_pub", "The Eighteen Gallons", 33, 27);
  enter("k_bakery", "Bakehouse", front("terrace-ochre", 40.3, 27, -1), 27);
  put("forge" + lit, 52, 27, [96, 96], [6, 4]); glow(50.4, 26, 3); hill.smoke.push([54.6, 21]);
  knock("knock_rose", front("terrace-rose", 59.4, 27, -1), 27, ["A child’s voice: ‘Mam says she’s not in, and to ask is it about the bridge.’"]);
  put("boathouse" + lit, 15.6, 47, [112, 104], [7, 4]); if (eve) glow(21, 46, 2.6);
  loose("art-staging/environmental-batch-5/buildings/cottage-thatch-a", 24.2, 47, [64, 80], [3.8, 3]); if (eve) glow(24.2, 46.5, 2.6);
  enter("k_office", "Harbour Office", 24.2, 47);
  put("mill" + lit, 51.4, 48, [96, 128], [5.8, 5]); hill.smoke.push([54, 40.2]); if (eve) glow(51.4, 47, 3);
  enter("k_millhouse", "The Mill", 51.4, 48);
  loose("art-staging/environmental-batch-5/buildings/cottage-thatch-a", 61.4, 47, [64, 80], [3.8, 3]); if (eve) glow(61.4, 46.5, 2.6);
  knock("knock_quay", 61.4, 47, ["A card on the door: GONE FISHING. Under it, another: BACK SOON. Under that: THEY WERE NOT BITING."]);
  put("round-tower" + lit, 33, 12.6, [56, 176], [3, 2.4]);
  loose("art-staging/environmental-batch-5/buildings/cottage-thatch-a", 17, 10, [64, 80], [3.8, 3]); if (eve) glow(17, 9.4, 2.6);
  enter("k_cottage", "Sorcha’s Cottage", 17, 10);

  // ---- Middle of everything --------------------------------------------------
  put("great-cask", 33, 34.6, [80, 80], [4.4, 1.6]); if (eve) glow(33, 33.6, 3);
  read(town, "cask", "The Great Cask", 33, 34.9, { variants: [
    { when: { k_first: true }, lines: ["Cut in the stone: KILDERKIN. EIGHTEEN GALLONS.", jack("And it ran dry right here. Four hours, start to finish. That’s not a founding, that’s an afternoon.")] },
    { lines: ["Cut in the stone: KILDERKIN. EIGHTEEN GALLONS.", "Under it, worn nearly smooth: BUILT WHERE IT—", jack("Built where it what? That’s a terrible place to run out of stone.")] }] }, "read the stone", 4.6, .8);
  const stallGoods = [["provisions", 25.6, "trade-town/props/trade-market-stall-green", 64, 3.75], ...(f.k_mill ? [["bakery", 40.4, "trade-town/props/trade-market-stall-rust-stocked", 48, 2.8]] : [])];
  if (!eve || fair) for (const [key, x, file, w, solid] of stallGoods) { loose(file, x, 34, [w, 48], [solid, .9]); shop(town, key, x, 34, solid, .9); }
  if (fair) { loose("trade-town/props/trade-market-stall-green", 17.2, 34, [64, 48], [3.75, .9]); shop(town, "fittings", 17.2, 34, 3.75, .9); }
  loose("cottages/cottage-sacks-basket", 22.6, 34, [32, 24], [1.7, .8]);
  for (const [x, y] of [[29.6, 32.6], [37, 32.4]]) put("pint-table", x, y, [32, 28], [1.5, .7]);

  const wait = (n, x, y) => { put("bench", x, y, [32, 20], [1.9, .6]); use(town, "bench_" + n, x, y, eve ? "sit until morning" : "sit until evening", { to: { room: SQUARE, x, y: y + 1, set: { k_rang: false, k_eve: !eve } } }, 1.9, .7); };
  wait("square", 38.4, 35.6); wait("crown", 38.6, 11.2); wait("quay", 38.6, 49);

  // Lamps only where a corner needs one.
  for (const [x, y] of [[6, 32.4], [22.4, 28], [27.4, 32], [42.4, 32.2], [48.2, 32.4], [61.6, 32.4], [29.6, 40.6], [36.4, 40.6], [8, 49], [30, 53.6], [36, 53.6], [48.4, 53.8], [56.4, 49], [29.4, 12.4], [36.6, 12.4], [11, 12.8], [51.4, 12.8], [22, 20.8], [35.6, 60]])
    { put("lamp" + lit, x, y, [16, 48], [.5, .4]); if (eve) glow(x, y - 1.4, 4); }
  for (const [x, y] of [[14.6, 27.8], [18.4, 27.8], [27.9, 27.8], [30.8, 27.8], [35.2, 27.8], [41.8, 27.8], [57, 27.8]]) put("flower-tub", x, y, [16, 16], [.9, .5]);
  for (const r of ROADS) {
    put("fingerpost", ...r.post, [24, 40], [.8, .5]); read(town, r.id, r.name, ...r.post, [r.text], "read the fingerpost"); town.signs.push({ x: r.post[0], y: r.post[1] - 1, name: r.name });
    if (r.to) town.exits.push({ id: r.id, x: r.x, y: r.y, w: r.w, h: r.h, to: r.to });
    else { const along = r.w > r.h; loose(along ? "old-wayroad/props/wayroad-toll-barrier-closed" : "trade-town/props/trade-crate-stack", along ? r.x : r.x + (r.x < 9 ? .9 : -.9), along ? 2.2 : 29.4, along ? [80, 80] : [32, 32]); if (!along) loose("trade-town/props/trade-cargo-crate", r.x + (r.x < 9 ? .9 : -.9), 31.4, [24, 24]); town.barriers.push({ x: r.x, y: r.y, w: r.w + (along ? 0 : 1.2), h: r.h + (along ? 1 : 0) }); }
  }

  // ---- The Crown ---------------------------------------------------------------
  for (const [x, y] of [[53, 7.4], [55.6, 5.4], [59, 5.6], [61.2, 8], [60, 10.8]]) { town.props.push({ id: "rock-small-a", x, y, pulse: true }); }
  put("beacon-lit", 57.2, 8.8, [24, 40], [1, .7]); glow(57.2, 7, 5);
  use(town, "beacon", 57.2, 8.8, "light a taper", { town: "taper" });
  read(town, "stones", "Standing stones", 53, 7.6, ["Five stones and a fire. Nobody knows who put them here.", "Somebody has chalked a score on the nearest one: STONES 5, WEATHER 0."], "look at the stones");
  const bell = f.k_bell ? { ring: true, to: { room: SQUARE, x: 33, y: 14, set: done === 4 && !f.k_fair ? { k_rang: true, k_fair: true, k_eve: true } : { k_rang: true, k_eve: !eve } } } : { town: "bell" };
  use(town, "tower", 33, 13.1, f.k_bell ? done === 4 && !f.k_fair ? "ring them all out" : eve ? "ring for morning" : "ring for evening" : "try the bell rope", bell, 1.6, .8);
  town.signs.push({ x: 33, y: 10.4, name: "Round Tower" });

  // ---- The Quay ------------------------------------------------------------------
  put("ferry", 39.4, 64, [80, 72], null); put("mooring", 35.4, 62.4, [16, 20]); put("mooring", 30.7, 58.4, [16, 20]);
  put("quay-light", 33, 65, [24, 64], null, { flag: "k_light", alternate: ART + "quay-light-lit.png" }); if (f.k_light) glow(33, 62.4, 7);
  use(town, "light", 33, 64.7, "see to the harbour light", { town: "light" }, 2, 1);
  put("net-rack", 6, 50.4, [48, 32], [2.8, .5]); put("currach", 5.2, 53.8, [56, 28], [3, .9]); put("currach", 26.4, 53.9, [56, 28], [3, .9]);
  for (const [x, y] of [[12.6, 48], [28, 49], [40.6, 47.6], [59, 53.6]]) put("pots", x, y, [24, 20], [1.4, .7]);
  if (!eve || f.k_light) { loose("trade-town/props/trade-market-stall-green", 17.6, 50.6, [64, 48], [3.75, .9]); put("pots", 20.4, 50.7, [24, 20], [1.4, .7]); loose("cottages/cottage-sacks-basket", 14.8, 50.6, [32, 24], [1.7, .8]); shop(town, "provisions", 17.6, 50.6, 3.75, .9); }
  for (const [x, y] of [[23.4, 53.4], [24.4, 53.9], [50.6, 53.6], [54.6, 48.9]]) loose("art-staging/environmental-batch-5/props/brewery-barrel-a", x, y, [24, 32], [1.25, .7]);
  loose("trade-town/props/trade-cargo-crate", 55.8, 53.4, [24, 24], [1.3, .8]); loose("art-staging/valley-batches-1-2/props/toppled-cart", 59.4, 50.6, [48, 32], [2.6, .9]);
  loose("trade-town/props/trade-crate-stack", 42, 53.8, [32, 32], [1.75, .9]); loose("trade-town/props/trade-cask-cradle", 38.4, 45.2, [32, 24], [1.8, .8]);
  // The arch into the hill opens from the inside first.
  loose("art-staging/environmental-batch-5/props/cellar-door-arched-a", 27, 40.1, [48, 64], [3, .4]);
  town.signs.push({ x: 27, y: 38.2, name: "Undercroft" });
  if (f.k_arch) use(town, "arch", 27, 40.4, "go into the Undercroft", { to: { room: "k_undercroft", x: 15, y: 33 } }, 1.6, .8);
  else read(town, "arch", "Undercroft door", 27, 40.4, ["Bolted. The bolt’s on the other side, being smug about it."], "try the door", 1.6, .8);
  use(town, "falls", 44.6, 40.2, "duck behind the water", { to: { room: "k_undercroft", x: 44, y: 30.6 } }, 1.4, .6);

  // ---- Trees and hedges, thickest where the map ends -----------------------------
  const tree = (id, ...at) => at.forEach(([x, y]) => town.props.push({ id, x, y }));
  tree("tree-oak-a", [3, 5], [8, 3.4], [5, 10.4], [30, 4], [40, 3.6], [51, 3.4], [63.6, 4.6], [64, 11.6], [21, 4], [11, 7.6], [62.6, 20], [50.6, 34.8], [55.2, 35], [6, 35], [13.4, 35.2], [2.4, 44.6], [40.4, 45.8], [64, 44.4]);
  tree("tree-birch-a", [14, 4.4], [36.6, 6.4], [59.6, 3.4], [10, 11.6], [64, 24.6], [2, 23.4], [19.4, 35.6], [57, 43.6], [56.2, 41.8]);
  tree("tree-willow-a", [40.6, 10], [51, 8.6], [42.4, 22.4]);
  tree("bush-flowering-a", [22.4, 9.4], [12.6, 10.4], [20.8, 10.6], [39.4, 7], [49.8, 10.4], [8, 34.6], [15.4, 35.4], [24, 36.2], [42, 36], [49, 24.6], [56.4, 26], [62.6, 26.6], [4.4, 46.4], [28.6, 46.4], [55.6, 46.6], [64.4, 48]);
  tree("fern-a", [42.8, 13.6], [47.8, 13.4], [43.4, 21], [47.6, 23.4], [43.3, 34], [47.7, 35], [48.6, 41.4], [42.4, 43.6], [47.5, 45]);

  talk(town, "k_arrival", ARRIVAL);
  // ---- Where everybody is ----------------------------------------------------------
  if (!fair) {
    person(town, "ferryman", "Dónal · Ferryman", "ferryman", 34.2, 59.4, "west", { variants: [
      { when: { k_light: true }, lines: ["Now that’s a light. I can see every rock I ever hit.", "Say the word when you’ve somewhere to be, and I’ll tell you why I can’t take you."] },
      { when: { k_met: true }, lines: ["I don’t cross in the dark, and since the storm it’s all dark. That lantern’s out of flame.", "There’s fire on the hill. You’d want to be quick, carrying it."] },
      { lines: ["That’ll be two coins.", jack("What if I can’t pay?"), "Then I take you back. That’s three.", "Go on up. The stair, the cask, the red door. Tell Dympna I sent you. She’ll charge you for it."] }] });
    person(town, "sorcha", "Sorcha · Bellkeeper", "bellkeeper", 30.4, 14, "south", { variants: [
      { when: { k_bell: true }, lines: ["Four hundred years old, and she sounds like she’s just remembered something."] },
      { when: { k_tongue: true }, lines: ["You got it off him? What did he take for it?", jack("An umbrella."), "He’ll be unbearable. Hang it, child. The rope’s by the door."] },
      { lines: ["The bell lost her tongue in the storm. It’s been very restful.", "Doug has it. The duck, in the back lane. He collects.", "He won’t give a thing for nothing, mind. He lost something himself in that storm. Find it, and he’ll deal."] }] });
    person(town, "smith", "Gráinne · Smith", "smith", eve ? 47.8 : 49.6, eve ? 34 : 28.4, eve ? "west" : "south", f.k_bridge ? ["Good bridge. You left a nail proud on the east side. I didn’t fix it. I’m just telling you I know."] :
      ["That bridge wants oak, not iron. I’d love it to be iron.", "Till it’s fixed I go round by the hill or round by the quay. I’ve calves like a pair of anvils."]);
    person(town, "miller", "Cormac · Miller", "miller", 49.4, 49.6, "west", f.k_mill ? ["Listen to her go! First flour since the storm. Nóirín cried. Then she asked for a discount."] :
      ["Wheel’s stopped dead. There’s something jammed in the sluice.", "The sluice is in the Undercroft, and so is the dark. I’ve a bad knee for the dark."]);
    if (!eve) {
      person(town, "netter", "Eithne · Net mender", "elder-woman", 8.6, 51.2, "west", ["Every hole in this net is a fish with a story.", "The tide goes in behind the falls, you know. So do the young ones, when they think I’m asleep."]);
      person(town, "fiddler", "Colm · Fiddler", "fiddler", 36.2, 31.2, "south", ["I know one tune. The trick is to play it in different rooms.", "Sit on a bench till evening. I’m better after dark, and so is everybody’s hearing."]);
      person(town, "walker", "Mrs. Quirke", "market-woman", 24.6, 24.4, "south", ["Back lane’s quicker, if you don’t mind the duck. He minds you."]);
    }
  } else {
    const crowd = [
      ["publican", "Dympna · Publican", "publican", 30.6, 36, "north", { variants: [{ when: { k_paid: true }, lines: ["Slate’s clean. I don’t know what to look at now.", "There’s a bed upstairs whenever you want it. That’s not generosity. You’ve paid."] }, { lines: ["Four jobs. I had that slate four years.", "The town had a whip-round. Forty coins, and one of them’s even gold. No, that’s a button.", jack("You’ll have me crying into good beer."), "Cry into Dónal’s. He won’t notice."], set: { k_paid: true, schnitzel_coin: { add: 40 } } }] }],
      ["fiddler", "Colm · Fiddler", "fiddler", 36, 32, "south", ["Outdoors! It’s practically a second tune."]],
      ["sorcha", "Sorcha · Bellkeeper", "bellkeeper", 27.8, 31.6, "east", ["I rang for a fair the day I was married, and the day he left. Tonight’s better than either."]],
      ["ferryman", "Dónal · Ferryman", "ferryman", 38.6, 32.2, "west", ["Three boats in since the light went on. Three! I had to be nice to people."]],
      ["miller", "Cormac · Miller", "miller", 42.6, 34.8, "west", ["My knee’s cured. It was only ever the dark it didn’t like."]],
      ["baker", "Nóirín · Baker", "baker", 40.4, 32.4, "south", ["Buns are free tonight. The ones with seeds are just buns that fell."]],
      ["smith", "Gráinne · Smith", "smith", 24.4, 31.2, "east", ["I fixed your nail. Don’t tell anyone I’m sentimental."]],
      ["netter", "Eithne · Net mender", "elder-woman", 33.6, 31, "south", ["They walked till the cask ran dry, and built where they stood. That’s us. That’s the whole history.", jack("How far did they get?"), "Four hours. They were thirsty."]],
      ["tadhg", "Tadhg · Tinker", "tradesman", 17.4, 32.2, "south", ["All stock half price. The other half is also price."]],
      ["padraig", "Pádraig · Grocer", "tradesman", 25.4, 32.2, "south", ["I brought the good pretzels out. I was saving them for a funeral, but nobody would."]]
    ];
    for (const c of crowd) person(town, ...c);
    for (const [x, y] of [[9, 25.3], [15, 25.3], [21, 25.3], [27, 24.4], [33, 24.4], [39, 25.3], [29.6, 40.4], [36.4, 40.4], [33, 60]]) town.standing.push({ id: "kilderkin/bunting", url: ART + "bunting.png", x, y, size: [96, 28], overhead: true });
    for (const [x, y] of [[27, 30.4], [39.2, 30.2], [21.4, 32.4]]) { put("lamp-lit", x, y, [16, 48], [.5, .4]); glow(x, y - 1.4, 4.4); }
  }
  // Doug does business in the back lane, in all weathers.
  const doug = fair ? [35.4, 35.8] : [40.4, 19.4];
  if (f.k_tongue) put("doug-umbrella", ...doug, [32, 40], [.9, .5]); else put("doug", ...doug, [16, 24], [.9, .5]);
  read(town, "doug", "Doug", ...doug, { variants: [
    { when: { k_fair: true }, lines: ["Doug regards the festivities from under his umbrella. It isn’t raining. That isn’t the point."] },
    { when: { k_tongue: true }, lines: ["Quack.", jack("Pleasure doing business.")] },
    { when: { k_umbrella: true }, lines: ["Doug looks at the umbrella. Doug looks at Jim.", "With enormous dignity he steps off his nest. Under it: spoons, a doorknob, and the tongue of a bell.", jack("You sat on that for four years?"), "Quack."], set: { k_tongue: true } },
    { lines: ["A duck in a bowler hat, sitting on something that clinks.", jack("Is that a bell tongue?"), "Quack. It’s the quack of a duck who has lost an umbrella and is open to offers."] }] }, "talk to the duck", 1.2, .8);
  if (!f.k_bridge) {
    use(town, "bridge_w", 43.3, 29.9, "mend the bridge", { town: "bridge", to: { room: SQUARE, x: 42.4, y: 30, set: { k_bridge: true, k_eve: eve } } }, .8, 3);
    use(town, "bridge_e", 47.7, 29.9, "mend the bridge", { town: "bridge", to: { room: SQUARE, x: 48.6, y: 30, set: { k_bridge: true, k_eve: eve } } }, .8, 3);
  }

  // ======================================================= Indoors
  const inside = (id, style, items, extra = []) => {
    const d = doors.find(o => o.id === id);
    const room = world[id] = furnishedRoom({ id, name: d.name, parent: SQUARE, x: d.x, y: d.y, style, items: [...items, [recessedWindow, 12, 3.9]] }, id === "k_pub" ? playlists.tavern : town.musicPlaylist);
    for (const [file, x, y, size, order, solid] of extra) { room.cottage.standing.push({ id: file, url: "./assets/" + file + ".png", x, y, size, order }); if (solid) room.barriers.push({ x, y: y - solid[1] / 2, w: solid[0], h: solid[1] }); }
    return room;
  };
  const bench = "shop-workbench", keg = "brewery-barrel", fire = "brewery-hearth", table = "cottage-recipe-table", chair = "cottage-wooden-chair", books = "home-bookcase", rug = "home-knot-rug", chest = "cottage-storage-chest", sacks = "cottage-sacks-basket", bed = "cottage-bed-teal";
  const pint = (x, y) => ["kilderkin/pint-table", x, y, [32, 28], undefined, [1.5, .7]];
  const pub = inside("k_pub", "home", [[keg, 5, 5], [keg, 6.6, 5], [keg, 8.2, 5], [fire, 18, 5.3], [rug, 17.4, 9.4], [chair, 20.6, 8.6]], [["kilderkin/bar", 9, 7.5, [128, 44], undefined, [8, 1.4]], pint(5, 11.6), pint(9.4, 11.8), pint(17.2, 12.6), pint(20.6, 11.4), ["kilderkin/slate", 14.4, 3.8, [40, 28]]]);
  const left = JOBS.filter(job => !f[job]);
  if (!fair) person(pub, "publican", "Dympna · Publican", "publican", 9, 6, "south", { variants: [
    ...(done === 4 ? [{ lines: ["Slate’s clean, and I’ve no idea what to do with my hands.", "Go on up and ring that bell. Ring it like you mean it."] }] : []),
    { when: { k_met: true }, lines: ["Still on the slate: " + slate(f) + ".", ...left.map(job => advice[job])] },
    { lines: ["You came in on Dónal’s boat, so you’ve paid twice. Once for the crossing, once for the conversation.", "See the slate behind me? Four jobs, owed since the storm. " + (names[left[0]] ? "Bridge, mill, harbour light, bell." : ""), jack("And who’s doing them?"), "That’s the question on the other slate.", ...left.map(job => advice[job]), "Do the four, and there’ll be a fair. There hasn’t been a fair since the last man said he’d do the four."], set: { k_met: true } }] });
  if (!fair) pub.interactables.push({ id: "k_bar", dialogue: "k_publican", name: "Dympna · Publican", prompt: "talk to Dympna", x: 7.4, y: 7.5, w: 4, d: 1.4 });
  shop(pub, "pub", 11.4, 7.5, 3, 1.4);
  read(pub, "slate", "The slate", 14.4, 4.5, [JOBS.map(job => (f[job] ? "✓ " : "· ") + names[job][0].toUpperCase() + names[job].slice(1)).join("\n"), "At the bottom, in a different hand: ‘fix the slate’."], "read the slate", 2.4, .8);
  use(pub, "cellar", 21.4, 6, "go down to the cellar", { to: { room: "k_undercroft", x: 26, y: 9.6 } }, 1.6, .9);
  pub.signs = [{ x: 21.4, y: 5.6, name: "Cellar" }];
  if (eve && !fair) {
    person(pub, "fiddler_in", "Colm · Fiddler", "fiddler", 15.6, 7.4, "south", ["Different room, you see? Completely different tune."]);
    person(pub, "tadhg_in", "Tadhg · Tinker", "tradesman", 19.4, 12.6, "west", ["Shop’s shut. The coat’s open. What do you need?"]); shop(pub, "fittings", 20.6, 11.4, 1.6, .9);
    person(pub, "padraig_in", "Pádraig · Grocer", "tradesman", 6.4, 12, "west", ["I do my best trade here. People buy more pretzels when they can see the bottom of a glass."]); shop(pub, "provisions", 5, 11.6, 1.6, .9);
    person(pub, "netter_in", "Eithne · Net mender", "elder-woman", 16, 12.4, "east", ["They say the first Kilderkin is still under the hill. The cask itself. Go in where the water comes out."]);
  }
  const keeper = (id, key, who, name, sheet, items, open, shut) => {
    const room = inside(id, "shop", items);
    if (eve) read(room, id + "_note", "Note on the counter", 8, 9.9, [shut], "read the note", 3.75, 1.4);
    else { person(room, who, name, sheet, 11.2, 9.4, "south", open); shop(room, key, 8, 10, 3.75, 1.5); }
    return room;
  };
  keeper("k_provisions", "provisions", "padraig", "Pádraig · Grocer", "tradesman", [["cottage-kitchen-dresser", 5, 5], ["cottage-kitchen-dresser", 8, 5], [sacks, 17, 6], [sacks, 19, 6], [chest, 18, 10], [bench, 8, 10]],
    ["Water, pretzels, and gossip. Two of them are fresh.", f.k_mill ? "Nóirín’s baking again. I’ve lost my best customers and gained a stone." : "No bread in town till the wheel turns. I’ve been selling pretzels to toast."], "‘In the pub. Bring money.’ An arrow points at the pub.");
  keeper("k_fittings", "fittings", "tadhg", "Tadhg · Tinker", "tradesman", [["shop-tool-rack", 6, 3.8], ["shop-tool-rack", 9, 3.8], ["shop-damaged-brewing-pipe", 18.6, 6.4], [bench, 17, 10], [chest, 5, 6], [bench, 8, 10], ["shop-rejected-fittings", 17, 9, 10]],
    [f.k_bridge ? "That was my stave holding up the street. I tell everyone. I’ve told the bridge." : "Staves? One left in the good oak. I’d mend the bridge myself, only I’m this side of it and so’s the pub."], "‘In the pub. If it’s about the bridge, bring sympathy.’");
  const bakery = inside("k_bakery", "home", [[fire, 5, 5.3], [sacks, 8, 5.4], [table, 17, 7], [table, 17, 10.4], ["cottage-kitchen-dresser", 19, 5], [bench, 8, 10]], f.k_mill ? [["trade-town/props/trade-bread-display", 8, 9.2, [32, 16], 10]] : []);
  if (!fair) person(bakery, "baker", "Nóirín · Baker", "baker", 11.2, 9.4, "south", f.k_mill ? ["Real flour! Smell that! I’d kiss you, only I’m covered in it.", "Buy something before Cormac comes and stands there looking proud."] : ["No flour since the storm. I’ve been selling the smell.", jack("Any left?"), "Of the smell? That’s from March."]);
  if (f.k_mill) shop(bakery, "bakery", 8, 10, 3.75, 1.5);
  const office = inside("k_office", "shop", [[books, 5, 5], [books, 7, 5], [table, 17, 8], [chair, 17, 9.8], [chest, 5, 10.6], [rug, 11, 9]]);
  person(office, "master", "Muireann · Harbour master", "market-woman", 15, 7, "south", f.k_light ? ["Three arrivals in the book. I’d forgotten how to spell ‘arrival’."] : ["Nothing in, nothing out. I write it down anyway. It’s good to have a hobby."]);
  read(office, "tides", "Tide table", 17, 8, ["ARRIVALS: " + (f.k_light ? "three, and one very lost whale." : "none.") + " DEPARTURES: Dónal, daily, from the subject.", "Pinned beside it, a handbill: ‘THE LONG WAY DOWN. Rooms available. Rooms ALWAYS available.’"], "read the tide table", 2.7, 1.2);
  read(office, "chart", "Old chart", 6, 4.6, ["Kilderkin, as surveyed. The hill is drawn hollow. Under the falls, in tiny letters: ‘in by here’."], "look at the chart", 3.4, .8);
  const millhouse = inside("k_millhouse", "shop", [[sacks, 5, 6], [sacks, 7, 6], [sacks, 5, 10], [sacks, 17, 11], [chest, 19, 6], [bench, 16, 7]]);
  read(millhouse, "stone", "Millstone", 12, 7.4, [f.k_mill ? "The stone goes round with a noise like a cat being very pleased." : "The stone hasn’t moved in so long there’s a cup of tea on it. The tea has a skin. The skin has a hair."], "look at the millstone", 2, 1);
  millhouse.cottage.standing.push({ id: "k_stone", url: "./assets/art-staging/environmental-batch-5/props/brewery-copper-vat-a.png", x: 12, y: 7.4, size: [48, 48] }); millhouse.barriers.push({ x: 12, y: 6.8, w: 2.6, h: 1.2 });
  const cottage = inside("k_cottage", "home", [[fire, 5, 5.3], [bed, 18, 7.2], ["home-theatrical-chair", 8, 9], ["home-side-table", 10.4, 9], ["home-copper-kettle", 10.4, 8.25, 9], [books, 14.6, 5], [rug, 8, 10.6]]);
  read(cottage, "ringbook", "Ringing book", 14.6, 5.3, ["One pull for morning, one for evening. All of them for a fair.", "Last fair: the date’s been rubbed out and written in again four times, later each time."], "read the ringing book", 2, .8);

  // ======================================================= Under the hill
  world.k_undercroft = undercroft(f, playlists.dungeon);
  return world;
}

// One dry cellar under everything. Four ways in and out: the pub, the tower, the
// quay arch and the falls. So it's a shortcut as soon as it's been a secret.
function undercroft(flags, music) {
  const { r, plan, finish, device, posts, fixture } = freightFloor(1, "The Undercroft", 54, 41, 26, 9.6, [
    ["cellar", "Pub Cellar", 20, 5, 33, 13], ["vault", "The Long Vault", 6, 17, 47, 23], ["shaft", "Under the Tower", 6, 5, 15, 12],
    ["sluice", "The Sluice", 37, 4, 48, 12], ["arch", "Quay Arch", 10, 28, 20, 36], ["first", "The First Kilderkin", 26, 27, 38, 36], ["falls", "Behind the Falls", 41, 27, 49, 34]
  ], [
    ["cellar", "vault", [24, 13, 28, 17]], ["shaft", "vault", [9, 12, 12, 17]], ["sluice", "vault", [41, 12, 44, 17]],
    ["arch", "vault", [13, 23, 17, 28]], ["first", "falls", [38, 29, 41, 32]], ["vault", "first", [30, 23, 34, 27]]
  ]);
  Object.assign(r, { id: "k_undercroft", name: "The Undercroft", quiet: true, mechanisms: true, musicPlaylist: music, dungeon: null, keepEncounter: false, standing: [], hints: [], hint: "Old cellars, older stone. It goes everywhere, if you let it." });
  Object.assign(plan, { title: "Kilderkin", survey: "k_plan", compactLabels: true, finishes: { cellar: 1, vault: 0, shaft: 3, sluice: 2, arch: 0, first: 3, falls: 2 } });
  const at = (id, x, y, prompt, to) => r.interactables.push({ id, x, y, w: 2, d: 1, prompt, device: { to: { room: SQUARE, ...to } } });
  const stand = (file, x, y, size, solid, extra) => { r.standing.push({ id: file, url: "./assets/" + file + ".png", x, y, size, ...extra }); if (solid) r.barriers.push({ kind: "furniture", x, y: y - solid[1] / 2, w: solid[0], h: solid[1] }); };
  fixture("stairs", 26, 7.4, null, { label: "Pub" });
  r.interactables.push({ id: "to_pub", x: 26, y: 8.2, w: 2, d: 1.2, prompt: "up to the pub", device: { to: { room: "k_pub", x: 21.4, y: 7.4 } } });
  fixture("stairs", 10.5, 7.4, null, { label: "Tower" }); at("to_tower", 10.5, 8.2, "climb to the Crown", { x: 33, y: 14 });
  fixture("stairs", 15, 30.4, null, { label: "Quay" });
  if (flags.k_arch) at("to_quay", 15, 31.2, "out to the quay", { x: 27, y: 41.4 });
  else r.interactables.push({ id: "to_quay", x: 15, y: 31.2, w: 2, d: 1, prompt: "draw the bolt", device: { to: { room: SQUARE, x: 27, y: 41.4, set: { k_arch: true } } } });
  fixture("stairs", 45, 29.2, null, { label: "Falls" }); at("to_falls", 45, 30, "out through the water", { x: 43.4, y: 40.6 });
  stand("kilderkin/sluice-jammed", 42.5, 6.8, [80, 64], [5, .8], { flag: "k_umbrella", alternate: "./assets/kilderkin/sluice-running.png" });
  r.interactables.push({ id: "umbrella", x: 42.5, y: 7.1, w: 3.4, d: .8, prompt: "pull out whatever that is", hideWhen: "k_umbrella", device: { flag: "k_umbrella", set: { k_mill: true }, message: "It’s an umbrella. The gate drops, the water roars, and far above a wheel begins to turn." } });
  device("k_store", 30.6, 8, "chest", "open the store chest", { flag: "k_store", bundle: ["oak_stave", "pub_pretzel"], coins: 2 });
  for (const [x, y] of [[21.6, 7.6], [21.6, 9.4], [23, 7.2]]) stand("art-staging/environmental-batch-5/props/brewery-barrel-a", x, y, [24, 32], [1.2, .8]);
  posts("pillar", [18, 20.6], [36, 20.6]);
  stand("kilderkin/first-kilderkin", 32, 31.4, [40, 48], [2.2, 1]);
  const note = (id, x, y, name, lines, set) => { r.interactables.push({ id, dialogue: id, name, prompt: "read it", x, y, w: 2.2, d: .9 }); r.conversations[id] = { variants: [{ lines, ...(set && { set }) }] }; };
  note("k_firststone", 32, 31.6, "The First Kilderkin", [
    { text: "One small cask on a plinth, and words cut deep:" }, { text: "NINE FAMILIES. ONE CASK. WE SAID WE’D WALK TILL IT RAN DRY, AND BUILD THERE." }, { text: "IT RAN DRY HERE. WE HAD PLANNED ON GALWAY." },
    { speaker: "Jim", text: "Ah, well. You can’t fault the plan. Only the size of the cask." }], { k_first: true });
  finish();
  r.lights = [[22, 5], [31, 5], [8, 5], [13, 5], [38.4, 4], [46.6, 4], [8, 17], [20, 17], [33, 17], [45, 17], [11.4, 28], [18.6, 28], [28, 27], [36, 27], [42.4, 27]];
  return r;
}

// ---- Coming in by boat -------------------------------------------------------------
// The camera climbs the village from the jetty to the tower, then comes back for Jim.
export function arrivalShot() {
  let phase = "waiting", t = 0;
  const out = 4.2, home = 1.6, ease = k => k * k * (3 - 2 * k);
  return {
    get active() { return phase !== "waiting" && phase !== "done"; },
    get moving() { return phase === "out" || phase === "back"; },
    get focus() {
      if (!this.active) return;
      const k = phase === "line" ? 1 : Math.min(1, t / (phase === "out" ? out : home)), up = ease(phase === "back" ? 1 - k : k);
      return { x: 33, y: 60 - 44 * up, amount: Math.min(1, up * 4), zoom: 1 / (1 + .75 * up) };
    },
    update(dt, player, dialogue, still) {
      if (phase === "done") return;
      if (phase === "waiting") { phase = still ? "line" : "out"; if (still) dialogue.open("k_arrival", "Jim"); return; }
      t += dt;
      if (phase === "out" && t >= out) { phase = "line"; dialogue.open("k_arrival", "Jim"); }
      else if (phase === "line" && !dialogue.isOpen) { phase = still ? "done" : "back"; t = 0; }
      else if (phase === "back" && t >= home) phase = "done";
    }
  };
}
