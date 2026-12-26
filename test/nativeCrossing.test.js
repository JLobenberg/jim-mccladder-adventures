import test from "node:test";
import assert from "node:assert/strict";
import {rooms,start} from "../src/nativeCrossing.js";
import {campaignById} from "../src/data/campaigns.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {createState} from "../src/sim/state.js";
import {step} from "../src/sim/step.js";
import {initMidgame} from "../src/sim/midgame.js";
import {setGateOpen,activeColliders} from "../src/sim/gates.js";

function enter(){
  const campaign=campaignById("lost-crossing");
  assert.ok(campaign.sessionOnly);
  const s=createState(roomForCombatProfile(rooms[campaign.start]));
  initMidgame(s);start(s);
  return s;
}
test("north crossing has native party, nonlethal wave and a solid gate when sealed",()=>{
  const s=enter();
  assert.deepEqual(s.party.map(p=>p.id),["melvin"]);
  for(let i=0;i<860;i++)step(s,{moveX:0,moveY:-1},1/60);
  assert.equal(s.midgame.reveal,false);
  assert.equal(s.midgame.seq,15);
  assert.ok(s.player.hp>0&&s.player.y>=22.5);
  assert.ok(s.gates[0].open);
  setGateOpen(s,"north",false);
  assert.ok(activeColliders(s).some(g=>g.id==="gate:north"));
});
test("ordinary melee or beer impacts can independently start the rescue",()=>{
  for(const attack of [true,false]){
    const s=enter();
    let shot=false;
    for(let i=0;i<1800&&!s.midgame.reveal;i++){
      step(s,{moveX:0,moveY:i<2?-1:0,attack:attack&&i%33<8,ranged:!attack&&i%65<17},1/60);
      shot||=s.projectiles.length>0;
    }
    assert.ok(attack?s.midgame.landed:shot);
    assert.ok(s.midgame.reveal);
    assert.ok(s.midgame.ticks>=735);
  }
});
