import {stepEnemies} from "../src/sim/enemies.js";
import {settlePayments} from "../src/sim/market.js";
import {syncParty} from "../src/sim/party.js";
import {adventureRoomsFor,cellarPreview,CELLAR_V2,useNewCellar} from "../src/data/cellarRoutes.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {passageOpen,ledgerCue} from "../src/story/ledgerCompass.js";
import {inZone} from "../src/sim/interact.js";
import {checkpointBattle} from "../src/sim/mechanisms.js";
import {makeTransitionSave} from "../src/save/save.js";
import {recordVisit} from "../src/ui/maps.js";
import test from "node:test";
import assert from "node:assert/strict";
import {cellarAnchors,rootCellarV2} from "../src/data/world/rootCellarV2.js";
import {campaignById} from "../src/data/campaigns.js";
import {companyRooms} from "../src/data/company.js";
import {createState,findInteractable,respawn} from "../src/sim/index.js";
import {installMechanisms,tickMechanisms,useDevice} from "../src/sim/mechanisms.js";
import {createStory} from "../src/story/story.js";
import {floorMap} from "../src/ui/floorMap.js";
import {walkable} from "./walkable.js";

import {readFileSync} from "node:fs";
import {activeColliders,indexDefs,restoreState,step,setMugTier} from "../src/sim/index.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import {resolveCircleAabb} from "../src/sim/collision.js";
import {stepWaves,WAVE_DELAY} from "../src/sim/waves.js";
import {countOf,useItem} from "../src/sim/inventory.js";
import {makeSave,sanitizeSave} from "../src/save/save.js";

const room=cellarPreview[rootCellarV2.start];
const defs=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props");
Object.assign(defs,indexDefs(JSON.parse(readFileSync("assets/buildings/manifest.json")),"buildings"));
function start(flags={},save=null) {
  const s=createState(room,defs), story=createStory(flags);
  if(save) story.load(save.story);
  installMechanisms(s,story);
  if(save) restoreState(s,sanitizeSave(save,room,5));
  function tick(){
    tickMechanisms(s,story);
    for(const g of s.gates) if(g.openWhen) g.open=!!story.get(g.openWhen);
  }
  function use(id){
    const target=s.interactables.find(i=>i.id===id);
    assert.ok(target,id);
    const message=useDevice(s,story,target);
    tick();
    return message;
  }
  tick();
  return {s,story,tick,use,reload:()=>start({},makeSave(s,story))};
}

test("preview keeps legacy shortcuts and all linked landings clear",()=>{
  const campaign=campaignById("root-cellar-v2");
  assert.ok(campaign.sessionOnly && campaign.development && campaign.template);
  assert.equal(campaignById("cellar").start,"dry_root");
  assert.equal(campaignById("dock").start,"dry_dock");
  assert.equal(companyRooms[room.id],undefined);
  assert.deepEqual(room.exits.map(e=>e.id),["west","east","north"]);
  for(const r of Object.values(cellarPreview)) for(const e of r.exits)
    assert.ok(e.blocked || cellarPreview[e.to.room],e.id);
  assert.deepEqual(room.portalZones,{});
  assert.equal(room.enemies.filter(e=>e.kind==="guardian").length,1);
  assert.equal(room.gates.filter(g=>g.art==="barrel").length,34);
  assert.equal(room.plan.fixtures.filter(o=>o.kind==="chest").length,8);
  const {s}=start({root_drain:true,root_waves:true,root_key:true,root_guardian_key:true,root_done:true,nell_ledger:true});
  const can=walkable(s);
  for(const [name,[x,y]] of Object.entries(cellarAnchors))
    assert.equal(can(x,y),true,name);
  assert.ok(can(80,23) && can(80,20));
  for(const f of room.barriers.filter(b=>b.kind==="fitting"))
    assert.ok(!room.barriers.some(b=>b.kind==="wall" &&
      Math.abs(f.x-b.x)<(f.w+b.w)/2 && Math.abs(f.y-b.y)<(f.h+b.h)/2),JSON.stringify(f));
  for(const e of [...s.enemies,...room.waves[0].enemies,...s.gates.filter(g=>g.art==="barrel")])
    assert.ok(!activeColliders(s).some(w=>w.id!=="gate:"+e.id && resolveCircleAabb({...e},e.radius||.49,w)),e.id);
});

test("survey exposes the flooded path but hides the cache, and the vent must precede hydraulic routing",()=>{
  const {s,story,use}=start();
  assert.doesNotMatch(floorMap(story,s),/Deep Vault/);
  use("root_survey");
  assert.ok(story.matches({root_survey:true,nell_marks:true}));
  const wet=floorMap(story,s);
  assert.match(wet,/Deep Vault/);
  assert.match(wet,/#548893/);
  assert.doesNotMatch(wet,/Wall Cache/);
  assert.ok(!walkable(s)(70,62));
  use("rc2_cover_32");
  assert.ok(!s.interactables.some(i=>i.id==="root_air"));
  use("rc2_a");use("root_drain");
  assert.ok(!story.get("rc2_a") && !story.get("root_drain"));
  use("rc2_cover_33");use("root_air");use("rc2_b");use("root_drain");
  assert.ok(!story.get("root_drain"));
  use("rc2_a");use("root_drain");
  assert.ok(story.matches({root_air:true,root_drain:true}));
  assert.ok(walkable(s)(70,62));
  assert.ok(!walkable(s)(68,38));
  assert.ok(!walkable(s)(17,35));
  const legacy=start({root_drain:true});
  assert.ok(legacy.story.get("rc2_feed") && walkable(legacy.s)(70,62));
});

test("protected keys, resettable cargo, secret and unique receipts survive retries and full packs",()=>{
  const a=start({root_waves:true,root_drain:true});
  a.s.player.inventory.backpack.fill({itemId:"pub_pretzel",qty:5});
  a.use("root_key");
  assert.ok(a.s.player.inventory.keyItems.includes("root_stores_key"));
  assert.ok(walkable(a.s)(17,35) && !walkable(a.s)(17,17));
  a.use("got_root_cache_0");
  assert.ok(!a.story.get("got_root_cache_0"));
  a.use("rc2_bond");
  Object.assign(a.s.player,{x:15,y:39,facing:{x:0,y:-1}});
  assert.equal(findInteractable(a.s).target.id,"rc2_bond_reset");
  a.use("rc2_bond_reset");assert.equal(a.s.blocks[0].n,0);
  a.use("rc2_bond");a.use("rc2_cask");a.use("rc2_cask_reset");
  assert.deepEqual(a.s.blocks.map(b=>b.n),[1,0]);
  a.use("rc2_bond");a.use("seam");
  assert.ok(a.story.matches({root_niche:true,rc2_bonded:true}) && walkable(a.s)(17,17));
  for(const key of ["root_stave","got_root_cache_0","root_supplies"]){
    assert.match(a.use(key),/full/);
    assert.ok(!a.story.get(key));
  }
  a.s.player.inventory.backpack.fill(null);
  const ids=["got_root_cache_0","got_root_cache_1","got_root_cache_2","root_stave","root_supplies"];
  for(const id of ids) a.use(id);
  const b=a.reload();
  for(const id of ids) b.use(id);
  for(const item of ["oak_stave","brass_tap","yeast_clump","fresh_foam_refill"]) assert.equal(countOf(b.s.player.inventory,item),1);
  assert.equal(countOf(b.s.player.inventory,"pub_pretzel"),2);
  Object.assign(b.s.player,{x:41,y:62});
  assert.ok(!b.s.interactables.some(i=>i.id==="root_settled"));
  for(let i=0;i<5;i++)b.use("rc2_cask");
  b.use("rc2_cask_reset");
  assert.equal(b.s.blocks[1].n,5);
  assert.ok(!b.s.interactables.some(i=>i.id==="root_guardian_key"));
  b.use("root_settled");
  b.s.player.inventory.backpack.fill({itemId:"pub_pretzel",qty:5});
  b.use("root_guardian_key");
  assert.ok(b.s.player.inventory.keyItems.includes("root_guardian_key"));
  assert.ok(walkable(b.s)(80,23));
  Object.assign(b.s.player,{x:80,y:23});b.tick();respawn(b.s);
  assert.deepEqual([b.s.player.x,b.s.player.y],[80,23]);
});

test("local wave survives reload and retry, leaves patrols optional and enables the one-sided bolt",()=>{
  const a=start({root_drain:true});
  a.use("root_return");
  assert.ok(!a.story.get("root_return"));
  assert.ok(!walkable(a.s)(68,38));
  for(const id of ["scurry","rush"]) a.s.enemies.find(e=>e.id===id).hp=0;
  for(let i=0;i<=WAVE_DELAY;i++) stepWaves(a.s);
  a.s.enemies.find(e=>e.id==="porter").hp=0;
  const b=a.reload();
  respawn(b.s);b.tick();
  assert.equal(b.s.enemies.find(e=>e.id==="porter").hp,0);
  assert.ok(!b.story.get("root_waves"));
  b.s.enemies.find(e=>e.id==="keg").hp=0;b.tick();
  assert.ok(b.story.get("root_waves") && b.s.enemies.some(e=>e.hp>0));
  assert.ok(walkable(b.s)(68,38) && !walkable(b.s)(80,23));
  Object.assign(b.s.player,{x:57,y:35,facing:{x:1,y:0}});
  assert.equal(findInteractable(b.s),null);
  Object.assign(b.s.player,{x:63,y:33,facing:{x:0,y:-1}});
  assert.equal(findInteractable(b.s).target.id,"root_return");
  b.use("root_return");respawn(b.s);
  assert.deepEqual([b.s.player.x,b.s.player.y],cellarAnchors.settling);
  b.s.colliders.push({x:58,y:63,w:1,h:8});
  assert.ok(walkable(b.s)(41,41));
  for(let i=0;i<185;i++){b.s.tick++;b.tick();}
  assert.ok(b.s.hazards.some(h=>h.source?.off==="rc2_steam"));
  b.use("rc2_steam");
  assert.equal(b.s.hazards.length,0);
});

// Normal fixed-step inputs from the Woods spawn. No position changes,
// granted flags, health edits or direct damage to the two crews.
test("walk the complete Adventure route, fight both waves and Guardian, read evidence and return via hoist",()=>{
  const rooms=adventureRoomsFor({room:"dry_forest"});
  let s=createState(roomForCombatProfile(rooms.dry_forest),defs),p=s.player;
  const story=createStory({mug_tier:2,co_knocking:true,co_affliction:true,co_friends:true});
  setMugTier(p.loadout,2);
  function travel(side,id){
    const exit=s.room.exits.find(e=>e.id===side);
    assert.ok(inZone(p,exit) && passageOpen(exit,story),side);
    assert.equal(exit.to.room,id);
    if(exit.to.set) story.apply(exit.to.set);
    recordVisit(story,id);
    const enemies=checkpointBattle(s,story,rooms[id]);
    const raw={...makeTransitionSave(s,story,exit.to),enemies};
    const dest=adventureRoomsFor(raw)[id];
    s=createState(roomForCombatProfile(dest),defs);
    p=s.player;
    if(dest.dungeon) installMechanisms(s,story);
    restoreState(s,sanitizeSave(raw,dest,5));
    assert.ok(!dest.exits.some(e=>inZone(p,e)));
    tick();
  }
  const dist=e=>Math.hypot(e.x-p.x,e.y-p.y);
  function tick(moveX=0,moveY=0,attack=false,block=false,ranged=false){
   if(s.room.dungeon) tickMechanisms(s,story);
   syncParty(s,story);
   step(s,{moveX,moveY,attack,block,ranged},1/60);
   for(const g of s.gates)g.open=!!story.get(g.openWhen);
   if(p.defeated)throw Error("dead at "+p.x+","+p.y)
  }
  function walk(x,y){
   for(let i=0;i<600;i++){
    const dx=x-p.x,dy=y-p.y;
    const close=s.enemies.filter(e=>e.hp>0 && dist(e)<1.65).sort((a,b)=>dist(a)-dist(b))[0];
    if(close)tick(Math.sign(close.x-p.x),Math.abs(close.y-p.y)>.5?Math.sign(close.y-p.y):0,s.tick%4===0);
    else if(p.attack) tick();
    else if(Math.abs(dx)<.1 && Math.abs(dy)<.1)return;
    else tick(Math.abs(dx)>.09?Math.sign(dx):0,Math.abs(dy)>.09?Math.sign(dy):0);
   }
   throw Error("stuck "+p.x+","+p.y+" to "+x+","+y)
  }
  function path(...points){for(const a of points)walk(...a)}
  function use(id,x,y,dx=0,dy=-1){
   walk(x,y);tick(dx,dy);tick();
   const hit=findInteractable(s)?.target;
   if(hit?.id!==id) throw Error('wanted '+id+' found '+hit?.id+' '+p.x+','+p.y);
   if(hit.dialogue) {
     const d=createDialogue({conversations:s.room.conversations,story});
     assert.ok(d.open(hit.dialogue,hit.name));
     while(d.isOpen){d.update(30);d.advance();}
   } else useDevice(s,story,hit);
   tick();
  }
  path([40,55],[47,48],[47,40],[57,36],[63,28],[62,21],[68,18],[79,18]);
  travel("east",CELLAR_V2);
  walk(4,61);travel("west","dry_forest");
  walk(79,18);travel("east",CELLAR_V2);
  path([19,61],[19,57],[30,57.9],[33,58.5],[33,61]);
  use('root_key',35,60.9);
  path([41,62],[41,78]);use('root_survey',46,78.2);
  path([41,78],[41,62],[39,59],[39,54],[40,49],[40,46],[36,42],[36,32],[32,32]);
  use('rc2_cover_32',32,31.2);use('rc2_cover_33',33,31.2);
  use('root_air',32.5,29.7);
  path([36,30],[36,41]);use('rc2_a',39,41.2);use('rc2_b',47,41.2);
  path([49,38.6],[52,38]);use('root_drain',52,33.2);
  path([52,38],[49,38.5],[43,38],[42,42],[43,49],[40,50],[40,60],[43,63],[54,63]);use("root_supplies",56,63.8,0,1);path([58,63],[61,64],[68,64],[72,63],[76,62]);
  for(let i=0;i<1200&&!story.get('root_waves');i++){
   const e=s.enemies.filter(e=>['rush','scurry','keg','porter'].includes(e.id)&&e.hp>0).sort((a,b)=>dist(a)-dist(b))[0];
   if(!e)tick();
   else tick(Math.abs(e.x-p.x)>.35?Math.sign(e.x-p.x):0,Math.abs(e.y-p.y)>.35?Math.sign(e.y-p.y):0,dist(e)<1.8&&s.tick%4===0)
  }
  if(!story.get('root_waves'))throw Error('wave')
  assert.ok(s.enemies.some(e=>e.hp>0));
  path([80,62],[80,55],[85,53],[85,48],[83,44],[69,44],[68,40],[62,40]);
  for(let i=0;i<5;i++)use('rc2_cask',61.8+i,39,1,0);
  path([67,33],[66,32],[66,31],[69,31],[69,28],[70,28]);use('root_settled',72,29.2);
  path([83,29],[83,38]);use('root_guardian_key',79,38.05);
  path([83,38],[83,29],[80,28],[80,23]);tick();
  assert.ok(story.matches({root_key:true,root_survey:true,root_drain:true,root_waves:true,root_settled:true,root_guardian_key:true,rc2_at_vault:true}));

  assert.ok(useItem(p.inventory,"pub_pretzel",{heal(amount){
    const restored=Math.min(amount,p.maxHp-p.hp);
    p.hp+=restored;return restored;
  }}).ok);
  const boss=s.enemies.find(e=>e.id==="keeper");
  for(let i=0;i<1800 && !story.get("root_done");i++){
    const dx=boss.x-p.x,dy=boss.y-p.y;
    const danger=s.hazards.some(h=>h.source?.guardian && h.t>=34 && dist(h)<1.65);
    if(!danger && boss.mode==="attack" && boss.t>9 && boss.t<45){tick(0,0,false,true);continue;}
    if(danger) tick(p.x<boss.x?-1:1,0);
    else if(dist(boss)>1.65) tick(Math.abs(dx)>.25?Math.sign(dx):0,Math.abs(dy)>.25?Math.sign(dy):0,false,false,dist(boss)<6 && s.tick%4===0);
    else tick(Math.abs(dx)>.5?Math.sign(dx):0,Math.abs(dy)>.5?Math.sign(dy):0,s.tick%4===0);
  }
  assert.ok(story.get("root_done"),"Guardian");
  assert.ok(!story.get("nell_ledger"));
  assert.ok(!passageOpen(s.room.exits.find(e=>e.id==="east"),story));
  walk(80,12);
  use("dispatch",72,8.9);
  assert.ok(story.matches({nell_ledger:true,nell_marks:true,track_nell:false}));
  path([74,12],[88,12],[94,12],[101,12]);
  travel("east","dry_dock");
  use("dock-drain",8,6.9);
  walk(10,10);
  use("dock-mark",23,9.9);
  assert.ok(story.matches({dock_trail:true,dock_drained:true}));
  path([5,10],[1,9]);travel("west",CELLAR_V2);
  path([80,12],[80,5.8]);travel("north","dry_forest");
  walk(68,1);travel("north",CELLAR_V2);
  assert.equal(s.enemies.find(e=>e.id==="keeper").hp,0);
  assert.ok(story.get("dock_trail"));
});

test("legacy chambers, outstanding drops and cleared slots retain their graph and coordinates",()=>{
  const woods=flags=>({room:"dry_forest",story:{flags}});
  assert.ok(useNewCellar(woods({co_knocking:true,track_nell:true})));
  for(const flags of [{visited_dry_root:true},{root_air:true},{got_root_cache_0:true},
    {root_done:true},{nell_marks:true},{nell_ledger:true},{dock_drained:true},{hp_dry_vats_rush:0}])
    assert.equal(adventureRoomsFor(woods(flags)),companyRooms);
  const ground=[{room:"dry_stores",id:"pack-1",kind:"hops",qty:1,x:9,y:9}];
  assert.equal(useNewCellar({...woods({}),ground}),false);
  for(const r of Object.values(companyRooms).filter(r=>r.dungeon?.id==="dry_root")){
    const story=createStory({root_done:true,nell_ledger:true,got_root_cache_1:true,track_nell:false});
    const s=createState(r,defs);
    s.ground=ground;
    const raw=makeSave(s,story);
    const dest=adventureRoomsFor(raw)[raw.room];
    assert.equal(dest,r);
    const loaded=sanitizeSave(raw,dest,5);
    assert.deepEqual(loaded.ground,ground);
    assert.equal(loaded.player.x,raw.player.x);
    assert.equal(loaded.player.y,raw.player.y);
    assert.ok(loaded.story.flags.got_root_cache_1 && loaded.story.flags.nell_ledger);
    assert.ok(!loaded.story.flags.root_apron && !loaded.story.flags.got_root_cache_0);
  }
  assert.equal(useNewCellar({room:"dry_vault",story:{flags:{root_v2:true}}}),false);
  const v2=adventureRoomsFor(woods({root_v2:true,visited_dry_root:true,root_done:true}));
  assert.equal(v2.dry_dock.exits[0].to.room,CELLAR_V2);
  assert.equal(companyRooms.dry_dock.exits[0].to.room,"dry_vault");
});

test("pressure telegraphs, edge checkpoint, safe retry and one Guardian victory",()=>{
  const a=start({root_drain:true,root_guardian_key:true,root_waves:true});
  Object.assign(a.s.player,{x:78,y:23});a.tick();
  assert.ok(a.story.get("rc2_at_vault"));
  Object.assign(a.s.player,{x:80,y:17});
  const boss=()=>a.s.enemies.find(e=>e.id==="keeper");
  function cast(){
    boss().rootTimer=1;
    stepEnemies(a.s,1/60);
    return a.s.hazards.filter(h=>h.source?.guardian==="keeper");
  }
  assert.equal(cast().length,1);
  boss().hp=boss().maxHp/2;
  const marks=cast().slice(1);
  assert.equal(marks.length,3);
  assert.ok(marks.every(h=>h.source.kind==="steam" && h.delay===54 && h.x===80));
  respawn(a.s);a.tick();
  assert.deepEqual([a.s.player.x,a.s.player.y,a.s.player.hp],[80,23,5]);
  assert.equal(a.s.hazards.length,0);
  assert.equal(boss().hp,boss().maxHp);
  settlePayments(a.story);
  boss().hp=0;a.tick();a.tick();
  assert.equal(a.s.events.filter(e=>e.message?.startsWith("Guardian down")).length,1);
  assert.equal(settlePayments(a.story),6);
  const b=a.reload();
  respawn(b.s);b.tick();
  assert.equal(settlePayments(b.story),0);
  assert.equal(b.s.enemies.find(e=>e.id==="keeper").hp,0);
});

test("hoist unlocks first, apron retries separately and only a completed ledger opens freight",()=>{
  const a=start({root_v2:true,root_guardian_key:true,root_waves:true,root_drain:true,track_nell:true});
  const north=cellarPreview.dry_forest.exits.find(e=>e.id==="north");
  const lift=room.exits.find(e=>e.id==="north");
  const dock=room.exits.find(e=>e.id==="east");
  assert.equal(lift.to.hoist,"Up");assert.equal(north.to.hoist,"Down");
  for(const e of [north,lift,dock]) assert.ok(!passageOpen(e,a.story));
  assert.match(a.use("root_apron"),/Guardian/);
  const book=session=>createDialogue({conversations:room.conversations,story:session.story});
  const locked=book(a);
  locked.open("dispatch");locked.update(30);locked.advance();
  assert.ok(!a.story.get("nell_ledger"));
  a.s.enemies.find(e=>e.id==="keeper").hp=0;a.tick();
  for(const e of [north,lift]) assert.ok(passageOpen(e,a.story));
  assert.ok(!walkable(a.s)(101,12));
  a.s.player.inventory.backpack.fill({itemId:"pub_pretzel",qty:5});
  assert.match(a.use("root_apron"),/full/);
  const partial=book(a);
  partial.open("dispatch");partial.update(30);partial.advance();
  const b=a.reload();
  assert.ok(!b.story.get("root_apron") && !b.story.get("nell_ledger") && b.story.get("track_nell"));
  assert.ok(!passageOpen(dock,b.story));
  b.s.player.inventory.backpack[0]=null;
  b.use("root_apron");
  assert.ok(b.story.get("root_apron") && !passageOpen(dock,b.story));
  const d=book(b);
  d.open("dispatch");
  while(d.isOpen){d.update(30);d.advance();}
  const c=b.reload();
  c.use("root_apron");
  assert.equal(countOf(c.s.player.inventory,"cellar_apron"),1);
  assert.ok(c.story.matches({nell_marks:true,nell_ledger:true,track_nell:false}));
  assert.ok(passageOpen(dock,c.story) && walkable(c.s)(101,12));
  c.story.apply({track_nell:true,root_survey:true});
  assert.match(floorMap(c.story,c.s),/Dock open/);
  const cue=ledgerCue(cellarPreview,cellarPreview.dry_forest,c.story,{trackDock:true});
  assert.deepEqual([cue.x,cue.y],[north.x,north.y]);
});
