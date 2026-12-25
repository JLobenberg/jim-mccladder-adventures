// Draws the Kegmaster fight from existing art. src/sim/kegmaster.js owns every
// position and timing. One colour rule throughout: amber can be smacked back,
// red has to be avoided (or caught on a last-second guard).
import { kegFlight, kegSpill } from "./enemyArt.js";
import { createEffectStrip } from "./meshes.js";
import { PIXELS_PER_UNIT } from "./viewport.js";
import { spriteWorldHeight } from "./camera.js";
import { sortOrder } from "./layers.js";

const INK = "#1b191e", AMBER = "#ffc64a", RED = "#ff4a3a", WHITE = "#fff6d8", FOAM = "#ffe9b0";

const picture = url => { const img = new Image(); img.src = url; return img; };
let art = null;
const images = () => art ??= { spill: picture(kegSpill.file), wheel: picture("./assets/art-staging/environmental-batch-5/props/brewery-wheel.png") };

// How far a lane runs before it meets the arena wall.
function reach(x, y, dx, dy, [l, t, r, d]) {
  const across = dx > 0 ? (r - x) / dx : dx < 0 ? (l - x) / dx : Infinity, down = dy > 0 ? (d - y) / dy : dy < 0 ? (t - y) / dy : Infinity;
  return Math.max(0, Math.min(across, down));
}
function lane(ctx, b, room, width, color, tick) {
  const length = reach(b.x, b.y, b.dir.x, b.dir.y, room.brawl.arena) * 16, w = width * 16;
  ctx.save();
  ctx.translate(b.x * 16, b.y * 16);
  ctx.rotate(Math.atan2(b.dir.y, b.dir.x));
  const ink = b.locked && Math.floor(tick / 4) % 2 ? WHITE : color;
  for (const side of [-1, 1]) {
    ctx.fillStyle = INK; ctx.fillRect(14, side * w / 2 - 2, length - 14, 4);
    ctx.fillStyle = ink; ctx.fillRect(14, side * w / 2 - 1, length - 14, 2);
  }
  // Chevrons fill the lane as the windup runs out.
  const lit = 14 + (length - 14) * b.progress;
  for (let x = 24 + tick % 24; x < length - 6; x += 24) {
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 6, -w * .3); ctx.lineTo(x + 4, 0); ctx.lineTo(x - 6, w * .3); ctx.stroke();
    ctx.strokeStyle = x < lit ? ink : "#8d6638"; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}
function circle(ctx, x, y, r, color, progress, tick, locked) {
  const X = x * 16, Y = y * 16, R = r * 16, ink = locked && Math.floor(tick / 4) % 2 ? WHITE : color;
  for (const [w, c] of [[6, INK], [3, ink]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(X, Y, R, 0, 7); ctx.stroke(); }
  // A second ring closes on the first as the blow comes due.
  ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(X, Y, Math.max(1, R * progress), 0, 7); ctx.stroke();
}

export function paintBrawlFloor(ctx, room, snap, draw) {
  const b = snap.brawl, spec = room.brawl, { tick } = snap, pics = images();
  for (const v of spec.valves) {
    const now = b?.valves.find(o => o.side === v.side), ready = !b || now.ready, grates = spec.vents[v.side];
    const xs = [v.x, ...grates.map(g => g[0])], y = grates[0][1];
    for (let Y = v.y + .4; Y < y - .5; Y++) draw("pipe-ns", v.x * 16 - 8, Y * 16);
    for (let X = Math.min(...xs) - .5; X < Math.max(...xs); X++) draw("pipe-ew", X * 16, y * 16 - 8);
    for (const [x, Y] of grates) {
      const hot = snap.hazards.find(h => h.kind === "steam" && h.x === x && h.y === Y);
      draw(hot ? "pressure-outlet-released" : "pressure-outlet-closed", x * 16, Y * 16 + 12);
    }
    if (pics.wheel.naturalWidth) ctx.drawImage(pics.wheel, v.x * 16 - pics.wheel.width / 2, v.y * 16 + 8 - pics.wheel.height);
    draw(ready ? "pressure-gauge-pressure" : "pressure-gauge-idle", v.x * 16 + 18, v.y * 16 + 6);
    // The gauge column refills; full means the valve will answer.
    ctx.fillStyle = INK; ctx.fillRect(v.x * 16 + 29, v.y * 16 - 16, 5, 22);
    const h = Math.round(20 * (b ? now.charge : 1));
    ctx.fillStyle = ready ? "#71ffe1" : "#d78a38"; ctx.fillRect(v.x * 16 + 30, v.y * 16 + 5 - h, 3, h);
  }
  if (!b) return;
  for (const s of b.slicks) {
    if (!pics.spill.naturalWidth || (s.life < 110 && Math.floor(s.life / 6) % 2)) continue;
    const size = Math.round(s.r * 2 * 16 * 1.1), f = 8 + Math.floor(tick / 14) % 4;
    ctx.drawImage(pics.spill, f * 48, 0, 48, 48, Math.round(s.x * 16 - size / 2), Math.round(s.y * 16 - size / 2), size, size);
  }
  for (const s of b.stacks) if (!s.up && s.age < 9000) {
    draw("barrel-stack-destroyed", s.x * 16, s.y * 16 + 8);
    for (const dx of [-14, 2, 16]) draw("barrel-break-fx", s.x * 16 + dx, s.y * 16 + 6, Math.max(0, s.age - Math.abs(dx) / 4));
  }
  if (b.part === "windup") {
    if (["roll", "roll2", "rally"].includes(b.move)) lane(ctx, b, room, .95, AMBER, tick);
    else if (b.move.startsWith("rush")) lane(ctx, b, room, 1.7, RED, tick);
    else if (b.move === "slam") circle(ctx, b.x, b.y, b.reach, RED, b.progress, tick, b.locked);
    else if (b.move === "leap") circle(ctx, b.mark.x, b.mark.y, b.reach, RED, b.progress * .6, tick, b.locked);
  } else if (b.move === "leap") {
    circle(ctx, b.mark.x, b.mark.y, b.reach, RED, 1, tick, true);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(b.x * 16, b.y * 16 + 4, 13 - b.height, 7 - b.height / 2, 0, 0, 7); ctx.fill();
  } else if (b.move === "roll2" && b.part === "active" && b.t > 8 && b.t < 42) lane(ctx, { ...b, progress: b.t / 42, locked: b.t >= 30 }, room, .95, AMBER, tick);
  for (const g of b.rings) for (const [w, c] of [[11, INK], [8, "#d78a38"], [4, FOAM]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(g.x * 16, g.y * 16, g.r * 16, 0, 7); ctx.stroke();
  }
}

// Upright pieces: the barrel stacks he can be led into and the kegs in play.
export function createBrawlSprites(room, scene, placeArt, kit) {
  const stacks = room.brawl.stacks.map(([x, y]) => placeArt(kit.defs["barrel-stack-intact"], x, y + .5));
  const strip = createEffectStrip(kegFlight.file, kegFlight.cols, 1.5 * kegFlight.frameW / PIXELS_PER_UNIT, 1.5 * spriteWorldHeight(kegFlight.frameH), { key: false });
  const kegs = Array.from({ length: 5 }, () => { const q = strip.make(); scene.add(q.mesh); return q; });
  return (snap, alpha) => {
    const b = snap.brawl;
    stacks.forEach((m, i) => { m.visible = b ? b.stacks[i].up : true; });
    kegs.forEach((q, i) => {
      const k = b?.kegs[i];
      q.mesh.visible = !!k && strip.loaded;
      if (!k) return;
      const x = k.prevX + (k.x - k.prevX) * alpha, y = k.prevY + (k.y - k.prevY) * alpha;
      q.setFrame(Math.floor(k.far * 3) % kegFlight.cols);
      q.mesh.position.set(x, spriteWorldHeight(11) + .1 * Math.abs(Math.sin(k.far * 2)), y);
      q.mesh.material.color.setHex(k.mine ? 0xb8fff0 : 0xffffff);
      q.mesh.renderOrder = sortOrder(y, true) + 2;
    });
  };
}
