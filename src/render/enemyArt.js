import { kegmasterPose } from "./kegmasterPose.js";
// Each action sheet uses its own grid. All actors share a bottom-centre anchor.
const valley = "./assets/art-staging/valley-batches-1-2";
const sheet = (file, frameW, frameH, cols, rows = 1) => ({ file, frameW, frameH, cols, rows });
const combat = (kind, w, h) => sheet(`${valley}/enemies/${kind}-combat.png`, w, h, 3);
export const actionSheets = {
  throw: sheet("./assets/sprites/keg-lobber-throw.png", 24, 32, 6, 4),
  hurt: sheet("./assets/sprites/keg-lobber-hurt.png", 24, 32, 4),
  defeated: sheet("./assets/sprites/keg-lobber-defeated.png", 24, 32, 1),
  brewhand: combat("brewhand", 48, 48),
  grunt: sheet("./assets/sprites/combat/grunt-actions.png", 32, 40, 3, 4),
  shambler: sheet("./assets/sprites/combat/shambler-actions.png", 40, 40, 3, 4),
  chicken: combat("chicken", 32, 32)
};
export const kegFlight = sheet("./assets/sprites/keg-projectile.png", 16, 16, 4);
export const kegBurst = sheet("./assets/sprites/keg-landing.png", 32, 32, 5);
export const kegTarget = sheet("./assets/sprites/combat/keg-target.png", 64, 64, 10);
export const kegSpill = sheet("./assets/sprites/combat/keg-spill.png", 48, 48, 13);
export const kegSpray = sheet("./assets/sprites/combat/keg-spray.png", 80, 64, 16);

// One impact clock drives both layers. The spray dies away while the
// spill stays on the ground until the last damaging tick.
export function kegLayers(h) {
  if (!h.launch) return null;
  if (!h.active) return { target: Math.min(kegTarget.cols-1, Math.floor(h.age*kegTarget.cols/h.delay)) };
  const age = h.age - h.delay - 1;
  const spray = Math.floor(age/3);
  return { spill: Math.min(kegSpill.cols-1, Math.floor(age/4)), spray: spray < kegSpray.cols ? spray : null };
}

export const pickupArt = { hops: valley + "/effects/hops.png", water: valley + "/effects/water.png" };

// Brewhands also have sprite "shambler" in the simulation, but wear their own art.
export function directionalAction(e) {
  if (e.kind === "grunt" && e.sprite === "grunt") return "grunt";
  if ((e.kind === "guardian" || e.kind === "shambler") && e.sprite === "shambler") return "shambler";
  return null;
}

export function enemyPose(e, row, walk, tick, directionalReady = true) {
  if (e.brawl) return kegmasterPose(e.brawl, row, walk, tick);
  const attack = e.attack;
  if (e.sealCast || e.kind === "grunt" || e.kind === "guardian" || e.kind === "shambler") {
    if (!e.sealCast && !attack) return { col:walk, row };
    const sheet = directionalReady && directionalAction(e);
    const col = e.sealCast ? (e.sealCast === "release" ? 2 : 1) :
      attack.phase === "active" ? 2 : attack.phase === "windup" && sheet ? 1 : 0;
    // The original directional fallback uses columns 0/2 for melee and 1/2 for casts.
    return sheet ? { sheet, row, col } : { row, col };
  }
  if (e.kind === "lobber") {
    if (e.mode === "dead") return { sheet: "defeated", col: 0, row: 0 };
    if (e.mode === "stun") return { sheet: "hurt", col: row, row: 0 };
    if (attack) {
      const start = { windup: 0, active: 2, recovery: 4 }[attack.phase];
      return { sheet: "throw", col: start + (attack.progress >= 0.5 ? 1 : 0), row };
    }
    return { col: Math.floor(tick / 15) % 5, row };
  }
  // The Valley attack strips face right. Keep directional walking where available.
  const kind = ({ swarmer: "chicken", rooster: "chicken" })[e.kind] || e.kind;
  // Side-on strips would point east during vertical strikes. Plant, step,
  // then settle in the directional sheet. Brewhand has no matching vertical art.
  if (attack && (!actionSheets[kind] || (!e.facing.x && kind !== "brewhand"))) {
    return { row, col: attack.phase === "active" ? 2 : 0 };
  }
  if (actionSheets[kind] && (attack || kind === "brewhand")) {
    const col = attack?.phase === "windup" ? 1 : attack?.phase === "active" ? 2 : 0;
    return { sheet: kind, col, row: 0, flip: e.facing.x < 0 };
  }
  return { col: walk, row };
}

// Release frame 2 already contains the keg. Start the separate arc on frame 3.
// The target and launch point are fixed even if Jim moves or the thrower is hit.
export function kegPose(h, alpha = 0) {
  if (!h.launch) return null;
  if (h.active) {
    const frame = Math.floor((h.age - h.delay - 1) / 4);
    return frame < kegBurst.cols ? { burst: true, frame, x: h.x, y: h.y, height: 10 } : null;
  }
  const elapsed = h.age - h.launch.release;
  if (elapsed < 0) return null;
  const t = (elapsed + alpha) / (h.delay + 1 - h.launch.release);
  return {
    frame: Math.floor(elapsed / 3) % kegFlight.cols,
    x: h.launch.x + (h.x - h.launch.x) * t,
    y: h.launch.y + (h.y - h.launch.y) * t,
    height: 8 + (1 - t) * 16 + 4 * t * (1 - t) * 34
  };
}

// The ground mark owns the hit. This upright, centred strip never collides.
export const vesselBolt = sheet("./assets/sprites/combat/vessel-bolt.png", 16, 16, 4);
// Keep all marks in a volley together at the casting hand, then fan out.
export function sealHand(dx,dy) {
  return Math.abs(dx)>Math.abs(dy) ? Math.sign(dx)*.94 : 0;
}
export function boltPose(h, alpha = 0) {
  if (!h?.bolt) return null;
  const elapsed = Math.max(0,h.age - 1);
  const t = Math.min(1, (elapsed + alpha) / h.delay);
  const impact = elapsed - h.delay;
  if (impact >= 8) return null;
  const scale=impact<0 ? 1 : 1.6-impact*.18;
  const hand=h.bolt.warden ? sealHand(h.bolt.dx,h.bolt.dy) : 0;
  // The bottom of the upright impact touches the ring centre at every size.
  // Ease to its full burst height before the first damaging tick.
  const landing=h.bolt.warden ? 8*(impact<0 ? 1.6*t**4 : scale) : 0;
  return {
    frame: impact >= 0 ? (impact < 4 ? 1 : 3) : Math.floor(elapsed / 4) % 4,
    x: h.bolt.x + (h.x - h.bolt.x) * t + hand*(1-t)**4,
    y: h.bolt.y + (h.y - h.bolt.y) * t,
    height: (1 - t) * (30 + 56 * t) + landing,
    scale
  };
}
