// Short UI sound effects (dialogue open / close). Presentation only: no sim, no Three.js.
// It is deliberately small and does not replace music.js: mute state is read from the music
// player (`isMuted`), so the existing M key / Options toggle silences these too.
// - Every sound is created and preloaded up front, so the first play has no load delay.
// - One voice per group (default group: all sounds share one): starting a sound stops whichever
//   one of its group is still playing, so rapid open/close transitions never stack or overlap.
// `audioFactory` is injectable so this runs in Node with fakes.

// open / close / advance / choice sounds. Open and close share one voice (so they never overlap); the small
// UI ticks have their own voices, so a blip never cuts a chime off.
export const DIALOGUE_SFX = {
  open: "dialogue-open.wav",
  close: "dialogue-close.wav",
  advance: { file: "dialogue-advance.wav", group: "tick", gain: 2 },
  move: { file: "dialogue-move.wav", group: "move" },
  select: { file: "dialogue-select.wav", group: "tick" },
  // title / pause menus: a light tick when the highlight moves, a fuller click when a button is pressed
  menumove: { file: "menu-move.wav", group: "move" },
  menuselect: { file: "menu-select.wav", group: "menuselect" },
  write: { file: "dialogue-write.wav", group: "tick" },
  campaignstart: { file: "campaign-start.wav", group: "campaignstart" } // Continue / Test Campaign: the "off we go" whoosh
};
// Swing, launch and contact use separate voices. Version the replacement files so
// returning players bypass cached copies of the old cues.
// Slightly lift the quiet launch and light strike and leave room for layered splash/impact sounds.
const combat = (name, group = name, gain = 1) => ({ file: "combat/" + name + ".wav", group, gain });
export const COMBAT_SFX = {
  swing: { ...combat("tankard-swing"), revision: "63befd50" },
  hit: combat("tankard-light-hit", "melee", 1.1),
  heavy: combat("tankard-heavy-hit", "melee"),
  launch: { ...combat("beer-blast-launch", "launch", 1.2), revision: "9963174a" },
  impact: combat("beer-blast-impact", "impact", 0.9), splash: combat("foam-splash", "splash", 0.9),
  dodge: combat("dodge"), block: combat("block", "guard"), broke: combat("guard-break", "guard"),
  hurt: combat("player-hurt", "health"), defeat: combat("player-defeat", "health"), heal: combat("player-heal")
};

// One shared boss voice. Preserve the player's own contact feedback when
// the same blow lands or is blocked. An avoided strike still has weight.
export const WARDEN_SFX = {
  wardenWarning: combat("warden-warning","warden",0.8),
  wardenImpact: combat("tankard-heavy-hit","warden",0.75),
  wardenSteam: {...combat("warden-steam-release","warden",0.65), skipIfBusy:true}
};

export function wardenCue(events) {
  if (events.some(e=>e.type==="wardenWarning")) return "wardenWarning";
  if (events.some(e=>["hurt","block","hit","impact"].includes(e.type))) return null;
  if (events.some(e=>e.type==="wardenImpact")) return "wardenImpact";
  if (events.some(e=>e.type==="wardenSteam")) return "wardenSteam";
  return null;
}

// Sounds follow successful simulation events. An interrupted windup never launches a projectile.
export function combatSound(ev) {
  switch (ev.type) {
    case "swing": return ev.ranged || ev.splash ? null : "swing";
    case "spill": return "launch";
    case "hit": return ev.ranged ? "impact" : ev.splash ? null : ev.heavy ? "heavy" : "hit";
    case "block": return ev.broke ? "broke" : "block";
    case "hurt": return ev.fatal ? "defeat" : "hurt";
    case "duelBrace": return "heavy";
    case "duelStrike": return "swing";
    case "duelCounter": return "heavy";
    case "impact": case "splash": case "heal": case "dodge": return ev.type;
    default: return null;
  }
}

// Pick a single cue per voice even when one swing hits several targets.
// A bonus hit wins over a light hit regardless of target order.
export function combatCues(events) {
  const voices = new Map();
  for (const ev of events) {
    const name = combatSound(ev);
    if (!name) continue;
    const group = COMBAT_SFX[name].group;
    if (!voices.has(group) || name === "heavy" || name === "defeat" || name === "broke") voices.set(group, name);
  }
  return [...voices.values()];
}

// At most one soft tick per 120 ms of newly revealed text. A skip reveals
// a complete page in one frame, so it never plays a backlog of ticks.
export function createWritingCue() {
  let index, length = 0, next = 0;
  return (view, now) => {
    if (index !== view.index || !view.open || view.text.length < length) {
      index = view.index;
      length = 0;
      next = now + 120;
    }
    if (!view.open) return false;
    const added = view.text.slice(length);
    length = view.text.length;
    if (view.complete || now < next || !/[\p{L}\p{N}]/u.test(added)) return false;
    next = now + 120;
    return true;
  };
}

// Edge detector for the dialogue box: which sound (if any) goes with this frame's state change.
export function dialogueSound(wasOpen, isOpen) {
  if (isOpen === wasOpen) return null;
  return isOpen ? "open" : "close";
}

export function createSfx({
  sounds = DIALOGUE_SFX,
  baseUrl = "./assets/audio/sfx",
  volume = 0.4,
  isMuted = () => false,
  isHidden = () => false,
  audioFactory = (url) => new Audio(url)
} = {}) {
  const clips = new Map(), groups = new Map(); // groups: name -> clip name
  const playingIn = new Map();
  let vol = Math.min(1, Math.max(0, volume));
  const level = name => Math.min(1, vol * (sounds[name].gain ?? 1));
  for (const [name, def] of Object.entries(sounds)) {
    const file = typeof def === "string" ? def : def.file;
    groups.set(name, typeof def === "string" ? "default" : def.group || "default");
    const revision = def.revision ? "?v=" + def.revision : "";
    const a = audioFactory(`${baseUrl}/${file}${revision}`);
    a.preload = "auto";
    a.volume = level(name);
    if (typeof a.load === "function") a.load();
    clips.set(name, a);
  }

  const api = {
    // Returns true if the sound was started.
    play(name) {
      const a = clips.get(name);
      if (!a || isMuted() || isHidden()) return false;
      const g = groups.get(name), prev = playingIn.get(g);
      if (sounds[name].skipIfBusy && prev && !prev.paused) return false;
      if (prev && prev !== a) { prev.pause(); prev.currentTime = 0; }
      a.pause(); a.currentTime = 0; a.volume = level(name);
      playingIn.set(g, a);
      const p = a.play();
      if (p && p.catch) p.catch(() => {}); // blocked before the first gesture: skip silently
      return true;
    },
    stop() {
      for (const clip of playingIn.values()) clip.pause();
      playingIn.clear();
    },
    setVolume(v) { vol = Math.min(1, Math.max(0, v)); for (const [name, a] of clips) a.volume = level(name); },
    get volume() { return vol; },
    has: (name) => clips.has(name)
  };
  return api;
}
