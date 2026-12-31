// Damage to Jim. Rules live in the sim: hit points, a short invulnerable window after a hit
// (so one swing can't drain every heart), knockback, and defeat -> respawn.

export const PLAYER_MAX_HP = 5;      // 1 heart = 1 hp
export const INVULN_TICKS = 60;      // 1 s of immunity after being hurt
export const KNOCK_TICKS = 8;        // stagger length
export const KNOCK_SPEED = 6;        // units/s at the start, fading to 0
export const RESPAWN_TICKS = 150;    // 2.5 s from defeat to being back at the start

import { GUARD } from "./attacks.js";
import { addFx } from "./fx.js";

// Is the guard up AND is the attacker in front of Jim?
export const guardFacing = (p, fromX, fromY) => {
  const dx = fromX - p.x, dy = fromY - p.y, len = Math.hypot(dx, dy) || 1;
  return (p.facing.x * dx + p.facing.y * dy) / len >= GUARD.arc;
};
export const guardUp = (p) => p.blocking && p.guardT >= GUARD.raise && p.guardBroken === 0;

// Returns true if the hit landed (false when Jim is immune, already defeated, or the guard took it).
// opts: { blockable: false } for things a shield can't stop (ground hazards); { guardCost } for heavy attacks.
export function hurtPlayer(state, damage, fromX, fromY, opts = {}) {
  const p = state.player;
  if (p.invulnerable || p.defeated || p.invuln > 0) return false;
  if (p.dodgeI > 0) {
    // Only a resolved hostile contact during dodge immunity counts.
    if (opts.sourceId) state.events.push({type:"evade", id:opts.sourceId});
    return false;
  }
  const wind = state.midgame?.shield; // midgame prototype: the Wind Shield turns any hit
  if (wind && wind.hits > 0) {
    wind.hits -= 1; p.invuln = 24;
    addFx(state, "impact", p.x, p.y);
    state.events.push({ type: "block", broke: false });
    return false;
  }
  if (opts.blockable !== false && guardUp(p) && guardFacing(p, fromX, fromY)) {
    const cost = opts.guardCost ?? damage;
    const dx = p.x - fromX, dy = p.y - fromY, len = Math.hypot(dx, dy) || 1;
    p.pushDir = { x: dx / len, y: dy / len };
    p.guardWait = GUARD.regenDelay;
    if (p.guard > cost) { // held: a small shove, sparks, no damage
      p.guard -= cost; p.pushTicks = GUARD.pushTicks;
      addFx(state, "impact", p.x + p.facing.x * 0.6, p.y + p.facing.y * 0.6);
      state.events.push({ type: "block", broke: false, ...(opts.sourceId && {id:opts.sourceId}) });
    } else { // BROKEN: this hit is absorbed, but Jim reels and the guard is gone for a while
      p.guard = 0; p.guardBroken = GUARD.breakTicks; p.blocking = false; p.guardT = 0;
      p.knockDir = p.pushDir; p.knockTicks = KNOCK_TICKS; p.invuln = GUARD.breakGrace; p.attack = null;
      addFx(state, "impact", p.x + p.facing.x * 0.6, p.y + p.facing.y * 0.6); addFx(state, "splash", p.x, p.y);
      state.events.push({ type: "block", broke: true });
    }
    return false;
  }
  state.events.push({ type: "hurt", fatal: p.hp <= damage, x: p.x, y: p.y });
  p.hp = Math.max(0, p.hp - damage);
  p.invuln = INVULN_TICKS;
  p.attack = null; // being hit interrupts a swing
  const dx = p.x - fromX, dy = p.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  p.knockDir = { x: dx / len, y: dy / len };
  p.knockTicks = KNOCK_TICKS;
  if (p.hp <= 0 && !state.room.midgame?.rescueOnDepletion?.(state)) { p.defeated = true; p.defeatedAt = state.tick; state.respawnIn = RESPAWN_TICKS; }
  return true;
}
