import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {rooms,start,beginFight,retry,finishEscape,guide,shots,voices} from "../src/cultistStory.js";
import {campaignById} from "../src/data/campaigns.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {createState} from "../src/sim/state.js";
import {step} from "../src/sim/step.js";
import {initMidgame} from "../src/sim/midgame.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
const room=rooms.first_cultist_story;
const tick=(s,i={})=>step(s,i,1/60);
function enter(){const s=createState(roomForCombatProfile(room));initMidgame(s);start(s);return s;}
function aim(s,e,attack=true){
 const p=s.player,dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;
 return {moveX:dx/d,moveY:dy/d,attack:attack&&d<1.55&&!p.attack};
}
function walk(s){const p=s.player;for(let i=0;i<2400&&s.midgame.phase!=="meeting"&&!p.defeated;i++){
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
