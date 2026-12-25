import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {decodeFloorImage,artFrame,packs,cacheSkins,paintReservoir} from "../src/render/underworksArt.js";
import {ICON_FOR,iconCell} from "../src/data/inventory_icons.js";

import test from "node:test";
import assert from "node:assert/strict";
import {underworks} from "../src/data/world/underworks.js";
import {createState,restoreState,respawn,step,createLoadout} from "../src/sim/index.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {installMechanisms,tickMechanisms,useDevice,checkpointBattle} from "../src/sim/mechanisms.js";
import {makeSave,sanitizeSave} from "../src/save/save.js";
import {createStory} from "../src/story/story.js";
import {walkable} from "./walkable.js";
import {floorMap} from "../src/ui/floorMap.js";
import {testJournalGoal} from "../src/story/journalGuidance.js";
import {cartPose} from "../src/sim/freight.js";

function run(n,save) {
  const s=createState(roomForCombatProfile(underworks.rooms[n-1]));
  const story=createStory(underworks.initial);
  if(save) story.load(save.story);
  installMechanisms(s,story);
  if(save) restoreState(s,sanitizeSave(save,s.room,5));
  function tick() {
    tickMechanisms(s,story);
    for(const g of s.gates) g.open=!!story.get(g.openWhen);
  }
  tick();
  const use=id=>{
    const t=s.interactables.find(t=>t.id===id);
    assert.ok(t,id);
    const result=useDevice(s,story,t);
    tick();
    return result;
  };
  return {s,story,use,tick};
}

test("Receiving Halls: independent wings, no gate bypass, map discovery, safe lift retry",()=>{
  for(const first of ["hook","wheel"]) {
    const {s,use,tick,story}=run(1);
    const access=walkable(s);
    assert.ok(access(26.5,22.5) && access(69,30) && access(48,51) && access(12,56));
    assert.ok(!access(84,23) && !access(76,6) && !access(13,8) && !access(8,75));
    assert.ok(!s.interactables.some(i=>i.id==="uw_hook"));
    assert.doesNotMatch(floorMap(story,s),/Gearworks|Store/);
    use("uw_docs_76");assert.ok(walkable(s)(83,56));
    use("uw_survey");assert.match(floorMap(story,s),/Gearworks/);
    assert.doesNotMatch(floorMap(story,s),/Store/);
    use("uw_crack");use("uw_keeper");
    assert.ok(walkable(s)(13,8) && walkable(s)(8,75));
    const hook=()=>{use("uw_hook_26");assert.ok(walkable(s)(26.5,20));use("uw_hook");};
    const wheel=()=>{for(let i=0;i<4;i++) use("uw_cask");assert.ok(walkable(s)(84,23));use("uw_wheel");};
    (first==="hook"?hook:wheel)();
    assert.ok(!walkable(s)(76,6));
    (first==="hook"?wheel:hook)();
    assert.ok(walkable(s)(76,6));
    Object.assign(s.player,{x:48,y:51});tick();
    respawn(s);tick();
    assert.equal(s.player.y,51);
    const resumed=run(1,makeSave(s,story));
    assert.ok(walkable(resumed.s)(76,6));
    assert.match(use("uw_complete"),/missing/);
  }
});

test("Receiving Halls: strikes reveal one ration, key pocket works at capacity and caches never duplicate",()=>{
  const {s,tick,story,use}=run(1);
  Object.assign(s.player,{x:40,y:70.25,facing:{x:0,y:-1}});
  for(let i=0;i<22;i++) {tick();step(s,{attack:i===0},1/60);}
  assert.equal(story.get("uw_snack"),true);
  assert.equal(s.pickups.filter(p=>p.id==="uw_snack_loot").length,1);
  s.player.inventory.backpack.fill({itemId:"hops",qty:99});
  use("uw_keeper");assert.ok(s.player.inventory.keyItems.includes("uw_keeper_key"));
  use("uw_rations");assert.equal(story.get("uw_rations"),false);
  s.player.inventory.backpack.fill(null);use("uw_rations");use("uw_rations");
  assert.equal(story.get("schnitzel_coin"),5);
});

test("Floor arrivals stay safe and regional encounters cannot wake through the partition",()=>{
  for(const n of [1,2,3]) {
    const {s,tick}=run(n);
    for(let i=0;i<180;i++){tick();step(s,{},1/60);}
    assert.ok(s.enemies.every(e=>e.mode==="idle"),s.room.id);
    assert.equal(s.player.hp,5);
    if(n===1) {
      Object.assign(s.player,{x:76,y:29});
      for(let i=0;i<90;i++){tick();step(s,{},1/60);}
      assert.ok(!s.hazards.some(h=>h.launch));
    }
  }
});

test("Pressure Works: either order, linked drainage, resettable live cargo, no shortcut bypass",()=>{
  for(const westFirst of [true,false]){
    const {s,use,tick,story}=run(2);
    const access=walkable(s);
    for(const [x,y] of [[10,69],[23,66],[16,58],[24,20],[88,32],[85,9],[85,18],[98,21]])
      assert.ok(access(x,y),[x,y].join(","));
    assert.ok(!access(56,10) && !access(56,47) && !access(16,42) && !access(31,31));
    const drain=()=>{
      use("uw_drain");assert.ok(!story.get("uw_drain"));
      use("uw_a");use("uw_reset");
      assert.ok(story.matches(s.room.plan.circuit.initial));
      use("uw_c");use("uw_b");use("uw_a");use("uw_reset");
      assert.ok(story.matches(s.room.plan.circuit.goal));
      use("uw_drain");
      const dry=walkable(s);
      assert.ok(dry(56,47) && dry(16,42) && dry(31,31));
    };
    const weigh=()=>{
      assert.match(use("uw_load_0"),/light/);
      assert.match(use("uw_load_3"),/Overloaded/);
      use("uw_unload");assert.ok(s.blocks.every(b=>b.x===86));
      use("uw_load_1");use("uw_load_1");assert.ok(!s.plates[1].lit);
      use("uw_load_1");use("uw_load_2");use("uw_unload");
      assert.deepEqual(s.plates.map(p=>p.lit),[false,true,true,false]);
      assert.equal(story.get("uw_balance"),true);
    };
    (westFirst?drain:weigh)();assert.ok(!walkable(s)(56,10));
    (westFirst?weigh:drain)();assert.ok(walkable(s)(56,10));
    Object.assign(s.player,{x:56,y:30});tick();
    const after=run(2,makeSave(s,story));
    respawn(after.s);after.tick();
    assert.equal(after.s.player.y,32);
    assert.ok(walkable(after.s)(56,10));
    assert.ok(after.s.blocks[1].x===93 && after.s.blocks[2].x===93);
  }
});

test("carriage collision follows its position, warnings and local shutoff",()=>{
  const {s,tick,use}=run(2);
  const cart=s.room.plan.carts[0];
  assert.ok(cartPose(cart,20,false).warning);
  const at=cartPose(cart,66,false);
  assert.ok(at.armed);
  Object.assign(s.player,{x:at.x,y:at.y});
  s.tick=20;tick();assert.equal(s.player.hp,5);
  s.tick=66;tick();assert.equal(s.player.hp,4);
  use("uw_trap_off");s.player.invuln=0;tick();
  assert.equal(s.player.hp,4);
  assert.ok(!s.hazards.some(h=>h.source.off==="uw_trap_off"));
});

test("Warden: local failure and delayed clue, four accessible switches, optional isolation and checkpoint",()=>{
  const {s,tick,use,story}=run(3);
  const access=walkable(s);
  for(const [x,y] of [[30,29],[49,29],[30,35],[49,35],[12,30],[68.5,32.5]]) assert.ok(access(x,y));
  assert.ok(!access(40,11));
  use("uw_west");use("uw_maintenance");use("uw_east");
  const hint=()=>testJournalGoal({story,room:s.room,kind:"dungeon"}).task;
  use("oath_hook");assert.ok(!hint());
  use("oath_cask");use("oath_bell");assert.ok(hint());
  assert.ok(!story.get("oath_cask") && story.get("uw_east") && story.get("uw_west"));
  for(const symbol of ["cask","hook","wheel","bell"]) use("oath_"+symbol);
  assert.ok(!hint());assert.ok(walkable(s)(40,4));
  Object.assign(s.player,{x:40,y:24});tick();
  s.enemies.find(e=>e.boss).hp=5;
  for(s.tick=1;s.tick<200;s.tick++) tick();
  assert.ok(!s.hazards.length);
  respawn(s);tick();
  assert.equal(s.player.y,24.5);assert.equal(s.enemies.find(e=>e.boss).hp,22);
  assert.ok(walkable(s)(40,4));
});

test("both bosses can fall to the starter glass with a full pack and no shutoffs; seal completes only at lift",()=>{
  for(const n of [2,3]){
    const {s,tick,story}=run(n), boss=s.enemies.find(e=>e.boss);
    s.player.loadout=createLoadout(1);
    s.player.inventory.backpack.fill({itemId:"hops",qty:5});
    Object.assign(s.player,{x:boss.x,y:boss.y+1.52,facing:{x:0,y:-1}});
    for(let i=0;i<3600 && boss.hp>0 && !s.player.defeated;i++){
      const danger=boss.mode==="attack" && boss.t>18 && boss.t<48;
      const threat=s.hazards.some(h=>h.bolt && h.delay-h.t<32 && Math.hypot(h.x-s.player.x,h.y-s.player.y)<1.6);
      const dodge=threat && s.hazards.some(h=>h.delay-h.t<6);
      tick();step(s,{attack:!danger && !threat && i%2===0,block:danger,dodge,moveY:dodge?-1:0},1/60);
    }
    tick();
    assert.equal(boss.hp,0,"boss "+n+" remaining "+boss.hp);
    assert.ok(s.player.inventory.keyItems.includes(s.room.bossReward.item));
    assert.ok(!story.get("uw_complete"));
    const dest=underworks.rooms[0];checkpointBattle(s,story,dest);
    if(n===3) {
      const entry=run(1);
      entry.story.load(story.toJSON());
      entry.use("uw_complete");assert.equal(entry.story.get("uw_complete"),true);
    }
  }
});

const artRoot=new URL("../assets/art-staging/forgotten-underworks/",import.meta.url);
const sprites={};
for(const pack of packs) {
  const {assets}=JSON.parse(readFileSync(new URL(pack+"/manifest.json",artRoot)));
  for(const a of assets) sprites[a.id.slice(6)]={...a,path:new URL(pack+"/"+a.file,artRoot)};
}

test("Underworks native asset dimensions, checksums, cache pairs and inventory icons",()=>{
  for(const a of Object.values(sprites)) {
    const png=readFileSync(a.path);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],a.size,a.id);
    assert.equal(createHash("sha256").update(png).digest("hex"),a.sha256,a.id);
    if(a.frames) assert.deepEqual(a.size,[a.frames*a.frameSize[0],a.frameSize[1]]);
  }
  for(const room of underworks.rooms) for(const o of room.plan.fixtures) {
    const skins=cacheSkins(o.flag);
    if(skins) assert.deepEqual(sprites[skins[0]].size,sprites[skins[1]].size);
  }
  for(const id of ["uw_keeper_key","uw_regulator_key","uw_warden_seal"])
    assert.ok(readFileSync(iconCell(ICON_FOR,id).file).length);
});

test("Underworks gate posts match the open artwork and leave the center clear",()=>{
  for(const room of underworks.rooms) for(const [id,family] of Object.entries(room.plan.doors)) {
    const gate=room.gates.find(g=>g.id===id);
    const {aperture}=sprites["door-"+family+"-open"];
    const jambs=room.barriers.filter(b=>b.kind==="jamb" && b.y===gate.y && Math.abs(b.x-gate.x)<gate.w/2);
    assert.equal(jambs.length,2);
    for(const b of jambs) {
      assert.equal(Math.abs(b.x-gate.x)-b.w/2,aperture/2);
      assert.equal(Math.abs(b.x-gate.x)+b.w/2,gate.w/2);
    }
  }
});

test("Underworks one-shot debris ends while steam and machinery loop on the sim clock",()=>{
  for(const id of ["barrel-break-fx","waterwheel-loop","steam-fx","interlocking-gears-loop"]) {
    const art=sprites[id];
    for(let n=0;n<4;n++) assert.equal(artFrame(art,Math.ceil(n*art.timingMs*.06)),n);
    assert.equal(artFrame(art,Math.ceil(4*art.timingMs*.06)),id==="barrel-break-fx"?null:0);
  }
});

test("Reservoir exposes the same walkway when drained and clears flooded tiles",()=>{
  const ctx={canvas:{width:448,height:288},clearRect(){}};
  const paths=[false,true].map(dry=>{
    const tiles=[];
    paintReservoir(ctx,"pool",dry,{draw(_,name,x,y){
      assert.ok(sprites[name]);
      if(name.includes("walkway")) {
        assert.equal(name,dry?"reservoir-walkway-exposed":"reservoir-walkway-flooded");
        tiles.push([x,y]);
      }
      if(dry) assert.doesNotMatch(name,/deep|shallow|variation/);
    }});
    return tiles;
  });
  assert.ok(paths[0].length);
  assert.deepEqual(...paths);
});

test("floor loading retries a transient decode once and surfaces a persistent failure",async()=>{
  const image={src:"https://example.org/wall.png?v=2",async decode(){
    if(!this.src.includes("retry")) throw Error("transient");
  }};
  await decodeFloorImage(image);
  assert.equal(image.src,"https://example.org/wall.png?v=2&retry=1");
  let attempts=0;
  await assert.rejects(decodeFloorImage({...image,async decode(){attempts++;throw Error("invalid art");}}),/invalid art/);
  assert.equal(attempts,2);
});
