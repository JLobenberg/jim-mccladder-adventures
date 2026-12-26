import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {createStory} from "../src/story/story.js";
import {sceneBook} from "../src/data/test5/scenes.js";
import {lateCompanyVoiceScenes,voiceScene,script} from "../src/data/goneToIreland/scenes.js";
import {speakers,roisinNarrativeLines} from "../src/data/goneToIreland/townContinuity.js";
import {PEOPLE} from "../src/data/world/npcNetwork/talk.js";
import {introductionMode,shot} from "../src/render/introductions.js";
import {clips} from "../src/audio/voices.js";
const topic=[...speakers.roisin.beats,...speakers.roisin.topics].find(x=>x.id==="roisin_seal");
const assertClip=(scene,speaker,text)=>{
 const clip=clips.find(c=>c.scene===scene&&c.speaker===speaker&&c.text===text);
 assert.ok(clip?.path,scene+" "+text); assert.ok(readFileSync(clip.path).length>1000);
};
test("The two late company scenes voice all actual spoken rows and leave timed animation beats on screen",()=>{
 const story=createStory({}),book=sceneBook(story);
 let count=0;
 for(const scene of lateCompanyVoiceScenes){
  assert.equal(voiceScene(scene),scene);
  for(const [i,[speaker,text]] of (script(scene,book,story.get)??book[scene]).rows.entries()){
   if(!speaker||!text){assert.equal(shot(scene,i),undefined);continue;}
   assertClip(scene,speaker,text); count++;
   assert.ok(shot(scene,i));
  }
 }
 assert.equal(count,16);
 for(const scene of ["register","present","pour","challenge","ruling"])assert.equal(voiceScene(scene),null);
});
test("Both Róisín choices preserve the original knot and branch effects, with one cue per authored line",()=>{
 for(const selection of [0,1]){
  const story=createStory({}),calls=[];
  const d=createDialogue({story,conversations:{knot:{lines:topic.lines,set:topic.set}},paginate:text=>text.length>30?[text.slice(0,30),text.slice(30)]:[text],onNarrative:cue=>calls.push(cue)});
  assert.ok(d.open("knot","Róisín · Cooper"));
  assert.equal(d.view().speaker,"Róisín · Cooper");
  for(let i=0;i<80&&d.isOpen;i++){
   d.update(100);
   if(d.choosing)d.chooseIndex(selection);else d.advance();
  }
  assert.equal(d.isOpen,false);assert.equal(d.narrative,null);
  assert.ok(story.get("qm_knot")&&story.get("so_casks"));
  assert.equal(calls.at(-1),null);
  const authored=calls.filter(Boolean);
  assert.equal(authored.filter(c=>c.text==="The Returning Hare! Gran made the casks for that brewery. Said it meant they’d come home.").length,1);
  assert.equal(authored.some(c=>c.text==="This!"),selection===1);
  for(const cue of authored){
   assert.ok(shot(cue.scene,cue.beat));
   if(cue.speaker)assertClip(cue.scene,cue.speaker,cue.text);
  }
 }
 assert.equal(roisinNarrativeLines().length,14);
 const legacy=[...PEOPLE.roisin.beats,...PEOPLE.roisin.topics].find(x=>x.id==="roisin_seal");
 assert.ok(legacy.lines.every(x=>!x?.narrative));
 assert.equal(introductionMode("test5","trade_court"),null);
 assert.equal(introductionMode("test6","trade_court"),"campaign");
});
test("Canceling an illustrated topic stops its voice and does not mark the uncompleted topic",()=>{
 const story=createStory({}),calls=[];
 const d=createDialogue({story,conversations:{knot:{lines:topic.lines,set:topic.set}},onNarrative:cue=>calls.push(cue)});
 d.open("knot","Róisín · Cooper");d.close();
 assert.equal(calls.at(-1),null);assert.equal(d.narrative,null);assert.equal(story.get("so_casks"),false);
});
test("All sixteen narrative art assets are present",()=>{
 const cels=new Set();
 for(const scene of ["brew","supper","roisin_seal"])for(let i=0;i<14;i+=0.1){
  const name=shot(scene,Math.round(i*10)/10);
  if(name)cels.add(name);
 }
 assert.equal(cels.size,16);
 for(const cel of cels)assert.equal(readFileSync("assets/plot/introductions/"+cel+".webp").toString("ascii",8,12),"WEBP");
});
