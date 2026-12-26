import { awardXP } from "./progression.js";
import { releaseSmashAttack } from "./smashCombat.js";
import { sampleTankardSteering, noteMeleeRecovery, retainRecoveryFacing } from "./tankardSteering.js";
import { cardinal, octant } from "./movement.js";
import { stepParty } from "./party.js";
// The single place simulation state is advanced. One call = one fixed tick.
import { applyIntent } from "./movement.js";
import { resolveWorld, rayHitsBox } from "./collision.js";
import { stepActions } from "./actions.js";
import { hitMultiplier, tickAttack, ATTACKS, DODGE, GUARD, guardCapacity, phaseAt } from "./attacks.js";
import { onHit, onKill, stepPuddles } from "./loadout.js";
import { spawnDrops, stepPickups } from "./pickups.js";
import { stepEnemies, hurtEnemy, canTargetEnemy } from "./enemies.js";
import { KNOCK_TICKS, KNOCK_SPEED } from "./damage.js";
import { respawn } from "./state.js";
import { activeColliders } from "./gates.js";
import { addFx, stepFx, splashAt, jitter } from "./fx.js";
import { spawnProjectile, stepProjectiles } from "./projectiles.js";
import { stepHazards } from "./hazards.js";
import { stepWaves } from "./waves.js";
import { shrugOff } from "./kegmaster.js";
import { midgameAct, stepMidgame } from "./midgame.js";

const STILL = { moveX: 0, moveY: 0 };

// Acquire once per guard press. The original three sectors stay fixed
// while strafing, so tracking cannot walk the lock around behind Jim.
function trackGuard(state) {
  const p = state.player;
  if (p.guardT === 1) {
    p.guardOrigin = octant(p.facing.x, p.facing.y);
    p.guardTarget = null;
  } else if (!p.guardTarget) return;
  const origin = p.guardOrigin, walls = activeColliders(state);
  let best = null, range = ATTACKS.spill.projectile.range;
  for (const e of state.enemies) {
    if (p.guardT > 1 && e.id !== p.guardTarget) continue;
    if (e.hp <= 0 || e.disabled || e.practiceTarget || !canTargetEnemy(e,p)) continue;
    const dx = e.x-p.x, dy = e.y-p.y, d = Math.hypot(dx,dy);
    if (!d || d > range) continue;
    const dir = octant(dx,dy);
    if (dir.x*origin.x + dir.y*origin.y < .5) continue;
    if (walls.some(w=>w.kind !== "target" && rayHitsBox(p.x,p.y,dx/d,dy/d,w,0,0,d))) continue;
    range = d;
    best = e.id;
    p.facing = dir;
    p.aim = cardinal(dir.x,dir.y,p.aim);
  }
  p.guardTarget = best;
}

export function step(state, intent, dt) {
  const p = state.player;
  p.prevX = p.x;
  p.prevY = p.y;

  // Defeated: Jim is down; the world carries on until the respawn timer runs out.
  if (p.defeated) {
    p.vx = 0; p.vy = 0; p.attack = null;
    stepEnemies(state, dt);
    stepHazards(state);
    stepPuddles(state);
    stepFx(state);
    // Rooms with `retryOnDefeat` wait for the player to choose Retry / Exit (main.js calls respawn); the rest respawn by themselves.
    if (!state.room.retryOnDefeat) { state.respawnIn -= 1; if (state.respawnIn <= 0) respawn(state); }
    state.tick += 1;
    return;
  }

  // Guard: held, not pressed. Not while swinging, dashing or reeling from a hit; dodging cancels it (see below).
  p.blocking = !!intent.block && !p.attack && !p.dodge && p.knockTicks === 0 && p.guardBroken === 0;
  p.guardT = p.blocking ? p.guardT + 1 : 0;
  const guardMax = guardCapacity(p);
  if (p.guardBroken > 0) { p.guardBroken -= 1; if (p.guardBroken === 0) p.guard = guardMax * GUARD.restoreFrac; } // the guard comes back half full
  else if (!p.blocking && p.guard < guardMax) { // slow recovery once nothing has hit the guard for a moment
    if (p.guardWait > 0) p.guardWait -= 1; else p.guard = Math.min(guardMax, p.guard + guardMax / GUARD.regenTicks);
  }

  if (state.room.eightWayTankard) sampleTankardSteering(p,intent,state.tick);
  stepActions(state, intent);
  if (state.midgame) midgameAct(state);
  for (const k in p.cooldowns) if (p.cooldowns[k] > 0) p.cooldowns[k] -= 1;

  // An aimed Decanter shot creates its own straight projectile. It still
  // has action recovery after launch, but Jim no longer has to face or stand
  // in the firing pose while the shot is in flight.
  const locked = (p.attack && !p.attack.releasedForMovement) || p.knockTicks > 0 || p.dodge;
  // Holding the guard up keeps Jim facing the way he raised it, so he can back away (or strafe) from an attacker without turning his shield away.
  const campaignGuard = state.room.test5 && p.blocking && !locked;
  if (campaignGuard) trackGuard(state);
  else if (p.guardOrigin) p.guardTarget = p.guardOrigin = null;
  const guardFacing = !campaignGuard && p.blocking && !locked ? { x: p.facing.x, y: p.facing.y } : null;
  const beforeTurn = campaignGuard || (!locked && state.room.eightWayTankard && retainRecoveryFacing(p,state.tick))
    ? { facing:{...p.facing}, aim:p.aim } : null;
  applyIntent(p, locked ? STILL : intent);
  if (beforeTurn) { p.facing=beforeTurn.facing; p.aim=beforeTurn.aim; }
  if (guardFacing) p.facing = cardinal(guardFacing.x, guardFacing.y, p.aim);
  if (p.blocking) { p.vx *= GUARD.moveMul; p.vy *= GUARD.moveMul; } // guarding: slow, careful steps
  if (p.pushTicks > 0) { const k = p.pushTicks / GUARD.pushTicks; p.vx += p.pushDir.x * GUARD.pushSpeed * k; p.vy += p.pushDir.y * GUARD.pushSpeed * k; p.pushTicks -= 1; } // the shove from a blocked hit
  if (p.dodge) { // the dash: fixed direction and speed; collisions still apply below
    p.vx = p.dodge.dx * DODGE.speed; p.vy = p.dodge.dy * DODGE.speed;
    p.dodge.t += 1;
    if (p.dodge.t >= DODGE.ticks) p.dodge = null;
  }
  if (p.knockTicks > 0) {
    const k = p.knockTicks / KNOCK_TICKS; // fades out
    p.vx = p.knockDir.x * KNOCK_SPEED * k;
    p.vy = p.knockDir.y * KNOCK_SPEED * k;
    p.knockTicks -= 1;
  }
  // Practice still processes aim, dodge timing and guard reactions. Suppress
  // displacement only while the opening sparring partner is active.
  if (state.enemies.some(e => e.drill && e.hp > 0)) {
    p.vx = p.vy = 0;
    p.pushTicks = 0;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  resolveWorld(p, state.room.bounds, activeColliders(state));

  if (p.attack) p.attack.tickNow = state.tick;
  const firstHit=state.events.length;
  const living = state.enemies.filter((e) => e.hp > 0 && canTargetEnemy(e, p));
  const swing = p.attack; // tickAttack clears it on the last tick, so keep a reference
  const swingT = swing ? swing.t : -1;
  const phase = swing ? phaseAt(swing.timing || ATTACKS[swing.kind], swingT) : null;
  if (swing && swing.kind === "tankard" && swing.drink && phase === "active") { // foam flung from the mug along the swing
    const swingFrame = swingT - ((swing.timing?.windup ?? ATTACKS.tankard.windup) - ATTACKS.tankard.windup);
    for (let i = 0; i < 2; i++) {
      const along = 0.4 + 0.9 * ((swingFrame + i * 0.5) / ATTACKS.tankard.active), side = jitter(state.tick, i) * 0.35;
      addFx(state, "foam", p.x + swing.facing.x * along - swing.facing.y * side, p.y + swing.facing.y * along + swing.facing.x * side, swing.facing.x * 0.02, swing.facing.y * 0.02);
    }
  }
  // After the six release poses the cloud keeps its own hit list and clock.
  // The fighter can guard, dodge or swing during its remaining lifetime.
  if (p.cloud) {
    const carrier={x:p.x,y:p.y,attack:p.cloud};
    p.cloud.tickNow=state.tick;
    resolveSwing(state,carrier,p.cloud,phaseAt(p.cloud.timing,p.cloud.t),living);
    p.cloud=carrier.attack;
  }
  resolveSwing(state,p,swing,phase,living);
  if (p.fighter?.id==="farty" && p.attack?.kind==="splash" && p.attack.t===24) {
    p.cloud=p.attack;
    p.attack=null;
  }
  if (state.room.eightWayTankard && swing?.kind === "tankard" && !p.attack) noteMeleeRecovery(p,swing,state.tick);
  if (swing && swing.kind === "splash" && swingT === ATTACKS.splash.windup) { // the ring bursts out of Jim
    state.events.push({type:"splash"});
    if(p.fighter)releaseSmashAttack(p,swing,state.events);
    else {
      splashAt(state, p.x, p.y, 14);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; addFx(state, "foam", p.x + Math.cos(a) * 0.5, p.y + Math.sin(a) * 0.5, Math.cos(a) * 0.09, Math.sin(a) * 0.09); }
    }
  }
  if (swing && swing.kind === "spill" && swingT === ATTACKS.spill.windup) {
    spawnProjectile(state, swing);
    if (swing.freeAfterRelease) swing.releasedForMovement = true;
  }
  stepProjectiles(state, dt);
  if (state.progression && state.events.length>firstHit) for (const hit of state.events.slice(firstHit)) {
    if (hit.type==="hit" && hit.kill && !hit.dummy) awardXP(state,hit.id);
  }

  if (state.midgame) stepMidgame(state, dt, firstHit);

  if (p.invuln > 0) p.invuln -= 1; // before enemies act, so a fresh hit keeps its full window
  stepParty(state, dt);
  stepEnemies(state, dt);
  stepHazards(state);
  if (p.dodgeI > 0) p.dodgeI -= 1; // the launch tick is also protected
  stepWaves(state);
  spawnDrops(state);
  stepPickups(state);
  stepPuddles(state);
  stepFx(state);

  state.tick += 1;
}

function resolveSwing(state,actor,swing,phase,living){
  const p=state.player;
  const walls = (swing?.kind === "splash" || state.room.plan?.wild || state.room.plan?.solidCover) && phase === "active" ? activeColliders(state) : undefined;
  for (const hit of tickAttack(actor, [...state.targets, ...living], walls)) {
    // Every target that really took damage (tickAttack hits each one once per swing): impact burst + beer puddle + sound event.
    state.events.push({ type: "hit", id: hit.id, x: hit.x, y: hit.y, kill: hit.hp <= 0, heavy: hitMultiplier(swing, hit) > 1, dummy: !hit.kind, splash: swing.kind === "splash" });
    addFx(state, "impact", hit.x, hit.y);
    if (p.fighter?.id!=="farty" || swing.kind!=="splash") {
      addFx(state, "decal", hit.x, hit.y);
      splashAt(state, hit.x, hit.y, 5);
    }
    if (hit.drill && hit.hp <= 0) p.loadout.fill = Math.max(0, p.loadout.fill - ATTACKS.splash.cost);
    if (hit.kind === "kegmaster") shrugOff(state, hit);
    if (!hit.kind) continue; // plain dummies just take the damage
    const shove = swing.kind === "splash" ? swing.shove || { knockMul: ATTACKS.splash.knockMul, stunBonus: ATTACKS.splash.stunBonus } : onHit(state, swing.drink, hit);
    const reaction = hurtEnemy(hit, p.x, p.y, hit.boss && swing.bossShove ? swing.bossShove : shove); // enemies stagger (the drink shapes how)
    if (reaction === "counter") state.events.push({type:"duelCounter",id:hit.id});
    if (reaction === "planted") state.events.push({type:"duelResist",id:hit.id});
    if (hit.hp <= 0) onKill(state, swing.drink);
  }
}
