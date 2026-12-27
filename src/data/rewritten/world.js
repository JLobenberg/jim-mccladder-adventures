// The valley, redrawn as one loop: Meadow, North Road, Village, Rotten Woods, and
// an old lane from the Woods back to the Meadow that Jim sees shut in his first
// few minutes and opens from the far side much later. Trade Town is untouched.
import { land, tools } from "./land.js";
import { halls } from "./halls.js";
import { scatter } from "./oddments.js";
import { playlists } from "../music.js";
import { battle } from "../world/sites.js";

const wayroad = "old-wayroad/props/", network = "npc-network/", trade = "trade-town/props/";
const barrel = "art-staging/forgotten-underworks/C-interactives/png/under-barrel-small-intact.png";
// Same little saucer, licked clean.
const emptySaucer = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="19" height="11" shape-rendering="crispEdges"><path fill="#2b2430" d="M3 3h13v1h2v3h-2v2H3V7H1V4h2z"/><path fill="#e9e0cc" d="M3 4h13v1h1v1h-1v1H3V6H2V5h1z"/><path fill="#cfc4ad" d="M5 5h9v1H5z"/></svg>');
const link = (room, side, to, more = {}) => room.exits.push({ ...room.portalZones[side], id: side, to, ...more });

export const at = {
  arch: { x: 30, y: 31 }, stool: { x: 30, y: 37.4 }, hedge: { x: 19, y: 11.25 }, peg: { x: 12.4, y: 8.9 },
  drayman: { x: 9.6, y: 24.6 }, cart: { x: 15, y: 15.4 }, odo: { x: 26.4, y: 34.2 }, oak: { x: 9.2, y: 31.6 },
  shrine: { x: 28, y: 10 }, plan: { x: 51, y: 16.6 }, lift: { x: 36, y: 19 }, nest: { x: 26, y: 10 }
};

function meadow(base) {
  const r = land(base, {
    w: 48, h: 42, portals: { north: 16, west: 36 }, playerStart: { x: at.arch.x, y: at.arch.y + .5 },
    shapes: [
      ["disc", "d", 30, 36, 4.6], ["rect", "s", 28, 31, 32, 34], ["rect", "d", 18, 35, 27, 38],
      ["disc", "g", 16, 36, 4.2], ["rect", "p", 0, 35, 16, 38],
      ["road", "p", 2.6, [17, 35], [14.5, 29], [18, 23], [16, 17], [16, 12], [16, 0]],
      ["disc", "g", 16.5, 12, 5.6], ["disc", "g", 8.5, 10, 4.6],
      ["rect", "g", 19, 21, 30, 24], ["disc", "g", 35, 20, 5.4], ["disc", "d", 35, 20, 2.6]
    ],
    extra: { leanMeadow: true, valleyArch: { ...at.arch }, musicPlaylist: base.musicPlaylist, encounterSight: 11 }
  });
  const { art, look, scene, person, props, barricade, casks } = tools(r);
  r.barriers.push({ id: "rw_arch", kind: "arch", x: at.arch.x, y: at.arch.y - .5, w: 3.7, h: 1 });

  // 1. A stool, a barrel and a fence. Smack the one in the middle.
  props(["fallen-stool", at.stool.x, at.stool.y], ["rock-moss-small-a", 33.6, 34.4], ["mushrooms-gold-a", 27.2, 38.9], ["rock-moss-large-b", 33.4, 38.6]);
  scene("dry-stool", at.stool.x, at.stool.y + .1, "look at the stool", { w: 1.2 });
  casks("stool", [[27, 36]], ["ring"], { refill: true });
  barricade("rw_hollow", 22.5, [35.5, 36.5, 37.5], "The old crates go over like skittles.");

  // 2. The lane Jim can't use yet.
  barricade("rw_lane", 6.5, [35.5, 36.5, 37.5], "The lane’s open.");
  look("rw_lane_shut", 7.6, 37.6, "look at the blocked lane", "Barred from the other side.", { w: 1.6, hideWhen: "rw_lane" });
  art("lane_stone", wayroad + "wayroad-milestone.png", 10.4, 34.9, [24, 32]);
  r.barriers.push({ id: "rw_stone", x: 10.4, y: 34.6, w: 1, h: .5 });

  // 3. Saucers show the way north. Nobody says he can't.
  for (const [i, x, y] of [[1, 12.6, 30], [2, 20.4, 25.6], [3, 13.2, 16.4]]) {
    props(["rock-moss-small-b", x, y + .1]);
    art("saucer" + i, network + "saucer.png", x, y - .1, [19, 11], { until: "rw_s" + i, order: y + .4 });
    r.standing.push({ id: "rw/empty" + i, url: emptySaucer, x, y: y - .1, size: [19, 11], when: "rw_s" + i, order: y + .4 });
    r.interactables.push({ id: "rw_saucer" + i, x, y: y + .3, w: 1.4, d: .9, prompt: "drink the stout", hideWhen: "rw_s" + i,
      device: { control: "saucer", flag: "rw_s" + i, message: ["A saucer of stout, on a rock. Lovely.", "Another one. Still cool.", "Three. Somebody’s very generous, or very worried."][i - 1] } });
  }
  art("saucer_note", "props/office-notice.png", 14.1, 16.3, [16, 32]);
  look("rw_note", 14.1, 16.7, "read the note", "FOR THE IRISH.", { w: .9 });

  // 4. A side glade behind more crates, and a barrel left temptingly in line with them.
  casks("glade", [[21, 22]], ["ring"], { refill: true });
  barricade("rw_glade", 27.5, [21.5, 22.5, 23.5], "Crack! There’s a way through.");
  casks("hare", [[38, 18]], ["hare"], { prizes: ["rw_hare_meadow"] });
  props(["pie-table", 34.4, 18.4], ["tree-oak-a", 31.6, 17.6], ["mushrooms-red-a", 37, 22.6], ["mushrooms-gold-a", 38.4, 21.4], ["mushrooms-red-a", 38, 20.2], ["stump-a", 32, 22]);
  look("rw_picnic", 34.4, 18.9, "look at the picnic", "Laid for four. Nobody’s sat down in a while.", { w: 2.4 });
  r.pickups.push({ id: "rw_glade_pretzel", kind: "pub_pretzel", x: 36, y: 23 }, { id: "rw_meadow_hops", kind: "hops", x: 15, y: 38.5 }, { id: "rw_meadow_water", kind: "water", x: 15.5, y: 31.5 });

  // 5. The bend: a chicken, a hedge with somebody in it, and Peg’s wall.
  r.enemies = [{ kind: "chicken", id: "poultry", x: 16, y: 12 }];
  r.triggers = [{ id: "co_first", whenDefeated: ["poultry"], set: { co_first: true } }];
  r.extraCast = base.extraCast;
  props(["bush-woodland-a", 20, 11], ["bush-woodland-b", 20.75, 10.5], ["fern-b", 21.4, 11.2], ["mushrooms-red-a", 19.7, 11.6],
    ["house-small-a", 6, 7], ["rock-moss-small-a", 11.1, 9.4], ["rock-moss-small-b", 11.1, 7.6], ["fence-h-a", 9.6, 7.2], ["fence-h-a", 10.6, 7.2], ["bush-flowering-a", 4.4, 11.6], ["village-waypost", 19.6, 5]);
  person("rw_peg", "Peg", "villager-elder-woman", at.peg.x, at.peg.y, "east", { until: "gi_peg", footprint: { w: .8, d: .5 } });
  r.interactables.push({ ...base.interactables.find(i => i.id === "dry_meadow_cottage"), prompt: "enter Peg’s cottage", revealWhen: "gi_peg" });

  link(r, "north", { room: "dry_crossing", x: 15, y: 57 }, { when: { gi_peg: true }, lockedMessage: "There’s a voice in that hedge. I’d best see who it is." });
  link(r, "west", { room: "dry_forest", x: 3, y: 36 }, { when: { rw_lane: true }, lockedMessage: "Barred from the other side." });
  return r;
}

function road(base) {
  const r = land(base, {
    w: 30, h: 60, portals: { south: 15, north: 15 }, bridge: { x: 15, y: 31, width: 4, depth: 4 },
    shapes: [
      ["road", "p", 3, [15, 60], [15, 52]], ["rect", "d", 10, 38, 20, 53], ["rect", "p", 13, 31, 17, 40],
      ["disc", "d", 15, 24, 6.4], ["road", "p", 1.6, [15, 31], [15, 18]],
      ["rect", "p", 13, 11, 17, 19], ["road", "p", 3.2, [15, 11], [15, 0]],
      ["rect", "g", 5, 20, 10, 22], ["disc", "g", 5.4, 18, 3.4]
    ],
    extra: { musicPlaylist: base.musicPlaylist, encounterSight: 10 }
  });
  const { art, look, scene, person, props, barricade, casks } = tools(r);
  // Skittles. Five hens, two empties and a straight road.
  r.enemies = [[13.5, 41], [15.5, 41], [14.5, 42.4], [16.5, 42.4], [15.5, 43.8]].map(([x, y], i) => ({ kind: "chicken", id: "rw_hen" + i, x, y, noDrops: i > 1 }));
  r.triggers = [{ id: "co_help", whenDefeated: r.enemies.map(e => e.id), set: { co_help: true } }];
  casks("lane", [[13, 48], [16, 48]], ["ring", "ring"], { refill: true, tally: [1, 2, 3, 4, 5] });
  props(["stump-a", 11, 51], ["rock-moss-small-a", 18.8, 40], ["fallen-log-a", 11.6, 39.6]);

  // The old toll. The price has changed, and so has the paint.
  art("toll", wayroad + "wayroad-toll-barrier-open.png", 19.2, 22.4, [80, 80]);
  props(["sign-a", 18.6, 26.6], ["pie-table", at.drayman.x + 2.4, at.drayman.y]);
  look("rw_toll", 18.6, 27.1, "read the toll board", "ONE PENNY A CASK. Under it, in newer paint: EMPTIES FREE.");
  person("rw_drayman", "Old Drayman", "stagblat-ongadonx", at.drayman.x, at.drayman.y, "east");
  casks("toll", [[19, 24]], ["dull"]);
  casks("tollring", [[15, 21]], ["ring"], { refill: true });
  barricade("rw_verge", 9.5, [20.5, 21.5], "The crates give way. A way round the back.");
  casks("hare", [[4, 17]], ["hare"], { prizes: ["rw_hare_road"] });
  r.pickups.push({ id: "rw_road_yeast", kind: "yeast_clump", x: 6.4, y: 19 }, { id: "rw_road_hops", kind: "hops", x: 18, y: 45 }, { id: "rw_road_water", kind: "water", x: 11.6, y: 46 });

  // A company cart across the road, tied with a knot Jim has seen before.
  r.gates.push({ id: "rw_cart", x: at.cart.x, y: 14.6, w: 4, h: 1.4, openWhen: "rw_cart", customSurface: true });
  art("cart_full", network + "cart-loaded.png", at.cart.x, at.cart.y, [64, 37], { until: "rw_cart" });
  art("cart_empty", network + "cart.png", 19.6, 9.8, [48, 28], { when: "rw_cart" });
  for (const [i, x, y] of [[0, 11.4, 9.2], [1, 12.6, 8.2], [2, 18.6, 7.4]]) art("spilt" + i, barrel, x, y, [16, 22], { when: "rw_cart" });
  scene("rw_rope", at.cart.x, at.cart.y + .2, "look at the rope", { w: 3.4, d: 1, hideWhen: "rw_cart" });
  r.ruts = [[14, 22], [15, 22], [14, 17], [15, 17], [14, 13], [15, 13], [14, 26], [15, 26]];
  props(["tap-board", 18.8, 3.6]);
  link(r, "south", { room: "dry_arrival", x: 16, y: 3 });
  link(r, "north", { room: "dry_village", x: 24, y: 28 });
  return r;
}

function village(base, flags) {
  const r = structuredClone(base);
  Object.assign(r, { mechanisms: true, rw: true, standing: [], npcs: [], casks: undefined, enemies: [], waves: [], triggers: [], conversations: {} });
  const keep = id => base.interactables.find(i => i.id === id);
  r.interactables = [keep("village-market"), keep("dry_tap"), { ...keep("dry_cottage_east"), t5: undefined }].map(i => ({ ...i }));
  const { art, look, scene, person, props, casks } = tools(r);
  scene("laundry", 42.5, 25.5, "look at the washing", { w: 3.6, d: .4 });
  scene("rw_board", 17.6, 8.4, "read the notice board", { w: 2.4 });
  scene("rw_office", 15, 7, "knock at the Village Office", { w: 3, d: 1 });
  scene("rw_farty_door", 38, 26.75, "talk to the pie man", { w: 2.5, d: 1.5, hideWhen: "co_friends" });
  look("rw_workshop", 34, 14.45, "try the workshop", "BACK AFTER DINNER. It doesn’t say which one.", { w: 1.5, d: .7 });
  person("rw_porter", "Porter", "mr-doofy", 10.5, 19.9);
  person("rw_traveler", "Traveler", "stagblat-ongadonx", 27.6, 10);
  person("rw_visitor", "Woman with a basket", "swiggity-swoggity", 30, 20.8);
  art("saucer_a", network + "saucer.png", 12.8, 6.4, [19, 11]);
  art("saucer_b", network + "saucer.png", 36.2, 26.2, [19, 11]);
  casks("yard", [[8, 14], [10, 12], [9, 16]], ["dull", "hare", "ring"], { prizes: [null, "rw_hare_village", null] });
  r.ruts = [[23, 12], [24, 12], [23, 14], [24, 14], [23, 22], [24, 22], [23, 25], [24, 25], [23, 5], [24, 5]];
  const exit = id => r.exits.find(e => e.id === id);
  Object.assign(exit("south"), { to: { room: "dry_crossing", x: 15, y: 3 } });
  Object.assign(exit("east"), { when: { co_friends: true }, lockedMessage: "The henhouse is that way. I’ve no business with hens yet." });
  Object.assign(exit("north"), { when: { co_recipe: true }, to: { room: "dry_forest", x: 30, y: 49 }, lockedMessage: "Woods. I’ll want a reason first." });
  return r;
}

function tap(base, flags) {
  const r = structuredClone(base);
  Object.assign(r, { mechanisms: true, rw: true, returnToSender: false, standing: [], conversations: {}, pickups: [] });
  const crew = r.npcs.filter(n => ["mike-mcgurk", "mark-mcflurp"].includes(n.id)).map(n => ({ ...n, rw: n.id }));
  r.npcs = [{ ...base.npcs.find(n => n.id === "publican"), rw: "rw_bar" }, ...(flags.co_brew ? [] : crew)];
  r.interactables = [];
  const { art, scene, person } = tools(r);
  scene("rw_bar", 12, 8.25, "talk to the publican", { w: 4, d: 2 });
  if (flags.co_brew) { // the table is full
    const seat = { footprint: { w: .7, d: .4 } };
    person("rw_g_trudi", "Trudi", "rw-trudi", 7.4, 9.6, "west", seat);
    person("rw_g_clerk", "The clerk", "rw-clerk", 16.4, 9.6, "east", seat);
    person("rw_g_odo", "Odo", "villager-tradesman", 19.2, 12.6, "north", seat);
    person("rw_g_peg", "Peg", "villager-elder-woman", 4.8, 12.6, "north", seat);
    art("plates_a", trade + "trade-bread-display.png", 5, 10.5, [32, 16], { order: 11.4 });
    art("plates_b", trade + "trade-bread-display.png", 19, 10.5, [32, 16], { order: 11.4 });
  }
  return r;
}

function fartys(base) {
  const r = structuredClone(base);
  Object.assign(r, { mechanisms: true, rw: true, returnToSender: false, npcs: [] });
  r.interactables = r.interactables.filter(i => i.id === "leave");
  const { look, scene } = tools(Object.assign(r, { casks: undefined }));
  delete r.casks;
  look("rw_table", 8, 8.6, "look at the table", "Eight places laid. He lives on his own.", { w: 2.7, hideWhen: "co_supper" });
  look("rw_table_after", 8, 8.6, "look at the table", "Eight plates in the sink.", { w: 2.7, revealWhen: "co_supper" });
  scene("rw_granny", 8, 4.4, "look at the shelf", { w: 2 });
  return r;
}

function pegs(base, flags) {
  const r = structuredClone(base);
  Object.assign(r, { mechanisms: true, rw: true, returnToSender: false, conversations: {} });
  r.interactables = r.interactables.filter(i => i.id === "leave");
  r.npcs = [{ id: "rw_peg_home", rw: "rw_peg_home", dialogue: "rw_peg_home", name: "Peg", character: "villager-elder-woman", x: 10.5, y: 8.5, facing: "south" }];
  const { look } = tools(r);
  delete r.casks;
  look("rw_plate", 8, 8.8, "look at the table", "A plate, with another plate over it. It’s still warm.", { w: 2.4 });
  look("rw_bed", 18.5, 7.4, "look at the bed", "Made up fresh. There’s dust on the boots under it.", { w: 1.6 });
  return r;
}

function fields(base) {
  const r = structuredClone(base);
  Object.assign(r, { mechanisms: true, rw: true, returnToSender: false, npcs: [], interactables: [], triggers: [], conversations: {}, standing: [], pickups: [], encounterSight: 7, keepEncounter: true, clearMessage: "Quiet, at last." });
  delete r.reservePosts;
  const { art, scene, casks, look, props } = tools(r);
  const hen = (id, x, y, hp = 2) => ({ id, kind: "chicken", x, y, hp, noDrops: true });
  // Two racks of hens at the end of two clear lanes. Then the one Farty knows personally.
  battle(r, "co_fields_clear",
    [hen("a1", 15.5, 9.5), hen("a2", 16.8, 9), hen("a3", 16.8, 10), hen("b1", 15.5, 13.5), hen("b2", 16.8, 13), hen("b3", 16.8, 14)],
    [{ id: "general", kind: "rooster", x: 23.5, y: 11.5, hp: 9, noDrops: true }, hen("c1", 24, 9.4), hen("c2", 24, 13.6)]);
  r.waves[0].warning = "Something very large clears its throat.";
  r.waves[0].encounterSight = 32;
  casks("lanes", [[7, 9], [7, 13], [12, 11]], ["ring", "ring", "ring"], { refill: true, tally: [1, 2, 3, 4, 5, 6] });
  casks("hare", [[28, 18]], ["hare"], { prizes: ["rw_hare_fields"] });
  scene("rw_nest", at.nest.x, at.nest.y, "search the nest", { w: 2 });
  art("nest_box", network + "hay.png", at.nest.x, at.nest.y - .1, [40, 30]);
  art("coat", "props/office-coat-hook.png", 27.9, 9.6, [16, 32]);
  props(["fence-h-a", 28.6, 9.4], ["fence-h-a", 29.6, 9.4]);
  look("rw_barn", 7, 7.45, "listen at the farmhouse door", "Somebody inside is pretending not to be in.", { w: 1.5, d: .7 });
  r.pickups.push({ id: "rw_field_pretzel", kind: "pub_pretzel", x: 28, y: 13 });
  r.exits.find(e => e.id === "west").to = { room: "dry_village", x: 45, y: 19 };
  return r;
}

function woods(base) {
  const r = land(base, {
    w: 60, h: 52, portals: { south: 30, west: 36, east: 18, north: 44 },
    shapes: [
      ["road", "d", 2.6, [30, 52], [30, 42]], ["disc", "d", 31, 37, 7.4], ["rect", "d", 28, 26, 32, 32],
      ["rect", "d", 14, 35, 25, 38], ["road", "d", 2, [15, 36.5], [11, 35], [6, 36], [0, 36]], ["disc", "g", 10.5, 33.5, 4.4],
      ["road", "d", 2.2, [30, 28], [30, 23], [34, 18], [60, 18]], ["disc", "d", 35, 19, 4.6], ["disc", "d", 50, 18, 3.6],
      ["road", "d", 2.1, [41, 18], [44, 10], [44, 0]],
      ["road", "p", 1.5, [30, 23], [26, 18], [28, 13]], ["disc", "s", 28, 11.5, 4.6]
    ],
    extra: { musicPlaylist: playlists.woods, encounterSight: 8 }
  });
  const { art, look, scene, person, props, barricade, casks } = tools(r);
  // Odo's gate. Everything Jim has learnt about knocking, asked for politely.
  r.gates.push({ id: "rw_gate", x: 30, y: 29.4, w: 4, h: 1, openWhen: "rw_names", customSurface: true });
  art("gate_shut", wayroad + "wayroad-toll-barrier-closed.png", 30, 30, [80, 80], { until: "rw_names" });
  art("gate_open", wayroad + "wayroad-toll-barrier-open.png", 30, 30, [80, 80], { when: "rw_names" });
  person("rw_odo", "Odo", "villager-tradesman", at.odo.x, at.odo.y);
  art("scales", trade + "trade-balance-scale.png", 35.4, 33.6, [48, 40]);
  r.barriers.push({ id: "rw_scales", x: 35.4, y: 33.2, w: 2.4, h: .8 });
  casks("scales", [[32, 36], [34, 36], [36, 36]], ["tied", "tied", "cough"], { hear: ["rw_rap_a", "rw_rap_b", "rw_rap_c"], freed: "rw_trudi" });
  person("rw_trudi_out", "Trudi", "rw-trudi", 35, 39.2, "north", { footprint: { w: .02, d: .02 }, when: "rw_trudi", until: "co_brew" });
  // Free casks, a straight run and the back of a barricade he has met before.
  barricade("rw_lane", 20.5, [35.5, 36.5, 37.5], "That’s the old lane open. It goes down toward the meadow.");
  look("rw_lane_back", 21.8, 37.9, "look at the barricade", "Old crates, stacked from this side. There’s a lane behind them.", { w: 1.6, hideWhen: "rw_lane" });
  // Melvin's oak, on the way.
  props(["tree-oak-a", at.oak.x, at.oak.y - .5]);
  art("tin", trade + "trade-cargo-crate.png", at.oak.x + 1.5, at.oak.y - .1, [16, 16]);
  scene("rw_oak", at.oak.x + .9, at.oak.y + .1, "look at the tin box", { w: 2.4 });
  r.enemies = [
    { kind: "shambler", id: "lane1", x: 13, y: 36.5, noDrops: true },
    { kind: "brewhand", id: "fork1", x: 36, y: 17.6 }, { kind: "swarmer", id: "fork2", x: 38, y: 19.6 }, { kind: "swarmer", id: "fork3", x: 38.6, y: 17.2 },
    { kind: "shambler", id: "north1", x: 44, y: 8 }
  ];
  casks("fork", [[33, 19]], ["ring"], { refill: true });
  // The spring. Off the road, easy to miss, and somebody there has heard of Ireland.
  for (const [x, y] of [[24.6, 9.6], [31.6, 9.6], [24.6, 13.8], [31.8, 13.6]]) props(["rock-small-a", x, y, "celtic-pillar"]);
  props(["rock-large-a", at.shrine.x, at.shrine.y, "half-built-stone-wall"]);
  scene("rw_spring", at.shrine.x, at.shrine.y + .2, "look in the spring", { w: 2 });
  scene("round_linen", 31.8, 13.9, "look at the blue thread", { w: 1.6, key: "linen", revealWhen: "round_missing", hideWhen: "round_linen" });
  casks("hare", [[24, 11]], ["hare"], { prizes: ["rw_hare_woods"] });
  // A very well-informed drawing.
  art("plan", trade + "trade-market-board.png", at.plan.x, at.plan.y, [16, 24]);
  scene("rw_plan", at.plan.x, at.plan.y + .2, "look at the drawing");
  props(["woods-waypost", 40.6, 14.6], ["stump-a", 48, 20.6]);
  art("sidecart", network + "cart-loaded.png", 53.6, 16.6, [48, 28]);
  r.pickups.push({ id: "rw_wood_pretzel", kind: "pub_pretzel", x: 29, y: 45 }, { id: "rw_wood_hops", kind: "hops", x: 27, y: 14.4 }, { id: "rw_wood_water", kind: "water", x: 29.6, y: 14.8 }, { id: "rw_wood_foam", kind: "beer_refill", x: 12, y: 37 });
  r.ruts = [[29, 24], [30, 24], [42, 17], [44, 17], [46, 17], [48, 17], [54, 17], [56, 17], [29, 44], [30, 44], [29, 47], [30, 47]];
  r.conversations = {};
  link(r, "south", { room: "dry_village", x: 24, y: 3 });
  link(r, "west", { room: "dry_arrival", x: 3, y: 36 }, { when: { rw_lane: true }, lockedMessage: "Something’s in the way." });
  link(r, "east", { room: "rw_halls", x: 32, y: 61 }, { when: { rw_names: true } });
  link(r, "north", { room: "trade_square", x: 56, y: 85, set: { t5_trade_arrived: true } }, { when: { t5_north: true }, lockedMessage: "Trade Town, that way. Not without supper." });
  return r;
}

// `w` is Test 6's finished registry. Only these rooms are replaced.
export function rewrite(w, save, characters) {
  const flags = save?.story?.flags ?? {};
  Object.assign(characters, {
    "rw-trudi": "./assets/npc-network/villager-nora.png", "rw-clerk": "./assets/kilderkin/villager-bellkeeper.png",
    "villager-elder-woman": "./assets/cottages/villager-elder-woman.png", "villager-tradesman": "./assets/cottages/villager-tradesman.png"
  });
  const cast = w.dry_village.cast;
  const meadowRoom = meadow(w.dry_arrival);
  Object.assign(w, {
    dry_arrival: meadowRoom, dry_crossing: road(w.dry_crossing), dry_village: village(w.dry_village, flags), dry_tap: tap(w.dry_tap, flags),
    dry_cottage_east: fartys(w.dry_cottage_east), dry_meadow_cottage: pegs(w.dry_meadow_cottage, flags),
    dry_fields: fields(w.dry_fields), dry_forest: woods(w.dry_forest), rw_halls: halls()
  });
  scatter(w);
  for (const id of ["dry_arrival", "dry_crossing", "dry_village", "dry_tap", "dry_cottage_east", "dry_meadow_cottage", "dry_fields", "dry_forest", "rw_halls"]) {
    const room = w[id];
    Object.assign(room, { cast: structuredClone(cast), test5: true, lastRound: true, quiet: true, emptyRun: false, townExits: w.dry_village.exits,
      worldSite: { key: "halls", name: "Receiving Halls", x: 247, y: 14, from: "dry_forest", floors: ["rw_halls"], visited: "visited_rw_halls" } });
    // People come and go with the story. Anyone gone when Jim walks in isn't there to bump into.
    room.npcs = room.npcs.filter(n => !(n.until && flags[n.until]));
    room.interactables = room.interactables.filter(Boolean);
  }
  // The Last Threshold still delivers Jim. Only the grass on the other side is new.
  Object.assign(w.last_threshold.interactables.find(i => i.id === "valley_passage").device.to, meadowRoom.playerStart);
  const back = w.trade_square.exits.find(e => e.id === "south");
  if (back) back.to = { room: "dry_forest", x: 44, y: 3 };
  return w;
}
