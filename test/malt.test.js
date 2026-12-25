import { readFileSync } from "node:fs";
import { checkSheet } from "../tools/check-assets.mjs";
import { decodePng } from "../tools/png.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { maltRooms } from "../src/data/world/maltTrials.js";
import { campaignById } from "../src/data/campaigns.js";
import { createState, createLoadout, step, respawn, restoreState, findInteractable, countOf } from "../src/sim/index.js";
import { restoreVictories } from "../src/sim/state.js";
import { createStory } from "../src/story/story.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { rank, installProgression, awardXP } from "../src/sim/progression.js";
import { makeSave, sanitizeSave, createSaveStore } from "../src/save/save.js";
import { maltRoute } from "./maltRoute.js";
const room=roomForCombatProfile(maltRooms.malt_floor);
const campaign=campaignById("malt-trials");
function start(raw){
  const s=createState(room),p=s.player,story=createStory(campaign.initial);
  p.loadout=createLoadout(2);
  const data=raw && sanitizeSave(raw,room,rank(room.progression,k=>raw.story.flags[k]).maxHp);
  if(raw) story.load(data.story);
  installMechanisms(s,story);
  if(raw) restoreState(s,data);
  installProgression(s,story);
  restoreVictories(s,story);
  function tick(input={},n=1){
    for(let i=0;i<n;i++){
      if(input.interact) useDevice(s,story,findInteractable(s).target);
      tickMechanisms(s,story);
      step(s,{moveX:0,moveY:0,...input},1/60);
      if(evaluateTriggers(room.triggers,s.enemies,story))restoreVictories(s,story);
      for(const g of s.gates) g.open=!!story.get(g.openWhen);
    }
  }
  const put=(x,y)=>Object.assign(p,{x,y,prevX:x,prevY:y,facing:{x:0,y:-1}});
  return {s,story,p,tick,put,foe:id=>s.enemies.find(e=>e.id===id)};
}
test("five linked bouts to purse with only player controls, both side bets and no defeat",()=>{
  const {s,p,story,tick}=start(),levels=[];
  for(const input of maltRoute(s,story)){
    if(input.shot){
      if(input.shot.includes("won")) levels.push(s.progression.current.level);
    }else tick(input);
    assert.ok(!p.defeated,"defeat at "+[p.x,p.y,s.tick]);
  }
  assert.deepEqual(levels,[2,3,4,5,5]);
  assert.equal(s.progression.current.xp,165);
  assert.ok(story.get("malt_done"));
  assert.equal(countOf(p.inventory,"cellar_apron"),1);
  assert.equal(countOf(p.inventory,"pub_pretzel"),2);
});

const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+" != "+y);
test("shield mitigates incoming front attacks, commits its facing, and foam pries it open",()=>{
  for(const side of ["front","rear","foam","shot"]){
    const {tick,put,foe}=start(),e=foe("rim_shield");
    put(e.x,e.y+1.35);
    tick();
    assert.equal(e.move,"bash");
    const back=side==="rear";
    if(back) put(e.x,e.y-1.35);
    tick({moveY:back?1:-1,press:{action:side==="shot"?"ranged":side==="foam"?"splash":"attack",moveY:back?1:-1,moveX:0}});
    tick({},15);
    close(8-e.hp,({front:.3,rear:1.5,foam:.75,shot:.225})[side]);
    if(side==="foam") assert.ok(e.open && e.y<90);
  }
});
test("bash hits only on active frames, once, and can be guarded",()=>{
  for(const block of [true,false]){
    const {put,tick,p}=start();
    put(11.5,91.3);
    tick({block},37); assert.equal(p.hp,5);
    tick({block}); assert.equal(p.hp,block?5:4);
    if(block) assert.equal(p.guard,4);
    p.invuln=0; tick({block},5);
    assert.equal(p.hp,block?5:4);
  }
});
test("rush deals two, respects guard and dodge, hits scenery and exposes weak hoops",()=>{
  for(const response of ["stand","guard","dodge","wall"]){
    const {tick,put,p,foe,s}=start(),e=foe("run_golem");
    put(e.x,e.y+1.25);
    const block=response==="guard";
    tick({block},58);
    assert.equal(p.hp,5);
    if(response==="wall") put(e.x+3,e.y+1);
    tick({block,dodge:response==="dodge",moveY:response==="dodge"?-1:0},4);
    assert.equal(p.hp,response==="stand"?3:5);
    if(block)assert.equal(p.guard,3);
    if(response==="dodge")assert.ok(s.events.some(a=>a.type==="evade"));
    tick({},40);
    assert.ok(e.open);
    if(response==="wall"){
      close(e.x,11.5);
      assert.ok(e.y<=78-e.radius && e.y>77);
      put(e.x,e.y-1.2);
      tick({attack:true,moveY:1});tick({},8);
      close(e.hp,14-2.25);
    }
  }
});
test("boil marks the ground for 51 ticks, ignores block and never follows a sidestep",()=>{
  for(const walk of [true,false]){
    const {put,tick,p,foe}=start(),e=foe("still_witch");
    put(e.x,e.y+4);tick();
    tick(walk?{moveX:1}:{block:true},51);
    assert.equal(p.hp,5);
    tick({block:true},8);
    assert.equal(p.hp,walk?5:4);
  }
});
test("one serving per witch, spent even on interruption, death or mid-cast reload",()=>{
  for(const cancel of [true,false]){
    const {s,story,put,tick,foe}=start(),e=foe("round_witch"),a=foe("round_shield");
    a.hp=3;
    put(e.x,e.y+1.25);
    tick();
    assert.equal(e.move,"brew");
    const loaded=start(makeSave(s,story));
    loaded.tick({},5);
    assert.notEqual(loaded.foe(e.id).move,"brew");
    tick({moveY:-1,attack:cancel}); tick({},83);
    assert.equal(a.hp,3);
    tick();
    assert.equal(a.hp,cancel?3:6);
    assert.ok(story.get("spent_round_witch"));
    tick({},130);
    assert.notEqual(e.move,"brew");
    respawn(s);put(14,35);foe(a.id).hp=2;tick();
    assert.notEqual(foe(e.id).move,"brew");
  }
});
test("death, retry, load and repeated credit preserve a single receipt and the earned stats",()=>{
  const {s,p,tick,story,put,foe}=start();
  put(11.5,91.3);
  foe("rim_shield").hp=.2;
  tick({attack:true,moveY:-1});tick({},30);
  assert.equal(p.hp,6);
  assert.equal(s.progression.current.xp,20);
  put(11.5,73.3);
  for(let i=0;i<900 && !p.defeated;i++) tick();
  assert.ok(p.defeated);
  assert.equal(makeSave(s,story),null);
  respawn(s);
  assert.equal(p.hp,6);
  assert.equal(p.y,80);
  assert.equal(foe("rim_shield"),undefined);
  const saved=makeSave(s,story);
  const again=start(saved);
  awardXP(again.s,"rim_shield");awardXP(again.s,"not_a_victory");
  assert.equal(again.p.hp,6);
  assert.equal(again.s.progression.current.xp,20);
  awardXP(again.s,"run_golem");
  again.tick({attack:true});
  close(again.p.attack.damage,1.75);
  const capped=rank(room.progression,()=>true);
  assert.deepEqual([capped.level,capped.maxHp,capped.attack],[5,7,.5]);
  assert.equal(rank(room.progression,()=>1e5).xp,0);
});
test("pilot storage cannot overwrite the active campaign or its Continue pointer",()=>{
  const map=new Map(),storage={setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k)};
  const {s,story}=start();
  assert.ok(campaign.development && !campaign.sessionOnly && campaign.start===room.id);
  const test5=createSaveStore({campaign:"test5",storage});
  test5.write({...makeSave(s,story),room:"wild_halls"});
  const original=[...map];
  const pilot=createSaveStore({campaign:campaign.id,storage,remember:false});
  pilot.write(makeSave(s,story));
  assert.equal(pilot.read().room,room.id);
  pilot.clear();
  assert.deepEqual([...map],original);
  assert.equal(start().s.progression.current.xp,0);
});

test("mixed-bout ranged victory survives partial retry and reload without farming",()=>{
  const {s,put,tick,foe,story}=start();
  const e=foe("round_witch");
  put(e.x,e.y+2);
  e.hp=.5;
  tick({ranged:true,moveY:-1});
  tick({},23);
  assert.equal(e.hp,0);
  assert.equal(story.get("won_round"),false);
  assert.equal(s.progression.current.xp,15);
  respawn(s);
  assert.equal(foe(e.id).hp,0);
  const loaded=start(makeSave(s,story));
  assert.equal(loaded.foe(e.id).hp,0);
  assert.equal(loaded.foe("round_shield").hp,8);
  loaded.tick({},90);
  assert.equal(loaded.s.progression.current.xp,15);
});
test("Malt sheets match all four directional rows and all eight animation columns",()=>{
  for(const role of ["golem","witch","shield"]){
    const image=decodePng(readFileSync(new URL("../assets/sprites/malt/"+role+".png",import.meta.url)));
    assert.deepEqual(checkSheet(image,{cols:8,rows:4,frameW:32,frameH:40},role),{errors:[],warnings:[]});
  }
});
