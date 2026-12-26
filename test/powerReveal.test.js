import test from 'node:test';
import assert from 'node:assert/strict';
import {attacker,powerReveal} from '../src/render/powerReveal.js';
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
    const first=attacker(i,11);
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
