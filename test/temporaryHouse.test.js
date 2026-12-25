import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { temporaryHouse, houseGoal, EVIDENCE, QUEUE_ANSWER } from "../src/data/world/temporaryHouse.js";
import { DUNGEON_TEMPLATES } from "../src/data/world/dungeonTemplates.js";
import { CAMPAIGNS, campaignById } from "../src/data/campaigns.js";
import { createTitleMenu } from "../src/ui/titleMenu.js";
import { activeColliders, respawn } from "../src/sim/index.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { snapshot } from "../src/sim/snapshot.js";
import { makeSave, sanitizeSave } from "../src/save/save.js";
import { begin, walk, use, follow, reload, win, route, weigh, state as say, look, rooms, QUEUE } from "./houseRoute.js";
import { lodge, play } from "./porterBot.js";

const goal = game => houseGoal(game.room, game.story);
const found = game => EVIDENCE.filter(([flag]) => game.story.get(flag)).length;
const last = game => game.read.slice(-14).join(" | ");

test("Claude Dungeon 3 (WL) sits under Development > Dungeons, after the others, with a save of its own", () => {
  const menu = createTitleMenu({ campaigns: CAMPAIGNS.map(c => ({ ...c, hasSave: false })) });
  const open = label => menu.pick(menu.view().items.indexOf(label));
  open("Development"); open("Dungeons");
  const { items } = menu.view();
  assert.equal(items.indexOf("Claude Dungeon 3 (WL)"), items.indexOf("Claude Dungeon 2") + 1);
  assert.equal(open("Claude Dungeon 3 (WL)"), "new:claude-dungeon-3");
  const campaign = campaignById("claude-dungeon-3");
  assert.equal(campaign.autosave, true);
  assert.ok(!campaign.sessionOnly, "it is kept between visits");
  // Nobody else's entry changed: everything that was only for the session still is.
  for (const t of DUNGEON_TEMPLATES.filter(t => t.id !== "claude-dungeon-3")) assert.equal(!!campaignById(t.id).sessionOnly, !t.autosave, t.id);
});

test("every piece stands on the floor, has one name, and leads somewhere real", () => {
  for (const room of temporaryHouse.rooms) {
    const ids = [...room.interactables, ...room.house.walls].map(o => o.id);
    assert.equal(new Set(ids).size, ids.length, room.id + ": " + ids.filter((x, i) => ids.indexOf(x) !== i));
    const plan = room.plan, floor = plan && [...plan.chambers.map(c => c.rect), ...plan.passages.flatMap(p => p.parts)];
    for (const o of room.interactables) {
      if (o.dialogue) assert.ok(room.conversations[o.dialogue], o.id);
      if (floor) assert.ok(floor.some(([l, t, r, b]) => o.x > l && o.x < r && o.y > t && o.y < b + 1), `${room.id}: ${o.id} is on the floor`);
      const to = o.device?.to;
      if (to) assert.ok(rooms[to.room] && !activeColliders(begin(null, { room: to.room }).state).some(b => !b.gate && resolveCircleAabb({ x: to.x, y: to.y }, .39, b)), o.id + " lands clear");
    }
    for (const s of room.scenes) assert.ok(room.conversations[s.dialogue], s.id);
    for (const c of room.inn?.checkpoints || []) assert.ok(!activeColliders(begin(null, { room: room.id }).state).some(b => resolveCircleAabb({ x: c.at[0], y: c.at[1] }, .39, b)), `${room.id}: retry point ${c.at}`);
  }
  for (const f of ["porter.png", "porter-rest.png"]) assert.ok(existsSync("assets/temporary-house/" + f));
});

test("the forged notices always have the stamp in the wrong corner, and the real ones never do", () => {
  let real = 0, forged = 0;
  for (const room of temporaryHouse.rooms) for (const f of room.plan?.fixtures || []) {
    if (f.kind !== "scratch" && f.kind !== "forged") continue;
    const text = room.conversations[f.deviceId].variants.flatMap(v => v.lines.map(l => l.text)).join(" ");
    if (f.kind === "scratch") { real++; assert.doesNotMatch(text, /Prisoner/); } else { forged++; assert.match(text, /Prisoner/); }
  }
  assert.ok(real >= 10 && forged >= 4, `${real} real, ${forged} forged`);
});

test("the Waiting Room: six shoves at best, and no shove anybody can make ever shuts them in", () => {
  const at = (c, r) => [64 + 5 * c, 36 + 5 * r], cells = [0, 1, 2].flatMap(r => [0, 1, 2, 3].map(c => [c, r])), id = (c, r) => r * 4 + c;
  const layouts = Array.from({ length: 16 }, (_, bits) => {
    const { state } = begin(null, { flags: { tr_hub: true, said_voice: true, ...Object.fromEntries([0, 1, 2, 3].map(i => ["cw_q" + i, !!(bits >> i & 1)])) }, at: at(0, 2) });
    const solid = activeColliders(state).filter(b => !b.gate), clear = ([x0, y0], [x1, y1]) => Array.from({ length: 21 }, (_, n) => n / 20).every(k => !solid.some(b => resolveCircleAabb({ x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k }, .41, b)));
    const links = cells.map(() => []);
    for (const [c, r] of cells) for (const [C, R] of [[c + 1, r], [c, r + 1]]) if (C < 4 && R < 3 && clear(at(c, r), at(C, R))) { links[id(c, r)].push(id(C, R)); links[id(C, R)].push(id(c, r)); }
    const walls = [0, 1, 2, 3].map(i => { const w = state.house.walls.find(o => o.id === "cw_q" + i), c = Math.floor((w.x - 62) / 5), r = Math.floor((w.y - 34) / 5); return w.w > w.h ? [id(c, r), id(c, r + 1)] : [id(c, r), id(c + 1, r)]; });
    return { links, walls };
  });
  const area = (bits, from) => { const seen = new Set([from]); for (const i of seen) for (const j of layouts[bits].links[i]) seen.add(j); return seen; };
  const name = (bits, set) => bits + ":" + Math.min(...set), first = area(0, id(0, 2)), nodes = new Map([[name(0, first), { bits: 0, set: first, d: 0 }]]), back = new Map();
  for (const [key, node] of nodes) layouts[node.bits].walls.forEach((sides, i) => {
    for (const from of sides.filter(s => node.set.has(s))) {
      const bits = node.bits ^ 1 << i, set = area(bits, from), k = name(bits, set);
      if (!nodes.has(k)) nodes.set(k, { bits, set, d: node.d + 1 });
      if (!back.has(k)) back.set(k, []);
      back.get(k).push(key);
    }
  });
  const wins = [...nodes].filter(([, n]) => n.set.has(id(3, 0)));
  assert.equal(Math.min(...wins.map(([, n]) => n.d)), 6);
  for (const [what, cell] of [["out", id(3, 0)], ["back in", id(0, 2)]]) {
    const can = new Set([...nodes].filter(([, n]) => n.set.has(cell)).map(([k]) => k));
    for (const k of can) for (const p of back.get(k) || []) can.add(p);
    assert.equal(can.size, nodes.size, "every position can still get " + what);
  }
});

test("the kitchen, the press and the scale each have one answer that can be worked out, and say why a wrong one is wrong", () => {
  const game = begin(null, { flags: { tr_hub: true, said_voice: true, tr_kitchen: true }, at: [20, 45] }), { house } = game.room;
  assert.deepEqual(house.bells.answer, ["4", "7", "9"]);
  use(game, "bell_4"); use(game, "bell_8");
  assert.match(use(game, "serve"), /Room 8 comes back untouched/);
  use(game, "bell_8"); assert.match(use(game, "serve"), /Room 7 hasn’t been fed/);
  use(game, "bell_7"); assert.match(use(game, "serve"), /very close/);
  assert.match(goal(game).task, /Room 9 is Jim’s/, "three misses and the journal says it out loud");
  use(game, "bell_9"); assert.match(use(game, "serve"), /Three trays/);
  // The scale: exactly one label and set of weights for a man of fourteen stone.
  const { scale } = rooms.tr_goods.house, sums = new Set();
  for (let bits = 0; bits < 16; bits++) sums.add(scale.jack + scale.sacks.reduce((n, s, i) => n + (bits >> i & 1 ? s.stone : 0), 0));
  assert.ok(sums.has(20)); assert.ok(!sums.has(9), "he can’t pass as stationery");
  // Every true statement is made of words the drums have.
  for (const f of house.press.files) f.words.forEach((w, n) => assert.ok(house.press.drums[n].includes(w), w));
});

test("the short way: only what the door asks for, and it still ends", () => {
  let g = begin();
  use(g, "cw_nine"); walk(g, 48, 64);
  assert.match(goal(g).text, /Kitchen, Goods, Records/);
  walk(g, 25, 45); assert.ok(win(g, "tr_kitchen"), "the doors open after the fight");
  for (const n of ["4", "7", "9"]) use(g, "bell_" + n);
  use(g, "serve"); use(g, "tr_st_kitchen"); use(g, "ride_down"); g = follow(g);
  use(g, "labels"); use(g, "labels"); use(g, "hang_1"); use(g, "hang_5"); weigh(g);
  walk(g, 48, 13); win(g, "tr_crew"); use(g, "tr_st_goods"); use(g, "climb_up"); g = follow(g);
  use(g, "cw_stair"); use(g, "cw_records"); walk(g, 64, 45);
  for (const [wall, side] of QUEUE) use(g, wall, [], side);
  walk(g, 93, 43); say(g, "A BARREL", "TWO MEN", "THE BACK DOOR"); use(g, "drawer9");
  use(g, "form3"); use(g, "cw_lodge"); walk(g, 48, 38.3);
  assert.ok(play({ lag: 8, fumble: .05, seed: 5, game: g }).won);
  for (let n = 0; n < 40; n++) g.tick();
  walk(g, 21, 20); walk(g, 48, 16); use(g, "cw_front", [], [0, 1]); use(g, "cw_back", [], [0, 1]);
  assert.equal(g.story.get("tr_road"), true);
  use(g, "tr_out"); g = follow(g);
  assert.equal(g.room.id, "tr_step"); assert.equal(g.story.get("tr_end"), true);
  assert.doesNotMatch(use(g, "lane") + last(g), /wee hare|shelf behind/, "he only talks about what he found");
  assert.match(last(g), /Before Thursday/);
});

test("the long way: every room, secret, statement and guest, saving and coming back as he goes", () => {
  let g = begin();
  const look4 = [];
  const read = (...ids) => ids.forEach(id => use(g, id));
  assert.match(last(g), /This isn’t the snug/);
  read("slip", "castors", "noroad"); assert.match(use(g, "cw_back"), /half an inch/);
  use(g, "cw_nine"); g = reload(g); assert.equal(g.story.get("cw_nine"), true, "the wall stays where he left it");
  read("register", "tr_house_plan", "stamps", "alt", "supper", "card4", "hen", "five", "cw_six"); g = reload(g);
  read("round", "bag", "parcel"); use(g, "dermot", ["What did", "Who", "Why", "I’d"]); read("eight", "eight_chest");
  walk(g, 48, 64); assert.match(last(g), /Is there any post/);
  read("custom", "tables", "form3"); assert.match(use(g, "cw_lodge"), /Form 3/);
  assert.match(use(g, "cw_hearth", [], [1, 0]), /four hundred years/); read("book", "hearth_chest");
  // Kitchen
  walk(g, 25, 45); assert.ok(win(g, "tr_kitchen")); read("badges", "cook", "menu");
  for (const n of ["4", "7", "9"]) use(g, "bell_" + n);
  use(g, "serve"); read("tr_st_kitchen", "stew", "hatchcard"); g = reload(g);
  // Under the house
  use(g, "ride_down"); g = follow(g); read("cold", "sing", "stacks_chest", "cw_mason", "drawing", "mason_chest", "toll", "road_chest", "goodsonly", "honest");
  assert.match(weigh(g), /NO LABEL/); use(g, "labels"); assert.match(weigh(g), /REFUSED/); use(g, "labels"); assert.match(weigh(g), /Too light/);
  use(g, "hang_1"); g = reload(g); use(g, "hang_5"); assert.match(weigh(g), /ONE BARREL/);
  read("ledger", "carbon", "desknote", "tr_goods_plan"); g = reload(g);
  walk(g, 48, 13); assert.ok(win(g, "tr_crew")); read("tr_st_goods", "barrels", "archway", "rope"); use(g, "climb_up"); g = follow(g);
  // Records
  read("goodscard", "cw_stair"); assert.match(use(g, "drawer9"), /Locked/); read("records_chest", "cw_records", "cloaks", "rule", "north", "south");
  walk(g, 68, 79); assert.ok(win(g, "tr_complaints")); read("complaint", "complaint_chest", "wait2", "wait1", "ticket");
  for (const [n, [wall, side]] of QUEUE.entries()) { use(g, wall, [], side); if (n === 2) g = reload(g); }
  walk(g, 93, 43); assert.equal(g.story.get("tr_queue"), true);
  read("press", "press2"); assert.match(use(g, "file"), /seeing nothing/); assert.ok(win(g, "tr_intake")); read("apron_chest");
  say(g, "A BARREL", "TWO MEN", "THE BACK DOOR"); say(g, "A LETTER", "THE COMMISSION", "THE OLD ROAD"); say(g, "A BARREL", "A HOODED GENTLEMAN", "THE OLD ROAD");
  say(g, "A HORSE", "A HOODED GENTLEMAN", "THE OLD ROAD"); say(g, "A HORSE", "ONE MAN ALONE", "THE SNUG");
  read("drawer9", "drawer6", "drawer7", "drawer1", "drawerF"); g = reload(g);
  assert.match(use(g, "form3"), /signs for himself/); use(g, "cw_lodge");
  // The Lodge, with a real player in it
  walk(g, 48, 38.3); assert.match(last(g), /It’s got your name on it/);
  assert.ok(play({ lag: 8, fumble: .05, seed: 5, game: g }).won); for (let n = 0; n < 40; n++) g.tick();
  assert.match(use(g, "tully"), /folds it very small/); g = reload(g);
  assert.equal(g.state.enemies.find(e => e.boss)?.hp ?? 0, 0, "he doesn’t get up again");
  read("ten", "eleven", "twelve", "new_chest"); assert.equal(found(g), EVIDENCE.length, "all the evidence there is");
  read("mason", "coats"); assert.match(use(g, "tr_out"), /won’t budge/);
  use(g, "cw_front", [], [0, 1]); assert.match(goal(g).task, /outside Room 9/); use(g, "cw_back", [], [0, 1]);
  assert.match(last(g), /Eighty paces/); g = reload(g);
  read("hen", "dermot"); use(g, "next", ["The walls"]); assert.match(use(g, "tully"), /always have seen Room 9/);
  // Anything he should have found and hasn’t?
  for (const room of temporaryHouse.rooms) for (const area of room.plan?.chambers || []) look4.push(area.visit);
  const missed = look4.filter(v => !g.story.get(v)); assert.deepEqual(missed.filter(v => !/secret/.test(v)), [], "every room has been walked through");
  use(g, "tr_out"); g = follow(g); assert.match(last(g), /Paid by the yard/);
  use(g, "lane"); assert.match(last(g), /wee hare.*shelf behind a bar/); read("hen", "dermot", "tully");
  g = reload(g); assert.match(goal(g).task, /lead seal, and about a parcel/); assert.equal(goal(g).casebook.rows.length, EVIDENCE.length);
  walk(g, 14, 20.8); assert.match(last(g), /The End/); g.travel = null; use(g, "front"); g = follow(g); assert.equal(g.room.id, "tr_house");
});

test("the Night Porter: patience wins, standing still and swinging wildly don’t, and it gets kinder", () => {
  const wins = (n, spec) => Array.from({ length: n }, (_, i) => play({ seed: i + 1, limit: 60 * 200, ...spec }).won).filter(Boolean).length;
  assert.equal(wins(3, { style: "still" }), 0); assert.equal(wins(3, { style: "mash" }), 0);
  assert.ok(wins(6, { lag: 8, fumble: .05 }) >= 4, "somebody paying attention gets home");
  const fresh = lodge(), again = lodge(); again.state.porter.tries = 3; delete again.boss().phase; again.tick();
  assert.ok(again.boss().maxHp < fresh.boss().maxHp * .75);
});

test("losing to him costs a walk through one door, and the letter ends it with nobody hurt", () => {
  let g = lodge({ tr_letter: true }, [48, 43]);
  walk(g, 48, 38.3);
  play({ style: "still", game: g }); assert.ok(g.state.player.defeated);
  respawn(g.state); for (let n = 0; n < 10; n++) g.tick();
  assert.equal(g.state.player.hp, g.state.player.maxHp); assert.ok(route(g, 48, 38.3), "the lodge is open again");
  walk(g, 48, 38.3); assert.ok(g.state.porter.awake, "and he starts again");
  // Hand it over the first time he stops to ask.
  const boss = g.boss(); boss.hp = 1; let asked = false;
  for (let n = 0; n < 600 && !asked; n++) { g.state.player.hp = g.state.player.maxHp; g.tick(); boss.hp = Math.min(boss.hp, boss.lessonFloor ?? 1); asked = !!g.state.porter.post; }
  if (!asked) { boss.hp = 0; for (let n = 0; n < 60 && !asked; n++) { g.tick(); asked = !!g.state.porter.post; } }
  assert.ok(asked, "he stops and asks for his post");
  use(g, "tully_post"); for (let n = 0; n < 60; n++) g.tick();
  assert.equal(g.story.get("tr_porter"), true); assert.match(last(g), /…For me\?.*I’ll mind the door/);
});

test("his walls and hints are drawn from what the game knows", () => {
  const g = begin(), snap = snapshot(g.state);
  assert.ok(snap.house.walls.some(w => w.id === "cw_nine"));
  assert.match(QUEUE_ANSWER, /NORTH, SOUTH, SOUTH, NORTH, NORTH, EAST/);
  g.story.apply({ tr_hub: true, tr_st_kitchen: true, tr_st_goods: true, queue_shoves: 10 });
  assert.ok(goal(g).task.includes(QUEUE_ANSWER), "ten shoves and the journal gives the answer");
  const save = sanitizeSave(JSON.parse(JSON.stringify(makeSave(g.state, g.story))), g.room); assert.deepEqual(save.story, makeSave(g.state, g.story).story);
});
