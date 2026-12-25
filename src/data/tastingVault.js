import { floorWalls } from "./world/freightFloor.js";
import { insideRect } from "../sim/freight.js";

const gallery=[65,71,78,78];
const approach=[78,74,82,77];
const guardId="tc3_bitter_steward";

// Build on the private copy only after acceptance. Leave all authored
// masonry (including the survey desk and the entrance baffles) intact.
export function openVault(r) {
  const {plan}=r;
  function carve([l,t,right,b]){
    for(let y=t;y<b;y++){
      const row=plan.rows[y];
      plan.rows[y]=row.slice(0,l)+".".repeat(right-l)+row.slice(right);
    }
  }
  function chamber(id,label,rect){
    carve(rect);
    plan.chambers.push({id,label,rect,secret:true,visit:"tc3_bitter_seen_"+id});
  }
  function passage(a,b,...parts){
    parts.forEach(carve);
    plan.passages.push({a,b,parts,visit:"tc3_bitter_path_"+a});
  }
  chamber("gauge","Gauge",[83,71,92,78]);
  chamber("tasting","Vault",gallery);
  passage("office","gauge",[79,69,82,74],[82,71,83,74]);
  passage("gauge","tasting",[78,74,82,77]);
  passage("tasting","entry",[59,73,65,76]);
  r.barriers=r.barriers.filter(b=>b.kind!=="wall").concat(floorWalls(plan.rows));
  r.lights.push([81,70],[89,72],[75,72],[66,76]);
  plan.finishes.gauge=1;
  plan.finishes.tasting=3;
  r.gates.push(
    {id:"tc3_bitter_grille",x:80.5,y:74.5,w:3,h:1,art:"bars",openWhen:"tc3_bitter_calibrated"},
    {id:"tc3_bitter_bars",x:59.5,y:74.5,w:1,h:3,art:"bars",openWhen:"tc3_bitter_bolt"}
  );
  function fitting(id,kind,x,y,prompt,variants,flag){
    id="tc3_bitter_"+id;
    plan.fixtures.push({kind,x,y,deviceId:id,flag});
    r.barriers.push({kind:"fitting",x,y,w:1.25,h:.85});
    r.interactables.push({id,dialogue:id,name:"Jim",x,y:y+.5,w:1.5,d:1,prompt});
    r.conversations[id]={variants};
  }
  plan.fixtures.push({kind:"inscription",x:80.5,y:67,label:"TASTING ↓"});
  fitting("docket","note",84.5,72.5,"read the tasting docket",[
    {lines:["Master’s docket. Set the cask one notch below the brass line. The line’s at four."],set:{tc3_bitter_clue:true}}
  ]);
  fitting("cask","cask",89,74,"set the tasting cask",[
    {when:{tc3_bitter_calibrated:true},lines:["Three notches. The gallery is open to the west."]},
    {when:{tc3_bitter_clue:false},lines:["Four notches and a brass line. There’s a docket by the door."]},
    {lines:[{text:"Where should I set the gauge?",choices:[
      {text:"Two notches",lines:["Too low. The glass is half empty."]},
      {text:"Three notches",set:{tc3_bitter_calibrated:true},lines:["A click. The west grille lifts.","That fellow’s planted his feet. Block or dodge just as he swings. Then hit back."]},
      {text:"Four notches",lines:["Right on the line. The gauge spits beer in my eye."]}
    ]}]}
  ],"tc3_bitter_calibrated");
  fitting("locker","chest",67,73.5,"inspect the tasting locker",[
    {when:{tc3_bitter_book:true},lines:["Nothing left but a very flat potato."]},
    {when:{tc3_bitter_calibrated:true,tc3_bitter_fight:true},lines:[
      "The Master’s Tasting Notebook. Forty pages on whether a potato belongs in beer.",
      {speaker:"Melvin",text:"He’s written something on the inside cover."},
      "“Must get those two back around the same table.”"
    ],set:{tc3_bitter_book:true}},
    {lines:["Better deal with the steward first."]}
  ],"tc3_bitter_book");
  // The lever is over three tiles beyond the closed gate. Even at full
  // interaction reach Jim must approach down the gallery from the east.
  fitting("release","crank",63,73.5,"draw the return bolt",[
    {when:{tc3_bitter_bolt:true},lines:["Straight west to the entrance."]},
    {when:{tc3_bitter_book:true},lines:["There. A short walk west to the entrance."],set:{tc3_bitter_bolt:true}},
    {lines:["The bolt’s linked to the notebook locker."]}
  ],"tc3_bitter_bolt");
  r.enemies.push({id:guardId,kind:"brewhand",duel:true,hp:6,noDrops:true,x:72,y:75,
    sight:10,zone:gallery,targetZones:[gallery,approach],requires:"tc3_bitter_calibrated"});
  r.bossReward={id:guardId,flag:"tc3_bitter_fight",message:"The steward yields. Check the locker to the west."};
}

// Use the existing duel's planted windup, sound events and counter window.
// Retreat breaks pursuit at the gallery threshold without healing the guard.
export function tendVault(state){
  const guard=state.enemies.find(e=>e.id===guardId);
  if(!guard || guard.hp<=0) return;
  guard.duelInterrupted=true;
  // A companion hit would consume Jim’s earned counter before the player
  // could press attack. Let the party resume its normal swings immediately
  // after he counters or the opportunity expires.
  if(guard.duelOpening && guard.mode==="attack")
    for(const ally of state.party || []) ally.cooldown=Math.max(ally.cooldown,2);
  // The approach is part of a running duel. A fresh engagement starts in the gallery.
  if(!insideRect(state.player,gallery) && !(guard.provoked && insideRect(state.player,approach))){
    guard.disabled=true;
    guard.provoked=false;
    if(!insideRect(guard,gallery)){
      guard.x=72;guard.y=75;guard.mode="idle";
    }
  }
}
