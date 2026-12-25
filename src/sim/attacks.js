import { rayHitsBox } from "./collision.js";

// Attacks, defined in the simulation. Gameplay timing lives HERE, in fixed ticks (60 per
// second), never in animation: the renderer only plays whatever phase the sim reports.
// An attack is windup (telegraph, harmless) -> active (the hitbox exists, damage happens)
// -> recovery (vulnerable, can't act). Art is drawn to match these phases.

import { trialArmor } from "./maltMoves.js";

export const ATTACKS = {
  tankard: {
    windup: 6,     // ticks  = 0.10 s
    active: 6,     // ticks  = 0.10 s  (the only ticks that can hit)
    recovery: 14,  // ticks  = 0.23 s
    reach: 0.9,    // hitbox centre, world units in front of Jim's centre
    radius: 0.6,   // hitbox is a circle of this radius
    damage: 1,
    cooldown: 0    // ticks before this attack can start again (counted from its start); 0 = none
  },
  // BEER BLAST: Jim flicks a projectile of beer from the tankard. No hitbox of its own: the projectile
  // (sim/projectiles.js) is spawned on the first active tick and does the damaging. Unlimited, but on a cooldown.
  spill: {
    ranged: true,
    windup: 8,       // ticks = 0.13 s  (tankard tips back)
    active: 2,       // ticks           (the beer leaves the mug on the first one)
    recovery: 12,    // ticks = 0.20 s
    cooldown: 105,   // ticks = 1.75 s  between spills (configurable: 90-120 = 1.5-2 s)
    damageMul: 0.75, // of the mug's melee damage ("slightly less")
    reach: 0, radius: 0,
    projectile: { speed: 11, range: 7, radius: 0.3, muzzle: 0.6 } // units/s, units, units (melee reach is 0.9 + 0.6)
  },
  // FOAM SPLASH: a ring of foam bursts out around Jim (area of effect, no facing). Costs `cost` fill from the mug
  // (the "drink charge"), so a dry mug can't do it; shoves everything in the ring away hard. Hit once per cast.
  splash: {
    windup: 6,       // ticks = 0.10 s  (Jim braces)
    active: 4,       // ticks           (the ring exists and hurts)
    recovery: 16,    // ticks = 0.27 s
    cooldown: 150,   // ticks = 2.5 s
    reach: 0,        // centred on Jim
    radius: 2.0,     // units: the ring's reach (the smack's is 1.5)
    damageMul: 0.5,  // of the mug's damage: it is for crowd control, not for killing
    cost: 2,         // fill spent per cast
    knockMul: 2.6, stunBonus: 14 // extra shove and stagger on top of the enemy's own numbers
  }
};

// GUARD (block): hold the button to lift the mug. After `raise` ticks the guard is up: hits from the FRONT (within
// `arc`, as the cosine of the half-angle) cost guard points instead of hearts; hits from behind or the side, and ground
// hazards (the keg lobber's bursts), still hurt. The guard holds `max` points; an enemy attack costs its damage unless it
// sets `guardCost` (the brewhand's lunge is 2). At 0 the guard BREAKS: the hit is still absorbed, but Jim is staggered
// with a short grace period and can't block for `breakTicks`, then comes back at `restoreFrac` of the maximum.
// Guard points also come back by themselves: after `regenDelay` ticks without absorbing a hit, full in `regenTicks`.
// While guarding Jim walks at `moveMul` of his speed and can't swing, spill or splash (dodging cancels the guard).
export function guardCapacity(player) {
  return GUARD.max + (player.fighter?.guard || 0) + (player.smashGuard || 0) + (player.loadout?.mug === "pewter_stein" ? 1 : 0) + (player.inventory.backpack.some(slot => slot?.itemId === "cellar_apron") ? 1 : 0);
}

export const GUARD = { max: 5, raise: 4, arc: 0.3, moveMul: 0.4, regenDelay: 60, regenTicks: 360, breakTicks: 120, restoreFrac: 0.5, pushTicks: 5, pushSpeed: 4, breakGrace: 30 };

// DODGE: a short burst of speed with invulnerability. `iframes` counts from the first tick, so it outlasts
// the dash by a couple of ticks; `cooldown` counts from the start of the dodge.
export const DODGE = { ticks: 10, speed: 14, iframes: 12, cooldown: 50 }; // 10 ticks x 14 u/s = 2.3 units

export const attackTotal = (def) => def.windup + def.active + def.recovery;

// Phase at tick `t` (0 = the tick the swing starts): "windup" | "active" | "recovery" | null (over).
export function phaseAt(def, t) {
  if (t < def.windup) return "windup";
  if (t < def.windup + def.active) return "active";
  if (t < attackTotal(def)) return "recovery";
  return null;
}

// How far through its phase tick `t` is, 0..1 (for animation to follow; never used for rules).
export function phaseProgress(def, t) {
  const phase = phaseAt(def, t);
  if (!phase) return 0;
  const start = phase === "windup" ? 0 : phase === "active" ? def.windup : def.windup + def.active;
  return (t - start) / def[phase];
}

// The hitbox for an attack that started facing `facing` (unit vector), or null outside "active".
// `mods` (the attack itself, optional) can carry a mug's own reach / radius.
export function hitboxAt(def, t, player, facing, mods = null) {
  if (def.ranged || phaseAt(def, t) !== "active") return null; // a ranged attack hurts through its projectile
  const reach = (mods && mods.reach) || def.reach, r = (mods && mods.radius) || def.radius;
  return { x: player.x + facing.x * reach, y: player.y + facing.y * reach, r };
}

// Begin a swing if the player is free to. Facing is latched so Jim can't be steered mid-swing.
// `mods` (from the mug, see loadout.js): { damage, reach (multiplier), drink, vs: { tags, mul } }.
export function tryStartAttack(player, kind, mods = {}) {
  if (player.attack || !ATTACKS[kind]) return false;
  const def = ATTACKS[kind];
  if (!player.cooldowns) player.cooldowns = {};
  if (player.cooldowns[kind] > 0) return false; // still cooling down
  player.cooldowns[kind] = def.cooldown || 0;
  player.attack = {
    ...(kind === "tankard" && player.loadout?.mug === "wooden_tankard" ? {woodenReceiver:true} : {}),
    kind, t: 0, facing: { x: player.facing.x, y: player.facing.y }, hit: [],
    damage: mods.damage ?? def.damage, reach: def.reach * (mods.reach ?? 1), radius: def.radius,
    drink: mods.drink || null, vs: mods.vs || null
  };
  return true;
}

// The same tag bonus drives damage and the heavy impact sound.
export function hitMultiplier(attack, target) {
  return attack.vs && target.tags?.some(tag => attack.vs.tags.includes(tag)) ? attack.vs.mul : 1;
}

// Optional Brewhand Pilot receiver: expand laterally, not beyond the tankard’s reach.
function overlapsReceiver(player, attack, box, target) {
  const dx = target.x-box.x, dy = target.y-box.y, limit = box.r+target.radius;
  if (!attack.woodenReceiver || !target.tankardReceiverPad) return Math.hypot(dx,dy) <= limit;
  const {x,y} = attack.facing;
  if ((target.x-player.x)*x + (target.y-player.y)*y <= 0) return false;
  const along = dx*x+dy*y;
  const across = Math.max(0,Math.abs(dx*y-dy*x)-target.tankardReceiverPad);
  return Math.hypot(along,across) <= limit;
}

// Advance the swing by one tick; on "active" ticks, damage every target the hitbox overlaps
// (once per target per swing). Returns the targets hit this tick.
export function tickAttack(player, targets, walls = []) {
  const a = player.attack;
  if (!a) return [];
  const def = a.timing || ATTACKS[a.kind];
  const hits = [];
  const box = hitboxAt(def, a.t, player, a.facing, a);
  if (box) {
    for (const tg of targets) {
      if (tg.hp <= 0 || a.hit.includes(tg.id)) continue;
      if (overlapsReceiver(player,a,box,tg)) {
        if (walls.length) {
          // A wider ring still stops at closed gates and solid scenery.
          const dx = tg.x - player.x, dy = tg.y - player.y, distance = Math.hypot(dx, dy);
          if (distance && walls.some(w => w.kind !== "target" && w.id!=="gate:"+tg.id &&
              rayHitsBox(player.x, player.y, dx/distance, dy/distance, w, 0, 0, distance))) continue;
        }
        a.hit.push(tg.id);
        const armor = tg.trialRole ? trialArmor(tg,player.x,player.y,a.kind==="splash") : tg.armor ?? 1;
        const dmg = (a.damage ?? def.damage) * hitMultiplier(a, tg) * armor;
        if (!tg.drill && !tg.practiceTarget) tg.hp = Math.max(tg.lessonFloor ?? 0, tg.hp - dmg);
        else if (tg.drill === "splash" && a.kind === "splash") tg.hp = 0;
        tg.hitTick = a.tickNow;
        hits.push(tg);
      }
    }
  }
  a.t += 1;
  if (a.t >= attackTotal(def)) player.attack = null;
  return hits;
}
