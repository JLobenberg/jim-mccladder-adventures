// Shared by the Test 3 campaign and its private Test 4 derivative.
import { tuneTest3Rooms } from "./test3Health.js";
export { upgradeTest3Health } from "./test3Health.js";
import * as round from "./lastRound.js";
import { openVault, tendVault } from "./tastingVault.js";
export { roundDialogue } from "./lastRound.js";
export { tendVault };

export const practiceStart={
  mug_tier:2,uw_b:true,lesson_heal:-2,co_pint:true,co_wake:true,wild_crossed:true,wild_reveal:true,
  co_chicken:true,co_first:true,co_gravy:true,co_leaf:true,co_affliction:true,co_seal:true,
  co_walk:true,co_assist:true,co_tap:true,co_publican:true,co_pies:true,co_friends:true,
  co_fields_clear:true,co_recipe:true,co_route:true,forest_camp:true,round_hops:true,round_water:true
};
const mike="Mike McGurk",mark="Mark McFlurp",jack="Jim",pants="Mr. Farty Pants";
const rivals=[["mike-mcgurk",mike,17.6],["mark-mcflurp",mark,20.4]];
const line=(speaker,text)=>({speaker,text});
const decisions=[
  ["Mike’s right.",line(mike,"Thank you. Mark, would you do the mash? Nobody gets it quite like you."),line(mark,"He’s let me near the mash again. I’ve brought a potato.")],
  ["Mark’s right.",line(mark,"Five! Mike, you’ll measure it, won’t you? I never could."),line(mike,"We weighed his potato together. The scales have requested a transfer.")],
  ["Brew it together.",line(mike,"The old man used to sit right there. Said he liked the light."),line(mark,"His chair still gets the best light. Come and try what we made.")]
];
export function tastingChoices(directions){
  const why={text:"Why does it matter?",again:true,lines:[
    line(mark,"We used to brew here on Thursdays. All three of us."),
    line(mike,"We haven’t brewed together since he died.")
  ]};
  return [{text:"I’ll get it.",set:{tc3_bitter_accepted:true},lines:directions},
    why,{text:"Another time.",lines:[line(mark,"Right. Best order a seventh opinion.")]}];
}

export function tastingVerdict(){
  return {when:{tc3_bitter_book:true,tc3_bitter_paid:false},lines:[
    line(jack,"Forty pages, lads. And one line on the cover worth the lot."),
    line(mark,"“Must get those two back around the same table.”"),
    line(mike,"Well, Jim?"),{speaker:jack,text:"My verdict?",choices:decisions.map(([text,reply],i)=>({
      text,set:{tc3_bitter_verdict:i+1,tc3_bitter_paid:true,schnitzel_coin:{add:7}},
      lines:[reply,line(mark,"Thursday, then?"),line(mike,"Thursday. Seven Schnitzelcoins for you, Jim."),
        line(jack,"And the recipe?"),line(mike,"We’ve compromised."),line(mark,"Half a potato.")]
    }))}
  ]};
}

function table(){
  const offer={speaker:jack,text:"Shall I fetch the book?",choices:tastingChoices([
    line(mike,"Take the freight road east in the Rotten Woods. The Survey Office is northeast of the lift entrance."),
    line(mark,"South wall of the office. Follow the tasting sign. Mind the steward.")
  ])};
  return {variants:[
    ...decisions.map(([, ,bark],i)=>({when:{tc3_bitter_verdict:i+1},lines:[bark,
      line(mike,"Our first batch together in years."),line(jack,"How much potato?"),line(mark,"Half a potato.")]})),
    tastingVerdict(),
    {when:{tc3_bitter_accepted:true},lines:[line(mike,"The tasting locker’s beyond the south wall of the Survey Office. First floor of the Underworks.")]},
    {when:{tc3_bitter_met:true},lines:[line(mark,"Still willing to settle this?"),offer]},
    {lines:[
      line(mike,"Four ingredients, Mark. Water, malt, hops and yeast."),line(mark,"Five."),
      line(mike,"A potato is not a brewing ingredient!"),line(mark,"It is once you've brewed it."),
      line(jack,"I’ll settle this. Bring me a pint of each."),
      line(mike,"Our late master wrote every recipe in his tasting notebook. He’ll back me up."),
      line(mark,"He’ll back me. It’s still in his locker in the Underworks."),offer
    ],set:{tc3_bitter_met:true}}
  ]};
}

export function buildWorld(save,characters,portraits,makeTable=table){
  const rooms=round.buildLastRound(),flags=save?.story?.flags;
  if(flags?.co_friends){
    installBrewers(rooms.dry_tap,characters,portraits,makeTable);
    if(flags.tc3_bitter_accepted) openVault(rooms.uw_1);
  }
  return tuneTest3Rooms(rooms);
}

function installBrewers(tap,characters,portraits,makeTable){
  for(const [id,name,x] of rivals){
    characters[id]="./assets/sprites/"+id+".png";
    if (!portraits.has(name)) portraits.set(name,{src:"./assets/art-staging/dialogue-portraits/portraits/"+id+".png"});
    tap.npcs.push({id,name,x,y:11.95,facing:"south",character:id,dialogue:"tc3_bitter_table"});
  }
  tap.conversations.tc3_bitter_table=makeTable();
}

const exchange="tc3_bitter_exchange";
export const director={
  scripts:{...round.director.scripts,[exchange]:[
    [pants,"Funny thing about making supper for somebody."],[jack,"What's that?"],
    [pants,"You always assume there'll be another one."],["Melvin","Shall we take it back to them?"],
    [jack,"Aye. Both of them."]
  ]},
  effects:{...round.director.effects,[exchange]:{tc3_bitter_spoken:true}},
  nextScene(state,story){
    const p=state.player;
    if(state.room.id==="uw_1" && story.get("tc3_bitter_book") && !story.get("tc3_bitter_spoken") &&
      !p.defeated && !p.attack && !p.knockTicks && !state.enemies.some(e=>e.hp>0 && Math.hypot(e.x-p.x,e.y-p.y)<9))
      return exchange;
    return round.roundScene(state,story);
  }
};

function lead(get,id){
  if(get("tc3_bitter_paid")) return "Back at one table. Seven Schnitzelcoins earned.";
  if(!get("tc3_bitter_accepted")) return "Two brewers are arguing at the east table in the Dry Tap.";
  if(get("tc3_bitter_book")){
    if(id==="uw_1") return get("tc3_bitter_bolt") ? "Go west to the entrance and south to the woods." :
      "Draw the bolt west of the locker or retrace your steps through Survey.";
    return "Return the Master’s Tasting Notebook to both brewers at the Dry Tap’s east table.";
  }
  if(!get("co_recipe")) return "Clear the Common Fields east of the village for Granny’s recipe.";
  if(!get("co_route")) return "Take the recipe number to the mayor to open the woods road.";
  if(!get("round_hops")) return "Gather hops at the western logging cart in the Rotten Woods.";
  if(!get("round_water")) return "Visit the shrine north of camp for spring water to open the freight road.";
  if(id==="uw_2" || id==="uw_3") return "Return upstairs to the Receiving Halls and find Survey in the southeast.";
  if(id!=="uw_1") return "North to the Rotten Woods, east to freight. Find Survey northeast of the Receiving Halls entrance.";
  if(get("tc3_bitter_fight")) return "Inspect the tasting locker at the west end of the gallery.";
  if(get("tc3_bitter_calibrated")) return "Enter the west gallery. Watch the steward’s swing and counter after a block or dodge.";
  if(get("tc3_bitter_seen_gauge")) return "Check the docket and set the cask by the brass line.";
  return "From the entrance go northeast to Survey. Look along its south wall.";
}
export function roundGoal(story,room,pad,tasteHint){
  const goal=round.roundGoal(story,room,pad);
  if(story.get("co_friends") && goal.sides)
    goal.sides.unshift({id:"taste",title:"A Matter of Taste",text:tasteHint ?? lead(story.get,room.id),done:!!story.get("tc3_bitter_paid")});
  return goal;
}

export function watchRoundCheckpoints(story){
  const base=round.watchRoundCheckpoints(story);
  const pending=["accepted","clue","calibrated","fight","book","spoken","bolt","paid"]
    .map(k=>"tc3_bitter_"+k).filter(k=>!story.get(k));
  return ()=>{
    const i=pending.findIndex(k=>story.get(k));
    if(i<0) return base();
    const [key]=pending.splice(i,1);
    return {notice:key==="tc3_bitter_paid" ? "A Matter of Taste complete · +7 Schnitzelcoins" : "A Matter of Taste"};
  };
}
