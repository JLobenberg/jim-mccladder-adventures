import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createFartySfx } from "../src/audio/fartyPants.js";
import { createRoaming, introduction } from "../src/story/roaming.js";
import { roamingPose, swarmPose } from "../src/render/roaming.js";
import { createStory } from "../src/story/story.js";
import { createState, PLAYER_MAX_HP } from "../src/sim/index.js";
import { makeSave, sanitizeSave } from "../src/save/save.js";
import { companyRooms } from "../src/data/company.js";

const sheet = JSON.parse(readFileSync("assets/art-staging/character-animation-batch-7-fart/manifest.json")).sheets[0];
const due = { puff_opened:true, puff_wait:0 };
function run(flags = {}, roll = .6, id = "dry_village") {
  const room = { id, bounds:{ minX:0, minY:0, maxX:80, maxY:64 }, playerStart:{ x:69, y:45 },
    props:[], enemies:[], exits:[], rescuePocket:companyRooms[id].rescuePocket };
  const state = createState(room,{});
  state.party = [{id:"melvin",x:68,y:45},{id:"pants",x:70,y:45}];
  Object.assign(state.player,{vx:1,prevX:68.98});
  const story = createStory({co_friends:true,co_wait:9,...flags});
  const sounds = [], lines = [];
  const tick = createRoaming(state,story,sheet,id=>sounds.push(id),()=>roll);
  function frames(n, blocked=false) {
    let event;
    while (n--) {
      event = tick(.1,blocked);
      const line = event?.caption;
      if (line && !line[1].startsWith("[") && line !== lines.at(-1)) lines.push(line);
    }
    return event;
  }
  function save() {
    return sanitizeSave(JSON.parse(JSON.stringify(makeSave(state,story))),room,PLAYER_MAX_HP).story.flags;
  }
  return {state,story,sounds,lines,frames,save};
}

test("Farty uses three distinct versioned recordings with headroom and one shared roaming voice", () => {
  const clips = [];
  let muted = false, hidden = false;
  const options = {
    isMuted: () => muted, isHidden: () => hidden,
    audioFactory(url) {
      const clip = { url, plays: 0, play() { this.plays++; this.paused = false; }, pause() { this.paused = true; } };
      clips.push(clip);
      return clip;
    }
  };
  const road = createFartySfx(options);
  const scene = createFartySfx({ ...options, releaseFile: sheet.audio.existingDiscreet });
  const files = ["fart-regular-2.wav", "fart-regular-1.wav", "fart-discreet.wav"];
  assert.equal(clips.length, files.length);
  for (const [i, clip] of clips.entries()) {
    const file = "./assets/audio/sfx/farty-pants/" + files[i];
    const wav = readFileSync(file);
    const revision = createHash("sha256").update(wav).digest("hex").slice(0, 8);
    assert.equal(clip.url, file + "?v=" + revision);
    assert.equal(clip.volume, 0.8);
    const data = wav.indexOf("data") + 8;
    let peak = 0;
    for (let j = data; j < data + wav.readUInt32LE(data - 4); j += 2)
      peak = Math.max(peak, Math.abs(wav.readInt16LE(j)));
    assert.ok(peak > 22000 && peak < 24000, files[i]);
  }
  road.play("short");
  road.play("rescue");
  assert.ok(clips[0].paused && !clips[1].paused);
  scene.play("release");
  muted = true;
  assert.equal(scene.play("release"), false);
  muted = false;
  hidden = true;
  assert.equal(road.play("short"), false);
  assert.deepEqual(clips.map(c => c.plays), [1, 1, 1]);
});

test("first walk defers for recruitment, missing companions, menus, threats, farm and idle", () => {
  for (const block of [
    r=>r.story.apply({co_friends:false}), r=>r.state.party.pop(), r=>r.state.party.shift(),
    r=>r.state.player.prevX=69, r=>r.state.room.id="dry_fields", r=>r.state.player.attack={},
    r=>r.state.enemies.push({hp:1,x:67,y:44,mode:"idle"}), r=>r.state.projectiles.push({}),
    r=>r.state.hazards.push({}), r=>r.state.room.exits.push({x:69,y:45,w:1,h:1})
  ]) {
    const r = run();
    block(r);
    r.frames(240);
    assert.deepEqual(r.sounds,[]);
    assert.equal(r.story.get("puff_line"),false);
  }
  const r = run();
  r.frames(200,true);
  r.frames(7);
  r.frames(1,true);
  assert.deepEqual(r.sounds,[]);
  r.frames(210);
  assert.deepEqual(r.sounds,["short"]);
  assert.deepEqual(r.lines,introduction);
  assert.equal(r.save().co_wait,9);
  const loaded = run(r.save());
  loaded.frames(200);
  assert.deepEqual(loaded.sounds,[]);
  assert.equal(loaded.save().puff_opened,true);
});

test("interrupted opener resumes on the same caption without replaying the puff", () => {
  const r = run();
  r.frames(40);
  assert.equal(r.lines.length,2);
  assert.equal(r.frames(1,true),null);
  const loaded = run(r.save());
  loaded.frames(200);
  assert.deepEqual(loaded.lines,introduction.slice(1));
  assert.deepEqual(loaded.sounds,[]);
});

test("only eligible walking consumes a saved cooldown, with one exchange per burst", () => {
  for (const [roll,n] of [[.6,1],[.15,2],[0,3]]) {
    const r = run({...due,puff_wait:120},roll);
    r.frames(501);
    const loaded = run(r.save(),roll);
    loaded.state.player.vx=0;
    loaded.frames(4000);
    assert.equal(loaded.story.get("puff_wait"),r.story.get("puff_wait"));
    loaded.state.player.vx=1;
    loaded.frames(690);
    assert.deepEqual(loaded.sounds,[]);
    loaded.frames(160);
    assert.equal(loaded.sounds.length,n);
    assert.equal(loaded.lines.length,2);
    assert.ok(loaded.story.get("puff_wait")<=300);
    const again = run({...loaded.save(),puff_wait:0},roll);
    again.frames(150);
    assert.notDeepEqual(again.lines,loaded.lines);
  }
  const pair = run(due,0);
  pair.state.party.shift();
  pair.frames(150);
  assert.equal(pair.lines.length,2);
  assert.ok(pair.lines.every(([id])=>id!=="melvin"));
});

test("triple stagger lives in the render pose and cancels immediately", () => {
  const r = run(due,0);
  const before = structuredClone(r.state.player);
  const base = {actors:r.state.party};
  const pose = roamingPose(base,r.frames(32),sheet);
  assert.ok(pose.trip && pose.actors[0].trip && !pose.actors[1].trip);
  assert.equal(roamingPose(base,r.frames(1,true),sheet),base);
  assert.deepEqual(r.state.player,before);
  assert.equal(base.actors[0].trip,undefined);
  const full = run(due,0);
  full.frames(140);
  assert.deepEqual(full.lines[0],["melvin","Okay, that one almost killed me, and I’m already dead."]);
});

test("the Woods swarm leaves combat, rewards and quest foes untouched and only commits at release", () => {
  const forest = flags => run(flags,.6,"dry_forest");
  const r = forest({});
  const s = r.state;
  s.enemies.push({id:"quest",mode:"idle",x:10,y:10,hp:4});
  const before = JSON.stringify(s);
  const scene = r.frames(9);
  assert.equal(scene.kind,"rescue");
  const birds = swarmPose(s.room.rescuePocket,s.player,scene.time);
  assert.equal(birds.length,6);
  assert.ok(birds.every(b=>b.scenic));
  assert.equal(r.frames(1,true),null);
  assert.equal(r.story.get("puff_rescue"),false);
  assert.equal(JSON.stringify(s),before);
  const absent = forest({});
  absent.state.party.pop();
  absent.frames(90);
  assert.deepEqual(absent.sounds,[]);
  const retry = forest(r.save());
  retry.state.enemies=s.enemies;
  const original = JSON.stringify(retry.state);
  retry.frames(42);
  assert.deepEqual(retry.sounds,["rescue"]);
  assert.equal(JSON.stringify(retry.state),original);
  const flags = retry.save();
  assert.equal(flags.puff_rescue,true);
  assert.ok(!flags.puff_opened);
  const loaded = forest(flags);
  loaded.frames(230);
  assert.deepEqual(loaded.sounds,["short"]);
});
