import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {art, beats} from "../src/render/betrayal.js";

test("John’s Tragedy advances through distinct, contiguous illustrations",()=>{
  assert.equal(beats.length,42);
  assert.equal(art[beats[4][0]],"grandmaster");
  assert.deepEqual(beats.slice(31,39).map(([i])=>art[i]),
    ["gale","ward","resolve","resolve","resolve","moved","moved","moved"]);
  const changes = beats.filter(([id],i)=>id!==beats[i-1]?.[0]);
  assert.deepEqual(changes.map(([id])=>id),art.map((_,i)=>i));
  const files = art.map(id=>readFileSync("assets/plot/"+id+".webp"));
  assert.equal(new Set(files.map(file=>file.toString("base64"))).size,art.length);
  assert.deepEqual(beats.slice(-3).map(([id])=>art[id]),["laughter","laughter","aftermath"]);
});

test("the preview keeps three quarters of the title mix",()=>{
  assert.match(readFileSync("src/render/betrayal.js","utf8"),/mix:\s*0\.75\b/);
});
