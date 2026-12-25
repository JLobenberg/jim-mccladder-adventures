import test from "node:test";
import assert from "node:assert/strict";
import { claudeDungeon, PLANS, tiles } from "../src/data/world/claudeDungeon.js";
import { DUNGEON_TEMPLATES } from "../src/data/world/dungeonTemplates.js";
import { createState, restoreState, step, createLoadout, activeColliders, findInteractable } from "../src/sim/index.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { makeSave, sanitizeSave } from "../src/save/save.js";
import { createStory } from "../src/story/story.js";
import { gateArt } from "../src/render/gateArt.js";
import { parse, solve, stranded } from "./caskSolver.js";

const room = claudeDungeon.rooms[0];
const LEVELS = {
  bay: { goal: "C", moves: 1 }, soak: { moves: 3 }, deep: { moves: 7 }, doors: { moves: 4 },
  shot: { goal: "C", moves: 7 }, long: { both: true, raised: "PQ", moves: 7 }
};
const level = (id, extra) => parse(PLANS[id].rows, { ...LEVELS[id], ...extra });

function run(flags = {}, save) {
  const state = createState(roomForCombatProfile(room)), story = createStory({ ...claudeDungeon.initial, ...flags });
  if (save) story.load(save.story);
  state.player.loadout = createLoadout(3);
  installMechanisms(state, story);
  if (save) restoreState(state, sanitizeSave(save, state.room, 5));
  const tick = (intent = {}) => {
    tickMechanisms(state, story);
    step(state, { moveX: 0, moveY: 0, ...intent }, 1 / 60);
    for (const g of state.gates) if (g.openWhen) g.open = !!story.get(g.openWhen);
  };
  const put = (x, y, dx, dy) => Object.assign(state.player, { x, y, prevX: x, prevY: y, vx: 0, vy: 0, facing: { x: dx, y: dy }, aim: { x: dx, y: dy }, attack: null, queuedAction: null, cooldowns: {} });
  const settle = () => { for (let n = 0; n < 400 && (n < 90 || state.casks.some(c => c.dir)); n++) tick(); };
  const use = id => useDevice(state, story, state.interactables.find(i => i.id === id));
  return { state, story, tick, put, settle, use };
}
const origin = id => {
  const { x, y, mirror, rows } = PLANS[id], w = rows[0].length;
  return { w, at: i => [x + (mirror ? w - 1 - i % w : i % w) + .5, y + Math.floor(i / w) + .5], flip: mirror ? -1 : 1 };
};
// Play a solver answer with real button presses: smack when adjacent, blast from range.
function play(game, id, path) {
  const { at, flip } = origin(id);
  for (const m of path) {
    const [jx, jy] = at(m.jack), [bx, by] = at(m.from), [tx, ty] = at(m.to), dx = m.dir[0] * flip, dy = m.dir[1];
    const cask = game.state.casks.find(c => !c.sunk && !c.gone && c.x === bx && c.y === by);
    assert.ok(cask, id + " barrel at " + [bx, by]);
    assert.ok(!activeColliders(game.state).some(b => resolveCircleAabb({ x: jx, y: jy }, .39, b)), id + " standing room at " + [jx, jy]);
    game.put(jx, jy, dx, dy);
    game.tick(); // a plate under Jim takes effect before he swings
    game.tick(m.far > 1 ? { ranged: true } : { attack: true });
    game.settle();
    assert.deepEqual([cask.x, cask.y, cask.sunk], [tx, ty, m.sunk], id + " lands where the plan says");
  }
}

test("Claude Dungeon is registered in Development with its own temporary session", async () => {
  const { campaignById } = await import("../src/data/campaigns.js");
  const c = campaignById("claude-dungeon");
  assert.equal(c.label, "Claude Dungeon");
  assert.ok(c.development && c.sessionOnly && c.template && DUNGEON_TEMPLATES.includes(claudeDungeon));
});

test("the masonry matches every plan and each shutter has real gate art", () => {
  for (const id of Object.keys(PLANS)) for (const t of tiles(id)) {
    if (t.x === 47 && t.y === 63) continue; // the wall a barrel can break
    const wall = t.c === "#" || (t.c === "!" && t.edge);
    assert.equal(room.plan.rows[t.y][t.x] === "#", wall, id + " " + [t.x, t.y]);
  }
  for (const g of room.gates.filter(g => /^cd_(bay|doors|shot|soak)/.test(g.id))) assert.ok(gateArt(room, g), g.id);
});

test("every room is solvable at the intended length, and never leaves Jim stranded", () => {
  for (const [id, { moves }] of Object.entries(LEVELS)) {
    assert.equal(solve(level(id)).path.length, moves, id);
    // A longer-range vessel must not open a shortcut or a trap either.
    for (const range of [6, 16]) {
      const L = level(id, { range }), result = solve(L);
      assert.equal(result.path.length, moves, id + " range " + range);
      assert.equal(stranded(L, result).length, 0, id + " can always reach a bell");
    }
  }
});

test("the Long Cellar needs both stones, and two rooms need Beer Blast", () => {
  for (const raised of ["", "P", "Q"]) {
    const L = level("long", { raised, range: 16 }), result = solve(L);
    assert.equal(result.solved, false, "raised: " + raised);
    assert.equal(stranded(L, result).length, 0);
  }
  for (const id of ["deep", "shot"]) assert.equal(solve(level(id, { range: 1 })).solved, false, id);
});

test("solver answers work in the real simulation, end to end", () => {
  const game = run(), { state, story, use } = game;
  play(game, "bay", solve(level("bay")).path);
  assert.ok(story.get("cd_bay_open"));
  play(game, "soak", solve(level("soak")).path);
  play(game, "deep", solve(level("deep")).path);
  use("cd_post_p");
  play(game, "doors", solve(level("doors")).path);
  assert.ok(state.gates.find(g => g.id === "cd_doors").open);
  play(game, "shot", solve(level("shot")).path);
  assert.ok(story.get("cd_shot_open"));
  use("cd_post_q");
  game.tick();
  assert.ok(story.get("cd_ready_both") && !story.get("cd_long_open"));
  play(game, "long", solve(level("long")).path);
  game.tick();
  assert.ok(story.get("cd_long_open") && state.gates.find(g => g.id === "cd_long").open);
  assert.match(use("cd_done"), /Brass|Tap/i);
  assert.ok(story.get("cd_done"));
});

// Walk with held arrow keys only, around whatever is standing there right now.
function walk(game, x, y) {
  const { state, tick } = game, p = state.player, G = 4, key = (i, j) => i + "," + j;
  const solid = activeColliders(state), free = (i, j) => !solid.some(b => resolveCircleAabb({ x: i / G, y: j / G }, .4, b));
  const from = [Math.round(p.x * G), Math.round(p.y * G)], to = [Math.round(x * G), Math.round(y * G)];
  const prev = new Map([[key(...from), null]]), queue = [from];
  for (let n = 0; n < queue.length && !prev.has(key(...to)); n++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const at = [queue[n][0] + dx, queue[n][1] + dy];
    if (prev.has(key(...at)) || !free(...at)) continue;
    prev.set(key(...at), queue[n]); queue.push(at);
  }
  assert.ok(prev.has(key(...to)), `no way from ${[p.x, p.y]} to ${[x, y]}`);
  const path = [];
  for (let at = to; at; at = prev.get(key(...at))) path.unshift(at);
  for (const [i, j] of path) for (let n = 0; n < 90; n++) {
    const dx = i / G - p.x, dy = j / G - p.y;
    if (Math.hypot(dx, dy) < .09) break;
    tick({ moveX: Math.abs(dx) > .05 ? Math.sign(dx) : 0, moveY: Math.abs(dy) > .05 ? Math.sign(dy) : 0 });
  }
  assert.ok(Math.hypot(p.x - x, p.y - y) < .3, `stopped at ${[p.x, p.y]} short of ${[x, y]}`);
}
function press(game, id) {
  const hit = findInteractable(game.state);
  assert.equal(hit?.target.id, id);
  return useDevice(game.state, game.story, hit.target);
}

test("Jim can walk the whole dungeon, start to cask, on foot", () => {
  const game = run(), { state, story, tick } = game, p = state.player;
  const solveRoom = id => {
    const { at, flip } = origin(id);
    for (const m of solve(level(id)).path) {
      const [x, y] = at(m.jack), [bx, by] = at(m.from), [tx, ty] = at(m.to);
      const cask = state.casks.find(c => !c.sunk && !c.gone && c.x === bx && c.y === by);
      walk(game, x, y);
      tick({ moveX: m.dir[0] * flip, moveY: m.dir[1] }); // turn to face it
      p.cooldowns = {};
      if (m.far > 1) tick({ ranged: true });
      else if (m.dir[0]) tick({ attack: true });
      else assert.equal(press(game, cask.id), "");
      game.settle();
      assert.deepEqual([cask.x, cask.y], [tx, ty], id);
    }
  };
  const pull = (id, x, y) => { walk(game, x, y); tick({ moveY: -1 }); return press(game, id); };
  solveRoom("bay"); tick();
  walk(game, 52.5, 58); tick({ moveY: -1 }); tick({ attack: true }); game.settle();
  assert.ok(story.get("cask_strike"));
  pull("cd_survey", 54.5, 46.5);
  solveRoom("soak"); solveRoom("deep"); pull("cd_post_p", 33.5, 25.5); tick();
  walk(game, 33.5, 36); // the shortcut home
  solveRoom("doors"); solveRoom("shot"); pull("cd_post_q", 76.5, 15.5); tick();
  walk(game, 67.5, 36);
  solveRoom("long"); tick();
  walk(game, 52, 30.5);
  assert.ok(story.get("cd_ready"), "checkpoint before the Cellarman");
  state.enemies.find(e => e.kind === "guardian").hp = 0; tick(); tick();
  walk(game, 52.5, 5.5); tick({ moveY: -1 });
  press(game, "cd_done");
  assert.ok(story.get("cd_done"));
});

test("a shutter drops when its plate is empty, but never onto something in the way", () => {
  const { state, story, put, tick } = run(), gate = state.gates.find(g => g.id === "cd_doors");
  const plate = room.casks.plates.find(p => p.flag === "cd_doors_plate");
  put(plate.x + .5, plate.y + .5, 1, 0); tick();
  assert.ok(gate.open);
  put(gate.x, gate.y, 1, 0); tick();
  assert.ok(gate.open, "held open over Jim");
  put(gate.x - 4, gate.y - 1, 1, 0); tick();
  assert.equal(gate.open, false);
  assert.equal(story.get("cd_doors_plate"), false);
});

test("the first barrel sent north breaks into the Snug, and the bell brings it back", () => {
  const { state, story, put, tick, settle, use } = run();
  put(47.5, 67.5, 0, -1); tick({ attack: true }); settle();
  assert.ok(story.get("cd_crack") && state.casks[0].gone && state.gates.find(g => g.id === "cd_crack").open);
  assert.match(use("cd_bell_bay"), /roll home/);
  assert.deepEqual([state.casks[0].x, state.casks[0].y, state.casks[0].gone], [47.5, 66.5, false]);
  assert.ok(story.get("cd_crack"), "the wall stays broken");
});

test("barrels bowl over sleeping hens and hurt the Cellarman, then come back", () => {
  const { state, story, put, tick, settle } = run();
  const hens = state.enemies.filter(e => e.kind === "swarmer");
  tick();
  assert.ok(hens.length === 6 && hens.every(e => e.disabled));
  put(52.5, 57.6, 0, -1); tick({ attack: true }); settle();
  assert.ok(hens.every(e => e.hp === 0) && story.get("cask_strike"));
  const boss = state.enemies.find(e => e.kind === "guardian"), cask = state.casks.find(c => c.zone.id === "arena");
  Object.assign(boss, { x: cask.x, y: cask.y - 4 });
  const hp = boss.hp;
  put(cask.x, cask.y + 1.1, 0, -1); tick({ attack: true });
  for (let i = 0; i < 60; i++) tick();
  assert.ok(boss.hp <= hp - 5 && cask.gone);
  put(52.5, 68, 0, 1);
  for (let i = 0; i < 700; i++) tick();
  assert.equal(cask.gone, false);
});

test("positions, crossings and open doors survive a save, and used crossings survive the bell", () => {
  const game = run();
  play(game, "soak", solve(level("soak")).path);
  const save = JSON.parse(JSON.stringify(makeSave(game.state, game.story))), again = run({}, save);
  const wet = s => s.state.casks.filter(c => c.sunk).map(c => [c.x, c.y]);
  assert.deepEqual(wet(again), wet(game));
  assert.equal(wet(again).length, 1);
  again.story.apply({ seen_deep: true }); again.use("cd_bell_soak");
  assert.equal(wet(again).length, 1);
  again.story.apply({ seen_deep: false }); again.use("cd_bell_soak");
  assert.equal(wet(again).length, 0);
});
