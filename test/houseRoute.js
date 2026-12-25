// Plays Claude Dungeon 3 the way a person does: walks on arrow keys, faces things,
// presses the button, reads to the end of the page. Fights in ordinary rooms are waved
// through (sword arms are tested elsewhere). Nothing sets a story flag by hand.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { temporaryHouse } from "../src/data/world/temporaryHouse.js";
import { createState, restoreState, step, createLoadout, activeColliders, findInteractable } from "../src/sim/index.js";
import { inZone } from "../src/sim/interact.js";
import { indexDefs } from "../src/sim/props.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { createStory } from "../src/story/story.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { makeSave, makeTransitionSave, sanitizeSave } from "../src/save/save.js";
import { addItem } from "../src/sim/inventory.js";

const json = path => JSON.parse(readFileSync(new URL("../" + path, import.meta.url)));
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };
export const rooms = Object.fromEntries(temporaryHouse.rooms.map(r => [r.id, r]));

export function begin(save = null, { room = temporaryHouse.start, flags = {}, at, registry = rooms } = {}) {
  const spec = registry[save?.room ?? room], state = createState(roomForCombatProfile(spec), propDefs), story = createStory();
  if (save) story.load(save.story); else story.apply({ ...temporaryHouse.initial, ...flags });
  state.player.loadout = createLoadout(3);
  if (!save) for (const [id, n] of Object.entries(temporaryHouse.kit)) addItem(state.player.inventory, id, n);
  installMechanisms(state, story);
  if (save) restoreState(state, sanitizeSave(JSON.parse(JSON.stringify(save)), spec));
  if (at) Object.assign(state.player, { x: at[0], y: at[1], prevX: at[0], prevY: at[1] });
  const game = { registry, state, story, room: spec, heard: [], read: [], inside: new Set() };
  game.dialogue = createDialogue({ conversations: spec.conversations, story });
  game.tick = (intent = {}) => {
    tickMechanisms(state, story);
    step(state, { moveX: 0, moveY: 0, ...intent }, 1 / 60);
    for (const g of state.gates) if (g.openWhen) g.open = !!story.get(g.openWhen);
    for (const e of state.events) if (e.message) game.heard.push(e.message);
    state.events.length = 0;
    const travel = scenes(game);
    if (travel) game.travel = travel;
  };
  game.tick(); game.tick();
  return game;
}
// Conversations that start by themselves, exactly as main.js looks for them.
function scenes(game) {
  const { state, story, room } = game;
  for (const z of [...room.exits, ...(room.scenes || [])]) {
    if (!inZone(state.player, z)) { game.inside.delete(z.id); continue; }
    if (game.inside.has(z.id) || game.dialogue.isOpen || state.player.defeated || !story.matches(z.when)) continue;
    game.inside.add(z.id);
    if (z.dialogue && game.dialogue.open(z.dialogue)) listen(game);
    if (z.to) return z.to;
  }
}
// Turn every page. `picks` chooses replies by the start of their text.
export function listen(game, picks = []) {
  const { dialogue } = game;
  for (let n = 0; n < 400 && dialogue.isOpen; n++) {
    dialogue.update(30);
    const v = dialogue.view();
    if (v.text) game.read.push(v.text);
    if (v.choices) {
      const want = picks.length ? picks.shift() : v.choices.options.at(-1), i = v.choices.options.findIndex(o => o.startsWith(want));
      assert.ok(i >= 0, `no reply starting "${want}" in ${v.choices.options}`);
      dialogue.chooseIndex(i);
    } else dialogue.advance();
  }
  assert.ok(!dialogue.isOpen, "the conversation ends");
}
const calm = game => { for (const e of game.state.enemies) if (e.boss !== "porter" && e.hp > 0) { e.hp = 0; e.mode = "dead"; e.dropped = true; } };

export function route(game, x, y) {
  const { state } = game, p = state.player, G = 4, key = (i, j) => i * 4096 + j, solid = activeColliders(state);
  const memo = new Map(), free = (i, j) => { const k = key(i, j); if (!memo.has(k)) memo.set(k, i > 0 && j > 0 && i < 500 && j < 500 && !solid.some(b => Math.abs(b.x - i / G) < b.w / 2 + .5 && Math.abs(b.y - j / G) < b.h / 2 + .5 && resolveCircleAabb({ x: i / G, y: j / G }, .41, b))); return memo.get(k); };
  const from = [Math.round(p.x * G), Math.round(p.y * G)], to = [Math.round(x * G), Math.round(y * G)], prev = new Map([[key(...from), null]]), queue = [from];
  for (let n = 0; n < queue.length && !prev.has(key(...to)); n++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const at = [queue[n][0] + dx, queue[n][1] + dy];
    if (prev.has(key(...at)) || !free(...at)) continue;
    prev.set(key(...at), queue[n]); queue.push(at);
  }
  if (!prev.has(key(...to))) return null;
  const path = [];
  for (let at = to; at; at = prev.get(key(...at))) path.unshift([at[0] / G, at[1] / G]);
  return path;
}
export function walk(game, x, y) {
  const { state, tick } = game, p = state.player, path = route(game, x, y);
  assert.ok(path, `${game.room.id}: no way from ${[p.x.toFixed(1), p.y.toFixed(1)]} to ${[x, y]}`);
  for (const [X, Y] of path) for (let n = 0; n < 90; n++) {
    const dx = X - p.x, dy = Y - p.y;
    if (Math.hypot(dx, dy) < .09) break;
    calm(game);
    tick({ moveX: Math.abs(dx) > .05 ? Math.sign(dx) : 0, moveY: Math.abs(dy) > .05 ? Math.sign(dy) : 0 });
    if (game.travel) return;
    p.hp = p.maxHp;
  }
  assert.ok(Math.hypot(p.x - x, p.y - y) < .3, `${game.room.id}: stopped at ${[p.x, p.y]} short of ${[x, y]}`);
}
export function look(game, dx, dy) { Object.assign(game.state.player, { facing: { x: dx, y: dy }, aim: { x: dx, y: dy }, knockTicks: 0, attack: null, queuedAction: null, invuln: 90 }); }

// Stand somewhere it can be reached from, face it, press the button.
export function use(game, id, picks, side = null) {
  const { state, story } = game, o = state.interactables.find(i => i.id === id);
  assert.ok(o, `${game.room.id}: ${id} is there`);
  const cx = o.x, cy = o.y - o.d / 2;
  for (const [dx, dy, gap] of [[0, -1, o.d / 2 + .7], [0, 1, o.d / 2 + .7], [1, 0, o.w / 2 + .7], [-1, 0, o.w / 2 + .7], [0, -1, o.d / 2 + .95], [1, 0, o.w / 2 + .95], [-1, 0, o.w / 2 + .95], [0, 1, o.d / 2 + .95]]) {
    if (side && (side[0] !== dx || side[1] !== dy)) continue;
    const x = Math.round((cx - dx * gap) * 4) / 4, y = Math.round((cy - dy * gap) * 4) / 4;
    if (!route(game, x, y)) continue;
    walk(game, x, y);
    if (game.travel) return null;
    look(game, dx, dy);
    const hit = findInteractable(state);
    if (hit?.target.id !== id) continue;
    if (hit.target.dialogue) { assert.ok(game.dialogue.open(hit.target.dialogue, hit.target.name), id + " has something to say"); listen(game, picks); game.tick(); return game.read.at(-1); }
    if (hit.target.device.to && story.matches(hit.target.device.when)) { game.travel = hit.target.device.to; return ""; }
    const said = useDevice(state, story, hit.target);
    for (let n = 0; n < 30; n++) game.tick();
    return said;
  }
  assert.fail(`${game.room.id}: ${id} can't be used from ${[state.player.x, state.player.y]}`);
}
// Through a door to another room: what main.js does with a save on the way.
export function follow(game) {
  assert.ok(game.travel, "there is somewhere to go");
  const to = game.travel, { state, story } = game;
  if (to.set) story.apply(to.set);
  const next = begin(makeTransitionSave(state, story, to), { registry: game.registry });
  next.read = [...game.read, ...next.read]; next.heard = [...game.heard, ...next.heard];
  return next;
}
export function reload(game) {
  const next = begin(makeSave(game.state, game.story), { registry: game.registry });
  assert.deepEqual(next.read, [], "nothing says itself twice after a reload");
  next.read = game.read; next.heard = game.heard;
  return next;
}
export function win(game, flag) {
  const { state, story, tick } = game;
  for (let n = 0; n < 90 && !state.inn.fight; n++) tick();
  assert.ok(state.inn.fight, flag + " starts");
  for (let n = 0; n < 60; n++) tick();
  const shut = state.gates.filter(g => !g.open).length;
  for (let n = 0; n < 2400 && !story.get(flag); n++) { state.player.hp = state.player.maxHp; for (const e of state.enemies) if (state.inn.fight?.crew.includes(e.id)) { e.hp = 0; e.mode = "dead"; e.dropped = true; } tick(); }
  assert.ok(story.get(flag), flag + " ends");
  for (let n = 0; n < 5; n++) tick();
  return shut - state.gates.filter(g => !g.open).length;
}

// Stand on the plate long enough for the needle to settle.
export function weigh(game) {
  walk(game, 48, 25.5);
  for (let n = 0; n < 80; n++) game.tick();
  return game.heard.at(-1);
}
// Turn each drum until it says the word, then file it.
export function state(game, ...words) {
  words.forEach((word, n) => { let said = ""; for (let k = 0; k < 6 && !said.endsWith(word + "."); k++) said = use(game, "drum" + n); assert.ok(said.endsWith(word + "."), word); });
  return use(game, "file");
}
export const QUEUE = [["cw_q1", [0, -1]], ["cw_q2", [0, 1]], ["cw_q1", [0, 1]], ["cw_q3", [0, -1]], ["cw_q2", [0, -1]], ["cw_q0", [1, 0]]];
