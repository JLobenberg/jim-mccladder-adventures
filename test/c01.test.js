import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { createState, step } from "../src/sim/index.js";
import { createStory } from "../src/story/story.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { lines } from "../src/data/test5/lines.js";
import { createPerformance } from "../src/data/test5/performance.js";
import { needsC01, restoreOpening, openingLines, scriptVersion, migrateC01, pubLines, pubCue, pubVersion, migratePub } from "../src/data/test5/c01.js";
import { sheets, floorSheets, cells, marks, contact, setDown, hand, supplemental } from "../src/render/c01Art.js";
import { shot, createC01Painter } from "../src/render/c01.js";

test("C01 is shared only by current Adventure and Test 5",()=>{
  const room={id:"wild_halls",test5:true},story=createStory();
  assert.ok(needsC01("test5",room,story));
  assert.ok(needsC01("adventure",room,story));
  assert.ok(!needsC01("adventure",{id:"wild_halls"},story));
  for(const id of [null,"test","test2","test4","test3","smash","sandbox"])assert.ok(!needsC01(id,room,story));
  assert.ok(!needsC01("test5",{...room,id:"dry_tap"},story));
  assert.ok(!needsC01("test5",{...room,test5:false},story));
  assert.ok(!needsC01("test5",room,createStory({co_pint:true})));
});

test("C01 has 16 lines while the original pub and wake remain intact",()=>{
  assert.equal(lines.wild_pint.length,14);
  assert.match(lines.wild_pint[0][1],/^In my place/);
  assert.match(lines.wild_pint[10][1],/horse/);
  assert.equal(openingLines.length,16);
  assert.equal(openingLines.map(([name])=>name[0]).join(""),"PJPJPPJSPJPSJJSJ");
  assert.match(openingLines[6][1],/knot on it/);
  assert.match(openingLines[15][1],/under the—$/);
  assert.equal(lines.wild_wake.length,3);
});

test("C01 migrates all 14 old positions exactly once, retaining unrelated flags",()=>{
  for(const [i,next] of [0,1,1,5,5,5,6,6,7,7,7,11,12,15].entries()){
    const story=createStory({t5_scene_wild_pint:true,t5_beat:i,t5_page:1,t5_read:40,wl_seen_hub:true});
    assert.ok(migrateC01(story));
    assert.deepEqual(story.snapshot(),{t5_scene_wild_pint:true,t5_beat:next,t5_page:0,t5_read:0,wl_seen_hub:true,t5_c01_version:3});
    story.apply({t5_page:1,t5_read:24});
    assert.ok(!migrateC01(story));
    assert.equal(story.get("t5_read"),24);
  }
  const bad=createStory({t5_beat:127,co_seal:true});
  migrateC01(bad);
  assert.equal(bad.get("t5_beat"),0);
  assert.ok(bad.get("co_seal"));
});

test("C01 atlas cells are native and their hand overlays solve the full 36px transfer",()=>{
  assert.equal(Object.keys(sheets).length,7);
  assert.deepEqual(Object.values(cells).map(group=>Object.keys(group).length),[12,8,6,6,4]);
  for(const group of Object.values(cells))for(const {sheet,rect:[x,y,w,h]} of Object.values(group)){
    const [,width,height,hash]=sheets[sheet];
    assert.ok(x+w<=width&&y+h<=height);
    assert.match(hash,/^[0-9a-f]{64}$/);
  }
  assert.deepEqual(hand("stranger_grip",marks.offer),[232,69]);
  assert.deepEqual(hand("jack_grasp",marks.jack),[196,70]);
  assert.deepEqual(hand("jack_drink",marks.jack),[187,49]);
  assert.deepEqual(hand("stranger_grip",setDown),contact);
  assert.deepEqual(cells.props.pint_luminous.handle,[42,47]);
  assert.deepEqual(cells.props.pint_luminous_tilted.handle,[43,47]);
});

const manifest=JSON.parse(readFileSync(new URL("../assets/art-staging/test5-opening/c01/supplement.json",import.meta.url)));
const extra=supplemental(manifest);
test("C01 registers the four supplemental sheets without replacing original actors",()=>{
  assert.equal(Object.keys(extra.files).length,4);
  assert.equal(Object.keys(extra.poses).length,7);
  assert.equal(Object.keys(extra.waist).length,16);
  for(const [file,w,h,sha,bytes] of Object.values(extra.files)){
    assert.match(file,/^banishment\/c01-/);
    assert.match(sha,/^[0-9a-f]{64}$/);
    assert.ok(w>0&&h>0&&bytes>0);
  }
  assert.deepEqual(extra.handle,[41,47]);
  assert.deepEqual(extra.poses.fall_flail.rect,[160,192,160,192]);
  assert.deepEqual(extra.poses.startled_reach.anchor,[76,153]);
});
test("C01 refuses missing, unregistered or out-of-bounds supplement cells",()=>{
  for(const damage of [a=>delete a.assets.publican,a=>delete a.assets.stow_hand,a=>a.assets.belt.file="../old.png",
    a=>a.assets.jack.frames[1].rect[0]++,a=>a.assets.jack.frames[2].belt_strap_point_in_cell[0]++,
    a=>a.assets.jack.size[1]--,a=>a.assets.jack.sha256="",a=>a.assets.stow_hand.parent_cell_top_left[1]++,
    a=>delete a.belt_attachment.old_jack_frame_local_waist_points.grasp]){
    const a=structuredClone(manifest);damage(a);
    assert.throws(()=>supplemental(a),/C01/);
  }
});

test("C01 never duplicates the carry barrel, never introduces a stranger through beat 6 and seats the pint on a single hand",()=>{
  for(const still of [true,false]){
    for(let i=0;i<15;i++)for(let t=0;t<=3600;t+=25){
      const f=shot(i,t,still);
      assert.equal(!!f.guest,i>=7);
      assert.equal(f.barrel,!/^(carry_|lower_)/.test(f.pub[0]));
      assert.equal(!!f.sample,i>9 || (i===9 && t>=550));
      if(f.sample==="jack")assert.equal(f.ordinary,"belt");
      if(f.sample==="stranger")assert.equal(f.guest[0],"offer_grip");
      if(f.fall)assert.equal(f.ordinary,"belt");
      if(still)assert.equal(f.fall,0);
    }
    assert.deepEqual(shot(12,1889,still).guest[1],setDown);
    assert.equal(shot(12,1890,still).sample,"bar");
    assert.equal(shot(12,2390,still).sample,"jack");
    assert.equal(shot(12,2600,still).pose,"raise_drink");
    assert.equal(shot(14,3450,still).fade,1);
  }
});

function trace(still=false){
  const images=Object.fromEntries(Object.keys({...sheets,...floorSheets,...extra.files}).map(k=>[k,k]));
  const draws=[];
  const ctx={drawImage:(...a)=>draws.push(a),translate:(...a)=>draws.push(["at",...a])};
  for(const key of ["rotate","save","restore","fillRect","beginPath","strokeText","fillText","rect","clip","clearRect"])
    ctx[key]=(...a)=>draws.push([key,...a]);
  const buffer={...ctx,canvas:"actor",set globalCompositeOperation(mode){draws.push([mode]);}};
  ctx.canvas={ownerDocument:{createElement:()=>({getContext:()=>buffer})}};
  const render=createC01Painter(ctx,images,extra,still);
  return (i,t)=>{if(i===12&&t>2220)render(13,t-1220);else render(i>12?i+1:i,t);return draws.splice(0);};
}

test("C01 the stranger steadies the original mug once without a second prop",()=>{
  const draw=trace();
  const f=shot(8,180);
  assert.deepEqual(hand("stranger_grip",f.guest[1]),[231,70]);
  assert.deepEqual([89,90,329,330,450].map(t=>shot(8,t).steady),[false,true,true,false,false]);
  const list=draw(8,180);
  const cups=list.filter(([id,x,y])=>id==="props"&&y===0&&x<192);
  assert.deepEqual(cups,[["props",0,0,64,64,190,23,64,64]]);
  assert.deepEqual(list.at(-1),["grips",288,0,144,160,208,9,144,160]);
  assert.ok(hand("stranger_grip",shot(11,0).guest[1])[0]-231>=32);
});

test("C01 native compositor orders the grate, actor and single prop with the right grip, then sleeps on holds",()=>{
  const draw=trace();
  for(const [t,owner,x,y] of [[1100,"stranger_grip",232,69],[1889,"stranger_grip",218,70],[2540,"jack_grasp",196,70],[2600,"jack_drink",187,49]]){
    const list=draw(12,t);
    assert.deepEqual(list.slice(0,3).map(row=>row[0]),["background","props","hearth_front"]);
    assert.equal(list.filter(([id])=>id==="stranger").length,1);
    const pint=list.filter(([id,sx,sy])=>id==="props"&&sx>0&&sy===0);
    assert.equal(pint.length,1);
    assert.ok(list.some(([id,a,b])=>id==="at"&&a===x&&b===y));
    assert.ok(list.some(([id,a])=>id==="grips"&&a===cells.grips[owner].rect[0]));
    assert.deepEqual(draw(12,t),[]);
  }
});

test("C01 switches to one upright belt tankard beneath the stowing hand and tracks old and new poses",()=>{
  const draw=trace(), {belt_tankard:b,stow_grip_front:h,stow_tankard:j}=extra.poses;
  assert.deepEqual([480,660,820,1080].map(t=>shot(12,t).pose),["reach","grasp","stow_tankard","idle"]);
  const start=draw(12,660);
  assert.ok(start.some(([id,x,y])=>id==="at"&&x===196&&y===70));
  assert.ok(!start.some(([id])=>id===b.sheet));
  const list=draw(12,820);
  const index=list.findIndex(([id])=>id===j.sheet);
  assert.deepEqual(list.slice(index,index+3),[
    [j.sheet,0,0,160,192,84,-9,160,192],
    [b.sheet,0,0,32,36,131,90,32,36],
    [h.sheet,0,0,26,23,134,82,26,23]
  ]);
  for(const [i,t,x,y] of [[12,1150,133,90],[12,1500,133,90],[12,1950,133,90],[12,2550,136,90],
    [14,610,132,92],[14,1100,130,92],[14,1420,133,91],[14,1640,133,112],[14,1800,135,142]]){
    const frame=draw(i,t);
    assert.deepEqual(frame.filter(([id])=>id===b.sheet),[[b.sheet,0,0,32,36,x,y,32,36]]);
    assert.ok(!frame.some(([id,x,y])=>id===h.sheet||(id==="props"&&x===0&&y===0)));
  }
});

test("C01 reveals both floor plates in register before removing the stool and showing a timed cry",()=>{
  assert.deepEqual(Object.values(floorSheets).map(v=>v[4]),[5316,3740,387,4835]);
  const draw=trace();
  assert.equal(shot(14,879).opening,null);
  assert.equal(shot(14,944,true).opening,null);
  for(const t of [880,995,1040]){
    const frame=draw(14,t);
    const rims=frame.filter(([id])=>id==="rear"||id==="front");
    assert.deepEqual(rims.map(a=>a[0]),["rear","front"]);
    assert.deepEqual(rims[0].slice(1),rims[1].slice(1));
    const [,sx,sy,w,h,x,y]=rims[0];
    assert.deepEqual([sx,sy,w,h],[0,0,176,56]);
    assert.equal(x+rims[0][7]/2,164);
    if(t===880)assert.deepEqual([x,y,...rims[0].slice(7)],[131,159,66,3]);
    if(t===995)assert.ok(rims[0][7]>66&&rims[0][7]<176&&rims[0][8]>3&&rims[0][8]<56);
    if(t===1040)assert.deepEqual([x,y,w,h],[76,134,176,56]);
    assert.equal(frame.some(([id])=>id==="stool"),t===1040);
    assert.equal(frame.some(([id,text])=>id==="fillText"&&text==="JIM!"),t===1040);
    assert.ok(!frame.some(([id])=>id==="mask"));
  }
  assert.ok(!shot(14,1640).shout);
});

test("C01 backs away before the reach, clips the dressed actor through the foreground lip until blackout",()=>{
  for(const still of [true,false]){
    const draw=trace(still);
    for(const [t,pose,x] of [[560,"retract",275],[650,"walk_b",286],[800,"retract",300],[1039,"retract",300]]){
      const f=shot(14,t,still);
      assert.deepEqual(f.guest,[pose,[x,159]]);
      assert.equal(f.sample,"bar");
      assert.ok(!f.gap&&!f.dark&&f.pub[0]==="listen");
    }
    const room=draw(14,1420);
    const {startled_reach:p,fall_flail:j,belt_tankard:b}=extra.poses;
    assert.deepEqual(room.find(([id])=>id===p.sheet),[p.sheet,0,0,160,160,-18,1,160,160]);
    assert.ok(room.some(([id,x,y,w,h,u,v])=>id==="props"&&x===64&&y===0&&u===204&&v===23));
    assert.deepEqual(room[1],["stool",142,107]);
    assert.deepEqual(room.slice(0,20).map(a=>a[0]),[
      "background","stool","props","hearth_front","rear","props",p.sheet,"stranger","props",
      "clearRect",j.sheet,b.sheet,"save","beginPath","rect","clip","destination-in","mask","restore","actor"
    ]);
    assert.deepEqual(room[14],["rect",0,157,384,59]);
    assert.deepEqual(room[17],["mask",76,134]);
    assert.deepEqual(room[20],["front",0,0,176,56,76,134,176,56]);
    assert.deepEqual(room.at(-2),["fillText","JIM!",102,29]);
    const late=draw(14,2000);
    assert.ok(late.some(([id])=>id==="mask"));
    assert.equal(late.find(([id])=>id===j.sheet)[2],192);
    assert.equal(late.find(([id])=>id===j.sheet)[1],still?0:160);
    assert.equal(late.find(([id])=>id===b.sheet)[6],still?129:186);
    assert.equal(shot(14,3050,still).fade,1);
  }
});

function run(draft,initial={},paginate=null,openingLessons=draft,pubPrelude=false){
  const story=createStory(initial),conversations={},dialogue=createDialogue({story,conversations,paginate});
  const state={room:{id:"wild_halls",test5:true,interactables:[]},player:{},enemies:[],hazards:[],projectiles:[]};
  const old=[],events=[],shots=[],checkpoints=[],notices=[];
  const c=createPerformance({state,story,conversations,dialogue,openingLessons,pubPrelude,
    notify:(text,ms)=>notices.push([text,ms]),
    stage:{pose:k=>old.push(k),end:k=>old.push(k),cue:k=>old.push(k),sound:k=>events.push(k)},
    music:{playlist:()=>events.push("playlist")},openingThud:()=>events.push("thud"),
    openingView:draft?{paint:(i,t)=>shots.push([i,t]),close:()=>events.push("close")}:null,
    commit:()=>{checkpoints.push(story.snapshot());return true;},draw:b=>{if(b)old.push(b.key);}});
  return {c,dialogue,story,state,old,events,shots,checkpoints,notices};
}

for(const draft of [false,true])test((draft?"Current Adventure and Test 5":"Original script")+" • full pub, fast advance, held final line and wake",()=>{
  const {c,dialogue,story,old,events,shots,checkpoints}=run(draft);
  c.update(0,false);
  for(const [i,[name,text]] of (draft?openingLines:lines.wild_pint).entries()){
    assert.equal(c.scene,"wild_pint");
    assert.equal(c.beat,i);
    assert.equal(c.advance(),"typed");
    assert.equal(dialogue.view().speaker,name);
    assert.equal(dialogue.view().text,text);
    if(draft && i===15){
      c.update(90,false);
      assert.deepEqual(shots.at(-1),[15,0]);
    }
    if(c.advance()==="idle"){
      for(let n=0;n<10;n++)assert.equal(c.advance(),"idle");
      const size=shots.length;
      c.update(20,true);
      assert.equal(shots.length,size);
      for(let n=0;n<45&&c.scene&&c.beat===i;n++)c.update(.1,false);
    }
  }
  if(draft){
    assert.deepEqual(old,["wild_wake"]);
    assert.deepEqual(events,["thud","clink","clink","thud","close","playlist"]);
    assert.ok(checkpoints.every(s=>s.t5_c01_version===scriptVersion));
  }else{
    assert.ok(old.includes("wild_pint"));
    assert.deepEqual(shots,[]);
    assert.ok(checkpoints.every(s=>!("t5_c01_version" in s)));
  }
  assert.ok(story.get("co_pint")&&story.get("wild_pint")&&!story.get("t5_scene_wild_pint"));
  c.update(.1,false);
  assert.equal(c.scene,"wild_wake");
  assert.equal(story.get("t5_c01_first_pending"),draft);
  c.advance();
  assert.equal(dialogue.view().text,draft?"Well. This isn't the pub. Where in God's name am I?":lines.wild_wake[0][1]);
  c.advance();c.advance();
  assert.equal(dialogue.view().text,lines.wild_wake[1][1]);
  c.advance();
  if(draft){c.advance();assert.match(dialogue.view().text,/blockhead.*blocky appearance/);c.advance();}
  c.advance();assert.match(dialogue.view().text,/way home to Ireland/);c.advance();
  assert.ok(story.get("co_wake"));
});

test("C01 split pages preserve script position and cannot start a fall from page one",()=>{
  const flags={t5_scene_wild_pint:true,t5_beat:14,t5_c01_version:2};
  const pages=text=>[text.slice(0,24),text.slice(24)];
  const a=run(true,flags,pages);
  a.dialogue.update(2);assert.equal(a.c.advance(),"next");
  a.c.update(10,false);assert.deepEqual(a.shots.at(-1),[15,0]);
  const b=run(true,a.checkpoints.at(-1),pages);
  assert.equal(b.dialogue.view().index,1);
  b.dialogue.update(2);b.c.advance();b.c.update(4,false);
  assert.ok(b.story.get("co_pint"));
  assert.deepEqual(b.events,["thud","close","playlist"]);
});

function approachFirst(flags={},pilot=true,enemy={}){
  const game=run(false,{co_pint:true,co_wake:true,t5_c01_first_pending:true,...flags},null,pilot);
  Object.assign(game.state.player,{x:52,y:76,hp:5,facing:{x:0,y:-1}});
  game.state.enemies.push({id:"wl_first",x:50,y:67,hp:2,maxHp:2,mode:"idle",...enemy});
  return game;
}

test("Test 5 stages the tankard choice once before the first attack, including across checkpoints",()=>{
  const {c,state,story,dialogue,checkpoints}=approachFirst();
  state.player.y=80;
  c.update(.1,false);
  assert.ok(!c.active);
  state.player.y=76;
  c.update(.1,true);
  assert.ok(!c.active);
  state.player.attack={};
  c.update(.1,false);
  assert.ok(!c.active);
  state.player.attack=null;
  const before=structuredClone(state);
  c.update(.1,false);
  assert.equal(c.scene,"c01_tankard");
  assert.ok(!story.get("t5_c01_first_pending"));
  c.advance();
  assert.equal(dialogue.view().speaker,"Jim");
  assert.equal(dialogue.view().text,"Ah, shite. Not a sword to me name. Well, me trusty tankard will have to do!");
  const resumed=approachFirst(checkpoints.at(-1));
  assert.equal(resumed.c.scene,"c01_tankard");
  resumed.c.advance();resumed.c.advance();
  assert.ok(!resumed.c.active);
  c.advance();c.update(.1,false);
  assert.ok(!c.active);
  assert.deepEqual(state.player,before.player);
  assert.deepEqual(state.enemies,before.enemies);
  const later=approachFirst(checkpoints.at(-1));
  later.c.update(.1,false);
  assert.ok(!later.c.active);
});

test("No tankard speech on earlier editions, legacy saves, substitute enemies, cleared or engaged encounters",()=>{
  for(const game of [approachFirst({},false),approachFirst({t5_c01_first_pending:false,t5_c01_version:2}),
    approachFirst({wild_crossed:true}),approachFirst({wl_seen_hub:true,wild_inscription:true}),
    ...[{id:"later"},{hp:0},{hp:1},{disabled:true},{engaged:true},{provoked:true}].map(e=>approachFirst({},true,e))]){
    game.c.update(.1,false);
    assert.ok(!game.c.active);
  }
});

function firstBlow(action){
  const state=createState({id:"wild_halls",test5:true,playerStart:{x:5,y:5},
    bounds:{minX:0,minY:0,maxX:15,maxY:15},props:[],
    enemies:[{id:"wl_first",kind:"shambler",x:5,y:6.1,hp:0.25}]},{});
  for(let i=0;i<45;i++)step(state,{moveX:0,moveY:0,[action]:i===0},1/60);
  const hit=state.events.find(ev=>ev.type==="hit" && ev.kill);
  assert.equal(hit?.id,"wl_first");
  return hit;
}

test("Only a killing Smack earns the first shambler quip, without opening a scene or replaying on reload",()=>{
  const flags={co_wake:true,t5_c01_first_spoken:true};
  const hit=firstBlow("attack");
  const game=run(false,flags,null,true);
  game.c.firstVictory([{...hit,kill:false},{...hit,dummy:true},{...hit,id:"another"}]);
  assert.deepEqual(game.checkpoints,[]);
  game.c.firstVictory([hit,hit]);
  game.c.firstVictory([hit]);
  assert.deepEqual(game.notices,[["Jim · OHOHOHO! It's good for more than a pint, so it is!",3400]]);
  assert.ok(!game.c.active && !game.dialogue.isOpen);
  assert.equal(game.checkpoints.length,1);
  const reload=run(false,game.checkpoints[0],null,true);
  reload.c.firstVictory([hit]);
  assert.deepEqual(reload.notices,[]);
});

test("First victory stays silent for other finishes, other routes and older or advanced saves",()=>{
  const flags={co_wake:true,t5_c01_first_spoken:true};
  const smack=firstBlow("attack");
  for(const attack of ["ranged","splash"]){
    const game=run(false,flags,null,true);
    game.c.firstVictory([firstBlow(attack)]);
    game.c.firstVictory([smack]);
    assert.deepEqual(game.notices,[]);
    assert.equal(game.checkpoints.length,1);
  }
  for(const game of [run(false,flags),run(false,{co_wake:true},null,true),
    run(false,{...flags,wl_seen_hub:true},null,true),run(false,{...flags,wild_crossed:true},null,true)]){
    game.c.firstVictory([smack]);
    assert.deepEqual(game.notices,[]);
    assert.deepEqual(game.checkpoints,[]);
  }
});

test("Test 5 holds the publican clear of Jim and the mug until the reply",()=>{
  for (const still of [false,true]) {
    const end=shot(0,1200,still).pub;
    // Carry art extends 55 px left of its anchor. Jim ends at x217.
    assert.ok(end[1][0]-55 > marks.tankard[0]+16);
    if(!still) assert.deepEqual(shot(1,0).pub,end);
    assert.deepEqual(shot(1,1500,still).pub[1],marks.lower);
    assert.deepEqual(shot(1,2780,still).pub[1],marks.stand);
    assert.equal(shot(1,1829,still).barrel,false);
    assert.equal(shot(1,1830,still).barrel,true);
  }
});

const firstLesson={co_wake:true,t5_c01_first_spoken:true,lesson_t5_threat:-1};
function firstContact(action,{grace=false,early=false,pilot=true}={}){
  const state=createState({id:"wild_halls",test5:true,playerStart:{x:5,y:5},
    bounds:{minX:0,minY:0,maxX:15,maxY:15},props:[],
    enemies:[{id:"wl_first",kind:"shambler",x:5,y:6.1,hp:4}]},{});
  if(pilot)state.lessonTarget="wl_first";
  if(grace)state.player.invuln=60;
  for(let i=0;i<48;i++){
    const press=action==="block" || i===(action==="dodge"&&!early?30:0);
    step(state,{moveX:0,moveY:0,[action]:press},1/60);
  }
  return state.events;
}
test("First defence rewards only a confirmed guard, evaded contact or Beer Blast hit, once per save",()=>{
  for(const [action,line] of [["block","Not a scratch! Finest craftsmanship."],
    ["dodge","Graceful as a swan, me."],["ranged","And they told me not to waste good beer!"]]){
    const game=run(false,firstLesson,null,true);
    const events=firstContact(action);
    game.c.firstVictory(events);
    game.state.tick=200;
    game.c.firstVictory(events);
    assert.deepEqual(game.notices,[["Jim · "+line,2400]]);
    assert.equal(game.checkpoints.length,1);
    assert.ok(!game.c.active && !game.dialogue.isOpen);
    const resume=run(false,game.checkpoints[0],null,true);
    resume.c.firstVictory(events);
    assert.deepEqual(resume.notices,[]);
  }
});
test("Misses, immunity, guard breaks, off-target hits and advanced saves earn no lesson praise",()=>{
  const game=run(false,firstLesson,null,true);
  for(const events of [firstContact("dodge",{early:true}),firstContact("dodge",{grace:true}),
    firstContact("dodge",{pilot:false}),firstContact("block",{pilot:false}),
    [{type:"dodge"},{type:"spill"},{type:"impact"},{type:"block",broke:true,id:"wl_first"},
    {type:"hit",dummy:true,ranged:true,id:"wl_first"},{type:"hit",ranged:true,id:"other"}]]){
    game.c.firstVictory(events);
  }
  assert.deepEqual(game.notices,[]);
  for(const flags of [{lesson_t5_threat:0},{lesson_t5_threat:-2},{wl_seen_hub:true},
    {wild_crossed:true},{t5_c01_first_resolved:true},{t5_c01_first_spoken:false}]){
    const other=run(false,{...firstLesson,...flags},null,true);
    other.c.firstVictory(firstContact("ranged"));
    assert.deepEqual(other.notices,[]);
  }
  const legacy=run(false,firstLesson,null,false);
  legacy.c.firstVictory(firstContact("ranged"));
  assert.equal(legacy.state.lessonTarget,undefined);
  assert.deepEqual(legacy.notices,[]);
});
test("A Smack finish has priority during a lesson caption and closes the encounter",()=>{
  const game=run(false,firstLesson,null,true);
  game.state.tick=0;
  game.c.firstVictory(firstContact("block"));
  game.state.tick=60;
  game.c.firstVictory(firstContact("dodge"));
  game.c.firstVictory([firstBlow("attack")]);
  game.state.tick=250;
  game.c.firstVictory(firstContact("ranged"));
  assert.equal(game.notices.length,2);
  assert.match(game.notices.at(-1)[0],/more than a pint/);
});

test("C01 receives the pint behind the glass and releases it onto the counter before stumbling",()=>{
  const draw=trace();
  for(let t=1250;t<1890;t+=25){
    assert.notEqual(shot(12,t).pose,"reach");
    assert.equal(shot(12,t).sample,"stranger");
  }
  for(const [t,x] of [[280,196],[450,216],[620,236]]){
    const list=draw(14,t);
    assert.equal(list.find(([id,sx,sy])=>id==="props"&&sx===64&&sy===0)[5],x-32);
    assert.ok(!list.some(([id])=>id==="grips"));
  }
});

test("Jim descends at 24 fps without stepping the blackout or reduced motion",()=>{
  const poses=Array.from({length:600},(_,i)=>shot(14,1340+i).fall);
  assert.equal(new Set(poses).size,15);
  assert.equal(shot(14,1661).pose,"fall_feet_first");
  assert.equal(shot(14,1674).pose,"fall_flail");
  assert.ok(shot(14,2601).fade>shot(14,2600).fade);
  assert.equal(shot(14,1750,true).fall,0);
});
test("Current slots migrate an unfinished pub once and discard stale opening cues after progress",()=>{
  const old=createStory({t5_scene_wild_pint:true,t5_beat:10,t5_page:1,t5_read:21});
  restoreOpening(old);
  assert.ok(needsC01("adventure",{test5:true,id:"wild_halls"},old));
  const resumed=run(true,old.snapshot());
  assert.equal(resumed.c.beat,7);
  assert.equal(resumed.story.get("t5_page"),0);
  assert.equal(resumed.story.get("t5_read"),0);
  for (const proof of ["wl_seen_hub","wild_crossed","co_first"]) {
    const advanced=createStory({...old.snapshot(),[proof]:true,t5_scene_wild_wake:true,
      t5_scene_c01_tankard:true,t5_c01_first_pending:true,lesson_t5_threat:-2,tracked_side:4});
    restoreOpening(advanced);
    const version=advanced.version;
    restoreOpening(advanced);
    assert.equal(advanced.version,version);
    assert.ok(advanced.get("co_pint") && advanced.get("co_wake"));
    for (const flag of ["t5_scene_wild_pint","t5_scene_wild_wake","t5_scene_c01_tankard","t5_c01_first_pending"])
      assert.equal(advanced.get(flag),false);
    assert.equal(advanced.get("lesson_t5_threat"),-2);
    assert.equal(advanced.get("tracked_side"),4);
  }
});

test("Jim wraps the single sample with the front fingers on pickup, sip and hold",()=>{
  for(const still of [false,true]){
    const draw=trace(still);
    for(const [t,x,dx] of [[2390,97,-32],[2540,91,-32],[2600,92,-39],[3100,91,-32]]){
      const list=draw(12,t);
      const cups=list.filter(([id,sx,sy])=>id==="props"&&sx>0&&sy===0);
      assert.equal(cups.length,1);
      assert.equal(cups[0][5],dx);
      const fingers=list.find(([id])=>id==="grips");
      assert.ok(list.indexOf(fingers)>list.indexOf(cups[0]));
      assert.equal(fingers[5],x);
    }
  }
});

test("Jim waits for a clear bar, slides the pint by its body, then drops into the shaft",()=>{
  for(const still of [false,true]){
    for(let t=1890;t<2240;t+=10){
      const f=shot(12,t,still);
      assert.equal(f.sample,"bar");
      assert.deepEqual(f.pickup,[208,84]);
      if(f.pose==="reach")assert.notEqual(f.guest[0],"offer_release");
    }
    assert.equal(shot(12,2389,still).pickup[0],196+shot(12,2390,still).pull);
    assert.equal(shot(14,2410,still).shaft!==null,!still);
  }
});

import { createFirstFight } from "../src/story/firstFight.js";
function trainingGame(flags={},current=true){
  const state=createState({id:"wild_halls",test5:true,playerStart:{x:5,y:5},
    bounds:{minX:0,minY:0,maxX:15,maxY:15},props:[],
    enemies:[{id:"wl_first",kind:"shambler",x:5,y:6.1,hp:2}]},{});
  state.lessonTarget="wl_first";
  const story=createStory({co_wake:true,...flags});
  return {state,story,guide:createFirstFight(state,story,current)};
}

test("Only fresh campaigns restrict moves and tools, preserving walking, aiming direction and the menu",()=>{
  for(const {guide} of [trainingGame({wl_seen_hub:true}),trainingGame({t5_lessons:true},false)]){
    for(const a of ["attack","ranged","splash","block","dodge","Backpack","Brew","Journal"])assert.ok(guide.allowed(a));
  }
  const {guide,story,state}=trainingGame({t5_lessons:true});
  for(const a of ["attack","ranged","splash","block","dodge"]){
    const intent=guide.prepare({moveY:-1,block:true,press:{action:a}});
    assert.equal(intent.moveY,-1);
    assert.equal(intent.press,null);
    assert.equal(intent.block,false);
  }
  assert.ok(state.enemies[0].disabled && guide.allowed("Menu"));
  for(const a of ["Backpack","Brew","Journal"])assert.ok(!guide.allowed(a));
  story.apply({wl_cask1:true});
  guide.prepare({});
  assert.ok(!state.enemies[0].disabled && !guide.allowed("attack"));
  assert.equal(guide.hint(true,1),null);
  assert.ok(!guide.allowed("Backpack"));
  story.apply({t5_notes_known:true});
  assert.ok(guide.allowed("Journal") && !guide.allowed("Brew"));
});
test("The new speech waits for actual closing movement, not the pry flag or line of sight alone",()=>{
  const {state,story,c}=approachFirst({t5_lessons:true,wild_broken:true});
  const e=state.enemies[0];
  c.update(.1,false);assert.ok(!c.active);
  Object.assign(e,{engaged:true,mode:"chase",prevX:e.x,prevY:e.y});
  c.update(.1,false);assert.ok(!c.active);
  e.y+=.03;
  c.update(.1,false);assert.equal(c.scene,"c01_tankard");
  assert.ok(!story.get("t5_c01_first_pending"));
});
test("Each move counts on execution away from the zombie, then waits 90 gameplay ticks",()=>{
  const {state,story,guide}=trainingGame({t5_lessons:true,wild_broken:true,t5_c01_first_spoken:true});
  const e=state.enemies[0];
  e.x=e.y=14;
  const moves=["dodge","block","attack","ranged","splash"];
  const play=(intent={})=>{
    step(state,guide.prepare({moveX:0,moveY:0,...intent}),1/60);
    guide.events(state.events.splice(0));
  };
  for(const [n,action] of moves.entries()){
    assert.ok(guide.paused() && guide.hint(false).paused);
    guide.events([{type:"dodge"},{type:"swing"}]);
    assert.equal(Number(story.get("t5_moves")),n);
    guide.resume(action==="block");
    play({block:true});
    play();
    assert.equal(e.lessonFloor,1);
    assert.deepEqual(moves.filter(guide.allowed),moves.slice(0,n+1));
    guide.events([{type:"hit",id:e.id},{type:"evade",id:e.id},{type:"block",id:e.id,broke:false}]);
    assert.equal(Number(story.get("t5_moves")),n);
    play(action==="block"?{block:true}:{press:{action}});
    assert.equal(story.get("t5_moves"),n+1);
    const restored=trainingGame(story.snapshot());
    assert.deepEqual(moves.filter(restored.guide.allowed),moves.slice(0,n+2));
    if(n<4){
      for(let t=0;t<90;t++){
        assert.ok(!guide.paused() && !guide.allowed(moves[n+1]));
        play({block:true});
      }
      assert.ok(guide.paused());
    }
  }
  assert.equal(e.lessonFloor,undefined);
  story.apply({t5_c01_first_resolved:true,t5_pack_tip:true});
  assert.equal(guide.hint(false),null);
  assert.ok(!guide.allowed("Brew"));
  state.player.loadout.fill=1;
  assert.equal(guide.hint(false).id,"refill");
  guide.resume();
  assert.equal(guide.hint(false),null);
  assert.ok(guide.allowed("Brew"));
});
test("Repeated swings cannot bypass lessons and a dry practice Foam cast still counts",()=>{
  const {state,story,guide}=trainingGame({t5_lessons:true,wild_broken:true,t5_c01_first_spoken:true,t5_prior_moves:1,t5_moves:2});
  guide.resume();
  const e=state.enemies[0],p=state.player;
  for(let i=0;i<140;i++){
    e.x=p.x;e.y=p.y+1.1;
    step(state,guide.prepare({moveX:0,moveY:0,press:i%36===0?{action:"attack"}:null}),1/60);
    guide.events(state.events.splice(0));
  }
  assert.equal(e.hp,1);assert.equal(story.get("t5_moves"),3);
  story.apply({t5_moves:4});guide.resume();p.loadout.fill=0;
  e.y=12;
  step(state,guide.prepare({press:{action:"splash"}}),1/60);
  assert.equal(p.attack.kind,"splash");
  guide.events(state.events.splice(0));
  assert.equal(story.get("t5_moves"),5);
});
test("The first zombie can actually be guarded, followed by a lethal Smack",()=>{
  const {state,story,guide}=trainingGame({t5_lessons:true,wild_broken:true,t5_c01_first_spoken:true,t5_moves:4});
  const e=state.enemies[0];
  guide.resume();
  for(let i=0;i<65;i++){
    step(state,guide.prepare({moveX:0,moveY:0,block:true}),1/60);
    guide.events(state.events.splice(0));
  }
  assert.equal(story.get("t5_moves"),5);
  assert.equal(e.lessonFloor,undefined);
  assert.equal(state.player.hp,5);
  for(let i=0;i<30;i++)step(state,guide.prepare({moveX:0,moveY:0,attack:i===0}),1/60);
  assert.equal(e.hp,0);
});

test("A new run cannot lose the pending encounter by saving past the first scouting marker",()=>{
  const {story}=trainingGame({t5_lessons:true,wl_seen_hub:true,t5_c01_first_pending:true});
  restoreOpening(story);
  assert.ok(story.get("t5_c01_first_pending"));
  story.apply({t5_c01_first_resolved:true});
  restoreOpening(story);
  assert.ok(!story.get("t5_c01_first_pending"));
});

test("A one-heart attack-first save keeps Smack and resumes its missing lessons once each",()=>{
  let flags={t5_lessons:true,wild_broken:true,t5_c01_first_spoken:true,t5_moves:1};
  for(const [title,event] of [["Dodge",{type:"dodge"}],["Block",{}],
    ["Beer Blast",{type:"swing",ranged:true}],["Foam Splash",{type:"swing",splash:true}]]){
    const {state,story}=trainingGame(flags);
    const guide=createFirstFight(state,story,true,1);
    assert.ok(guide.allowed("attack") && guide.hint(true).title.endsWith(title));
    guide.resume();guide.prepare({});
    assert.equal(state.enemies[0].hp,1);
    state.player.blocking=title==="Block";
    guide.events([event]);
    flags=story.snapshot();
  }
  assert.equal(flags.t5_moves,5);
});

test("Low hearts wait behind instruction, unlock Backpack without requiring food and persist",()=>{
  const {state,story,guide}=trainingGame({t5_lessons:true,wild_broken:true,t5_c01_first_spoken:true});
  state.player.hp=3;
  assert.ok(!guide.allowed("Backpack"));
  state.player.hp=2;
  assert.equal(guide.hint(false).id,"first_0");
  guide.resume();
  assert.equal(guide.hint(false).id,"heal");
  assert.ok(guide.allowed("Backpack"));
  assert.equal(guide.resume(),"heal");
  assert.equal(guide.hint(true).id,"first_0");
  const restored=trainingGame(story.snapshot());
  restored.state.player.hp=1;
  restored.guide.resume();
  assert.equal(restored.guide.hint(true).id,"first_0");
  assert.ok(restored.guide.allowed("Backpack"));
});

test("A dash escaping a threatened blow during windup counts after immunity and behind cover",()=>{
  for(const cover of [false,true]){
    const {state,story,guide}=trainingGame({t5_lessons:true,wild_broken:true,t5_c01_first_spoken:true});
    guide.resume();
    for(let i=0;i<40 && !guide.paused();i++){
      if(cover && i===11)state.colliders.push({x:5.38,y:5.55,w:.8,h:.08});
      step(state,guide.prepare({moveX:0,moveY:0,press:i===9?{action:"dodge",moveX:1,moveY:0}:null}),1/60);
      guide.events(state.events.splice(0));
    }
    assert.equal(story.get("t5_moves"),1);
    assert.equal(state.player.hp,5);
    assert.ok(!guide.paused());
  }
});

test("touch supply instructions follow the actual pause buttons",()=>{
  const {guide,state}=trainingGame({t5_lessons:true,t5_moves:5,t5_c01_first_resolved:true});
  state.player.hp=1;
  state.player.loadout.fill=0;
  assert.equal(guide.hint(false,true).text,"Tap Open Backpack, then tap a Pub Pretzel twice.");
  assert.match(guide.hint(false).text,/^I opens/);
  assert.equal(guide.resume(),"heal");
  assert.match(guide.hint(false,true).text,/^Tap Continue, then ☰ → Brew/);
  assert.match(guide.hint(true).text,/^LT/);
  assert.equal(guide.resume(),"refill");
});

test("seal inspection leaves every v2 checkpoint on the same words",()=>{
  for(let i=0;i<15;i++){
    const story=createStory({t5_beat:i,t5_c01_version:2,t5_page:1,t5_read:12});
    assert.ok(migrateC01(story));
    assert.equal(story.get("t5_beat"),i+(i>=13?1:0));
    assert.equal(story.get("t5_read"),12);
    assert.equal(migrateC01(story),false);
  }
});

test("the hare passes from the stationary sample to Jim’s grip, then travels on his belt",()=>{
  const images=Object.fromEntries(Object.keys({...sheets,...floorSheets,...extra.files}).map(k=>[k,k]));
  for(const reduced of [false,true]){
    const log=[];
    const ctx={save(){},restore(){},translate(){},rotate(){},drawImage(...args){log.push(args);}};
    const paint=createC01Painter(ctx,images,extra,reduced,null,"seal");
    for(const [beat,t,x] of [[12,2220,196],[13,550,185],[13,800,null],[13,1500,null],[14,0,null],[15,500,null]]){
      log.length=0;
      paint(beat,t);
      const tags=log.filter(a=>a[0]==="seal"&&a[3]===12);
      assert.equal(tags.length,1);
      if(x!==null)assert.equal(tags[0][1],x);
      else assert.ok(tags[0][1]<160);
      if(t===550){
        assert.ok(log.indexOf(tags[0])<log.findIndex(a=>a[0]==="grips"));
        assert.ok(log.some(a=>a[0]==="seal"&&a[3]===64));
      }
      paint(beat,t);
      assert.equal(log.filter(a=>a[0]==="seal"&&a[3]===12).length,1);
    }
  }
});

test("Test 5 prelude keeps the original witness, stranger, sample and fall cues",()=>{
  assert.deepEqual(pubLines.slice(9),openingLines.slice(2));
  assert.deepEqual(pubLines.slice(9).map((_,i)=>pubCue(i+9)),openingLines.slice(2).map((_,i)=>i+2));
  const {c,dialogue,story,events,shots}=run(true,{},null,true,true);
  c.update(0,false);
  for(const [i,[name,text]] of pubLines.entries()){
    assert.equal(c.beat,i);
    assert.equal(shots.at(-1)[0],pubCue(i));
    assert.equal(story.get("t5_c01_version"),pubVersion);
    c.advance();
    assert.equal(dialogue.view().speaker,name);
    assert.equal(dialogue.view().text,text);
    if(i===22){c.update(10,false);assert.deepEqual(shots.at(-1),[15,0]);}
    c.advance();
    if(c.beat===i)c.update(10,false);
  }
  assert.deepEqual(events,["thud","clink","clink","thud","close","playlist"]);
  assert.ok(story.get("co_pint") && story.get("t5_c01_first_pending"));
});

test("Test 5 reload maps older pub cursors once and retains unchanged page offsets",()=>{
  for(const [version,n] of [[1,14],[2,15],[3,16],[4,23]])for(let i=0;i<n;i++){
    const initial={t5_scene_wild_pint:true,t5_beat:i,t5_c01_version:version,t5_page:1,t5_read:9};
    const s=createStory(initial), old=createStory(initial);
    migrateC01(old);
    const prior=old.get("t5_beat");
    const next=version===4?i:prior?prior+7:0;
    assert.equal(migratePub(s),version!==4);
    assert.equal(s.get("t5_beat"),next);
    assert.equal(s.get("t5_read"),version===4||version>=2&&prior>=2?9:0);
    assert.equal(migratePub(s),false);
    const resumed=run(true,{...initial,t5_page:0,t5_read:0},null,true,true);
    assert.equal(resumed.c.beat,next);
    assert.deepEqual(resumed.shots.at(-1),[pubCue(next),0]);
    resumed.c.update(10,false);
    assert.deepEqual(resumed.events,[]);
  }
});
