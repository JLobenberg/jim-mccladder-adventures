// Draws the rolling-barrel rooms from the existing Underworks tiles. The sim
// (src/sim/casks.js) owns every position. Nothing here changes one.
import { cellHash } from "./terrain.js";

const INK = "#1b191e", BRASS = "#d78a38", SHINE = "#ffe09a", LIVE = "#71ffe1", WOOD = "#734228";

// Floor details, painted under everybody: channels, plates, sills and chalk marks.
export function paintCaskFloor(ctx, room, snap, draw, near) {
  const { channels, lips, links, plates, posts, zones, cracks } = room.casks, f = snap.mechanisms;
  const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const sunk = new Set(snap.casks.filter(c => c.sunk).map(c => c.cx + "," + c.cy));
  for (const { points, flag } of links) for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1], [c, d] = points[i];
    const x = Math.min(a, c) * 16 - 1, y = Math.min(b, d) * 16 - 1, w = Math.abs(a - c) * 16 + 2, h = Math.abs(b - d) * 16 + 2;
    box(x - 1, y - 1, w + 2, h + 2, INK);
    box(x, y, w, h, f[flag] ? LIVE : "#8d6638");
  }
  for (const [x, y] of channels) {
    if (!near(x, y)) continue;
    const drift = (cellHash(x, y) + Math.floor(snap.tick / 40)) % 7;
    draw(drift < 2 ? "reservoir-water-variation-" + (drift + 1) : "reservoir-floor-deep", x * 16, y * 16);
    box(x * 16, y * 16, 1, 16, INK); box(x * 16 + 15, y * 16, 1, 16, INK);
    box(x * 16 + 1, y * 16, 1, 16, "#6b7a86"); box(x * 16 + 14, y * 16, 1, 16, "#3a4550");
    if (!sunk.has(x + "," + y)) continue;
    // A barrel wedged on its side, hoops up, level with the floor.
    box(x * 16, y * 16 + 1, 16, 14, INK);
    for (let i = 0; i < 4; i++) box(x * 16 + 1, y * 16 + 2 + i * 3, 14, 3, i % 2 ? "#8a5230" : "#a9683a");
    box(x * 16 + 3, y * 16 + 2, 2, 12, BRASS); box(x * 16 + 11, y * 16 + 2, 2, 12, BRASS);
  }
  for (const [x, y] of lips) if (near(x, y)) {
    // A raised brass sill: Jim steps over, barrels don't.
    const tall = lips.some(([a, b]) => a === x && Math.abs(b - y) === 1);
    if (tall) { box(x * 16 + 5, y * 16, 6, 16, INK); box(x * 16 + 6, y * 16, 4, 16, BRASS); box(x * 16 + 6, y * 16, 1, 16, SHINE); }
    else { box(x * 16, y * 16 + 5, 16, 6, INK); box(x * 16, y * 16 + 6, 16, 4, BRASS); box(x * 16, y * 16 + 6, 16, 1, SHINE); }
  }
  for (const { homes, refill } of zones) for (const [x, y] of homes) if (near(x, y) && !refill) {
    // Chalk corners show where the bell puts each barrel back.
    for (const [dx, dy] of [[1, 1], [11, 1], [1, 14], [11, 14]]) box(x * 16 + dx, y * 16 + dy, 4, 1, "#c9c3b4");
    for (const [dx, dy] of [[1, 1], [14, 1], [1, 11], [14, 11]]) box(x * 16 + dx, y * 16 + dy, 1, 4, "#c9c3b4");
  }
  for (const { x, y, flag } of plates) if (near(x, y)) {
    const on = f[flag], X = x * 16, Y = y * 16;
    box(X - 1, Y - 1, 18, 18, INK); box(X, Y, 16, 16, on ? LIVE : BRASS); box(X + 2, Y + 2, 12, 12, INK);
    box(X + 3, Y + 3 + (on ? 1 : 0), 10, 9, on ? "#198885" : "#59606c");
    box(X + 6, Y + 6 + (on ? 1 : 0), 4, 4, on ? LIVE : SHINE);
  }
  for (const { x, y, flag } of posts) if (near(x, y) && !f[flag]) {
    // Flush with the floor until its lever is thrown.
    box(x * 16, y * 16, 16, 16, INK); box(x * 16 + 1, y * 16 + 1, 14, 14, "#454755");
    box(x * 16 + 2, y * 16 + 2, 12, 1, "#697884");
    for (const [dx, dy] of [[3, 4], [11, 4], [3, 11], [11, 11]]) box(x * 16 + dx, y * 16 + dy, 2, 2, BRASS);
  }
  for (const o of room.plan.fixtures) if (o.kind === "handbell" && near(o.x, o.y)) {
    const x = o.x * 16, y = o.y * 16;
    box(x - 8, y - 14, 3, 22, INK); box(x + 5, y - 14, 3, 22, INK); box(x - 9, y - 16, 18, 4, INK);
    box(x - 7, y - 13, 1, 20, WOOD); box(x + 6, y - 13, 1, 20, WOOD); box(x - 8, y - 15, 16, 2, "#a9683a");
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y + 6); ctx.scale(.4, .4);
    draw("warden-mechanical-bell", 0, 0);
    ctx.restore();
  }
  for (const { gate, flag } of cracks) {
    const g = room.gates.find(o => o.id === gate);
    if (near(g.x, g.y)) draw(f[flag] ? "cracked-wall-breached" : "cracked-wall-intact", g.x * 16, (g.y + g.h / 2) * 16);
  }
}

function sheet(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  return canvas;
}
const loaded = url => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img); img.onerror = reject; img.src = url;
});

export function createCaskSprites(room, placeArt, kit) {
  const size = 28;
  // Low cut stones, short enough to see the tile behind them.
  const block = (id, brass) => {
    const canvas = sheet(16, 26), ctx = canvas.getContext("2d");
    ctx.fillStyle = INK; ctx.fillRect(0, 0, 16, 26);
    ctx.fillStyle = "#7c8a96"; ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = "#93a2ac"; ctx.fillRect(1, 1, 14, 2);
    ctx.fillStyle = "#65717e"; ctx.fillRect(3, 6, 5, 1); ctx.fillRect(9, 10, 4, 1);
    ctx.fillStyle = "#454755"; ctx.fillRect(1, 16, 14, 9);
    ctx.fillStyle = "#565b6b"; ctx.fillRect(1, 16, 14, 1); ctx.fillRect(1, 20, 14, 1);
    ctx.fillStyle = INK; ctx.fillRect(7, 17, 1, 3); ctx.fillRect(11, 21, 1, 4);
    if (brass) {
      ctx.fillStyle = BRASS; ctx.fillRect(1, 14, 14, 2); ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = SHINE; ctx.fillRect(1, 14, 14, 1); ctx.fillRect(6, 6, 4, 4);
    }
    return { id, canvas, size: [16, 26] };
  };
  const stone = block("cask-stone", false), brass = block("cask-post", true);
  for (const [x, y] of room.casks.stones) placeArt(stone, x + .5, y + 1);
  const posts = room.casks.posts.map(p => ({ flag: p.flag, mesh: placeArt(brass, p.x + .5, p.y + 1) }));

  let upright = null;
  // Outdoors there's no Underworks kit, only the one barrel.
  loaded(kit?.defs["barrel-small-intact"].url ?? "./assets/art-staging/forgotten-underworks/C-interactives/png/under-barrel-small-intact.png").then(img => { upright = img; }).catch(() => {});
  const casks = room.casks.zones.flatMap(z => z.homes.map(([x, y], i) => {
    const canvas = sheet(size, size);
    return { canvas, ctx: canvas.getContext("2d"), pose: "", mesh: placeArt({ id: "cask-" + z.id + i, canvas, size: [size, size] }, x + .5, y + 1) };
  }));

  function paint(c, pose, angle) {
    const { ctx } = c;
    ctx.clearRect(0, 0, size, size);
    if (pose === "up" || pose === "lying") {
      const w = upright.width, h = upright.height;
      ctx.save();
      if (pose === "up") ctx.drawImage(upright, (size - w) / 2, size - h);
      else {
        ctx.translate(size / 2, size - w / 2 - 1);
        ctx.rotate(Math.PI / 2);
        ctx.scale(angle % 2 ? -1 : 1, 1);
        ctx.drawImage(upright, -w / 2, -h / 2);
      }
      ctx.restore();
      if (pose === "lying") { // a stave seam travels over the top as it turns
        ctx.fillStyle = INK;
        ctx.fillRect(6, size - 19 + (angle % 4) * 4, 16, 1);
      }
      return;
    }
    // End on: a round head whose planks turn with the roll.
    const cx = size / 2, cy = size - 11;
    const disc = (r, color) => {
      ctx.fillStyle = color;
      for (let y = -r; y <= r; y++) { const x = Math.floor(Math.sqrt(r * r - y * y + r * .5)); ctx.fillRect(cx - x, cy + y, 2 * x, 1); }
    };
    disc(10, INK); disc(9, BRASS); disc(7, INK); disc(6, "#a9683a");
    ctx.fillStyle = WOOD;
    const a = angle * Math.PI / 4;
    for (const off of [-3, 0, 3]) for (let k = -5; k <= 5; k++) {
      if (k * k + off * off > 30) continue;
      ctx.fillRect(Math.round(cx - .5 + k * Math.cos(a) - off * Math.sin(a)), Math.round(cy + k * Math.sin(a) + off * Math.cos(a)), 1, 1);
    }
    ctx.fillStyle = SHINE;
    ctx.fillRect(Math.round(cx - 1 + 3 * Math.cos(a)), Math.round(cy - 1 + 3 * Math.sin(a)), 2, 2);
  }

  return (snap, alpha) => {
    for (const p of posts) p.mesh.visible = !!snap.mechanisms[p.flag];
    if (!upright) return;
    snap.casks.forEach((s, i) => {
      const c = casks[i];
      c.mesh.visible = !s.sunk && !s.gone;
      if (!c.mesh.visible) return;
      const x = s.prevX + (s.x - s.prevX) * alpha, y = s.prevY + (s.y - s.prevY) * alpha;
      c.mesh.position.x = x;
      c.mesh.position.z = y + .5;
      c.mesh.renderOrder = 1000 + (y + .5) * 100;
      const turn = s.dir ? Math.floor((s.dir[0] ? x * s.dir[0] : y * s.dir[1]) * 2.6) & 7 : 0;
      const pose = !s.dir ? "up" : s.dir[0] ? "end" : "lying", key = pose + (s.dir?.[0] ?? "") + turn;
      if (key === c.pose) return;
      c.pose = key;
      paint(c, pose, s.dir?.[0] < 0 ? 8 - turn : turn);
      c.mesh.material.map.needsUpdate = true;
    });
  };
}
