// Leveling trial: XP receipts, level unlocks, retry safety, and isolation from the other trials.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indexDefs } from "../src/sim/props.js";
import { createState } from "../src/sim/state.js";
import { step } from "../src/sim/step.js";
import { snapshot } from "../src/sim/snapshot.js";
import { createStory } from "../src/story/story.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { installProgression } from "../src/sim/progression.js";
import { midgameRooms, LEVELS, ELITES, WAVES, MIDGAME } from "../src/data/midgame.js";
import { initMidgame, retryWave, earn, abilityDef, requestSkill } from "../src/sim/midgame.js";
import { campaignById } from "../src/data/campaigns.js";

const json = (p) => JSON.parse(readFileSync(new URL("../" + p, import.meta.url)));
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };
const DT = 1 / 60, IDLE = { moveX: 0, moveY: 0 };
const make = (id = "midgame_levels") => {
  const s = createState(roomForCombatProfile(midgameRooms[id]), propDefs), story = createStory();
  initMidgame(s);
  if (s.room.progression) installProgression(s, story);
  s.midgame.melvin = 1e9;
  return { s, story };
};
// Play the roster, clearing each group by script, until `done` says stop.
function play(s, done) {
  const log = [];
  for (let i = 0; i < 30000 && !done(s); i++) {
    step(s, IDLE, DT);
    s.player.hp = s.player.maxHp;
    for (const e of s.enemies) e.hp = 0;
    log.push(...s.events.splice(0));
  }
  return log;
}

test("it is its own disposable launch and leaves the Midgame Trial alone", () => {
  const c = campaignById("midgame-levels");
  assert.ok(c.development && c.sessionOnly);
  const plain = make("midgame_arena").s;
  assert.equal(plain.progression, undefined);
  assert.equal(plain.player.maxHp, MIDGAME.hearts);
  assert.equal(snapshot(plain).midgame.rank, undefined);
  earn(plain, "wave_1"); // no curve: nothing happens
  assert.deepEqual(plain.midgame.unlocked, []);
});

test("six waves give levels 2 to 6, one new thing each, with modest hearts and attack", () => {
  const { s } = make();
  assert.equal(s.player.maxHp, 6);
  const log = play(s, st => st.midgame.phase === "won");
  assert.deepEqual(log.filter(e => e.type === "mgUnlock").map(e => [e.level, e.id]),
    [[2, "gust"], [3, "slam"], [4, "shield"], [5, "finisher"], [6, "perk:gust"]]);
  assert.equal(log.filter(e => e.type === "earned").length, 6);
  assert.deepEqual([s.progression.current.level, s.progression.current.xp, s.player.maxHp, s.progression.current.attack], [6, 350, 8, 0.25]);
  assert.equal(abilityDef(s, "gust").cooldown, 330);
  assert.equal(MIDGAME.abilities.gust.cooldown, 420);
});

test("dying and retrying never pays a reward twice", () => {
  const { s } = make();
  play(s, st => st.midgame.wave === 2 && st.midgame.phase === "fight");
  const before = { ...s.progression.current };
  for (let i = 0; i < 3; i++) {
    Object.assign(s.player, { hp: 0, defeated: true });
    retryWave(s);
    play(s, st => st.midgame.phase === "fight");
  }
  earn(s, "wave_1"); earn(s, "wave_2");
  assert.deepEqual(s.progression.current, before);
  assert.equal(s.midgame.wave, 2);
  assert.equal(s.player.maxHp, before.maxHp);
});

test("feats pay once, and cannot push a level early", () => {
  const { s, story } = make();
  earn(s, "feat_froth"); earn(s, "feat_froth"); earn(s, "feat_stagger");
  assert.equal(s.progression.current.xp, 20);
  assert.equal(story.get("xp_feat_froth"), true);
  const gaps = LEVELS.levels.slice(1).map((l, i) => l.xp - LEVELS.levels[i].xp);
  assert.ok(Math.min(...gaps.slice(1)) > LEVELS.rewards.feat_froth + LEVELS.rewards.feat_stagger);
});

test("a fresh start (Restart Trial reloads the page) is level 1 with nothing unlocked", () => {
  const { s } = make();
  assert.deepEqual([s.progression.current.level, s.progression.current.xp, s.midgame.unlocked.length], [1, 0, 0]);
  assert.equal(requestSkill(s, "gust"), false);
});

test("the tougher foes are fixed, bigger, and only in the leveling roster", () => {
  const { s } = make();
  s.midgame.wave = 4; s.midgame.wait = 1;
  const seen = new Map();
  for (let i = 0; i < 2000; i++) {
    step(s, IDLE, DT);
    s.player.hp = s.player.maxHp;
    for (const e of s.enemies) { seen.set(e.id, e); if (s.midgame.group < 3 || e.maxHp !== ELITES.ironwarder.hp) e.hp = 0; }
  }
  const big = [...seen.values()].filter(e => e.mg?.scale);
  assert.deepEqual(big.map(e => [e.kind, e.maxHp]), [["warder", ELITES.ironwarder.hp]]);
  assert.equal(snapshot(s).enemies.find(e => e.id === big[0].id).scale, ELITES.ironwarder.scale);
  assert.ok(WAVES.every(w => w.groups.every(g => g.every(row => row.length === 3))));
});
