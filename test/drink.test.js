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
  assert.deepEqual(visitorPose(4).feet,visitorPose(10).feet);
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
