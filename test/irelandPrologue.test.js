import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as game from "../src/data/goneToIreland/index.js";
import {buildTrial as five} from "../src/data/test5/index.js";
import {needsC01} from "../src/data/test5/c01.js";
import {script} from "../src/data/goneToIreland/scenes.js";
import {chapters} from "../src/data/goneToIreland/chapters.js";
import {CAMPAIGNS} from "../src/data/campaigns.js";
import {createStory} from "../src/story/story.js";
import {createState,indexDefs} from "../src/sim/index.js";
import {activeColliders} from "../src/sim/gates.js";

const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
// Stands in for the shared Test 5 book, which the village scenes never read.
const rows={rows:[],set:{}};
const base=new Proxy({},{get:()=>rows});
const characters={};
const world=game.buildTrial(undefined,characters);
const rooms=[world.ie_home,world.ie_village];

// Every place Jim can stand, flooding out from the room's start.
function reach(room){
  const s=createState(room,defs),solid=activeColliders(s),b=room.bounds,step=.25,r=.4;
  const free=(x,y)=>x>=b.minX+r&&y>=b.minY+r&&x<=b.maxX-r&&y<=b.maxY-r&&
    !solid.some(o=>Math.hypot(x-Math.max(o.x-o.w/2,Math.min(x,o.x+o.w/2)),y-Math.max(o.y-o.h/2,Math.min(y,o.y+o.h/2)))<r);
  const seen=new Set(),queue=[[room.playerStart.x,room.playerStart.y]],points=[];
  assert.ok(free(...queue[0]),room.id+" start is clear");
  while(queue.length){
    const [x,y]=queue.pop(),key=Math.round(x/step)+","+Math.round(y/step);
    if(seen.has(key))continue;
    seen.add(key);points.push([x,y]);
    for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]])if(free(x+dx,y+dy))queue.push([x+dx,y+dy]);
  }
  return points;
}

test("Test 6 starts at home; other campaigns get no village",()=>{
  assert.equal(CAMPAIGNS.find(c=>c.id==="test6").start,"ie_home");
  assert.equal(five().ie_village,undefined);
  for(const file of Object.values(characters).filter(v=>typeof v==="string"&&v.includes("villager")))readFileSync(file);
  for(const room of rooms)for(const item of [...room.standing??[],...room.cottage?.standing??[]])readFileSync(item.url);
});

test("everyone and everything in the village can be walked up to and has words",()=>{
  const story=createStory({});
  for(const room of rooms){
    const points=reach(room);
    for(const t of [...room.npcs,...room.interactables]){
      const near=points.some(([x,y])=>Math.hypot(t.x-x,t.y-(t.w?0:.3)-y)<=1.55+(t.w??1)/2);
      assert.ok(near,room.id+" cannot reach "+t.id);
      if(!t.door&&t.id!=="leave")assert.ok(script(game.stationScene(t,story),base,story.get),t.id+" has no scene");
    }
  }
});

test("any two names get the shop, and only then does the pub open",()=>{
  const names=["ie_vouch_cooper","ie_vouch_snug","ie_vouch_bread"];
  const keane=flags=>script("ie_keane",base,createStory(flags).get);
  for(const name of names)assert.equal(keane({ie_offer:true,[name]:true}).choices,undefined);
  for(let i=0;i<3;i++){
    const flags={ie_offer:true,[names[i]]:true,[names[(i+1)%3]]:true};
    assert.equal(keane(flags).choices.length,3);
  }
  const door=world.ie_village.interactables.find(t=>t.id==="ie_pubdoor");
  assert.equal(createStory({}).matches(door.when),false);
  assert.equal(createStory({ie_deal:true}).matches(door.when),false);
  assert.equal(createStory({ie_deal:true,ie_bus:true}).matches(door.when),true);
});

test("the pub door leads into the unchanged opening",()=>{
  const door=world.ie_village.interactables.find(t=>t.id==="ie_pubdoor").door;
  assert.deepEqual(door,{room:"prison_block",...world.prison_block.playerStart});
  assert.equal(needsC01("test6",world.prison_block,createStory({ie_deal:true})),true);
  assert.deepEqual(world.prison_block.playerStart,five().prison_block.playerStart);
});

test("Dinny’s walk needs its three clues, and late visitors can still get them",()=>{
  const open=flags=>script("ie_sweeney",base,createStory(flags).get).choices;
  assert.equal(open({ie_clue_bag:true,ie_clue_pipes:true}),undefined);
  assert.equal(open({ie_clue_bag:true,ie_clue_pipes:true,ie_heard_biddy:true}).length,4);
  assert.equal(script("ie_biddy",base,createStory({ie_deal:true}).get).set.ie_heard_biddy,true);
  assert.equal(script("ie_liam",base,createStory({ie_deal:true}).get).set.ie_clue_pipes,true);
  // A third name not yet earned keeps its puzzle after the shop is promised.
  assert.equal(script("ie_mossie",base,createStory({ie_deal:true}).get).choices.length,2);
});

test("existing checkpoints stay outside the village",()=>{
  for(const [id,{save}] of Object.entries(chapters))assert.ok(!save.room.startsWith("ie_"),id);
});

test("a save approaching the pub from either side gets the bus conversation exactly once", async()=>{
  const {prologueNext}=await import("../src/data/goneToIreland/prologue.js");
  const state=createState(world.ie_village,defs);
  const story=createStory({ie_constable:true,ie_deal:true});
  for(const x of [25.7,29.5]){
    Object.assign(state.player,{x,y:12.4});
    assert.equal(prologueNext(state,story),"ie_busman");
  }
  story.apply(script("ie_busman",base,story.get).set);
  assert.equal(prologueNext(state,story),undefined);
  assert.ok(story.matches(world.ie_village.interactables.find(i=>i.id==="ie_pubdoor").when));
});
