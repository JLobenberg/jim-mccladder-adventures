import {underworks} from "../src/data/world/underworks.js";
import {stepEnemies} from "../src/sim/enemies.js";
import {stepHazards} from "../src/sim/hazards.js";
import {boltPose,enemyPose} from "../src/render/enemyArt.js";
import {pipeSources,pipePose,outletOpen} from "../src/render/pipeEffects.js";
import {rootCellarV2} from "../src/data/world/rootCellarV2.js";
import {companyRooms} from "../src/data/company.js";
import {roomForCombatProfile} from "../src/sim/combatProfile.js";
import test from "node:test";
import assert from "node:assert/strict";
import {dungeonSmash,smashCampaign} from "../src/data/world/dungeonSmash.js";
import {createState,createLoadout,step,snapshot} from "../src/sim/index.js";
import {createStory} from "../src/story/story.js";
import {installMechanisms,tickMechanisms,useDevice} from "../src/sim/mechanisms.js";
import {walkable} from "./walkable.js";

test("Smash layouts reproduce by seed and vary their routes",()=>{
  assert.deepEqual(dungeonSmash(13),dungeonSmash(13));
  const routes=new Set(Array.from({length:1000},(_,i)=>
    dungeonSmash(i).plan.passages.map(p=>p.a+p.b).join(",")));
  assert.equal(routes.size,48);
});

test("Jim can beat the Warden with the Smash kit and both boilers running",()=>{
  const s=createState(roomForCombatProfile(dungeonSmash(320))), story=createStory(smashCampaign.initial);
  installMechanisms(s,story);
  story.apply({uw_hook:true,uw_wheel:true});
  const boss=s.enemies.find(e=>e.boss);
  Object.assign(s.player,{x:boss.x,y:boss.y+1.52,facing:{x:0,y:-1},loadout:createLoadout(3)});
  for(let i=0;i<3600 && boss.hp>0 && !s.player.defeated;i++){
    tickMechanisms(s,story);
    const block=boss.mode==="attack" && boss.t>18 && boss.t<48;
    const threat=s.hazards.some(h=>h.bolt && h.delay-h.t<32 && Math.hypot(h.x-s.player.x,h.y-s.player.y)<1.6);
    const dodge=threat && s.hazards.some(h=>h.delay-h.t<6);
    step(s,{attack:!block && !threat && i%2===0,block,dodge,moveY:dodge?-1:0},1/60);
  }
  tickMechanisms(s,story);
  assert.ok(!s.player.defeated,"remaining hp "+boss.hp);
  assert.ok(story.get("smash_win"));
});

test("Both wings are accessible before the gate and the Warden guards the prize",()=>{
  for(let seed=0;seed<100;seed++) {
    const room=dungeonSmash(seed);
    const state=createState(room), story=createStory(smashCampaign.initial);
    installMechanisms(state,story);
    function tick() {
      tickMechanisms(state,story);
      for(const g of state.gates) g.open=!!story.get(g.openWhen);
    }
    function use(id) {
      useDevice(state,story,state.interactables.find(t=>t.id===id));
      tick();
    }
    tick();
    const reach=walkable(state);
    for(const t of room.interactables.filter(t=>!t.hideWhen && !["smash_done","smash_apron"].includes(t.id)))
      assert.ok(reach(t.x,t.y+1),seed+" "+t.id);
    for(const e of room.enemies) if(e.id!=="smash_warden") assert.ok(reach(e.x,e.y),seed+" "+e.id);
    assert.ok(!reach(42,13));
    const cask=state.blocks[0], apron=room.interactables.find(t=>t.id==="smash_apron");
    assert.ok(!reach(apron.x,apron.y+.5));
    assert.ok(reach(room.gates.find(g=>g.id==="seam").x,77));
    use("seam");
    const reserve=walkable(state);
    assert.ok(reserve(apron.x,apron.y+.5));
    assert.ok(reserve(cask.x-cask.dx,cask.y));
    use("smash_apron");
    assert.ok(!story.get("smash_apron"));
    for(let i=0;i<4;i++) use("smash_cask");
    use("smash_apron");
    assert.ok(story.get("smash_apron"));
    const [a,b]=seed%2?["uw_hook","uw_wheel"]:["uw_wheel","uw_hook"];
    use(a);
    assert.ok(!story.get("uw_twin"));
    use(b);
    assert.ok(story.get("uw_twin"));
    assert.ok(walkable(state)(42,7.5));
    use("smash_done");
    assert.ok(!story.get("smash_done"));
    state.enemies.find(e=>e.id==="smash_warden").hp=0;
    tick();
    use("smash_done");
    assert.ok(story.get("smash_done"));
  }
});


for (const room of [dungeonSmash(320),underworks.rooms[2]]) {
  test(room.id+" fixed nozzles follow the warning, burst, cutoff and boss clocks",()=>{
    const s=createState(room),story=createStory({uw_twin:true});
    installMechanisms(s,story);
    const sources=pipeSources(room), pipe=sources.find(v=>!v.guardian);
    const view=()=>({...snapshot(s),mechanisms:story.snapshot()});
    const fire=()=>{
      s.tick=pipe.period-pipe.offset%pipe.period;
      tickMechanisms(s,story);
    };
    fire();
    const boss=s.enemies.find(e=>e.boss==="warden");
    const half=sources.find(e=>e.half);
    assert.equal(outletOpen(half,view()),false);
    boss.hp=boss.maxHp/2;
    assert.equal(outletOpen(half,view()),true);
    const frames=new Set();
    for(let age=0;age<=98;age++) {
      const snap=view(), h=snap.hazards.find(h=>h.pipe && h.x===pipe.x && h.y===pipe.y);
      const pose=pipePose(h,pipe,snap);
      assert.equal(!!pose,age>=44 && age<=97);
      if(pose){
        assert.equal(pose.warning,age<=55);
        assert.equal(pose.height,22);
        assert.deepEqual([h.x,h.y,h.r],[pipe.x,pipe.y,pipe.r]);
        if(!pose.warning) frames.add(pose.frame);
      }
      stepHazards(s);
    }
    assert.equal(frames.size,4);
    assert.ok(outletOpen(pipe,view()));
    fire();
    for(let i=0;i<56;i++) stepHazards(s);
    const live=view().hazards.find(h=>h.pipe && h.x===pipe.x && h.y===pipe.y);
    assert.ok(live.active);
    story.apply({[pipe.off]:true});
    assert.equal(pipePose(live,pipe,view()),null);
    tickMechanisms(s,story);
    assert.ok(!s.hazards.some(h=>h.source===pipe));
    boss.hp=0;
    for(const v of sources.filter(v=>v.guardian)) assert.ok(!outletOpen(v,view()));
  });

  test(room.id+" Warden braces, releases and hits only the original mark",()=>{
    for(const [dx,dy,row] of [[5,0,3],[-5,0,2],[0,5,0],[0,-4,1]]) {
      const s=createState(room),story=createStory({uw_twin:true});
      installMechanisms(s,story);tickMechanisms(s,story);
      const boss=s.enemies.find(e=>e.boss==="warden");
      Object.assign(s.player,{x:boss.x+dx,y:boss.y+dy});
      boss.rootTimer=15;
      if(dx<0 || dy<0) boss.hp=boss.maxHp/2;
      const actor=()=>snapshot(s).enemies.find(e=>e.id===boss.id);
      stepEnemies(s,1/60);
      assert.equal(actor().sealCast,"windup");
      assert.deepEqual(enemyPose(actor(),row,0,0),{sheet:"shambler",row,col:1});
      for(let i=0;i<14;i++)stepEnemies(s,1/60);
      const marks=()=>snapshot(s).hazards.filter(h=>h.bolt);
      assert.equal(marks().length,boss.hp<=boss.maxHp/2?3:2);
      const hit=marks()[0],start=boltPose(hit);
      assert.equal(start.frame,0);
      assert.equal(actor().sealCast,"release");
      const pose=enemyPose(actor(),row,0,0);
      assert.equal(pose.col,2);
      assert.equal(pose.sheet,"shambler");
      assert.equal(pose.row,row);
      boss.mode="stun"; assert.ok(!actor().sealCast);
      const hp=s.player.hp;
      Object.assign(s.player,{x:(hit.x+boss.x)/2,y:(hit.y+boss.y)/2});
      for(let i=0;i<45;i++)stepHazards(s);
      assert.equal(s.player.hp,hp);
      Object.assign(s.player,{x:hit.x,y:hit.y});
      for(let i=0;i<8;i++){
        stepHazards(s);
        const p=boltPose(marks()[0]);
        assert.deepEqual([p.x,p.y,p.height],[hit.x,hit.y,p.scale*8]);
      }
      assert.equal(s.player.hp,hp-1);
      stepHazards(s);
      assert.equal(boltPose(marks()[0]),null);
      boss.hp=0;stepHazards(s);
      assert.equal(marks().length,0);
    }
  });
}

test("Fixed pipe art excludes the opening, Root Cellar and Foreman ground strikes",()=>{
  for(const r of [rootCellarV2.rooms[0],companyRooms.wild_halls,companyRooms.wild_gate])
    assert.deepEqual(pipeSources(r),[]);
  for(const r of underworks.rooms){
    assert.ok(pipeSources(r).length);
    for(const p of pipeSources(r))
      assert.ok(r.plan.fixtures.some(o=>o.kind==="vent" && o.x===p.x && o.y===p.y));
  }
  const s=createState(underworks.rooms[1]),source=s.room.emitters[0];
  s.hazards.push({x:source.x,y:source.y,t:43,delay:42,life:28,r:1.25,
    source:{kind:"steam",guardian:"uw_foreman"}});
  const h=snapshot(s).hazards[0];
  assert.ok(h.active && !h.pipe && !h.bolt);
  assert.equal(enemyPose({kind:"lobber",attack:{phase:"windup",progress:0}},0,0,0).sheet,"throw");
});

import {smashRegistry,smashResults,smashScenery} from "../src/data/world/smashRun.js";
import {resolveConversation} from "../src/dialogue/dialogue.js";

test("34 distinct chambers, six rotating visitors and one first round per run",()=>{
  const hosts=new Set();
  for(let seed=0;seed<100;seed++){
    const registry=smashRegistry(seed), rooms=Object.values(registry);
    const story=createStory(smashCampaign.initial);
    const host=rooms[0].npcs[0];
    hosts.add(host.id);
    const menu=resolveConversation(rooms[0].conversations[host.id],story).lines.at(-1);
    assert.equal(menu.choices.length,2);
    story.apply(menu.choices[seed%2].set);
    assert.equal(story.get("smash_speed"),seed%2===0);
    assert.equal(story.get("smash_guard"),seed%2===1);
    assert.equal(new Set(rooms.flatMap(r=>Object.keys(smashScenery(r)))).size,6);
    assert.equal(new Set(rooms.flatMap(r=>r.plan.chambers.map(c=>c.visit))).size,34);
    for(const r of rooms){
      const reach=walkable(createState(r));
      for(const npc of r.npcs){
        assert.ok(reach(npc.x,npc.y+1),seed+" "+npc.id);
        const lines=[0,1,2].map(i=>resolveConversation(r.conversations[npc.id],story,i).lines[0]);
        assert.equal(new Set(lines).size,3);
      }
    }
  }
  assert.equal(hosts.size,6);
});

test("Foundry and Glowcap objectives, detours, gates and prizes are reachable in either order",()=>{
  for(let seed=0;seed<100;seed++){
    const registry=smashRegistry(seed), story=createStory(smashCampaign.initial);
    for(const r of [registry.smash_rail,registry.smash_cap]){
      const s=createState(r), done=r.dungeon.completion;
      installMechanisms(s,story);
      function tick(){
        tickMechanisms(s,story);
        for(const g of s.gates)g.open=!!story.get(g.openWhen);
      }
      function use(id){
        useDevice(s,story,s.interactables.find(t=>t.id===id));
        tick();
      }
      tick();
      const reach=walkable(s);
      for(const t of s.interactables)if(t.id!==done)assert.ok(reach(t.x,t.y+1),seed+" "+t.id);
      assert.ok(reach(38,74));
      assert.ok(!reach(63,14));
      const seq=r.plan.sequence;
      if(seq){
        use(seq.prefix+seq.order[1]);
        assert.ok(!story.get(seq.flag));
        for(const symbol of seq.order)use(seq.prefix+symbol);
        assert.ok(story.get(seq.flag));
      }else{
        const siding=r.plan.siding;
        const switches=[3,7,14,12];
        let solution=0;
        for(let m=1;m<16;m++){
          const end=switches.reduce((bits,toggle,i)=>m&(1<<i)?bits^toggle:bits,siding.start);
          if(end===15)solution=m;
        }
        assert.ok(solution);
        for(let j=0;j<4;j++)if(solution&(1<<j))use("rail_point_"+j);
        assert.equal(story.get("rail_track"),15);
        assert.ok(story.get(siding.flag));
      }
      const job=r.plan.job;
      if(job.gate==="rail_clear"){
        for(const id of r.plan.arena.guards)s.enemies.find(e=>e.id===id).hp=0;
        tick();
      }else if(job.gate && job.gate!=="rail_song")use(job.gate);
      const goals=r.plan.goals.slice();
      if(seed%2)goals.reverse();
      for(const g of goals){
        assert.ok(!story.get(r.gates.find(g=>g.id==="oath").openWhen));
        use(g.flag);
      }
      assert.ok(story.get(r.gates.find(g=>g.id==="oath").openWhen));
      const unlocked=walkable(s);
      assert.ok(unlocked(63,8));
      if(r.id==="smash_rail")assert.ok(unlocked(70,8));
      use(done);
      assert.ok(!story.get(done));
      s.enemies.find(e=>e.id===r.bossReward.id).hp=0;
      tick();
      if(job.index===1){
        use(done);
        assert.ok(!story.get(done));
        use(job.flag);
      }
      use(done);
      assert.ok(story.get(done));
    }
    assert.match(smashResults(registry,story,{hp:1,maxHp:5},seed).join(" "),/2 \/ 2/);
  }
});

test("Dispatch disables all six animated outlets and Spore King casts seal bolts",()=>{
  const {smash_rail:rail,smash_cap:cap}=smashRegistry(320);
  const story=createStory({rail_open:true,cap_open:true});
  const s=createState(rail);
  installMechanisms(s,story);
  assert.equal(pipeSources(rail).length,6);
  s.tick=170;
  tickMechanisms(s,story);
  assert.ok(snapshot(s).hazards.some(h=>h.pipe));
  useDevice(s,story,s.interactables.find(t=>t.id==="rail_off"));
  tickMechanisms(s,story);
  assert.ok(!snapshot(s).hazards.some(h=>h.pipe));
  const grotto=createState(roomForCombatProfile(cap));
  installMechanisms(grotto,story);
  tickMechanisms(grotto,story);
  const boss=grotto.enemies.find(e=>e.boss==="warden");
  Object.assign(grotto.player,{x:63,y:19});
  boss.rootTimer=15;
  stepEnemies(grotto,1/60);
  assert.equal(snapshot(grotto).enemies.find(e=>e.id===boss.id).sealCast,"windup");
  for(let i=0;i<14;i++)stepEnemies(grotto,1/60);
  assert.equal(snapshot(grotto).hazards.filter(h=>h.bolt).length,2);
});

import {trackChamber,retreat,resumeTrail,deathLine} from "../src/sim/smashTrail.js";
import {floorMap} from "../src/ui/floorMap.js";
import {makeSave,sanitizeSave} from "../src/save/save.js";
import {createGamepad} from "../src/input/gamepad.js";

test("Smash tracks the previous chamber across passages, backtracking, stairs and reload",()=>{
  const registry=smashRegistry(320),s=createState(registry.smash),story=createStory();
  const visit=(x,y)=>{Object.assign(s.player,{x,y});trackChamber(s,story)};
  const target=()=>retreat(s,registry,story);
  visit(42,69);
  assert.equal(target().label,"Landing");
  visit(42,54);
  assert.equal(target().label,"Landing");
  visit(42,40);
  assert.equal(target().label,"Landing");
  visit(42,54);
  assert.equal(target().label,"Twin Gate");
  visit(42,69);
  assert.equal(target().label,"Twin Gate");
  visit(42,40);
  visit(42,13);
  assert.equal(target().label,"Twin Gate");
  const below=createState(registry.smash_rail);
  trackChamber(below,story);
  const save=sanitizeSave(makeSave(below,story),below.room,5);
  const restored=createStory();
  restored.load(save.story);
  const to=retreat(below,registry,restored);
  assert.equal(to.room,"smash");
  assert.equal(to.label,"Warden");
  resumeTrail(restored,to);
  assert.equal(retreat(s,registry,restored).label,"Twin Gate");
  assert.equal(new Set(Array.from({length:12},()=>deathLine(restored,320))).size,12);
  assert.deepEqual(registry,smashRegistry(320));
});

test("Survey hides untouched rooms and their tiles, even on a discovered connecting road",()=>{
  const s=createState(smashRegistry(320).smash),story=createStory({uw_survey:true});
  installMechanisms(s,story);
  tickMechanisms(s,story);
  const render=()=>floorMap(story,s);
  assert.match(render(),/>Landing</);
  assert.doesNotMatch(render(),/Twin Gate|Warden|Reserve|Stores|M32 31h20/);
  s.player.y=54;tickMechanisms(s,story);
  assert.match(render(),/#967859/);
  assert.doesNotMatch(render(),/Twin Gate|M32 31h20/);
  s.player.y=40;tickMechanisms(s,story);
  assert.match(render(),/Twin Gate/);
  assert.match(render(),/M32 31h20/);
  assert.doesNotMatch(render(),/Warden|Reserve/);
});

test("Five guards secure each pot, spikes retract on cutoff, all return points clear masonry",()=>{
  for(let seed=0;seed<60;seed++){
    const registry=smashRegistry(seed);
    for(const room of Object.values(registry)){
      const s=createState(room),story=createStory();
      installMechanisms(s,story);
      for(const g of s.gates)g.open=true;
      const reach=walkable(s);
      for(const c of room.plan.chambers){
        story.apply({smash_from:c.code});
        const to=retreat(s,registry,story);
        assert.ok(reach(to.x,to.y),seed+" "+c.id);
      }
      if(room.id==="smash")continue;
      const {arena}=room.plan;
      assert.equal(arena.guards.length,5);
      const pot=s.interactables.find(o=>o.device.coins===8);
      for(const id of arena.guards){
        useDevice(s,story,pot);
        assert.ok(!story.get(pot.id));
        s.enemies.find(e=>e.id===id).hp=0;
        tickMechanisms(s,story);
      }
      useDevice(s,story,pot);useDevice(s,story,pot);
      assert.equal(story.get("schnitzel_coin"),8);
      const spikes=room.emitters.filter(e=>e.kind==="spike");
      assert.equal(spikes.length,5);
      assert.ok(s.hazards.some(h=>h.source?.kind==="spike"));
      story.apply({[spikes[0].off]:true});
      tickMechanisms(s,story);
      assert.ok(!s.hazards.some(h=>h.source?.kind==="spike"));
    }
  }
});

test("A sharp stick rebound stops movement without flipping facing, full reversal still turns",()=>{
  const pad={axes:[1,0],buttons:[]},g=createGamepad({filterSnapback:true,getPads:()=>[pad]});
  const move=x=>{pad.axes[0]=x;return g.poll(.016,true).intent.moveX};
  assert.deepEqual([1,0,-.72,-.48,0].map(move),[1,0,0,0,0]);
  assert.deepEqual([1,-.95].map(move),[1,-1]);
});

test("Fittings spend only earned coins, persist across floors and cannot be double billed",()=>{
  const story=createStory(),world=smashRegistry(42);
  for(const prefix of ["rail","cap"]){
    const s=createState(world["smash_"+prefix]);
    installMechanisms(s,story);
    const buy=id=>useDevice(s,story,s.interactables.find(o=>o.id===prefix+"_"+id));
    buy("hops");
    assert.equal(!!story.get("smash_hops"),prefix==="cap");
    story.apply({schnitzel_coin:8});
    buy("hops");
    buy("oak");
    assert.equal(story.get("schnitzel_coin"),0);
    assert.ok(story.get("smash_hops"));
    assert.equal(!!story.get("smash_oak"),prefix==="cap");
  }
});

test("Layouts choose four repeatable jobs with reachable first tasks and sealed rewards",()=>{
  const jobs=new Set();
  for(let seed=0;seed<150;seed++){
    const world=smashRegistry(seed),room=world.smash,job=room.plan.job;
    jobs.add(job.id);
    assert.deepEqual(smashRegistry(seed).smash.plan.job,job);
    assert.deepEqual(Object.values(world).map(r=>r.plan.job.id),[job.id,job.id,job.id]);
    const state=createState(room),story=createStory(smashCampaign.initial);
    installMechanisms(state,story);
    const find=id=>state.interactables.find(t=>t.id===id);
    const target=find(job.flag), prize=find("smash_done");
    assert.ok(walkable(state)(target.x,target.y+1),seed+" "+job.title);
    story.apply({smash_win:true});
    useDevice(state,story,prize);
    assert.ok(!story.get("smash_done"));
    if(job.gate){
      useDevice(state,story,target);
      assert.ok(!story.get(job.flag));
      useDevice(state,story,find(job.gate));
    }
    useDevice(state,story,target);
    assert.ok(story.get(job.flag));
    useDevice(state,story,prize);
    assert.ok(story.get("smash_done"));
    const restored=createState(room);
    installMechanisms(restored,story);
    assert.ok(!restored.interactables.some(t=>t.id===job.flag));
  }
  assert.deepEqual([...jobs].sort(),["bell","ransom","well","yeast"]);
});

import { fighters } from "../src/data/smashFighters.js";
import { smashBackstory } from "../src/data/smashTalk.js";

test("Each Smash fighter gets a matching first exchange, personal messages and four signed jobs",()=>{
  for(const f of fighters){
    const notes=new Set(),pairs=new Set();
    for(const seed of [320,41,13,725]){
      const world=smashRegistry(seed,f), first=world.smash, job=first.plan.job;
      const text=smashBackstory(job,f).join(" ");
      notes.add(job.id);
      assert.ok(text.includes(f.name) && text.includes(job.goal) && text.includes("Nell"));
      for(const id of ["tab","smash_apron","smash_done"]){
        const obj=first.interactables.find(t=>t.id===id);
        assert.ok(obj.prompt.includes(f.name));
      }
      for(const room of Object.values(world)){
        if(f.id!=="jack"){
          assert.doesNotMatch(JSON.stringify([room.interactables,room.conversations,room.exits,room.hints,room.bossReward]),/\bJim\b/);
        }
        for(const npc of room.npcs){
          const story=createStory(), conversation=room.conversations[npc.id];
          const {lines}=resolveConversation(conversation,story,0);
          assert.ok(lines[0].startsWith(f.name+"! "));
          assert.doesNotMatch(lines[0],/undefined/);
          assert.equal(lines[1].speaker,f.name);
          assert.equal(lines[1].text,f.replies[npc.id.slice(7)]);
          pairs.add(npc.id);
          story.apply({[npc.id]:true,smash_round:true});
          const again=resolveConversation(conversation,story,1).lines;
          assert.equal(again.length,1);
          assert.equal(typeof again[0],"string");
        }
      }
    }
    assert.equal(notes.size,4);
    assert.equal(pairs.size,6);
  }
});

import { ENEMIES, hurtEnemy } from "../src/sim/enemies.js";
import { WARDEN_SFX, wardenCue, combatCues, createSfx } from "../src/audio/sfx.js";

function wardenFight(id, distance=1.6) {
  const s=createState(roomForCombatProfile(smashRegistry(320)[id]));
  const boss=s.enemies.find(e=>e.boss);
  const story=createStory({[boss.requires]:true});
  installMechanisms(s,story);
  tickMechanisms(s,story);
  s.hazards.length=0;
  s.events.length=0;
  Object.assign(s.player,{x:boss.x,y:boss.y+distance,facing:{x:0,y:-1}});
  boss.rootTimer=999;
  const advance=(n=1)=>{for(let i=0;i<n;i++)stepEnemies(s,1/60);};
  const cues=()=>s.events.filter(e=>e.type.startsWith("warden"));
  return {s,boss,story,cues,advance};
}

for(const room of ["smash","smash_cap"]){
  test(room+" Warden warns once, impacts on first active melee tick even on a miss and cancels interrupted hits",()=>{
    for(const outcome of ["miss","stun","hurt","guard","break"]){
      const {s,boss,cues,advance}=wardenFight(room);
      const {windup,active}=ENEMIES[boss.kind].attack;
      advance();
      assert.deepEqual(cues(),[{type:"wardenWarning",attack:"melee"}]);
      s.events.length=0;
      advance(windup);
      assert.equal(cues().length,0);
      if(outcome==="miss")s.player.x+=4;
      if(outcome==="stun")hurtEnemy(boss,s.player.x,s.player.y);
      if(["guard","break"].includes(outcome))Object.assign(s.player,{guard:outcome==="guard"?6:1,guardT:20,blocking:true});
      advance();
      if(outcome==="stun"){
        assert.equal(cues().length,0);
        continue;
      }
      assert.deepEqual(cues(),[{type:"wardenImpact",attack:"melee"}]);
      if(outcome==="miss"){
        assert.equal(wardenCue(s.events),"wardenImpact");
        assert.equal(s.player.hp,s.player.maxHp);
      }else{
        assert.equal(wardenCue(s.events),null);
        assert.deepEqual(combatCues(s.events),[{guard:"block",break:"broke",hurt:"hurt"}[outcome]]);
      }
      advance(active+5);
      assert.equal(cues().length,1);
    }
  });

  test(room+" seal bolts share one warning and one activation, with no tails or post-death impact",()=>{
    for(const count of [2,3,0]){
      const {s,boss,cues,advance}=wardenFight(room,5);
      if(count===3)boss.hp=boss.maxHp/2;
      boss.rootTimer=1;
      advance();
      assert.equal(s.hazards.length,count||2);
      assert.deepEqual(cues(),[{type:"wardenWarning",attack:"seal"}]);
      s.events.length=0;
      s.player.y+=2.5;
      for(let i=0;i<45;i++)stepHazards(s);
      assert.equal(cues().length,0);
      if(!count)boss.hp=0;
      stepHazards(s);
      assert.deepEqual(cues(),count?[{type:"wardenImpact",attack:"seal"}]:[]);
      for(let i=0;i<40;i++)stepHazards(s);
      assert.equal(cues().length,count?1:0);
      assert.equal(s.player.hp,s.player.maxHp);
    }
  });
}

test("only an active, linked, occupied Warden vent can hiss",()=>{
  for(const mode of ["active","half","cold","empty","dead","remote","unlinked","fake","closed"]){
    const {s,boss,story,cues}=wardenFight("smash",4);
    const vent=s.room.emitters.find(e=>e.guardian===boss.id && !!e.half===(mode==="half"));
    s.tick=vent.period-vent.offset;
    tickMechanisms(s,story);
    if(mode==="half"){
      assert.ok(!s.hazards.some(h=>h.source===vent));
      boss.hp=boss.maxHp/2;
      tickMechanisms(s,story);
    }
    const h=s.hazards.find(h=>h.source===vent);
    assert.ok(h);
    s.hazards=[h];
    if(mode==="cold"){
      story.apply({[vent.off]:true});
      tickMechanisms(s,story);
      assert.ok(!s.hazards.includes(h));
      s.hazards.length=0;
    }
    if(mode==="empty")Object.assign(s.player,s.room.playerStart);
    if(mode==="dead")boss.hp=0;
    if(mode==="closed")boss.disabled=true;
    if(mode==="remote")s.room.dungeon.id="underworks";
    if(mode==="fake")h.source={...vent};
    if(mode==="unlinked")h.source=s.room.emitters.find(e=>!e.guardian);
    for(let i=0;i<vent.delay;i++)stepHazards(s);
    assert.equal(cues().length,0);
    stepHazards(s);
    const expected=["active","half"].includes(mode)?1:0;
    assert.equal(cues().length,expected,mode);
    if(expected)assert.equal(wardenCue(s.events),"wardenSteam");
    for(let i=0;i<vent.life;i++)stepHazards(s);
    assert.equal(cues().length,expected);
  }
});

test("the Foreman's ground strikes and non-Smash guardians never use the Warden voice",()=>{
  for(const id of ["smash_rail","smash"]){
    const {s,boss,cues,advance}=wardenFight(id);
    if(id==="smash")s.room.dungeon.id="underworks";
    advance(42);
    boss.rootTimer=1;
    advance();
    for(let i=0;i<90;i++)stepHazards(s);
    assert.deepEqual(cues(),[]);
  }
});

test("Warden mixer keeps one boss voice, gives contact priority and respects mute and hidden tabs",()=>{
  const clips=[];
  let muted=false,hidden=false;
  const sfx=createSfx({sounds:WARDEN_SFX,volume:.5,isMuted:()=>muted,isHidden:()=>hidden,
    audioFactory:url=>{
      const a={url,paused:true,play(){this.paused=false;},pause(){this.paused=true;}};
      clips.push(a);return a;
    }});
  assert.deepEqual(clips.map(c=>c.volume),[.4,.375,.325]);
  assert.ok(clips[1].url.endsWith("/elevenlabs-v1/tankard-heavy-hit.wav"));
  assert.ok(sfx.play("wardenSteam"));
  assert.ok(!sfx.play("wardenSteam"));
  sfx.play("wardenWarning");
  assert.ok(!sfx.play("wardenSteam"));
  sfx.play("wardenImpact");
  assert.deepEqual(clips.map(c=>c.paused),[true,false,true]);
  for(const type of ["hurt","hit","block","impact"])assert.equal(wardenCue([{type:"wardenImpact"},{type}]),null);
  assert.equal(wardenCue([{type:"wardenSteam"},{type:"wardenWarning"}]),"wardenWarning");
  sfx.stop();
  muted=true;assert.ok(!sfx.play("wardenWarning"));
  muted=false;hidden=true;assert.ok(!sfx.play("wardenImpact"));
});
