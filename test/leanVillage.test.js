import test from "node:test";
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {buildTrial,stationScene} from "../src/data/goneToIreland/index.js";
import {dressLeanVillage,VILLAGE_W,VILLAGE_H} from "../src/data/goneToIreland/leanVillage.js";
import {createState,indexDefs} from "../src/sim/index.js";
import {findInteractable} from "../src/sim/interact.js";
import {useDevice} from "../src/sim/mechanisms.js";
import {createStory} from "../src/story/story.js";
import {passageOpen} from "../src/story/ledgerCompass.js";
import {walkable} from "./walkable.js";

const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
const make=()=>dressLeanVillage(buildTrial());
const near=(state,walk,target)=>{
  for(let dx=-2;dx<=2;dx+=.5)for(let dy=-2;dy<=2;dy+=.5){
    const x=Math.round(target.x*2)/2+dx,y=Math.round(target.y*2)/2+dy;
    if(!walk(x,y))continue;
    Object.assign(state.player,{x,y});
    for(let i=0;i<8;i++){
      state.player.facing={x:Math.cos(i*Math.PI/4),y:Math.sin(i*Math.PI/4)};
      if(findInteractable(state)?.target.id===target.id)return true;
    }
  }
  return false;
};
test("Test 7 village expands only its own registry, preserving original story stations",()=>{
  const old=buildTrial(),before=structuredClone(old.dry_village),w=make(),v=w.dry_village;
  assert.equal(v.bounds.maxX,VILLAGE_W);assert.equal(v.bounds.maxY,VILLAGE_H);
  assert.ok(VILLAGE_W*VILLAGE_H>=1.5*before.bounds.maxX*before.bounds.maxY);
  assert.equal(v.terrain.rows.length,VILLAGE_H);assert.ok(v.terrain.rows.every(r=>r.length===VILLAGE_W));
  assert.deepEqual(old.dry_village,before);
  for(const k of ["interactables","npcs","pickups","cues"])
    for(const t of before[k])assert.deepEqual(v[k].find(n=>n.id===t.id),t);
  assert.deepEqual(v.playerStart,before.playerStart);
  assert.equal(old.lean_village_store,undefined);
  assert.equal(dressLeanVillage(w),w,"same registry is idempotent");
  assert.deepEqual(v.exits.map(e=>[e.id,e.when,e.lockedMessage,e.to]),before.exits.map(e=>[e.id,e.when,e.lockedMessage,e.to]));
});
test("all required doors, optional houses, signs and scattered pickups are reachable from Bridge Road",()=>{
  const w=make(),v=w.dry_village,s=createState(v,defs);
  Object.assign(s.player,v.spawns.south);
  const reachable=walkable(s);
  for(const t of v.interactables)assert.ok(near(s,reachable,t),t.id);
  for(const t of v.npcs)assert.ok(near(s,reachable,t),t.id);
  for(const t of v.pickups)assert.ok(reachable(Math.round(t.x*2)/2,Math.round(t.y*2)/2),t.id);
  for(const side of ["north","east","south"]){
    const e=v.portalZones[side],x=Math.round(e.x*2)/2,y=Math.round(e.y*2)/2;
    assert.ok(reachable(x,y),side);
  }
});
test("east fields and north woods retain the old locks and round-trip to valid arrival points",()=>{
  const w=make(),v=w.dry_village;
  const east=v.exits.find(e=>e.id==="east"),north=v.exits.find(e=>e.id==="north");
  const story=createStory({});
  assert.equal(passageOpen(east,story),false);assert.equal(passageOpen(north,story),false);
  story.apply({co_friends:true});assert.equal(passageOpen(east,story),true);
  story.apply({co_route:true});assert.equal(passageOpen(north,story),true);
  for(const [id,side] of [["dry_fields","east"],["dry_crossing","south"],["dry_forest","north"]]){
    assert.ok(v.exits.some(e=>e.to?.room===id));
    const arrival=w[id].exits.find(e=>e.to?.room===v.id).to;
    assert.deepEqual({x:arrival.x,y:arrival.y},v.spawns[side]);
    const s=createState(v,defs);Object.assign(s.player,arrival);
    assert.ok(walkable(s)(v.spawns[side].x,v.spawns[side].y));
  }
});
test("two optional dwellings have actual walkable door links and no mandatory flags",()=>{
  const w=make(),v=w.dry_village,story=createStory({});
  for(const id of ["lean_village_store","lean_village_garden_home"]){
    const door=v.interactables.find(t=>t.id===id),r=w[id];
    assert.equal(passageOpen(door,story),true);
    const back=r.exits[0].to;assert.equal(back.room,v.id);
    const s=createState(r,defs);Object.assign(s.player,r.playerStart);
    const reachable=walkable(s);
    for(const t of r.interactables)assert.ok(near(s,reachable,t),t.id);
    for(const t of r.pickups)assert.ok(reachable(t.x,t.y),t.id);
    const s2=createState(v,defs);Object.assign(s2.player,v.spawns.south);
    assert.ok(walkable(s2)(back.x,Math.round(back.y*2)/2),id);
  }
});
test("environmental inspections are short repeatable HUD text, don't advance story or interrupt with performance",()=>{
  const w=make(),story=createStory({});
  for(const r of [w.dry_village,w.lean_village_store,w.lean_village_garden_home]){
    const s=createState(r,defs);
    const objects=r.interactables.filter(t=>t.id.startsWith("lean_village_")&&t.device);
    assert.ok(objects.length);
    for(const t of objects){
      assert.equal(stationScene(t,story),null,t.id);
      const before=story.version;
      assert.equal(useDevice(s,story,t),t.device.message);
      assert.equal(story.version,before);
      assert.ok(t.device.message.length<115);
    }
  }
});
test("all reused artwork exists, including in the new rooms and existing interiors",()=>{
  const w=make();
  for(const r of Object.values(w)){
    for(const row of [...(r.standing??[]),...(r.cottage?.standing??[])])if(row.id?.startsWith("lean/village/"))
      assert.ok(row.url.startsWith("data:image/svg+xml,")||existsSync(row.url),row.url);
  }
});

test("the nest remains reachable with the visible coat on its fence",()=>{
  const w=make(),r=w.dry_fields,s=createState(r,defs);
  Object.assign(s.player,r.spawns.west);
  assert.ok(near(s,walkable(s),r.interactables.find(t=>t.id==="nest")));
  assert.ok(r.standing.some(p=>p.id==="lean/village/fence_coat"));
});
