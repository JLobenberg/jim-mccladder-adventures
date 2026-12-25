import test from "node:test";
import assert from "node:assert/strict";
import { dungeon20 } from "../src/data/world/dungeon20.js";
import { createState, restoreState, respawn } from "../src/sim/index.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { findInteractable, inZone } from "../src/sim/interact.js";
import { createStory } from "../src/story/story.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { testJournalGoal } from "../src/story/journalGuidance.js";
import { makeSave, sanitizeSave } from "../src/save/save.js";
import { floorMap } from "../src/ui/floorMap.js";
import { walkable } from "./walkable.js";
import { play, setup } from "./brawlBot.js";

const [hall, works, cellar] = dungeon20.rooms;
function run(room, story=createStory(dungeon20.initial), save) {
  const state = createState(roomForCombatProfile(room));
  if (save) story.load(save.story);
  installMechanisms(state,story);
  if (save) restoreState(state,sanitizeSave(save,room,5));
  function tick() {
    evaluateTriggers(room.triggers,state.enemies,story);
    tickMechanisms(state,story);
    for (const gate of state.gates) gate.open = !!story.get(gate.openWhen);
  }
  tick();
  function go(x,y) {
    assert.ok(walkable(state)(x,y),room.id+" cannot reach "+x+","+y);
    Object.assign(state.player,{x,y});
    tick();
  }
  // Stand on connected ground and use real interaction reach and facing.
  function use(id,dx=0,dy=-1) {
    const t=state.interactables.find(i=>i.id===id);
    assert.ok(t,id);
    go(t.x-dx,t.y-.5-dy);
    state.player.facing={x:dx,y:dy};
    assert.equal(findInteractable(state)?.target.id,id);
    const result=useDevice(state,story,t);
    tick();
    return result;
  }
  function clear(zone) {
    for (const enemy of state.enemies) {
      if (zone && !enemy.id.startsWith("uw_"+zone+"_")) continue;
      assert.ok(walkable(state)(enemy.x,enemy.y),enemy.id);
      enemy.hp=0;
    }
    tick();
  }
  return {state,story,go,use,clear,tick};
}

test("both first-floor routes work, and neither can skip the watch or midnight",()=>{
  for(const westFirst of [true,false]) {
    const {state,story,use,clear,go} = run(hall);
    assert.ok(!walkable(state)(42,35));
    use("bell_in");
    go(42,35);
    assert.ok(!walkable(state)(14,16));
    const west=()=>{clear("watch");use("bell_wound");go(31,30);};
    const east=()=>{
      use("bell_dry");
      for(let i=0;i<5;i++) use("bell_cart",-1,0);
      assert.equal(story.get("bell_weight"),true);
      go(53,30);
    };
    (westFirst?west:east)();
    assert.ok(!walkable(state)(42,7));
    (westFirst?east:west)();
    assert.ok(!story.get("bell_tab"));
    go(42,7);
    respawn(state);
    assert.deepEqual([state.player.x,state.player.y],[42,40]);
    assert.ok(walkable(state)(42,7));
  }
});

test("the taproom is optional, and clearing it alone opens only its own hatch",()=>{
  const {story,state,use,clear,go}=run(hall);
  use("bell_in");
  clear("round");
  go(51,60.5);
  assert.ok(!story.get("bell_watch") && !walkable(state)(14,16));
  use("bell_snacks");
  assert.equal(story.get("bell_snacks"),true);
});

test("both dial orders, released shortcuts, second chance clues and a mid-verse reload",()=>{
  for(const eastFirst of [true,false]) {
    const {state,story,go,use,clear} = run(works);
    go(40,41);
    const turn=()=>{
      use("bell_hand");
      assert.equal(state.gates.filter(g=>g.id.endsWith("_hand") && g.open).length,1);
    };
    assert.ok(!walkable(state)(66,20));
    turn();
    assert.ok(!walkable(state)(40,20) && !walkable(state)(19,17));
    const east=()=>{clear();go(47,31);};
    const west=()=>{use("bell_brake");go(33,31);};
    turn();
    if(eastFirst) {east();turn();west();}
    else {turn();west();turn();turn();east();turn();}
    assert.ok(!walkable(state)(40,20));
    turn();
    go(40,20);
    assert.ok(!walkable(state)(40,4));
    for(let i=0;i<2;i++) use("ring_wheel");
    assert.match(testJournalGoal({room:works,story,kind:"dungeon"}).task,/hook, cask, wheel/);
    use("ring_hook"); use("ring_cask");
    const saved=JSON.parse(JSON.stringify(makeSave(state,story)));
    const back=run(works,createStory(),saved);
    back.use("ring_wheel");back.use("ring_bell");
    back.go(40,4);
    assert.equal(back.story.get("bell_song"),true);
    assert.ok(!back.story.get("bell_forgery"));
  }
});

test("the survey conceals optional rooms and both halves of the slip open the union fund",()=>{
  for(const upperFirst of [true,false]) {
    const {story,use,state}=run(hall);
    use("bell_survey");use("bell_in");
    assert.doesNotMatch(floorMap(story,state),/Pay Office/);
    const lower=run(works,story);
    const stub=()=>{
      assert.ok(!walkable(state)(14,57));
      use("bell_books");use("bell_stub");
      assert.match(floorMap(story,state),/Pay Office/);
    };
    const kin=()=>{
      lower.use("bell_hand");lower.use("bell_hand");
      assert.ok(!walkable(lower.state)(72,59));
      for(let i=0;i<3;i++) lower.use("bell_coil_"+i,1,0);
      lower.go(70.5,41.5);
      lower.use("bell_kin");
    };
    (upperFirst?stub:kin)();
    lower.tick();
    assert.ok(!walkable(lower.state)(7,57));
    (upperFirst?kin:stub)();
    lower.tick();
    lower.use("bell_bonus");lower.use("bell_bonus");
    assert.equal(story.get("schnitzel_coin"),34);
  }
});

test("stairs never bounce the player back, and the office is beyond a winnable boss",()=>{
  for (const r of dungeon20.rooms) for (const {to} of r.exits) {
    const dest=dungeon20.rooms.find(d=>d.id===to.room);
    assert.ok(!dest.exits.some(e=>inZone(to,e)),r.id);
  }
  const g=setup({},cellar);
  g.tick();
  assert.ok(!walkable(g.state)(17,4));
  assert.ok(play({room:cellar,lag:3,fumble:0}).won);
  g.place(17,16);g.tick();g.tick();
  assert.ok(!walkable(g.state)(17,27));
  g.boss.hp=0;
  g.tick();g.tick();g.tick();
  assert.ok(walkable(g.state)(17,4));
  const reward=g.state.interactables.find(t=>t.id==="bell_paid");
  for(let i=0;i<2;i++) useDevice(g.state,g.story,reward);
  assert.equal(g.story.get("schnitzel_coin"),13);
  assert.equal(g.story.get(cellar.dungeon.completion),true);
  const lift=cellar.interactables.find(t=>t.id==="bell_lift").device;
  assert.ok(g.story.matches(lift.when));
  assert.equal(lift.to.room,hall.id);
});
