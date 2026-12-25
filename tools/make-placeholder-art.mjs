// Generates PLACEHOLDER pixel art so the tile/prop system runs before real art exists.
// Usage: node tools/make-placeholder-art.mjs
// It never overwrites real art: only manifest entries (or a terrain.json) flagged
// "placeholder": true are (re)written. Real art replaces a placeholder by using the
// same id/file name and dropping the flag.
import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { encodePng } from "./png.mjs";

const ROOT = process.argv[2] || ".";
const hash = (a, b, c = 0) => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};

class Img {
  constructor(w, h) { this.w = w; this.h = h; this.d = Buffer.alloc(w * h * 4); }
  set(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.d[i] = (c >> 16) & 255; this.d[i + 1] = (c >> 8) & 255; this.d[i + 2] = c & 255; this.d[i + 3] = 255;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1;
    const i = (y * this.w + x) * 4;
    return this.d[i + 3] ? (this.d[i] << 16) | (this.d[i + 1] << 8) | this.d[i + 2] : -1;
  }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  ellipse(cx, cy, rx, ry, colorAt) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny <= 1) this.set(x, y, colorAt(nx, ny, x, y));
    }
  }
  outline(c) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y) !== -1) continue;
      if (this.get(x + 1, y) !== -1 || this.get(x - 1, y) !== -1 || this.get(x, y + 1) !== -1 || this.get(x, y - 1) !== -1) add.push([x, y]);
    }
    for (const [x, y] of add) this.set(x, y, c);
  }
  blit(src, dx, dy) { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.get(x, y); if (c !== -1) this.set(dx + x, dy + y, c); } }
  png() { return encodePng(this.w, this.h, this.d); }
}

const INK = 0x1e1a14;
const shade3 = (dark, mid, light, seed) => (nx, ny, x, y) => {
  const l = -(nx * 0.7 + ny * 0.7);
  let c = l > 0.55 ? light : l < -0.35 ? dark : mid;
  if (hash(x, y, seed) % 9 === 0) c = c === mid ? light : c === light ? mid : dark;
  return c;
};

// ---------- props ----------
function tree(w, h, canopyRx, canopyRy, trunkW, seed) {
  const im = new Img(w, h);
  const cx = w / 2, cy = canopyRy + 2;
  im.rect(Math.round(cx - trunkW / 2), Math.round(cy + canopyRy * 0.6), trunkW, h, 0x6b4a2c); // trunk to the bottom edge
  im.rect(Math.round(cx - trunkW / 2), Math.round(cy + canopyRy * 0.6), 1, h, 0x82603a);
  im.ellipse(cx, cy, canopyRx, canopyRy, shade3(0x2a6a30, 0x3a8a3c, 0x55a84c, seed));
  im.outline(INK);
  return im;
}
function bush() {
  const im = new Img(16, 16);
  im.ellipse(8, 9.5, 7, 6, shade3(0x2a6a30, 0x3a8a3c, 0x55a84c, 3));
  im.outline(INK);
  return im;
}
function rock(w, h, seed) {
  const im = new Img(w, h);
  im.ellipse(w / 2, h * 0.58, w / 2 - 1, h * 0.42, shade3(0x6a6c72, 0x8d8f94, 0xb0b2b8, seed));
  im.outline(INK);
  return im;
}
function fenceH() {
  const im = new Img(16, 24);
  im.rect(0, 11, 16, 3, 0xa07a4a); im.rect(0, 14, 16, 1, 0x6b4a2c);
  im.rect(0, 17, 16, 3, 0xa07a4a); im.rect(0, 20, 16, 1, 0x6b4a2c);
  im.rect(6, 7, 4, 17, 0x8a653a); im.rect(6, 7, 1, 17, 0xb08a5a);
  im.outline(INK);
  return im;
}
function fenceV() {
  const im = new Img(16, 32);
  im.rect(7, 8, 2, 24, 0xa07a4a);                      // rails seen end-on, running away
  im.rect(5, 6, 6, 8, 0x8a653a); im.rect(5, 6, 1, 8, 0xb08a5a);   // far post
  im.rect(5, 22, 6, 10, 0x8a653a); im.rect(5, 22, 1, 10, 0xb08a5a); // near post (touches bottom)
  im.outline(INK);
  return im;
}
function wall() {
  const im = new Img(16, 32);
  im.rect(0, 0, 16, 16, 0xa3a5aa);                     // top face
  for (let i = 0; i < 40; i++) im.set(hash(i, 1) % 16, hash(i, 2) % 16, 0x8d8f94);
  im.rect(0, 16, 16, 16, 0x7d7f85);                    // front face
  for (const y of [20, 25, 30]) im.rect(0, y, 16, 1, 0x5f6166);
  for (const [x, y] of [[4, 16], [11, 16], [8, 21], [2, 21], [14, 21], [5, 26], [12, 26]]) im.rect(x, y, 1, 4, 0x5f6166);
  im.rect(0, 16, 16, 1, 0xb8babf);
  im.outline(INK);
  return im;
}
function sign() {
  const im = new Img(16, 24);
  im.rect(7, 10, 3, 14, 0x6b4a2c);
  im.rect(2, 2, 12, 9, 0xc9a86a); im.rect(2, 10, 12, 1, 0x8a653a);
  im.rect(4, 4, 8, 1, 0x6b4a2c); im.rect(4, 7, 6, 1, 0x6b4a2c);
  im.outline(INK);
  return im;
}
function house() {
  const im = new Img(64, 80);
  im.rect(0, 0, 64, 48, 0xa8483a);                      // roof (seen from above)
  for (let y = 0; y < 48; y += 4) im.rect(0, y + 3, 64, 1, 0x7d3328);
  for (let y = 0; y < 48; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < 64; x += 8) im.rect(x, y, 1, 3, 0x7d3328);
  im.rect(0, 22, 64, 4, 0xc2604c);                      // ridge
  im.rect(0, 48, 64, 32, 0xd9c9a3);                     // front wall
  im.rect(0, 48, 64, 3, 0x7d3328);                      // eave shadow
  im.rect(24, 56, 16, 24, 0x6b4a2c); im.rect(25, 57, 14, 23, 0x82603a); im.rect(36, 69, 2, 2, 0xe0c060); // door
  for (const x of [7, 45]) { im.rect(x, 58, 12, 11, 0x3b3a30); im.rect(x + 1, 59, 10, 9, 0x7fb4d8); im.rect(x + 5, 59, 1, 9, 0x3b3a30); }
  im.outline(INK);
  return im;
}

// ---------- terrain atlas ----------
const PAL = {
  grass: [0x4f9450, 0x5aa05a, 0x67ae63], dirt: [0x8a6745, 0x9b7653, 0xad8860],
  stone: [0x8d8f94, 0x9ea0a5, 0x76787d], path: [0xb59a6a, 0xc2a878, 0xcdb68a]
};
function baseTile(name, variant) {
  const im = new Img(16, 16);
  const [a, b, c] = PAL[name];
  im.rect(0, 0, 16, 16, b);
  const seed = variant * 31 + name.length;
  const specks = name === "stone" ? 10 : 22;
  for (let i = 0; i < specks; i++) im.set(hash(i, seed, 5) % 16, hash(i, seed, 6) % 16, i % 2 ? a : c);
  if (name === "grass") for (let i = 0; i < 4; i++) { const x = hash(i, seed, 7) % 15, y = hash(i, seed, 8) % 14; im.set(x, y, a); im.set(x, y + 1, a); }
  if (name === "stone") { const o = (variant * 5) % 8; im.rect(0, o, 16, 1, c); im.rect(0, (o + 8) % 16, 16, 1, c); im.rect((o * 2) % 16, 0, 1, 16, c); }
  return im;
}
function transitionTile(overlay, mask) {
  const out = new Img(16, 16);
  out.blit(baseTile("grass", 0), 0, 0);
  const ov = baseTile(overlay, 0);
  const depthAt = (t, side) => 3 + (hash(t, mask, side) % 3);
  for (let t = 0; t < 16; t++) {
    if (mask & 1) for (let k = 0; k < depthAt(t, 1); k++) out.set(t, k, ov.get(t, k));
    if (mask & 2) for (let k = 0; k < depthAt(t, 2); k++) out.set(15 - k, t, ov.get(15 - k, t));
    if (mask & 4) for (let k = 0; k < depthAt(t, 3); k++) out.set(t, 15 - k, ov.get(t, 15 - k));
    if (mask & 8) for (let k = 0; k < depthAt(t, 4); k++) out.set(k, t, ov.get(k, t));
  }
  return out;
}

// ---------- writing (never touches real art) ----------
const readJson = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null);
const wrote = [], skipped = [];

function writeManifestGroup(kind, listKey, entries) {
  const dir = join(ROOT, "assets", kind);
  mkdirSync(dir, { recursive: true });
  const mp = join(dir, "manifest.json");
  const existing = readJson(mp);
  const current = existing ? (Array.isArray(existing) ? existing : existing[listKey] || []) : [];
  const byId = new Map(current.map((e) => [e.id, e]));
  for (const { entry, image } of entries) {
    const prev = byId.get(entry.id);
    if (prev && !prev.placeholder) { skipped.push(`${kind}/${entry.id} (real art)`); continue; }
    writeFileSync(join(dir, entry.file), image.png());
    byId.set(entry.id, entry);
    wrote.push(`${kind}/${entry.file}`);
  }
  writeFileSync(mp, JSON.stringify({ [listKey]: [...byId.values()] }, null, 2) + "\n");
}

const P = (id, im, footprint, blocks, extra = {}) => ({
  image: im,
  entry: { id, file: `${id}.png`, size: [im.w, im.h], anchor: [im.w / 2, im.h], footprint, blocks, overhead: false, doors: [], placeholder: true, ...extra }
});

writeManifestGroup("props", "props", [
  P("tree-small-a", tree(32, 48, 14, 15, 6, 1), { w: 0.75, d: 0.5 }, true),
  P("tree-large-a", tree(48, 64, 21, 22, 8, 2), { w: 1.0, d: 0.75 }, true),
  P("bush-a", bush(), { w: 1.0, d: 0.5 }, true),
  P("rock-small-a", rock(16, 16, 4), { w: 0.875, d: 0.5 }, true),
  P("rock-large-a", rock(32, 24, 5), { w: 1.75, d: 1.0 }, true),
  P("fence-h-a", fenceH(), { w: 1.0, d: 0.25 }, true),
  P("fence-v-a", fenceV(), { w: 0.25, d: 1.0 }, true),
  P("wall-stone-a", wall(), { w: 1.0, d: 1.0 }, true),
  P("sign-a", sign(), { w: 1, d: 0.55 }, true)
]);
writeManifestGroup("buildings", "buildings", [
  P("house-small-a", house(), { w: 4, d: 3 }, true, { doors: [{ id: "front", x: 0, w: 1, d: 0.5, target: "house-small-a-interior" }] })
]);

// terrain: atlas 16 x 5 tiles. Row 0: base tiles. Rows 1-4: three 4 x 4 transition sets.
const tdir = join(ROOT, "assets", "tiles");
mkdirSync(tdir, { recursive: true });
const tj = readJson(join(tdir, "terrain.json"));
if (tj && !tj.placeholder) skipped.push("tiles/terrain (real art)");
else {
  const atlas = new Img(256, 80);
  const base = { grass: [], dirt: [], stone: [], path: [] };
  let col = 0;
  for (const [name, n] of [["grass", 4], ["dirt", 2], ["stone", 2], ["path", 2]]) {
    for (let v = 0; v < n; v++) { atlas.blit(baseTile(name, v), col * 16, 0); base[name].push([col, 0]); col++; }
  }
  const transitions = {};
  for (const [i, overlay] of ["dirt", "stone", "path"].entries()) {
    transitions[overlay] = [i * 4, 1];
    for (let mask = 0; mask < 16; mask++) atlas.blit(transitionTile(overlay, mask), (i * 4 + (mask % 4)) * 16, (1 + Math.floor(mask / 4)) * 16);
  }
  writeFileSync(join(tdir, "terrain.png"), atlas.png());
  writeFileSync(join(tdir, "terrain.json"), JSON.stringify({
    placeholder: true, tileSize: 16, image: "terrain.png",
    base, transitionBase: "grass", transitions, priority: ["path", "stone", "dirt"]
  }, null, 2) + "\n");
  wrote.push("tiles/terrain.png", "tiles/terrain.json");
}
console.log(`wrote ${wrote.length} file(s)${skipped.length ? `, skipped: ${skipped.join(", ")}` : ""}`);
