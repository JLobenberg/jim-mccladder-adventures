import { tickGuild, rewindWind, traceWind, turnWind } from "./guild.js";
import { freightAction, tickFreight, moveCargo } from "./freight.js";
import { addItem, BACKPACK_FULL_MESSAGE } from "./inventory.js";
import { itemDef } from "../data/inventory_items.js";
import { capacity } from "./loadout.js";
import { activeColliders } from "./gates.js";
import { enterPatrolArea } from "./patrols.js";
import {barrelDrop,initWild} from "./wild.js";
import { addHazard } from "./hazards.js";
import { installCasks, tickCasks, shoveFrom, recallCasks } from "./casks.js";
import { trialStamp } from "./blackthorn.js";
import { tickBrawl, pullValve } from "./kegmaster.js";
import { installVillage, tickVillage } from "./village.js";
import { installHouse, tickHouse, useHouse, HOUSE_CONTROLS } from "./house.js";
import { installNightCart, tickNightCart } from "./nightCart.js";
import { installInn, tickInn, ringBell, turnBridge, takeSpoon, pullRope, lightLamp } from "./inn.js";

// Install before restoreState so saved positions resolve against moved crates.
export function installMechanisms(state, story) {
  if(state.room.plan?.wild) initWild(state,story);
  const circuit=state.room.plan?.circuit;
  if(circuit?.solvedBy && story.get(circuit.solvedBy) && !story.get(circuit.flag))
    story.apply({...circuit.goal,[circuit.flag]:true});
  state.opened = new Set(state.room.props.filter(p=>p.chest && story.get(p.chest)).map(p=>p.chest));
  state.plates = (state.room.plates || []).map(p=>({...p, lit:!!story.get(p.flag)}));
  state.blocks = (state.room.blocks || []).map(spec=>{
    const n = Math.max(0,Math.min(spec.steps,Math.floor(Number(story.get(spec.id))||0)));
    return { ...spec, n, x:spec.x+spec.dx*n, y:spec.y+spec.dy*n, w:1, h:1, kind:"block" };
  });
  state.colliders.push(...state.blocks);
  state.interactables = [...state.interactables.filter(i => (!i.revealWhen || story.get(i.revealWhen)) && !(i.hideWhen && story.get(i.hideWhen))), ...state.blocks.map(b=>({
    id:b.id, x:b.x, y:b.y+.5, w:1, d:1, prompt:state.room.localScale ? "move "+b.weight+" lb load" : state.room.plan?.scale?.units ? "move "+b.weight+" "+state.room.plan.scale.units+" cask" : b.weight ? "move "+b.weight+" measures along the rail" : "push the cask along its rail", device:{block:b}
  }))];
  installHouse(state,story);
  installCasks(state,story); // its reset snapshot must include any rolling walls
  installInn(state,story);
  installVillage(state);
  installNightCart(state);
}

export function useDevice(state, story, target) {
  const a = target.device;
  if (!story.matches(a.when)) {
    if(state.room.test5 && a.flag==="wl_bound"){
      const missing=["Stone","Flame","Echoes"].filter((_,i)=>!story.get(["wl_stone","wl_flame","wl_echo"][i]));
      return "Empty recesses: "+missing.join(", ")+".";
    }
    if(a.inspect) story.apply({[a.inspect]:true});
    return a.lockedMessage || "Still locked";
  }
  if(a.control==="curfew"){
    const day=!story.get(a.day);
    const door=state.gates.find(g=>g.openWhen===(day?a.night:a.day));
    if([state.player,...state.enemies.filter(e=>e.hp>0)].some(p=>Math.abs(p.x-door.x)<door.w/2+p.radius && Math.abs(p.y-door.y)<door.h/2+p.radius))
      return "Clear the doorway before ringing.";
    story.apply({[a.day]:day,[a.night]:!day});
    return day?"Day shift. Sun desk open.":"Night shift. Moon desk open.";
  }
  if(a.control==="organ"){
    const net=state.room.plan.organ;
    if(story.get(net.open))return "The pipes are tuned.";
    if(!a.key){
      story.apply(Object.fromEntries(net.parts.filter(p=>p.shape.length>1).map(p=>[p.turn,0])));
      return "Pipes rewound.";
    }
    story.apply(turnWind(net,story.snapshot(),a.key));
    const flow=traceWind(net,story.snapshot());
    if(flow.solved)story.apply({[net.open]:true});
    return flow.solved?"The organ sings. Chest open!":flow.leak?"Air escaping!":"Pipe faces "+flow.ports[a.key]+".";
  }
  if(a.control==="rewind") return rewindWind(state.room,story,a.network);
  if(a.cask) return shoveFrom(state,story,a.cask);
  if(HOUSE_CONTROLS.has(a.control)) return useHouse(state,story,a);
  if(a.control==="bell") return ringBell(state,story);
  if(a.control==="turn") return turnBridge(state,story);
  if(a.control==="spoon") return takeSpoon(state,story,a);
  if(a.control==="rope") return pullRope(state,story,a);
  if(a.control==="lamp") return lightLamp(state,story,a);
  if(a.control==="steam") return pullValve(state,a.side);
  if(a.control==="saucer") { // Claude's Rewritten Campaign: left out for the Irish, so Jim drinks it
    if(story.get(a.flag)) return "Not a drop wasted.";
    story.apply({[a.flag]:true,rw_saucers:{add:1}});
    state.player.hp=state.player.maxHp;
    state.player.loadout.fill=capacity(state.player.loadout);
    state.events.push({type:"spring"});
    return a.message;
  }
  if(a.control==="recall") return recallCasks(state,story,a);
  if(a.control==="chalk") { // each reading gives a little more away
    const key="read_"+a.zone, n=Number(story.get(key))||0;
    story.apply({[key]:n+1});
    return a.lines[Math.min(n,a.lines.length-1)];
  }
  if(a.control==="rest") {
    if(state.player.hp>=state.player.maxHp) return "Already at full health.";
    state.player.hp=state.player.maxHp;
    state.events.push({type:"spring"});
    return state.room.test5?"Caught your breath.":"The spring restores your hearts.";
  }
  if(a.control) return freightAction(state,story,a);
  if(state.room.test5 && (a.flag==="uw_west"||a.flag==="uw_east")&&story.get(a.flag))return "No pressure on this side.";
  if(state.room.test5 && (a.flag==="uw_hook"||a.flag==="uw_wheel")&&story.get(a.flag))return "Catch already clear.";
  if(state.room.test5 && a.flag==="wl_survey" && story.get(a.flag))return "Same plans. Different coffee stain.";
  if(state.room.test5 && a.item && story.get(a.flag))return "Empty.";
  if (a.flag && story.get(a.flag)) return a.item ? "Already collected" : "Already activated";
  if (a.bundle) return freightAction(state,story,a);
  if (a.block) {
    if(a.block.weight) return moveCargo(state,story,a.block);
    const b = a.block, x=b.x+b.dx, y=b.y+b.dy;
    if (b.n>=b.steps) return "The cask is seated";
    if (activeColliders(state).some(c=>c!==b && Math.abs(c.x-x)<(c.w+1)/2 && Math.abs(c.y-y)<(c.h+1)/2)
      || [state.player,...state.enemies.filter(e=>e.hp>0)].some(p=>Math.hypot(p.x-x,p.y-y)<.7+p.radius))
      return "Stand clear of the rail";
    b.x=target.x=x; b.y=y; target.y=y+.5;
    story.apply({[b.id]:++b.n});
    return b.n===b.steps ? "Cask seated" : "";
  }
  if (a.item && !addItem(state.player.inventory,a.item).ok) return BACKPACK_FULL_MESSAGE;
  if (a.item) state.opened.add(a.flag);
  if (a.flag) story.apply({[a.flag]:true,...a.set});
  return a.message ?? (a.item ? "Found "+itemDef(a.item).name : "Activated");
}

export function tickMechanisms(state, story) {
  if(state.room.guild) tickGuild(state,story);
  tickCasks(state,story);
  tickBrawl(state,story);
  tickInn(state,story);
  tickHouse(state,story);
  if(state.room.plan?.trial) trialStamp(state,story);
  tickVillage(state,story);
  tickNightCart(state);
  if(state.room.plan) tickFreight(state,story);
  // Preserve a missed ration across retreat, full backpacks, reload and respawn.
  const ration = state.room.provision;
  if (ration && !state.collected.has(ration.id) && !story.get("got_" + ration.id)) {
    const id = ration.id, x = story.get(id + "_x"), y = story.get(id + "_y");
    if (typeof x === "number" && typeof y === "number" && !state.pickups.some(k => k.id === id))
      state.pickups.unshift({ id, kind: "pub_pretzel", x, y });
  } else if (ration) state.collected.add(ration.id);
  for (const t of state.targets) {
    if (!t.breakFlag) continue;
    if (story.get(t.breakFlag)) t.hp = 0;
    else if (t.hp <= 0) {
      story.apply({[t.breakFlag]:true});
      state.events.push({type:"mechanism",message:t.breakMessage ?? "Passage cleared",sound:"barrel"});
    }
  }
  for(const t of state.targets) if(t.loot && story.get(t.breakFlag)) {
    const id=t.id+"_loot";
    if(!story.get("got_"+id) && !state.collected.has(id) && !state.pickups.some(k=>k.id===id)) {
      const kind=t.loot==="roll"?barrelDrop(state,story,t):t.loot;
      if(kind) state.pickups.push({id,kind,x:t.x,y:t.y});
    }
  }
  if (state.interactables.some(i => i.hideWhen && story.get(i.hideWhen)))
    state.interactables = state.interactables.filter(i => !i.hideWhen || !story.get(i.hideWhen));
  for (const p of state.plates) {
    if(p.requires==="weight") continue;
    const on = o=>Math.hypot(o.x-p.x,o.y-p.y)<.65;
    if (!p.lit && (p.requires==="block" ? state.blocks.some(on) : on(state.player))) {
      p.lit = true;
      story.apply({[p.flag]:true});
      state.events.push({type:"mechanism",message:state.room.test5 && p.flag==="uw_plate"?"The partition opens.":state.room.test5 && p.flag==="wl_weight"?"The plate sinks. A bar lifts.":"Plate latched"});
    }
  }
  for (const rule of state.room.rules || []) {
    if (!story.get(rule.flag) && story.matches(rule.when)) {
      story.apply({[rule.flag]:true});
      state.events.push({type:"mechanism",message:rule.message});
    }
  }
  for (const i of state.room.interactables || []) {
    if (i.revealWhen && story.get(i.revealWhen) && !(i.hideWhen && story.get(i.hideWhen)) && !state.interactables.includes(i)) state.interactables.push(i);
  }
  for (const source of state.room.emitters || []) {
    if(state.room.test5 && source.guardian==="uw_warden"){
      source.isolated=!!story.get(source.off);
      if(source.isolated)state.hazards=state.hazards.filter(h=>h.source?.off!==source.off);
      continue;
    }
    if(source.half) {
      const boss=state.enemies.find(e=>e.id===source.guardian);
      if(!boss || boss.hp>boss.maxHp/2) continue;
    }
    if (story.get(source.off) || (source.remote && story.get(source.remote))) {
      state.hazards = state.hazards.filter(h=>h.source!==source);
      continue;
    }
    if (source.period && (state.tick+(source.offset||0))%source.period) continue;
    if (!state.hazards.some(h=>h.source===source)) {
      addHazard(state,source.x,source.y,{delay:0,life:3600,...source});
      state.hazards.at(-1).source=source;
    }
  }
}

// Rooms opt in to retaining unfinished battles across a retreat. The normal
// enemy HP map remains authoritative for save/load inside the current room.
export const hpFlag = (r,e) => "hp_"+r.id+"_"+e.id.replaceAll("-","_");
export function checkpointBattle(state, story, destination) {
  enterPatrolArea(state.room, destination, story);
  if (state.room.keepEncounter && state.room.id !== destination.id) {
    const hp = Object.fromEntries(state.enemies.filter(e=>!e.ordinary).map(e=>[hpFlag(state.room,e),Math.max(0,e.hp)]));
    // A retry resets the wave counter. Forget any reinforcements saved
    // on an earlier retreat that haven't arrived in this attempt.
    for (const wave of state.waves.list.slice(state.waves.next)) {
      for (const enemy of wave.enemies) {
        const key = hpFlag(state.room, enemy);
        if (typeof story.get(key) === "number") hp[key] = false;
      }
    }
    story.apply(hp);
  }
  if (!destination?.keepEncounter) return {};
  const roster = [...destination.enemies,...destination.waves.flatMap(w=>w.enemies)];
  return Object.fromEntries(roster.flatMap(e=>{
    const hp = story.get(hpFlag(destination,e));
    return typeof hp==="number" ? [[e.id,hp]] : [];
  }));
}
export function chamberReset(room) {
  const set=Object.fromEntries(room.resetFlags.map(k=>[k,false]));
  for (const e of [...room.enemies,...room.waves.flatMap(w=>w.enemies)]) set[hpFlag(room,e)]=false;
  return {room:room.id,...room.playerStart,set};
}
