import test from "node:test";
import assert from "node:assert/strict";
import {drinkPose,duration} from "../src/render/drink.js";

test("Jim lifts, drinks with the rim at his mouth, and settles back to the opening pose",()=>{
  const start=drinkPose(0), end=drinkPose(duration), sip=drinkPose(2.7);
  assert.ok(start.rim[1]>start.mouth[1]+200);
  assert.ok(sip.head<-.1 && sip.torso<0 && sip.shoulder>20 && sip.blink===1);
  assert.ok(sip.angle<-.65 && sip.wrist[1]<start.wrist[1]-150);
  for(let i=120;i<=206;i++){
    const p=drinkPose(i/60);
    assert.deepEqual(p.rim,p.mouth);
  }
  for(const k of ["mouth","rim","wrist","elbow"])assert.deepEqual(start[k],end[k]);
  for(const k of ["x","y","angle","head","torso"])assert.ok(Math.abs(start[k]-end[k])<1e-6);
});

test("hand stays fixed on handle through the lift and return",()=>{
  let last=drinkPose(0);
  for(let i=1;i<=duration*60;i++){
    const p=drinkPose(i/60);
    const reach=Math.hypot(p.wrist[0]-p.rim[0],p.wrist[1]-p.rim[1]);
    assert.ok(Math.abs(reach-Math.hypot(133,216)*.78)<1e-6);
    assert.ok(Math.hypot(p.wrist[0]-last.wrist[0],p.wrist[1]-last.wrist[1])<16);
    last=p;
  }
});

test("gaze and shoulder lead a fixed-length forearm, with a different return arc",()=>{
  const look=drinkPose(.29);
  assert.ok(look.glance>.8 && !look.lift);
  assert.ok(drinkPose(1.12).shoulder>drinkPose(1.12).lift*16);
  assert.ok(drinkPose(1.24).rim[0]>drinkPose(4.155).rim[0]+20);
  assert.ok(drinkPose(4).exhale>.9 && drinkPose(4).blink===0);
  for(let i=0;i<=1200;i++){
    const {elbow:[x,y],wrist:[u,v],blink}=drinkPose(i/100);
    assert.ok(Math.abs(Math.hypot(x-u,y-v)-545)<1e-6);
    assert.ok(blink>=0&&blink<=1);
  }
});

import { visitorPose } from "../src/render/stranger.js";

test("alternating boots plant through the approach and settle before the offer",()=>{
  const start=visitorPose(0);
  assert.ok(start.x>2200);
  for(let step=0;step<7;step++){
    const a=visitorPose(.32+step*.5), b=visitorPose(.57+step*.5);
    const support=1-step%2;
    assert.equal(b.feet[support].x,a.feet[support].x);
    assert.ok(b.feet[step%2].lift>.99);
    assert.ok(b.x<a.x);
  }
  for(const side of [0,1])assert.deepEqual(visitorPose(4).feet[side].ankle,visitorPose(10).feet[side].ankle);
  assert.deepEqual(visitorPose(0),start);
});

test("the stranger releases a stationary pint before Jim reaches and lifts",()=>{
  for(let i=0;i<1000;i++){
    const t=i/100,p=visitorPose(t),[x,y]=p.glass;
    if(t<4.92)assert.deepEqual([x,y],[p.handX,p.handY-22]);
    else if(t<=7.15)assert.deepEqual([x,y],[710,833]);
    if(t>7.15){
      assert.equal(p.release,1);
      assert.equal(p.reach,1);
      assert.ok(Math.abs(x-p.wrist[0]-204)<1e-6 && Math.abs(y-p.wrist[1]-73)<1e-6);
    }
    assert.ok(Math.hypot(x-visitorPose(t+.01).glass[0],y-visitorPose(t+.01).glass[1])<5);
  }
  assert.ok(visitorPose(8.3).glass[1]<620);
});

test("the pelvis carries both fixed-length legs and each planted sole stays put",()=>{
  const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
  let previous=visitorPose(0);
  for(let i=1;i<=1080;i++){
    const pose=visitorPose(i/120);
    for(const [side,f] of pose.feet.entries()){
      const old=previous.feet[side];
      assert.ok(Math.abs(distance(f.hip,f.knee)-244)<1e-6);
      assert.ok(Math.abs(distance(f.knee,f.ankle)-240)<1e-6);
      assert.equal(f.hip[0],pose.pelvis.x+(side?12:-12));
      assert.ok(distance(old.knee,f.knee)<14);
      if(f.lift<1e-9){
        assert.equal(f.ankle[1],f.sole-83);
        if(old.lift<1e-9)assert.deepEqual(old.ankle,f.ankle);
      }
    }
    previous=pose;
  }
});

import { originalPose,originalScene } from "../src/render/originalMotion.js";

test("original motion uses only C01 artwork and alternates planted steps",()=>{
  for(const path of Object.values(originalScene.sources))assert.match(path,/test5-opening\/c01\/(banishment\/)?c01-/);
  let last=originalPose(0);
  for(let i=1;i<264;i++){
    const p=originalPose(i/100);
    const support=1-Math.floor(p.step)%2;
    if(Math.floor(last.step)===Math.floor(p.step)){
      assert.equal(p.feet[support].x,last.feet[support].x);
      assert.equal(p.feet[support].y,last.feet[support].y);
    }
    for(const f of p.feet)assert.ok(Math.abs(p.x-f.x)<30);
    last=p;
  }
  assert.deepEqual(originalPose(0).feet.map(f=>f.x),[319,299]);
});

test("C01 sample lands, travels along the counter and lifts with Jim's grip",()=>{
  let last=originalPose(0);
  for(let i=1;i<=660;i++){
    const t=i/100,p=originalPose(t);
    assert.ok(Math.hypot(p.glass[0]-last.glass[0],p.glass[1]-last.glass[1])<1);
    if(t>=3.38&&t<4.93)assert.equal(p.glass[1],84);
    if(t>=4.74)assert.deepEqual(p.glass,p.grip);
    last=p;
  }
  assert.ok(last.glass[1]<74);
});
