import { isAwakening } from "../world/awakening.js";
import { needsTally } from "./emptyRun.js";
import { nextScene, safe, sceneBook } from "./scenes.js";
import { syncParty } from "../../sim/party.js";
import { buildEnemies } from "../../sim/enemies.js";
import { DROP_SECONDS, pieBanter } from "../companyLines.js";
import { PUB_MUSIC } from "../music.js";
import { startRegionMusic } from "../../audio/music.js";
import { createC01, openingLines, scriptVersion, migrateC01, pubLines, pubCue, pubVersion, migratePub } from "./c01.js";
import { director } from "../test4.js";

const duration={look_out:1.7,emerge:1.55,blast:2.3,quiet:1,wait:2.3,door:1.65,table:2.1,pause:2,hood:2.2,chain:1.8,blot:2,close:1.4};
const sceneFlag=k=>"t5_scene_"+k;
const cottageScene = key => key==="entrance" || key==="pies";
const introScene=key=>key==="meeting"||key==="publican";
function migrateIntro(story,key,edition){
  if(!introScene(key))return false;
  const version=story.get("t5_intro_version");
  if(version){
    if(!edition||key!=="meeting"||version>=2)return false;
    const beat=Number(story.get("t5_beat"));
    // Test 6 gained three new replies and a revised line. A saved old
    // beat still resumes on exactly the matching old line and page.
    const mapped=beat+(beat>=15?1:0)+(beat>=21?1:0)+(beat>=24?1:0);
    story.apply({t5_intro_version:2,t5_beat:mapped,...(beat===14?{t5_page:0,t5_read:0}:{})});
    return true;
  }
  const old=Number(story.get("t5_beat"));
  // Old inspection and directions resume at their matching beats.
  const beat=key==="meeting" ? [0,1,2,3,4,5,6,7,9,12][old] : old;
  const changed=key==="meeting" ? old>=5 : [8,9,17].includes(old);
  story.apply({t5_intro_version:edition&&key==="meeting"?2:1,t5_beat:beat??0,...(changed?{t5_page:0,t5_read:0}:{})});
  return true;
}
function migrateCottage(story,key){
  if(!cottageScene(key) || story.get("t5_cottage_version"))return false;
  // Keep the original blast silent on resume. Both old reactions resume
  // after it. Preserve the original table cues following the new pie reply.
  const old=Number(story.get("t5_beat"));
  const beat=key==="entrance" ? [0,1,2,3,3,4][old] : old+(old>0?1:0);
  story.apply({t5_cottage_version:1,t5_beat:beat??0,t5_page:0,t5_read:0});
  return true;
}
function pose(key,i,row,gateStory,edition){
  if(edition&&key==="meeting")i-=(i>=15?1:0)+(i>=22?1:0)+(i>=26?1:0);
  if(key==="meeting" && gateStory && i>=9)i=Math.max(8,i-3);
  if(key==="wild_pint")return [key,Math.max(0,i-8)];
  if(key==="meeting")return director.staging.tc4_meeting.pose(i>=7 && i<=9 ? i-1 : i);
  if(key==="entrance")return ["pies",row[0]==="blast"?17+pieBanter.length:i===4||i===8?4:0];
  // Hold the offer pose for Jim’s reply, then resume the original choreography.
  if(key==="pies")return [key,Math.max(0,Math.min(9,i-1))];
  if(key==="walk")return [key,Math.min(2,i)];
  return [key,i];
}

// One node at a time through the normal page layout and choice UI. Story
// mutations and the next unfinished node share one serialized snapshot.
export function createPerformance({state,story,conversations,dialogue,stage,music,commit,notify,draw=()=>{},openingView,speech,pubPrelude=false,openingThud,notes,openingLessons=false,deferOpening=false,edition,nextBeat=(id,scene,i)=>i,rowFor=(id,row)=>row}){
  const g=story.get, room=state.room;
  const c01=openingView && createC01({
    view:openingView, sound:id=>id==="thud" ? openingThud() : stage.sound(id),
    onEnd:()=>music?.playlist(room.musicPlaylist)
  });
  const draft=id=>c01 && id==="wild_pint";
  const halls=openingLessons && room.test5 && isAwakening(room.id);
  if (halls) state.lessonTarget = "wl_first";
  let nextRemark = 0;
  function lessonRemark(events) {
    if (g("lesson_t5_threat") !== -1 || state.player.defeated || key || dialogue.isOpen ||
        state.tick < nextRemark || events.some(e=>e.type==="hurt")) return;
    const earned = events.filter(e=>e.id==="wl_first" && !e.dummy);
    const lines = [
      ["blast","And they told me not to waste good beer!",e=>e.type==="hit" && e.ranged],
      ["block","Not a scratch! Finest craftsmanship.",e=>e.type==="block" && e.broke===false],
      ["evade","Graceful as a swan, me.",e=>e.type==="evade"]
    ];
    for (const [id,text,match] of lines) {
      const flag = "t5_first_" + id;
      if (g(flag) || !earned.some(match)) continue;
      story.apply({[flag]:true});
      notify("Jim · " + text, 2400);
      nextRemark = state.tick + 150;
      return true;
    }
  }
  function script(id){
    if(halls && id==="c01_tankard")return {rows:[
      ["Jim","Ah, shite. Not a sword to me name. Well, me trusty tankard will have to do!"]
    ]};
    const book=sceneBook(story);
    const custom=edition?.script(id,book,g);
    if(custom)return custom;
    const entry=book[id];
    if(room.emptyRun && id==="route")return {...entry,rows:[...entry.rows,
      ["Mayor McWuzzle","Mind, the freight gate’s barred. I’ve seen the empties go in, though."],
      ["Jim","Let’s investigate. We’ll ask the locals how to get through that gate. I’ll start with the Traveler up in the square."]
    ]};
    if(room.emptyRun && needsTally(g) && ((id==="hops" && g("round_water")) || (id==="water" && g("round_hops")))){
      const next=g("t5_brass")&&g("t5_dray")?"Odo’s stamp at the southern fork.":g("t5_dray")?"Nessa’s tally from Barstool Meadow.":"a word with the Traveler in the village square.";
      return {...entry,rows:[...entry.rows.slice(0,-1),["Jim","That’s both ingredients. Before we head east we need "+next]]};
    }
    if(halls && id==="wild_wake" && g("t5_c01_first_pending"))return {...entry,rows:[
      ["Jim","Well. This isn't the pub. Where in God's name am I?"],room.plan?.prison?["Jim","Where’s the door?"]:entry.rows[1],
      edition ? ["Jim","Stone walls. Iron bars. Somebody’s gone to a fair bit of trouble."] : ["Jim","Ah, look at the state of me! The publican’s called me a blockhead before, but I don’t think this is what he had in mind! (Jim notices his new, decidedly blocky appearance.)"],room.plan?.prison?["Jim","Ah, shite. A bloody prison! Well, I've still me tankard and a drop left in it. Right so, let's see about getting out of here."]:entry.rows[2]
    ]};
    return draft(id) ? {...entry,rows:pubPrelude ? pubLines : openingLines} : entry;
  }
  // Only a newly finished C01 pub arms this encounter. Earlier saves
  // already in the halls must never acquire a new interruption on return.
  function firstThreat(){
    if(!halls || !g("t5_c01_first_pending") || !g("co_wake"))return;
    const e=state.enemies.find(enemy=>enemy.id==="wl_first");
    if(g("t5_lessons") && e?.hp>0){
      if(!e.disabled && e.engaged && e.mode==="chase" &&
        (e.x-e.prevX)*(state.player.x-e.prevX)+(e.y-e.prevY)*(state.player.y-e.prevY)>0)
        return "c01_tankard";
      return;
    }
    if(!e || e.hp<=0 || e.hp<e.maxHp || e.provoked || e.engaged || g("wl_seen_hub") || g("wild_crossed")){
      story.apply({t5_c01_first_pending:false});
      return;
    }
    // Inside the tutorial approach, just outside the nine-unit notice range.
    if(!e.disabled && e.mode==="idle" && Math.hypot(e.x-state.player.x,e.y-state.player.y)<9.25 && safe(state))
      return "c01_tankard";
  }
  const pending=Object.keys(story.snapshot()).find(k=>k.startsWith("t5_scene_")&&g(k));
  let key=null,index=0,scene,row,age=0,confirmed=false;
  let reveal=room.id==="dry_arrival"&&g("wild_crossed")&&!g("wild_reveal")?0:null;
  const waiting=room.id==="dry_arrival"?"co_chicken":room.id==="dry_crossing"?"co_walk":null;
  if(waiting&&!g(waiting))state.enemies=[];
  // Saves restore position but normally default to facing south. Keep the
  // next prompt in reach after a cold load on the freight platform.
  const socket=room.interactables.find(i=>i.id==="uw_complete");
  if(socket&&g("uw_complete")){
    const dx=socket.x-state.player.x,dy=socket.y-socket.d/2-state.player.y;
    if(Math.hypot(dx,dy)<2)state.player.facing=Math.abs(dx)>Math.abs(dy)?
      {x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)||-1};
  }
  syncParty(state,story);
  function persist(required=false){
    let ok=false;
    try{ok=commit()===true;}catch{}
    if(!ok&&!required)notify("Checkpoint unavailable. Check browser storage.",3500);
    return ok;
  }
  function renderBeat(resuming){
    confirmed=false;
    row=rowFor(key,scene.rows[index]);
    // Restore the held pose without starting a chain, bell or memory twice.
    age=resuming?(row[0]==="memory"?Number(g("t5_memory_ms"))/1000:row.length===1 ? 0.85 : 0):0;
    if(resuming&&row[0]==="memory")stage.resumeMemory?.(age);
    const [name,text]=row;
    state.t5Burping=name==="Jake McBurp" && (text==="burp" || text==="BRAAAAAAP");
    const last=index===scene.rows.length-1;
    const choices=last&&scene.choices;
    if(row.length>1){
      conversations.t5_performance={choiceScope:key,lines:[{speaker:name,text,...(choices?{choices:choices.map(c=>({text:c.text}))}:{})}]};
      dialogue.open("t5_performance");
    }
    if(draft(key)){
      speech?.say("c01",name,text);
      c01.start(pubPrelude ? pubCue(index) : index,resuming,row[2]);
      return;
    }
    const spoken=edition?.voiceScene?.(key);
    if(spoken&&name&&text)speech?.say(spoken,name,text);
    if(key==="mend"&&(!index||resuming))music?.play(PUB_MUSIC);
    const [action,frame]=pose(key,index,row,g("in_threshold"),edition);
    if(!resuming){
      if(key!=="wild_pint"||index>=8)stage.cue(action,frame);
      if(name==="bell")stage.sound("resonance");
      if(name==="chain")stage.sound("slide");
      if(text==="BRAAAAAAP"||text==="burp")stage.sound(text==="burp"?"burp":"belch");
    }
    stage.pose(action,frame,age,{framePair:key==="meeting"});
  }
  function move(next,beat=0,set={},registration=false){
    const old=key;
    const before=registration&&story.toJSON();
    story.apply({...(old?{[sceneFlag(old)]:false}:{}),...set,
      ...(halls && draft(old) && old!==next ? {t5_c01_first_pending:true,t5_lessons:true} : {}),
      ...(next==="c01_tankard" ? {t5_c01_first_pending:false,t5_c01_first_spoken:true} : {}),
      ...(introScene(next)?{t5_intro_version:edition&&next==="meeting"?2:1}:{}),
      ...(cottageScene(next)?{t5_cottage_version:1}:{}),
      ...(draft(next)?{t5_c01_version:pubPrelude ? pubVersion : scriptVersion}:{}),
      ...(next?{[sceneFlag(next)]:true}:{}),t5_beat:beat,t5_page:0,t5_read:0,t5_memory_ms:0});
    if(registration&&!persist(true)){
      story.load(before);
      story.apply({[sceneFlag(old)]:false,t5_beat:0,t5_page:0,t5_read:0});
      key=null;stage.end(old);draw(null);
      notify("Letter still unsent. Check browser storage and try again.",4200);
      return "closed";
    }
    if(old&&old!==next){
      if(draft(old)){
        c01.end();
        // Cover the checkpoint frame before the normal wild_wake fade.
        stage.pose("wild_wake",0,0);
      }else stage.end(old);
      if(old==="mend"&&music)startRegionMusic(music,room);
      if(old==="publican")state.player.facing={x:0,y:-1};
      const join=old==="meeting"?"affliction":old;
      syncParty(state,story,join);
      if(join==="affliction"||join==="friends"){
        notify((join==="friends"?"Mr. Farty Pants":"Melvin")+" has joined your party!",2800);
        stage.sound("join");
      }
      if(old==="walk"||old==="chicken"){
        state.player.attack=null;state.projectiles=[];state.enemies=buildEnemies(room);
      }
      if(old==="offer"||old==="signature")state.t5Release=true;
      if(old==="supper")notify("The Last Round • Complete",1900);
    }
    if (!next) state.t5Burping=false;
    key=next;index=beat;
    if(key){
      if(old!==key||beat===0)scene=script(key);
      const actual=nextBeat(key,scene,index);
      // Every playable scene keeps at least one beat. Store the original index.
      if(actual<scene.rows.length&&actual!==index){index=actual;story.apply({t5_beat:index});}
      renderBeat(false);
    }else draw(null);
    if(!registration)persist();
    return key?"next":"closed";
  }
  function finishBeat(choice){
    if(draft(key)||edition?.voiceScene?.(key))speech?.stop();
    const following=nextBeat(key,scene,index+1);
    if(following<scene.rows.length)return move(key,following);
    notes?.finish(key);
    const option=scene.choices?.[choice];
    return move(option?option.next:scene.next,0,{...scene.set,...option?.set},option?.next==="deposit");
  }
  const api={
    // The killing Smack takes priority even during a shorter reaction.
    firstVictory(events){
      if(!halls || !g("t5_c01_first_spoken") || !g("co_wake") || g("t5_c01_first_resolved") ||
          (!g("t5_lessons") && (g("wl_seen_hub") || g("wild_crossed"))))return;
      const hit=events.find(e=>e.type==="hit" && e.kill && !e.dummy && e.id==="wl_first");
      if(hit) story.apply({t5_c01_first_resolved:true});
      if(hit && (g("t5_lessons") || (hit.splash===false && !hit.ranged)) && !state.player.defeated)
        notify("Jim · OHOHOHO! It's good for more than a pint, so it is!",3400);
      else if (!lessonRemark(events) && !hit) return;
      persist();
    },
    signal(flag){draw({signal:flag});},
    get active(){return !!key||reveal!==null;},
    get scene(){return key;},
    get beat(){return index;},
    get burping(){return !!key&&["BRAAAAAAP","burp"].includes(row[1]);},
    get revealing(){return reveal!==null;},
    skipReveal(){if(reveal!==null){reveal=null;stage.end("reveal");story.apply({wild_reveal:true});persist();}},
    begin(id){
      if(key||dialogue.isOpen||!safe(state))return false;
      move(id);return true;
    },
    cancel(){
      if(!key||!scene.cancel)return false;
      if(edition?.voiceScene?.(key))speech?.stop();
      dialogue.close();move(null);return true;
    },
    advance(choice){
      if(!key)return choice===undefined?dialogue.advance():dialogue.chooseIndex(choice);
      if(!dialogue.isOpen)return "idle";
      const page=dialogue.view(), selected=choice??page.choices?.selected;
      if(draft(key)&&page.complete&&!page.hasMore&&!c01.ready){
        c01.confirm();return "idle";
      }
      if(!c01&&key==="wild_pint"&&index===13&&page.complete&&!page.hasMore&&age<DROP_SECONDS){
        confirmed=true;return "idle";
      }
      const result=choice===undefined?dialogue.advance():dialogue.chooseIndex(choice);
      if(result==="closed")return finishBeat(selected);
      if(result==="next"){story.apply({t5_page:dialogue.view().index,t5_read:dialogue.pageOffset});persist();}
      return result;
    },
    update(dt,blocked){
      if(blocked)return;
      if(reveal!==null){
        reveal+=dt;stage.reveal(reveal,api.skipReveal);
        if(reveal>=4.6)api.skipReveal();
        return;
      }
      if(!key&&!dialogue.isOpen){
        const auto=firstThreat()??(edition ? edition.next(state,story) : nextScene(state,story));
        if(auto)move(auto);
      }
      if(!key){stage.pose(null,0,0);draw(null);return;}
      if(draft(key)){
        if(c01.update(dt))api.advance();
        return;
      }
      age+=dt;
      if(key==="arch_arrival" && index===0){
        const p=state.player;
        p.y=p.prevY=room.valleyArch.y+.5+1.5*Math.min(1,age/1.25);
        if(room.leanMeadow){
          // A quick stumble, a tumble onto the grass, then a slow recovery.
          const u=Math.min(1,age/1.55);
          p.y=p.prevY=room.valleyArch.y+.5+3.2*Math.min(1,u/.63);
          if(age>=.65&&age-dt<.65)stage.sound("crash");
        }
        if(age>=duration.emerge && !g("arch_sealed")){
          story.apply({arch_sealed:true});
          stage.sound(edition?"roadClose":"slide");
        }
      }
      const [action,frame]=pose(key,index,row,g("in_threshold"),edition);
      if(row[0]==="memory"){
        const prior=Number(g("t5_memory_ms")), ms=Math.floor(age*1000);
        // Save at sound boundaries as well as every second of the walk.
        if(Math.floor(ms/1000)>Math.floor(prior/1000)||stage.memoryCue?.(age)){
          story.apply({t5_memory_ms:ms});persist();
        }
        if(stage.memory(age)){stage.visual.memory=null;finishBeat();}
        return;
      }
      stage.pose(action,frame,age,{framePair:key==="meeting"});
      if(room.leanMeadow&&key==="arch_arrival"&&index===0&&stage.visual){
        const u=Math.min(1,age/1.55);
        const fall=u<.42?u/.42:u<.7?1:Math.max(0,1-(u-.7)/.3);
        stage.visual.trip=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches?0:fall;
        stage.visual.facing={x:0,y:1};
        stage.visual.height=1-.15*fall;
        stage.visual.dx=stage.visual.trip===0?0:.32*Math.sin(Math.PI*u)*Math.sin(4*Math.PI*u);
      }
      draw({key,index,age,row});
      if(confirmed&&age>=DROP_SECONDS)api.advance();
      else if(row.length===1&&age>=(duration[row[0]]??1.35))finishBeat();
    }
  };
  if(pending && !(deferOpening && pending==="t5_scene_wild_pint")){
    key=pending.slice(9);
    const migrated=draft(key) ? (pubPrelude ? migratePub : migrateC01)(story) : migrateIntro(story,key,edition)||migrateCottage(story,key);
    scene=script(key);
    index=Number(g("t5_beat"));
    if(scene?.rows[index]){
      const actual=nextBeat(key,scene,index);
      if(actual<scene.rows.length&&actual!==index){index=actual;story.apply({t5_beat:index,t5_page:0,t5_read:0});}
      renderBeat(true);
      if(migrated)persist();
      // Older saves have only a page number. Replay that beat from its
      // beginning rather than assuming the old and new page breaks agree.
      if(g("t5_page")){
        dialogue.resumePage(g("t5_read"));
        story.apply({t5_page:dialogue.view().index??0,t5_read:dialogue.pageOffset});
      }
    }else key=null;
  }
  return api;
}
