// Test 7: an independent pacing and environmental edit of Six.
export * from "./index.js";
import * as base from "./index.js";
import {nextLeanBeat,cutTownTopic,leanRow,leanHareText} from "./leanCut.js";
import {leanNarrativePanel} from "../../render/introductions.js";
import {dressLeanWorld,addLeanTapActors,leanTapPoses} from "./leanWorld.js";
import {dressLeanVillage} from "./leanVillage.js";
import {clips} from "../../audio/voices.js";
export const voiceClips=[{scene:"pies",speaker:"Mr. Farty Pants",text:leanHareText,path:"assets/audio/voices/lean/farty-hare-short.mp3"},...clips];
export const townEdition = {
  ...base.townEdition,
  speakers:Object.fromEntries(Object.entries(base.townEdition.speakers).map(([id,p])=>[id,{
    ...p,beats:p.beats.map(cutTownTopic),topics:p.topics.map(cutTownTopic)
  }]))
};
export const buildTrial=(save,characters={},portraits)=>addLeanTapActors(
  dressLeanVillage(dressLeanWorld(base.buildTrial(save,characters,portraits,{town:townEdition}),save)),characters);
export function createPerformance(options){
  const {stage,state,story}=options;
  if(stage&&state.room.leanTapActors){
    const pose=stage.pose.bind(stage);
    stage.pose=(key,beat,t,staging)=>{
      const result=pose(key,beat,t,staging);
      if(stage.visual){
        (stage.visual.actors??=[]).push(...leanTapPoses(state.room,story,key,beat,t));
      }
      return result;
    };
  }
  return base.createPerformance({...options,nextBeat:nextLeanBeat,rowFor:leanRow});
}

export function roundGoal(story,room,pad){
  const goal=base.roundGoal(story,room,pad);
  if(room.leanMeadow && !story.get("co_first")){
    const task="Explore Barstool Meadow. Follow the worn lane when you’re ready.";
    return {...goal,text:task,task,runContext:"Jim has tumbled through a sealed stone gate into unfamiliar country.",navigation:{id:"lean_explore",room:room.id,label:"Explore the meadow",search:true}};
  }
  if(room.leanMeadow && !story.get("co_seal")){
    const task="Find someone who can tell you where you’ve landed. There’s movement in the bushes up ahead.";
    return {...goal,text:task,task,navigation:{id:"lean_search_bushes",room:room.id,label:"Rustling bushes",x:19,y:11.25}};
  }
  if(story.get("gi_brief")&&!story.get("gi_post")&&room.id==="dry_tap")
    return {...goal,text:"Check the parcels on the right-hand collection shelf. Use the postcard to find the correct stamp position.",task:"Check the parcels on the right-hand collection shelf."};
  return goal;
}

export function createInserts(root,state,story){
  const draw=base.createInserts(root,state,story);
  return beat=>draw(beat?.key&&!leanNarrativePanel(beat.key,beat.index)?null:beat);
}

export function stationScene(target,story){
  return target.leanHud?null:base.stationScene(target,story);
}
