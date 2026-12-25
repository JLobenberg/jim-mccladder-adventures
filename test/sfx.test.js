// Dialogue chimes: preloading, volume, mute, single voice, edge detection (fake audio, no browser).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSfx, createWritingCue, dialogueSound, DIALOGUE_SFX } from "../src/audio/sfx.js";

function setup(opts = {}) {
  const made = [];
  const audioFactory = (url) => {
    const a = { url, volume: 1, currentTime: 0, paused: true, plays: 0, loads: 0, preload: "",
      load() { a.loads++; }, play() { a.paused = false; a.plays++; return Promise.resolve(); }, pause() { a.paused = true; } };
    made.push(a); return a;
  };
  return { made, sfx: createSfx({ audioFactory, ...opts }) };
}

test("dialogue sounds preload at 40% volume with only page advance boosted by 6 dB", () => {
  const { made } = setup();
  assert.deepEqual(made.map((a) => a.url.split("/").pop()), ["dialogue-open.wav", "dialogue-close.wav", "dialogue-advance.wav", "dialogue-move.wav", "dialogue-select.wav", "menu-move.wav", "menu-select.wav", "dialogue-write.wav", "campaign-start.wav"]);
  for (const a of made) { assert.equal(a.preload, "auto"); assert.equal(a.loads, 1); assert.equal(a.volume, a.url.endsWith("dialogue-advance.wav") ? 0.8 : 0.4); assert.equal(a.plays, 0); }
});

test("the sound files named in the code exist and are nonempty", () => {
  for (const d of Object.values(DIALOGUE_SFX)) { const f = typeof d === "string" ? d : d.file; assert.ok(readFileSync(new URL(`../assets/audio/sfx/${f}`, import.meta.url)).length > 1000, f); }
});

test("play starts the named sound from the beginning, once per call", () => {
  const { made, sfx } = setup();
  made[0].currentTime = 0.3;
  assert.equal(sfx.play("open"), true);
  assert.equal(made[0].plays, 1);
  assert.equal(made[0].currentTime, 0);
  assert.equal(made[1].plays, 0);
  assert.equal(sfx.play("nope"), false);
});

test("muted (the music mute) and a hidden tab silence it", () => {
  let muted = true, hidden = false;
  const { made, sfx } = setup({ isMuted: () => muted, isHidden: () => hidden });
  assert.equal(sfx.play("open"), false);
  assert.equal(sfx.play("advance"), false);
  muted = false; hidden = true;
  assert.equal(sfx.play("open"), false);
  assert.equal(sfx.play("advance"), false);
  assert.equal(made[2].plays, 0);
  hidden = false;
  assert.equal(sfx.play("open"), true);
  assert.equal(made[0].plays, 1);
});

test("rapid transitions never overlap: starting one stops the other", () => {
  const { made, sfx } = setup();
  sfx.play("open");
  sfx.play("close");
  assert.equal(made[0].paused, true, "open was cut off");
  assert.equal(made[1].paused, false);
  sfx.play("open");
  assert.equal(made[1].paused, true);
  assert.equal(made[0].paused, false);
  assert.equal(made.filter((a) => !a.paused).length, 1);
});

test("a blocked play() (no gesture yet) is swallowed", async () => {
  const a = { volume: 1, currentTime: 0, pause() {}, play() { return Promise.reject(new Error("NotAllowedError")); } };
  const sfx = createSfx({ sounds: { open: "x.wav" }, audioFactory: () => a });
  assert.equal(sfx.play("open"), true);
  await new Promise((r) => setTimeout(r, 0)); // no unhandled rejection
});

test("setVolume clamps and applies to every clip", () => {
  const { made, sfx } = setup();
  sfx.setVolume(2); assert.equal(sfx.volume, 1);
  assert.ok(made.every(a => a.volume === 1));
  sfx.setVolume(0.25);
  sfx.play("advance");
  for (const a of made) assert.equal(a.volume, a.url.endsWith("dialogue-advance.wav") ? 0.5 : 0.25);
});

test("dialogueSound fires only on the frame the box appears or disappears", () => {
  const frames = [false, false, true, true, true, false, false, true, false];
  const heard = [];
  let was = false;
  for (const open of frames) { const s = dialogueSound(was, open); was = open; if (s) heard.push(s); }
  assert.deepEqual(heard, ["open", "close", "open", "close"]);
});

test("advance, choice-move and select ticks have their own voices and never cut the open/close chimes", () => {
  const { made, sfx } = setup();
  sfx.play("open"); sfx.play("advance"); sfx.play("move");
  assert.equal(made[0].paused, false, "open keeps playing");
  assert.equal(made.filter((a) => !a.paused).length, 3);
  sfx.play("select"); // shares the tick voice with advance: replaces it rather than stacking
  assert.equal(made[2].paused, true);
  assert.equal(made[4].paused, false);
});

test("menu sounds exist, are separate voices, and preload with the rest", () => {
  const { made, sfx } = setup();
  assert.ok(made.some((a) => a.url.endsWith("menu-move.wav")) && made.some((a) => a.url.endsWith("menu-select.wav")));
  sfx.play("menumove"); sfx.play("menuselect");
  assert.equal(made.filter((a) => !a.paused).length, 2, "a press doesn't cut the move tick");
  assert.notEqual(DIALOGUE_SFX.menuselect.file, DIALOGUE_SFX.menumove.file);
});

test("writing ticks follow new letters, with no burst on skip, redraw or page change", () => {
  const cue = createWritingCue();
  const page = (text, index = 0, complete = false) => ({ open: true, index, complete, text });
  assert.equal(cue({ open: false }, 0), false);
  assert.equal(cue(page("H"), 10), false);
  assert.equal(cue(page("Hello"), 135), true);
  assert.equal(cue(page("Hello!"), 150), false);
  assert.equal(cue(page("Hello! "), 300), false);
  assert.equal(cue(page("Hello! Jim"), 330), true);
  assert.equal(cue(page("Hello! Jim"), 600), false);
  assert.equal(cue(page("Hello! Jim and Melvin", 0, true), 700), false);
  assert.equal(cue(page("Next", 1), 900), false);
  assert.equal(cue(page("Next line", 1), 1050), true);
  assert.equal(cue({ open: false }, 1100), false);
});
