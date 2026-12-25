import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {createStory} from "../src/story/story.js";
import {buildTown} from "../src/data/world/tradeTown.js";
import {installRoads,refreshParty,investigation,guide,marker} from "../src/data/world/roadsRemember.js";
import {createState} from "../src/sim/state.js";
import {indexDefs} from "../src/sim/props.js";
import {installMechanisms,useDevice} from "../src/sim/mechanisms.js";
import {CAMPAIGNS} from "../src/data/campaigns.js";
import {makeSave,sanitizeSave} from "../src/save/save.js";
import {findInteractable} from "../src/sim/interact.js";
import {resolveWorld} from "../src/sim/collision.js";
const defs=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props");
const seed=CAMPAIGNS.find(c=>c.id==="roads-remember").initial;
const world=buildTown({});
installRoads(world);
function play(story,key,id,...indices) {
  const room=world["trade_"+key];
  const talk=createDialogue({story,conversations:room.conversations});
  assert.ok(talk.open(id??room.npcs[0].dialogue));
  for(let i=0;i<40 && talk.isOpen;i++) {
    talk.update(30);
    if(talk.choosing) {
      assert.ok(indices.length,"choice required at "+key);
      talk.chooseIndex(indices.shift());
    } else talk.advance();
  }
  assert.equal(indices.length,0);
  assert.ok(!talk.isOpen);
}
function apparatus(story,key){
  const state=createState(world["trade_"+key],defs);
  installMechanisms(state,story);
  return id=>useDevice(state,story,state.interactables.find(i=>i.id===id));
}
const jobs={
  weight(s){
    const move=apparatus(s,"weights");
    play(s,"weights","standard");
    play(s,"weights","trade_weights_notice_12_6");
    for(const i of [0,2,3,2,1])move("t5_p4_load"+i);
    play(s,"weights");
  },
  records(s){
    for(const id of ["return","dispatch","release"])play(s,"records",id);
    play(s,"records",null,0,2);
  },
  carter(s){
    play(s,"toll");play(s,"square");play(s,"square","trade_square_notice_53_49");
    play(s,"guild");play(s,"guild",null,1,2);
  },
  warehouse(s){
    const use=apparatus(s,"warehouse");
    use("catch");assert.ok(!s.get("t5_p4_lever"));
    use("t5_p4_roll");use("t5_p4_roll");use("catch");
    play(s,"warehouse","marks");play(s,"warehouse","rope");
    play(s,"warehouse");play(s,"warehouse");
  }
};
function orders(keys) {
  return keys.length?keys.flatMap(k=>orders(keys.filter(i=>i!==k)).map(rest=>[k,...rest])):[[]];
}
test("four investigations in all 24 orders, no shopping, membership or optional quest",()=>{
  for(const order of orders(Object.keys(jobs))) {
    const s=createStory({...seed,registered_letter:true});
    play(s,"square","trade_arrival");play(s,"beer");play(s,"beer");
    for(const [i,key] of order.entries()) {
      assert.equal(investigation(s).questPicker.choices.length,4-i);
      assert.ok(!s.get("t5_p4_access"));
      jobs[key](s);
      assert.ok(s.get("t5_p4_"+key),key);
    }
    play(s,"guild");
    assert.ok(s.get("t5_p4_access")&&s.get("registered_letter"));
    assert.ok(!s.get("t5_p4_ticket"));
    assert.equal(investigation(s).finished.length,4);
  }
});
test("early witnesses, noncommitting interruption, pins and safe party restore",()=>{
  const s=createStory(seed), state=createState(world.trade_beer,defs);
  refreshParty(state,s);refreshParty(state,s);
  assert.equal(state.party.length,2);
  play(s,"square");play(s,"toll");play(s,"beer");refreshParty(state,s);
  assert.ok(s.get("co_friends")&&s.get("co_affliction"));
  assert.equal(state.party.length,0);play(s,"beer");
  const r=world.trade_records;
  for(const id of ["return","dispatch","release"])play(s,"records",id);
  const talk=createDialogue({story:s,conversations:r.conversations});
  talk.open(r.npcs[0].dialogue);
  for(let i=0;i<3;i++) {talk.update(20);talk.advance();}
  talk.update(20);talk.chooseIndex(2);talk.close();
  assert.ok(!s.get("t5_p4_records"));
  s.apply({tracked_side:2});
  assert.equal(guide(world,world.trade_square,s)().x,85);
  assert.equal(marker(r.npcs[0],s),"main");
  const save=sanitizeSave(JSON.parse(JSON.stringify(makeSave(state,s))),state.room,5);
  const next=buildTown({});installRoads(next,save.story.flags);
  const restored=createStory();restored.load(save.story);
  const a=createState(next.trade_archive,defs);refreshParty(a,restored);
  assert.equal(a.party.length,0);
  assert.equal(a.npcs.filter(n=>n.name==="Melvin").length,1);
  assert.ok(restored.get("t5_p4_lorenz")&&restored.get("t5_p4_ida"));
  play(restored,"records",null,2);assert.equal(marker(r.npcs[0],restored),null);
});
test("the repaired trunk can be declined, retried and permanently returned independently",()=>{
  const s=createStory(seed);
  play(s,"porter",null,1);assert.ok(!s.get("t5_p4_ticket"));
  play(s,"porter",null,0);play(s,"coach");play(s,"coach","luggage",0,1);play(s,"porter");
  assert.ok(s.get("t5_p4_passenger")&&!s.get("t5_p4_case"));
  const town=buildTown({});installRoads(town,s.snapshot());
  assert.ok(town.trade_porter.cottage.standing.some(x=>x.id==="cottage-storage-chest"));
});
test("every added indoor clue, resident and rail is reachable from its doorway",()=>{
  for(const key of ["weights","records","warehouse","coach","porter","cellar","guild","toll","beer"]) {
    const room=world["trade_"+key],state=createState(room,defs),p=state.player;
    if(room.mechanisms)installMechanisms(state,createStory());
    const pending=new Set([...state.npcs,...state.interactables]);
    const queue=[[p.x,p.y]],seen=new Set();
    for(const [x,y] of queue) {
      if(seen.has(x+","+y))continue;
      seen.add(x+","+y);Object.assign(p,{x,y});resolveWorld(p,room.bounds,state.colliders);
      if(x!==p.x||y!==p.y)continue;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        p.facing={x:dx,y:dy};pending.delete(findInteractable(state)?.target);
        queue.push([x+dx/2,y+dy/2]);
      }
      if(!pending.size)break;
    }
    assert.deepEqual([...pending].map(x=>x.id),[],key);
  }
});

import {tickMechanisms} from "../src/sim/mechanisms.js";
import {restoreState} from "../src/sim/state.js";
import {updateRoad,accessRequirements,roadMap} from "../src/data/world/roadsRemember.js";
import {activeColliders} from "../src/sim/gates.js";
import {createHash} from "node:crypto";

test("all Wayroad kit bytes, dimensions and live art paths",()=>{
  const root="assets/old-wayroad/";
  const assets=JSON.parse(readFileSync(root+"old-wayroad-art-manifest.json")).productionAssets;
  assert.equal(Object.keys(assets).length,22);
  for(const [file,a] of Object.entries(assets)){
    const buf=readFileSync(root+file);
    assert.equal(createHash("sha256").update(buf).digest("hex"),a.sha256);
    assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20)],a.size);
  }
  for(const d of [...world.trade_wayroad.standing,...world.trade_square.standing.filter(a=>a.alternate)]){
    for(const file of [d.url,d.alternate].filter(Boolean)){
      const b=readFileSync(file);
      assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],d.size,file);
    }
  }
});
test("brake or load first, reload between operations, level and return permanently",()=>{
  for(const first of ["cargo","brake"]){
    const story=createStory({...seed,...accessRequirements,t5_p4_access:true});
    const room=world.trade_wayroad;
    let state=createState(room,defs);installMechanisms(state,story);
    function operate(id){
      for(let i=0;i<(id==="cargo"?2:1);i++){
        const target=state.interactables.find(t=>t.id===(id==="cargo"?"t5_p4_cargo":id));
        Object.assign(state.player,{x:target.x,y:target.y+.65,facing:{x:0,y:-1}});
        assert.equal(findInteractable(state).target.id,target.id);
        useDevice(state,story,target);tickMechanisms(state,story);
      }
    }
    operate(first);assert.ok(!story.get("t5_p4_crossing"));
    const save=sanitizeSave(makeSave(state,story),room,5);
    story.load(save.story);state=createState(room,defs);installMechanisms(state,story);restoreState(state,save);
    operate(first==="cargo"?"brake":"cargo");
    assert.ok(story.get("t5_p4_crossing"));
    assert.equal(state.blocks[0].x,30);
    assert.ok(!story.get("t5_p4_shortcut"));
    assert.deepEqual(room.exits[0].to,{room:"trade_square",x:48,y:4});
    assert.match(roadMap(state,story),/Wagon/);
  }
});
test("the full gorge and north lane block every approach except authorized crossings",()=>{
  for(const room of [world.trade_square,world.trade_wayroad]){
    const state=createState(room,defs),p=state.player;
    const town=room.tradePlaza, y=town?6.5:22;
    const blocked=x=>activeColliders(state).some(c=>Math.abs(x-c.x)<c.w/2+p.radius&&Math.abs(y-c.y)<c.h/2+p.radius);
    if(town){
      for(let x=44;x<=53;x+=.1)assert.ok(blocked(x));
      assert.ok(room.exits.find(e=>e.id==="north").when.t5_p4_access);
    }else{
      for(let x=0;x<72;x+=.1)if(x<55||x>=58)assert.ok(blocked(x),String(x));
      assert.ok(state.gates.find(g=>g.id==="shortcut").y<19);
      assert.ok(room.interactables.find(i=>i.id==="bolt").y<16);
    }
    state.gates[0].open=true;
    assert.ok(!blocked(town?48:36));
  }
});
test("no aggro on approach, rescue and label in order, restore companions exactly once",()=>{
  const story=createStory({...seed,...accessRequirements,t5_p4_access:true,t5_p4_melvin_away:true,t5_p4_farty_away:true});
  const state=createState(world.trade_wayroad,defs);
  updateRoad(state,story);assert.ok(state.enemies.every(e=>e.disabled));
  play(story,"wayroad","driver");play(story,"wayroad","arch");
  assert.ok(!story.get("t5_p4_rescued")&&!story.get("t5_p4_label"));
  state.player.y=17;updateRoad(state,story);
  assert.equal(state.enemies.filter(e=>!e.disabled).length,2);
  for(let i=0;i<65;i++)updateRoad(state,story);
  assert.ok(state.enemies.every(e=>!e.disabled));
  for(const e of state.enemies)e.hp=0;
  updateRoad(state,story);
  for(const id of ["stone","driver","arch"])play(story,"wayroad",id);
  refreshParty(state,story);
  assert.ok(!state.npcs.some(n=>n.id==="driver"));
  const town=buildTown({});installRoads(town,story.snapshot());
  assert.equal(town.trade_wayroad.enemies.length,0);
  assert.equal(town.trade_guild.npcs.filter(n=>n.id==="driver_home").length,1);
  const a=createState(town.trade_archive,defs);
  const d=createDialogue({story,conversations:a.room.conversations});
  d.open("reference");while(d.isOpen){d.update(30);d.advance();}
  refreshParty(a,story);refreshParty(a,story);
  assert.deepEqual(a.party.map(n=>n.id),["melvin"]);
  assert.ok(!a.npcs.some(n=>n.id==="archive_clerk"));
  play(story,"beer");refreshParty(a,story);refreshParty(a,story);
  assert.ok(story.get("t5_p4_complete"));
  assert.equal(a.party.length,2);
  const complete = story.snapshot();
  play(story,"beer");
  play(story,"beer");
  refreshParty(a,story);
  assert.deepEqual(story.snapshot(),complete);
  assert.deepEqual(a.party.map(n=>n.id).sort(),["melvin","pants"]);
  assert.equal(investigation(story).questPicker.choices.length,0);
});
test("walkable approaches, no diagonal bypass of locked service bolt or gorge",()=>{
  const room=world.trade_wayroad,state=createState(room,defs);
  installMechanisms(state,createStory());
  const p=state.player;
  function explore(start){
    const cols=activeColliders(state),queue=[start],seen=new Set(),reachable=new Set(),targets=new Set();
    for(const [x,y] of queue){
      const key=x+","+y;
      if(seen.has(key))continue;
      seen.add(key);
      Object.assign(p,{x,y});resolveWorld(p,room.bounds,cols);
      if(p.x!==x||p.y!==y)continue;
      reachable.add(key);
      for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0],[-1,1],[1,1],[-1,-1],[1,-1]]){
        p.facing={x:dx,y:dy};
        targets.add(findInteractable(state)?.target.id);
        queue.push([x+.5*dx,y+.5*dy]);
      }
    }
    return {reachable,targets};
  }
  const south=explore([36,56]);
  for(const id of ["brake","t5_p4_cargo","platform","stone","keeper","housing","fare","bench","trunk_lid","hoop"])assert.ok(south.targets.has(id),id);
  assert.ok(!south.targets.has("bolt")&&!south.reachable.has("36,15"));
  assert.ok(south.reachable.has("56,23"));
  state.gates[0].open=true;
  const north=explore([36,56]);
  for(const id of ["driver","arch","bolt","scrap"])assert.ok(north.targets.has(id),id);
  state.gates[0].open=false;state.gates[1].open=true;
  assert.ok(explore([53,15]).reachable.has("36,56"));
});

test("investigation tracking advances in display order and honors manual pins", () => {
  const story = createStory({...seed, t5_p4_case:true, t5_p4_ticket:true});
  const active = () => investigation(story).questPicker.active;
  assert.equal(active(), 1);
  story.apply({tracked_side:3, t5_p4_weight:true});
  assert.equal(active(), 3);
  story.apply({t5_p4_carter:true});
  assert.equal(active(), 2);
  story.apply({tracked_side:5, t5_p4_records:true});
  assert.equal(active(), 5);
  story.apply({t5_p4_warehouse:true});
  assert.equal(active(), 5);
  story.apply({tracked_side:-1});
  assert.equal(active(), -1);
  story.apply({tracked_side:4});
  assert.equal(active(), 0);
  story.apply({t5_p4_access:true, t5_p4_complete:true});
  assert.equal(active(), undefined);
});

test("Wayroad pilot compass settles near an indoor or outdoor target and resumes on departure", () => {
  const story = createStory({...seed, t5_p4_case:true, t5_p4_ticket:true});
  for (const room of [world.trade_square, world.trade_weights]) {
    const bearing = guide(world, room, story);
    const point = bearing();
    assert.strictEqual(bearing({...point, x:point.x + 2}), point);
    const settled = bearing({...point, x:point.x + 1.4});
    assert.equal(settled.search, true);
    assert.equal(settled.stage, point.stage);
    assert.strictEqual(bearing({...point, x:point.x + 1.6}), settled);
    assert.strictEqual(bearing({...point, x:point.x + 1.8}), point);
    assert.strictEqual(bearing({...point, x:point.x + 1.6}), point);
  }
  story.apply({tracked_side:5});
  const bearing = guide(world, world.trade_square, story);
  const point = bearing();
  assert.equal(bearing(point).search, true);
  assert.match(bearing(point).stage, /^side:/);
});

test("Trade Town shares one exploration playlist indoors, with separate pub and Wayroad music", async () => {
  const {playlists} = await import("../src/data/music.js");
  assert.equal(world.trade_square.musicPlaylist, playlists.tradeTown);
  assert.equal(world.trade_weights.musicPlaylist, playlists.tradeTown);
  assert.equal(world.trade_pub.musicPlaylist, playlists.tavern);
  assert.equal(world.trade_wayroad.musicPlaylist, playlists.woods);
});

test("read freight evidence and road directions stay in the journal after reload", () => {
  const story = createStory({...seed, t5_p4_case:true});
  const state = {room:world.trade_square, player:{x:53,y:49}};
  assert.deepEqual(investigation(story).evidence, []);
  assert.doesNotMatch(roadMap(state, story), /Main bridge south/);

  const board = createDialogue({story, conversations:world.trade_square.conversations});
  assert.ok(board.open("trade_square_notice_53_49"));
  board.update(30);
  assert.deepEqual(investigation(story).evidence, []);
  for (let i = 0; i < 10 && board.isOpen; i++) {
    board.update(30);
    board.advance();
  }
  play(story, "records", "dispatch");
  play(story, "records", "dispatch");
  const restored = createStory();
  restored.load(story.toJSON());

  const evidence = investigation(restored).evidence;
  assert.equal(evidence.filter(line => line.startsWith("Dispatch")).length, 1);
  assert.ok(evidence.some(line => line.includes("9 o’clock")));
  assert.ok(evidence.some(line => line.includes("Old Wayroad north")));
  assert.ok(!evidence.some(line => line.startsWith("Return")));
  assert.match(roadMap(state, restored), /Main bridge south/);
});

test("a finished save with the old Greta loop restores the party and skips the archive scene", () => {
  for (const [fartyAway, melvinAway] of [[true, true], [false, true], [true, false]]) {
    const story = createStory({...seed, ...accessRequirements, t5_p4_complete:true,
      t5_p4_reunion:true, t5_p4_hearing:true, t5_p4_access:true,
      t5_p4_farty_away:fartyAway, t5_p4_melvin_away:melvinAway,
      t5_p4_passenger:true});
    const town = buildTown({});
    installRoads(town, story.snapshot());
    const state = createState(town.trade_archive, defs);
    refreshParty(state, story);
    const repaired = story.snapshot();
    refreshParty(state, story);

    assert.deepEqual(story.snapshot(), repaired);
    assert.deepEqual(state.party.map(n => n.id).sort(), ["melvin", "pants"]);
    assert.ok(!state.npcs.some(n => n.id === "archive_clerk"));
    assert.equal(repaired.t5_p4_farty_away, false);
    assert.equal(repaired.t5_p4_melvin_away, false);
    assert.ok(repaired.t5_p4_complete && repaired.t5_p4_passenger);

    const reloaded = createStory();
    reloaded.load(story.toJSON());
    play(reloaded, "beer");
    assert.deepEqual(reloaded.snapshot(), repaired);
  }
});
