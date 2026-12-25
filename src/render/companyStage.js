import { PRISON, WICKS } from "../data/world/awakening.js";
import { createDescent } from "./descent.js";
import { drawSeal } from "./vesselReveal.js";
import { lines, wakeBanter, pieBanter } from "../data/companyLines.js";
import { createSfx } from "../audio/sfx.js";
import { createFartySfx } from "../audio/fartyPants.js";
import { createFartCue, dialogueFrame, drinkPose } from "./companyActions.js";
import { drawFist, handle, pubGrip } from "./tankard.js";
import { createMemory, memoryBeat } from "./melvinMemory.js";
import { paintInterior } from "./interior.js";

const knocks = [0, 0.2, 0.72];
const north = { x: 0, y: -1 },
  south = { x: 0, y: 1 };
const toward = (a, b) => ({ x: b.x - a.x, y: b.y - a.y });
const clamp = (t) => Math.min(1, Math.max(0, t));

function pub(canvas, sheet) {
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const back = document.createElement("canvas");
  back.width = 384;
  back.height = 256;
  paintInterior(back.getContext("2d"), "opening");
  const jack = new Image(),
    mug = new Image();
  const drink = new Image();
  if (sheet) drink.src = sheet.url;
  jack.src = "assets/sprites/jack.png";
  mug.src = "assets/sprites/combat/beer-tankard-game.png";
  const descent = createDescent(ctx,back,mug);
  return (beat, t, visitor = false) => {
    const final = visitor && beat === lines.wild_pint.length-1;
    const arrival = visitor ? clamp(beat-1 + (beat === 1 ? t : 0)) : 0;
    const luminous = visitor && beat >= 2;
    const drop = final && descent.begin(t);
    const age=t;
    if (drop.still) t=.6;
    if (visitor) beat = final ? 1 : 4;
    const fall = beat === 3 ? clamp(t * 1.55) : 0;
    const x = 176 + (beat === 2 ? Math.round(Math.sin(t * 41) * Math.exp(-2 * t) * 3) : 0);
    ctx.drawImage(back, 64, 0, 256, 144, 0, 0, 384, 216);
    if (visitor) {
      // A backlit hood. Leave the face completely in shadow.
      ctx.save();
      ctx.translate(410-Math.round(148*arrival),57);
      const stranger=descent.stranger();
      if (stranger) ctx.drawImage(stranger,luminous?40:0,0,40,40,-50,-6,100,100);
      else {
        ctx.fillStyle = "#151b23";
        ctx.beginPath();
        for (const [x,y] of [[-32,94],[-22,42],[-14,35],[-19,24],[-12,5],[3,0],[18,14],[17,36],[24,48],[33,94]]) ctx.lineTo(x,y);
        ctx.fill();
        ctx.fillStyle = "#070811";
        ctx.fillRect(-17,16,20,19);
        ctx.fillStyle = "#454147";
        ctx.fillRect(-15,12,19,4);
        ctx.fillRect(3,16,4,14);
        ctx.fillStyle = "#db9d47";
        ctx.fillRect(-8,43,6,6);
        if (luminous) {
          ctx.fillStyle = "#19202c";
          ctx.fillRect(-47,42,39,13);
        }
      }
      ctx.restore();
      if (final) descent.split(drop.u);
    } else {
      ctx.fillStyle = "#28171a";
      ctx.fillRect(125, 124, 128, 48);
      ctx.fillStyle = "#100d14";
      ctx.fillRect(128, 127, 122, 42);
      const panel = Math.round(61 * (1 - clamp(fall * 4)));
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? "#6b3825" : "#894427";
        for (const a of [128, 250 - panel]) ctx.fillRect(a, 127 + i * 8, panel, 7);
      }
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 384, final ? Math.round(150+12*drop.u) : 169);
    ctx.clip();
    ctx.translate(x, Math.round(final ? 75*drop.u*drop.u : fall*fall*130));
    ctx.fillStyle = "#361d15";
    ctx.fillRect(-22, 115, 44, 10);
    for (const a of [-18, 11]) {
      ctx.fillRect(a, 122, 7, 29);
      ctx.fillRect(a, 148, 9, 4);
    }
    ctx.fillStyle = "#c47b39";
    ctx.fillRect(-20, 116, 40, 4);
    const posed = drink.naturalWidth && mug.naturalWidth;
    const grip = posed ? drinkPose(sheet, beat, t) : pubGrip(beat, t);
    if (posed) ctx.drawImage(drink, grip.frame * 24, 0, 24, 32, -30, 51, 60, 80);
    else if (jack.naturalWidth) ctx.drawImage(jack, 0, 0, 24, 32, -30, 51, 60, 80);
    if (posed || (jack.naturalWidth && mug.naturalWidth)) {
      // Only the movement-sheet fallback needs a procedural forearm.
      if (!posed) {
        for (const [width, color] of [
          [11, "#28232a"],
          [7, "#e7a574"]
        ]) {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(16, 95);
          ctx.lineTo(grip.x, grip.y);
          ctx.stroke();
        }
      }
      ctx.translate(grip.x, grip.y);
      ctx.rotate(grip.angle);
      ctx.scale(-1, 1);
      if (luminous) {
        const glow = ctx.createRadialGradient(-21,0,2,-21,0,40);
        glow.addColorStop(0,"#ffed80");
        glow.addColorStop(1,"#ff9f0000");
        ctx.fillStyle = glow;
        ctx.fillRect(-62,-40,82,80);
        ctx.shadowColor="#ffb42d";
        ctx.shadowBlur=9;
      }
      ctx.drawImage(mug, -43 * handle.x, -41 * handle.y, 43, 41);
      ctx.shadowBlur=0;
      ctx.scale(2, 2);
      ctx.translate(-3, -3);
      drawFist(ctx);
    }
    ctx.restore();
    if (final) return descent.end(age,drop);
    ctx.fillStyle = "rgba(0,0,0," + clamp((fall - 0.75) * 4) + ")";
    ctx.fillRect(0, 0, 384, 216);
  };
}

export function createCompanyStage(root, state, story, music, renderer, art = {}, externalPub = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 216;
  canvas.className = "opening";
  canvas.hidden = true;
  root.append(canvas);
  let title, skip, lastReveal = 0;
  const opening = !externalPub && [PRISON,WICKS,"wild_halls","wild_grove","dry_arrival"].includes(state.room.id) && !story.get("co_pint") ? pub(canvas, art["jack-drink"]) : null;
  const fart = state.room.id === "dry_village" ? art["mr-farty-pants-fart"] : null;
  const voiceOptions = { isMuted: () => music.muted, isHidden: () => document.hidden };
  const voice = fart && (state.room.test5
    ? createSfx({ ...voiceOptions, volume: 1, baseUrl: "./assets/audio/sfx/farty-pants",
        sounds: { release: { file: "fart-regular-2.wav", revision: "6ca12293" } } })
    : createFartySfx({ ...voiceOptions, releaseFile: fart.audio.existingDiscreet }));
  if (voice) {
    document.addEventListener("visibilitychange", () => { if (document.hidden) voice.stop(); });
    window.addEventListener("pagehide", voice.stop);
  }
  const recall = state.room.id === "dry_crossing" && !story.get("co_walk") && createMemory(canvas, sound);
  const impactSound = recall && createSfx({
    sounds: { thump: "keg-thump.wav" }, volume: 0.63,
    isMuted: () => music.muted, isHidden: () => document.hidden
  });
  let lastMemoryTime = 0;
  let gag = null;
  let audio;
  function unlock() {
    if (!window.AudioContext) return;
    audio ||= new AudioContext();
    if (audio.state === "suspended") audio.resume();
  }
  for (const event of ["keydown", "pointerdown"]) window.addEventListener(event, unlock, { once: true });
  function sound(id) {
    if (id === "thump") return impactSound.play(id);
    if (music.muted || !audio) return;
    if (id==="belch" || id==="burp") {
      const duration=id==="burp"?.2:1.08, t=audio.currentTime;
      const voice=audio.createOscillator(), level=audio.createGain();
      voice.type="sawtooth";
      for(let i=0;i<15;i++)voice.frequency.setValueAtTime(99+Math.sin(i*4)*11-3*i,t+duration*i/15);
      level.gain.setValueAtTime(.04,t);level.gain.exponentialRampToValueAtTime(.0001,t+duration);
      voice.connect(level).connect(audio.destination);voice.start(t);voice.stop(t+duration);return;
    }
    const tones = {
      echo: [110, 165, 220],
      vessel:[196,392], flame:[247,494], stone:[294,588], resonance:[392,784],
      slide:[95,78,59,47,44],
      join: [392, 494, 587],
      thought: [523, 659, 784],
      clink: [1175],
      creak: [233, 254, 208],
      crash: [95, 64, 41],
      slam: [68],
      knock: [156, 156, 156],
      answer: [235, 235, 235],
      cluck: [690, 540]
    };
    tones[id].forEach((hz, i) => {
      const osc = audio.createOscillator(),
        amp = audio.createGain(),
        start = audio.currentTime + (id === "knock" || id === "answer" ? knocks[i] : i * 0.085);
      const sustain = id === "echo" ? 1.1 : ["slide","vessel","flame","stone","resonance"].includes(id) ? .9 : .26;
      osc.type = id === "join" || id === "echo" ? "sine" : "triangle";
      osc.frequency.setValueAtTime(hz, start);
      if (id !== "join" && id !== "echo") osc.frequency.exponentialRampToValueAtTime(hz * 0.55, start + 0.14);
      amp.gain.setValueAtTime(0.075, start);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + sustain);
      osc.connect(amp).connect(audio.destination);
      osc.start(start);
      osc.stop(start + sustain + .01);
    });
  }
  return {
    visual: {},
    sound,
    unlock,
    resumeMemory(t) { lastMemoryTime=t; },
    memoryCue(t) { return memoryBeat(t,lastMemoryTime,true).sounds.length>0; },
    memory(t) {
      const melvin = this.visual.actors.find(c => c.id === "melvin");
      if (!melvin || !recall) return true;
      const beat = memoryBeat(t, lastMemoryTime, state.room.test5);
      lastMemoryTime = t;
      this.visual.memory = beat;
      const amount = recall(t, beat);
      canvas.hidden = amount === null;
      root.classList.toggle("remembering", !canvas.hidden);
      if (canvas.hidden) return true;
      if(!state.room.test5 || !matchMedia("(prefers-reduced-motion: reduce)").matches) this.visual.focus = { x: melvin.x, y: melvin.y - 1.25, amount };
      melvin.facing = amount > 0.25 ? south : { x: 1, y: 0 };
      return false;
    },
    cue(key, i) {
      if (key === "knocking" && (i === 3 || i === 12)) sound("knock");
      if (key === "knocking" && i === 11) sound("answer");
      if (key === "wild_pint" && i === 2) sound("clink");
      if (key === "wild_pint" && i === 5) sound("thought");
      if (key === "pint" && i === 2) sound("creak");
      if (key === "chicken" && i === 1) sound("cluck");
      gag = createFartCue(fart, key, i, () => voice.play("release"));
      if (key === "business" && i === 14) {
        sound("slam");
        renderer.shake(0.32);
      }
    },
    reveal(t, onSkip) {
      if (!title) {
        root.classList.add("remembering");
        title = document.createElement("div");
        title.className = "valley-reveal";
        title.innerHTML = "<small>THE ADVENTURES OF</small>JIM McCLADDER<span>SCHNITZELFRITZ VALLEY</span>";
        skip = document.createElement("button");
        skip.className = "skip-reveal";
        skip.textContent = "Skip · E / A";
        skip.onclick = onSkip;
        root.append(title, skip);
      }
      if (lastReveal < .65 && t >= .65) sound("clink");
      if (lastReveal < 1.1 && t >= 1.1) sound("creak");
      lastReveal = t;
      canvas.hidden = t >= 2.6;
      if (!canvas.hidden) drawSeal(canvas.getContext("2d"), t);
      const p = state.player;
      this.visual.focus = { x: p.x, y: p.y, amount: .28 * (1 - clamp((t - 1.45) / 2.3)) };
      title.style.backgroundColor = "rgba(8,22,24,.38)";
      title.style.opacity = String(clamp((t - 2.15) * 2) * (1 - clamp((t - 3.95) / .65)));
    },
    end(key) {
      if (key === "walk" || key === "assist") root.classList.remove("bridge-talk");
      if (key === "reveal") {
        root.classList.remove("remembering");
        title?.remove();
        skip?.remove();
        delete this.visual.focus;
      }
      canvas.style.opacity="1";
      if (key === "wild_pint") music.playlist(state.room.musicPlaylist);
      gag = null;
      if (key === "pint") {
        // The opening song finishes naturally in the meadow under the crash.
        sound("crash");
        renderer.shake(0.42);
      }
      canvas.hidden = true;
    },
    pose(key, i, t, staging) {
      if (voice && music.muted) voice.stop();
      const { player: p, room, party } = state;
      const first = room.id === "dry_arrival",
        meeting = key === "leaf" || key === "affliction";
      const meal = key === "pies" || key === "friends";
      const v = (this.visual = { actors: party.map((c) => ({ ...c })) });
      const beat = clamp(t * 2),
        bob = Math.sin(beat * Math.PI);
      if (key === "pint" || key === "wild_pint") {
        canvas.hidden = false;
        opening(i, t, key === "wild_pint");
      }
      if (key === "wake" || key === "wild_wake") {
        canvas.hidden = i !== 0 || t > 1;
        canvas.style.opacity = String(1 - clamp(t));
        if (!canvas.hidden) {
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "black";
          ctx.fillRect(0, 0, 384, 216);
        }
        v.height = i ? 1 : 0.42 + 0.58 * clamp(t - 0.35);
        v.mug = i ? 0 : 0.32 * beat;
        v.facing = i ? { x: 1, y: 0 } : south;
      }
      if (first) {
        const bird = { id: "bird", x: 16, y: 12, hidden: !!story.get("co_chicken"), facing: south };
        if (key === "chicken") {
          v.facing = toward(p, bird);
          bird.facing = toward(bird, p);
          v.panY = -1;
          if (i) {
            const d = Math.hypot(bird.facing.x, bird.facing.y) || 1;
            bird.x += (0.55 * beat * bird.facing.x) / d;
            bird.y += (0.55 * beat * bird.facing.y) / d;
            bird.moving = beat < 1;
            bird.walk = beat;
          }
        } else bird.height = 0.9 + 0.1 * Math.cos(performance.now() / 240);
        v.actors.push(bird);
      }
      if (key === "chasm_view") v.panY = -3.8;
      if (key === "c01_tankard") {
        // Pose only. Keep the real facing, guard, weapon and attack state.
        v.facing = { x: -1, y: 0 };
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        v.mug = still ? 0.34 : 0.48 * Math.sin(Math.PI * clamp(t / 0.9));
      }
      if (key === "gravy") {
        v.mug = i ? 0 : 0.52;
        v.height = i ? 1 - 0.16 * bob : 1;
      }
      for (const n of room.cast) {
        const mel = n.id === "melvin";
        if (party.some((c) => c.id === n.id)) continue;
        const c = {
          ...n,
          hidden: n.homeRoom !== room.id,
          facing: { x: 1, y: 0 },
          height: mel ? 1 : 0.82
        };
        v.actors.push(c);
        if (c.hidden || !(mel ? meeting : meal)) continue;
        v.facing = toward(p, c);
        v.panX = v.facing.x * 0.43;
        // Keep the lower speaker above the nameplate from either approach.
        v.panY = staging?.framePair ? Math.max(0, c.y - p.y) + 1 : v.facing.y * 0.43;
        if (key === "leaf") {
          // Anchor the search and pub cues to the end of the exchange.
          const search = i - (5 + wakeBanter.length);
          if (i >= 2 && (search < 0 || search >= 5)) {
            c.facing = search === 6 ? north : toward(c, p);
            c.height = 1;
          }
          if (i >= 2 && search < -1) v.mug = 0.4;
          const laughAt = wakeBanter[i - 5]?.[2]?.laughAt;
          if (laughAt != null) {
            const laugh = clamp((t - laughAt) / 0.95);
            const bounce = Math.sin(laugh * Math.PI * 5);
            v.height = 1 - 0.13 * Math.abs(bounce);
            v.dx = 0.07 * bounce;
          }
          if (i === 2) v.dx = -Math.sign(v.facing.x) * bob * 0.38;
          if (search === 7) v.dx = Math.sin(beat * 12) * 0.1;
        } else if (mel) {
          c.height = i === 8 ? 1 - bob * 0.32 : 1;
          c.facing = toward(c, p);
          if (i === 6) c.facing = north;
          if (i >= 5) {
            v.facing = i < 7 ? south : north;
            const past = c.y - p.y - 1.15;
            v.dy = i === 5 ? beat : i === 6 ? 1 : i === 7 ? 1 + (past - 1) * beat : past;
            v.dx = i < 7 ? 0 : (c.x - p.x - 1.25) * (i === 7 ? beat : 1);
            v.walking = i !== 6 && beat < 1;
          }
        } else {
          c.facing = toward(c, key === "pies" && i >= 8 && i < 11 + pieBanter.length ? party[0] : p);
          c.height = key === "pies" && i < 5 ? 0.79 : 1;
          if (key === "pies") {
            if (i === 5) c.x += Math.sign(c.facing.x) * 0.45 * bob;
            if (gag) {
              Object.assign(c, gag(t));
              // Anchor the playable character’s burst to the same release as the cloud and sound.
              const elapsed = Math.round(t * 1000) - fart.releaseAtMs;
              if (room.test5 && elapsed >= 0 && elapsed < 1000) c.entranceBurst = Math.floor(elapsed / 100);
              v.facing = toward(p, party[0]);
            }
          }
        }
      }
      if (key === "business" || key === "publican") {
        v.facing = north;
        v.panY = -1;
        if (key === "publican") {
          v.mug = i < 5 ? 0.4 : i === 5 ? 0.4 - 0.65 * beat : -0.25;
          if (i === 7) v.facing = { x: -1, y: 0 };
        }
        if (key === "business" && i === 14) {
          v.dy = -0.6 * bob;
          v.mug = 0.45 * bob;
        }
      }
      if (key === "knocking") {
        v.hideLoot = true;
        v.facing = south;
        if (i === 11) {
          v.height = 0.78;
          v.mug = -0.12 - 0.28 * Math.max(...knocks.map(at => Math.max(0, 1 - Math.abs(t - at) * 9)));
        }
      }
      // Near the south bank, move the panel instead of teleporting the
      // actors. Keep the camera following the same point as in combat.
      const bridge = room.test5 && (key === "walk" || key === "assist");
      if (bridge) {
        root.classList.toggle("bridge-talk", p.y > 15.75);
        if (party.length) v.facing = toward(p, party[0]);
      } else if (key === "walk") {
        v.dx = 0.75;
        if (lines.walk[i][2]?.offer) v.mug = 0.36 * Math.sin(Math.PI * clamp(t / 0.8));
        v.dy = Math.min(0, 15.75 - p.y);
        v.facing = { x: -1, y: 0 };
      }
      if (!bridge && key === "assist") v.facing = { x: -1, y: 0 };
      if (key === "tap") v.facing = toward(p, { x: 14, y: 14 });
      if (key)
        for (const [index, c] of v.actors.slice(0, party.length).entries()) {
          // Fan out for dialogue so all three faces remain readable at the bar and desk.
          if (!bridge && (room.indoor || meal || key === "walk" || key === "assist" || key === "knocking")) {
            c.x = p.x + (index ? 1.8 : -1.8);
            c.y = p.y + (key === "walk" ? v.dy : 0) + 0.24;
            if (meal) c.x = p.x + (p.x < 38 ? -1.65 : 1.65);
          }
          c.moving = false;
          c.swing = 0;
          c.facing = room.indoor ? north : !bridge && key === "walk" ? { x: 1, y: 0 } : toward(c, p);
          if (key === "publican" && i === 7) c.height = 1 + 0.12 * bob;
        }
      if (key === "leaf" || meal || key === "business") {
        const search = key === "leaf";
        const action = search ? "melvin-search" : "mr-farty-pants-laugh";
        const frame = dialogueFrame(art[action], key, i, t);
        const actor = v.actors.find((c) => c.id === (search ? "melvin" : "pants"));
        if (actor && frame !== null) {
          actor.action = action;
          actor.frame = frame;
        }
      }
    }
  };
}
