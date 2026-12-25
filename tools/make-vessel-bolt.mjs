// Original 1x radial spell, no directional flipping. Run from the repo root.
import { encodePng } from "./png.mjs";
import { writeFileSync } from "node:fs";

const data = Buffer.alloc(64 * 16 * 4);
for (let f = 0; f < 4; f++) {
  const radius = [4, 5, 5, 4.5][f];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const u = x - 7.5, v = y - 7.5, r = Math.hypot(u, v);
    const ray = f === 2 ? Math.abs(Math.abs(u) - Math.abs(v)) === 0 : Math.min(Math.abs(u), Math.abs(v)) === .5;
    const color = r < radius - 2 ? "ffffe3" : r < radius - 1 ? "85fff1" :
      ray && r < [6, 8, 8, 7][f] ? "5affea" : r < radius ? "00c8bf" :
      r < radius + 1 ? "083d50" : null;
    if (color) data.writeUInt32BE(parseInt(color + "ff", 16), 4 * (y * 64 + f * 16 + x));
  }
}
writeFileSync("assets/sprites/combat/vessel-bolt.png", encodePng(64, 16, data));
