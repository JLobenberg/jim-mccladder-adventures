// Music director for the disposable, connected Hooded Stranger encounter only.
// Keep a single loop through the confrontation and boss fight. The escape
// allows a breath, then reintroduce the loop when the reinforcements arrive.
import { playlists } from "../data/music.js";
export const CULTIST_ROAD=playlists.woods;
export const CULTIST_SCORE = "the-hooded-stranger";
const levels = {road:1,approach:1,meeting:.40,fight:1,escape:.40,quiet:0,escalation:1,handoff:0};
const active = new Set(["meeting","fight","escape","escalation"]);
export function createCultistScore(music) {
  let phase = null, gain = 0, stopped = false;
  function stop() {
    if(stopped)return;
    stopped=true;gain=0;music.stop();
  }
  return {
    update(next,dt) {
      if(stopped)return 0;
      if(next==="handoff"){stop();return 0;}
      if(next!==phase) {
        phase=next;
        if((phase==="road"||phase==="approach") && !music.isPlaylist && !CULTIST_ROAD.includes(music.currentId) && !CULTIST_ROAD.includes(music.pendingId)){
          music.playlist(CULTIST_ROAD);music.unlock();
        }
        if(active.has(phase) && music.currentId!==CULTIST_SCORE && music.pendingId!==CULTIST_SCORE) {
          music.play(CULTIST_SCORE);
          // Browser autoplay still follows the player's interaction; the
          // existing music player retries when the next input unlocks audio.
          music.unlock();
        }
      }
      const target=levels[next]??0;
      const step=Math.max(0,dt)*(target>gain?1.3:2.2);
      gain=gain<target?Math.min(target,gain+step):Math.max(target,gain-step);
      if(next==="quiet" && gain===0 && (music.currentId||music.pendingId))music.stop();
      return gain;
    },
    stop
  };
}
