import { newAdventureSave } from "../src/save/newAdventure.js";
import { adventureSlot } from "../src/save/slots.js";
import { storyRooms } from "../src/data/storyRooms.js";
import { nextScene, sceneBook } from "../src/data/test5/scenes.js";
import { createSaveStore } from "../src/save/save.js";
import test from "node:test";
import assert from "node:assert/strict";
import { context, createNotes, buildTrial, buildWorld, needsC01, roundGoal } from "../src/data/test5/index.js";
import { campaignById } from "../src/data/campaigns.js";
import { createState, createLoadout, step, findInteractable, respawn, restoreState } from "../src/sim/index.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { createStory } from "../src/story/story.js";
import { createFirstFight } from "../src/story/firstFight.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { makeSave, makeTransitionSave, sanitizeSave } from "../src/save/save.js";
import { walkable } from "./walkable.js";
import { wickRoute } from "./wickRoute.js";

const campaign=campaignById("test5");
const world=buildTrial();
const room=roomForCombatProfile(world.wild_wicks);
function game(flags={}) {
  const s=createState(room), story=createStory({...campaign.initial,...flags});
  s.player.loadout=createLoadout(2);
  installMechanisms(s,story);
  const use=id=>useDevice(s,story,s.interactables.find(i=>i.id===id));
  const sync=()=>{
    tickMechanisms(s,story);
    for(const g of s.gates)g.open=!!story.get(g.openWhen);
  };
  sync();
  return {s,story,use,sync};
}

test("walk through Ash and Echo with lesson gates, both shortcuts and the two bosses",()=>{
  const {s,story,use,sync}=game({co_pint:true,co_wake:true,t5_lessons:true,t5_c01_first_pending:true});
  const guide=createFirstFight(s,story,true);
  s.lessonTarget="wl_first";
  let arrival;
  for(const input of wickRoute(s,story,guide)){
    if(input.shot)continue;
    if(input.interact){
      const t=findInteractable(s)?.target;
      assert.equal(t?.id,input.interact);
      if(t.device.to){
        const next=createStory(story.snapshot());
        next.apply(t.device.to.set);
        arrival=makeTransitionSave(s,next,t.device.to);
      }
      else use(t.id);
    }
    sync();
    if(guide.paused())guide.resume();
    step(s,guide.prepare({moveX:0,moveY:0,...input}),1/60);
    const e=s.enemies[0];
    if(!story.get("t5_c01_first_spoken") && e.engaged && e.mode==="chase" && !e.disabled){
      assert.ok(story.get("wild_broken"));
      story.apply({t5_c01_first_spoken:true,t5_c01_first_pending:false});
    }
    guide.events(s.events.splice(0));
    evaluateTriggers(room.triggers,s.enemies,story);
    assert.ok(!s.player.defeated,"Down at "+[s.player.x,s.player.y]);
    assert.ok(s.tick<10000);
  }
  assert.equal(arrival.room,"dry_arrival");
  assert.equal(story.get("t5_moves"),5);
  assert.ok(arrival.story.flags.wild_crossed && arrival.story.flags.wild_restored);
});

test("legacy Test 5 keeps a separate start and preserves old positions, puzzles and other campaigns",()=>{
  assert.equal(room.id,"wild_wicks");
  assert.ok(needsC01("test5",room,createStory()));
  const adventure=buildWorld();
  assert.ok(!adventure[room.id]);
  for(const key of ["test2","test3","test4","labyrinth"])
    assert.equal(campaignById(key).start,"wild_halls");
  for(const id of ["wild_halls","wild_depths"]){
    assert.deepEqual(world[id],adventure[id]);
    const old=createState(adventure[id]);
    const raw=makeSave(old,createStory({wl_revision:2,wl_song_step:2,wl_stone:true,co_pint:true}));
    const save=sanitizeSave(raw,world[raw.room],5);
    assert.equal(raw.room,id);
    assert.equal(save.story.flags.wl_song_step,2);
    assert.deepEqual([save.player.x,save.player.y],[raw.player.x,raw.player.y]);
    assert.equal(sanitizeSave(raw,room,5),null);
  }
});

test("all three pry openings pass independently before combat is taught",()=>{
  for(const id of ["wl_cask1","wild_broken","wl_cask2"]){
    const {s,story,use,sync}=game({co_wake:true,t5_lessons:true});
    const guide=createFirstFight(s,story,true);
    guide.prepare({});
    assert.ok(s.enemies[0].disabled && !walkable(s)(38,67));
    assert.ok(!guide.allowed("attack"));
    use(id);sync();guide.prepare({});
    const path=walkable(s);
    assert.ok(path(38,67) && !path(35,60),id);
    assert.ok(!s.enemies[0].disabled && !guide.allowed("attack") && !guide.paused());
  }
});

test("all reachable patterns solve or rewind, including after a reload",()=>{
  for(const [i,w] of room.plan.wicks.entries()){
    const keys=Object.keys(w.initial);
    const queue=[w.initial], visited=new Set(), solved=new Set();
    // Every non-final transition is its own inverse. Explore every connected
    // state and check the live controls, not just the intended answer.
    for(const flags of queue){
      const signature=keys.map(k=>+flags[k]).join("");
      if(visited.has(signature))continue;
      visited.add(signature);
      for(const id of keys){
        const {story,use}=game({wl_wicks:true,...w.when,...flags});
        use(id);
        const next=Object.fromEntries(keys.map(k=>[k,story.get(k)]));
        if(story.get(w.done)){
          assert.ok(keys.every(story.get));
          solved.add(signature);
          use(id);
          assert.ok(keys.every(story.get));
        }else{
          queue.push(next);
          use(id);
          assert.ok(story.matches(flags));
          use("reset_"+w.done);
          assert.ok(story.matches(w.initial));
        }
      }
    }
    assert.ok(solved.size>0,w.title);
    const {s,story,use}=game(w.when);
    use(keys[0]);
    const saved=sanitizeSave(makeSave(s,story),room,5);
    const loaded=game(saved.story.flags);
    restoreState(loaded.s,saved);
    for(const k of keys)assert.equal(loaded.story.get(k),story.get(k));
    if(i)assert.ok(!loaded.story.get(w.done));
  }
});

test("both wing orders, hidden rooms, latching gates and death checkpoints",()=>{
  for(const order of [["stone","flame"],["flame","stone"]]){
    const {s,story,use,sync}=game({co_wake:true,wl_seen_hub:true,wick_pair:true,wick_watch:true,wild_broken:true});
    let path=walkable(s);
    for(const [x,y] of [[9,37],[70,41],[35,46],[62,55],[16,60]])assert.ok(path(x,y));
    for(const [x,y] of [[17,68.5],[56,69.5],[13,22],[67,22],[40,23],[40,11]])assert.ok(!path(x,y));
    use("wl_crack");use("wl_book");sync();
    path=walkable(s);
    assert.ok(path(17,68.5)&&path(56,69.5));
    for(const key of order){
      use("wick_1_0");assert.equal(story.get("wick_1_0"),false);
      const west=key==="stone";
      for(const k of west?["wick_2_0","wick_2_2"]:["wick_3_3","wick_3_1"])use(k);
      sync();
      assert.ok(walkable(s)(west?13:67,22));
      use("wl_"+key);sync();
      assert.ok(story.get("wl_"+key));
      assert.ok(walkable(s)(west?25.5:54.5,31));
      respawn(s);sync();
      assert.deepEqual([s.player.x,s.player.y],[44,49]);
      assert.ok(!walkable(s)(40,24));
    }
    assert.doesNotMatch(roundGoal(story,room).text,/Depths/);
    for(const k of [0,1,4])use("wick_1_"+k);
    sync();path=walkable(s);
    assert.ok(path(40,24)&&!path(40,11));
    use("wl_bound");assert.ok(!story.get("wl_bound"));
    s.enemies.find(e=>e.id==="wl_custodian").hp=0;sync();
    use("wl_bound");sync();respawn(s);sync();
    assert.deepEqual([s.player.x,s.player.y],[40,38]);
    assert.equal(s.enemies.find(e=>e.id==="wl_custodian").hp,0);
    assert.ok(walkable(s)(40,11));
  }
});

test("named Adventure and Test 5 retain separate rooms through durable saves and Valley arrivals",()=>{
  const data=new Map();
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const named=()=>adventureSlot(1,storage,true);
  const fresh=newAdventureSave({});
  assert.equal(fresh.room,"wild_halls");
  assert.ok(named().create("Maeve",fresh));
  const trial=()=>createSaveStore({storage,campaign:"test5",remember:false});
  const {s,story}=game({co_pint:true,co_wake:true,wl_revision:2,wl_stone:true});
  const raw=makeSave(s,story);
  for(const id of ["wild_halls","wild_depths","dry_arrival","wild_wicks"]){
    const previous={...raw,room:id,player:{...world[id].playerStart,hp:3}};
    assert.ok(trial().write(previous));
    const current=trial().read();
    const registry=buildTrial(current);
    assert.equal(current.room,id);
    const restored=sanitizeSave(current,registry[current.room],5);
    assert.equal(restored.player.hp,3);
    assert.ok(restored.story.flags.wl_stone);
    const slot=named(),saved=slot.read();
    const namedRooms=storyRooms(slot.route,saved);
    assert.equal(saved.playerName,"Maeve");
    assert.equal(saved.room,"wild_halls");
    assert.ok(sanitizeSave(saved,namedRooms[saved.room],5));
    assert.ok(!namedRooms.wild_wicks);
  }
  const meadow={room:world.dry_arrival,player:{x:16,y:15},projectiles:[],hazards:[],enemies:[]};
  story.apply({wild_crossed:true,wild_reveal:true});
  assert.equal(nextScene(meadow,story),"chicken");
  story.apply({co_chicken:true,co_first:true});
  assert.equal(nextScene(meadow,story),"gravy");
  story.apply(sceneBook(story).gravy.set);
  Object.assign(meadow.player,{x:18,y:12});
  assert.equal(nextScene(meadow,story),"meeting");
  story.apply(sceneBook(story).meeting.set);
  assert.ok(story.matches({co_leaf:true,co_affliction:true,co_seal:true}));
});

test("witness evidence is optional, survives reload and leaves the brewer’s name to Melvin",()=>{
  const {s,story}=game({wl_bowl:true,co_wake:true});
  const notes=createNotes(world,story,{loaded:true});
  const prose=()=>context({number:0},s,story);
  assert.equal(notes.pages().length,0); // an old inspection is not a new discovery
  for(const id of ["wick_lesson","wick_row","wick_ring","wl_bowl","wick_cross"]){
    const variant=room.conversations[id].variants[0];
    story.apply(variant.set);
    notes.finish(id);
    notes.finish(id);
    if(id==="wick_lesson")assert.match(prose(),/witnesses/);
    if(id==="wick_ring")assert.match(prose(),/bowl/);
    if(id==="wl_bowl")assert.match(prose(),/tankard/);
  }
  const save=sanitizeSave(makeSave(s,story),room,5);
  const restored=createStory();
  restored.load(save.story);
  const pages=createNotes(buildTrial(save),restored,{loaded:true}).pages();
  assert.equal(pages.length,5);
  const text=id=>pages.find(p=>p.id===id).text;
  assert.match(text("wick_row"),/both ends/);
  assert.match(text("wick_ring"),/back door/);
  assert.match(text("wick_cross"),/third seal/);
  assert.doesNotMatch(pages.map(p=>p.text).join(" "),/Returning Hare|Coddington|Blackmalt/);
  story.apply({wild_guard:true});
  assert.match(prose(),/Ireland/);
  assert.doesNotMatch(context({number:0},{room:world.wild_halls,player:s.player},story),/lead seal/);
});
