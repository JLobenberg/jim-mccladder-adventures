// BEER BLAST projectiles. Pure sim: they move, collide and hurt here; the renderer only draws them.
// A projectile flies in the direction Jim faced, hurts the first target it touches (once), splashes, and
// disappears; it also disappears at its maximum range or when it hits a wall or prop.
import { rayHitsBox } from "./collision.js";
import { ATTACKS } from "./attacks.js";
import { trialArmor } from "./maltMoves.js";
import { hurtEnemy, canTargetEnemy } from "./enemies.js";
import { activeColliders } from "./gates.js";
import { shrugOff } from "./kegmaster.js";
import { addFx, splashAt, jitter } from "./fx.js";

export function spawnProjectile(state, atk) {
  const p = state.player, d = ATTACKS.spill.projectile;
  state.projSeq = (state.projSeq || 0) + 1;
  state.projectiles.push({
    id: state.projSeq, x: p.x + atk.facing.x * d.muzzle, y: p.y + atk.facing.y * d.muzzle,
    dx: atk.facing.x, dy: atk.facing.y, speed: d.speed, radius: d.radius, range: atk.range ?? d.range,
    ...(atk.exactRange && {exactRange:true}),
    // A shot fired from safety stays ineligible even if Jim reenters before impact.
    travelled: 0, damage: atk.damage, hit: state.enemies.filter(e => !canTargetEnemy(e,p)).map(e => e.id)
  });
  state.events.push({ type: "spill", x: p.x, y: p.y });
}

const overlapsBox = (x, y, r, b) => {
  const qx = Math.min(Math.max(x, b.x - b.w / 2), b.x + b.w / 2), qy = Math.min(Math.max(y, b.y - b.h / 2), b.y + b.h / 2);
  return (x - qx) ** 2 + (y - qy) ** 2 < r * r;
};

// Advance every projectile one tick. Returns nothing; hits are reported through state.events / fx.
export function stepProjectiles(state, dt) {
  if (!state.projectiles.length) return;
  const targets = [...state.targets, ...state.enemies.filter((e) => e.hp > 0 && canTargetEnemy(e, state.player))];
  const walls = activeColliders(state).filter((b) => b.kind !== "target" && b.kind !== "channel"); // beer clears a channel
  const b = state.room.bounds;
  state.projectiles = state.projectiles.filter((pr) => {
    // The range lab shows an exact lifetime; avoid traveling a whole extra
    // simulation step when the final segment is shorter than one tick.
    const dist = pr.exactRange ? Math.min(pr.speed*dt,Math.max(0,pr.range-pr.travelled)) : pr.speed*dt;
    pr.prevX = pr.x; pr.prevY = pr.y;
    pr.x += pr.dx * dist; pr.y += pr.dy * dist; pr.travelled += dist;
    // a little trail of foam behind it
    addFx(state, "foam", pr.x - pr.dx * 0.25 + jitter(state.tick, pr.id) * 0.1, pr.y - pr.dy * 0.25 + jitter(pr.id, state.tick) * 0.1, -pr.dx * 0.012, -pr.dy * 0.012);
    const tg = targets.find((t) => t.hp > 0 && !pr.hit.includes(t.id) && Math.hypot(t.x - pr.x, t.y - pr.y) <= pr.radius + t.radius);
    // At point-blank range the muzzle may already be inside the cover.
    // Test the whole approach, allowing a shot to strike the barrel itself.
    if (tg && (state.room.plan?.wild || state.room.plan?.solidCover)) {
      const back = pr.travelled + ATTACKS.spill.projectile.muzzle;
      const x = pr.x - pr.dx * back, y = pr.y - pr.dy * back;
      const d = Math.hypot(tg.x - x, tg.y - y);
      if (d && walls.some(w => w.id !== "gate:" + tg.id &&
          rayHitsBox(x,y,(tg.x-x)/d,(tg.y-y)/d,w,0,0,d))) {
        state.events.push({type:"impact"});
        splashAt(state,pr.prevX,pr.prevY,5);
        return false;
      }
    }
    if (tg) {
      pr.hit.push(tg.id); // (it vanishes now, so a projectile can never hit the same enemy twice)
      if (!tg.drill && !tg.practiceTarget) {
        tg.hp = Math.max(tg.lessonFloor ?? 0, tg.hp - pr.damage * (tg.trialRole ? trialArmor(tg,tg.x-pr.dx,tg.y-pr.dy) : tg.armor ?? 1));
        if (tg.kind && tg.hp > 0 && !tg.disabled) tg.provoked = true;
      }
      tg.hitTick = state.tick;
      state.events.push({ type: "hit", id: tg.id, x: tg.x, y: tg.y, kill: tg.hp <= 0, dummy: !tg.kind, ranged: true });
      if (tg.kind === "kegmaster") shrugOff(state, tg);
      if (tg.kind) hurtEnemy(tg, pr.x - pr.dx, pr.y - pr.dy, { knockMul: 0.7 }); // a lighter shove than the tankard's
      addFx(state, "impact", tg.x, tg.y); addFx(state, "decal", tg.x, tg.y); splashAt(state, pr.x, pr.y);
      return false;
    }
    const cask = walls.find((w) => w.kind === "cask" && overlapsBox(pr.x, pr.y, pr.radius, w));
    if (cask) cask.struck = { dx: pr.dx, dy: pr.dy }; // rolls on the next tick (sim/casks.js)
    const hitWall = walls.some((w) => overlapsBox(pr.x, pr.y, pr.radius, w)) || pr.x < b.minX || pr.x > b.maxX || pr.y < b.minY || pr.y > b.maxY;
    if (hitWall) { state.events.push({type:"impact"}); splashAt(state, pr.x - pr.dx * 0.2, pr.y - pr.dy * 0.2, 5); return false; }
    if (pr.travelled >= pr.range) { state.events.push({type:"impact"}); splashAt(state, pr.x, pr.y, 4); return false; } // spent: falls as a small splash
    return true;
  });
}
