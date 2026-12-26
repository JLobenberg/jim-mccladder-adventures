import test from "node:test";
import assert from "node:assert/strict";
import { createStory } from "../src/story/story.js";
import { sceneBook } from "../src/data/test5/scenes.js";
import { script } from "../src/data/goneToIreland/scenes.js";
import { buildTrial, townEdition, roundGoal } from "../src/data/goneToIreland/index.js";
import { resolve, heard } from "../src/data/world/npcNetwork/speech.js";

const leak=/McGuffin|John |McBanjaxed|guild business|Guild of the Flatus/i;
test("Six protects the brewer’s identity in the scene, route, People and recalled topics",()=>{
  const story=createStory({co_supper:true,t5_north:true}),base=sceneBook(story);
  assert.match(JSON.stringify(base.entrance),leak);
  const entry=script("entrance",base,story.get);
  assert.deepEqual(entry.rows.filter(r=>r[0]==="blast"),[["blast"],["blast"]]);
  const world=buildTrial();
  const goal=roundGoal(story,world.dry_forest,false);
  assert.equal(goal.navigation.id,"north_road");
  const flags={nn_h_greta_seal:true,nn_h_roisin_seal:true,nn_h_farty_hello:true,nn_h_farty_business:true};
  const log=["greta","roisin","farty"].flatMap(id=>heard(id,flags,townEdition));
  assert.equal(log.length,4);
  assert.doesNotMatch(JSON.stringify([goal,entry,script("north_road",base,story.get),script("gi_recipe",base,story.get),
    townEdition.residents,log,world.trade_square.conversations.trade_arrival,resolve("farty",story,townEdition)]),leak);
  assert.match(JSON.stringify(heard("farty",flags)),leak);
});
for(const choice of [1,2,3])test("Standing Order outcome "+choice+" survives reload and matches the quay",()=>{
  const vote=resolve("lotte",createStory({nn_phase:1,nn_meet_called:true,nn_td_done:true,nn_td_truth:2}),townEdition);
  assert.match(JSON.stringify(vote.lines),/wasn’t frost/);
  const opt=vote.lines.find(l=>l.choices).choices[choice-1];
  assert.equal(opt.set.nn_so_choice,choice);
  const flags={nn_so_choice:choice,nn_so_done:true,nn_arrived:true};
  const w=buildTrial({room:"trade_square",story:{flags}});
  const sign=w.trade_square.conversations.trade_square_notice_52_76.lines[0];
  assert.equal(sign.includes("returned"),choice===1);
  for(const id of ["agnes","brid","elsa","roisin","ida","fritz","niamh"]){
    const story=createStory({...flags,["nn_h_"+id+"_hello"]:true});
    const line=resolve(id,story,townEdition).lines[0];
    const actual=line.text??line;
    const variants=townEdition.speakers[id].idle.slice(0,3).map(i=>i.lines[0]);
    assert.equal(new Set(variants).size,3);
    assert.equal(actual,variants[choice-1],id);
  }
});
