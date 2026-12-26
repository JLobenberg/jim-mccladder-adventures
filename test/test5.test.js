import { releaseRecruits } from "../src/sim/npcs.js";
import { createTest5Route } from "../src/data/test5/route.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { keyPocket } from "../src/ui/inventoryMenu.js";
import { createAdventureRoute } from "../src/story/adventureCompass.js";
import { questSelection } from "../src/story/questSelection.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as game from "../src/data/test5/index.js";
import { nextScene, sceneBook } from "../src/data/test5/scenes.js";
import { chapters } from "../src/data/test5/chapters.js";
import { chapters as legacyChapters } from "../src/data/test4Chapters.js";
import { chapterLaunchUrl,resolveChapter } from "../src/data/test4ChapterRouting.js";
import { createTitleMenu } from "../src/ui/titleMenu.js";
import { campaignById,CAMPAIGNS } from "../src/data/campaigns.js";
import { createStory } from "../src/story/story.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { passageOpen } from "../src/story/ledgerCompass.js";
import { CURRENT_ROUND, adventureSlot } from "../src/save/slots.js";
import { newAdventureSave } from "../src/save/newAdventure.js";
import { storyRooms } from "../src/data/storyRooms.js";
import { createSession } from "../src/save/session.js";
import { createSaveStore,makeSave,makeTransitionSave,sanitizeSave,saveKey,LAST_CAMPAIGN_KEY } from "../src/save/save.js";
import { createState,indexDefs,restoreState,wavesCleared,respawn } from "../src/sim/index.js";
import { restoreVictories } from "../src/sim/state.js";
import { stepWaves,WAVE_DELAY } from "../src/sim/waves.js";
import { installMechanisms,tickMechanisms,useDevice,checkpointBattle } from "../src/sim/mechanisms.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { createLoadout } from "../src/sim/loadout.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { recordVisit,renderMap,townMap } from "../src/ui/maps.js";
import { findInteractable, inZone } from "../src/sim/interact.js";
import { walkable } from "./walkable.js";

const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
const permutations=a=>a.length?a.flatMap((v,i)=>permutations(a.filter((_,j)=>i!==j)).map(t=>[v,...t])):[[]];
const initial=campaignById("test5").initial;
function run(seed,interrupt=false,named=false,trial=false){
  const g=createStory(initial),has=g.get;
  const frozen=new Map([[LAST_CAMPAIGN_KEY,"test3"],...CAMPAIGNS.filter(c=>c.id!=="test5").map(c=>[saveKey(c.id),"untouched"])]);
  if(named){
    frozen.delete(LAST_CAMPAIGN_KEY);
    for(const key of ["test5","adventure.2","adventure.3","adventure.v3.1","adventure.v3.3"])
      frozen.set(saveKey(key),"untouched");
  }
  const data=new Map(frozen);
  const storage={getItem:k=>data.get(k)??null,setItem(k,v){if(failed)throw Error("quota");data.set(k,v)},removeItem:k=>data.delete(k)};
  let s,d,c,rooms,failed=false;
  const slot=()=>adventureSlot(2,storage,true);
  if(named)assert.ok(slot().create("Brigid",seed??newAdventureSave(defs)));
  const saves=named?slot():createSaveStore({campaign:"test5",remember:false,storage});
  const session=named?createSession(saves.scope,saves.read().runId,storage,saves.revision):createSession("test5.0",undefined,storage);
  const arrival=save=>session.writeArrival(save,named?null:saves);
  const log=[],sounds=[];
  function tick(){
    if(s.room.dungeon||s.room.mechanisms)tickMechanisms(s,g);
    for(const gate of s.gates)gate.open=!!has(gate.openWhen);
    evaluateTriggers(s.room.triggers,s.enemies,g,wavesCleared(s));
    game.syncReturnToSenderStations(s,g);
  }
  function enter(raw){
    if(named)assert.equal(raw.route,CURRENT_ROUND);
    rooms=named?storyRooms(raw.route,raw):trial?game.buildTrial(raw):game.buildWorld(raw);
    const room=roomForCombatProfile(rooms[raw?.room??"wild_halls"]);
    s=createState(room,defs);
    if(named){
      s.route=raw.route;
      assert.equal(room.test5,true);
      assert.equal(room.foamSplashRadiusScale,1.35);
    }
    const saved=raw&&sanitizeSave(raw,room,5);
    if(raw){assert.ok(saved,room.id);g.load(saved.story);}
    game.upgradeTest3Health(g,rooms,room,saved);
    recordVisit(g,room.id);
    if(room.dungeon||room.mechanisms)installMechanisms(s,g);
    if(saved)restoreState(s,saved);else s.player.loadout=createLoadout(2);
    restoreVictories(s,g);
    const conversations={...room.conversations};
    d=createDialogue({story:g,conversations});
    c=game.createPerformance({state:s,story:g,conversations,dialogue:d,
      commit:()=>arrival(makeSave(s,g)),notify(){},music:null,
      stage:{visual:{},cue(){},pose(){},end(){},sound:k=>sounds.push(k),memory:()=>true,reveal(){}}});
    c.skipReveal();tick();
    assert.ok(game.roundGoal(g,room).text);
  }
  enter(named?saves.read():seed);
  const reload=()=>{
    const save=makeSave(s,g);
    if(!named)return enter(structuredClone(save));
    assert.ok(saves.write(save)||saves.isCurrent(save));
    const record=slot().read();
    assert.equal(record.playerName,"Brigid");
    enter(record);
  };
  const target=id=>[...s.interactables,...s.npcs].find(i=>i.id===id);
  const travel=id=>{
    assert.ok(!c.active&&!d.isOpen,"pending scene "+c.scene);
    const exit=s.room.exits.find(e=>e.id===id)||target(id);
    assert.ok(id==="ride"?has("co_manifest"):passageOpen(exit,g),id);
    const to=id==="ride"?s.room.freightRide:exit.to||exit.door||exit.device.to;
    if(to.set)g.apply(to.set);
    if(to.room==="dry_tap")g.apply({t5_visit:{add:1}});
    const enemies=checkpointBattle(s,g,rooms[to.room]);
    const next={...makeTransitionSave(s,g,to),enemies};
    if(named){
      assert.ok(arrival(next));
      enter(session.read().save);
    }else enter(next);
  };
  const use=(...ids)=>ids.map(id=>{assert.ok(target(id),id);const message=useDevice(s,g,target(id));tick();return message;});
  function advance(choice){
    if(interrupt&&c.active){
      const old=[c.scene,c.beat];
      enter(named?session.read().save:saves.read());
      assert.deepEqual([c.scene,c.beat],old);
    }
    if(!d.isOpen){c.update(20,false);return;}
    c.update(4,false);
    d.update(60);const view=d.view();log.push(view.text);
    if(view.choices){
      const index=view.choices.options.findIndex(t=>t.startsWith(choice));
      assert.ok(index>=0,choice+" missing in "+view.choices.options);
      c.advance(index);
    }else c.advance();
  }
  function finish(...choices){
    for(let i=0;i<120&&c.active;i++){
      d.update(60);
      advance(d.choosing?choices.shift():undefined);
    }
    assert.ok(!c.active,"stuck in "+c.scene);
    assert.deepEqual(choices,[]);
    tick();
  }
  function begin(id){
    const t=target(id);assert.ok(t,id);
    const scene=game.stationScene(t,g);
    assert.ok(scene,id);
    assert.ok(c.begin(scene),scene);
  }
  function talk(id,...choices){begin(id);finish(...choices);}
  function auto(id,...choices){c.update(.1,false);assert.equal(c.scene,id,s.room.id);finish(...choices);}
  function at(x,y){Object.assign(s.player,{x,y});tick();}
  function defeat(...ids){for(const id of ids)s.enemies.find(e=>e.id===id).hp=0;tick();}
  function read(id,choice=0){d.open(id,"Jim");while(d.isOpen){d.update(60);c.advance(d.choosing?choice:undefined);}tick();}
  function isolated(){for(const [k,v] of frozen)assert.equal(data.get(k),v);}
  return {get s(){return s;},get c(){return c;},get d(){return d;},g,has,at,defeat,travel,use,begin,talk,finish,auto,reload,advance,read,tick,isolated,sounds,log,target,fail:v=>failed=v};
}

function seals(a,order,reverse,torches){
  const {use,travel,defeat,has,at,auto}=a;
  auto("wild_pint");auto("wild_wake");use("wild_broken");at(52,43);auto("wild_inscription");
  for(const id of order){
    if(id==="stone"){
      const lever=()=>use("wl_hide_10","wl_handle");
      if(!reverse)lever();
      use("wl_rail","wl_reset_rail",...Array(5).fill("wl_rail"),"wl_reset_rail");
      if(reverse)lever();
      assert.ok(has("wl_divided"));use("wl_stone");
    }else if(id==="flame"){
      use("wl_fire_west","wl_reset_fire",...torches.map(x=>"wl_fire_"+x),"wl_flame");
    }else{
      travel("Down");use("wl_chime_echo");assert.equal(has("wl_song_step"),0);
      use(...["vessel","flame","stone","echo"].map(k=>"wl_chime_"+k));assert.ok(has("wl_song"));
      defeat("wl_custodian");travel("Up");
    }
    assert.ok(has("wl_"+id));
  }
  use("wl_bound");assert.ok(has("wl_bound"));defeat("wild_keeper");assert.ok(!has("wild_crossed"));travel("wild_threshold");
}
for(const order of permutations(["stone","flame","echo"]))test("Test 5 seals • "+order,()=>{
  for(const reverse of [false,true])for(const pair of [["east","south"],["south","east"],["west","north"],["north","west"]]){
    const a=run();seals(a,order,reverse,pair);assert.ok(a.has("wild_crossed"));
  }
});

function village(a,side){
  const {at,auto,defeat,travel,talk,has,reload}=a;
  at(16,15);auto("chicken");defeat("poultry");auto("gravy");at(18,12);auto("meeting");
  travel("north");auto("walk");defeat("bridge-hen","bridge-hen-2");auto("assist");travel("north");
  at(14,15);auto("tap");travel("dry_tap");at(12,8);auto("publican");travel("door");at(37,27);auto("entrance");
  if(side){
    travel("dry_tap");talk("mike-mcgurk","Another");talk("mark-mcflurp","Why","I’ll");
    talk("round_guild","Ask","I’ll");talk("round_barrel");travel("door");talk("porter");talk("laundry");
    travel("south");a.use("cargo");talk("cart","Inspect");talk("cart","Taste");travel("north");
    talk("visitor","Review","West","Porter","Bridge");travel("dry_tap");talk("round_guild","Ask");travel("door");
  }
  travel("east");auto("fields");defeat("hen","pullet","speckle","bantam");
  for(let i=0;i<=WAVE_DELAY;i++)stepWaves(a.s);auto("flock");defeat("redcomb","pepper","ginger","pip");
  assert.ok(has("co_fields_clear")&&!has("co_recipe"));talk("nest");travel("west");travel("dry_office");
  talk("search","Match","Turn","Close");reload();assert.equal(has("t5_leaf"),2);assert.ok(!has("co_route"));
  talk("search","Read the warrant","Examine","Compare","Finish");assert.ok(has("co_route"));
  travel("door");travel("north");
}
function freight(a,mask,side=false,fullPack=false){
  const {at,auto,defeat,travel,talk,has,reload,use,read}=a;
  const water=()=>talk("forest-shrine"),hops=()=>{defeat("camp0","camp1");talk("forest-load");};
  if(mask&1){water();hops();}else{hops();water();}
  const pocket=()=>keyPocket(a.s.player.inventory,{round:true,flagOn:has}).map(k=>k.id);
  if(fullPack){
    reload();
    assert.ok(pocket().includes("round_hops") && pocket().includes("round_water"));
  }
  if(side)talk("round_linen");
  at(75,18);auto("offer");travel("east");assert.ok(has("visited_underworks"));
  if(side){
    read("tc3_bitter_docket");read("tc3_bitter_cask",0);assert.ok(!has("tc3_bitter_calibrated"));
    read("tc3_bitter_cask",1);defeat("tc3_bitter_steward");
    a.s.player.inventory.backpack.fill({itemId:"water",qty:1});
    talk("tc3_bitter_locker");auto("exchange");read("tc3_bitter_release");reload();
    assert.ok(has("tc3_bitter_bolt")&&a.s.player.inventory.backpack.every(Boolean));
  }
  if(fullPack){
    use("uw_keeper","uw_rations");reload();
    assert.ok(pocket().includes("uw_keeper_key") && a.s.gates.some(g=>g.openWhen==="uw_keeper" && g.open));
    assert.ok(!has("uw_rations"));
  }
  const hook=()=>use("uw_hook_26","uw_hook"),wheel=()=>use(...Array(4).fill("uw_cask"),"uw_wheel");
  (mask&2?wheel:hook)();assert.ok(!has("uw_twin"));reload();(mask&2?hook:wheel)();assert.ok(has("uw_twin"));
  travel("Down");auto("joint");
  const drain=()=>use("uw_a","uw_reset","uw_c","uw_b","uw_a","uw_drain");
  const balance=()=>use("uw_load_3","uw_unload","uw_load_1","uw_load_2");
  use("uw_foundry_off");assert.ok(!has("uw_trap_off"));use("uw_trap_off");assert.ok(!has("uw_pressure"));
  (mask&4?balance:drain)();assert.ok(!has("uw_pressure"));reload();(mask&4?drain:balance)();assert.ok(has("uw_pressure"));
  at(56,30);reload();respawn(a.s);assert.equal(a.s.player.y,32);defeat("uw_foreman");travel("Down");auto("provisions");
  use("oath_hook","oath_cask","oath_hook");reload();use("oath_wheel","oath_bell");assert.ok(has("uw_oath"));
  if(mask&8)use("uw_west");if(mask&16)use("uw_maintenance","uw_east");reload();
  assert.equal(!!has("uw_west"),!!(mask&8));assert.equal(!!has("uw_east"),!!(mask&16));
  defeat("uw_warden");if(mask&32){travel("Up");travel("Up");}else travel("uw_hoist");
  at(48,50);use("uw_complete");auto("lift");reload();assert.ok(!has("co_manifest"));
  talk("uw_complete");assert.ok(!has("round_vessel"));talk("uw_complete");reload();
  assert.ok(has("round_vessel")&&has("co_manifest"));
  assert.ok(!a.s.room.exits.some(e=>e.id==="freight"));assert.equal(game.stationScene(a.target("uw_complete"),a.g),"ride");
  travel("ride");travel("south");at(37,27);auto("plan");assert.ok(!has("co_brew"));
  if(side)talk("laundry");
  if(fullPack) for(const id of ["uw_keeper_key","uw_regulator_key","uw_warden_seal","round_vessel"])
    assert.ok(pocket().includes(id),id);
  talk("cottage");
  if(fullPack){
    reload();
    assert.ok(has("co_brew") && pocket().includes("round_offering"));
    assert.ok(!pocket().some(k=>["round_vessel","round_hops","round_water"].includes(k)));
  }
  travel("north");talk("forest-shrine");travel("south");travel("dry_tap");
  assert.ok(!has("t5_received"));talk("round_guild","Present");reload();assert.ok(has("t5_register_seen")&&!has("t5_register_pending"));
  a.isolated();
}
for(const named of [false,true]){
  const title=named?"Adventure v3":"Test 5";
  test(title+" • 64 freight routes with cold saves and both returns",()=>{
    for(let i=0;i<64;i++){const a=run(chapters.woods.save,false,named);freight(a,i);}
  });
  for(const side of [false,true])test(title+" • reload every performance beat, optional work "+side,()=>{
    const a=run(null,true,named);
    seals(a,["stone","flame","echo"],false,["east","south"]);village(a,side);freight(a,0,side);
    assert.equal(a.sounds.filter(k=>k==="resonance").length,1);
    assert.equal(a.has("co_supper"),true);assert.equal(a.has("tc4_rts_complete"),false);
    if(!side)return;
    a.talk("mike-mcgurk","Brew it");a.talk("jake-mcburp","I'll leave");
    a.talk("tc4_rts_hare_mark","Look");a.travel("door");a.travel("dry_office");
    a.talk("tc4_rts_mayor");a.talk("tc4_rts_records","Look","Compare","184","Hint","185","186","185");
    a.travel("door");a.travel("dry_tap");a.talk("tc4_rts_shelf","Not yet");a.reload();
    a.talk("tc4_rts_shelf","Leave my");a.reload();a.talk("tc4_rts_shelf");
    assert.ok(a.has("round_mended")&&a.has("tc4_rts_complete")&&a.has("round_cask_member"));
    assert.equal(a.has("schnitzel_coin"),11);a.isolated();
  });
}

test("Test 5 • chapter launcher verifies seeds and namespaces disposable runs",()=>{
  const menu=createTitleMenu({campaigns:CAMPAIGNS,test5Chapters:Object.entries(chapters).map(([id,{label}])=>({id,label}))});
  for(const name of ["Development","Test Campaigns","Test Campaign 5"])menu.pick(menu.view().items.indexOf(name));
  assert.equal(menu.pick(0),"new:test5");
  for(const [id,{save,label}] of Object.entries(chapters)){
    assert.equal(menu.pick(menu.view().items.indexOf(label)),"chapter:test5:"+id);
    const params=new URL(chapterLaunchUrl("https://example.org/",chapters,id,"unique55","test5")).searchParams;
    assert.ok(!resolveChapter(params,chapters));
    const resolved=resolveChapter(params,chapters,"test5");
    assert.match(resolved.sessionId,/^test5\.chapter\./);
    const a=run(resolved.seed,false,false,true);
    assert.equal(a.s.room.id,save.room);assert.ok(!a.has("tc3_bitter_paid"));
    assert.ok(!a.has("tc4_rts_complete"));a.isolated();
  }
});
test("Test 5 • station footprints can actually receive focus",()=>{
  const world=game.buildWorld(chapters.letter.save);
  const missing=[];
  for(const room of Object.values(world)){
    const s=createState(room,defs),g=createStory({...chapters.letter.save.story.flags,tc4_rts_started:true,tc4_rts_requested:true});
    if(room.dungeon||room.mechanisms)installMechanisms(s,g);
    game.syncReturnToSenderStations(s,g);
    for(const gate of s.gates)gate.open=!!g.get(gate.openWhen);
    if(![...s.interactables,...s.npcs].some(t=>t.t5||t.dialogue))continue;
    const can=walkable(s);
    for(const t of [...s.interactables,...s.npcs]){
      if(!t.t5&&!["uw_complete","mike-mcgurk","mark-mcflurp","jake-mcburp","laundry","round_linen","round_guild","cart"].includes(t.id))continue;
      let found=false;
      for(let x=Math.floor(t.x)-2;x<=t.x+2&&!found;x+=.5)for(let y=Math.floor(t.y)-2;y<=t.y+2&&!found;y+=.5){
        if(!can(x,y))continue;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          Object.assign(s.player,{x,y,facing:{x:dx,y:dy}});
          if(findInteractable(s)?.target===t)found=true;
        }
      }
      if(!found)missing.push(t.id);
    }
  }
  assert.deepEqual(missing,[]);
});
for(const named of [false,true])test((named?"Adventure v3":"Test 5")+" • letter failure restores the tracked quest and keeps the shelf empty",()=>{
  const a=run(chapters.letter.save,false,named);
  a.g.apply({tc4_rts_started:true,tc4_rts_requested:true,tc4_rts_sorted:true,tracked_side:1});
  a.talk("tc4_rts_shelf","Not yet");
  a.begin("tc4_rts_shelf");
  while(!a.d.view().choices){a.d.update(60);if(!a.d.choosing)a.advance();}
  assert.equal(a.d.view().choices.selected,0);
  a.fail(true);a.advance("Leave my");a.fail(false);
  assert.ok(!a.c.active&&!game.returnToSenderLetterVisible(a.g));
  assert.equal(a.has("tracked_side"),1);assert.ok(a.has("tc4_rts_letter_ready"));
  a.talk("tc4_rts_shelf","Leave my");a.reload();assert.ok(game.returnToSenderLetterVisible(a.g));
  assert.equal(a.has("tracked_side"),0);
});
for(const [i,verdict] of ["Mike’s","Mark’s","Brew it"].entries())test("Test 5 • independent Jake topics, later visits and verdict "+(i+1),()=>{
  const a=run(chapters.letter.save),j="jake-mcburp",table="mike-mcgurk";
  const another=()=>{a.travel("door");a.travel("dry_tap");};
  a.talk(table,"I’ll");assert.ok(a.has("tc3_bitter_accepted"));
  a.g.apply({tc3_bitter_book:true,tc3_bitter_spoken:true});
  a.talk(table,"Leave");assert.ok(!a.has("tc3_bitter_paid"));
  a.talk(table,verdict);a.reload();a.talk(table);a.talk(table);
  assert.equal(a.has("schnitzel_coin"),7);assert.equal(a.has("tc3_bitter_verdict"),i+1);
  assert.ok(!a.has("t5_jake_met"));a.talk(j,"Give","Who","What","Known","I'll");
  assert.ok(a.has("t5_jake_ack"));a.reload();a.begin(j);a.d.update(60);
  assert.ok(!a.d.view().choices.options.some(t=>t.startsWith("Give")));a.c.cancel();
  for(let i=0;i<5;i++){another();a.talk(j,"Give","I'll");}
  assert.ok(a.has("t5_jake_samples")&&a.has("t5_jake_quiet"));
  assert.deepEqual(a.sounds.filter(k=>["belch","burp"].includes(k)),["belch","burp"]);
  assert.equal(a.has("schnitzel_coin"),7);
});
for(const order of permutations(["cart","round_barrel","porter"]))test("Test 5 • evidence order "+order,()=>{
  const a=run(chapters.letter.save);
  a.talk("round_guild","Ask","I’ll");
  for(const id of order){
    if(id==="round_barrel")a.talk(id);
    else{
      a.travel("door");
      if(id==="cart"){
        a.travel("south");a.use("cargo");a.talk(id,"Inspect");a.talk(id,"Taste");a.travel("north");
      }else a.talk(id);
      a.travel("dry_tap");
    }
    a.reload();
  }
  a.talk("round_guild","Ask");assert.match(a.log.at(-1),/notes/);
  const quest=game.roundGoal(a.g,a.s.room).sides.find(q=>q.id==="cask");
  assert.match(quest.text,/Question the seller/);assert.doesNotMatch(quest.text,/matches|just like/);
  a.travel("door");a.talk("visitor","Review","West","Porter","Leave");assert.ok(!a.has("round_exposed"));
  a.talk("visitor","Bridge");a.travel("dry_tap");a.talk("round_guild","Ask");a.reload();a.talk("round_guild","Ask");
  assert.equal(a.has("schnitzel_coin"),4);
});
for(const early of [true,false])test("Test 5 • seam cancellation and recovery, laundry first "+early,()=>{
  const a=run(chapters.letter.save);a.travel("door");
  if(early)a.talk("laundry");
  a.travel("north");a.talk("round_linen");a.travel("south");
  a.begin("laundry");a.advance();a.c.cancel();a.reload();assert.ok(!a.has("round_mended"));
  a.talk("laundry");a.reload();assert.ok(a.has("round_mended"));
});

import { stepActions } from "../src/sim/actions.js";
import { stepEnemies,hurtEnemy,enemyPhase } from "../src/sim/enemies.js";
import { stepHazards } from "../src/sim/hazards.js";
import { stepParty,syncParty } from "../src/sim/party.js";
import { test5Pattern } from "../src/sim/test5Bosses.js";
import { memoryBeat } from "../src/render/melvinMemory.js";
import { buildWorld as buildFour } from "../src/data/test4.js";
import { createFieldGuide } from "../src/story/tutorials.js";
import { step } from "../src/sim/step.js";

function arena(room,id,extra={}){
  const s=createState(roomForCombatProfile(game.buildWorld()[room]),defs);
  const g=createStory({...chapters.receiving.save.story.flags,wl_song:true,wl_bound:true,wl_echo:false,wild_guard:false,uw_oath:true,uw_pressure:true,...extra});
  const e=s.enemies.find(e=>e.id===id),p=s.player;
  Object.assign(p,{x:e.x,y:e.y+2.6,facing:{x:0,y:-1},loadout:createLoadout(2)});
  s.enemies=[e];
  installMechanisms(s,g);tickMechanisms(s,g);
  s.events=[];s.hazards=[];
  e.rootTimer=1;
  return {s,g,e,p};
}

test("Test 5 • trial weapon coefficients, costs and timings stay local",()=>{
  for(const fifth of [true,false])for(const tier of [2,3])for(const kind of ["attack","ranged","splash"]){
    const {s,p}=arena("uw_2","uw_foreman");
    if(!fifth)s.room=roomForCombatProfile(buildFour().uw_2);
    p.loadout=createLoadout(tier);
    const fill=tier===2?8:10, power=tier===2?1.5:2;
    stepActions(s,{moveX:0,moveY:-1,press:{action:kind}});
    assert.equal(p.attack.damage,power*({attack:1,ranged:fifth?.9:.75,splash:fifth?.8:.5})[kind]);
    assert.equal(p.loadout.fill,fill-(kind==="splash"?2:0));
    assert.equal(p.cooldowns[p.attack.kind],{attack:0,ranged:105,splash:150}[kind]);
    if(kind==="splash")assert.equal(p.attack.radius,fifth?2.7:2.4);
    assert.equal(p.hp,5);assert.equal(p.guard,5);
  }
  for(const [name,id,hp,old] of [["uw_2","uw_foreman",24,36],["uw_3","uw_warden",30,44]]){
    assert.equal(arena(name,id).e.hp,hp);
    assert.equal(buildFour()[name].enemies.find(e=>e.id===id).hp,old);
  }
});

test("Test 5 • custodian remembers the previous position, warns twice and rests",()=>{
  const {s,p,e}=arena("wild_depths","wl_custodian");
  assert.equal(e.hp,10);
  const x=p.x;
  test5Pattern(s,e);
  for(let i=0;i<76;i++)stepHazards(s);
  assert.equal(e.rest,116);
  p.x+=3;e.hp=4;e.rest=0;e.rootTimer=1;
  test5Pattern(s,e);
  assert.equal(s.hazards[0].x,x+3);
  e.rest=0;
  for(let i=0;i<76;i++){
    test5Pattern(s,e);assert.equal(s.hazards.length,1);
    stepHazards(s);
  }
  assert.equal(s.hazards.length,0);test5Pattern(s,e);
  assert.equal(s.hazards.length,1);
  assert.deepEqual([s.hazards[0].x,s.hazards[0].delay,s.hazards[0].t,e.rest],[x,54,0,116]);
});

test("Test 5 • alternating Gatekeeper lines leave a flank, no melee during warning, impact or recovery",()=>{
  const {s,e,p}=arena("wild_halls","wild_keeper");
  assert.equal(e.hp,16);e.hp=6;p.y=e.y+1.6;
  for(let i=0;i<111;i++){
    stepEnemies(s,1/60);
    if(!i){
      assert.equal(s.hazards.length,3);
      assert.ok(s.hazards.every(h=>h.y===p.y&&h.delay===45));
    }
    stepHazards(s);
    assert.notEqual(e.mode,"attack");
  }
  assert.equal(e.rest,0);assert.equal(s.hazards.length,0);
  e.rootTimer=1;test5Pattern(s,e);
  assert.ok(s.hazards.length>=2&&s.hazards.every(h=>h.x===p.x));
});

test("Test 5 • Foreman plants, spends two guard, leaves 46 ticks for Jim alone",()=>{
  const {s,e,p,g}=arena("uw_2","uw_foreman");
  syncParty(s,g);
  assert.equal(s.party.length,2);
  stepEnemies(s,1/60);assert.ok(e.duelCommit);
  assert.equal(s.events.filter(v=>v.type==="t5Charge").length,1);
  assert.equal(hurtEnemy(e,p.x,p.y),"planted");
  for(let i=0;i<38;i++)stepEnemies(s,1/60);
  assert.equal(p.hp,5);assert.equal(e.t,38);
  p.blocking=true;p.guardT=10;
  for(let i=0;i<10&&!e.duelOpening;i++)stepEnemies(s,1/60);
  assert.ok(e.duelOpening);assert.equal(p.guard,3);
  assert.equal(e.t,48); // Next tick is recovery. enemyPhase renders the previous tick.
  for(const c of s.party)Object.assign(c,{x:e.x,y:e.y+.6});
  stepParty(s,1/60);assert.equal(e.hp,24);
  for(let i=0;i<45;i++)stepEnemies(s,1/60);
  assert.ok(e.duelOpening);assert.equal(enemyPhase(e).phase,"recovery");
  assert.equal(hurtEnemy(e,p.x,p.y),"counter");
  stepParty(s,1/60);assert.ok(e.hp<24);
});

for(let mask=0;mask<4;mask++)test("Test 5 • Warden banks "+mask+" respect isolation and recovery across all phases",()=>{
  for(const hp of [30,18,9]){
    const {s,e,p}=arena("uw_3","uw_warden",{uw_west:!!(mask&1),uw_east:!!(mask&2)});
    e.hp=hp;
    test5Pattern(s,e);
    assert.equal(e.rest,118);
    const strike=hp===9;
    const vent=strike?mask!==3:!(mask&1);
    assert.equal(s.events.filter(v=>v.type==="wardenWarning").length,Number(strike||vent));
    const steam=s.hazards.filter(h=>h.source.kind==="steam");
    assert.equal(!!steam.length,vent);
    assert.equal(s.hazards.some(h=>h.bolt),strike);
    assert.ok(steam.every(h=>!(mask&(h.source.off==="uw_west"?1:2))));
    assert.ok(steam.every(h=>Math.abs(h.x-40)>=5));
    if(hp===9&&mask===0)assert.equal(new Set(steam.map(h=>h.source.off)).size,2);
    for(let i=0;i<54;i++)stepHazards(s);
    assert.equal(p.hp,5);assert.equal(s.events.length,Number(strike||vent));
    for(let i=0;i<24;i++)stepHazards(s);
    assert.equal(p.hp,strike?4:5);
    assert.equal(s.events.filter(v=>v.type==="wardenSteam").length,Number(vent));
    assert.equal(s.events.filter(v=>v.type==="wardenImpact").length,strike?1:0);
    assert.equal(s.hazards.length,0);
    e.rest=0;e.rootTimer=1;test5Pattern(s,e);
    assert.ok(s.hazards.some(h=>h.bolt));
  }
});

test("Test 5 • release of a disabled bank is cancelled even after telegraph",()=>{
  const {s,g,e}=arena("uw_3","uw_warden");
  test5Pattern(s,e);assert.ok(s.hazards.some(h=>h.source.off==="uw_west"));
  g.apply({uw_west:true});tickMechanisms(s,g);
  for(let i=0;i<60;i++)stepHazards(s);
  assert.ok(!s.events.some(v=>v.type==="wardenSteam"));
});
test("Bridge Road • the falling keg, landed hold and Oww survive slow frames",()=>{
  for(const fps of [4,10,15,20,24,30,60]){
    for(const offset of [0,.25,.5,.75]){
      const frames=[];
      for(let i=-fps;i<6*fps;i++){
        const t=9+(i+offset)/fps;
        frames.push(memoryBeat(t,t-1/fps,true));
      }
      const shadow=frames.findIndex(f=>f.shadow>.3 && !f.fall);
      const keg=frames.findIndex(f=>f.fall>.3 && f.fall<1);
      const hit=frames.findIndex(f=>f.sounds.includes("thump"));
      assert.ok(shadow>=0 && shadow<keg && keg<hit, `${fps} fps, offset ${offset}`);
      assert.match(frames[keg].page.text,/li—$/);
      assert.equal(frames[hit].page.open,false);
      assert.deepEqual(frames.flatMap(f=>f.sounds),["thump","clink"]);
      assert.ok(frames.slice(hit,hit+fps).every(f=>f.fall===1 && !f.page.open));
      assert.ok(frames.filter(f=>f.page.text==="Oww."&&f.fall===1).length>=2*fps-1);
      assert.equal(frames.at(-1).page.open,false);
    }
  }
  assert.equal(memoryBeat(9.46,9.4).shadow,0);
});

test("Test 5 • no forced scene or gate in danger, no memory thump on resume",()=>{
  const {s,e,p}=arena("uw_2","uw_foreman");
  for(const k of ["attack","defeated","knockTicks","dodge"]){
    const old=p[k];p[k]=1;assert.ok(!game.safe(s));p[k]=old;
  }
  e.mode="attack";assert.ok(!game.safe(s));
  Object.assign(e,{mode:"idle",engaged:true,provoked:true,rest:30});
  assert.ok(!game.safe(s));
  e.engaged=false;
  assert.ok(game.safe(s));
  assert.deepEqual(memoryBeat(9.6,9.4,true).sounds,["thump"]);
  assert.deepEqual(memoryBeat(10.6,9.6,true).sounds,["clink"]);
});
for(const named of [false,true])test((named?"Adventure v3":"Test 5")+" • opening field prompts change by device and do not stack",()=>{
  const a=run(null,false,named);a.auto("wild_pint");a.auto("wild_wake");
  const guide=createFieldGuide(a.s,a.g,{quietAdventure:true});
  const tick=device=>guide.tick({device,elapsed:.55});
  assert.match(tick("keys").text,/Move.*Arrow/);assert.match(tick("pad").text,/Move.*LS/);
  a.s.player.vy=1;tick("keys");tick("keys");
  assert.match(tick("pad").text,/Inspect.*A/);
});
test("Test 5 • no unavoidable arrival hit at a chapter entry, even empty",()=>{
  for(const {save} of Object.values(chapters)){
    const a=run(save,false,false,true);a.s.player.loadout.fill=0;
    const hp=a.s.player.hp;
    for(let i=0;i<60;i++){a.tick();step(a.s,{moveX:0,moveY:0},1/60);}
    assert.equal(a.s.player.hp,hp,a.s.room.id);
  }
});

for(const named of [false,true])test((named?"Adventure v3":"Test 5")+" • post-supper Survey, duel retreat, walking return without bolt, Jake ignored",()=>{
  const a=run(chapters.letter.save,true,named);
  a.talk("mark-mcflurp","I’ll");
  a.travel("door");a.travel("north");a.travel("east");
  assert.equal(a.s.enemies.find(e=>e.id==="tc3_bitter_steward").hp,12);
  a.read("tc3_bitter_cask");a.read("tc3_bitter_docket");
  a.read("tc3_bitter_cask",2);assert.ok(!a.has("tc3_bitter_calibrated"));
  a.read("tc3_bitter_cask",1);
  const guard=a.s.enemies.find(e=>e.id==="tc3_bitter_steward");
  guard.hp=7;a.at(87,74);game.tendVault(a.s);
  a.travel("south");a.travel("east");a.reload();
  assert.equal(a.s.enemies.find(e=>e.id==="tc3_bitter_steward").hp,7);
  a.defeat("tc3_bitter_steward");a.talk("tc3_bitter_locker");a.auto("later");
  a.travel("south");a.travel("south");a.travel("dry_tap");
  a.talk("mark-mcflurp","Mike’s");a.talk("mark-mcflurp");a.reload();
  assert.equal(a.has("schnitzel_coin"),7);
  assert.ok(!a.has("t5_jake_met")&&!a.has("tc3_bitter_bolt")&&!a.has("tc4_rts_started"));
  a.isolated();
});
test("Test 5 • reloading on the socket retains focus and needs a deliberate ride",()=>{
  const seed=structuredClone(chapters.supper.save);
  Object.assign(seed,{room:"uw_1",player:{x:48,y:50.4,hp:5}});
  const a=run(seed);
  for(let i=0;i<3;i++){
    a.reload();a.c.update(1,false);
    assert.ok(!a.c.active);
    const hit=findInteractable(a.s);
    assert.equal(game.stationScene(hit.target,a.g),"ride");
    assert.equal(a.s.room.id,"uw_1");
  }
});
test("Test 5 • all leaves can be put down, reviewed or finished without identifying the receiver",()=>{
  const a=run(chapters.woods.save,true);
  a.travel("south");a.travel("dry_office");
  a.g.apply({t5_leaf:0,t5_search:false,co_route:false});
  a.talk("search","Close");
  for(const [i,label] of ["Match","Turn","Read","Examine","Compare"].entries()){
    a.begin("search");a.advance(label);assert.ok(a.c.cancel());a.reload();
    assert.equal(a.has("t5_leaf"),i);assert.ok(!a.has("co_route"));
    a.talk("search",label,"Close");a.reload();
    assert.equal(a.has("t5_leaf"),i+1);
  }
  a.talk("search","Review","Match","Back","Close");
  assert.ok(!a.has("co_route"));assert.doesNotMatch(a.log.join(" "),/Signed… Melvin/);
  a.talk("search","Finish");a.reload();assert.ok(a.has("co_route"));
});
test("Test 5 • authored record of correction, Jake and withheld discoveries",()=>{
  const a=run(chapters.receiving.save);
  const book=sceneBook(a.g);
  assert.deepEqual(book.nest.rows[2],["Jim","There. Twelve again."]);
  assert.ok(!JSON.stringify(book.nest).includes("timber"));
  assert.ok(!game.roundGoal(a.g,a.s.room).local.includes("casks"));
  for(const [key,b] of Object.entries(book)){
    assert.match(key,/^[a-z][a-z0-9_]*$/);
    assert.ok(b.rows.length>0&&(!b.choices||b.choices.length<=6));
    for(const ref of [b.next,...(b.choices||[]).map(o=>o.next)])if(ref)assert.ok(book[ref],ref);
  }
  assert.ok(!buildFour(chapters.letter.save,{},new Map()).dry_tap.npcs.some(n=>n.id==="jake-mcburp"));
});

test("Test 5 • the Echoes journal follows the current floor without volunteering a solution",()=>{
  const room=game.buildWorld().wild_depths;
  const g=createStory({...initial,wl_seen_hub:true,wl_song_misses:3});
  const goal=game.roundGoal(g,room,false);
  assert.match(goal.text,/four pillars/);
  assert.ok(!goal.clues.some(c=>c.startsWith("Hint")));
  g.apply({wl_song:true});
  assert.match(game.roundGoal(g,room,false).text,/Custodian/);
  g.apply({wl_echo:true});
  assert.match(game.roundGoal(g,room,false).text,/Return/);
});

import { activeColliders } from "../src/sim/gates.js";
import { resolveWorld } from "../src/sim/collision.js";

for(const [where,x,y,mx,my,wallX,wallY] of [
  ["center",36,6,0,-1,36,3.68],
  ["west",26,6,-1,0,24.68,6], ["east",46,6,1,0,47.32,6],
  ["northwest",24.68,7.2,0,-1,24.68,5.68], ["northeast",47.32,7.2,0,-1,47.32,5.68]
])test("Test 5 • Custodian stays reachable at "+where+" through victory and reload",()=>{
  const seed=structuredClone(legacyChapters.labyrinth.save);
  seed.room="wild_depths";
  Object.assign(seed.player,{x:x-2.5*mx,y:where==="center"?16:y-2.5*my});
  Object.assign(seed.story.flags,{co_pint:true,co_wake:true,wl_seen_hub:true,wl_song:true,wl_song_step:4});
  const {s,g}=run(seed);
  const p=s.player,e=s.enemies.find(v=>v.id==="wl_custodian");
  if(where!=="center")Object.assign(e,{x,y});
  const walls=activeColliders(s);
  assert.ok(s.gates.find(gate=>gate.id==="echoVault").open);
  function frame(moveX,moveY,attack=false){
    step(s,{moveX,moveY,attack},1/60);
    tickMechanisms(s,g);
    for(const actor of [e,p]){
      const probe={x:actor.x,y:actor.y,radius:actor.radius};
      resolveWorld(probe,s.room.bounds,walls);
      assert.ok(Math.hypot(probe.x-actor.x,probe.y-actor.y)<1e-6,"embedded at tick "+s.tick);
    }
    assert.ok(!p.defeated);
    if(e.hp>0)assert.ok(Math.hypot(e.x-p.x,e.y-p.y)>=e.radius+p.radius-1e-6);
  }
  for(let i=0;i<(where==="center"?189:72);i++)frame(mx,my);
  assert.ok(Math.hypot(e.x-wallX,e.y-wallY)<1e-6);
  assert.equal(e.hp,10);
  assert.ok(e.engaged);
  for(let i=0;i<7;i++)frame(-mx,-my);
  for(let i=0;i<300&&!g.get("wl_echo");i++){
    frame(mx,my,i%8===0);
    if(i===45)assert.ok(e.hp<10);
  }
  assert.equal(e.hp,0);
  assert.ok(g.get("wl_echo"));
  assert.deepEqual(p.inventory.keyItems,["wl_echo"]);
  const loaded=run(makeSave(s,g));
  assert.ok(loaded.has("wl_echo"));
  assert.deepEqual(loaded.s.player.inventory.keyItems,["wl_echo"]);
  assert.equal(loaded.s.enemies.find(v=>v.id===e.id).hp,0);
});

test("Test 5 • shutting a bank subtracts only its steam, never adds seals or accelerates attacks",()=>{
  for(const hp of [30,18,14,9]){
    const schedules=[];
    for(let mask=0;mask<4;mask++){
      const {s,e}=arena("uw_3","uw_warden",{uw_west:!!(mask&1),uw_east:!!(mask&2)});
      e.hp=hp;
      const orders=[];
      for(let i=0;i<4;i++){
        test5Pattern(s,e);
        orders.push(s.hazards.map(h=>[h.source.off||"seal",h.x,h.y,h.delay,h.life]));
        assert.equal(e.rest,118);
        assert.equal(e.rootTimer,80);
        assert.equal(s.events.length,Number(!!s.hazards.length));
        s.events=[];s.hazards=[];e.rootTimer=1;e.rest=0;
      }
      schedules.push(orders);
      const keep=([off])=>!(off==="uw_west"&&(mask&1))&&!(off==="uw_east"&&(mask&2));
      assert.deepEqual(orders,schedules[0].map(order=>order.filter(keep)));
    }
    assert.ok(schedules[0].flat().some(([off])=>off==="uw_east"));
    assert.ok(schedules[0].flat().some(([off])=>off==="uw_west"));
    assert.equal(schedules[3].filter(order=>order.length).length,hp===9?4:2);
  }
});

test("Test 5 • journal explains the jug on the Woods route and stays local inside the Dry Tap",()=>{
  const rooms=game.buildWorld();
  const g=createStory(chapters.woods.save.story.flags);
  for(const flags of [{},{round_hops:true},{round_hops:false,round_water:true},{round_hops:true}]){
    g.apply(flags);
    const goal=game.roundGoal(g,rooms.dry_forest);
    assert.match(goal.text,/Woods/);
    assert.match(goal.text,/jug/);
    assert.match(goal.text,/lift/);
  }
  const supper=createStory(chapters.supper.save.story.flags);
  const goal=game.roundGoal(supper,rooms.dry_tap);
  assert.match(goal.text,/publican at the bar/);
  assert.doesNotMatch(goal.text,/village/i);
  assert.equal(goal.navigation.room,"dry_tap");
  assert.match(game.roundGoal(supper,rooms.dry_village).text,/Dry Tap/);
});

function campaignBearing(a) {
  return createAdventureRoute(game.buildWorld(makeSave(a.s,a.g)), a.s, a.g,
    () => questSelection(game.roundGoal(a.g,a.s.room),a.g));
}

test("the restored lift points to the jug socket, then the slip, until Jim has the manifest", () => {
  const a=run(chapters.receiving.save,false,true);
  let guide=campaignBearing(a);
  const cue=()=>guide(a.s.player);
  assert.deepEqual(cue(),{stage:"twin",label:"Twin Gate · 0/2",search:true});
  a.g.apply({uw_twin:true,uw_wheel:true,uw_hook:true,uw_seal:true});a.tick();
  assert.equal(cue().label,"Restore the lift");
  a.at(48,50);a.use("uw_complete");a.auto("lift");a.reload();
  guide=campaignBearing(a);
  assert.deepEqual(cue(),{stage:"jug",label:"Inspect the jug",search:true});
  a.at(48,55);
  assert.deepEqual(cue(),{stage:"jug",label:"Inspect the jug",x:48,y:50});
  a.g.apply({tracked_side:-1});assert.equal(cue(),null);
  a.g.apply({tracked_side:0});
  a.at(49.6,49);a.s.player.facing={x:-1,y:0};
  assert.equal(findInteractable(a.s).target.id,"uw_complete");
  assert.ok(cue().search);
  a.talk("uw_complete");a.reload();guide=campaignBearing(a);
  assert.match(game.roundGoal(a.g,a.s.room).text,/Unfold the slip/);
  a.at(48,55);assert.deepEqual(cue(),{stage:"jug",label:"Unfold the slip",x:48,y:50});
  a.at(48,50);assert.ok(cue().search);
  a.talk("uw_complete");
  assert.ok(a.has("co_manifest"));
  assert.match(cue().stage,/^main:co_brew:/);
  a.isolated();
});

test("spring water points to the shrine after hops and yields to the freight road after collection", () => {
  const a=run(chapters.woods.save,false,true);
  let guide=campaignBearing(a);
  const cue=()=>guide(a.s.player);
  assert.equal(cue().label,"Find wild hops");
  a.defeat("camp0","camp1");a.talk("forest-load");a.reload();guide=campaignBearing(a);
  const far=cue();
  assert.equal(far.label,"Find spring water");
  assert.deepEqual([far.x,far.y],[28,10]);
  a.at(28,10.9);assert.ok(cue().search);
  a.at(28,14);assert.deepEqual(cue(),far);
  a.g.apply({tracked_side:-1});assert.equal(cue(),null);
  a.g.apply({tracked_side:0});
  a.at(29.6,10);a.s.player.facing={x:-1,y:0};
  assert.equal(findInteractable(a.s).target.id,"forest-shrine");
  assert.ok(cue().search);
  a.talk("forest-shrine");
  assert.equal(game.roundGoal(a.g,a.s.room).protectedIngredients,"Wild hops · Spring water");
  assert.deepEqual(cue(),{stage:"offer",label:"Eastern freight road",search:true});
  a.g.apply({tracked_side:-1});assert.equal(cue(),null);
  a.g.apply({tracked_side:0});
  a.at(75,18);a.auto("offer");
  assert.equal(cue().room,"uw_1");
  a.isolated();
});

test("Test 5 and Adventure keep a reachable freight objective before the Woods offer, including a tracked tasting", () => {
  for (const named of [false,true]) {
    const a=run(chapters.woods.save,false,named);
    a.g.apply({tc3_bitter_accepted:true,tracked_side:2});
    const water=()=>a.talk("forest-shrine");
    const hops=()=>{a.defeat("camp0","camp1");a.talk("forest-load");};
    if(named){water();hops();}else{hops();water();}
    const cue=()=>campaignBearing(a)(a.s.player);
    assert.match(cue().stage,/^side:2:/);
    assert.equal(cue().label,"Eastern freight road");
    assert.match(game.roundGoal(a.g,a.s.room).sides.find(q=>q.id==="taste").text,/eastern freight road/);
    assert.ok(cue().search);
    assert.ok(!passageOpen(a.s.room.exits.find(e=>e.id==="east"),a.g));
    a.travel("south");a.reload();
    assert.equal(a.has("tracked_side"),2);
    assert.equal(cue().room,"dry_forest");
    a.g.apply({tracked_side:-1});assert.equal(cue(),null);
    a.g.apply({tracked_side:0});assert.equal(cue().room,"dry_forest");
    a.g.apply({tracked_side:2});a.travel("north");
    a.at(75,18);a.auto("offer");
    assert.equal(cue().room,"uw_1");
    assert.match(cue().stage,/^side:2:/);
    a.isolated();
  }
});

test("full named packs collect both ingredient orders, Keeper and boss keys, brew and finish after reloads",()=>{
  for(const tier of [0,1])for(const order of [0,1]){
    const seed=structuredClone(chapters.woods.save);
    const pack=Array.from({length:tier?15:10},()=>({itemId:"water",qty:10}));
    Object.assign(seed.inventory,{packTier:tier,backpack:structuredClone(pack)});
    const a=run(seed,false,true);
    freight(a,order,false,true);
    assert.ok(a.has("co_supper"));
    assert.deepEqual(a.s.player.inventory.backpack,pack);
  }
});

test("idle story inserts do no canvas or class work between scenes and 115-tick freight signals", () => {
  const state={tick:50}, calls=[], labels=[];
  let hidden;
  const ctx={createRadialGradient(){return {addColorStop(){}};},clearRect(){calls.push("clear");},fillRect(){},fillText(t){labels.push(t);},drawImage(){}};
  const layer={style:{},getContext:()=>ctx,get hidden(){return hidden;},set hidden(v){hidden=v;calls.push(v?"hide":"show");}};
  const root={append(){},classList:{toggle(name,on){assert.equal(name,"t5-cut");calls.push(on?"cut":"end");}}};
  const {document,matchMedia,Image}=globalThis;
  try {
    Object.assign(globalThis,{document:{createElement:()=>layer},matchMedia:()=>({matches:false}),Image:class {}});
    const draw=game.createInserts(root,state);
    calls.length=0;
    for(let i=0;i<120;i++)draw(null);
    assert.deepEqual(calls,[]);
    for(const flag of ["uw_hook","uw_wheel"]){
      draw({signal:flag});
      for(let i=0;i<115;i++,state.tick++)draw(null);
      assert.equal(hidden,false);
      assert.deepEqual(labels.splice(0),Array(115).fill(flag==="uw_hook"?"Hook":"Wheel"));
      for(let i=0;i<60;i++,state.tick++)draw(null);
      assert.deepEqual(calls.splice(0),["show",...Array(115).fill("clear"),"hide"]);
    }
    draw({key:"supper",index:0});
    draw({key:"register",index:0});
    draw(null);draw(null);
    assert.deepEqual(calls.splice(0),["cut","show","clear","clear","end","hide"]);
    for(const key of ["wild_pint","publican"]){
      for(let index=0;index<16;index++)draw({key,index});
      draw(null);
      assert.equal(hidden,true);
      assert.deepEqual(calls,[]);
    }
  } finally {
    Object.assign(globalThis,{document,matchMedia,Image});
  }
});

const routeSeals = {wild_broken:true,wl_seen_hub:true,wl_song:true,wl_stone:true,wl_flame:true,wl_echo:true};
const routeFreight = {uw_twin:true,uw_balance:true,uw_drain:true,uw_pressure:true,uw_regulator:true,uw_oath:true,uw_seal:true};
function compassFixture(id,extra={}) {
  const chapter = id.startsWith("uw_") ? "receiving" : id.startsWith("wild_") ? "labyrinth" : "woods";
  const flags = {...chapters[chapter].save.story.flags,...extra};
  const rooms = game.buildWorld({story:{flags}}), room = rooms[id];
  const story = createStory(flags), state = createState(room,defs), stats = {};
  if (room.plan) installMechanisms(state,story);
  for (const gate of state.gates) gate.open = !!story.get(gate.openWhen);
  const objective = () => questSelection(game.roundGoal(story,room),story);
  const guide = createTest5Route(rooms,state,story,objective,defs,stats);
  const at = (x,y) => guide(Object.assign(state.player,{x,y}));
  // Follow bearings in small steps, checking the actual colliders and the
  // actual interaction/transition at the end. No auto-walking in gameplay.
  function walk(x,y,expected) {
    const walls = activeColliders(state), p = state.player;
    const original = story.snapshot();
    for (let i=0; i<1000; i++) {
      const cue = at(x,y);
      assert.ok(cue,expected+" lost the route");
      if (cue.search) {
        const exit = room.exits?.find(e=>inZone(p,e));
        assert.equal(exit?.id || findInteractable(state)?.target.id,expected);
        assert.deepEqual(story.snapshot(),original);
        return;
      }
      const dx = cue.x-x, dy = cue.y-y, d = Math.hypot(dx,dy);
      p.facing = {x:dx/d,y:dy/d};
      x += p.facing.x*Math.min(.17,d);
      y += p.facing.y*Math.min(.17,d);
      assert.ok(!walls.some(b=>resolveCircleAabb({x,y},p.radius-1e-7,b)),expected+" through collision");
    }
    assert.fail("Did not reach "+expected);
  }
  return {state,story,at,walk,stats};
}

test("Test 5 Wild Halls and Depths route across the local stairs or nearer open Echo passage",()=>{
  const depths = compassFixture("wild_depths",{...routeSeals,wl_song:false,wl_echo:false});
  assert.equal(depths.at(36,49).search,true);
  depths.story.apply({wl_song:true,wl_echo:true});
  for (const gate of depths.state.gates) gate.open=!!depths.story.get(gate.openWhen);
  assert.equal(depths.at(36,49).y,52);
  depths.walk(36,49,"Up");
  depths.walk(41,8,"wl_arch");
  assert.equal(depths.at(36,49).label,"Stairs to the halls");
  compassFixture("wild_halls",{...routeSeals,wl_echo:false}).walk(52,46,"Down");
  compassFixture("wild_halls",{...routeSeals,wl_bound:true,wild_guard:true}).walk(52,14,"wild_threshold");
});

test("Test 5 reveals routes only past open barriers, including a gate changing after the flag",()=>{
  const hall = compassFixture("uw_1");
  assert.equal(hall.at(48,74).search,true);
  hall.story.apply({uw_twin:true});
  assert.equal(hall.at(48,74),null);
  const twin = hall.state.gates.find(g=>g.id==="twin");
  twin.open=true;
  assert.equal(hall.at(48,74).room,"uw_2");
  hall.walk(48,74,"Down");
  twin.open=false;
  assert.equal(hall.at(48,74),null);
  assert.equal(compassFixture("uw_2",{uw_twin:true}).at(56,79).search,true);
  assert.equal(compassFixture("uw_3",{...routeFreight,uw_oath:false,uw_seal:false}).at(40,57).search,true);
  const woods = compassFixture("dry_forest",{round_hops:true,round_water:true});
  const approach=woods.at(40,61);
  assert.deepEqual([approach.room,approach.x,approach.y],[undefined,75,18]);
  assert.ok(woods.at(75,18).search);
  woods.story.apply({t5_package_declined:true});
  const east = woods.at(40,61);
  assert.deepEqual([east.room,east.x,east.y],["uw_1",79.4,18]);
  assert.match(east.label,/Twin Gate/);
  assert.deepEqual(woods.at(75,18),east);
  woods.walk(77,18,"east");
  assert.ok(woods.at(79,18).search);
});

test("Test 5 compares both open Pressure Works stairs and the hoist including the next floor",()=>{
  const works = compassFixture("uw_2",{...routeFreight,uw_seal:false});
  const direct = works.at(56,79);
  assert.deepEqual([direct.x,direct.y,direct.room],[56,8,"uw_3"]);
  works.walk(56,79,"Down");
  works.story.apply({uw_seal:true});
  works.walk(56,79,"Up");
  assert.equal(works.at(56,11).room,"uw_3");
  works.walk(56,11,"Down");
  const vault = compassFixture("uw_3",{...routeFreight,uw_seal:false,tracked_side:2,tc3_bitter_accepted:true});
  assert.match(vault.at(40,57).stage,/^side:2:/);
  vault.walk(40,57,"Up");
  vault.story.apply({tracked_side:-1});
  assert.equal(vault.at(40,57),null);
  vault.story.apply({uw_seal:true,tracked_side:0});
  assert.match(vault.at(40,57).stage,/^main:/);
  vault.walk(40,57,"uw_hoist");
});

test("Test 5 reaches the jug, optional freight ride and spring, reusing fields after a detour",()=>{
  const hall = compassFixture("uw_1",{...routeFreight,uw_complete:true,t5_lift_seen_once:true});
  assert.equal(hall.at(48,55).stage,"jug");
  hall.walk(48,55,"uw_complete");
  hall.story.apply({co_manifest:true,round_vessel:true});
  assert.equal(hall.at(48,51).label,"Ride the freight lift");
  hall.walk(48,51,"uw_complete");
  const woods = compassFixture("dry_forest",{round_hops:true});
  const spring = woods.at(40,61);
  assert.deepEqual([spring.x,spring.y],[28,10]);
  assert.equal(woods.at(28,14).x,28);
  assert.deepEqual(woods.at(40,61),spring);
  assert.ok(woods.at(28,11.25).search);
  for (let i=0;i<600;i++) woods.at(28,14+i%10/100);
  assert.deepEqual(woods.stats,{plans:1,fields:1});
});

test("Test 5 switches village doors when the journal selection changes",()=>{
  const village = compassFixture("dry_village",{co_route:false,round_tasting:true});
  const office=village.at(21,18);
  assert.deepEqual([office.room,office.x,office.y],["dry_office",15,7]);
  assert.match(office.stage,/^main:/);
  village.story.apply({tracked_side:3});
  const pub=village.at(21,18);
  assert.deepEqual([pub.room,pub.x,pub.y],["dry_tap",14,14]);
  assert.match(pub.stage,/^side:3:/);
});

test("Bridge Road points directly to the local village exit for the pub, only when unlocked",()=>{
  const road=compassFixture("dry_crossing",{co_publican:false});
  const north=road.at(23,18);
  assert.deepEqual([north.room,north.x,north.y],["dry_village",16,.6]);
  road.story.apply({co_assist:false});
  assert.ok(road.at(23,18)?.search);
  road.story.apply({co_assist:true,tracked_side:-1});
  assert.equal(road.at(23,18),null);
});

import { createCompanyStage } from "../src/render/companyStage.js";
test("Bridge Road holds the real party marks through the walk, elbow recovery and assist",()=>{
  const room=game.buildWorld(chapters.tap.save).dry_crossing;
  const story=createStory({co_walk:true,co_help:true,co_affliction:true});
  const state=createState(room,defs);
  state.enemies=[];
  state.party=[{id:"melvin",x:17.3,y:10.4,swing:4}];
  assert.equal(nextScene(state,story),undefined);
  state.party[0].swing=0;
  assert.equal(nextScene(state,story),"assist");
  const root={append(){},classList:{toggle(){},remove(){}}};
  let stage;
  try {
    globalThis.document={createElement:()=>({style:{}}),addEventListener(){}};
    globalThis.Audio=class {pause(){}};
    globalThis.window={addEventListener(){}};
    stage=createCompanyStage(root,state,story,{},null);
  } finally {
    delete globalThis.document;
    delete globalThis.window;
    delete globalThis.Audio;
  }
  for(const key of ["walk","assist"]){
    Object.assign(state.player,{x:16,y:key==="walk"?19:11});
    const before=structuredClone(state.party);
    for(const name of [null,key,null]){
      stage.pose(name,0,0);
      const pose=stage.visual;
      assert.ok(!pose.dx && !pose.dy && !pose.panX && !pose.panY);
      assert.deepEqual(pose.actors.filter(c=>!c.hidden).map(c=>[c.id,c.x,c.y]),[["melvin",17.3,10.4]]);
      assert.deepEqual(state.party,before);
    }
  }
});

test("Bridge Road • 24 fps valley poses leave speech and sound on elapsed time",()=>{
  const beat=t=>memoryBeat(t,t-.001,true);
  assert.equal(new Set(Array.from({length:1000},(_,i)=>beat(8+i/1000).visualTime)).size,25);
  assert.equal(beat(9.53).fall,beat(9.54).fall);
  assert.equal(beat(9.55).fall,1);
  assert.deepEqual(beat(9.55).sounds,["thump"]);
  assert.deepEqual(beat(10.19).sounds,["clink"]);
  assert.equal(beat(11.349).page.open,false);
  assert.equal(beat(11.351).page.text,"Oww.");
  assert.equal(memoryBeat(9.54,9.53).visualTime,9.54);
});

test("John McGuffin introduces his nickname around the existing cottage blast and save beats",()=>{
  const book=sceneBook(createStory(initial));
  const {rows,next}=book.entrance;
  assert.deepEqual(rows.map(([name])=>name),
    ["Mr. Farty Pants","Mr. Farty Pants","blast","Melvin","Mr. Farty Pants",
     "Jim","Mr. Farty Pants","blast","Mr. Farty Pants","Jim"]);
  assert.match(rows[0][1],/John McGuffin/);
  assert.match(rows[1][1],/pints.*make me—$/);
  assert.deepEqual(rows[2],["blast"]);
  assert.match(rows[5][1],/John McBanjaxed/);
  assert.match(rows[4][1],/locals.*Farty Pants.*Mr\. Pants for short/);
  assert.deepEqual(rows[7],["blast"]);
  assert.match(rows[6][1],/banjaxed, dear fellow!/);
  assert.deepEqual(book.pies.rows.slice(0,4).map(row=>row[1]),[
    "A pie each, gentlemen?", "I may have lost me appetite in the last two minutes.",
    "I can’t smell a thing, Jim. Judging by your face, I’m rather glad.", "Anyway, we’re after the Returning Hare."
  ]);
  assert.equal(rows[8][1],"OHOHOHOHO!");
  assert.equal(rows[9][1],"Ah, never mind. On with it, then!");
  assert.equal(next,"pies");
  assert.equal(book.pies.next,"friends");
});

test("cottage release starts the cloud, burst and one short sound together and honors mute",()=>{
  const sheet=JSON.parse(readFileSync("assets/art-staging/character-animation-batch-7-fart/manifest.json")).sheets[0];
  const state=createState(game.buildWorld(chapters.tap.save).dry_village,defs);
  state.party=[{id:"melvin",x:35,y:27}];
  const plays=[],music={muted:false};
  try {
    globalThis.document={createElement:()=>({style:{}}),addEventListener(){}};
    globalThis.window={addEventListener(){}};
    globalThis.Audio=class {
      constructor(url){this.url=url;}
      play(){plays.push([this.url,this.volume]);}
      pause(){}
    };
    const stage=createCompanyStage({append(){}},state,createStory({}),music,null,{[sheet.id]:sheet});
    const pose=t=>{
      stage.pose("pies",22,t);
      return stage.visual.actors.find(c=>c.id==="pants");
    };
    stage.cue("pies",22);
    assert.equal(pose(.449).entranceBurst,undefined);
    assert.equal(plays.length,0);
    const release=pose(.45);
    assert.equal(release.cloud,0);
    assert.equal(release.entranceBurst,0);
    assert.equal(pose(.75).entranceBurst,3);
    assert.equal(pose(1.45).entranceBurst,undefined);
    assert.deepEqual(plays,[["./assets/audio/sfx/elevenlabs-v1/fart-raspberry.wav",.9]]);
    stage.cue("pies",22);
    assert.equal(pose(.45).entranceBurst,0);
    pose(.55);
    assert.equal(plays.length,2);
    music.muted=true;
    stage.cue("pies",22);
    assert.equal(pose(.45).entranceBurst,0);
    assert.equal(plays.length,2);
  } finally {
    delete globalThis.Audio;
    delete globalThis.document;
    delete globalThis.window;
    delete globalThis.Audio;
  }
});

test("old meeting and Dry Tap saves resume on matching beats once",()=>{
  const state=createState(game.buildWorld(chapters.tap.save).dry_village,defs);
  for(const [key,count] of [["meeting",10],["publican",19]])for(let i=0;i<count;i++){
    const story=createStory({["t5_scene_"+key]:true,t5_beat:i});
    for(let n=0;n<2;n++){
      const conversations={},dialogue=createDialogue({story,conversations});
      game.createPerformance({state,story,conversations,dialogue,stage:{pose(){},cue(){}},commit:()=>true,notify(){}});
      assert.equal(story.get("t5_beat"),key==="meeting"?[0,1,2,3,4,5,6,7,9,12][i]:i);
      assert.equal(story.get("t5_intro_version"),1);
    }
  }
});

test("cottage checkpoints map old rows once and never replay a saved blast",()=>{
  const state=createState(game.buildWorld(chapters.tap.save).dry_village,defs);
  const cues=[];
  function resume(data){
    const story=createStory(data), conversations={};
    const dialogue=createDialogue({story,conversations});
    const scene=game.createPerformance({state,story,conversations,dialogue,
      stage:{pose(){},cue:(...args)=>cues.push(args)},commit:()=>true,notify(){}});
    return {story,scene};
  }
  for(const [key,mapping] of Object.entries({
    entrance:[0,1,2,3,3,4],pies:[0,2,3,4,5,6,7,8,9,10,11]
  }))mapping.forEach((beat,old)=>{
    const {story}=resume({["t5_scene_"+key]:true,t5_beat:old,t5_page:1,t5_read:24});
    assert.equal(story.get("t5_beat"),beat);
    assert.equal(story.get("t5_page"),0);
    assert.equal(story.get("t5_cottage_version"),1);
    assert.equal(resume(story.toJSON().flags).story.get("t5_beat"),beat);
  });
  for(const beat of [2,7]){
    const {story,scene}=resume({t5_scene_entrance:true,t5_cottage_version:1,t5_beat:beat});
    assert.equal(cues.length,0);
    scene.update(1.6,false);
    assert.equal(story.get("t5_beat"),beat+1);
    assert.deepEqual(cues.splice(0),[["pies",beat===7?4:0]]);
  }
});
import {tableau} from "../src/render/table.js?isolated-cache";

test("table inserts load lazily, use authored labels and reuse a held frame",()=>{
  const labels=[],images=[];
  const ctx=new Proxy({fillText:t=>labels.push(t)},{get:(obj,k)=>obj[k]||(()=>{})});
  const layer={hidden:true,width:384};
  const paint=tableau(layer,ctx,false);
  const old=globalThis.Image;
  try{
    globalThis.Image=class{constructor(){images.push(this);}};
    assert.equal(paint(null),false);
    assert.equal(images.length,0);
    const row={key:"read_inward",index:0,age:1};
    assert.equal(paint(row),false);
    assert.equal(images.length,3);
    for(const img of images)Object.assign(img,{complete:true,naturalWidth:1254});
    assert.ok(paint(row));
    assert.equal(layer.width,1536);
    assert.ok(paint({...row,age:4}));
    assert.deepEqual(labels,["№  27","№  27"]);
    assert.ok(paint({key:"foils",index:1}));
    assert.equal(labels.at(-1),"185");
    assert.equal(images.length,3);
  }finally{globalThis.Image=old;}
});

test("Dry Tap preloads only its plates and paints the waiting beat as soon as both arrive",async()=>{
  const {tableau}=await import("../src/render/table.js?pub-cache");
  const images=[],draws=[];
  const ctx=new Proxy({drawImage:img=>draws.push(img)},{get:(obj,k)=>obj[k]||(()=>{})});
  const layer={hidden:true,width:384};
  const old=globalThis.Image;
  try{
    globalThis.Image=class{constructor(){images.push(this);}};
    const paint=tableau(layer,ctx,false,true);
    const row={key:"publican",index:0,age:0};
    assert.deepEqual(images.map(img=>img.src),["./assets/table/rooms.png","./assets/table/props.png"]);
    for(const img of images){
      assert.equal(paint(row),false);
      assert.ok(layer.hidden);
      assert.equal(draws.length,0);
      Object.assign(img,{complete:true,naturalWidth:1254});
    }
    assert.ok(paint(row));
    assert.equal(draws[0],images[0]);
    assert.equal(layer.hidden,false);
    assert.equal(images.length,2);
  }finally{globalThis.Image=old;}
});

test("Dry Tap directions resume in place and complete only after Jim’s last reply",()=>{
  const state=createState(game.buildWorld(chapters.tap.save).dry_tap,defs);
  for(const start of [18,19,20,21]){
    const story=createStory({t5_scene_publican:true,t5_beat:start,t5_intro_version:1});
    const conversations={},dialogue=createDialogue({story,conversations});
    const scene=game.createPerformance({state,story,conversations,dialogue,
      stage:{pose(){},cue(){},end(){}},commit:()=>true,notify(){}});
    for(let i=start;i<=21;i++){
      assert.equal(scene.beat,i);
      assert.ok(!story.get("co_publican"));
      const line=conversations.t5_performance.lines[0];
      assert.match(line.text,[/Eastern Lane/,/Is this a joke/,/endearing nickname/,/strange enough already/][i-18]);
      assert.equal(line.speaker,i%2 ? "Jim" : "Publican");
      dialogue.update(30);
      scene.advance();
    }
    assert.ok(story.get("co_publican"));
    assert.ok(!scene.active);
  }
});

test("Current campaign • cottage thresholds, furniture and local conversations remain optional",()=>{
  const characters={}, world=game.buildWorld(chapters.letter.save,characters);
  const story=createStory(chapters.letter.save.story.flags);
  const homes=Object.values(world).filter(r=>r.cottage);
  assert.equal(homes.length,5);
  assert.equal(homes.flatMap(r=>r.npcs).length,3);
  for(const room of homes){
    const exit=room.exits[0], outside=world[exit.to.room], door=outside.interactables.find(i=>i.id===room.id);
    const street=createState(outside,defs), inside=createState(room,defs);
    releaseRecruits(street,story.get);
    game.syncReturnToSenderStations(street,story);
    const face=(s,x,y,dy)=>{
      Object.assign(s.player,{x,y,facing:{x:0,y:dy}});
      assert.ok(!activeColliders(s).some(b=>resolveCircleAabb({x,y},s.player.radius,b)),room.id+" blocked at "+[x,y]);
      return findInteractable(s)?.target;
    };
    assert.equal(face(street,door.x,exit.to.y-.5,-1)?.id,room.id);
    face(street,exit.to.x,exit.to.y,-1);
    assert.equal(game.stationScene(door,story),null);
    assert.deepEqual(room.playerStart,{x:door.door.x,y:door.door.y});
    const can=walkable(inside);
    assert.ok(renderMap("world",story,inside).includes("Jim is in "+room.name));
    if(outside.id==="dry_village")assert.equal(townMap(story,inside).pin.x,exit.to.x);
    assert.ok(can(12,15));
    assert.deepEqual(face(inside,12,14.5,1).door,exit.to);
    assert.equal(room.triggers.length+room.enemies.length,0);
    assert.ok(sanitizeSave({...chapters.letter.save,room:room.id,player:{...room.playerStart,hp:5}},room,5));
    for(const n of room.npcs){
      assert.ok(can(n.x,n.y+.5));
      assert.equal(face(inside,n.x,n.y+.5,-1)?.id,n.id);
      assert.equal(room.conversations[n.dialogue].lines.length,2);
      assert.equal(readFileSync(characters[n.character]).readUInt32BE(16),120);
    }
    for(const def of [...room.cottage.standing,...room.cottage.ground]){
      const bytes=readFileSync(def.url);
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],def.size);
    }
  }
  const village=createState(world.dry_village,defs);
  game.syncReturnToSenderStations(village,createStory());
  assert.ok(!village.interactables.some(t=>t.id==="dry_cottage_east"));
  game.syncReturnToSenderStations(village,story);
  Object.assign(village.player,{x:38,y:27,facing:{x:0,y:-1}});
  assert.equal(findInteractable(village)?.target.id,"cottage");
});

test("Current campaign • NPC markers follow available quest conversations", () => {
  const world = game.buildWorld({story:{flags:{co_friends:true}}});
  const story = createStory();
  const at = id => createState(world[id], defs);
  const tavern = at("dry_tap"), village = at("dry_village"), office = at("dry_office");
  const marker = (state, id, g = story) => game.questMarker(
    [...state.npcs, ...(state.room.cast || [])].find(npc => npc.id === id), g, state
  );
  assert.equal(marker(tavern, "publican"), "main");
  assert.equal(marker(village, "pants"), null);
  story.apply({ co_publican: true });
  assert.equal(marker(village, "pants"), "main");
  assert.equal(marker(tavern, "publican"), "side");
  story.apply({ round_offering: true });
  assert.equal(marker(tavern, "publican"), "main");
  story.apply({ t5_received: true, round_tasting: true });
  assert.equal(marker(tavern, "publican"), null);
  assert.equal(marker(village, "visitor"), null);
  story.apply({ round_barrel: true, round_porter: true, round_cart: true });
  assert.equal(marker(village, "visitor"), "side");
  story.apply({ round_exposed: true });
  assert.equal(marker(village, "visitor"), null);
  assert.equal(marker(tavern, "publican"), "side");
  story.apply({ round_cask_member: true, co_friends: true, co_recipe: true });
  assert.equal(marker(village, "pants"), null);
  assert.equal(marker(tavern, "publican"), null);
  assert.equal(marker(office, "mayor"), "main");
  assert.equal(marker(tavern, "mike-mcgurk"), "side");
  story.apply({ tc3_bitter_accepted: true, t5_search: true });
  assert.equal(marker(tavern, "mike-mcgurk"), null);
  assert.equal(marker(office, "mayor"), "main");
  story.apply({ tc3_bitter_book: true, co_route: true, tc4_rts_started: true });
  game.syncReturnToSenderStations(office, story);
  const resumed = createStory();
  resumed.load(story.toJSON());
  assert.equal(marker(office, "mayor", resumed), "side");
  assert.equal(marker(tavern, "mike-mcgurk", resumed), "side");
  resumed.apply({ tc4_rts_requested: true, tc3_bitter_paid: true });
  assert.equal(marker(office, "mayor", resumed), null);
  assert.equal(marker(tavern, "mike-mcgurk", resumed), null);
  assert.equal(marker(at("dry_workshop_ne"), "villager-tradesman"), null);
});

test("Empty Run • office to lift, supper, register and Trade Town, save between beats",()=>{
  const a=run(chapters.meadow.save,true,false,true);
  village(a,true);
  assert.ok(a.log.some(t=>t.includes("Let’s investigate")));
  const goal=()=>game.roundGoal(a.g,a.s.room);
  const lead=id=>assert.equal(goal().navigation.target,id);
  const {travel,talk,auto,reload,has}=a;
  lead("traveler");talk("odo");assert.ok(!has("t5_empty_run"));
  travel("south");talk("traveler");lead("nessa");
  travel("south");travel("south");talk("dry-stool");assert.ok(!has("t5_brass"));
  talk("nessa");lead("dry-stool");talk("dry-stool");reload();lead("odo");
  travel("north");travel("north");travel("north");
  talk("odo","Slide it in notch up","Slide it in notch down");
  assert.ok(has("t5_empty_run")&&has("round_exposed"));
  assert.ok(!passageOpen(a.s.room.exits.find(z=>z.id==="east"),a.g));
  freight(a,1,true);
  assert.ok(has("t5_register_seen")&&!has("t5_north"));
  auto("north_road");reload();assert.equal(goal().roundStep,"north_road");
  travel("door");travel("north");travel("north");reload();
  assert.ok(has("t5_trade_arrived"));assert.equal(goal().roundStep,"standing_order");
  assert.match(renderMap("world",a.g,a.s),/Trade Town/);
  assert.equal(a.s.room.id,"trade_square");
  travel("trade_beer");reload();assert.equal(a.s.room.name,"Beer Guild");
  travel("door");travel("south");assert.equal(a.s.room.id,"dry_forest");
  travel("north");assert.ok(!nextScene(a.s,a.g));
  assert.ok(!has("t5_p4_arrived")&&!has("tc4_rts_started"));a.isolated();
});

test("Empty Run • out of order, cancellation, existing samples, side pin, legacy offer",()=>{
  const a=run(chapters.woods.save,false,false,true);
  const {travel,talk,at,g,has}=a;
  g.apply({round_water:true,round_hops:true,tc3_bitter_accepted:true,tracked_side:2});
  at(75,18);assert.ok(!nextScene(a.s,g));
  travel("south");talk("porter");talk("visitor");assert.ok(!has("round_tasting"));
  g.apply({round_tasting:true,round_barrel:true,round_cart:true});
  talk("porter");assert.equal(game.stationScene(a.target("visitor"),g),"seller");
  travel("south");travel("south");talk("nessa");talk("dry-stool");
  travel("north");travel("north");
  assert.equal(questSelection(game.roundGoal(g,a.s.room),g).navigation.target,"traveler");
  talk("traveler");travel("north");a.begin("odo");assert.ok(a.c.cancel());a.reload();
  assert.ok(!has("t5_empty_run")&&has("t5_brass"));
  talk("odo","Slide it in notch down");at(75,18);a.auto("offer");travel("east");a.reload();
  assert.ok(has("visited_underworks"));assert.equal(a.s.room.id,"uw_1");
  for(const key of ["t5_scene_offer","t5_package_declined","visited_underworks","uw_complete","co_manifest"]){
    const flags={...chapters.woods.save.story.flags,round_hops:true,round_water:true,[key]:true};
    const w=game.buildTrial({story:{flags}});
    assert.ok(!w.dry_forest.exits.find(e=>e.id==="east").when.t5_empty_run);
    assert.ok(!game.roundGoal(createStory(flags),w.dry_forest).runHeading);
  }
  const old=run(chapters.letter.save,false,false,true);
  old.auto("north_road");old.travel("door");old.travel("north");old.travel("north");
  assert.ok(old.has("t5_trade_arrived"));
  const named=game.buildWorld(chapters.letter.save);
  assert.ok(!named.trade_square && named.dry_forest.exits.find(e=>e.id==="north").blocked);
  assert.ok(!named.dry_arrival.npcs.some(n=>n.id==="nessa"));
  assert.equal(game.roundGoal(createStory(chapters.letter.save.story.flags),named.dry_tap).roundStep,"complete");
});

test("Empty Run • compass through doors, physical reach of stations and north road",()=>{
  const rooms=game.buildTrial(chapters.woods.save);
  const g=createStory(chapters.woods.save.story.flags);
  function check(id,x,y,label,via,flag){
    if(flag)g.apply({[flag]:true});
    const room=rooms[id],s=createState(room,defs);
    const read=()=>questSelection(game.roundGoal(g,room),g);
    const route=createTest5Route(rooms,s,g,read,defs);
    Object.assign(s.player,{x,y});
    const cue=route(s.player);
    assert.equal(cue?.label,label,id);
    const can=walkable(s);
    if(via){
      assert.equal(cue.room,via);assert.ok(can(Math.round(cue.x),Math.max(1,Math.floor(cue.y))));
    }else{
      assert.ok(can(cue.x,cue.y+.5));
      Object.assign(s.player,{x:cue.x,y:cue.y+.5,facing:{x:0,y:-1}});
      assert.equal(findInteractable(s)?.target.id,read().navigation.target);
      assert.ok(game.journalStep(read(),g,null,room).heading);
    }
  }
  check("dry_office",10,10,"Traveler","dry_village");
  check("dry_village",24,26,"Traveler");
  check("dry_village",24,26,"Nessa","dry_crossing","t5_dray");
  check("dry_crossing",16,3,"Nessa","dry_arrival");
  check("dry_arrival",16,3,"Nessa");
  check("dry_arrival",14,7,"Barstool",null,"t5_carter");
  check("dry_forest",40,61,"Odo",null,"t5_brass");
  g.apply({co_supper:true,t5_north:true});
  check("dry_tap",12,11,"Trade Town","dry_village");
  check("dry_forest",40,61,"Trade Town","trade_square");
  const square=walkable(createState(rooms.trade_square,defs));
  assert.ok(square(56,87)&&square(56,75)&&square(27,18));
});

test("Village Investigation starts with the office briefing and leaves the Woods shortcut intact",()=>{
  const a=run(chapters.investigation.save,false,false,true);
  assert.equal(a.s.room.id,"dry_office");
  assert.equal(a.c.scene,"route");
  assert.ok(!a.has("visited_dry_forest")&&!a.has("co_route"));
  a.finish();
  assert.ok(a.log.some(line=>line.includes("Let’s investigate")));
  a.travel("door");
  assert.equal(game.roundGoal(a.g,a.s.room).navigation.target,"traveler");
  a.talk("traveler");
  assert.equal(game.roundGoal(a.g,a.s.room).navigation.target,"nessa");
  assert.equal(chapters.woods.save.room,"dry_forest");
  assert.ok(chapters.woods.save.story.flags.co_route);
  a.isolated();
});
