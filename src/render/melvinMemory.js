import { poseTime } from "./cutsceneTime.js";
import { frameColumn, ROW } from "./anim.js";
import { lastPint } from "../data/companyLines.js";
import { handle } from "./tankard.js";

const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
const walkStart = 1.35;
const impact = walkStart + 8.2;
// Keep the legacy timing. The interrupted toast gets a visible descent
// even when rendering at the game's slowest simulated frame rate.
const dropDuration = 0.05;
const toastDropDuration = 0.4;
const landing = impact + 0.64;
const owStart = landing + 1.16;
const owEnd = owStart + 2;
export const memoryEnd = owEnd + 2.2;

// Run speech, sound and movement on the same clock. A slow frame can
// cross the impact once without leaving the caption up over the barrel.
export function memoryBeat(t, last, fifth=false) {
  const text = t < impact ? (fifth?[lastPint[0],"I’ve never been so happy in all my li—"]:lastPint).map((line, i) => {
    // Hold the complete toast for two seconds before the next sentence.
    const start = i ? 6.15 : 1.9;
    const finish = i ? impact - (fifth ? 0.32 : 0.18) : 4.15;
    return line.slice(0, Math.ceil(line.length * clamp((t - start) / (finish - start))));
  }).join("\n").trim() : t >= owStart && t < owEnd ? "Oww." : "";
  const cues = [[0.58, "thought"], [impact, "thump"], [landing, "clink"]];
  const visualTime = fifth ? poseTime(t, t >= landing ? landing : impact) : t;
  const fall = clamp(1 + (visualTime - impact) / (fifth ? toastDropDuration : dropDuration));
  return {
    page: text ? { open: true, speaker: "Melvin", text, index: "memory", complete: false } : { open: false },
    visualTime, fall,
    shadow: fifth ? ease(1 + (visualTime - impact) / 1.15) : fall,
    sounds: cues.filter(([at]) => last < at && t >= at).map(([, cue]) => cue)
  };
}

function sprite(file) {
  const img = new Image();
  img.src = "assets/" + file;
  return img;
}

// A warm, side-on view of the valley before the affliction.
function landscape() {
  const back = document.createElement("canvas");
  back.width = 384;
  back.height = 216;
  const ctx = back.getContext("2d");
  function rect(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  rect("#ecac74", 0, 0, 384, 216);
  rect("#f6c880", 0, 46, 384, 50);
  rect("#ffe29e", 0, 72, 384, 40);
  for (let y = -24; y <= 24; y++) {
    const r = Math.round(Math.sqrt(576 - y * y));
    rect("#fff2bb", 266 - r, 65 + y, r * 2, 1);
  }
  for (const [x, y] of [[40, 49], [100, 33], [240, 55], [300, 42]]) {
    rect("#ffe0a2", x, y, 51, 3);
    rect("#ffe0a2", x + 12, y - 4, 21, 4);
    rect("#ffe0a2", x - 9, y + 6, 27, 2);
  }
  for (let x = 0; x < 384; x += 2) {
    const ridge = Math.round(83 + 11 * Math.sin(x / 31) + 5 * Math.cos(x / 12));
    rect("#bb7a5e", x, ridge, 2, 50);
    const hill = Math.round(107 - 16 * Math.cos(x / 57));
    rect("#7f7041", x, hill, 2, 44);
    rect("#ab913c", x, hill, 2, 5);
  }
  rect("#817633", 0, 126, 384, 90);
  rect("#bd943f", 0, 150, 384, 42);
  rect("#dfb568", 0, 154, 384, 31);
  for (let i = 0; i < 360; i++) {
    const x = i * 83 % 384, y = 128 + i * 37 % 85;
    rect(y > 150 && y < 191 ? "#c89450" : "#cfad4c", x, y, 2 + i % 7, 1);
  }
  for (const y of [113, 126]) {
    rect("#593427", 0, y, 384, 6);
    rect("#bc7a40", 0, y, 384, 2);
  }
  for (let x = 6; x < 384; x += 46) {
    rect("#452e23", x, 106, 9, 36);
    rect("#9c5d37", x + 1, 106, 5, 33);
    rect("#efb562", x, 106, 8, 2);
  }
  return back;
}

export function createMemory(canvas, sound) {
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const back = landscape();
  const shade = ctx.createRadialGradient(192, 108, 50, 192, 108, 195);
  shade.addColorStop(0, "#23132200");
  shade.addColorStop(1, "#231322d0");
  const man = sprite("sprites/melvin.png");
  const mug = sprite("sprites/combat/beer-tankard-game.png");
  const keg = sprite("art-staging/environmental-batch-5/props/brewery-barrel-a.png");
  const oak = sprite("props/valley-oak.png");

  function oval(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function pint(x, y, angle) {
    if (!mug.naturalWidth) return;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.scale(-1, 1);
    ctx.drawImage(mug, -32 * handle.x, -31 * handle.y, 32, 31);
    ctx.restore();
  }
  function valley(t, { fall, shadow }) {
    const hit = t - impact;
    const x = Math.round(42 + 150 * clamp((t - walkStart) / (impact - walkStart)));
    ctx.save();
    if (hit >= 0) ctx.translate(0, Math.round(3 * Math.cos(66 * hit) * Math.exp(-23 * hit)));
    ctx.drawImage(back, 0, 0);
    if (oak.naturalWidth) {
      ctx.drawImage(oak, -53, -16, 120, 160);
      ctx.drawImage(oak, 316, 10, 96, 128);
    }
    if (shadow) oval(192, 171, 52 * shadow, 8 * shadow, "#613324aa");
    if (hit < 0) {
      const frame = frameColumn(true, Math.max(0, t - walkStart) * 0.55);
      const bob = frame % 2 * 2;
      oval(x, 171, 25, 5, "#66352599");
      if (man.naturalWidth) {
        ctx.filter = "sepia(1) saturate(1.6) brightness(1.2)";
        ctx.drawImage(man, frame * 24, ROW.east * 32, 24, 32, x - 36, 78, 72, 96);
        ctx.filter = "none";
      }
      pint(x + 19, 132 - bob, 0);
      ctx.fillStyle = "#382422";
      ctx.fillRect(x + 13, 127 - bob, 12, 12);
      ctx.fillStyle = "#ebb472";
      ctx.fillRect(x + 15, 129 - bob, 8, 7);
    }
    if (fall && keg.naturalWidth) {
      const y = Math.round(-8 + 180 * fall);
      ctx.drawImage(keg, 132, y - 120, 120, 120);
    }
    if (hit >= 0) {
      const arc = clamp(hit / (landing - impact));
      const bounce = clamp((t - landing) / 0.22);
      const px = 211 + arc * 80;
      oval(px + 10, 173, 14, 3, "#66352599");
      pint(px, 132 + 29 * arc - 73 * 4 * arc * (1 - arc) - 9 * 4 * bounce * (1 - bounce), arc * Math.PI * 2);
      for (let i = 0; i < 14; i++) {
        const u = clamp(hit / (0.42 + i % 4 * 0.1));
        oval(192 + (i % 2 ? 1 : -1) * (31 + u * (30 + i * 3)),
          166 - Math.sin(Math.PI * u) * (8 + i % 5 * 5), 13 * (1 - u), 9 * (1 - u), "#ffe0a1");
      }
    }
    ctx.restore();
    ctx.fillStyle = "#342128";
    ctx.fillRect(0, 0, 384, 14);
    ctx.fillRect(0, 202, 384, 14);
  }
  return (t, beat) => {
    for (const cue of beat.sounds) sound(cue);
    ctx.clearRect(0, 0, 384, 216);
    if (t >= memoryEnd) return null;
    const zoom = ease(t / 0.65) * ease((memoryEnd - t) / 0.75);
    const iris = ease((t - 1) / 0.48) * ease((memoryEnd - 0.75 - t) / 0.46);
    ctx.globalAlpha = zoom;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 384, 216);
    ctx.globalAlpha = 1;
    if (zoom > 0.95) {
      for (let i = 0; i < 3; i++) {
        const r = (4 + i * 3) * ease((t - 0.55 - i * 0.12) / 0.15);
        if (!r) continue;
        const x = 236 + i * 16, y = 77 - i * 13;
        oval(x, y, r + 2, r + 2, "#382422");
        oval(x, y, r, r, "#fff1ce");
      }
    }
    if (iris > 0) {
      ctx.save();
      oval(268 - 76 * iris, 51 + 57 * iris, 235 * iris + 10, 235 * iris + 10, "#fff1ce");
      ctx.beginPath();
      ctx.arc(268 - 76 * iris, 51 + 57 * iris, 235 * iris + 5, 0, Math.PI * 2);
      ctx.clip();
      valley(beat.visualTime, beat);
      ctx.restore();
    }
    return zoom;
  };
}
