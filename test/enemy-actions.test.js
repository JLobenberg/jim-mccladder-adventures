import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { decodePng } from "../tools/png.mjs";
import { actionSheets, directionalAction, enemyPose } from "../src/render/enemyArt.js";

const directions = [{x:0,y:1},{x:0,y:-1},{x:-1,y:0},{x:1,y:0}];
const bodies = [["grunt","grunt"],["shambler","shambler"],["guardian","shambler"]];

test("only the original Grunt and Shambler bodies use the new four-way attacks",()=>{
  for (const [kind,sprite] of bodies) {
    for (const [row,facing] of directions.entries()) {
      const e = {kind,sprite,facing};
      assert.equal(directionalAction(e),sprite);
      for (const [col,phase] of ["recovery","windup","active"].entries()) {
        for (const progress of [0,.5,1]) {
          const actor = {...e,attack:{phase,progress}};
          assert.deepEqual(enemyPose(actor,row,3,40),{row,col,sheet:sprite});
          const fallback = {row,col:phase === "active" ? 2 : 0};
          assert.deepEqual(enemyPose(actor,row,3,40,false),fallback);
          for (const other of ["jack","grunt","shambler",null].filter(id=>id!==sprite))
            assert.deepEqual(enemyPose({...actor,sprite:other},row,3,40),fallback);
        }
      }
      for (const mode of ["idle","chase","stun","dead"])
        assert.deepEqual(enemyPose({...e,mode},row,3,40),{row,col:3});
    }
  }
  for (const kind of ["brewhand","lobber","chicken","swarmer","rooster"]) {
    for (const sprite of ["grunt","shambler"]) assert.equal(directionalAction({kind,sprite}),null);
  }
  const foreman={kind:"brewhand",sprite:"shambler",facing:directions[2]};
  assert.deepEqual(enemyPose(foreman,2,0,0),{sheet:"brewhand",row:0,col:0,flip:true});
});

test("a Warden keeps its directional charge and release frames during a delayed load",()=>{
  for (const [row,facing] of directions.entries()) {
    for (const [sealCast,col] of [["windup",1],["release",2]]) {
      const e={kind:"guardian",sprite:"shambler",sealCast,facing};
      assert.deepEqual(enemyPose(e,row,0,0),{row,col,sheet:"shambler"});
      assert.deepEqual(enemyPose(e,row,0,0,false),{row,col});
      assert.deepEqual(enemyPose({...e,sprite:"grunt"},row,0,0),{row,col});
    }
  }
});

// Compare occupied pixels in coordinates relative to the bottom-centre anchor.
// Padding around a reach must never change the walking sprite's scale or pivot.
function pixels(image,w,h,col,row) {
  const colors=new Map();
  let top=0, bottom=-h;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const offset=4*((row*h+y)*image.width+col*w+x);
    if (!image.data[offset+3]) continue;
    colors.set([x-w/2,y-h].join(","),image.data.readUInt32BE(offset));
    top=Math.min(top,y-h);
    bottom=Math.max(bottom,y-h);
  }
  return {colors,top,bottom};
}

for (const [id,width,hash] of [
  ["grunt",32,"5fdd10a1918af0dc27e0ef08f6b2609430390f3f612940125ac76266098140ce"],
  ["shambler",40,"70a5edbc40af8f5c3723d1309371c7e4dbb14c9f45801ed15d3abd96801ac7a3"]
]) test(id+" actions preserve original palette, height, foot line and recovery pose",()=>{
  const sheet=actionSheets[id], file=readFileSync(sheet.file);
  assert.equal(createHash("sha256").update(file).digest("hex"),hash);
  const base=decodePng(readFileSync(`assets/sprites/${id}.png`)), actions=decodePng(file);
  assert.deepEqual([sheet.cols,sheet.rows,sheet.frameW,sheet.frameH],[3,4,width,40]);
  assert.deepEqual([actions.width,actions.height],[width*3,160]);
  const palette=new Set(pixels(base,base.width,base.height,0,0).colors.values());
  for (let row=0;row<4;row++) {
    const rest=pixels(base,24,32,0,row);
    for (let col=0;col<3;col++) {
      const pose=pixels(actions,width,40,col,row);
      if (col===0) assert.deepEqual(pose,rest);
      else assert.notDeepEqual(pose,rest);
      assert.ok([...pose.colors.values()].every(c=>palette.has(c)));
      assert.equal(pose.bottom,-1);
      assert.ok(Math.abs(pose.top-rest.top)<=1);
    }
  }
});
