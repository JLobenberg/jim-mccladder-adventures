import {dealRooms,fitRoom,roomPool} from "./smashRooms.js";
import {greetRegular} from "../smashTalk.js";
import {installSmashJob} from "./smashJobs.js";
import {addSidePuzzle,addCanteen} from "./smashExtras.js";
import { dungeonSmash } from "./dungeonSmash.js";
import { freightFloor } from "./freightFloor.js";

// The first landing always has a host. The other five patrons are found
// throughout the run. Their jokes rotate via the normal dialogue visit count.
const regulars=[
  ["crumbs","Sir Crumbs of Cobh",[
    "I guarded a whole loaf of soda bread on the ferry to Cobh. Got it home safe. Every crumb of it. In me.",
    "I used to carry important messages. Then one day I read one. It just said ‘send pigeon back.’",
    "My shield is also a little plate. I’ve won two wars and a bake sale."]],
  ["pickle","Dill O’Brine",[
    "I can turn a man into a pickle. The other half of the spell is in my other trousers.",
    "Kissed the Blarney Stone in June. It’s still asking for a glass of water.",
    "This is a shillelagh, pal. Stir your tea with the other end."]],
  ["cap","Síofra Button",[
    "I put up a fairy ring in the Burren. Two days later there’s a lad charging for parking.",
    "If a mushroom offers you directions, ask a second mushroom. We all share one brain and it’s on holiday.",
    "I’m six feet tall underground. You’re talking to the tip of my hat."]],
  ["clank","Clank Ó Ceoil",[
    "They gave me a bodhrán at a session in Doolin. I’m still trying to find the off switch.",
    "I swallowed a whistle. I’d ask for help, but every time I do a train comes.",
    "I’ve got a heart of gold. If you see a man with a spanner, I’ve got a heart of turnip."]],
  ["moth","Bríd the Moth",[
    "Played the harp in a Galway pub till dawn. Standing ovation from every moth in the lampshade.",
    "Is that an Aran jumper? Ah, lovely. I’ll have a sleeve and a pot of tea.",
    "You’ve got something on your shoulder. Sorry, that’s my husband."]],
  ["goat","Paddy Puck",[
    "You owe three coins in stair tax. Going back up? That’s a refund. I ate the form.",
    "Three days I was king at the Puck Fair. On the fourth they gave me a clipboard and a desk in Kerry.",
    "I keep two sets of books. One for the King of Puck Fair and one for when I get peckish."]]
];

function patron(room,[sprite,name,jokes],x,y,roll,host=false) {
  const id="patron_"+sprite, start=roll(jokes.length);
  room.npcs.push({id,name,x,y,character:id,facing:"south",dialogue:id});
  const met={[id]:true};
  const cycle=jokes.map((_,i)=>[jokes[(i+start)%jokes.length]]);
  room.conversations[id]={variants:[
    ...(host?[{when:{smash_round:false},lines:[cycle[0][0],{
      text:"First round’s free. Pick one for the whole run.",
      choices:[
        {text:"Armagh cider · 25% faster",set:{smash_round:true,smash_speed:true,...met}},
        {text:"Cork stout · +2 guard",set:{smash_round:true,smash_guard:true,...met}}
      ]
    }]}]:[]),
    {cycle,set:met}
  ]};
}

export function smashScenery(room) {
  return Object.fromEntries(room.npcs.map(({character})=>[character,
    {url:"./assets/sprites/smash/"+character.slice(7)+".png",size:[32,36]}]));
}

function random(seed) {
  let n=seed>>>0;
  return limit=>{
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    return Math.floor(n*limit/4294967296);
  };
}
function shuffle(values,roll) {
  const result=[...values];
  for(let i=result.length-1;i>0;i--){
    const j=roll(i+1);
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

// Carve a spanning tree between the eleven public rooms, then add two
// shortcuts. The boss has just one approach, directly north of the gate.
function layout(roll) {
  const pos=Array.from({length:12},(_,i)=>[13+i%4*25,14+Math.floor(i/4)*27]);
  const edges=[];
  for(let i=0;i<12;i++) {
    if(i%4!==3 && i!==1 && i!==2) edges.push([i,i+1]);
    if(i<8 && i!==2) edges.push([i,i+4]);
  }
  const groups=pos.map((_,i)=>i), tree=[],spare=[];
  for(const edge of shuffle(edges,roll)){
    const [a,b]=edge, from=groups[a],to=groups[b];
    if(from===to) {spare.push(edge);continue;}
    tree.push(edge);
    groups.forEach((v,i)=>{if(v===from)groups[i]=to;});
  }
  return {pos,edges:[...tree,...spare.slice(0,2),[2,6]]};
}

function lowerFloor(seed,depth,guests,deal={}) {
  const iron=depth===2, prefix=iron?"rail_":"cap_", theme=iron?"foundry":"grove";
  const roll=random(seed^Math.imul(depth,0x9e3779b9));
  const {pos,edges}=layout(roll);
  const roles=shuffle(iron?
    ["Brake A","Brake B","Dispatch","Tramway","Depot","Railyard","Canteen","Siding","Stores"]:
    ["Amber","Violet","Jade","Cistern","Bog","Nursery","Canteen","Fairy Ring","Stores"],roll);
  const labels=pos.map((_,i)=>({2:iron?"Foreman":"Spore King",6:"Gate",9:"Landing"})[i]||roles.pop());
  const name=i=>prefix+i;
  const chambers=pos.map(([x,y],i)=>{
    const w=i===2?11:9+roll(2),h=i===2?10:9+roll(2);
    return labels[i]==="Stores" ? [name(i),labels[i],x-11,y-11,x+11,y+11] :
      [name(i),labels[i],x-w,y-h,x+w,y+h];
  });
  const paths=edges.map(([a,b])=>{
    const [x,y]=pos[a],[u,v]=pos[b], width=a===2?3:2+roll(2);
    return [name(a),name(b),x===u?[x-width,y,x+width,v]:[x,y-width,u,y+width]];
  });
  const title=iron?"II · Rattletrack":"III · Glowcap";
  const kit=freightFloor(depth,title,102,82,38,68,chambers,paths);
  const {r,plan,device,fixture,finish,stairs,posts,group,gate,breakable,vent}=kit;
  const open=prefix+"open",won=prefix+"won",off=prefix+"off",done=prefix+"done";
  r.id=iron?"smash_rail":"smash_cap";
  r.dungeon={id:"smash",style:"cellar",completion:done};
  plan.title=iron?"Rattletrack Foundry":"Glowcap Grotto";
  plan.smashTheme=theme;
  plan.compactLabels=true;
  plan.survey=prefix+"survey";
  plan.finishes={};
  const cutouts=[];
  const boss=labels[2];
  stairs("Up",38,74,iron?{room:"smash",x:49,y:10}:{room:"smash_rail",x:70,y:12});
  if(iron) stairs("Down",70,8,{room:"smash_cap",x:38,y:68},{[done]:true},"Open the Foreman’s chest first.");
  device(plan.survey,34,65,"desk","read the floor survey",{message:"Floor map added to the Journal."});
  patron(r,guests[0],42,66,roll);
  const goals=iron?["Brake A","Brake B"]:["Amber","Violet","Jade"];
  plan.goals=goals.map((label,i)=>({label,flag:prefix+"key"+i}));
  const required=Object.fromEntries(goals.map((_,i)=>[prefix+"key"+i,true]));
  const tip=iron?"Release both brakes for the Cork stout train. Dispatch stops traps. Straighten the Siding for pay.":"Gather Amber, Violet and Jade caps for the Spore King. The Cistern drains the bog. Follow the Fairy Ring rhyme for a gift.";
  r.hint=tip+" Read the landing desk for a map.";
  r.hints=[[won,"Open the chest at the north wall of the "+boss+" room."],
    [open,"The Gate is open. Head north from the Gate and defeat the "+boss+"."]];
  r.completeHint=iron?"Take the stairs beside the Foreman’s chest to Glowcap Grotto.":"Three floors cleared! Explore or roll a new dungeon from Pause.";
  r.rules.push({flag:open,when:required,message:"Gate open · Head north from the Gate room"});
  gate("oath",63,28,6,1,open);
  const order=shuffle([0,1,2,3],roll);
  const pick=items=>items[roll(items.length)];
  for(const [i,[x,y]] of pos.entries()) {
    const zone=name(i),role=labels[i],key=goals.indexOf(role);
    plan.finishes[zone]=iron?pick([0,1,3]):pick([2,3]);
    if(i===9 || i===2) continue;
    if(role==="Depot" || role==="Nursery"){
      if(deal[role]){
        group(zone,["swarmer",x-3,y+5],["swarmer",x+3,y+5]);
        fitRoom(kit,zone,x,y,deal[role]);
        // Four clipped corners leave approach lanes at every socket.
        const [l,t,right,b]=plan.chambers[i].rect;
        for(const [a,u] of [[l,x-6],[x+6,right]])for(const [v,z] of [[t,y-6],[y+6,b]])
          cutouts.push([a,v,u,z]);
        continue;
      }
      // Carve a four-way gallery. Only generated passages lead out.
      const [l,t,r,b]=plan.chambers[i].rect;
      for(const [u,v] of [[l,x-3],[x+3,r]])for(const [a,bottom] of [[t,y-3],[y+3,b]])
        cutouts.push([u,a,v,bottom]);
      group(zone,["swarmer",x,y-5],["swarmer",x+4,y]);
      continue;
    }
    if(role==="Canteen"){
      patron(r,guests[1],x-4,y,roll);
      addCanteen(device,x,y,prefix);
      device(prefix+"well",x+4,y,"rest","take a breather",{control:"rest"});
      device(prefix+"lunch",x,y-5,"chest","open the lunchbox",{bundle:["pub_pretzel","fresh_foam_refill"]});
      continue;
    }
    if(role==="Siding" || role==="Fairy Ring"){
      addSidePuzzle(plan,device,fixture,x,y,prefix,order);
      continue;
    }
    if(key>=0)device(prefix+"key"+key,x,y-5,iron?"lever":"glowcap",(iron?"pull ":"take ")+role,
      {label:role,message:role+(iron?" released.":" cap gathered.")});
    if(role==="Dispatch" || role==="Cistern")
      device(off,x,y-5,"crank",iron?"stop carts and steam":"drain the poison",{message:iron?"Carts stopped and boilers cold.":"Poison drained, even in the throne room."});
    if(role==="Stores"){
      const flag=prefix+"clear";
      group(zone,[iron?"brewhand":"shambler",x+4,y+4],["lobber",x-4,y+3],[iron?"grunt":"swarmer",x,y-3]);
      plan.arena={zone,flag};
      device(prefix+"stash",x,y-5,"pot","claim the prize pot",{when:{[flag]:true},
        lockedMessage:"Clear the five guards to unlock the prize pot.",coins:8,bundle:["pub_pretzel","fresh_foam_refill"]});
    }
    if(role==="Railyard" || role==="Bog"){
      for(let j=-2;j<=2;j++){
        const spike={kind:"spike",x:x+j*2,y:y-4,r:1,period:145,delay:54,life:35,damage:1,offset:iron?(j+2)*18:Math.abs(j)*36,off};
        r.emitters.push(spike);
        fixture("spike",spike.x,spike.y,off);
      }
    }
    if(i!==6 && role!=="Stores") {
      if(iron){
        const cart={x:x-6,end:x+6,y:y+2,period:175+roll(40),offset:roll(140),off};
        if(!deal[role])plan.carts.push(cart);
      }else if(!deal[role]) for(const dx of [-4,4])r.emitters.push({kind:"pool",x:x+dx,y:y+2,r:1.5,damage:1,off});
    }
    const cover=pick(["pillar","vat","barrel"]);
    if(!deal[role])posts(cover,[x-6,y-5],[x+6,y+5]);
    breakable(zone+"_crate",x-5,y+5,"barrel",pick(["pub_pretzel","fresh_foam_refill","hops"]));
    group(zone,[pick(["shambler","grunt","brewhand"]),x-3,y-2],[pick(["swarmer","grunt","lobber"]),x+3,y-2]);
    if(key>=0 || i===6)group(zone,[pick(["lobber","swarmer"]),x+2,y+5]);
    if(deal[role])fitRoom(kit,zone,x,y,deal[role]);
  }
  const arenaRect=plan.chambers.find(c=>c.id===plan.arena.zone).rect;
  plan.arena.guards=r.enemies.filter(e=>e.zone===arenaRect).map(e=>e.id);
  const bossId=prefix+"boss";
  group(name(2),[iron?"brewhand":"guardian",63,14,{id:bossId,boss:iron?"foreman":"warden",hp:iron?18:26,sight:16,requires:open}]);
  if(iron){
    // Dispatch shuts down both moving carts and fixed pressure outlets.
    for(const label of ["Tramway","Railyard"]){
      const [x,y]=pos[labels.indexOf(label)];
      vent(x,y-2,off);
      vent(x+4,y+5,off,85);
    }
    for(const x of [57,69])vent(x,14,off,x*7,{guardian:bossId});
  }
  if(iron)plan.carts.push({x:56,end:70,y:18,period:205,offset:40,off});
  else for(const x of [57,69])for(const y of [12,19])r.emitters.push({kind:"pool",x,y,r:1.6,damage:1,off});
  r.bossReward={id:bossId,flag:won,name:boss,message:boss+" down · Claim the north chest!"};
  device(done,63,7,"chest",iron?"claim the Foreman’s pay":"take the bottomless pint",
    {when:{[won]:true},lockedMessage:"Defeat the "+boss+" first.",message:iron?"Downstairs to the east!":"It’s bottomless. Somebody stole the bottom."});
  return finish(...cutouts);
}

export function smashRegistry(seed,fighter,save) {
  // Old runs have no deck marker. Rebuild their exact geometry and hazards.
  const draw=random(Math.imul(seed,0x9e3779b9)^0x72f59c13);
  const deal=save && !save.story?.flags?.smash_rooms ? [] : dealRooms(shuffle(roomPool,draw),draw);
  const roll=random(seed^0xcebaddad);
  const guests=shuffle(regulars,roll);
  const first=dungeonSmash(seed,fighter?.name,deal[0]);
  first.interactables.find(i=>i.id==="smash_done").device.message="Tab settled! Take the stairs on the right to the Foundry.";
  first.name="I · Twin Cellars";
  // The Smash kit already owns every mug. Exchange redundant parts for provisions.
  for(const {device} of first.interactables)
    if(device.bundle)device.bundle=device.bundle.map(id=>id==="iron_band"?"pub_pretzel":id);
  first.completeHint="Take the stairs to the right of the Warden’s chest for Rattletrack Foundry.";
  first.plan.fixtures.push({kind:"stairs",x:49,y:7,label:"Down"});
  first.exits.push({id:"Down",x:49,y:7,w:3,h:2,to:{room:"smash_rail",x:38,y:68},when:{smash_done:true},lockedMessage:"Claim the Warden’s chest first."});
  patron(first,guests[0],42,65,roll,true);
  const stores=first.plan.chambers.filter(c=>c.label==="Stores")[roll(2)];
  patron(first,guests[1],(stores.rect[0]+stores.rect[2])/2+5,(stores.rect[1]+stores.rect[3])/2-4,roll);
  const floors=[first,lowerFloor(seed,2,guests.slice(2,4),deal[1]),lowerFloor(seed,3,guests.slice(4),deal[2])];
  installSmashJob(floors);
  let code=0;
  for(const r of floors){
    const {plan}=r;
    plan.discoveryOnly=true;
    r.hint=r.hint.replace("Read the landing desk for a map.","Explore to chart the floor.");
    delete plan.checkpoint;
    for(const c of plan.chambers){
      c.code=++code;
      c.type=c.challenge?"Puzzle":["Depot","Nursery"].includes(c.label)?"Gallery":
        ["Boiler","Tramway","Railyard","Bog"].includes(c.label)?"Traps":
        ["Siding","Fairy Ring","Reserve","Dispatch","Cistern"].includes(c.label)?"Puzzle":
        ["Landing","Canteen"].includes(c.label)?"Rest":"Battle";
    }
    for(const d of r.interactables)if(d.id===plan.survey || d.id==="uw_survey"){
      d.prompt="read the survey notes";
      d.device.message=r===first && deal.length?"Five bonus chests across three floors. Look for a ? ledger. Check the cracked wall for your apron.":r===first?"Map as you go. Find your apron past the cracked wall. Read your tab.":"Gold marks loot. Clear Stores for 8 coins. Spend them on a fitting in the Canteen.";
    }
    for(const rule of r.rules)if(rule.flag==="uw_twin")rule.message="Twin Gate open · Head north from the central hall";
  }
  if(fighter) for(const r of floors){
    r.fighter=fighter;
    for(const npc of r.npcs) greetRegular(r,npc,fighter,r===first && npc===first.npcs[0]);
  }
  return Object.fromEntries(floors.map(r=>[r.id,r]));
}

export function smashResults(registry,story,player,seed) {
  const rooms=Object.values(registry).flatMap(r=>r.plan.chambers);
  const visited=rooms.filter(c=>story.get(c.visit)).length;
  const patrons=regulars.filter(([sprite])=>story.get("patron_"+sprite)).length;
  const detours=["rail_song","cap_song"].filter(k=>story.get(k)).length;
  const caches=rooms.filter(c=>c.challenge);
  const bonus=caches.length?"    ·    Caches "+caches.filter(c=>story.get(c.challenge.id+"loot")).length+"/"+caches.length:"";
  return [registry.smash_cap.plan.job.message,"Rooms   "+visited+" / "+rooms.length+"    ·    Regulars   "+patrons+" / 6",
    "Detours solved   "+detours+" / 2    ·    Hearts   "+player.hp+" / "+player.maxHp,
    "Dungeon   "+seed+bonus];
}
