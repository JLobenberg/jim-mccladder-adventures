// Enemies that hit back: all rules live in the sim.
import { enemyPose, kegPose, kegLayers } from "../src/render/enemyArt.js";
import { facingToRow } from "../src/render/anim.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createLoadout } from "../src/sim/loadout.js";
import { readFileSync } from "node:fs";
import { createState, step, snapshot, indexDefs, ENEMIES, ATTACKS, PLAYER_MAX_HP, INVULN_TICKS, RESPAWN_TICKS } from "../src/sim/index.js";
import room from "../src/data/room01.js";

const DT = 1 / 60;
const G = ENEMIES.grunt;
const IDLE = { moveX: 0, moveY: 0, attack: false };
const SWING = { moveX: 0, moveY: 0, attack: true };
const run = (s, intent, n) => { for (let i = 0; i < n; i++) step(s, intent, DT); };
const mk = (enemies) => createState({ id: "t", bounds: { minX: 0, minY: 0, maxX: 40, maxY: 30 }, playerStart: { x: 10, y: 10 }, obstacles: [], enemies });
const grunt = (x, y, id = "g") => ({ id, kind: "grunt", x, y });
const json = (p) => JSON.parse(readFileSync(p, "utf8"));

test("an enemy far away stays idle; within sight it chases at its own speed", () => {
  const s = mk([grunt(10 + G.sight + 3, 10)]);
  run(s, IDLE, 30);
  assert.equal(s.enemies[0].mode, "idle");
  const near = mk([grunt(10 + 5, 10)]);
  const d0 = near.enemies[0].x - near.player.x;
  run(near, IDLE, 60);
  assert.equal(near.enemies[0].mode, "chase");
  assert.ok(Math.abs((d0 - (near.enemies[0].x - near.player.x)) - G.speed) < 0.1, "closes about speed units in 1 s");
});

test("it telegraphs: windup does no damage, and damage lands only on active ticks", () => {
  const s = mk([grunt(10 + G.trigger - 0.05, 10)]);
  const hp = [];
  for (let i = 0; i < G.attack.windup + G.attack.active + 2; i++) { step(s, IDLE, DT); hp.push(s.player.hp); }
  assert.equal(s.enemies[0].mode, "attack");
  assert.ok(hp.slice(0, G.attack.windup).every((h) => h === PLAYER_MAX_HP), "no damage during windup");
  assert.equal(s.player.hp, PLAYER_MAX_HP - G.attack.damage, "exactly one hit");
});

test("Jim can dodge by stepping out of the latched swing during the windup", () => {
  const s = mk([grunt(10 + G.trigger - 0.05, 10)]);
  step(s, IDLE, DT); // the enemy begins its attack, aimed at where Jim stands
  assert.equal(s.enemies[0].mode, "attack");
  run(s, { moveX: 0, moveY: 1, attack: false }, G.attack.windup + G.attack.active); // sidestep south
  assert.equal(s.player.hp, PLAYER_MAX_HP, "swing hit nothing");
});

test("after a hit Jim is knocked back and immune for a while, and a swing is interrupted", () => {
  const s = mk([grunt(10 + G.trigger - 0.05, 10)]);
  run(s, IDLE, 5);
  step(s, SWING, DT);                       // Jim starts swinging into the windup
  assert.ok(s.player.attack);
  let guard = 0;
  while (s.player.hp === PLAYER_MAX_HP && guard++ < 200) step(s, IDLE, DT);
  assert.equal(s.player.hp, PLAYER_MAX_HP - 1);
  assert.equal(s.player.attack, null, "being hit cancels the swing");
  assert.equal(s.player.invuln, INVULN_TICKS);
  const x = s.player.x; run(s, IDLE, 8);
  assert.ok(s.player.x < x - 0.1, "knocked away from the enemy (west)");
  // a second enemy strike inside the immunity window does nothing
  s.enemies[0].mode = "attack"; s.enemies[0].t = G.attack.windup; s.enemies[0].hitPlayer = false;
  s.enemies[0].x = s.player.x + 0.8; s.enemies[0].y = s.player.y; s.enemies[0].facing = { x: -1, y: 0 };
  run(s, IDLE, G.attack.active);
  assert.equal(s.player.hp, PLAYER_MAX_HP - 1, "immune");
});

test("Jim's swing hurts an enemy, staggers it away and cancels its attack", () => {
  const s = mk([grunt(10 + ATTACKS.tankard.reach, 10)]);
  s.player.facing = { x: 1, y: 0 };
  const e = s.enemies[0];
  e.mode = "attack"; e.t = 1; // mid-windup
  step(s, SWING, DT); run(s, IDLE, ATTACKS.tankard.windup + 1);
  assert.equal(e.hp, G.hp - ATTACKS.tankard.damage);
  assert.equal(e.mode === "stun" || e.mode === "chase", true);
  assert.equal(e.hitPlayer, false);
  assert.equal(s.player.hp, PLAYER_MAX_HP, "staggered enemy never struck");
  const x = e.x; run(s, IDLE, 3);
  assert.ok(e.x > x || e.mode !== "stun", "pushed away from Jim (east)");
});

test("defeating an enemy takes its hp to 0; it stops moving and can't hurt Jim", () => {
  const s = mk([grunt(11, 10)]);
  s.player.facing = { x: 1, y: 0 };
  for (let i = 0; i < G.hp; i++) {
    s.enemies[0].x = 10 + ATTACKS.tankard.reach; s.enemies[0].y = 10;
    step(s, SWING, DT); run(s, IDLE, 40);
  }
  const e = s.enemies[0];
  assert.equal(e.hp, 0);
  const x = e.x;
  const hpAfterKill = s.player.hp;
  run(s, IDLE, 120);
  assert.equal(e.mode, "dead");
  assert.equal(e.x, x);
  assert.equal(s.player.hp, hpAfterKill);
});

test("at 0 hp Jim is defeated, controls stop, then he respawns at the start with full health and the room reset", () => {
  const s = mk([grunt(30, 20)]);
  s.player.hp = 1;
  s.enemies[0].x = 10.5; s.enemies[0].y = 10; s.enemies[0].mode = "attack"; s.enemies[0].t = G.attack.windup; s.enemies[0].facing = { x: -1, y: 0 };
  run(s, IDLE, 10);
  assert.equal(s.player.defeated, true);
  const pos = [s.player.x, s.player.y];
  run(s, { moveX: 1, moveY: 0, attack: true }, 30);
  assert.deepEqual([s.player.x, s.player.y], pos, "no control while defeated");
  assert.equal(snapshot(s).player.defeated, true);
  run(s, IDLE, RESPAWN_TICKS);
  assert.equal(s.player.defeated, false);
  assert.equal(s.player.hp, PLAYER_MAX_HP);
  assert.deepEqual([s.player.x, s.player.y], [10, 10]);
  assert.deepEqual([s.enemies[0].x, s.enemies[0].y], [30, 20], "enemy back at its post");
});

test("enemies stay out of walls and out of Jim", () => {
  const s = mk([grunt(11, 10)]);
  s.colliders.push({ x: 12, y: 10, w: 1, h: 8 }); // a wall between them
  run(s, IDLE, 200);
  const e = s.enemies[0];
  assert.ok(Math.hypot(e.x - s.player.x, e.y - s.player.y) >= e.radius + s.player.radius - 1e-6);
});

test("snapshot exposes enemies with mode, hp and attack phase", () => {
  const s = mk([grunt(10 + G.trigger - 0.05, 10)]);
  step(s, IDLE, DT);
  const e = snapshot(s).enemies[0];
  assert.deepEqual([e.id, e.mode, e.hp, e.maxHp], ["g", "attack", G.hp, G.hp]);
  assert.equal(e.attack.phase, "windup");
  assert.equal(snapshot(s).player.hp, PLAYER_MAX_HP);
});

test("unknown enemy kinds are rejected clearly", () => {
  assert.throws(() => mk([{ id: "x", kind: "dragon", x: 1, y: 1 }]), /unknown kind "dragon"/);
});

test("starter room: enemies stand in free space and out of sight of the start", () => {
  const defs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };
  const s = createState(room, defs);
  assert.ok(s.enemies.length >= 1);
  for (const e of s.enemies) {
    for (const c of s.colliders) {
      const overlap = Math.abs(e.x - c.x) < c.w / 2 + e.radius && Math.abs(e.y - c.y) < c.h / 2 + e.radius;
      assert.equal(overlap, false, `${e.id} overlaps a collider at (${c.x},${c.y})`);
    }
    assert.ok(Math.hypot(e.x - room.playerStart.x, e.y - room.playerStart.y) > G.sight, `${e.id} would attack at spawn`);
  }
});

test("each melee kind commits at windup, strikes and recoils on the same cardinal axis", () => {
  for (const [kind, def] of Object.entries(ENEMIES)) {
    if (def.attack.lob || kind === "kegmaster" || kind === "porter" || ["warder","caller","headbrewer"].includes(kind)) continue; // these have their own moves (claudeBoss1.test.js, temporaryHouse.test.js, midgame.test.js)
    for (const [x, y] of [[1,0], [-1,0], [0,1], [0,-1]]) {
      const d = def.trigger - 0.1;
      const s = mk([{ kind, id: "a", x: 10 - x*d + y*0.2, y: 10 - y*d + x*0.2 }]);
      const e = s.enemies[0], a = def.attack;
      const side = () => x ? e.y : e.x;
      const start = side();
      for (let i = 0; i <= a.windup + a.active; i++) {
        step(s, IDLE, DT);
        const view = snapshot(s).enemies[0];
        assert.deepEqual(view.facing, { x, y }, kind);
        assert.equal(side(), start, kind);
        const phase = i <= a.windup ? "windup" : "active";
        assert.equal(view.attack.phase, phase);
        if (phase === "windup") assert.equal(s.player.hp, PLAYER_MAX_HP);
        const row = facingToRow(view.facing);
        const pose = enemyPose(view, row, 0, i);
        if (["grunt", "shambler", "guardian"].includes(kind))
          assert.deepEqual(pose, {sheet:view.sprite, row, col:phase === "active" ? 2 : 1});
        else if (x) assert.equal(pose.flip, x < 0);
        else if (kind !== "brewhand") assert.equal(pose.row, y > 0 ? 0 : 1);
      }
      assert.equal(s.player.hp, PLAYER_MAX_HP - a.damage, kind);
      assert.deepEqual(s.player.knockDir, { x, y });
    }
  }
});

test("diagonal approaches line up before attacking and exact ties consistently choose vertical", () => {
  for (const kind of ["chicken", "swarmer", "grunt", "shambler", "brewhand", "rooster", "guardian"]) {
    const s = mk([{ kind, id: "a", x: 12, y: 12 }]);
    const e = s.enemies[0];
    e.rootTimer = 999;
    step(s, IDLE, DT);
    if (kind !== "rooster") assert.ok(e.x < 12 && e.y < 12);
    for (let i = 0; i < 180 && e.mode !== "attack"; i++) step(s, IDLE, DT);
    assert.equal(e.mode, "attack", kind);
    assert.deepEqual(e.facing, { x: 0, y: -1 }, kind);
    const a = ENEMIES[kind].attack;
    run(s, IDLE, a.windup + a.active);
    assert.equal(s.player.hp, PLAYER_MAX_HP - 1, kind);
  }
});

test("stepping just outside a peck or charge lane during windup evades the entire strike", () => {
  for (const kind of ["chicken", "brewhand", "rooster"]) {
    const { attack: a, trigger } = ENEMIES[kind];
    const s = mk([{ kind, id: "a", x: 10 - trigger + 0.05, y: 10 }]);
    const e = s.enemies[0];
    step(s, IDLE, DT);
    const ticks = Math.floor(a.radius * 10) + 1;
    run(s, { ...IDLE, moveY: 1 }, ticks);
    run(s, IDLE, a.windup - ticks);
    const start = e.x;
    for (let i = 0; i < a.active; i++) {
      step(s, IDLE, DT);
      assert.deepEqual(e.facing, { x: 1, y: 0 });
      assert.equal(e.y, 10);
    }
    if (a.lunge) assert.ok(e.x > start);
    assert.equal(s.player.hp, PLAYER_MAX_HP, kind);
  }
});

test("diagonal throws and Guardian marks keep their ground targets", () => {
  for (const kind of ["lobber", "guardian"]) {
    const s = mk([{ kind, id: "a", x: 7, y: 6 }]);
    s.enemies[0].rootTimer = 2;
    run(s, IDLE, 2);
    const [h] = s.hazards;
    assert.deepEqual([h.x, h.y], [10, 10]);
    if (kind === "lobber") {
      assert.deepEqual(s.enemies[0].facing, { x: 0.6, y: 0.8 });
      assert.deepEqual(h.launch, { x: 7, y: 6, release: 25 });
      assert.equal(enemyPose(snapshot(s).enemies[0], 0, 0, 0).sheet, "throw");
      assert.ok(kegLayers(snapshot(s).hazards[0]).target >= 0);
    }
    run(s, { ...IDLE, moveX: 1 }, h.delay - 1);
    assert.deepEqual([h.x, h.y], [10, 10]);
    step(s, IDLE, DT);
    if (kind === "lobber") {
      const impact = snapshot(s).hazards[0];
      assert.equal(kegPose(impact).burst, true);
      assert.equal(kegLayers(impact).spray, 0);
    } else assert.equal(h.launch, null);
    assert.equal(s.player.hp, PLAYER_MAX_HP);
  }
});

test("a pecker starting on Jim separates along a valid attack axis", () => {
  const s = mk([{ kind: "chicken", id: "a", x: 10, y: 10 }]);
  step(s, IDLE, DT);
  const e = s.enemies[0];
  assert.deepEqual(e.facing, { x: 0, y: 1 });
  assert.equal(e.x, 10);
  assert.ok(e.y < 10);
  run(s, IDLE, ENEMIES.chicken.attack.windup + 1);
  assert.equal(s.player.hp, PLAYER_MAX_HP - 1);
});

function pilotReplay(room, duel, tactic) {
  const defs = indexDefs(json("assets/props/manifest.json"), "props");
  const state = createState({ ...room, enemies:room.enemies.map(e => ({...e,duel})) }, defs);
  state.player.loadout = createLoadout(2);
  const events = [];
  let first = false;
  for (let tick = 0; tick < 600 && !state.player.defeated && state.enemies[0].hp > 0; tick++) {
    const p = state.player, e = state.enemies[0];
    const dx = e.x-p.x, dy = e.y-p.y;
    let intent = {moveX:0,moveY:0};
    if (tactic === "rush" || !first || e.duelOpening) {
      // Close distance before committing to the attack; aim at the reeling foe.
      const axe = Math.abs(dx) > .34 && Math.abs(dx)>Math.abs(dy) ? [Math.sign(dx),0] : [0,Math.sign(dy)];
      intent = {moveX:axe[0],moveY:axe[1]};
      if (Math.hypot(dx,dy) < 1.7 && !p.attack) intent.press = {action:"attack",...intent};
    } else if (e.mode === "attack" && e.duelCommit) {
      if (tactic === "block" && e.t >= 32 && !e.duelOpening) intent.block = true;
      if (tactic === "dodge" && e.t === 34) {
        const side = p.x < 8.5 ? 1 : -1;
        intent = {moveX:side,moveY:0,press:{action:"dodge",moveX:side,moveY:0}};
      }
    } else if (Math.hypot(dx,dy)>1.8) {
      const moveX = Math.abs(dx)>Math.abs(dy) ? Math.sign(dx) : 0;
      intent = {moveX,moveY:moveX ? 0 : Math.sign(dy)};
    }
    step(state,intent,DT);
    for (const ev of state.events.splice(0)) {
      if (ev.type === "hit") first = true;
      events.push({...ev, tick, hp:p.hp});
    }
  }
  return { state, events };
}

test("the isolated Brewhand commits through spam and defense earns a punish", async () => {
  const {brewhandPilotRooms,BREWHAND_PILOT} = await import("../src/data/world/brewhandPilot.js");
  const {campaignById} = await import("../src/data/campaigns.js");
  const {companyRooms} = await import("../src/data/company.js");
  const room = brewhandPilotRooms[BREWHAND_PILOT], campaign = campaignById(BREWHAND_PILOT);
  assert.equal(campaign.sessionOnly,true);
  assert.equal(campaign.initial.mug_tier,2);
  assert.equal(room.enemies.length,1);
  assert.ok(!Object.values(companyRooms).some(r=>r.enemies?.some(e=>e.duel)));
  const vanilla = pilotReplay(room,false,"rush");
  const rush = pilotReplay(room,true,"rush");
  assert.equal(vanilla.state.player.hp,5);
  assert.equal(vanilla.state.enemies[0].hp,0);
  assert.equal(rush.state.enemies[0].maxHp,ENEMIES.brewhand.hp);
  assert.equal(rush.state.enemies[0].hp,0);
  assert.ok(rush.state.player.hp < vanilla.state.player.hp);
  assert.ok(rush.events.some(ev=>ev.type==="duelResist"));
  assert.ok(rush.events.findIndex(ev=>ev.type==="hit") < rush.events.findIndex(ev=>ev.type==="duelBrace"));
  assert.ok(rush.events.some(ev=>ev.type==="duelStrike"));
  assert.ok(!rush.events.some(ev=>ev.type==="duelOpening"));

  for (const tactic of ["block","dodge"]) {
    const defense = pilotReplay(room,true,tactic);
    const opening = defense.events.find(ev=>ev.type==="duelOpening");
    const counter = defense.events.find(ev=>ev.type==="duelCounter");
    assert.ok(opening && counter && counter.tick > opening.tick,tactic);
    assert.equal(opening.blocked,tactic==="block");
    assert.equal(counter.hp,5,tactic);
  }
});

test("an early or exhausted block never grants the special clash opening",async()=>{
  const {brewhandPilotRooms,BREWHAND_PILOT}=await import("../src/data/world/brewhandPilot.js");
  const defs=indexDefs(json("assets/props/manifest.json"),"props");
  for (const guard of [5,1]) {
    const s=createState(brewhandPilotRooms[BREWHAND_PILOT],defs);
    s.player.loadout=createLoadout(2);
    Object.assign(s.player,{x:8.5,y:6.8,facing:{x:0,y:-1},guard});
    for (let i=0;i<62;i++) step(s,{...IDLE,block:guard===5||i>=33},DT);
    assert.ok(s.events.some(e=>e.type==="block"&&e.broke===(guard===1)));
    assert.ok(!s.events.some(e=>e.type==="duelOpening"));
  }
});

test("the Fork combat shortcut is the authored layout with both exact posts and only one opted-in enemy", async () => {
  const {brewhandForkRooms,BREWHAND_FORK}=await import("../src/data/world/brewhandFork.js");
  const {companyRooms}=await import("../src/data/company.js");
  const {campaignById}=await import("../src/data/campaigns.js");
  const {combatCues}=await import("../src/audio/sfx.js");
  const original=companyRooms.wild_fork, fork=brewhandForkRooms[original.id];
  const campaign=campaignById(BREWHAND_FORK);
  assert.equal(campaign.sessionOnly,true);
  assert.equal(campaign.start,original.id);
  assert.equal(campaign.initial.mug_tier,2);
  for (const key of ["bounds","playerStart","props","terrain","obstacles","gates","lights"])
    assert.equal(fork[key],original[key],key);
  const selected=fork.enemies.filter(e=>e.duel);
  assert.deepEqual(selected, [{...original.enemies.find(e=>e.id==="wild_hand"),duel:true}]);
  assert.deepEqual(fork.enemies.map(({duel,...enemy})=>enemy),original.enemies);
  assert.ok(!original.enemies.some(e=>e.duel) && original.exits.length && original.clearFlag);
  assert.equal(fork.exits.length,0);
  assert.equal(fork.clearFlag,undefined);
  assert.deepEqual(combatCues([{type:"duelBrace"},{type:"duelStrike"}]).sort(),["heavy","swing"]);

  const defs=indexDefs(json("assets/props/manifest.json"),"props");
  const path=[[19,26],[26.2,22],[28,19.6]];
  const d=v=>Math.abs(v)>.08?Math.sign(v):0;
  function replay(room,tactic) {
    const s=createState(room,defs);
    s.player.loadout=createLoadout(2);
    let waypoint=0, didHit=false;
    const events=[];
    for (let tick=0;tick<600&&!s.player.defeated&&s.enemies[0].hp>0;tick++) {
      const p=s.player, [e]=s.enemies;
      let intent={moveX:0,moveY:0};
      if (waypoint<path.length) {
        intent={moveX:d(path[waypoint][0]-p.x),moveY:d(path[waypoint][1]-p.y)};
        if (!intent.moveX&&!intent.moveY) waypoint++;
      } else {
        const dx=e.x-p.x,dy=e.y-p.y, distance=Math.hypot(dx,dy);
        const approach={moveX:Math.abs(dx)>.24?Math.sign(dx):0,moveY:Math.abs(dy)>.24?Math.sign(dy):0};
        if (tactic==="rush"||!didHit||e.duelOpening) {
          intent=approach;
          if(distance<1.65&&!p.attack) intent.press={action:"attack",...intent};
        } else if (e.mode==="attack"&&e.duelCommit) {
          if (tactic==="block"&&e.t>=32&&!e.duelOpening) intent.block=true;
          if (tactic==="dodge"&&e.t===34) intent={moveX:-1,moveY:0,press:{action:"dodge",moveX:-1,moveY:0}};
        } else if (distance>1.86) intent=approach;
      }
      step(s,intent,DT);
      for (const ev of s.events.splice(0)) {
        if (ev.type==="hit"&&ev.id===e.id) didHit=true;
        events.push({...ev,tick,playerHP:p.hp});
      }
    }
    assert.equal(waypoint,path.length);
    return {s,events};
  }
  const vanilla=replay(original,"rush"), rush=replay(fork,"rush"), dodge=replay(fork,"dodge");
  assert.equal(vanilla.s.player.hp,5);
  assert.equal(rush.s.player.hp,4);
  assert.equal(dodge.s.player.hp,5);
  for (const run of [vanilla,rush,dodge]) assert.equal(run.s.enemies[0].hp,0);
  assert.ok(!vanilla.events.some(event=>event.type==="duelStrike"));
  assert.ok(rush.events.some(ev=>ev.type==="duelStrike"&&ev.id==="wild_hand"));
  assert.ok(!rush.events.some(ev=>ev.type==="duelCounter"));
  const guarded=replay(fork,"block");
  for (const run of [dodge,guarded]) {
    assert.ok(run.events.some(ev=>ev.type==="duelOpening"&&ev.id==="wild_hand"&&ev.blocked===(run===guarded)));
    assert.ok(run.events.some(ev=>ev.type==="duelCounter"&&ev.id==="wild_hand"&&ev.playerHP===5));
  }
});
