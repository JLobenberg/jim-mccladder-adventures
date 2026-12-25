// Draws the Temporary House: walls on castors, the old road under them, notices and
// who scratched what beneath, supper bells, the statement press, and the Night Porter's
// tells. src/sim/house.js and src/sim/porter.js decide everything. Nothing here changes it.
import { buildSpriteSheetMesh, buildShadow } from "./meshes.js";
import { spriteWorldHeight } from "./camera.js";
import { sortOrder } from "./layers.js";
import { cellHash } from "./terrain.js";

const INK = "#1b191e", BRASS = "#d78a38", SHINE = "#ffe09a", WOOD = "#734228", PLANK = "#a9683a", LIGHT = "#c58447", PAPER = "#efe4c6", RED = "#e8513a", LIVE = "#71ffe1";
export const HOUSE_KINDS = new Set(["paper", "ledger", "scratch", "forged", "patch", "hole", "bag", "badges", "bellpull", "cutcord", "serve", "stamp", "stew", "hatch", "form", "carving", "drum", "press",
  "drawer", "goodsstair", "ticket", "pegs", "frontdoor", "sack", "labels", "drawing", "arch", "seals", "rope", "handbell"]);
const SIZES = { "cottage-bed-teal": [32, 48], "cottage-kitchen-dresser": [48, 48], "cottage-recipe-table": [48, 32], "cottage-sacks-basket": [32, 24], "cottage-wooden-chair": [16, 24],
  "home-bookcase": [32, 48], "home-knot-rug": [48, 32], "home-side-table": [32, 24], "home-theatrical-chair": [32, 40], "home-velvet-footstool": [16, 16], "shop-tool-rack": [32, 24], "shop-workbench": [64, 32] };

const picture = url => { const img = new Image(); img.src = url; return img; };
let art = null;
const images = () => art ??= Object.fromEntries(["cottage-wooden-chair", "home-knot-rug"].map(n => [n, picture("./assets/cottages/" + n + ".png")]));

function tools(ctx) {
  const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const text = (s, x, y, c = SHINE, back = INK, size = 9) => { ctx.font = `bold ${size}px monospace`; ctx.textAlign = "center"; const w = Math.ceil(s.length * size * .62) + 4; if (back) box(x - w / 2, y - size + 1, w, size + 2, back); ctx.fillStyle = c; ctx.fillText(s, Math.round(x), Math.round(y)); };
  const disc = (x, y, r, c) => { ctx.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r * .6)); ctx.fillRect(Math.round(x) - w, Math.round(y) + j, 2 * w + 1, 1); } };
  const line = (x, y, X, Y, c, w = 1) => { const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1); for (let i = 0; i <= n; i++) box(x + (X - x) * i / n - w / 2, y + (Y - y) * i / n - w / 2, w, w, c); };
  return { box, text, disc, line };
}

// The straight road the house was built on: older flags than the rest, and two ruts.
export function paintOldRoad(ctx, plan, kit) {
  const { box } = tools(ctx);
  for (const [l, t, r, b] of plan.house.ruts) for (let y = t; y < b; y++) for (let x = l; x < r; x++) {
    if (plan.rows[y]?.[x] !== ".") continue;
    const X = x * 16, Y = y * 16, seed = cellHash(x, y);
    box(X, Y, 16, 16, ["#6d6a63", "#747068", "#67655f"][seed % 3]);
    // Long setts, laid along the road and worn round at the corners.
    for (const [dx, dy, w, h] of [[0, 0, 8, 10], [8, 0, 8, 6], [0, 10, 8, 6], [8, 6, 8, 10]]) {
      box(X + dx, Y + dy, w, 1, "#8b877b"); box(X + dx, Y + dy, 1, h, "#837f74"); box(X + dx + w - 1, Y + dy, 1, h, "#4a4844"); box(X + dx, Y + dy + h - 1, w, 1, "#4a4844");
    }
    if (seed % 7 === 0) box(X + seed % 11, Y + seed % 13, 3, 2, "#5a6b46");
    if (x === l || x === r - 1) for (let j = 0; j < 16; j++) { const at = (x === l ? 9 : 5) + (cellHash(3, Y + j) % 3 ? 0 : 1); box(X + at - 2, Y + j, 1, 1, "#5a574f"); box(X + at - 1, Y + j, 3, 1, "#3f3c38"); box(X + at + 2, Y + j, 1, 1, "#8b877b"); }
    if (plan.rows[y - 1]?.[x] === "#") box(X, Y, 16, 16, "#0000004f");
  }
  if (plan.house.rails) {
    const [x, t, b] = plan.house.rails;
    for (let y = t; y < b; y++) if (plan.rows[y][x] === ".") kit.draw(ctx, "freight-rail-ns", x * 16 - 8, y * 16);
  }
}

// Where a wall has been and where it goes: two scored lines and an arc of dust.
function scrapes(t, wall, near, found) {
  const { x, y, w, h, dx, dy } = wall;
  if (!near(x, y)) return;
  const across = w > h, len = (across ? w : h) + Math.abs(dx || dy), X = (Math.min(x, x + dx) - w / 2) * 16, Y = (Math.min(y, y + dy) - h / 2) * 16;
  if (!wall.secret || found) for (const off of [4, 11]) for (let i = 0; i < len * 16; i++) {
    if (cellHash(i, off) % 9 === 0) continue;
    if (across) { t.box(X + i, Y + off, 1, 1, "#9a8f7c"); t.box(X + i, Y + off + 1, 1, 1, "#2e2b2c"); } else { t.box(X + off, Y + i, 1, 1, "#9a8f7c"); t.box(X + off + 1, Y + i, 1, 1, "#2e2b2c"); }
  }
  if (!wall.secret) return;
  // A secret one has only marked the floor in front of itself, a little.
  for (let i = 0; i < 26; i++) { const k = i / 25, cx = across ? X + 6 + k * (w * 16 - 12) : (dx || dy) && X + (wall.face ?? -1) * (5 + Math.sin(k * 3.1) * 5), cy = across ? Y + 19 + Math.sin(k * 3.1) * 5 : Y + h * 4 + k * h * 14; t.box(cx, cy, 2, 1, i % 3 ? "#b5a88f" : "#7d7466"); }
}

// A small drawn envelope. The stamp tells you who wrote it.
function envelope(t, x, y, honest) {
  t.box(x - 9, y - 6, 18, 12, INK); t.box(x - 8, y - 5, 16, 10, PAPER);
  t.line(x - 7, y - 4, x, y + 1, "#a99a78"); t.line(x + 7, y - 4, x, y + 1, "#a99a78");
  const s = honest ? x + 3 : x - 8;
  t.box(s, y - 5, 5, 5, "#8f2f36"); t.box(s + 1, y - 4, 3, 3, "#e07a6a"); t.box(s + 2, y - 4, 1, 2, "#fff0d0");
}

function bellboard(t, x, y, label, up, cut) {
  t.box(x - 10, y - 32, 20, 26, INK); t.box(x - 9, y - 31, 18, 24, WOOD); t.box(x - 9, y - 31, 18, 2, LIGHT);
  t.disc(x, y - 20, 6, INK); t.disc(x, y - 20, 5, cut ? "#57504a" : BRASS); if (!cut) t.box(x - 2, y - 24, 3, 2, SHINE);
  if (cut) { t.line(x - 4, y - 24, x + 4, y - 16, INK, 2); t.box(x - 1, y - 14, 2, 5, "#b99a5e"); t.box(x + 1, y - 10, 2, 1, "#b99a5e"); return; }
  t.box(x - 1, y - 13, 2, 20, "#d9c08a"); t.box(x - 2, y + 6, 4, 4, "#b5532b");
  if (up) { t.box(x + 5, y - 40, 2, 14, INK); t.box(x + 7, y - 40, 9, 7, INK); t.box(x + 7, y - 39, 8, 5, "#58b368"); }
  t.text(label, x, y - 33, up ? "#c8ffcf" : SHINE);
}

export function createHouseFloor(room) {
  const { house, plan, porter } = room, pics = images();
  const stampName = { tr_st_kitchen: "KITCHEN", tr_st_goods: "GOODS" };
  return (ctx, snap, draw, near) => {
    const f = snap.mechanisms, t = tools(ctx), tick = snap.tick, h = snap.house;
    for (const wall of house.walls) scrapes(t, wall, near, f[wall.id + "_free"]);
    if (porter) lodgeFloor(ctx, t, room, snap, near);
    for (const { name, x, y } of house.art) if (name === "home-knot-rug" && near(x, y) && pics[name].naturalWidth) ctx.drawImage(pics[name], x * 16 - 24, y * 16 - 16);
    for (const o of plan.fixtures) {
      if (!HOUSE_KINDS.has(o.kind) || !near(o.x, o.y) || (o.revealWhen && !f[o.revealWhen]) || (o.hideWhen && f[o.hideWhen])) continue;
      if (o.kind !== "patch" && plan.chambers.some(c => c.secret && !f[c.visit] && o.x > c.rect[0] && o.x < c.rect[2] && o.y > c.rect[1] && o.y < c.rect[3])) continue;
      const x = o.x * 16, y = o.y * 16, k = o.kind, on = o.flag && f[o.flag], read = f["read_" + o.deviceId];
      if (k === "paper") { t.box(x - 7, y - 15, 14, 17, INK); t.box(x - 6, y - 14, 12, 15, PAPER); for (const [j, w] of [[-12, 8], [-9, 9], [-6, 6], [-3, 8]]) t.box(x - 5, y + j, w, 1, "#8a7a5c"); t.box(x - 1, y - 15, 2, 2, RED); }
      else if (k === "scratch" || k === "forged") {
        t.box(x - 12, y - 26, 24, 12, INK); t.box(x - 11, y - 25, 22, 10, BRASS); t.box(x - 10, y - 24, 20, 8, k === "forged" ? "#6a5b4a" : "#33413f");
        for (const [j, w] of [[-22, 14], [-20, 11], [-18, 15]]) t.box(x - 8, y + j, w, 1, k === "forged" ? "#cfc09c" : "#d9d2b8");
        envelope(t, x, y - 4, k === "scratch");
        if (!read && Math.floor(tick / 24) % 3 === 0) t.box(x + 10, y - 13, 2, 2, "#fff");
      } else if (k === "patch") { t.box(x - 12, y - 14, 24, 13, "#6d6772"); t.box(x - 11, y - 13, 22, 11, "#817b86"); if (f.tr_note) envelope(t, x, y - 7, true); else if (f.tr_porter) t.box(x + 6, y - 12, 2, 6, "#c9ccd2"); }
      else if (k === "carving") { t.box(x - 13, y - 15, 26, 15, "#26242b"); t.box(x - 12, y - 14, 24, 13, "#6f6a70"); for (const [j, a, w] of [[-12, -9, 18], [-9, -7, 14], [-6, -9, 17], [-3, -5, 10]]) t.box(x + a, y + j, w, 1, "#2f2b33"); }
      else if (k === "drawing") { t.box(x - 13, y - 14, 26, 18, INK); t.box(x - 12, y - 13, 24, 16, "#35537c"); t.line(x - 9, y - 9, x + 9, y - 9, "#cfe0ff"); t.line(x - 9, y, x + 9, y, "#cfe0ff"); t.line(x - 9, y - 5, x + 9, y - 5, "#ffd36a", 2); for (const d of [-4, 1, 6]) t.line(x + d, y - 9, x + d, y, "#8fb0e0"); }
      else if (k === "ledger") { t.box(x - 12, y - 5, 24, 11, INK); t.box(x - 11, y - 4, 22, 9, WOOD); t.box(x - 10, y - 13, 20, 11, INK); t.box(x - 9, y - 12, 9, 9, PAPER); t.box(x + 1, y - 12, 8, 9, "#e2d5b2"); for (const j of [-10, -8, -6]) { t.box(x - 8, y + j, 6, 1, "#8a7a5c"); t.box(x + 2, y + j, 6, 1, "#8a7a5c"); } }
      else if (k === "hole") { t.disc(x, y - 2, 11, "#5d5661"); t.disc(x, y - 2, 9, INK); t.disc(x, y, 7, "#07080d"); for (const [a, b] of [[-13, 5], [9, 7], [12, -7], [-10, -10]]) t.box(x + a, y + b, 4, 3, "#8a848e"); }
      else if (k === "bag") { t.box(x - 11, y - 12, 22, 17, INK); t.box(x - 10, y - 11, 20, 15, "#7a4a2c"); t.box(x - 10, y - 11, 20, 6, "#955f38"); t.box(x - 2, y - 7, 4, 5, BRASS); if (!f.tr_letter) { t.box(x - 7, y - 16, 6, 6, INK); t.box(x - 6, y - 15, 4, 5, PAPER); t.box(x + 1, y - 17, 7, 6, INK); t.box(x + 2, y - 16, 5, 5, "#fff6dc"); } }
      else if (k === "badges") { for (const [a, b, s] of [[-7, 0, "5"], [6, 3, "8"]]) { t.disc(x + a, y + b, 5, INK); t.disc(x + a, y + b, 4, BRASS); t.text(s, x + a, y + b + 3, INK, null, 7); } }
      else if (k === "bellpull") bellboard(t, x, y, o.deviceId.slice(5), f["ring_" + o.deviceId.slice(5)]);
      else if (k === "cutcord") bellboard(t, x, y, "", false, true);
      else if (k === "serve") { t.box(x - 12, y - 30, 24, 34, INK); t.box(x - 11, y - 29, 22, 32, WOOD); t.box(x - 9, y - 25, 18, 14, f.tr_supper ? "#e0a24a" : "#0c0b10"); t.box(x - 9, y - 9, 18, 3, LIGHT); t.box(x + 6, y - 4, 3, 8, on ? LIVE : BRASS); t.text("SEND", x, y - 32); }
      else if (k === "stamp") { t.box(x - 10, y - 2, 20, 9, INK); t.box(x - 9, y - 1, 18, 7, WOOD); if (!on) { t.box(x - 5, y - 9, 10, 8, INK); t.box(x - 4, y - 8, 8, 6, "#8f2f36"); t.box(x - 2, y - 17, 4, 9, INK); t.box(x - 1, y - 16, 2, 8, LIGHT); t.disc(x, y - 18, 3, INK); t.disc(x, y - 18, 2, BRASS); if (Math.floor(tick / 16) % 4 === 0) t.box(x + 5, y - 20, 2, 2, "#fff"); } t.text(stampName[o.deviceId] || "", x, y + 16); }
      else if (k === "stew") { t.box(x - 9, y - 1, 18, 8, INK); t.box(x - 8, y, 16, 6, WOOD); t.disc(x, y - 4, 7, INK); t.disc(x, y - 5, 6, PAPER); t.disc(x, y - 5, 4, "#a9612e"); const s = Math.floor(tick / 14) % 3; t.box(x - 2 + s, y - 15 - s, 1, 4, "#d9d2c0"); t.box(x + 2 - s, y - 14 - s, 1, 4, "#d9d2c0"); }
      else if (k === "hatch") { t.box(x - 15, y - 33, 30, 38, INK); t.box(x - 14, y - 32, 28, 36, WOOD); t.box(x - 11, y - 28, 22, 26, "#0c0b10"); t.box(x - 9, y - 6, 18, 3, PLANK); for (const d of [-7, 6]) t.box(x + d, y - 28, 1, 23, "#b99a5e"); const bob = Math.floor(tick / 14) % 3, up = o.deviceId === "ride_up"; for (let i = 0; i < 4; i++) t.box(x - i, y - 20 + (up ? i : -i) + (up ? -bob : bob), 2 * i + 1, 1, SHINE); }
      else if (k === "form") {
        t.box(x - 14, y - 26, 28, 28, INK); t.box(x - 13, y - 25, 26, 26, WOOD); t.box(x - 10, y - 23, 20, 22, PAPER); t.text("3", x + 6, y - 14, "#8a7a5c", null, 9);
        ["tr_st_kitchen", "tr_st_goods", "tr_st_records"].forEach((id, i) => { const got = f[id]; t.box(x - 9, y - 21 + i * 6, 5, 5, got ? "#8f2f36" : "#cfc09c"); if (got) t.box(x - 8, y - 20 + i * 6, 3, 3, "#e07a6a"); t.box(x - 2, y - 19 + i * 6, 6, 1, "#8a7a5c"); });
        if (on) t.line(x - 8, y - 4, x + 6, y - 6, "#27395f", 2);
      } else if (k === "drum") {
        const n = Number(o.deviceId.slice(-1)), word = house.press.drums[n][Number(f["drum_" + n]) || 0], turn = (Number(f["drum_" + n]) || 0) % 2;
        t.box(x - 18, y - 24, 36, 30, INK); t.box(x - 17, y - 23, 34, 28, "#4a4650"); for (let i = 0; i < 5; i++) t.box(x - 15 + i * 7 + turn * 3, y - 21, 1, 24, "#6d6875");
        t.box(x - 16, y - 14, 32, 12, INK); t.box(x - 15, y - 13, 30, 10, PAPER); t.box(x - 22, y - 12, 4, 8, BRASS);
        // Long statements take two lines, like most of them.
        const parts = word.length > 9 ? word.split(" ").reduce((a, w) => { if (a.length && (a.at(-1) + " " + w).length <= 11) a[a.length - 1] += " " + w; else a.push(w); return a; }, []) : [word];
        parts.forEach((p, i) => t.text(p, x, y - 34 - (parts.length - 1 - i) * 10, "#fff6d8"));
        t.text(["SAW", "WITH", "WHERE"][n], x, y - 5, "#5a4a36", null, 8);
      } else if (k === "press") { t.box(x - 9, y - 22, 18, 28, INK); t.box(x - 8, y - 21, 16, 26, "#4a4650"); t.box(x - 2, y - 32, 4, 14, INK); t.box(x - 1, y - 31, 2, 12, LIGHT); t.disc(x, y - 33, 4, INK); t.disc(x, y - 33, 3, RED); t.text("FILE", x, y - 5, SHINE, null, 8); }
      else if (k === "drawer") { const lit = f[o.lit]; t.box(x - 19, y - 32, 38, 36, INK); t.box(x - 18, y - 31, 36, 34, "#51606a"); for (const [j, mine] of [[-29, 0], [-18, 1], [-7, 0]]) { t.box(x - 16, y + j, 32, 9, "#3b474f"); t.box(x - 15, y + j, 30, 1, "#7f909b"); t.box(x - 3, y + j + 4, 6, 2, mine && lit ? LIVE : BRASS); } if (lit) { t.box(x - 17, y - 18, 34, 12, INK); t.box(x - 16, y - 16, 32, 10, "#6f828e"); if (!read) t.box(x - 12, y - 17, 24, 4, PAPER); } t.text(o.label, x, y - 34, lit ? "#c8fff4" : SHINE); }
      else if (k === "goodsstair") { draw(o.deviceId === "climb_down" ? "stone-stair-down" : "stone-stair-up", x - 16, y - 24); t.text(o.deviceId === "climb_down" ? "Down" : "Up", x, y - 26); }
      else if (k === "ticket") { t.box(x - 8, y - 24, 16, 28, INK); t.box(x - 7, y - 23, 14, 26, "#8f2f36"); t.box(x - 5, y - 20, 10, 8, INK); t.text(f.tr_queue ? "YOU" : "4", x, y - 13, "#ffb36a", null, 7); t.box(x - 3, y - 6, 6, 3, INK); t.box(x - 2, y - 5, 4, 7, PAPER); }
      else if (k === "pegs") for (const [i, c] of [[0, "#5b4a3a"], [1, "#3f5a4a"], [2, "#6a3a4a"], [3, "#4a4f6a"]]) { const X = x - 22 + i * 13; t.box(X, y - 24, 11, 3, WOOD); t.box(X + 1, y - 20, 9, 20, INK); t.box(X + 2, y - 19, 7, 18, c); t.box(X + 3, y - 25, 5, 4, i % 2 ? "#8a7a5c" : c); }
      else if (k === "frontdoor") {
        t.box(x - 27, y - 46, 54, 54, INK); t.box(x - 25, y - 44, 50, 52, "#7a746b"); t.box(x - 20, y - 40, 40, 48, INK);
        if (f.tr_road) { t.box(x - 18, y - 38, 36, 46, "#fff3c8"); t.box(x - 18, y - 14, 36, 22, "#cfe39a"); t.box(x - 5, y - 14, 10, 22, "#dcc48f"); t.box(x - 18, y - 26, 12, 12, "#9fc77a"); t.box(x + 7, y - 24, 11, 10, "#8dba72"); }
        else { t.box(x - 18, y - 38, 36, 46, "#2f5a45"); for (const d of [-16, 2]) { t.box(x + d, y - 34, 14, 16, "#24473a"); t.box(x + d, y - 12, 14, 16, "#24473a"); } t.box(x + 11, y - 16, 3, 3, SHINE); }
      } else if (k === "sack") { const hung = f["sack_" + o.label]; t.box(x - 1, y - 30, 3, 20, INK); t.box(x, y - 30, 1, 20, "#b99a5e"); if (hung) { t.disc(x, y - 6, 8, INK); t.disc(x, y - 6, 7, "#b99a68"); t.box(x - 3, y - 15, 6, 3, "#8a6d42"); } else { t.disc(x + 9, y + 2, 7, INK); t.disc(x + 9, y + 2, 6, "#8f7750"); t.box(x + 6, y - 6, 6, 3, "#6f5a38"); t.box(x - 2, y - 12, 5, 3, BRASS); } t.text(o.label, hung ? x : x + 9, hung ? y - 2 : y + 5, INK, null, 9); }
      else if (k === "labels") { t.box(x - 12, y - 18, 24, 22, INK); t.box(x - 11, y - 17, 22, 20, WOOD); for (const [i, c] of [[0, "#d06a5a"], [1, "#e6c56a"], [2, "#9fc0d8"]]) { t.box(x - 9 + i * 7, y - 14, 5, 9, INK); t.box(x - 8 + i * 7, y - 13, 3, 7, c); } const n = Number(f.tr_label) || 0; t.text(["NO LABEL", "PASSENGER", "BARREL 20", "PAPER 9"][n], x, y + 15); }
      else if (k === "arch") { t.box(x - 38, y - 48, 76, 52, INK); t.box(x - 36, y - 46, 72, 50, "#6b6660"); t.box(x - 30, y - 40, 60, 44, INK); for (let i = 0; i < 6; i++) { t.box(x - 28 + i * 10, y - 38, 8, 42, i % 2 ? "#5a3a26" : "#66432c"); t.box(x - 28 + i * 10, y - 38, 1, 42, "#80573a"); } for (const j of [-28, -8]) t.box(x - 29, y + j, 58, 4, "#8f98a0"); for (let i = 0; i < 5; i++) if ((tick / 12 + i * 5 | 0) % 9 < 5) t.box(x - 22 + i * 10, y + 4, 5, 1, "#ffcf7a"); }
      else if (k === "seals") { draw("barrel-large-intact", x - 4, y + 4); t.box(x + 8, y - 8, 14, 13, INK); t.box(x + 9, y - 7, 12, 11, "#6d7680"); for (const [a, b] of [[10, -9], [14, -10], [17, -8], [12, -6], [16, -6]]) { t.box(x + a, y + b, 3, 3, INK); t.box(x + a, y + b, 2, 2, "#c3ccd4"); } }
      else if (k === "rope") { t.disc(x, y - 2, 9, INK); t.disc(x, y - 2, 8, "#b99a5e"); t.disc(x, y - 2, 5, INK); t.disc(x, y - 2, 4, "#8f7446"); t.box(x + 7, y - 6, 9, 2, "#d9c08a"); }
      else if (k === "handbell") { t.box(x - 7, y - 6, 14, 9, INK); t.box(x - 6, y - 5, 12, 7, BRASS); t.box(x - 4, y - 8, 8, 4, BRASS); t.box(x - 1, y - 13, 2, 6, SHINE); }
    }
    const { scale } = house;
    if (scale && near(...scale.at)) {
      const [x, y] = scale.at.map(v => v * 16), done = f[scale.flag];
      t.box(x - 27, y - 27, 54, 54, INK); t.box(x - 25, y - 25, 50, 50, BRASS); t.box(x - 23, y - 23, 46, 46, h?.onPlate ? "#4d5a55" : "#3c3d42");
      for (let i = -20; i <= 20; i += 8) t.box(x - 22, y + i, 44, 1, "#2a2a2f");
      t.box(x - 30, y - 47, 60, 15, INK); t.box(x - 28, y - 45, 56, 11, "#26332f");
      t.text(done ? "PASS" : (h?.load || 0) + " STONE", x, y - 36, done ? "#9dffb0" : "#ffcf7a", null, 9);
    }
  };
}

// The Lodge: two rails, whatever is about to come down them, and where he means to be.
function lodgeFloor(ctx, t, room, snap, near) {
  const { porter } = room, b = snap.porter, [l, top, r, bottom] = porter.arena, tick = snap.tick;
  if (!near((l + r) / 2, (top + bottom) / 2)) return;
  porter.slabs.forEach(([, y], i) => {
    const s = b?.slabs[i], hot = s?.mark > 0, Y = y * 16;
    for (const off of [-20, 18]) { t.box((l + .5) * 16, Y + off, (r - l - 1) * 16, 4, INK); t.box((l + .5) * 16, Y + off + 1, (r - l - 1) * 16, 2, hot && Math.floor(tick / 5) % 2 ? RED : "#7e7268"); }
    if (!s || (!hot && !s.v)) return;
    const dir = s.v ? Math.sign(s.v) : s.dir, color = s.by === "jack" ? "#ffc64a" : RED;
    for (let n = 0; n < 9; n++) { const X = s.x * 16 + dir * (18 + n * 16 + (tick * 1.5) % 16); if (X < (l + .6) * 16 || X > (r - .6) * 16) continue; for (let j = 0; j < 7; j++) for (const g of [-1, 1]) t.box(X - dir * j, Y + g * j, 3, 2, color); }
  });
  if (!b?.awake) return;
  const lane = (length, width, color) => { ctx.save(); ctx.translate(b.x * 16, b.y * 16); ctx.rotate(Math.atan2(b.dir.y, b.dir.x)); for (const g of [-1, 1]) { ctx.fillStyle = INK; ctx.fillRect(12, g * width - 2, length, 4); ctx.fillStyle = b.locked && Math.floor(tick / 3) % 2 ? "#fff6d8" : color; ctx.fillRect(12, g * width - 1, length, 2); } for (let x = 20 + tick % 20; x < length; x += 20) { ctx.fillStyle = color; ctx.fillRect(x, -width * .5, 3, width); } ctx.restore(); };
  if (b.part === "windup" && b.move === "charge") lane(190, 13, RED);
  if (b.part === "windup" && b.move === "keys") lane(110, 5, "#ffc64a");
  if (b.part === "windup" && b.move === "bash") { const X = (b.x + b.dir.x * 1.2) * 16, Y = (b.y + b.dir.y * 1.2) * 16; for (const [w, c] of [[6, INK], [3, RED]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(X, Y, 19, 0, 7); ctx.stroke(); } ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, Math.max(1, 19 * b.progress), 0, 7); ctx.stroke(); }
}

// ---- Standing things ---------------------------------------------------------------
function wallArt(w, h, { sign, stone } = {}) {
  const c = document.createElement("canvas"), along = w > h, W = c.width = w * 16, FACE = 40, H = c.height = along ? FACE + 4 : h * 16 + 28, t = tools(c.getContext("2d"));
  const top = stone ? "#77727f" : LIGHT, face = (X, Y, fw, fh) => {
    t.box(X, Y, fw, fh, INK);
    if (stone) { t.box(X + 1, Y + 1, fw - 2, fh - 2, "#4f4c58"); for (let j = 0, k = 0; j < fh - 4; j += 8, k++) for (let i = k % 2 ? -7 : 0; i < fw; i += 14) { const a = Math.max(X + 1, X + i + 1), b = Math.min(X + fw - 1, X + i + 13); if (b > a) { t.box(a, Y + 2 + j, b - a, 6, ["#6b6774", "#625e6b", "#726d7a"][cellHash(i + 9, j) % 3]); t.box(a, Y + 2 + j, b - a, 1, "#8a8593"); } } return; }
    t.box(X + 1, Y + 1, fw - 2, 3, LIGHT); t.box(X + 1, Y + 4, fw - 2, fh - 5, "#4d6a5a");
    for (let i = 3; i < fw - 2; i += 6) t.box(X + i, Y + 4, 2, fh - 18, "#5d7d6a");
    for (let i = 8; i < fw - 6; i += 12) for (let j = 8; j < fh - 18; j += 9) t.box(X + i + (j % 2) * 3, Y + j, 2, 2, "#d9c08a");
    t.box(X + 1, Y + fh - 15, fw - 2, 2, LIGHT); t.box(X + 1, Y + fh - 13, fw - 2, 12, WOOD); for (let i = 5; i < fw - 6; i += 12) { t.box(X + i, Y + fh - 11, 8, 8, "#5a3220"); t.box(X + i, Y + fh - 11, 8, 1, PLANK); }
  };
  const castor = (X, Y) => { t.box(X - 3, Y - 3, 6, 5, INK); t.box(X - 1, Y - 2, 3, 2, "#c9ccd2"); };
  if (along) {
    face(0, 0, W, FACE); for (let X = 5; X < W; X += Math.max(12, (W - 10) / 3)) castor(X, H - 2);
    if (!stone) { t.box(W - 13, 18, 6, 3, INK); t.box(W - 12, 18, 4, 2, SHINE); }
    if (sign) { t.box(W / 2 - 15, 9, 30, 13, INK); t.box(W / 2 - 14, 10, 28, 11, "#8f2f36"); t.box(W / 2 - 14, 14, 28, 3, "#fff0d0"); }
  } else {
    t.box(0, 0, 16, h * 16, INK); t.box(1, 1, 14, h * 16 - 1, top); t.box(3, 2, 10, h * 16 - 3, stone ? "#5f5b69" : WOOD); for (let j = 8; j < h * 16; j += 16) t.box(3, j, 10, 1, stone ? "#8a8593" : PLANK);
    face(0, h * 16 - 2, 16, 26); castor(4, H - 2); castor(12, H - 2);
  }
  return { canvas: c, size: [W, H] };
}
function cloakArt(name) {
  const c = document.createElement("canvas"); c.width = 26; c.height = 38;
  const t = tools(c.getContext("2d"));
  t.box(4, 0, 18, 4, INK); t.box(5, 1, 16, 2, LIGHT); t.box(12, 3, 2, 5, SHINE);
  if (name === "hook") return { canvas: c, size: [26, 38] };
  for (let j = 0; j < 30; j++) { const w = Math.round(6 + Math.min(j, 10) * .55 + j * .14 + (j > 26 ? (j % 2) : 0)); t.box(13 - w, 7 + j, w * 2, 1, INK); if (w > 2) t.box(14 - w, 7 + j, w * 2 - 2, 1, j < 11 ? "#33505f" : "#27404e"); }
  t.disc(13, 14, 4, INK); for (const X of [8, 13, 18]) t.box(X, 21, 1, 14, "#1d313c"); t.box(12, 19, 3, 2, BRASS); // an empty hood
  return { canvas: c, size: [26, 38] };
}
const SHEETS = { hen: ["./assets/sprites/chicken.png", 24, 32, 5, 4], dermot: ["./assets/kilderkin/villager-miller.png", 24, 32, 5, 4], porter: ["./assets/temporary-house/porter-rest.png", 32, 40, 1, 1] };

export function createHouseSprites(room, { scene, placeArt, sheet, props }) {
  const { house, porter } = room, live = [];
  // Walls. A secret one is drawn as plain masonry by the floor until somebody has leaned on it.
  const walls = house.walls.map(spec => {
    const def = { id: `house-wall-${spec.w}-${spec.h}-${+!!spec.sign}-${+!!spec.secret}`, ...wallArt(spec.w, spec.h, { sign: spec.sign, stone: spec.secret }) };
    return { spec, mesh: placeArt(def, spec.x, spec.y + spec.h / 2) };
  });
  const slabs = (porter?.slabs || []).map(([x, y]) => ({ mesh: placeArt({ id: "house-slab", ...wallArt(1, 3) }, x, y + 1.5) }));
  for (const o of house.art) {
    if (o.name === "home-knot-rug") continue;
    const def = props[o.name] || (SIZES[o.name] && { id: "cottage/" + o.name, url: "./assets/cottages/" + o.name + ".png", size: SIZES[o.name] });
    if (!def) throw new Error("no art called " + o.name);
    const mesh = placeArt(def, o.x, o.y);
    if (o.when) live.push(f => { mesh.visible = Object.entries(o.when).every(([k, v]) => !!f[k] === v); });
  }
  const { x: ox, y: oy } = house.outside || {};
  if (house.outside) placeArt(props["irish-cottage"], ox, oy);
  for (const c of house.cast) {
    if (c.sheet === "none") continue;
    if (c.sheet === "cloak" || c.sheet === "hook") { placeArt({ id: "house-" + c.sheet, ...cloakArt(c.sheet) }, c.x, c.y); continue; }
    if (c.sheet === "chair") { // the one that faces the door is seen from behind
      placeArt({ id: "house-chair-door", canvas: turnedChair(), size: [16, 24] }, c.x, c.y); continue;
    }
    const [file, w, h, cols, rows] = SHEETS[c.sheet], spr = buildSpriteSheetMesh(file, w, h, cols, rows), shadow = buildShadow();
    spr.setFrame(0, 0); spr.mesh.position.set(c.x, spriteWorldHeight(h) / 2, c.y); spr.mesh.renderOrder = sortOrder(c.y, true) + (c.sit ? 60 : 0);
    shadow.position.set(c.x, .02, c.y); scene.add(spr.mesh, shadow);
    live.push((f, snap) => {
      const here = !c.when || Object.entries(c.when).every(([k, v]) => !!f[k] === v);
      spr.mesh.visible = here && spr.loaded; shadow.visible = here;
      if (!here || cols === 1) return;
      const p = snap.player, dx = p.x - c.x, dy = p.y - c.y, by = Math.hypot(dx, dy) < 5;
      spr.setFrame(c.sheet === "hen" && snap.tick % 170 < 12 ? 1 : 0, !by ? 0 : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : dy < 0 ? 1 : 0);
    });
  }
  // His keys, and an envelope over his head when he would like one.
  let keys, wish;
  if (porter) {
    const draw = paint => { const c = document.createElement("canvas"); c.width = 18; c.height = 18; paint(tools(c.getContext("2d"))); return c; };
    keys = [0, 1].map(k => placeArt({ id: "house-keys-" + k, size: [18, 18], canvas: draw(t => { t.disc(9, 9, 6, INK); t.disc(9, 9, 5, BRASS); t.disc(9, 9, 3, INK); for (const [a, b, w, h] of k ? [[1, 8, 5, 2], [13, 8, 5, 2], [8, 13, 2, 5]] : [[2, 2, 4, 4], [13, 2, 3, 4], [12, 13, 4, 4]]) { t.box(a - 1, b - 1, w + 2, h + 2, INK); t.box(a, b, w, h, SHINE); } }) }, 0, 0));
    wish = placeArt({ id: "house-wish", size: [24, 18], canvas: (() => { const c = document.createElement("canvas"); c.width = 24; c.height = 18; const t = tools(c.getContext("2d")); t.box(0, 0, 24, 15, INK); t.box(1, 1, 22, 13, "#fff6e4"); t.box(10, 15, 4, 3, INK); envelope(t, 12, 8, true); return c; })() }, 0, 0);
  }
  // Daylight, the whole length of the road, once there is nothing standing in it.
  let day = null;
  if (house.road) {
    const [l, t, r, b] = house.ruts[0], c = document.createElement("canvas"); c.width = (r - l + 4) * 8; c.height = (b - t + 2) * 8;
    const ctx = c.getContext("2d");
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) { const v = 1 - y / c.height, u = Math.abs(x / c.width - .5) * 2, a = Math.max(0, .07 + .24 * v) * Math.max(0, 1 - Math.pow(u, 3)); ctx.fillStyle = `rgba(255,236,170,${a.toFixed(3)})`; ctx.fillRect(x, y, 2, 2); }
    day = sheet(c, r - l + 4, b - t + 2); day.position.set((l + r) / 2, .06, (t + b) / 2 - 1); day.renderOrder = 90001; day.visible = false;
  }
  // Lights out in the Lodge, but for the one he carries.
  let dark = null, gloom = 0;
  if (porter) { const c = document.createElement("canvas"); c.width = 36 * 8; c.height = 24 * 8; dark = { c, ctx: c.getContext("2d"), mesh: sheet(c, 36, 24) }; dark.mesh.renderOrder = 90002; dark.mesh.visible = false; dark.mesh.position.set(...(([l, t, r, b]) => [(l + r) / 2, .07, (t + b) / 2])(porter.arena)); }
  return (snap, frameDt) => {
    const f = snap.mechanisms || {}, h = snap.house, b = snap.porter;
    for (const { spec, mesh } of walls) {
      const now = h.walls.find(w => w.id === spec.id);
      mesh.position.x = now.x; mesh.position.z = now.y + spec.h / 2; mesh.renderOrder = sortOrder(now.y + spec.h / 2);
      mesh.visible = !spec.secret || !!f[spec.id + "_free"];
    }
    for (const update of live) update(f, snap);
    if (day) day.visible = !!f.tr_road;
    if (!b) return;
    b.slabs.forEach((s, i) => { slabs[i].mesh.position.x = s.x + (s.mark > 0 && snap.tick % 4 < 2 ? .06 : 0); });
    keys.forEach((m, i) => { m.visible = !!b.keys && Math.floor(snap.tick / 4) % 2 === i; if (b.keys) { m.position.set(b.keys.x, 1, b.keys.y); m.renderOrder = sortOrder(b.keys.y, true) + 1; } });
    wish.visible = b.move === "wait" && b.awake;
    if (wish.visible) { wish.position.set(b.x, spriteWorldHeight(40) * 1.3 + .9 + Math.sin(snap.tick / 12) * .08, b.y); wish.renderOrder = sortOrder(b.y, true) + 3; }
    const goal = b.awake && b.phase === 2 ? 1 : 0;
    gloom += Math.sign(goal - gloom) * Math.min(Math.abs(goal - gloom), frameDt * 1.6);
    dark.mesh.visible = gloom > 0;
    if (gloom > 0) {
      const { ctx, c, mesh } = dark, L = mesh.position.x - 18, T = mesh.position.z - 12;
      ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, c.width, c.height); ctx.fillStyle = `rgba(8,7,20,${.66 * gloom})`; ctx.fillRect(0, 0, c.width, c.height);
      ctx.globalCompositeOperation = "destination-out";
      const glow = (x, y, r, k) => { for (const [part, a] of [[1, .35], [.75, .45], [.5, .6]]) { ctx.fillStyle = `rgba(0,0,0,${a * k})`; ctx.beginPath(); ctx.arc((x - L) * 8, (y - T) * 8, r * part * 8, 0, 7); ctx.fill(); } };
      glow(b.x, b.y - .6, 4.6 + Math.sin(snap.tick / 9) * .12, 1); glow(snap.player.x, snap.player.y - .6, 2.8, .9); if (b.keys) glow(b.keys.x, b.keys.y, 1.6, .9);
      for (const s of b.slabs) if (s.v || s.mark > 0) glow(s.x, s.y, 3, .9);
      mesh.material.map.needsUpdate = true;
    }
  };
}
function turnedChair() {
  const c = document.createElement("canvas"); c.width = 16; c.height = 24;
  const t = tools(c.getContext("2d"));
  t.box(2, 2, 12, 15, INK); t.box(3, 3, 10, 2, LIGHT); t.box(3, 6, 2, 9, PLANK); t.box(11, 6, 2, 9, PLANK); t.box(7, 6, 2, 9, PLANK); t.box(3, 14, 10, 2, WOOD); t.box(2, 17, 3, 7, INK); t.box(11, 17, 3, 7, INK); t.box(3, 17, 1, 6, WOOD); t.box(12, 17, 1, 6, WOOD);
  return c;
}
