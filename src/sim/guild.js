// A fitting accepts pressure through any open port and passes it to all
// other open ports. Track pressurised runs even when the far end is shut.
import { addHazard } from "./hazards.js";
import { insideRect } from "./freight.js";
import { activeColliders } from "./gates.js";
import { rayHitsBox } from "./collision.js";
import { cardinal } from "./movement.js";

// Niall leads with the bell of his horn. Nell catches a longer lane with a
// running skillet blow. Both commit to the facing shown by their chevrons.
export const guildWeapons = {
  tuba:{trigger:1.85,windup:24,active:8,recovery:41,reach:1.12,radius:.64,damage:1,guardCost:2},
  pan:{trigger:3.3,windup:34,active:12,recovery:50,reach:.88,radius:.78,damage:1,guardCost:3,lunge:{speed:11}}
};

const compass = "NESW";
const direction = (a,b) => a.x === b.x ? b.y<a.y ? "N":"S" : b.x<a.x ? "W":"E";
export function traceWind(net, flags) {
  const live = new Set(), ports = {}, runs = [];
  for(const p of net.parts) {
    if(p.shape==="S" && (!p.gear || flags[p.gear])) live.add(p.key);
    ports[p.key] = p.shape.length===1 ? compass : [...p.shape].map(d=>
      compass[(compass.indexOf(d)+(flags[p.turn]||0))%4]).join("");
  }
  const leads = (a,b) => live.has(a.key) && ports[a.key].includes(direction(a,b));
  for(const key of live) {
    for(const [u,v] of net.pipes) {
      const [a,b] = key===u.key ? [u,v] : [v,u];
      if(key===a.key && leads(a,b) && ports[b.key].includes(direction(b,a))) live.add(b.key);
    }
  }
  for(const [a,b] of net.pipes) runs.push(leads(a,b)?1:leads(b,a)?-1:0);
  const has = symbol => net.parts.some(p=>p.shape===symbol && live.has(p.key));
  return {live,ports,runs,secret:has("*"),leak:has("D"),
    solved:!has("D") && net.parts.every(p=>p.shape!=="B" || live.has(p.key))};
}

export function turnWind(net,flags,key) {
  const {gear,drives}=net.parts.find(p=>p.key===key);
  return Object.fromEntries(net.parts.filter(p=>p.key===key || p.key===drives || (gear && p.gear===gear))
    .map(p=>[p.turn,((flags[p.turn]||0)+1)%4]));
}

export function rewindWind(room,story,id) {
  const net=room.guild.networks.find(n=>n.id===id);
  story.apply(Object.fromEntries(net.parts.filter(p=>p.shape.length>1).map(p=>[p.turn,0])));
  return "Gears rewound. Open doors stay open.";
}

function announce(state,message) {
  state.events.push({type:"mechanism",message});
}
// One sound per release, even where a row has several damaging circles.
// The existing hazard timer, invulnerability and dodge frames own contact.
function puff(s,e,x,y,r,delay,life,sound) {
  if(!insideRect({x,y},e.zone)) return;
  addHazard(s,x,y,{delay,life,r,damage:1});
  s.hazards.at(-1).source={kind:"flatus",guardian:e.id,sound};
}

export function guildVolley(s,e,dx,dy) {
  if(!insideRect(s.player,e.zone) || e.mode==="stun" || e.mode==="attack") return;
  if((e.breath=(e.breath??24)-1)>0) return;
  e.rest=36;
  e.facing=cardinal(dx,dy);
  if(e.guildRole==="tuba") {
    // Fixed cardinal lane. The notes land in order and stop at cover.
    const {x,y}=e.facing;
    for(let i=1;i<=4;i++) {
      const d=i*1.65;
      if(activeColliders(s).some(b=>rayHitsBox(e.x,e.y,x,y,b,0,0,d))) break;
      puff(s,e,e.x+x*d,e.y+y*d,.98,36+i*6,32,i===1?"toot":null);
    }
    e.breath=146;
  } else {
    // Aim once, then lunge with the pan as the cloud lingers.
    puff(s,e,s.player.x,s.player.y,1.55,52,78,"sizzle");
    e.breath=162;
  }
}

function conduct(s,e,net,story) {
  // Threshold floors apply to every weapon and prevent skipping a verse.
  const phase = e.hp>16?1:e.hp>8?2:3;
  if(e.verse!==phase) {
    rewindWind(s.room,story,"hall");
    story.apply({left:phase!==2,right:phase!==1});
    e.verse=phase;
    e.exposed=false;
    e.breath=60;
    e.volley=0;
    e.armor=0;
    e.lessonFloor=(3-phase)*8;
    e.mode="idle";
    if(phase>1) s.events.push({type:"guildSound",sound:"clunk"});
  }
  const p=s.player;
  e.awake=insideRect(p,e.zone) && !p.defeated;
  if(!e.awake) return;
  e.facing=cardinal(p.x-e.x,p.y-e.y);
  if(e.exposed && --e.openTicks<=0) {
    // Five and a half seconds per opening. Damage sticks if Jim misses
    // the threshold; a second piping of the same verse is always possible.
    e.exposed=false;
    e.armor=0;
    e.mode="idle";
    e.breath=45;
    rewindWind(s.room,story,"hall");
    announce(s,"She’s caught her breath. Ring again!");
  }
  if(!e.exposed) {
    const {live}=traceWind(net,story.snapshot());
    if((phase===2 || live.has("c")) && (phase===1 || live.has("f"))) {
      e.exposed=true;
      e.openTicks=330;
      e.armor=1;
      e.mode="stun";
      s.hazards=s.hazards.filter(h=>h.source?.guardian!==e.id);
      s.events.push({type:"guildSound",sound:"chain"});
    }
    if(!e.exposed && --e.breath<=0) {
      const across=(e.volley++%2===0);
      const offsets=phase===1?[0]:phase===2?[0,-2.3,2.3]:[0,-2.3,2.3,-4.6,4.6];
      for(const d of offsets) puff(s,e,p.x+(across?d:0),p.y+(across?0:d),1.25,56,40,d?null:"blast");
      if(phase===3) puff(s,e,p.x,p.y,1.65,108,38,"toot");
      e.breath=phase===1?148:phase===2?129:120;
    }
  }
}

export function tickGuild(state,story) {
  const boss=state.enemies.find(e=>e.guildRole==="ma");
  for(const h of state.hazards)
    if(h.source?.sound && h.t===h.delay && state.enemies.some(e=>e.id===h.source.guardian && e.hp>0))
      state.events.push({type:"guildSound",sound:h.source.sound});
  for(const t of state.targets) if(t.rotor && t.hitTick===state.tick-1) {
    const net=state.room.guild.networks.find(n=>n.id===t.rotor);
    story.apply(turnWind(net,story.snapshot(),net.parts.find(p=>p.turn===t.id).key));
    state.events.push({type:"guildSound",sound:"clunk"});
  }
  if(!story.get("gf_clean") && state.room.guild.scullery.every(id=>
    state.enemies.some(e=>e.id===id && e.hp<=0))) {
    story.apply({gf_clean:true});
    announce(state,"Pans down. North to the Lungs!");
  }
  if(boss?.hp>0) conduct(state,boss,state.room.guild.networks.find(n=>n.id==="hall"),story);
  // Re-evaluate even a pre-aligned organ when a distant wing supplies air.
  if(state.windVersion===story.version) return;
  for(const net of state.room.guild.networks) {
    if(net.id==="hall") continue;
    const result=traceWind(net,story.snapshot());
    if(result.secret && !story.get("gf_gallery")) {
      story.apply({gf_gallery:true});
      announce(state,"One private box. The east grille lifts.");
    }
    if(result.solved && !story.get(net.flag)) {
      story.apply({[net.flag]:true});
      announce(state,net.message);
    }
  }
  state.windVersion=story.version;
}
