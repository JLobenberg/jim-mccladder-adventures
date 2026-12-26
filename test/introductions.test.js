import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {chapters} from "../src/data/goneToIreland/checkpoints.js";
import {next,script,voiceScene,fartyVoiceScenes} from "../src/data/goneToIreland/scenes.js";
import {hedge,hand,county,handwriting,casks} from "../src/data/goneToIreland/lines.js";
import {lines} from "../src/data/test5/lines.js";
import {sceneBook} from "../src/data/test5/scenes.js";
import {clips} from "../src/audio/voices.js";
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
  for(const [scene,rows] of Object.entries({meeting:[...hedge,...hand],publican:county,gi_handwriting:[...handwriting,["Publican","parcel"]],entrance:lines.entrance,pies:lines.pies,friends:lines.friends,gi_casks:casks})){
    rows.forEach((_,beat)=>{
      const name=shot(scene,beat);
      assert.ok(name);
      if(name!==panels.at(-1))panels.push(name);
    });
  }
  assert.deepEqual(panels,["hedge","bow","hand","seal","shoes","mark","tap-county-reaction","ledger","tap-commissioner","tap-recount","tap-seal","referral","tap-parcel-shelf",
    "farty-entrance-doorway","farty-entrance-boast","farty-entrance-blast1","farty-entrance-deadpan","farty-entrance-retort","farty-entrance-blast2",
    "farty-pies-offer","farty-pies-seal","farty-pies-table","farty-pies-adjust","farty-pies-chair",
    "farty-friends-bills","farty-friends-worry","farty-friends-hen","farty-friends-decision","casks-reveal","casks-amused","casks-realisation","casks-airholes"]);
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
  for(const scene of ["wild_pint","tap","register"])assert.equal(shot(scene,0),undefined);
  assert.equal(shot("gi_asking",0),"tap-asking");
  assert.equal(shot("gi_address",0),"tap-address");
});

test("Eastern Lane changes pictures on the exact dialogue and sound beats",()=>{
  for(const [scene,changes] of Object.entries({
    entrance:{0:"doorway",1:"boast",2:"blast1",3:"deadpan",5:"retort",7:"blast2"},
    pies:{0:"offer",3:"seal",5:"table",6:"adjust",8:"chair"},
    friends:{0:"bills",2:"worry",5:"hen",6:"decision"}
  })){
    let current;
    lines[scene].forEach((_,beat)=>{
      current=changes[beat]??current;
      assert.equal(shot(scene,beat),`farty-${scene}-${current}`);
    });
  }
});

test("Dry Tap follow-ups have unique art, and both ledger choices keep the actual close beat",()=>{
  const names=["tap-asking","tap-address","tap-address-close","tap-parcels","tap-lunch","tap-slate","tap-bar","tap-guild","tap-decline","tap-waters","tap-notes","tap-member","tap-minutes"];
  const scenes=["gi_asking","gi_address",null,"gi_parcels","gi_lunch","gi_slate","bar","guild","later_guild","waters","notes","member","minutes"];
  for(const [i,name] of names.entries()){
    if(scenes[i])assert.equal(shot(scenes[i],0),name);
    assert.equal(readFileSync(new URL("../assets/plot/introductions/"+name+".webp",import.meta.url)).toString("ascii",8,12),"WEBP");
  }
  assert.equal(shot("gi_address",0,{speaker:""}),"tap-address"); // horse notation
  assert.equal(shot("gi_address",4,{speaker:"Gentleman"}),"tap-address");
  for(const beat of [4,5])assert.equal(shot("gi_address",beat,{speaker:""}),"tap-address-close");
  assert.equal(shot("gi_brick",0),"tap-parcels");
  assert.equal(shot("gi_sorry",0),"tap-parcels");
});


test("Farty and Receiving Halls use current Test6 spoken captions, never legacy scripts",()=>{
  const manifest=JSON.parse(readFileSync(new URL("../assets/audio/voices/manifest.json",import.meta.url),"utf8"));
  for(const ev_rota of [false,true]){
    const story=createStory({ev_rota}), base=sceneBook(story);
    for(const scene of fartyVoiceScenes){
      assert.equal(voiceScene(scene),scene);
      const rows=(script(scene,base,story.get)??base[scene]).rows;
      for(const [beat,[speaker,text]] of rows.entries()){
        assert.ok(shot(scene,beat),scene+" "+beat);
        if(!speaker||!text)continue;
        const clip=clips.find(c=>c.scene===scene&&c.speaker===speaker&&c.text===text);
        assert.ok(clip?.path,scene+" "+text);
        assert.ok(readFileSync(new URL("../"+clip.path,import.meta.url)).length>1000);
        const source=manifest.find(r=>r.scene===scene&&r.speaker===speaker&&r.text===text);
        if(speaker==="Mr. Farty Pants")assert.equal(source.voiceId,"1cXc44EXBUpeoGH82sY3");
      }
    }
  }
  assert.equal(introductionMode("test6","uw_1","receiving"),"campaign");
  assert.equal(introductionMode("test5","uw_1","receiving"),null);
  assert.equal(shot("gi_casks",0),"casks-reveal");
  assert.equal(shot("gi_casks",2),"casks-amused");
  assert.equal(shot("gi_casks",4),"casks-realisation");
  assert.equal(shot("gi_casks",5),"casks-airholes");
});


test("Common Fields and the Oak use distinct cels without hiding either timed field animation",()=>{
 assert.equal(introductionMode("test6","dry_fields"),"campaign");
 assert.equal(introductionMode("test6","dry_forest"),"campaign");
 assert.equal(introductionMode("test5","dry_fields"),null);
 assert.equal(introductionMode("test5","dry_forest"),null);
 for(const i of [1,3])assert.equal(shot("nest",i),undefined);
 assert.equal(shot("nest",0),"fields-nest");assert.equal(shot("nest",2),"fields-nest");
 assert.equal(shot("nest",4),"fields-recipe");
 for(const [i,name] of [[8,"fields-coat"],[10,"fields-ticket"],[11,"fields-missing"]]){
   assert.equal(shot("nest",i),name);assert.equal(shot("gi_coat",i-7),name);
 }
 assert.equal(shot("gi_hat",0),"fields-hat");
 assert.equal(shot("gi_coat",0),"fields-hat");
 const names=["oak-tree","oak-wet","oak-box","oak-reading","oak-minute","oak-wait","oak-remembered","oak-list","oak-trace","oak-realisation"];
 const cues=[["gi_tree",0],["gi_wet",0],["gi_oak",0],["gi_oak",2],["gi_minute",0],["gi_wait",0],["gi_letter",0],["gi_letter",1],["gi_letter",3],["gi_letter",5]];
 for(const [i,name] of names.entries())assert.equal(shot(...cues[i]),name);
 for(const name of [...names,"fields-nest","fields-recipe","fields-coat","fields-ticket","fields-missing","fields-hat"]){
   assert.equal(readFileSync(new URL("../assets/plot/introductions/"+name+".webp",import.meta.url)).toString("ascii",8,12),"WEBP");
 }
});
