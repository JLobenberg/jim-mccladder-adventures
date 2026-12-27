// Dialogue chimes: preloading, volume, mute, single voice, edge detection (fake audio, no browser).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSfx, createWritingCue, dialogueSound, DIALOGUE_SFX, STAGE_SFX, ITEM_SFX, FART_SFX, FARTY_COMBAT_SFX, createKnockSequence } from "../src/audio/sfx.js";

function setup(opts = {}) {
  const made = [];
  const audioFactory = (url) => {
    const a = { url, volume: 1, currentTime: 0, paused: true, plays: 0, loads: 0, preload: "",
      load() { a.loads++; }, play() { a.paused = false; a.plays++; return Promise.resolve(); }, pause() { a.paused = true; } };
    made.push(a); return a;
  };
  return { made, sfx: createSfx({ audioFactory, ...opts }) };
}

test("dialogue sounds preload at 40% volume with understated UI-specific gains", () => {
  const { made } = setup();
  assert.deepEqual(made.map((a) => a.url.split("/").pop()), ["dialogue-open.wav", "dialogue-close.wav", "dialogue-advance.wav", "dialogue-move.wav", "dialogue-select.wav", "menu-move.wav", "menu-select.wav", "dialogue-write.wav", "campaign-start.wav"]);
  for (const a of made) { assert.equal(a.preload, "auto"); assert.equal(a.loads, 1); assert.equal(a.volume, .4 * Object.values(DIALOGUE_SFX)[made.indexOf(a)].gain); assert.equal(a.plays, 0); }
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
  assert.ok(made.every((a,i) => a.volume === Math.min(1,Object.values(DIALOGUE_SFX)[i].gain)));
  sfx.setVolume(0.25);
  sfx.play("advance");
  for (const a of made) assert.equal(a.volume, .25 * Object.values(DIALOGUE_SFX)[made.indexOf(a)].gain);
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


test("generated cue paths are WAVs with distinct four-fart samples and single-knock timing",()=>{
  for(const defs of [DIALOGUE_SFX,STAGE_SFX,ITEM_SFX,FART_SFX,FARTY_COMBAT_SFX])for(const d of Object.values(defs)){
    const bytes=readFileSync(new URL("../assets/audio/sfx/"+d.file,import.meta.url));
    assert.equal(bytes.toString("ascii",0,4),"RIFF");
    assert.equal(bytes.readUInt16LE(22),1);
    assert.equal(bytes.readUInt32LE(24),22050);
    assert.equal(bytes.readUInt16LE(34),16);
  }
  assert.equal(new Set(Object.values(FART_SFX).map(x=>x.file)).size,4);
  assert.match(FARTY_COMBAT_SFX.swing.file,/wind-staff-swing/);
  assert.match(FARTY_COMBAT_SFX.launch.file,/wind-blast-launch/);
  const heard=[], timers=[], cleared=[];
  const q=createKnockSequence({play:n=>heard.push(n)},{setTimer:(cb,ms)=>{timers.push({cb,ms});return ms;},clearTimer:id=>cleared.push(id)});
  q.play("knock");assert.deepEqual(heard,["knock"]);assert.deepEqual(timers.map(x=>x.ms),[200,720]);
  timers[0].cb();timers[1].cb();assert.deepEqual(heard,["knock","knock","knock"]);
  q.play("answer");q.stop();assert.deepEqual(cleared,[200,720,200,720]);
});

test("effects master scales authored gains without changing base mix or music", async () => {
  const {createVolumePreference,EFFECTS_LEVEL_KEY}=await import("../src/audio/levels.js");
  const saved=new Map(), storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
  const master=createVolumePreference(EFFECTS_LEVEL_KEY,storage);
  const {made,sfx}=setup({master});
  sfx.play("open"); master.set(.25);sfx.refreshVolume();
  assert.equal(made[0].volume,.4*.75*.25);
  assert.equal(sfx.volume,.4);
  master.set(0);sfx.play("advance");
  assert.equal(made[2].volume,0);
  assert.equal(createVolumePreference(EFFECTS_LEVEL_KEY,storage).value,0);
  assert.equal(saved.has("jim-mccladder.musicVolume"),false);
  master.set(2);assert.equal(master.value,1);
});
