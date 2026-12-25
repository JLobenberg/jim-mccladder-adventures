import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildWorld,practiceStart,upgradeTest3Health} from "../src/data/bitterRivals.js";
import {storyRooms} from "../src/data/storyRooms.js";
import {LAST_ROUND,ORIGINAL} from "../src/save/slots.js";
import {dungeonSmash} from "../src/data/world/dungeonSmash.js";
import {BREWHAND_PILOT,brewhandPilotRooms} from "../src/data/world/brewhandPilot.js";
import {createStory} from "../src/story/story.js";
import {makeSave,sanitizeSave} from "../src/save/save.js";
import {createState,restoreState,respawn,ENEMIES,indexDefs} from "../src/sim/index.js";
import {checkpointBattle,installMechanisms,tickMechanisms} from "../src/sim/mechanisms.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {stepWaves,WAVE_DELAY} from "../src/sim/waves.js";

const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
const flags={...practiceStart,tc3_bitter_accepted:true,tc3_bitter_calibrated:true};
const world=f=>buildWorld({story:{flags:f}},{},new Map());
const hp=(s,id)=>{const e=s.enemies.find(e=>e.id===id);return [e.hp,e.maxHp];};
const steward="tc3_bitter_steward";
function load(id,f,data){
  const rooms=world(data?.story.flags??f),room=roomForCombatProfile(rooms[id]);
  const s=createState(room,defs),story=createStory(f);
  const loaded=data && sanitizeSave(data,room,5);
  if(loaded)story.load(loaded.story);
  upgradeTest3Health(story,rooms,room,loaded);
  if(room.dungeon)installMechanisms(s,story);
  if(loaded)restoreState(s,loaded);
  return {s,story,rooms};
}

test("Test 3 doubles only enemy health across the shared story, even before the brewers appear",()=>{
  const adventure=storyRooms(LAST_ROUND),original=storyRooms(ORIGINAL),smash=dungeonSmash(320);
  const defaults=structuredClone(ENEMIES);
  const pilot=brewhandPilotRooms[BREWHAND_PILOT];
  const list=r=>[...r.enemies,...(r.waves||[]).flatMap(w=>w.enemies),...(r.ordinary?.members||[])];
  for(const f of [{},practiceStart,flags]){
    const rooms=world(f);
    for(const [id,r] of Object.entries(adventure)){
      const actual=list(rooms[id]);
      for(const base of list(r)){
        assert.deepEqual(actual.find(e=>e.id===base.id),{...base,hp:2*(base.hp??defaults[base.kind].hp)},base.id);
      }
      assert.deepEqual(rooms[id].targets,r.targets);
      assert.deepEqual(rooms[id].exits,r.exits);
    }
  }
  assert.deepEqual(ENEMIES,defaults);
  assert.deepEqual(storyRooms(LAST_ROUND),adventure);
  assert.deepEqual(storyRooms(ORIGINAL),original);
  assert.deepEqual(dungeonSmash(320),smash);
  assert.deepEqual(hp(createState(roomForCombatProfile(smash),defs),"smash_warden"),[20,20]);
  assert.deepEqual(hp(createState(roomForCombatProfile(pilot),defs),"duel_brewhand"),[6,6]);
  assert.deepEqual(hp(load("uw_3",flags).s,"uw_warden"),[44,44]);
  assert.deepEqual(hp(load("uw_1",flags).s,steward),[12,12]);
});

test("legacy partial health migrates once across both room saves and retreat flags",()=>{
  const {s,story}=load("uw_1",flags);
  const old=makeSave(s,story);
  delete old.story.flags.tc3_enemy_hp_scale;
  Object.assign(old.story.flags,{hp_uw_3_uw_warden:11,hp_uw_1_uw_entry_0:0,hp_uw_1_uw_entry_1:false});
  old.enemies={[steward]:3,uw_entry_0:0,uw_entry_1:1.25};
  let run=load("uw_1",flags,old);
  assert.deepEqual(hp(run.s,steward),[6,12]);
  assert.deepEqual(hp(run.s,"uw_entry_1"),[2.5,6]);
  run.s.enemies.find(e=>e.id===steward).hp=4.875;
  for(let i=0;i<2;i++){
    run=load("uw_1",flags,makeSave(run.s,run.story));
    assert.deepEqual(hp(run.s,steward),[4.875,12]);
    assert.deepEqual(hp(run.s,"uw_entry_0"),[0,6]);
    assert.equal(run.story.get("hp_uw_1_uw_entry_1"),false);
    assert.equal(run.story.get("hp_uw_3_uw_warden"),22);
  }
  const {rooms}=run;
  checkpointBattle(run.s,run.story,rooms.dry_forest);
  const retreat=load("dry_forest",run.story.snapshot());
  const returning=checkpointBattle(retreat.s,retreat.story,rooms.uw_1);
  assert.equal(returning[steward],4.875);
  assert.equal(returning.uw_entry_0,0);
  old.enemies[steward]=0;
  const dead=load("uw_1",flags,old);
  tickMechanisms(dead.s,dead.story);
  assert.equal(dead.story.get("tc3_bitter_fight"),true);
  respawn(dead.s);tickMechanisms(dead.s,dead.story);
  assert.deepEqual(hp(dead.s,steward),[0,12]);
});

test("reinforcements and returning patrols use doubled maxima with absolute damage",()=>{
  const {s,story}=load("dry_fields",flags);
  for(const enemy of s.enemies)enemy.hp=0;
  for(let i=0;i<=WAVE_DELAY;i++)stepWaves(s);
  assert.deepEqual(hp(s,"ginger"),[4,4]);
  s.enemies.find(e=>e.id==="ginger").hp=.75;
  s.enemies.find(e=>e.id==="pepper").hp=0;
  const saved=makeSave(s,story);
  const restored=load("dry_fields",flags,saved).s;
  assert.deepEqual(hp(restored,"ginger"),[.75,4]);
  assert.deepEqual(hp(restored,"pepper"),[0,3]);
  const woods=load("dry_forest",{...flags,patrol_dry_forest:1});
  const snapshot=makeSave(woods.s,woods.story);
  delete snapshot.story.flags.tc3_enemy_hp_scale;
  snapshot.enemies={"loop-walker":1.5,"loop-hen":0};
  const patrol=load("dry_forest",flags,snapshot).s;
  assert.deepEqual(hp(patrol,"loop-walker"),[3,8]);
  respawn(patrol);
  assert.deepEqual(hp(patrol,"loop-walker"),[3,8]);
  assert.deepEqual(hp(patrol,"loop-hen"),[0,4]);
});
