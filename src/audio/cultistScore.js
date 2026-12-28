// Music director for the disposable, connected Hooded Stranger encounter only.
// Keep a single loop through the confrontation and boss fight. The escape
// allows a breath at a lower level. Continue through the approved film.
import { playlists } from "../data/music.js";
export const CULTIST_ROAD=playlists.woods;
export const CULTIST_SCORE = "the-hooded-stranger";
const levels = {road:1,road_clear:.40,approach:1,meeting:.40,fight:1,escape:.40,quiet:.18,escalation:1,handoff:.6,
  // Claude's rescue: the score drops out as Jim goes down and comes back with Farty.
  rescue_fall:.5,rescue_arrival:.2,rescue_hold:1,rescue_shield:.3,rescue_gather:.25,rescue_blast:1,rescue_sweep:1,rescue_seal:.45,rescue_wake:.14,rescue_end:.1};
const active = new Set(["meeting","fight","escape","quiet","escalation","handoff",...Object.keys(levels).filter(k=>k.startsWith("rescue_"))]);
export function createCultistScore(music) {
  let phase = null, gain = 0, stopped = false;
  function stop() {
    if(stopped)return;
    stopped=true;gain=0;music.stop();
  }
  return {
    update(next,dt) {
      if(stopped)return 0;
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
      return gain;
    },
    stop
  };
}
