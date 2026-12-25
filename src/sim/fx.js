// Short-lived combat effects kept in the sim so they advance with the fixed ticks (the renderer only
// draws what the snapshot says; nothing here affects gameplay).
//   impact: a brief burst where a hit lands      decal: a beer puddle that stays a moment, then fades
//   foam: a bubble of foam (swing, projectile trail)   droplet: a flying drop of beer   splash: a beer splash burst
export const FX = { impact: { life: 12 }, decal: { life: 180 }, foam: { life: 22 }, droplet: { life: 14 }, splash: { life: 20 } };
const MAX_FX = 120;

export function addFx(state, type, x, y, vx = 0, vy = 0) {
  state.fx.push({ type, x, y, vx, vy, age: 0, life: FX[type].life });
  while (state.fx.length > MAX_FX) state.fx.shift();
}

export function stepFx(state) {
  if (!state.fx.length) return;
  for (const f of state.fx) { f.age += 1; f.x += f.vx; f.y += f.vy; f.vx *= 0.93; f.vy *= 0.93; }
  state.fx = state.fx.filter((f) => f.age < f.life);
}

// Deterministic "random" in [-1, 1] (the sim never uses Math.random, so replays and tests are repeatable).
export const jitter = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };

// A beer splash at (x, y): droplets flying outward plus the splash burst (used by melee hits and projectiles).
export function splashAt(state, x, y, drops = 7) {
  addFx(state, "splash", x, y);
  for (let i = 0; i < drops; i++) {
    const ang = (i / drops) * Math.PI * 2 + jitter(state.tick, i) * 0.4, sp = 0.05 + 0.03 * (jitter(i, state.tick) + 1) / 2;
    addFx(state, "droplet", x, y, Math.cos(ang) * sp, Math.sin(ang) * sp);
  }
}
