// Ground hazards lobbed by enemies (the Keg Lobber): a marked spot that first TELEGRAPHS (harmless, drawn
// on the floor) and then goes ACTIVE for a while; standing in it when it is active hurts Jim.
// Pure sim. hurtPlayer already ignores hits during the grace period and dodge i-frames.
import { hurtPlayer } from "./damage.js";

import { insideRect } from "./freight.js";

export function smashWarden(state, enemy) {
  return enemy.boss === "warden" && state.room.dungeon?.id === "smash";
}

export function addHazard(state, x, y, spec, launch = null) {
  state.hazards.push({ x, y, launch, r: spec.r, delay: spec.delay, life: spec.life, damage: spec.damage, t: 0 });
}

export function stepHazards(state) {
  if (!state.hazards.length) return;
  const p = state.player;
  // All marks in a Warden volley land on one tick, even below half health.
  let sealHeard = false, ventHeard = false;
  for (const h of state.hazards) {
    const guardian = h.source?.guardian && state.enemies.find(e => e.id === h.source.guardian && e.hp > 0);
    if (h.source?.guardian && !guardian) {
      h.t = h.delay + h.life;
      continue;
    }
    h.t += 1;
    if (h.t === h.delay + 1 && guardian && !guardian.disabled && !p.defeated && (smashWarden(state, guardian) || (state.room.test5 && guardian.boss==="warden"))) {
      if (h.source.kind === "seal" && h.bolt && !sealHeard) {
        state.events.push({type:"wardenImpact", attack:"seal"});
        sealHeard = true;
      }
      // Only live fixed outlets in the occupied vault. A ground strike
      // or a pressure burst elsewhere on the floor has no audible nozzle.
      if (h.source.kind === "steam" && !ventHeard && insideRect(p,guardian.zone) && state.room.emitters.includes(h.source)) {
        state.events.push({type:"wardenSteam"});
        ventHeard = true;
      }
    }
    if (h.launch && h.t === h.delay + 1) state.events.push({ type: "impact" });
    if (h.t > h.delay && h.t <= h.delay + h.life && !p.defeated && Math.hypot(p.x - h.x, p.y - h.y) <= h.r + p.radius * 0.5) {
      hurtPlayer(state, h.damage, h.x, h.y, { blockable: false }); // a shield can't stop a keg landing on you
    }
  }
  state.hazards = state.hazards.filter((h) => h.t < h.delay + h.life);
}
