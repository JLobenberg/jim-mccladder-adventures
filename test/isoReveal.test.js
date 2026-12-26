import test from 'node:test';
import assert from 'node:assert/strict';
import {crossing,update} from '../src/render/crossingSim.js';
test('screen axes, near bank, no timed takeover without player contact',()=>{
  const s=crossing();
  update(s,.01,{moveX:1});
  assert.ok(s.jim.x>-148&&s.jim.z>0);
  for(let i=0;i<900;i++)update(s,1/60,{moveY:-1,moveX:1});
  assert.equal(s.film,null);assert.equal(s.jim.x,-29);
  assert.ok(Math.abs(s.jim.z)<=86);
});
test('tankard contact starts rescue after escalation, movement locks and all 24 stay down',()=>{
  const s=crossing();
  for(let i=0;i<1800;i++)update(s,1/60,{attack:true});
  assert.ok(s.target&&s.hits);
  assert.equal(s.film,20);
  const marks=s.foes.map(a=>[a.x,a.z,a.angle]);
  assert.ok(s.foes.every(a=>a.x>20&&a.lift===0&&a.fall===1&&Math.abs(a.z)<56));
  update(s,.01,{moveX:1});
  assert.equal(s.jim.x,-117);
  assert.deepEqual(s.foes.map(a=>[a.x,a.z,a.angle]),marks);
});
