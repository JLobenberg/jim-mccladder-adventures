import test from "node:test";
import { guildRoute } from "./guildRoute.js";
import assert from "node:assert/strict";
import { checkSheet } from "../tools/check-assets.mjs";
import { decodePng } from "../tools/png.mjs";
import { readFileSync } from "node:fs";
import { guildOfTheFlatus as guild } from "../src/data/world/guildOfTheFlatus.js";
import { campaignById } from "../src/data/campaigns.js";
import { templateRegistry } from "../src/data/world/dungeonTemplates.js";
import { createState, step, createLoadout, respawn, activeColliders, findInteractable, countOf, upgradeMug } from "../src/sim/index.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { traceWind, turnWind } from "../src/sim/guild.js";
import { createStory } from "../src/story/story.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { floorMap } from "../src/ui/floorMap.js";

const [room]=guild.rooms;
const circuits=room.guild.networks;
const net=id=>circuits.find(n=>n.id===id);
const steps=[[1,0],[-1,0],[0,1],[0,-1]];
const both={gf_west:true,gf_east:true,left:true,right:true};

function start(flags={}) {
  const s=createState(roomForCombatProfile(room)), story=createStory({...guild.initial,...flags});
  s.player.loadout=createLoadout(3);
  installMechanisms(s,story);
  function tick(intent={},n=1) {
    for(let i=0;i<n;i++) {
      tickMechanisms(s,story);
      step(s,{moveX:0,moveY:0,...intent},1/60);
      for(const g of s.gates) g.open=!!story.get(g.openWhen);
    }
  }
  const put=(x,y,dx=0,dy=-1)=>Object.assign(s.player,{x,y,prevX:x,prevY:y,facing:{x:dx,y:dy},aim:{x:dx,y:dy}});
  const use=id=>useDevice(s,story,s.interactables.find(o=>o.id===id));
  tick();
  return {s,story,tick,put,use};
}

test("temporary menu entry, early map, secret labels and native sprite grids",()=>{
  const campaign=campaignById(guild.id);
  assert.ok(campaign.development && campaign.template && campaign.sessionOnly);
  assert.equal(campaign.label,"Guild of the Flatus");
  assert.deepEqual(Object.keys(templateRegistry(guild.id)),[room.id]);
  const {s,story}=start(),map=floorMap(story,s);
  assert.match(map,/Great Organ/);
  assert.doesNotMatch(map,/Gallery|Hush|Waiting/);
  for(const name of ["ma","tuba","pan"]) {
    const png=readFileSync("assets/sprites/guild/"+name+".png");
    assert.deepEqual(checkSheet(decodePng(png),{cols:8,rows:4,frameW:32,frameH:40},name),{errors:[],warnings:[]});
  }
});

// Enumerate the complete orbit. Check that every edge has an inverse
// (three further quarter turns), even with paired gears. Thus every
// reachable configuration can still reach a solution without a reset.
function search(n,seed,goal=result=>result.solved) {
  const knobs=n.parts.filter(p=>p.shape.length>1);
  const serial=f=>knobs.map(p=>f[p.turn]||0).join("");
  const queue=[[seed,""]],seen=new Set();
  let path;
  for(const [flags,moves] of queue) {
    const key=serial(flags);
    if(seen.has(key)) continue;
    seen.add(key);
    if(goal(traceWind(n,flags))) path??=moves;
    for(const p of knobs) {
      const next={...flags,...turnWind(n,flags,p.key)};
      queue.push([next,moves+p.key]);
      let f=next;
      for(let i=0;i<3;i++) f={...f,...turnWind(n,f,p.key)};
      assert.equal(serial(f),key);
    }
  }
  return path;
}
test("all reachable turns are reversible, with two independent feeds required",()=>{
  const answers={foyer:1,fork:6,west:9,twins:5,east:6,booth:5,organ:9,hall:4};
  for(const n of circuits) assert.equal(search(n,both)?.length,answers[n.id],n.id);
  for(const flags of [{},{gf_west:true},{gf_east:true}]) assert.equal(search(net("organ"),flags),undefined);
  assert.ok(search(net("booth"),{},f=>f.secret));
});

// Flood only tile centres clear of the actual collision boxes, including
// fittings, closed gates and the moving player's .4 tile radius.
function reachable(s) {
  const walls=activeColliders(s),tiles=new Set(), queue=[[56.5,88.5]];
  for(const [x,y] of queue) {
    if(tiles.has(x+","+y) || walls.some(b=>resolveCircleAabb({x,y},.4,b))) continue;
    tiles.add(x+","+y);
    for(const [dx,dy] of steps) queue.push([x+dx,y+dy]);
  }
  return (x,y)=>tiles.has(x+","+y);
}
test("both wing orders, resets, shortcuts, secrets and final reward have walkable approaches",()=>{
  for(const order of [["fork","clean","west","twins","east"],["twins","east","fork","clean","west"]]) {
    const {s,story,tick}=start();
    for(const id of ["foyer",...order,"organ","bow","crack","tea","gallery"]) {
      const can=reachable(s);
      assert.ok(!can(56.5,5.5) || story.get("gf_bow"));
      if(!story.get("gf_organ")) assert.ok(!can(56.5,24.5));
      if(id==="clean") assert.ok(can(10.5,33.5));
      for(const n of circuits.filter(n=>n.id===id)) {
        const reset=s.interactables.find(i=>i.device.network===id);
        if(reset) assert.ok(steps.some(([x,y])=>can(Math.floor(reset.x)+.5+x,Math.floor(reset.y-.5)+.5+y)),id);
        for(const p of n.parts.filter(p=>p.shape.length>1)) {
          if(id==="west" && p.key==="d") assert.ok(can(p.x,19.5));
          else assert.ok(steps.some(([dx,dy])=>can(p.x+dx,p.y+dy)),id+p.key);
        }
      }
      story.apply({["gf_"+id]:true});tick();
    }
    const can=reachable(s);
    for(const c of room.plan.chambers) {
      const [l,t,r,b]=c.rect;
      assert.ok(Array.from({length:(r-l)*(b-t)},(_,j)=>can(l+j%(r-l)+.5,t+Math.floor(j/(r-l))+.5)).some(Boolean),c.id);
    }
    for(const o of s.interactables) {
      let accessible=false;
      for(let x=Math.floor(o.x)-2;x<=o.x+2;x++) for(let y=Math.floor(o.y)-2;y<=o.y+2;y++) {
        if(!can(x+.5,y+.5)) continue;
        for(const [dx,dy] of steps) {
          Object.assign(s.player,{x:x+.5,y:y+.5,facing:{x:dx,y:dy}});
          if(findInteractable(s)?.target===o) accessible=true;
        }
      }
      assert.ok(accessible,o.id);
    }
  }
});

function knock(game,n,key,range=1) {
  const p=n.parts.find(p=>p.key===key);
  const spot=steps.find(([dx,dy])=>!activeColliders(game.s).some(b=>
    resolveCircleAabb({x:p.x-dx*range,y:p.y-dy*range},.4,b)) && (range===1||dy===-1));
  assert.ok(spot,n.id+key);
  const [dx,dy]=spot;
  game.put(p.x-dx*range,p.y-dy*range,dx,dy);
  game.tick(range>1?{ranged:true}:{attack:true});
  game.tick({},range>1?108:27);
}
test("physical tankard and ranged replay, pre-aligned organ, resets and the private box",()=>{
  const game=start({gf_clean:true});
  for(const id of ["foyer","organ","fork","twins","booth","west","east"]) {
    const n=net(id);
    const path=search(n,both);
    for(const k of path) knock(game,n,k,id==="west" && k==="d"?4:1);
    if(id==="organ") assert.equal(game.story.get(n.flag),false);
    else assert.equal(game.story.get(n.flag),true,id);
    if(id==="booth") {
      game.use("reset_booth");
      for(const k of search(n,{},f=>f.secret)) knock(game,n,k);
      assert.ok(game.story.get("gf_gallery") && game.story.get("gf_booth"));
    }
  }
  assert.equal(game.story.get("gf_organ"),true);
  game.use("reset_organ");
  assert.ok(game.story.get("gf_organ"));
  assert.ok(!traceWind(net("organ"),game.story.snapshot()).solved);
});

for(const role of ["pan","tuba"]) test(role+" warning, actual damage, sidestep and melee",()=>{
  for(const dodge of [false,true]) {
    const {s,tick,put}=start();
    const e=s.enemies.find(e=>e.guildRole===role);
    s.enemies=s.enemies.filter(o=>o===e || o.guildRole==="ma");
    put(e.x,e.y+5);
    tick({},24);
    const marks=s.hazards.filter(h=>h.source?.guardian===e.id);
    assert.equal(marks.length,role==="pan"?1:4);
    const h=marks[0];
    put(h.x,h.y);
    tick({},h.delay-h.t-18);
    tick(dodge?{moveX:-1}:{},18);
    assert.equal(s.player.hp,5);
    tick();
    assert.equal(s.player.hp,dodge?5:4);
    assert.equal(s.events.filter(ev=>ev.type==="guildSound").length,1);
  }
  const {s,tick,put}=start();
  const e=s.enemies.find(e=>e.guildRole===role);
  s.enemies=s.enemies.filter(o=>o===e || o.guildRole==="ma");
  put(e.x,e.y+1.1);
  const windup=role==="pan"?34:24;
  tick({},windup+1);
  assert.equal(s.player.hp,5);
  tick();
  assert.equal(s.player.hp,4);
});

test("Ma Bríd cannot be brute forced. Retry restores the hall and all three verses lead to supper",()=>{
  const game=start({gf_organ:true}),{s,tick,put,story,use}=game;
  put(56,34);tick();respawn(s);tick();
  assert.equal(s.player.y,34);
  const ma=s.enemies.find(e=>e.guildRole==="ma");
  for(const [phase,moves] of [[1,"bb"],[2,"ee"],[3,"bbee"]]) {
    put(56,18.5);tick({attack:true});tick({},26);
    assert.equal(ma.hp,(4-phase)*8);
    assert.equal(ma.verse,phase);
    for(const k of moves) knock(game,net("hall"),k);
    assert.ok(ma.exposed);
    assert.equal(s.hazards.filter(h=>h.source?.guardian===ma.id).length,0);
    put(56,18.5);
    for(let j=0;j<4;j++) {tick({attack:true});tick({},26);}
    assert.equal(ma.hp,(3-phase)*8);
  }
  assert.ok(story.get("gf_bow"));
  use("gf_done");use("gf_done");
  assert.equal(countOf(s.player.inventory,"corkscrew_token"),1);
  assert.equal(story.get("schnitzel_coin"),35);
  assert.ok(story.get(room.dungeon.completion));
});

test("walk from spawn to supper using only game controls",()=>{
  const {s,story,tick,use}=start();
  for(const action of guildRoute(s,story)) {
    if(action.interact) use(findInteractable(s).target.id);
    if(!action.shot) tick(action);
    assert.ok(!s.player.defeated,"Down at "+[s.player.x,s.player.y]);
  }
  assert.ok(story.get(room.dungeon.completion));
});

test("optional walls break, gallery parts work in existing recipes and loot never duplicates",()=>{
  const {s,story,put,tick,use}=start();
  for(const [x,y,dx,dy,flag] of [[45.7,84.5,-1,0,"gf_crack"],[6.5,26.7,0,-1,"gf_tea"]]) {
    put(x,y,dx,dy);
    tick({attack:true});tick({},28);
    assert.ok(story.get(flag));
  }
  use("gf_hops");
  assert.ok(story.get("drink_ipa"));
  use("gf_ticket");use("gf_ticket");
  const inv=s.player.inventory;
  assert.equal(countOf(inv,"oak_stave"),2);
  let mug="wooden_tankard";
  const ctx={equippedMug:()=>mug,equipMug:m=>mug=m,mugName:m=>m,flagOn:story.get};
  for(const item of ["brass_tap","oak_stave"]) assert.ok(upgradeMug(inv,item,ctx).ok);
  assert.equal(mug,"royal_keg_mug");
  assert.equal(countOf(inv,"oak_stave"),0);
});

test("missing a verse relocks the shield, rewinds both knobs and permits another try",()=>{
  const game=start({gf_organ:true}),{s,story,tick,put}=game;
  const ma=s.enemies.find(e=>e.guildRole==="ma");
  put(56,20);tick({},60);
  const cloud=s.hazards.find(h=>h.source?.guardian===ma.id);
  assert.ok(cloud);
  tick({},cloud.delay-cloud.t);assert.equal(s.player.hp,5);
  tick();assert.equal(s.player.hp,4);
  tick({},15);
  for(let j=0;j<2;j++) knock(game,net("hall"),"b");
  put(56,18.5);tick({attack:true});tick({},330);
  assert.equal(ma.hp,22);
  assert.ok(!ma.exposed && ma.armor===0);
  assert.equal(story.get("gf_hall_b"),0);
  for(let j=0;j<2;j++) knock(game,net("hall"),"b");
  assert.ok(ma.exposed);
});
