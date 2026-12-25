import { freightFloor } from "./freightFloor.js";

// Each bout has its own permanent roster. Moving the posts or reordering
// the fights must never change the identity of a victory in an old save.
const roster = {
  shield: { hp:8, xp:20 },
  witch: { hp:5, xp:15 },
  golem: { hp:14, xp:30 }
};
const bouts = [
  ["rim","The Brass Rim",["shield"],"Malt Shieldman · Foam opens his guard. Or circle the bash."],
  ["run","Runaway Reserve",["golem"],"Barrel Golem · Sidestep the stripe. Strike the cracked hoops."],
  ["still","Bitter Medicine",["witch"],"Brew Witch · Leave the red ring before it boils."],
  ["round","Buying a Round",["shield","witch"],"Hit the witch to break the green link. One brew per witch."],
  ["last","Last Orders",["golem","shield","witch"],"Last orders · Dodge the rush and break the brew."]
];
const chambers=[], passages=[];
let previous="door";
for(const [i,[id,name]] of bouts.entries()){
  const y=94-18*i;
  chambers.push([id,name,3,y-10,20,y+2]);
  passages.push([previous,id,[10,y+2,13,y+8]]);
  previous=id;
}
chambers.push(["door","Taproom",6,102,17,108],["purse","Winnings",6,2,17,8]);
passages.push(["last","purse",[10,8,13,12]]);
const {r,plan,group,gate,device,finish}=freightFloor(1,"Malt Trials",23,110,11.5,105,chambers,passages);
r.id="malt_floor";
r.dungeon={id:r.id,style:"cellar",completion:"malt_done"};
Object.assign(plan,{title:r.name,solidCover:true,compactLabels:true,survey:"malt_map",finishes:{rim:1,run:3,still:0,round:1,last:3}});
const rewards={};
r.bouts=[];
for(const [i,[id,name,roles,hint]] of bouts.entries()){
  const y=94-18*i, flag="won_"+id;
  const names=roles.map((role,j)=>{
    const name=id+"_"+role;
    rewards[name]=roster[role].xp;
    const x=roles.length===1 ? 11.5 : roles.length===2 ? [10,14][j] : [11.5,7,16][j];
    group(id,["grunt",x,y-(role==="witch"?6:4),{
      id:name,trialRole:role,hp:roster[role].hp,noDrops:true,
      targetZones:[plan.chambers[i].rect]
    }]);
    return name;
  });
  r.bouts.push({flag,name,hint,retry:{x:11.5,y:y+4}});
  r.triggers.push({id:flag,whenDefeated:names,set:{[flag]:true}});
  gate(flag,11.5,y-11,3,1,flag);
  r.gates.at(-1).skin="grille";
  device("water_"+id,6,y-8,"rest","catch your breath",{flag:null,control:"rest",when:{[flag]:true},lockedMessage:"Finish this round first."});
  if(i===0 || i===2) device("purse_"+id,17,y-8,"chest","collect side bet",{
    coins:5,bundle:["pub_pretzel","fresh_foam_refill"],when:{[flag]:true},lockedMessage:"Win the bout first."});
}
device("malt_done",11.5,4,"chest","claim the purse",{coins:35,bundle:["cellar_apron","stout_charge_flask"]});
r.progression={rewards,levels:[
  {xp:0,   hearts:0, attack:0},
  {xp:20,  hearts:1, attack:0},
  {xp:50,  hearts:1, attack:.25},
  {xp:65,  hearts:2, attack:.25},
  {xp:100, hearts:2, attack:.5}
]};
export const maltRooms={malt_floor:finish()};
