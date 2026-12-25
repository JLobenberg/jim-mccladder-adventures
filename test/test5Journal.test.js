import test from "node:test";
import assert from "node:assert/strict";
import {createStory} from "../src/story/story.js";
import {questSelection} from "../src/story/questSelection.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {buildWorld, roundGoal, context, journalStep, objectiveUpdates, createNotes, createPerformance} from "../src/data/test5/index.js";
import {chapters} from "../src/data/test5/chapters.js";
import {sanitizeSave} from "../src/save/save.js";
import {sceneBook} from "../src/data/test5/scenes.js";

const world=buildWorld({story:{flags:{co_friends:true,tc3_bitter_accepted:true}}});
function entry(flags, id="dry_village", sideId) {
  const story=createStory(flags), room=world[id];
  const goal=questSelection(roundGoal(story,room),story);
  const before=structuredClone(goal);
  const side=sideId && goal.sides.find(s=>s.id===sideId);
  if (sideId) assert.ok(side);
  const prose=context(goal,{room,player:{x:39}},story,side);
  assert.ok(prose?.length>25);
  assert.deepEqual(story.snapshot(),flags);
  assert.deepEqual(goal,before);
  return {goal,prose};
}

test("Test 5 journal keeps all 13 objectives independent of the pin and the register off stage",()=>{
  const flags={};
  for (const step of ["co_first","co_seal","co_assist","co_publican","co_friends","co_recipe","co_route",
    "round_hops","round_water","co_manifest","co_brew","round_offering","co_supper"]) {
    const {goal,prose}=entry(flags);
    assert.equal(goal.roundStep,step);
    assert.equal(entry({...flags,tracked_side:3,round_tasting:true}).prose,prose);
    flags[step]=true;
  }
  const end=entry({...flags,t5_register_seen:true});
  assert.equal(end.goal.roundStep,"complete");
  assert.doesNotMatch(end.prose,/register|inspector|address/i);
  assert.match(entry({ ...chapters.woods.save.story.flags,round_water:true }).prose,/Custodian/);
  assert.match(entry({ ...chapters.woods.save.story.flags,round_hops:true }).prose,/ordinary water/);
  assert.match(entry({ ...chapters.woods.save.story.flags,co_recipe:false }).prose,/hens/);
  const leaves=new Set();
  for (let i=0;i<6;i++) leaves.add(entry({...chapters.woods.save.story.flags,co_route:false,t5_leaf:i}).prose);
  assert.equal(leaves.size,6);
  const f={...chapters.receiving.save.story.flags};
  for(const key of ["uw_twin","t5_joint","uw_pressure","uw_regulator","uw_oath","uw_seal","uw_complete","t5_examined"]){
    const old=entry(f,"uw_1").prose;
    f[key]=true;
    assert.notEqual(entry(f,"uw_1").prose,old);
  }
});

test("Test 5 prologue respects seal order and never inserts the solution",()=>{
  const f={wl_seen_hub:true,wl_seen_west:true,wl_seen_east:true};
  const read=()=>entry(f,"wild_halls");
  assert.match(read().prose,/Stone Vault/);
  f.wl_stone=true;
  assert.match(read().prose,/Flame Gallery/);
  assert.doesNotMatch(read().goal.text,/Stone/);
  assert.doesNotMatch(entry(f,"wild_depths").prose,/vessel|stone|flame/i);
  f.wl_song=true;
  assert.match(entry(f,"wild_depths").prose,/Sentinel/);
  f.wl_echo=true;
  assert.match(entry(f,"wild_depths").prose,/safe/);
  f.wl_flame=true;
  assert.match(read().prose,/All three/);
  f.wl_bound=true;
  assert.match(read().prose,/Guardian/);
  f.wild_guard=true;
  assert.match(read().prose,/fallen/);
});

test("Test 5 leads, defer, acceptance, tasting verdicts and the unsent letter stay distinct",()=>{
  const f={...chapters.letter.save.story.flags};
  const read=id=>entry(f,"dry_tap",id);
  assert.equal(read("taste").goal.questPicker.choices.length,0);
  Object.assign(f,{t5_declined:true,tc3_bitter_met:true});
  assert.match(read("cask").prose,/reconsiders/);
  assert.match(read("taste").prose,/potato/);
  Object.assign(f,{round_missing:true,round_tasting:true,tc3_bitter_accepted:true,tc4_rts_started:true});
  assert.deepEqual(read("linen").goal.questPicker.choices.map(q=>q.trackingId),[2,4,3,1]);
  for(const [id,keys] of Object.entries({
    taste:["tc3_bitter_clue","tc3_bitter_calibrated","tc3_bitter_fight","tc3_bitter_book","tc3_bitter_paid"],
    linen:["round_linen","round_mended"],
    cask:["round_exposed","round_cask_member"],
    return_to_sender:["tc4_rts_requested","tc4_rts_outgoing","tc4_rts_sorted","tc4_rts_letter_ready","tc4_rts_complete"]
  })) for(const key of keys) {
    const old=read(id).prose;
    f[key]=true;
    assert.notEqual(read(id).prose,old);
  }
  const endings=[1,2,3].map(i=>{f.tc3_bitter_verdict=i;return read("taste").prose;});
  assert.equal(new Set(endings).size,3);
  assert.equal(read("return_to_sender").goal.questPicker.choices.length,0);
  assert.match(read("return_to_sender").prose,/waiting/);
});

test("Field Notes use source text, persist once and never archive switches or automatic scenes",()=>{
  const story=createStory();
  const notes=createNotes(world,story,{});
  for(const id of ["wl_book","wl_shelf","wl_survey","wl_boots","wild_inscription","register","desk"]) notes.finish(id);
  assert.deepEqual(notes.pages(),[]);
  notes.finish("wl_watch");
  assert.equal(notes.pages()[0].text,world.wild_halls.conversations.wl_watch.variants[0].lines.map(l=>l.text).join("\n"));
  assert.equal(story.get("t5_notes_pending"),true);
  story.apply({t5_notes_pending:false});
  notes.finish("wl_watch");
  notes.finish("uw_diagram");
  notes.finish("notice");
  story.apply({t5_suspended:true});
  notes.finish("notice");
  notes.finish("inward");notes.finish("read_inward");
  notes.finish("paired");
  assert.equal(notes.pages().length,7);
  assert.equal(notes.pages().find(n=>n.id==="inward").text,sceneBook(story).inward.rows[0][1]);
  assert.equal(notes.pages().find(n=>n.id==="uw_diagram").text,notes.devices.get("uw_diagram"));
  assert.equal(story.get("t5_notes_pending"),false);
  const loaded=sanitizeSave({...chapters.woods.save,story:story.toJSON()},world.dry_forest,5);
  const resume=createStory(loaded.story.flags);
  const restored=createNotes(world,resume,{loaded});
  assert.deepEqual(restored.pages(),notes.pages());
  restored.finish("wl_tablet");
  assert.equal(resume.get("t5_notes_pending"),false);
});

test("Only proof of a completed reading backfills, chapter seeds and incidental visits do not",()=>{
  const flags={wild_crossed:true,wl_tablet:true,t5_leaf:2,tc4_rts_letter_ready:true};
  for(const chapter of [true,false]){
    const s=createStory(flags);
    s.visit("wl_watch");
    const notes=createNotes(world,s,{chapter,loaded:true});
    assert.deepEqual(notes.pages().map(n=>n.id),chapter?[]:["wl_tablet","inward","outward"]);
    notes.finish("circular");
    assert.ok(!s.get("t5_notes_pending"));
    assert.ok(notes.pages().some(n=>n.id==="circular"));
  }
});

test("Scene documents archive only after full dialogue and share the story checkpoint",()=>{
  const story=createStory({co_recipe:true,t5_search:true});
  const notes=createNotes(world,story);
  const conversations={}, dialogue=createDialogue({story,conversations});
  const state={room:{id:"dry_office",test5:true,interactables:[]},player:{x:12,y:8},enemies:[],projectiles:[],hazards:[]};
  let save;
  const c=createPerformance({state,story,dialogue,notes,pilot:true,conversations,
    stage:{pose(){},end(){},cue(){}},commit:()=>{save=story.toJSON();return true;}});
  assert.ok(c.begin("inward"));
  dialogue.update(50);
  c.advance();
  assert.equal(notes.pages().length,0);
  assert.ok(c.cancel());
  assert.equal(notes.pages().length,0);
  assert.ok(c.begin("inward"));
  for(let i=0;i<12 && c.scene==="inward";i++){dialogue.update(50);c.advance();}
  assert.equal(c.scene,"desk_menu");
  assert.equal(save.flags.t5_leaf,1);
  assert.equal(save.flags.t5_note_inward,true);
  const restored=createStory(save.flags);
  assert.equal(createNotes(world,restored,{loaded:true}).pages().length,1);
  assert.ok(c.cancel());
  assert.ok(c.begin("read_inward"));
  for(let i=0;i<12 && c.scene==="read_inward";i++){dialogue.update(50);c.advance();}
  assert.equal(notes.pages().length,1);
  assert.equal(c.scene,"review_leaves");
});

import {createJournal} from "../src/ui/journal.js";

test("pad scrolls quest prose and completed entries, then reads the selected note independently", t=>{
  const article={scrollTop:0,clientHeight:180}, footer={}, paragraph={};
  const element=()=>({
    classList:{add(){},remove(){},toggle(){}},children:[],
    append(...nodes){this.children.push(...nodes)},
    querySelector(selector){
      if(selector==="footer")return footer;
      if(selector==="article p")return paragraph;
      if(selector==="article" && this.innerHTML?.includes("<article>"))return article;
      return null;
    }
  });
  globalThis.document={createElement:element};
  t.after(()=>delete globalThis.document);
  const stage=element(), story=createStory({wild_crossed:true});
  const notes={pages:()=>["one","two"].map(text=>({title:text,text}))};
  const journal=createJournal(stage,[],story,undefined,()=>({company:true,title:"Road"}),
    null,()=>"pad",null,null,null,{notes});
  journal.toggle();
  const area=stage.children[1].children.at(-2);
  Object.assign(area,{clientHeight:240,scrollHeight:900});
  journal.scrollStick(1,40/432);
  assert.equal(area.scrollTop,40);
  journal.input("KeyQ");
  assert.match(area.innerHTML,/Escape the Labyrinth/);
  assert.equal(area.scrollTop,0);
  journal.scrollStick(1,40/432);
  assert.equal(area.scrollTop,40);
  journal.input("ArrowRight");
  journal.input("ArrowDown");
  assert.equal(paragraph.textContent,"two");
  journal.input("Enter");
  journal.scrollStick(1,30/324);
  assert.equal(article.scrollTop,30);
  assert.equal(paragraph.textContent,"two");
  journal.input("Escape");
  assert.ok(journal.open);
  journal.input("ArrowUp");
  assert.equal(paragraph.textContent,"one");
  journal.input("Escape");
  assert.equal(journal.open,false);
});

test("chapter headings, objectives and evidence follow the story even without a pin",()=>{
  const f={tracked_side:-1};
  for(const step of ["co_first","co_seal","co_assist","co_publican","co_friends","co_recipe","co_route",
    "round_hops","round_water","co_manifest","co_brew","round_offering","co_supper"]){
    const {goal}=entry(f);
    const details=journalStep(goal,createStory(f));
    assert.ok(details.heading && details.objective);
    assert.doesNotMatch(details.objective,/Recreate the Returning Hare/);
    f[step]=true;
  }
  const flags={...f,round_tasting:true,round_barrel:true,tc4_rts_started:true,tc4_rts_sorted:true};
  const {goal}=entry(flags);
  for(const q of goal.sides){
    const {objective,evidence}=journalStep(goal,createStory(flags),q);
    assert.ok(objective);
    if(q.id==="cask"){
      assert.match(objective,/porter/);
      assert.match(evidence,/rainwater/);
      assert.doesNotMatch(evidence,/chalk/);
    }
    if(q.id==="return_to_sender")assert.match(objective,/collection shelf/);
  }
});

test("Objective notices wait for gameplay, combine changes and ignore pins, hints and reloads",()=>{
  const story=createStory({...chapters.woods.save.story.flags,round_tasting:true});
  const read=()=>questSelection(roundGoal(story,world.dry_forest),story);
  const tick=objectiveUpdates(story,read,world.dry_forest);
  assert.equal(tick(false,0),null);
  story.apply({tracked_side:3,uw_hook:true,t5_leaf:2});
  assert.equal(tick(false,10),null);
  story.apply({round_barrel:true});
  assert.equal(tick(true,20),null);
  assert.equal(tick(false,8000).label,"Side Objective Updated");
  assert.match(tick(false,10999).text,/porter/);
  assert.equal(tick(false,11000).compact,true);
  assert.equal(tick(true,11001),null);
  assert.equal(tick(false,19000).compact,true);
  assert.equal(tick(false,20500),null);
  story.apply({round_missing:true});
  assert.equal(tick(false,21000).label,"New Side Quest");
  story.apply({round_hops:true,round_water:true,round_porter:true});
  const main=tick(false,22000);
  assert.equal(main.label,"Main Objective Updated");
  assert.equal(main.id,undefined);
  assert.equal(main.text,journalStep(read(),story,null,world.dry_forest).objective);
  assert.equal(tick(false,26500),null);
  assert.equal(objectiveUpdates(story,read,world.dry_forest)(false,0),null);
});

test("the freight case unfolds in order and reviews preserve the original evidence",()=>{
  const base={...chapters.woods.save.story.flags,co_route:false,t5_search:true};
  const read=n=>entry({...base,t5_leaf:n}).prose;
  assert.doesNotMatch(read(0),/receiver|supper|inspection/i);
  assert.match(read(1),/signature/);
  assert.match(read(2),/receipt and supper today/);
  assert.match(read(4),/permanently inoperable/);
  assert.match(read(5),/before tomorrow’s inspection/);
  const book=sceneBook(createStory(base));
  for(const id of ["inward","outward","warrant","finding","appointment"]){
    assert.deepEqual(book[id].rows,book["read_"+id].rows);
  }
  assert.match(book.route.rows.find(([name])=>name==="Jim")[1],/lift.*jug.*brew.*deliver.*feed/);
});
