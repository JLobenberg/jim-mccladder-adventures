// Claude Dungeon 3 (WL): "The Temporary House". A Wild Labyrinth built out of temporary walls.
//
// PROVISIONAL LORE. Nothing here is canon until the director says so. docs/TEMPORARY_HOUSE.md
// lists what is new, what it leans on, and what it leaves open.
//
//   Who built it      Valley brewers and their neighbours, as the Halfway House: one straight road,
//                     a door at each end and a table in the middle.
//   Who changed it    The Temporary Commission, "for six weeks". They needed eighty paces to take for ever.
//   Who saved it      The mason, who hung the walls across the road on castors.
//   Who uses it now   Witnesses above. Untaxed barrels below, on the same road.
//
// src/sim/house.js runs the pieces, src/sim/porter.js the fight, and house.js on the render side draws it.
import { freightFloor } from "./freightFloor.js";
import { site } from "./sites.js";
import { trail } from "./woods.js";
import { prop } from "../dryValley.js";
import { playlists } from "../music.js";

const DUNGEON = { id: "temporary_house", style: "cellar", completion: "tr_end" };
const jack = text => ["Jim", text], biddy = text => ["Scratched in the wall", text];

// What Jim can carry out of here and show somebody. The journal lists each one as he finds it.
export const EVIDENCE = [
  ["ev_slip", "Jim’s arrival form", "Room aired on Tuesday. He was bought the pint on Thursday."],
  ["ev_cloak", "The cloakroom book", "Twelve hooded cloaks. No. 7 bought Jim his pint. No. 3 is still out, for ‘one publican’."],
  ["ev_book", "The Halfway House guest book", "Every guest written in twice. Once coming, once going home. Then only once."],
  ["ev_round", "Biddy Tansey’s round book", "Forty-one letters sent back from the Ireland road. Forty-one barrels let through."],
  ["ev_file", "Jim’s file", "Two hands disagree about whether to bury him or use him."],
  ["ev_blot", "A carbon from the dispatch desk", "One parcel, nine stone, blessed when it sneezed. A small blot where the page was turned too soon."],
  ["ev_seal", "Lead hares, by the bucket", "‘For presentation pints. Do not let the guest keep it.’ Jim kept his."],
  ["ev_mason", "The mason’s drawing", "The road still runs straight through the house. The walls across it are on castors."],
  ["ev_rota", "Three name cards", "Beds made up for the publican, the snug, and a man waiting for a bus."]
];

function wing(number, id, name, w, h, start, chambers, passages) {
  const f = freightFloor(number, name, w, h, ...start, chambers, passages), { r, plan } = f, solids = [];
  Object.assign(r, { id, dungeon: DUNGEON, scenes: [] });
  Object.assign(plan, { title: "The Temporary House", survey: id + "_plan", compactLabels: true, solidCover: true, finishes: {} });
  for (const area of [...plan.chambers, ...plan.passages]) area.visit = id + "_" + area.visit;
  r.inn = { doors: [], bells: [], chasm: [], fights: [], veils: [], planks: [], checkpoints: [], decor: [], beds: [], lamps: [] };
  plan.house = r.house = { walls: [], art: [], cast: [], ruts: [] };
  const lines = (speaker, pages) => pages.map(t => Array.isArray(t) ? { speaker: t[0], text: t[1], ...t[2] } : { speaker, text: t });
  const api = {
    ...f, r, plan, inn: r.inn, house: r.house, solids, lines,
    // A wall that rolls. dx,dy is the length of its rail; `only` is the side it can first be shoved from.
    wall(wid, x, y, w, h, dx, dy, extra = {}) { r.house.walls.push({ id: wid, x, y, w, h, dx, dy, ...extra }); },
    // The same thing dressed as masonry. Scrapes on the floor give it away.
    secret(wid, x, y, w, h, dx, dy, area, cells, say) {
      api.wall(wid, x, y, w, h, dx, dy, { secret: true, prompt: "lean on the wall", say, set: { tr_secrets: { add: 1 } } });
      r.inn.veils.push({ flag: wid + "_free", cells: [cells], from: [-99, -99, 0, 0], hides: [area] });
    },
    door(gid, x, y, gw, gh, when, skin = "bolt") {
      const family = ["seal", "boss", "twin", "freight"].includes(skin) ? skin : undefined;
      f.gate(gid, x, y, gw, gh, "open_" + gid, "bars", family);
      if (!family) r.gates.at(-1).skin = skin;
      r.inn.doors.push({ id: gid, when, x, y, w: gw, h: gh });
    },
    // `variants` may be plain pages, or [{ when, pages, set }] with the fallback last.
    talk(nid, x, y, speaker, variants, { kind = "paper", prompt = "read it", set, solid = true, see = {}, w = 1.4 } = {}) {
      if (kind) f.fixture(kind, x, y, "read_" + nid, { deviceId: nid, ...see });
      if (solid) r.barriers.push({ kind: "fitting", x, y, w: 1, h: .7 });
      r.interactables.push({ id: nid, dialogue: nid, name: speaker, prompt, x, y: y + .5, w, d: 1, ...see });
      const list = variants[0]?.pages ? variants : [{ pages: variants, set }];
      r.conversations[nid] = { variants: list.map(v => ({ ...(v.when && { when: v.when }), lines: lines(speaker, v.pages), set: { ["read_" + nid]: true, ...v.set } })) };
    },
    // On the wall itself. `mark` is where the stamp sits on the little envelope: right is Biddy, left is a fraud.
    scratch(nid, x, y, official, pages, mark = "right", set) {
      api.talk(nid, x, y, "Framed notice", [...(official ? [official] : []), ...pages], { kind: mark === "right" ? "scratch" : "forged", prompt: official ? "read the notice" : "read the scratches", set, solid: false });
    },
    scene(name, x, y, w, h, when, pages, set) {
      const sid = r.id + "_scene_" + name;
      r.scenes.push({ id: sid, x, y, w, h, when: { ["said_" + name]: false, ...when }, dialogue: sid });
      const list = pages[0]?.pages ? pages : [{ pages }];
      r.conversations[sid] = { variants: list.map(v => ({ ...(v.when && { when: v.when }), lines: lines("", v.pages), set: { ["said_" + name]: true, ...set, ...v.set } })) };
    },
    art(name, x, y, dw = 0, dh = .7, see) { r.house.art.push({ name, x, y, ...(see && { when: see }) }); if (dw) r.barriers.push({ kind: "furniture", x, y: y - dh / 2, w: dw, h: dh }); },
    bed(x, y, color) { r.inn.beds.push([x, y, color]); r.barriers.push({ kind: "furniture", x, y, w: 1.8, h: 2.4 }); },
    chest(cid, x, y, bundle, coins, see = {}) { f.device(cid, x, y, "chest", "open it", { bundle, coins }, see); },
    crew(area, ...members) {
      const { rect } = plan.chambers.find(c => c.id === area);
      members.forEach(([kind, x, y], i) => r.enemies.push({ id: `${id}_${area}_${i}`, kind, x, y, zone: rect, sight: 8 }));
    },
    fight(spec) {
      const { rect } = plan.chambers.find(c => c.id === spec.area);
      r.inn.fights.push({ ...spec, room: rect, rect: [rect[0] + 1, rect[1] + 1, rect[2] - 1, rect[3] - 1], waves: spec.waves.map((wave, n) => wave.map(([kind, x, y], i) => ({ id: `${id}_${spec.flag}_w${n}_${i}`, kind, x, y }))) });
    },
    stop(rect, x, y) { r.inn.checkpoints.push({ rect, at: [x, y] }); },
    done(...lights) { f.finish(...solids); r.lights = lights; return r; }
  };
  return api;
}

// =========================================================== The house
function theHouse() {
  const f = wing(1, "tr_house", "The Temporary House", 104, 102, [48, 97.4], [
    ["nine", "Room 9", 42, 92, 54, 100], ["desk", "Reception", 26, 86, 38, 98], ["hall", "Guest Corridor", 3, 66, 38, 70],
    ["four", "Room 4", 3, 55, 10, 63], ["five", "Room 5", 12, 55, 19, 63], ["secret_six", "Room 6", 21, 55, 27, 63], ["seven", "Room 7", 29, 55, 36, 63], ["eight", "Room 8", 5, 74, 13, 82],
    ["kitchen", "Kitchen", 12, 36, 28, 51], ["hatch", "Dumbwaiter", 3, 38, 10, 47], ["table", "The Long Table", 38, 48, 58, 70], ["road", "The Old Road", 46, 72, 50, 90],
    ["secret_hearth", "The Old Hearth", 53, 75, 61, 85], ["cloaks", "Cloakroom", 62, 56, 74, 68], ["complaints", "Complaints", 63, 74, 75, 84],
    ["queue", "The Waiting Room", 62, 34, 81, 48], ["interview", "Interview Room", 86, 34, 100, 46], ["records", "Records", 84, 52, 100, 66], ["goods", "Goods Stair", 85, 72, 95, 82],
    ["lodge", "The Porter’s Lodge", 38, 28, 58, 39], ["new", "The New Wing", 10, 8, 32, 26], ["front", "Front Hall", 40, 6, 56, 20]
  ], [
    ["nine", "desk", [38, 93, 42, 97], [40, 89, 41, 93]], ["nine", "road", [46, 88, 50, 92], [50, 88, 54, 89]],
    ["desk", "hall", [30, 78, 34, 86], [22, 78, 34, 82], [22, 70, 26, 82]],
    ["hall", "four", [5, 63, 8, 66]], ["hall", "five", [14, 63, 17, 66]], ["hall", "secret_six", [22, 63, 25, 66], [25, 65, 28, 66]], ["hall", "seven", [31, 63, 34, 66]], ["hall", "eight", [7, 70, 10, 74]],
    ["table", "kitchen", [34, 49, 38, 53], [30, 43, 34, 53], [28, 43, 34, 47]], ["kitchen", "hatch", [10, 41, 12, 45]],
    ["table", "road", [46, 70, 50, 72]], ["road", "secret_hearth", [50, 77, 53, 81], [50, 73, 51, 77]],
    ["table", "cloaks", [58, 60, 62, 64]], ["cloaks", "complaints", [66, 68, 70, 74]], ["cloaks", "queue", [62, 48, 66, 56]],
    ["queue", "interview", [81, 34, 86, 38]], ["interview", "records", [91, 46, 95, 52]], ["records", "cloaks", [74, 58, 84, 62], [79, 54, 80, 58]], ["records", "goods", [88, 66, 92, 72], [92, 69, 96, 70]],
    ["table", "lodge", [46, 39, 50, 48], [50, 45, 54, 46]], ["lodge", "front", [46, 20, 50, 28], [42, 24, 46, 25]],
    ["lodge", "new", [34, 31, 38, 35], [24, 31, 38, 35], [24, 26, 28, 35]], ["new", "front", [32, 14, 40, 18]]
  ]);
  const { r, plan, inn, house, wall, secret, door, talk, scratch, scene, art, bed, chest, crew, fight, stop, device, posts, solids } = f;
  Object.assign(plan.finishes, { nine: 1, desk: 1, hall: 1, four: 1, five: 1, secret_six: 1, seven: 1, eight: 0, kitchen: 0, hatch: 0, table: 3, road: 2, secret_hearth: 2, cloaks: 1, complaints: 0, queue: 1, interview: 1, records: 3, goods: 0, lodge: 3, new: 1, front: 2 });
  house.ruts.push([46, 6, 50, 92]); // the old road, worn into the flags and running under every wall across it
  house.road = { flag: "tr_road", walls: ["cw_back", "cw_lodge", "cw_front"], message: "The last wall rolls clear. The old road runs straight, door to door." };

  // ---------------------------------------------------------------- Room 9
  bed(51.6, 96, "#3f6a5a"); art("home-side-table", 43.4, 98.6, 1.6); art("cottage-wooden-chair", 44.4, 95.2, .8);
  scene("wake", 48, 97, 8, 5, {}, [
    jack("Well. This isn’t the snug."),
    jack("There was a stranger. There was a pint. It was a very good pint."),
    jack("And now there’s a bed made up, with me name on it.")]);
  talk("slip", 48, 93.6, "Pinned to the bedpost", [
    "TEMPORARY COMMISSION for the Safe and Orderly Suspension of Certain Roads.\nForm 1. Arrival of a Guest.",
    "Name: McCladder, J.\nSaw: A BARREL. Who had it: TWO MEN. Where: THE BACK DOOR.\nHas told: everybody.",
    "Also claims a horse. See under: Fiction.",
    "Room aired and bed made up: TUESDAY. Length of stay: temporary.",
    jack("Tuesday. He bought me that pint on Thursday.")], { prompt: "read the form", set: { ev_slip: true, tr_slip: true } });
  scratch("noroad", 51.6, 92.9, "NO THROUGH ROAD. Front door: 80 paces.\nKindly follow the Alternative Route. (Temporary.)", [jack("Eighty paces. I’ll be home for last orders.")]);
  scratch("castors", 43.4, 92.9, null, ["GUESTS ARE REMINDED THAT WALLS DO NOT MOVE.",
    biddy("To: Next Occupant, Room 9.\nThey do, pet. They’re on castors. Put your shoulder to the one on your left. — B.T.")]);
  wall("cw_nine", 40.5, 95, 1, 4, 0, -4, { say: "It rolls. The entire wall is on castors." });
  wall("cw_back", 48, 88.5, 4, 1, 4, 0, { only: "north", sign: true, held: "It gives half an inch. The brake’s on the far side.", say: "That’s Room 9. You could spit from here to the bed." });
  stop([42, 92, 54, 100], 48, 97.4);
  // Anybody who has been the length of the place may as well leave word for the next one.
  talk("next", 45.2, 92.9, "A bare patch of wall", [
    { when: { tr_porter: false }, pages: ["A bare patch of wall, about the size of a letter."] },
    { when: { tr_note: false }, pages: [
      "There’s room here for a few words. Someone’s left a nail.",
      ["Jim", "To: Next Occupant, Room 9…", { choices: [
        { text: "Straight on. Mind the step.", set: { tr_note: 1 }, lines: [{ speaker: "Jim", text: "Straight on. Mind the step. J. McD." }] },
        { text: "The walls are on castors. Tell everybody.", set: { tr_note: 2 }, lines: [{ speaker: "Jim", text: "They’re on castors. Tell everybody. That’s what they can’t stand. J. McD." }] },
        { text: "The breakfast’s grand. Don’t stay for it.", set: { tr_note: 3 }, lines: [{ speaker: "Jim", text: "The breakfast’s grand. Don’t stay for it. J. McD." }] },
        { text: "Leave it for now", end: true }] }],
      jack("And a stamp. Top right.")] },
    { pages: ["Jim’s own hand, and a small square stamp. He’s put it in the right corner."] }], { kind: "patch", prompt: "look at the wall", solid: false });

  // ---------------------------------------------------------------- Reception
  talk("register", 31, 89.6, "Guest register", [
    "In residence: Rooms 4, 5, 7, 8 and 9. All guests are content.",
    "There is no Room 6. Guests asking after Room 6 will be shown Room 5 again.",
    jack("Then why’s there a hook for its key?")], { kind: "ledger", set: { tr_register: true } });
  device("tr_house_plan", 35.4, 88.6, "desk", "take the fire plan", { message: "Fire plan · Check the Journal’s floor map." });
  scratch("stamps", 27.6, 86.9, "STAFF. Guests who sign start Monday. Keep your old room number on your badge.\nRooms 5 and 8, report to Kitchen.", [
    biddy("To: Next Occupant.\nThey’ve started writing their own now, to be helpful. Look at the envelope. Mine has the stamp where a stamp goes. Top right. — B.T.")]);
  art("home-theatrical-chair", 28, 97, 1.6); art("home-bookcase", 36.6, 97.4, 1.8);
  crew("desk", ["grunt", 30, 93], ["shambler", 34, 94]);
  stop([30, 78, 34, 86], 32, 83);
  scratch("alt", 24.2, 78.9, "ALTERNATIVE ROUTE. You are nearly there.", [biddy("You’re not. But you’re going the right way. — B.T.")]);

  // ---------------------------------------------------------------- Guest rooms
  crew("hall", ["swarmer", 30, 68], ["swarmer", 27, 69], ["grunt", 12, 68]);
  stop([22, 70, 26, 78], 24, 75);
  scratch("supper", 20, 66.9, "SUPPER is served to every room with a guest in it. The register is quite correct and need not be checked.", [
    biddy("They never cross anybody out. Go and look in the rooms. — B.T.")]);
  // 4: the only other creature who saw what Jim saw.
  bed(8.6, 58, "#8a5a2c"); house.cast.push({ id: "hen", sheet: "hen", x: 5, y: 59.4, when: { tr_hen: false } });
  talk("card4", 8.4, 62.2, "Card on the door", ["ROOM 4. HEN, one.\nTaken from: the yard behind a public house, Ireland.", "Saw everything."], { solid: false });
  talk("hen", 5, 59.6, "Hen", [
    { when: { tr_road: true }, pages: [jack("Right, missus. Road’s open. Straight out and don’t look at anybody funny."), "She walks past him without a word. She’s in no hurry.", jack("You’re welcome.")], set: { tr_hen: true } },
    { when: { said_hen: false }, pages: [jack("I know you. You’re from behind the pub."), "…", jack("You saw them as well. Two fellas and a barrel."), "Buck.", jack("That’s what I told them!")], set: { said_hen: true } },
    { pages: ["She’s settled in. She has no plans to get up."] }], { kind: null, prompt: "talk to the guest", see: { hideWhen: "tr_hen" } });
  // 5: he dug for the best part of a year and came up next door but one.
  bed(17.4, 58, "#7a3f5c");
  talk("five", 14, 57, "Behind the bed", ["The stones have been picked out with a spoon. The tunnel goes down, along, and stops.",
    "Scratched beside it: ‘Day 212. Came up in Room 8. Day 213. Signed.’", jack("Two hundred and twelve days. God love him.")], { kind: "hole", prompt: "look down the hole" });
  // 6: the postwoman.
  secret("cw_six", 23.5, 65.5, 3, 1, 3, 0, "secret_six", [22, 63, 25, 66], "No. 6. The number’s been taken down and the hole filled. The wall’s still on castors.");
  bed(25.4, 58, "#454f7a");
  talk("round", 22.6, 58, "Biddy Tansey, Post", [
    "North round, every stop, in ink. The last page isn’t a round.",
    "‘Letters for Ireland, this year: 41. Sent back stamped NO SUCH PLACE: 41.’",
    "‘Barrels for Ireland, this year: 41. Sent back: none.’",
    "‘So there is a road. They’ve only closed it to people. I wrote that down and sent it to the Commission. I had a room here by teatime.’",
    "‘For the record, my statement. What I saw: A LETTER. Who had it: THE COMMISSION. Where: THE OLD ROAD.’"], { kind: "ledger", prompt: "read the round book", set: { ev_round: true, tr_biddy: true } });
  talk("bag", 22.6, 61.4, "A postbag", [
    { when: { tr_letter: false }, pages: ["Forty-one letters for Ireland, every one of them stamped. She’s kept them dry.", "And one that isn’t for Ireland at all. ‘Mr C. Tully, Night Porter. By hand.’ Nobody ever delivered it.",
      jack("They locked up the postwoman. Who did they think was going to bring it to him?")], set: { tr_letter: true } },
    { pages: ["Forty-one letters. Jim does up the buckle and puts the strap over his shoulder.", jack("I’ll find a shelf for these.")] }], { kind: "bag", prompt: "open the bag" });
  scratch("parcel", 26, 55.9, null, [biddy("They won’t let a person out by the goods road. Fair enough."), biddy("But I’ve been thirty years in the post, and I know how to address a parcel. — B.T.")], "right", { tr_parcel: true });
  // 7: a contented man.
  bed(34.4, 58, "#3b5a45"); art("home-velvet-footstool", 30.4, 61); art("cottage-wooden-chair", 31.6, 59.2, .8);
  house.cast.push({ id: "dermot", sheet: "dermot", x: 31.6, y: 59.4, when: { tr_dermot: false } });
  talk("dermot", 31.6, 59.6, "Dermot Pell, Room 7", [
    { when: { tr_road: true }, pages: ["That’s a draught. Is that a draught?", jack("The front door’s open, Dermot."), "Open open?", "…Is there a form?", jack("There was. I signed it."),
      "He looks round the room. He folds the blanket. He puts the footstool back where he found it.", "I’ll just knock on six, and tell her."], set: { tr_dermot: true } },
    { when: { said_dermot: true, tr_supper: true, said_potato: false }, pages: ["There was a second potato! I said to myself, Dermot, things are looking up."], set: { said_potato: true } },
    { when: { said_dermot: false }, pages: [
      "Ah! Are you the breakfast?", jack("I’m Room 9."), "Nine! Lovely. That one gets the morning, if there is one.",
      "They said six weeks, all found. I can’t fault it.", jack("When was that?"), "What year is it?",
      ["Dermot Pell, Room 7", "But you’ll have questions. New guests do.", { choices: [
        { text: "What did you see?", again: true, lines: [{ speaker: "Dermot Pell, Room 7", text: "A HOODED GENTLEMAN, on THE OLD ROAD, with A BARREL. He’d two men carrying it. I said is that heavy? He said it’s empty." }, { speaker: "Dermot Pell, Room 7", text: "I said that’s a lot of sweat for an empty barrel. Next thing I’d a room." }] },
        { text: "Who’s in Room 6?", again: true, lines: [{ speaker: "Dermot Pell, Room 7", text: "Oh, there’s no Room 6. She was very nice, though." }, { speaker: "Dermot Pell, Room 7", text: "She’d knock of an evening, and read me a letter from my sister. Through the wall." }, { speaker: "Dermot Pell, Room 7", text: "I haven’t got a sister. I never had the heart to say." }] },
        { text: "Why don’t you leave?", again: true, lines: [{ speaker: "Dermot Pell, Room 7", text: "And miss supper?" }] },
        { text: "I’d better get on", lines: [{ speaker: "Dermot Pell, Room 7", text: "Mind yourself. It’s easy to get turned around." }] }] }]], set: { said_dermot: true } },
    { pages: ["She’s gone quiet, Six. She said she was posting something. That was a good while ago."] }], { kind: null, prompt: "talk to the guest", see: { hideWhen: "tr_dermot" } });
  // 8
  talk("eight", 9.4, 75.6, "Card on the door", ["ROOM 8. Never let. Damp.", "Added underneath: ‘Also a man came up through the floor.’"], { kind: "hole", prompt: "look at the floor" });
  chest("eight_chest", 11.6, 80.4, ["pub_pretzel", "fresh_foam_refill"], 6);
  crew("eight", ["shambler", 7.4, 79.4]);

  // ---------------------------------------------------------------- Kitchen
  stop([30, 43, 34, 53], 32, 49.6);
  door("kitchen_e", 29.5, 45, 1, 4, { inn_busy: false }); door("hatch_e", 11.5, 43, 1, 4, { tr_supper: true, inn_busy: false });
  fight({ area: "kitchen", flag: "tr_kitchen", start: "The kitchen stops stirring.", waves: [[["grunt", 16, 42], ["grunt", 24, 42]], [["brewhand", 20, 41], ["swarmer", 15, 47], ["swarmer", 25, 47]]],
    lines: ["Two porters.", "And here’s the cook."], done: "They sit down on the flour sacks. One of them asks what day it is." });
  talk("badges", 20, 47.4, "On the floor", ["Two brass badges. ROOM 5. ROOM 8.", jack("They’re not guards. They’re guests that signed.")], { kind: "badges", prompt: "pick up the badges", solid: false, see: { revealWhen: "tr_kitchen" } });
  house.bells = { flag: "tr_supper", rooms: ["4", "5", "7", "8", "9"], answer: ["4", "7", "9"], self: "9",
    selfHint: "A thump on the pipes. Somebody hasn’t been fed. Somebody very close, by the sound of that stomach.",
    done: "Three trays go up, and one comes back down for Jim. The hatch beside it unlocks." };
  ["4", "5", "6", "7", "8", "9"].forEach((n, i) => n !== "6" && device("bell_" + n, 13.8 + i * 2.2, 38.2, "bellpull", "flag Room " + n, { flag: null, control: "bellpull", room: n }));
  f.fixture("cutcord", 18.2, 38.2);
  device("serve", 26.9, 38.6, "serve", "send supper up", { flag: null, control: "serve" });
  talk("cook", 14, 49.8, "Cook’s own rule", ["One tray for every room with somebody in it. NOT the register. The ROOM.", "Go and look, and count them. And count YOURSELF. I always forget to, and then I’ve no supper."], { kind: "paper" });
  talk("menu", 26, 49.8, "This week’s menu", ["Monday: stew. Tuesday: Monday’s. Wednesday: Tuesday’s.", "Thursday: a barrel goes under the house. Kitchen to sing loudly from four until it has gone.", jack("That’s the day I got me pint.")], { kind: "paper", set: { tr_thursday: true } });
  art("brewery-hearth-a", 14, 42.4, 2.4); art("cottage-kitchen-dresser", 14, 46.8, 2.4); art("cottage-sacks-basket", 17.4, 50.4, 1.6); art("cottage-sacks-basket", 22.6, 50.4, 1.6);
  // The tray, and a way down that was never meant for people.
  device("tr_st_kitchen", 4.8, 40, "stamp", "take the Kitchen stamp", { message: "KITCHEN stamp. Beside it, a bowl of stew and a note. ‘For the one counting.’" });
  device("stew", 8.2, 40, "stew", "have the stew", { flag: null, control: "rest" });
  device("ride_down", 6.5, 44.6, "hatch", "climb into the dumbwaiter", { to: { room: "tr_goods", x: 7.5, y: 30.6 } });
  talk("hatchcard", 9, 46, "Card", ["TRAYS ONLY.", jack("I’ll fit if I breathe in.")], { kind: "paper", solid: false });

  // ---------------------------------------------------------------- The Long Table
  for (const y of [55.6, 58.2, 60.8]) for (const x of [42.6, 53.4]) art("cottage-recipe-table", x, y, 2.8, 1.4);
  for (const y of [55, 57.6, 60.2]) for (const x of [40.5, 44.7, 51.3, 55.5]) if (!(x === 44.7 && y === 60.2)) art("cottage-wooden-chair", x, y);
  art("home-knot-rug", 48, 66.6); art("cottage-kitchen-dresser", 40.6, 50.6, 2.4); art("brewery-hearth-a", 55, 50.2, 2.4);
  house.cast.push({ id: "chair", sheet: "chair", x: 48, y: 52.4, static: true }); r.barriers.push({ kind: "furniture", x: 48, y: 52.1, w: .8, h: .5 });
  talk("custom", 43.6, 49.2, "Cut deep, older than the wallpaper", ["HALFWAY HOUSE. Two doors, one road, one table.",
    "A lamp left burning means we’re expecting you. We’ll sit up till you come."], { kind: "carving", prompt: "read the stone", solid: false, set: { tr_custom: true } });
  talk("tables", 45.2, 61.4, "The long tables", ["One table’s laid for breakfast. The other’s laid for a wake.", jack("I suppose it depends how you answer the questions."), "One chair’s been pulled out by itself, facing the front door."], { kind: null, prompt: "look at the tables", solid: false, w: 1.6 });
  // The straight way north. Three stamps, or nothing.
  wall("cw_lodge", 48, 45.5, 4, 1, 4, 0, { brake: "tr_form", sign: true, held: "The brake’s locked to a wire, and the wire goes to Form 3.", say: "" });
  device("form3", 52, 49.6, "form", "read Form 3", { flag: "tr_form", control: "form", stamps: [["tr_st_kitchen", "Kitchen"], ["tr_st_goods", "Goods"], ["tr_st_records", "Records"]],
    done: "Jim signs for himself. A wire goes slack, and the brake drops off the north wall." });
  house.cast.push({ id: "voice", sheet: "none", x: 48, y: 46 });
  scene("voice", 48, 58, 20, 20, {}, [
    ["Voice behind the wall", "Is there any post?"], jack("Do I look like the post?"), ["Voice behind the wall", "No. …No, they never do."],
    ["Voice behind the wall", "Guests aren’t to use this door without a Form 3. Three stamps. Kitchen, Goods, Records."],
    jack("And who might you be?"), ["Voice behind the wall", "Night porter."], jack("It’s the middle of the day."), ["Voice behind the wall", "Is it?"]], { tr_hub: true });
  stop([46, 62, 50, 70], 48, 68); stop([38, 48, 46, 56], 41, 53);
  device("tr_fire", 57, 52.6, "rest", "sit by the fire", { flag: null, control: "rest" });

  // ---------------------------------------------------------------- The old road, and the fire it was built round
  secret("cw_hearth", 50.5, 79, 1, 4, 0, -4, "secret_hearth", [50, 77, 53, 81], "Behind the wallpaper, a wall. Behind the wall, a doorway four hundred years old.");
  art("brewery-hearth-a", 57, 76.8, 2.4); art("home-theatrical-chair", 54.8, 78, 1.6); chest("hearth_chest", 59.6, 83.4, ["oak_stave", "pub_pretzel"], 20);
  talk("book", 59.4, 79.6, "The Halfway House, guest book", [
    "Every name in it is there twice. Once coming. Once going home. Pages and pages of them.",
    "Then the handwriting changes, and they’re only in it once.", "The first name with nothing beside it is ‘C. Tully’.",
    jack("People went home. Regular. With their dinner in them.")], { kind: "ledger", prompt: "read the guest book", set: { ev_book: true } });
  stop([53, 75, 61, 85], 56, 81);

  // ---------------------------------------------------------------- Cloaks and complaints
  for (const [i, x] of [68.2, 69.4, 70.6, 71.8, 73].entries()) house.cast.push({ id: "cloak" + i, sheet: i === 2 ? "hook" : "cloak", x, y: 57.3, static: true });
  talk("cloaks", 73, 60.4, "Cloakroom book", ["CLOAKS, hooded, concealing: twelve. To be returned dry.", "‘No. 7. Out Thursday. One pint, one gentleman with a horse. Back Friday, smelling of turf.’",
    jack("So it’s not a man at all. It’s a coat."), "‘No. 3. Out since Sunday. One publican.’", jack("…One publican.")], { kind: "ledger", set: { ev_cloak: true } });
  talk("rule", 70.6, 56.9, "Under the hooks", ["If anybody asks, nobody wears these."], { kind: null, solid: false, prompt: "read the brass plate", w: 5 });
  scratch("north", 66.7, 56.9, "WAITING ROOM, north. COMPLAINTS, south.", [biddy("North. Take a ticket and don’t believe it. — B.T.")]);
  scratch("south", 71.8, 66.6, null, [["Scratched, very neatly", "This way to freedom! South! Do hurry!\nYours faithfully, A Genuine Prisoner."], jack("Stamp’s in the wrong corner. She’d never.")], "left");
  r.interactables.at(-1).y = 67.6;
  stop([62, 56, 74, 68], 64.4, 62); crew("cloaks", ["grunt", 69, 64]);
  door("complain_n", 68, 71.5, 4, 1, { inn_busy: false });
  fight({ area: "complaints", flag: "tr_complaints", start: "‘We take every complaint very seriously.’", waves: [[["grunt", 65, 79], ["grunt", 71, 79]], [["brewhand", 68, 80]]], lines: ["Two clerks, sleeves rolled up.", "The supervisor."], done: "‘Complaint upheld,’ says somebody, from the floor." });
  talk("complaint", 65, 76, "Complaints book", ["Three complaints this year. ‘The walls move.’ ‘The walls MOVE.’ ‘I was told six weeks.’"], { kind: "ledger" });
  chest("complaint_chest", 73.4, 82.4, ["iron_band", "pub_pretzel"], 15, { revealWhen: "tr_complaints" });

  // ---------------------------------------------------------------- The Waiting Room: twelve bays and four rolling walls
  const X = c => 62 + 5 * c, Y = row => 34 + 5 * row, open = new Set(["V00", "H00", "V12", "V20", "V21", "H01", "H11", "H10", "H20", "H21", "H31"]);
  const post = new Set(["20", "01", "10", "21"]); // where two walls meet and a rail runs through
  for (let c = 0; c < 4; c++) for (let row = 0; row < 3; row++) {
    if (c < 3 && !open.has("V" + c + row)) solids.push([X(c) + 4, Y(row), X(c) + 5, Y(row) + 4]);
    if (row < 2 && !open.has("H" + c + row)) solids.push([X(c), Y(row) + 4, X(c) + 4, Y(row) + 5]);
    if (c < 3 && row < 2 && !post.has("" + c + row)) solids.push([X(c) + 4, Y(row) + 4, X(c) + 5, Y(row) + 5]);
  }
  const Q = { group: "queue_shoves" };
  wall("cw_q0", X(2) + 4.5, Y(0) + 2, 1, 4, 0, 5, Q); wall("cw_q1", X(0) + 2, Y(1) + 4.5, 4, 1, 5, 0, Q);
  wall("cw_q2", X(1) + 2, Y(0) + 4.5, 4, 1, 5, 0, Q); wall("cw_q3", X(2) + 2, Y(1) + 4.5, 4, 1, 5, 0, Q);
  house.queue = { group: "queue_shoves", lines: [
    "‘Walls returned to their places. Thank you for waiting.’",
    "‘The way out is the far corner. North and east. Each wall you shut opens the gap beside it.’",
    "‘Oh, for heaven’s sake. North. South, south. North, north. East. Have you got that?’"] };
  talk("ticket", 65, 47, "Ticket machine", [{ when: { tr_queue: true }, pages: ["NOW SERVING: YOU."] }, { pages: ["NOW SERVING: 4.\nYOUR NUMBER: 31,406."] }], { kind: "ticket", prompt: "take a ticket", solid: false });
  device("assist", 63.4, 46.9, "handbell", "ring for assistance", { flag: null, control: "assist" }); r.barriers.pop();
  scratch("wait1", 62.9, 49.4, null, [["Scratched, very neatly", "Please wait. It’s much quicker.\nYours, Another Prisoner."]], "left");
  scratch("wait2", 65.2, 51.4, null, [biddy("Every wall in here shuts one gap and opens the one next to it. You can always put it back. — B.T.")]);
  crew("queue", ["shambler", X(1) + 2, Y(0) + 2]);
  scene("served", 83.5, 36, 4, 4, {}, [["Ticket machine", "NOW SERVING: YOU."], jack("Thirty-one thousand and four hundred people ahead of me, and not one of them tried the wall.")], { tr_queue: true });
  stop([62, 48, 66, 56], 64, 52); stop([81, 34, 86, 38], 84, 36);

  // ---------------------------------------------------------------- The Interview Room: a machine that files you under whatever you say
  house.press = { drums: [["NOTHING", "A BARREL", "A LETTER", "A HORSE", "A HEN"], ["NOBODY", "TWO MEN", "A HOODED GENTLEMAN", "THE COMMISSION", "ONE MAN ALONE"], ["NOWHERE", "THE BACK DOOR", "THE OLD ROAD", "THE SNUG", "THE BUS STOP"]], files: [
    { flag: "tr_f9", words: ["A BARREL", "TWO MEN", "THE BACK DOOR"], set: { tr_true: true }, message: "Somewhere south, a drawer slides open. That’s Jim’s own words it’s filed under." },
    { flag: "tr_f6", words: ["A LETTER", "THE COMMISSION", "THE OLD ROAD"], set: { tr_true: true }, message: "Drawer 6 unlocks. That’s what the postwoman told them." },
    { flag: "tr_f7", words: ["A BARREL", "A HOODED GENTLEMAN", "THE OLD ROAD"], set: { tr_true: true }, message: "Drawer 7 unlocks. That’s what Dermot told them." },
    { flag: "tr_f1", words: ["A HORSE", "A HOODED GENTLEMAN", "THE OLD ROAD"], set: { tr_true: true }, message: "Drawer 1 unlocks. It hasn’t been opened in a very long time." },
    { flag: "tr_ff", words: ["A HORSE", "ONE MAN ALONE", "THE SNUG"], set: { tr_true: true }, message: "A drawer marked FICTION unlocks. Jim takes that personally." },
    { flag: "tr_signed", quiet: true, words: ["NOTHING", "NOBODY", "NOWHERE"], message: "STATEMENT ACCEPTED. Thank you for seeing nothing. Staff will be along with your apron." }] };
  [0, 1, 2].forEach(n => device("drum" + n, 89.6 + n * 3.4, 38, "drum", "turn the drum", { flag: null, control: "drum", drum: n }));
  device("file", 98.6, 41.4, "press", "file the statement", { flag: null, control: "file" });
  scratch("press", 87.6, 34.9, "THE COMMISSION REMINDS WITNESSES WHAT THEY SAW.\nNOTHING. NOBODY had it. It was going NOWHERE.", [
    biddy("It opens the drawer that matches. Say what they want and you’ll be in an apron by teatime. Say what you SAW, and it’ll show you where they keep it. — B.T.")]);
  scratch("press2", 98.4, 34.9, null, [["Scratched, very neatly", "I saw nothing and I feel much better!\nYours sincerely, A Former Prisoner."]], "left");
  door("interview_w", 83.5, 36, 1, 4, { inn_busy: false }); door("interview_s", 93, 49, 4, 1, { tr_true: true, inn_busy: false });
  fight({ area: "interview", flag: "tr_intake", trigger: "tr_signed", start: "‘Welcome to the team.’", waves: [[["grunt", 88, 43], ["grunt", 97, 43]], [["brewhand", 93, 41], ["lobber", 88, 44]]], lines: ["They’ve brought the apron.", "They’ve brought a bigger apron."], done: "Jim resigns." });
  chest("apron_chest", 88, 44.4, ["cellar_apron"], 5, { revealWhen: "tr_intake" });

  // ---------------------------------------------------------------- Records
  const drawer = (id, x, flag, label, pages, set, extra = {}) => {
    talk(id, x, 54.4, "Drawer " + label, [{ when: { [flag]: false }, pages: ["Locked. It opens to the right words, on the machine next door, and not before."] }, { pages, set }], { kind: "drawer", prompt: "try drawer " + label, ...extra });
    plan.fixtures.at(-1).label = label; plan.fixtures.at(-1).lit = flag; r.barriers.pop();
  };
  r.barriers.push({ kind: "furniture", x: 92, y: 54.2, w: 13, h: .9 });
  drawer("drawer1", 87, "tr_f1", "1", ["TULLY, C. Toll-house lad. Saw a horse and a hooded gentleman on the old road at night, and waved.",
    "‘Amended his statement the same evening. Reason given: I would like to go home.’", "‘Promised: home, as soon as he is relieved. Relieved by: ’ and then nothing at all.",
    "‘Has taken the door off Room 1. Says he won’t be needing it. Carries it about.’"], { tr_tully: true });
  drawer("drawer6", 89.5, "tr_f6", "6", ["TANSEY, B. Postwoman. Won’t change her statement. Asked three times.",
    "‘Number of guests does not agree with number of guests. Who passed a nine-stone parcel?’", "‘The clerk.’ ‘Where is the clerk?’ ‘Not available.’ ‘Resigned?’ ‘Not exactly.’"], { tr_clerk: true });
  drawer("drawer7", 92, "tr_f7", "7", ["PELL, D. Saw three men and an empty barrel.", "‘Barrel weighed 40. An empty one weighs 12. He was not told this. He seemed happy.’"], { tr_weight: true });
  drawer("drawer9", 94.5, "tr_f9", "9", ["McCLADDER, J. Told the publican. Told the snug. Told a man waiting for a bus. Believed by: nobody, so far.",
    "‘Remove him before he improves it.’", "A second hand, underneath. ‘Or let him run. He’d walk into anything for a pint. It might save us sending one of our own.’",
    jack("I would NOT walk into anything for a pint."), jack("…What was it they wanted walked into?"), "The RECORDS stamp is at the back of the drawer, behind his own name."], { ev_file: true, tr_st_records: true });
  drawer("drawerF", 97, "tr_ff", "F", ["FICTION. ‘McCladder, J. Claims to have put a horse in a snug, single-handed.’ Stamped, twice: NOT BELIEVED.", jack("There were WITNESSES!"), "Somebody’s left money in the file. A bet, by the look of it. Jim collects."], { schnitzel_coin: { add: 25 }, tr_fiction: true });
  r.conversations.drawerF.variants.splice(1, 0, { when: { tr_fiction: true }, lines: [{ speaker: "Drawer F", text: "NOT BELIEVED. He’s corrected it to NOT YET." }] });
  crew("records", ["grunt", 88, 62], ["lobber", 97, 63]);
  art("scroll-cabinet-stocked", 85.6, 65.4, 1.8); art("scroll-cabinet-stocked", 98.4, 65.4, 1.8); art("dusty-bookshelf-stocked", 95.6, 65.4, 2);
  chest("records_chest", 98.4, 57.6, ["fresh_foam_refill", "brass_tap"], 8);
  wall("cw_records", 79.5, 60, 1, 4, 0, -4, { only: "east", held: "It’s braked on the other side. You can hear filing.", say: "The Cloakroom. That would’ve saved a queue." });
  wall("cw_stair", 90, 69.5, 4, 1, 4, 0, { say: "" });
  stop([91, 46, 95, 52], 93, 50.6); stop([85, 72, 95, 82], 90, 78);
  device("climb_down", 90, 75, "goodsstair", "take the goods stair down", { to: { room: "tr_goods", x: 85, y: 35.6 } });
  talk("goodscard", 86.6, 73.6, "Painted on the wall", ["GOODS STAIR. Up: paper. Down: barrels. Nobody is to ask about either."], { kind: "paper", solid: false });

  // ---------------------------------------------------------------- The Lodge
  door("lodge_s", 48, 39.5, 4, 1, { tr_fight: false }); door("lodge_n", 48, 26.5, 4, 1, { tr_porter: true }); door("lodge_w", 36.5, 33, 1, 4, { tr_porter: true });
  r.porter = { arena: [38, 28, 58, 39], view: [48, 32.8], slabs: [[43.5, 30.5], [52.5, 36.5]], flag: "tr_porter", busy: "tr_fight", letter: "tr_letter", posted: "tr_posted" };
  r.enemies.push({ id: "tully", kind: "porter", boss: "porter", x: 48, y: 31.4, zone: [38, 28, 58, 39], requires: "tr_met", noDrops: true });
  scene("porter", 48, 37.4, 6, 3, { tr_porter: false }, [
    { when: { tr_letter: true }, pages: [["Night porter", "Is there any post?"], jack("There is, as it happens."), ["Night porter", "There’s a proper time for post. After rounds."], jack("It’s got your name on it."), ["Night porter", "They all say that."],
      ["Night porter", "I’m to be let home when I’m relieved, and I’ll not be relieved if the count’s short. You see how it is."], ["Night porter", "Back to nine, please, sir."]] },
    { pages: [["Night porter", "Is there any post?"], jack("Still no."), ["Night porter", "Thirty-one years. You’d think there’d be a card."],
      ["Night porter", "I’m to be let home when I’m relieved, and I’ll not be relieved if the count’s short. You see how it is."], ["Night porter", "Back to nine, please, sir."]] }], { tr_met: true });
  art("home-bookcase", 40, 29.4); house.cast.push({ id: "tully", sheet: "porter", x: 55.4, y: 30.4, sit: true, when: { tr_porter: true } });
  art("cottage-wooden-chair", 55.4, 30.2, 0, .7, { tr_porter: true });
  const letterPages = ["‘Release approved. You may go home at once. Kindly return the door.’", "It’s dated nineteen years ago.",
    "Somebody’s been let add a line at the bottom, in pencil. ‘Cuthbert. I’ve the lamp lit. — Una.’",
    ["Mr Tully", "…She’ll have let it go out by now."], jack("Go and see.")];
  scene("after", 48, 33.5, 20, 11, { tr_porter: true }, [
    { when: { tr_posted: true }, pages: [["Mr Tully", "…For me?"], ...letterPages, ["Mr Tully", "I put her in Room 6 myself. The postwoman. She never said she’d a letter for me."],
      jack("Would you have opened it?"), ["Mr Tully", "No. …It wasn’t time for the post."], ["Mr Tully", "Go on up. I’ll mind the door."]], set: { tr_read: true } },
    { pages: [["Mr Tully", "They were fed, you know. I always saw that they were fed."], jack("I know. There was stew."), ["Mr Tully", "If you do see the post…"], "He puts the door down. It takes him a while to let go of it."] }]);
  talk("tully", 55.4, 30.6, "Mr Tully", [
    { when: { tr_read: true, tr_road: true }, pages: ["I can see Room 9 from here. I could always have seen Room 9 from here."] },
    { when: { tr_read: true }, pages: ["I’ll go when the road’s clear. You wouldn’t leave a door till the last guest’s through it."] },
    { when: { tr_letter: true }, pages: [jack("Mr Tully. Post."), ...letterPages, "He reads it again. Then he folds it very small."], set: { tr_read: true, tr_posted: true } },
    { pages: ["Thirty-one years, and not so much as a card. It’d be Room 6 you’d want to ask, only there isn’t one."] }], { kind: null, prompt: "talk to Mr Tully", see: { revealWhen: "tr_porter" } });
  stop([46, 40, 50, 45], 48, 43);

  // ---------------------------------------------------------------- The New Wing: whoever’s next
  bed(14, 13, "#d9d2c0"); bed(21, 13, "#d9d2c0"); bed(28, 13, "#d9d2c0");
  solids.push([17, 8, 18, 16], [24, 8, 25, 16]);
  talk("ten", 12, 15.4, "Card, ink still wet", ["ROOM 10. THE PUBLICAN.\nAiring. Expected Thursday."], { solid: false });
  talk("eleven", 19, 15.4, "Card, ink still wet", ["ROOM 11. THE SNUG, ENTIRE. (6.)\nExpected Thursday."], { solid: false });
  talk("twelve", 26, 15.4, "Card, ink still wet", ["ROOM 12. MAN, BUS STOP.\nExpected Thursday."], { solid: false });
  scene("rota", 21, 18, 22, 5, { tr_porter: true }, [
    "Fresh paint. Three beds made up, with cards on them.", "THE PUBLICAN. THE SNUG, ENTIRE. MAN, BUS STOP.",
    jack("That’s everybody I told."), jack("They’re not finished. They’re working down the list."), "He takes the cards off the beds and puts them in his pocket."], { ev_rota: true });
  chest("new_chest", 30.4, 23.6, ["fresh_foam_refill", "pub_pretzel"], 10); art("home-side-table", 12, 24.6, 1.6);
  stop([10, 16, 32, 26], 21, 20);

  // ---------------------------------------------------------------- Front Hall
  wall("cw_front", 48, 24.5, 4, 1, -4, 0, { only: "north", held: "Braked, from the other side.", say: "" });
  talk("mason", 51.6, 19.2, "Chalked on the back of the wall", ["‘I was paid by the yard. I gave them a great many yards.’", "‘I left the road where it was. — D. Fitch, mason.’"], { kind: "carving", solid: false, prompt: "read the chalk" });
  scene("front", 48, 14, 14, 11, { tr_road: false }, [jack("The front door. And from this side it’s only a door."), "Across the lintel, very old: A CLEAR ROAD THROUGH, OR NO ROAD AT ALL."]);
  scene("clear", 48, 49, 100, 100, { tr_road: true }, [jack("I can see me own bed from here."), jack("Eighty paces. I was eighty paces from the front door the whole time.")]);
  device("tr_out", 48, 8, "frontdoor", "open the front door", { when: { tr_road: true }, lockedMessage: "It won’t budge. ‘A CLEAR ROAD THROUGH, OR NO ROAD AT ALL.’ There’s still a wall standing across the old road.", to: { room: "tr_step", x: 14, y: 9.4, set: { tr_end: true } } });
  Object.assign(r.barriers.at(-1), { w: 3, h: 1 });
  talk("coats", 42, 8.4, "A row of pegs", ["Coats. Hats. A bicycle clip. A fiddle case. None of them hooded, and all of them dusty.", jack("I’ll send people for those.")], { kind: "pegs", prompt: "look at the coats" });
  stop([40, 6, 56, 20], 48, 16);
  posts("pillar", [42, 12], [54, 12]);

  r.playerStart = { x: 48, y: 97.4 };
  r.hint = "Get out.";
  return f.done([53, 92], [28.6, 86], [36.6, 86], [24.6, 78], [5, 66], [12.4, 66], [28.4, 66], [36, 66], [4.4, 55], [13, 55], [22, 55], [30, 55], [6.4, 74], [12.6, 36], [27.6, 36], [4, 38], [9, 38], [39.4, 48], [57, 48], [46.6, 48 + 22], [54.4, 75], [59.8, 75], [67, 56 + 0], [73.6, 56], [64.6, 74], [73.4, 74], [63, 34], [80, 34], [87, 34], [99, 34], [85.4, 52], [99, 52], [86, 72], [94, 72], [40, 28], [44.4, 28], [51.6, 28], [56, 28], [12, 8], [21, 8], [30, 8], [44, 6], [52, 6]);
}

// =========================================================== Under the house
function theGoodsRoad() {
  const f = wing(2, "tr_goods", "The Goods Road", 96, 62, [7.5, 30.6], [
    ["cold", "Cold Store", 3, 24, 12, 34], ["stacks", "Barrel Rows", 18, 22, 36, 40], ["secret_mason", "The Mason’s Cupboard", 21, 46, 32, 55],
    ["road", "The Goods Road", 44, 20, 52, 54], ["dispatch", "Dispatch", 60, 26, 76, 40], ["arch", "The Arch", 36, 4, 60, 17], ["stair", "Goods Stair", 80, 28, 90, 38]
  ], [
    ["cold", "stacks", [12, 27, 18, 31]], ["stacks", "road", [36, 29, 44, 33]], ["stacks", "secret_mason", [25, 40, 28, 46], [28, 40, 31, 41]],
    ["road", "dispatch", [52, 31, 60, 35]], ["road", "arch", [46, 17, 50, 20]], ["dispatch", "stair", [76, 31, 80, 35]]
  ]);
  const { r, plan, house, secret, door, talk, scratch, art, chest, crew, fight, stop, device, posts, scene } = f;
  Object.assign(plan.finishes, { cold: 0, stacks: 0, secret_mason: 1, road: 2, dispatch: 1, arch: 2, stair: 0 });
  house.ruts.push([46, 6, 50, 54]); house.rails = [48, 8, 54];

  device("ride_up", 6.5, 27, "hatch", "climb into the dumbwaiter", { to: { room: "tr_house", x: 6.5, y: 46 } });
  scratch("cold", 10, 25, "GOODS GO STRAIGHT THROUGH. PEOPLE GO ROUND.", [jack("Same road. They’ve only put a floor on it.")]);
  posts("barrel", [4, 32.6], [5, 32.6], [10.6, 32.6]);
  scene("under", 48, 40, 8, 26, {}, [jack("That’s the old road again. Wheel marks and all, and these ones are wet."), jack("They keep the people who saw the barrels on top of the barrels.")]);

  posts("barrel", ...[24, 25, 26, 29, 30, 31].flatMap(x => [[x, 26.5], [x, 35.5]]), [20, 31], [20, 32], [34, 24], [34, 38]);
  crew("stacks", ["grunt", 24, 31], ["grunt", 31, 29], ["lobber", 33, 37]);
  chest("stacks_chest", 19.6, 24, ["pub_pretzel", "hops", "water"], 6);
  talk("sing", 28, 23.6, "Pinned to a stave", ["Thursday’s singing, by rota. If the guests ask, it is the pipes.", jack("Wouldn’t I love to hear pipes that knew the second verse.")]);
  secret("cw_mason", 26.5, 40.5, 3, 1, 3, 0, "secret_mason", [25, 40, 28, 46], "Another one. This wall’s been greased, too. Somebody looked after it.");
  talk("drawing", 23.4, 48, "A mason’s drawing", ["The house as it was: two doors, one table, one straight line.",
    "‘They asked how long I could make eighty paces. I said how much have you got.’", "‘The stone ones I cut. The ones across the road I hung on castors. Temporary, I told them. You did say temporary.’",
    "‘Shove the three on the line and it’s a road again. — D. Fitch.’", jack("I’d like to buy that man a drink.")], { kind: "drawing", prompt: "look at the drawing", set: { ev_mason: true } });
  chest("mason_chest", 30.4, 53.4, ["oak_stave", "iron_band", "pub_pretzel"], 18); art("shop-tool-rack", 27, 47.6, 1.8); art("shop-workbench", 26.4, 53.6, 3.6);

  // The gate knows goods from people by the label. It has never once looked up.
  house.scale = { flag: "tr_goodsgate", rect: [46.4, 23.6, 49.6, 26.8], at: [48, 25.2], jack: 14, sacks: [1, 2, 3, 5].map(stone => ({ flag: "sack_" + stone, stone })),
    labels: [{ take: "Label: PASSENGER.", refused: "PASSENGERS REFUSED. It says so in red." },
      { take: "Label: BARREL, FULL. 20 STONE.", stone: 20 }, { take: "Label: STATIONERY. 9 STONE. It’s been used before.", stone: 9 }],
    done: "ONE BARREL, FULL. OUTWARD. The gate goes up, and it doesn’t even look at him." };
  [[45, 23.8, 1], [45, 26.8, 2], [51, 23.8, 3], [51, 26.8, 5]].forEach(([x, y, stone]) => { device("hang_" + stone, x, y, "sack", stone + " stone", { flag: null, control: "sack", sack: "sack_" + stone, stone }); plan.fixtures.at(-1).label = String(stone); });
  device("labels", 45, 34.6, "labels", "take a label", { flag: null, control: "label" });
  f.gate("tr_goodsgate", 48, 19.5, 4, 1, "tr_goodsgate", "bars", "freight");
  scratch("goodsonly", 51, 20.9, "GOODS ONLY. PASSENGERS REFUSED.\nGoods must weigh what their label says.", [biddy("It reads the label, not the face. Put me down as nine stone of stationery. — B.T.")]);
  scratch("honest", 45, 20.9, null, [["Scratched, very neatly", "Be honest! Tell it you’re a passenger!\nBest wishes, A Prisoner (Released)."]], "left");
  talk("toll", 50.8, 44, "An old toll board, face to the wall", ["TOLL-HOUSE, OLD ROAD. Night book. ‘Passed: A HORSE, with A HOODED GENTLEMAN, on THE OLD ROAD. I waved. — C. Tully.’", "‘Waved’ has been scored out. So has the horse. Somebody’s written NOTHING over the top, very shakily."], { kind: "carving", prompt: "turn the board round", set: { tr_toll: true } });
  crew("road", ["grunt", 46.4, 46], ["shambler", 49.6, 50]); chest("road_chest", 48, 52.4, ["fresh_foam_refill", "pub_pretzel"], 7);
  stop([36, 29, 44, 33], 40, 31); stop([52, 31, 60, 35], 56, 33); stop([46, 20, 50, 23.4], 48, 22.2);

  // Dispatch: a ledger with a line cut out of it, and the carbon underneath.
  talk("ledger", 65, 28.4, "Outward ledger", ["‘Thursday. One barrel. Declared: empty. Weight: 40.’ And the same again, every Thursday, all the way down.", "Forty-one of them, and a slot where a line’s been cut out with a knife.", jack("They didn’t cut the barrels out. So what was it?")], { kind: "ledger", prompt: "read the ledger", set: { tr_cut: true } });
  talk("carbon", 72, 28.4, "Carbon copy", [{ when: { tr_cut: false }, pages: ["A stack of carbon paper. Whatever’s in it, there’s a year of it."] },
    { pages: ["They cut the line out of the book. They forgot the carbon.", "‘1 PARCEL. Stationery. 9 stone. To: the Dry Tap, shelf behind the bar. To be called for.’", "‘Remarks: Sneezed. Blessed it.’",
      "No signature. Only a small blot, where whoever it was turned the page too soon.", jack("Whoever you were, you were a gentleman.")], set: { ev_blot: true } }], { kind: "drawing", prompt: "go through the carbons" });
  talk("desknote", 68, 38.6, "Desk memorandum", ["All parcels over six stone to be opened, following the Incident.", "The previous clerk is not to be spoken of."], { kind: "paper", set: { tr_clerk: true } });
  device("tr_goods_plan", 62, 28.6, "desk", "take the loading plan", { message: "Loading plan · Check the Journal’s floor map. One corner’s been torn off." });
  crew("dispatch", ["grunt", 66, 34], ["brewhand", 72, 34]); art("scroll-cabinet-stocked", 75, 28.2, 1.8); art("supply-shelf-stocked", 62, 39.4, 2.2);

  // The Arch. As near to home as this road gets.
  door("arch_s", 48, 17.5, 4, 1, { inn_busy: false });
  fight({ area: "arch", flag: "tr_crew", start: "Two men and a barrel. They were expecting quieter.", waves: [[["grunt", 44, 9], ["grunt", 52, 9]], [["lobber", 39, 8], ["lobber", 57, 8], ["swarmer", 48, 7]], [["brewhand", 48, 8], ["grunt", 41, 12]]], lines: ["The two fellas from behind the pub.", "Mind your head.", "The foreman puts down his sandwich."], done: "One of them looks at Jim. ‘It’s the horse fella.’" });
  device("tr_st_goods", 56, 7, "stamp", "take the Goods stamp", { when: { tr_crew: true }, lockedMessage: "Not with company.", message: "GOODS stamp. It’s sticky with beer." });
  talk("barrels", 40, 7, "Thursday’s barrel", ["The brewer’s mark has been planed off every stave. They’ve missed a bit. A hare, running.", "Behind it, a bucket of little lead hares. ‘FOR PRESENTATION PINTS. Do not let the guest keep it.’",
    jack("…Ah. It’s been under me tankard handle since Thursday.")], { kind: "seals", prompt: "look at the barrel", set: { ev_seal: true } });
  f.fixture("arch", 48, 5.4); r.barriers.push({ kind: "fitting", x: 48, y: 5, w: 4, h: 1.4 });
  talk("archway", 48, 5.6, "OUTWARD. GOODS ONLY", [{ when: { tr_crew: false }, pages: ["Bolted."] }, { pages: ["Bolted, from the other side. There’s a draught under it. Wet coats and turf smoke.", "He puts his ear to it. A long way off, somebody’s murdering the second verse of something.", jack("Hold the stool, lads.")], set: { tr_arch: true } }], { kind: null, prompt: "try the arch", solid: false, w: 3.4 });
  talk("rope", 52.6, 7, "A cut rope", ["One pull, and the whole load comes free.", jack("I’ve shown half the parish that knot.")], { kind: "rope", prompt: "look at the rope" });
  posts("barrel", [38, 15.6], [39, 15.6], [57, 15.6], [58, 15.6], [58, 14.6]);

  device("climb_up", 85, 31, "goodsstair", "take the goods stair up", { to: { room: "tr_house", x: 90, y: 78.4 } });
  chest("stair_chest", 88.4, 36.4, ["hops", "water"], 5); stop([80, 28, 90, 38], 85, 35.6); stop([3, 24, 12, 34], 7.5, 30.6);
  r.hint = "Under the house.";
  return f.done([4.6, 24], [10.6, 24], [21, 22], [33, 22], [22, 46], [31, 46], [44.5, 29], [51.5, 30.4], [61, 26], [75, 26], [38, 4], [44.6, 4], [51.4, 4], [58, 4], [81, 28], [89, 28]);
}

// =========================================================== Outside
function theStep() {
  const r = site("tr_step", 28, 22, playlists.valley, { south: 14 }, "south", null);
  Object.assign(r, { name: "The Front Step", mechanisms: true, playerStart: { x: 14, y: 9.4 }, scenes: [], barriers: [], hint: "Follow the lane south, when you’re ready.", completeHint: "Out." });
  trail(r, "p", 1.5, [14, 9], [14, 14], [15, 18], [14, 22]);
  const flowers = [[5, 5, "tree-oak-b"], [22.6, 4.6, "tree-birch-a"], [4, 13, "tree-woodland-a"], [24, 14, "tree-woodland-b"], [6, 19, "fern-a"], [21, 19, "fern-a"], [8, 13, "bush-a"], [20, 13, "bush-a"]];
  for (const [x, y, id] of flowers) r.props.push(prop(id, x, y));
  r.house = { walls: [], art: [{ name: "cottage-wooden-chair", x: 18.6, y: 9.4, when: { tr_read: true } }], ruts: [], outside: { x: 14, y: 8 }, cast: [
    { id: "hen", sheet: "hen", x: 11.4, y: 15.4, when: { tr_hen: true } }, { id: "dermot", sheet: "dermot", x: 9.6, y: 9.4, when: { tr_dermot: true } }, { id: "tully", sheet: "porter", x: 18.6, y: 9.5, when: { tr_read: true } }] };
  r.barriers.push({ kind: "building", x: 14, y: 7, w: 5, h: 2 });
  const said = (id, x, y, name, prompt, variants, w = 1.4) => { r.interactables.push({ id, dialogue: id, name, prompt, x, y, w, d: 1 }); r.conversations[id] = { variants }; };
  const L = (speaker, ...t) => t.map(line => Array.isArray(line) ? { speaker: line[0], text: line[1] } : { speaker, text: line });
  const scene = (name, when, variants) => { const id = "tr_step_" + name; r.scenes.push({ id, x: 14, y: 11, w: 28, h: 22, when: { ["said_" + name]: false, ...when }, dialogue: id }); r.conversations[id] = { variants }; };
  const out = remark => ({ lines: L("", "Behind him there’s one small cottage, a chimney and a bit of a hedge.", jack("That’s never the whole of it."), "He walks round it. It takes him nine paces.", jack(remark),
    "Birds. Real ones. And a sign at the end of the lane."), set: { said_out: true } });
  scene("out", {}, [...["read_mason", "ev_mason"].map(flag => ({ when: { [flag]: true }, ...out("Paid by the yard.") })), out("I want to meet whoever measured that.")]);
  // What he says next depends on what he found in there.
  const hare = "Somebody down there knows this wee hare.", shelf = "There’s a shelf behind a bar I’d like a look at.";
  const signs = [[{ ev_seal: true, ev_blot: true }, [hare, "And there’s a shelf behind a bar I’d like a look at."]], [{ ev_seal: true }, [hare]], [{ ev_blot: true }, [shelf]], [undefined, ["Somebody down there’s been sending barrels up that road. I’d like a word."]]];
  said("lane", 18, 17.6, "Painted sign", "read the sign", signs.map(([when, words]) => ({ ...(when && { when }), lines: L("Painted sign", "Welcome to Schnitzelfritz Valley. We apologize in advance.", jack("Never heard of it."), ...words.map(jack), jack("Then I’m going home. Before Thursday.")), set: { tr_sign: true } })));
  r.props.push(prop("sign-a", 18, 17.6));
  said("hen", 11.4, 15.8, "Hen", "talk to the hen", [{ lines: L("Hen", "…", jack("Don’t give me that look. I let you OUT."), "She’s making for the meadow.") }]);
  said("dermot", 9.6, 9.9, "Dermot Pell", "talk to Dermot", [
    { when: { ev_blot: true }, lines: L("Dermot Pell", "It’s very big, isn’t it? Outside.", jack("She posted herself, you know. Six. To a pub called the Dry Tap."), "Did she? Well, now.", "I might call in. I owe her for forty letters.") },
    { lines: L("Dermot Pell", "It’s very big, isn’t it? Outside.", "If you hear of a woman with a knock like that, would you say Seven was asking for her?") }]);
  said("tully", 18.6, 10, "Mr Tully", "talk to Mr Tully", [{ lines: L("Mr Tully", "I’ll sit here a while. I’m not used to it being so bright.", "I’ll leave this door open. You said there’d be others.", jack("There will if I’m slow."), "Then I’ll keep a light in it. That’s what a night porter’s for.") }]);
  // Rooms that lose somebody lose the conversation too.
  r.interactables = r.interactables.map(i => ({ ...i, ...({ hen: { revealWhen: "tr_hen" }, dermot: { revealWhen: "tr_dermot" }, tully: { revealWhen: "tr_read" } }[i.id]) }));
  r.interactables.push({ id: "front", prompt: "go back in", x: 14, y: 8.6, w: 2.4, d: 1, device: { flag: null, to: { room: "tr_house", x: 48, y: 10.6 } } });
  r.scenes.push({ id: "tr_step_lane", x: 14, y: 21.2, w: 6, h: 1.6, dialogue: "tr_leave" });
  r.conversations.tr_leave = { variants: [
    { when: { tr_sign: false }, lines: L("", "The lane runs down into a valley. There’s a sign.") },
    { lines: L("", "THE TEMPORARY HOUSE · The End", "The lane goes on down to Barstool Meadow. This is as far as Claude Dungeon 3 goes. Have a wander, or go back in and see what you missed.") }] };
  return r;
}

const rooms = [theHouse(), theGoodsRoad(), theStep()];

// ---- The journal ---------------------------------------------------------------
export function houseGoal(room, story) {
  const g = story.get, found = EVIDENCE.filter(([flag]) => g(flag));
  const stamps = [["tr_st_kitchen", "Kitchen"], ["tr_st_goods", "Goods"], ["tr_st_records", "Records"]];
  const left = stamps.filter(([flag]) => !g(flag)).map(([, name]) => name);
  let text, task = "";
  if (g("tr_end")) {
    text = "Jim’s out. Somebody’s sending barrels down a road that’s closed to everybody else, and there are three beds made up for his friends.";
    const ask = [g("ev_seal") && "the hare on the lead seal", g("ev_blot") && "a parcel left at the Dry Tap"].filter(Boolean);
    task = `Ask in the valley about ${ask.join(", and about ") || "whoever drinks what’s in those barrels"}.`;
  } else if (g("tr_porter")) {
    text = g("tr_road") ? "The old road is clear from door to door. Walk out of the front of it." : "The front door wants a clear road through the house. Shove away every wall that stands across the old road.";
    const still = [["cw_front", "north of the Lodge, from the Front Hall side"], ["cw_lodge", "between the Long Table and the Lodge"], ["cw_back", "south of the Long Table, outside Room 9"]].filter(([w]) => !g(w)).map(([, where]) => where);
    task = g("tr_road") ? (g("tr_note") ? "The front door is at the north end." : "There’s a bare patch of wall in Room 9, if he’d like to leave word for the next one.") : !g("ev_rota") ? "West from the Lodge, round to the Front Hall." : "Still standing: " + still.join("; ") + ".";
  } else if (g("tr_form")) { text = "Form 3 is signed. The Night Porter’s Lodge is north of the Long Table."; task = "He carries a door in front of him. Get behind it, or roll a wall into him."; }
  else if (!g("tr_hub")) { text = g("cw_nine_free") ? "Follow the Alternative Route: Reception, the Guest Corridor, and east." : "Get out of Room 9. Read what’s on the walls."; task = "Trust the scratches with a stamp in the top right corner."; }
  else {
    text = "The way out is north of the Long Table. It takes a Form 3 with three stamps. Still needed: " + (left.join(", ") || "Jim’s signature") + ".";
    const jobs = [];
    if (!left.length) jobs.push("Sign Form 3, on the north wall of the Long Table.");
    if (!g("tr_st_kitchen")) jobs.push(!g("tr_kitchen") ? "Kitchen: northwest of the Long Table." : g("tr_supper") ? "Kitchen: the stamp came up with the tray, west of the bells." :
      Number(g("tr_supper_misses")) >= 3 ? "Kitchen: Room 4 has a hen in it, Room 7 has Dermot, and Room 9 is Jim’s." : "Kitchen: flag the rooms that really have somebody in them, then send supper up.");
    else if (!g("tr_st_goods")) jobs.push(room.id !== "tr_goods" ? "Goods: down in the dumbwaiter, west of the Kitchen." : g("tr_goodsgate") ? "Goods: through the gate at the north end of the Goods Road." :
      Number(g("tr_label")) === 2 ? "Goods: stand on the plate. Jim is fourteen stone. The label says twenty." : "Goods: the gate wants a label, and the right weight on the plate.");
    if (!g("tr_st_records")) jobs.push(g("tr_f9") ? "Records: Jim’s own drawer is open, south of the Interview Room." : g("tr_queue") ? (Number(g("press_misses")) >= 2 || g("tr_intake") ? "Records: set the drums to what Jim really saw. A BARREL, TWO MEN, THE BACK DOOR." : "Records: tell the machine in the Interview Room what Jim saw.") :
      Number(g("queue_shoves")) >= 10 || Number(g("queue_rang")) >= 3 ? QUEUE_ANSWER : "Records: through the Cloakroom and the Waiting Room, east of the Long Table.");
    task = jobs.join("  ·  ");
  }
  return { test: true, title: room.name, text, task, complete: !!g("tr_end"), casebook: { title: `Evidence · ${found.length} of ${EVIDENCE.length}`, rows: found.map(([, name, line]) => [name, line]) } };
}
export const QUEUE_ANSWER = "Waiting Room, six shoves: NORTH, SOUTH, SOUTH, NORTH, NORTH, EAST. Shove the wall north of the way in, go up to the top and east one bay. The wall south of that, then the next one south. East one bay along the bottom, then north, north and east. The hand bell puts every wall back.";

export const temporaryHouse = {
  id: "claude-dungeon-3", label: "Claude Dungeon 3 (WL)", start: "tr_house", rooms, autosave: true,
  initial: { mug_tier: 3, inn_night: false, inn_busy: false, tr_fight: false }, kit: { pub_pretzel: 3, water: 3, hops: 3 }
};
