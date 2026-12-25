import test from "node:test";
import assert from "node:assert/strict";
import { createPerformance, buildTrial, buildWorld, roundGoal, needsC01 } from "../src/data/test5/index.js";
import { sceneBook, nextScene } from "../src/data/test5/scenes.js";
import { chapters } from "../src/data/test5/chapters.js";
import { campaignById } from "../src/data/campaigns.js";
import { createState, createLoadout, step, findInteractable } from "../src/sim/index.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { createStory } from "../src/story/story.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { createFirstFight } from "../src/story/firstFight.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { makeSave, makeTransitionSave, sanitizeSave } from "../src/save/save.js";
import { wickRoute } from "./wickRoute.js";
import { begin, walk, use, follow, reload, win, route, weigh, state as say, rooms, QUEUE } from "./houseRoute.js";
import { play } from "./porterBot.js";

const campaign=campaignById("test5"), registry=buildTrial();
function performance({state,story}){
  const conversations={},dialogue=createDialogue({story,conversations});
  const show=createPerformance({state,story,conversations,dialogue,openingLessons:true,
    commit:()=>true,notify(){},stage:{cue(){},pose(){},end(){},sound(){},reveal(){}}});
  function read(key){
    show.update(.016,false);
    assert.equal(show.scene,key);
    for(let i=0;show.active && i<60;i++){
      show.update(.4,false);
      if(dialogue.isOpen){dialogue.update(5);show.advance();}
    }
    assert.ok(!show.active);
  }
  return {read,show,dialogue};
}

test("Test 5 only: fresh prison, legacy rooms, standalone House and village shortcut stay distinct",()=>{
  assert.equal(campaign.start,"prison_block");
  assert.equal(chapters.labyrinth.save.room,campaign.start);
  assert.equal(chapters.investigation.save.room,"dry_office");
  assert.ok(needsC01("test5",registry.prison_block,createStory()));
  assert.ok(registry.wild_wicks && registry.wild_halls && registry.wild_depths);
  assert.ok(!buildWorld().prison_block);
  assert.ok(!registry.dry_arrival.valleyArch && !registry.tr_step);
  assert.ok(rooms.tr_house.scenes.some(z=>z.dialogue==="tr_house_scene_wake"));
  assert.ok(!registry.tr_house.scenes.some(z=>z.dialogue==="tr_house_scene_wake"));
  assert.equal(rooms.tr_house.interactables.find(t=>t.id==="tr_out").device.to.room,"tr_step");
});

test("prison to Meadow: real first fight, three receipts and Tully, reversible span, one-way gate",()=>{
  const room=roomForCombatProfile(registry.prison_block), state=createState(room);
  const story=createStory({...campaign.initial,co_pint:true,t5_lessons:true,t5_c01_first_pending:true});
  state.player.loadout=createLoadout(2);
  installMechanisms(state,story);
  const {read,show}=performance({state,story}), guide=createFirstFight(state,story,true);
  read("wild_wake");
  assert.ok(!guide.allowed("attack") && !guide.allowed("Journal"));
  assert.equal(roundGoal(story,room).runContext,"Escape the prison block.");
  let pub=0;
  for(const input of wickRoute(state,story,guide)){
    if(input.interact){
      assert.ok(!story.get("t5_c01_first_spoken"));
      const t=findInteractable(state)?.target;
      assert.equal(t?.id,input.interact);
      useDevice(state,story,t);
    }
    tickMechanisms(state,story);
    for(const gate of state.gates)gate.open=!!story.get(gate.openWhen);
    if(guide.paused())guide.resume();
    step(state,guide.prepare({moveX:0,moveY:0,...input}),1/60);
    show.update(.016,false);
    if(show.scene==="cell_pub"){
      assert.ok(story.get("cell_unlocked") && state.player.y<=23 && !story.get("wild_broken"));
      assert.ok(state.enemies[0].disabled);
      assert.deepEqual(sceneBook(story).cell_pub.rows,[["Jim","Ah, sure, I don't suppose there's a pub in this bloody prison, is there?"]]);
      read("cell_pub");pub++;
      assert.equal(story.get("cell_pub_pending"),false);
    }else if(show.active){
      assert.ok(story.get("wild_broken") && state.enemies[0].engaged);
      read("c01_tankard");
    }
    show.firstVictory(state.events);
    guide.events(state.events.splice(0));
    evaluateTriggers(room.triggers,state.enemies,story);
    assert.ok(!state.player.defeated && state.tick<3000);
  }
  assert.equal(pub,1);
  assert.equal(story.get("t5_moves"),5);
  assert.ok(story.get("cell_watch") && story.get("t5_c01_first_resolved"));
  let g=begin(makeSave(state,story),{registry});
  assert.ok(!nextScene(g.state,g.story));
  use(g,"cell_towel");assert.ok(!g.story.get("cell_open"));
  use(g,"cell_open");performance(g).read("cell_free");
  use(g,"cell_exit");g=follow(g);performance(g).read("house_entry");
  assert.ok(g.room.house && !g.story.get("wild_crossed"));
  use(g,"slip");assert.match(g.read.join(" "),/Cell 9/);
  g=reload(g);assert.ok(!nextScene(g.state,g.story));
  use(g, "cw_nine"); walk(g, 48, 64);
  assert.match(roundGoal(g.story,g.room).runContext, /Kitchen, Goods, Records/);
  walk(g, 25, 45); assert.ok(win(g, "tr_kitchen"), "the doors open after the fight");
  for (const n of ["4", "7", "9"]) use(g, "bell_" + n);
  use(g, "serve"); use(g, "tr_st_kitchen"); use(g, "ride_down"); g = follow(g);
  use(g, "labels"); use(g, "labels"); use(g, "hang_1"); use(g, "hang_5"); weigh(g);
  walk(g, 48, 13); win(g, "tr_crew"); use(g, "tr_st_goods"); use(g, "climb_up"); g = follow(g);
  use(g, "cw_stair"); use(g, "cw_records"); walk(g, 64, 45);
  for (const [wall, side] of QUEUE) use(g, wall, [], side);
  walk(g, 93, 43); say(g, "A BARREL", "TWO MEN", "THE BACK DOOR"); use(g, "drawer9");
  use(g, "form3"); use(g, "cw_lodge"); walk(g, 48, 38.3);
  assert.ok(play({ lag: 8, fumble: .05, seed: 5, game: g }).won);
  for (let n = 0; n < 40; n++) g.tick();
  walk(g, 21, 20); walk(g, 48, 16); use(g, "cw_front", [], [0, 1]); use(g, "cw_back", [], [0, 1]);
  assert.equal(g.story.get("tr_road"), true);
  use(g, "tr_out"); g = follow(g);
  assert.equal(g.room.id,"last_threshold");
  const chasm=performance(g);
  chasm.show.update(.2,false);
  assert.ok(!chasm.dialogue.isOpen);
  chasm.read("chasm_view");
  use(g,"span_bell");use(g,"span_hook");
  assert.equal(g.story.get("span_step"),0);
  use(g,"span_bell");g=reload(g);use(g,"span_wheel");
  assert.ok(!route(g,18,9));
  use(g,"span_hook");g=reload(g);
  assert.ok(g.story.get("span") && !g.story.get("wild_crossed"));
  use(g,"valley_passage");
  g.story.apply(g.travel.set);
  const arrival=makeTransitionSave(g.state,g.story,g.travel);
  g=begin(arrival,{registry:buildTrial(arrival)});
  assert.ok(g.room.valleyArch && g.story.get("wild_crossed"));
  const out=performance(g);
  out.show.skipReveal();out.read("arch_arrival");
  assert.ok(g.story.get("arch_sealed"));
  const saved=makeSave(g.state,g.story);
  g=begin(saved,{registry:buildTrial(saved)});
  assert.ok(g.room.valleyArch && !nextScene(g.state,g.story));
  assert.ok(!route(g,17.5,16));
  assert.ok(route(g,16,12),"there is a path around the sealed arch to the chicken");
  assert.match(JSON.stringify(sceneBook(g.story).meeting.rows),/nursery rhymes/);
  assert.doesNotMatch(JSON.stringify(sceneBook(createStory()).meeting.rows),/nursery rhymes/);
});

test("every prison barrel can be pried by itself before Smack, with a path to the watch",()=>{
  const room=roomForCombatProfile(registry.prison_block);
  for(const id of ["wl_cask1","wild_broken","wl_cask2"]){
    const state=createState(room),story=createStory({co_pint:true,co_wake:true,t5_lessons:true,t5_c01_first_pending:true});
    installMechanisms(state,story);
    const guide=createFirstFight(state,story,true);
    guide.prepare({});
    assert.ok(state.enemies[0].disabled && !guide.allowed("attack"));
    assert.ok(!route({state},16.5,18));
    for(const key of ["cell_key","cell_nine"])useDevice(state,story,state.interactables.find(t=>t.id===key));
    tickMechanisms(state,story);
    for(const gate of state.gates)gate.open=!!story.get(gate.openWhen);
    const barrel=state.interactables.find(t=>t.id===id);
    Object.assign(state.player,{x:barrel.x,y:22.7,facing:{x:0,y:-1}});
    assert.equal(findInteractable(state)?.target.id,id);
    useDevice(state,story,barrel);
    for(const gate of state.gates)gate.open=!!story.get(gate.openWhen);
    guide.prepare({});
    assert.ok(!state.enemies[0].disabled && !guide.allowed("attack"));
    assert.ok(route({state},16.5,18));
    assert.ok(!route({state},16.5,8));
  }
});

test("reload during the arch reaction cannot repeat the crossing or seal the original Meadow",()=>{
  const flags={co_pint:true,co_wake:true,wild_crossed:true,wild_reveal:true,in_threshold:true};
  const local=buildTrial({story:{flags}});
  let g=begin(null,{room:"dry_arrival",registry:local,flags,at:[17.5,17]});
  const first=performance(g);
  first.show.update(.2,false);
  assert.ok(!g.story.get("arch_sealed") && !first.dialogue.isOpen);
  first.show.update(1.4,false);
  assert.ok(g.story.get("arch_sealed") && first.dialogue.isOpen);
  const y=g.state.player.y;
  g=reload(g);
  const resumed=performance(g);
  assert.ok(resumed.dialogue.isOpen);
  resumed.read("arch_arrival");
  assert.equal(g.state.player.y,y);
  assert.equal(nextScene(g.state,g.story),undefined);
  assert.ok(!buildTrial({story:{flags:{wild_crossed:true}}}).dry_arrival.valleyArch);
});

test("Cell 9 locks before the barrels, keeps the spare through reload and spares old escapes",()=>{
  const room=roomForCombatProfile(registry.prison_block);
  const story=createStory({...campaign.initial,co_pint:true,co_wake:true,t5_lessons:true});
  function start(flags){
    const state=createState(room);
    state.player.loadout=createLoadout(2);
    installMechanisms(state,flags);
    for(const g of state.gates)g.open=!!flags.get(g.openWhen);
    return state;
  }
  const s=start(story),p=s.player;
  const gate=s.interactables.find(t=>t.id==="cell_nine");
  assert.match(roundGoal(story,room).text,/bedding/);
  assert.ok(!route({state:s},16.5,22.5));
  for(let i=0;i<60;i++)step(s,{moveY:-1,moveX:0},1/60);
  assert.ok(p.y>23.8);
  assert.equal(findInteractable(s).target,gate);
  assert.match(useDevice(s,story,gate),/blanket/);
  assert.ok(!story.get("cell_unlocked"));
  Object.assign(p,{x:18.1,y:26.3,facing:{x:1,y:0}});
  const bunk=findInteractable(s).target;
  assert.equal(bunk.id,"cell_key");
  assert.match(useDevice(s,story,bunk),/mighty fine prison/);
  assert.match(roundGoal(story,room).text,/Unlock/);
  const saved=makeSave(s,story);
  const restore=raw=>createStory(sanitizeSave(raw,room,5).story.flags);
  const next=restore(saved),again=start(next);
  assert.ok(!again.interactables.some(t=>t.id==="cell_key"));
  assert.ok(next.get("cell_key")&&!next.get("cell_unlocked"));
  useDevice(again,next,again.interactables.find(t=>t.id==="cell_nine"));
  const opened=restore(makeSave(again,next));
  assert.ok(route({state:start(opened)},16.5,22.5));
  assert.match(roundGoal(opened,room).text,/pry/);
  for(const [y,flags] of [[23,{}],[16,{}],[25,{wl_cask1:true}],[25,{cell_watch:true}],[25,{t5_c01_first_spoken:true}]]){
    const old=restore({...saved,story:{flags},player:{...saved.player,y}});
    assert.ok(old.get("cell_unlocked") && old.get("cell_key"));
    assert.ok(!start(old).interactables.some(t=>["cell_nine","cell_key"].includes(t.id)));
  }
});
