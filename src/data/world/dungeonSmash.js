import { fitRoom } from "./smashRooms.js";
import { freightFloor } from "./freightFloor.js";

export const smashCampaign = {
  id:"smash", label:"Dungeon Smash", start:"smash", sessionOnly:true, template:true,
  initial:{smash_rooms:1,mug_tier:3,uw_b:true,lesson_heal:-1,drink_stout:true,drink_ipa:true},
  kit:{pub_pretzel:3,water:3,hops:3}
};

// Keep the layout reproducible across reloads without storing a second copy of the floor.
export function dungeonSmash(seed, hero="Jim",deal={}) {
  let n=seed>>>0;
  function roll(limit) {
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    return Math.floor(n/4294967296*limit);
  }
  const pick=items=>items[roll(items.length)];
  const rooms=[], paths=[], centers={};
  function chamber(id,label,x,y,w,h) {
    rooms.push([id,label,x-w,y-h,x+w,y+h]);
    centers[id]=[x,y];
  }
  function connect(a,b) {
    const [x,y]=centers[a], [u,v]=centers[b];
    const width=2+roll(2);
    // Offset crossings inside the gap between wing rooms. Both ends overlap
    // the narrowest chamber, with a full four-tile turn at the midpoint.
    if(x===u && x!==42 && width===2) {
      const bend=(y+v)/2, offset=(n&256)?3:-3;
      paths.push([a,b,[x+offset-2,bend-2,x+offset+2,y],
        [x-5,bend-2,x+5,bend+2],[x-offset-2,v,x-offset+2,bend+2]]);
      return;
    }
    paths.push([a,b,x===u ? [x-width,Math.min(y,v),x+width,Math.max(y,v)] :
      [Math.min(x,u),y-width,Math.max(x,u),y+width]]);
  }
  chamber("entry","Landing",42,66,10,8);
  chamber("hall","Twin Gate",42,40,10,9);
  chamber("vault","Warden",42,14,12,10);
  connect("entry","hall");
  paths.push(["hall","vault",[39,22,45,33]]);

  // Each wing has a route to its emblem, a steam cutoff and an optional cache.
  // One or both horizontal passages connect the wing to the central aisle.
  const wings=[];
  for(const [side,x,symbol] of [["west",14,"hook"],["east",70,"wheel"]]) {
    const roles=["Stores","Boiler",symbol==="hook"?"Hook":"Wheel"];
    if(roll(2)) [roles[0],roles[1]]=[roles[1],roles[0]];
    if(roll(2)) [roles[1],roles[2]]=[roles[2],roles[1]];
    const ids=roles.map((role,i)=>{
      const id=side+i;
      chamber(id,role,x,66-i*26,8+roll(4),8+roll(3));
      return id;
    });
    connect(ids[1],ids[2]);
    const route=roll(4);
    if(route!==0) connect("entry",ids[0]);
    if(route!==1) connect("hall",ids[1]);
    if(route!==2) connect(ids[0],ids[1]);
    wings.push({side,x,symbol,ids,roles});
  }
  const entrance=["west0","entry","east0"][seed%3];
  const [sx]=centers[entrance];
  chamber("secret_tab","Reserve",sx,88,9,6);
  paths.push([entrance,"secret_tab",[sx-1,73,sx+2,84]]);
  const kit=freightFloor(1,"Dungeon Smash",84,98,42,69,rooms,paths);
  const {r,plan,finish,device,gate,group,posts,vent,breakable,fixture}=kit;
  r.id="smash";
  r.dungeon={id:"smash",style:"cellar",completion:"smash_done"};
  plan.title="Dungeon Smash · "+seed;
  plan.compactLabels=true;
  plan.finishes={vault:3,hall:1};
  plan.checkpoint={flag:"uw_twin",x:42,y:34};
  r.hint="Find the Hook in the west wing and the Wheel in the east. Read the landing desk for a map.";
  r.hints=[["smash_win","Open the Warden’s chest at the north wall."],
    ["uw_twin","Through the Twin Gate in the central hall, defeat the Warden. Boiler levers silence the steam."],
    ["uw_hook","Find the Wheel in the east wing. Check the floor map for passages."],
    ["uw_wheel","Find the Hook in the west wing. Check the floor map for passages."]];
  r.completeHint="The tab is settled. Explore the cellars or choose New Dungeon from Pause.";
  device("uw_survey",38,65,"desk","read the cellar survey",{message:"Floor map added to the Journal. Find the Hook west and the Wheel east."});
  const location={west0:"southwest room",entry:"landing",east0:"southeast room"}[entrance];
  device("tab",46,65,"note","read " + hero + "’s bar tab",{message:
    hero+", you owe me eleven pints. I hid your apron past the cracked south wall of the "+location+". — Nell"});
  gate("seam",sx+.5,78,3,1,"smash_crack","crack");
  r.targets.push({id:"seam",x:sx+.5,y:78,hp:1,radius:.85,breakFlag:"smash_crack",breakMessage:"A hidden cellar!"});
  r.interactables.push({id:"seam",x:sx+.5,y:78.5,w:3,d:1,hideWhen:"smash_crack",
    prompt:"pry the loose stones",device:{flag:"smash_crack",message:"Nell’s private reserve. Mind the cask."}});
  const dir=seed%2?1:-1;
  r.blocks=[{id:"smash_cask",x:sx-dir*2,y:88,dx:dir,dy:0,steps:4}];
  r.plates=[{x:sx+dir*2,y:88,requires:"block",flag:"smash_plate"}];
  device("smash_apron",sx+5*dir,85,"chest","recover " + hero + "’s apron",{item:"cellar_apron",
    when:{smash_plate:true},lockedMessage:"Push the cask along its rail onto the plate.",
    message:hero + "’s apron · Maximum guard +1. Still smells of stout."});
  gate("twin",42,27,6,1,"uw_twin");
  r.rules.push({flag:"uw_twin",when:{uw_hook:true,uw_wheel:true},message:"Twin Gate open · Checkpoint at the north end of the central hall"});
  group("hall",["grunt",39,40],["brewhand",45,39],[pick(["swarmer","lobber","shambler"]),42,36]);
  posts("pillar",[36,35],[48,35],[36,45],[48,45]);
  for(const {side,x,symbol,ids,roles} of wings) {
    const off=side+"_off";
    const dx=x<42?-1:1;
    fixture(symbol,42+dx*5,33,"uw_"+symbol);
    for(const [i,id] of ids.entries()) {
      const [,y]=centers[id], role=roles[i];
      plan.finishes[id]=roll(4);
      const cover=pick(["pillar","vat","barrel"]);
      if(!deal[role])posts(cover,[x-5,y-4],[x+5,y+4]);
      breakable(id+"_keg",x-4,y+3,"barrel",pick(["pub_pretzel","fresh_foam_refill","hops"]));
      group(id,[pick(["grunt","shambler","swarmer"]),x-3,y],
        [pick(["grunt","brewhand","swarmer"]),x+3,y-1]);
      if(role==="Stores") {
        device(side+"_stash",x,y-5,"chest","raid the stores",{bundle:["pub_pretzel","fresh_foam_refill",pick(["iron_band","hops","water"])]});
      } else if(role==="Boiler") {
        vent(x,y,off);
        vent(x+4,y+1,off,85);
        device(off,x,y-5,"lever","shut down the "+side+" boiler",{message:"The "+side+" steam jets fall silent, even in the vault."});
      } else {
        group(id,[pick(["lobber","shambler"]),x+4,y-5]);
        if(deal[role])fitRoom(kit,id,x,y,deal[role]);
        device("uw_"+symbol,x,y-5,symbol,"release the "+role,{message:role+" released · A counterweight drops in the central hall."});
      }
    }
    for(const y of [10,15,20]) vent(42+dx*6,y,off,roll(170),{guardian:"smash_warden",half:y!==15});
  }
  group("vault",["guardian",42,13,{id:"smash_warden",boss:"warden",hp:20,sight:16,requires:"uw_twin"}]);
  r.bossReward={id:"smash_warden",flag:"smash_win",message:"Warden down · Claim the chest against the north wall."};
  device("smash_done",42,6,"chest","settle " + hero + "’s tab",{when:{smash_win:true},lockedMessage:"The Warden still holds the key.",message:"Paid in full. Keep the change!"});
  return finish();
}
