import test from "node:test";
import assert from "node:assert/strict";
import {rooms,start,retry} from "../src/firstCultist.js";
import {campaignById} from "../src/data/campaigns.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {createState} from "../src/sim/state.js";
import {step} from "../src/sim/step.js";
import {initMidgame} from "../src/sim/midgame.js";

function enter(){
  const campaign=campaignById("first-cultist");
  assert.ok(campaign.sessionOnly);
  const s=createState(roomForCombatProfile(rooms[campaign.start]));
  initMidgame(s);start(s);
  return s;
}
const advance=(s,n,input={})=>{for(let i=0;i<n;i++)step(s,input,1/60);};
test("lane commits twenty ticks before release and leaves an opening",()=>{
  const s=enter();
  advance(s,173);
  const lines=s.midgame.route.lines;
  advance(s,23,{moveX:1,moveY:0});
  assert.equal(s.midgame.route.lines,lines);
  advance(s,4);
  assert.equal(s.player.hp,4);
  assert.equal(s.midgame.until,264);
  advance(s,140);
  assert.equal(s.enemies[0].x,12.5);
});
test("idle loses and retry resets cast, health and adds bounded slack",()=>{
  const s=enter();
  for(let i=1;i<=5;i++){
    advance(s,1200);
    assert.ok(s.player.defeated);
    retry(s);
    assert.equal(s.midgame.slack,Math.min(i*6,24));
    assert.equal(s.player.hp,4);
    assert.equal(s.enemies.length,1);
    assert.equal(s.enemies[0].hp,12);
    assert.deepEqual(s.midgame.unlocked,[]);
  }
});
function play(s){
  const p=s.player,m=s.midgame,e=s.enemies[0],r=m.route;
  if(!e.hp)return {};
  const x=e.x-p.x,y=e.y-p.y,d=Math.hypot(x,y)||1;
  if(r && r.age>=-19 && r.age<1)return {moveX:y/d,moveY:-x/d};
  return {moveX:x/d,moveY:y/d,attack:d<1.55 && !p.attack && (m.until>m.ticks || r?.age>=1)};
}
test("native input duel",()=>{
  const s=enter();
  for(let i=0;i<4000&&!s.player.defeated&&s.midgame.phase!=='won';i++){
    step(s,play(s),1/60);
    if(s.midgame.fell && i+1-s.midgame.fell<75)assert.equal(s.enemies.length,1);
  }
  assert.ok(s.events.some(e=>e.message==="Cast broken!"));
  assert.equal(s.enemies.length,2);
  assert.equal(s.events.filter(e=>e.type==="cultistWon").length,1);
  assert.equal(s.midgame.phase,"won");
});
test("a cautious player can clear both phases with one smack per opening",()=>{
  const s=enter(),m=s.midgame;
  let last=0, forks=0;
  for(let i=0;i<4000&&m.phase!=="won";i++){
    const input=play(s);
    input.attack=!!input.attack && m.until>m.ticks && last!==m.turn;
    if(input.attack)last=m.turn;
    step(s,input,1/60);
    if(m.route?.fork && m.route.age===22){
      assert.equal(m.route.lines.length,3);
      forks++;
    }
  }
  assert.ok(forks>0);
  assert.equal(m.phase,"won");
  console.log("Cautious run seconds",m.ticks/60);
  assert.ok(m.ticks>=1800&&m.ticks<=3000,"ticks "+m.ticks);
});
