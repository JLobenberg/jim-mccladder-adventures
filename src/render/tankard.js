import { ICON_ATLAS, iconCell, MUG_ICON_FOR } from "../data/inventory_icons.js";
import { ROW } from "./anim.js";

// Centre of the handle's outer rail, measured on the 50 x 48 combat sprite.
export const handle = { x: 41 / 50, y: 23 / 48 };

// Hand attachment in the 24px backpack artwork. The tap tankard has
// its own full combat texture. The Decanter is held by its neck.
const grips = {
  chipped_pub_glass: [19.5, 12],
  wooden_tankard: [19.5, 11.5],
  pewter_stein: [19.5, 12.5],
  royal_keg_mug: [20, 11],
  hopglass_decanter: [12, 8]
};

export function heldWeaponArt(id) {
  const grip = grips[id];
  if (!grip) return {file:"./assets/sprites/combat/beer-tankard-game.png",
    width:22 * 50 / 48, height:22, pivot:handle, smooth:true};
  const cell = iconCell(MUG_ICON_FOR, id);
  const size = ICON_ATLAS.cell;
  return {file:cell.file || ICON_ATLAS.file, cell:cell.file ? null : cell,
    width:size, height:size, pivot:{x:grip[0]/size, y:grip[1]/size}};
}

// The pub and world both paint the knuckles on top of the handle pivot.
export function drawFist(ctx) {
  ctx.fillStyle = "#28232a";
  ctx.fillRect(0, 1, 6, 4);
  ctx.fillRect(1, 0, 4, 6);
  ctx.fillStyle = "#e7a574";
  ctx.fillRect(1, 1, 4, 4);
  ctx.fillStyle = "#ffcca0";
  ctx.fillRect(1, 1, 3, 1);
  ctx.fillStyle = "#b66b49";
  ctx.fillRect(3, 3, 2, 1);
}

export function pubGrip(beat, t) {
  const sip = beat === 1 && t * 0.7 < 1 ? Math.sin(Math.PI * t * 0.7) : 0;
  const lift = beat === 0 ? Math.max(0, 1 - t * 2) : 0;
  return { x: 19 - 10 * sip, y: 103 + 6 * lift - 13 * sip, angle: -1.05 * sip };
}

// Art pixels relative to the feet. The side rows have a narrower shoulder
// than the front row. Keep the elbow low as the wrist cocks upward.
export function swingJoints(row, height, x, y) {
  const side = row === ROW.west || row === 5 || row === 7 ? -1 : 1;
  const shoulder = (row === ROW.east || row === ROW.west ? 5 : row >= 4 ? 6 : 7) * side;
  return {
    shoulder: [shoulder, 14 * height],
    elbow: [shoulder + (x - shoulder) * 0.36, 9 * height + (y - 9) * 0.18],
    wrist: [x, y]
  };
}

// Stamp square pixels along both bones. The short green sleeve covers
// the static upper arm in Jim's sheet. The fist stays on the handle.
export function drawSwingArm(ctx, row, height, x, y) {
  const { shoulder, elbow, wrist } = swingJoints(row, height, x, y);
  const { width, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, width, h);
  function stroke([ax, ay], [bx, by], size, color) {
    ctx.fillStyle = color;
    const count = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      ctx.fillRect(Math.round(width / 2 + ax + (bx - ax) * u - size / 2),
        Math.round(h - ay - (by - ay) * u - size / 2), size, size);
    }
  }
  // The profile art includes the resting forearm beside the waistcoat.
  // Fill that strip with coat and seam colors while the sleeve is raised.
  if (row === ROW.east || row === ROW.west) {
    const left = width / 2 + (row === ROW.east ? 4 : -7);
    const top = h - Math.round(15 * height);
    ctx.fillStyle = "#29252b";
    ctx.fillRect(left, top, 3, 6);
    ctx.fillStyle = "#315c38";
    ctx.fillRect(left + 1, top, 1, 6);
  }
  stroke(shoulder, elbow, 5, "#29252b");
  stroke(elbow, wrist, 5, "#29252b");
  stroke(shoulder, elbow, 3, "#315c38");
  stroke(elbow, wrist, 3, "#e7a574");
  stroke(elbow, elbow, 3, "#e6d6ac");
}
