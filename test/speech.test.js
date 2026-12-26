import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createSpeech} from "../src/audio/speech.js";
import {pubLines} from "../src/data/test5/c01.js";
import {beats} from "../src/render/betrayal.js";
import {hedge,hand} from "../src/data/goneToIreland/lines.js";
import {clips} from "../src/audio/voices.js";
const rows=JSON.parse(readFileSync("assets/audio/voices/manifest.json"));
test("handoff matches spoken boxes, omitting stage directions",()=>{
  for(const [scene,lines] of [["c01",pubLines],["tragedy",beats.map(b=>b.slice(1))],["meeting",[...hedge,...hand]]]){
    assert.deepEqual(rows.filter(r=>r.scene===scene).map(r=>[r.beat,r.speaker,r.text]),
      lines.flatMap(([s,t],i)=>s?[[i+1,s,t]]:[]));
  }
});
test("speech cancels pending playback on advance, silence, mute or exit",()=>{
  const log=[],music={muted:false};
  const player=createSpeech(music,rows,()=>({
    play(){log.push("play");return Promise.reject(new Error("blocked"));},
    pause(){log.push("pause");},removeAttribute(){},load(){log.push("cancel");}
  }));
  const cue=r=>player.say(r.scene,r.speaker,r.text);
  cue(rows[0]);cue(rows[1]);cue({...rows[1],text:"edited"});
  cue({...rows[1],speaker:"Publican"});
  music.muted=true;cue(rows[1]);music.muted=false;cue(rows[1]);player.stop();
  assert.deepEqual(log,Array(3).fill(["play","pause","cancel"]).flat());
});

test("all 27 exact meeting spoken boxes have existing audio clips",()=>{
 const meeting=clips.filter(r=>r.scene==="meeting");
 assert.deepEqual(meeting.map(r=>[r.speaker,r.text]),[...hedge,...hand]);
 for(const clip of meeting) assert.ok(readFileSync(clip.path).length>1000,clip.path);
});
