import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {rooms,start,startAfterFight,beginFight,retry,finishRoad,finishEscape,guide,shots,voices,pendingPresentation} from "../src/cultistStory.js";
import {campaignById} from "../src/data/campaigns.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {createState} from "../src/sim/state.js";
import {step} from "../src/sim/step.js";
import {initMidgame} from "../src/sim/midgame.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {addItem,countOf,useItem} from "../src/sim/inventory.js";
import {topUp} from "../src/sim/loadout.js";
import {createCultistBarks} from "../src/audio/cultistBarks.js";
import {chapters} from "../src/data/goneToIreland/checkpoints.js";
const room=rooms.first_cultist_story;
const tick=(s,i={})=>step(s,i,1/60);
function enter(){const s=createState(roomForCombatProfile(room));initMidgame(s);start(s);return s;}
function aim(s,e,attack=true){
 const p=s.player,dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;
 return {moveX:dx/d,moveY:dy/d,attack:attack&&d<1.55&&!p.attack};
}
function walk(s){const p=s.player;for(let i=0;i<2400&&s.midgame.phase!=="meeting"&&!p.defeated;i++){
 if(s.midgame.phase==="road_clear"){assert.equal(pendingPresentation(s),"cultist_road_clear");assert.ok(finishRoad(s));assert.ok(!finishRoad(s));}
 const e=s.enemies.find(e=>e.id.startsWith("road-vermin")&&e.hp>0);
 tick(s,e?{...aim(s,e),attack:i%9===0&&Math.hypot(e.x-p.x,e.y-p.y)<1.6,ranged:i%40===0&&Math.hypot(e.x-p.x,e.y-p.y)>1.6}:{moveX:Math.max(-1,Math.min(1,(16-p.x))),moveY:-1});
 }return s;
}
function fight(s,careful=false){
 const p=s.player;let last=0;
 for(let i=0;i<4800&&s.midgame.phase!=="escape"&&!p.defeated;i++){
  const m=s.midgame,e=s.enemies[0],r=m.route,dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;
  let input;
  if(r&&r.age>=-19&&r.age<1)input={moveX:dy/d,moveY:-dx/d,dodge:r.age===-8};
  else {input=aim(s,e,m.until>m.ticks||r?.age>=1);if(careful){input.attack=input.attack&&last!==m.turn&&m.until>m.ticks;if(input.attack)last=m.turn;}}
  tick(s,input);
 }return s;
}
test("normal lead-up is real, passive courier, no future skills; near-defeat escape without a kill",()=>{
 const c=campaignById("first-cultist-story");assert.ok(c.development&&c.sessionOnly);
 const s=enter(),p=s.player;assert.equal(p.maxHp,5);assert.equal(p.loadout.mug,"wooden_tankard");assert.deepEqual(s.midgame.unlocked,[]);
 assert.equal(guide(s).label,"Clear the road");
 assert.equal(s.enemies.length,3);assert.ok(s.enemies[0].disabled);
 walk(s);assert.equal(s.midgame.phase,"meeting");assert.ok(s.events.some(e=>e.type==="cultistMeet"));
 const hp=p.hp;beginFight(s);assert.equal(p.hp,hp);assert.equal(s.enemies.length,1);
 fight(s);assert.equal(s.midgame.phase,"escape");assert.equal(s.enemies[0].hp,1);assert.ok(!s.events.some(e=>e.id==="road-courier"&&e.kill));
 assert.ok(s.events.some(e=>e.type==="cultistEscape"));assert.ok(s.events.some(e=>e.message==="Cast broken!"||e.message==="Winded! Strike now!"));
 console.log("Playable lead-up + duel seconds, final health:",s.tick/60,p.hp);
});
test("idle loses and retries at boss with current standard kit",()=>{
 const s=enter();beginFight(s);
 for(let i=0;i<2000&&!s.player.defeated;i++)tick(s);
 assert.ok(s.player.defeated);retry(s);
 assert.equal(s.midgame.phase,"fight");assert.equal(s.player.hp,s.player.maxHp);
 assert.equal(s.enemies[0].hp,12);assert.equal(s.midgame.slack,6);
 assert.deepEqual(s.midgame.unlocked,[]);
 fight(s,true);assert.equal(s.midgame.phase,"escape");
});
test("three then two; low HP and skilled time fallback both hand off once",()=>{
 for(const health of [1,5]){
 const s=enter();beginFight(s);fight(s);assert.equal(s.midgame.phase,"escape");
 s.player.hp=health;assert.ok(finishEscape(s));assert.equal(s.midgame.phase,"quiet");assert.equal(s.enemies.length,0);for(let i=0;i<125;i++)tick(s);assert.equal(s.enemies.length,3);
 const end=s.midgame.ticks+1020;
 while(s.midgame.phase!=="handoff"&&s.midgame.ticks<end&&!s.player.defeated){
  tick(s,health===5?{moveX:Math.sin(s.tick/40),moveY:Math.cos(s.tick/40),block:true}:{});
 }
 assert.equal(s.enemies.length,5);assert.equal(s.midgame.phase,"handoff");
 assert.equal(s.player.defeated,false);assert.equal(s.events.filter(e=>e.type==="cultistHandoff").length,1);
 assert.ok(!finishEscape(s));tick(s);assert.equal(s.events.filter(e=>e.type==="cultistHandoff").length,1);
 }
});
test("every real dialogue beat has one uniquely rendered panel and exact established voice file",()=>{
 const d=createDialogue({conversations:room.conversations});
 const panelIds=[];
 for(const [scene,convo] of Object.entries(room.conversations)){
  assert.ok(d.open(scene));const lines=convo.lines;assert.equal(shots[scene].length,lines.length);
  lines.forEach((line,i)=>{
   d.update(15);assert.equal(d.view().text,line.text);assert.equal(d.view().speaker,line.speaker);
   const id=shots[scene][i];panelIds.push(id);assert.ok(existsSync("assets/plot/cultist/"+id+".webp"));
   const voice=voices.find(v=>v.scene===scene&&v.speaker===line.speaker&&v.text===line.text);assert.ok(voice);assert.ok(existsSync(voice.path));
   d.advance();
  });assert.equal(d.isOpen,false);
 }
 assert.equal(new Set(panelIds).size,panelIds.length);
});
test("the prepared movie is exactly the approved granite closure file",()=>{
 const hash=createHash("sha256");
 for(let i=0;i<6;i++)hash.update(readFileSync("assets/plot/power/last-stand/approved-"+String(i).padStart(2,"0")+".bin"));
 assert.equal(hash.digest("hex"),"d12727e2f81d8208bb1ddd44b257b1efe17accda891db26ffe89a609cfa0035d");
});

// Browser cue drains must never strand the terminal progression. Exercise
// ordinary tankard and blast input plus Melvin's real party hit, at realistic
// near-defeat HP rather than calling the terminal resolver directly.
test("durable presentation survives drained one-frame events for melee, ranged and companion hits",()=>{
 for(const hit of ["melee","ranged","companion"]){
   const s=enter();beginFight(s);const p=s.player,e=s.enemies[0];
   e.hp=1.15;e.armor=.5;p.x=16;p.y=hit==="ranged"?14.3:13.35;p.prevX=p.x;p.prevY=p.y;p.facing={x:0,y:-1};
   const m=s.midgame;m.next=1000;m.until=500;
   if(hit==="companion"){s.party[0].x=e.x;s.party[0].y=e.y+.8;s.party[0].cooldown=0;m.turn=2;}
   for(let i=0;i<120&&m.phase==="fight";i++){
     tick(s,hit==="companion"?{}:{moveX:0,moveY:-1,[hit==="melee"?"attack":"ranged"]:i===0});
     s.events.length=0;
   }
   assert.equal(m.phase,"escape",hit);assert.equal(pendingPresentation(s),"cultist_escape",hit);assert.equal(p.defeated,false);
   assert.equal(e.hp,1);
   assert.ok(finishEscape(s));assert.equal(pendingPresentation(s),null);
   for(let i=0;i<125;i++)tick(s);
   assert.equal(m.phase,"escalation");assert.equal(s.enemies.length,3);
   m.arrival=m.ticks-270;tick(s);assert.equal(s.enemies.length,5);
   m.arrival=m.ticks-960;tick(s);s.events.length=0;assert.equal(pendingPresentation(s),"last_stand");
 }
});
test("only the six requested Jim and Melvin clips now use their verified v4 cast",()=>{
 const fixed=voices.filter(x=>["cultist_meet","cultist_escape"].includes(x.scene)&&["Jim","Melvin"].includes(x.speaker));assert.equal(fixed.length,6);
 for(const v of fixed){assert.equal(v.modelId,"eleven_v4");assert.ok(v.path.endsWith("-v4.mp3"));assert.equal(v.voiceId,v.speaker==="Jim"?"wg01jRdtEcKaG8ROhVeN":"ADdNBCZBXFGCRHv3v3UM");}
 for(const v of voices.filter(x=>x.speaker==="The Hooded Stranger")){assert.equal(v.voiceId,"6EU3dLLLYzGeNKDAlCCs");assert.ok(!v.path.endsWith("-v4.mp3"));}
});

test("major Road Gate is the open Last Stand standard, centered on the old road, collision unchanged",()=>{
 const gate=room.standing.find(x=>x.roadGate==="open");
 assert.ok(gate);assert.equal(gate.id,"last-stand-major-gate-open");
 assert.deepEqual([gate.x,gate.y,gate.size],[16,10.05,[512,159]]);
 assert.ok(room.barriers.some(x=>x.x===16&&x.y===5&&x.w===32&&x.h===10),"northern threshold remains impassable in this review");
 assert.notEqual(room.terrain.rows[11][15],"g");
 assert.notEqual(room.terrain.rows[11][16],"g");
});

test("pre-guild review kit uses normal Trade Town weapon and finite ordinary consumables, with no future skills",()=>{
 const c=campaignById("first-cultist-story"),s=enter(),p=s.player;
 assert.equal(chapters.town.save.inventory.equippedWeapon,p.loadout.mug);
 assert.equal(chapters.town.save.player.hp,p.maxHp);
 assert.deepEqual(c.kit,{pub_pretzel:2,fresh_foam_refill:1,hops:2,water:2});
 for(const [id,n] of Object.entries(c.kit))addItem(p.inventory,id,n);
 p.hp=3;p.loadout.fill=4;
 const ctx={heal:n=>{const x=Math.min(n,p.maxHp-p.hp);p.hp+=x;return x},mugFull:()=>p.loadout.fill===8,topUp:n=>topUp(p.loadout,n)};
 assert.ok(useItem(p.inventory,"pub_pretzel",ctx).ok);assert.equal(p.hp,5);assert.equal(countOf(p.inventory,"pub_pretzel"),1);
 assert.ok(useItem(p.inventory,"fresh_foam_refill",ctx).ok);assert.equal(p.loadout.fill,6);assert.equal(countOf(p.inventory,"fresh_foam_refill"),0);
 assert.deepEqual(s.midgame.unlocked,[]);assert.equal(p.loadout.mug,"wooden_tankard");
 assert.ok(c.sessionOnly);
});
test("combat barks are bounded and nonrepeating, Jim reacts once on the three-figure arrival",()=>{
 const bark=voices.filter(v=>v.scene==="cultist_bark");assert.equal(bark.length,4);
 for(const v of bark){assert.equal(v.voiceId,"6EU3dLLLYzGeNKDAlCCs");assert.equal(v.modelId,"eleven_multilingual_v2");assert.ok(existsSync(v.path));}
 const reaction=voices.find(v=>v.scene==="cultist_react");assert.equal(reaction.text,"Ah shite, the bastard wasn’t jokin’.");assert.equal(reaction.voiceId,"wg01jRdtEcKaG8ROhVeN");assert.equal(reaction.modelId,"eleven_v4");assert.ok(existsSync(reaction.path));
 let spoken=[],stops=0;const voice={active:false,say(scene,speaker,text){spoken.push([scene,speaker,text])},stop(){stops++}};
 const b=createCultistBarks(voice,voices,()=>0);
 assert.equal(b.update("meeting",30,true),null);
 assert.equal(b.update("fight",7.9,true),null);
 const first=b.update("fight",.2,true);assert.ok(first);
 assert.equal(b.update("fight",30,false),null);assert.ok(stops);
 assert.equal(b.update("fight",7.9,true),null);
 const second=b.update("fight",.2,true);assert.ok(second);assert.notEqual(first.text,second.text);
 assert.equal(b.update("escape",30,true),null);assert.equal(b.update("quiet",30,true),null);
 assert.equal(b.update("escalation",.1,false),null);
 assert.equal(b.update("escalation",.1,true).text,reaction.text);
 assert.equal(b.update("escalation",30,true),null);
 assert.equal(b.update("handoff",30,true),null);
 assert.equal(spoken.filter(v=>v[0]==="cultist_react").length,1);
 b.reset();assert.equal(b.update("fight",1,true),null);
 assert.ok(b.update("escalation",.1,true));
 const double=b.update("escalation",.1,true,{reinforced:true,safe:true});
 assert.equal(double.text,"Double Schite, even more of them!");
 assert.equal(b.update("escalation",.1,true,{reinforced:true,safe:true}),null);
 b.reset();b.update("escalation",.1,true);
 assert.equal(b.update("escalation",.1,true,{reinforced:true,safe:false}),null);
 assert.equal(b.update("escalation",.1,true,{reinforced:true,safe:true}),null);
 for(const scene of ["cultist_road_clear","cultist_reinforce","cultist_horde"]){
   const clip=voices.find(v=>v.scene===scene);assert.equal(clip.voiceId,"wg01jRdtEcKaG8ROhVeN");assert.equal(clip.modelId,"eleven_v4");assert.ok(existsSync(clip.path));
 }
});

test("delayed Last Stand master is complete while the prior approved backup remains intact",()=>{
 const hash=createHash("sha256");
 for(let i=0;i<6;i++)hash.update(readFileSync("assets/plot/power/last-stand/delayed-"+String(i).padStart(2,"0")+".bin"));
 assert.equal(hash.digest("hex"),"16d5efa9d083f4d4789316be8dbe5e28f63c8a5bf908b939b635ae14a0a59fb2");
});

import {hordeOffset,HORDE_LINE} from "../src/render/lastStandVideo.js";
test("cinematic cue is synchronized only inside the exact speech window",()=>{assert.equal(hordeOffset(3.09),null);assert.equal(hordeOffset(3.1),0);assert.ok(Math.abs(hordeOffset(4.1)-1)<1e-8);assert.equal(hordeOffset(5.7),null);assert.equal(HORDE_LINE.text,"Great Mercivul Jayyzus!");});

test("a failed prefetch is not cached; restored network refetches all six parts",async()=>{
 const {prepareLastStand}=await import("../src/render/lastStandVideo.js?retry-test");
 const old=globalThis.fetch;let calls=0,fault=true;
 globalThis.fetch=async url=>{calls++;return {ok:!(fault&&url.endsWith("03.bin")),arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer};};
 try {await assert.rejects(prepareLastStand());assert.equal(calls,6);fault=false;
   const restored=await prepareLastStand();assert.equal(restored.size,18);assert.equal(calls,12);
   assert.equal(await prepareLastStand(),restored);assert.equal(calls,12);
 }finally{globalThis.fetch=old;}
});

import {RESCUE_CUES,nextRescueCue} from "../src/render/lastStandVideo.js";
test("two original-voice rescue panels trigger once per playback at verified film beats",()=>{
 const seen=new Set();assert.equal(nextRescueCue(9.5,seen),null);
 for(const [i,t] of [9.667,17.4].entries()){
   const cue=nextRescueCue(t,seen);assert.equal(cue.id,RESCUE_CUES[i].id);
   assert.ok(existsSync(cue.art.slice(2)));assert.ok(existsSync(cue.voice.slice(2)));
   const clip=voices.find(v=>v.text===cue.text);assert.equal(clip.voiceId,"1cXc44EXBUpeoGH82sY3");assert.equal(clip.modelId,"eleven_v4");
   seen.add(cue.id);assert.equal(nextRescueCue(t,seen),null);
 }
 assert.equal(nextRescueCue(29,seen),null);seen.clear();assert.equal(nextRescueCue(9.667,seen).id,"arrival");
 assert.equal(new Set(RESCUE_CUES.map(c=>c.art)).size,2);
});

test("grounded Last Stand master is complete, preserving the precise prior audio and timing",()=>{
 const hash=createHash("sha256");
 for(let i=0;i<6;i++)hash.update(readFileSync("assets/plot/power/last-stand/grounded-"+String(i).padStart(2,"0")+".bin"));
 assert.equal(hash.digest("hex"),"8fb451e5995e0bdd4693b95205629ecfc373520d88a31557e40d993d70fbb0e2");
});


test("post-duel shortcut uses real escape panels and reaches the same three, two, and Last Stand without a fight",()=>{
 const campaign=campaignById("first-cultist-aftermath");
 assert.ok(campaign.development&&campaign.sessionOnly&&campaign.postDuel);
 assert.equal(campaign.start,room.id);
 assert.deepEqual(campaign.kit,campaignById("first-cultist-story").kit);
 const s=createState(roomForCombatProfile(room));initMidgame(s);startAfterFight(s);
 assert.equal(s.player.hp,2);assert.equal(s.player.defeated,false);
 assert.equal(s.enemies.length,1);assert.equal(s.enemies[0].id,"road-courier");assert.equal(s.enemies[0].hp,1);
 assert.ok(s.enemies[0].disabled);assert.equal(pendingPresentation(s),"cultist_escape");
 assert.equal(s.projectiles.length+s.hazards.length,0);assert.deepEqual(s.midgame.unlocked,[]);
 assert.ok(!s.events.some(e=>e.kill));
 const dialogue=createDialogue({conversations:room.conversations});assert.ok(dialogue.open(pendingPresentation(s)));
 const spoken=[];for(const line of room.conversations.cultist_escape.lines){dialogue.update(15);spoken.push(dialogue.view().text);dialogue.advance();}
 assert.ok(spoken.some(line=>line.includes("only an initiate")));
 assert.ok(finishEscape(s));assert.equal(s.midgame.phase,"quiet");
 for(let i=0;i<125;i++)tick(s);assert.equal(s.enemies.length,3);
 s.midgame.arrival=s.midgame.ticks-270;tick(s);assert.equal(s.enemies.length,5);
 s.midgame.arrival=s.midgame.ticks-960;tick(s);assert.equal(pendingPresentation(s),"last_stand");
});
