import test from "node:test";
import assert from "node:assert/strict";
import { createStory } from "../src/story/story.js";
import { createLockLines, passageRemarks } from "../src/story/passageRemarks.js";
import { buildGates, setGateOpen } from "../src/sim/gates.js";
import { useDevice } from "../src/sim/mechanisms.js";
import { companyRooms } from "../src/data/company.js";
import { buildLastRound } from "../src/data/lastRound.js";
import { cellarPreview } from "../src/data/cellarRoutes.js";
import { sandboxRooms } from "../src/data/world/sandbox.js";
import { templateRegistry } from "../src/data/world/dungeonTemplates.js";
import { ROOMS } from "../src/data/rooms.js";

const round = buildLastRound();
function visit(room, target, flags = {}) {
  const story = createStory(flags);
  const state = {room, gates:buildGates(room), interactables:room.interactables,
    player:{x:target.x,y:target.y,radius:.4}, colliders:[]};
  const update = passageRemarks(room);
  return {story,state,read: quiet => update(state,story,quiet)};
}
function at(room,id,flags) {
  return visit(room,[...room.gates,...room.interactables,...room.exits].find(x=>x.id===id),flags);
}

test("one line per approach, after combat, no retrigger on a bump or after opening",()=>{
  const r = templateRegistry("dungeon-type-1").dev_loop_cache;
  const {read,state,story} = at(r,"south");
  assert.equal(read(true),null);
  assert.match(read(),/Lift.*from here/);
  for(let i=0;i<100;i++) {
    state.player.y=state.gates[0].y-(i%2 ? .7 : 2);
    assert.equal(read(),null);
  }
  state.player.y-=4;
  assert.equal(read(),null);
  state.player.y=state.gates[0].y-1;
  assert.match(read(),/Lift/);
  assert.equal(story.version,0);
  useDevice(state,story,r.interactables.find(i=>i.device.flag==="dev_loop_bolt"));
  assert.equal(story.get("dev_loop_bolt"),true);
  setGateOpen(state,"south",true);
  assert.equal(read(),null);
  state.player.y-=5; read();
  state.player.y+=5;
  assert.equal(read(),null);
  assert.match(at(templateRegistry("dungeon-type-1").dev_loop_entry,"east").read(),/far side/);
});

test("same crossing and hoist follow the campaign's actual locks",()=>{
  assert.match(at(companyRooms.dry_crossing,"west").read(),/far side/);
  assert.match(at(companyRooms.dry_orchard,"north").read(),/from here/);
  assert.match(at(round.dry_crossing,"west").read(),/No getting through/);
  for(const r of [companyRooms.dry_forest,cellarPreview.dry_forest]) {
    assert.match(at(r,"north").read(),/below/);
    assert.equal(at(r,"north",{root_done:true}).read(),null);
  }
  assert.match(at(round.dry_forest,"north",{root_done:true}).read(),/Shaft.*closed|Shaft.*shut/);
  const shutter = at(cellarPreview.dev_root_cellar_v2,"rc2_shutter");
  shutter.state.player.x=57;
  assert.match(shutter.read(),/far side/);
  shutter.state.player.x=63;
  shutter.read();
  shutter.state.player.x=59;
  assert.match(shutter.read(),/my side/);
  assert.match(at(companyRooms.wild_halls,"stoneGrille").read(),/grate/);
  assert.match(at(ROOMS.clearing_01,"portal-west").read(),/No getting through/);
});

test("doors and travel devices check actual availability without activating an inspection",()=>{
  for(const village of [companyRooms.dry_village,round.dry_village]) {
    assert.match(at(village,"dry_office").read(),/door/);
    assert.equal(at(village,"dry_office",{co_friends:true}).read(),null);
    assert.equal(at(village,"dry_tap").read(),null);
  }
  const lift=at(round.uw_1,"uw_complete");
  assert.match(lift.read(),/Lift/);
  assert.equal(lift.story.version,0);
  assert.equal(at(round.uw_1,"uw_complete",{uw_seal:true}).read(),null);
  assert.match(at(round.uw_3,"uw_hoist").read(),/Hoist/);
  assert.equal(at(round.uw_3,"uw_hoist",{uw_seal:true}).read(),null);
  assert.match(at(round.uw_1,"Down").read(),/Stairs/);
  assert.equal(at(round.uw_1,"Down",{uw_twin:true}).read(),null);
});

test("never hint at hidden routes, scenery, breakables or completed dialogue zones",()=>{
  for(const [room,id] of [[sandboxRooms.lab_explore,"north"],[companyRooms.dry_stores,"niche"],
      [round.wild_halls,"cache"],[round.wild_halls,"library"],[round.uw_1,"uw_snack"],
      [round.dry_forest,"forest-hatch"],[ROOMS.clearing_01,"wake-up"]])
    assert.equal(at(room,id,{woke_up:true}).read(),null,id);
});

test("cover hides a gate, opening it clears the line and closing it restores the warning",()=>{
  const room = round.wild_halls;
  const {state,story,read} = at(room,"sentinel");
  state.player.y += 1.5;
  state.colliders.push({x:state.player.x,y:state.player.y-.5,w:3,h:.2});
  assert.equal(read(),null);
  state.colliders.length=0;
  assert.match(read(),/gate/);
  story.apply({wl_bound:true});
  setGateOpen(state,"sentinel",true);
  assert.equal(read(),null);
  setGateOpen(state,"sentinel",false);
  assert.match(read(),/gate/);
});

test("flooded crossings, concealed seams and permanent grates remain distinct",()=>{
  const room = cellarPreview.dev_root_cellar_v2;
  assert.match(at(room,"rc2_sluice").read(),/Flooded/);
  assert.equal(at(room,"seam").read(),null);
  assert.equal(at(room,"rc2_tank").read(),null);
  const grate = at(round.wild_halls,"stoneGrille");
  assert.match(grate.read(),/grate/);
  assert.equal(grate.read(),null);
});

test("Jim shuffles all five lock lines across room reloads without a boundary repeat",()=>{
  const data = new Map();
  const storage = {getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v)};
  // Always take the last remaining choice. Resetting the order blindly
  // would repeat a line at a boundary with a change in the random draw.
  const lines = Array.from({length:20}, (_,i) =>
    createLockLines(storage, () => Math.floor(i/5)%2 ? 0 : .999)("door"));
  const first = new Set(lines.slice(0,5));
  assert.equal(first.size,5);
  for (const line of first) assert.match(line,/door/i);
  for (let i=5;i<lines.length;i+=5) {
    assert.deepEqual(new Set(lines.slice(i,i+5)),first);
    assert.notEqual(lines[i],lines[i-1]);
  }
  assert.notEqual(createLockLines(null,()=>0)("door"), createLockLines(null,()=>.999)("door"));
});

test("blocked storage still cycles in memory and malformed history is ignored",()=>{
  for (const getItem of [()=>{throw Error()},()=>"[0,0,0,1]",()=>"invalid",()=>"[99]"]) {
    const draw = createLockLines({getItem,setItem(){throw Error()}},()=>0);
    assert.equal(new Set(Array.from({length:5},()=>draw("door"))).size,5);
  }
});

test("a locked office can be tried again without spending lines while busy or after unlocking",()=>{
  const room = round.dry_village;
  const door = room.interactables.find(i=>i.id==="dry_office");
  const {state,story} = visit(room,door);
  let count=0;
  const read = passageRemarks(room, noun=>noun + ++count);
  assert.equal(read(state,story,true),null);
  assert.equal(read(state,story),"door1");
  for (let i=0;i<60;i++) assert.equal(read(state,story),null);
  read.retry(door);
  assert.equal(read(state,story,true),null);
  assert.equal(read(state,story),"door2");
  assert.equal(story.version,0);
  story.apply({co_friends:true});
  read.retry(door);
  assert.equal(read(state,story),null);
  assert.equal(count,2);
});

test("temple, key, puzzle and freight locks use the same five remarks",()=>{
  const lines = createLockLines(null,()=>0);
  const found = new Set();
  for (const [room,id] of [[round.wild_halls,"stoneVault"],[round.uw_1,"supply"],
    [cellarPreview.dev_root_cellar_v2,"stores_lock"],[sandboxRooms.lab_puzzle,"north"],
    [templateRegistry("dungeon-type-3").dev_guard_ward,"north"]]) {
    const {state,story} = at(room,id);
    const read = passageRemarks(room,lines);
    const line = read(state,story);
    assert.match(line,/door/);
    found.add(line);
    const gate = state.gates.find(g=>g.id===id);
    story.apply({[gate.openWhen]:true});
    setGateOpen(state,id,true);
    assert.equal(read(state,story),null);
  }
  assert.equal(found.size,5);
});
