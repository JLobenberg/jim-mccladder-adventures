// Enemies: simulation only. A simple brain (idle -> chase -> attack -> chase), with the attack
// built from the same windup / active / recovery phases as Jim's swing, so the windup is
// a fair, readable telegraph and damage only happens in the active ticks.
import { moves, interruptTrial } from "./maltMoves.js";
import { stepTrial } from "./malt.js";
import { stepBrain } from "./midgame.js";
import { phaseAt, hitboxAt, phaseProgress, attackTotal } from "./attacks.js";
import { smashSeals } from "./smashSeals.js";
import { test5Pattern } from "./test5Bosses.js";
import { cardinal } from "./movement.js";
import { insideRect } from "./freight.js";
import { resolveWorld, rayHitsBox } from "./collision.js";
import { hurtPlayer, guardFacing, guardUp } from "./damage.js";
import { activeColliders } from "./gates.js";
import { slowFactor } from "./loadout.js";
import { addHazard, smashWarden } from "./hazards.js";
import { guildVolley, guildWeapons } from "./guild.js";
import { stepBlackthorn } from "./blackthorn.js";
import { stepKegmaster } from "./kegmaster.js";
import { stepPorter } from "./porter.js";

export const ENEMIES = {
  rooster: {
    hp: 10, radius: 0.58, speed: 2.25, sight: 10, trigger: 3.6, stun: 4, knockSpeed: 2,
    attack: { windup: 32, active: 13, recovery: 42, reach: 0.85, radius: 0.64, damage: 1, lunge: { speed: 12 } },
    sprite: "chicken", tint: 0xffb15c, scale: 1.9, tags: [], drops: ["hops", "water"]
  },
  guardian: {
    hp: 16, radius: 0.68, speed: 1.8, sight: 12, trigger: 2, stun: 3, knockSpeed: 1,
    attack: { windup: 35, active: 9, recovery: 38, reach: 1, radius: 1, damage: 1, guardCost: 3 },
    sprite: "shambler", tint: 0xa9ebbb, scale: 1.8, tags: ["cursed"], drops: ["beer_refill"]
  },
  grunt: {
    hp: 3,
    radius: 0.4,
    speed: 2.2,        // units/s (Jim walks at 6, so he can always back off)
    sight: 7,          // notices Jim within this distance
    trigger: 1.15,     // starts an attack when this close (centre to centre)
    stun: 14,          // ticks staggered when hit
    knockSpeed: 7,     // units/s at the start of the stagger, fading to 0
    attack: { windup: 20, active: 6, recovery: 34, reach: 0.75, radius: 0.5, damage: 1 },
    tags: [], drops: []
  },
  // Rotten Woods pair (placeholder boxes until art): a fast, fragile, territorial chicken and a
  // slow, tough shambling undead with a long, readable windup.
  chicken: {
    hp: 2, radius: 0.3, speed: 3.4, sight: 5, trigger: 0.95, stun: 10, knockSpeed: 8,
    attack: { windup: 12, active: 5, recovery: 28, reach: 0.55, radius: 0.4, damage: 1 },
    tags: [], drops: ["water"]
  },
  shambler: {
    hp: 4, radius: 0.45, speed: 1.5, sight: 6, trigger: 1.2, stun: 8, knockSpeed: 4,
    attack: { windup: 30, active: 8, recovery: 40, reach: 0.8, radius: 0.55, damage: 1 },
    tags: ["cursed"], drops: ["hops", "hops"]
  },
  // Brewery combat test. The renderer selects action poses from the simulation phase.
  // SWARMER: fast, brittle, comes in packs: tests knockback and cleave.
  swarmer: {
    hp: 1.5, radius: 0.28, speed: 3.9, sight: 9, trigger: 0.9, stun: 10, knockSpeed: 9,
    attack: { windup: 10, active: 5, recovery: 24, reach: 0.5, radius: 0.4, damage: 1 },
    tags: [], drops: [{ kind: "water", chance: 0.5 }, { kind: "beer_refill", chance: 0.1 }],
    sprite: "chicken", tint: 0xffb0a0
  },
  // BRUISER (undead brewery hand): slow and tough; a long, readable windup, then it LUNGES forward during the strike.
  brewhand: {
    hp: 6, radius: 0.45, speed: 1.4, sight: 8, trigger: 1.9, stun: 6, knockSpeed: 3,
    attack: { windup: 38, active: 10, recovery: 46, reach: 0.8, radius: 0.6, damage: 1, guardCost: 2, lunge: { speed: 7 } }, // a heavy hit: blocking it costs 2 guard
    tags: ["cursed"], drops: ["hops", { kind: "beer_refill", chance: 0.45 }],
    sprite: "shambler", tint: 0xffd890
  },
  // Claude Boss 1. His whole brain is sim/kegmaster.js; the attack here is never used.
  kegmaster: {
    hp: 156, radius: 0.72, speed: 2, sight: 30, trigger: 0, stun: 0, knockSpeed: 0,
    attack: { windup: 1, active: 1, recovery: 1, reach: 0, radius: 0, damage: 0 },
    tags: [], drops: [], sprite: "keg-lobber", scale: 1.9
  },
  // Midgame prototype roles (sim/midgame.js). The warder uses this ordinary brain;
  // the caller and the Head Brewer bring their own, so their `attack` is never used.
  warder: {
    hp: 7, radius: 0.45, speed: 1.9, sight: 40, trigger: 1.4, stun: 8, knockSpeed: 4,
    attack: { windup: 30, active: 6, recovery: 44, reach: 0.8, radius: 0.65, damage: 1, guardCost: 2 },
    tags: ["cursed"], drops: []
  },
  caller: {
    hp: 5, radius: 0.4, speed: 1.7, sight: 40, trigger: 0, stun: 14, knockSpeed: 6,
    attack: { windup: 1, active: 1, recovery: 1, reach: 0, radius: 0, damage: 0 }, tags: ["cursed"], drops: []
  },
  headbrewer: {
    hp: 125, radius: 0.8, speed: 1.9, sight: 60, trigger: 0, stun: 0, knockSpeed: 0,
    attack: { windup: 1, active: 1, recovery: 1, reach: 0, radius: 0, damage: 0 }, tags: ["cursed"], drops: []
  },
  // The Night Porter of the Temporary House. His whole brain is sim/porter.js.
  porter: {
    hp: 76, radius: 0.62, speed: 2, sight: 30, trigger: 0, stun: 0, knockSpeed: 0,
    attack: { windup: 1, active: 1, recovery: 1, reach: 0, radius: 0, damage: 0 },
    tags: [], drops: [], sprite: "porter", scale: 1.3
  },
  // Keg Lobbers hold their post unless hit from beyond throwing range.
  lobber: {
    hp: 3, radius: 0.4, speed: 0, pursuitSpeed: 1.5, sight: 9, trigger: 9, stun: 12, knockSpeed: 5,
    attack: { windup: 24, active: 2, recovery: 100, reach: 0, radius: 0, damage: 0, lob: { delay: 50, r: 1.2, life: 50, damage: 1 } },
    tags: [], drops: ["hops", { kind: "beer_refill", chance: 0.3 }],
    sprite: "keg-lobber", color: 0x8b4fc4
  }
};

// A successful defense extends the Brewhand’s recovery.
export const DUEL_GUARD_WINDOW = 15;
const duelAttack = { ...ENEMIES.brewhand.attack, recovery:18 };
const duelOpened = { ...duelAttack, recovery:46 };
const attackFor = e => e.trialRole ? moves[e.move] : guildWeapons[e.guildRole] ?? (e.duel ? (e.duelOpening ? duelOpened : duelAttack) : ENEMIES[e.kind].attack);

// Only bounded duels opt in. Check Jim’s current position at impact as
// well as at aim time, since movement can cross the boundary in one tick.
export function canTargetEnemy(enemy, player) {
  return !enemy.targetZones || (!enemy.disabled && enemy.targetZones.some(rect => insideRect(player, rect)));
}

export function buildEnemies(room) { return (room.enemies || []).map(buildEnemy); }

export function buildEnemy(spec) {
    const def = ENEMIES[spec.kind];
    if (!def) throw new Error(`enemy "${spec.id}": unknown kind "${spec.kind}"`);
    return {
      ...(spec.trialRole && {trialRole:spec.trialRole}),
      ...(spec.guildRole && {guildRole:spec.guildRole, ...(spec.guildRole==="ma" && {armor:0})}),
      ...(spec.heavyStrike && {heavyStrike:true}),
      ...(spec.committed && {committed:true}),
      ...(spec.targetZones && {targetZones:spec.targetZones}),
      ...(spec.zone && { zone:spec.zone, sight:spec.sight, requires:spec.requires, boss:spec.boss }),
      id: spec.id, kind: spec.kind, ...(spec.kind === "brewhand" && spec.duel ? { duel:true } : {}), x: spec.x, y: spec.y, prevX: spec.x, prevY: spec.y,
      ...(spec.kind === "brewhand" && spec.duel && spec.tankardReceiverPad
        ? {tankardReceiverPad:spec.tankardReceiverPad} : {}),
      radius: spec.trialRole==="golem" ? .66 : def.radius, hp: spec.hp ?? def.hp, maxHp: spec.hp ?? def.hp,
      facing: spec.practiceTarget ? {...spec.facing} : { x: 0, y: 1 },
      ...(spec.practiceTarget ? {practiceTarget:true} : {}), mode: "idle", // idle | chase | attack | stun | dead
      tags: spec.guildRole ? ["gas"] : def.tags || [], dropped: !!spec.noDrops,
      t: 0, hitPlayer: false, stun: 0, stunMax: def.stun, knockMul: 1, kx: 0, ky: 0, hitTick: -999
    };
}

// Called when Jim's swing lands: stagger away from Jim, cancelling any attack in progress.
// `opts` (from the drink): { knockMul, stunBonus } - lager's foam shoves harder and staggers longer.
export function hurtEnemy(e, fromX, fromY, opts = {}) {
  if (e.practiceTarget) return;
  if (e.hp <= 0) { e.mode = "dead"; return; }
  if (e.trialRole) return interruptTrial(e);
  if (e.poise) return; // midgame boss: staggers only through his own openings
  if (e.kind === "kegmaster" || e.kind === "porter" || e.guildRole==="ma") return; // only their own mechanics stagger these bosses
  const def = ENEMIES[e.kind];
  // Once the Warden has signalled a heavy strike, contact still damages
  // him but cannot loop the windup and its sound with every party hit.
  if(e.heavyStrike && e.mode==="attack" && phaseAt(def.attack,e.t)!=="recovery")return;
  if (e.duel && e.mode === "attack") {
    const phase = phaseAt(attackFor(e), e.t);
    if (e.duelCommit && (phase === "windup" || phase === "active")) return "planted";
    if (e.duelOpening && phase === "recovery") {
      e.duelOpening = false;
      e.duelCommit = false;
      stagger(e, def, fromX, fromY, opts);
      return "counter";
    }
  }
  if (e.duel && e.duelInterrupted && (e.mode === "idle" || e.mode === "chase" || e.mode === "stun")) return "planted";
  if (e.duel) e.duelInterrupted = true;
  stagger(e, def, fromX, fromY, opts);
}

function stagger(e, def, fromX, fromY, opts) {
  const dx = e.x - fromX, dy = e.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  e.kx = dx / len; e.ky = dy / len;
  e.stunMax = def.stun + (opts.stunBonus || 0); e.knockMul = opts.knockMul || 1;
  e.mode = "stun"; e.stun = e.stunMax; e.t = 0; e.hitPlayer = false;
}

// Jim cannot sidestep to line up a shot during practice. Pick one clear
// cardinal lane for the bird, favouring its approach from the meadow.
function practiceLane(state, e) {
  const p = state.player;
  const axes = [{x:0,y:-1},{x:0,y:1},{x:1,y:0},{x:-1,y:0}];
  const score = d => d.x * (e.x-p.x) + d.y * (e.y-p.y);
  axes.sort((a,b) => score(b) - score(a));
  const walls = activeColliders(state);
  for (const range of [3, 2, 1.15]) for (const axis of axes) {
    let clear = true;
    for (let i = 1; i <= 12; i++) {
      const x = p.x + axis.x * range*i/12, y = p.y + axis.y * range*i/12;
      const probe = { x, y, radius: e.radius };
      resolveWorld(probe, state.room.bounds, walls);
      if (probe.x !== x || probe.y !== y) { clear = false; break; }
    }
    if (clear) return { ...axis, range };
  }
  return { ...axes[0], range: 1.15 };
}

// The opening bird waits at striking distance. Hold the windup until the
// player answers it, then play the ordinary impact and recovery animation.
function spar(state, e, def, dist, dx, dy, dt) {
  const p = state.player;
  const a = def.attack;
  // Test the dodge against the committed peck while Jim dodges in place.
  if (e.drill === "dodge" && e.mode === "attack" && !e.hitPlayer && p.dodge?.t === 1) {
    state.events.push({ type: "evadePeck" });
    e.hitPlayer = true;
    e.t = a.windup + 1;
    return;
  }
  if (e.mode === "attack" && e.hitPlayer) {
    if (++e.t >= attackTotal(a)) {
      e.mode = "idle";
      e.hitPlayer = false;
      e.t = 0;
    }
    return;
  }
  e.facing = dist ? { x: dx / dist, y: dy / dist } : { x: 0, y: 1 };
  const defend = e.drill === "block" || e.drill === "dodge";
  const lane = e.lane ??= practiceLane(state, e);
  const range = defend ? def.trigger - 0.05 : e.drill === "ranged" ? lane.range : 1.15;
  const tx = dx + lane.x * range, ty = dy + lane.y * range;
  const remaining = Math.hypot(tx, ty);
  if (remaining > 0.01) {
    const stride = Math.min(1, def.speed * dt / remaining);
    e.mode = "chase";
    e.t = 0;
    e.x += tx * stride;
    e.y += ty * stride;
    return;
  }
  if (!defend) { e.mode = "idle"; return; }
  e.facing = cardinal(-lane.x, -lane.y);
  e.mode = "attack";
  // Keep the yellow cue visible until Jim answers the peck.
  if (e.t < a.windup - 1) { e.t++; return; }
  if (e.drill === "block" && guardUp(p) && guardFacing(p, e.x, e.y)) {
    hurtPlayer(state, a.damage, e.x, e.y);
  } else return;
  e.t = a.windup + 1;
  e.hitPlayer = true;
}

// The Keeper seals one side of the mark, then both sides below half
// health. Alternating axes leave a perpendicular escape lane on every cast.
function castSeal(state, e) {
  const p = state.player;
  const enraged = e.hp <= e.maxHp / 2;
  const before = state.hazards.length;
  e.horizontal = !e.horizontal;
  for (const offset of enraged ? [0, -2.6, 2.6] : [0, e.horizontal ? 2.6 : -2.6]) {
    const x = p.x + (e.horizontal ? offset : 0), y = p.y + (e.horizontal ? 0 : offset);
    if (x < 0 || y < 0 || x > state.room.bounds.maxX || y > state.room.bounds.maxY) continue;
    if(e.zone) {
      const dx=x-e.x, dy=y-e.y, d=Math.hypot(dx,dy);
      if(!insideRect({x,y},e.zone) || (d && activeColliders(state).some(b=>rayHitsBox(e.x,e.y,dx/d,dy/d,b,0,0,d)))) continue;
    }
    addHazard(state, x, y, { delay: 45, life: 36, r: 1.35, damage: 1 });
    const mark = state.hazards.at(-1);
    mark.source = { guardian: e.id, kind: "seal" };
    mark.bolt = { x: e.x, y: e.y };
  }
  if (state.hazards.length > before && smashWarden(state, e)) {
    state.events.push({type:"wardenWarning", attack:"seal"});
  }
  e.rootTimer = enraged ? 86 : 118;
  e.rest = 30;
}

// Keep the existing rounded end of each strike, but limit its sides to
// the telegraphed lane. Exact diagonals choose vertical (cardinal default).
function inLane(facing, dx, dy, width) {
  return Math.abs(facing.x ? dy : dx) <= width;
}

function approach(state, e, def, dx, dy, dist, dt) {
  const a = attackFor(e);
  const aim = dist ? { x: dx / dist, y: dy / dist } : { x: 0, y: 1 };
  let direction = aim;
  if (dist <= (e.boss==="foreman" ? 4 : a.trigger ?? def.trigger)) {
    const facing = a.lob ? aim : cardinal(aim.x, aim.y);
    if (a.lob || inLane(facing, dx, dy, a.radius)) {
      e.mode = "attack";
      e.t = 0;
      e.hitPlayer = false;
      e.facing = facing;
      if (smashWarden(state, e) || (state.room.test5 && e.boss==="warden")) state.events.push({type:"wardenWarning", attack:"melee"});
      if (state.room.test5 && e.committed) state.events.push({type:"t5Charge"});
      if (e.duel) {
        e.duelOpening = false;
        e.duelEvade = false;
        e.duelCommit = !!(e.committed || e.duelInterrupted);
        if (e.duelCommit) state.events.push({type:"duelBrace", id:e.id});
      }
      return;
    }
    // Close only the lateral gap. Walking straight toward Jim here can
    // pin a diagonal pursuer against his collision circle indefinitely.
    direction = facing.x ? { x: 0, y: Math.sign(dy) } : { x: Math.sign(dx), y: 0 };
  }
  e.mode = "chase";
  e.facing = direction;
  const speed = e.provoked ? (def.pursuitSpeed ?? def.speed) : def.speed;
  const stride = speed * slowFactor(state, e.x, e.y) * dt;
  e.x += direction.x * stride;
  e.y += direction.y * stride;
}

// Stop at contact instead of sliding diagonally around Jim or a corner.
function lunge(state, e, stride) {
  const p = state.player;
  const next = { x: e.x + e.facing.x * stride, y: e.y + e.facing.y * stride, radius: e.radius };
  if (Math.hypot(next.x - p.x, next.y - p.y) < e.radius + p.radius) return;
  resolveWorld(next, state.room.bounds, activeColliders(state));
  if (e.facing.x ? next.y !== e.y : next.x !== e.x) return;
  e.x = next.x;
  e.y = next.y;
}

// Normal enemies can see across a nearby open patrol boundary. Scripted
// encounters still wait for their own region and unlock conditions.
const NOTICE_RANGE = 9;
function seesPlayer(state, e, range, dx, dy, dist) {
  if (e.relentless) return true; // arena foes never lose Jim behind a pillar
  if (e.guildRole && !insideRect(state.player,e.zone)) return false;
  if (!e.provoked) {
    if (dist > range) return false;
    if (e.zone && !insideRect(state.player,e.zone) &&
        (e.boss || e.requires || dist > NOTICE_RANGE)) return false;
  }
  // The brewery's low vats allow the existing overhead keg throw.
  return !dist || !activeColliders(state).some(b =>
    !(e.kind === "lobber" && b.kind === "vat") &&
    rayHitsBox(e.x,e.y,dx/dist,dy/dist,b,0,0,dist));
}

// Credit only a dash out of the actual first strike's lane. At the
// barrels, taking cover can cancel the swing before its active frame.
function avoidedFirstStrike(state,e,box){
  const p=state.player, origin=p.dodgeOrigin;
  if(!e.lessonFloor || !origin || p.invuln || p.defeated || e.hitPlayer ||
     origin.tick<state.tick-e.t || !box)return false;
  const dx=origin.x-e.x, dy=origin.y-e.y;
  return dx*e.facing.x+dy*e.facing.y>0 && inLane(e.facing,dx,dy,box.r) &&
    Math.hypot(origin.x-box.x,origin.y-box.y)<=box.r+p.radius;
}

export function stepEnemies(state, dt) {
  const p = state.player;
  const smash = state.room.dungeon?.id === "smash";
  const sight = state.waves.list[state.waves.next - 1]?.encounterSight ?? state.room.encounterSight;
  for (const e of state.enemies) {
    if (e.boss === "blackthorn") { stepBlackthorn(state,e,dt); continue; }
    if (e.kind === "kegmaster") { stepKegmaster(state, e, dt); continue; }
    if (e.kind === "porter") { stepPorter(state, e, dt); continue; }
    e.prevX = e.x; e.prevY = e.y;
    if (e.hp <= 0) { e.mode = "dead"; continue; }
    if (e.trialRole) { stepTrial(state,e,dt); continue; }
    if (e.brain) { stepBrain(state,e,dt); continue; }
    if (e.practiceTarget || e.guildRole==="ma") continue;
    const def = ENEMIES[e.kind];
    const toX = p.x - e.x, toY = p.y - e.y;
    const dist = Math.hypot(toX, toY);

    // Sight starts a fight. A projectile can start one beyond the patrol's
    // normal range, and neither a retreat nor a missed swing ends it.
    if (p.defeated || e.disabled) e.provoked = false;
    const range = e.ordinary ? def.sight : e.sight ?? sight ?? Math.max(NOTICE_RANGE, def.sight);
    const engaged = !e.drill && !e.disabled && !p.defeated && seesPlayer(state,e,range,toX,toY,dist);
    // Losing the target cancels an unlaunched echo, never the visible mark.
    // Keep the rest of the first strike and its recovery before pursuing.
    if (smash && e.echo && (!engaged || dist > def.sight)) {
      e.echo = null;
      e.rest += 40;
    }
    // An enemy at rest is still fighting until Jim breaks line of sight.
    if (state.room.test5) e.engaged = engaged;
    if (engaged) e.provoked = true;
    else if (!e.drill && e.mode !== "stun") {
      if(e.lessonFloor && e.mode==="attack" && p.dodge && e.t<def.attack.windup+def.attack.active &&
         avoidedFirstStrike(state,e,hitboxAt(def.attack,def.attack.windup,e,e.facing))){
        state.events.push({type:"evade",id:e.id});
      }
      e.mode = "idle";
      e.duelCommit = false;
      e.t = 0;
      continue;
    }
    if (e.guildRole && engaged) guildVolley(state,e,toX,toY);
    // The Guardian marks Jim's last position more often below half health.
    if (smashWarden(state,e) && engaged && dist<=def.sight) {
      smashSeals(state,e);
    } else if (state.room.test5 && !state.room.plainBoss && e.kind==="guardian" && engaged && dist<=def.sight) {
      test5Pattern(state,e);
    } else if (e.kind === "guardian" && !state.room.plainBoss && engaged && dist <= def.sight) {
      e.rootTimer = (e.rootTimer ?? 60) - 1;
      if (e.rootTimer <= 0) {
        e.rootTimer = e.hp <= e.maxHp / 2 ? 85 : 135;
        if (e.boss==="warden" || (["wild_halls","wild_gate"].includes(state.room.id) && e.id === "wild_keeper")) {
          castSeal(state, e);
        } else if(e.id==="wl_custodian") {
          addHazard(state,p.x,p.y,{delay:54,life:22,r:1.15,damage:1});
          state.hazards.at(-1).source={kind:"seal",guardian:e.id};
          e.rest=40;
        } else if (state.room.pressure) {
          // At half health, adjacent pipes join the warning. Alternate rows
          // and columns, always leaving a perpendicular escape route.
          e.horizontal = !e.horizontal;
          for (const d of e.hp <= e.maxHp / 2 ? [-2.5,0,2.5] : [0]) {
            const x = p.x + (e.horizontal ? d : 0), y = p.y + (e.horizontal ? 0 : d);
            if (x < 1 || x > state.room.bounds.maxX-1 || y < 1 || y > state.room.bounds.maxY-1) continue;
            addHazard(state,x,y,{delay:54,life:24,r:1.25,damage:1});
            state.hazards.at(-1).source = {kind:"steam", guardian:e.id};
          }
        } else addHazard(state, p.x, p.y, { delay: 45, life: 36, r: 1.35, damage: 1 });
      }
    }
    if (e.mode === "stun") {
      const k = e.stun / (e.stunMax || def.stun);
      e.x += e.kx * def.knockSpeed * e.knockMul * k * dt;
      e.y += e.ky * def.knockSpeed * e.knockMul * k * dt;
      e.stun -= 1;
      if (e.stun <= 0) e.mode = "chase";
    } else if (e.rest > 0) {
      e.rest--;
      e.mode = "idle";
    } else if (e.drill) {
      spar(state, e, def, dist, toX, toY, dt);
    } else if (e.mode === "attack") {
      const a = attackFor(e);
      const phase = phaseAt(a, e.t);
      // A genuine late dodge starts inside the threatened lane. Merely
      // waiting at range or dodging too soon does not earn the long opening.
      if (e.duel && !e.hitPlayer && (phase === "windup" || phase === "active") &&
          e.t >= a.windup - 12 && p.dodge?.t === 1) {
        const beforeX = p.prevX - e.x, beforeY = p.prevY - e.y;
        e.duelEvade = beforeX * e.facing.x + beforeY * e.facing.y > 0 &&
          inLane(e.facing, beforeX, beforeY, a.radius) && Math.hypot(beforeX, beforeY) <= 2.2;
      }
      if (e.t === a.windup && (smashWarden(state, e) || (state.room.test5 && e.boss==="warden"))) state.events.push({type:"wardenImpact", attack:"melee"});
      if (e.guildRole==="pan" && e.t===a.windup) state.events.push({type:"guildSound",sound:"clunk"});
      if (e.duel && e.duelCommit && e.t === a.windup) state.events.push({type:"duelStrike",id:e.id});
      if (a.lob && e.t === 0) addHazard(state, p.x, p.y, a.lob, { x: e.x, y: e.y, release: a.windup + 1 }); // the keg is aimed when the throw starts
      if (a.lunge && phase === "active") {
        const x=e.x,y=e.y;
        lunge(state,e,(e.boss==="foreman" ? 18 : a.lunge.speed)*dt);
        if(e.boss==="foreman" && (e.t===a.windup+a.active-1 ||
          (dist>1 && Math.hypot(e.x-x,e.y-y)<.05))) {
          for(const side of [-1,1]) {
            addHazard(state,e.x+side*2*e.facing.y,e.y+side*2*e.facing.x,{delay:42,life:28,r:1.3,damage:1});
            state.hazards.at(-1).source={kind:"steam",guardian:e.id};
          }
          // Smash scores the miss after resolving contact on the final tick.
          if (smash) e.t=a.windup+a.active-1;
          else if(dist>1 || (e.committed && !e.hitPlayer)) { e.duelOpening=true; e.t=a.windup+a.active-1; }
        }
      }
      if (!a.lob && phase === "active" && !e.hitPlayer && !p.defeated) {
        const box = hitboxAt(a, e.t, e, e.facing);
        const dx = p.x - e.x, dy = p.y - e.y;
        if (dx * e.facing.x + dy * e.facing.y > 0 && inLane(e.facing, dx, dy, box.r) &&
            Math.hypot(p.x - box.x, p.y - box.y) <= box.r + p.radius) {
          // Guard and recoil follow the incoming strike, including glancing hits.
          const fromX = p.x - e.facing.x, fromY = p.y - e.facing.y;
          const clash = e.duel && p.dodgeI <= 0 && p.invuln <= 0 &&
            guardUp(p) && guardFacing(p, fromX, fromY) && p.guard > a.guardCost && p.guardT <= DUEL_GUARD_WINDOW;
          // The normal damage resolver supplies guard cost, recoil, and audio.
          const sourceId = state.lessonTarget === e.id ? e.id : undefined;
          const hurt = hurtPlayer(state, a.damage, fromX, fromY, { guardCost: a.guardCost, sourceId });
          if (e.duel && hurt) e.duelEvade = false;
          if (clash) {
            e.duelOpening = true;
            state.events.push({type:"duelOpening",blocked:true,id:e.id});
            e.t = a.windup + a.active - 1; // the mug catches and stops the charge
          }
          e.hitPlayer = true;
        } else if (avoidedFirstStrike(state,e,box)) {
          state.events.push({type:"evade",id:e.id});
          e.hitPlayer=true;
        }
      }
      e.t += 1;
      if (e.duel && (e.duelEvade || (smash && e.committed && !e.hitPlayer)) && !e.duelOpening && e.t === a.windup + a.active) {
        e.duelOpening = true;
        state.events.push({type:"duelOpening",blocked:false,id:e.id});
      }
      if (e.t >= attackTotal(attackFor(e))) {
        e.mode = "chase"; e.t = 0; e.hitPlayer = false;
        if (e.duel) { e.duelOpening = false; e.duelCommit = false; }
      }
    } else {
      approach(state, e, def, toX, toY, dist, dt);
    }

    resolveWorld(e, state.room.bounds, activeColliders(state));
    // Enemies can't stand inside Jim: they yield.
    const ox = e.x - p.x, oy = e.y - p.y, od = Math.hypot(ox, oy), min = e.radius + p.radius;
    const planted = e.duelCommit && e.mode === "attack" && phaseAt(attackFor(e),e.t) !== "recovery";
    if (planted && od < min) {
      // Planting is physical: Jim cannot shuffle the heavy out of the marked lane.
      p.x = e.x - (od > 1e-6 ? ox / od : -e.facing.x) * min;
      p.y = e.y - (od > 1e-6 ? oy / od : -e.facing.y) * min;
      resolveWorld(p, state.room.bounds, activeColliders(state));
    } else if ((state.room.test5 || smash || e.guildRole) && od < min) {
      // Yield only as far as the wall allows. Otherwise separation can put
      // the enemy inside a wall, where it loses sight and stops updating.
      const walls = activeColliders(state);
      const nx = od > 1e-6 ? ox / od : -e.facing.x;
      const ny = od > 1e-6 ? oy / od : -e.facing.y;
      e.x = p.x + nx * min;
      e.y = p.y + ny * min;
      resolveWorld(e, state.room.bounds, walls);
      // Recompute the normal after any slide along a wall or into a corner.
      const dx = e.x - p.x, dy = e.y - p.y, gap = Math.hypot(dx, dy);
      if (gap < min - 1e-6) {
        p.x = e.x - (gap > 1e-6 ? dx / gap : nx) * min;
        p.y = e.y - (gap > 1e-6 ? dy / gap : ny) * min;
        resolveWorld(p, state.room.bounds, walls);
      }
    } else if (od < min && od > 1e-6) { e.x = p.x + (ox / od) * min; e.y = p.y + (oy / od) * min; }
    else if (od <= 1e-6 && e.mode === "attack" && e.t === 0 && !def.attack.lob) {
      // Coincident centres have no separation normal. Back off along the tell.
      e.x = p.x - e.facing.x * min;
      e.y = p.y - e.facing.y * min;
      resolveWorld(e, state.room.bounds, activeColliders(state));
    }
  }
}

// For the snapshot: what phase of its attack an enemy is in (null when not attacking).
export function enemyPhase(e) {
  if (e.mode !== "attack") return null;
  const a = attackFor(e);
  // Melee resolves before e.t advances. The lobber instead follows the hazard
  // age, which advances alongside e.t and already includes the launch tick.
  const t = a.lob ? e.t : Math.max(0, e.t - 1);
  return { phase: phaseAt(a, t), progress: phaseProgress(a, t) };
}
