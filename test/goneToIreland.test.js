import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as game from "../src/data/goneToIreland/index.js";
import {chapters} from "../src/data/goneToIreland/chapters.js";
import {chapters as five} from "../src/data/test5/chapters.js";
import {buildTrial as old} from "../src/data/test5/index.js";
import {createStory} from "../src/story/story.js";
import {createDialogue} from "../src/dialogue/dialogue.js";
import {createState,indexDefs} from "../src/sim/index.js";
import {passageOpen,objectiveCue} from "../src/story/ledgerCompass.js";
import {chapterLaunchUrl,resolveChapter} from "../src/data/test4ChapterRouting.js";
import {saveKey} from "../src/save/save.js";
import {walkable} from "./walkable.js";
import {next,script,dryTapVoiceScenes,dryTapFollowupScenes,memoryVoiceScenes,voiceScene} from "../src/data/goneToIreland/scenes.js";
import {sceneBook} from "../src/data/test5/scenes.js";
import {hedge,hand} from "../src/data/goneToIreland/lines.js";
import {introductionStarts,shot} from "../src/render/introductions.js";
import {clips} from "../src/audio/voices.js";
import {chapters as checkpoints} from "../src/data/goneToIreland/checkpoints.js";

const defs=Object.assign({},...["props","buildings"].map(k=>indexDefs(JSON.parse(readFileSync("assets/"+k+"/manifest.json")),k)));
function run(id,speech,edition=game){
  const save=(id.startsWith("intro_")?introductionStarts(checkpoints)[id]:chapters[id]).save, story=createStory(save.story.flags),g=story.get;
  let w=edition.buildTrial(save),s,c,d;
  function enter(room){
    if(room==="dry_arrival"&&g("co_route")&&!w.dry_arrival.npcs.some(n=>n.id==="nessa"))w=edition.buildTrial({story:{flags:story.snapshot()}});
    s=createState(w[room],defs);
    const conversations={...s.room.conversations};
    d=createDialogue({story,conversations});
    c=edition.createPerformance({state:s,story,conversations,dialogue:d,commit:()=>true,notify(){},
      speech,stage:{visual:{},cue(){},pose(){},end(){},sound(){},memory:()=>true,reveal(){}}});
    c.skipReveal();
  }
  enter(save.room);
  function finish(...choices){
    for(let i=0;i<180&&c.active;i++){
      c.update(5,false);
      if(!d.isOpen)continue;
      d.update(60);
      if(d.choosing){
        const index=choices.shift();
        assert.ok(d.view().choices.options[index],c.scene+" "+index);
        c.advance(index);
      }else c.advance();
    }
    assert.ok(!c.active,c.scene);
    assert.deepEqual(choices,[]);
  }
  function begin(id){
    const t=[...s.room.npcs,...s.room.interactables].find(t=>t.id===id);
    assert.ok(t,id);
    const key=edition.stationScene(t,story);assert.ok(key,id);assert.ok(c.begin(key),key);
  }
  function talk(id,...choices){begin(id);finish(...choices);}
  function auto(key,x,y,...choices){
    Object.assign(s.player,{x,y});
    assert.equal(next(s,story),key);assert.ok(c.begin(key));finish(...choices);
  }
  function goal(id){
    const a=edition.roundGoal(story,s.room,false);assert.equal(a.roundStep,id);
    assert.ok(objectiveCue(w,s.room,story,a),id);
  }
  return {g,story,enter,begin,finish,talk,auto,goal,cancel:()=>c.cancel(),get room(){return s.room;}};
}
test("sixth edition and chapter saves never replace Test 5",()=>{
  assert.notEqual(saveKey("test5"),saveKey("test6"));
  for(const [id,{save}] of Object.entries(chapters)){
    const p=new URL(chapterLaunchUrl("/game.html",chapters,id,"abcdef","test6"),"https://example.org").searchParams;
    assert.equal(resolveChapter(p,chapters,"test6").seed.room,save.room);
    assert.equal(resolveChapter(p,five,"test5"),null);
    assert.equal(five[id].save.story.flags.gi_peg,undefined);
  }
  assert.equal(old(five.receiving.save).uw_1.exits.find(t=>t.id==="Down").when.gi_moved,undefined);
});
test("Melvin and Peg unlock the north road, pub post is retryable",()=>{
  const a=run("meadow");
  a.story.apply({arch_arrival:true,co_first:true,co_chicken:true,co_gravy:true});
  a.auto("meeting",19,11);assert.ok(a.g("co_seal"));
  assert.ok(!passageOpen(a.room.exits[0],a.story));
  a.auto("gi_kindness",16,6);assert.ok(passageOpen(a.room.exits[0],a.story));
  const b=run("tap");
  b.talk("publican",2);b.goal("gi_brief");b.talk("publican");b.goal("gi_post");
  b.talk("tc4_rts_shelf",0,1,2,3);assert.ok(b.g("co_publican"));
  const after=run("investigation");after.enter("dry_tap");after.talk("mike-mcgurk",0,1);assert.ok(after.g("gi_env1"));
  b.enter("dry_workshop_ne");b.talk("villager-tradesman");assert.ok(b.g("gi_env2"));
});
const scene=(a,id)=>game.stationScene([...a.room.npcs,...a.room.interactables].find(t=>t.id===id),a.story);
test("shortcut plays the investigation: two pages, optional notice, then evidence in either order",()=>{
  for(const flip of [false,true]){
    const a=run("investigation");
    assert.equal(a.g("t5_leaf"),0);a.goal("gi_register");
    a.talk("search",0,0,2); // inward, outward, close
    assert.equal(a.g("t5_leaf"),2);a.goal("gi_clerk");
    assert.equal(scene(a,"search"),"gi_clerk");
    if(flip)a.talk("gi_notice"); else assert.ok(!a.g("gi_finding"));
    a.goal("gi_clerk");a.talk("search");assert.ok(a.g("gi_inspect"));
    a.talk("search");assert.ok(!a.g("co_route"),"nothing to show yet");
    for(const id of flip?["gi_stampbox","gi_absbook"]:["gi_absbook","gi_stampbox"])a.talk(id);
    a.talk("gi_hook");
    a.talk("search",3); // back out
    a.talk("search",2,0,3); // coat is the wrong evidence, then back out
    assert.ok(!a.g("co_route"));
    assert.equal(scene(a,"gi_records"),"desk_menu");assert.equal(scene(a,"circular"),"circular");
    a.talk("gi_records",1,1,0,2); // review the inward page again, back, close
    a.talk("search",flip?1:0,0);
    assert.ok(a.g("co_route")&&a.g("gi_absences"));
    assert.equal(scene(a,"gi_absbook"),"gi_absences","evidence stays readable");
  }
});
test("standing at the counter reaches the case, not only the records",()=>{
  const w=game.buildTrial(chapters.investigation.save);
  const s=createState(w.dry_office,defs);
  Object.assign(s.player,{x:12,y:8.4,facing:{x:0,y:-1}});
  const t=findInteractable(s).target;
  assert.equal(t.id,"search");
  assert.equal(game.stationScene(t,createStory({co_recipe:true,t5_search:true,t5_leaf:2,gi_finding:true,gi_inspect:true})),"gi_compare");
});
test("full start reaches the register through the mayor, and old saves keep their place",()=>{
  const a=run("investigation");a.story.apply({t5_search:false});
  assert.equal(scene(a,"mayor"),"mayor");assert.equal(scene(a,"search"),"mayor");
  a.talk("mayor",0,0,2);assert.equal(a.g("t5_leaf"),2);
  const old=run("investigation");old.story.apply({t5_leaf:5,gi_inspect:true,gi_names:true,gi_date:true,gi_clerk:true});
  old.goal("gi_clerk");old.talk("mayor",0,0);assert.ok(old.g("co_route"));
});
test("a load is counted once, the oak in either order, Peg, tally and wrong stamp",()=>{
  for(const early of [true,false]){
    const a=run("woods");a.goal("gi_weigh");
    function oak(){a.talk("gi_tree",0,1,early?0:1);}
    if(early)oak();
    a.talk("odo");a.talk("odo",0,0,1,2);assert.equal(a.g("gi_knocks"),3);
    if(!early){a.goal("gi_oak");oak();}
    a.auto("gi_sums",40,55,0,1,2);
    if(early){a.story.apply({forest_camp:true});a.talk("forest-load");a.talk("forest-shrine");}
    a.enter("dry_arrival");a.goal("carter");a.talk("nessa",1);a.goal("gi_truth");
    a.talk("dry-stool");assert.ok(!a.g("t5_brass"));
    a.enter("dry_meadow_cottage");a.talk("villager-elder-woman",+early);
    a.enter("dry_arrival");a.talk("dry-stool");a.talk("nessa");
    assert.equal(game.stationScene(a.room.npcs.find(n=>n.run==="nessa"),a.story),"ride");
    a.enter("dry_forest");a.talk("odo",0,1);
    assert.ok(a.g("t5_empty_run"));a.auto("offer",78,18);assert.ok(passageOpen(a.room.exits.find(e=>e.id==="east"),a.story));
    if(!early){assert.ok(!a.g("round_hops")&&!a.g("round_water"));a.enter("uw_1");assert.ok(a.g("co_route"));}
  }
});
test("both counterweights, all three Thursday choices and onward passage",()=>{
  for(const choice of [0,1,2]){
    const a=run("receiving"),down=a.room.exits.find(e=>e.id==="Down");
    a.auto("gi_mouth",48,75);
    for(const [flag,scene] of choice===1?[["uw_hook","gi_caps"],["uw_wheel","gi_casks"]]:[["uw_wheel","gi_casks"],["uw_hook","gi_caps"]]){
      a.story.apply({[flag]:true});a.auto(scene,48,48);
    }
    a.story.apply({uw_twin:true});assert.ok(!passageOpen(down,a.story));
    a.auto("gi_book",48,16,choice);assert.equal(a.g("gi_thursday"),choice+1);
    a.auto("gi_song",76,8);assert.ok(passageOpen(down,a.story));
  }
});
test("woods oak and cart landing are on the traversable side of the forest",()=>{
  const s=createState(game.buildTrial(chapters.woods.save).dry_forest,defs);
  Object.assign(s.player,{x:40,y:61});const reachable=walkable(s);
  assert.ok(reachable(22,28)||reachable(22,29));
});
test("the chapter town keeps schedules and the brewers’ stall without changing Five",()=>{
  const w=game.buildTrial(chapters.town.save),town=w.trade_square;
  assert.ok(town.tradeVisit&&town.network);
  assert.equal(town.interactables.find(t=>t.id==="stall_malt").device.market,"malt");
  assert.match(town.conversations.trade_square_notice_53_49.lines.join(" "),/Brew supplies/);
  assert.ok(old(five.town.save).trade_square.interactables.some(t=>t.id==="stall_pub"));
});
test("slate, optional evidence and commission records follow actual discoveries",()=>{
  const a=run("woods"),w=game.buildTrial(chapters.woods.save);
  const pages=game.createNotes(w,a.story,{chapter:"woods"}).pages;
  assert.match(pages()[0].text,/Letters left/);
  assert.doesNotMatch(pages()[0].text,/Halloran/);
  a.story.apply({gi_truth:true,gi_oak:true,gi_env1:true,gi_env2:true,gi_env3:true,gi_env4:true});
  assert.match(pages()[0].text,/Six stamps/);
  a.enter("dry_tap");a.talk("tc4_rts_shelf");assert.match(pages()[0].text,/BEFORE HAND/);
});

import {findInteractable} from "../src/sim/interact.js";
import {createTest5Route} from "../src/data/test5/route.js";
test("the live collision and compass can reach each new valley stop",()=>{
  const save=chapters.woods.save, w=game.buildTrial(save),story=createStory(save.story.flags);
  for(const [id,x,y,targets] of [
    ["dry_tap",12,14,["round_guild","tc4_rts_shelf","mike-mcgurk"]],
    ["dry_office",12,12,["search","circular","gi_records","gi_hook","gi_absbook","gi_stampbox","gi_notice"]],
    ["dry_meadow_cottage",12,14,["villager-elder-woman"]],
    ["dry_cottage_east",12,14,["gi_gravy"]],
    ["dry_workshop_ne",12,14,["villager-tradesman"]],
    ["dry_arrival",16,2,["nessa","dry-stool"]],
    ["dry_forest",40,61,["odo","gi_tree","forest-load","forest-shrine"]]
  ]){
    const room=w[id],s=createState(room,defs);
    Object.assign(s.player,{x,y});
    const can=walkable(s);
    for(const target of targets){
      const t=[...s.interactables,...s.npcs].find(i=>i.id===target);
      let found=false;
      for(let i=Math.floor(t.x)-3;i<t.x+3;i+=.5)for(let j=Math.floor(t.y)-3;j<t.y+3;j+=.5){
        if(!can(i,j))continue;
        const angle=Math.atan2(t.y-j,t.x-i);
        const player={...s.player,x:i,y:j,facing:{x:Math.cos(angle),y:Math.sin(angle)}};
        if(findInteractable({...s,player})?.target.id===target)found=true;
      }
      assert.ok(found,target);
      const objective=()=>({navigation:{id:target,room:id,target,label:target}});
      assert.ok(createTest5Route(w,s,story,objective,defs)(s.player),target+" compass");
    }
  }
});

import {questSelection} from "../src/story/questSelection.js";
import {activeColliders} from "../src/sim/gates.js";
import {resolveCircleAabb} from "../src/sim/collision.js";
import {inZone} from "../src/sim/interact.js";
test("Dry Tap directions follow the counter, right shelf, side cask and village door",()=>{
  const save=chapters.tap.save,w=game.buildTrial(save),story=createStory(save.story.flags);
  const s=createState(w.dry_tap,defs),p=s.player;
  const guide=createTest5Route(w,s,story,()=>questSelection(game.roundGoal(story,s.room,false),story),defs);
  function follow(id,prefix="main:"){
    game.syncReturnToSenderStations(s,story);
    for(let n=0;n<300;n++){
      const c=guide(p);
      assert.ok(c?.stage.startsWith(prefix),JSON.stringify({id,x:p.x,y:p.y,c}));
      if(c.search){
        assert.equal(s.room.exits.find(e=>inZone(p,e))?.id||findInteractable(s)?.target.id,id);
        return;
      }
      const dx=c.x-p.x,dy=c.y-p.y,d=Math.hypot(dx,dy);
      p.facing={x:dx/d,y:dy/d};
      p.x+=p.facing.x*Math.min(.15,d);p.y+=p.facing.y*Math.min(.15,d);
      assert.ok(!activeColliders(s).some(b=>resolveCircleAabb({...p},p.radius-1e-6,b)),id);
    }
    assert.fail("stuck heading to "+id);
  }
  assert.ok(walkable(s)(20,4.5));
  assert.equal(old(five.tap.save).dry_tap.props.find(t=>t.x===20).y,5);
  follow("round_guild");
  story.apply({gi_tap:true,gi_brief:true});
  follow("gi_mail");
  assert.equal(game.stationScene(findInteractable(s).target,story),"gi_parcels");
  story.apply({gi_post:true,gi_slate:true,co_publican:true,round_tasting:true,tracked_side:3});
  follow("round_barrel","side:3:");
  assert.ok(!s.interactables.some(t=>t.id==="gi_mail"));
  story.apply({tracked_side:0});
  follow("door");
});

test("Return to Sender stays a side bearing up to the actual office and shelf interactions",()=>{
  const save=chapters.tap.save,w=game.buildTrial(save);
  const story=createStory({...save.story.flags,co_supper:true,co_publican:true,tc4_rts_started:true,tracked_side:1});
  for(const [room,id,flags] of [["dry_office","tc4_rts_mayor",{}],["dry_office","tc4_rts_records",{tc4_rts_requested:true}],
    ["dry_tap","tc4_rts_shelf",{tc4_rts_sorted:true}]]){
    story.apply(flags);
    const s=createState(w[room],defs);
    game.syncReturnToSenderStations(s,story);
    const guide=createTest5Route(w,s,story,()=>questSelection(game.roundGoal(story,s.room,false),story),defs);
    const cue=guide(s.player);
    assert.match(cue.stage,/^side:1:/);
    assert.ok(!cue.search);
    const t=s.interactables.find(t=>t.id===id);
    Object.assign(s.player,{x:t.x,y:t.y+.5,facing:{x:0,y:-1}});
    assert.equal(findInteractable(s).target.id,id);
    assert.ok(guide(s.player).search);
  }
});

test("Six hides village leads through refusal and retains accepted quests on reload",()=>{
  const a=run("investigation");
  a.enter("dry_tap");
  const goal=(story=a.story)=>questSelection(game.roundGoal(story,a.room,false),story);
  const ids=()=>goal().sides.map(q=>q.id);
  const marker=id=>game.questMarker([...a.room.npcs,...a.room.interactables].find(t=>t.id===id),a.story,{room:a.room});
  assert.deepEqual(ids(),[]);
  assert.equal(marker("publican"),"side");
  assert.equal(marker("mark-mcflurp"),"side");
  a.talk("publican",1,0);
  a.talk("mark-mcflurp",0);
  assert.deepEqual(ids(),[]);
  assert.equal(marker("publican"),"side");
  a.talk("publican",1,1);
  assert.deepEqual(ids(),["cask"]);
  assert.equal(marker("publican"),null);
  a.talk("mark-mcflurp",2);
  assert.equal(marker("mark-mcflurp"),null);
  a.enter("dry_village");
  assert.equal(marker("laundry"),"side");
  a.talk("laundry");
  assert.equal(marker("laundry"),null);
  assert.deepEqual(ids(),["taste","linen","cask"]);
  for(const tracked_side of [2,3,4]){
    const resumed=createStory({...a.story.snapshot(),tracked_side});
    assert.equal(goal(resumed).questPicker.active,tracked_side);
  }
  a.story.apply({round_cask_member:true,tc3_bitter_paid:true,round_mended:true});
  assert.equal(goal().sides.filter(q=>q.done).length,3);
  assert.ok(!goal().questPicker.choices.some(q=>q.trackingId));
});
test("Six preserves gold priority and requires opting into the supper table quest",()=>{
  const a=run("tap");a.enter("dry_tap");
  assert.equal(game.questMarker(a.room.npcs[0],a.story,{room:a.room}),"main");
  const b=run("town");b.enter("dry_tap");
  const log=()=>game.roundGoal(b.story,b.room,false);
  assert.ok(!log().local?.includes("Hare mark"));
  b.talk("tc4_rts_hare_mark",0);
  assert.deepEqual(log().sides,[]);
  b.talk("tc4_rts_hare_mark",1);
  assert.deepEqual(log().sides.map(q=>q.id),["return_to_sender"]);
});
test("Melvin's thread can start in the woods, then move from tracked to completed",()=>{
  const a=run("woods");
  const goal=()=>questSelection(game.roundGoal(a.story,a.room,false),a.story);
  a.story.apply({tracked_side:4});
  assert.equal(goal().questPicker.active,0);
  a.enter("dry_forest");a.talk("round_linen");
  assert.equal(goal().questPicker.active,4);
  a.enter("dry_village");a.talk("laundry");
  assert.ok(goal().sides.find(q=>q.id==="linen").done);
  assert.equal(goal().questPicker.active,0);
});

// Every item worth walking to, on the roomier meadow and the long road.
function stand(room,flags={}){
  const s=createState(structuredClone(room),defs);
  for(const g of s.gates)if(g.openWhen)g.open=!!flags[g.openWhen];
  return s;
}
const nearby=(reach,t,slack)=>{
  for(let dy=-slack;dy<=slack;dy+=.5)for(let dx=-slack;dx<=slack;dx+=.5)
    if(reach(Math.round((t.x+dx)*2)/2,Math.round((t.y+dy)*2)/2))return true;
  return false;
};
test("meadow and long road: the walk and every detour are reachable both ways",()=>{
  const w=game.buildTrial(chapters.town.save), flags={orchard_gate:true,cart_open:true};
  for(const [id,from] of [["dry_arrival","south"],["dry_arrival","north"],["dry_crossing","south"],["dry_crossing","north"]]){
    const room=w[id], s=stand(room,flags);
    Object.assign(s.player,room.spawns[from]);
    const reach=walkable(s);
    for(const e of room.exits)if(e.to)assert.ok(nearby(reach,e,1.5),id+" "+from+" exit "+e.id);
    for(const t of [...room.interactables,...room.npcs])assert.equal(nearby(reach,t,1.5),t.id!=="gi_way_lane",id+" "+from+" "+t.id);
    for(const p of room.pickups??[]){
      const behindCrate=p.id==="gi_meadow_water"||p.id==="gi_meadow_yeast";
      assert.equal(nearby(reach,p,.5),!behindCrate,id+" "+from+" "+p.id);
    }
    for(const t of room.targets??[])assert.ok(nearby(reach,t,1.5),id+" "+from+" "+t.id);
  }
  // Breaking the crate is only ever optional, and opens the nook.
  const s=stand(w.dry_arrival,{gi_meadow_crate:true});
  Object.assign(s.player,w.dry_arrival.spawns.north);
  assert.ok(walkable(s)(42,28));
  const lane=stand(w.dry_crossing,{gi_road_crate_a:true});
  Object.assign(lane.player,w.dry_crossing.spawns.south);
  assert.ok(nearby(walkable(lane),w.dry_crossing.interactables.find(t=>t.id==="gi_way_lane"),1.5));
  assert.equal(w.dry_crossing.bounds.maxY,104);
  assert.ok(w.dry_crossing.exits.every(e=>!(e.when??{}).gi_road_crate_a));
});
test("meadow and long road: arrivals, older saves and other campaigns line up",()=>{
  const w=game.buildTrial(chapters.town.save);
  const up=w.dry_arrival.exits.find(e=>e.id==="north");
  assert.deepEqual(up.to,{room:"dry_crossing",...w.dry_crossing.spawns.south});
  assert.deepEqual(up.when,{co_seal:true,gi_peg:true});
  const down=w.dry_crossing.exits.find(e=>e.id==="south");
  assert.equal(down.to.room,"dry_arrival");
  const top=w.dry_crossing.exits.find(e=>e.id==="north");
  assert.equal(top.to.room,"dry_village");
  const town=w.dry_village.exits.find(e=>e.to?.room==="dry_crossing");
  assert.ok(town.to.y<6);
  const save={room:"dry_crossing",player:{x:16,y:19},story:{flags:{...chapters.town.save.story.flags}},
    ground:[{room:"dry_crossing",x:5,y:5},{room:"dry_arrival",x:5,y:5}]};
  game.buildTrial(save);
  assert.equal(save.player.y,101);
  assert.deepEqual(save.ground.map(k=>k.y),[87,5]);
  const fresh={room:"dry_crossing",player:{x:16,y:5},story:{flags:{...save.story.flags,gi_road2:true}}};
  game.buildTrial(fresh);assert.equal(fresh.player.y,5);
  const before=old(five.town.save);
  assert.deepEqual(before.dry_arrival.bounds,{minX:0,minY:0,maxX:32,maxY:22});
  assert.deepEqual(before.dry_crossing.bounds,{minX:0,minY:0,maxX:32,maxY:22});
});
test("meadow and long road: optional remarks, one-time coins, old beats in place",()=>{
  const a=run("meadow");
  a.talk("gi_way_saucer");a.talk("gi_way_saucer");assert.equal(a.g("schnitzel_coin")||0,3);
  a.talk("gi_way_stones");a.talk("gi_way_picnic");a.talk("gi_way_waller");
  a.enter("dry_crossing");
  for(const id of ["gi_way_hops","gi_way_toll","gi_way_picker","gi_way_drayman","gi_way_lane","gi_way_lane"])a.talk(id);
  assert.equal(a.g("schnitzel_coin"),6);
  assert.ok(a.g("gi_way_lane_found"));
  assert.equal(a.room.enemies.find(e=>e.id==="bridge-hen").y,90);
});

test("returning from a village shortcut or legacy village save reaches the north end",()=>{
  const w=game.buildTrial(), story=createStory({});
  game.syncReturnToSenderStations(stand(w.dry_village),story);
  const entry=w.dry_village.exits.find(e=>e.to?.room==="dry_crossing").to;
  const save={room:entry.room,player:{x:entry.x,y:entry.y},story:{flags:story.snapshot()}};
  game.buildTrial(save);
  assert.equal(save.player.y,w.dry_crossing.spawns.north.y);
});

for(const choice of [0,1,2])test("Dry Tap answer "+choice+" preserves the separate counter, parcel and cottage triggers",()=>{
  const a=run("tap");
  a.auto("publican",12,8.75,choice);
  assert.equal(!!a.g("gi_told_horse"),choice===1);
  assert.ok(a.g("gi_tap")&&!a.g("gi_brief"));
  a.goal("gi_brief");
  a.enter("dry_tap");
  a.talk("publican");
  assert.ok(a.g("gi_brief")&&!a.g("co_publican"));
  a.goal("gi_post");
  a.talk("gi_mail",3);
  assert.ok(a.g("co_publican")&&!a.g("co_friends"));
  a.enter("dry_village");
  a.auto("entrance",38,27);
  assert.ok(a.g("co_pies")&&a.g("co_friends"));
});

test("only the Test 6 cottage recognizes the Irish sample, on the original table beats",()=>{
 const story=createStory({}), book=sceneBook(story), original=structuredClone(book.pies);
 const {rows,...flow}=script("pies",book,story.get);
 assert.deepEqual(flow, {set:original.set,next:original.next,choices:original.choices,cancel:original.cancel});
 assert.deepEqual(rows.slice(0,3),original.rows.slice(0,3));
 assert.deepEqual(rows.slice(5),original.rows.slice(5));
 assert.equal(rows[3][0],"Jim");assert.match(rows[3][1],/hooded fella.*Ireland.*cell/);
 assert.equal(rows[4][0],"Mr. Farty Pants");assert.match(rows[4][1],/Granny’s hare.*Ireland.*short leg/);
 assert.deepEqual(book.pies,original);
 assert.equal(book.pies.rows[4][1],"Short leg. Try it now.");
});
test("Melvin questions Jim's account on the hand panel before recognizing the seal",()=>{
 const rows=[...hedge,...hand], index=rows.findIndex(r=>r[1].includes("A road through a house?"));
 assert.equal(index,22);
 assert.match(rows[14][1],/‘Ireland’ is a place in fairy tales/);
 assert.match(rows[15][1],/I’m from Ireland/);
 assert.match(rows[16][1],/wearing underwear/);
 assert.match(rows[26][1],/must have bumped your head/);
 assert.match(rows[27][1],/publican at the Dry Tap/);
 assert.match(rows[index-1][1],/road running right through the house/);
 assert.match(rows[index+1][1],/That lead seal/);
 assert.equal(shot("meeting",index),"hand");assert.equal(shot("meeting",index+1),"seal");
 for(const [speaker,text] of rows){
   const clip=clips.find(c=>c.scene==="meeting"&&c.speaker===speaker&&c.text===text);
   assert.ok(clip,text);assert.ok(readFileSync(clip.path).length,text);
 }
 // A pending beat from the previous Test 6 edition resumes the same
 // voiced seal line, without playing that line twice.
 const save=introductionStarts(checkpoints).intro_melvin.save;
 const story=createStory({...save.story.flags,t5_scene_meeting:true,t5_intro_version:1,t5_beat:21});
 const state=createState(game.buildTrial(save)[save.room],defs), conversations={...state.room.conversations};
 const dialogue=createDialogue({story,conversations}), calls=[];
 const director=game.createPerformance({state,story,conversations,dialogue,commit:()=>true,notify(){},
   speech:{say:(...args)=>calls.push(args),stop(){}},
   stage:{visual:{},cue(){},pose(){},end(){},sound(){},memory:()=>true,reveal(){}}});
 assert.equal(director.beat,23);
 assert.equal(story.get("t5_intro_version"),2);
 assert.deepEqual(calls,[["meeting",...rows[23]]]);
});
test("Dry Tap all three choice paths voice each spoken beat once, stop on advance, and preserve flags",()=>{
 const story=createStory({}), book=sceneBook(story);
 const all=dryTapVoiceScenes.flatMap(id=>script(id,book,story.get).rows.filter(r=>r[0]).map(r=>[id,...r]));
 assert.equal(all.length,30);
 for(const [scene,speaker,text] of all){
   const clip=clips.find(c=>c.scene===scene&&c.speaker===speaker&&c.text===text);
   assert.ok(clip,text);assert.ok(readFileSync(clip.path).length,clip.path);
 }
 for(const choice of [0,1,2]){
   const calls=[];let stops=0;
   const a=run("tap",{say:(...args)=>calls.push(args),stop:()=>stops++});
   a.auto("publican",12,8.75,choice);
   assert.ok(a.g("gi_tap")&&!a.g("gi_brief"));
   a.enter("dry_tap");a.talk("publican");assert.ok(a.g("gi_brief"));
   const expected=all.filter(row=>row[0]!=="gi_asking"||choice===2);
   assert.deepEqual(calls,expected);
   assert.ok(stops>=calls.length);
   a.talk("gi_mail",3);assert.ok(a.g("co_publican"));
   const parcel=script("gi_slate",sceneBook(a.story),a.story.get).rows.filter(r=>r[0]).map(r=>["gi_slate",...r]);
   assert.deepEqual(calls,[...expected,...parcel],"the parcel result's dialogue is now voiced");
 }
});
test("early Dry Tap follow-up variants all have exact reviewed speech and visible panels",()=>{
 const flags=["ev_round","co_brew","round_offering","co_friends","t5_declined","round_barrel","round_porter","round_cart"];
 const variants=new Set();
 for(let mask=0;mask<2**flags.length;mask++){
   const story=createStory(Object.fromEntries(flags.map((f,i)=>[f,Boolean(mask&(1<<i))])));
   const book=sceneBook(story);
   for(const id of dryTapFollowupScenes){
     const rows=(script(id,book,story.get)??book[id]).rows;
     assert.equal(voiceScene(id),id);
     for(const [i,[speaker,text]] of rows.entries()){
       assert.ok(shot(id,i),id);
       if(!speaker)continue;
       const clip=clips.find(c=>c.scene===id&&c.speaker===speaker&&c.text===text);
       assert.ok(clip,text);
       assert.ok(readFileSync(clip.path).length>1000,clip.path);
       variants.add(clip.path);
     }
   }
 }
 assert.equal(variants.size,29);
 assert.equal(voiceScene("register"),null);
});
test("actual Dry Tap retry, slate, optional guild and repeat counter can advance and cancel voiced interactions",()=>{
 const calls=[];let stops=0;
 const a=run("tap",{say:(...args)=>calls.push(args),stop:()=>stops++});
 a.talk("publican",0);a.talk("publican");
 calls.length=0;
 a.story.apply({ev_round:true});a.talk("gi_mail",0,1,2,3);
 assert.ok(a.g("co_publican")&&a.g("gi_post"));
 assert.deepEqual(calls,[
  ["gi_lunch","Publican","That’s my lunch."],
  ...script("gi_slate",sceneBook(a.story),a.story.get).rows.filter(r=>r[0]).map(r=>["gi_slate",...r])
 ]);
 calls.length=0; a.talk("publican",1,0);assert.ok(a.g("t5_declined"));
 assert.ok(calls.some(c=>c[0]==="later_guild"));
 calls.length=0; a.talk("publican",1,1);assert.ok(a.g("round_tasting"));
 assert.ok(calls.some(c=>c[0]==="waters"));
 assert.ok(calls.some(c=>c[2]==="Ready to put that tongue to work?"));
 a.story.apply({round_barrel:true,round_cart:true}); calls.length=0;
 a.talk("publican",1);assert.deepEqual(calls.at(-1),["notes","Publican","Still to try: Porter."]);
 a.story.apply({round_porter:true,round_exposed:true});calls.length=0;
 a.talk("publican",1);assert.ok(a.g("round_cask_member"));assert.ok(calls.some(c=>c[0]==="member"));
 a.talk("publican",1);assert.ok(calls.some(c=>c[0]==="minutes"));
 a.begin("publican");const before=stops;assert.ok(a.cancel());assert.equal(stops,before+1);
});
test("real Meeting Melvin preview advances each exact spoken beat once and stops at party join",()=>{
 const calls=[];let stops=0;
 const a=run("intro_melvin",{say:(...args)=>calls.push(args),stop:()=>stops++});
 a.auto("meeting",18,12);
 assert.ok(a.g("co_seal"));
 assert.deepEqual(calls,[...hedge,...hand].map(row=>["meeting",...row]));
 assert.equal(stops,calls.length);
});

test("Drayman gives two optional conversations and no reward or compulsory quest",()=>{
 const a=run("woods");a.enter("dry_crossing");
 a.story.apply({co_affliction:true,co_friends:true,gi_people:false});
 a.talk("gi_way_drayman");assert.ok(a.g("gi_way_drayman_met"));assert.ok(!a.g("gi_way_drayman_told"));
 a.talk("gi_way_drayman");assert.ok(!a.g("gi_way_drayman_told"));
 a.story.apply({gi_people:true});a.talk("gi_way_drayman");assert.ok(a.g("gi_way_drayman_told"));
 const b=run("woods");b.enter("dry_crossing");b.story.apply({co_affliction:false});b.talk("gi_way_drayman");assert.ok(!b.g("gi_way_drayman_met"));
});
test("three measured loads unblock a legacy save without counting again",()=>{
 const a=run("woods");a.story.apply({gi_odo:true,gi_knocks:3,gi_test0:true,gi_test1:true,gi_test2:true,gi_bank:true});
 a.talk("odo",0);assert.equal(a.g("gi_knocks"),3);assert.ok(a.g("gi_trudi"));
});

test("mandatory field nest reveals Fintan’s coat; legacy recipe can still find it",()=>{
 const a=run("investigation");a.story.apply({co_recipe:false,gi_coat:false,co_fields_clear:true});a.enter("dry_fields");
 a.talk("nest");assert.ok(a.g("co_recipe")&&a.g("gi_coat"));assert.ok(!a.g("gi_env4"));
 a.talk("nest",0);assert.ok(a.g("gi_env4"));
 const old=run("investigation");old.story.apply({co_recipe:true,gi_coat:false});old.enter("dry_fields");
 old.talk("nest",0);assert.ok(old.g("gi_coat"));
});

test("folklore wildlife is Test Six valley-only, passable, talkable, and persists discovery as story flags",async()=>{
 const {folklorePlacements,attachFolklore,stepFolklore,folkloreConversations}=await import("../src/sim/folklore.js");
 const {findInteractable}=await import("../src/sim/interact.js");
 const {resolveConversation}=await import("../src/dialogue/dialogue.js");
 assert.deepEqual(folklorePlacements("test5","dry_arrival"),[]);
 assert.deepEqual(folklorePlacements("test6","ie_village"),[]);
 const w=game.buildTrial(chapters.meadow.save);
 for(const room of ["dry_arrival","dry_crossing"]){
  const state=createState(w[room],defs),colliders=state.colliders.length,enemies=state.enemies.length;
  const actors=attachFolklore(state,folklorePlacements("test6",room));
  assert.equal(state.colliders.length,colliders);assert.equal(state.enemies.length,enemies);
  assert.ok(actors.length>=2);
  for(let i=0;i<600;i++)stepFolklore(state,actors,i/60,1/60);
  for(const n of actors){
   assert.ok(Math.hypot(n.x-n.homeX,n.y-n.homeY)<2.6,n.id+" remains near its home");
   state.player.x=n.x;state.player.y=n.y-.2;
   assert.equal(findInteractable(state)?.target.id,n.id);
  }
 }
 const story=createStory(),conv=folkloreConversations.leprechaun;
 assert.match(resolveConversation(conv,story).lines[0].text,/only in stories/);
 const d=createDialogue({story,conversations:folkloreConversations});
 d.open("leprechaun","Leprechaun");while(d.isOpen)d.advance();
 const restored=createStory();restored.load(story.toJSON());
 assert.equal(restored.get("gi_met_leprechaun"),true);assert.equal(typeof resolveConversation(conv,restored).lines[0],"string");
 assert.match(folkloreConversations.folklore_gold.variants[0].lines[1].text,/Schnitzel Coins/);
});


test("Farty recruitment and both receiving casks variants play exact dialogue once, preserving flags",()=>{
  const calls=[];let stops=0;
  const a=run("intro_farty",{say:(...args)=>calls.push(args),stop:()=>stops++});
  const rows=["entrance","pies","friends"].flatMap(id=>{
    const base=sceneBook(a.story);
    return (script(id,base,a.g)??base[id]).rows.filter(r=>r[0]&&r[1]).map(row=>[id,...row]);
  });
  a.auto("entrance",38,27);
  assert.deepEqual(calls,rows);
  assert.ok(a.g("co_pies")&&a.g("co_friends"));
  assert.ok(stops>=calls.length); // timed nonspoken cues also stop any prior voice
  for(const ev_rota of [false,true]){
    const heard=[];
    const b=run("receiving",{say:(...args)=>heard.push(args),stop(){}});
    b.auto("gi_mouth",48,75);
    b.story.apply({ev_rota,uw_wheel:true});
    const expect=script("gi_casks",sceneBook(b.story),b.g).rows.filter(r=>r[0]).map(row=>["gi_casks",...row]);
    b.auto("gi_casks",48,48);
    assert.ok(b.g("gi_casks"));
    assert.deepEqual(heard,expect);
  }
});


test("Fintan’s coat and Melvin’s oak use exact existing captions, one take per distinct spoken line",()=>{
 const variants=new Set();
 for(const coatSeen of [false,true]){
  const story=createStory({gi_coat:coatSeen}),book=sceneBook(story);
  for(const id of memoryVoiceScenes){
    for(const [i,[speaker,text]] of script(id,book,story.get).rows.entries()){
      if(!speaker||!text)continue;
      const clip=clips.find(c=>c.scene===id&&c.speaker===speaker&&c.text===text);
      assert.ok(clip,text);assert.ok(readFileSync(clip.path).length>1000,clip.path);
      assert.ok(shot(id,i),id);variants.add(clip.path);
    }
  }
 }
 assert.equal(variants.size,18);
 assert.equal(voiceScene("fields"),null);
});
test("normal and legacy coat discovery voice the same evidence once without skipping the recipe or optional hat",()=>{
 const cases=[false,true];
 for(const legacy of cases){
   const calls=[];let stops=0;
   const a=run("investigation",{say:(...args)=>calls.push(args),stop:()=>stops++});
   a.story.apply({co_recipe:legacy,gi_coat:false,co_fields_clear:true,gi_env4:false});a.enter("dry_fields");
   const id=legacy?"gi_coat":"nest";
   const expected=script(id,sceneBook(a.story),a.story.get).rows.filter(([speaker,text])=>speaker&&text).map(row=>[id,...row]);
   if(legacy)a.talk("nest",0);else a.talk("nest");
   assert.ok(a.g("co_recipe")&&a.g("gi_coat"));
   assert.deepEqual(calls,expected);
   assert.ok(stops>=expected.length);
   if(!legacy){
     assert.ok(!a.g("gi_env4"));calls.length=0;a.talk("nest",0);assert.ok(a.g("gi_env4"));
     assert.deepEqual(calls,[],"coat does not repeat when the optional paper hat is found");
   }
 }
});
test("Melvin’s oak search preserves both emotional choices, exact playback and clue flags",()=>{
 for(const choice of [0,1]){
   const calls=[];let stops=0;
   const a=run("woods",{say:(...args)=>calls.push(args),stop:()=>stops++});
   a.enter("dry_forest");a.story.apply({gi_oak:false});
   const ids=["gi_wet","gi_oak",...(choice===1?["gi_wait"]:[]),"gi_letter"];
   const expected=ids.flatMap(id=>script(id,sceneBook(a.story),a.story.get).rows.filter(([speaker,text])=>speaker&&text).map(row=>[id,...row]));
   a.talk("gi_tree",0,1,choice);
   assert.deepEqual(calls,expected);assert.ok(stops>=calls.length);assert.ok(a.g("gi_oak"));
   calls.length=0;a.talk("gi_tree");assert.deepEqual(calls,[]);
 }
});

import * as lean from "../src/data/goneToIreland/leanEdition.js";
import {omissions,townOmissions,nextLeanBeat} from "../src/data/goneToIreland/leanCut.js";
test("Test 7 uses independent saves and verified Test 6 chapter fixtures",()=>{
  assert.notEqual(saveKey("test6"),saveKey("test7"));
  const url=chapterLaunchUrl("/game.html",chapters,"meadow","abcdef","test7");
  const p=new URL(url,"https://example.org").searchParams;
  assert.equal(resolveChapter(p,chapters,"test7").seed.room,chapters.meadow.save.room);
  assert.match(resolveChapter(p,chapters,"test7").sessionId,/^test7\./);
  assert.equal(resolveChapter(p,chapters,"test6"),null);
});
test("Test 7 retains every structural beat and choice while shortening the selected scenes",()=>{
  const story=createStory({}),base=sceneBook(story);
  let cut=0;
  for(const id of Object.keys(omissions)){
    const scene=script(id,base,story.get)??base[id];assert.ok(scene,id);
    const indexes=[];
    for(let i=nextLeanBeat(id,scene,0);i<scene.rows.length;i=nextLeanBeat(id,scene,i+1))indexes.push(i);
    assert.ok(indexes.length,id+" must remain playable");
    for(const [i,r] of scene.rows.entries())if(r.length!==2)assert.ok(indexes.includes(i),id+" stage cue "+i);
    if(scene.choices)assert.equal(indexes.at(-1),scene.rows.length-1,id+" choice anchor");
    cut+=scene.rows.length-indexes.length;
  }
  assert.ok(cut>=60,"substantial hand-edited reduction: "+cut);
  for(const id of Object.keys(townOmissions)){
    const find=edition=>Object.values(edition.speakers).flatMap(p=>[...p.beats,...p.topics]).find(t=>t.id===id);
    const a=find(game.townEdition),b=find(lean.townEdition);
    assert.ok(b.lines.length<a.lines.length,id);
    assert.deepEqual(b.set,a.set);assert.deepEqual(b.when,a.when);
    assert.deepEqual(b.lines.filter(l=>l.choices),a.lines.filter(l=>l.choices));
  }
});
test("lean Melvin, Dry Tap and investigation converge on the exact same story milestones",()=>{
  const a=run("meadow",undefined,lean);
  a.story.apply({arch_arrival:true,co_first:true,co_chicken:true,co_gravy:true});
  a.auto("meeting",19,11);assert.ok(a.g("co_seal"));
  a.auto("gi_kindness",16,6);assert.ok(passageOpen(a.room.exits[0],a.story));
  const b=run("tap",undefined,lean);b.talk("publican",2);b.goal("gi_brief");
  b.talk("publican");b.goal("gi_post");b.talk("tc4_rts_shelf",0,1,2,3);assert.ok(b.g("co_publican"));
  const c=run("investigation",undefined,lean);
  c.talk("search",0,0,2);c.talk("search");c.talk("gi_absbook");c.talk("gi_stampbox");c.talk("search",0,0);
  assert.ok(c.g("co_route")&&c.g("gi_absences"));
});
test("lean Test 7 preserves all three book choices, gate locks and the Eamon payoff",()=>{
  for(const choice of [0,1,2]){
    const a=run("receiving",undefined,lean),down=a.room.exits.find(e=>e.id==="Down");
    a.auto("gi_mouth",48,75);
    a.story.apply({uw_hook:true});a.auto("gi_caps",48,48);
    a.story.apply({uw_wheel:true});a.auto("gi_casks",48,48);
    a.story.apply({uw_twin:true});assert.ok(!passageOpen(down,a.story));
    a.auto("gi_book",48,16,choice);assert.equal(a.g("gi_thursday"),choice+1);
    a.auto("gi_song",76,8);assert.ok(passageOpen(down,a.story));
  }
});
test("Test 7 Farty introduction keeps his seal recognition, drops table repair, and reaches recruitment",()=>{
  const calls=[];
  const a=run("intro_farty",{say:(...args)=>calls.push(args),stop(){}},lean);
  a.auto("entrance",38,27);
  assert.ok(a.g("co_friends")&&a.g("co_pies"));
  const pieLines=calls.filter(([id])=>id==="pies");
  assert.ok(pieLines.some(([,who,text])=>who==="Mr. Farty Pants"&&text==="Granny’s hare. In Ireland, you say?"));
  assert.ok(!pieLines.some(([,who,text])=>/short leg|quarter|bloody floor|level ground/.test(text)));
  const clip=lean.voiceClips.find(c=>c.scene==="pies"&&c.text==="Granny’s hare. In Ireland, you say?");
  assert.ok(readFileSync(clip.path).length>1000);
  assert.ok(game.townEdition!==lean.townEdition);
});
