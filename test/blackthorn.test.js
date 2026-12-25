import test from "node:test";
import assert from "node:assert/strict";
import { blackthorn,keepGoal } from "../src/data/world/blackthorn.js";
import { campaignById } from "../src/data/campaigns.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { createStory } from "../src/story/story.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { createState, restoreState, findInteractable, inZone, step, createLoadout, respawn } from "../src/sim/index.js";
import { makeSave,sanitizeSave } from "../src/save/save.js";
import { walkable } from "./walkable.js";
import { floorMap } from "../src/ui/floorMap.js";

const [bawn,books,abbey,hall]=blackthorn.rooms;
function enter(room,save) {
  const state=createState(roomForCombatProfile(room)),p=state.player,story=createStory(blackthorn.initial);
  p.loadout=createLoadout(3);
  if(save) story.load(save.story);
  installMechanisms(state,story);
  if(save) restoreState(state,sanitizeSave(save,room,5));
  function update(){
    evaluateTriggers(room.triggers,state.enemies,story);
    tickMechanisms(state,story);
    for(const g of state.gates) g.open=!!story.get(g.openWhen);
  }
  update();
  function tick(intent={}){
    update();
    step(state,{moveX:0,moveY:0,...intent},1/60);
  }
  const can=(x,y)=>walkable(state)(x,y);
  function go(x,y){
    assert.ok(can(x,y),room.id+" can't get to "+x+","+y);
    Object.assign(p,{x,y,prevX:x,prevY:y});
    update();
  }
  function read(name,option) {
    const dialogue=createDialogue({conversations:room.conversations,story});
    dialogue.open("bk_scene_"+name);
    for(let i=0;dialogue.isOpen && i<60;i++){
      dialogue.update(20);
      if(dialogue.choosing){
        const choice=dialogue.view().choices.options.indexOf(option);
        assert.ok(choice>=0,option);
        dialogue.chooseIndex(choice);
      } else dialogue.advance();
    }
    assert.ok(!dialogue.isOpen);
    update();
  }
  function use(id,option){
    const t=state.interactables.find(i=>i.id===id || i.id==="bk_scene_"+id);
    assert.ok(t,id);
    go(t.x,t.y+.5);
    p.facing={x:0,y:-1};
    assert.equal(findInteractable(state)?.target.id,t.id);
    if(t.dialogue) read(id,option);
    else useDevice(state,story,t);
    update();
  }
  function clear(zone) {
    for(const e of state.enemies.filter(e=>e.id.startsWith("uw_"+zone+"_"))){
      assert.ok(can(e.x,e.y),e.id);
      e.hp=0;
    }
    update();
  }
  function reload(){return enter(room,JSON.parse(JSON.stringify(makeSave(state,story))));}
  return {state,p,story,update,tick,go,use,read,can,clear,reload};
}

test("independent break-ins, only the inside winch lowers the bridge",()=>{
  assert.ok(campaignById(blackthorn.id).sessionOnly);
  for(const room of blackthorn.rooms)for(const exit of room.exits){
    const landing=blackthorn.rooms.find(r=>r.id===exit.to.room);
    assert.ok(!landing.exits.some(e=>inZone(exit.to,e)),room.id);
  }
  for(const west of [true,false]){
    const {story,state,go,can,use,read,clear}=enter(bawn);
    read("brief");
    assert.match(keepGoal(bawn,story).text,/First Pour.*Ireland/);
    use("bk_survey");
    assert.doesNotMatch(floorMap(story,state),/Cobbler/);
    assert.ok(!can(43,35));
    if(west){
      use("bk_dry");
      assert.ok(!can(8,10));
      use("bk_boot_8");use("tag1");
      assert.ok(story.get("bk_tag1"));
    } else {
      use("bk_key");
      assert.ok(!can(43,35));
      clear("camp");use("bk_key");
    }
    go(43,35);
    assert.ok(!can(43,7));
    use("bk_winch");
    go(43,7);go(43,46);
    respawn(state);
    assert.deepEqual([state.player.x,state.player.y],[43,35]);
  }
});

test("Customs requires both proofs and remembers a partial stamp run",()=>{
  for(const west of [true,false]){
    let g=enter(books);
    function mass(){
      g.use("bk_load1");g.use("bk_load1");g.use("bk_load0");g.use("bk_load2");
      assert.ok(g.story.get("bk_mass"));
    }
    function stamp(){
      g.clear("loans");
      g.use("bk_hour_8");g.use("bk_hour_9");
      assert.match(keepGoal(books,g.story).task,/stamp release/);
      g.use("bk_hour_7");g=g.reload();
      g.use("bk_hour_9");g.use("bk_hour_8");
      assert.ok(g.story.get("bk_order"));
      assert.ok(!g.can(70,8));
      g.use("bk_panel");g.use("tag2");
    }
    (west?mass:stamp)();
    g.use("bk_signed");assert.ok(!g.can(43,7));
    (west?stamp:mass)();
    g.use("bk_signed");g.go(43,7);
    assert.ok(g.story.get("bk_tag2"));
  }
});

test("the abbey drains only after the wheel turns and the stamp rewards moving clear",()=>{
  const g=enter(abbey);
  g.use("bk_drain");
  assert.ok(!g.can(40,35));
  g.use("bk_a");g.use("bk_b");g.use("bk_c");g.use("bk_drain");
  assert.ok(g.can(40,35) && !g.can(59,38));
  g.clear("nave");g.go(59,38);
  assert.ok(!g.can(63,59));
  g.use("bk_stop");g.use("tag3");
  assert.ok(!g.can(40,6));
  g.go(64,15);
  for(let i=0;i<120;i++)g.tick();
  g.go(68,16);
  for(let i=0;i<66;i++)g.tick();
  assert.ok(g.story.get("bk_trial"));
  assert.equal(g.p.hp,g.p.maxHp);
  g.go(40,6);
  const back=g.reload();
  respawn(back.state);
  assert.deepEqual([back.p.x,back.p.y],[59,38]);
  assert.ok(back.can(40,6));
});

test("three missed stamps leave a walk-on release instead of a locked stair",()=>{
  const g=enter(abbey);
  g.story.apply({bk_drain:true,bk_choir:true});
  g.update();
  g.go(59,17);
  for(let i=0;i<500;i++)g.tick();
  assert.ok(!g.p.defeated && !g.story.get("bk_trial"));
  assert.equal(g.state.trial.misses,3);
  g.go(64,15);
  assert.ok(g.story.get("bk_trial"));
  g.go(40,6);
});

test("Blackthorn can be beaten with normal movement and smacks through both locked thresholds",()=>{
  const g=enter(hall);
  assert.ok(!g.can(20,20));
  g.read("challenge");g.go(20,26);
  assert.ok(!g.can(20,7));
  const e=g.state.enemies[0],p=g.p,shields=new Set();
  for(let n=0;n<3600 && !p.defeated && e.hp>0;n++){
    const intent={};
    let x=e.x,y=e.y+1;
    if(e.seal){
      shields.add(e.broken);
      [x,y]=hall.blackthorn.discs[e.broken];
    }
    // Choose a nearby safe spot for the entire volley, not only the
    // nearest mark. Closing to melee resumes after the last impact.
    const danger=g.state.hazards.length;
    if (danger) {
      const h=g.state.hazards[0];
      x=h.x+(h.x>20?-2.2:2.2);
      y=h.y+(h.y>22?-2.2:2.2);
      if(danger===5){
        if(g.state.hazards[1].x===h.x)y=h.y;
        else x=h.x;
      }
    }
    intent.moveX=Math.abs(x-p.x)>.14?Math.sign(x-p.x):0;
    intent.moveY=Math.abs(y-p.y)>.14?Math.sign(y-p.y):0;
    if(!danger && !e.seal && Math.hypot(e.x-p.x,e.y-p.y)<1.55){
      intent.moveY=-1;intent.attack=true;
    }
    g.tick(intent);
  }
  g.tick();
  assert.deepEqual([...shields],[0,1]);
  assert.equal(e.hp,0,"boss hp "+e.hp+", Jim hp "+p.hp);
  assert.ok(!p.defeated && g.story.get("bk_fell"));
  assert.equal(g.state.hazards.length,0);
  // The walkability flood starts at a half-tile sample.
  p.x=Math.round(p.x*2)/2;p.y=Math.round(p.y*2)/2;
  g.go(20,7);
  g.use("bottle");
  assert.ok(g.story.get("bk_first"));
  assert.ok(g.story.matches(g.state.interactables.find(t=>t.id==="bk_lift").device.when));
});

test("first coach belongs to the chosen passenger once, and the lost roll requires every ticket",()=>{
  for(const [choice,key] of [["Edda and her mother","bk_edda"],["I’m going home","bk_jack"],["Read the lost names","bk_list"]]){
    const g=enter(bawn);
    g.use("coda");assert.ok(!g.story.get("bk_ending"));
    g.use("hearth");assert.ok(!g.story.get("bk_done"));
    g.story.apply({bk_first:true,bk_tag1:true,bk_tag2:true});
    assert.throws(()=>g.use("hearth","Read the lost names"),/Read the lost names/);
    g.use("hearth","Give me a moment");assert.ok(!g.story.get("bk_done"));
    if(key==="bk_list")g.story.apply({bk_tag3:true});
    g.use("hearth",choice);
    assert.ok(g.story.get("bk_done") && g.story.get(key));
    g.use("hearth");
    g.use("coda");assert.ok(g.story.get("bk_ending"));
    assert.ok(keepGoal(bawn,g.story).complete);
  }
});
