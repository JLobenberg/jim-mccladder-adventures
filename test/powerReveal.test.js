import test from 'node:test';
import assert from 'node:assert/strict';
import {attacker,powerReveal,storyTime} from '../src/render/powerReveal.js';
import {existsSync} from 'node:fs';

test('reveal reuses local sprite files and opens with only the vanguard',()=>{
  for(const src of Object.values(powerReveal.sources))
    assert.ok(existsSync(new URL('../src/render/'+src,import.meta.url)),src);
  const count=t=>Array.from({length:24},(_,i)=>attacker(i,t)).filter(p=>p.x<506).length;
  assert.equal(count(1),4);
  assert.equal(count(10),24);
});
test('each cloak clears the hinges before the leaves swing and remains visible beyond the ward',()=>{
  for(let i=0;i<24;i++){
    const first=attacker(i,12); // after the ranks recover from the shield
    let x=first.x;
    for(let t=first.hit;t<15.85;t+=1/60){
      const p=attacker(i,t);
      if(i<18)assert.ok(attacker(i+6,t).x-p.x>16,"ranks must stay separated");
      assert.ok(p.x>=x && p.x-x<4 && p.lift>=0);
      x=p.x;
    }
    assert.ok(x-first.x>110);
    for(let t=15.85;t<=powerReveal.duration;t+=.05){
      const p=attacker(i,t);
      assert.ok(p.x>=340 && p.x<=490 && !p.lift);
    }
  }
});

test('the cast slows on impact and returns to real time without jumping',()=>{
  assert.ok(storyTime(12.99)-storyTime(12.81)<.02);
  assert.equal(storyTime(15)-storyTime(14),1);
  for(let i=0;i<2300;i++){
    const dt=storyTime((i+1)/100)-storyTime(i/100);
    assert.ok(dt>0 && dt<.011);
  }
  for(let i=1;i<=4;i++){
    for(const strike of [7+i*.25,9.03+i*.25]){
      assert.ok(attacker(i,strike).x-12-204>30);
    }
  }
});
