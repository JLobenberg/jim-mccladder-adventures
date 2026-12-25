// Focused tests against the private Test 4 registry. The flags in
// this unit fixture are synthetic, NOT a canonical Test4 playthrough/save.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildWorld} from "../src/data/test4.js";
import {buildLastRound} from "../src/data/lastRound.js";
import {createStory} from "../src/story/story.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {createState,indexDefs,restoreState} from "../src/sim/index.js";
import {findInteractable} from "../src/sim/interact.js";
import {addItem} from "../src/sim/inventory.js";
import {makeSave,makeTransitionSave,sanitizeSave,createSaveStore,saveKey,LAST_CAMPAIGN_KEY} from "../src/save/save.js";
import {createSession} from "../src/save/session.js";
import {walkable} from "./walkable.js";
import {installReturnToSender,syncReturnToSenderStations,returnToSenderQuest,returnToSenderReceipt,returnToSenderLetterVisible,
  mergeReturnToSenderGoal,wrapReturnToSenderDialogue,LETTER_TEXT,RTS_ID} from "../src/data/returnToSender.js";
const P="tc4_rts_";
const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
const clone=s=>JSON.parse(JSON.stringify(s));
function fixture(seed={},options={}){
  const rooms=buildWorld({story:{flags:seed}}, {}, new Map()),story=createStory(seed);
  const map=new Map([[saveKey("test3"),"prior"],[saveKey("adventure"),"prior adventure"],[saveKey("test4"),"full slot"],[LAST_CAMPAIGN_KEY,"adventure"]]);
  const oldMap=new Map(map);
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const session=createSession("test4.chapter.rts.unit","rts-unit",storage);
  let completedCommits=0,failures=0,state,dialogue;
  const enter=(room,save=null)=>{
    state=createState(rooms[room],defs);
    if(save){const clean=sanitizeSave(save,state.room,5);assert.ok(clean);story.load(clean.story);restoreState(state,clean)}
    dialogue=wrapReturnToSenderDialogue(createDialogue({conversations:state.room.conversations,story}),story,{
      commit:()=>{completedCommits++;if(options.failCommit)return false;return session.write(makeSave(state,story),null)},
      onFailure:()=>failures++
    });
    syncReturnToSenderStations(state,story);
  };
  enter("dry_tap");
  return {story,rooms,map,oldMap,storage,session,enter,get state(){return state},get dialogue(){return dialogue},
    get completedCommits(){return completedCommits},get failures(){return failures},
    reload(){enter(state.room.id,clone(makeSave(state,story)))},
    travel(room){enter(room,clone(makeTransitionSave(state,story,{room,...rooms[room].playerStart})))},
    open(id){syncReturnToSenderStations(state,story);const target=state.interactables.find(i=>i.id===P+id);assert.ok(target,id);assert.ok(dialogue.open(target.dialogue,target.name))},
    menu(){for(let i=0;i<200&&dialogue.isOpen;i++){dialogue.update(100);if(dialogue.choosing)return dialogue.view().choices;dialogue.advance()}assert.fail("expected menu")},
    choose(text){const m=this.menu();const i=m.options.indexOf(text);assert.ok(i>=0,text);dialogue.chooseIndex(i)},
    finish(){for(let i=0;i<200&&dialogue.isOpen;i++){dialogue.update(100);assert.equal(dialogue.choosing,false,"unexpected choice");dialogue.advance()}assert.equal(dialogue.isOpen,false)}
  }
}
function start(f){
  f.open("hare_mark");f.choose("Look for the other book");f.finish();assert.equal(f.story.get(P+"started"),true);
  f.travel("dry_office");f.open("mayor");f.finish();assert.equal(f.story.get(P+"requested"),true);
}
function solve(f){
  f.open("records");f.choose("Compare the dockets");f.choose("185 · Hare → unreadable");
  f.choose("185 · Dry Tap collection");f.finish();assert.equal(f.story.get(P+"sorted"),true);
}
test("installer is Test4-sealed; no premature offer or shared world mutation",()=>{
  for(const campaign of ["test3","adventure","test2","smash"]){
    const rooms=buildLastRound(),before=clone(rooms);
    assert.equal(installReturnToSender(rooms,campaign),rooms);
    assert.deepEqual(clone(rooms),before);
  }
  const f=fixture();
  assert.equal(f.state.interactables.some(i=>i.id.startsWith(P)),false);
  assert.equal(returnToSenderQuest(f.story),null);
  f.story.apply({co_supper:true});syncReturnToSenderStations(f.state,f.story);
  assert.equal(f.state.interactables.filter(i=>i.id.startsWith(P)).length,1);
  assert.equal(returnToSenderQuest(f.story),null);
  f.open("hare_mark");f.choose("Leave it for now");assert.equal(returnToSenderQuest(f.story),null);
  f.open("hare_mark");f.dialogue.close();assert.equal(returnToSenderQuest(f.story),null);
  start(f);
});
test("the Thursday aside plays once per run without advancing the deduction",()=>{
  const aside="Look at the other freight order";
  const f=fixture({co_supper:true});
  start(f);
  f.open("records");
  const before=f.menu().options;
  assert.ok(before.includes(aside));
  f.choose(aside);
  for(const expected of [/Granny’s handwriting|Granny's handwriting/, /A wedding/, /^Thursday[.]$/]){
    f.dialogue.update(100);
    assert.match(f.dialogue.view().text,expected);
    f.dialogue.advance();
  }
  const remaining=before.filter(option=>option!==aside);
  assert.deepEqual(f.menu().options,remaining);
  f.choose("Reread all three dockets");
  assert.deepEqual(f.menu().options,remaining);
  f.choose("Not yet");
  f.reload();
  f.open("records");
  assert.deepEqual(f.menu().options,remaining);
  assert.equal(f.story.get(P+"outgoing"),false);
  f.choose("Not yet");
  solve(f);
  const fresh=fixture({co_supper:true});
  start(fresh);
  fresh.open("records");
  assert.ok(fresh.menu().options.includes(aside));
});
test("same desk, both wrong stages, reread, cancel and reload preserve deduction",()=>{
  const f=fixture({co_supper:true});start(f);
  f.open("records");f.choose("Look at the other freight order");f.choose("Compare the dockets");
  f.choose("184 · Camp → Hare");
  assert.equal(f.story.get(P+"outgoing"),false);f.choose("Reread all three dockets");
  f.choose("186 · Dry Tap → Hare");assert.equal(f.story.get(P+"outgoing"),false);
  f.choose("185 · Hare → unreadable");assert.equal(f.story.get(P+"outgoing"),true);
  f.choose("184 · Brewery yard");assert.equal(f.story.get(P+"sorted"),false);
  f.choose("Reread all dockets and counterfoils");f.choose("186 · Logging camp shed");
  f.choose("Not yet");assert.equal(f.story.get(P+"sorted"),false);
  f.reload();f.open("records");assert.match(f.menu().options.join(","),/185 · Dry Tap collection/);
  f.choose("Hint");f.choose("185 · Dry Tap collection");f.finish();
  assert.equal(f.story.get(P+"sorted"),true);assert.match(returnToSenderQuest(f.story).text,/evening collection/i);
  f.reload();f.open("records");f.finish();
});
test("full bag, no optional dependencies, independent navigation, explicit defer/reload and single atomic receipt",()=>{
  const f=fixture({co_supper:true,schnitzel_coin:37});start(f);solve(f);
  for(const k of ["round_missing","round_tasting","cart_note","tc3_bitter_accepted"])assert.equal(f.story.get(k),false);
  f.travel("dry_tap");const inv=f.state.player.inventory;
  assert.ok(addItem(inv,"hops",100).ok);
  const bag=clone(inv);
  const base={navigation:{id:"some-other-quest",room:"dry_forest"},sides:[{id:"optional",text:"Unchanged"}]};
  assert.deepEqual(mergeReturnToSenderGoal(base,f.story,"optional").navigation,base.navigation);
  assert.equal(mergeReturnToSenderGoal(base,f.story,RTS_ID).navigation.room,"dry_tap");
  f.open("shelf");let choices=f.menu();assert.equal(choices.options[0],"Not yet");
  assert.ok(f.dialogue.isReturnToSenderSendChoice());
  assert.equal(returnToSenderLetterVisible(f.story),false);
  f.dialogue.close();assert.equal(f.story.get(P+"complete"),false);
  f.reload();f.open("shelf");choices=f.menu();assert.equal(choices.selected,0);
  // Ordinary advance at safe default cannot submit.
  f.dialogue.advance();assert.equal(f.story.get(P+"complete"),false);
  assert.equal(f.completedCommits,0);
  f.reload();f.open("shelf");f.choose("Not yet");assert.equal(returnToSenderReceipt(f.story),null);
  f.reload();f.open("shelf");f.choose("Leave my letter with Melvin");
  assert.equal(f.completedCommits,1);
  const immediately=f.session.read().save;
  assert.equal(immediately.story.flags[P+"complete"],true);
  // Completion was persisted BEFORE the closing pages; close/refresh now.
  f.dialogue.close();f.enter("dry_tap",immediately);
  assert.equal(returnToSenderLetterVisible(f.story),true);
  assert.match(returnToSenderReceipt(f.story),/Awaiting collection/);
  assert.equal(returnToSenderQuest(f.story).done,true);
  assert.deepEqual(mergeReturnToSenderGoal(base,f.story,RTS_ID).navigation,base.navigation);
  assert.deepEqual(f.state.player.inventory,bag);
  assert.equal(f.story.get("schnitzel_coin"),37);
  f.open("shelf");f.finish();f.reload();f.open("shelf");f.finish();
  assert.equal(f.completedCommits,1);
  for(const [k,v] of f.oldMap)assert.equal(f.map.get(k),v);
});
test("failed commit never plays success and leaves deliberate resend available",()=>{
  const f=fixture({co_supper:true,[P+"started"]:true,[P+"sorted"]:true},{failCommit:true});
  f.open("shelf");f.choose("Leave my letter with Melvin");
  assert.equal(f.failures,1);assert.equal(f.dialogue.isOpen,false);
  assert.equal(returnToSenderReceipt(f.story),null);assert.equal(f.story.get(P+"complete"),false);
  assert.equal(f.story.get(P+"letter_ready"),true);f.reload();f.open("shelf");
  assert.ok(f.menu().options.includes("Leave my letter with Melvin"));
});
test("each new station can be approached and selected using real Test4 room collision/interaction geometry",()=>{
  const f=fixture({co_supper:true,[P+"started"]:true,[P+"requested"]:true,[P+"sorted"]:true});
  for(const room of ["dry_tap","dry_office"]){
    f.enter(room);const reachable=walkable(f.state);
    for(const t of f.state.interactables.filter(i=>i.id.startsWith(P))){
      let found=false;
      for(let x=Math.ceil((t.x-2)*2)/2;x<=t.x+2&&!found;x+=.5)for(let y=Math.ceil((t.y-2)*2)/2;y<=t.y+2&&!found;y+=.5){
        if(!reachable(x,y))continue;
        const dx=t.x-x,dy=t.y-.3-y,d=Math.hypot(dx,dy)||1;
        Object.assign(f.state.player,{x,y,facing:{x:dx/d,y:dy/d}});
        found=findInteractable(f.state)?.target.id===t.id;
      }
      assert.ok(found,room+" "+t.id);
    }
  }
});
test("authored note stays identical, no invented destination, one actual receipt projection",()=>{
  assert.equal(LETTER_TEXT,"I'm alive. I don't know where I am, but I'm trying to get back. I've fallen in with two good men. Keep my stool.");
  assert.equal(returnToSenderReceipt(createStory({co_supper:true})),null);
  assert.equal(returnToSenderReceipt(createStory({co_supper:true,[P+"complete"]:true})), "Jim’s letter · Awaiting collection at the Dry Tap · Registered by Melvin.");
});
test("retry preserves selection and submitting does not clear a different tracked quest",()=>{
  const seed={co_supper:true,[P+"started"]:true,[P+"sorted"]:true,tracked_side:1};
  const f=fixture(seed,{failCommit:true});
  f.open("shelf");f.choose("Leave my letter with Melvin");
  assert.equal(f.story.get("tracked_side"),1);
  const other=fixture({...seed,tracked_side:2,tc3_bitter_accepted:true});
  other.open("shelf");other.choose("Leave my letter with Melvin");
  const saved=other.session.read().save.story.flags;
  assert.equal(saved.tracked_side,2);
  assert.ok(saved.tc3_bitter_accepted && saved[P+"complete"]);
});
