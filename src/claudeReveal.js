// Farty's Power Reveal · Claude. The same road, fight and arrivals as cultistStory.js, copied
// by reference, with the film at the end replaced by a rescue inside the game (sim/rescue.js).
import * as base from "./cultistStory.js";
import { startRescue, stepRescue, rescueScene, finishRescueScene, snapRescue } from "./sim/rescue.js";
import { RESCUE_CUES } from "./render/lastStandVideo.js";
export { prepare, start, startAfterFight, beginFight, retry, finishRoad, finishEscape, guide, strangerCall } from "./cultistStory.js";

const room = base.rooms.first_cultist_story, [arrival, shield] = RESCUE_CUES;
export const rooms = { farty_reveal_claude: {
  ...room, id: "farty_reveal_claude", rescue: true,
  midgame: { ...room.midgame, maintain, originalStorm:false, rescueOnDepletion:null },
  conversations: { ...room.conversations,
    rescue_arrival: { lines: [{ speaker: arrival.speaker, text: arrival.text }] },
    rescue_shield: { lines: [{ speaker: shield.speaker, text: shield.text }] },
    rescue_wake: { lines: [ // first draft, no recordings yet. The first two are from docs/the-last-watch-treatment.md
      { speaker: "Mr. Farty Pants", text: "Did everyone get through?" },
      { speaker: "Jim", text: "All three of us." },
      { speaker: "Melvin", text: "Farty. What was that?" },
      { speaker: "Mr. Farty Pants", text: "Is the pie all right?" }
    ] }
  }
} };
export const shots = { ...base.shots, rescue_arrival: ["farty-rescue-arrival"], rescue_shield: ["farty-rescue-shield"] };
export const voices = [...base.voices, ...[arrival, shield].map((c, i) => ({ scene: i ? "rescue_shield" : "rescue_arrival", speaker: c.speaker, text: c.text, path: c.voice.replace(/^\.\//, "") }))];

function maintain(s, firstHit) {
  if (s.rescue) return stepRescue(s);
  room.midgame.maintain(s, firstHit);
  if (s.midgame.phase === "handoff") startRescue(s);
}
export const pendingPresentation = s => s.rescue ? rescueScene(s.midgame.phase) : s.midgame?.phase === "handoff" ? null : base.pendingPresentation(s);
export const finishScene = finishRescueScene;

// What the shared renderer needs told: who is down, who isn't there, and where to look.
export function pose(snap, s, alpha = 1) {
  const r = snapRescue(s);
  if (!r) return;
  snap.rescue = r;
  Object.assign(snap.player, { x: r.jim.x, y: r.jim.y, prevX: r.jim.x, prevY: r.jim.y, attack: null, dodge: null, invuln: 0, knockTicks: 0, facing: { x: 0, y: r.jim.down ? 1 : -1 },
    defeated: r.jim.down > 0, defeatedTicks: r.jim.down, guard: { ...snap.player.guard, lift: 0, up: false, raising: false, broken: 0, value: snap.player.guard.max } });
  const m = r.melvin, down = Math.min(1, m.down / 16);
  snap.company = { actors: (snap.company?.actors ?? []).map(a => ({ ...a, x: m.x, y: m.y, facing: { x: 0, y: m.down ? 1 : -1 }, moving: false, swing: 0, trip: down })), focus: { x: r.cam.x, y: r.cam.y, amount: 1, zoom: r.cam.zoom } };
}
