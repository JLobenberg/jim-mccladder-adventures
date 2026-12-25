import { onceFrame } from "./companyActions.js";
import { setPortrait } from "../ui/portraits.js";
import { createFartySfx } from "../audio/fartyPants.js";
import { createRoaming } from "../story/roaming.js";

const names = { pants:"Mr. Farty Pants", jack:"Jim", melvin:"Melvin" };
const clamp = x => Math.max(0,Math.min(1,x));

// Scene birds exist only in the rendered snapshot. They have no sim ids,
// collision, hit targets, rewards, death events or save records.
export function swarmPose(pocket, player, t) {
  const u = clamp(t / 1.1);
  return pocket.birds.map(([x,y],i) => {
    const angle = Math.atan2(y-pocket.y,x-pocket.x);
    const dx = player.x + 1.55*Math.cos(angle) - x;
    const dy = player.y + 1.55*Math.sin(angle) - y;
    return { id:"scene-bird-"+i, x:x+dx*u, y:y+dy*u, prevX:x+dx*(u-.015), prevY:y+dy*(u-.015),
      facing:{x:-Math.cos(angle),y:-Math.sin(angle)}, mode:"chase", sprite:"chicken",
      kind:"swarmer", tint:0xffb0a0, scale:1.15, radius:.28, scenic:true };
  });
}

// Compose over a fresh copy even on a paused frame. A carried-over stage
// pose must never leave anybody tipped over in the next menu or encounter.
export function roamingPose(base, event, sheet) {
  if (!event) return base;
  const { since, count, pose, kind } = event;
  const fall = count === 3 ? clamp(since/.24)*clamp((1.12-since)/.52) : 0;
  const actors = base.actors.map(c => {
    if (c.hidden) return c;
    if (c.id === "melvin") return { ...c, trip:fall };
    if (c.id !== "pants") return c;
    if (pose !== null) {
      const ms = Math.round(pose*1000);
      return { ...c, action:c.moving ? null : sheet.id, frame:onceFrame(sheet.durationsMs,ms),
        cloud:onceFrame(sheet.effects.durationsMs,ms-sheet.releaseAtMs) };
    }
    if (!c.moving && since > 0 && since < 1.25 && (fall || kind === "rescue")) {
      return { ...c, action:sheet.id, frame:sheet.frameCount-1, facing:{x:0,y:1} };
    }
    return c;
  });
  return { ...base, actors, trip:fall };
}

export function createRoamingView(root, state, story, sheet, music, portraits) {
  // CC0 recordings and source credits in assets/audio/sfx/farty-pants/README.md.
  const sound = createFartySfx({
    isMuted:()=>music.muted, isHidden:()=>document.hidden });
  document.addEventListener("visibilitychange", () => { if (document.hidden) sound.stop(); });
  window.addEventListener("pagehide", sound.stop);
  const update = createRoaming(state,story,sheet,id=>sound.play(id));
  const panel = document.createElement("div");
  panel.id = "roam-caption";
  panel.setAttribute("aria-live","polite");
  panel.hidden = true;
  root.append(panel);
  let previous, birds;
  return (snap,dt,blocked) => {
    const event = update(dt,blocked);
    if (!event || music.muted) sound.stop();
    const caption = event?.caption;
    panel.hidden = !caption;
    if (caption && caption[1] !== previous) {
      const [speaker,text] = caption;
      const portrait = portraits.get(names[speaker]);
      const image = document.createElement("img");
      image.alt = "";
      if (portrait) setPortrait(image,portrait);
      const label = document.createElement("strong");
      label.textContent = names[speaker];
      const words = document.createElement("span");
      words.append(label,text);
      panel.dataset.voice = speaker;
      panel.replaceChildren(image,words);
    }
    previous = caption?.[1];
    snap.company = roamingPose(snap.company,event,sheet);
    if (event?.kind !== "rescue") { birds = null; return; }
    if (event.since < 0) {
      birds = swarmPose(state.room.rescuePocket,state.player,event.time);
      snap.enemies.push(...birds);
    } else if (snap.company.actors.some(c => c.cloud != null)) {
      snap.company.poofs = birds;
    }
  };
}
