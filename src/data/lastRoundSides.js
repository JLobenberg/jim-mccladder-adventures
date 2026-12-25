// Installed only on The Last Round's private copies of the rooms.
import {PUB_MUSIC} from "./music.js";
import {startRegionMusic} from "../audio/music.js";

const jack=text=>({speaker:"Jim",text});
const mel=text=>({speaker:"Melvin",text});
const samples=[
  ["round_barrel","west cask inside the Dry Tap","rainwater"],
  ["round_porter","flask from the porter west of the pub","chalk"],
  ["round_cart","cart water on eastern Bridge Road","iron and cloves"]
];
const tasted=Object.fromEntries(samples.map(([flag])=>[flag,true]));

function installCask({dry_tap:pub,dry_village:town,dry_crossing:road}){
  pub.interactables.push(
    {id:"round_guild",dialogue:"round_guild",name:"Publican",prompt:"ask about the Bottomless Cask",x:12,y:7.25,w:4,d:1},
    {id:"round_barrel",dialogue:"round_barrel",name:"Jim",prompt:"inspect the water cask",x:4,y:5,w:1.6,d:1}
  );
  const directions="Try my west cask, the porter outside to the west and the cart on Bridge Road. Then see the seller east of the square.";
  pub.conversations={
    ...pub.conversations,
    round_guild:{variants:[
      {when:{round_cask_member:true},lines:["Evening, fellow member. The minutes of our last meeting are still drying."]},
      {when:{round_exposed:true},lines:[
        "He’s paying everyone back. Four Schnitzelcoins for your trouble. Welcome to the Bottomless Cask.",
        jack("Am I free to join other guilds?"),
        "Of course. Half of us are in the choir. You can tell which half."
      ],set:{round_cask_member:true,schnitzel_coin:{add:4}}},
      {when:tasted,lines:["Iron and cloves in the cart water, same as the ale. Take it up with the seller east of the square."]},
      {when:{round_tasting:true},lines:[directions]},
      {when:{co_publican:true},lines:[
        "The Guild of the Bottomless Cask needs a taster. That fellow east of the square is selling very thin ale.",
        jack("I’ve had a mouthful. Iron and cloves. Where’s the rest of it?"),
        {text:"Can you taste three local waters and prove which he’s adding?",choices:[
          {text:"I’ll try all three.",set:{round_tasting:true},lines:[directions]},
          {text:"Another time.",lines:["I’ll keep it on ice. That should improve it."]}
        ]}
      ]},
      {lines:["Come up to the middle of the bar. Let’s have a look at that seal."]}
    ]},
    round_barrel:{variants:[
      {when:{round_barrel:true},lines:["Plain rainwater. I’d recognise it anywhere."]},
      {when:{round_tasting:true},lines:["Rainwater. Tastes like the back of my neck on the walk home."],set:{round_barrel:true}},
      {lines:["Rainwater. A disappointing vintage."]}
    ]}
  };
  road.conversations.cart.variants.unshift(
    {when:{round_cart:true},lines:["Iron from the pump. Cloves from the old spice cask. Just like that ale."]},
    {when:{round_tasting:true},lines:["A sip from the water butt on the cart. Iron, and… cloves!",mel("They hauled spices in that barrel. I can still smell them. Which is quite a feat.")],set:{round_cart:true}}
  );
  const porter=town.npcs.find(n=>n.id==="porter");
  porter.dialogue="round_porter";
  town.conversations.round_porter={variants:[
    {when:{round_porter:true},lines:["Still chalky. Still free."]},
    {when:{round_tasting:true},lines:["Have a sip from my flask. Straight from the well.",jack("Chalk. I could write my name with my tongue.")],set:{round_porter:true}},
    {when:{co_supper:true},lines:["Melvin’s got a regular chair now. We keep his coat on it when he’s out."]},
    {when:{co_publican:true},lines:["The publican’s hiring tasters at the bar. Ask about the Bottomless Cask."]},
    {lines:["The Dry Tap’s just beside me. Mind the step. We’re saving up for a second one."]}
  ]};
  Object.assign(town.npcs.find(n=>n.id==="visitor"),{name:"Ale Seller",dialogue:"round_seller"});
  town.conversations.round_seller={variants:[
    {when:{round_exposed:true},lines:["Fresh water! Now with a legally accurate name!"]},
    {when:tasted,lines:[
      jack("Your ale tastes of iron and cloves. Just like the cart water on Bridge Road."),
      "That proves nothing. I rinse my mugs in it.",
      mel("You’ve left the rinse in."),
      "…I’ll give them their money back."
    ],set:{round_exposed:true}},
    {when:{round_tasting:true},lines:["Watered down? Prove it. You’d have to taste all three waters."]},
    {lines:["A pint so light you can see tomorrow through it!"]}
  ]};
}

export function installRoundSides(rooms){
  const {dry_village:town,dry_forest:woods}=rooms;
  installCask(rooms);
  town.interactables.find(i=>i.id==="laundry").name="Melvin";
  town.conversations["dry-laundry"]={variants:[
    {when:{round_mended:true},lines:["I’ve left the little bit of blue showing."]},
    {when:{round_linen:true},lines:[
      "There. A few stitches in blue. I know that little loop.",
      "Someone used to read to me while they mended.",
      "They’d stop halfway through a sentence to pull the thread through.",
      "I’d hold my breath till the story started again.",
      jack("Do you remember how it ended?"),
      "No.",
      "I remember being quite safe."
    ],set:{round_mended:true}},
    {when:{round_missing:true},lines:["Check the pillar east of the woodland shrine. Bring them back here for mending."]},
    {lines:[
      "There’s a peg here with my name on it. Where are my unmentionables?",
      jack("Any distinguishing features?"),
      "Blue stitching. Last I saw, they were flying north towards the woods."
    ],set:{round_missing:true}}
  ]};
  woods.interactables.push({id:"round_linen",dialogue:"round_linen",name:"Melvin",prompt:"inspect the blue thread",x:32,y:10,w:1.6,d:1});
  woods.conversations.round_linen={variants:[
    {when:{round_linen:true},lines:["Just a pillar again. I expect it’s relieved."]},
    {lines:["My unmentionables! Caught on the stone. There’s a tear along the blue seam.",
      jack("We’ll mend them by the washing line beside the eastern cottage.")],set:{round_linen:true,round_missing:true}}
  ]};
}

export function roundSides({get}){
  const sides=[];
  if(get("round_missing") || get("co_friends")) sides.push({
    id:"linen",title:"Lost Unmentionables",done:get("round_mended"),
    text:get("round_mended") ? "Melvin remembers a story and a blue seam." :
      get("round_linen") ? "Mend the torn seam at the washing line east of the cottage." :
      !get("round_missing") ? "Check Melvin’s peg on the washing line east of the cottage." :
      !get("co_route") ? "The missing washing blew north. Get the woods route from the mayor first." :
      "Look for blue thread on the pillar just east of the woodland shrine."
  });
  if(get("co_publican")){
    const missing=samples.filter(([flag])=>!get(flag));
    const notes=samples.filter(([flag])=>get(flag)).map(([,place,taste])=>place+" — "+taste);
    sides.push({id:"cask",title:"The Bottomless Cask",done:get("round_cask_member"),
      text:get("round_cask_member") ? "Guild member. Four Schnitzelcoins paid. Free to join other guilds." :
        get("round_exposed") ? "Refunds promised. Report to the publican at the Dry Tap." :
        !get("round_tasting") ? "Ask the publican at the bar about tasting work." :
        !missing.length ? "The cart water matches the ale. Confront the seller east of the village square." :
        "Still to sample — "+missing.map(([,place])=>place).join(", ")+". "+notes.join(". ")
    });
  }
  return sides;
}

// The memory is an ordinary cancellable conversation. Use the existing
// player so mute, hidden tabs, fades and track gains all keep working.
export function roundDialogue(dialogue,story,room,music){
  if(room.id!=="dry_village") return dialogue;
  let remembering=false;
  function restore(){
    if(remembering) startRegionMusic(music,room);
    remembering=false;
  }
  const wrapped=Object.create(dialogue);
  wrapped.open=(id,speaker)=>{
    const opened=dialogue.open(id,speaker);
    if(opened){
      restore();
      if(id==="dry-laundry" && story.get("round_linen") && !story.get("round_mended")){
        remembering=true;
        music.play(PUB_MUSIC);
      }
    }
    return opened;
  };
  for(const method of ["advance","chooseIndex","close"]) wrapped[method]=(...args)=>{
    const result=dialogue[method](...args);
    if(!dialogue.isOpen) restore();
    return result;
  };
  return wrapped;
}
