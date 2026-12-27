// A separate, reversible edit of Six, using the exact same maps and mechanics.
export * from "./index.js";
import * as base from "./index.js";
import {nextLeanBeat,cutTownTopic,leanRow,leanHareText} from "./leanCut.js";
import {clips} from "../../audio/voices.js";
export const voiceClips=[{scene:"pies",speaker:"Mr. Farty Pants",text:leanHareText,path:"assets/audio/voices/lean/farty-hare-short.mp3"},...clips];
export const townEdition = {
  ...base.townEdition,
  speakers:Object.fromEntries(Object.entries(base.townEdition.speakers).map(([id,p])=>[id,{
    ...p,beats:p.beats.map(cutTownTopic),topics:p.topics.map(cutTownTopic)
  }]))
};
export const buildTrial=(save,characters,portraits)=>base.buildTrial(save,characters,portraits,{town:townEdition});
export const createPerformance=options=>base.createPerformance({...options,nextBeat:nextLeanBeat,rowFor:leanRow});
