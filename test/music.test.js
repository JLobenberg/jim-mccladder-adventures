import { companyRooms } from "../src/data/company.js";
// Music player logic with a fake audio element (no browser, no sound).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createDungeonPlayer, createMusic, startRegionMusic } from "../src/audio/music.js";
import { createCultistScore, CULTIST_SCORE,CULTIST_ROAD } from "../src/audio/cultistScore.js";
import { ROOMS } from "../src/data/rooms.js";
import { TITLE_MUSIC, PUB_MUSIC, openingMusic } from "../src/data/music.js";

const TRACKS = [
  { id: "a", file: "a.mp3", volume: 0.5, loop: true },
  { id: "b", file: "b.mp3", volume: 1, loop: false }
];
function setup({ muted = false } = {}) {
  const made = [];
  const store = new Map(muted ? [["jim-mccladder.musicMuted", "1"]] : []);
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const audioFactory = (url) => {
    const a = { url, volume: 1, loop: false, paused: true,
      play() { a.paused = false; return Promise.resolve(); }, pause() { a.paused = true; } };
    made.push(a); return a;
  };
  return { made, store, music: createMusic({ tracks: TRACKS, audioFactory, storage, fadeSeconds: 1 }) };
}

test("nothing plays before the first user gesture; unlock() starts the requested track", () => {
  const { music, made } = setup();
  music.play("a");
  assert.equal(made.length, 0, "no audio element created yet");
  assert.equal(music.pendingId, "a");
  music.unlock();
  assert.equal(made.length, 1);
  assert.equal(made[0].paused, false);
  assert.equal(made[0].loop, true);
  assert.equal(made[0].url, "./assets/audio/music/a.mp3");
  assert.equal(music.currentId, "a");
});

test("tracks fade in to their configured volume", () => {
  const { music, made } = setup();
  music.play("a"); music.unlock();
  assert.equal(made[0].volume, 0);
  music.update(0.5);
  assert.ok(Math.abs(made[0].volume - 0.5 * Math.sin(Math.PI / 4)) < 1e-9, "half-way: equal-power curve, sin(45deg) of 0.5");
  music.update(5);
  assert.equal(made[0].volume, 0.5);
});

test("switching tracks crossfades and stops the old one", () => {
  const { music, made } = setup();
  music.play("a"); music.unlock(); music.update(2);
  music.play("b");
  assert.equal(made.length, 2);
  music.update(0.5);
  assert.ok(made[0].volume < 0.5 && made[1].volume > 0, "old fading out, new fading in");
  music.update(2);
  assert.equal(made[0].paused, true, "old track stopped after its fade");
  assert.equal(made[1].paused, false);
  music.play("b"); // same track again: no restart
  assert.equal(made.length, 2);
});

// ---- playlist: alternate tracks with a fade-out, a short silence and a fade-in between them
function listSetup(duration = 100) {
  const made = [];
  const audioFactory = (url) => {
    const a = { url, volume: 1, loop: false, paused: true, currentTime: 0, duration, ended: false,
      play() { a.paused = false; return Promise.resolve(); }, pause() { a.paused = true; } };
    made.push(a); return a;
  };
  const music = createMusic({ tracks: [{ id: "a", file: "a.mp3", volume: 1 }, { id: "b", file: "b.mp3", volume: 1 }], audioFactory, storage: null, fadeSeconds: 1 });
  const tick = (secs) => { for (let i = 0; i < secs * 10; i++) { for (const a of made) if (!a.paused) a.currentTime = Math.min(a.duration, a.currentTime + 0.1); music.update(0.1); } };
  return { made, music, tick };
}

test("playlist: the track fades out near its end, there is a silent gap, then the next fades in", () => {
  const { made, music, tick } = listSetup(100);
  music.playlist(["a", "b"], { fadeOutSeconds: 4, gapSeconds: 2, fadeInSeconds: 3 });
  music.unlock();
  assert.equal(made[0].loop, false, "playlist tracks do not loop");
  tick(50);
  assert.ok(made[0].volume > 0.95, "full volume mid-track");
  tick(47);                                  // 97 s: inside the last 4 s -> fading out
  assert.equal(made.length, 1, "next track not started yet");
  const mid = made[0].volume;
  assert.ok(mid < 0.95 && mid > 0, `fading out (${mid.toFixed(2)})`);
  tick(2);                                   // 99 s: three quarters through the fade
  assert.equal(made.length, 1);
  assert.ok(made[0].volume < 0.45, `nearly gone (${made[0].volume.toFixed(2)})`);
  tick(1.5);                                 // 100.5 s: the fade is over, the 2 s gap has begun
  assert.equal(made.length, 1, "silent gap, nothing new yet");
  assert.ok(made[0].volume < 0.05);
  tick(1);                                   // 101.5 s: still in the gap
  assert.equal(made.length, 1);
  tick(1);                                   // 102.5 s: gap over
  assert.equal(made.length, 2);
  assert.equal(music.currentId, "b");
  assert.ok(made[1].volume < 0.3, "b starts quiet and fades in");
  assert.ok(made[0].volume < 0.05, "a was already silent");
  tick(1.5); const half = made[1].volume;
  tick(4);
  assert.ok(half > 0.05 && half < made[1].volume, "b rises");
  assert.ok(made[1].volume > 0.95, "b is at full volume after the fade-in");
  assert.equal(made[0].paused, true, "a stopped");
});

test("playlist: the two tracks never play loudly at the same time", () => {
  const { made, music, tick } = listSetup(40);
  music.playlist(["a", "b"]);
  music.unlock();
  let worst = 0;
  for (let i = 0; i < 2500; i++) { tick(0.1); const loud = made.filter((a) => !a.paused && a.volume > 0.05).length; worst = Math.max(worst, loud); }
  assert.equal(worst, 1);
  assert.ok(made.length >= 5);
});

test("playlist alternates a, b, a, b ... forever", () => {
  const { made, music, tick } = listSetup(30);
  music.playlist(["a", "b"]);
  music.unlock();
  tick(250);
  const order = made.map((a) => a.url.split("/").pop());
  assert.deepEqual(order.slice(0, 5), ["a.mp3", "b.mp3", "a.mp3", "b.mp3", "a.mp3"]);
});

test("playlist: a track that ends before its duration was known still hands over", () => {
  const { made, music, tick } = listSetup(NaN);
  music.playlist(["a", "b"]);
  music.unlock();
  tick(1);
  made[0].ended = true;
  tick(1);
  assert.equal(music.currentId, "a", "waits out the gap first");
  tick(2);
  assert.equal(music.currentId, "b");
});

test("playlist ids are validated; one id just loops; play() leaves playlist mode", () => {
  const { music, made } = listSetup();
  assert.throws(() => music.playlist(["a", "zzz"]), /unknown music track "zzz"/);
  music.playlist(["a"]); music.unlock();
  assert.equal(made[0].loop, true);
  assert.equal(music.isPlaylist, false);
  music.playlist(["a", "b"]);
  assert.equal(music.isPlaylist, true);
  music.play("b");
  assert.equal(music.isPlaylist, false);
});

test("mute pauses, unmute resumes, and the choice is remembered", () => {
  const { music, made, store } = setup();
  music.play("a"); music.unlock();
  assert.equal(music.toggleMute(), true);
  assert.equal(made[0].paused, true);
  assert.equal(store.get("jim-mccladder.musicMuted"), "1");
  assert.equal(music.toggleMute(), false);
  assert.equal(made[0].paused, false);
  // a fresh player starts muted if it was left muted
  const again = setup({ muted: true });
  again.music.play("a"); again.music.unlock();
  assert.equal(again.made[0].paused, true, "created but not playing while muted");
});

test("hiding the tab pauses music and showing it resumes", () => {
  const { music, made } = setup();
  music.play("a"); music.unlock();
  music.setHidden(true);
  assert.equal(made[0].paused, true);
  music.setHidden(false);
  assert.equal(made[0].paused, false);
});

test("a blocked play() waits for the next gesture instead of failing", async () => {
  const made = [];
  const audioFactory = (url) => { const a = { url, volume: 1, paused: true, play: () => Promise.reject(new Error("NotAllowedError")), pause() {} }; made.push(a); return a; };
  const music = createMusic({ tracks: TRACKS, audioFactory, storage: null });
  music.play("a"); music.unlock();
  await Promise.resolve(); await Promise.resolve();
  assert.doesNotThrow(() => music.unlock()); // the next gesture just retries
});

test("unknown track ids are rejected clearly", () => {
  const { music } = setup();
  assert.throws(() => music.play("nope"), /unknown music track "nope"/);
});

test("regional rotations avoid adjacent takes and reserve the title and tavern themes", () => {
  const { tracks } = JSON.parse(readFileSync("assets/audio/music/manifest.json", "utf8"));
  const theme = tracks.find(t => t.id === TITLE_MUSIC);
  assert.equal(theme.file, "quiet-morning-in-schnitzlefritz.mp3");
  assert.equal(theme.loop, true);
  assert.ok(tracks.some(t => t.id === PUB_MUSIC));
  assert.notEqual(PUB_MUSIC, TITLE_MUSIC);
  assert.notEqual(PUB_MUSIC, companyRooms.dry_arrival.musicPlaylist[0]);
  const used = new Set();
  const song = id => id.replace(/-take-\d+$/, "");
  for (const { id, dungeon, indoor, musicPlaylist: ids } of Object.values({...ROOMS,...companyRooms})) {
    if (dungeon || id === "brewery_dungeon_01") continue;
    if (indoor === "tap") {
      assert.deepEqual(ids, [PUB_MUSIC]);
      used.add(PUB_MUSIC);
      continue;
    }
    assert.ok(ids.every(id => song(id) !== song(PUB_MUSIC)));
    assert.ok(ids.length >= 2);
    assert.equal(new Set(ids).size, ids.length);
    for (const [i, id] of ids.entries()) {
      assert.notEqual(id, TITLE_MUSIC);
      assert.notEqual(song(id), song(ids[(i + 1) % ids.length]));
      used.add(id);
    }
  }
  // The Test 6 Ireland prologue uses dedicated one-track regional loops,
  // verified separately below, rather than the older overworld rotations.
  const irelandThemes = ["ireland-in-the-morning", "a-drunken-morning", "the-hooded-stranger"];
  assert.deepEqual(used, new Set(tracks.filter(t => t !== theme && t.id !== "mr-farty-pants-magnificent-entrance-take-1" && !irelandThemes.includes(t.id)).map(t => t.id)));
});

test("starting gameplay before the audio gesture discards the pending title loop", () => {
  const { music, made } = listSetup();
  music.play("a");
  music.playlist(["b", "a"]);
  music.unlock();
  music.unlock();
  assert.equal(music.currentId, "b");
  assert.equal(made.length, 1);
  assert.equal(made[0].loop, false);
});

test("controller input and mute toggles cannot restart an ended track in the silent gap", () => {
  const { music, made, tick } = listSetup(NaN);
  music.playlist(["a", "b"]);
  music.unlock();
  tick(2);
  made[0].ended = true;
  made[0].play = () => assert.fail("replayed the previous track");
  music.unlock();
  tick(0.1);
  music.unlock();
  music.setMuted(true);
  music.setMuted(false);
  tick(1.9);
  assert.equal(made.length, 1);
  tick(0.2);
  assert.equal(music.currentId, "b");
});

test("an opening reload resumes the song until it finishes in full", () => {
  const { made, music, tick } = listSetup(40);
  music.playlist(["a", "b"], { intro: "b", offset: 12, gapSeconds: 2 });
  assert.equal(music.introTime, 12);
  music.unlock();
  assert.equal(music.currentId, "b");
  assert.equal(made[0].loop, false);
  tick(27);
  assert.equal(made[0].volume, 1);
  assert.ok(music.introTime > 38);
  made[0].ended = true;
  tick(1);
  assert.equal(made.length, 1);
  assert.equal(music.introTime, null);
  tick(1.5);
  assert.equal(music.currentId, "a");
  assert.equal(made.length, 2);
});

test("travel starts each room's first song without waiting for another input", () => {
  const { tracks } = JSON.parse(readFileSync("assets/audio/music/manifest.json", "utf8"));
  for (const room of Object.values({ ...ROOMS, ...companyRooms })) {
    let plays = 0;
    const music = createMusic({ tracks, storage: null, audioFactory: () => ({
      paused: true,
      play() { this.paused = false; plays++; return Promise.resolve(); }
    }) });
    startRegionMusic(music, room);
    assert.equal(music.currentId, room.musicPlaylist[0], room.id);
    assert.equal(plays, 1);
    music.unlock();
    assert.equal(plays, 1);
  }
});

test("a failed regional track gives way to the next song after the gap", () => {
  const { made, music, tick } = listSetup(40);
  startRegionMusic(music, { musicPlaylist: ["a", "b"], musicGap: 1 });
  made[0].error = { code: 4 };
  tick(1.3);
  assert.equal(music.currentId, "b");
});

test("taverns loop the opening song while the opening itself plays once", () => {
  const { tracks } = JSON.parse(readFileSync("assets/audio/music/manifest.json", "utf8"));
  const made = [];
  const music = createMusic({ tracks, storage: null, audioFactory(url) {
    const audio = { url, play() {}, pause() {} };
    made.push(audio);
    return audio;
  } });
  startRegionMusic(music, companyRooms.dry_arrival, { intro: PUB_MUSIC });
  assert.equal(made[0].loop, false);
  startRegionMusic(music, companyRooms.dry_village);
  startRegionMusic(music, companyRooms.dry_tap);
  assert.equal(music.currentId, PUB_MUSIC);
  assert.equal(made.at(-1).url, made[0].url);
  assert.equal(made.at(-1).loop, true);
  assert.equal(music.introTime, null);
  startRegionMusic(music, companyRooms.dry_village);
  assert.equal(music.currentId, companyRooms.dry_village.musicPlaylist[0]);
});

test("an old opening offset cannot leak into exploration, returns or pub visits", () => {
  const resume = { introTime: 17 };
  const arrival = companyRooms.dry_arrival;
  assert.deepEqual(openingMusic(arrival), { intro: PUB_MUSIC, offset: 0 });
  assert.deepEqual(openingMusic(arrival, {}, resume), { intro: PUB_MUSIC, offset: 17 });
  for (const room of Object.values({ ...ROOMS, ...companyRooms })) {
    assert.deepEqual(openingMusic(room, { co_pint: true }, resume), {});
    if (["wild_halls","wild_grove"].includes(room.id)) assert.deepEqual(openingMusic(room, {}, resume), {intro:PUB_MUSIC,offset:17});
    else if (room !== arrival) assert.deepEqual(openingMusic(room, {}, resume), {});
  }
});

test("the pub intro plays once through the fall and never enters the meadow rotation", () => {
  const { tracks } = JSON.parse(readFileSync("assets/audio/music/manifest.json", "utf8"));
  const made = [];
  const music = createMusic({ tracks, storage: null, audioFactory(url) {
    const audio = { url, play() {}, pause() {} };
    made.push(audio);
    return audio;
  } });
  const room = companyRooms.dry_arrival;
  startRegionMusic(music, room, openingMusic(room));
  assert.equal(music.currentId, PUB_MUSIC);
  assert.equal(made[0].loop, false);
  assert.deepEqual(openingMusic(room, { co_pint: true }), {});
  for (const id of [...room.musicPlaylist, room.musicPlaylist[0]]) {
    made.at(-1).ended = true;
    music.update(0.1);
    music.update(10);
    assert.equal(music.currentId, id);
    assert.notEqual(id, PUB_MUSIC);
  }
});

test("a scene can drop the score without restarting playback or changing mute preferences", () => {
  const { music, made, store } = setup();
  music.play("a");
  music.unlock();
  music.update(1, 0);
  assert.equal(made[0].volume, 0);
  assert.equal(made[0].paused, false);
  music.update(0.1, 0.5);
  assert.equal(made[0].volume, 0.25);
  music.update(0.1);
  assert.equal(made[0].volume, 0.5);
  assert.equal(made.length, 1);
  assert.equal(store.size, 0);
});

test("dungeon doors preserve the playing track and playlist position until exit", () => {
  const players = [];
  const enter = createDungeonPlayer(() => {
    const player = setup();
    players.push(player);
    return player.music;
  });
  const { music } = enter("lab", TRACKS);
  startRegionMusic(music, { musicPlaylist: ["a", "b"] });
  const { made } = players[0];
  made[0].ended = true;
  music.update(1);
  music.update(3);
  made[1].currentTime = 27;
  const next = enter("lab", TRACKS);
  assert.equal(next.continuing, true);
  assert.equal(next.music, music);
  assert.equal(next.music.currentId, "b");
  assert.equal(made[1].currentTime, 27);
  assert.equal(made[1].paused, false);
  assert.equal(enter("dry_root", TRACKS).continuing, false);
  assert.equal(made[1].paused, true);
  assert.equal(enter(null, TRACKS).music, null);
  assert.equal(players.length, 2);
});

const exploration = "a-shortcut-through-the-sillywood-take-2";

test("campaign and development dungeons share one score, including the untagged Brewery", async () => {
  const { storyRooms } = await import("../src/data/storyRooms.js");
  const { ORIGINAL, LAST_ROUND } = await import("../src/save/slots.js");
  const { buildWorld, practiceStart } = await import("../src/data/bitterRivals.js");
  const { cellarPreview } = await import("../src/data/cellarRoutes.js");
  const { sandboxRooms } = await import("../src/data/world/sandbox.js");
  const { DUNGEON_TEMPLATES } = await import("../src/data/world/dungeonTemplates.js");
  const { brewhandPilotRooms } = await import("../src/data/world/brewhandPilot.js");
  const { brewhandForkRooms } = await import("../src/data/world/brewhandFork.js");
  const { rangedAimRooms } = await import("../src/data/world/rangedAimTest.js");
  const { dungeonSmash } = await import("../src/data/world/dungeonSmash.js");
  const practice = buildWorld({ story: { flags: { ...practiceStart, tc3_bitter_accepted: true } } }, {}, new Map());
  const worlds = [
    ROOMS, companyRooms, storyRooms(ORIGINAL, { room: "dry_vault" }), storyRooms(ORIGINAL),
    storyRooms(LAST_ROUND), buildWorld(), practice, cellarPreview, sandboxRooms,
    ...DUNGEON_TEMPLATES.map(t => t.rooms), brewhandPilotRooms, brewhandForkRooms,
    rangedAimRooms, [dungeonSmash(17)]
  ];
  for (const world of worlds) {
    for (const room of Object.values(world)) {
      if (room.dungeon || room.id === "brewery_dungeon_01") {
        assert.deepEqual(room.musicPlaylist, [exploration], room.id);
      } else {
        assert.notDeepEqual(room.musicPlaylist, [exploration], room.id);
      }
    }
  }
  assert.deepEqual(practice.dry_tap.musicPlaylist, [PUB_MUSIC]);
  assert.deepEqual(practice.uw_1.musicPlaylist, [exploration]);
  assert.equal(ROOMS.dry_hollow.musicPlaylist[0], "beyond-the-burping-hills-take-2");
});

test("direct entry and the end of the pub intro both loop the full dungeon track", () => {
  const { tracks } = JSON.parse(readFileSync("assets/audio/music/manifest.json", "utf8"));
  const room = companyRooms.wild_halls;
  for (const co_pint of [true, false]) {
    const made = [];
    const music = createMusic({ tracks, storage: null, audioFactory(url) {
      const a = { url, currentTime: 0, duration: 100, paused: true,
        play() { this.paused = false; }, pause() { this.paused = true; } };
      made.push(a);
      return a;
    } });
    startRegionMusic(music, room, openingMusic(room, { co_pint }, { introTime: 14 }));
    if (!co_pint) {
      assert.equal(music.currentId, PUB_MUSIC);
      assert.equal(made[0].loop, false);
      assert.equal(music.introTime, 14);
      made[0].ended = true;
      music.update(0.1);
      music.update(3);
    }
    const loop = made.at(-1);
    assert.equal(music.currentId, exploration);
    assert.equal(loop.url, "./assets/audio/music/" + exploration + ".mp3");
    assert.equal(loop.currentTime, 0);
    assert.equal(loop.loop, true);
    assert.equal(music.introTime, null);
    loop.currentTime = 99;
    music.update(4);
    music.update(4);
    assert.equal(loop.volume, 0.68);
    assert.equal(made.at(-1), loop);
    music.setMuted(true);
    assert.equal(loop.paused, true);
    music.setMuted(false);
    assert.equal(loop.paused, false);
    assert.equal(loop.currentTime, 99);
  }
});

test("in-place Continue carries music through stairs but a fresh launch releases the old player", () => {
  const enter = createDungeonPlayer(() => setup().music);
  const title = enter("lab", TRACKS, false);
  title.music.play("b");
  title.music.unlock();
  startRegionMusic(title.music, { musicPlaylist: ["a"] });
  const next = enter("lab", TRACKS, true);
  assert.equal(next.music, title.music);
  assert.equal(next.music.currentId, "a");
  const fresh = enter("lab", TRACKS, false);
  assert.notEqual(fresh.music, next.music);
  assert.equal(fresh.continuing, false);
});

test("a short pub scene hands off once, and Sillywood still rotates normally in the forest", () => {
  const { tracks } = JSON.parse(readFileSync("assets/audio/music/manifest.json", "utf8"));
  const made = [];
  const music = createMusic({ tracks, storage: null, audioFactory() {
    const audio = { play() {}, pause() {} };
    made.push(audio);
    return audio;
  } });
  const room = companyRooms.wild_halls;
  startRegionMusic(music, room, openingMusic(room));
  // The opening scene can finish before the intro song does.
  music.playlist(room.musicPlaylist);
  assert.equal(music.currentId, exploration);
  assert.equal(music.introTime, null);
  assert.equal(made.at(-1).loop, true);
  const forest = companyRooms.dry_forest;
  startRegionMusic(music, forest);
  assert.ok(forest.musicPlaylist.includes(exploration));
  for (const id of forest.musicPlaylist) {
    assert.equal(music.currentId, id);
    assert.equal(made.at(-1).loop, false);
    made.at(-1).ended = true;
    music.update(0.1);
    music.update(3);
  }
  assert.equal(music.currentId, forest.musicPlaylist[0]);
});

test("steady music skips identical volume writes while fades, ducking and resume keep their levels", () => {
  const {music,made}=setup();
  music.unlock();music.play("a");
  const track=made[0],writes=[];
  let level=track.volume;
  Object.defineProperty(track,"volume",{get:()=>level,set:v=>{writes.push(v);level=v;}});
  music.update(.5);music.update(.5);
  for(let i=0;i<1800;i++)music.update(1/60);
  music.update(0,.5);music.update(1,.5);
  music.setMuted(true);music.update(1,.5);
  music.setHidden(true);music.setMuted(false);
  assert.ok(track.paused);
  music.setHidden(false);music.update(0);
  assert.equal(track.paused,false);
  assert.deepEqual(writes,[Math.sin(Math.PI/4)*.5,.5,.25,.5]);
  music.play("b");music.update(1);
  assert.equal(level,0);
  assert.equal(track.paused,true);
  assert.equal(made[1].volume,1);
});

test("Test 6 carries the Valley mix through doors, rotates on returns and drops scene cues", async () => {
  const { buildTrial } = await import("../src/data/goneToIreland/index.js");
  const w=buildTrial(), audio=[];
  const tracks=[...new Set([TITLE_MUSIC,...Object.values(w).flatMap(r=>r.musicPlaylist||[])])].map(id=>({id,file:id}));
  const shell=createDungeonPlayer(options=>createMusic({...options,storage:null,audioFactory:url=>{
    const a={url,paused:true,play(){this.paused=false;},pause(){this.paused=true;}};
    audio.push(a);return a;
  }}));
  function visit(room,carry=true){
    const ids=w[room].musicPlaylist;
    const entry=shell("test6:"+ids.join(","),tracks,carry,ids);
    if(!entry.continuing)startRegionMusic(entry.music,w[room],{},entry.previous);
    assert.equal(audio.filter(a=>!a.paused).length,1);
    return entry.music;
  }
  const prison=visit("prison_block",false);
  prison.play(PUB_MUSIC);
  const house=visit("tr_house");
  assert.equal(house.currentId,exploration);
  assert.equal(visit("tr_goods"),house);
  assert.equal(visit("last_threshold"),house);
  const valley=visit("dry_arrival");
  audio.at(-1).currentTime=33;
  for(const id of ["dry_crossing","dry_village","dry_office","dry_cottage_east"])assert.equal(visit(id),valley);
  assert.equal(audio.at(-1).currentTime,33);
  assert.equal(visit("dry_tap").currentId,PUB_MUSIC);
  const back=visit("dry_village");
  assert.equal(back.currentId,w.dry_village.musicPlaylist[1]);
  back.setMuted(true);
  assert.ok(audio.every(a=>a.paused));
  back.setMuted(false);
  assert.equal(visit("dry_forest").currentId,w.dry_forest.musicPlaylist[0]);
  assert.equal(visit("uw_1"),visit("uw_2"));
  assert.equal(visit("dry_forest").currentId,w.dry_forest.musicPlaylist[1]);
  const trade=visit("trade_square");
  assert.equal(trade.currentId,w.trade_square.musicPlaylist[0]);
  assert.equal(visit("trade_pub").currentId,PUB_MUSIC);
  assert.equal(visit("trade_square").currentId,w.trade_square.musicPlaylist[1]);
  assert.equal(visit("dry_arrival",false).currentId,w.dry_arrival.musicPlaylist[0]);
});

test("Test 6 plays the dedicated waking and Ireland village themes without leaking into the pub or earlier editions", async () => {
  const { buildTrial } = await import("../src/data/goneToIreland/index.js");
  const { buildTrial: oldCampaign } = await import("../src/data/test5/index.js");
  const w = buildTrial(), old = oldCampaign();
  assert.deepEqual(w.ie_home.musicPlaylist, ["a-drunken-morning"]);
  assert.deepEqual(w.ie_village.musicPlaylist, ["ireland-in-the-morning"]);
  for (const room of Object.values(old)) {
    for (const id of ["a-drunken-morning", "ireland-in-the-morning"]) assert.ok(!room.musicPlaylist?.includes(id));
  }
  const { tracks } = JSON.parse(readFileSync("assets/audio/music/manifest.json", "utf8"));
  for (const id of [...w.ie_home.musicPlaylist, ...w.ie_village.musicPlaylist]) {
    const t = tracks.find(t => t.id === id);
    assert.ok(t.loop);
    assert.ok(readFileSync("assets/audio/music/" + t.file).length > 100000);
  }
  const audio = [];
  const shell = createDungeonPlayer(options => createMusic({...options, storage: null, audioFactory(url) {
    const a = { url, paused: true, play(){this.paused=false;}, pause(){this.paused=true;} };
    audio.push(a); return a;
  }}));
  for (const room of [w.ie_home, w.ie_village, w.ie_home, w.ie_village, w.prison_block]) {
    const ids = room.musicPlaylist;
    const entry = shell("test6:" + ids.join(","), tracks, true, ids);
    if (!entry.continuing) startRegionMusic(entry.music, room, openingMusic(room, {}), entry.previous);
    const expected = room.id === "prison_block" ? PUB_MUSIC : ids[0];
    assert.equal(entry.music.currentId, expected, room.id);
    assert.equal(audio.filter(a => !a.paused).length, 1);
    assert.equal(audio.at(-1).loop, room.id !== "prison_block");
  }
});


test("connected Stranger score starts on first meeting, plays one track through fight and approved film until exit",()=>{
 const made=[];let muted=false;
 const music=createMusic({tracks:[...CULTIST_ROAD.map(id=>({id,file:id+".mp3",volume:.66,loop:true})),{id:CULTIST_SCORE,file:"boss.mp3",volume:.66,loop:true}],storage:null,
 audioFactory(url){const a={url,paused:true,play(){this.paused=false;},pause(){this.paused=true;}};made.push(a);return a;}});
 const score=createCultistScore(music);
 function tick(phase, seconds=2) {for(let i=0;i<seconds*10;i++)music.update(.1,score.update(phase,.1));}
 tick("road");tick("road_clear");assert.equal(music.currentId,CULTIST_ROAD[0]);assert.ok(Math.abs(made[0].volume-.66*.4)<1e-8);tick("approach");assert.equal(made.length,1);assert.equal(music.currentId,CULTIST_ROAD[0]);assert.equal(made[0].volume,.66);
 tick("meeting");assert.equal(made.length,2);assert.equal(music.currentId,CULTIST_SCORE);
 assert.ok(made[0].paused);assert.ok(made[1].loop);assert.ok(Math.abs(made[1].volume-.66*.4)<1e-8);
 tick("fight");assert.equal(made.length,2);assert.equal(made[1].volume,.66);
 // Retry in fight and mute/unmute may not duplicate the loop.
 tick("fight");music.setMuted(true);assert.ok(made[1].paused);
 music.setMuted(false);assert.equal(made[1].paused,false);assert.equal(made.length,2);
 tick("escape");assert.ok(Math.abs(made[1].volume-.66*.4)<1e-8);
 tick("quiet");assert.equal(made[1].paused,false);assert.equal(music.currentId,CULTIST_SCORE);assert.ok(Math.abs(made[1].volume-.66*.18)<1e-8);
 tick("escalation");assert.equal(made.length,2);assert.equal(made[1].volume,.66); tick("handoff");assert.equal(made.length,2);assert.ok(Math.abs(made[1].volume-.66*.6)<1e-8);
 assert.equal(made.filter(a=>!a.paused).length,1);
 score.stop();tick("handoff");music.unlock();music.setHidden(false);music.setMuted(false);
 assert.equal(music.currentId,null);assert.ok(made.every(a=>a.paused));
});

test("explicit stopping clears pre-gesture and fading tracks so unlock cannot restart the score",()=>{
 const {music,made}=setup();
 music.play("a");music.stop();music.unlock();assert.equal(made.length,0);
 music.play("a");music.update(2);music.play("b");music.stop();
 assert.equal(music.currentId,null);assert.ok(made.every(a=>a.paused));
 music.setMuted(false);music.setHidden(false);music.unlock();assert.ok(made.every(a=>a.paused));
});

test("music slider persists independently and scales fades and dialogue ducking", () => {
  const {music,made,store}=setup();
  music.play("a"); music.unlock(); music.update(2,.4);
  music.setVolume(.25);
  assert.equal(music.volume,.25);
  assert.equal(made[0].volume,.05);
  assert.equal(store.get("jim-mccladder.musicVolume"),"0.25");
  assert.equal(store.has("jim-mccladder.musicMuted"),false);
  music.setVolume(0);
  assert.equal(made[0].volume,0);
  assert.equal(made[0].paused,false,"zero volume does not restart or mute the game");
  music.setVolume(.5); music.play("b"); music.update(.5,.4);
  assert.ok(made.every(a=>a.volume>0 && a.volume<.21));
  const next=createMusic({storage:{getItem:k=>store.get(k)??null}});
  assert.equal(next.volume,.5);
  assert.equal(next.muted,false);
});
