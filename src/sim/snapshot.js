// The ONLY view of the simulation that the renderer is allowed to see.
// Plain data copies / read-only references; no methods that mutate the sim.

import { enemyPhase } from "./enemies.js";
import { capacity } from "./loadout.js";
import { ATTACKS, DODGE, GUARD, guardCapacity, attackTotal, phaseAt, phaseProgress, hitboxAt } from "./attacks.js";
import { ENEMIES } from "./enemies.js";
import { wavesCleared } from "./waves.js";
import { snapMidgame, snapFoe } from "./midgame.js";
import { snapCasks } from "./casks.js";
import { snapBrawl } from "./kegmaster.js";
import { snapInn } from "./inn.js";
import { snapHouse } from "./house.js";
import { snapPorter, partOf } from "./porter.js";

export function snapshot(state) {
  const p = state.player;
  const warden = state.enemies.find(e=>e.boss==="warden");
  const cast = warden && state.hazards.find(h=>h.bolt && h.source?.guardian===warden.id);
  const charging = warden && warden.provoked && !warden.disabled && !p.defeated &&
    warden.mode==="chase" && Math.hypot(p.x-warden.x,p.y-warden.y)<=ENEMIES.guardian.sight;

  const brawl = state.brawl ? snapBrawl(state) : null;

  // tickAttack has already advanced its cursor. Show the tick that actually resolved.
  const timing = p.attack && (p.attack.timing || ATTACKS[p.attack.kind]);
  const attackTick = p.attack ? Math.max(0, p.attack.t - 1) : 0;
  return {
    tick: state.tick,
    ...(state.midgame && { midgame: snapMidgame(state) }),
    bounds: state.room.bounds,
    plates: state.plates?.map(p=>({...p})), blocks: state.blocks?.map(b=>({...b})), opened: state.opened, casks: snapCasks(state), brawl, inn: snapInn(state), ...(state.house && { house: snapHouse(state) }), ...(state.porter && { porter: snapPorter(state) }), ...(state.village && { village: { ...state.village } }), ...(state.nightCart && { nightCart: { ...state.nightCart } }),
    colliders: state.colliders, // static, read-only (used by the debug overlay)
    triggers: state.triggers,
    npcs: state.npcs, // static, read-only
    gates: state.gates.map((g) => ({ id: g.id, art:g.art, x: g.x, y: g.y, w: g.w, h: g.h, open: g.open, openWhen: g.openWhen })),
    enemies: state.enemies.map((e) => ({
      id: e.id, kind: e.kind, x: e.x, y: e.y, prevX: e.prevX, prevY: e.prevY, radius: e.radius,
      hp: e.hp, maxHp: e.maxHp, mode: e.mode, facing: { x: e.facing.x, y: e.facing.y },
      ...(e.trialRole && {trialRole:e.trialRole, move:e.move, mark:e.mark, open:e.open}),
      ...(e.guildRole && {guildRole:e.guildRole, scenic:e.guildRole==="ma", exhaling:e.rest>0, exposed:e.exposed, awake:e.awake, verse:e.verse}),
      ...(e.tankardReceiverPad && {tankardReceiverPad:e.tankardReceiverPad}),
      ...(e.duel && {duel:true, duelCommit:!!e.duelCommit, duelOpening:!!e.duelOpening}),
      ...(e===warden && e.hp>0 && e.mode!=="stun" && e.mode!=="attack" && {
        sealCast:cast && cast.t<=8 ? "release" : charging && e.rootTimer>0 && e.rootTimer<=14 ? "windup" : null,
        sealTimer:e.rootTimer
      }),
      ...(e.kind === "porter" && {scenic:true, porter:{ open:e.open>0 || e.move==="wait", move:e.move, part:partOf(e) }}),
      ...(e.kind === "kegmaster" && {scenic:true, brawl}), // his health bar is on the HUD
      ...(e.boss==="blackthorn" && {blackthorn:true,scenic:true,broken:e.broken,awake:e.awake,
        seal:e.seal?e.broken:null,casting:e.cast>0 || !!e.seal?.mark,
        phase:e.seal ? e.broken+1 : 0,call:e.seal ? (e.broken ? "East ring" : "West ring") : ""}),
      attack: enemyPhase(e), // { phase, progress } while attacking, else null
      scale: e.trialRole ? (e.trialRole==="golem"?1.28:1) : e.guildRole ? (e.guildRole==="ma"?1.45:1) : e.boss==="foreman" ? 1.65 : ENEMIES[e.kind].scale || 1, hitTick: e.hitTick, sprite: ENEMIES[e.kind].sprite === undefined ? e.kind : ENEMIES[e.kind].sprite, // which sheet to draw (null = a box)
      tint: e.trialRole || e.guildRole ? 0xffffff : ENEMIES[e.kind].tint || 0xffffff, color: ENEMIES[e.kind].color || 0x6a8f3a, // sheet tint / box colour
      ...snapFoe(e)
    })),
    hazards: state.hazards.map((h) => ({ x: h.x, y: h.y, r: h.r, kind: h.source?.kind,
      ...(h.source?.kind==="steam" && state.room.emitters?.includes(h.source) && {pipe:true}),
      bolt: h.bolt && { ...h.bolt, ...(cast && h.source?.guardian===warden.id && {
        // First mark records the original aim, even after Jim dodges.
        warden:true, dx:cast.x-cast.bolt.x, dy:cast.y-cast.bolt.y
      }) }, age: h.t, delay: h.delay, launch: h.launch && { ...h.launch }, active: h.t > h.delay, t: h.t <= h.delay ? h.t / h.delay : (h.t - h.delay) / h.life })),
    wave: { n: Math.min(state.waves.list.length + 1, state.waves.next + 1), total: state.waves.list.length + 1, cleared: wavesCleared(state) },
    targets: state.targets.map((t) => ({ id: t.id, x: t.x, y: t.y, radius: t.radius, hp: t.hp, hitTick: t.hitTick })),
    player: {
      x: p.x,
      y: p.y,
      prevX: p.prevX,
      prevY: p.prevY,
      radius: p.radius,
      facing: { x: p.facing.x, y: p.facing.y },
      knockTicks: p.knockTicks, defeatedTicks: p.defeated ? state.tick - p.defeatedAt : 0,
      hp: p.hp, maxHp: p.maxHp, invuln: p.invuln, defeated: p.defeated,
      guard: { lift: Math.min(1, p.guardT / GUARD.raise), value: p.guard, max: guardCapacity(p), up: p.blocking && p.guardT >= GUARD.raise, raising: p.blocking && p.guardT < GUARD.raise, broken: p.guardBroken > 0 ? p.guardBroken / GUARD.breakTicks : 0 },
      dodge: p.dodge ? { dx: p.dodge.dx, dy: p.dodge.dy, t: p.dodge.t / DODGE.ticks } : null,
      cooldowns: { dodge: (p.cooldowns.dodge || 0) / DODGE.cooldown, splash: (p.cooldowns.splash || 0) / ATTACKS.splash.cooldown, spill: (p.cooldowns.spill || 0) / ATTACKS.spill.cooldown },
      inventory: { equippedWeapon: p.loadout.mug, activeDrinkMode: p.loadout.drink, backpack: p.inventory.backpack.map((s) => (s ? { ...s } : null)), keyItems: [...p.inventory.keyItems] },
      loadout: { mug: p.loadout.mug, drink: p.loadout.drink, fill: p.loadout.fill, capacity: capacity(p.loadout) },
      // null when not swinging. `t` counts ticks since the swing began; `hitbox` exists only while active.
      ...(p.cloud && !p.defeated && {cloud:{
        kind:"splash",radius:p.cloud.radius,t:p.cloud.t-1,
        phase:phaseAt(p.cloud.timing,p.cloud.t-1),
        progress:phaseProgress(p.cloud.timing,p.cloud.t-1),
        hitbox:hitboxAt(p.cloud.timing,p.cloud.t-1,p,p.cloud.facing,p.cloud)
      }}),
      attack: p.attack && {
        ...(p.attack.woodenReceiver && {woodenReceiver:true}),
        ...(p.attack.brew && {brew:p.attack.brew}),
        kind: p.attack.kind, radius:p.attack.radius, reach: p.attack.reach, drink: p.attack.drink,
        phase: phaseAt(timing, attackTick),
        t: attackTick,
        ...(p.attack.releasedForMovement && attackTick > timing.windup ? {freeTurn:true} : {}),
        progress: phaseProgress(timing, attackTick), // 0..1 within the phase, for animation
        total: attackTotal(timing),
        facing: { x: p.attack.facing.x, y: p.attack.facing.y },
        hitbox: hitboxAt(timing, attackTick, p, p.attack.facing, p.attack)
      }
    },
    pickups: state.pickups.map((k) => ({ id: k.id, kind: k.kind, x: k.x, y: k.y })),
    projectiles: state.projectiles.map((q) => ({ id: q.id, x: q.x, y: q.y, prevX: q.prevX ?? q.x, prevY: q.prevY ?? q.y, dx: q.dx, dy: q.dy, radius: q.radius, travelled:q.travelled, t: q.travelled / q.range })),
    fx: state.fx.map((f) => ({ type: f.type, x: f.x, y: f.y, t: f.age / f.life })), // t: 0..1 through its life
    puddles: state.puddles.map((u) => ({ x: u.x, y: u.y, r: u.r, ttl: u.ttl }))
  };
}
