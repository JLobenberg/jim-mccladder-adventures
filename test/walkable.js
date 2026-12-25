import assert from "node:assert/strict";
import {activeColliders} from "../src/sim/gates.js";
import {resolveCircleAabb} from "../src/sim/collision.js";

// Flood-fill half-tile centers with Jim's actual collision radius.
export function walkable(s) {
  const boxes=activeColliders(s);
  const w=s.room.bounds.maxX*2,h=s.room.bounds.maxY*2;
  const marks=new Uint8Array(w*h);
  for(const b of boxes)
    for(let x=Math.floor(2*b.x-b.w)-1;x<=Math.ceil(2*b.x+b.w)+1;x++)
      for(let y=Math.floor(2*b.y-b.h)-1;y<=Math.ceil(2*b.y+b.h)+1;y++)
        if(x>=0 && y>=0 && x<w && y<h && resolveCircleAabb({x:x/2,y:y/2},s.player.radius,b)) marks[y*w+x]=1;
  const q=[s.player.y*2*w+s.player.x*2];
  assert.equal(marks[q[0]],0);
  marks[q[0]]=2;
  for(const a of q) for(const i of [a+w,a-w,a-1,a+1]) if(marks[i]===0) {marks[i]=2;q.push(i);}
  return (x,y)=>marks[y*2*w+x*2]===2;
}
