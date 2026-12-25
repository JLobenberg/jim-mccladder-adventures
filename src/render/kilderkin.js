// Paints Kilderkin: terraces, stairs, water, the mill wheel and evening light.
// Reads room.hill (src/data/world/kilderkin.js) and snapshots. Changes nothing.
import { decodeImage } from "../areaLoad.js";
import { cellHash } from "./terrain.js";

const INK = "#30211e", LIP = "#b9b8aa", STONE = "#8a8c80", DEEP = "#4d5058";
const load = url => { const img = new Image(); img.src = url; return decodeImage(img, 4000).then(() => img); };
const batch = "./assets/art-staging/environmental-batch-";

export async function paintHill(ctx, room) {
  const { rows } = room.hill, H = rows.length, W = rows[0].length;
  const [grass, floor, stone, dirt, knot] = await Promise.all([batch + "1/grass-meadows.png", "./assets/trade-town/tiles/trade-town-flooring-atlas.png", batch + "3/village-stonework.png", batch + "2/dirt-paths.png", batch + "3/ornaments/celtic-spiral-medallion.png"].map(load));
  const at = (x, y) => rows[y]?.[x] ?? rows[Math.max(0, Math.min(H - 1, y))][Math.max(0, Math.min(W - 1, x))];
  const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = rows[y][x], seed = cellHash(x, y), X = x * 16, Y = y * 16;
    const stamp = (img, col, row) => ctx.drawImage(img, col * 16, row * 16, 16, 16, X, Y, 16, 16);
    const turf = () => stamp(grass, seed % 4, seed % 19 === 0 ? 5 : seed % 7 === 0 ? 3 : seed % 2);
    if (c === "g") turf();
    else if (c === "p") stamp(dirt, seed % 4, 1);
    else if (c === "s") stamp(floor, seed % 4, 1);
    else if (c === "m") stamp(floor, seed % 4, 0);
    else if (c === "q" || c === "r") { stamp(stone, seed % 4, seed % 5 ? 3 : 2); if (c === "r") { box(X, Y, 16, 16, "#1d3b4455"); if (seed % 2) box(X + seed % 11, Y + 6, 4, 1, "#a9cfc8"); } }
    else if (c === "W") face(x, y, stamp, seed);
    else if (c === "S") steps(x, y);
    else if (c === "o") { box(X, Y, 16, 16, "#3e6770"); box(X, Y + 3, 16, 1, "#6fa3a3"); box(X + 1, Y + 3, 14, 11, INK); box(X + 2, Y + 3, 12, 9, STONE); box(X + 2, Y + 3, 12, 2, LIP); box(X + 3, Y + 12, 11, 1, "#2c4a52"); }
    else if (c === "B" || c === "j") planks(x, y, c);
    else if (c === "k") { box(X, Y, 16, 16, "#5c6063"); stamp(stone, seed % 4, 4); box(X, Y, 16, 3, LIP); box(X, Y + 3, 16, 1, DEEP); box(X, Y + 11, 16, 5, "#22343fbb"); if (seed % 3 === 0) box(X + seed % 12, Y + 9, 3, 4, "#4f7a55"); }
    else box(X, Y, 16, 16, c === "h" ? "#294552" : "#3e6770");
    // Ragged turf along the edge of every lane.
    if ("psmq".includes(c) && !(c === "q" && y > 52)) [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], side) => {
      if (at(x + dx, y + dy) !== "g" || cellHash(x + dx * 3, y + dy * 5) % 4 === 0) return;
      for (let i = 0; i < 16; i += 2) { const d = 1 + cellHash(X + i * 7 + side, Y + side * 31) % 4, color = i % 4 ? "#609251" : "#527f48"; dx ? box(dx > 0 ? X + 16 - d : X, Y + i, d, 2, color) : box(X + i, dy > 0 ? Y + 16 - d : Y, 2, d, color); }
    });
    // The hill throws its shade on whatever stands under it, and wears a low parapet.
    if (at(x, y - 1) === "W" && c !== "W" && y) { box(X, Y, 16, 7, "#1b203055"); box(X, Y + 7, 16, 4, "#1b203028"); }
    if (at(x, y + 1) === "W" && c !== "W" && y < H - 1) { box(X, Y + 8, 16, 8, INK); box(X, Y + 9, 16, 5, STONE); box(X, Y + 9, 16, 2, LIP); box(X + seed % 12, Y + 11, 1, 3, "#666b62"); box(X, Y + 14, 16, 2, "#565953"); }
    if (c === "w" && !"wfxoB".includes(at(x, y - 1))) { box(X, Y, 16, 6, INK); box(X, Y, 16, 4, STONE); box(X, Y, 16, 1, LIP); box(X + seed % 11, Y + 1, 1, 3, "#565953"); }
    if (c === "w" && !"wfxoBhr".includes(at(x, y + 1))) { box(X, Y + 12, 16, 4, INK); box(X, Y + 13, 16, 3, STONE); box(X, Y + 13, 16, 1, LIP); }
    if (c === "w") { // cut stone banks
      for (const dx of [-1, 1]) if (!"wfxoB".includes(at(x + dx, y))) { const bx = dx < 0 ? X : X + 12; box(bx, Y, 4, 16, INK); box(bx + (dx < 0 ? 0 : 1), Y, 3, 16, STONE); box(bx + (dx < 0 ? 0 : 1), Y + seed % 9, 3, 1, "#565953"); box(bx + (dx < 0 ? 0 : 3), Y, 1, 16, LIP); }
    }
  }
  // Carved stones mark the line from the jetty to the tower.
  for (const [x, y] of room.hill.knots) ctx.drawImage(knot, Math.round(x * 16 - knot.width / 2), Math.round(y * 16 - knot.height / 2));
  function face(x, y, stamp, seed) {
    let top = y; while (rows[top - 1]?.[x] === "W") top--;
    const X = x * 16, Y = y * 16, depth = y - top;
    stamp(stone, seed % 4, 4); box(X, Y, 16, 16, ["#ffffff10", "#1b203018", "#1b203038"][Math.min(2, depth)]);
    if (seed % 5 === 0) for (let i = 0; i < 4; i++) box(X + seed % 9 + i * 2, Y, 2, 3 + cellHash(x + i, y) % 9, i % 2 ? "#4f7a48" : "#6c9d59");
    if (at(x, y + 1) !== "W") { box(X, Y + 13, 16, 3, "#3c3f48"); if (seed % 3 === 0) box(X + 3, Y + 11, 7, 3, "#527f48"); }
    for (const dx of [-1, 1]) if (!"Wf".includes(at(x + dx, y))) { const e = dx < 0 ? X : X + 13; box(e, Y, 3, 16, dx < 0 ? LIP : "#4d5058"); box(dx < 0 ? X : X + 15, Y, 1, 16, INK); }
  }
  function steps(x, y) {
    const X = x * 16, Y = y * 16;
    for (let i = 0; i < 4; i++) { box(X, Y + i * 4, 16, 4, "#8f9186"); box(X, Y + i * 4, 16, 1, "#c3c2b4"); box(X, Y + i * 4 + 3, 16, 1, "#4b4e55"); if (cellHash(x, y * 4 + i) % 4 === 0) box(X + cellHash(x, i) % 12, Y + i * 4 + 1, 1, 2, "#666b62"); }
    if (at(x - 1, y) !== "S") { box(X, Y, 5, 16, INK); box(X + 1, Y, 3, 16, STONE); box(X + 1, Y, 1, 16, LIP); }
    if (at(x + 1, y) !== "S") { box(X + 11, Y, 5, 16, INK); box(X + 12, Y, 3, 16, STONE); box(X + 12, Y, 1, 16, LIP); }
  }
  function planks(x, y, c) {
    const X = x * 16, Y = y * 16, across = c === "B";
    box(X, Y, 16, 16, INK);
    for (let i = 0; i < 16; i += 5) { const shade = ["#8a5a35", "#9a6539", "#7f5130"][cellHash(across ? x * 4 + i : 3, across ? 2 : y * 4 + i) % 3]; across ? (box(X + i, Y, 4, 16, shade), box(X + i, Y, 1, 16, "#b9804b")) : (box(X, Y + i, 16, 4, shade), box(X, Y + i, 16, 1, "#b9804b")); }
    const rail = (rx, ry, w, h) => { box(rx, ry, w, h, INK); w > h ? box(rx, ry + 1, w, 2, "#c58447") : box(rx + 1, ry, 2, h, "#c58447"); };
    if (across) { if (at(x, y - 1) !== c) rail(X, Y, 16, 4); if (at(x, y + 1) !== c) rail(X, Y + 12, 16, 4); }
    else { if (at(x - 1, y) !== c) rail(X, Y, 4, 16); if (at(x + 1, y) !== c) rail(X + 12, Y, 4, 16); }
  }
}

// ---- Things that move --------------------------------------------------------
export function createHill(room, { sheet, placeArt, ambient }) {
  const { rows, eve, fair, mill, glows, smoke } = room.hill;
  smoke.forEach(([x, y], i) => { if (eve || i % 2 === 0) ambient?.add("chimney-smoke-a", x, y); });
  const waters = [[41, 4, 50, 56], [0, 55, rows[0].length, rows.length]].map(([l, t, r, b]) => {
    const canvas = document.createElement("canvas"); canvas.width = (r - l) * 16; canvas.height = (b - t) * 16;
    const mesh = sheet(canvas, r - l, b - t);
    mesh.position.set((l + r) / 2, .02, (t + b) / 2); mesh.renderOrder = 12;
    Object.assign(mesh.material, { transparent: false, alphaTest: .5 });
    return { canvas, ctx: canvas.getContext("2d"), mesh, l, t, r, b };
  });
  const at = (x, y) => rows[y]?.[x];
  function flow(tick) {
    const step = Math.floor(tick / 7);
    for (const { ctx, canvas, mesh, l, t, r, b } of waters) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
      for (let y = t; y < b; y++) for (let x = l; x < r; x++) {
        const c = at(x, y), X = (x - l) * 16, Y = (y - t) * 16, seed = cellHash(x, y);
        if (c === "w" || c === "x") {
          const L = "wfxoBh".includes(at(x - 1, y)) ? 0 : 4, R = "wfxoBh".includes(at(x + 1, y)) ? 16 : 12;
          const top = "wfxoBr".includes(at(x, y - 1)) ? 0 : 6, bottom = "wfxoBhr".includes(at(x, y + 1)) ? 16 : 12;
          box(X + L, Y + top, R - L, bottom - top, seed % 3 ? "#3e6770" : "#426d76");
          for (let i = 0; i < 2; i++) { const px = X + L + (seed * (i + 3)) % (R - L - 3), py = (seed * (i + 2) + step * 2) % 16; if (py >= top && py < bottom) { box(px, Y + py, 3, 1, "#6fa3a3"); if (i && py < bottom - 3) box(px + 1, Y + py + 2, 1, 1, "#5b8b90"); } }
          if (at(x, y - 1) === "f") for (let i = 0; i < 5; i++) box(X + (i * 7 + step * 5 + seed) % 14, Y + (i * 3 + step) % 7, 3, 2, i % 2 ? "#e9f5ee" : "#b7d6d0");
          if (at(x, y + 1) === "f") box(X + L, Y + 14, R - L, 2, "#b7d6d0");
          if (c === "x") { // what the storm left of the street bridge
            const first = at(x - 1, y) !== "x", last = at(x + 1, y) !== "x", end = 5 + seed % 6;
            if (first || last) for (let i = 0; i < 16; i += 5) { const w = end + (seed + i) % 4, px = first ? X : X + 16 - w; box(px, Y + i, w, 4, INK); box(px, Y + i, w - (first ? 1 : 0), 3, i % 2 ? "#8a5a35" : "#7f5130"); box(px, Y + i, w - 1, 1, "#b9804b"); }
          }
        } else if (c === "f") {
          box(X, Y, 16, 16, "#5b8f96");
          for (let i = 0; i < 16; i += 2) { const h = 5 + cellHash(x * 16 + i, 3) % 8, py = (cellHash(x * 16 + i, 7) + step * 4) % 22 - 6; box(X + i, Y, 1, 16, i % 4 ? "#6fa8ab" : "#4d7f88"); box(X + i, Y + Math.max(0, py), 2, Math.max(0, Math.min(h, 16 - py)), i % 3 ? "#cfe6df" : "#f4fbf6"); }
          if (at(x - 1, y) !== "f") box(X, Y, 1, 16, "#2c4a52"); if (at(x + 1, y) !== "f") box(X + 15, Y, 1, 16, "#2c4a52");
        } else if (c === "h") {
          box(X, Y, 16, 16, y < 58 ? "#2e4d5a" : "#294552");
          for (let i = 0; i < 2; i++) { const s = cellHash(x * 5 + i, y * 9), px = (s + Math.floor(step / 3) * (i ? 1 : -1) + 64) % 13; if (s % 3) box(X + px, Y + s % 15, 3 + s % 4, 1, i ? "#4c7480" : "#3b616e"); }
          if (at(x, y - 1) === "k") box(X, Y, 16, 2 + step % 2, "#1d323d");
          if ("j".includes(at(x + 1, y)) || "j".includes(at(x - 1, y))) if ((step + y) % 4 < 2) box(X + (at(x + 1, y) === "j" ? 13 : 0), Y + 5, 3, 1, "#9cc2c0");
          if (eve && glows.some(([gx, gy]) => Math.abs(gx - x - .5) < 1 && gy > 50 && gy < 64 && y > 55) && (seed + step) % 3) box(X + 3 + (step + y) % 6, Y + (seed + step) % 13, 6, 1, "#e8bd5499");
        }
      }
      mesh.material.map.needsUpdate = true;
    }
  }
  // The wheel hangs over the race on the mill's left shoulder.
  const wheel = document.createElement("canvas"); wheel.width = wheel.height = 64;
  const wheelCtx = wheel.getContext("2d"), wheelMesh = placeArt({ id: "k-wheel", canvas: wheel, size: [64, 64] }, 46.9, 48.02);
  const art = new Image(); art.src = "./assets/art-staging/forgotten-underworks/F-machinery/png/under-waterwheel-loop.png";
  let turned = -1;
  const flame = document.createElement("canvas"); flame.width = 12; flame.height = 14;
  const flameCtx = flame.getContext("2d"), flameMesh = placeArt({ id: "k-flame", canvas: flame, size: [12, 14] }, 0, 0);
  flameMesh.visible = false;

  const S = 8, VW = 44, VH = 28, air = document.createElement("canvas");
  air.width = VW * S; air.height = VH * S;
  const airCtx = air.getContext("2d"), airMesh = (eve || fair) && sheet(air, VW, VH);
  let last = -1;
  return snap => {
    const { tick, player: p } = snap, beat = Math.floor(tick / 7);
    if (beat !== last) flow(tick);
    const frame = mill ? Math.floor(tick / 9) % 4 : 0;
    if (art.naturalWidth && frame !== turned) { turned = frame; wheelCtx.clearRect(0, 0, 64, 64); wheelCtx.drawImage(art, frame * 64, 0, 64, 64, 0, 0, 64, 64); wheelMesh.material.map.needsUpdate = true; }
    const taper = snap.village?.taper || 0;
    flameMesh.visible = taper > 0;
    if (taper) {
      const size = taper < 480 ? 2 : 3, flick = Math.floor(tick / 5) % 2;
      flameCtx.clearRect(0, 0, 12, 14);
      for (const [x, y, w, h, c] of [[5, 7, 2, 7, "#f4e6c5"], [6 - size, 6 - size, size * 2, size + 2, "#e8812e"], [6 - size + 1, 4 - size + flick, size * 2 - 2, size + 3, "#ffc94d"], [5, 4, 2, 3, "#fff3c0"]]) { flameCtx.fillStyle = c; flameCtx.fillRect(x, y, w, h); }
      flameMesh.material.map.needsUpdate = true;
      flameMesh.position.set(p.x - .55, 2, p.y + .05); flameMesh.renderOrder = 1000 + (p.y + .05) * 100 + 2;
    }
    if (airMesh && Math.floor(tick / 3) !== Math.floor(airMesh.userData.at ?? -9)) {
      airMesh.userData.at = tick / 3;
      const cx = Math.round(p.x), cy = Math.round(p.y), L = cx - VW / 2, T = cy - VH / 2;
      airMesh.position.set(cx, .05, cy);
      const c = airCtx; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, air.width, air.height);
      c.fillStyle = fair ? "rgba(26,22,66,.44)" : "rgba(20,24,70,.5)"; c.fillRect(0, 0, air.width, air.height);
      const flick = Math.sin(tick / 11) * .1;
      const lamp = (x, y, r, k = 1) => {
        if (Math.abs(x - cx) > VW / 2 + r || Math.abs(y - cy) > VH / 2 + r) return;
        const disc = (part, style) => { c.fillStyle = style; c.beginPath(); c.arc((x - L) * S, (y - T) * S, r * part * S, 0, 7); c.fill(); };
        c.globalCompositeOperation = "destination-out"; for (const [part, a] of [[1, .28], [.78, .36], [.56, .5], [.34, .6]]) disc(part, `rgba(0,0,0,${a * k})`);
        c.globalCompositeOperation = "source-over"; disc(.8, `rgba(255,170,70,${.07 * k})`); disc(.45, `rgba(255,196,96,${.09 * k})`);
      };
      for (const [x, y, r] of glows) lamp(x, y, r + flick);
      lamp(p.x, p.y - .6, taper ? 4.6 : 2.6, taper ? 1 : .6);
      if (fair) for (let i = 0; i < 3; i++) { // squibs over the harbour
        const cycle = 210, k = (tick + i * 70) % cycle, n = Math.floor((tick + i * 70) / cycle), fx = 22 + cellHash(n, i) % 24, fy = 53 + cellHash(i, n) % 5, grow = Math.min(1, k / 40);
        if (k < 80) for (let a = 0; a < 16; a++) { const R = grow * (2 + a % 3 * .7), px = (fx + Math.cos(a * .4 + n) * R - L) * S, py = (fy + Math.sin(a * .4 + n) * R * .8 + grow * grow * .8 - T) * S; if (k < 55 || a % 2) { c.fillStyle = ["#ffe39a", "#ff9d6b", "#9fe0c0"][(n + i) % 3]; c.fillRect(Math.round(px), Math.round(py), 1, 1); } }
      }
      airMesh.material.map.needsUpdate = true;
    }
    last = beat;
  };
}
