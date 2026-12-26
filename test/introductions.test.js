import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {chapters} from "../src/data/goneToIreland/checkpoints.js";
import {next} from "../src/data/goneToIreland/scenes.js";
import {hedge,hand,county,handwriting} from "../src/data/goneToIreland/lines.js";
import {lines} from "../src/data/test5/lines.js";
import {createStory} from "../src/story/story.js";
import {ends,introductionStarts,introductionMode,shot} from "../src/render/introductions.js";

test("illustrated starts enter the real triggers without editing chapter saves",()=>{
  const before=JSON.stringify(chapters);
  const starts=introductionStarts(chapters);
  for(const [id,scene] of [["intro_melvin","meeting"],["intro_tap","publican"],["intro_farty","entrance"]]){
    const {save}=starts[id];
    const state={room:{id:save.room},player:save.player,enemies:[],projectiles:[],hazards:[]};
    assert.equal(next(state,createStory(save.story.flags)),scene);
  }
  assert.equal(JSON.stringify(chapters),before);
});
test("each introduction panel covers one continuous run of actual beats",()=>{
  const panels=[];
  for(const [scene,rows] of Object.entries({meeting:[...hedge,...hand],publican:county,gi_handwriting:handwriting,entrance:lines.entrance,pies:lines.pies,friends:lines.friends})){
    rows.forEach((_,beat)=>{
      const name=shot(scene,beat);
      assert.ok(name);
      if(name!==panels.at(-1))panels.push(name);
    });
  }
  assert.deepEqual(panels,["hedge","bow","hand","seal","shoes","mark","ledger","referral",
    "farty-entrance-welcome","farty-entrance-boast","farty-entrance-blast1","farty-entrance-retort","farty-entrance-blast2",
    "farty-pies-offer","farty-pies-table","farty-pies-chair",
    "farty-friends-bills","farty-friends-decision"]);
  for(const name of panels)assert.equal(readFileSync(new URL("../assets/plot/introductions/"+name+".webp",import.meta.url)).toString("ascii",8,12),"WEBP");
  assert.equal(ends.intro_farty,"co_friends");
  for(const beat of [2,7])assert.equal(lines.entrance[beat][0],"blast");
});

test("only Plot Devices exits after a meeting, ordinary chapters continue",()=>{
  for(const [room,chapter,preview] of [["dry_arrival","meadow","intro_melvin"],["dry_tap","tap","intro_tap"],["dry_village","village","intro_farty"]]){
    assert.equal(introductionMode("test6",room,preview),"preview");
    for(const id of [undefined,chapter]){
      assert.equal(introductionMode("test6",room,id),"campaign");
      for(const campaign of ["test5","adventure","test4"])assert.equal(introductionMode(campaign,room,id),null);
    }
  }
  assert.equal(introductionMode("test6","wild_halls"),null);
  for(const scene of ["wild_pint","gi_parcels","gi_slate","tap","supper"])assert.equal(shot(scene,0),undefined);
  for(const scene of ["gi_asking","gi_address"])assert.equal(shot(scene,0),"ledger");
});

test("Eastern Lane changes pictures on the exact dialogue and sound beats",()=>{
  for(const [scene,changes] of Object.entries({
    entrance:{0:"welcome",1:"boast",2:"blast1",5:"retort",7:"blast2"},
    pies:{0:"offer",4:"table",8:"chair"},
    friends:{0:"bills",6:"decision"}
  })){
    let current;
    lines[scene].forEach((_,beat)=>{
      current=changes[beat]??current;
      assert.equal(shot(scene,beat),`farty-${scene}-${current}`);
    });
  }
});
