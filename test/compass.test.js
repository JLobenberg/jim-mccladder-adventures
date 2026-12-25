import test from "node:test";
import assert from "node:assert/strict";
import { createStory } from "../src/story/story.js";
import { companyObjective } from "../src/story/company.js";
import { dryObjective } from "../src/story/dryValley.js";
import { buildLastRound, roundGoal } from "../src/data/lastRound.js";
import { companyRooms } from "../src/data/company.js";
import { ROOMS } from "../src/data/rooms.js";
import { objectiveCue } from "../src/story/ledgerCompass.js";
import { roundGoal as test4Goal } from "../src/data/test4.js";
import { createObjectiveCompass } from "../src/ui/objectiveCompass.js";

const round = buildLastRound();
const roundCue = (story, id, pad = false) => objectiveCue(round, round[id], story, roundGoal(story, round[id], pad));
const oldCue = (story, id) => objectiveCue(companyRooms, companyRooms[id], story, companyObjective(story, id));
const bridge = { co_first: true, co_seal: true, co_assist: true };

test("Last Round routes each authored step independently of Nell and stops after supper", () => {
  const story = createStory({ track_nell: true, nell_ledger: true, dock_trail: true });
  for (const [id, room] of [
    ["co_first", "dry_arrival"], ["co_seal", "dry_arrival"], ["co_assist", "dry_crossing"],
    ["co_publican", "dry_tap"], ["co_friends", "dry_village"], ["co_recipe", "dry_fields"],
    ["co_route", "dry_office"], ["round_hops", "dry_forest"], ["round_water", "dry_forest"],
    ["co_manifest", "uw_1"], ["co_brew", "dry_village"], ["round_offering", "dry_forest"],
    ["co_supper", "dry_tap"]
  ]) {
    const before = story.toJSON();
    const cue = roundCue(story, "dry_village");
    assert.equal(cue?.key, "main:" + id + ":" + room);
    const local = roundCue(story, room);
    assert.ok(local.search && local.key === cue.key && !("x" in local) && !("y" in local));
    assert.deepEqual(story.toJSON(), before);
    story.apply({ [id]: true });
  }
  assert.equal(roundCue(story, "dry_tap"), null);
});

test("the Dry Tap trip keeps one identity across clues, controls, intervening rooms and arrival", () => {
  const story = createStory(bridge);
  const door = roundCue(story, "dry_village");
  assert.deepEqual([door.x, door.y, door.label], [14, 14, "The Dry Tap"]);
  story.apply({ co_tap: true, round_tasting: true, round_linen: true, visited_dry_village: true });
  assert.deepEqual(roundCue(story, "dry_village", true), door);
  const road = roundCue(story, "dry_crossing");
  assert.equal(road.key, door.key);
  assert.equal(road.room, "dry_village");
  assert.equal(road.label, door.label);
  assert.equal(roundCue(story, "dry_tap").key, door.key);
  story.apply({ co_publican: true });
  const out = roundCue(story, "dry_tap");
  assert.notEqual(out.key, door.key);
  assert.equal(out.room, "dry_village");
  assert.equal(out.y, round.dry_tap.exits[0].y);
});

test("Underworks guidance follows unlocked floors, then the hoist and the return road", () => {
  const story = createStory({ ...bridge, co_publican: true, co_friends: true, co_recipe: true,
    co_route: true, round_water: true, round_hops: true });
  const cue = id => roundCue(story, id);
  assert.equal(cue("dry_forest").room, "uw_1");
  assert.ok(cue("uw_1").search);
  story.apply({ uw_twin: true });
  assert.equal(cue("uw_1").room, "uw_2");
  assert.ok(cue("uw_2").search);
  story.apply({ uw_regulator: true });
  assert.equal(cue("uw_2").room, "uw_3");
  assert.ok(cue("uw_3").search);
  story.apply({ uw_seal: true });
  assert.equal(cue("uw_3").room, "uw_1");
  assert.equal(cue("uw_3").y, round.uw_3.interactables.find(i => i.id === "uw_hoist").y);
  assert.equal(cue("uw_2").room, "uw_1");
  story.apply({ co_manifest: true });
  assert.equal(cue("uw_1").room, "dry_forest");
  assert.equal(cue("dry_forest").room, "dry_village");
});

test("locked and concealed passages never get a direction, even with a stale objective", () => {
  const story = createStory();
  const cue = room => objectiveCue(round, round.dry_village, story, { navigation: { id: "trip", room } });
  for (const id of ["dry_office", "dry_forest", "uw_1", "dry_fields", "missing"]) assert.equal(cue(id), null);
  const door = round.dry_village.interactables.find(i => i.id === "dry_tap");
  const village = { ...round.dry_village, interactables: [{ ...door, revealWhen: "hidden" }] };
  assert.equal(objectiveCue(round, village, story, { navigation: { id: "pub", room: "dry_tap" } }), null);
  assert.equal(objectiveCue(round, village, story, null), null);
  assert.equal(objectiveCue(round, village, story, { test: true }), null);
});

test("Wild Labyrinth stays neutral for local puzzles, then uses the stairs and unlocked Echo arch", () => {
  const story = createStory({ wl_seen_hub: true, wl_stone: true });
  assert.ok(roundCue(story, "wild_halls").search);
  story.apply({ wl_flame: true });
  const step = roundCue(story, "wild_halls");
  assert.deepEqual([step.x, step.y], [65, 53]);
  assert.equal(roundCue(story, "wild_depths").key, step.key);
  assert.ok(roundCue(story, "wild_depths").search);
  story.apply({ wl_echo: true });
  const arch = round.wild_depths.interactables.find(i => i.id === "wl_arch");
  assert.equal(roundCue(story, "wild_depths").y, arch.y);
  assert.ok(roundCue(story, "wild_halls").search);
});

test("backtracking the original Labyrinth does not select an earlier quest", () => {
  const story = createStory({ wild_stone: true, wild_clear: true });
  const goal = oldCue(story, "wild_fork");
  assert.ok(goal.search);
  assert.equal(oldCue(story, "wild_grove").key, goal.key);
  assert.equal(oldCue(story, "wild_grove").room, "wild_pass");
  assert.equal(oldCue(story, "wild_pass").room, "wild_fork");
});

test("older quests use the existing pub, ledger, dock and Dry Valley routes", () => {
  const story = createStory({ ...bridge, co_chicken: true, co_affliction: true, co_walk: true });
  assert.equal(oldCue(story, "dry_village").room, "dry_tap");
  story.apply({ co_publican: true, co_friends: true });
  assert.equal(oldCue(story, "dry_village").room, "dry_office");
  story.apply({ co_knocking: true, nell_trail: true, track_nell: true });
  const goal = { ...companyObjective(story, "dry_village"), navigation: { id: "pub", room: "dry_tap" } };
  assert.equal(objectiveCue(companyRooms, companyRooms.dry_village, story, goal).room, "dry_forest");
  assert.ok(oldCue(story, "dry_root").search);
  story.apply({ track_nell: false });
  assert.equal(objectiveCue(companyRooms, companyRooms.dry_village, story, goal).room, "dry_tap");
  assert.equal(oldCue(story, "dry_village"), null);
  story.apply({ track_nell: true, nell_ledger: true, root_done: true });
  assert.equal(oldCue(story, "dry_vault").room, "dry_dock");
  story.apply({ dock_trail: true });
  assert.equal(oldCue(story, "dry_dock"), null);
  const valley = createStory({ dry_hens: true, dry_guide: true });
  const home = ROOMS.dry_meadow;
  assert.equal(objectiveCue(ROOMS, home, valley, dryObjective(valley, home.id)).room, "schnitzelfritz_01");
});

test("only a real destination or authored local search can produce a compass cue", () => {
  const village = round.dry_village;
  const story = createStory(bridge);
  const get = navigation => objectiveCue(round, village, story, { navigation });
  assert.equal(get({ id: "missing", label: "Nearby" }), null);
  assert.equal(get({ id: "missing", room: "unknown", label: "Nearby" }), null);
  assert.equal(get({ id: "locked", room: "dry_office" }), null);
  assert.equal(objectiveCue(round, village, story, { complete: true, navigation: { room: "dry_tap" } }), null);
  const broken = { ...village, exits: [], interactables: [{ door: { room: "dry_tap" } }] };
  assert.equal(objectiveCue(round, broken, story, { navigation: { room: "dry_tap" } }), null);
});

function compassStage() {
  const ownerDocument = {
    createElement() {
      const attributes = new Map();
      return {
        style: {}, classList: {
          toggle(name, on) { this[name] = on; }
        },
        append(...children) { this.children = children; },
        setAttribute: (name, value) => attributes.set(name, value),
        getAttribute: name => attributes.get(name),
        removeAttribute: name => attributes.delete(name)
      };
    }
  };
  const wallet = { before(icon) { icon.parentElement = this.parentElement; }, parentElement: {} };
  return { ...ownerDocument.createElement(), ownerDocument, wallet,
    querySelector(selector) { return selector === ".wallet" ? wallet : null; },
    append(child) { this.children = [child]; child.parentElement = this; }
  };
}

test("Adventure keeps its full compass label between objective updates", () => {
  const stage = compassStage();
  const story = createStory(bridge);
  const room = round.dry_village;
  const compass = createObjectiveCompass(stage, round, room, story, () => roundGoal(story, room));
  const [root] = stage.children;
  const [arrow, label] = root.children;
  const player = { x: 24, y: 20 };
  let now = 1;
  const draw = (obscured = false) => compass.draw(player, obscured, now);
  draw();
  assert.match(root.getAttribute("aria-label"), /The Dry Tap.*northwest/);
  assert.equal(label.textContent, "The Dry Tap");
  const direction = arrow.style.transform;
  now += 60000;
  draw();
  assert.ok(!root.hidden && !root.classList.compact && !root.classList.collapsible);
  assert.equal(label.textContent, "The Dry Tap");
  player.x = 8;
  draw();
  assert.notEqual(arrow.style.transform, direction);
  assert.match(root.getAttribute("aria-label"), /The Dry Tap.*northeast/);
  draw(true);
  assert.ok(root.hidden);
  story.apply({ co_publican: true });
  draw();
  assert.ok(!root.hidden && !label.hidden && !root.classList.compact);
  assert.equal(label.textContent, "Schnitzelfritz Village");
  assert.equal(arrow.style.transform, "");
  assert.match(root.getAttribute("aria-label"), /Schnitzelfritz Village.*Search/);
  story.apply({ co_friends: true, co_recipe: true, co_route: true, round_hops: true,
    round_water: true, co_manifest: true, co_brew: true, round_offering: true, co_supper: true });
  draw();
  assert.ok(root.hidden);
  assert.equal(label.textContent, "");
  assert.equal(root.getAttribute("aria-label"), undefined);
});

import { smashRegistry } from "../src/data/world/smashRun.js";
import { smashTarget, createSmashRoute } from "../src/story/smashCompass.js";

import { createState } from "../src/sim/state.js";
import { activeColliders } from "../src/sim/gates.js";
import { resolveCircleAabb } from "../src/sim/collision.js";

test("Smash guides to job rooms, bosses and exits through walkable passages across all jobs",()=>{
  const jobs=new Set();
  for(let seed=1;seed<=32;seed++){
    // Optional puzzles are tested separately below.
    const story=createStory({cap_song:true});
    for(const room of Object.values(smashRegistry(seed))){
      const {job,goals}=room.plan, start=room.playerStart;
      jobs.add(job.id);
      if(room.plan.siding && job.gate!=="rail_song")story.apply({rail_song:true});
      const state=createState(room), route=createSmashRoute(state,story);
      function check(stage){
        const before=story.version;
        const goal=smashTarget(room,story,start);
        assert.equal(goal.stage,stage);
        const boxes=activeColliders(state);
        let p=start;
        for(let n=0;n<150;n++){
          const next=route(p);
          assert.equal(next.stage,stage);
          assert.equal(next.label,goal.label);
          if(next.search)break;
          const steps=Math.ceil(2*Math.hypot(next.x-p.x,next.y-p.y));
          for(let i=1;i<=steps;i++){
            const q={x:p.x+(next.x-p.x)*i/steps,y:p.y+(next.y-p.y)*i/steps};
            assert.ok(!boxes.some(b=>resolveCircleAabb(q,state.player.radius,b)),seed+" "+room.id+" "+stage+" "+JSON.stringify(q));
          }
          p=next;
          if(p.x===goal.x && p.y===goal.y)break;
        }
        if(stage==="exit"){
          assert.equal(p.x,goal.x);
          assert.equal(p.y,goal.y);
        }else{
          assert.ok(smashTarget(room,story,p).search,seed+" "+room.id+" "+stage);
          assert.ok(route(p).search);
        }
        assert.equal(story.version,before);
      }
      if(!job.index){check("host");story.apply({smash_round:true});}
      if(job.gate){check("job");story.apply({[job.gate]:true});}
      if(job.index<2){check("job");story.apply({[job.flag]:true});}
      for(const g of goals || [{flag:"uw_hook"},{flag:"uw_wheel"}]){
        check("gate");
        assert.equal(route(start).x,undefined);
        story.apply({[g.flag]:true});
      }
      const gate=state.gates.find(g=>g.id==="oath" || g.id==="twin");
      assert.ok(route(start).search,"no arrow through a closed boss gate");
      gate.open=true;
      check("boss");
      story.apply({[room.bossReward.flag]:true});
      check("reward");
      story.apply({[room.dungeon.completion]:true});
      if(job.index<2)check("exit");
      else assert.ok(!route(start));
    }
  }
  assert.equal(jobs.size,4);
});

test("Smash leaves optional puzzles alone, then resumes the same route on departure or completion",()=>{
  const rooms=smashRegistry(320);
  for(const [r,label,flag] of [[rooms.smash,"Reserve","smash_plate"],[rooms.smash_rail,"Siding","rail_song"],[rooms.smash_cap,"Fairy Ring","cap_song"]]){
    const story=createStory({smash_round:true,smash_crack:true});
    const state=createState(r), route=createSmashRoute(state,story);
    if(r===rooms.smash_cap){
      story.apply({cap_key0:true,cap_key1:true,cap_key2:true});
      state.gates.find(g=>g.id==="oath").open=true;
    }
    const [l,t,a,b]=r.plan.chambers.find(c=>c.label===label).rect;
    const inside={x:(a+l)/2,y:(t+b)/2};
    for(const g of state.gates)if(story.get(g.openWhen))g.open=true;
    const before=route(r.playerStart);
    assert.ok(!before.search);
    assert.ok(route(inside).search);
    assert.equal(route(inside).label,before.label);
    assert.ok(!route(r.playerStart).search);
    assert.ok(route(inside).search);
    story.apply({[flag]:true});
    assert.ok(!route(inside).search,r.id);
  }
});

test("Smash stays compact across puzzle steps, progress counts and incidental writes",()=>{
  const room=smashRegistry(5).smash_rail;
  const stage=compassStage(), story=createStory(), state=createState(room);
  const compass=createObjectiveCompass(stage,null,room,story,null,state,createSmashRoute(state,story));
  const root=stage.children[0], [needle,label]=root.children;
  const at=room.interactables.find(i=>i.id==="rail_score");
  compass.draw(room.playerStart,false,0);
  compass.draw(room.playerStart,false,4000);
  assert.ok(root.classList.compact);
  compass.draw(at,false,4100);
  assert.ok(needle.classList.local && root.classList.compact);
  assert.equal(label.textContent,"Align the tracks");
  story.apply({rail_track:2,schnitzel_coin:8});
  compass.draw(at,false,4200);
  assert.ok(root.classList.compact);
  story.apply({rail_song:true});
  compass.draw(at,false,4300);
  assert.ok(needle.classList.local && root.classList.compact);
  assert.equal(label.textContent,"Recover the bell");
  story.apply({job_1:true});
  compass.draw(at,false,4400);
  assert.ok(!root.classList.compact);
  compass.draw(at,false,8400);
  story.apply({rail_key1:true});
  compass.draw(at,false,8500);
  assert.ok(root.classList.compact && needle.classList.local);
  assert.equal(label.textContent,"Release the brakes · 1/2");
});

test("Test 4 shows four visible seconds per update and keeps steering while compact", () => {
  const stage = compassStage(), room = round.dry_village;
  const story = createStory({...bridge, co_publican:true, co_friends:true, round_tasting:true});
  const compass = createObjectiveCompass(stage, round, room, story, () => test4Goal(story, room));
  const [root] = stage.children;
  const [needle] = root.children;
  const player = {x:24, y:20};
  const draw = (now, obscured=false) => compass.draw(player, obscured, now);
  draw(0);
  assert.ok(root.classList.collapsible);
  draw(3999);
  assert.ok(!root.classList.compact);
  draw(4000);
  assert.equal(root.classList.compact, true);
  assert.equal(root.parentElement, stage.wallet.parentElement);
  const before = needle.style.transform;
  player.y = 5;
  story.apply({schnitzel_coin:3});
  draw(5000);
  assert.notEqual(needle.style.transform, before);
  assert.equal(root.classList.compact, true);
  story.apply({tracked_side:3});
  draw(5100,true);
  draw(20000);
  assert.match(root.getAttribute("aria-label"), /West cask/);
  assert.equal(root.parentElement, stage);
  assert.ok(!root.classList.compact);
  draw(22000);
  draw(22001,true);
  draw(30000);
  draw(31999);
  assert.ok(!root.classList.compact);
  draw(32000);
  assert.equal(root.classList.compact, true);
  story.apply({round_barrel:true});
  draw(32100);
  assert.match(root.getAttribute("aria-label"), /Porter’s flask/);
  assert.ok(!root.classList.compact);
  draw(36100);
  assert.equal(root.classList.compact, true);
  compass.toggle();
  draw(36500);
  assert.ok(root.hidden);
  compass.toggle();
  draw(37000);
  assert.ok(!root.hidden && !root.classList.compact);
});

test("Smash restores five visible seconds after each Journal close, even on a new objective",()=>{
  const stage=compassStage(), story=createStory(), room=smashRegistry(320).smash;
  const compass=createObjectiveCompass(stage,null,room,story,null,null,createSmashRoute(createState(room),story));
  const root=stage.children[0], draw=(ms,hidden=false)=>compass.draw(room.playerStart,hidden,ms);
  draw(0);draw(4000);
  assert.ok(root.classList.compact);
  draw(4100,true);
  story.apply({smash_round:true});
  compass.journalClosed();
  draw(5000);
  assert.equal(root.parentElement,stage);
  assert.match(root.getAttribute("aria-label"),/Rescue/);
  draw(9999);
  assert.ok(!root.classList.compact);
  draw(10000);
  assert.ok(root.classList.compact);
  compass.journalClosed();
  draw(11000);draw(12000);draw(12001,true);draw(30000);draw(33999);
  assert.ok(!root.classList.compact);
  draw(34000);
  assert.ok(root.classList.compact);
  compass.toggle();
  compass.journalClosed();
  draw(35000);
  assert.ok(root.hidden);
});

test("Smash slides from the old needle center and settles on a new job or resize", () => {
  const stage = compassStage(), story = createStory(), room = smashRegistry(320).smash;
  const media = Object.assign(new EventTarget(), { matches: false });
  const win = stage.ownerDocument.defaultView = Object.assign(new EventTarget(), { matchMedia: () => media });
  const compass = createObjectiveCompass(stage, null, room, story, null, null, createSmashRoute(createState(room), story));
  const root = stage.children[0], needle = root.children[0];
  needle.getBoundingClientRect = () => root.parentElement === stage
    ? { left: 240, top: 10, width: 30, height: 30 }
    : { left: 790, top: 16, width: 20, height: 20 };
  let moves = 0, stops = 0;
  root.animate = (frames, options) => {
    assert.equal(frames[0].transform, "translate(-545px, -1px)");
    assert.equal(options.duration, 250);
    moves++;
    return { cancel() { stops++; } };
  };
  const draw = ms => compass.draw(room.playerStart, false, ms);
  draw(0); draw(4000);
  story.apply({ smash_round: true });
  draw(4100);
  assert.equal(stops, 1);
  assert.equal(root.parentElement, stage);
  draw(8100);
  win.dispatchEvent(new Event("resize"));
  assert.equal(stops, 2);
  media.matches = true;
  compass.journalClosed();
  draw(8200); draw(13200);
  assert.equal(root.parentElement, stage.wallet.parentElement);
  assert.equal(moves, 2);
});

test("only opted-in Adventure quest compasses slide, with visible time and motion preferences respected", () => {
  for (const slide of [false, true]) {
    const stage = compassStage(), room = round.dry_village;
    const story = createStory({...bridge, co_publican:true, co_friends:true, round_tasting:true});
    const media = Object.assign(new EventTarget(), { matches:false });
    stage.ownerDocument.defaultView = Object.assign(new EventTarget(), { matchMedia: () => media });
    const compass = createObjectiveCompass(stage, round, room, story, () => test4Goal(story, room), {room, gates:[]}, null, { adventure:slide });
    const [root] = stage.children;
    const moves = [];
    root.children[0].getBoundingClientRect = () => ({
      left: root.parentElement === stage ? 100 : 300, top:10, width:20, height:20
    });
    let stops = 0;
    root.animate = (frames, opts) => {
      moves.push([frames[0].transform, opts.duration]);
      return { cancel() { stops++; } };
    };
    const draw = (ms, hidden=false) => compass.draw({x:24, y:20}, hidden, ms);
    draw(0); draw(3000); draw(3200, true); draw(9000); draw(9999);
    assert.ok(!root.classList.compact);
    draw(10000);
    assert.equal(root.parentElement, stage.wallet.parentElement);
    assert.deepEqual(moves, slide ? [["translate(-200px, 0px)", 250]] : []);
    story.apply({tracked_side:3});
    draw(10100);
    assert.equal(stops, Number(slide));
    assert.match(root.getAttribute("aria-label"), /West cask/);
    media.matches = true;
    compass.journalClosed();
    draw(11000); draw(15999);
    assert.ok(!root.classList.compact);
    draw(16000);
    assert.equal(root.parentElement, stage.wallet.parentElement);
    assert.equal(moves.length, Number(slide));
  }
});

import { createAdventureRoute } from "../src/story/adventureCompass.js";
import { buildWorld as expandedWorld } from "../src/data/test4.js";
import { chapters } from "../src/data/test4Chapters.js";

function adventureFloor(id, flags = {}) {
  const save = structuredClone(chapters[id.startsWith("uw") ? "receiving" : "labyrinth"].save);
  Object.assign(save.story.flags, flags);
  const rooms = expandedWorld(save, {}, new Map()), room = rooms[id];
  const state = createState(room), story = createStory(save.story.flags);
  const objective = () => test4Goal(story, room);
  const guide = createAdventureRoute(rooms, state, story, objective);
  const apply = changes => {
    story.apply(changes);
    for (const gate of state.gates) gate.open = !!story.get(gate.openWhen);
  };
  apply({});
  function follow(player, label) {
    const before = story.toJSON();
    let position = player;
    for (let i = 0; i < 60; i++) {
      const step = guide(position);
      assert.match(step.label, label);
      if (step.search) {
        assert.ok(i > 0, "expected at least one bearing");
        assert.deepEqual(story.toJSON(), before);
        return position;
      }
      assert.ok(Number.isFinite(step.x) && Number.isFinite(step.y));
      for (const box of activeColliders(state))
        assert.ok(!resolveCircleAabb(step, state.player.radius, box), step.label);
      position = step;
    }
    assert.fail("guidance cycled");
  }
  return { rooms, room, state, story, objective, guide, apply, follow };
}

test("Adventure points through the opened breach, leaves puzzles to Jim, then directs him to the Guardian and daylight", () => {
  const { room, guide, apply, follow } = adventureFloor("wild_halls");
  const start = room.playerStart, hub = {x:52,y:46};
  assert.ok(guide(start).search);
  apply({wild_broken:true});
  follow(start, /Explore/);
  apply({wl_seen_hub:true});
  const search = guide(hub);
  assert.match(search.label, /0\/3/);
  for (const flag of ["wl_handle", "wl_weight", "wl_tried_fire"]) {
    apply({[flag]:true});
    assert.deepEqual(guide({x:16,y:33}), search);
  }
  apply({wl_divided:true});
  assert.ok(guide({x:80,y:40}).search);
  follow(hub, /Stone seal/);
  apply({wl_stone:true});
  assert.match(guide(hub).label, /1\/3/);
  apply({wl_lit:true});
  follow(hub, /Flame seal/);
  apply({wl_flame:true});
  follow(hub, /Depths/);
  apply({wl_echo:true});
  follow(hub, /Return the seals/);
  apply({wl_bound:true});
  const arena = follow(hub, /Guardian/);
  apply({wild_guard:true});
  follow(arena, /Leave the halls/);
});

test("Adventure keeps puzzle counters compact across progress and reopens for the boss and exit", () => {
  for (const [id, sequence, reward, boss, exit] of [
    ["wild_depths","wl_song","wl_echo",/Custodian/,/Return to the halls/],
    ["uw_3","uw_oath","uw_seal",/Warden/,/hoist/]
  ]) {
    const { rooms, room, state, story, objective, apply, follow } = adventureFloor(id, {
      wl_stone:true, wl_flame:true, wl_seen_hub:true, uw_twin:true, uw_regulator:true
    });
    const stage = compassStage();
    const compass = createObjectiveCompass(stage, rooms, room, story, objective, state, null, { adventure:true });
    const root = stage.children[0], [needle, caption] = root.children;
    const draw = ms => compass.draw(room.playerStart, false, ms);
    draw(0); draw(4000);
    for (const n of [1,2,0,3]) {
      apply({[sequence + "_step"]:n});
      draw(4010 + story.version);
      assert.equal(root.classList.compact, true);
      assert.ok(needle.classList.local);
      assert.ok(caption.textContent.endsWith(n + "/4"));
    }
    apply({[sequence]:true});
    draw(4100);
    assert.ok(!root.classList.compact && !needle.classList.local);
    const arena = follow(room.playerStart, boss);
    apply({[reward]:true});
    follow(arena, exit);
  }
});

test("Adventure respects a tracked investigation, closed gates and independent Underworks objectives", () => {
  const { guide, apply, follow, room } = adventureFloor("uw_1", {tc3_bitter_accepted:true});
  const start = room.playerStart;
  assert.match(guide(start).label, /0\/2/);
  apply({uw_wheel:true});
  assert.deepEqual(guide(start), {stage:"twin",label:"Twin Gate · 1/2",search:true});
  apply({tracked_side:2});
  const gauge = follow(start, /Search the vault/);
  apply({tc3_bitter_clue:true});
  assert.ok(guide(gauge).search);
  apply({tracked_side:0,uw_hook:true,uw_twin:true});
  follow(start, /Pressure Works/);
  apply({uw_seal:true});
  follow(start, /Restore the lift/);
  const works = adventureFloor("uw_2", {uw_twin:true});
  const entry = works.room.playerStart;
  assert.ok(works.guide(entry).search);
  works.apply({uw_balance:true,uw_feed:true});
  assert.match(works.guide(entry).label, /1\/2/);
  works.apply({uw_drain:true,uw_pressure:true});
  works.follow(entry, /Foreman/);
  works.apply({uw_regulator:true});
  works.follow(entry, /Lower lift/);
});

test("campaign compass follows the active quest in both route styles, without resetting on incidental changes", () => {
  for (const adventure of [true, false]) {
    const stage = compassStage(), room = round.dry_village;
    const story = createStory({...bridge, co_publican:true, co_friends:true, tracked_side:3});
    const compass = createObjectiveCompass(stage, round, room, story, () => test4Goal(story, room),
      {room, gates:[]}, null, {adventure, campaign:true});
    const [root] = stage.children, player = {x:24,y:20};
    const check = (ms, side, label) => {
      compass.draw(player, false, ms);
      assert.equal(root.classList["side-quest"], side);
      assert.match(root.getAttribute("aria-label"), label);
    };
    check(0, false, /^Main quest/); // An unaccepted lead cannot color a main cue.
    story.apply({round_tasting:true, tracked_side:0});
    check(500, false, /^Main quest/);
    story.apply({tracked_side:3});
    check(600, true, /^Side quest · West cask/);
    check(4600, true, /^Side quest/);
    assert.ok(root.classList.compact);
    story.apply({schnitzel_coin:3});
    check(4700, true, /^Side quest/);
    assert.ok(root.classList.compact);
    story.apply({round_cask_member:true});
    check(4800, false, /^Main quest/);
    assert.ok(!root.classList.compact);
  }
});

test("Adventure retains side identification for a local investigation and clears it on the main puzzle", () => {
  const {rooms,room,state,story,objective,apply,follow} = adventureFloor("uw_1", {tc3_bitter_accepted:true,tracked_side:2});
  const stage = compassStage();
  const compass = createObjectiveCompass(stage,rooms,room,story,objective,state,null,{adventure:true});
  const [root] = stage.children;
  compass.draw(room.playerStart,false,0);
  assert.match(root.getAttribute("aria-label"), /^Side quest · Search the vault · Head/);
  const vault = follow(room.playerStart,/Search the vault/);
  compass.draw(vault,false,4100);
  assert.ok(root.classList.compact && root.children[0].classList.local && root.classList["side-quest"]);
  assert.match(root.getAttribute("aria-label"), /^Side quest · Search the vault · Search this area$/);
  apply({tracked_side:0});
  compass.draw(vault,false,4200);
  assert.equal(root.classList["side-quest"],false);
  assert.match(root.getAttribute("aria-label"), /^Main quest · Twin Gate/);
});

test("standalone tools and custom Smash bearings keep the original compass and accessible description", () => {
  const room = round.dry_village;
  const story = createStory({...bridge, co_publican:true, co_friends:true, round_tasting:true, tracked_side:3});
  for (const route of [null, () => ({stage:"side:3",label:"Rescue",x:8,y:12})]) {
    const stage = compassStage();
    const compass = createObjectiveCompass(stage, round, room, story, () => test4Goal(story, room),
      {room, gates:[]}, route);
    compass.draw({x:24,y:20},false,0);
    const [root] = stage.children;
    assert.ok(!root.classList["side-quest"]);
    assert.match(root.getAttribute("aria-label"),route ? /^Rescue · Head/ : /^West cask · Head/);
  }
});

test("campaign journal previews the current bearing on every open and respects an explicit untrack", () => {
  const stage = compassStage(), room = round.dry_village;
  const story = createStory({...bridge, co_publican:true, co_friends:true, round_tasting:true});
  const compass = createObjectiveCompass(stage, round, room, story, () => test4Goal(story, room),
    {room, gates:[]}, null, {adventure:true});
  const [root] = stage.children, [needle, caption] = root.children;
  const draw = (ms, journal=false) => compass.draw({x:24,y:20}, journal, ms, journal);
  draw(0); draw(4000);
  assert.ok(root.classList.compact);
  for (const t of [5000,17000]) {
    draw(t,true); draw(t+6000,true);
    assert.ok(!root.hidden && !root.classList.compact && root.classList["journal-preview"]);
    assert.match(root.getAttribute("aria-label"), /^Main quest/);
    compass.journalClosed(); draw(t+6100);
    assert.ok(!root.hidden && root.classList.compact);
    assert.equal(root.parentElement, stage.wallet.parentElement);
    draw(t+11100);
    assert.ok(!root.hidden && root.classList.compact);
  }
  compass.toggle();
  draw(30000);
  assert.ok(!root.hidden && root.classList.compact && root.classList.neutral);
  assert.equal(root.getAttribute("aria-label"), "Guidance off");
  assert.equal(needle.style.transform, "");
  draw(31000,true);
  assert.ok(!root.hidden && !root.classList.compact && !compass.enabled);
  story.apply({tracked_side:3}); draw(32000,true);
  assert.match(root.getAttribute("aria-label"),/^Side quest/);
  story.apply({tracked_side:-1}); draw(33000,true);
  assert.ok(needle.classList.local && !needle.style.transform);
  assert.equal(caption.textContent, "No quest tracked");
  compass.journalClosed(); compass.toggle(); draw(34000);
  assert.ok(!root.hidden && root.classList.compact && root.classList.neutral);
  assert.equal(root.getAttribute("aria-label"), "No quest tracked");
  assert.equal(root.parentElement, stage.wallet.parentElement);
  draw(35000,true);
  assert.equal(root.getAttribute("aria-label"), "No quest tracked");
  story.apply({tracked_side:0}); draw(36000,true);
  assert.match(root.getAttribute("aria-label"), /^Main quest/);
});

test("an unavailable campaign route parks without steering and recovers on an objective update", () => {
  const stage = compassStage(), room = round.dry_village, story = createStory(bridge);
  const compass = createObjectiveCompass(stage, round, room, story, () => ({
    navigation: {id:"pub", room:story.get("open") ? "dry_tap" : "unknown"},
    questPicker:{active:0, choices:[{trackingId:0}]}
  }), {room, gates:[]}, null, {campaign:true});
  const [root] = stage.children, [needle] = root.children;
  const draw = (ms, defeated=false) => compass.draw({x:24,y:20,defeated}, false, ms);
  for (const ms of [0,5000,60000]) {
    draw(ms);
    assert.ok(!root.hidden && root.classList.compact && root.classList.neutral);
    assert.equal(root.parentElement, stage.wallet.parentElement);
    assert.equal(root.getAttribute("aria-label"), "No bearing available");
    assert.equal(needle.style.transform, "");
  }
  story.apply({open:true}); draw(61000);
  assert.ok(!root.hidden && !root.classList.compact && !root.classList.neutral);
  assert.match(needle.style.transform, /^rotate/);
  draw(65000); assert.ok(root.classList.compact);
  draw(66000,true); assert.ok(root.hidden);
  draw(67000); assert.ok(!root.hidden && root.classList.compact);
});

test("current campaign needle settles, crosses the angle seam by the short arc and resets on arrival",()=>{
  const stage=compassStage(), player={x:0,y:0};
  let cue;
  const compass=createObjectiveCompass(stage,null,{},createStory({}),null,null,null,
    {campaign:true,guidanceOverride:()=>cue});
  const needle=stage.children[0].children[0];
  let time=0;
  function point(degrees) {
    const a=degrees*Math.PI/180;
    cue={stage:"spring",label:"Spring",x:Math.cos(a),y:Math.sin(a)};
    compass.draw(player,false,time+=16);
    return parseFloat(needle.style.transform.slice(7))*180/Math.PI;
  }
  assert.equal(point(-90),-90);
  for(let n=0;n<80;n++) assert.equal(point(-90+(n%2?.4:-.4)),-90);
  const moving=point(-35);
  assert.ok(moving>-90 && moving<-35);
  for(let n=0;n<24;n++) point(-35);
  assert.ok(Math.abs(point(-35)+35)<.01);
  for(const [from,to,middle] of [[179,-177,180],[-2,3,0]]) {
    cue={stage:"spring",label:"Spring",search:true};
    compass.draw(player,false,time+=16);
    assert.equal(needle.style.transform,"");
    assert.ok(Math.abs(point(from)-from)<.01);
    assert.ok(Math.abs(point(to)-middle)<1);
  }
});
