// Farty's Power Reveal · Claude: the rescue played inside the game.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as R from "../src/claudeReveal.js";
import * as original from "../src/cultistStory.js";
import { ranks, TIMES } from "../src/sim/rescue.js";
import { RESCUE_SFX, RESCUE_CUE } from "../src/audio/sfx.js";
import { campaignById } from "../src/data/campaigns.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { createState } from "../src/sim/state.js";
import { step } from "../src/sim/step.js";
import { snapshot } from "../src/sim/snapshot.js";
import { initMidgame } from "../src/sim/midgame.js";

function begin() { const s = createState(roomForCombatProfile(R.rooms.farty_reveal_claude)); initMidgame(s); R.start(s); R.startAfterFight(s); return s; }
function play(input) {
  const s = begin(), seen = [], cues = new Set(), at = {};
  for (let i = 0; i < 60 * 150 && s.midgame.phase !== "rescue_over"; i++) {
    const phase = s.midgame.phase;
    if (seen.at(-1) !== phase) { seen.push(phase); at[phase] = i; }
    if (phase === "escape") R.finishEscape(s); else if (R.pendingPresentation(s)) assert.ok(R.finishScene(s));
    s.events.length = 0;
    const rescue = !!s.rescue;
    step(s, input(s), 1 / 60);
    for (const e of s.events) { if (e.type === "rescue") cues.add(e.cue); if (rescue) assert.ok(!["hurt", "swing"].includes(e.type), e.type); }
    if (s.rescue) { assert.ok(!s.player.defeated && s.player.hp >= 1); const snap = snapshot(s); snap.company = { actors: s.party }; R.pose(snap, s); assert.ok([snap.company.focus.x, snap.company.focus.y, snap.company.focus.zoom].every(Number.isFinite)); }
  }
  return { s, seen, cues, at };
}
const buttons = s => s.rescue ? { block: s.rescue.prompt?.kind === "hold", attack: s.rescue.prompt?.kind === "press" } : { block: true };
const ORDER = ["rescue_fall", "rescue_arrival", "rescue_hold", "rescue_shield", "rescue_gather", "rescue_blast", "rescue_sweep", "rescue_seal", "rescue_wake", "rescue_end"];

test("both entries exist beside the untouched original", () => {
  const full = campaignById("farty-reveal-claude"), short = campaignById("farty-reveal-claude-short");
  assert.ok(full.sessionOnly && full.development && !full.postDuel); assert.ok(short.postDuel);
  assert.equal(original.rooms.first_cultist_story.rescue, undefined);
  assert.notEqual(original.rooms.first_cultist_story.midgame.maintain, R.rooms.farty_reveal_claude.midgame.maintain);
});
test("played properly it runs in order to the end, with every hood gone and the gate shut", () => {
  const { s, seen, cues, at } = play(buttons);
  assert.deepEqual(seen.filter(p => p.startsWith("rescue")), ORDER);
  assert.ok(s.rescue.hoods.every(h => h.mode === "gone")); assert.equal(s.rescue.door, 1); assert.equal(s.rescue.link, 0); assert.equal(s.rescue.torches, 0);
  assert.ok(s.rescue.pie); assert.equal(s.rescue.jim.down, 0); assert.equal(s.rescue.melvin.down, 0);
  for (const c of cues) { assert.ok(RESCUE_CUE[c], c); for (const n of [RESCUE_CUE[c][0]].flat().filter(Boolean)) assert.ok(existsSync("assets/audio/sfx/" + RESCUE_SFX[n].file), n); }
  assert.ok((at.rescue_end - at.rescue_fall) / 60 < 45);
});
test("it can't be failed: with no buttons at all it still finishes, only slower", () => {
  const { seen } = play(() => ({}));
  assert.deepEqual(seen.filter(p => p.startsWith("rescue")), ORDER);
});
test("the road fills with hoods, inside the clearing and in front of Farty", () => {
  const slots = ranks(); assert.ok(slots.length >= 40);
  for (const [x, y] of slots) assert.ok(x >= 7 && x <= 25 && y > 10 && y < 17);
  assert.ok(TIMES.pie + TIMES.pieDown < TIMES.bolt, "the pie is down before the bolt lands");
});
test("both painted panels keep their recorded lines", () => {
  for (const scene of ["rescue_arrival", "rescue_shield"]) {
    const line = R.rooms.farty_reveal_claude.conversations[scene].lines[0], clip = R.voices.find(v => v.scene === scene && v.text === line.text);
    assert.ok(existsSync(clip.path)); assert.ok(existsSync("assets/plot/cultist/" + R.shots[scene][0] + ".webp"));
  }
});

test("Claude preserves the pre-storm original shared encounter balance and timing",()=>{
 const s=begin();R.beginFight(s);
 assert.equal(s.enemies[0].maxHp,42);
 R.startAfterFight(s);R.finishEscape(s);
 for(let i=0;i<125;i++)step(s,{},1/60);
 assert.deepEqual(s.enemies.map(e=>e.maxHp),[8,10,8]);
 assert.equal(s.midgame.cultistDuels,undefined);
 s.player.invulnerable=true;
 for(let i=0;i<1050&&!s.rescue;i++)step(s,{},1/60);
 assert.ok(s.rescue);assert.ok(s.player.hp>=1);
});
