// Draws The Long Way Down from the Underworks tiles plus a few hand-plotted
// pixels. The sim (src/sim/inn.js) decides everything. Nothing here changes it.
import { walkAnswer } from "../sim/inn.js";
import { cellHash } from "./terrain.js";

const INK = "#1b191e", BRASS = "#d78a38", SHINE = "#ffe09a", WOOD = "#734228", PLANK = "#a9683a", SILVER = "#d9e4ee", MOON = "#a9c8ff", SUN = "#ffc94d", VOID = "#07080d", FOG = "#111217";
export const INN_KINDS = new Set(["innbell", "innwheel", "drop", "spoon", "case", "sunkey", "moonkey", "rope", "innlamp", "ladder", "portrait", "wallnote"]);

const SUN_ART = ["...#...", ".#.#.#.", "..###..", "#######", "..###..", ".#.#.#.", "...#..."];
const MOON_ART = ["..###..", ".##....", "##.....", "##.....", "##.....", ".##....", "..###.."];
const SEVEN_ART = ["#####", "....#", "...#.", "..#..", "..#..", "..#.."];

// What the floor looks like while Jim still believes in the false walls.
export function closedRows(plan, inn, story) {
  const rows = plan.rows.map(r => [...r]);
  for (const v of inn.veils) {
    if (story?.[v.flag]) continue;
    const rects = [...v.cells, ...(v.hides || []).map(id => plan.chambers.find(c => c.id === id).rect)];
    for (const [l, t, r, b] of rects) for (let y = t; y < b; y++) for (let x = l; x < r; x++) rows[y][x] = "#";
  }
  return rows.map(r => r.join(""));
}

function tools(ctx) {
  const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const stamp = (art, x, y, c, s = 1) => art.forEach((row, j) => [...row].forEach((p, i) => { if (p === "#") box(x + i * s, y + j * s, s, s, c); }));
  const disc = (x, y, r, c) => { ctx.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r * .6)); ctx.fillRect(Math.round(x) - w, Math.round(y) + j, 2 * w + 1, 1); } };
  const text = (s, x, y, c = SHINE) => { ctx.font = "bold 9px monospace"; ctx.textAlign = "center"; box(x - s.length * 2.8 - 2, y - 8, Math.ceil(s.length * 5.6) + 4, 11, INK); ctx.fillStyle = c; ctx.fillText(s, Math.round(x), Math.round(y)); };
  const flame = (x, y, tick) => { const w = Math.floor(tick / 6) % 3; box(x - 2, y - 5, 5, 6, "#ff9d3c"); box(x - 1 + (w === 1), y - 8, 2, 4, "#ffc94d"); box(x - 1, y - 4, 3, 4, "#fff3c0"); };
  return { box, stamp, disc, text, flame };
}

function bell(ctx, t, draw, x, y, struck) {
  t.box(x - 13, y - 25, 4, 34, INK); t.box(x + 9, y - 25, 4, 34, INK); t.box(x - 15, y - 28, 30, 5, INK);
  t.box(x - 12, y - 24, 2, 32, PLANK); t.box(x + 10, y - 24, 2, 32, PLANK); t.box(x - 14, y - 27, 28, 3, "#c58447");
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y - 22); ctx.rotate(struck ? Math.sin(struck * .55) * struck / 110 : 0);
  ctx.scale(.5, .5); draw("warden-mechanical-bell", 0, 50);
  ctx.restore();
}

function figure(t, x, y, kind) { // three quick portraits, twelve pixels wide
  t.box(x - 9, y - 27, 18, 22, INK); t.box(x - 8, y - 26, 16, 20, BRASS); t.box(x - 6, y - 24, 12, 16, "#2c3a35");
  const hair = { quill: "#8b8f98", nan: "#e8e4da", bart: "#b5532b" }[kind] || "#4a3527";
  t.box(x - 4, y - 14, 9, 6, { quill: "#454f7a", nan: "#7a3f5c", bart: "#5a4a36" }[kind] || "#3b5a45");
  t.box(x - 3, y - 21, 7, 7, "#e2a980"); t.box(x - 3, y - 23, 7, 3, hair);
  if (kind === "nan") { t.box(x - 1, y - 24, 3, 1, hair); t.box(x - 2, y - 17, 1, 1, INK); t.box(x + 1, y - 17, 1, 1, INK); return; }
  if (kind === "bart") { t.box(x - 4, y - 17, 9, 5, hair); t.box(x + 3, y - 25, 1, 9, INK); t.box(x + 4, y - 19, 3, 1, INK); }
  t.box(x - 2, y - 19, 1, 1, INK); t.box(x + 2, y - 19, 1, 1, INK);
}

// Everything that belongs to the ground, under everybody's boots.
export function createInnFloor(room, kit, paintMasonry) {
  const { inn, plan } = room, closed = document.createElement("canvas");
  let ready = false;
  if (inn.veils.length) {
    closed.width = plan.rows[0].length * 16; closed.height = plan.rows.length * 16;
    const ctx = closed.getContext("2d");
    paintMasonry(ctx, { ...plan, rows: closedRows(plan, inn), chambers: plan.chambers.filter(c => !c.secret) }, kit).then(() => { ready = true; });
  }
  const drop = new Set(inn.chasm.map(c => c.join())), wet = (x, y) => (inn.wet || []).some(([l, t, r, b]) => x >= l && x < r && y >= t && y < b);
  const plank = (t, x, y, w, h, along) => {
    t.box(x, y, w, h, INK);
    if (along) for (let i = 0; i < h; i += 6) { t.box(x + 1, y + i, w - 2, 5, i % 12 ? "#8a5230" : PLANK); t.box(x + 1, y + i, w - 2, 1, "#c58447"); }
    else for (let i = 0; i < w; i += 6) { t.box(x + i, y + 1, 5, h - 2, i % 12 ? "#8a5230" : PLANK); t.box(x + i, y + 1, 5, 1, "#c58447"); }
  };
  return (ctx, snap, draw, near) => {
    const f = snap.mechanisms, s = snap.inn, t = tools(ctx), tick = snap.tick;
    if (ready) for (const v of inn.veils) if (!f[v.flag]) {
      for (const [l, top, r, b] of [...v.cells, ...v.hides.map(id => plan.chambers.find(c => c.id === id).rect)]) {
        const x = (l - 2) * 16, y = (top - 2) * 16, w = (r - l + 4) * 16, h = (b - top + 4) * 16;
        ctx.drawImage(closed, x, y, w, h, x, y, w, h);
      }
    }
    // Footprints that carry straight on into a wall.
    for (const { from: [x, y, dx, dy] } of inn.veils) if (near(x, y)) for (let i = 0; i < 5; i++) {
      const side = i % 2 ? 3 : -3, X = (x + dx * i * .5) * 16 + dy * side, Y = (y + dy * i * .5) * 16 + dx * side;
      t.box(X - 1, Y - 1, dx ? 4 : 2, dx ? 2 : 4, "#94714a");
    }
    for (const [x, y] of inn.chasm) {
      if (!near(x, y)) continue;
      const X = x * 16, Y = y * 16;
      if (wet(x, y)) {
        t.box(X, Y, 16, 16, "#1c4a55");
        draw((cellHash(x, y) + Math.floor(tick / 40)) % 6 ? "reservoir-floor-deep" : "reservoir-water-variation-1", X, Y);
        if (!drop.has(x + "," + (y - 1))) t.box(X, Y, 16, 3, "#9fb0b8");
        continue;
      }
      t.box(X, Y, 16, 16, VOID);
      if (!drop.has(x + "," + (y - 1))) { // the cut face below the edge, falling away into nothing
        t.box(X, Y, 16, 2, "#79818c"); t.box(X, Y + 2, 16, 5, "#3c404c"); t.box(X + cellHash(x, y) % 10, Y + 3, 5, 1, "#545a68"); t.box(X, Y + 7, 16, 4, "#23252e"); t.box(X, Y + 11, 16, 3, "#13141b");
      }
      if (!drop.has(x - 1 + "," + y)) t.box(X, Y, 2, 16, "#4a4f5c");
      if (!drop.has(x + 1 + "," + y)) t.box(X + 14, Y, 2, 16, "#4a4f5c");
      if (!drop.has(x + "," + (y + 1))) t.box(X, Y + 14, 16, 2, "#5b616e");
      const mote = cellHash(x * 3, y * 7) % 23;
      if (mote === 3) t.box(X + 4 + Math.sin(tick / 50 + x) * 3, Y + 15 - (tick / 9 + x * 5) % 14, 1, 1, "#7d6a48");
    }
    if (inn.turn && near(inn.turn.x, inn.turn.y)) {
      const { x, y, outer } = inn.turn, X = x * 16, Y = y * 16;
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(X, Y); ctx.rotate(s.angle * Math.PI / 2);
      for (const sign of [-1, 1]) {
        const a = sign < 0 ? -outer * 16 : 34, h = outer * 16 - 34;
        plank(t, -24, a, 48, h, true);
        for (const side of [-24, 21]) { t.box(side, a, 3, h, INK); t.box(side + 1, a, 1, h, BRASS); }
      }
      ctx.restore();
      // The hub never moves. Only its brass pointer does.
      for (let i = 0; i < 40; i++) { const a = i * Math.PI / 20; t.box(X + Math.cos(a) * 42 - 1, Y + Math.sin(a) * 42 - 1, 3, 3, i % 5 ? "#8a5a2c" : SHINE); }
      for (const sign of [-1, 1]) for (let r = 24; r < 40; r += 3) { const a = s.angle * Math.PI / 2; t.box(X - Math.sin(a) * r * sign - 1, Y + Math.cos(a) * r * sign - 1, 3, 3, BRASS); }
    }
    for (const p of inn.planks) if (f[p.flag]) {
      const xs = p.cells.map(c => c[0]), ys = p.cells.map(c => c[1]), l = Math.min(...xs), top = Math.min(...ys);
      if (near(l, top)) plank(t, l * 16 - 4, top * 16, (Math.max(...xs) - l + 1) * 16 + 8, (Math.max(...ys) - top + 1) * 16, false);
    }
    for (const d of inn.doors) if (d.sign && near(d.x, d.y)) {
      const open = f["open_" + d.id], off = d.w > d.h ? [d.w / 2 + .5, 0] : [0, d.h / 2 + .5];
      for (const sign of [-1, 1]) {
        const x = (d.x + off[0] * sign) * 16, y = (d.y + off[1] * sign) * 16 - (d.w > d.h ? 6 : 0);
        t.disc(x, y, 7, INK); t.disc(x, y, 6, BRASS); t.disc(x, y, 5, "#2a2731");
        if (d.sign === "sun" || (d.sign === "both" && sign < 0)) t.stamp(SUN_ART, x - 3, y - 3, (d.sign === "both" ? f.key_day : open) ? SUN : "#7a6536");
        else if (d.sign === "moon" || d.sign === "both") t.stamp(MOON_ART, x - 2, y - 3, (d.sign === "both" ? f.key_night : open) ? MOON : "#4d5d7d");
        else if (d.sign === "seven") t.stamp(SEVEN_ART, x - 2, y - 3, open ? SHINE : "#7a6536");
        else ["lamp_n", "lamp_w", "lamp_e"].forEach((id, i) => t.box(x - 4 + i * 3, y - (i === 0 ? 3 : -1) - (i === 1 ? 0 : 0), 2, 2, f[id] ? SUN : "#5a4a36"));
      }
    }
    for (const [bx, by, color] of inn.beds) if (near(bx, by) && !inn.veils.some(v => !f[v.flag] && v.hides.some(id => { const [l, top, r, b] = plan.chambers.find(c => c.id === id).rect; return bx > l && bx < r && by > top && by < b; }))) {
      const x = bx * 16 - 15, y = by * 16 - 24;
      t.box(x, y, 30, 44, INK); t.box(x + 1, y + 1, 28, 9, PLANK); t.box(x + 1, y + 1, 28, 2, "#c58447"); t.box(x + 2, y + 10, 26, 30, "#d9d2c0");
      t.box(x + 6, y + 12, 18, 8, "#f6f1e4"); t.box(x + 6, y + 18, 18, 2, "#bdb49e"); t.box(x + 2, y + 23, 26, 17, color); t.box(x + 2, y + 23, 26, 3, "#f0e8d4");
      for (let i = 0; i < 3; i++) t.box(x + 5 + i * 8, y + 30, 3, 3, "#ffffff33"); t.box(x + 1, y + 40, 28, 3, WOOD);
    }
    for (const l of inn.lamps) if (near(l.x, l.y)) lamp(t, l.x * 16, l.y * 16, l.side !== walkAnswer(s.walk), tick);
    for (const o of plan.fixtures) {
      if (!INN_KINDS.has(o.kind) || !near(o.x, o.y) || (o.revealWhen && !f[o.revealWhen])) continue;
      const x = o.x * 16, y = o.y * 16, glint = Math.floor(tick / 10) % 9;
      if (o.kind === "innbell") bell(ctx, t, draw, x, y, s.struck);
      else if (o.kind === "innwheel") {
        t.box(x - 9, y - 4, 18, 12, INK); t.box(x - 8, y - 3, 16, 10, WOOD); t.box(x - 8, y - 3, 16, 2, PLANK);
        t.disc(x, y - 8, 9, INK); t.disc(x, y - 8, 8, BRASS); t.disc(x, y - 8, 6, INK);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + s.angle * Math.PI * 1.5 + .4; for (let r = 0; r < 8; r++) t.box(x + Math.cos(a) * r, y - 8 + Math.sin(a) * r, 2, 2, SHINE); }
        t.disc(x, y - 8, 2, BRASS);
      } else if (o.kind === "drop") {
        const bob = Math.floor(tick / 14) % 3;
        if (inn.turn && Math.hypot(o.x - inn.turn.x, o.y - inn.turn.y) < 5) {
          t.box(x - 9, y - 11, 3, 16, INK); t.box(x - 8, y - 10, 1, 14, PLANK); t.box(x + 7, y - 6, 3, 11, INK); t.box(x + 8, y - 5, 1, 9, PLANK); t.box(x - 7, y - 8, 6, 2, PLANK);
        } else { t.disc(x, y, 14, INK); t.disc(x, y + 1, 12, VOID); for (const [a, b, w] of [[-15, -6, 8], [8, -8, 9], [-13, 8, 10], [6, 9, 8]]) t.box(x + a, y + b, w, 3, "#8a5230"); }
        for (let i = 0; i < 3; i++) t.box(x - 2 + i, y - 20 + bob + i, 5 - 2 * i, 1, SHINE);
      } else if (o.kind === "spoon") {
        t.box(x - 12, y - 5, 24, 12, INK); t.box(x - 11, y - 4, 22, 10, "#7a2f45"); t.box(x - 11, y - 4, 22, 2, "#a8495f"); t.box(x - 9, y + 3, 18, 1, "#4a1f33");
        if (!f[o.deviceId]) { // a big one, standing up, bowl at the top
          t.box(x - 5, y - 28, 10, 13, INK); t.box(x - 4, y - 29, 8, 15, INK); t.box(x - 2, y - 15, 4, 15, INK); t.box(x - 3, y - 4, 6, 4, INK);
          t.box(x - 4, y - 27, 8, 11, SILVER); t.box(x - 3, y - 28, 6, 13, SILVER); t.box(x - 2, y - 25, 3, 7, "#9fb0c2"); t.box(x - 1, y - 15, 2, 14, SILVER); t.box(x - 2, y - 3, 4, 2, SILVER);
          if (glint < 2) { t.box(x - 1, y - 26, 9, 1, "#fff"); t.box(x + 3, y - 30, 1, 9, "#fff"); }
        } else t.box(x - 1, y - 2, 2, 5, "#4a1f33");
      } else if (o.kind === "case") {
        t.box(x - 14, y - 24, 28, 32, INK); t.box(x - 13, y - 23, 26, 30, WOOD); t.box(x - 11, y - 20, 22, 20, "#4a1f33");
        const n = Number(f.inn_spoons) || 0;
        for (let i = 0; i < 6; i++) { const X = x - 9 + (i % 3) * 7, Y = y - 18 + (i > 2 ? 10 : 0), c = i < n ? SILVER : "#2f1322"; t.box(X, Y, 3, 3, c); t.box(X + 1, Y + 3, 1, 5, c); }
        t.box(x - 11, y + 2, 22, 2, f.spoon_case ? SHINE : BRASS);
      } else if (o.kind === "sunkey" || o.kind === "moonkey") {
        t.box(x - 9, y - 4, 18, 10, INK); t.box(x - 8, y - 3, 16, 8, o.kind === "sunkey" ? "#b98f45" : "#c9d2e6"); t.box(x - 6, y - 2, 12, 2, o.kind === "sunkey" ? "#e0bd6b" : "#f1f5ff");
        if (!f[o.flag]) { t.disc(x, y - 10, 9, INK); o.kind === "sunkey" ? t.stamp(SUN_ART, x - 7, y - 17, SUN, 2) : t.stamp(MOON_ART, x - 6, y - 17, MOON, 2); }
      } else if (o.kind === "rope") {
        const n = o.deviceId.slice(5), sway = f.rope_step ? 1 : 0;
        t.box(x - 6, y - 26, 12, 9, INK); t.box(x - 5, y - 25, 10, 7, BRASS); t.text(n, x, y - 18, SHINE);
        t.box(x - 1 + sway, y - 16, 3, 18, INK); t.box(x + sway, y - 16, 1, 17, "#d9c08a"); t.box(x - 2 + sway, y + 1, 5, 5, "#b5532b");
        if (f["read_c" + n]) t.text({ 1: "9:10", 3: "12:00", 5: "9:00", 8: "9:30" }[n], x, y + 17, "#fff3c0");
      } else if (o.kind === "innlamp") lamp(t, x, y + 6, !!f[o.deviceId], tick, 1);
      else if (o.kind === "ladder") {
        for (let i = 0; i < 9; i++) { t.box(x - 2, y - 60 + i * 8, 4, 8, INK); t.box(x - 1, y - 60 + i * 8, 2, 7, i % 2 ? "#b99a5e" : "#d9c08a"); }
        t.disc(x, y + 8, 6, INK); t.disc(x, y + 8, 4, "#b99a5e");
      } else if (o.kind === "portrait") figure(t, x, y, o.deviceId);
      else if (o.kind === "wallnote") { t.box(x - 8, y - 16, 16, 11, INK); t.box(x - 7, y - 15, 14, 9, BRASS); for (const [a, w] of [[-13, 10], [-11, 8], [-9, 10]]) t.box(x - 5, y + a, w, 1, INK); }
    }
  };
}
function lamp(t, x, y, lit, tick, big = 0) {
  t.box(x - 4, y - 2, 9, 4, INK); t.box(x - 1, y - 20 - 4 * big, 3, 20 + 4 * big, INK); t.box(x, y - 19 - 4 * big, 1, 18 + 4 * big, BRASS);
  const Y = y - 22 - 4 * big;
  t.box(x - 5, Y - 9, 11, 12, INK); t.box(x - 4, Y - 8, 9, 10, lit ? "#5b3a1c" : "#262a33"); t.box(x - 6, Y - 11, 13, 2, BRASS);
  if (lit) t.flame(x, Y + 1, tick); else t.box(x, Y - 2, 1, 3, "#59606c");
}

// Four drinks for four right turns, standing on the table in the endless corridor.
function tankards(room, placeArt) {
  if (!room.inn.walk) return () => {};
  const canvas = document.createElement("canvas");
  canvas.width = 48; canvas.height = 44;
  const ctx = canvas.getContext("2d"), t = tools(ctx);
  const tables = room.inn.decor.filter(([name]) => name.startsWith("surveyor-desk"));
  const meshes = tables.map(([, x, y]) => placeArt({ id: "walk-tankards", canvas, size: [48, 44] }, x, y + .02));
  let shown = -1;
  return n => {
    if (n === shown) return;
    shown = n; ctx.clearRect(0, 0, 48, 44);
    for (let i = 0; i < Math.min(n, 4); i++) { const x = 7 + i * 9; t.box(x, 9, 8, 10, INK); t.box(x + 1, 11, 5, 7, "#c9882f"); t.box(x + 1, 9, 5, 3, "#fff3d0"); t.box(x + 6, 12, 2, 4, "#a9b4bd"); }
    for (const m of meshes) m.material.map.needsUpdate = true;
  };
}

// Night, darkness and rooms nobody has walked into yet: one soft-edged sheet over everything.
export function createInnSprites(room, kitProps, placeArt, sheet) {
  const { inn, plan } = room, S = 8, W = 44, H = 28;
  for (const [name, x, y] of inn.decor) if (kitProps[name]) placeArt(kitProps[name], x, y);
  const drinks = tankards(room, placeArt);
  // Guests who will not be getting up until the bell says so.
  const zzz = document.createElement("canvas"); zzz.width = 16; zzz.height = 14;
  { const t = tools(zzz.getContext("2d")), z = ["####", "..#.", ".#..", "####"]; for (const [x, y] of [[2, 8], [8, 2]]) { t.box(x - 1, y - 1, 6, 6, INK); t.stamp(z, x, y, "#dfe8ff"); } }
  const sleepers = room.enemies.filter(e => e.requires).map(e => ({ ...e, mesh: placeArt({ id: "inn-zzz", canvas: zzz, size: [16, 14] }, e.x, e.y) }));
  const canvas = document.createElement("canvas"); canvas.width = W * S; canvas.height = H * S;
  const ctx = canvas.getContext("2d"), layer = sheet(canvas, W, H);
  const fog = document.createElement("canvas"); fog.width = plan.rows[0].length * S; fog.height = plan.rows.length * S;
  const fogCtx = fog.getContext("2d");
  let known = "", night = null, last = -1;
  function chart(f) {
    const key = [...plan.chambers, ...plan.passages].map(a => +!!f[a.visit]).join("");
    if (key === known) return;
    known = key;
    fogCtx.fillStyle = FOG; fogCtx.fillRect(0, 0, fog.width, fog.height);
    const open = new Set(plan.chambers.filter(c => f[c.visit]).map(c => c.id)), roads = [];
    for (const p of plan.passages) {
      if (f[p.visit]) { open.add(p.a); open.add(p.b); }
    }
    for (const p of plan.passages) if (open.has(p.a) || open.has(p.b)) roads.push(...p.parts);
    const rects = [...plan.chambers.filter(c => open.has(c.id)).map(c => c.rect), ...roads];
    for (const [l, t, r, b] of rects) fogCtx.clearRect((l - 1) * S, (t - 2) * S, (r - l + 2) * S, (b - t + 3) * S);
  }
  return (snap, frameDt) => {
    const s = snap.inn, f = snap.mechanisms, p = snap.player;
    if (!s) return;
    drinks(s.walk);
    for (const z of sleepers) {
      const e = snap.enemies.find(o => o.id === z.id);
      z.mesh.visible = !!e && e.hp > 0 && !f[z.requires];
      if (z.mesh.visible) z.mesh.position.set(e.x + .95, 2.7 + Math.sin(snap.tick / 24 + e.x) * .12, e.y + .05);
    }
    const goal = plan.repeat || inn.dark ? 0 : s.night ? 1 : 0;
    night = night === null ? goal : night + Math.sign(goal - night) * Math.min(Math.abs(goal - night), frameDt * 2.2);
    const frame = Math.floor(snap.tick / 2);
    if (frame === last && night === goal) return;
    last = frame; chart(f);
    const cx = Math.round(p.x), cy = Math.round(p.y), L = cx - W / 2, T = cy - H / 2;
    layer.position.set(cx, .05, cy);
    ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, canvas.width, canvas.height);
    const depth = inn.dark ? .8 : .4 * night;
    if (depth > 0) {
      ctx.fillStyle = inn.dark ? `rgba(7,6,16,${depth})` : `rgba(22,26,84,${depth})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "destination-out";
      const glow = (x, y, r, k) => {
        if (Math.abs(x - cx) > W / 2 + r || Math.abs(y - cy) > H / 2 + r) return;
        for (const [part, a] of [[1, .3], [.8, .4], [.6, .55], [.4, .7]]) { ctx.fillStyle = `rgba(0,0,0,${a * k})`; ctx.beginPath(); ctx.arc((x - L) * S, (y - T) * S, r * part * S, 0, 7); ctx.fill(); }
      };
      const flick = Math.sin(snap.tick / 9) * .12;
      glow(p.x, p.y - .5, (inn.dark ? 5.6 : 3) + flick, inn.dark ? 1 : .6);
      for (const [x, y] of room.lights) glow(x, y, (inn.dark ? 5 : 4.4) + flick, .9);
      for (const o of plan.fixtures) if (o.kind === "innlamp") f[o.deviceId] ? glow(o.x, o.y - 1, 11 + flick, 1) : glow(o.x, o.y - 1, 1.6, .5);
      else if (["rest", "drop", "spoon", "chest", "moonkey", "sunkey"].includes(o.kind) && (!o.revealWhen || f[o.revealWhen])) glow(o.x, o.y - .5, 1.8, .6);
      for (const e of snap.enemies) if (e.hp > 0) glow(e.x, e.y - .7, 1.7, .6);
      for (const h of snap.hazards) glow(h.x, h.y, h.r + 1, .9);
      for (const q of snap.projectiles) glow(q.x, q.y, 1.6, .8);
      ctx.globalCompositeOperation = "source-over";
    }
    if (!plan.repeat) ctx.drawImage(fog, L * S, T * S, W * S, H * S, 0, 0, W * S, H * S);
    layer.material.map.needsUpdate = true;
  };
}
