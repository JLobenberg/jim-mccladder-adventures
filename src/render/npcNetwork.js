// Evening light and the night cart for Test 5’s Trade Town.
// Reads room.network (src/data/world/npcNetwork/town.js) and snapshots. Changes nothing.
import { decodeImage } from "../areaLoad.js";

const ART = "./assets/npc-network/night-cart-";
const TINT = ["", "rgba(38,26,74,.36)", "rgba(12,16,52,.62)"];

export function createNetwork(room, { sheet, placeArt, ambient }) {
  const { phase, glows = [], smoke = [], cart } = room.network;
  for (const [x, y] of smoke) ambient?.add("chimney-smoke-a", x, y);

  const art = {};
  let pony = null;
  if (cart) for (const dir of ["west", "north"]) for (const f of [0, 1]) {
    const img = new Image(); img.src = ART + dir + "-" + f + ".png";
    decodeImage(img, 4000).then(() => { art[dir + f] = img; });
  }
  if (cart) {
    const canvas = document.createElement("canvas"); canvas.width = 80; canvas.height = 56;
    pony = { canvas, ctx: canvas.getContext("2d"), mesh: placeArt({ id: "nn-cart", canvas, size: [80, 56] }, 0, 0), drawn: "" };
  }

  // One soft sheet of dusk follows the camera, with holes cut in it for the lamps.
  const S = 8, VW = 44, VH = 28, air = document.createElement("canvas");
  air.width = VW * S; air.height = VH * S;
  const c = air.getContext("2d"), airMesh = phase && !room.cottage && sheet(air, VW, VH);
  let drawnAt = -1;
  return snap => {
    const { tick, player: p } = snap, n = snap.nightCart;
    if (pony) {
      pony.mesh.visible = !!n && !n.gone;
      if (n) {
        const name = n.dir + (n.moving ? Math.floor(tick / 12) % 2 : 0), key = name + n.flip, img = art[name];
        if (img && key !== pony.drawn) {
          pony.drawn = key;
          const g = pony.ctx;
          g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 80, 56);
          if (n.flip && n.dir === "west") g.setTransform(-1, 0, 0, 1, 80, 0);
          g.drawImage(img, (80 - img.width) / 2, 56 - img.height);
          pony.mesh.material.map.needsUpdate = true;
        }
        pony.mesh.position.x = n.x; pony.mesh.position.z = n.y;
        pony.mesh.renderOrder = 1000 + n.y * 100;
      }
    }
    if (!airMesh || Math.floor(tick / 3) === drawnAt) return;
    drawnAt = Math.floor(tick / 3);
    const cx = Math.round(p.x), cy = Math.round(p.y), L = cx - VW / 2, T = cy - VH / 2;
    airMesh.position.set(cx, .05, cy);
    c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, air.width, air.height);
    c.fillStyle = TINT[phase]; c.fillRect(0, 0, air.width, air.height);
    const lamp = (x, y, r, k = 1) => {
      if (Math.abs(x - cx) > VW / 2 + r || Math.abs(y - cy) > VH / 2 + r) return;
      const disc = (part, style) => { c.fillStyle = style; c.beginPath(); c.arc((x - L) * S, (y - T) * S, r * part * S, 0, 7); c.fill(); };
      c.globalCompositeOperation = "destination-out"; for (const [part, a] of [[1, .28], [.78, .36], [.56, .5], [.34, .6]]) disc(part, `rgba(0,0,0,${a * k})`);
      c.globalCompositeOperation = "source-over"; disc(.8, `rgba(255,170,70,${.07 * k})`); disc(.45, `rgba(255,196,96,${.09 * k})`);
    };
    const flick = Math.sin(tick / 11) * .1;
    for (const [x, y, r] of glows) lamp(x, y, r + flick);
    lamp(p.x, p.y - .6, phase === 2 ? 3.4 : 2.6, .7);
    if (n && !n.gone) lamp(n.x + (n.flip ? -1.6 : 1.6) * (n.dir === "west"), n.y - .6, 3.2, .9);
    airMesh.material.map.needsUpdate = true;
  };
}
