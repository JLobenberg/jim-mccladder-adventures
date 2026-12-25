// Claude Dungeon 2: "The Long Way Down". An inn built downwards.
//
// Three floors share one set of coordinates, so a hole in one is a landing in
// the next. The moving parts are in src/sim/inn.js.
// test/longWayDown.test.js searches every order a player could do things in and
// fails if the bottom can't be reached from any of them.
//
//   Front of House   taproom, turning bridge, kitchens (east), gallery (west)
//   The Guest Halls  a ring of numbered rooms, and the corridor to Room 7
//   The Dig          dark tunnels, three lamps, the Night Shift
//   The bottom       Bartley McCask, then the way out
import { freightFloor } from "./freightFloor.js";
import { kegmasterCellar } from "./claudeBoss1.js";

const DUNGEON = { id: "long_way_down", style: "cellar", completion: "inn_end" };
const box = (l, t, r, b) => { const out = []; for (let y = t; y < b; y++) for (let x = l; x < r; x++) out.push([x, y]); return out; };
const DAY = { inn_night: false }, NIGHT = { inn_night: true };

function storey(number, id, name, w, h, start, chambers, passages, inn = {}) {
  const f = freightFloor(number, name, w, h, ...start, chambers, passages), { r, plan } = f;
  Object.assign(r, { id, dungeon: DUNGEON });
  Object.assign(plan, { title: "The Long Way Down", survey: id + "_plan", compactLabels: true, finishes: {} });
  for (const area of [...plan.chambers, ...plan.passages]) area.visit = id + "_" + area.visit;
  r.inn = { doors: [], bells: [], chasm: [], fights: [], veils: [], planks: [], checkpoints: [], decor: [], beds: [], lamps: [], ...inn };
  const solids = [];
  const api = {
    ...f,
    stairs(label, x, y, to) { f.stairs(label, x, y, to); r.exits.at(-1).id = "stairs_" + r.exits.length; }, r, plan, inn: r.inn, solids,
    // skin: grille (iron), bolt (barred), or a stone doorway family from the Underworks set.
    door(gid, x, y, gw, gh, when, sign, skin = "grille") {
      const family = ["seal", "boss", "twin", "freight"].includes(skin) ? skin : undefined;
      f.gate(gid, x, y, gw, gh, "open_" + gid, "bars", family);
      if (!family) r.gates.at(-1).skin = skin;
      r.inn.doors.push({ id: gid, when, sign, x, y, w: gw, h: gh });
    },
    bell(bid, x, y) {
      r.inn.bells.push({ x, y });
      f.device(bid, x, y, "innbell", "ring the bell", { flag: null, control: "bell" });
      Object.assign(r.barriers.at(-1), { w: 1, h: .8 });
    },
    note(nid, x, y, speaker, pages, kind = "note", prompt = "read it", see = {}) {
      f.fixture(kind, x, y, "read_" + nid, { deviceId: nid, ...see });
      if (kind !== "wallnote") r.barriers.push({ kind: "fitting", x, y, w: 1, h: .7 });
      r.interactables.push({ id: nid, dialogue: nid, name: speaker, prompt, x, y: y + .5, w: 1.4, d: 1, ...see });
      const lines = pages.map(text => Array.isArray(text) ? { speaker: text[0], text: text[1] } : { speaker, text });
      r.conversations[nid] = { variants: [{ when: { ["read_" + nid]: false }, lines, set: { ["read_" + nid]: true, inn_lore: { add: 1 } } }, { lines }] };
    },
    // `from` is x, y, dx, dy: footprints that walk into the wall.
    veil(flag, cells, from, hides, line) { r.inn.veils.push({ flag, cells, from, hides, line }); },
    spoon(n, x, y, see = {}) {
      f.device("spoon_" + n, x, y, "spoon", "take the silver spoon", { flag: null, control: "spoon", spoon: "spoon_" + n }, see);
      Object.assign(r.barriers.at(-1), { w: .8, h: .5 });
    },
    chest(cid, x, y, bundle, coins, see = {}) { f.device(cid, x, y, "chest", "open the chest", { bundle, coins }, see); },
    decor(name, x, y, dw = 1.6, dh = .8) { r.inn.decor.push([name, x, y]); if (dw) r.barriers.push({ kind: "furniture", x, y: y - dh / 2, w: dw, h: dh }); },
    bed(x, y, color) { r.inn.beds.push([x, y, color]); r.barriers.push({ kind: "furniture", x, y, w: 1.8, h: 2.4 }); },
    crew(area, tag, requires, ...members) {
      const { rect } = plan.chambers.find(c => c.id === area);
      return members.map(([kind, x, y], i) => { const eid = `${id}_${area}_${tag}_${i}`; r.enemies.push({ id: eid, kind, x, y, zone: rect, ...(requires && { requires }), sight: 8 }); return eid; });
    },
    fight(spec) { const { rect } = plan.chambers.find(c => c.id === spec.area); r.inn.fights.push({ room: rect, rect: spec.inset ? [rect[0] + spec.inset[0], rect[1] + spec.inset[1], rect[2] - spec.inset[2], rect[3] - spec.inset[3]] : rect, waves: [], ...spec, waves: (spec.waves || []).map((wave, n) => wave.map(([kind, x, y], i) => ({ id: `${id}_${spec.flag}_w${n}_${i}`, kind, x, y }))) }); },
    round(cx, cy, radius, [l, t, rr, b]) { for (const [x, y] of box(l, t, rr, b)) if (Math.hypot(x + .5 - cx, y + .5 - cy) > radius) solids.push([x, y, x + 1, y + 1]); },
    lights(...at) { api.lit = at; },
    done(...more) { f.finish(...solids, ...more); r.lights = api.lit || []; return r; }
  };
  return api;
}

// ======================================================= Front of House
function frontOfHouse() {
  const f = storey(1, "inn_1", "Front of House", 96, 74, [48, 69], [
    ["porch", "The Doorstep", 42, 64, 54, 71], ["tap", "The Taproom", 34, 47, 62, 60],
    ["snug", "The Snug", 19, 49, 29, 58], ["secret_hole", "The Priest’s Hole", 21, 41, 28, 46],
    ["cloak", "Cloakroom", 66, 50, 75, 58], ["wheel", "The Turning Hall", 37, 19, 59, 41],
    ["scullery", "Scullery", 64, 24, 75, 36], ["larder", "Cold Larder", 64, 13, 76, 20],
    ["pantry", "The Pantries", 80, 8, 93, 22], ["coop", "Hen House", 79, 26, 93, 38], ["smoke", "Smokehouse", 64, 40, 76, 46],
    ["gallery", "The Long Gallery", 12, 27, 32, 33], ["stairs", "Back Stairs", 2, 25, 9, 36],
    ["trophy", "Trophy Room", 14, 13, 27, 23], ["secret_closet", "Painter’s Closet", 9, 38, 19, 44],
    ["lift", "Dumbwaiter", 43, 5, 53, 13]
  ], [
    ["porch", "tap", [46, 60, 50, 64]], ["tap", "wheel", [46, 41, 50, 47], [46, 40, 50, 41]],
    ["tap", "snug", [29, 52, 34, 56]], ["snug", "secret_hole", [23, 46, 25, 49]], ["tap", "cloak", [62, 52, 66, 56]],
    ["wheel", "scullery", [58, 28, 64, 32]], ["wheel", "gallery", [32, 28, 38, 32]], ["wheel", "lift", [46, 13, 50, 20]],
    ["scullery", "larder", [67, 20, 71, 24]], ["larder", "pantry", [76, 15, 80, 19]], ["pantry", "coop", [85, 22, 89, 26]],
    ["coop", "scullery", [75, 29, 79, 33]], ["scullery", "smoke", [67, 36, 71, 40]], ["smoke", "cloak", [69, 46, 73, 50]],
    ["gallery", "stairs", [9, 28, 12, 32]], ["gallery", "trophy", [19, 23, 23, 27]], ["gallery", "secret_closet", [17, 33, 19, 38]]
  ]);
  const { r, plan, inn, door, bell, note, veil, spoon, chest, decor, crew, fight, device, fixture, stairs, round, solids, posts } = f;
  Object.assign(plan.finishes, { porch: 0, tap: 1, snug: 1, cloak: 1, wheel: 3, scullery: 0, larder: 2, pantry: 1, coop: 1, smoke: 0, gallery: 3, trophy: 3, lift: 3 });

  // The Doorstep. The joke starts here and lands at the very end.
  note("sign", 45, 66, "Painted sign", ["THE LONG WAY DOWN\nFood, Beds, Stabling. Est. before the hill.", "Rooms available. Rooms ALWAYS available. If full, one moment, and we shall dig."]);
  note("knocker", 51, 66, "Card on the door", ["If nobody answers, knock harder. Mr Quill is likely below.", ["Jim", "‘Below.’ It’s a doorstep. What’s below a doorstep?"]]);
  decor("barrel-reinforced-intact", 43.5, 69.6, 1.6); decor("barrel-reinforced-intact", 52.5, 69.6, 1.6);

  // The Taproom teaches bells, marks and sleeping guests in one go.
  note("ledger", 39, 50, "Landlord’s ledger", [
    "Tonight: full. Dug two more rooms.", "Tuesday: full. Dug a corridor so guests have somewhere to complain about the rooms.",
    "Nan says stop. But there’s knocking, from underneath. Somebody down there wants a bed."]);
  note("rules", 57, 50, "House rules", [
    "One pull of the bell for last orders, one for breakfast. The whole house keeps the same bell.",
    "Doors with the SUN are for daytime. Doors with the MOON are for after.", "Guests are to be left asleep. After last orders this is at your own risk."]);
  bell("tap_bell", 48, 49.5);
  decor("brewery-hearth-a", 36, 49.5, 2.4); decor("brewery-tapped-barrel-a", 52.5, 49.2, 1.4); decor("brewery-tapped-barrel-a", 43.5, 49.2, 1.4);
  decor("supply-shelf-stocked", 60, 49.4, 2.2); posts("pillar", [40, 55], [56, 55]);
  const regulars = crew("tap", "regular", "tap_done_on", ["shambler", 38, 54], ["shambler", 44, 57], ["shambler", 53, 57], ["grunt", 58, 54]);
  fight({ area: "tap", flag: "tap_done", trigger: "inn_rung", asleep: regulars, waves: [], start: "The regulars look round. Then they get up.", done: "Last orders. The way north is a moon door." });
  door("tap_n", 48, 44.5, 4, 1, { ...NIGHT, tap_done: true, inn_busy: false }, "moon");
  door("tap_s", 48, 62.5, 4, 1, { inn_busy: false }, null, "bolt");
  door("tap_w", 31.5, 54, 1, 4, { ...DAY, inn_busy: false }, "sun");
  door("tap_e", 64.5, 54, 1, 4, { inn_busy: false }, null, "bolt");

  // The Snug: the map, a cupboard that wants six spoons, and a wall that isn't.
  device("inn_1_plan", 21, 51, "desk", "take the architect’s drawing", { message: "Plan of Front of House · Check the Journal’s floor map." });
  note("snugnote", 21.5, 55.5, "Carved into the table", ["A HORSE STOOD HERE. Ask anybody.", ["Jim", "Now that’s what I call a legacy."], "Under it, smaller: Fr. Molloy hid behind the north wall for eleven days in ’98. It was never a wall."]);
  device("spoon_case", 27, 51, "case", "try the glass cupboard", { flag: "spoon_case", when: { inn_spoons: { ">=": 6 } }, lockedMessage: "Six spoon-shaped hollows in velvet. A card: ‘Nan’s. NOT for soup.’",
    message: "Six spoons, home at last. Behind them, in Nan’s hand: ‘Tell him the knocking is the front door, the daft article.’", bundle: ["oak_stave", "iron_band", "fresh_foam_refill"], coins: 60 });
  veil("found_hole", [[23, 46, 25, 49]], [24, 51.4, 0, -1], ["secret_hole"], "Jim leans on the wall and falls through it.");
  spoon(1, 22.6, 43, { revealWhen: "found_hole" });
  note("priest", 26, 43, "Scratched in plaster", ["Day 9. The landlord digs all night. I have started to hope he is digging toward me.", "Day 11. He is not."], "note", "read the scratches", { revealWhen: "found_hole" });

  note("coats", 72, 52, "Lost property book", ["One umbrella. One left boot. One goose, answers to Doug. Doug has been claimed. Doug has claimed the umbrella."]);
  decor("supply-shelf-stocked", 68, 51.8, 2.2); chest("cloak_chest", 73, 55.5, ["pub_pretzel", "fresh_foam_refill"], 4);

  // The Turning Hall. Four landings, one bridge, and a drop that is worth taking.
  round(48, 30, 10.9, [37, 19, 59, 41]);
  inn.turn = { x: 48, y: 30, outer: 8 };
  for (const [x, y] of box(37, 19, 59, 41)) {
    const dx = Math.abs(x + .5 - 48), dy = Math.abs(y + .5 - 30), d = Math.hypot(dx, dy);
    if (d > 10.9 || d < 3 || (dx < 2.6 && dy > 7.9) || (dy < 2.6 && dx > 7.9)) continue;
    inn.chasm.push([x, y]);
  }
  const crank = (cid, x, y) => { device(cid, x, y, "innwheel", "turn the bridge", { flag: null, control: "turn" }); Object.assign(r.barriers.at(-1), { w: 1, h: .7 }); };
  crank("crank_s", 46.4, 39.6); crank("crank_e", 57.6, 28.3); crank("crank_w", 38.4, 28.3); crank("crank_n", 46.4, 21.2); crank("crank_mid", 48, 28.6);
  note("wheelnote", 49.8, 40.2, "Brass plate", ["TURNING BRIDGE. By Order. One way or the other, never both.", "The management does not accept that anything is down there."], "wallnote");
  device("hall_drop", 50.2, 31.6, "drop", "jump where the rail is broken", { to: { room: "inn_2", x: 48, y: 37.2, set: { took_drop: true } } });
  r.barriers.pop();

  // Kitchens: a bell out of reach, then the same bell's other half.
  bell("scullery_bell", 73.5, 25.6);
  inn.chasm.push(...box(71, 24, 75, 28).filter(([x, y]) => !(x === 73 && y < 27)));
  note("shout", 66, 25.6, "Chalk on a slate", ["Bell’s across the drain since the floor went. If you can’t reach a thing, throw your drink at it. — Cook"]);
  decor("brewery-copper-vat-a", 66, 34.6, 2.4); decor("supply-shelf-stocked", 72.5, 35, 2.2);
  door("scul_n", 69, 22, 4, 1, DAY, "sun"); door("scul_s", 69, 38, 4, 1, NIGHT, "moon");
  crew("scullery", "guest", "inn_night", ["grunt", 70, 32]);
  bell("larder_bell", 66, 15); door("lard_e", 78, 17, 1, 4, NIGHT, "moon");
  note("larder", 74, 14.4, "Butcher’s bill", ["To Mr C. Quill: 40 hams, delivered DOWN. Charged as up. My boy has not come back.", "PS he has come back. He says he liked it."]);
  decor("supply-sacks-closed", 73, 19.4, 1.8); decor("barrel-reinforced-intact", 65.2, 19, 1.6);
  solids.push([83, 11, 84, 22], [88, 8, 89, 18], [84, 14, 86, 15], [91, 13, 93, 14]);
  crew("pantry", "guest", "inn_night", ["shambler", 86, 10.5], ["swarmer", 91, 17], ["swarmer", 90, 20]);
  chest("pantry_chest", 91, 10, ["pub_pretzel", "hops", "water"], 6);
  note("recipe", 81, 20.6, "Stained recipe", ["Quill’s Bottomless Stew. Take one pot. Remove the bottom.", ["Jim", "I’ve paid money for worse."]]);
  decor("dusty-bookshelf-stocked", 82, 9.6, 2.2);

  const hens = crew("coop", "hen", "coop_done_on", ["swarmer", 82, 34], ["swarmer", 84, 35], ["swarmer", 88, 35], ["swarmer", 90, 34], ["swarmer", 86, 36]);
  fight({ area: "coop", inset: [1, 2, 1, 1], flag: "coop_done", asleep: hens, start: "Five hens. Ten eyes.", waves: [[["rooster", 86, 29.5]]], lines: ["And there’s himself."], done: "The hens lose interest. Something brass is glinting in the straw." });
  device("key_day", 91, 28.4, "sunkey", "lift the brass sun from the nest", { when: { coop_done: true }, lockedMessage: "Not while they’re watching.", message: "The Day Half: a brass sun. One of a pair, by the look of its edge." });
  door("coop_n", 87, 24, 4, 1, { inn_busy: false }, null, "bolt"); door("coop_w", 77, 31, 1, 4, { coop_done: true, inn_busy: false }, null, "bolt");
  note("hens", 80.4, 28.4, "Nailed up", ["They were here before the inn. We dug round them."], "note", "read it");

  bell("smoke_bell", 74.4, 41.6); spoon(2, 65.6, 41.6);
  note("smokenote", 70, 41.4, "Soot on the wall", ["Mr Bartley McCask, cellarman, is NOT to be told he can’t. We are out of barrels. We are nearly out of cellar. — N. Quill"]);
  device("cloak_bolt", 66, 45, "lever", "draw the bolt to the Cloakroom", { message: "Bolt drawn · A quicker way back to the Taproom." });
  door("smoke_s", 71, 48, 4, 1, { cloak_bolt: true, inn_busy: false }, null, "bolt");

  // The Long Gallery: portraits, a barred fight, and one frame hung on nothing.
  note("quill", 28.5, 27.4, "Portrait, brass plate", ["CORNELIUS QUILL, Founder. Painted from below, at his request."], "portrait", "look at the portrait");
  note("nan", 17.6, 27.4, "Portrait, brass plate", ["NAN QUILL. She is looking straight across the room at a bare bit of wall, like she knows something about it."], "portrait", "look at the portrait");
  note("bart", 14, 27.4, "Portrait, brass plate", ["B. McCASK, Cellarman of the Year. The frame has been head-butted.", "Someone has written beneath: he only charges at what he can see. Stand in front of something."], "portrait", "look at the portrait");
  veil("found_closet", [[17, 33, 19, 38]], [18, 30.6, 0, 1], ["secret_closet"], "The bare wall is paint. Very good paint.");
  spoon(3, 15, 40, { revealWhen: "found_closet" });
  note("painter", 11, 40, "Unfinished canvas", ["Commissioned to paint a wall. On a gap. ‘So the guests don’t worry.’ I am the best paid man in this inn and nobody will ever see my work."], "note", "look at the canvas", { revealWhen: "found_closet" });
  chest("closet_chest", 12.5, 42.6, ["iron_band", "pub_pretzel"], 10, { revealWhen: "found_closet" });
  fight({ area: "gallery", inset: [2, 0, 3, 0], flag: "gallery_done", start: "The doors bar themselves. ‘Tickets, please.’", waves: [[["grunt", 16, 30], ["grunt", 26, 29], ["swarmer", 20, 31]], [["brewhand", 15.5, 30], ["shambler", 26, 31]]], lines: ["Two ushers and a hen.", "The Night Porter would like a word."], done: "The doors unbar. No refunds." });
  door("gal_e", 34, 30, 1, 4, { inn_busy: false }, null, "bolt"); door("gal_w", 10.5, 30, 1, 4, { gallery_done: true, inn_busy: false }, null, "bolt");
  door("gal_n", 21, 25, 4, 1, { ...NIGHT, inn_busy: false }, "moon");
  chest("trophy_chest", 25, 15.6, ["fresh_foam_refill", "pub_pretzel"], 8);
  note("trophy", 16, 15.4, "Under an empty plinth", ["‘Largest Hole Dug By One Man, 11th Year Running.’ The trophy fell through the floor. They gave him another one for it."]);
  device("trophy_drop", 24, 20, "drop", "jump in after the trophy", { to: { room: "inn_2", x: 28, y: 25.4, set: { found_linen: true } } });
  r.barriers.pop();
  crew("trophy", "guest", "inn_night", ["shambler", 19, 17]);

  stairs("Down", 5.5, 28, { room: "inn_2", x: 5.5, y: 32.5 });
  bell("stairs_bell", 4, 34.5);

  // Two halves of one emblem open the way to the bottom.
  door("great", 48, 16.5, 4, 1, { key_day: true, key_night: true }, "both", "seal");
  note("greatnote", 44.6, 20.4, "Cut over the arch", ["DAY AND NIGHT, IN ONE HAND. Then ring for the dumbwaiter."], "wallnote");
  stairs("Down", 48, 7, { room: "inn_3", x: 48, y: 11 });
  note("lift", 45, 9.6, "Dumbwaiter card", ["Weight limit: two trays, or one Mr McCask with nothing in his hands."]);

  inn.checkpoints.push({ rect: [42, 64, 54, 71], at: [48, 67.5] }, { rect: [46, 38, 50, 44], at: [48, 41.5] }, { rect: [58, 28, 66, 32], at: [62, 30] },
    { rect: [85, 22, 89, 26], at: [87, 23.2] }, { rect: [32, 28, 38, 32], at: [35.8, 30] }, { rect: [2, 25, 9, 36], at: [7, 31.5] }, { rect: [43, 5, 53, 14], at: [48, 11] });
  f.lights([44, 47], [52, 47], [35.5, 47], [60.5, 47], [45, 64], [51, 64], [20, 49], [28, 49], [43, 21.6], [53, 21.6], [65, 24], [75.4, 13], [68, 13], [81, 8], [91, 8], [80, 26], [92, 26], [67, 40], [15.8, 27], [25.5, 27], [30.5, 27], [3, 25], [8, 25], [15, 13], [26, 13], [44, 5], [52, 5], [74, 50]);
  r.playerStart = { x: 48, y: 69 };
  r.hints = [
    ["inn_end", "You found the bottom. It was the front door."],
    ["key_both", "Day and Night in one hand. Turn the bridge north and open the great door."],
    ["key_night", "The Night Half is in hand. The Day Half is with the hens: past the Scullery, the Larder and the Pantries."],
    ["key_day", "The Day Half is in hand. The Night Half is on the floor below. Take the Back Stairs west, or jump."],
    ["tap_done", "Two halves of an emblem open the great door north of the bridge. East for the kitchens, west for the stairs."],
    ["inn_rung", "Settle the regulars."]];
  r.hint = "An inn with no upstairs. There is a bell behind the bar.";
  r.rules.push({ flag: "key_both", when: { key_day: true, key_night: true }, message: "Two halves, one emblem. The great door north of the bridge." });
  r.cues = [{ id: "inn_welcome", x: 48, y: 68, w: 10, h: 6, when: { inn_end: false }, keys: "The Long Way Down.", pad: "The Long Way Down." },
    { id: "inn_return", x: 48, y: 68, w: 10, h: 6, when: { inn_end: true }, keys: "Up the last stair, and out. It’s the front door.", pad: "Up the last stair, and out. It’s the front door." }];
  r.completeHint = "You reached the bottom, which was the front door. Read the sign on the Doorstep.";
  r.conversations.sign.variants.unshift({ when: { inn_end: true }, lines: [
    { speaker: "Painted sign", text: "The back of the sign. You never look at the back of a sign." }, { speaker: "Painted sign", text: "TOLD YOU." },
    { speaker: "Jim", text: "All that way down, and it was him knocking on his own front door." }, { speaker: "Jim", text: "I’ll need a drink. Conveniently." }] });
  return f.done();
}

// ======================================================= The Guest Halls
function guestHalls() {
  const f = storey(1, "inn_2", "The Guest Halls", 90, 74, [5.5, 32.5], [
    ["stairs", "Back Stairs", 2, 25, 9, 36], ["west", "West Hall", 16, 12, 20, 56], ["south", "South Hall", 20, 52, 74, 56], ["east", "East Hall", 74, 12, 78, 56],
    ["north", "North Hall", 20, 12, 74, 16],
    ["room1", "Room 1", 21, 3, 31, 9], ["room2", "Room 2", 34, 3, 44, 9], ["room3", "Room 3", 53, 3, 62, 9], ["room4", "Room 4", 65, 3, 75, 9],
    ["room5", "Room 5", 21, 60, 31, 67], ["room6", "Room 6", 34, 60, 44, 67], ["room7", "Room 7?", 47, 60, 58, 67], ["room8", "Room 8", 62, 60, 72, 67],
    ["ball", "Wedding Breakfast", 23, 34, 37, 49], ["secret_linen", "Linen Store", 23, 19, 34, 28], ["well", "Under the Bridge", 38, 20, 58, 40],
    ["bells", "Servants’ Bells", 61, 19, 71, 31], ["baths", "The Baths", 61, 36, 71, 48], ["secret_wardrobe", "Behind the Coats", 76, 60, 85, 68]
  ], [
    ["stairs", "west", [9, 28, 16, 32]], ["north", "room1", [25, 9, 28, 12]], ["north", "room2", [38, 9, 41, 12]], ["north", "room3", [56, 9, 59, 12]], ["north", "room4", [69, 9, 72, 12]],
    ["south", "room5", [25, 56, 28, 60]], ["south", "room6", [38, 56, 41, 60]], ["south", "room7", [51, 56, 54, 60]], ["south", "room8", [66, 56, 69, 60]],
    ["west", "ball", [20, 40, 23, 44]], ["west", "secret_linen", [20, 22, 23, 24]], ["well", "south", [46, 39, 50, 52]],
    ["bells", "east", [71, 23, 74, 27]], ["baths", "east", [71, 40, 74, 44]], ["east", "east", [78, 32, 85, 36]], ["room8", "secret_wardrobe", [72, 63, 76, 65]]
  ]);
  const { r, plan, inn, door, bell, note, veil, spoon, chest, decor, bed, crew, fight, device, stairs, round, solids, posts } = f;
  Object.assign(plan.finishes, { west: 1, south: 1, east: 1, north: 1, ball: 3, well: 0, bells: 1, baths: 2, room1: 1, room2: 1, room3: 1, room4: 1, room5: 1, room6: 1, room7: 3, room8: 1 });

  stairs("Up", 5.5, 28, { room: "inn_1", x: 5.5, y: 31.8 });
  note("halls", 11.5, 28.4, "Framed notice", ["GUEST HALLS. Rooms 1 to 8. There is no Room 7. Guests asking for Room 7 will be shown to it."], "wallnote");
  device("inn_2_plan", 7.4, 34.4, "desk", "take the fire drill", { message: "Plan of the Guest Halls · Check the Journal’s floor map." });
  bell("west_bell", 18, 14); bell("east_bell", 76, 53.6);
  crew("west", "guest", "inn_night", ["shambler", 18, 22], ["shambler", 18, 46]);
  crew("south", "guest", "inn_night", ["grunt", 36, 54], ["shambler", 60, 54]);
  crew("east", "guest", "inn_night", ["grunt", 76, 20], ["brewhand", 76, 46]);

  // Four complaints, four ropes. Each rope learns its hour once its complaint is read.
  note("c1", 23, 4.6, "Room 1, complaints card", ["TEN PAST NINE. I asked for a sea view. I was given a shovel."]);
  note("c3", 60, 4.6, "Room 3, complaints card", ["MIDNIGHT. There is someone knocking under my floor. It is very polite."]);
  note("c5", 23, 61.6, "Room 5, complaints card", ["NINE O’CLOCK. My room was a corridor when I went to dinner."]);
  note("c8", 64, 61.6, "Room 8, complaints card", ["HALF PAST NINE. The wardrobe goes back further than I’m comfortable with."]);
  note("r2", 36, 4.6, "Room 2, guest book", ["Slept well. Woke up a floor lower. Would dig again.", "Below it: ‘An obliging sort of place. I asked if there was anything else I could help with and they gave me a mop.’ — C."]);
  note("r6", 36, 61.6, "Room 6, laundry list", ["1 shirt. 1 good collar. 1 pair unmentionables, embroidered M. NOT MINE. Found in the pillow.", ["Jim", "Melvin. How did you even get down here?"]]);
  note("r4", 73, 4.6, "Room 4, door hanger", ["DO NOT DISTURB. I have finally got them all to sleep."]);
  for (const [n, x, y] of [[1, 29, 5], [2, 42, 5], [3, 55, 5], [4, 67.4, 5], [5, 29, 62], [6, 42, 62], [8, 70, 62]]) decor(n % 2 ? "dusty-bookshelf-stocked" : "scroll-cabinet-stocked", x, y, 2);
  [[29.6, 7.2, "#7a3f5c"], [42.6, 7.2, "#3f6a5a"], [54.4, 7.2, "#454f7a"], [73.8, 7.2, "#8a5a2c"], [29.6, 65.2, "#454f7a"], [35.4, 65.2, "#7a3f5c"], [63.4, 65.2, "#3f6a5a"], [49, 65.2, "#2f3350"]].forEach(b => bed(...b));
  crew("room4", "kids", "inn_night", ["swarmer", 68, 7], ["swarmer", 70, 7.6], ["swarmer", 72, 7], ["swarmer", 70, 6]);
  chest("room4_chest", 66.6, 7.6, ["fresh_foam_refill", "iron_band"], 12);
  crew("room6", "guest", "inn_night", ["shambler", 39, 64]); chest("room6_chest", 42, 65.6, ["pub_pretzel", "pub_pretzel"], 3);
  chest("room2_chest", 36, 7.4, ["hops", "water"], 5);

  inn.ropes = { flag: "ropes_done", order: ["5", "1", "8", "3"] };
  ["1", "3", "5", "8"].forEach((n, i) => device("rope_" + n, 62.8 + i * 2.2, 21, "rope", "pull the rope for Room " + n, { flag: null, control: "rope", rope: n }));
  note("bellrule", 70, 28.4, "Housekeeper’s rule", ["Four guests have rung and nobody’s gone. Answer them in the order they complained, or don’t bother.", "Do that and I’ll unlock SEVEN. I don’t like seven."]);
  crew("bells", "maid", "inn_night", ["grunt", 66, 28]);
  door("seven", 80.5, 34, 1, 4, { ropes_done: true }, "seven", "bolt");
  r.exits.push({ id: "walk", x: 84, y: 34, w: 1.4, h: 4, to: { room: "inn_walk", x: 39, y: 31 } });
  note("sevennote", 77.4, 31.4, "Brass numeral", ["7. The screws are on the inside."], "wallnote");

  fight({ area: "ball", inset: [1, 1, 1, 1], flag: "ball_done", start: "The wedding party has been waiting for a guest.", waves: [[["shambler", 26, 38], ["shambler", 34, 38], ["swarmer", 30, 46]], [["grunt", 26, 45], ["grunt", 34, 45], ["lobber", 30, 36.4]], [["brewhand", 30, 37.5], ["swarmer", 26, 46], ["swarmer", 34, 46]]],
    lines: ["The groom’s side.", "The bride’s side.", "The best man has a speech."], done: "They sit back down. The South Hall gate rattles up." });
  door("ball_w", 21.5, 42, 1, 4, { inn_busy: false }, null, "bolt"); door("south_w", 21.5, 54, 1, 4, { ball_done: true }, null);
  decor("brewery-hearth-a", 30, 35.6, 2.4); posts("pillar", [26, 42], [34, 42]); chest("ball_chest", 35.4, 36, ["pub_pretzel", "fresh_foam_refill"], 15);
  note("speech", 24.6, 36, "Best man’s notes", ["Quill met Nan on a Tuesday. By Thursday he’d dug her a kitchen.", "She never asked for a big house. She asked would he ever sit down."]);

  // North Hall has fallen in. A plank makes it a circle again.
  inn.chasm.push(...box(43, 12, 53, 16));
  inn.planks.push({ flag: "north_plank", cells: box(43, 13, 53, 15) });
  device("north_plank", 54.4, 12.8, "lever", "drop the plank across", { message: "The plank slams down · The halls make a full ring." });
  note("gap", 41.6, 12.7, "Rope and a card", ["MIND THE GAP. The gap is new. So is the card."]);

  veil("found_linen", [[20, 22, 23, 24]], [17.8, 23, 1, 0], ["secret_linen"], "Half a wall, and it’s all wallpaper.");
  spoon(4, 31, 21, { revealWhen: "found_linen" });
  note("linen", 26, 21, "Pinned to a sheet", ["Count: 212 sheets, 6 spoons (WHERE), 1 trophy, dented, arrived through ceiling."], "note", "read it", { revealWhen: "found_linen" });
  chest("linen_chest", 29, 26.4, ["pub_pretzel", "hops", "water"], 8, { revealWhen: "found_linen" });

  round(48, 30, 9.9, [38, 20, 58, 40]);
  note("well", 44.6, 25, "Heap of dropped things", ["Forty-one hats. A trombone. A very surprised looking pie.", ["Jim", "So this is where it all goes."]]);
  spoon(5, 52, 24.6); device("well_rope", 48, 24, "ladder", "climb the rope", { to: { room: "inn_1", x: 48, y: 31.6 } });
  device("well_bolt", 51.6, 36.6, "lever", "draw the bolt", { message: "Bolt drawn · The South Hall is through here." });
  door("well_s", 48, 45.5, 4, 1, { well_bolt: true }, null, "bolt");
  crew("well", "drip", null, ["swarmer", 44, 32], ["swarmer", 52, 32]);
  note("quillwell", 41.6, 30, "Mr Quill’s chalk", ["The knocking is louder here. It stops when I stop. I think it is waiting for me."]);

  door("bath_e", 72.5, 42, 1, 4, NIGHT, "moon"); inn.chasm.push(...box(63, 39, 69, 45));
  inn.wet = [[63, 39, 69, 45]]; inn.knock = true;
  chest("bath_chest", 62.4, 47, ["fresh_foam_refill", "oak_stave"], 10);
  note("bath", 65, 37.4, "Invoice", ["Grandmaster Flushmore, Plumbing & Prophecy. For: one bath, 40 ft underground. Drain: ‘It drains UP. Don’t ask.’ PAID in ham."]);
  veil("found_coats", [[72, 63, 76, 65]], [69.6, 64, 1, 0], ["secret_wardrobe"], "Coats. More coats. Then no coats, and a draught.");
  spoon(6, 82, 62, { revealWhen: "found_coats" });
  note("coatsnote", 79, 62, "A lamp post, somehow", ["It isn’t snowing. Somebody has put up a sign: ‘NO.’"], "note", "look at it", { revealWhen: "found_coats" });

  // Room 7 opens from the inside.
  door("seven_n", 52.5, 58.5, 3, 1, { key_night: true }, null, "grille");
  device("key_night", 52.5, 64, "moonkey", "take the silver moon from the pillow", { message: "The Night Half: a silver moon. The door behind you isn’t locked. It never was, from this side." });
  note("seven", 49, 62, "Room 7, guest book", ["Every page is signed C. Quill. He checked in the night he heard the knocking. He has never checked out.", "Last page: ‘Bartley is down at the bottom, minding the last wall. He won’t let anyone near it. He says it’s for my own good.’"]);

  inn.checkpoints.push({ rect: [2, 25, 9, 36], at: [7, 32] }, { rect: [38, 20, 58, 40], at: [48, 34] }, { rect: [20, 40, 23, 44], at: [18.2, 42] }, { rect: [30, 52, 40, 56], at: [32, 54] }, { rect: [74, 30, 78, 38], at: [76, 34] }, { rect: [47, 60, 58, 67], at: [55, 64.5] });
  f.lights([3, 25], [8, 25], [17, 12], [30, 12], [64, 12], [77, 12], [25, 34], [35, 34], [28, 52], [44, 52], [58, 52], [70, 52], [62, 19], [70, 19], [62, 36], [70, 36], [22, 3], [30, 3], [35, 3], [43, 3], [54, 3], [61, 3], [66, 3], [74, 3], [22, 60], [30, 60], [35, 60], [43, 60], [48, 60], [57, 60], [63, 60], [71, 60]);
  r.hints = [
    ["key_both", "Both halves. Back up to the bridge: the Back Stairs, or the rope Under the Bridge. Then north."],
    ["key_night", "The Night Half is in hand. The Day Half is upstairs with the hens, east of the bridge."],
    ["ropes_done", "Door 7 is open, off the East Hall."],
    ["read_bellrule", "Four rooms left complaints cards, each with an hour on it. Pull their ropes in that order."],
    ["ball_done", "The South Hall is open. Try the rooms, and the bells at the far side."]];
  r.hint = "A ring of numbered rooms. The South Hall gate waits on the Wedding Breakfast.";
  r.rules.push({ flag: "key_both", when: { key_day: true, key_night: true }, message: "Two halves, one emblem. The great door north of the bridge, one floor up." });
  return f.done();
}

// ======================================================= The corridor to Room 7
function theWalk() {
  const W = 26, H = 18, chambers = [], passages = [], solids = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const l = i * W, t = j * H;
    chambers.push(["cross" + i + j, "A Corridor", l + 5, t + 4, l + 21, t + 14]);
    passages.push(["cross" + i + j, "cross" + i + j, [l + 11, t, l + 15, t + 4], [l + 11, t + 14, l + 15, t + H], [l, t + 7, l + 5, t + 11], [l + 21, t + 7, l + W, t + 11]]);
  }
  const f = storey(1, "inn_walk", "Corridor to Room 7", W * 3, H * 3, [39, 31], chambers, passages, {});
  const { r, plan, inn, note } = f;
  inn.walk = { cell: [W, H, W * 2, H * 2], all: [2, 2, W * 3 - 2, H * 3 - 2], lobby: { room: "inn_2", x: 79.4, y: 34 }, room: { room: "inn_2", x: 55, y: 64.5, set: { found_seven: true } } };
  plan.repeat = [W, H]; // the same tile in every copy, or the join would show
  for (const c of plan.chambers) c.visit = "inn_walk_seen"; for (const p of plan.passages) p.visit = "inn_walk_seen";
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const l = i * W, t = j * H;
    // Lamps over each way out. One of them is always dark.
    inn.lamps.push({ side: "north", x: l + 10, y: t + 4 }, { side: "west", x: l + 6, y: t + 6.4 }, { side: "east", x: l + 20, y: t + 6.4 }, { side: "south", x: l + 10, y: t + 13.6 });
    inn.decor.push(["surveyor-desk-collected", l + 13, t + 9.6]);
    r.barriers.push({ kind: "furniture", x: l + 13, y: t + 9, w: 2.6, h: .9 });
    inn.decor.push(["scroll-cabinet-stocked", l + 17.5, t + 5]); r.barriers.push({ kind: "furniture", x: l + 17.5, y: t + 4.6, w: 1.8, h: .8 });
  }
  note("walknote", W + 8, H + 5.6, "The porter’s reminder", ["To Room 7. Mr Quill found it in the dark, and the dark has never led anyone wrong.", "South is the lobby. South is always the lobby."]);
  r.hint = "It’s the same room. Mostly. South always leads back to the halls.";
  r.hints = [];
  r.keepEncounter = true;
  return f.done(...solids);
}

// ======================================================= The Dig
function theDig() {
  const f = storey(1, "inn_3", "The Dig", 96, 76, [48, 11], [
    ["start", "Dumbwaiter, Bottom", 43, 5, 53, 13], ["head", "The Pit Head", 37, 20, 59, 33], ["powder", "Powder Store", 24, 5, 37, 13], ["lampn", "North Lamp", 11, 4, 20, 13],
    ["westcut", "West Cut", 17, 20, 30, 31], ["lampw", "West Lamp", 7, 45, 21, 57], ["secret_diary", "Quill’s Bed", 2, 33, 9, 42],
    ["eastcut", "East Cut", 66, 17, 81, 31], ["lampe", "East Lamp", 75, 44, 91, 55], ["secret_vein", "The Bright Seam", 86, 22, 94, 32],
    ["shift", "The Night Shift", 36, 41, 60, 54], ["quiet", "The Quiet Room", 40, 60, 56, 69]
  ], [
    ["start", "head", [46, 13, 50, 20]], ["start", "powder", [37, 7, 43, 11]], ["powder", "lampn", [20, 8, 24, 9]],
    ["head", "westcut", [30, 24, 37, 28]], ["westcut", "lampw", [19, 31, 23, 36], [12, 34, 23, 37], [11, 34, 15, 45]], ["westcut", "westcut", [26, 31, 29, 52], [21, 49, 29, 52]],
    ["westcut", "secret_diary", [9, 38, 11, 40]],
    ["head", "eastcut", [59, 24, 66, 28]], ["eastcut", "lampe", [73, 31, 77, 36], [73, 33, 87, 36], [84, 33, 87, 44]], ["eastcut", "eastcut", [66, 31, 69, 50], [66, 47, 75, 50]],
    ["eastcut", "secret_vein", [81, 25, 86, 27]],
    ["head", "shift", [46, 33, 50, 41]], ["shift", "quiet", [46, 54, 50, 60]], ["quiet", "quiet", [46, 69, 50, 74]]
  ], { dark: true, knock: true });
  const { r, plan, inn, door, bell, note, veil, chest, decor, bed, crew, fight, device, fixture, stairs, solids, posts } = f;
  Object.assign(plan.finishes, { shift: 0, quiet: 1 });
  const nibble = (l, t, rr, b, ...cells) => solids.push(...cells.map(([x, y, w = 1, h = 1]) => [l + x, t + y, l + x + w, t + y + h]));
  stairs("Up", 48, 7, { room: "inn_1", x: 48, y: 10.4 });
  note("dig", 45, 10, "Chalk on a beam", ["No guests past this point. No guests have ever asked to be past this point.", "Three lamps to lift the Pit Head gate: north, west, east. Bring your own light. — C.Q."]);
  device("inn_3_plan", 51, 9.6, "desk", "take the scrawled map", { message: "Plan of the Dig · Check the Journal’s floor map." });

  // Pit Head: rough edges, a shaft in the middle, and the gate.
  nibble(37, 20, 59, 33, [0, 0, 3, 2], [19, 0, 3, 2], [0, 11, 4, 2], [18, 11, 4, 2], [0, 2, 1, 1], [21, 2, 1, 1]);
  inn.chasm.push(...box(44, 24, 52, 29).filter(([x, y]) => !((x === 44 || x === 51) && (y === 24 || y === 28))));
  door("pit", 48, 37, 4, 1, { lamp_n: true, lamp_w: true, lamp_e: true, inn_busy: false }, "lamps", "freight");
  crew("head", "digger", null, ["shambler", 41, 26], ["grunt", 55, 26]);
  note("pit", 53.6, 21.6, "Mr Quill’s chalk", ["They said how deep. I said how deep is the knocking."]);

  // North lamp: one barrel, two shoves, one thin wall.
  note("powder", 34.8, 6.4, "Cooper’s chalk", ["Same as ever. They stop when something stops them. That west wall won’t stop anything."]);
  solids.push([30, 5, 31, 7]);
  r.casks = { zones: [{ id: "powder", homes: [[30, 11]] }], plates: [], channels: [], posts: [], links: [], stones: [], lips: [[37, 7], [37, 8], [37, 9], [37, 10]],
    cracks: [{ gate: "powder_wall", flag: "powder_wall", message: "The wall was mostly wallpaper. And a bit of wall." }] };
  solids.push([30, 7, 31, 8]);
  f.gate("powder_wall", 22, 8.5, 4, 1, "powder_wall", "rolled");
  device("powder_bell", 26, 6.4, "handbell", "ring the barrel home", { flag: null, control: "recall", zone: "powder" });
  device("lamp_n", 13.5, 6, "innlamp", "light the lamp", { flag: null, control: "lamp", lamp: "lamp_n" });
  chest("lampn_chest", 17.5, 11, ["pub_pretzel", "fresh_foam_refill"], 6);

  // West: diggers in the dark, a loop, and Mr Quill's own bed.
  nibble(17, 20, 30, 31, [0, 0, 2, 3], [11, 0, 2, 2], [0, 8, 2, 3], [5, 4, 2, 2], [8, 7, 1, 2]);
  crew("westcut", "digger", null, ["shambler", 20, 28], ["shambler", 27, 22], ["swarmer", 24, 29]);
  nibble(7, 45, 21, 57, [0, 0, 3, 2], [11, 0, 3, 3], [0, 10, 3, 2], [6, 5, 2, 2]);
  crew("lampw", "digger", null, ["brewhand", 14, 53], ["grunt", 10, 50]);
  device("lamp_w", 9, 49, "innlamp", "light the lamp", { flag: null, control: "lamp", lamp: "lamp_w" });
  chest("lampw_chest", 18.6, 54.6, ["pub_pretzel", "iron_band"], 8);
  note("westnote", 20.6, 35, "Scratched arrow", ["An arrow pointing west, at solid rock. Under it: ‘Bed.’"], "note", "look closer");
  veil("found_bed", [[9, 38, 11, 40]], [13.2, 39, -1, 0], ["secret_diary"], "Solid rock, if you don’t push it.");
  note("diary", 5, 35, "Mr Quill’s diary", ["I thought if there was always one more room, she’d never have a reason to leave.", "Nan left a note on the pillow. It says: ‘I’m only upstairs. I’ve been upstairs the whole time. Come up.’", "I will. I’ll just see who’s knocking first.", ["Jim", "Ah, Cornelius."]], "note", "read the diary", { revealWhen: "found_bed" });
  bed(3.4, 39.6, "#5b4a7a");
  chest("bed_chest", 7, 40.4, ["oak_stave", "pub_pretzel", "fresh_foam_refill"], 25, { revealWhen: "found_bed" });

  // East: lobbers over a gap, a loop, and a seam worth finding.
  nibble(66, 17, 81, 31, [0, 0, 2, 2], [13, 0, 2, 2], [0, 12, 2, 2], [9, 3, 1, 3]);
  inn.chasm.push(...box(72, 21, 80, 24));
  crew("eastcut", "digger", null, ["lobber", 76, 19], ["grunt", 77, 28], ["swarmer", 70, 20]);
  nibble(75, 44, 91, 55, [0, 0, 3, 2], [13, 0, 3, 1], [13, 9, 3, 2], [7, 4, 2, 2]);
  crew("lampe", "digger", null, ["shambler", 80, 52], ["shambler", 86, 51], ["lobber", 88, 48]);
  device("lamp_e", 78, 48, "innlamp", "light the lamp", { flag: null, control: "lamp", lamp: "lamp_e" });
  chest("lampe_chest", 84.6, 53, ["pub_pretzel", "iron_band"], 8);
  note("eastnote", 79, 26.4 - 1.8, "A draught", ["The rock here is warm. And there’s light coming through it. Just a hair of it."], "note", "feel the wall");
  veil("found_vein", [[81, 25, 86, 27]], [78.6, 26, 1, 0], ["secret_vein"], "Not rock. A curtain, painted by the same fella.");
  chest("vein_chest", 90, 25, ["fresh_foam_refill", "oak_stave", "iron_band"], 40, { revealWhen: "found_vein" });
  note("vein", 92, 29, "A small brass plaque", ["Congratulations on finding the bit he was actually proud of. It’s a pane of glass, forty feet under. There’s nothing outside it. Lovely light, though."], "note", "read it", { revealWhen: "found_vein" });

  fight({ area: "shift", inset: [1, 1, 1, 1], flag: "shift_done", start: "Every pick in the place goes quiet at once.", waves: [[["grunt", 41, 45], ["grunt", 55, 45], ["shambler", 48, 51]], [["lobber", 39.6, 51], ["lobber", 56.4, 51], ["swarmer", 48, 44]], [["brewhand", 42, 47], ["grunt", 54, 47]]],
    lines: ["First shift.", "Second shift. Mind your head.", "The foreman, and his apology."], done: "Shift’s over. It’s very quiet down here now." });
  door("shift_n", 48, 39.4, 4, 1, { inn_busy: false }, null, "bolt"); door("shift_s", 48, 57, 4, 1, { shift_done: true, inn_busy: false }, null, "bolt");
  nibble(36, 41, 60, 54, [0, 0, 3, 1], [21, 0, 3, 1], [0, 12, 3, 1], [21, 12, 3, 1]); posts("pillar", [42, 49], [54, 49]);

  // A breath before the bottom.
  device("quiet_spring", 43, 62.4, "rest", "sit by the fire a minute", { flag: null, control: "rest" });
  decor("brewery-hearth-a", 48, 61.6 + .2, 2.4);
  chest("quiet_chest", 53.6, 62.4, ["pub_pretzel", "pub_pretzel", "fresh_foam_refill"], 10);
  note("contract", 43, 66, "Terms of employment", ["Between C. Quill and B. McCask, cellarman. Duties: mind the last wall. Let nobody through it. Do NOT let Mr Quill through it.",
    "He takes no notice of being hit. He takes a lot of notice of falling over.", "In the margin, a neat hand: ‘He means well. Roll his barrels back to him. — Nan’"]);
  note("knocking", 44, 60.4, "Listen", ["Knock. Knock. Knock.", "It comes up through the stone from somewhere past the cellar. It is, now that you hear it properly, extremely patient."], "wallnote", "put an ear to the wall");
  r.exits.push({ id: "bottom", x: 48, y: 73, w: 4, h: 1.4, to: { room: "inn_boss", x: 17, y: 28.5 } });

  inn.checkpoints.push({ rect: [43, 5, 53, 14], at: [48, 11] }, { rect: [46, 14, 50, 22], at: [48, 18.5] }, { rect: [30, 24, 37, 28], at: [34, 26] }, { rect: [11, 34, 15, 45], at: [13, 40] }, { rect: [59, 24, 66, 28], at: [62, 26] }, { rect: [84, 33, 87, 44], at: [85.5, 40] }, { rect: [46, 34, 50, 39], at: [48, 35] }, { rect: [40, 60, 56, 69], at: [48, 65] });
  f.lights([45, 5], [51, 5], [33, 5], [45.5, 60], [50.5, 60]);
  r.hints = [["shift_done", "South, through the Quiet Room. Rest first."], ["lamps_lit", "Three lamps lift the Pit Head gate: north, west and east."]];
  r.hint = "Three lamps to light: north, west and east. The Pit Head gate is south of the shaft.";
  return f.done();
}

function theBottom() {
  // The shared arena, plus a way out through the last wall when he falls.
  const { r, plan, gate } = kegmasterCellar([], [["cellar", "cellar", [15, 1, 19, 7]]]);
  Object.assign(r, { id: "inn_boss", name: "The Last Wall", dungeon: DUNGEON });
  plan.title = "The Long Way Down";
  plan.chambers.find(c => c.id === "porch").label = "The Last Step";
  gate("cb1_exit", 17, 5.5, 4, 1, "cb1_done");
  r.gates.at(-1).skin = "grille";
  r.exits.push({ id: "onward", x: 17, y: 2.4, w: 4, h: 1.6, to: { room: "inn_1", x: 48, y: 68.6, set: { inn_end: true } } },
    { id: "back", x: 17, y: 29.6, w: 8, h: .7, to: { room: "inn_3", x: 48, y: 71 } });
  r.lights = r.lights.filter(([x]) => x !== 17);
  r.hint = "Bartley minds the last wall. Make him stumble, then hit him.";
  r.hints = [["cb1_done", "The wall is open. North, and see who’s knocking."]];
  r.completeHint = "You reached the bottom, which was the front door.";
  return r;
}

const rooms = [frontOfHouse(), guestHalls(), theWalk(), theDig(), theBottom()];
export const longWayDown = {
  id: "claude-dungeon-2", label: "Claude Dungeon 2", start: "inn_1", rooms,
  initial: { mug_tier: 3, cb1_free: true, inn_night: false, inn_busy: false }, kit: { pub_pretzel: 3, water: 3, hops: 3 }
};
