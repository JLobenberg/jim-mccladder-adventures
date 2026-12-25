import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {art, beats, captionSpeaker} from "../src/render/betrayal.js";

test("John’s Tragedy advances through distinct, contiguous illustrations",()=>{
  assert.equal(beats.length,44);
  const changes = beats.filter(([id],i)=>id!==beats[i-1]?.[0]);
  assert.deepEqual(changes.map(([id])=>id),art.map((_,i)=>i));
  const files = art.map(id=>readFileSync("assets/plot/"+id+".webp"));
  assert.equal(new Set(files.map(file=>file.toString("base64"))).size,art.length);
  assert.deepEqual(beats.slice(-3).map(([id])=>art[id]),["laughter","laughter","aftermath"]);
});

test("the preview keeps three quarters of the title mix",()=>{
  assert.match(readFileSync("src/render/betrayal.js","utf8"),/mix:\s*0\.75\b/);
});

test("the Grandmaster introduces himself before the caption changes",()=>{
  for(const [i,[,speaker,line]] of beats.slice(0,4).entries())
    assert.doesNotMatch(captionSpeaker(i,speaker)+line,/John|McGuffin/);
  assert.equal(captionSpeaker(4,beats[4][1]),"Mr. Farty Pants");
  assert.match(beats[4][2],/John McGuffin/);
  assert.equal(captionSpeaker(8,beats[8][1]),"John");
});
