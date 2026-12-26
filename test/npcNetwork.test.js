import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as town from "../src/data/world/npcNetwork/town.js";
import { CAST, NEIGHBOURS, everyone, whereIs } from "../src/data/world/npcNetwork/cast.js";
import { PEOPLE, SCENES, SMALLTALK } from "../src/data/world/npcNetwork/talk.js";
import { heard } from "../src/data/world/npcNetwork/speech.js";
import { questLog, clues, curios, QUESTS } from "../src/data/world/npcNetwork/quests.js";
import { reader, own, derived, NIGHT, DAY, EVENING } from "../src/data/world/npcNetwork/flags.js";
import { ROUTE, CART, installNightCart, tickNightCart } from "../src/sim/nightCart.js";
import { createState, findInteractable, step, createLoadout, activeColliders } from "../src/sim/index.js";
import { installMechanisms, tickMechanisms } from "../src/sim/mechanisms.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { indexDefs } from "../src/sim/props.js";
import { syncParty } from "../src/sim/party.js";
import { counters } from "../src/sim/market.js";
import { createStory } from "../src/story/story.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import {townEdition} from "../src/data/goneToIreland/index.js";
import { chapters } from "../src/data/test5/chapters.js";
import { buildTrial, buildWorld, roundGoal } from "../src/data/test5/index.js";

const defs = Object.assign({}, ...["props", "buildings"].map(k => indexDefs(JSON.parse(readFileSync(`assets/${k}/manifest.json`)), k)));
// The town only reads a handful of Test 5’s facts; the long runs carry those, not all of them.
const start = { ...Object.fromEntries(Object.entries(chapters.town.save.story.flags).filter(([k]) => /^(mug_tier$|co_supper$|t5_)/.test(k))), nn_arrived: true };
// Walking between rooms rebuilds the town; a run asks for the same one again and again.
const cache = new Map();
const cached = (flags, edition) => {
  const key = (!!edition) + JSON.stringify(Object.entries(flags).filter(([k]) => !/^(nn_[ho]_|choice_read_|schnitzel|nn_told_)/.test(k)).sort());
  if (cache.size > 400) cache.clear();
  return cache.get(key) ?? cache.set(key, build(flags,edition).world).get(key);
};
const build = (flags,edition) => { const characters = {}; return { characters, world: town.dressTown(town.buildTown(characters), flags, edition) }; };
const settled = flags => { const f = { ...start, ...own(flags) }; return { ...f, ...derived(f) }; };

// ---- A player: walks through doors, opens things, reads, chooses. Uses the real
// story and dialogue engines and rebuilds the town on every arrival, like the game.
function play(random, { saveOften = false, edition } = {}) {
  let story, world, room, dialogue, looks;
  const log = [], told = new Set();
  const arrive = (to, flags) => {
    story = createStory({ ...flags, ...to.set });
    if (play.visits) story.load({ flags: story.snapshot(), visits: play.visits });
    world = cached(story.snapshot(),edition); room = world[to.room];
    assert.ok(room, "no such room at this hour: " + to.room);
    town.restoreTownLayout(room, story);
    dialogue = createDialogue({ conversations: room.conversations, story });
    looks = town.looks(room, story.snapshot());
  };
  const keep = () => { play.visits = story.toJSON().visits; return story.snapshot(); };
  play.visits = null;
  arrive({ room: town.SQUARE }, start);
  const me = {
    edition, get flags() { return story.snapshot(); }, get room() { return room; }, get world() { return world; }, get story() { return story; }, log, told,
    go(to) { const flags = keep(); arrive(to, saveOften ? JSON.parse(JSON.stringify(flags)) : flags); },
    talk(id, choose = options => Math.floor(random() * options.length)) {
      const said = [];
      assert.ok(dialogue.open(id, "x"), id);
      for (let n = 0; dialogue.isOpen; n++) {
        assert.ok(n < 400, id + " never ends");
        dialogue.update(99); said.push(dialogue.view().text);
        if (dialogue.choosing) { const o = dialogue.view().choices.options; assert.ok(o.length <= 9, "too many options"); log.push(id + " > " + o[me.last = choose(o)]); dialogue.chooseIndex(me.last); }
        else dialogue.advance();
      }
      town.news(story).forEach(line => told.add(line));
      const next = town.afterTalk(room, story, { x: 12, y: 12 }, looks);
      if (next) me.go(next);
      return said;
    },
    use(o) {
      if (o.device?.to) return me.go(o.device.to);
      if (o.door) return me.go(o.door);
      if (o.dialogue) return me.talk(o.dialogue);
    },
    options() {
      const list = [...room.npcs, ...room.interactables.filter(i => i.dialogue && !i.door || i.device?.to || i.door), ...room.exits.map(e => ({ id: e.id, door: e.to }))];
      if (room.nightCart) list.push({ id: "cart", door: room.nightCart.to });
      return list;
    }
  };
  return me;
}
const rng = seed => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x6d2b79f5 | 0) >>> 0) / 4294967296;
const DONE = QUESTS.map(q => "nn_" + q.id + "_done");

// Follows the journal like a player would: whatever each quest says to do next.
function follow(me, random, order, limit = 900) {
  for (let n = 0; n < limit; n++) {
    const open = questLog(me.flags,!!me.edition).filter(q => q.active && (q.id !== "mo" || me.flags.nn_so_done)); // the vote waits for the meeting
    if (me.flags.nn_so_done && !open.length) return n;
    const q = order.map(id => open.find(o => o.id === id)).find(Boolean) ?? open[0];
    if (!q) return n;
    const at = town.where(q.target, me.flags, me.world);
    if (q.target.person && !whereIs(q.target.person, me.flags)) { me.go({ room: "trade_pub" }); me.use(me.room.interactables.find(i => i.id === "nn_bed")); continue; } // asleep: so to bed
    if (at.cart) { me.go(me.room.id === town.SQUARE ? me.room.nightCart.to : { room: town.SQUARE }); continue; }
    if (at.room !== me.room.id) {
      if (!me.world[at.room]) { me.go({ room: "trade_pub" }); me.use(me.room.interactables.find(i => i.id === "nn_bed")); continue; }
      const door = me.world[town.SQUARE].interactables.find(i => i.id === at.room);
      if (door && !door.door) { me.go({ room: "trade_pub" }); me.use(me.room.interactables.find(i => i.id === "nn_bed")); continue; }
      me.go({ room: at.room }); continue;
    }
    const before = JSON.stringify(me.flags), near = o => Math.hypot(o.x - at.x, o.y - at.y);
    const person = q.target.person && me.room.npcs.find(p => p.person === q.target.person);
    const things = me.room.interactables.filter(i => i.dialogue || i.device?.to).sort((a, b) => near(a) - near(b));
    if (q.target.person && !person) assert.fail(q.id + ": " + q.target.person + " isn't where the journal says");
    // Look round the yard rather than at one spot, as the journal asks.
    const pick = person ?? (me.room.id === town.YARD ? things.filter(i => /timetable|pegs|arch/.test(i.id)).find(i => !me.flags[{ nn_timetable: "nn_so_timetable", nn_pegs: "nn_so_tags", nn_arch: "nn_so_arch" }[i.id]]) : things[0]);
    me.use(pick);
    if (JSON.stringify(me.flags) === before) me.stuck = (me.stuck ?? 0) + 1; else me.stuck = 0;
    assert.ok(me.stuck < 60, `${q.id} is stuck: "${q.task}" at ${me.room.id} ${pick?.id} ${JSON.stringify(at)}\n${me.log.slice(-12).join("\n")}`);
  }
  assert.fail("not finished: " + questLog(me.flags).filter(q => q.active).map(q => q.id + " " + q.task));
}

const visit = (me, id, phase, choose) => { me.go({ room: town.SQUARE, set: { nn_phase: phase } }); me.go({ room: whereIs(id, me.flags).room }); for (let n = 0; n < 3; n++) me.talk("nn_" + id, choose); };
const OPENERS = ["agnes", "niamh", "roisin", "greta", "edda"];
test("following the journal finishes the main story in any mood, and every branch turns up", () => {
  const seen = { nn_so_choice: new Set(), nn_so_via: new Set(), nn_so_dieter: new Set(), nn_sw_told: new Set(), nn_np_deal: new Set(), nn_lh_book: new Set(), nn_td_truth: new Set(), nn_ko_home: new Set(), nn_mo_carried: new Set() };
  for (let seed = 1; seed <= 60; seed++) {
    const random = rng(seed * 7919), me = play(random, { saveOften: seed % 2 });
    me.go({ room: "trade_pub" });
    for (const id of OPENERS) if (random() < .6) visit(me, id, DAY, () => 0);
    const order = QUESTS.map(q => q.id).sort(() => random() - .5);
    follow(me, random, order);
    assert.ok(me.flags.nn_so_done, "seed " + seed);
    for (const [flag, set] of Object.entries(seen)) set.add(me.flags[flag]);
    assert.ok([...me.told].some(t => t.includes("Finished · The Standing Order")));
  }
  for (const [flag, want] of [["nn_so_choice", 3], ["nn_so_via", 2], ["nn_so_dieter", 2], ["nn_sw_told", 3], ["nn_np_deal", 3], ["nn_lh_book", 2], ["nn_td_truth", 2], ["nn_ko_home", 3]])
    assert.equal([...seen[flag]].filter(Boolean).length, want, flag + " " + [...seen[flag]]);
});

test("the vote depends on who Jim has helped", () => {
  const vote = flags => { const story = createStory(settled({ meet_called: true, phase: EVENING, so_minute: true, ...flags })), room = build(story.snapshot()).world.trade_pub; town.restoreTownLayout(room, story);
    const conv = room.conversations.nn_lotte.variants[0]; story.apply(conv.set); return story.get("nn_mo_carried"); };
  assert.equal(vote({}), false);
  assert.equal(vote({ sw_done: true, np_done: true, td_done: true, lh_done: true, ko_done: true, ko_met: true, ko_home: 1 }), true);
});

test("a wanderer who ignores the journal can still finish everything afterwards", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const random = rng(seed * 104729), me = play(random);
    for (let n = 0; n < 700; n++) { const list = me.options(); me.use(list[Math.floor(random() * list.length)]); }
    follow(me, random, ["td", "ko", "np", "sw", "lh", "mo", "so"]);
    for (const q of QUESTS) if (me.flags["nn_" + q.id + "_start"]) assert.ok(me.flags["nn_" + q.id + "_done"], `seed ${seed}: ${q.id} never finished`);
  }
});

test("everything said in the town can actually be heard, and every flag it reads is one something sets", () => {
  const flags = {}, talks = [...Object.values(PEOPLE).flatMap(p => [...p.beats, ...p.topics]), ...SCENES];
  const missing = () => talks.filter(b => !flags["nn_h_" + b.id]).map(b => b.id);
  for (let seed = 1; seed <= 60 && missing().length; seed++) {
    const random = rng(seed * 31337), me = play(random);
    for (let n = 0; n < 1300; n++) { const list = me.options(), quests = questLog(me.flags).filter(q => q.active && q.target?.person);
      const chase = random() < .25 && quests.length && town.where(quests[Math.floor(random() * quests.length)].target, me.flags, me.world);
      if (chase && me.world[chase.room] && chase.room !== me.room.id) me.go({ room: chase.room }); else me.use(list[Math.floor(random() * list.length)]); }
    Object.assign(flags, me.flags);
  }
  assert.deepEqual(missing(), []);
  const source = ["talk", "cast", "quests", "town"].map(f => readFileSync(`src/data/world/npcNetwork/${f}.js`, "utf8")).join("\n");
  const read = new Set([...source.matchAll(/has(?:\.num)?\("([a-z_0-9]+)"\)/g)].map(m => m[1]));
  for (const p of Object.values(PEOPLE)) for (const b of [...p.beats, ...p.topics, ...p.idle]) for (const k of Object.keys(b.when ?? {})) read.add(k);
  // Include the edition-specific knot decision from a real Test 6 run.
  const random=rng(77891), six=play(random,{edition:townEdition});
  six.go({room:"trade_pub"});six.talk("nn_lotte",()=>0);
  follow(six,random,["so","ko","td","np","sw","lh","mo"]);
  const known = new Set(Object.keys({ ...flags, ...six.flags, ...derived({}) }));
  assert.deepEqual([...read].filter(k => !known.has("nn_" + k) && !known.has(k) && k !== "t5_note_wl_bowl") /* a field note, Test 5’s own */, []);
});

test("rewards are paid once, and all of them can be had in one run", () => {
  const me = play(rng(5)), first = () => 0, chat = () => { for (const phase of [DAY, EVENING]) for (const id of everyone()) {
    me.go({ room: town.SQUARE, set: { nn_phase: phase } });
    const at = whereIs(id, me.flags);
    if (at) { me.go({ room: at.room }); me.talk("nn_" + id, first); }
  } };
  for (const id of OPENERS) visit(me, id, DAY, first);
  follow(me, rng(5), QUESTS.map(q => q.id).reverse());
  for (const id of ["oisin", "klara", "conor"]) visit(me, id, DAY, first);
  for (let n = 0; n < 4; n++) chat();
  const { schnitzel_coin: coins, mug_tier: mug, garden_pretzels, garden_foam } = me.flags;
  assert.deepEqual([coins, mug, garden_pretzels, garden_foam], [(start.schnitzel_coin ?? 0) + 8 + 8 + 6 + 10 + 20, 3, 2, 2]);
  assert.ok(me.flags.drink_stout);
  chat();
  assert.equal(me.flags.schnitzel_coin, coins);
  assert.deepEqual(["pebble", "sock", "camomile"].map(k => me.flags["nn_give_" + k] ?? 0), [1, 1, 1]);
});

// ---- The place ------------------------------------------------------------------
const TIMES = {
  arrival: {}, evening: { phase: EVENING, so_start: true }, night: { phase: NIGHT, so_start: true, lh_start: true }, after: { phase: NIGHT, lh_seen: true, yard_open: true },
  middle: { so_start: true, sw_gert: true, sw_known: true, np_start: true, ko_met: true, yard_open: true }, meeting: { phase: EVENING, meet_called: true, ko_met: true, yard_open: true },
  finished: { sw_done: true, np_done: true, lh_seen: true, lh_done: true, td_done: true, ko_met: true, ko_home: 3, ko_done: true, so_done: true, so_choice: 1, yard_open: true },
  dusk: { phase: EVENING, sw_done: true, np_done: true, td_done: true, ko_met: true, ko_home: 1, ko_done: true, so_done: true, yard_open: true }, porters: { np_done: true, ko_met: true, ko_home: 2, ko_done: true }
};
function roam(state, x, y) {
  const solid = activeColliders(state), G = 2, p = state.player, seen = new Set(), queue = [[Math.round(x * G), Math.round(y * G)]], met = new Set();
  const free = (i, j) => i >= 1 && j >= 1 && i / G <= state.room.bounds.maxX - .4 && j / G <= state.room.bounds.maxY - .4 && !solid.some(b => Math.abs(b.x - i / G) < b.w / 2 + .5 && Math.abs(b.y - j / G) < b.h / 2 + .5 && resolveCircleAabb({ x: i / G, y: j / G }, .39, b));
  for (const [i, j] of queue) {
    const k = i + "," + j;
    if (seen.has(k) || !free(i, j)) continue;
    seen.add(k); Object.assign(p, { x: i / G, y: j / G });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { p.facing = { x: dx, y: dy }; const hit = findInteractable(state); if (hit) met.add(hit.target.id); queue.push([i + dx, j + dy]); }
  }
  return { met, at: (a, b) => seen.has(Math.round(a * G) + "," + Math.round(b * G)) };
}
const ready = (world, id, flags) => { const state = createState(world[id], defs), story = createStory(flags); state.player.loadout = createLoadout(2); installMechanisms(state, story); return { state, story }; };

for (const [name, some] of Object.entries(TIMES)) test("everybody and everything can be reached: " + name, () => {
  const flags = settled(some), { characters, world } = build(flags);
  for (const url of Object.values(characters)) assert.ok(existsSync(url), url);
  const placed = new Set();
  for (const room of Object.values(world)) {
    const things = [...room.interactables, ...room.npcs], ids = things.map(o => o.id);
    assert.equal(new Set(ids).size, ids.length, room.id + " repeats " + ids.filter((x, i) => ids.indexOf(x) !== i));
    for (const o of [...(room.standing || []), ...(room.cottage?.standing || [])]) assert.ok(existsSync(o.url), o.url);
    for (const p of room.npcs) { assert.ok(characters[p.character] || existsSync(`assets/cottages/${p.character}.png`), p.character); assert.ok(!placed.has(p.person), p.person + " is in two places"); placed.add(p.person); }
    for (const o of things) {
      if (o.dialogue && !o.door) assert.ok(room.conversations[o.dialogue], room.id + " " + o.id);
      if (o.device?.market) assert.ok(counters[o.device.market], o.id);
    }
    for (const to of [...things.map(o => o.door || o.device?.to), ...room.exits.map(e => e.to), room.nightCart?.to].filter(Boolean)) {
      if (!world[to.room]) assert.fail(room.id + " leads nowhere: " + to.room);
      const there = createState(world[to.room], defs);
      assert.ok(!there.colliders.some(b => resolveCircleAabb({ x: to.x, y: to.y }, .39, b)), `${room.id} -> ${to.room} ${[to.x, to.y]}`);
    }
    const { state } = ready(world, room.id, flags), walk = roam(state, state.player.x, state.player.y);
    assert.deepEqual(ids.filter(id => !walk.met.has(id)), [], room.id);
    for (const e of room.exits) assert.ok(walk.at(e.x, Math.min(e.y, room.bounds.maxY - 1)) || walk.at(e.x, e.y + 1) || walk.at(e.x, e.y - 1) || room.cottage, room.id + " way out " + e.id);
  }
  for (const id of everyone()) assert.equal(placed.has(id), !!whereIs(id, flags), id);
});

test("the night cart keeps to the road", () => {
  for (const flags of [settled(TIMES.night), settled({ ...TIMES.night, np_done: true, sw_done: true, td_done: true })]) {
    const { state } = ready(build(flags).world, town.SQUARE, flags), solid = state.colliders.filter(b => b.w && b.h), hits = new Set();
    for (let i = 1; i < ROUTE.length - 1; i++) for (let k = 0; k <= 1; k += .01) {
      const [x, y] = [0, 1].map(a => ROUTE[i - 1][a] + (ROUTE[i][a] - ROUTE[i - 1][a]) * k), wide = Math.abs(ROUTE[i][0] - ROUTE[i - 1][0]) > 3 ? 1.6 : .8;
      for (const b of solid) if (Math.abs(b.x - x) < b.w / 2 + wide && Math.abs(b.y - y) < b.h / 2 + .3) hits.add(`${i}: ${[x.toFixed(1), y.toFixed(1)]} ${b.id ?? ""} ${[b.x, b.y, b.w, b.h]}`);
    }
    assert.deepEqual([...new Set([...hits].map(h => h.split(" ").slice(2).join(" ")))], []);
  }
});

test("the night cart does her round with Jim behind her, waits if crowded, and forgives being lost", () => {
  const flags = settled(TIMES.night), { world } = build(flags), { state, story } = ready(world, town.SQUARE, flags), p = state.player, c = () => state.nightCart;
  Object.assign(p, { x: 56, y: 66, prevX: 56, prevY: 66 });
  const chase = () => { // steer along the cart's own track, a few steps behind
    for (let n = 0; n < 60 * 120 && !c().leave; n++) {
      trail.push([c().x, c().y]);
      const goal = trail[Math.max(0, trail.length - 90)], dx = goal[0] - p.x, dy = goal[1] - p.y, close = Math.hypot(c().x - p.x, c().y - p.y) < CART.near + 1;
      tickMechanisms(state, story); step(state, { moveX: close || Math.abs(dx) < .1 ? 0 : Math.sign(dx), moveY: close || Math.abs(dy) < .1 ? 0 : Math.sign(dy) }, 1 / 60);
    }
  };
  const trail = [];
  Object.assign(p, { x: 58.4, y: 70, prevX: 58.4, prevY: 70 });
  chase();
  assert.equal(c().leave?.room, town.YARD, JSON.stringify([c(), p.x, p.y]));
  assert.ok(c().leave.set.nn_yard_open && c().leave.set.nn_lh_seen);
  const messages = state.events.filter(e => e.type === "mechanism").map(e => e.message);
  assert.ok(messages.some(m => /five wicks/.test(m)) && messages.some(m => /oats/.test(m)));
  installNightCart(state); state.events.length = 0;
  Object.assign(p, { x: 56, y: 68 });
  for (let n = 0; n < 400; n++) tickNightCart(state);
  Object.assign(p, { x: c().x, y: c().y + 1 });
  const held = c().y; for (let n = 0; n < 60; n++) tickNightCart(state);
  assert.equal(c().y, held, "she won't be crowded");
  Object.assign(p, { x: 20, y: 60 });
  for (let n = 0; n < CART.patience + 5; n++) tickNightCart(state);
  assert.deepEqual([c().x, c().y], ROUTE[0]);
  assert.match(state.events.at(-1).message, /round again/);
});

// ---- The words and the journal ----------------------------------------------------
test("lines stay short, menus fit, and nobody announces a conspiracy on day one", () => {
  const all = () => true, none = () => false;
  for (const has of [all, none]) { has.num = () => (has === all ? 1 : 0); has.mug = 2; }
  const each = (id, lines) => { for (const l of lines) {
    const text = typeof l === "string" ? l : l.text;
    if (text) assert.ok(text.length <= 190, id + ": " + text);
    if (l.choices) { assert.ok(l.choices.length <= 6, id); for (const o of l.choices) { assert.ok(o.text.length <= 44, o.text); assert.ok(!(o.again && o.end), id); each(id, o.lines ?? []); } }
  } };
  for (const [id, p] of Object.entries(PEOPLE)) {
    assert.ok(CAST[id], id);
    assert.ok(p.idle.length && !Object.keys(p.idle.at(-1).when ?? {}).length, id + " always has something to say");
    for (const b of [...p.beats, ...p.topics]) for (const has of [all, none]) each(b.id, typeof b.lines === "function" ? b.lines(has) : b.lines);
    for (const t of p.topics) assert.ok(t.ask.length <= 44, t.ask);
  }
  for (const id of Object.keys(NEIGHBOURS)) assert.ok(SMALLTALK[id]?.length, id);
  assert.equal(Object.keys(CAST).length, 18 + 2); // and the two who came with Jim
  for (const [id, c] of Object.entries(CAST)) assert.ok(c.ties.length && c.about && c.haunt, id);
});

test("the town is quiet on arrival: one marker, one quest, then it opens up", () => {
  const me = play(rng(1)), marks = () => Object.values(me.world).flatMap(r => r.npcs).filter(n => town.marker(n, me.story)).map(n => n.person);
  assert.deepEqual(marks(), ["lotte"]);
  assert.deepEqual(questLog(me.flags).filter(q => q.active).map(q => q.id), ["so"]);
  me.go({ room: "trade_pub" });
  me.talk("nn_lotte", o => 0);
  assert.equal(town.marker({person:"lotte"},me.story,true),"offer");
  assert.deepEqual(questLog(me.flags).filter(q=>q.active&&!q.main),[]);
  for (let n = 1; n < 3; n++) me.talk("nn_lotte", o => 0);
  const now = marks();
  const offers=now.filter(person=>town.marker({person},me.story,true)==="offer");
  assert.ok(offers.length && !offers.includes("lotte"));
  assert.deepEqual(questLog(me.flags).filter(q=>q.active&&!q.main).map(q=>q.id),["mo"]);
  assert.ok(now.length > 1 && now.length < 7, now.join());
  assert.ok(now.map(id => town.marker({ person: id }, me.story)).includes("main"));
});

test("one quest is tracked at a time, untracking hides the way, and the guide always has a door", () => {
  const flags = settled({ so_start: true, sw_start: true, ko_start: true, td_start: true }), { world } = build(flags), story = createStory(flags);
  for (const [pin, title] of [[0, "The Standing Order"], [1, "Short Weight"], [3, "The Kobold of Coopers’ Court"], [5, "Two Sides of a Door"]]) {
    story.apply({ nn_track: pin });
    const g = town.goal(world[town.SQUARE], story);
    assert.equal(g.title, title); assert.equal(g.questPicker.active, pin);
    for (const room of Object.values(world)) { const cue = town.guide(world, room, story, {})({ x: 1, y: 1 }); assert.ok(Number.isFinite(cue.x) && cue.label && cue.stage.startsWith(pin ? "side:" : "job:"), room.id); }
  }
  story.apply({ nn_track: -1 });
  assert.equal(town.guide(world, world[town.SQUARE], story, {})({ x: 1, y: 1 }), null);
  assert.equal(town.goal(world[town.SQUARE], story).questPicker.active, -1);
  story.apply({ nn_track: 2 }); // not started: shows the main quest and marks nothing
  assert.equal(town.goal(world[town.SQUARE], story).questPicker.active, -1);
});

test("changed shops only sell things that exist, and gifts are real items", async () => {
  const { COUNTER_ITEMS, itemDef } = await import("../src/data/inventory_items.js");
  for (const [key, c] of Object.entries(counters)) if (key.startsWith("nn_")) { assert.ok(c.Buy.length, key); for (const i of c.Buy) assert.ok(itemDef(i.id)?.name && i.price > 0, key + " " + i.id); }
  for (const k of ["nn_give_pebble", "nn_give_sock", "nn_give_camomile"]) assert.ok(itemDef(COUNTER_ITEMS[k])?.name, k);
});

test("contradictions are listed as open, then explained; old talk can be reread with the choices made", () => {
  const before = clues(settled({ lh_ida: true, lh_edda: true, td_greta: true, td_klaus: true }));
  assert.deepEqual(before.filter(c => c.clash).map(c => c.title), ["Horse or cart?", "Who bolted the door?"]);
  const after = clues(settled({ lh_ida: true, lh_edda: true, lh_seen: true, td_greta: true, td_klaus: true, td_lotte: true }));
  assert.equal(after.filter(c => c.clash).length, 0);
  assert.equal(curios(settled({ di_cat: true })).filter(c => c.found).length, 1);
  const me = play(rng(3)); me.go({ room: "trade_pub" });
  const said = me.talk("nn_lotte", o => 0), page = heard("lotte", me.flags);
  assert.ok(page.length && page.flatMap(p => p.lines).some(l => said.includes(l.text)));
});

test("the town keeps to itself", async () => {
  const { buildTown } = await import("../src/data/world/tradeTown.js");
  const plain = buildTown({}); build(settled(TIMES.finished));
  assert.deepEqual(JSON.stringify(buildTown({})), JSON.stringify(plain));
  assert.ok(!plain.nn_yard && plain.trade_square.npcs.every(n => !n.id.startsWith("nn_")));
  const me = play(rng(9)); for (let n = 0; n < 300; n++) { const list = me.options(); me.use(list[n * 7 % list.length]); }
  const engine = /^(nn_|mug_tier$|schnitzel_coin$|drink_|garden_|choice_read_)/;
  for (const k of new Set([...Object.keys(start), ...Object.keys(me.flags)])) if (!engine.test(k)) assert.deepEqual(me.flags[k], start[k], k);
  const { createTitleMenu } = await import("../src/ui/titleMenu.js"), { CAMPAIGNS } = await import("../src/data/campaigns.js");
  assert.ok(!CAMPAIGNS.some(c => c.id === "claude-npc-network"));
  const menu = createTitleMenu({ campaigns: CAMPAIGNS.map(c => ({ ...c, hasSave: false })), test5Chapters: [{ id: "town", label: chapters.town.label }] });
  for (const label of ["Development", "Test Campaigns", "Test Campaign 5"]) menu.pick(menu.view().items.indexOf(label));
  assert.equal(menu.pick(menu.view().items.indexOf("Trade Town")), "chapter:test5:town");
});

test("Test 5 has the town, and only Test 5: way in, way out, party, goal outside", () => {
  const seed = (flags = {}, room = town.SQUARE) => ({ ...chapters.town.save, room, story: { ...chapters.town.save.story, flags: { ...chapters.town.save.story.flags, ...flags } } });
  const first = buildTrial(seed()), later = buildTrial(seed({ nn_arrived: true })),
    party = r => { const s = createState(r, defs); syncParty(s, createStory(seed().story.flags)); return s.party; };
  for (const world of [first, later]) {
    for (const id of [town.SQUARE, town.YARD, town.LOFT, "trade_pub"]) assert.ok(world[id].test5 && world[id].network && world[id].worldSite, id);
    assert.equal(world[town.SQUARE].exits.find(e => e.id === "south").to.room, "dry_forest");
    assert.equal(world.dry_forest.exits.find(e => e.id === "north").to.room, town.SQUARE);
    assert.ok(!world.dry_forest.network && !world.dry_tap.network);
  }
  // They walk in behind Jim, see to their own errands, and fall in again on the way home.
  assert.equal(party(first[town.SQUARE]).length, 2);
  assert.equal(party(later[town.SQUARE]).length, 0);
  assert.equal(party(later.dry_forest).length, 2);
  const lads = world => Object.values(world).flatMap(r => r.npcs ?? []).filter(n => ["farty", "melvin"].includes(n.person)).length;
  assert.deepEqual([lads(first), lads(later)], [0, 2]);
  assert.ok(!buildWorld(seed())[town.SQUARE], "the named Adventure is not touched");
  const read = (flags, room) => { const story = createStory(seed({ nn_arrived: true, ...flags }).story.flags); return roundGoal(story, later[room]); };
  assert.equal(read({}, "dry_forest").navigation.room, town.SQUARE);
  assert.match(read({}, "dry_forest").text, /north road to Trade Town.*Lotte|north road to Trade Town.*Taproom/);
  assert.equal(read({ nn_so_done: true }, "dry_forest").roundStep, "complete");
});

test("continuity: any four receipts establish custody without a single optional note", () => {
  const topic = PEOPLE.anselm.topics.find(t => t.id === "anselm_orders");
  const receipts = ["oats", "wicks", "casks", "horse", "hours", "scale"];
  let combinations = 0;
  for (let bits = 0; bits < 64; bits++) {
    const orders = receipts.filter((_, i) => bits & (1 << i));
    const flags = settled(Object.fromEntries(orders.map(k => ["so_" + k, true])));
    assert.equal(createStory(flags).matches(own(topic.when)), orders.length >= 4);
    if (orders.length !== 4) continue;
    combinations++;
    const lines = JSON.stringify(topic.lines(reader(flags)));
    assert.match(lines, /Board per head/);
    assert.match(lines, /Witnesses. Hold separately/);
    assert.match(lines, /I saw a delivery/);
    assert.doesNotMatch(lines, /six marks|under a bowl|my transfer slip/i);
  }
  assert.equal(combinations, 15);
  for (const [flag, detail] of Object.entries({
    cell_copy: /sewn into a coat/, ev_slip: /transfer slip/, ev_file: /My file/,
    ev_blot: /A carbon/, ev_seal: /barrel stave/, t5_note_wl_bowl: /under a bowl/
  })) {
    const flags = { ...chapters.town.save.story.flags, [flag]: true };
    assert.match(JSON.stringify(topic.lines(reader(flags))), detail);
  }
});

test("continuity: the bridge waits for the full exchange and older shop saves resume in place", () => {
  const save = chapters.town.save;
  const story = createStory(save.story.flags);
  const room = buildTrial(save)[town.SQUARE];
  town.restoreTownLayout(room, story);
  const dialogue = createDialogue({ conversations: room.conversations, story });
  const before = town.looks(room, story.snapshot());
  assert.ok(dialogue.open("trade_arrival"));
  while (dialogue.isOpen) {
    assert.ok(!story.get("nn_arrived"));
    dialogue.update(60);
    dialogue.advance();
  }
  assert.ok(story.get("nn_arrived"));
  assert.equal(town.afterTalk(room, story, {x:56,y:77}, before).room, town.SQUARE);
  const old = createStory(save.story.flags);
  const shop = buildTrial({ ...save, room: "trade_pub" }).trade_pub;
  town.restoreTownLayout(shop, old);
  assert.ok(old.get("nn_arrived"));
  assert.ok(shop.npcs.some(n => n.person === "lotte"));
  assert.ok(!save.story.flags.nn_arrived);
});

test("continuity: later receipts and side quests cannot rewrite Jim’s answer or the vote", () => {
  const me = play(rng(42), { saveOften: true });
  me.go({ room: whereIs("anselm", me.flags).room, set: own({ so_oats:true, so_wicks:true, so_horse:true, so_casks:true }) });
  me.talk("nn_anselm");
  me.talk("nn_anselm", options => {
    const index = options.findIndex(o => /lay these orders|keeping people/.test(o));
    return index === -1 ? options.length - 1 : index;
  });
  assert.ok(me.flags.nn_so_laid);
  const record = id => heard(id, me.flags).at(0);
  const receipt = () => heard("anselm", me.flags).find(p => p.id === "anselm_orders");
  const before = receipt();
  assert.match(JSON.stringify(before), /Witnesses. Hold separately/);
  me.go({ room:"trade_pub", set:own({ so_scale:true, so_hours:true, meet_called:true, phase:EVENING }) });
  assert.deepEqual(receipt(), before);
  me.talk("nn_lotte", () => 0);
  assert.ok(me.flags.nn_so_done);
  const meeting = record("lotte");
  assert.equal(meeting.id, "meeting");
  me.go({ room:town.SQUARE, set:own({ sw_done:true, td_done:true, np_done:true, ko_done:true, h_eoin_hello:true }) });
  assert.deepEqual(record("lotte"), meeting);
});

test("Test 6 journal first sends Jim to Róisín and can finish the town in either branch",()=>{
 for (const seed of [1,2,3]) {
  const random=rng(seed*77891), me=play(random,{saveOften:true,edition:townEdition});
  me.go({room:"trade_pub"});me.talk("nn_lotte",()=>0);
  assert.equal(questLog(me.flags,true).find(q=>q.main).target.person,"roisin");
  assert.ok(!me.flags.nn_ld_ida&&!me.flags.nn_ld_fritz);
  follow(me,random,["so","ko","td","np","sw","lh","mo"]);
  assert.ok(me.flags.nn_qm_knot, "knot clue");
  assert.ok(me.flags.nn_so_done);
 }
});
