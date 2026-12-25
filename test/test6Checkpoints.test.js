import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {chapters} from "../src/data/goneToIreland/checkpoints.js";
import {chapters as original} from "../src/data/goneToIreland/chapters.js";
import {buildTrial} from "../src/data/goneToIreland/index.js";
import {next} from "../src/data/goneToIreland/scenes.js";
import {chapterLaunchUrl, resolveChapter, verifiedChapterList} from "../src/data/test4ChapterRouting.js";
import {createTitleMenu} from "../src/ui/titleMenu.js";
import {createStory} from "../src/story/story.js";
import {createState,indexDefs} from "../src/sim/index.js";
import {sanitizeSave} from "../src/save/save.js";
import {activeColliders} from "../src/sim/gates.js";
import {resolveCircleAabb} from "../src/sim/collision.js";

test("Test 6 retains every authored start and scrolls from full campaign to Back",()=>{
  const list=verifiedChapterList(chapters);
  const m=createTitleMenu({campaigns:[{id:"test6",development:true,label:"Test Campaign 6",hasSave:true}],test6Chapters:list});
  for(const label of ["Development","Test Campaigns","Test Campaign 6"])m.pick(m.view().items.indexOf(label));
  assert.equal(m.view().scrollItems,true);
  assert.equal(m.view().items[0],"Play Full Campaign");
  for(const [id,c] of Object.entries(original))assert.deepEqual(chapters[id].save,c.save);
  for(const {id} of list){
    m.move(1);
    assert.equal(m.pick(),"chapter:test6:"+id);
  }
  m.move(1);
  assert.equal(m.view().items[m.view().selected],"Back");
  m.move(1);m.pick();
  assert.equal(m.pick(),"continue:test6");
});

const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
for(const [id,room,beat,unplayed] of [
  ["house","tr_house","house_entry","tr_hub"],
  ["threshold","last_threshold","chasm_view","span"],
  ["bridge","dry_crossing","walk","co_assist"],
  ["village","dry_village","tap","co_publican"],
  ["pressure","uw_2","joint","uw_regulator"],
  ["warden","uw_3","provisions","uw_complete"]
])test(id+" starts clear of collision before the entrance beat in a disposable copy",()=>{
  const params=new URL(chapterLaunchUrl("/game.html",chapters,id,"abcdef","test6"),"https://example.org").searchParams;
  const run=resolveChapter(params,chapters,"test6");
  assert.ok(run.sessionOnly);
  assert.equal(resolveChapter(params,original,"test5"),null);
  const world=buildTrial(run.seed),r=world[room];
  assert.equal(run.seed.room,room);
  const [from,gate]={house:["prison_block","cell_exit"],threshold:["tr_house","tr_out"],bridge:["dry_arrival","north"],village:["dry_crossing","north"],pressure:["uw_1","Down"],warden:["uw_2","Down"]}[id];
  const connection=world[from].exits.find(e=>e.id===gate) ?? world[from].interactables.find(i=>i.id===gate).device;
  assert.ok(createStory(run.seed.story.flags).matches(connection.when));
  const save=sanitizeSave(run.seed,r,5);
  const state=createState(r,defs),story=createStory(save.story.flags);
  Object.assign(state.player,save.player);
  assert.ok(!activeColliders(state).some(b=>resolveCircleAabb(state.player,state.player.radius,b)));
  assert.ok(!story.get(unplayed));
  if(id==="house")story.apply({tr_house_seen_nine:true});
  if(id==="village")Object.assign(state.player,{x:14,y:14});
  if(id==="warden")assert.ok(save.inventory.keyItems.includes("uw_regulator_key"));
  assert.equal(next(state,story),beat);
  run.seed.story.flags[unplayed]=true;
  assert.ok(!resolveChapter(params,chapters,"test6").seed.story.flags[unplayed]);
});
