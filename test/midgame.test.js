// Midgame combat prototype: its rules, and that nothing leaks into ordinary rooms.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indexDefs } from "../src/sim/props.js";
import { createState } from "../src/sim/state.js";
import { step } from "../src/sim/step.js";
import { snapshot } from "../src/sim/snapshot.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { midgameRooms, MIDGAME, WAVES } from "../src/data/midgame.js";
import { initMidgame, requestSkill, retryWave, spawn, SKILLS } from "../src/sim/midgame.js";
import { hurtPlayer } from "../src/sim/damage.js";
import { addHazard } from "../src/sim/hazards.js";
import { campaignById } from "../src/data/campaigns.js";

const json = (p) => JSON.parse(readFileSync(new URL("../" + p, import.meta.url)));
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };
const DT = 1 / 60;
const IDLE = { moveX: 0, moveY: 0 };
const run = (s, ticks, intent = IDLE) => { for (let i = 0; i < ticks; i++) step(s, intent, DT); };
// An arena with the roster paused, so each rule can be tried on its own.
function arena(skills = SKILLS) {
  const s = createState(roomForCombatProfile(midgameRooms.midgame_arena), propDefs);
  initMidgame(s);
  s.midgame.wait = 1e9;
  s.midgame.melvin = 1e9;
  s.party = [];
  s.midgame.unlocked = [...skills];
  Object.assign(s.player, { x: 14, y: 12, prevX: 14, prevY: 12, facing: { x: 0, y: -1 } });
  return s;
}
const hold = (e) => Object.assign(e, { mode: "stun", stun: 600, stunMax: 600, kx: 0, ky: 0 });
const cast = (s, id, ticks = 1) => { assert.ok(requestSkill(s, id), id + " accepted"); run(s, ticks); };

test("the trial is a disposable Development launch with its own kit", () => {
  const c = campaignById("midgame");
  assert.ok(c.development && c.sessionOnly);
  const s = arena([]);
  assert.equal(s.player.hp, MIDGAME.hearts);
  assert.equal(s.player.loadout.mug, "wooden_tankard");
});

test("abilities are earned in order as waves fall, then the boss ends the trial", () => {
  const s = arena([]);
  s.midgame.wait = 1;
  const earned = [];
  let won = false;
  for (let i = 0; i < 20000 && !won; i++) {
    step(s, IDLE, DT);
    s.player.hp = s.player.maxHp;
    for (const e of s.enemies) e.hp = 0;
    for (const ev of s.events.splice(0)) {
      if (ev.type === "mgUnlock") earned.push(ev.id);
      if (ev.type === "mgWon") won = true;
    }
  }
  assert.ok(won);
  assert.equal(s.midgame.wave, WAVES.length - 1);
  assert.deepEqual(earned, ["gust", "slam", "shield", "finisher"]);
});

test("a skill does nothing until it is earned", () => {
  const s = arena([]);
  for (const id of SKILLS) assert.equal(requestSkill(s, id), false);
});

test("gust shoves, breaks a windup, clears airborne kegs, and bursts soaked foes", () => {
  const s = arena();
  const a = spawn(s, "brewhand", 14, 9), b = spawn(s, "brewhand", 16.5, 8);
  b.soak = 300;
  Object.assign(a, { mode: "attack", t: 5, facing: { x: 0, y: 1 } });
  addHazard(s, 14, 10, { delay: 60, life: 20, r: 1, damage: 1 });
  const hp = a.hp, y = a.y;
  cast(s, "gust", 1);
  assert.equal(a.mode, "stun");
  assert.ok(a.y < y);
  assert.equal(s.hazards.length, 0);
  assert.equal(a.hp, hp - 1);
  assert.equal(b.hp, hp - 4);
  assert.equal(requestSkill(s, "gust"), true); // queued, but still cooling
  const before = a.hp;
  run(s, 12);
  assert.equal(a.hp, before);
});

test("keg slam spends drink, hits a wide circle ahead, and locks Jim in its windup", () => {
  const s = arena();
  const a = spawn(s, "brewhand", 14, 9.9);
  hold(a);
  const fill = s.player.loadout.fill;
  cast(s, "slam", 1);
  assert.equal(s.player.loadout.fill, fill - 3);
  run(s, 10, { moveX: 1, moveY: 0 });
  assert.equal(s.player.x, 14);
  run(s, 30);
  assert.equal(a.hp, a.maxHp - 5);
  assert.ok(a.soak > 0);
});

test("a dry mug cannot slam", () => {
  const s = arena();
  s.player.loadout.fill = 2;
  cast(s, "slam");
  assert.equal(s.player.attack, null);
});

test("wind shield takes three hits of any kind, then bursts", () => {
  const s = arena();
  cast(s, "shield");
  for (let i = 0; i < 3; i++) {
    assert.equal(hurtPlayer(s, 1, 14, 13, { blockable: false }), false);
    s.player.invuln = 0;
  }
  assert.equal(s.player.hp, s.player.maxHp);
  const a = spawn(s, "swarmer", 14, 10.5);
  run(s, 1);
  assert.equal(s.midgame.shield, null);
  assert.ok(a.hp < a.maxHp);
});

test("a warder resists frontal smacks and opens from behind", () => {
  const front = arena();
  const a = spawn(front, "warder", 14, 10.9);
  Object.assign(a, { facing: { x: 0, y: 1 }, rest: 100 });
  run(front, 30, { ...IDLE, attack: true });
  const guarded = a.maxHp - a.hp;
  const back = arena();
  const b = spawn(back, "warder", 14, 10.9);
  Object.assign(b, { facing: { x: 0, y: -1 }, rest: 100 });
  run(back, 30, { ...IDLE, attack: true });
  assert.ok(guarded > 0 && guarded < (b.maxHp - b.hp) / 3);
});

test("third smack is heavier only once Last Orders is earned", () => {
  for (const [skills, finisher] of [[[], false], [["finisher"], true]]) {
    const s = arena(skills);
    const seen = [];
    for (let i = 0; i < 3; i++) {
      step(s, { ...IDLE, attack: true }, DT);
      seen.push(!!s.player.attack.finisher);
      run(s, 30);
    }
    assert.deepEqual(seen, [false, false, finisher]);
  }
});

test("every second landed smack pours a drink back", () => {
  const s = arena();
  const a = spawn(s, "brewhand", 14, 10.9);
  s.player.loadout.fill = 0;
  for (let i = 0; i < 4; i++) {
    hold(a);
    Object.assign(a, { x: 14, y: 10.9 });
    step(s, { ...IDLE, attack: true }, DT);
    run(s, 30);
  }
  assert.equal(s.player.loadout.fill, 2);
});

test("a caller's refill lands unless she is hit", () => {
  for (const interrupt of [false, true]) {
    const s = arena();
    const ally = spawn(s, "brewhand", 4, 4), c = spawn(s, "caller", 14, 5);
    hold(ally);
    ally.hp = 2;
    c.mg.t = 0;
    run(s, 2);
    assert.equal(c.mg.move, "heal");
    if (interrupt) { c.hitTick = s.tick; }
    run(s, 110);
    assert.equal(ally.hp, interrupt ? 2 : 5);
  }
});

test("the boss ignores flinches, but a pillar crash or a froth burst leaves him open", () => {
  const s = arena();
  const boss = spawn(s, "headbrewer", 8, 4);
  Object.assign(s.player, { x: 8, y: 11, prevX: 8, prevY: 11, invulnerable: true });
  Object.assign(boss.mg, { t: 0, cycle: 0 });
  run(s, 110); // charges south into the pillar at (8, 7.5)
  assert.ok(boss.mg.open > 0, "winded");
  run(s, boss.mg.open + 5);
  boss.mg.t = 999;
  Object.assign(boss, { x: 14, y: 5 });
  Object.assign(s.player, { x: boss.x, y: boss.y + 3, prevX: boss.x, prevY: boss.y + 3, facing: { x: 0, y: -1 } });
  cast(s, "gust");
  assert.equal(boss.mg.open, 0, "a dry gust does not stagger him");
  s.midgame.cooldowns = {};
  boss.soak = 100;
  cast(s, "gust");
  assert.ok(boss.mg.open > 0);
});

test("retry restarts the fallen wave and keeps what was earned", () => {
  const s = arena(["gust", "slam"]);
  s.midgame.wave = 2;
  spawn(s, "brewhand", 14, 9);
  Object.assign(s.player, { hp: 0, defeated: true });
  retryWave(s);
  assert.equal(s.midgame.wave, 2);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.player.hp, s.player.maxHp);
  assert.deepEqual(s.midgame.unlocked, ["gust", "slam"]);
  run(s, 100);
  assert.ok(s.enemies.length);
  assert.ok(snapshot(s).midgame.marks.length);
});

test("ordinary rooms carry no midgame state", async () => {
  const room = (await import("../src/data/room03.js")).default;
  const s = createState(roomForCombatProfile(room), propDefs);
  run(s, 5);
  assert.equal(s.midgame, undefined);
  assert.equal(snapshot(s).midgame, undefined);
});

test("stress presets use repeatable, capped mixed rosters and remain session only",async()=>{
  const {stressRoom,startStress}=await import("../src/stress.js");
  const c=campaignById("stress");
  assert.ok(c.development && c.sessionOnly && c.start===stressRoom(20).id);
  assert.equal(stressRoom(999).midgame.count,20);
  assert.equal(MIDGAME.maintain,undefined);
  const make=n=>{
    const s=createState(roomForCombatProfile(stressRoom(n)),propDefs);
    initMidgame(s); startStress(s);
    return s;
  };
  for(const n of [10,20,40,80]){
    const s=make(n);
    const positions=s=>s.enemies.map(({kind,x,y})=>[kind,x,y]);
    assert.deepEqual(positions(s),positions(make(n)));
    assert.equal(s.enemies.length,n);
    assert.equal(new Set(s.enemies.map(e=>e.kind)).size,5);
    assert.ok(s.enemies.every(e=>e.relentless && e.provoked));
    assert.ok(s.midgame.unlocked.includes("finisher"));
    const initial=positions(s);
    s.enemies[0].hp=0;
    s.player.hp=2;
    requestSkill(s,"shield");
    run(s,10);
    assert.ok(s.midgame.cooldowns.shield>0);
    assert.equal(s.player.hp,s.player.maxHp);
    assert.equal(s.enemies.filter(e=>e.hp>0).length,n);
    assert.equal(s.enemies.length,n);
    assert.ok(s.enemies.some(e=>e.id==="mg-"+(n+1)));
    assert.notDeepEqual(initial,positions(s));
  }
});

test("Expanse: actual native combat, three spaced encounters, returnable road, retry and no ability unlocks", async()=>{
 const {rooms,start,retry,surface,voidBarriers}=await import("../src/expanseRealm.js");
 const c=campaignById("expanse-region");assert.ok(c.development&&c.sessionOnly);
 const s=createState(roomForCombatProfile(rooms.expanse_region),propDefs); initMidgame(s); start(s);
 assert.deepEqual(s.party.map(p=>p.id),["melvin"]);assert.deepEqual(s.midgame.unlocked,[]);
 // Real walking around entrance: south is protected by the void collider.
 run(s,300,{moveX:0,moveY:1});assert.ok(s.player.y<54 && surface(s.player.x,s.player.y));
 Object.assign(s.player,{x:12,y:48.8});run(s,290,{moveX:1,moveY:0});assert.ok(s.player.x>29);
 // Flood coverage establishes all major destinations and the return path on the single connected platform network.
 const q=[[12,50]],visited=new Set();while(q.length){let [x,y]=q.shift(),k=x+","+y;if(visited.has(k)||!surface(x,y))continue;visited.add(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])q.push([x+dx,y+dy]);}
 for(const k of ["40,48","41,24","41,8","70,25","17,23"])assert.ok(visited.has(k),k);
 assert.ok(voidBarriers().length<100);
 Object.assign(s.player,{x:40,y:48});run(s,2);assert.equal(s.enemies.length,2);
 let e=s.enemies[0];hold(e);Object.assign(s.player,{x:e.x,y:e.y+1,facing:{x:0,y:-1},aim:{x:0,y:-1}});
 run(s,35,{moveX:0,moveY:0,attack:true});assert.ok(e.hp<e.maxHp,"native melee hits a cultist");
 for(const e of s.enemies)e.hp=0;run(s,1);assert.ok(s.midgame.expanseGroups[0].cleared);
 Object.assign(s.player,{x:41,y:24});run(s,2);assert.equal(s.enemies.filter(e=>e.hp>0).length,2);for(let i=0;i<240&&!s.midgame.route;i++)run(s,1);assert.ok(s.midgame.route,"caster telegraphs an arc");
 const route=s.midgame.route;assert.ok(route.lines[0].len>0&&route.lines[0].len<=8.5);
 for(const e of s.enemies)e.hp=0;run(s,1);
 Object.assign(s.player,{x:41,y:9});run(s,2);assert.equal(s.enemies.filter(e=>e.hp>0).length,3);
 for(const e of s.enemies)e.hp=0;run(s,1);assert.ok(s.midgame.expanseWon);assert.equal(s.midgame.unlocked.length,0);
 s.player.hp=0;s.player.defeated=true;retry(s);assert.equal(s.player.hp,7);assert.equal(s.enemies.length,0);assert.equal(s.player.x,12);assert.equal(s.player.y,50);assert.equal(s.midgame.expanseGroups.length,3);assert.ok(s.midgame.expanseGroups.every(g=>!g.started));
});
