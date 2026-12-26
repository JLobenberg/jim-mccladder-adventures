import test from 'node:test';
import assert from 'node:assert/strict';
import {attacker,powerReveal,revealAudio} from '../src/render/powerReveal.js';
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
    for(let t=first.hit;t<14;t+=1/60){
      const p=attacker(i,t);
      if(i<18)assert.ok(attacker(i+6,t).x-p.x>16,"ranks must stay separated");
      assert.ok(p.x>=x && p.x-x<8 && p.lift>=0);
      x=p.x;
    }
    assert.ok(x-first.x>110);
    const resting=attacker(i,14);
    assert.ok(first.landed-first.hit<.64 && first.hit>12 && first.landed<12.8);
    assert.ok(Math.abs(Math.abs(resting.angle)-Math.PI/2)<.42);
    if(i<18)assert.ok(first.hit<attacker(i+6,12).hit);
    for(let t=14;t<=powerReveal.duration;t+=.05){
      const p=attacker(i,t);
      assert.deepEqual(p,resting);
      assert.ok(p.x>=340 && p.x<=490 && !p.lift);
    }
  }
});

test('the shield leaves room for lightning and the fall scatters in both directions',()=>{
  const fallen=Array.from({length:24},(_,i)=>attacker(i,14));
  assert.ok(fallen.some(p=>p.angle<0) && fallen.some(p=>p.angle>0));
  assert.ok(new Set(fallen.map(p=>p.y)).size>18);
  for(let i=1;i<=4;i++){
    for(const strike of [7+i*.25,9.03+i*.25]){
      assert.ok(attacker(i,strike).x-12-204>30);
    }
  }
});

test('reveal audio fires once per beat and never catches up on skip or mute',t=>{
  t.after(()=>{delete globalThis.document;});
  globalThis.document={hidden:false};
  const clips=[],log=[];
  const music={muted:false,toggleMute(){this.muted=!this.muted;}};
  const audio=revealAudio(music,.5,url=>{
    assert.ok(existsSync(url));
    const clip={paused:true,load(){},play(){log.push(url);this.paused=false;},pause(){this.paused=true;}};
    clips.push(clip);
    return clip;
  });
  audio.play();
  for(let frame=0;frame<1200;frame++)audio.tick(frame/60);
  assert.equal(log.filter(v=>v.endsWith('door-slam.wav')).length,1);
  assert.equal(log.length,19);
  audio.play();
  assert.ok(clips.every(c=>c.paused));
  audio.tick(5.21);audio.skip();audio.tick(20);
  assert.equal(log.length,20);
  assert.ok(clips.every(c=>c.paused));
  audio.play();audio.mute();audio.tick(5.21);
  audio.mute();document.hidden=true;audio.tick(5.6);
  assert.equal(log.length,20);
  audio.stop();
});
