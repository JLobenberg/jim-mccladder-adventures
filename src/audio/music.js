// Background music. Lives outside the sim (audio is presentation) and has no Three.js.
// Browsers refuse to start audio before the player presses a key or clicks, so play()
// before that is remembered and starts at the first gesture (unlock()).
// Fades are driven by update(dtSeconds) from the game loop, so there are no timers.
// Two ways to ask for music: play(id) loops one track; playlist([ids]) alternates through the
// tracks forever with a BREAK between them: the current track fades out near its end, there is
// a short silence, then the next one fades in (no overlap, so two different tempos never clash).
// `audioFactory` and `storage` are injectable so this is testable in Node with fakes.

import {createVolumePreference, MUSIC_LEVEL_KEY} from "./levels.js";

const MUTE_KEY = "jim-mccladder.musicMuted";

function browserStorage() {
  try { return window.localStorage; } catch { return null; } // blocked in some privacy modes
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Keep a single player across iframe reloads within the same dungeon.
// Leaving the dungeon releases it, including any fading tracks.
export function createDungeonPlayer(factory = createMusic) {
  let id = null, music = null;
  // Regional returns remember one track ID per mix, never a second player.
  const last = new Map();
  let region = null;
  return (destination, tracks, continuingRun = true, playlist = null) => {
    if (!continuingRun) last.clear();
    else {
      if (region?.includes(music?.currentId)) last.set(id, music.currentId);
      // A title, pub intro or temporary scene cue must not follow a door.
      if (destination && destination === id && (!playlist || playlist.includes(music.currentId)))
        return { music, continuing: true };
    }
    region = playlist ? [...playlist] : null;
    music?.setHidden(true);
    id = destination;
    music = id ? factory({ tracks: structuredClone(tracks) }) : null;
    return { music, continuing: false, previous: last.get(id) };
  };
}

export function startRegionMusic(music, room, { intro = null, offset = 0 } = {}, previous) {
  if (room.musicPlaylist?.length) {
    const ids = room.musicPlaylist;
    const first = (ids.indexOf(previous) + 1) % ids.length;
    music.playlist(first ? [...ids.slice(first), ...ids.slice(0, first)] : ids, {
      intro, offset, fadeOutSeconds: room.musicFadeOut,
      gapSeconds: room.musicGap, fadeInSeconds: room.musicFadeIn
    });
  } else if (room.music) music.play(room.music);
  else return;
  music.unlock();
}

export function createMusic({
  tracks = [],
  baseUrl = "./assets/audio/music",
  audioFactory = (url) => new Audio(url),
  storage = browserStorage(),
  fadeSeconds = 1.5
} = {}) {
  const byId = new Map(tracks.map((t) => [t.id, t]));
  let unlocked = false;
  let pendingId = null;
  let hiddenPaused = false; // tab hidden
  let muted = storage ? storage.getItem(MUTE_KEY) === "1" : false;
  const level = createVolumePreference(MUSIC_LEVEL_KEY, storage);
  let lastMix = 1;
  let current = null;       // { id, audio, gain, target, volume }
  const fading = [];        // outgoing tracks
  let list = null;          // playlist ids (alternating), or null for single-track mode
  let listIndex = 0, introId = null, introOffset = 0;
  let pendingList = null;   // playlist asked for before the first gesture
  let fadeOut = 3, gap = 2, fadeIn = 3; // playlist: fade-out length, silence between tracks, fade-in length (seconds)
  let nextIn = null;        // seconds until the next playlist track starts (set once the current one begins to fade out)

  const shouldRun = () => unlocked && !muted && !hiddenPaused;

  // gain 0..1 is linear in time; the audible volume follows a quarter sine so two overlapping
  // tracks (one rising, one falling) always add up to about the same loudness.
  function applyVolume(t, mix = lastMix) {
    const volume = clamp01(Math.sin(t.gain * Math.PI / 2) * t.volume * mix * level.value);
    if (t.audio.volume !== volume) t.audio.volume = volume;
  }

  function start(id, fade = fadeSeconds, loopIt = true) {
    const def = byId.get(id);
    if (!def) throw new Error(`unknown music track "${id}"`);
    const audio = audioFactory(`${baseUrl}/${def.file}`);
    if (listIndex === -1 && introOffset > 0) audio.currentTime = introOffset;
    audio.loop = loopIt && def.loop !== false;
    const t = { id, audio, gain: 0, target: 1, volume: def.volume ?? 0.6, fade, queued: false };
    applyVolume(t);
    if (current) { current.target = 0; current.fade = fade; fading.push(current); }
    current = t;
    if (shouldRun()) run(t);
  }

  function run(t) {
    if (t.audio.ended || t.audio.error || t.audio.paused === false) return;
    const p = t.audio.play();
    if (p && p.catch) p.catch(error => {
      // A pause during loading or an outgoing track must not lock the new room.
      if (current === t && !t.audio.error && error?.name !== "AbortError" && t.audio.paused) unlocked = false;
    });
  }

  const api = {
    // Ask for a track. Safe to call before the player has interacted.
    play(id) {
      list = null; pendingList = null; introId = null; listIndex = 0;
      if (current && current.id === id) return;
      if (!byId.has(id)) throw new Error(`unknown music track "${id}"`);
      if (!unlocked) { pendingId = id; return; }
      start(id);
    },
    // Alternate through these tracks forever: fade out, `gapSeconds` of silence, fade in.
    playlist(ids, { intro = null, offset = 0, fadeOutSeconds = 3, gapSeconds = 2, fadeInSeconds = 3 } = {}) {
      for (const id of ids) if (!byId.has(id)) throw new Error(`unknown music track "${id}"`);
      if (!ids.length) return;
      fadeOut = fadeOutSeconds; gap = gapSeconds; fadeIn = fadeInSeconds; nextIn = null;
      if (intro && !byId.has(intro)) throw new Error("unknown intro track");
      if (!intro && ids.length === 1) { api.play(ids[0]); return; } // nothing to alternate with
      pendingId = null;
      list = [...ids]; introId = intro; introOffset = offset; listIndex = intro ? -1 : 0;
      if (!unlocked) { pendingList = list; return; }
      start(introId || list[0], fadeSeconds, false);
    },
    // Explicit silence/release for an encounter ending in an approved film.
    // Do not leave a pending cue or outgoing fade that could restart on
    // the next unlock or tab visibility change.
    stop() {
      for (const t of [current, ...fading]) {
        if (!t) continue;
        t.audio.pause();
        if (typeof t.audio.removeAttribute === "function") {
          t.audio.removeAttribute("src");
          t.audio.load?.();
        }
      }
      current=null; fading.length=0; list=null; pendingList=null; pendingId=null;
      introId=null; listIndex=0; nextIn=null;
    },
    // Try on room entry, then retry on user input if autoplay was blocked.
    unlock() {
      unlocked = true;
      if (pendingList) { pendingList = null; start(introId || list[0], fadeSeconds, false); }
      else if (pendingId) { const id = pendingId; pendingId = null; start(id); }
      else if (current && shouldRun()) run(current);
    },
    setMuted(value) {
      muted = !!value;
      if (storage) storage.setItem(MUTE_KEY, muted ? "1" : "0");
      for (const t of [current, ...fading]) {
        if (!t) continue;
        if (muted) t.audio.pause(); else if (shouldRun()) run(t);
      }
    },
    setVolume(value) {
      level.set(value);
      for (const t of [current, ...fading]) if (t) applyVolume(t);
    },
    get volume() { return level.value; },
    toggleMute() { api.setMuted(!muted); return muted; },
    // Pause while the tab is hidden; resume when it returns.
    setHidden(hidden) {
      hiddenPaused = !!hidden;
      for (const t of [current, ...fading]) {
        if (!t) continue;
        if (hiddenPaused) t.audio.pause(); else if (shouldRun()) run(t);
      }
    },
    // Advance fades. Call every frame with real elapsed seconds.
    update(dt, mix = 1) {
      lastMix = mix;
      for (const t of [current, ...fading]) {
        if (!t) continue;
        const step = dt / (t.fade || fadeSeconds);
        t.gain = t.gain < t.target ? Math.min(t.target, t.gain + step) : Math.max(t.target, t.gain - step);
        applyVolume(t, mix);
      }
      // Playlist: when the current track is within `fadeOut` seconds of its end (or has ended), fade it out;
      // `gap` seconds of silence after that, start the next one with a fade-in.
      if (list && current && shouldRun()) {
        const a = current.audio;
        if (!current.queued) {
          const known = Number.isFinite(a.duration) && a.duration > 0;
          const out = known ? Math.min(fadeOut, a.duration / 3) : fadeOut; // short tracks: never fade longer than a third
          // A failed file should not strand the rest of the regional playlist.
          const finished = a.ended || a.error;
          if (finished || (listIndex >= 0 && known && a.duration - a.currentTime <= out)) {
            current.queued = true;
            current.target = 0; current.fade = out;
            if (finished) { current.gain = 0; applyVolume(current); }
            nextIn = (finished ? 0 : out) + gap;
          }
        } else if (nextIn !== null) {
          nextIn -= dt;
          if (nextIn <= 0) {
            nextIn = null;
            listIndex = (listIndex + 1) % list.length;
            const id = list[listIndex];
            // After a one-shot intro, a single exploration track should loop
            // just as it does on direct entry, without a gap on every repeat.
            if (list.length === 1) list = null;
            start(id, fadeIn, !list);
          }
        }
      }
      for (let i = fading.length - 1; i >= 0; i--) {
        if (fading[i].gain <= 0) { fading[i].audio.pause(); fading.splice(i, 1); }
      }
    },
    // Only a reload within the opening scene can resume its playhead.
    get introTime() {
      if (listIndex !== -1 || current?.queued) return null;
      return pendingList ? introOffset : current?.audio.currentTime ?? 0;
    },
    get muted() { return muted; },
    get currentId() { return current ? current.id : null; },
    get isPlaylist() { return list !== null; },
    get pendingId() { return pendingId; }
  };
  return api;
}
