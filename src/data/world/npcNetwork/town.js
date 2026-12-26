// Trade Town in Test Campaign 5, lived in (test5/emptyRun.js brings the road here).
//
// This borrows the Trade Town map (tradeTown.js) and never edits it: a fresh copy is
// built, emptied of its original residents, and dressed again from the story flags
// each time Jim comes through a door. So the hour, a reopened bakery or a cleared
// yard is simply a different town on the same ground, and there is nothing to undo.
//
//   flags.js   what is remembered      cast.js   who, where, when
//   talk.js    the words               speech.js words -> conversations
//   quests.js  journal and clues       town.js   the place (this file)
import { counters, stock } from "../../../sim/market.js";
import { COUNTER_ITEMS } from "../../inventory_items.js";
import { playlists } from "../../music.js";
import { furnishedRoom, recessedWindow } from "../../test5/cottages.js";
import { arrivalShot, buildTown as buildTradeTown } from "../tradeTown.js";
import { CAST, everyone, personName, whereIs, NEIGHBOURS } from "./cast.js";
import { J, N, S, VOTERS, votes } from "./talk.js";
import { conversation, marker as markFor, readStory } from "./speech.js";
import { questLog, QUESTS } from "./quests.js";
import { own, reader, watch, DAY, EVENING, NIGHT } from "./flags.js";
import { ROUTE } from "../../../sim/nightCart.js";

export { arrivalShot };
export const SQUARE = "trade_square", ARRIVED = "nn_arrived", YARD = "nn_yard", LOFT = "nn_loft";
const ART = "./assets/npc-network/", KIT = "trade-town/props/trade-";
const HOURS = ["Morning", "Evening", "After the last lamp"];

// Shelves that change with the town. New keys, so nobody else's shop is touched.
const goods = (...ids) => stock.Buy.filter(i => ids.includes(i.id));
Object.assign(counters, {
  nn_fittings_low: { name: "Fittings · Waiting on the yard", Buy: [{ id: "oak_stave", price: 6 }] },
  nn_provisions_low: { name: "General Goods · Half a shelf", Buy: goods("water") },
  nn_provisions: { name: "General Goods", Buy: [...goods("water", "pub_pretzel", "yeast_clump"), { id: "chamomile_flask", price: 3 }] },
  nn_bakery: { name: "Bakehouse", Buy: [{ id: "pub_pretzel", price: 2 }, ...goods("yeast_clump")] },
  nn_pub_unbolted: { name: "Taproom · The Unbolted is on", Buy: [...goods("pub_pretzel", "fresh_foam_refill"), { id: "stout_charge_flask", price: 4 }] }
});
Object.assign(COUNTER_ITEMS, { nn_give_pebble: "painted_pebble", nn_give_sock: "mismatched_sock", nn_give_camomile: "chamomile_flask" });

let live = null; // this page's story, once main.js has one
const storyNow = () => live;

export function buildTown(characters, options) {
  const world = buildTradeTown(characters, options);
  for (const { sheet } of Object.values(CAST)) if (sheet?.startsWith("net-")) characters["villager-" + sheet] = ART + "villager-" + sheet.slice(4) + ".png";
  for (const id of ["melvin", "mr-farty-pants"]) characters[id] ??= "./assets/sprites/" + id + ".png";
  return world;
}

// Trade Town ids kept as they are; only what's in the rooms changes.
export function dressTown(world, flags = {}, edition) {
  const has = reader(flags), phase = has.phase, town = world[SQUARE], eve = phase !== DAY;
  const glows = [];
  for (const room of Object.values(world)) { room.npcs = []; room.network = { phase }; }

  // ---- Helpers
  const say = (room, id, conv) => { room.conversations[id] = Array.isArray(conv) ? { lines: conv } : conv; };
  const look = (room, id, name, x, y, conv, prompt, w = 1.4, d = .8) => { room.interactables.push({ id, dialogue: id, name, prompt, x, y, w, d }); say(room, id, conv); };
  const use = (room, id, x, y, prompt, to, w = 1.6, d = .8) => room.interactables.push({ id, x, y, w, d, prompt, device: { to } });
  const stand = (room, file, x, y, size, solid, extra) => {
    const spec = { id: file, url: (file.includes("/") ? "./assets/" + file : ART + file) + ".png", x, y, size, ...extra };
    (room.cottage ? room.cottage.standing : room.standing).push(spec);
    if (solid) room.barriers.push({ x, y: y - solid[1] / 2, w: solid[0], h: solid[1] });
  };
  const seen = (flag, lines, after) => ({ get variants() { return live?.get("nn_" + flag) ? [{ lines: after ?? lines }] : [{ lines, set: own({ [flag]: true }) }]; } });
  const pass = (to, extra) => ({ ...to, set: { nn_phase: extra } });

  // ---- Everybody, wherever the hour finds them
  for (const id of everyone()) {
    const at = whereIs(id, flags);
    if (!at || !(world[at.room] || at.room === LOFT)) continue;
    if (at.room === LOFT) continue; // placed when the loft is built
    settle(world[at.room], id, at);
  }
  function settle(room, id, at) {
    room.npcs.push({ id: "nn_" + id, person: id, name: personName(id), character: CAST[id]?.sprite ?? "villager-" + (CAST[id]?.sheet ?? NEIGHBOURS[id][1]), x: at.x, y: at.y, facing: at.facing ?? "south", dialogue: "nn_" + id });
    say(room, "nn_" + id, conversation(id, storyNow, edition));
  }

  // ---- Doors: which are open at this hour
  const shut = { trade_court: "Locked. The loft light is off.", trade_records: "Locked. Fritz has gone home at last.", trade_coach: "Locked. There’s somebody moving about inside." };
  for (const door of town.interactables.filter(i => i.door)) {
    if (phase !== NIGHT || ["trade_pub", "trade_archive"].includes(door.id)) continue;
    delete door.door;
    door.prompt = "try the door"; door.dialogue = "nn_shut_" + door.id;
    say(town, door.dialogue, [N(shut[door.id] ?? "Locked. Everybody sensible is asleep.")]);
  }
  town.exits = [];
  say(town, "trade_arrival", { set: own({ arrived: true }), lines: [J("Wooooow. Would ye look at the size of this place!"),
    S("Mr. Farty Pants", edition ? "I’ll take Granny’s petition to the Barm House." : "I’ll see to my guild business at the Barm House."), S("Melvin", "Carters’ Hall for me. Somebody must remember these names."),
    J("And who’s moving Granny’s beer?"), S("Mr. Farty Pants", "Ask Lotte in the Taproom, west side of the square. We’ll meet you there."), J("Right. The pub it is.")] });
  const board = (x, y, text) => say(town, "trade_square_notice_" + x + "_" + y, [text]);
  board(53, 49, "Market Square. Scales, straight ahead. Taproom, west. Bakehouse, east. ");
  if (town.interactables.some(i=>i.id==="stall_malt")) {
    town.conversations.trade_square_notice_53_49.lines.push(
      "Brew supplies at the southeast stall by day. Hops and yeast there, peat at the kiln. For refills, try the Taproom.",
      "Ask at the counters to buy or sell. Fittings across the square for a stronger pack."
    );
  }
  board(27, 30, "Brewers’ Row. Beer Guild to the north. Barm House past it, for yeast. Old Coach House past that.");
  board(80, 30, "Guild Walk. Spirits to the north. Archive to the west: “Open. Please.” Carters to the east.");
  board(92, 47, has("np_done") ? "Freight Exchange. Running. Mind your back." : "Freight Exchange. Not running. Ask Niamh, or Maeve.");
  board(48, 69, "Coopers’ Court to the west. Mind the saucer.");
  board(52, 76, "River Quay. Toll one coin. Loose horses go free.");

  // ---- The scales, and the thread at the pivot
  look(town, "nn_scales", "The public scales", 56, 46.35, { get variants() {
    const now = live && readStory(live);
    return now?.("sw_done") ? [{ lines: [N("The beam settles without a quiver. Somebody has been polishing it.")] }]
      : [{ lines: [N("Nora is watching the beam. From down here you can see the pivot."), N("There’s a loop of blue thread wound round it, very neatly. The beam leans on it, only slightly."), J("That’s not standard, is it?")], set: own({ sw_pivot: true }) }];
  } }, "look closely at the scales", 3.6, .8);

  // ---- Bakehouse: sealed, then not
  const stall = town.interactables.find(i => i.id === "stall_bakery"), oven = town.interactables.find(i => i.id === "trade_bakery");
  if (has("sw_done")) {
    stall.device = { market: "nn_bakery" };
    stand(town, "kilderkin/bunting", 69, 41.4, [96, 28], null, { overhead: true });
    if (phase !== NIGHT) glows.push([69, 43.6, 3.6]);
    world.trade_bakery.interactables.find(i => i.id === "counter").device = { market: "nn_bakery" };
  } else {
    const bare = town.standing.find(s => s.id === KIT + "market-stall-rust-stocked" && s.y === 46);
    bare.id = KIT + "market-stall-rust"; // sprites are cached by id
    bare.url = "./assets/" + bare.id + ".png";
    delete stall.device;
    Object.assign(stall, { dialogue: "nn_bare", name: "Bread stall", prompt: "look at the bread stall" });
    say(town, "nn_bare", [N("Nothing but crumbs.")]);
    stand(town, "seal", 69, 44.1, [18, 14], null, { order: 45.2 });
    if (oven.door) {
      delete oven.door;
      Object.assign(oven, { dialogue: "nn_sealed", name: "Bakehouse door", prompt: "read the seal" });
      say(town, "nn_sealed", [N("SEALED FOR SHORT WEIGHT. By order of the public scales. Underneath, in flour: “SHOW ME WHERE.”")]);
    }
  }

  // ---- The freight yard: a strike, then a working day
  const yardBox = s => s.x > 78 && s.x < 106 && s.y > 40 && s.y < 47 && /crate/.test(s.id);
  if (has("np_done")) {
    const gone = town.standing.filter(yardBox);
    town.standing = town.standing.filter(s => !yardBox(s));
    town.barriers = town.barriers.filter(b => !gone.some(s => Math.abs(s.x - b.x) < .01 && Math.abs(s.y - b.y) < .6));
    stand(town, "cart-loaded", 91, 41.6, [48, 28], [2.8, 1]);
    stand(town, "cart", 82, 45.4, [48, 28], [2.8, 1]);
  } else {
    for (const [x, y] of [[88.2, 46], [90.4, 46], [92.6, 46], [96.4, 43.6]]) stand(town, KIT + "crate-stack", x, y, [32, 32], [1.75, 1]);
    stand(town, KIT + "cargo-crate", 100.8, 43.8, [24, 24], [1.3, .9]);
    stand(town, "picket", 94.4, 44.4, [22, 34], [.5, .4]);
    look(town, "nn_picket", "Picket sign", 94.4, 44.4, [N("ON STRIKE. And below: “Including the crates.” And below that: “Dinner still at six? N.” There’s no answer to that one.")], "read the sign", 1.4, .7);
  }
  const shop = (roomId, stallId, key) => {
    for (const i of [world[roomId].interactables.find(o => o.id === "counter"), town.interactables.find(o => o.id === stallId)]) if (i) { i.device = { market: key }; i.prompt = "trade · " + counters[key].name.split(" ·")[0]; }
  };
  shop("trade_fittings", "stall_fittings", has("np_done") ? "fittings" : "nn_fittings_low");
  shop("trade_provisions", "stall_provisions", has("np_done") ? "nn_provisions" : "nn_provisions_low");
  if (has("td_done")) shop("trade_pub", "stall_pub", "nn_pub_unbolted");
  if (eve) for (const i of town.interactables.filter(o => o.id.startsWith("stall_") && o.device)) { // stalls pack up at dusk
    delete i.device;
    Object.assign(i, { dialogue: "nn_packed", name: "Market stall", prompt: "look at the stall" });
  }
  say(town, "nn_packed", [N("Packed up for the night. There’s a cat asleep on the awning.")]);

  // ---- The north lane, and the gate nobody mentions
  const rows = town.terrain.rows.map(r => r.split(""));
  for (let y = 0; y < 17; y++) for (let x = 47; x < 50; x++) rows[y][x] = "p";
  town.terrain.rows = rows.map(r => r.join(""));
  town.props = town.props.filter(p => !(p.x > 45 && p.x < 52 && p.y < 16) && !(p.id.startsWith("bush") && p.x > 35.5 && p.x < 39.5 && p.y > 44 && p.y < 55)); // the cart’s way
  const open = has("yard_open");
  stand(town, "old-wayroad/props/wayroad-toll-barrier-" + (open ? "open" : "closed"), 48.5, 3.2, [80, 80], null);
  if (open) town.barriers.push({ x: 46.6, y: 2.6, w: .8, h: .8 }, { x: 50.4, y: 2.6, w: .8, h: .8 });
  else town.barriers.push({ x: 48.5, y: 1.6, w: 9, h: 3.2 });
  for (const x of [43.4, 53.6]) for (const y of [2, 5]) town.props.push({ id: "tree-oak-a", x, y });
  if (open) town.exits.push({ id: "nn_lane", x: 48.5, y: .5, w: 4, h: .8, to: { room: YARD, x: 16, y: 18.6 } });
  look(town, "nn_lane_gate", "Notice on the gate", 48.5, 3.5, open ? [N("The gate stands open. The notice says NO ROAD. Somebody has added a question mark.")]
    : seen("lane_oil", [N("NO ROAD. NEVER WAS. BY ORDER."), N("The notice is old. The hinges were oiled this week."), J("Somebody’s going to a lot of trouble over a road that never was.")]), "read the notice", 4, .8);
  if (has("so_done")) {
    for (const y of [5, 9, 13]) { stand(town, "kilderkin/lamp-lit", 46.2, y, [16, 48], [.5, .4]); glows.push([46.2, y - 1.6, 4.4]); }
    if (!eve) { stand(town, "last-coach", 54.6, 8.6, [72, 56], [4, 1.2]); look(town, "nn_coach", "The last coach", 54.6, 8.8, [N("Years of dust, and one clean window. Somebody small has wiped it to look in.")], "look at the coach", 4, 1); }
  }

  // ---- Benches: sit, and the day goes on without you
  const seat = (id, x, y) => {
    stand(town, "kilderkin/bench", x, y, [32, 20], [1.8, .6]);
    const back = { room: SQUARE, x, y: y + 1.2 };
    if (phase === DAY) use(town, id, x, y, "sit till evening", pass(back, EVENING), 1.9, .8);
    else if (phase === EVENING) use(town, id, x, y, "sit till after the last lamp", pass(back, NIGHT), 1.9, .8);
    else use(town, id, x, y, "doze till morning", pass(back, DAY), 1.9, .8);
  };
  seat("nn_bench_square", 60.4, 57.6);
  seat("nn_bench_quay", 60.4, 70.2);
  look(town, "nn_plaque", "Bench plaque", 62.2, 57.6, seen("di_plaque", [N("A little brass plate: “For those who are late.”"), J("That’s either very kind or very rude.")]), "read the plaque", .9, .8);
  stand(town, "carrots", 60.4, 77.4, [18, 12], null);
  if (has("lh_done")) { stand(town, "kilderkin/lamp-lit", 58.9, 72.4, [16, 48], [.5, .4]); look(town, "nn_horse_lamp", "Ida’s lamp", 58.9, 72.4, [N("A lamp, a bucket of water, and a card in perfect copperplate: “For the horse. Not toll business.”")], "read the card", 1.2, .7); }
  if (has("so_choice")) board(52, 76, "River Quay. Toll one coin. Below, in copperplate: “Mr. O’Body’s donation has been returned.”");

  // ---- Lamps
  for (const [x, y] of [[43, 53], [69, 53.4], [35.4, 45], [77.4, 45.4], [52.2, 60], [58.9, 66], [91, 33], [20.4, 21], [46, 26], [73.4, 21], [12, 46]]) {
    stand(town, "kilderkin/lamp" + (eve ? "-lit" : ""), x, y, [16, 48], [.5, .4]);
    if (eve) glows.push([x, y - 1.6, phase === NIGHT ? 3.2 : 4.6]);
  }
  if (eve) for (const site of town.interactables.filter(i => i.id.startsWith("trade_") && (i.door || phase === EVENING))) glows.push([site.x, site.y - 1.4, phase === NIGHT ? 3 : 2.8]);
  if (phase === NIGHT) {
    stand(town, "kilderkin/bench", 103.2, 56.4, [32, 20], [1.8, .6]);
    if (!has("lh_seen")) { town.nightCart = { to: { room: YARD, x: 16, y: 18.6, set: own({ lh_seen: true, yard_open: true, lh_start: true }) } }; town.mechanisms = true; }
  }
  town.quiet = true;
  town.network = { phase, glows, smoke: eve ? [[41, 12.4], [43, 40.4], [16, 36.4], [40, 62.4]] : [], cart: !!town.nightCart };
  if (eve) town.musicPlaylist = playlists.kilderkinEve;

  // ======================================================= Indoors
  indoors(world, flags, { look, use, stand, seen, settle, say, pass });
  world[YARD] = yard(world, flags, { look, use, stand, seen, say });
  // The compass and journal need the same lead order as Test 6 speech.
  if(edition)for(const room of Object.values(world))if(room.network)room.network.quietMoments=true;
  return world;
}

function indoors(world, flags, { look, use, stand, seen, settle, pass }) {
  const has = reader(flags), phase = has.phase, eve = phase !== DAY;
  const { trade_pub: pub, trade_beer: beer, trade_spirits: spirits, trade_records: office, trade_court: court, trade_coach: coach, trade_toll: toll, trade_archive: archive, trade_weights: scales, trade_guild: guild, trade_porter: rest } = world;
  const book = (room, lines, set) => { room.conversations[room.id + "_notice_12_6"] = { variants: [{ lines, ...(set && { set: own(set) }) }] }; };

  // Taproom: the slate, the stairs, and a table to wait at
  stand(pub, "kilderkin/slate", 14.6, 3.6, [40, 28], null);
  look(pub, "nn_slate", "The slate", 14.6, 4.4, { get variants() {
    const now = live ? readStory(live) : has, { against, forIt } = votes(now, now("so_done"));
    const why = against.filter(id => VOTERS[id]).map(id => { const r = VOTERS[id][1]; return CAST[id].name + ": " + (typeof r === "function" ? r(now) : r).toLowerCase() + "."; });
    if (now("so_done")) return [{ lines: [N("“That Ireland does exist.” There’s a smudge where a word used to be."), N(now("mo_carried") ? "CARRIED. Somebody has underlined it until the chalk broke." : "NOT CARRIED. And under it, in smaller chalk: “Yet.”")] }];
    return [{ set: own({ mo_start: true }), lines: [N("“MOTION: That Ireland does not exist.”"), N(`For, ${forIt.length}. Against, ${against.length}. In the corner: “Sausages after.”`),
      ...chunk(why, 3).map(part => N(part.join(" ")))] }];
  } }, "read the slate", 2.4, .8);
  use(pub, "nn_bed", 19.6, 5, phase === DAY ? "nap till evening" : "go up to bed", { room: pub.id, x: 19.6, y: 6.4, set: { nn_phase: phase === DAY ? EVENING : DAY } }, 1.8, .8);
  stand(pub, "ladder", 19.6, 4.4, [18, 44], null);
  pub.signs = [{ x: 8, y: 10, name: "Trade" }, { x: 19.6, y: 5.2, name: "Rooms" }];
  look(pub, "nn_table", "Under the table", 18, 10.2, seen("di_table", [N("Somebody has carved a word into the underside of the table: HOME. And an arrow."), N("Jim follows the arrow. It points at the bar."), J("Ah, he’s a man after me own heart.")]), "look under the table", 2.6, .7);

  // The two guilds, and one door with no bolt
  const doorway = (room, x, flag, lines) => { stand(room, "cellar-door", x, 4.5, [32, 40], null); look(room, "nn_door", "Cellar door", x, 5, seen(flag, lines), "look at the door", 2, .8); };
  doorway(beer, 14.8, "td_doorg", [N("Oak, iron, nine winters of dust. It won’t budge."), N("No bolt on this side. No holes where a bolt was, either."), J("So it wasn’t bolted from the beer.")]);
  doorway(spirits, 14.4, "td_doork", [N("The same door, from behind. It has a label: “Not Mine.”"), N("No bolt on this side, either."), J("And it wasn’t bolted from the spirits.")]);

  // Freight Office: eleven letters
  book(office, has("np_done") ? [N("The drawer is empty. It’s been dusted.")]
    : [N("Eleven letters, all in the same good handwriting. None of them opened."), N("They’re filed under “Weather”. The last one just says: “Fritz. Please. N.”"), J("Ah, Fritz.")], !has("np_done") && { np_letters: true, np_start: true });
  Object.assign(office.interactables.find(i => i.id.includes("notice")), { name: "The humming drawer", prompt: "open the drawer" });
  book(toll, [N("Bridge book. Tuesday, two bells: loose horse. Tuesday, two bells: loose horse. Tuesday, two bells: loose horse, looked well."), ...(has.num("lh_book") === 1 ? [N("And the last line, underlined twice: “Laden cart. No driver. I. was. right.”")] : [])]);
  book(archive, [N("Street index. Loom Lane, see Weavers’ Quarter. Coopers’ Court, see Coopers’ Court. Passenger Row, see…"), N("The rest of that line has been rubbed out.")]);
  book(scales, [N("Public tally. “Rye, 28 lb. Sack returned. Six casks, empty.” In the margin, very small: “Sloshes.”")]);
  book(guild, [N("Chalk rota. Seven carts. On Tuesdays, against the seventh, somebody has written a question mark.")]);
  book(beer, [N("Cellar slate. Turn the ice. Rinse the glasses cold. "+(has("td_done") ? "In a new hand: “Add pear.” In the old one: “Fine.”" : "Then a gap, where there used to be a second name."))]);
  book(spirits, [N("Cooper’s book. Pear spirit, two fills, a year apart. " + (has("td_done") ? "“Third fill: shared.”" : "The third line is only a date. First night of the frost."))]);

  // Coach house: the luggage, and the back way
  for (const [x, y] of [[8.4, 6.6], [15.2, 9.6]]) stand(coach, "luggage", x, y, [34, 26], [2, 1]);
  look(coach, "nn_luggage", "Eleven pieces of luggage", 8.4, 6.8, [N("Good leather, old labels, no dust. One of them has a dog’s lead looped through the handle.")], "look at the luggage", 2.2, .8);
  stand(coach, "cellar-door", 14.6, 4.5, [32, 40], null);
  if (has("yard_open")) use(coach, "nn_back", 14.6, 5, "out to the yard", { room: YARD, x: 25, y: 10.4 }, 2, .8);
  else look(coach, "nn_back", "Back door", 14.6, 5, [N("Locked. There’s a worn patch on the floor in front of it, the size of one man standing.")], "try the back door", 2, .8);

  // Porter's Rest: a pair of shoes
  look(rest, "nn_shoes", "A pair of shoes", 14, 13.4, [N(has("edda_tag") ? "The good shoes. There’s a luggage label tucked into the left one." : "By the door, a pair of very good shoes, very well polished, very out of fashion. Nobody’s size.")], "look at the shoes", 1.2, .7);

  // Coopers' Court and the loft over it
  stand(court, "ladder", 14.6, 5, [18, 44], null);
  court.interactables.push({ id: "nn_ladder", dialogue: "nn_ladder", x: 14.6, y: 5.3, w: 1.6, d: .8, prompt: "climb to the loft", door: { room: LOFT, x: 12, y: 12.5 } });
  court.signs = [{ x: 14.6, y: 5.4, name: "Loft" }];
  stand(court, "cat", 10.6, 11.4, [16, 14], [.8, .4]);
  look(court, "nn_cat", "The cat", 10.6, 11.5, seen("di_cat", [N("A cat who used to be rounder. She looks at the loft, and then at the saucer, and then at Jim."), J("I’m staying out of it.")], [N(has("ko_done") ? "She’s getting rounder again." : "She’s still cross about the milk.")]), "consult the cat", 1.2, .8);

  const loft = world[LOFT] = furnishedRoom({ id: LOFT, name: "Róisín’s Loft", parent: "trade_court", x: 14.6, y: 5.3, style: "home", items: [["brewery-barrel", 5, 6], ["brewery-barrel", 6.6, 6], ["cottage-storage-chest", 18.6, 6], [recessedWindow, 12, 3.9], ...(has.num("ko_home") === 3 ? [["cottage-bed-teal", 17.6, 10.6], ["home-knot-rug", 12, 11]] : [])] }, world.trade_court.musicPlaylist);
  loft.network = { phase };
  stand(loft, "hay", 8.6, 6.6, [40, 30], [2.2, .8]);
  stand(loft, "tally", 15.4, 3.4, [30, 16], null);
  stand(loft, "saucer", 12, 8, [14, 8], null);
  look(loft, "nn_tally", "Marks on the beam", 15.4, 4.4, seen("ko_tally", [N("Six strokes, scratched in the beam with a nail. Then a seventh that isn’t a stroke. It’s an arrow, pointing out."),
    J(has.memory.tally ? "Six and an arrow. I saw marks like those where they held me." : "An arrow to the way out. Who needs reminding of that?")]), "look at the beam", 2.2, .8);
  if (!has("ko_met")) {
    look(loft, "nn_hay", "The hay", 8.6, 6.9, [N("The hay is breathing."), J("Lovely day."), N("The hay says nothing.")], "look at the hay", 2.4, .7);
    look(loft, "nn_saucer", "An empty saucer", 12, 8.2, { choiceScope: "nn_saucer", get variants() { return [{ lines: [{ speaker: " ", text: "An empty saucer. What would he come out for?", choices: [
      { text: "Milk. It’s traditional.", again: true, lines: [N("The cat drinks it. The hay sighs.")] },
      { text: "A nice bowl of porridge.", again: true, set: own({ ko_oats: true }), lines: [N("The bowl comes back out of the hay. It comes back quickly."), J("Right. Not a porridge man.")] },
      { text: "Half a pretzel.", set: own({ ko_met: true, ko_start: true }), lines: [N("The hay stops breathing. A hand comes out, very slowly, and takes the pretzel. Then it comes back for the salt."),
        { speaker: "The hay", text: "…Say that again. “Lovely day.”" }, J("Lovely day?"), { speaker: "The hay", text: "Oh, thank God. Where in Ireland are you from?"}] },
      { text: "Nothing yet.", end: true }] }] }]; } }, "leave something out", 1.6, .8);
  }
  const eoin = whereIs("eoin", flags);
  if (eoin?.room === LOFT) settle(loft, "eoin", eoin);
}
const chunk = (list, n) => list.length ? [list.slice(0, n), ...chunk(list.slice(n), n)] : [];

// ======================================================= The Passenger Yard
// A coaching yard the town agreed to forget. Swept every Sunday.
function yard(world, flags, { look, use, stand, seen }) {
  const has = reader(flags), phase = has.phase, W = 32, H = 22, eve = phase !== DAY;
  const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) =>
    x >= 14 && x < 18 ? "p" : y >= 9 && y < 14 && x > 4 && x < 28 ? "s" : x > 6 && x < 26 && y > 5 && y < 17 ? "d" : "g").join(""));
  const room = { id: YARD, name: "The Passenger Yard", bounds: { minX: 0, minY: 0, maxX: W, maxY: H }, playerStart: { x: 16, y: 18.6 }, quiet: true,
    musicPlaylist: eve ? playlists.kilderkinEve : playlists.tradeTown, terrain: { legend: { g: "grass", d: "dirt", p: "path", s: "stone" }, rows },
    enemies: [], props: [], obstacles: [], barriers: [], standing: [], signs: [], gates: [], triggers: [], targets: [], npcs: [], interactables: [], conversations: {},
    exits: [{ id: "nn_out", x: 16, y: 21.5, w: 4, h: .8, to: { room: SQUARE, x: 48.5, y: 4.4 } }] };
  for (let x = 1; x < W; x += 3) if (x < 11 || x > 21) room.props.push({ id: "tree-oak-a", x, y: 4 });
  for (const x of [1.5, 30.5]) for (const y of [8, 12, 16, 20]) room.props.push({ id: "tree-oak-a", x, y });
  for (const x of [5, 8, 11, 21, 24, 27]) room.props.push({ id: "bush-flowering-a", x, y: 19.6 });
  room.barriers.push({ x: 6.5, y: 21, w: 13, h: 2 }, { x: 25.5, y: 21, w: 13, h: 2 }, { x: 6, y: 1.5, w: 12, h: 3 }, { x: 26, y: 1.5, w: 12, h: 3 });
  const glows = [];
  stand(room, "old-wayroad/props/wayroad-sealed-freight-arch", 16, 5.6, [96, 80], [6, 1.4]);
  stand(room, "trade-town/buildings/trade-taproom", 25, 8.6, [64, 80], [4, 3]);
  stand(room, "old-wayroad/props/wayroad-passenger-timetable", 8, 8.6, [32, 24], [1.8, .6]);
  stand(room, "pegs", 10.4, 14.4, [80, 30], [4.6, .5]);
  stand(room, "kilderkin/bench", 6.6, 11.6, [32, 20], [1.8, .6]); stand(room, "kilderkin/bench", 22, 14.6, [32, 20], [1.8, .6]);
  stand(room, "luggage", 24, 12.4, [34, 26], [2, 1]);
  for (const [x, y] of [[12.4, 8], [19.6, 8], [13, 17.4], [19, 17.4]]) { stand(room, "kilderkin/lamp" + (eve || has("so_done") ? "-lit" : ""), x, y, [16, 48], [.5, .4]); if (eve) glows.push([x, y - 1.6, 4]); }
  room.signs.push({ x: 25, y: 8.4, name: "Old Coach House" });
  if (phase === NIGHT) look(room, "nn_backdoor", "Coach house door", 25, 9.05, [N("Shut. There’s a bucket of clean water by the step, and half a carrot.")], "try the door", 1.8, .8);
  else use(room, "nn_backdoor", 25, 9.05, "into the coach house", { room: "trade_coach", x: 14.6, y: 6.2 }, 1.8, .8);

  look(room, "nn_timetable", "Passenger timetable", 8, 8.9, seen("so_timetable", [N("OUTWARD PASSENGERS. Lisdoonvarna, Tuesdays. Ballinasloe, change at Athlone. Galway, daily, weather permitting."),
    J("They’ve spelled Ballinasloe right. Nobody does that by accident."), N("Pasted over the bottom, in newer ink: GOODS ONLY.")]), "read the timetable", 2, .8);
  look(room, "nn_pegs", "Eleven pegs", 10.4, 14.7, seen("so_tags", [N("Eleven pegs and eleven luggage labels. Not a speck of dust. Eight are crossed off: “stayed”, “stayed”, “stayed, married the butcher”."),
    N("Three just say “gone below to wait”."), N("One reads “N. Farrell. Two seats.” Jim takes that one. He knows a woman who counts carts."), N("On the last peg there’s a driver’s coat, brushed. The name inside is Dieter’s.")]), "read the labels", 4.6, .8);
  look(room, "nn_arch", "The goods arch", 16, 6, has("so_done") ? seen("epilogue", [N("The arch is shut, for now. From the far side, very faint: three knocks."), N("Jim knocks back. Three times."),
    J("I hear you."), J("I’ll get the lads.")]) : seen("so_arch", [N("“GOODS ONLY. PASSENGERS REFUSED.” The ruts in front are from this week. The hinges shine."), N("There’s a hare chalked on the wood, running the wrong way. Not home. Out."),
    J(has("eoin_cell") ? "Eoin hid in a load of sacks. I wonder if they came through here." : "Half the town calls these gates fairy tales. Somebody’s been oiling this one.")]), "look at the arch", 5.4, .8);
  if (has("lh_seen")) {
    stand(room, "horse", 19.4, 10.4, [34, 32], [1.8, .7]);
    look(room, "nn_horse", "The night horse", 19.4, 10.7, seen("lh_horse", [N("There’s nobody holding the reins. There never was. She did the whole round herself, stopped at every door, and waited to be loaded."),
      J("So it IS a loose horse."), N("The brass on her collar says PUNCTUAL.")], [N("Punctual has a drink of water, on the hour.")]), "say hello to the horse", 2, .8);
  }
  room.network = { phase, glows, smoke: [] };
  return room;
}

// ======================================================= Hooks for main.js
// Called once the story exists: from here on the words read it live.
export function restoreTownLayout(room, story) {
  // A save already inside a shop predates the bridge introduction.
  if (room.id !== SQUARE && !story.get(ARRIVED)) story.apply({ [ARRIVED]: true });
  if (typeof story.get("nn_phase") !== "number") story.apply({ nn_phase: DAY });
  live = watch(story);
}
// The main job in a line, for the journal outside the town.
export function townJob(story,test6=false) { const { title, task, summary } = questLog(story.snapshot(),test6).find(q => q.main); return { title, task, summary }; }
export const hour = story => HOURS[Number(story.get("nn_phase")) || 0];
export const marker = (npc, story, showOffers=false) => npc.person && markFor(npc.person, story, showOffers);

export function where(target, flags, world) {
  if (!target) return null;
  if (!target.person) return target;
  const at = whereIs(target.person, flags), name = CAST[target.person].name;
  if (!at) return { room: "trade_pub", x: 19.6, y: 6, name: name + " is asleep. So should you be: the Taproom has a bed" };
  return { ...at, name: name + ", " + (at.room === SQUARE ? "outside" : world?.[at.room]?.name ?? "") };
}
export function goal(room, story) {
  const flags = story.snapshot(), pin = Number(story.get("nn_track")) || 0;
  const open = questLog(flags,!!room.network?.quietMoments).filter(q => q.active || (q.main && q.done && !flags.nn_epilogue)), active = open.some(q => q.n === pin) ? pin : -1;
  const shown = open.find(q => q.n === active) ?? open[0];
  return { title: shown?.title ?? "Trade Town", text: shown?.task ?? "", task: hour(story), questPicker: { active,
    choices: open.map(q => { const at = where(q.target, flags); return { title: q.title, trackingId: q.n, text: q.task, objective: true, room: at?.room, x: at?.x, y: at?.y }; }) } };
}
// Which way to go from here: through doors, up ladders, along the lane.
export function guide(world, room, story, state) {
  let version = -1, cue = null, near = null, arrived = false;
  const doorTo = id => world[SQUARE].interactables.find(i => i.id === id);
  function aim() {
    const flags = story.snapshot(), pin = Number(story.get("nn_track")) || 0;
    const quest = questLog(flags,!!room.network?.quietMoments).find(q => q.n === pin && (q.active || (q.main && !flags.nn_epilogue)));
    const to = quest && where(quest.target, flags, world);
    if (!to) return null;
    const stage = (quest.main ? "job:" : "side:") + quest.id + quest.task;
    if (to.cart) return room.id === SQUARE ? { x: ROUTE[0][0], y: ROUTE[0][1], label: to.name, stage, cart: true } : { ...room.exits[0], label: "Back outside", stage };
    if (to.room === room.id) return { x: to.x, y: to.y, label: to.name, stage };
    if (room.id === LOFT) return { ...room.exits[0], label: "Down the ladder", stage };
    if (room.id === "trade_court" && to.room === LOFT) return { x: 14.6, y: 5.6, label: "Up to the loft", stage };
    if (room.id === YARD) return to.room === "trade_coach" && flags.nn_phase !== NIGHT ? { x: 25, y: 9.4, label: "Into the coach house", stage } : { x: 16, y: 21, label: "Back down the lane", stage };
    if (room.id === "trade_coach" && to.room === YARD && flags.nn_yard_open) return { x: 14.6, y: 5.4, label: "Out the back", stage };
    if (room.id !== SQUARE) return { ...room.exits[0], label: "Back to town", stage };
    if (to.room === YARD) return flags.nn_yard_open ? { x: 48.5, y: .8, label: "Up the north lane", stage } : { ...pick(doorTo("trade_coach")), label: "Old Coach House", stage };
    return { ...pick(doorTo(to.room === LOFT ? "trade_court" : to.room)), label: to.name, stage };
  }
  const pick = i => ({ x: i.x, y: i.y });
  return player => {
    if (version !== story.version) {
      version = story.version;
      const next = aim();
      if (!cue || !next || next.stage !== cue.stage || next.x !== cue.x || next.y !== cue.y) { cue = next; near = next && { ...next, search: true }; arrived = false; }
    }
    if (!cue || !player) return cue;
    if (cue.cart && state.nightCart) { cue.x = near.x = state.nightCart.x; cue.y = near.y = state.nightCart.y; }
    arrived = Math.hypot(player.x - cue.x, player.y - cue.y) <= (arrived ? 1.9 : 1.6);
    return arrived ? near : cue;
  };
}

// ---- After somebody stops talking ----------------------------------------------
// Returns where to go if the scene moved the town along: a new hour, or people in
// this room who've just decided to be somewhere else.
export const looks = (room, flags) => {
  const has = reader(flags);
  return JSON.stringify([everyone().map(id => whereIs(id, flags)).map((at, i) => at?.room === room.id && [i, at.x, at.y]).filter(Boolean),
    room.id === LOFT && has("ko_met"), room.id === SQUARE && ["arrived", "sw_done", "np_done", "lh_done", "so_done", "yard_open"].map(has), room.id === "trade_coach" && has("yard_open")]);
};
export function afterTalk(room, story, player, before) {
  const flags = story.snapshot(), here = { room: room.id, x: player.x, y: player.y };
  if (flags.nn_meet_called && !flags.nn_so_done && !flags.nn_gathered) return { room: "trade_pub", x: 12, y: 12.2, set: { nn_phase: EVENING, nn_gathered: true } };
  if (flags.nn_so_done && !flags.nn_morning_after) return { room: "trade_pub", x: 12, y: 12.2, set: { nn_phase: DAY, nn_morning_after: true } };
  return looks(room, flags) === before ? null : here;
}
// Quests that began or finished since the last time this was asked, told once.
export function news(story) {
  const flags = story.snapshot(), out = [], told = {};
  for (const q of questLog(flags)) {
    const now = q.done ? 2 : q.active && (!q.main || flags.nn_so_start) ? 1 : 0, was = Number(flags["nn_told_" + q.id]) || 0;
    if (now <= was) continue;
    told["nn_told_" + q.id] = now;
    out.push((now === 2 ? "Finished · " : q.main ? "Main quest · " : "Side quest · ") + q.title);
  }
  if (out.length) story.apply(told);
  return out;
}
export { QUESTS };
