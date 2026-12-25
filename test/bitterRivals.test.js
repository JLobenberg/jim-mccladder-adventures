import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildWorld,practiceStart,roundGoal,director,tendVault,watchRoundCheckpoints} from "../src/data/bitterRivals.js";
import {storyRooms} from "../src/data/storyRooms.js";
import * as test4 from "../src/data/test4.js";
import {passageOpen} from "../src/story/ledgerCompass.js";
import {LAST_ROUND,ORIGINAL} from "../src/save/slots.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {createStory} from "../src/story/story.js";
import {createState,indexDefs,step,respawn,restoreState,createLoadout,ENEMIES} from "../src/sim/index.js";
import {makeSave,sanitizeSave} from "../src/save/save.js";
import {findInteractable} from "../src/sim/interact.js";
import {installMechanisms,tickMechanisms,checkpointBattle} from "../src/sim/mechanisms.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {syncParty} from "../src/sim/party.js";
import {floorMap} from "../src/ui/floorMap.js";
import {combatCues} from "../src/audio/sfx.js";
import {aimCandidates} from "../src/input/rangedAim.js";
import {activeColliders} from "../src/sim/gates.js";
import {walkable} from "./walkable.js";

const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
const accepted={...practiceStart,tc3_bitter_accepted:true};
const world=flags=>buildWorld({story:{flags}},{},new Map());
function talk(room,story,id,...choices){
  const dialogue=createDialogue({story,conversations:room.conversations});
  assert.ok(dialogue.open(id));
  const lines=[];
  while(dialogue.isOpen){
    dialogue.update(60);lines.push(dialogue.view().text);
    if(dialogue.choosing){
      assert.ok(choices.length);
      dialogue.chooseIndex(choices.shift());
    }else dialogue.advance();
  }
  assert.equal(choices.length,0);
  return lines.join(" ");
}
function floor(extra={}){
  const flags={...accepted,...extra};
  const story=createStory(flags),room=roomForCombatProfile(world(flags).uw_1);
  const s=createState(room,defs);
  s.player.loadout=createLoadout(2);
  installMechanisms(s,story);
  const tick=(input={})=>{
    tickMechanisms(s,story);
    for(const g of s.gates) g.open=!!story.get(g.openWhen);
    tendVault(s);
    step(s,{moveX:0,moveY:0,...input},1/60);
  };
  tick();
  return {story,s,tick,room};
}

test("the two brewers require friends and never enter either Adventure registry",()=>{
  const before=world({co_publican:true});
  for(const rooms of [before,storyRooms(LAST_ROUND,{story:{flags:accepted}}),storyRooms(ORIGINAL)]){
    assert.equal(rooms.dry_tap.npcs.length,1);
    assert.doesNotMatch(JSON.stringify(rooms),/tc3_bitter/);
  }
  const pub=world({...practiceStart,co_supper:true}).dry_tap;
  const state=createState(pub,defs),can=walkable(state);
  for(const [x,y,id] of [[17.5,12.5,"mike-mcgurk"],[20.5,12.5,"mark-mcflurp"],[12,8,"round_guild"],[4,6,"round_barrel"],[12,15,null]]){
    assert.ok(can(x,y),id);Object.assign(state.player,{x,y,facing:{x:0,y:-1}});
    if(id) assert.equal(findInteractable(state)?.target.id,id);
  }
  const story=createStory({co_friends:true,co_supper:true});
  assert.match(talk(pub,story,"tc3_bitter_table",1,2),/haven’t brewed together/);
  assert.equal(story.get("tc3_bitter_accepted"),false);
  assert.equal(world(story.snapshot()).uw_1.bossReward,undefined);
  talk(pub,story,"tc3_bitter_table",0);
  assert.ok(story.get("tc3_bitter_accepted"));
  assert.match(roundGoal(story,pub).sides[0].text,/Fields/);
  assert.equal(story.get("co_route"),false);
});

test("annex opens from Survey only, preserves the main locks and conceals its map",()=>{
  const {s,room,story,tick}=floor({uw_survey:true,uw_rations:true,uw_stash:true,wild_guard:true});
  const original=storyRooms(LAST_ROUND).uw_1;
  assert.deepEqual(room.exits,original.exits);
  assert.deepEqual(room.gates.slice(0,original.gates.length),original.gates);
  assert.doesNotMatch(floorMap(story,s),/>Vault<|>Gauge</);
  const can=walkable(s);
  assert.ok(can(80,68)&&can(84.5,73.5)&&can(89,75));
  assert.ok(!can(67,75)&&!can(63,75)&&!can(60,75));
  assert.ok(!story.get("tc3_bitter_fight"));
  assert.match(talk(room,story,"tc3_bitter_cask"),/docket/);
  talk(room,story,"tc3_bitter_docket");
  for(const wrong of [0,2]){
    talk(room,story,"tc3_bitter_cask",wrong);tick();
    assert.ok(!story.get("tc3_bitter_calibrated"));
  }
  talk(room,story,"tc3_bitter_cask",1);tick();
  assert.ok(walkable(s)(67,75));
  talk(room,story,"tc3_bitter_locker");talk(room,story,"tc3_bitter_release");
  assert.ok(!story.get("tc3_bitter_book")&&!story.get("tc3_bitter_bolt"));
  Object.assign(s.player,{x:58,y:74.5,facing:{x:1,y:0}});
  for(let i=0;i<40;i++) tick({moveX:1});
  assert.ok(s.player.x<59);
  assert.equal(findInteractable(s),null);
  assert.ok(!story.get("uw_twin"));
});

test("the steward commits, signals both ways and yields real guard and dodge counters",()=>{
  assert.equal(ENEMIES.brewhand.attack.windup,38);
  for(const block of [true,false]){
    const {s,tick,story}=floor({tc3_bitter_calibrated:true});
    const p=s.player,e=s.enemies.at(-1);
    assert.equal(e.hp,12);assert.ok(e.duel&&e.dropped);
    Object.assign(p,{x:73.5,y:75,facing:{x:-1,y:0}});
    syncParty(s,story);
    for(let i=0;i<100;i++){
      const input={};
      if(e.mode==="attack" && !e.duelOpening){
        if(block && e.t>=32)input.block=true;
        if(!block && e.t===34) input.press={action:"dodge",moveX:-1,moveY:0};
      }
      if(e.duelOpening&&!p.dodge){
        input.moveX=Math.sign(e.x-p.x);
        if(Math.abs(e.x-p.x)<1.6) input.press={action:"attack",moveX:input.moveX,moveY:0};
      }
      tick(input);
      if(s.events.some(ev=>ev.type==="duelCounter"))break;
    }
    assert.ok(s.events.some(ev=>ev.type==="duelBrace"));
    assert.ok(combatCues(s.events).includes("heavy"));
    assert.ok(s.events.some(ev=>ev.type==="duelOpening"&&ev.blocked===block));
    assert.ok(s.events.some(ev=>ev.type==="duelCounter"));
    assert.equal(p.hp,5);
  }
});

test("retreat, travel and death preserve the puzzle and never regenerate cleared loot",()=>{
  const {s,tick,story,room}=floor({tc3_bitter_calibrated:true});
  const guard=s.enemies.at(-1);
  Object.assign(s.player,{x:76,y:75});tick();
  assert.ok(guard.provoked);
  Object.assign(s.player,{x:86,y:75});
  for(let i=0;i<120;i++)tick();
  assert.ok(!guard.provoked&&guard.x<78);
  guard.hp=3;
  const woods=world(accepted).dry_forest;
  checkpointBattle(s,story,woods);
  assert.equal(checkpointBattle(createState(woods,defs),story,room)[guard.id],3);
  Object.assign(s.player,{x:73.5,y:75,hp:1});
  for(let i=0;i<140&&!s.player.defeated;i++)tick();
  assert.ok(s.player.defeated);
  respawn(s);tick();
  assert.ok(!s.player.defeated && story.get("tc3_bitter_calibrated"));
  s.enemies.at(-1).hp=0;tick();
  respawn(s);tick();
  assert.ok(story.get("tc3_bitter_fight"));
  assert.equal(s.enemies.at(-1).hp,0);
  assert.ok(s.enemies.at(-1).dropped);
});

test("protected notebook, once-only exchange, west return and three saved verdicts with a full pack",()=>{
  const {story,room,s,tick}=floor({tc3_bitter_calibrated:true,tc3_bitter_fight:true,schnitzel_coin:12});
  syncParty(s,story);
  const bag=s.player.inventory.backpack;
  for(let i=0;i<bag.length;i++) bag[i]={itemId:"water",qty:1};
  const original=structuredClone(bag);
  Object.assign(s.player,{x:67,y:74.6,facing:{x:0,y:-1}});
  tick();
  assert.match(talk(room,story,findInteractable(s).target.dialogue),/Forty pages/);
  assert.match(floorMap(story,s),/>Vault</);
  const scene=director.nextScene(s,story);
  assert.equal(scene,"tc3_bitter_exchange");
  story.apply(director.effects[scene]);assert.equal(director.nextScene(s,story),null);
  talk(room,story,"tc3_bitter_release");tick();
  const data=makeSave(s,story);
  restoreState(s,sanitizeSave(data,room,5));
  assert.deepEqual(s.player.inventory.backpack,original);
  for(let i=0;i<95;i++)tick({moveX:-1});
  assert.ok(s.player.x<59);
  const pub=world(story.snapshot()).dry_tap,barks=new Set();
  for(let option=0;option<3;option++){
    const branch=createStory(story.snapshot());
    assert.match(talk(pub,branch,"tc3_bitter_table",option),/Half a potato/);
    branch.load(JSON.parse(JSON.stringify(branch)));
    barks.add(talk(pub,branch,"tc3_bitter_table"));
    assert.equal(branch.get("tc3_bitter_verdict"),option+1);
    assert.equal(branch.get("schnitzel_coin"),19);
    assert.ok(roundGoal(branch,pub).sides[0].done);
  }
  assert.equal(barks.size,3);
});

test("old supper saves checkpoint each new milestone once and keep other side quests independent",()=>{
  const story=createStory({...practiceStart,co_supper:true,round_cask_member:true,uw_complete:true});
  const checkpoint=watchRoundCheckpoints(story);
  assert.equal(checkpoint(),undefined);
  for(const key of ["accepted","clue","calibrated","fight","book","spoken","bolt","paid"]){
    story.apply({["tc3_bitter_"+key]:true});
    assert.match(checkpoint().notice,key==="paid"?/7 Schnitzelcoins/:/A Matter of Taste/);
    assert.equal(checkpoint(),undefined);
    assert.equal(watchRoundCheckpoints(story)(),undefined);
  }
  story.apply({round_mended:true});
  assert.equal(checkpoint(),"Lost Unmentionables");
});

test("the party waits for safety before talking about the notebook",()=>{
  const {s,story}=floor({tc3_bitter_calibrated:true,tc3_bitter_fight:true,tc3_bitter_book:true});
  Object.assign(s.player,{x:67,y:75});
  const enemy=s.enemies.find(e=>e.hp>0);
  Object.assign(enemy,{x:71,y:75});
  assert.equal(director.nextScene(s,story),null);
  enemy.hp=0;
  s.player.attack={};
  assert.equal(director.nextScene(s,story),null);
  s.player.attack=null;
  assert.equal(director.nextScene(s,story),"tc3_bitter_exchange");
});

test("retreat through the grille protects the steward from companions and Beer Blast until reentry",()=>{
  const {s,tick,story,room}=floor({tc3_bitter_calibrated:true});
  const g=s.enemies.at(-1),p=s.player;
  Object.assign(p,{x:77,y:75});
  tick();
  assert.ok(g.provoked);
  syncParty(s,story);
  Object.assign(g,{x:77.8,y:75,hp:3});
  Object.assign(p,{x:81.28,y:73.94});
  for(const ally of s.party) Object.assign(ally,{x:78.5,y:75});
  for(let i=0;i<200;i++)tick();
  assert.ok(g.disabled && !g.provoked);
  assert.equal(g.hp,3,"no companion hits after retreat");
  const d=Math.hypot(g.x-p.x,g.y-p.y);
  const shotDirection={x:(g.x-p.x)/d,y:(g.y-p.y)/d};
  assert.deepEqual(aimCandidates(p,shotDirection,[g],activeColliders(s),7,.3),[]);
  tick({press:{action:"ranged",shotDirection}});
  for(let i=0;i<110;i++)tick();
  assert.ok(s.events.some(e=>e.type==="spill"));
  assert.equal(g.hp,3,"manual fire cannot hit the disengaged steward");
  assert.equal(story.get("tc3_bitter_fight"),false);
  const woods=world(accepted).dry_forest;
  checkpointBattle(s,story,woods);
  assert.equal(checkpointBattle(createState(woods,defs),story,room)[g.id],3);
  tick({press:{action:"ranged",shotDirection}});
  for(let i=0;i<9;i++) tick();
  assert.equal(s.projectiles.length,1);
  for(const ally of s.party) ally.cooldown=40;
  Object.assign(p,{x:76.4,y:75});
  for(let i=0;i<20;i++) tick();
  assert.equal(g.hp,3,"a shot launched outside cannot follow Jim back in");
  tick();
  assert.ok(g.provoked && !g.disabled);
  assert.equal(aimCandidates(p,{x:1,y:0},[g],[],7,.3).length,1);
  for(let i=0;i<150&&g.hp>0;i++)tick({press:{action:"attack",moveX:1,moveY:0}});
  tick();
  assert.ok(story.get("tc3_bitter_fight"));
  assert.ok(!story.get("tc3_bitter_bolt"));
  talk(room,story,"tc3_bitter_locker");
  talk(room,story,"tc3_bitter_release");tick();
  assert.ok(s.gates.find(g=>g.id==="tc3_bitter_bars").open);
  checkpointBattle(s,story,woods);
  assert.equal(checkpointBattle(createState(woods,defs),story,room)[g.id],0);
});

test("Test 4 tasting directions follow the actual freight lock on both initial and repeat visits",()=>{
  const id="tc3_bitter_table";
  const flags={co_friends:true,co_publican:true,co_first:true,co_seal:true,co_assist:true};
  const rooms=test4.buildWorld({story:{flags}},{},new Map());
  const pub=rooms.dry_tap,gate=rooms.dry_forest.exits.find(e=>e.id==="east");
  assert.equal(rooms.uw_1.bossReward,undefined);
  assert.deepEqual(test4.director.scripts.tc3_bitter_exchange,director.scripts.tc3_bitter_exchange);
  for(let mask=0;mask<8;mask++){
    const story=createStory({...flags,co_route:!!(mask&1),round_hops:!!(mask&2),round_water:!!(mask&4)});
    const open=passageOpen(gate,story);
    const initial=talk(pub,story,id,1,0);
    assert.match(initial,/Four ingredients.*Thursdays.*haven’t brewed together/);
    assert.equal(story.get("tc3_bitter_accepted"),true);
    const journal=()=>test4.roundGoal(story,pub).sides[0].text;
    for(const text of [initial,talk(pub,story,id),journal()]){
      assert.equal(text.includes("northeast"),open);
      assert.match(text,open?/south wall/:/No hurry|when the freight road opens/);
    }
    story.apply({co_route:true,round_hops:true,round_water:true});
    assert.match(talk(pub,story,id),/eastern freight road.*south wall/);
    assert.match(journal(),/Receiving Halls.*Survey Office.*south wall/);
  }
  const old=createStory({...flags,tc3_bitter_paid:true,tc3_bitter_verdict:2,schnitzel_coin:17});
  assert.match(talk(pub,old,id),/agreed to supervise.*own potato/);
  assert.equal(old.get("schnitzel_coin"),17);
  assert.equal(test4.talkPrompt(pub.npcs.at(-1),old),undefined);
  const baseline=world(flags).dry_tap;
  assert.ok(baseline.npcs.slice(-2).every(n=>n.facing==="south"));
  assert.match(talk(baseline,createStory(flags),id,2),/Four ingredients, Mark/);
});
