import { caption } from "../input/controllers.js";
import { isAwakening } from "../data/world/awakening.js";
// HUD indices and saves from the original drill use attack-first order.
const original=["attack","ranged","splash","dodge","block"];
const moves=[
  ["dodge","Dodge","Space","B","Move and dodge in any direction."],
  ["block","Block","Shift","LB","Hold to raise your guard."],
  ["attack","Smack","Z","X","Release guard and swing your tankard."],
  ["ranged","Beer Blast","X","RB","Press and release to fire a shot."],
  ["splash","Foam Splash","C","RT","Cast Foam around you."]
];
export function createFirstFight(state, story, current, savedHp) {
  const g=story.get;
  const opted=()=>current && g("t5_lessons");
  const enabled=()=>opted() && isAwakening(state.room.id);
  const breached=()=>state.room.plan?.prison ? g("cell_unlocked") && !g("cell_pub_pending") : g("wild_broken") || g("wl_cask1") || g("wl_cask2");
  const cursor=()=>Number(g("t5_moves"));
  // Keep demonstrated moves on mid-fight upgrades. Persist the old prefix
  // once, so a subsequent reload never reinterprets new progress as old.
  const prior=g("t5_prior_moves") ? g("t5_prior_moves")-1 : cursor();
  const remaining=moves.filter(([key])=>original.indexOf(key)>=prior);
  const lesson=()=>remaining[cursor()-prior];
  const spoken=()=>g("t5_c01_first_spoken") && !g("t5_scene_c01_tankard");
  const fighting=()=>enabled() && spoken() && !g("t5_c01_first_resolved");
  // Save credit immediately. Only the next prompt waits 1.5 seconds of play.
  let nextAt=0;
  const waiting=()=>state.tick<nextAt;
  const allowed=action=>{
    if(!opted())return true;
    if(action==="Backpack")return g("t5_pack_open") || !!g("lesson_heal");
    if(action==="Brew")return g("t5_brew_open") || !!g("lesson_refill");
    if(!enabled())return true;
    if(action==="Journal")return g("t5_notes_known") || g("t5_c01_first_resolved");
    const index=remaining.findIndex(([key])=>key===action);
    return index<0 || g("t5_c01_first_resolved") || (spoken() && index+prior<=cursor()-(waiting()?1:0));
  };
  let target, acknowledged=-1, supply=null, releaseGuard=false;
  const needsPractice=()=>fighting() && !waiting() && !!lesson() && acknowledged!==cursor();
  const paused=()=>!state.player.defeated && (!!supply || needsPractice());
  function resume(guardHeld=false){
    if(!paused())return;
    const action=supply;
    if(action)supply=null;
    else {
      acknowledged=cursor();
      if(lesson()[0]==="block")releaseGuard=guardHeld;
    }
    return action;
  }
  function prepare(intent){
    if(!enabled())return intent;
    if(!target || !state.enemies.includes(target))target=state.enemies.find(e=>e.id==="wl_first");
    if(target && target.hp>0 && lesson() && !g("t5_c01_first_resolved")){
      target.disabled=!breached();
      target.lessonFloor=1;
      if(!target.lessonReady){
        target.lessonReady=true;
        target.maxHp=5;
        target.hp=Math.max(1,savedHp ?? (5-cursor()));
        savedHp=undefined;
      }
    } else if(target)delete target.lessonFloor;
    state.practiceFoam=fighting() && !waiting() && lesson()?.[0]==="splash";
    if(!lesson())return intent;
    const filtered={...intent};
    for(const [key] of moves)if(!allowed(key))filtered[key]=false;
    if(intent.press && !allowed(intent.press.action))filtered.press=null;
    if(!intent.block)releaseGuard=false;
    if(releaseGuard)filtered.block=false;
    return filtered;
  }
  function events(list){
    if(!fighting() || waiting() || paused() || !target || !lesson())return;
    const n=cursor(), key=lesson()[0];
    // Only accepted actions emit dodge/swing. Guard is a held simulation state.
    const success=key==="block" ? !releaseGuard && state.player.blocking :
      list.some(e=>key==="dodge" ? e.type==="dodge" :
        e.type==="swing" && (key==="splash" ? e.splash : key==="ranged" ? e.ranged : !e.ranged && !e.splash));
    if(!success)return;
    if(n<4)nextAt=state.tick+90;
    if(key==="block")releaseGuard=true;
    if(key==="splash"){
      state.player.loadout.fill=Math.max(0,state.player.loadout.fill-2);
      state.practiceFoam=false;
    }
    if(n===4)delete target.lessonFloor;
    story.apply({t5_prior_moves:prior+1,t5_moves:n+1,lesson_t5_threat:-1,
      ...(key==="ranged" && {lesson_wild_aim:-1}),...(key==="splash" && {lesson_wild_foam:-1}),
      ...(n===4 && {wild_raised:true,lesson_wl_arrival:-1,lesson_wild_guarding:-1})});
  }
  function hint(pad,touch=false){
    if(!opted() || !g("co_wake"))return null;
    const p=state.player;
    const brief={field:true,brief:true,required:true};
    if(fighting() && waiting())return {...brief,id:"done_"+cursor(),title:remaining[cursor()-prior-1][1],text:"Done!"};
    if(!needsPractice() && !supply){
      if(p.hp>0 && p.hp<=p.maxHp/2 && !g("lesson_heal")){
        supply="heal";
        story.apply({t5_pack_open:true,lesson_heal:-1});
      }else if(cursor()>=5 && p.loadout.fill<2 && !g("lesson_refill")){
        supply="refill";
        story.apply({t5_brew_open:true,lesson_refill:-1});
      }
    }
    if(supply==="heal")return {...brief,id:supply,paused:true,title:"Low hearts · Backpack",
      text:touch?"Tap Open Backpack, then tap a Pub Pretzel twice.":(pad?caption("Click RS"):"I")+" opens your Backpack. Select a Pub Pretzel and press "+(pad?caption("A"):"Enter")+" twice to restore up to two hearts.",
      button:"Open Backpack"};
    if(supply==="refill")return {...brief,id:supply,paused:true,title:"Foam needs two charges",
      text:(touch?"Tap Continue, then ☰ → Brew":pad?caption("LT"):"R")+" · Brew two charges with one Hops and one Water.",button:"Continue"};
    if(!fighting())return null;
    const row=lesson();
    return {...brief,id:"first_"+cursor(),paused:paused(),button:"OK",
      title:row?(paused()? (cursor()+1)+"/5 · ":"")+row[1]:"Finish the fight",
      text:touch?(row?["Drag the thumbstick and tap Dodge.","Hold Block to raise your guard.","Release Block and tap Smack.","Tap Blast to fire a shot.","Tap Foam to splash around you."][cursor()]:"Tap Smack to hit the zombie."):row ? (pad?caption(row[3]):row[2])+" · "+row[4] : (pad?caption("X"):"Z")+" · Smack the zombie."};
  }
  return {allowed,prepare,events,hint,enabled,paused,resume,get supply(){return supply;},visible:i=>allowed(original[i])};
}
