import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import * as six from "../src/data/goneToIreland/index.js";
import * as seven from "../src/data/goneToIreland/leanEdition.js";
import {ARRIVAL,MEADOW_W,MEADOW_H,leanTapPoses} from "../src/data/goneToIreland/leanWorld.js";
import {chapters} from "../src/data/goneToIreland/chapters.js";
import {chapters as checkpoints} from "../src/data/goneToIreland/checkpoints.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {createState,indexDefs} from "../src/sim/index.js";
import {createStory} from "../src/story/story.js";
import {passageOpen,objectiveCue,passages} from "../src/story/ledgerCompass.js";
import {makeSave,sanitizeSave,saveKey} from "../src/save/save.js";
import {folklorePlacements} from "../src/sim/folklore.js";
import {chapterLaunchUrl,resolveChapter} from "../src/data/test4ChapterRouting.js";
import {shot,introductionStarts} from "../src/render/introductions.js";
import {walkable} from "./walkable.js";
const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
const clone=x=>structuredClone(x);
const meadow=()=>clone(chapters.meadow.save);
const layout=world=>Object.fromEntries(Object.entries(world).map(([id,r])=>[id,
 Object.fromEntries(["bounds","terrain","props","npcs","interactables","standing","exits","pickups","barriers","valleyArch","playerStart","edges"].map(k=>[k,r?.[k]]))]));
const point=(x,y)=>[Math.round(x*2)/2,Math.round(y*2)/2];
const near=(can,p)=>[-1,-.5,0,.5,1].some(dx=>[-1,-.5,0,.5,1].some(dy=>can(...point(p.x+dx,p.y+dy))));
test("expanded meadow is a Test Seven-only authored map; Test Six remains byte-for-byte data-identical",()=>{
 const prior=six.buildTrial(meadow());
 const seed=meadow(), newWorld=seven.buildTrial(seed),after=six.buildTrial(meadow());
 assert.deepEqual(layout(prior),layout(after));
 const m=newWorld.dry_arrival;
 assert.equal(m.bounds.maxX,MEADOW_W);assert.equal(m.bounds.maxY,MEADOW_H);
 assert.ok(MEADOW_H*MEADOW_W>=2*prior.dry_arrival.bounds.maxX*prior.dry_arrival.bounds.maxY);
 assert.equal(m.terrain.rows.length,MEADOW_H);assert.ok(m.terrain.rows.every(r=>r.length===MEADOW_W));
 assert.equal(prior.dry_arrival.valleyArch.y,16.5);assert.deepEqual(m.valleyArch,ARRIVAL);
 assert.equal(seed.player.y,ARRIVAL.y+.5);
 assert.deepEqual(m.exits,prior.dry_arrival.exits); // mandatory links and story gates
 assert.deepEqual(m.npcs,prior.dry_arrival.npcs);
 for(const id of ["poultry"])assert.deepEqual(m.enemies.find(e=>e.id===id),prior.dry_arrival.enemies.find(e=>e.id===id));
 assert.deepEqual(newWorld.last_threshold.interactables.find(i=>i.id==="valley_passage").device.to,
   {...prior.last_threshold.interactables.find(i=>i.id==="valley_passage").device.to,x:ARRIVAL.x,y:ARRIVAL.y+.5});
 assert.notEqual(saveKey("test6"),saveKey("test7"));
 for(const id of ["prison_block","tr_house","last_threshold","trade_square","uw_1","uw_2","uw_3"]){
   if(id==="last_threshold")continue;assert.deepEqual(layout(newWorld)[id],layout(prior)[id],id);
 }
});
test("all optional Meadow loops and essential destinations are collision reachable from the gate landing",()=>{
 const w=seven.buildTrial(meadow()),m=w.dry_arrival,s=createState(m,defs),can=walkable(s);
 assert.ok(can(ARRIVAL.x,ARRIVAL.y+4));
 assert.ok(!can(ARRIVAL.x,ARRIVAL.y-.5),"the gate surface is still solid");
 for(const p of [{x:19,y:11.25},{x:16,y:12},{x:16,y:1.5},{x:6,y:8.5},
   ...m.interactables.filter(t=>t.id.startsWith("lean_")||["dry-stool","gi_way_stones","gi_way_saucer","gi_way_picnic"].includes(t.id)),
   ...folklorePlacements("test6",m.id,true),...m.pickups.filter(p=>p.id.startsWith("lean_")),
   {x:7.5,y:34.5}])assert.ok(near(can,p),p.id??JSON.stringify(p));
 for(const p of m.pickups.filter(p=>p.id.startsWith("lean_")))assert.ok(can(...point(p.x,p.y)),p.id+" not in a prop");
 assert.ok(m.standing.filter(p=>p.id.startsWith("lean/saucer")).length>=3);
 for(const room of [m,w.dry_crossing])for(const p of room.standing||[])
   if(p.id.startsWith("lean/"))assert.ok(existsSync(p.url),p.url);
});
function show(state,story,edition=seven){
 const calls=[],conversations={},dialogue=createDialogue({story,conversations});
 const stage={visual:{actors:[]},cue(){},pose(){this.visual={actors:[]}},end(){},sound(id){calls.push(id)},reveal(){}};
 const performance=edition.createPerformance({state,story,dialogue,conversations,stage,commit:()=>true,notify(){}});
 return {calls,dialogue,stage,performance,drain(){
   for(let i=0;i<180&&performance.active;i++){
     performance.update(.4,false);
     if(dialogue.isOpen){dialogue.update(10);performance.advance();}
   }
   assert.ok(!performance.active,performance.scene);
 }};
}
test("Test 7 arrives through the real gate, tumbles and seals once before exploration; can resume safely",()=>{
 const seed=meadow();seed.story.flags.wild_reveal=true;
 const w=seven.buildTrial(seed),m=w.dry_arrival,state=createState(m,defs),story=createStory(seed.story.flags);
 const a=show(state,story);a.performance.skipReveal();
 a.performance.update(.02,false);assert.equal(a.performance.scene,"arch_arrival");
 a.performance.update(.75,false);assert.ok(a.stage.visual.trip>0 && state.player.y>ARRIVAL.y+1);
 assert.ok(a.calls.includes("crash"));assert.ok(!story.get("arch_sealed"));
 a.performance.update(1,false);assert.ok(story.get("arch_sealed"));
 assert.equal(a.calls.filter(c=>c==="roadClose").length,1);
 assert.ok(state.player.y>ARRIVAL.y+3);
 const saved=makeSave(state,story);
 const resumedRoom=seven.buildTrial(saved).dry_arrival,resumed=createState(resumedRoom,defs);
 Object.assign(resumed.player,sanitizeSave(saved,resumedRoom,5).player);
 const b=show(resumed,createStory(saved.story.flags));b.drain();
 assert.ok(!b.calls.includes("roadClose")&&!b.calls.includes("crash"));
 assert.ok(resumed.player.y>ARRIVAL.y+3);
});
test("Meadow story still gates the road on the chicken, Melvin and the saucers; the player discovers the bend",()=>{
 const seed=meadow(),w=seven.buildTrial(seed),room=w.dry_arrival,state=createState(room,defs),story=createStory({
  ...seed.story.flags,wild_reveal:true,arch_arrival:true,arch_sealed:true
 });
 const a=show(state,story);assert.ok(!passageOpen(room.exits[0],story));
 let goal=seven.roundGoal(story,room,false);assert.match(goal.text,/Explore Barstool Meadow/);
 assert.equal(objectiveCue(w,room,story,goal).search,true);
 a.performance.update(.1,false);assert.ok(!a.performance.active);
 Object.assign(state.player,{x:16,y:13});a.performance.update(.02,false);
 assert.equal(a.performance.scene,"chicken");a.drain();assert.ok(story.get("co_chicken"));
 story.apply({co_first:true,co_gravy:true});state.enemies=[];
 goal=seven.roundGoal(story,room,false);assert.match(goal.text,/movement in the bushes/);
 assert.equal(goal.navigation.label,"Rustling bushes");
 Object.assign(state.player,{x:19,y:12});a.performance.update(.02,false);
 assert.equal(a.performance.scene,"meeting");a.drain();assert.ok(story.get("co_seal"));
 assert.ok(!passageOpen(room.exits[0],story));
 Object.assign(state.player,{x:16,y:6});a.performance.update(.02,false);
 assert.equal(a.performance.scene,"gi_kindness");a.drain();
 assert.ok(passageOpen(room.exits[0],story));assert.ok(story.get("gi_peg"));
 assert.equal(room.exits[0].to.room,"dry_crossing");
});
test("all named chapter fixtures still sanitize into the actual Test 7 world and are not shared with Six",()=>{
 for(const [id,fixture] of Object.entries({...checkpoints,...introductionStarts(checkpoints)})){
   const fixtures={...checkpoints,...introductionStarts(checkpoints)};
   const url=new URL(chapterLaunchUrl("/game.html",fixtures,id,"leanworld7","test7"),"https://example.org");
   const entry=resolveChapter(url.searchParams,fixtures,"test7");
   assert.ok(entry&&!entry.invalid,id);
   assert.equal(resolveChapter(url.searchParams,fixtures,"test6"),null);
   const world=seven.buildTrial(entry.seed);
   const room=world[entry.seed.room];assert.ok(room,id);
   assert.ok(sanitizeSave(entry.seed,room,5),id);
   if(id==="meadow")assert.equal(entry.seed.player.y,ARRIVAL.y+.5);
   assert.deepEqual(fixture.save,fixtures[id].save);
 }
});
test("Test7 ordinary tap interactions remain voiced in world; special scenes keep their source panels",()=>{
 for(const key of ["publican","gi_asking","gi_address","gi_handwriting","gi_parcels","gi_slate","bar","guild"]){
   assert.ok(shot(key,0,{}));assert.equal(shot(key,0,{},true),undefined,key);
 }
 for(const key of ["meeting","entrance","friends","supper","gi_casks"])assert.equal(shot(key,0,{},true),shot(key,0,{}));
 assert.equal(shot("pies",6,{},true),"farty-pies-seal");
 assert.equal(shot("nest",0,{},true),undefined);
 assert.equal(shot("nest",8,{},true),"fields-coat");
});

test("The Dry Tap has two distinct temporary in-world actors synchronized with the original departure",()=>{
 const characters={},seed=clone(chapters.tap.save),room=seven.buildTrial(seed,characters).dry_tap,story=createStory(seed.story.flags);
 assert.ok(room.extraCast.some(a=>a.name==="Trudi")&&room.extraCast.some(a=>a.name==="Gentleman"));
 assert.ok(existsSync(characters["lean-trudi"])&&existsSync(characters["lean-gentleman"]));
 assert.ok(!room.npcs.some(n=>n.id==="lean_trudi"||n.id==="lean_gentleman"));
 assert.ok(!six.buildTrial(seed).dry_tap.extraCast?.some(a=>a.id.startsWith("lean_")));
 let actors=leanTapPoses(room,story,"publican",0,0);
 assert.ok(actors.every(a=>!a.hidden));
 actors=leanTapPoses(room,story,"publican",6,.72);assert.ok(actors[0].moving);
 actors=leanTapPoses(room,story,"publican",7,0);assert.ok(actors[0].hidden&&!actors[1].hidden);
 actors=leanTapPoses(room,story,"gi_address",2,0);assert.ok(actors[0].hidden&&!actors[1].hidden);
 story.apply({gi_tap:true});assert.ok(leanTapPoses(room,story,"gi_handwriting",0,0).every(a=>a.hidden));
});
