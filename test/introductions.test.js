import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {chapters} from "../src/data/goneToIreland/checkpoints.js";
import {next} from "../src/data/goneToIreland/scenes.js";
import {hedge,hand,county,handwriting} from "../src/data/goneToIreland/lines.js";
import {lines} from "../src/data/test5/lines.js";
import {createStory} from "../src/story/story.js";
import {introductionStarts,shot} from "../src/render/introductions.js";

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
  for(const [scene,rows] of Object.entries({meeting:[...hedge,...hand],publican:county,gi_handwriting:handwriting,entrance:lines.entrance,pies:lines.pies})){
    rows.forEach((_,beat)=>{
      const name=shot(scene,beat);
      assert.ok(name);
      if(name!==panels.at(-1))panels.push(name);
    });
  }
  assert.deepEqual(panels,["hedge","bow","hand","seal","shoes","mark","ledger","referral","welcome","reaction","offer","table"]);
  for(const name of panels)assert.equal(readFileSync(new URL("../assets/plot/introductions/"+name+".webp",import.meta.url)).toString("ascii",8,12),"WEBP");
  assert.equal(shot("friends",0),undefined);
});
