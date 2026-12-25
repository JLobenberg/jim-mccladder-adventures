import test from "node:test";
import assert from "node:assert/strict";
import {fighters, fighterById} from "../src/data/smashFighters.js";
import {smashRegistry} from "../src/data/world/smashRun.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {createState,createLoadout,findInteractable,step} from "../src/sim/index.js";
import {stepActions} from "../src/sim/actions.js";
import {equipFighter} from "../src/sim/smashCombat.js";
import {guardCapacity,ATTACKS} from "../src/sim/attacks.js";
import {activeColliders} from "../src/sim/gates.js";
import {resolveWorld} from "../src/sim/collision.js";
import {stepEnemies,buildEnemy,hurtEnemy,enemyPhase} from "../src/sim/enemies.js";
import {stepHazards} from "../src/sim/hazards.js";
import {installMechanisms,tickMechanisms,useDevice} from "../src/sim/mechanisms.js";
import {createStory} from "../src/story/story.js";

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const dt=1/60;
function arena(id="smash",name="jack",extra={}){
  const f=fighterById(name),s=createState(roomForCombatProfile(smashRegistry(320,f)[id]));
  const p=s.player,e=s.enemies.find(e=>e.boss);
  p.loadout=createLoadout(3);
  equipFighter(p,f);
  const g=createStory({[e.requires]:true,job_0:true,job_1:true,...extra});
  installMechanisms(s,g);
  for(const gate of s.gates)gate.open=!!g.get(gate.openWhen);
  Object.assign(p,{x:e.x,y:e.y+5,facing:{x:0,y:-1}});
  tickMechanisms(s,g);
  s.events.length=0;
  return {s,g,e,p};
}

const expected={
  jack:[1.8,2.6,2],melvin:[1.2,2.6,2],farty:[2.4,3.38,1.6],mike:[3.6,2.08,4],mark:[1.2,2.6,1.6]
};
for(const f of fighters)test("Smash • single radius multiplier, Pewter and fittings for "+f.id,()=>{
  const [damage,radius,melee]=expected[f.id];
  for(const fitted of [false,true]){
    const {s,p}=arena("smash",f.id);
    p.hopOil=fitted;p.smashGuard=fitted?4:0;
    assert.equal(p.maxHp,f.hearts);
    close(p.speed,f.speed*6);
    assert.equal(guardCapacity(p),6+f.guard+p.smashGuard);
    const cast=(key,t=0)=>{
      s.tick=t;p.cooldowns={};p.attack=null;
      stepActions(s,{moveX:0,moveY:-1,press:{action:key,moveX:0,moveY:-1}});
      return p.attack;
    };
    close(cast("attack").damage,melee);
    for(const [vessel,range] of [["hopglass_decanter",10.5],["pewter_stein",7]]){
      p.loadout.mug=vessel;
      const a=cast("ranged");
      close(a.damage,fitted?2.7:1.7);
      close(a.range,range);
      assert.equal(p.cooldowns.spill,105);
    }
    const brews=new Set();
    for(let t=0;t<16;t++){
      p.loadout.fill=10;
      const a=cast("splash",t);
      close(a.radius,a.brew==="Bog mist"?3.77:radius);
      close(a.damage,a.brew==="Firewater"?3.6:damage);
      if(a.brew)brews.add(a.brew);
      assert.equal(p.loadout.fill,8);
      assert.equal(p.cooldowns.splash,150);
    }
    if(f.id==="mark")assert.equal(brews.size,3);
    p.loadout.fill=0;
    assert.equal(cast("splash"),null);
    close(cast("attack").damage,melee/2);
    close(cast("ranged").damage,fitted?2.7:1.7);
  }
  assert.equal(ATTACKS.spill.projectile.speed,11);
});

test("Smash • identical room names in other modes do not select this profile",()=>{
  const enemies=[{kind:"brewhand",boss:"foreman"}];
  const shared={id:"smash",enemies};
  for(const id of ["underworks","dungeon-crawl","dry_root",undefined]){
    const r=roomForCombatProfile({...shared,dungeon:{id}});
    assert.equal(r.foamSplashRadiusScale,1.2);
    assert.equal(r.damageScale,undefined);
    assert.equal(r.enemies[0].committed,undefined);
  }
  const five=roomForCombatProfile({...shared,test5:true});
  assert.deepEqual(five.damageScale,{spill:.90,splash:.80});
  assert.equal(five.foamSplashRadiusScale,1.35);
  assert.equal(enemies[0].committed,undefined);
});

function solid(s,...actors){
  for(const a of actors){
    const copy={x:a.x,y:a.y,radius:a.radius};
    resolveWorld(copy,s.room.bounds,activeColliders(s));
    close(a.x,copy.x);close(a.y,copy.y);
  }
}
test("Smash • repeat shoves against four walls, corners, a shut gate and a prop, including coincident centers",()=>{
  const registry=smashRegistry(320);
  const distinct=new Map();
  for(const r of Object.values(registry))for(const e of roomForCombatProfile(r).enemies)
    distinct.set(e.boss?e.id:e.kind,e);
  assert.ok(distinct.size>=8);
  const {s,p}=arena();
  const wall=(x,y,w,h)=>({x,y,w,h});
  s.colliders=[wall(30,40,2,24),wall(50,40,2,24),wall(40,30,24,2),wall(40,50,24,2),wall(40,35,1,1)];
  s.gates=[{...wall(40,45,4,1),open:false}];
  for(const spec of distinct.values())for(const fill of [0,10]){
    p.loadout.fill=fill;
    for(const [x,y,dx,dy] of [[31,40,-1,0],[49,40,1,0],[35,31,0,-1],[35,49,0,1],
      [31,31,-1,-1],[31,49,-1,1],[49,31,1,-1],[49,49,1,1],[40,44.5,0,1],[40,35.5,0,-1]]){
      const e=buildEnemy({...spec,zone:[29,29,51,51]});
      s.enemies=[e];s.hazards=[];
      e.x=x-dx*e.radius;e.y=y-dy*e.radius;
      const n=Math.hypot(dx,dy);
      e.facing={x:-dx/n,y:-dy/n};e.rest=100;
      p.x=e.x;p.y=e.y;
      for(let i=0;i<25;i++){
        if(i){p.x+=.08*dx;p.y+=.08*dy;}
        stepEnemies(s,dt);
        solid(s,e,p);
        close(Math.hypot(p.x-e.x,p.y-e.y),e.radius+p.radius);
      }
    }
  }
});

for(const room of ["smash","smash_cap"])test(room+" • seals lock out melee through warning, activation and recovery",()=>{
  const {s,e,p}=arena(room);
  e.rootTimer=1;
  const tick=()=>{stepEnemies(s,dt);stepHazards(s);};
  tick();
  const bolts=()=>s.hazards.filter(h=>h.bolt);
  assert.equal(bolts().length,2);
  assert.equal(bolts()[0].y,bolts()[1].y);
  p.y=e.y+1.4;
  for(let t=1;t<111;t++){
    tick();
    assert.notEqual(e.mode,"attack");
    assert.equal(bolts().length,t<80?2:0);
  }
  tick();assert.equal(e.mode,"attack");
  assert.deepEqual(s.events.filter(v=>v.type.startsWith("warden")).map(v=>v.attack),["seal","seal","melee"]);
  e.rootTimer=1;tick();
  assert.equal(bolts().length,0);
});

test("Twin Cellars • a wall rotates the volley, an enclosed player is never targeted",()=>{
  const {s,e,p}=arena();
  p.x=e.x+4;p.y=e.y;
  s.colliders.push(...[-1,1].map(sign=>({x:p.x,y:p.y+sign,w:3,h:.5})));
  e.rootTimer=1;
  stepEnemies(s,dt);
  const marks=s.hazards.filter(h=>h.bolt);
  assert.equal(marks.length,2);assert.equal(marks[0].x,marks[1].x);
  const other=arena();
  other.e.rootTimer=1;
  other.s.colliders.push(...[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:other.p.x+x,y:other.p.y+y,w:.6,h:.6})));
  stepEnemies(other.s,dt);
  assert.ok(!other.s.hazards.some(h=>h.bolt));
});

for(const drained of [false,true])test("Glowcap • alternating echo has two frozen warnings, drainage "+drained,()=>{
  const {s,p,e,g}=arena("smash_cap");
  assert.ok(s.hazards.some(h=>h.source?.kind==="pool"));
  if(drained){
    useDevice(s,g,s.interactables.find(t=>t.id==="cap_off"));
    tickMechanisms(s,g);
    assert.ok(!s.hazards.some(h=>h.source?.kind==="pool"));
  }
  const bolts=()=>s.hazards.filter(h=>h.bolt);
  const tick=()=>{stepEnemies(s,dt);stepHazards(s);};
  const x=p.x;
  e.rootTimer=1;e.hp=12;
  tick();assert.equal(bolts().length,3);
  for(let i=1;i<111;i++)tick();
  p.x=x+2;e.rootTimer=1;
  tick();
  for(const target of [x+2,x]){
    const [h]=bolts();
    assert.deepEqual([bolts().length,h.x,h.delay,h.life,h.t],[1,target,54,22,1]);
    p.x=x-2;
    for(let i=1;i<76;i++){
      tick();assert.equal(h.x,target);assert.notEqual(e.mode,"attack");
    }
    assert.equal(bolts().length,0);
    if(target!==x)tick();
  }
  assert.equal(e.rest,40);
  for(let i=0;i<40;i++)tick();
  assert.equal(e.rest,0);
  e.rootTimer=1;tick();
  assert.equal(bolts().length,3);
  assert.equal(s.events.filter(v=>v.type==="wardenWarning").length,4);
  assert.equal(s.events.filter(v=>v.type==="wardenImpact").length,3);
  assert.ok(!s.events.some(v=>v.type==="wardenSteam"));
});

test("Rattletrack • committed charge, honest recovery and independent flank steam",()=>{
  for(const outcome of ["miss","guard","hit"]){
    const {s,p,e,g}=arena("smash_rail");
    useDevice(s,g,s.interactables.find(t=>t.id==="rail_off"));
    tickMechanisms(s,g);assert.ok(g.get("rail_off"));
    p.y=e.y+3;
    const tick=()=>stepEnemies(s,dt);
    tick();
    assert.ok(e.duelCommit);
    assert.equal(hurtEnemy(e,p.x,p.y,{knockMul:3.5,stunBonus:32}),"planted");
    assert.ok(!s.events.some(v=>v.type==="t5Charge"));
    const y=e.y;
    for(let i=0;i<38;i++)tick();
    assert.equal(e.y,y);
    if(outcome==="miss")p.x+=3;
    if(outcome==="guard")Object.assign(p,{blocking:true,guardT:15});
    tick();close(e.y-y,.3);
    for(let i=1;i<10;i++)tick();
    assert.equal(e.duelOpening,outcome!=="hit");
    if(outcome==="guard")assert.equal(p.guard,4);
    if(outcome==="hit")assert.equal(p.hp,4);
    if(outcome==="miss"){
      const flank=s.hazards.filter(h=>h.source?.guardian===e.id);
      assert.equal(flank.length,2);
      assert.ok(flank.every(h=>h.delay===42 && h.life===28 && !h.source.off));
    }
    tick(); // enemyPhase displays the tick just resolved.
    assert.equal(enemyPhase(e).phase,"recovery");
    const end=outcome==="hit"?66:94;
    for(let i=e.t;i<end-1;i++)tick();
    assert.equal(e.t,end-1);
    tick();assert.equal(e.mode,"chase");
  }
});

test("Smash • all thousand seeds retain their floors, visitor rotation, jobs and boss health",()=>{
  const routes=new Set(),jobs=new Set(),visitors=new Set();
  for(let seed=0;seed<1000;seed++){
    const rooms=Object.values(smashRegistry(seed)).map(roomForCombatProfile);
    const [first]=rooms;
    assert.deepEqual(rooms.map(r=>r.plan.chambers.length),[10,12,12]);
    assert.deepEqual(rooms.map(r=>r.enemies.filter(e=>e.boss).map(e=>e.hp)),[[20],[18],[26]]);
    const guests=new Set(rooms.flatMap(r=>r.npcs.map(n=>n.id)));
    assert.equal(guests.size,6);
    for(const id of guests)visitors.add(id);
    routes.add(first.plan.passages.map(p=>p.a+p.b).join(","));
    jobs.add(first.plan.job.id);
  }
  assert.deepEqual([routes.size,visitors.size,jobs.size],[48,6,4]);
});

test("Twin Cellars • centerline shove, kill, approach and claim the unlocked stairs once",()=>{
  const {s,e,p,g}=arena();
  p.y=22;
  const walk=(moveY,attack=false)=>{
    tickMechanisms(s,g);
    step(s,{moveX:0,moveY,press:attack?{action:"attack",moveX:0,moveY}:null},dt);
    solid(s,p,e);
  };
  for(let i=0;i<250 && e.y>7.2;i++)walk(-1);
  for(let i=0;i<12;i++)walk(-1);
  assert.ok(e.y<=7.2);
  assert.equal(e.x,p.x);
  assert.equal(e.hp,20);
  assert.ok(!g.get("smash_win"));
  for(let i=0;i<6;i++)walk(1);
  for(let i=0;i<510 && e.hp>0;i++)walk(-1,i%6===0);
  assert.ok(e.hp<=0 && p.hp>0);
  for(let i=0;i<40;i++)walk(-1);
  const chest=findInteractable(s)?.target;
  assert.equal(chest?.id,"smash_done");
  const stairs=s.room.exits.find(exit=>exit.id==="Down");
  assert.ok(g.get("smash_win") && !g.matches(stairs.when));
  useDevice(s,g,chest);
  assert.ok(g.matches(stairs.when));
  const flags=g.snapshot();
  useDevice(s,g,chest);
  assert.deepEqual(g.snapshot(),flags);
});

test("Twin Cellars • each shutoff cancels only its linked warnings without adding a seal",()=>{
  for(const off of ["west_off","east_off"]){
    const {s,g,e}=arena();
    e.hp=9;
    const outlets=s.room.emitters.filter(h=>h.guardian===e.id);
    for(const h of outlets){
      s.tick=h.period-h.offset;
      tickMechanisms(s,g);
    }
    assert.equal(outlets.length,6);
    assert.ok(outlets.every(source=>s.hazards.some(h=>h.source===source)));
    e.rootTimer=1;
    stepEnemies(s,dt);
    const marks=s.hazards.filter(h=>h.bolt);
    assert.equal(marks.length,3);
    useDevice(s,g,s.interactables.find(t=>t.id===off));
    tickMechanisms(s,g);
    for(const source of outlets)assert.equal(s.hazards.some(h=>h.source===source),source.off!==off);
    assert.deepEqual(s.hazards.filter(h=>h.bolt),marks);
  }
});

test("Glowcap • losing sight cancels the pending echo and preserves the committed strike",()=>{
  const {s,e,p}=arena("smash_cap");
  e.hp=12;e.rootTimer=1;e.previousSeal={x:p.x-2,y:p.y};
  stepEnemies(s,dt);stepHazards(s);
  assert.ok(e.echo);
  const first=s.hazards.find(h=>h.bolt);
  s.gates.push({id:"barrier",x:e.x,y:e.y+2,w:4,h:.4,open:false});
  stepEnemies(s,dt);stepHazards(s);
  assert.equal(e.echo,null);
  assert.ok(s.hazards.includes(first));
  s.gates.at(-1).open=true;
  for(let i=0;i<114;i++){
    stepEnemies(s,dt);stepHazards(s);
    assert.ok(!s.hazards.some(h=>h.bolt&&h!==first));
    assert.notEqual(e.mode,"attack");
  }
  assert.equal(s.events.filter(ev=>ev.type==="wardenImpact").length,1);
});

test("Twin Cellars • a player touching masonry can still escape a telegraph",()=>{
  const {s,p,e}=arena();
  s.colliders.push({x:p.x+1+p.radius,y:p.y,w:2,h:6});
  e.rootTimer=1;
  stepEnemies(s,dt);
  assert.ok(s.hazards.some(h=>h.bolt));
  for(let i=0;i<26;i++)step(s,{moveX:0,moveY:1},dt);
  for(let i=0;i<56;i++)step(s,{moveX:0,moveY:0},dt);
  assert.equal(p.hp,p.maxHp);
  assert.equal(s.events.filter(ev=>ev.type==="wardenImpact").length,1);
});

test("Rattletrack • the cutoff stops an armed cart and clears live outlet warnings",()=>{
  for(const off of [false,true]){
    const {s,g,p,e}=arena("smash_rail");
    const vent=s.room.emitters.find(h=>h.guardian===e.id);
    s.tick=vent.period-vent.offset;
    tickMechanisms(s,g);
    assert.ok(s.hazards.some(h=>h.source===vent));
    if(off)useDevice(s,g,s.interactables.find(t=>t.id==="rail_off"));
    const cart=s.room.plan.carts.find(c=>c.y===18);
    s.tick=cart.period+66-cart.offset;
    p.x=cart.end;p.y=cart.y;
    tickMechanisms(s,g);
    assert.equal(p.hp,off?p.maxHp:p.maxHp-1);
    assert.equal(s.hazards.some(h=>h.source===vent),!off);
  }
});

test("Rattletrack • cloud and Slam do damage without displacing a committed Foreman",()=>{
  for(const name of ["farty","mike"]){
    const {s,p,e}=arena("smash_rail",name);
    p.y=e.y+1.8;
    const start=e.y;
    step(s,{moveX:0,moveY:0},dt);
    assert.ok(e.duelCommit);
    step(s,{moveX:0,moveY:0,press:{action:"splash",moveX:0,moveY:-1}},dt);
    for(let i=0;i<30;i++)step(s,{moveX:0,moveY:0},dt);
    close(e.hp,18-expected[name][0]);
    assert.equal(e.y,start);
    assert.equal(e.mode,"attack");
    assert.equal(s.events.filter(ev=>ev.type==="duelResist").length,1);
  }
});

test("Rattletrack • a held guard still blocks after tick 15 but loses the long opening",()=>{
  for(const guardT of [15,16]){
    const {s,p,e}=arena("smash_rail");
    p.y=e.y+1.6;
    for(let i=0;i<39;i++)stepEnemies(s,dt);
    Object.assign(p,{blocking:true,guardT});
    stepEnemies(s,dt);
    assert.equal(p.hp,p.maxHp);
    assert.equal(p.guard,4);
    assert.equal(e.duelOpening,guardT===15);
  }
});
