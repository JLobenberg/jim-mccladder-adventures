import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {rooms,start,startAfterFight,beginFight,retry,finishRoad,finishEscape,guide,shots,voices,pendingPresentation} from "../src/cultistStory.js";
import {campaignById} from "../src/data/campaigns.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {createState} from "../src/sim/state.js";
import {step} from "../src/sim/step.js";
import {hurtPlayer} from "../src/sim/damage.js";
import {snapshot} from "../src/sim/snapshot.js";
import {createBossBar,createCultistBossStack} from "../src/ui/bossBar.js";
import {initMidgame} from "../src/sim/midgame.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {addItem,countOf,useItem} from "../src/sim/inventory.js";
import {topUp} from "../src/sim/loadout.js";
import {createCultistBarks} from "../src/audio/cultistBarks.js";
import {chapters} from "../src/data/goneToIreland/checkpoints.js";
import {createPlayer} from "./helpers/strangerBot.js";
import {STRANGER,PLAN,TIMING,chain,slidePint,strangerCall} from "../src/sim/stranger.js";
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
function fight(s,style={}){
 const play=createPlayer(style);
 for(let i=0;i<60*240&&s.midgame.phase==="fight"&&!s.player.defeated;i++)tick(s,play(s));
 return s;
}
test("normal lead-up is real, passive courier, no future skills; near-defeat escape without a kill",()=>{
 const c=campaignById("first-cultist-story");assert.ok(c.development&&c.sessionOnly);
 const s=enter(),p=s.player;assert.equal(p.maxHp,5);assert.equal(p.loadout.mug,"wooden_tankard");assert.deepEqual(s.midgame.unlocked,[]);
 assert.equal(guide(s).label,"Clear the road");
 assert.equal(s.enemies.length,3);assert.ok(s.enemies[0].disabled);
 walk(s);assert.equal(s.midgame.phase,"meeting");assert.ok(s.events.some(e=>e.type==="cultistMeet"));
 const hp=p.hp;beginFight(s);assert.equal(p.hp,hp);assert.equal(s.enemies.length,1);
 fight(s);assert.equal(s.midgame.phase,"escape");assert.equal(s.enemies[0].hp,1);assert.ok(!s.events.some(e=>e.id==="road-courier"&&e.kill));
 assert.ok(s.events.some(e=>e.type==="cultistEscape"));assert.ok(s.events.some(e=>e.message==="Jim: Your round."),"he got his pint back");
 console.log("Playable lead-up + duel seconds, final health:",s.tick/60,p.hp);
});
test("idle loses and retries at boss with current standard kit",()=>{
 const s=enter();beginFight(s);
 for(let i=0;i<2000&&!s.player.defeated;i++)tick(s);
 assert.ok(s.player.defeated);retry(s);
 assert.equal(s.midgame.phase,"fight");assert.equal(s.player.hp,s.player.maxHp);
 assert.equal(s.enemies[0].hp,STRANGER.hp);assert.equal(s.midgame.pints.length,0);assert.equal(s.midgame.slack,6);
 assert.deepEqual(s.midgame.unlocked,[]);
 fight(s);assert.equal(s.midgame.phase,"escape");
});
test("three then two full boss copies; only zero hearts triggers Last Stand",()=>{
 const s=enter();startAfterFight(s);
 const p=s.player,m=s.midgame;
 p.hp=1;p.invulnerable=true;
 assert.ok(finishEscape(s));
 for(let i=0;i<125;i++)tick(s);
 assert.equal(s.enemies.length,3);
 for(const e of s.enemies){assert.equal(e.hp,STRANGER.hp);assert.equal(e.maxHp,STRANGER.hp);assert.equal(e.duelPhase,0);assert.equal(e.armor,STRANGER.ward);}
 assert.equal(new Set(s.enemies.map(e=>e.cultistContext.duel)).size,3);
 for(let i=0;i<125;i++)tick(s);
 assert.equal(s.enemies.length,5);
 assert.equal(new Set(s.enemies.map(e=>e.id)).size,5);
 assert.equal(new Set(s.enemies.map(e=>e.cultistContext.duel)).size,5);
 assert.ok(s.enemies.every(e=>e.maxHp===STRANGER.hp));
 assert.equal(snapshot(s).midgame.cultistCasts.length,5);
 // One heart and even far beyond the old time fallback is not sufficient.
 for(let i=0;i<1200;i++)tick(s);
 assert.equal(m.phase,"escalation");assert.equal(p.hp,1);
 assert.ok(!s.events.some(e=>e.type==="cultistHandoff"));
 p.invulnerable=false;p.invuln=0;p.dodgeI=0;
 assert.ok(hurtPlayer(s,1,p.x,p.y,{blockable:false}));
 assert.equal(p.hp,0);assert.equal(p.defeated,false);
 tick(s);assert.equal(m.phase,"handoff");assert.equal(pendingPresentation(s),"last_stand");
 assert.equal(s.respawnIn,0);assert.equal(s.events.filter(e=>e.type==="cultistHandoff").length,1);
 tick(s);assert.equal(s.events.filter(e=>e.type==="cultistHandoff").length,1);
});
test("standing still against real copied duels naturally depletes hearts",()=>{
 const s=enter();startAfterFight(s);finishEscape(s);
 for(let i=0;i<60*90&&s.midgame.phase!=="handoff";i++)tick(s);
 assert.equal(s.midgame.phase,"handoff");
 assert.equal(s.player.hp,0);assert.equal(s.player.defeated,false);
 assert.equal(s.enemies.length,5);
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
   e.duelPhase=2;e.lessonFloor=1;e.hp=1.15;e.armor=.5;p.x=16;p.y=hit==="ranged"?14.3:13.35;p.prevX=p.x;p.prevY=p.y;p.facing={x:0,y:-1};
   const m=s.midgame;m.until=500;
   if(hit==="companion"){s.party[0].x=e.x;s.party[0].y=e.y+.8;s.party[0].cooldown=0;}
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
   s.player.invuln=0;s.player.dodgeI=0;s.player.hp=1;hurtPlayer(s,1,s.player.x,s.player.y,{blockable:false});tick(s);s.events.length=0;assert.equal(pendingPresentation(s),"last_stand");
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
 s.player.invuln=0;s.player.dodgeI=0;s.player.hp=1;hurtPlayer(s,1,s.player.x,s.player.y,{blockable:false});tick(s);assert.equal(pendingPresentation(s),"last_stand");
});

/* ---- the rebuilt fight: lightning goes to the pint ---- */
const duel=()=>{const s=enter();beginFight(s);s.player.invulnerable=true;return s;};
const place=(s,x,y)=>{slidePint(s,{x,y},{x,y:y+.001});Object.assign(s.midgame.pints.at(-1),{x,y,vx:0,vy:0});};
test("a pint knocked back to him takes the lightning with it; one left alone hurts whoever is beside it",()=>{
 const s=duel(),m=s.midgame,e=s.enemies[0],p=s.player;
 while(!m.pints.length)tick(s);
 while(m.pints[0].vx||m.pints[0].vy)tick(s);
 const k=m.pints[0];Object.assign(p,{x:k.x,y:k.y+.9,facing:{x:0,y:-1}});
 tick(s,{moveY:-1,attack:true});
 for(let i=0;i<60;i++)tick(s);
 assert.ok(Math.hypot(k.x-e.x,k.y-e.y)<=STRANGER.near,"it stops at his feet");
 const hp=e.hp;while(m.pints.length)tick(s);
 assert.equal(e.hp,hp-STRANGER.shock);assert.ok(m.until-m.ticks>120);assert.equal(e.armor,STRANGER.open);assert.match(strangerCall(m),/Shocked/);
 const r=duel(),q=r.player;q.invulnerable=false;while(!r.midgame.pints.length)tick(r);
 for(let i=0;i<200&&r.midgame.pints.length;i++){const g=r.midgame.pints[0];Object.assign(q,{x:g.x+1,y:g.y});tick(r);}
 assert.equal(q.hp,q.maxHp-1);assert.equal(r.enemies[0].hp,r.enemies[0].maxHp);
});
test("a Beer Blast and a Foam Splash move a pint too",()=>{
 for(const act of ["ranged","splash"]){
  const s=duel(),m=s.midgame,p=s.player;Object.assign(p,{x:16,y:18,facing:{x:0,y:-1}});m.duel.wait=999;
  place(s,16,act==="ranged"?15.5:17);const y=m.pints[0].y;
  tick(s,{moveY:-.01,[act]:true});for(let i=0;i<70;i++)tick(s);
  assert.ok(m.pints[0].y<y-1,act);
 }
});
test("three rounds: no hit skips one, the second pours two, the third opens the gate and pulls",()=>{
 const s=duel(),m=s.midgame,e=s.enemies[0],p=s.player,seen=[];
 for(const round of [1,2]){
  e.hp=e.lessonFloor;s.events.length=0;tick(s);assert.equal(e.duelPhase,round);assert.equal(e.armor,0);
  const line=s.events.find(v=>v.type==="strangerLine");assert.ok(voices.some(v=>v.speaker==="The Hooded Stranger"&&v.text===line.text&&existsSync(v.path)),"already recorded");
  for(let i=0;i<400&&!m.pints.length;i++){Object.assign(p,{x:16,y:18});tick(s);}
  assert.equal(m.pints.length,2);seen.push(m.duel.move);
 }
 assert.deepEqual(seen,["round","drag"]);
 Object.assign(p,{x:16,y:18});const y=p.y;for(let i=0;i<60;i++)tick(s);
 assert.ok(p.y<y-1.5,"the gate pulls Jim north");
 const at=p.y;for(let i=0;i<30;i++)tick(s,{moveY:1});assert.ok(p.y>at+1,"and he can walk out of it");
 assert.deepEqual(PLAN.map(x=>x[0]),["round","round","drag"]);assert.ok(TIMING.arc.windup>=48&&TIMING.lock>=20);
});
test("lightning runs from him to the nearest pint and on to the next",()=>{
 const lines=chain({x:0,y:0},[{x:6,y:0},{x:3,y:0}]);
 assert.deepEqual(lines.map(l=>[l.x,l.len]),[[0,3],[3,3]]);
});
test("understanding the pint matters: a slow player who uses it beats a quicker one who only swings",()=>{
 const time=style=>{const s=enter();beginFight(s);s.player.invulnerable=true;const t=s.tick;fight(s,style);assert.equal(s.midgame.phase,"escape");return (s.tick-t)/60;};
 const smart=time({lag:22}),swinging=time({lag:12,pints:false});
 assert.ok(smart>25&&smart<110,"a proper fight, not a slog: "+smart);assert.ok(swinging>smart*1.4,smart+" / "+swinging);
});
test("original leftover pints and five copied bosses retain independent attacks and routes",()=>{
 const s=enter();startAfterFight(s);finishEscape(s);
 for(let i=0;i<125;i++)tick(s);
 const m=s.midgame;assert.equal(m.pints.length,2);
 s.player.invulnerable=true;
 for(let i=0;i<350&&!m.routes?.some(r=>r.pint);i++)tick(s);
 const route=m.routes.find(r=>r.pint);assert.ok(route?.storm);
 const h=s.enemies.find(e=>e.id===route.caster),hp=h.hp,ctx=h.cultistContext;
 assert.ok(ctx.pints.length);
 for(const k of ctx.pints)Object.assign(k,{x:h.x,y:h.y+.8,vx:0,vy:0});
 for(let i=0;i<400&&ctx.pints.length;i++)tick(s);
 assert.ok(h.hp<hp);
 for(let i=0;i<300;i++)tick(s);
 assert.equal(m.cultistDuels.length,5);
 assert.ok(m.cultistDuels.every(d=>d.context.duel.rounds>0||d.context.duel.move!==null));
 assert.equal(new Set(m.cultistDuels.map(d=>d.context.pints)).size,5);
});

test("the original HUD uses one named stranger bar, then three and five individually labeled stacked bars",()=>{
 const element=()=>({children:[],hidden:false,attrs:{},style:{},classList:{add(){},toggle(){}},append(...els){this.children.push(...els)},setAttribute(k,v){this.attrs[k]=v}});
 const stage=element(),doc={createElement:element};stage.ownerDocument=doc;
 const duelBar=createBossBar(stage,"Hooded stranger",[1/3,2/3],{exactLabel:true});
 const stack=createCultistBossStack(stage);
 const s=enter();beginFight(s);
 duelBar({...s.enemies[0],awake:true,call:"The first round"},true);stack(s,true);
 assert.equal(stage.children[0].children[0].textContent,"Hooded stranger");
 assert.equal(stage.children.filter(e=>!e.hidden).length,1);
 startAfterFight(s);finishEscape(s);for(let i=0;i<125;i++)tick(s);
 duelBar(null,true);stack(s,true);
 assert.equal(stage.children.filter(e=>!e.hidden).length,3);
 for(let i=0;i<270;i++)tick(s);
 stack(s,true);assert.equal(stage.children.filter(e=>!e.hidden).length,5);
 const bars=stage.children.slice(1);
 for(const b of bars){assert.equal(b.children[0].textContent,"Cultist");assert.equal(b.attrs["aria-label"],"Cultist health");}
 assert.equal(new Set(bars.map(b=>b.style.top)).size,5);
 s.enemies[1].hp=STRANGER.hp/2;stack(s,true);
 assert.equal(bars[1].attrs["aria-valuenow"],"50");assert.equal(bars[0].attrs["aria-valuenow"],"100");
 stack(s,false);assert.ok(bars.every(b=>b.hidden));
});

import {HORDE_CUE,LAST_STAND_CUES,nextLastStandCue,hordeFrameAt} from "../src/render/lastStandVideo.js";
test("original Last Stand uses two horde illustrations over the preexisting Jim voice, once before the rescue",()=>{
 assert.equal(HORDE_CUE.time,HORDE_LINE.time);
 assert.equal(HORDE_CUE.text,HORDE_LINE.text);
 assert.equal(HORDE_CUE.voice,HORDE_LINE.path);
 assert.equal(HORDE_CUE.frames.length,2);
 assert.equal(new Set(HORDE_CUE.frames.map(f=>f.art)).size,2);
 for(const f of HORDE_CUE.frames)assert.ok(existsSync(f.art.slice(2)),f.art);
 assert.ok(existsSync(HORDE_CUE.voice.slice(2)));
 assert.deepEqual(LAST_STAND_CUES.map(c=>c.id),["horde","arrival","shield"]);
 assert.deepEqual(RESCUE_CUES.map(c=>c.id),["arrival","shield"]); // Claude unaffected
 const seen=new Set();
 assert.equal(nextLastStandCue(3.09,seen),null);
 assert.equal(nextLastStandCue(3.1,seen).id,"horde");
 seen.add("horde");
 assert.equal(nextLastStandCue(5.7,seen),null);
 assert.equal(nextLastStandCue(9.667,seen).id,"arrival");
 seen.clear();assert.equal(nextLastStandCue(3.1,seen).id,"horde");
 assert.equal(hordeFrameAt(1.29),0);assert.equal(hordeFrameAt(1.3),1);
});
