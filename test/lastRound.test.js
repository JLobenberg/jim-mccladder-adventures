import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildLastRound,director,roundGoal,watchRoundCheckpoints,roundDialogue} from "../src/data/lastRound.js";
import {campaignById,CAMPAIGNS} from "../src/data/campaigns.js";
import {underworks} from "../src/data/world/underworks.js";
import {companyRooms} from "../src/data/company.js";
import {createTitleMenu} from "../src/ui/titleMenu.js";
import {createSession} from "../src/save/session.js";
import {createSaveStore,makeSave,makeTransitionSave,sanitizeSave,saveKey,listSaves,LAST_CAMPAIGN_KEY} from "../src/save/save.js";
import {createStory} from "../src/story/story.js";
import {createCompany} from "../src/story/company.js";
import {objectiveCue,passageOpen} from "../src/story/ledgerCompass.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {evaluateTriggers} from "../src/story/triggers.js";
import {createState,indexDefs,restoreState,wavesCleared,respawn} from "../src/sim/index.js";
import {restoreVictories} from "../src/sim/state.js";
import {stepWaves,WAVE_DELAY} from "../src/sim/waves.js";
import {installMechanisms,tickMechanisms,useDevice,checkpointBattle} from "../src/sim/mechanisms.js";
import {walkable} from "./walkable.js";
import {findInteractable} from "../src/sim/interact.js";
import {createMusic,startRegionMusic} from "../src/audio/music.js";
import {PUB_MUSIC} from "../src/data/music.js";
import { createLoadout } from "../src/sim/loadout.js";
import { chapters } from "../src/data/test4Chapters.js";
import * as test4 from "../src/data/test4.js";
import * as test3 from "../src/data/bitterRivals.js";
import {recordVisit,worldMap} from "../src/ui/maps.js";
import {countOf,addItem,craft} from "../src/sim/inventory.js";

const campaign=campaignById("test3");
const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
test("draft graph and scripts have no production freight exits, quests or Dev kit",()=>{
  const rooms=buildLastRound();
  assert.ok(campaign.development && !campaign.template && !campaign.kit);
  assert.deepEqual(rooms.wild_halls.plan,companyRooms.wild_halls.plan);
  assert.notEqual(rooms.wild_halls.plan,companyRooms.wild_halls.plan);
  for(const r of Object.values(rooms)){
    for(const e of [...r.exits,...r.interactables]){
      const to=e.to || e.door || e.device?.to;
      if(to) assert.ok(rooms[to.room],r.id+" to "+to.room);
    }
  }
  assert.doesNotMatch(JSON.stringify(rooms),/nell_|track_nell|dry_root|dry_vault|dry_dock|root_done/);
  assert.equal(companyRooms.dry_forest.exits.find(e=>e.id==="east").to.room,"dry_root");
  assert.ok(!underworks.rooms[0].exits.some(e=>e.id==="freight"));
  rooms.uw_2.plan.circuit.initial.uw_b=false;
  assert.ok(underworks.rooms[1].plan.circuit.initial.uw_b);
});

test("draft save, Continue and confirmed reset leave paused Adventure and legacy bytes alone",()=>{
  const data=new Map([[LAST_CAMPAIGN_KEY,"adventure"],[saveKey("adventure"),"slot one"],
    [saveKey("adventure.2"),"paused"],[saveKey("adventure.3"),"third"],[saveKey("test"),"legacy"],
    ["jim-mccladder.save.v1","original"],["jim.play.adventure.2","active checkpoint"]]);
  const before=new Map(data);
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const saves=createSaveStore({campaign:"test3",storage,remember:false});
  const session=createSession("test3.0",undefined,storage);
  const save={v:2,room:"uw_2",story:{flags:{uw_twin:true}}};
  assert.ok(saves.write(save) && session.write(save,null));
  assert.deepEqual(session.read().save,save);
  assert.ok(saves.read().story.flags.uw_twin);
  const menu=createTitleMenu({campaigns:listSaves(CAMPAIGNS,storage),slotCampaign:"adventure"});
  menu.pick(menu.view().items.indexOf("Development"));
  menu.pick(menu.view().items.indexOf("Test Campaigns"));
  menu.pick(menu.view().items.indexOf("Test Campaign 3"));
  assert.equal(menu.pick(0),"continue:test3");
  menu.pick(1);
  assert.equal(menu.view().selected,0);
  assert.equal(menu.pick(1),"erase:test3");
  session.clear();saves.clear();
  assert.deepEqual(data,before);
});

// Scenario test. Resolve fights by marking the authored enemies defeated,
// then use the actual triggers, dialogue, puzzle controls and travel saves.
test("The Last Round from the stranger's pint to Melvin's seat, with checkpoint reloads",()=>playRound());
test("Test 4 preserves the full route, supper and the optional table after Continue",()=>playRound(test4));

test("Test 4 carries the seal up both stairways and completes supper without the hoist",()=>playRound(test4,true));

for(const bolt of [false,true]){
  test("Test 4 early dispute through the freight gate, full pack and all verdicts "+(bolt?"with bolt":"via Survey"),
    ()=>playRound(test4,false,{bolt}));
}

test("All seven disposable checkpoints restore the natural route and party through the letter",
  ()=>playRound(test4,false,null,true));

function playRound(profile,stairs=false,taste=null,fromChapter=false){
  const campaignId=profile ? "test4" : "test3";
  const routeCampaign=campaignById(campaignId);
  const story=createStory(routeCampaign.initial);
  const data=new Map();
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const saves=createSaveStore({campaign:campaignId,storage,remember:false});
  const session=createSession(campaignId+".0",undefined,storage);
  const goal=profile?.roundGoal ?? roundGoal;
  let rooms=profile ? null : buildLastRound();
  let s,dialogue,company;
  function enter(id,raw){
    if(profile){
      if(raw){
        assert.ok((saves.write(raw) || saves.isCurrent(raw)) && session.write(raw,null));
        assert.deepEqual({...session.read().save,campaign:campaignId},saves.read());
        raw=saves.read();
      }
      rooms=profile.buildWorld(raw,{},new Map());
    }
    const room=rooms[id];
    s=createState(room,defs);
    if(raw) story.load(raw.story);
    profile?.upgradeTest3Health(story,rooms,room,raw);
    if (!raw) s.player.loadout=createLoadout(story.get("mug_tier"));
    recordVisit(story,id);
    if(room.dungeon || room.mechanisms) installMechanisms(s,story);
    if(raw) restoreState(s,sanitizeSave(raw,room,5));
    restoreVictories(s,story);
    const conversations={...room.conversations};
    dialogue=createDialogue({story,conversations});
    if (room.returnToSender) dialogue=profile.wrapReturnToSenderDialogue(dialogue,story,{
      commit:()=>saves.write(makeSave(s,story))
    });
    company=createCompany({state:s,story,conversations,dialogue,director:profile?.director ?? director,notify(){},
      stage:{cue(){},end(){},sound(){},pose(){},memory(){return true;},reveal(){}}});
    company.skipReveal();
    tick();
    assert.ok(goal(story,room).text);
    assert.ok(!s.player.loadout.ownedWeapons.includes("hopglass_decanter"));
  }
  function tick(){
    if(s.room.dungeon || s.room.mechanisms) tickMechanisms(s,story);
    for(const g of s.gates) g.open=!!story.get(g.openWhen);
    evaluateTriggers(s.room.triggers,s.enemies,story,wavesCleared(s));
  }
  const reload=()=>enter(s.room.id,JSON.parse(JSON.stringify(makeSave(s,story))));
  const interact=id=>s.interactables.find(i=>i.id===id);
  const edge=id=>s.room.exits.find(e=>e.id===id) || interact(id);
  function travel(id){
    const e=edge(id);
    assert.ok(passageOpen(e,story),id);
    const to=e.to || e.door || e.device.to;
    if(to.set) story.apply(to.set);
    if(profile) recordVisit(story,to.room);
    const enemies=checkpointBattle(s,story,rooms[to.room]);
    enter(to.room,{...makeTransitionSave(s,story,to),enemies});
  }
  function use(...ids){
    for(const id of ids){assert.ok(interact(id),id);useDevice(s,story,interact(id));tick();}
  }
  function at(x,y){Object.assign(s.player,{x,y});tick();}
  function finish(flag){
    for(let i=0;i<160 && !story.get(flag);i++){
      company.update(3,false);
      if(dialogue.isOpen){dialogue.update(30);company.advance();}
    }
    assert.ok(story.get(flag),flag);
    company.update(.1,false);
  }
  function defeat(...ids){
    for(const id of ids) s.enemies.find(e=>e.id===id).hp=0;
    tick();
  }
  function talk(id,flag){
    assert.ok(dialogue.open(id,interact(id).name));finish(flag);
  }
  // Compare the shortcuts with the actual no-detours route before playing
  // onward from each restored checkpoint, including the supper transition.
  function checkpoint(id) {
    if (!profile || stairs || taste) return;
    const { save } = chapters[id];
    const actual = makeSave(s,story);
    const party = s.party.map(c=>c.id);
    const flags = Object.fromEntries(Object.entries(actual.story.flags)
      .filter(([k,v]) => !k.startsWith("hp_") || v === 0));
    assert.deepEqual(save.story,{flags,visits:actual.story.visits},id);
    for (const field of ["room","player","loadout","inventory"]) assert.deepEqual(save[field],actual[field],id);
    assert.doesNotMatch(JSON.stringify(flags),/tc3_bitter_|tc4_rts_|round_missing|round_tasting|cart_open|tc4_tally/);
    if (fromChapter) {
      enter(save.room,structuredClone(save));
      assert.deepEqual(s.party.map(c=>c.id),party,id);
      assert.deepEqual(makeSave(s,story).enemies,actual.enemies,id);
    }
  }
  enter(routeCampaign.start);
  checkpoint("labyrinth");
  finish("co_wake");use("wild_broken");at(52,43);finish("wild_inscription");
  use("wl_hide_10","wl_handle",...Array(5).fill("wl_rail"),"wl_stone","wl_fire_east","wl_fire_south","wl_flame");
  travel("Down");use(...["vessel","flame","stone","echo"].map(k=>"wl_chime_"+k));
  defeat("wl_custodian");travel("Up");use("wl_bound");defeat("wild_keeper");travel("wild_threshold");
  checkpoint("meadow");
  at(16,15);finish("co_chicken");defeat("poultry");at(18,12);finish("co_seal");
  travel("north");finish("co_walk");defeat("bridge-hen","bridge-hen-2");finish("co_assist");travel("north");
  assert.ok(!passageOpen(edge("east"),story) && !passageOpen(edge("north"),story));
  at(14,15);finish("co_tap");
  travel("dry_tap");checkpoint("tap");at(12,8);finish("co_publican");travel("door");at(37,27);finish("co_friends");
  assert.equal(s.party.length,2);
  const table="tc3_bitter_table";
  const lead=()=>goal(story,s.room).sides.find(q=>q.title==="A Matter of Taste");
  if(taste){
    travel("dry_tap");
    const brewers=s.npcs.filter(n=>n.dialogue===table);
    assert.deepEqual(brewers.map(n=>n.facing),["east","west"]);
    const main=()=>[goal(story,s.room).text,objectiveCue(rooms,s.room,story,goal(story,s.room))];
    const prior=main();
    for(const npc of brewers){
      at(npc.x,12.6);
      s.player.facing={x:0,y:-1};
      company.update(.1,false);
      assert.ok(!dialogue.isOpen);
      assert.equal(profile.talkPrompt(findInteractable(s).target,story),"Settle a brewing dispute");
    }
    assert.match(readTalk(dialogue,table,2),/seventh opinion/);
    assert.ok(!story.get("tc3_bitter_accepted"));
    travel("door");travel("dry_tap");
    const accepted=readTalk(dialogue,table,0);
    assert.match(accepted,/reconsidered.*potato has.*No hurry.*peeling/);
    assert.doesNotMatch(accepted,/Take the eastern/);
    assert.deepEqual(main(),prior);
    assert.match(lead().text,/when the freight road opens/);
    travel("door");
  }
  travel("east");defeat("hen","pullet","speckle","bantam");
  assert.ok(!story.get("co_fields_clear"));
  for(let i=0;i<=WAVE_DELAY;i++) stepWaves(s);
  defeat("redcomb","pepper","ginger","pip");finish("co_recipe");travel("west");
  travel("dry_office");at(12,8);finish("co_route");travel("door");travel("north");
  checkpoint("woods");
  defeat("camp0","camp1");talk("forest-load","round_hops");
  assert.ok(!passageOpen(edge("east"),story));
  if(taste) assert.match(lead().text,/when the freight road opens/);
  talk("forest-shrine","round_water");
  if(taste){
    assert.ok(passageOpen(edge("east"),story));
    assert.match(lead().text,/Floor I.*northeast.*Survey Office.*south wall/);
    travel("south");travel("dry_tap");
    assert.match(readTalk(dialogue,table),/eastern freight road.*northeast.*south wall/);
    travel("door");travel("north");
  }
  if(profile) assert.ok(!story.get("visited_underworks"));
  travel("east");
  checkpoint("receiving");
  if(profile) assert.equal(saves.read().story.flags.visited_underworks,true);
  assert.equal(s.room.id,"uw_1");assert.ok(walkable(s)(48,77));
  if(taste){
    assert.ok(walkable(s)(84.5,73.5));
    at(84.5,73.5);
    assert.match(readTalk(dialogue,"tc3_bitter_docket"),/brass line/);
    readTalk(dialogue,"tc3_bitter_cask",1);reload();
    assert.ok(walkable(s)(67,75));
    assert.equal(s.enemies.find(e=>e.id==="tc3_bitter_steward").kind,"brewhand");
    defeat("tc3_bitter_steward");
    at(67,75);
    const pack=s.player.inventory.backpack;
    for(let i=0;i<pack.length;i++) pack[i]={itemId:"water",qty:1};
    const before=structuredClone(pack);
    assert.match(readTalk(dialogue,"tc3_bitter_locker"),/same table/);
    finish("tc3_bitter_spoken");reload();
    assert.deepEqual(s.player.inventory.backpack,before);
    assert.ok(story.get("tc3_bitter_book") && !company.active);
    if(taste.bolt){readTalk(dialogue,"tc3_bitter_release");tick();}
    assert.equal(story.get("tc3_bitter_bolt"),taste.bolt);
    assert.ok(walkable(s)(48,77));
    travel("south");travel("south");travel("dry_tap");
    const saved=makeSave(s,story);
    const coins=Number(story.get("schnitzel_coin"));
    for(const [i,callback] of [/whole bloody potato/,/own potato/,/lunch together/].entries()){
      if(i>0) enter("dry_tap",saved);
      assert.match(readTalk(dialogue,table,i),/Thursday.*Seven Schnitzelcoins.*Half a potato/);
      reload();
      assert.match(readTalk(dialogue,table),callback);
      assert.equal(story.get("tc3_bitter_verdict"),i+1);
      assert.equal(story.get("schnitzel_coin"),coins+7);
      assert.ok(lead().done);
    }
    return;
  }
  travel("south");travel("east");
  use("uw_hook_26","uw_hook",...Array(4).fill("uw_cask"));
  if(profile){
    assert.ok(story.get("uw_plate"));
    assert.match(goal(story,s.room).local,/turn the Wheel/);
    assert.doesNotMatch(goal(story,s.room).local,/push|hook/i);
  }
  use("uw_wheel");
  assert.ok(!passageOpen(edge("freight"),story));
  travel("Down");use("uw_a","uw_b","uw_c","uw_drain","uw_load_1");reload();
  assert.ok(!passageOpen(edge("Down"),story));
  use("uw_load_2");at(56,30);reload();respawn(s);
  assert.equal(s.player.y,32);
  defeat("uw_foreman");travel("Down");
  use("oath_cask","oath_hook");reload();use("oath_wheel","oath_bell");
  assert.ok(story.get("uw_oath"));defeat("uw_warden");
  if(stairs){
    reload();
    assert.match(goal(story,s.room).local,/hoist/);
    travel("Up");reload();
    const returnGoal=goal(story,s.room);
    assert.match(returnGoal.local,/Seal.*south.*stairs.*Floor I/);
    const cue=objectiveCue(rooms,s.room,story,returnGoal);
    assert.deepEqual([cue.x,cue.y,cue.room],[edge("Up").x,edge("Up").y,"uw_1"]);
    travel("Up");
    assert.match(goal(story,s.room).local,/pedestal/);
    assert.match(readTalk(dialogue,"tc4_tally"),/unloading side/);
  }else travel("uw_hoist");
  use("uw_complete");finish("co_manifest");reload();
  assert.ok(story.get("round_vessel"));travel("freight");travel("south");
  at(37,27);finish("co_brew");travel("north");talk("forest-shrine","round_offering");
  travel("south");travel("dry_tap");checkpoint("supper");at(12,8);finish("co_supper");reload();
  checkpoint("letter");
  if(profile){
    assert.ok(rooms.dry_tap.conversations.tc3_bitter_table);
    assert.ok(saves.read().story.flags.co_supper);
    assert.deepEqual([...data.keys()].sort(),[saveKey("test4"),"jim.play.test4.0"]);
  }
  assert.match(goal(story,s.room).title,/Complete/);
  for(const q of goal(story,s.room).sides) assert.equal(q.done,false);
  assert.ok(!story.get("round_tasting") && !story.get("round_missing"));
  assert.equal(s.party.length,2);
  assert.doesNotMatch(JSON.stringify(story.snapshot()),/nell_|track_nell|root_done|dock_trail/);
  if (!profile) return;
  const side = id => {
    profile.syncReturnToSenderStations(s,story);
    return interact("tc4_rts_"+id).dialogue;
  };
  const prior = goal(story,s.room);
  readTalk(dialogue,side("hare_mark"),0);
  assert.deepEqual(goal(story,s.room),prior);
  readTalk(dialogue,side("hare_mark"),1);
  const job = goal(story,s.room);
  assert.deepEqual(job.navigation,prior.navigation);
  assert.deepEqual(job.sides.slice(0,-1),prior.sides);
  story.apply({tracked_side:job.sides.at(-1).trackingId});
  const cue = () => objectiveCue(rooms,s.room,story,goal(story,s.room));
  assert.equal(cue().room,"dry_village");
  travel("door");assert.equal(cue().room,"dry_office");travel("dry_office");
  readTalk(dialogue,side("mayor"));
  assert.ok(cue().search);
  const choices=[0,1,1];
  readTalk(dialogue,side("records"),choices);
  assert.deepEqual(choices,[]);
  travel("door");assert.equal(cue().room,"dry_tap");travel("dry_tap");
  assert.equal(cue().label,"Collection shelf");
  readTalk(dialogue,side("shelf"),1);
  assert.ok(saves.read().story.flags.tc4_rts_complete);
  assert.equal(saves.read().story.flags.tracked_side,0);
  enter("dry_tap",saves.read());
  assert.equal(cue(),null);
  assert.deepEqual(goal(story,s.room).sides.slice(0,-1),prior.sides);
  assert.equal(goal(story,s.room).sides.filter(q=>q.text.includes("Awaiting collection")).length,1);
}

test("draft village, woodland and lift landmarks have connected approaches",()=>{
  const rooms=buildLastRound();
  for(const [id,points] of Object.entries({
    dry_arrival:[[18,12],[16,1]],
    dry_crossing:[[16,1],[16,21]],
    dry_village:[[14,15],[15,8],[37,27],[24,1],[47,18],[24,31]],
    dry_tap:[[12,8],[12,15]],
    dry_office:[[12,8],[12,15]],
    dry_forest:[[21,46],[28,11],[79,18],[77,18],[40,63]],
    uw_1:[[48,77],[48,50],[48,51]]
  })){
    const s=createState(rooms[id],defs);
    const can=walkable(s);
    for(const [x,y] of points) assert.ok(can(x,y),id+" at "+x+","+y);
  }
});

test("Stage 2 landmarks can be reached and selected without passing through scenery",()=>{
  const rooms=buildLastRound();
  for(const [id,points] of Object.entries({
    dry_tap:[[12,8,"round_guild"],[4,6,"round_barrel"]],
    dry_village:[[43.5,26,"laundry"],[10,16.5,"porter"],[30,17,"visitor"],[22,11,"traveler"]],
    dry_forest:[[32,11,"round_linen"]],
    dry_crossing:[[25,13,"cart"]]
  })){
    const state=createState(rooms[id],defs),can=walkable(state);
    for(const [x,y,target] of points){
      assert.ok(can(x,y),target);
      Object.assign(state.player,{x,y,facing:{x:0,y:-1}});
      assert.equal(findInteractable(state)?.target.id,target);
    }
  }
  assert.equal(companyRooms.dry_village.npcs.find(n=>n.id==="porter").dialogue,null);
});

function readTalk(dialogue,id,choice=0){
  assert.ok(dialogue.open(id),id);
  const pages=[];
  while(dialogue.isOpen){
    assert.ok(pages.length<30);
    dialogue.update(60);
    pages.push(dialogue.view().text);
    if(dialogue.choosing) dialogue.chooseIndex(Array.isArray(choice)?choice.shift():choice);
    else dialogue.advance();
  }
  return pages.join(" ");
}

test("Stage 1 supper checkpoint can decline, resume, investigate in any order and collect only once",()=>{
  const rooms=buildLastRound(),pub=rooms.dry_tap;
  const story=createStory();
  const old={v:2,room:pub.id,player:{x:12,y:8,hp:5},story:{flags:{
    co_publican:true,co_friends:true,co_supper:true,schnitzel_coin:14,co_manifest:true
  }}};
  story.load(sanitizeSave(old,pub,5).story);
  const checkpoint=watchRoundCheckpoints(story);
  assert.equal(checkpoint(),undefined);
  const dialogue=createDialogue({story,conversations:{...pub.conversations,
    ...rooms.dry_village.conversations,...rooms.dry_crossing.conversations}});
  const say=(id,choice)=>readTalk(dialogue,id,choice);
  say("round_guild",1);
  say("round_porter");
  assert.ok(!story.get("round_tasting") && !story.get("round_porter"));
  say("round_guild");
  say("cart");say("cart");say("round_porter");say("round_seller");
  assert.ok(!story.get("round_exposed"));
  const note=roundGoal(story,pub).sides.find(q=>q.title.includes("Cask"));
  assert.match(note.text,/west cask.*iron|iron.*west cask/);
  story.load(JSON.parse(JSON.stringify(story)));
  say("round_barrel");say("round_guild");
  assert.equal(story.get("schnitzel_coin"),14);
  dialogue.open("round_seller");dialogue.close();
  assert.ok(!story.get("round_exposed"));
  say("round_seller");
  dialogue.open("round_guild");dialogue.close();
  assert.equal(story.get("schnitzel_coin"),14);
  say("round_guild");
  assert.equal(checkpoint(),"The Bottomless Cask");
  story.load(JSON.parse(JSON.stringify(story)));
  say("round_seller");say("round_guild");
  assert.equal(checkpoint(),undefined);
  assert.equal(story.get("schnitzel_coin"),18);
  assert.ok(story.get("round_cask_member") && story.get("co_supper"));
});

test("Laundry memory restores village player on interruption and completion and never replays after reload",()=>{
  const rooms=buildLastRound(),room=rooms.dry_village,story=createStory({co_friends:true});
  const audio=[];
  const music=createMusic({storage:null,tracks:[PUB_MUSIC,...room.musicPlaylist].map(id=>({id,file:id,volume:.38})),
    audioFactory:()=>{const a={paused:true,play(){this.paused=false;},pause(){this.paused=true;}};
      audio.push(a);return a;}});
  startRegionMusic(music,room);music.update(2);
  const d=roundDialogue(createDialogue({story,conversations:room.conversations}),story,room,music);
  const wash="dry-laundry";
  readTalk(d,wash);
  assert.equal(audio.length,1);
  const woods=createDialogue({story,conversations:rooms.dry_forest.conversations});
  readTalk(woods,"round_linen");
  assert.match(roundGoal(story,room).sides[0].text,/Mend/);
  d.open(wash);music.update(2);
  assert.equal(music.currentId,PUB_MUSIC);
  assert.equal(audio.at(-1).volume,.38);
  music.setMuted(true);d.close();music.update(2);
  assert.ok(!story.get("round_mended") && music.isPlaylist && music.muted);
  assert.ok(audio.every(a=>a.paused));
  music.setMuted(false);
  assert.equal(music.currentId,room.musicPlaylist[0]);
  d.open(wash);d.open("round_traveler");d.close();
  assert.ok(music.isPlaylist);
  const checkpoint=watchRoundCheckpoints(story);
  assert.match(readTalk(d,wash),/read to me/);music.update(2);
  assert.equal(checkpoint(),"Lost Unmentionables");
  assert.equal(music.currentId,room.musicPlaylist[0]);
  assert.equal(audio.filter(a=>!a.paused).length,1);
  const count=audio.length;
  story.load(JSON.parse(JSON.stringify(story)));
  assert.doesNotMatch(readTalk(d,wash),/read to me/);
  assert.equal(audio.length,count);
  assert.equal(watchRoundCheckpoints(story)(),undefined);
});

test("Spring first gives a camp lead, then points east when both ingredients are held",()=>{
  const room=buildLastRound().dry_forest,story=createStory({co_route:true,forest_camp:true});
  const d=createDialogue({story,conversations:room.conversations});
  assert.match(readTalk(d,"forest-shrine"),/logging cart/);
  assert.match(readTalk(d,"forest-load"),/East/);
  assert.ok(passageOpen(room.exits.find(e=>e.id==="east"),story));
});

test("Test 4 Continue and confirmed reset only touch their own durable and tab keys",()=>{
  const data=new Map([[LAST_CAMPAIGN_KEY,"adventure"],["jim.play.test3.taste","practice"]]);
  for(const id of ["adventure","adventure.2","adventure.3","test","test2","test3","smash"]){
    data.set(saveKey(id),JSON.stringify({v:2,campaign:id,room:"dry_tap"}));
    data.set("jim.play."+id+".0","other run");
  }
  const before=new Map(data);
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const saves=createSaveStore({campaign:"test4",storage,remember:false});
  const session=createSession("test4.0",undefined,storage);
  const menu=createTitleMenu({campaigns:listSaves(CAMPAIGNS,storage),slotCampaign:"adventure"});
  const pick=(m,label)=>m.pick(m.view().items.indexOf(label));
  function launch(m){
    pick(m,"Development");pick(m,"Test Campaigns");
    pick(m,"Test Campaign 4");
    return pick(m,"Play Full Campaign");
  }
  assert.equal(launch(menu),"new:test4");
  const save={v:2,room:"uw_2",story:{flags:{uw_seal:true}}};
  assert.ok(saves.write(save) && session.write(save,null));
  const again=createTitleMenu({campaigns:listSaves(CAMPAIGNS,storage),slotCampaign:"adventure"});
  launch(again);
  assert.equal(pick(again,"Continue"),"continue:test4");
  pick(again,"New Game");
  assert.equal(again.view().items[again.view().selected],"Keep my progress");
  assert.equal(pick(again,"Erase and start over"),"erase:test4");
  session.clear();saves.clear();
  assert.deepEqual(data,before);
});

test("Test 4 maps only the public Underworks entrance after crossing from the Woods",()=>{
  const story=createStory({...test3.practiceStart,tc3_bitter_accepted:true});
  const rooms=test4.buildWorld({story:story.toJSON()},{},new Map());
  const map=(id,s=story)=>worldMap(s,id,rooms[id].worldSite);
  const east=rooms.dry_forest.exits.find(e=>e.id==="east");
  recordVisit(story,"dry_forest");
  assert.ok(passageOpen(east,story));
  const before=map("dry_forest");
  assert.ok(!before.nodes.some(n=>n.key==="underworks"));
  const next=createStory();
  next.load(story.toJSON());
  next.apply(east.to.set);
  for(const id of ["uw_1","uw_2","uw_3","dry_forest","dry_tap"]){
    const found=map(id,next);
    assert.deepEqual(found.nodes.map(n=>n.key),[...before.nodes.map(n=>n.key),"underworks"]);
    assert.equal(found.nodes.at(-1).current,id.startsWith("uw_"));
    assert.equal(found.roads.filter(([a,b])=>a.key==="dry_forest" && b.key==="underworks").length,1);
    assert.doesNotMatch(JSON.stringify(found),/Tasting|Vault|uw_[123]|Survey/);
  }
  assert.deepEqual(map("dry_forest"),before);
  const baseline=test3.buildWorld({story:next.toJSON()},{},new Map());
  for(const graph of [baseline,buildLastRound()]){
    assert.equal(graph.uw_1.worldSite,undefined);
    assert.equal(graph.dry_forest.exits.find(e=>e.id==="east").to.set,undefined);
    assert.deepEqual(worldMap(next,"dry_forest",graph.dry_forest.worldSite),before);
  }
});

test("Test 4 suggests only outstanding levers, leaving Test 3 and the compass intact",()=>{
  const rooms=test4.buildWorld(null,{},new Map());
  const comparison=test3.buildWorld(null,{},new Map());
  const story=createStory({...test3.practiceStart,uw_plate:true,uw_cask:4});
  const hint=()=>test4.roundGoal(story,rooms.uw_1).local;
  assert.match(hint(),/Wheel.*Hook/);
  assert.doesNotMatch(hint(),/push/i);
  story.apply({uw_wheel:true});
  assert.match(hint(),/Hook/);
  assert.doesNotMatch(hint(),/Wheel|push/i);
  story.apply({uw_hook:true,uw_twin:true});
  assert.match(hint(),/stairs/);
  story.apply({uw_regulator:true});
  assert.match(test4.roundGoal(story,rooms.uw_2).local,/Regulator/);
  story.apply({uw_seal:true});
  assert.match(test3.roundGoal(story,comparison.uw_2).local,/Regulator/);
  for(const id of ["uw_1","uw_2","uw_3"]){
    const cue=(graph,profile)=>objectiveCue(graph,graph[id],story,profile.roundGoal(story,graph[id]));
    assert.deepEqual(cue(rooms,test4),cue(comparison,test3));
  }
  story.apply({co_manifest:true});
  assert.match(test4.roundGoal(story,rooms.uw_2).local,/Woods/);
});

test("Test 4 keeps recipe evidence independent of full, crafted and reloaded backpack stacks",()=>{
  const room=test4.buildWorld(null,{},new Map()).dry_forest;
  const state=createState(room,defs),inv=state.player.inventory;
  const story=createStory({co_recipe:true});
  const notes=()=>test4.roundGoal(story,room).protectedIngredients;
  assert.ok(addItem(inv,"hops",2).ok && addItem(inv,"water",2).ok);
  assert.equal(notes(),undefined);
  story.apply({round_water:true});
  assert.equal(notes(),"Spring water");
  story.apply({round_hops:true});
  const backpack=structuredClone(inv);
  assert.equal(notes(),"Wild hops · Spring water");
  assert.deepEqual(inv,backpack);
  assert.equal(test3.roundGoal(story,room).protectedIngredients,undefined);
  assert.ok(craft(inv,"hops","water").ok);
  assert.ok(craft(inv,"hops","water").ok);
  assert.ok(!craft(inv,"hops","water").ok);
  assert.deepEqual(["hops","water","fresh_foam_refill"].map(k=>countOf(inv,k)),[0,0,2]);
  for(let i=0;i<inv.backpack.length-1;i++) assert.ok(addItem(inv,"hops",10).ok);
  assert.ok(!addItem(inv,"water").ok);
  const raw=JSON.parse(JSON.stringify(makeSave(state,story)));
  const clean=sanitizeSave(raw,room,5);
  const restored=createState(room,defs);
  restoreState(restored,clean);
  story.load(clean.story);
  assert.deepEqual(restored.player.inventory,inv);
  assert.equal(notes(),"Wild hops · Spring water");
  story.apply({co_brew:true});
  assert.equal(notes(),undefined);
});

function meetingAtBend(room,flags={},raw){
  return test4Scene(room,{co_pint:true,co_wake:true,co_chicken:true,co_first:true,co_gravy:true,
    wild_crossed:true,wild_reveal:true,schnitzel_coin:12,...flags},raw,{x:17.1,y:12.15});
}

function test4Scene(room,flags,raw,position){
  const state=createState(room,defs);
  const story=createStory(flags);
  if(raw){
    const clean=sanitizeSave(raw,room,5);
    restoreState(state,clean);
    story.load(clean.story);
  }else Object.assign(state.player,position);
  const conversations={...room.conversations};
  const dialogue=createDialogue({story,conversations});
  const cues=[],poses=[],sounds=[];
  const company=createCompany({state,story,conversations,dialogue,director:test4.director,notify(){},
    stage:{cue:(...args)=>cues.push(args),pose:(...args)=>poses.push(args),sound:id=>sounds.push(id),end(){}}});
  function tick(){company.update(.016,false);dialogue.update(60);}
  tick();
  return {story,state,cues,poses,sounds,company,view:dialogue.view,next(){company.advance();tick();},
    save:()=>JSON.parse(JSON.stringify(makeSave(state,story)))};
}

test("Test 4 meeting resumes every beat, joins once on dismissal and hands back the road",()=>{
  const room=test4.buildWorld(null,{},new Map()).dry_arrival;
  const north=room.exits.find(e=>e.id==="north");
  const run=meetingAtBend(room);
  const text=[];
  for(let i=0;i<10;i++){
    const page=run.view();
    assert.equal(page.index,i);
    assert.equal(page.total,10);
    text.push(page.text);
    assert.equal(run.state.party.length,0);
    assert.ok(!passageOpen(north,run.story));
    const resume=meetingAtBend(room,{},run.save());
    assert.deepEqual(resume.view(),page);
    assert.deepEqual(resume.cues,[]);
    assert.deepEqual(resume.sounds,[]);
    assert.ok(resume.poses[0][2]>=2);
    resume.next();
    run.next();
    assert.deepEqual(resume.view(),run.view());
    assert.deepEqual(resume.sounds,run.sounds);
  }
  assert.match(text.join(" "),/leaf.*surname.*underwear.*pub.*Returning Hare went quiet.*lead seal.*tankard handle.*Dry Tap.*bridge.*I'll take you/);
  assert.equal(run.company.active,false);
  assert.deepEqual(run.state.party.map(c=>c.id),["melvin"]);
  assert.deepEqual(run.sounds,["join"]);
  assert.equal(run.story.get("schnitzel_coin"),12);
  assert.ok(run.story.matches({co_leaf:true,co_affliction:true,co_seal:true}));
  assert.ok(passageOpen(north,run.story));
  assert.match(test4.roundGoal(run.story,room).clues[0],/lead seal.*Returning Hare.*Dry Tap.*Bridge Road north/);
  const completed=meetingAtBend(room,{},run.save());
  assert.ok(!completed.company.active && !completed.view().open);
  assert.deepEqual(completed.sounds,[]);
  assert.deepEqual(completed.state.party.map(c=>c.id),["melvin"]);
});

test("Test 4 keeps old Meadow cursors on the original script through the seal",()=>{
  const room=test4.buildWorld(null,{},new Map()).dry_arrival;
  for(const [scene,line] of [["leaf",0],["leaf",5],["affliction",14],["seal",1]]){
    const flags={leaf_banter:2,co_leaf:scene!=="leaf",co_affliction:scene==="seal",["line_"+scene]:line};
    const run=meetingAtBend(room,flags);
    const [speaker,text]=test3.director.scripts[scene][line];
    assert.deepEqual([run.view().speaker,run.view().text],[speaker,text]);
    assert.deepEqual(run.cues,[]);
    assert.ok(run.poses[0][2]>=2);
    for(let n=0;run.company.active && n<60;n++) run.next();
    assert.ok(run.story.get("co_seal"));
    assert.equal(run.story.get("line_tc4_meeting"),false);
    assert.deepEqual(run.sounds,scene==="seal"?[]:["join"]);
    assert.deepEqual(run.state.party.map(c=>c.id),["melvin"]);
  }
});

test("Only Test 4 adds an optional tally beside the socket, without spending or revealing anything",()=>{
  const rooms=test4.buildWorld(null,{},new Map());
  const hall=rooms.uw_1;
  const story=createStory({co_affliction:true,co_friends:true,schnitzel_coin:12});
  const state=createState(hall,defs);
  installMechanisms(state,story);
  const dialogue=createDialogue({story,conversations:hall.conversations});
  const face=(x,y)=>{
    Object.assign(state.player,{x,y,facing:{x:0,y:-1}});
    return findInteractable(state)?.target.id;
  };
  assert.equal(face(45.5,47.8),"tc4_tally");
  assert.equal(face(48,50.1),"uw_complete");
  const flags=story.snapshot(),inventory=structuredClone(state.player.inventory);
  const lines=readTalk(dialogue,"tc4_tally");
  assert.match(lines,/Four.*unloading side/);
  assert.doesNotMatch(lines,/signature|signed|blot|handwriting|jug/i);
  assert.deepEqual(story.snapshot(),flags);
  assert.deepEqual(state.player.inventory,inventory);
  for(const base of [director,test3.director]){
    assert.equal(base.scripts.tc4_meeting,undefined);
    for(const key of ["walk","assist","manifest"]) assert.deepEqual(test4.director.scripts[key],base.scripts[key]);
    assert.equal(base.nextScene({room:rooms.dry_arrival,player:{x:18,y:12}},
      createStory({co_pint:true,co_wake:true,co_chicken:true,co_first:true,co_gravy:true})),"leaf");
  }
  for(const world of [test3.buildWorld(null,{},new Map()),buildLastRound()]){
    assert.ok(!world.uw_1.interactables.some(i=>i.id==="tc4_tally"));
    assert.ok(!world.uw_1.plan.fixtures.some(o=>o.kind==="tally"));
  }
});

function firstVisit(pub,flags={},save){
  return test4Scene(pub,{co_first:true,co_affliction:true,co_seal:true,co_assist:true,co_tap:true,...flags},
    save,{x:12,y:9.19});
}

test("Test 4 keeps four Publican poses and resumes each old and new beat before the cottage",()=>{
  const pub=test4.buildWorld(null,{},new Map()).dry_tap;
  const current=firstVisit(pub);
  const expected=[["Publican",/brewery shut/],["Jim",/brew beer in me pocket/],
    ["Jim",/Maybe the same recipe’ll get me home/],["Publican",/His family brewed it.*eastern cottage/]];
  for(let i=0;i<4;i++){
    const page=current.view();
    assert.equal(page.total,4);
    assert.equal(page.speaker,expected[i][0]);
    assert.match(page.text,expected[i][1]);
    assert.equal(current.story.get("line_tc4_publican"),i);
    const resumed=firstVisit(pub,{},current.save());
    assert.deepEqual(resumed.view(),page);
    const old=firstVisit(pub,{line_publican:i});
    for(const run of [resumed,old]){
      for(let j=i;j<4;j++){
        assert.ok(!run.story.get("co_publican"));
        assert.deepEqual(run.poses.at(-1).slice(0,2),["publican",j]);
        const line=run.view();
        if(run===old) assert.deepEqual([line.speaker,line.text],test3.director.scripts.publican[j]);
        else assert.match(line.text,expected[j][1]);
        run.next();
      }
      assert.ok(run.story.get("co_publican") && !run.story.get("round_tasting"));
      assert.equal(findInteractable(run.state)?.target.id,"round_guild");
      assert.equal(test4.roundGoal(run.story,pub).navigation.id,"co_friends");
      const again=firstVisit(pub,{},run.save());
      assert.ok(!again.company.active && !again.view().open);
    }
    current.next();
  }
});

test("Test 4 bar and porter offer tasting by choice without diverting the main objective",()=>{
  const {dry_tap:pub,dry_village:town}=test4.buildWorld(null,{},new Map());
  const {story,state,next}=firstVisit(pub);
  for(let i=0;i<4;i++) next();
  const target=findInteractable(state).target;
  assert.match(target.prompt,/Bottomless Cask/);
  const goal=()=>test4.roundGoal(story,town);
  const objective=goal().navigation;
  assert.deepEqual(objective,{room:"dry_village",id:"co_friends"});
  const porter=town.npcs.find(n=>n.id==="porter");
  assert.match(readTalk(createDialogue({story,conversations:town.conversations}),porter.dialogue),/Bottomless Cask/);
  assert.ok(!story.get("round_tasting"));
  const talk=createDialogue({story,conversations:pub.conversations});
  assert.match(readTalk(talk,target.dialogue,1),/keep it on ice/);
  assert.ok(!story.get("round_tasting"));
  assert.deepEqual(goal().navigation,objective);
  assert.match(readTalk(talk,target.dialogue,0),/west cask/);
  assert.ok(story.get("round_tasting") && !story.get("round_cask_member"));
  assert.deepEqual(goal().navigation,objective);
  assert.match(goal().text,/Mr. Farty Pants/);
  for(const [base,world] of [[director,buildLastRound()],[test3.director,test3.buildWorld(null,{},new Map())]]){
    assert.equal(base.scripts.tc4_publican,undefined);
    assert.equal(base.nextScene(state,createStory()),"publican");
    assert.match(base.scripts.publican[3][1],/Bottomless Cask/);
    const original=world.dry_tap.interactables.find(t=>t.id==="round_guild");
    assert.deepEqual([original.y,original.d],[7.25,1]);
    assert.deepEqual(world.dry_tap.conversations.round_guild,pub.conversations.round_guild);
  }
});
