import {ATTACKS, guardCapacity} from "./attacks.js";

export function equipFighter(p,fighter){
  p.fighter=fighter;
  p.hp=p.maxHp=fighter.hearts;
  p.speed*=fighter.speed;
  p.guard=guardCapacity(p);
}

// All casts use the usual wall checks, one-hit list, resource cost and cooldown.
// Poot stays active for 0.8 seconds, including while the player moves.
const heavySwing={...ATTACKS.tankard,windup:12,recovery:22};
const cloud={...ATTACKS.splash,active:48,recovery:12};
export function tuneSmashAttack(p,tick){
  const a=p.attack, id=p.fighter.id;
  if(a.kind==="tankard"){
    if(id==="mike"){
      a.damage*=2;
      a.timing=heavySwing;
      p.cooldowns.tankard=p.fighter.swingCooldown;
    }else if(id==="farty" || id==="mark")a.damage*=.8;
    return;
  }
  if(a.kind==="spill" && p.hopOil)a.damage+=1;
  if(a.kind!=="splash")return;
  if(id==="jack"){
    a.damage*=1.5;
  }else if(id==="melvin"){
    a.shove={knockMul:1.2,stunBonus:38};
  }else if(id==="farty"){
    a.timing=cloud;
    a.damage*=2;
    a.bossShove={knockMul:.75,stunBonus:32};
    a.radius*=1.3;
    a.shove={knockMul:3.5,stunBonus:32};
  }else if(id==="mike"){
    a.radius*=.8;
    a.damage*=3;
  }else if(id==="mark"){
    // Mix the cast tick, so replaying identical inputs produces the same brew.
    const roll=(Math.imul(tick,0x9e3779b9)>>>0)%3;
    a.brew=["Firewater","Bog mist","Cure"][roll];
    if(roll===0)a.damage*=3;
    if(roll===1){a.radius*=1.45;a.shove={knockMul:2,stunBonus:54};}
  }
}

export function releaseSmashAttack(p,a,events){
  if(a.timing===cloud)a.releasedForMovement=true;
  if(p.fighter.id==="melvin")p.guard=guardCapacity(p);
  if(a.brew){
    if(a.brew==="Cure")p.hp=Math.min(p.maxHp,p.hp+1);
    events.push({type:"mechanism",message:"Mix · "+a.brew});
  }
}
