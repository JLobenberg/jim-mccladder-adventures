// Short UI sound effects (dialogue open / close). Presentation only: no sim, no Three.js.
// It is deliberately small and does not replace music.js: mute state is read from the music
// player (`isMuted`), so the existing M key / Options toggle silences these too.
// - Every sound is created and preloaded up front, so the first play has no load delay.
// - One voice per group (default group: all sounds share one): starting a sound stops whichever
//   one of its group is still playing, so rapid open/close transitions never stack or overlap.
// `audioFactory` is injectable so this runs in Node with fakes.

import {effectsLevel} from "./levels.js";

// open / close / advance / choice sounds. Open and close share one voice (so they never overlap); the small
// UI ticks have their own voices, so a blip never cuts a chime off.
export const fx = (name, group = "default", gain = 1) => ({file: "elevenlabs-v1/" + name + ".wav", group, gain});
export const DIALOGUE_SFX = {
  open: fx("dialogue-open","default",.75),
  close: fx("dialogue-close","default",.75),
  advance: fx("dialogue-advance","tick",.65),
  move: fx("dialogue-move","move",.55),
  select: fx("dialogue-select","tick",.75),
  menumove: fx("menu-move","move",.75),
  menuselect: fx("menu-select","menuselect",.85),
  write: {...fx("dialogue-write","tick",.40),skipIfBusy:true},
  campaignstart: fx("campaign-start","campaignstart",.9)
};
// Swing, launch and contact use separate voices. Version the replacement files so
// returning players bypass cached copies of the old cues.
// Slightly lift the quiet launch and light strike and leave room for layered splash/impact sounds.
const combat = (name, group = name, gain = 1) => fx(name,group,gain);
export const COMBAT_SFX = {
  swing: combat("tankard-swing"),
  hit: combat("tankard-light-thump", "melee", 1.65),
  heavy: combat("tankard-heavy-thump", "melee", 1.8),
  launch: combat("beer-blast-launch", "launch", 1.0),
  impact: combat("beer-blast-impact", "impact", 0.9), splash: combat("foam-splash", "splash", 0.9),
  dodge: combat("dodge"), block: combat("block", "guard"), broke: combat("guard-break", "guard"),
  hurt: combat("player-hurt", "health"), defeat: combat("player-defeat", "health"), heal: combat("player-heal")
};

// Fighter-specific samples retain the same combat cue names and voice groups.
export const FARTY_COMBAT_SFX = {...COMBAT_SFX,
  swing: combat("wind-staff-swing","swing"),
  hit: combat("wind-staff-thump","melee",1.65), heavy: combat("wind-staff-thump","melee",1.8),
  launch: combat("wind-blast-launch","launch"), impact: combat("wind-blast-impact","impact"),
  splash: fx("fart-raspberry","poot",1.05)
};
export const FART_SFX = {
  squeaker: fx("fart-squeaker","poot"), raspberry: fx("fart-raspberry","poot"),
  thunder: fx("fart-thunder","poot"), sputter: fx("fart-sputter","poot")
};
export const ITEM_SFX = {
  pickup: fx("item-pickup","loot",.8), coin: fx("coin-pickup","loot",.9),
  chest: fx("chest-open","mechanism",1), lock: fx("lock-open","mechanism",1),
  lever: fx("lever-pull","mechanism",.9), gate: fx("gate-open","mechanism",.8),
  barrel: fx("barrel-break","mechanism",1.0)
};
// What a cask says back when Jim knocks on it (src/sim/knocks.js).
export const KNOCK_SFX = {
  ring:{file:"cask-ring.wav",group:"knock",gain:1}, tied:{file:"cask-ring.wav",group:"knock",gain:1},
  dull:fx("keg-thump","knock",.8), hare:fx("keg-thump","knock",.8), cough:{file:"cask-cough.wav",group:"knock",gain:1}
};
export const STAGE_SFX = Object.fromEntries(Object.entries({
  thump:"keg-thump",belch:"belch",burp:"tiny-burp",echo:"memory-echo",vessel:"memory-vessel",
  flame:"memory-flame",stone:"memory-stone",resonance:"memory-resonance",slide:"stone-slide",
  join:"party-join",thought:"thought",clink:"pub-clink",creak:"wood-creak",crash:"object-crash",
  slam:"door-slam",knock:"knock-single",answer:"knock-answer-single",cluck:"chicken-cluck"
}).map(([key,name])=>[key,fx(name,key==="knock"||key==="answer"?"knock":"stage",key==="thought"?.65:1)]));
STAGE_SFX.roadClose={file:"road-granite.wav",group:"stage",gain:.9};
// Reuse the preloaded player, maintain the original rhythm, and cancel stale schedules on hide/mute.
export function createKnockSequence(player, {setTimer=setTimeout,clearTimer=clearTimeout}={}) {
  let pending=[];
  const stop=()=>{for(const timer of pending)clearTimer(timer);pending=[];};
  return {stop,play(name){stop();player.play(name);pending=[200,720].map(ms=>setTimer(()=>player.play(name),ms));}};
}

// One shared boss voice. Preserve the player's own contact feedback when
// the same blow lands or is blocked. An avoided strike still has weight.
// Farty's Power Reveal · Claude. Existing recordings only; [sounds, camera jolt, rumble, hitstop].
export const RESCUE_SFX = {
  bolt:{...fx("wind-blast-launch","launch",.9)}, pie:fx("pub-clink","small",.8), step:fx("dodge","small",.6),
  bat:fx("wind-staff-thump","melee",1.8), whoosh:fx("wind-staff-swing","swing",1.3), dome:fx("memory-resonance","dome",1),
  gather:fx("memory-vessel","dome",.9), blast:fx("wind-blast-impact","blast",1.7), launch:fx("wind-blast-launch","launch",1.5),
  thud:fx("tankard-heavy-hit","thud",.7), warn:fx("warden-warning","warn",.7), stone:fx("stone-slide","stone",1),
  granite:{file:"road-granite.wav",group:"granite",gain:1}, slam:fx("door-slam","slam",1.5), hush:fx("memory-flame","small",.8), sit:fx("object-crash","small",.35)
};
export const RESCUE_CUE = {
  charge:["warn"], melvinDown:["thud",.22,"hit"], jimDown:["thud",.4,"kill",.12], pie:["pie"], bat:[["bat","whoosh"],.5,"kill",.16],
  dome:[["dome","launch"],.15,"hit"], hit:["thud",.07], strain:["thud",.24,"hit"], volley:[["thud","launch"],.4,"kill"],
  gather:["gather"], blast:[["blast","launch","whoosh"],.6,"kill",.13], sweep:[["blast","launch","whoosh"],.45,"kill",.06],
  ribbon:["launch"], grind:["granite",.12], rumble:[null,.07], slam:["slam",.6,"kill",.08], medal:["dome",.1], dark:["hush"], sit:["sit",.08]
};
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
  preload = "auto",
  master = effectsLevel,
  audioFactory = (url) => new Audio(url)
} = {}) {
  const clips = new Map(), groups = new Map(); // groups: name -> clip name
  const playingIn = new Map();
  let vol = Math.min(1, Math.max(0, volume));
  const level = name => Math.min(1, vol * (sounds[name].gain ?? 1)) * master.value;
  for (const [name, def] of Object.entries(sounds)) {
    const file = typeof def === "string" ? def : def.file;
    groups.set(name, typeof def === "string" ? "default" : def.group || "default");
    const revision = def.revision ? "?v=" + def.revision : "";
    const a = audioFactory(`${baseUrl}/${file}${revision}`);
    a.preload = preload;
    a.volume = level(name);
    if (preload === "auto" && typeof a.load === "function") a.load();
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
    refreshVolume() { for (const [name, a] of clips) a.volume = level(name); },
    setVolume(v) { vol = Math.min(1, Math.max(0, v)); api.refreshVolume(); },
    get volume() { return vol; },
    has: (name) => clips.has(name)
  };
  return api;
}
