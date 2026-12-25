import test from "node:test";
import {combatCues} from "../src/audio/sfx.js";
import {staffFrame} from "../src/render/anim.js";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fighterById,fighters,portrait} from "../src/data/smashFighters.js";
import {smashRegistry} from "../src/data/world/smashRun.js";
import {createState,createLoadout,step,snapshot,respawn} from "../src/sim/index.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {equipFighter} from "../src/sim/smashCombat.js";
import {guardCapacity} from "../src/sim/attacks.js";

function run(id){
  const f=fighterById(id);
  const s=createState(roomForCombatProfile(smashRegistry(112,f).smash));
  s.player.loadout=createLoadout(3);
  equipFighter(s.player,f);
  return s;
}
const advance=(s,buttons={})=>step(s,{moveX:0,moveY:0,...buttons},1/60);

test("All five Smash kits have walking, portrait and ten-frame area art and survive retry",()=>{
  assert.equal(fighters.length,5);
  for(const f of fighters){
    const s=run(f.id);
    for(const [path,w,h] of [[portrait(f),32,32],["assets/sprites/"+f.sprite+".png",120,128],
      ["assets/sprites/smash/"+f.id+"-burst.png",960,96]]){
      const png=readFileSync(path);
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h]);
    }
    for(const room of Object.values(smashRegistry(112,f)))for(const npc of room.npcs){
      const first=room.conversations[npc.id].variants[0];
      const reply=(first.lines || first.cycle[0])[1];
      assert.equal(reply.speaker,f.name);
      assert.ok(reply.text);
    }
    const host=s.room.npcs[0];
    assert.equal(s.room.conversations[host.id].variants[0].lines[1].speaker,f.name);
    s.player.hp=0;
    respawn(s);
    assert.equal(s.player.hp,f.hearts);
    assert.equal(s.player.fighter.id,f.id);
  }
});

test("Poot follows Farty, hits new arrivals once, respects walls and spends one cast",()=>{
  const s=run("farty"),p=s.player,fill=p.loadout.fill;
  const targets=[-2,5,-2].map((dx,i)=>({id:"probe"+i,x:p.x+dx,y:p.y+(i===2?1.7:0),radius:.2,hp:10}));
  s.targets=targets;
  s.gates.push({id:"cover",x:p.x-1,y:p.y+.85,w:.4,h:.6,open:false});
  const enemy=s.enemies.find(e=>e.kind==="grunt");
  Object.assign(enemy,{x:p.x,y:p.y+2,hp:10,zone:null});
  const start=p.x;
  let active=0;
  for(let i=0;i<68;i++){
    advance(s,{splash:i===0,moveX:1});
    const {attack,cloud}=snapshot(s).player;
    const a=cloud || attack;
    if(a?.phase==="active"){
      active++;
      assert.equal(a.hitbox.x,p.x);
      assert.ok(a.hitbox.r>3);
    }
    if(i===6){
      assert.ok(enemy.hp<10);
      assert.ok(enemy.stunMax>=32);
      assert.equal(targets[1].hp,10);
    }
  }
  assert.equal(active,48);
  assert.ok(p.x>start+3);
  assert.equal(p.loadout.fill,fill-2);
  assert.equal(s.events.filter(e=>e.type==="splash").length,1);
  assert.ok(targets[0].hp<10);
  assert.equal(targets[0].hp,targets[1].hp);
  assert.equal(targets[2].hp,10);
  assert.equal(s.events.filter(e=>e.type==="hit" && e.id==="probe0").length,1);
});

test("Melvin restores guard, Mike trades speed for damage and Mix rolls all three brews",()=>{
  const m=run("melvin");
  m.player.guard=0;
  for(let i=0;i<7;i++)advance(m,{splash:!i});
  assert.equal(m.player.guard,guardCapacity(m.player));
  const jack=run("jack"), mike=run("mike");
  advance(jack,{attack:true});advance(mike,{attack:true});
  assert.equal(mike.player.attack.damage,2*jack.player.attack.damage);
  assert.ok(mike.player.cooldowns.tankard>30);
  const results=new Set();
  for(let tick=0;tick<12;tick++){
    const s=run("mark");
    s.tick=tick;s.player.hp=2;
    for(let i=0;i<7;i++)advance(s,{splash:!i});
    const a=s.player.attack;
    results.add(a.brew);
    if(a.brew==="Cure")assert.equal(s.player.hp,3);
    if(a.brew==="Bog mist")assert.ok(a.radius>3);
    if(a.brew==="Firewater")assert.ok(a.damage>jack.player.attack.damage);
  }
  assert.equal(results.size,3);
});

test("Poot can hit a late arrival during melee, then clears on retry",()=>{
  const s=run("farty"),p=s.player;
  for(let i=0;i<24;i++)advance(s,{splash:i===0});
  assert.ok(p.cloud && !p.attack);
  const target={id:"late",x:p.x+2,y:p.y,radius:.1,hp:10};
  s.targets=[target];
  advance(s,{attack:true});
  assert.equal(p.attack.kind,"tankard");
  assert.equal(target.hp,7.6);
  assert.ok(p.cooldowns.splash>0);
  advance(s);
  assert.equal(target.hp,7.6);
  respawn(s);
  assert.ok(!p.cloud);
});

test("Heavy melee delays contact, Foam catches swarmers and Hop oil buffs Blast",()=>{
  const mike=run("mike"),jack=run("jack");
  for(let i=0;i<7;i++)for(const s of [mike,jack])advance(s,{attack:i===0});
  assert.equal(snapshot(jack).player.attack.phase,"active");
  assert.equal(snapshot(mike).player.attack.phase,"windup");
  for(let i=0;i<6;i++)advance(mike);
  assert.equal(snapshot(mike).player.attack.phase,"active");
  const foam=run("jack");
  advance(foam,{splash:true});
  assert.ok(Math.abs(foam.player.attack.damage-1.8)<1e-9);
  const plain=run("jack"),oil=run("jack");
  oil.player.hopOil=true;
  for(const s of [plain,oil])advance(s,{ranged:true});
  assert.equal(oil.player.attack.damage,plain.player.attack.damage+1);
});

test("Farty's staff follows the locked Smack octant and only contacts on the six live ticks",()=>{
  const png=readFileSync("assets/sprites/smash/farty-staff.png");
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[20*64,8*64]);
  const directions=[[0,1],[0,-1],[-1,0],[1,0],[1,1],[-1,1],[1,-1],[-1,-1]];
  directions.forEach(([x,y],row)=>{
    const s=run("farty"),p=s.player;
    const len=Math.hypot(x,y);
    const target=(sign)=>({id:"probe"+sign,x:p.x+sign*x/len,y:p.y+sign*y/len,radius:.1,hp:10});
    const front=target(1),back=target(-1);
    s.targets=[front,back];
    const seen=[];
    for(let tick=0;tick<26;tick++){
      advance(s,{attack:tick===0,moveX:tick?-x:x,moveY:tick?-y:y});
      const a=snapshot(s).player.attack;
      if(!a)break;
      const frame=staffFrame(a,0,(row+1)%4);
      assert.equal(frame.row,row);
      assert.equal(frame.col>=7 && frame.col<=9,!!a.hitbox);
      if(a.hitbox)seen.push(frame.col);
      assert.equal(back.hp,10);
      if(tick<6)assert.equal(front.hp,10);
    }
    assert.deepEqual(seen,[7,7,8,8,9,9]);
    assert.equal(front.hp,8.4);
  });
  assert.deepEqual(staffFrame(null,4,2),{col:4,row:2});
});

test("Wind Blast charges, releases on the projectile tick and lands in each aimed direction",()=>{
  for(const [file,w,h] of [["wind-gust",96,24],["wind-break",180,36]]){
    const png=readFileSync("assets/sprites/smash/"+file+".png");
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h]);
  }
  const directions=[[0,1],[0,-1],[-1,0],[1,0],[1,1],[-1,1],[1,-1],[-1,-1]];
  directions.forEach(([x,y],row)=>{
    const s=run("farty"),p=s.player,fill=p.loadout.fill;
    const len=Math.hypot(x,y),shotDirection={x:x/len,y:y/len};
    const target={id:"probe",x:p.x+2*x/len,y:p.y+2*y/len,radius:.15,hp:10};
    s.targets=[target];
    const poses=new Set();
    for(let t=0;t<25;t++){
      advance(s,{press:t===0?{action:"ranged",shotDirection}:null});
      const {attack}=snapshot(s).player;
      if(attack){
        const frame=staffFrame(attack,0,0);
        assert.equal(frame.row,row);
        poses.add(frame.col);
        if(t<8)assert.equal(s.projectiles.length,0);
        if(t===8){
          assert.equal(frame.col,16);
          assert.equal(s.projectiles.length,1);
          assert.equal(s.projectiles[0].dx,shotDirection.x);
          assert.equal(s.projectiles[0].dy,shotDirection.y);
        }
      }
    }
    assert.deepEqual([...poses],[13,14,15,16,17,18,19]);
    assert.equal(p.loadout.fill,fill);
    assert.ok(p.cooldowns.spill>0);
    assert.equal(target.hp,8.3);
    assert.ok(s.fx.some(f=>f.type==="splash"));
  });
});

test("One Poot release sound per cast, including a follow-up attack during the cloud",()=>{
  const s=run("farty"),cues=[];
  for(let i=0;i<70;i++){
    advance(s,{splash:i===0,attack:i===25});
    cues.push(...combatCues(s.events.splice(0)));
  }
  assert.equal(cues.filter(c=>c==="splash").length,1);
  assert.equal(readFileSync("assets/audio/sfx/farty-pants/smash-raspberry.wav").toString("ascii",0,4),"RIFF");
});
