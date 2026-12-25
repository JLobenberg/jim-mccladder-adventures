import { currencyName } from "../data/currency.js";
import {changeFlame,changeWicks} from "./wild.js";
import { addItem, BACKPACK_FULL_MESSAGE } from "./inventory.js";
import { itemDef } from "../data/inventory_items.js";
import { hurtPlayer } from "./damage.js";

export function insideRect({x,y},[l,t,r,b]) {
  return x>=l && x<r && y>=t && y<b;
}

export function cartPose(cart,tick,off) {
  const t=off ? -1 : (tick+cart.offset)%cart.period;
  const warning=t>=0 && t<48, armed=t>=48 && t<84;
  const distance=armed ? 1-Math.abs(t-66)/18 : 0;
  return {x:cart.x+(cart.end-cart.x)*distance,y:cart.y,armed,warning,
    frame:armed ? (Math.floor(tick/6)%2?"armed-a":"armed-b") : t>=84 && t<102 ? "reset":"idle"};
}

function placeCargo(state,story,b,n) {
  const start=state.room.blocks.find(s=>s.id===b.id);
  const control=state.interactables.find(t=>t.device?.block===b);
  b.x=control.x=start.x+n*b.dx;
  b.y=start.y+n*b.dy;
  control.y=b.y+.5;
  story.apply({[b.id]:n});
  b.n=n;
}

export function weigh(state,story) {
  const scale=state.room.localScale ?? state.room.plan.scale;
  let sum=0;
  for(const plate of state.plates) if(plate.requires==="weight") {
    const b=state.blocks.find(b=>b.id===plate.block);
    plate.lit=Math.hypot(plate.x-b.x,plate.y-b.y)<.2;
    if(plate.lit) sum+=b.weight;
  }
  if(sum===scale.goal && !story.get(scale.flag)) story.apply({[scale.flag]:true});
  return sum;
}

export function moveCargo(state,story,b) {
  const scale=state.room.localScale ?? state.room.plan.scale;
  if(story.get(scale.flag)) return "The scales are locked level.";
  const n=b.n ? 0 : b.steps;
  const start=state.room.blocks.find(s=>s.id===b.id);
  const p=state.player;
  if(Math.abs(p.x-start.x-n*b.dx)<.9 && Math.abs(p.y-start.y-n*b.dy)<.9)
    return "Step clear of the landing.";
  placeCargo(state,story,b,n);
  const sum=weigh(state,story);
  if(scale.units) return sum+" / "+scale.goal+" "+scale.units+(sum===scale.goal?" · West die set.":" · Interact again to unload.");
  if(state.room.localScale) return sum + " / " + scale.goal + " lb · " +
    (sum === scale.goal ? "Show Nora the result." : "Use Interact again to unload.");
  if(state.room.test5)return sum===scale.goal?"The scales lock level. Freight passage open.":
    sum+" of "+scale.goal+" measures. "+(sum>scale.goal?"Overloaded. Unload at the lever.":"Pointer short.");
  return sum===scale.goal ? "Freight balanced. The eastern lock rises." :
    sum+" of "+scale.goal+(sum>scale.goal?" · Overloaded!":" · Too light");
}

export function freightAction(state,story,a) {
  const {circuit,scale}=state.room.plan;
  if(a.control==="wick") return changeWicks(state.room.plan.wicks[a.group],story,a);
  if(a.control==="points"){
    const {flag,start}=state.room.plan.siding;
    if(story.get(flag))return "Porter delivered to the quay.";
    const current=story.get("rail_track");
    const mask=(typeof current==="number"?current:start)^a.mask;
    story.apply({rail_track:mask,[flag]:mask===15});
    return mask===15?"Track clear · Porter crate unlocked!":"Straight tracks · "+mask.toString(2).replaceAll("0","").length+" / 4";
  }
  if(a.control==="fitting"){
    if(story.get(a.perk))return "Already fitted for this run.";
    if(story.get("schnitzel_coin")<8)return "Costs 8 coins. Clear the guards in Stores for the pot.";
    story.apply({[a.perk]:true,schnitzel_coin:{add:-8}});
    return a.message;
  }
  if(a.control==="torch" || a.control==="resetFire") {
    const text=changeFlame(state.room.plan,story,a);
    if(!state.room.test5 || story.get("wl_lit"))return text;
    if(a.control==="resetFire")return "North and south burn again.";
    const lit=["north","east","south","west"].filter(dir=>story.get("wl_fire_"+dir));
    return lit.length?"Burning: "+lit.join(", "):"All four dark.";
  }
  if(a.control==="resetRail") {
    const b=a.rail ? state.blocks.find(block=>block.id===a.rail) : state.blocks[0];
    if(b.n===b.steps) return "The pressure plate is latched.";
    const start=state.room.blocks.find(spec=>spec.id===b.id);
    if([state.player,...state.enemies.filter(e=>e.hp>0)].some(p=>Math.hypot(p.x-start.x,p.y-start.y)<1.2)) return "Stand clear of the rail.";
    placeCargo(state,story,b,0);
    return "The cask rolls back.";
  }
  if (a.bundle) {
    // Grant the whole cache atomically, even when the last stack won't fit.
    const inv=state.player.inventory;
    const copy={backpack:inv.backpack.map(s=>s && {...s}),keyItems:[...inv.keyItems]};
    for(const id of a.bundle) if(!addItem(copy,id).ok) return BACKPACK_FULL_MESSAGE;
    Object.assign(inv,copy);
    story.apply({[a.flag]:true,schnitzel_coin:{add:a.coins||0}});
    return a.bundle.map(id=>itemDef(id).name).join(" · ")+(a.coins?" · +"+a.coins+" "+currencyName(a.coins):"");
  }
  if (a.control==="valve" || a.control==="reset") {
    if(story.get(circuit.flag)) return "Pressure steady. The wheel is turning.";
    if(a.control==="reset") {story.apply(circuit.initial);return "The lines empty back into the tank.";}
    const next=(Number(story.get(a.flag))+1)%a.ports.length;
    story.apply({[a.flag]:a.ports.length===2?!!next:next});
    if(story.matches(circuit.goal)) {
      story.apply({[circuit.flag]:true});
      return "Water rushes toward the wheel.";
    }
    return "Valve "+a.label+" feeds the "+a.ports[+story.get(a.flag)]+".";
  }
  if(a.control==="unload" || a.control==="weigh") {
    if(story.get(scale.flag)) return "The scales are locked level.";
    if(a.control==="unload") {
      for(const b of state.blocks) if(b.weight) placeCargo(state,story,b,0);
      weigh(state,story);
      return "Cargo returned to the loading line.";
    }
    return weigh(state,story)+" of "+scale.goal+" "+(scale.units || "measures");
  }
  if(a.control==="dial") {
    // Every exit controlled by one dial changes in the same story update.
    const next = (Number(story.get(a.flag)) + 1) % a.stops.length;
    const gates = a.stops.map(({gate}, i) => [gate, i === next]);
    story.apply({[a.flag]: next, ...Object.fromEntries(gates)});
    return a.stops[next].message;
  }
  if(a.control==="sequence") {
    const sequence=a.sequence ?? state.room.plan.sequence;
    if(story.get(sequence.flag)) return sequence.sealed || "The oath is sealed.";
    const key=sequence.flag+"_step", n=Number(story.get(key));
    if(sequence.order[n]!==a.symbol) {
      story.apply({[key]:0,[sequence.flag+"_misses"]:{add:1},...Object.fromEntries(sequence.order.map(id=>[sequence.prefix+id,false]))});
      return sequence.miss || "The seals fall dark. Read the oath again.";
    }
    const done=n+1===sequence.order.length;
    story.apply({[key]:n+1,[a.flag]:true,[sequence.flag]:done});
    if (!done) return sequence.response || "A bronze bell rings.";
    return sequence.solved || (state.room.plan.discoveryOnly ? sequence.sealed : "The vault unseals.");
  }
}

export function tickFreight(state,story) {
  const {player:p,room:r}=state;
  for(const c of r.plan.chambers)
    if(!story.get(c.visit) && insideRect(p,c.rect)) {
      story.apply({[c.visit]:true});
      if(!r.bouts) state.events.push({type:"mechanism",message:c.challenge ? c.challenge.title+" · Bonus cache. Read the northwest ledger." : r.name+" · "+c.label});
    }
  if(!r.plan.discoveryOnly || !r.plan.chambers.some(c=>insideRect(p,c.rect)))
    for(const road of r.plan.passages)if(!story.get(road.visit) && road.parts.some(rect=>insideRect(p,rect))) story.apply({[road.visit]:true});
  for(const wave of state.waves.list) if(wave.complete) {
    const ids=[...wave.after,...wave.enemies.map(e=>e.id)];
    const crew=state.enemies.filter(e=>ids.includes(e.id));
    if(story.get(wave.complete)) {
      state.waves.next=state.waves.list.length;
      for(const e of crew) {e.hp=0;e.dropped=true;}
    } else if(crew.length===ids.length && crew.every(e=>e.hp<=0)) {
      story.apply({[wave.complete]:true});
      state.events.push({type:"mechanism",message:wave.clearMessage || "Area clear."});
    }
  }
  const arena=r.plan.arena;
  if(arena && !story.get(arena.flag) && arena.guards.every(id=>state.enemies.some(e=>e.id===id && e.hp<=0))){
    story.apply({[arena.flag]:true});
    state.events.push({type:"mechanism",message:"Stores cleared · Prize pot unlocked!"});
  }
  if(r.bouts) state.retryPoint=r.bouts.find(b=>!story.get(b.flag))?.retry;
  const check=r.plan.checkpoint;
  const last=r.plan.finalCheckpoint;
  if(last && story.matches(last.when) && insideRect(p,last.rect) && !story.get(last.flag))
    story.apply({[last.flag]:true});
  if(check) {
    if(check.rect && !story.get(check.flag) && story.get(check.requires) && insideRect(p,check.rect))
      story.apply({[check.flag]:true});
    if(check.alternate && !story.get(check.flag) && story.get(check.requires) && insideRect(p,check.alternate.rect))
      story.apply({[check.flag]:true,[check.flag+"_alt"]:true});
    if(story.get(check.flag)) state.retryPoint=story.get(check.flag+"_alt")?check.alternate:check;
  }
  if(last && story.get(last.flag)) state.retryPoint=last;
  if(r.plan.wild && story.get("wl_bound") && r.id==="wild_halls") state.retryPoint={x:52,y:36};
  if(r.plan.scale) weigh(state,story);
  for(const cart of r.plan.carts) {
    const at=cartPose(cart,state.tick,story.get(cart.off));
    if(at.armed && Math.hypot(at.x-p.x,at.y-p.y)<.91) hurtPlayer(state,1,at.x,at.y,{blockable:false});
  }
  for(const e of state.enemies) if(e.requires) e.disabled=!story.get(e.requires);
  if(r.echoReward) grantReward(state,story,r.echoReward);
  grantReward(state,story,r.bossReward);
}

function grantReward(state,story,reward){
  const p=state.player;
  if(!reward) return;
  const boss=state.enemies.find(e=>e.id===reward.id);
  if(boss && boss.hp<=0 && !story.get(reward.flag)) {
    if(reward.item) addItem(p.inventory,reward.item);
    story.apply({[reward.flag]:true});
    state.events.push({type:"mechanism",message:reward.message || (!reward.item?reward.name+" defeated · Open the gateway.":reward.name+" defeated · "+itemDef(reward.item).name+" secured")});
  }
  if(boss && story.get(reward.flag)) {
    boss.hp=0;boss.dropped=true;
    if(state.hazards.some(h=>h.source?.guardian===boss.id))
      state.hazards=state.hazards.filter(h=>h.source?.guardian!==boss.id);
  }
}
