import test from "node:test";
import {readFileSync} from "node:fs";
import {loadUnderworksArt} from "../src/render/underworksArt.js";
import assert from "node:assert/strict";
import {fighters} from "../src/data/smashFighters.js";
import {smashCampaign} from "../src/data/world/dungeonSmash.js";
import {smashRegistry,smashResults} from "../src/data/world/smashRun.js";
import {roomPool} from "../src/data/world/smashRooms.js";
import {makeSave,sanitizeSave} from "../src/save/save.js";
import {createStory} from "../src/story/story.js";
import {createState,createLoadout} from "../src/sim/index.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {equipFighter} from "../src/sim/smashCombat.js";
import {installMechanisms,tickMechanisms,useDevice} from "../src/sim/mechanisms.js";
import {findInteractable,objectBox} from "../src/sim/interact.js";
import {walkable} from "./walkable.js";

const challenges=r=>r.plan.chambers.flatMap(c=>c.challenge||[]);
const deck=world=>Object.values(world).flatMap(challenges);
function start(r,f,story){
  const s=createState(roomForCombatProfile(r));
  s.player.loadout=createLoadout(3);
  equipFighter(s.player,f);
  installMechanisms(s,story);
  tick(s,story);
  return s;
}
function tick(s,story,n=1){
  for(let i=0;i<n;i++)tickMechanisms(s,story);
  for(const g of s.gates)g.open=!!story.get(g.openWhen);
}
test("Five unique caches, independent of route, contract, boss, kit and prior checkpoints",()=>{
  const deals=new Set(),seen=new Set();
  for(let seed=0;seed<80;seed++){
    const world=smashRegistry(seed), keys=deck(world).map(c=>c.key);
    assert.equal(keys.length,5);
    assert.equal(new Set(keys).size,5);
    deals.add(keys.join());keys.forEach(k=>seen.add(k));
    const f=fighters[seed%5],current={story:{flags:smashCampaign.initial}};
    assert.deepEqual(deck(smashRegistry(seed,f,current)),deck(world));
    const old=smashRegistry(seed,f,{story:{flags:{smash_round:true,job_0:true}}});
    assert.equal(deck(old).length,0);
    for(const r of Object.values(world)){
      const prev=old[r.id];
      assert.deepEqual(r.plan.job,prev.plan.job);
      assert.deepEqual(r.plan.passages,prev.plan.passages);
      assert.deepEqual(r.exits,prev.exits);
      assert.deepEqual(r.bossReward,prev.bossReward);
      assert.deepEqual(r.enemies.map(e=>e.kind),prev.enemies.map(e=>e.kind));
    }
  }
  assert.deepEqual(seen,new Set(roomPool));
  assert.ok(deals.size>65);
});

function approach(s,t,reach){
  const {x,y}=objectBox(t),before={...s.player};
  try{
    for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0]])for(const d of [1,1.5,2]){
      if(!reach(x+u*d,y+v*d))continue;
      Object.assign(s.player,{x:x+u*d,y:y+v*d,facing:{x:-u,y:-v}});
      if(findInteractable(s)?.target===t)return true;
    }
    return false;
  }finally{Object.assign(s.player,before)}
}
for(const f of fighters)test(f.name+" can reach the controls, retreat points, floor seals and stairs without solving a cache",()=>{
  for(let seed=0;seed<10;seed++)for(const r of Object.values(smashRegistry(seed,f))){
    const story=createStory(smashCampaign.initial),s=start(r,f,story), reach=walkable(s);
    const ids=s.interactables.map(t=>t.id);
    assert.equal(ids.length,new Set(ids).size);
    for(const q of challenges(r)){
      assert.ok(reach(q.x,q.y+3.5),seed+" retreat "+q.key);
      for(const t of s.interactables.filter(t=>t.id.startsWith(q.id)||t.device?.cask?.zone.id===q.id))
        assert.ok(approach(s,t,reach),seed+" "+q.key+" "+t.id);
    }
    for(const t of s.interactables.filter(t=>/^(uw_hook|uw_wheel|rail_key.|cap_key.|job_.)$/.test(t.id))){
      assert.ok(approach(s,t,reach),seed+" "+t.id);
      if(!t.id.startsWith("job"))useDevice(s,story,t);
    }
    tick(s,story);
    const after=walkable(s);
    assert.ok(approach(s,s.interactables.find(t=>t.id===r.dungeon.completion),after),r.id);
    for(const exit of r.exits)assert.ok(after(exit.x,exit.y),exit.id);
  }
});

test("Real puzzle actions, wrong turns, resets, save filtering and single payouts across all seven rooms",()=>{
  const solved=new Set();
  for(const seed of [0,1,3,5]){
    const f=fighters[seed%5],world=smashRegistry(seed,f);
    let story=createStory(smashCampaign.initial);
    for(const r of Object.values(world)){
      let s=start(r,f,story);
      for(const q of challenges(r)){
        const use=(suffix,n=1)=>{
          const t=s.interactables.find(t=>t.id===q.id+suffix);
          assert.ok(t,q.key+" "+suffix);
          const msg=useDevice(s,story,t);
          tick(s,story,n);
          return msg;
        };
        const reload=()=>{
          const saved=makeSave(s,story), room=smashRegistry(seed,f,saved)[r.id];
          const safe=sanitizeSave(saved,room,s.player.maxHp);
          const next=createStory();next.load(safe.story);
          assert.deepEqual(next.snapshot(),story.snapshot());
          story=next;s=start(room,f,story);
        };
        const clue=use("notice");
        assert.ok(clue.length>20);
        assert.equal(use("loot"),clue);
        const coins=Number(story.get("schnitzel_coin"));
        switch(q.key){
          case "cooper":{
            function roll(dx,dy){
              const c=s.casks[0];
              Object.assign(s.player,{x:c.x-dx,y:c.y-dy,facing:{x:dx,y:dy}});
              assert.equal(findInteractable(s)?.target.id,c.id);
              useDevice(s,story,c.use);tick(s,story,55);
            }
            const home=s.casks[0].x;
            roll(-1,0);use("reset");assert.equal(s.casks[0].x,home);
            for(const wall of s.house?.walls||[])assert.ok(s.colliders.includes(wall));
            roll(1,0);reload();roll(0,-1);
            break;
          }
          case "curfew":
            use("moon");assert.ok(!story.get(q.id+"moon"));
            use("ring");use("sun");reload();use("ring");use("moon");break;
          case "midnight":
            use("open");assert.ok(!story.get(q.open));
            use("rail");use("reset");assert.equal(Number(story.get(q.id+"rail")),0);
            use("rail");reload();use("rail");use("rail");use("wind");use("open");break;
          case "organ":
            use("high");use("reset");assert.equal(story.get(q.id+"high"),0);
            use("low");use("low");reload();use("low");use("high");break;
          case "customs":
            use("malt");use("beer");assert.equal(story.get(q.open+"_step"),0);
            use("malt");reload();use("hops");use("beer");break;
          case "embers":
            use(1);use("reset");use(0);reload();use(3);break;
          case "freight":
            use("guest");use("open");assert.ok(!story.get(q.open));
            use("west",25);use("west",25);assert.equal(story.get(q.id+"west"),false);
            use("west",25);reload();use("east",25);use("open");break;
        }
        assert.ok(story.get(q.open),q.key+" "+seed);
        use("loot");reload();use("loot");
        assert.equal(Number(story.get("schnitzel_coin")),coins+2,q.key);
        assert.ok(story.get(q.id+"loot"));
        assert.ok(!story.get("tr_shoves")&&!story.get("wl_tried_fire"));
        solved.add(q.key);
      }
    }
    assert.match(smashResults(world,story,{},seed).at(-1),/Caches 5\/5/);
  }
  assert.deepEqual(solved,new Set(roomPool));
});

test("Afterglow can draw both torch states on an ordinary cellar floor",async t=>{
  t.mock.method(globalThis,"fetch",async url=>({ok:true,json:()=>JSON.parse(readFileSync(url,"utf8"))}));
  const original=globalThis.Image;
  t.after(()=>{if(original)globalThis.Image=original;else delete globalThis.Image});
  globalThis.Image=class {async decode(){}};
  const art=await loadUnderworksArt(2,false);
  for(const state of ["unlit","loop"]){
    const name="torch-"+state;
    assert.doesNotThrow(()=>art.draw({},name,0,0));
    const def=art.defs[name],png=readFileSync(def.image.src);
    assert.equal(png.readUInt32BE(16),def.size[0]*(def.frames||1));
    assert.equal(png.readUInt32BE(20),def.size[1]);
  }
});
