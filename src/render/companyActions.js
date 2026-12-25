import { pieBanter } from "../data/companyLines.js";

// The supplied sheets use the original pie scene's line numbers. Reuse
// the first belly laugh for the stiff drink, then resume the old cues.
export function artLine(scene, line) {
  if (scene !== "pies" || line < 11) return line;
  if (line < 11 + pieBanter.length) return line === 12 ? 4 : -1;
  return line - pieBanter.length;
}

// Dialogue time is local to a source line, independent of its page breaks.
// Hold the last pose while reading. Laughter gets two beats before settling.
export function dialogueFrame(sheet, scene, line, seconds) {
  line = artLine(scene, line);
  const cue = sheet?.sceneCues[scene];
  if (!cue) return null;
  let ms = Math.round(seconds * 1000);
  if (Array.isArray(cue)) {
    if (!cue.includes(line)) return null;
    const duration = sheet.durationsMs.reduce((sum, n) => sum + n, 0);
    if (ms >= duration * 2) return null;
    return onceFrame(sheet.durationsMs, ms % duration);
  }
  const frames = cue[line]?.frames;
  if (!frames) return null;
  for (const frame of frames) {
    ms -= sheet.durationsMs[frame];
    if (ms < 0) return frame;
  }
  return frames.at(-1);
}

export function drinkPose(sheet, line, seconds) {
  // Rest with the same grip through the creak and trapdoor fall.
  const frame = dialogueFrame(sheet, "pint", line, seconds) ?? sheet.frameCount - 1;
  const a = sheet.attachment;
  const [x, y] = a.gripFramePx[frame];
  const [w, h] = a.openingActorDrawSizePx;
  return {
    frame,
    x: (x * w) / sheet.frameSize[0] - w / 2,
    y: 51 + (h * y) / sheet.frameSize[1],
    angle: (a.rotationDegrees[frame] * Math.PI) / 180
  };
}

// The simulation already landed the hit on tick 18.
export function punchFrame(sheet, swing) {
  if (!(swing > 0) || !sheet) return null;
  let elapsed = sheet.sceneCues.partySwing.countdownTicks - swing;
  for (const [frame, ticks] of sheet.frameTicks.entries()) {
    if (elapsed < ticks) return frame;
    elapsed -= ticks;
  }
  return null;
}

export function onceFrame(durations, ms) {
  if (ms < 0) return null;
  for (const [frame, duration] of durations.entries()) {
    ms -= duration;
    if (ms < 0) return frame;
  }
  return null;
}

// One instance per source line. No timers that can outlive skipped dialogue.
export function createFartCue(sheet, scene, line, play) {
  if (!sheet?.sceneCues[scene]?.includes(artLine(scene, line))) return null;
  let released = false;
  return seconds => {
    const ms = Math.round(seconds * 1000);
    const frame = onceFrame(sheet.durationsMs, ms);
    if (frame === null) return null;
    if (!released && frame >= sheet.releaseFrame) {
      released = true;
      play();
    }
    const cloud = onceFrame(sheet.effects.durationsMs, ms - sheet.releaseAtMs);
    return { action: sheet.id, frame, cloud };
  };
}

export function cloudPose(sheet, row, frame) {
  const face = sheet.rows[row];
  const [x, y] = sheet.effects.emitterFramePx[face];
  const [dx, dy] = sheet.effects.rearDirection[face];
  const drift = 7 + frame * 3;
  return {
    x: x - sheet.anchor[0] + dx * drift,
    height: sheet.anchor[1] - y - dy * drift + frame * 2,
    order: dy > 0 ? 1 : -1
  };
}
