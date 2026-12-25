// Shared by new Adventure slots and Test Campaign 3. Keep local IDs for the
// existing cinematic, art and puzzle handlers, never share mutable rooms.
import {companyRooms, cast, places} from "./company.js";
import {underworks} from "./world/underworks.js";
import {companyObjective, nextScene} from "../story/company.js";
import {lines} from "./companyLines.js";
import {installRoundSides,roundSides} from "./lastRoundSides.js";
export {roundDialogue} from "./lastRoundSides.js";

export const freightAccess = Object.freeze({co_route:true,round_hops:true,round_water:true});

export function buildLastRound() {
  const ids=["wild_halls","wild_depths","dry_arrival","dry_crossing","dry_village",
    "dry_tap","dry_fields","dry_office","dry_forest"];
  const rooms=structuredClone(Object.fromEntries(ids.map(id=>[id,companyRooms[id]])));
  const [hall,works,vault]=structuredClone(underworks.rooms);
  for(const floor of [hall,works,vault]) {
    floor.cast=structuredClone(cast);
    rooms[floor.id]=floor;
  }
  const {dry_arrival:meadow,dry_crossing:road,dry_village:town,dry_forest:woods}=rooms;
  const exit=(room,id)=>room.exits.find(e=>e.id===id);
  const lock=(room,id,when,lockedMessage)=>Object.assign(exit(room,id),{when,lockedMessage});
  const close=(room,id,lockedMessage)=>Object.assign(exit(room,id),{to:undefined,blocked:true,when:undefined,lockedMessage});
  for(const room of Object.values(rooms)) Object.assign(room,{quiet:true,lastRound:true});
  for(const room of [meadow,road]) close(room,"west","The orchard path is overgrown. Follow Bridge Road north.");
  meadow.conversations={
    orchard_post:{lines:["West · Overgrown. North · Bridge Road to Schnitzelfritz."]},
    "dry-north-sign":{lines:["Bridge Road · North to the Dry Tap."]},
    "dry-stool":{lines:["One barstool. No bar."]}
  };
  lock(meadow,"north",{co_seal:true},"Check the bushes beside the bend for Melvin.");
  meadow.cues=[];
  road.cues=road.cues.filter(c=>c.id==="cooper");
  road.conversations={cart:{variants:[
    {when:{cart_open:false},lines:["The crate is still strapped down."]},
    {lines:["A cooper’s stamp. The same hare as the one on my tankard."]}
  ]}};
  const crate="Crate open · The cart bears the brewer’s mark.";
  road.targets.find(t=>t.id==="cargo").breakMessage=crate;
  road.interactables.find(i=>i.id==="cargo").device.message=crate;
  town.cues=town.cues.filter(c=>c.id==="market");
  town.npcs=town.npcs.filter(n=>n.id!=="garden_farmer");
  delete town.encounterWhen;
  town.triggers=[];town.enemies=[];town.waves=[];
  town.npcs.find(n=>n.id==="traveler").dialogue="round_traveler";
  town.conversations={round_traveler:{variants:[
    {when:{co_supper:true},lines:["I heard you’ve taken a room here.",{speaker:"Jim",text:"I’ve taken a chair. I’m still looking for the way home."}]},
    {when:{round_offering:true},lines:["They’re setting places at the Dry Tap. Go on, before somebody eats yours."]},
    {when:{co_brew:true},lines:["First pour goes back to the shrine. North out of town, then keep left."]},
    {when:{co_manifest:true},lines:["The cottage stove is lit. Take the jug down Eastern Lane."]},
    {when:{round_water:true,round_hops:true},lines:["The old freight lift? Take the north road and turn east in the woods."]},
    {when:{co_route:true},lines:["The logging cart is west of the woods road. Follow the trail north from it to the spring."]},
    {when:{co_recipe:true},lines:["Freight records? The mayor keeps them in the office just west of me."]},
    {when:{co_friends:true},lines:["The Common Fields are due east. You’ll hear them before you see them."]},
    {when:{co_publican:true},lines:["Follow Eastern Lane round to the washing. That’s his cottage beside it."]},
    {lines:["Looking for an inn? Head southwest to the tankard sign."]}
  ]}};
  lock(town,"east",{co_friends:true},"Ask at the Dry Tap, then visit the eastern cottage.");
  lock(town,"north",{co_route:true},"Get the delivery route from the Village Office.");
  for(const room of Object.values(rooms)) if(!room.plan) room.townExits=town.exits;

  const offer=[
    {speaker:"Otherworld Custodian",text:"You may draw one bottle from my spring. Bring the old serving jug up from the freight lift."},
    {speaker:"Otherworld Custodian",text:"Return the first pour to me. Share supper with everyone who helped, even those who cannot eat."},
    {speaker:"Jim",text:"Agreed. Melvin, hold the bottle steady."},
  ];
  woods.conversations={
    "forest-fork":{lines:["West to the logging camp. Follow the western trail north to the spring. East to brewery freight."]},
    "forest-hatch":{lines:["Old shaft closed. Freight entrance east."]},
    "forest-load":{variants:[
      {when:{round_hops:true,round_water:true},lines:["The hops are wrapped and the bottle’s full. Take the freight road east."]},
      {when:{round_hops:false,round_water:true,forest_camp:true},lines:[
        {speaker:"Mr. Farty Pants",text:"Wild hops! That’s the last ingredient. Wrap them up."},
        {speaker:"Jim",text:"Now for that jug. East to the freight lift."}
      ],set:{round_hops:true}},
      {when:{round_hops:true},lines:["The wild hops are already wrapped in a damp cloth."]},
      {when:{forest_camp:true},lines:[
        {speaker:"Mr. Farty Pants",text:"Wild hops! Rub one between your fingers."},
        {speaker:"Jim",text:"Smells like Friday."},
        {speaker:"Melvin",text:"Wrap a handful for the brew. The spring is north of here."}
      ],set:{round_hops:true}},
      {lines:["Clear the camp before disturbing the load."]}
    ]},
    "forest-shrine":{variants:[
      {when:{co_supper:true},lines:["The bowl is empty. The smell of warm bread lingers."]},
      {when:{round_offering:true},lines:["A warm light lingers in the empty bowl. Supper is waiting at the Dry Tap."]},
      {when:{co_brew:true},lines:[
        {speaker:"Jim",text:"First pour for the house. There you are."},
        {speaker:"Otherworld Custodian",text:"The spring accepts it. Pour the rest for the living."},
        {speaker:"Melvin",text:"Ah."},
        {speaker:"Otherworld Custodian",text:"And for the gentleman holding the jug. Save him a seat."}
      ],set:{round_offering:true}},
      {when:{round_water:true},lines:["Bring back the first pour in the serving jug. Remember your promise of supper."]},
      {when:{round_hops:false},lines:[...offer,
        {speaker:"Melvin",text:"Full to the neck. We still need hops from the logging cart south of here."}
      ],set:{round_water:true}},
      {lines:[...offer,
        {speaker:"Melvin",text:"Full to the neck. The freight road runs east."}
      ],set:{round_water:true}}
    ]}
  };
  const station=(id,name,prompt)=>Object.assign(woods.interactables.find(i=>i.id===id),{name,prompt});
  station("forest-load","Logging camp","gather wild hops at the cart");
  station("forest-shrine","Otherworld Custodian","visit the spring");
  station("forest-hatch","Old shaft","read the freight sign");
  close(woods,"north","Shaft closed. The freight entrance is east.");
  lock(woods,"east",{...freightAccess},"Gather camp hops and ask at the spring northwest.");
  exit(woods,"east").to={room:hall.id,...hall.playerStart};
  const back={room:woods.id,...woods.spawns.east};
  hall.exits.push({id:"south",x:48,y:77,w:5,h:1.5,to:back});
  hall.plan.fixtures.push({kind:"inscription",x:48,y:76,label:"SOUTH · WOODS"});
  const socket=hall.interactables.find(i=>i.id==="uw_complete");
  socket.device.message="Lift online · A delivery slip is tucked inside the jug.";
  // The cargo travels only after the last page. The entrance remains a
  // retreat at any time, including before either wing has been solved.
  hall.exits.push({id:"freight",x:48,y:50,w:4,h:4,when:{co_manifest:true},to:back});
  installRoundSides(rooms);
  return rooms;
}

const jack="Jim", mel="Melvin", pants="Mr. Farty Pants";
const scripts={
  ...structuredClone(Object.fromEntries(["wild_pint","wild_wake","wild_inscription",
    "chicken","gravy","leaf","affliction","walk","assist"].map(key=>[key,lines[key]]))),
  seal:[
    [mel,"There’s a bit of lead caught under the handle of your tankard."],
    [jack,"A hare running round in a circle. The Returning Hare."],
    [mel,"A brewer’s seal. Take it north over Bridge Road. The publican at the Dry Tap will know it."]
  ],
  tap:[[mel,"The tankard sign to the west. That’s the Dry Tap."],[jack,"I’m hoping that’s a surname."]],
  publican:[
    ["Publican","The Returning Hare? That brewery shut before I took this place. Where did you find its seal?"],
    [jack,"On the pint that dropped me here. If I can make the same pint again, maybe it’ll take me home."],
    ["Publican","Ask Mr. Farty Pants at the eastern cottage. His family brewed it."],
    ["Publican","If you fancy a little paid tasting, ask me about the Bottomless Cask."]
  ],
  pies:[[pants,"Welcome! A pie each, gentlemen?"],[mel,"I’m quite full. Of soil, mostly."],[jack,"We’re after the Returning Hare."]],
  friends:[[pants,"Granny’s recipe! I left her book in the henhouse in the Common Fields."],
    [jack,"Why?"],[pants,"She said to keep it somewhere dry. Come along, I know the hens."],
    [pants,"Granny laid a place for anybody who turned up. I’d like to get that table full again."],
    [pants,"The fields are straight east. Mind the hens. They know me, too."]],
  recipe:[[pants,"Here it is, under the broody one. Wild hops, spring water, and a jug to serve it in."],
    [mel,"There’s a delivery number in the margin. Let’s check the Village Office."],
    [mel,"If there’s a signature in that book, I might find out what I did when I was alive."]],
  route:[["Mayor McWuzzle","That number’s in the old freight book. Take the north road to the Rotten Woods."],
    ["Mayor McWuzzle","Logging camp west, spring further north. The brewery received deliveries underground, to the east."]],
  manifest:[[mel,"One serving jug, delivered to the Returning Hare. Signed… Melvin."],
    [jack,"Is that your hand?"],[mel,"It is. Look at the little blot. I always turned the page too soon."],
    [pants,"I’ll carry the jug. You keep the slip. Up we go, then back to my cottage."]],
  brew:[[pants,"Spring water, the wild hops and Granny’s recipe. Give it time."],
    [mel,"You’ve put my name on a place card."],[jack,"In pencil. In case you’re sitting beside a bore and need to shift."],
    [pants,"The jug’s glowing. Are you ready to go home, Jim?"],
    [jack,"I am. But the spring gets the first pour and I promised you two supper."]],
  supper:[[pants,"Supper’s up. Every chair in Granny’s set, and I’ve had to borrow one for you, Melvin."],
    [mel,"You needn’t have. I can’t manage a bite."],
    ["Publican","It’s a chair, Melvin. You needn’t eat it."],
    [jack,"Well, the pint’s gone and I’m still in the valley. Shift over, will you?"],
    [mel,"I’ve saved you a place."]]
};

export function roundScene(state,story) {
  const {room,player:p}=state, has=story.get;
  const near=(x,y,r=3.2)=>Math.hypot(p.x-x,p.y-y)<=r;
  if(room.plan?.wild || room.id==="dry_crossing") return nextScene(state,story);
  if(room.id==="dry_arrival"){
    if(!has("co_affliction")) return nextScene(state,story);
    if(!has("co_seal")) return "seal";
  }
  if(room.id==="dry_village"){
    if(!has("co_publican") && !has("co_tap") && near(14,14,5)) return "tap";
    if(has("co_publican") && near(38,27)){
      if(!has("co_pies")) return "pies";
      if(!has("co_friends")) return "friends";
      if(has("round_vessel") && !has("co_brew")) return "brew";
    }
  }
  if(room.id==="dry_tap" && near(12,6)){
    if(!has("co_publican")) return "publican";
    if(has("round_offering") && !has("co_supper")) return "supper";
  }
  if(room.id==="dry_fields" && has("co_fields_clear") && !has("co_recipe") && !p.attack && !p.knockTicks) return "recipe";
  if(room.id==="dry_office" && has("co_recipe") && !has("co_route") && near(12,6)) return "route";
  if(room.id==="uw_1" && has("uw_complete") && !has("co_manifest")) return "manifest";
  return null;
}
export const director={scripts,nextScene:roundScene,effects:{manifest:{round_vessel:true}}};

const steps=[
  ["co_first","Face the chicken at the bend in Barstool Meadow.","dry_arrival"],
  ["co_seal","Meet Melvin by the bushes just east of the bend. Examine the tankard together.","dry_arrival"],
  ["co_assist","Follow Bridge Road north and clear the crossing with Melvin.","dry_crossing"],
  ["co_publican","Cross into the village. Show the hare seal at the Dry Tap under the tankard sign.","dry_tap"],
  ["co_friends","Follow Eastern Lane southeast to Mr. Farty Pants at the cottage.","dry_village"],
  ["co_recipe","Take the east road into the Common Fields. Clear both flocks to recover the family recipe.","dry_fields"],
  ["co_route","Check the delivery number with the mayor at the Village Office north of the pub.","dry_office"],
  ["round_hops","North to the Rotten Woods. Clear the western logging camp and search its cart for wild hops.","dry_forest"],
  ["round_water","Visit the shrine north of the logging camp. Ask the spring’s custodian for water.","dry_forest"],
  ["co_manifest","Take the eastern freight road in the Woods. Recover the serving jug from the Great Freight Lift.","uw_1"],
  ["co_brew","Follow the woods road south to the village. Brew at the eastern cottage.","dry_village"],
  ["round_offering","Take the first pour north to the woodland shrine above the logging camp.","dry_forest"],
  ["co_supper","Return south to the village. Bring the jug to the publican at the Dry Tap.","dry_tap"]
];
// Keep the authored step and its destination together. The lift quest
// leads down only as far as the opened stairs, then back to the lift.
function roundNavigation(step, story) {
  if (!step) return null;
  const [id, , room] = step;
  if (id !== "co_manifest" || story.get("uw_seal")) return { id, room };
  if (story.get("uw_regulator")) return { id, room: "uw_3" };
  return { id, room: story.get("uw_twin") ? "uw_2" : room };
}

export function roundGoal(story,room,padMode){
  if(room.plan?.wild) return companyObjective(story,room.id,padMode,room);
  const step=steps.find(([key])=>!story.get(key));
  let local;
  if(room.plan){
    local=room.hints.find(([key])=>story.get(key))?.[1] || room.hint;
    if(room.id==="uw_1" && !story.get("uw_twin")){
      local=story.get("uw_hook") ? "Push the eastern cask onto the plate to reach the Wheel." :
        story.get("uw_wheel") ? "Find the Hook behind the western casks." :
        "Hook behind the western casks. Wheel beyond the eastern pressure plate.";
    }
    if(room.id==="uw_3" && !story.get("uw_oath") && story.get("uw_oath_misses")>=2)
      local=room.plan.sequence.hint;
    if(story.get("co_manifest")) local="Return to the Woods via the lift or the south entrance on Floor I.";
  }
  if(room.id==="dry_forest" && !story.get("round_linen") && story.get("round_missing"))
    local="A scrap of blue thread hangs from the pillar just east of the shrine.";
  // Story ingredients are kept apart from consumable crafting stocks.
  const clues=[
    ["co_seal","The hare on the last pint Jim drank at home."],
    ["co_publican","The cottage family brewed the Returning Hare."],
    ["co_recipe","A freight number in Granny’s recipe book."],
    ["co_route","The freight road runs east through the woods."],
    ["round_hops","Wild hops wrapped for the brew."],
    ["round_water","Spring water for a first pour and a shared supper."],
    ["co_manifest","Serving jug and delivery slip signed by Melvin."]
  ].filter(([key])=>story.get(key)).map(([,note])=>note).slice(-3);
  return {company:true,number:1,roundStep:step?.[0] ?? "complete",sides:roundSides(story),navigation:roundNavigation(step,story),
    clues:story.get("co_brew")?["Melvin signed for the jug. His place at supper is set."]:clues,
    title:step?"The Last Round":"The Last Round · Complete",
    location:room.name || places[room.id],local,
    text:room.plan && !story.get("co_manifest") ? "Restore the Great Freight Lift to collect the serving jug." : step?.[1] || "Supper is served. Melvin has a place at the Dry Tap.",
    task:step ? "Recreate the Returning Hare brew and discover where it leads." : "Jim remains in Schnitzelfritz Valley. You can still explore."};
}

export function watchRoundCheckpoints(story){
  const pending=[["co_supper","The Last Round"],["round_mended","Lost Unmentionables"],
    ["round_cask_member","The Bottomless Cask"]].filter(([key])=>!story.get(key));
  return ()=>{
    const index=pending.findIndex(([key])=>story.get(key));
    if(index!==-1) return pending.splice(index,1)[0][1];
  };
}
