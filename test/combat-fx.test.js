import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
// Brewmaster's Bonker: swing / hit events for the sounds, impact bursts and beer puddles, and the combat sound group.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createState, step, snapshot } from "../src/sim/index.js";
import { createSfx, combatCues, COMBAT_SFX, FARTY_COMBAT_SFX } from "../src/audio/sfx.js";
import { FX } from "../src/sim/fx.js";

const arena = (enemies = [], targets = []) => ({ id: "arena", bounds: { minX: 0, minY: 0, maxX: 30, maxY: 30 }, playerStart: { x: 15, y: 15 }, props: [], enemies, targets });
const IDLE = { moveX: 0, moveY: 0, attack: false }, SWING = { moveX: 0, moveY: 0, attack: true };
const run = (s, ticks, first = SWING) => { s.player.facing = { x: 1, y: 0 }; const all = []; for (let t = 0; t < ticks; t++) { step(s, t === 0 ? first : IDLE, 1 / 60); all.push(...s.events.filter((e) => e.type !== "pickup").splice(0)); s.events = s.events.filter((e) => e.type === "pickup"); } return all; };
const still = (s) => { for (const e of s.enemies) { e.mode = "idle"; } };

test("starting a swing queues exactly one swing event; holding the button doesn't repeat it", () => {
  const s = createState(arena(), {});
  s.player.facing = { x: 1, y: 0 };
  const ev = [];
  for (let t = 0; t < 40; t++) { step(s, SWING, 1 / 60); ev.push(...s.events.splice(0)); } // button held the whole time
  assert.equal(ev.filter((e) => e.type === "swing").length, 1);
});

test("a swing that hits nothing makes no hit event, impact or puddle", () => {
  const s = createState(arena(), {});
  const ev = run(s, 40);
  assert.equal(ev.filter((e) => e.type === "hit").length, 0);
  assert.equal(snapshot(s).fx.length, 0);
});

test("a struck enemy gives one hit event per swing, an impact burst and a beer puddle", () => {
  const s = createState(arena([{ id: "a", kind: "grunt", x: 16.3, y: 15 }]), {});
  const ev = run(s, 40);
  const hits = ev.filter((e) => e.type === "hit");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].id, "a");
  const decal = s.fx.find((f) => f.type === "decal");
  assert.ok(decal, "a puddle exists");
  assert.deepEqual([decal.x, decal.y], [hits[0].x, hits[0].y], "puddle is where it was struck (it then gets knocked back)");
});

test("several enemies in one swing: one hit event each, never twice for the same enemy", () => {
  const s = createState(arena([{ id: "a", kind: "grunt", x: 16.2, y: 14.6 }, { id: "b", kind: "grunt", x: 16.2, y: 15.4 }, { id: "far", kind: "grunt", x: 25, y: 15 }]), {});
  const ev = run(s, 40);
  const ids = ev.filter((e) => e.type === "hit").map((e) => e.id).sort();
  assert.deepEqual(ids, ["a", "b"], "the far one is untouched");
  assert.equal(s.enemies.find((e) => e.id === "far").hp, 3);
});

test("a second swing can hit the same enemy again (a new attack)", () => {
  const s = createState(arena([{ id: "a", kind: "grunt", x: 16.3, y: 15 }]), {});
  let n = run(s, 40).filter((e) => e.type === "hit").length;
  s.enemies[0].hp = 3; s.enemies[0].x = 16.3; s.enemies[0].y = 15; s.enemies[0].knockTicks = 0;
  n += run(s, 40).filter((e) => e.type === "hit").length;
  assert.equal(n, 2);
});

test("the training dummy takes damage too, so it counts as a hit", () => {
  const s = createState(arena([], [{ id: "dummy", x: 16.3, y: 15, hp: 3, radius: 0.5 }]), {});
  assert.equal(run(s, 40).filter((e) => e.type === "hit").length, 1);
});

test("effects age with sim ticks and then disappear (impact short, puddle longer)", () => {
  const s = createState(arena([{ id: "a", kind: "grunt", x: 16.3, y: 15 }]), {});
  run(s, 14); // the hit lands around tick 6-12
  const at = () => ({ impact: s.fx.some((f) => f.type === "impact"), decal: s.fx.some((f) => f.type === "decal") });
  assert.equal(at().decal, true);
  s.enemies[0].hp = 0; // keep it out of the way
  for (let t = 0; t < FX.impact.life + 14; t++) step(s, IDLE, 1 / 60);
  assert.deepEqual(at(), { impact: false, decal: true });
  for (let t = 0; t < FX.decal.life; t++) step(s, IDLE, 1 / 60);
  assert.equal(s.fx.length, 0);
  const snap = snapshot(s);
  assert.deepEqual(snap.fx, []);
});

test("the attack timing itself is unchanged", async () => {
  const { ATTACKS } = await import("../src/sim/attacks.js");
  assert.deepEqual([ATTACKS.tankard.windup, ATTACKS.tankard.active, ATTACKS.tankard.recovery, ATTACKS.tankard.reach, ATTACKS.tankard.radius], [6, 6, 14, 0.9, 0.6]);
});

// ---- audio -----------------------------------------------------------------------------------
function sfxRig(opts = {}) {
  const made = [];
  const audioFactory = (url) => { const a = { url, volume: 1, currentTime: 0, paused: true, plays: 0, preload: "", load() {}, play() { a.paused = false; a.plays++; return Promise.resolve(); }, pause() { a.paused = true; } }; made.push(a); return a; };
  return { made, sfx: createSfx({ sounds: COMBAT_SFX, volume: 0.5, audioFactory, ...opts }) };
}

test("combat sounds preload at moderate volume and use generated beer files", () => {
  const { made } = sfxRig();
  assert.equal(made.length,12);
  for (const [clip, file] of [[made[0], "tankard-swing"], [made[3], "beer-blast-launch"]]) {
    const path = "./assets/audio/sfx/elevenlabs-v1/" + file + ".wav";
    const revision = createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 8);
    assert.equal(clip.url, path);
  }
  assert.equal(made[1].url,"./assets/audio/sfx/elevenlabs-v1/tankard-light-thump.wav");
  for (const clip of made) assert.ok(existsSync(clip.url.split("?")[0]),clip.url);
  assert.ok(made.every(a => a.preload === "auto"));
  assert.equal(made[1].volume, 0.825);
  assert.equal(made[2].volume, 0.9);
  assert.ok(made.filter((a,i)=>i!==1&&i!==2).every(a=>a.volume>=0.45&&a.volume<=0.6));
});

test("the hit sound doesn't cut off the swing; the same sound restarts instead of stacking", () => {
  const { made, sfx } = sfxRig();
  sfx.play("swing"); sfx.play("hit");
  assert.equal(made[0].paused, false, "swing keeps playing");
  assert.equal(made[1].paused, false);
  sfx.play("hit"); assert.equal(made[1].plays, 2);
  assert.equal(made.filter((a) => !a.paused).length, 2);
});

test("combat sounds are silent when muted", () => {
  const { made, sfx } = sfxRig({ isMuted: () => true });
  assert.equal(sfx.play("swing"), false);
  assert.equal(made[0].plays, 0);
});

test("real swings play one light impact on a normal kill and one heavy on an IPA bonus", () => {
  const strike = tags => {
    const state = createState(arena([{kind:"grunt",id:"foe",x:16,y:15}]), {});
    state.enemies[0].tags = tags;
    state.enemies[0].hp = 1;
    state.player.loadout.drink = "ipa";
    return combatCues(run(state, 15));
  };
  assert.deepEqual(strike([]), ["swing","hit"]);
  assert.deepEqual(strike(["cursed"]), ["swing","heavy"]);
  assert.deepEqual(strike(["gas"]), ["swing","heavy"]);
});

test("only one cue for a duel strike, a successful launch or its contact", () => {
  assert.deepEqual(combatCues([{type:"duelStrike"}]), ["swing"]);
  assert.deepEqual(combatCues([{type:"swing",ranged:true}, {type:"dry"}]), []);
  assert.deepEqual(combatCues([{type:"spill"}]), ["launch"]);
  assert.deepEqual(combatCues([{type:"hit",ranged:true}, {type:"impact"}]), ["impact"]);
});

test("multiple targets share a melee cue without silencing a simultaneous projectile or guard break", () => {
  const hits = [{type:"hit"}, {type:"hit",heavy:true}, {type:"hit"}, {type:"hit",ranged:true}];
  assert.deepEqual(combatCues([...hits,{type:"block"},{type:"block",broke:true}]), ["heavy","impact","broke"]);
  assert.deepEqual(combatCues([]), []);
});


test("confirmed melee thump is distinct from swing, ranged and splash sounds, including staff strikes", () => {
  assert.deepEqual(combatCues([{type:"swing"}]), ["swing"]);
  assert.deepEqual(combatCues([{type:"hit"},{type:"hit"},{type:"hit"}]), ["hit"]);
  assert.deepEqual(combatCues([{type:"hit",splash:true}]), []);
  assert.deepEqual(combatCues([{type:"hit",ranged:true}]), ["impact"]);
  for(const set of [COMBAT_SFX,FARTY_COMBAT_SFX]) {
    assert.match(set.hit.file,/thump\.wav$/);
    assert.equal(set.hit.group,"melee");
    assert.equal(set.heavy.group,"melee");
    assert.ok(set.hit.gain>set.swing.gain);
    const {sfx,made}=sfxRig({sounds:set,isMuted:()=>true});
    assert.equal(sfx.play("hit"),false);
    assert.equal(made[1].plays,0);
  }
  assert.match(FARTY_COMBAT_SFX.hit.file,/wind-staff-thump/);
});
