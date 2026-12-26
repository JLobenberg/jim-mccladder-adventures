import test from "node:test";
import assert from "node:assert/strict";
import {rooms,start} from "../src/firstCultist.js";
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
test("the arc locks on, can be sidestepped and leaves a counter opening",()=>{
  const s=enter(), idle=enter();
  assert.deepEqual(s.party.map(p=>p.id),["melvin"]);
  advance(s,126);
  assert.ok(s.hazards.length>3);
  advance(s,55,{moveX:1,moveY:0});
  advance(idle,181);
  assert.equal(s.player.hp,4);
  assert.equal(idle.player.hp,3);
  advance(s,5);
  assert.ok(s.enemies[0].armor>1);
  advance(s,82);
  assert.equal(s.hazards.length,3);
  assert.equal(new Set(s.hazards.map(h=>h.delay)).size,3);
  assert.deepEqual(s.midgame.unlocked,[]);
});
test("victory cancels lightning and brings only one passive reinforcement",()=>{
  const s=enter();
  advance(s,140);s.enemies[0].hp=0;
  advance(s,500);
  assert.equal(s.hazards.length,0);
  assert.equal(s.midgame.phase,"won");
  assert.equal(s.enemies.length,2);
  assert.equal(s.player.hp,4);
  assert.equal(s.events.filter(e=>e.type==="cultistWon").length,1);
});
