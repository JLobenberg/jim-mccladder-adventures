import { isAwakening } from "../world/awakening.js";
// Only the current Adventure bank and its Development counterpart use
// these rooms. Earlier editions can also have a room named wild_halls.
export function needsC01(campaign, room, story) {
  return (campaign === "test5" || campaign === "test6" || campaign === "adventure") && room.test5 === true &&
    isAwakening(room.id) && !story.get("co_pint");
}

// A completed milestone wins over a stale scene cursor. Do not infer
// progress from the room alone: fresh named runs also start in the halls.
export function restoreOpening(story) {
  const g = story.get;
  const advanced = g("wl_seen_hub") || g("wild_crossed") || g("co_first");
  const awake = advanced || g("co_wake") || g("wild_wake");
  const changes = {};
  if (awake || g("co_pint") || g("wild_pint")) {
    if (!g("co_pint")) changes.co_pint = true;
    if (g("t5_scene_wild_pint")) changes.t5_scene_wild_pint = false;
  }
  if (awake) {
    if (!g("co_wake")) changes.co_wake = true;
    if (g("t5_scene_wild_wake")) changes.t5_scene_wild_wake = false;
  }
  if ((advanced && !g("t5_lessons")) || g("t5_c01_first_resolved")) {
    if (g("t5_c01_first_pending")) changes.t5_c01_first_pending = false;
    if (g("t5_scene_c01_tankard")) changes.t5_scene_c01_tankard = false;
  }
  if (Object.keys(changes).length) story.apply(changes);
}

export const openingLines = [
  ["Publican", "Ah, here's Himself. Have ye no home to go to, Jim?"],
  ["Jim", "Sure, I'm practically at home here. When I get a pub of me own, the fire'll be opposite the door. You'll see it from the road."],
  ["Publican", "Jim, there's a fair difference between running a pub and keeping one in business. You've a rare talent for the latter."],
  ["Jim", "OHOHOHO! And sure, who better to learn the trade from?"],
  ["Publican", "The other side of the counter, for a start."],
  ["Publican", "And that barrel you saw two fellas sneaking round the back the other night? I'd rather you didn't tell the whole town."],
  ["Jim", "Ah, only the snug. And a fella waiting for the bus. You should've seen the knot on it. One pull and the whole load came free!"],
  ["Stranger", "Jim McCladder, is it? I'm told there's no finer judge of a pint in the county."],
  ["Publican", "He's certainly run up the finest tab."],
  ["Jim", "OHOHOHO! Years of dedicated research, my good man."],
  ["Publican", "Hold on. That didn't come out of my tap."],
  ["Stranger", "A sample from a private cask. Just the thing for a man opening his own pub. Though perhaps even you might find it a little strong."],
  ["Jim", "Ah, go ’way outta that! Don’t be daft. Too strong? For Jim McCladder? Give it here, will ye?"],
  ["Jim", "I’ll keep that. If it’s any good, I’ll want the name for me own pub."],
  ["Stranger", "I trust you'll enjoy the journey."],
  ["Jim", "The journey? OHOHO! There's not a man alive could drink Jim McCladder under the—"]
];

// Test 5 replaces the first two lines. Only the dialogue cursor grows.
// Each extra reaction uses the settled bar after the keg is put down.
const greeting = [
  ["Publican", "Ah, Jim. Back again, are ye? Did ye even leave yesterday? I can't rightly remember."],
  ["Jim", "And abandon your fine establishment? Sure, what would ye do without me?"],
  ["Publican", "Ah, fewer dishes to wash and a good deal less money to me name, I'd say!", "chuckle"],
  ["Publican", "By the way, did ye hear about the two lads missing over by the old road? Haven't been seen in days.", "listen"],
  ["Jim", "Ah, sure, don't tell me the fairies are at it again.", "gesture_left"],
  ["Publican", "That's what some of the old folk are saying.", "listen"],
  ["Jim", "If I went missing for three days, I'd wager you'd find me in another pub.", "boast"],
  ["Publican", "Only till they asked ye to pay your tab.", "laugh"],
  ["Jim", "Speaking of pubs, when I get a place of me own, the fire'll be opposite the door. You'll see it from the road.", "gesture_right"]
];
export const pubLines = [...greeting, ...openingLines.slice(2)];
const added = greeting.length - 2;
export const pubCue = i => i < 2 ? i : i < greeting.length ? 2 : i - added;

export const scriptVersion = 3;
export const pubVersion = 4;
export function migratePub(story) {
  const beat = story.get("t5_beat");
  if (story.get("t5_c01_version") === pubVersion && Number.isInteger(beat) && pubLines[beat]) return false;
  migrateC01(story);
  const old = story.get("t5_beat");
  // The fire opposite the door was the second line. Only rewritten lines
  // lose their reading offset. Later pages resume at the same word.
  story.apply({ t5_c01_version: pubVersion, t5_beat: old ? old + added : 0,
    ...(old < 2 ? { t5_page: 0, t5_read: 0 } : {}) });
  return true;
}
// Resume at an equivalent exchange, never at an offset into rewritten text.
// The horse boast no longer exists. Rejoin at the stranger's introduction.
const fromOriginal = [0,1,1,5,5,5,6,6,7,7,7,11,12,14];
export function migrateC01(story) {
  const beat = story.get("t5_beat"), version = story.get("t5_c01_version");
  if (version === scriptVersion && Number.isInteger(beat) && openingLines[beat]) return false;
  const previous = version === 2 && Number.isInteger(beat) && beat >= 0 && beat <= 14;
  const old = previous ? beat : !version || version === 1 ? fromOriginal[beat] : undefined;
  const mapped = old >= 13 ? old + 1 : old;
  if (previous) {
    story.apply({t5_c01_version:scriptVersion,t5_beat:mapped});
    return true;
  }
  story.apply({t5_c01_version:scriptVersion,t5_beat:mapped ?? 0,t5_page:0,t5_read:0});
  return true;
}

// Milliseconds on the current spoken beat. Early confirmation is latched
// until an action completes. No page turn restarts an animation.
const holds = [1200,2780,740,550,1950,450,1900,1600,450,1050,450,0,2220,2170,500,3450];
const cues = {1:[1830,"thud"], 4:[1580,"clink"], 12:[1890,"clink"], 15:[3100,"thud"]};
export function createC01({view, sound, onEnd}) {
  let beat = null, reaction, ms = 0, confirmed = false, restoring = false;
  const paint = () => view.paint(beat, ms, reaction);
  const duration = () => reaction ? 880 : holds[beat];
  return {
    start(i, resuming, pose) {
      reaction = pose;
      beat = i;
      ms = 0;
      confirmed = false;
      restoring = resuming;
      paint();
    },
    confirm() { confirmed = true; },
    get ready() { return !!reaction || ms >= duration(); },
    update(dt) {
      if (beat === null) return false;
      // Keep the room warm while reading the final boast. The player's
      // last advance releases the fall, including on a paginated line.
      if (beat === 15 && !confirmed) return false;
      const prev = ms;
      ms = Math.min(beat===13 && !confirmed ? 550 : duration(), ms + dt*1000);
      const cue = cues[beat];
      if (cue && prev < cue[0] && ms >= cue[0] && (!restoring || beat === 15)) sound(cue[1]);
      if (prev !== ms) paint();
      return confirmed && this.ready;
    },
    end() {
      if (beat === null) return;
      beat = null;
      view.close();
      view = null;
      onEnd();
    }
  };
}
