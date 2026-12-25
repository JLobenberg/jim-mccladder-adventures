// Standalone after-supper pilot. Story flags are evidence, never inventory items.
import {connectRoad} from "./wayroad.js";
import {cast} from "../company.js";
import {syncParty} from "../../sim/party.js";
import {furnishedRoom} from "../test5/cottages.js";

const say = speaker => text => ({speaker,text});
const jack=say("Jim"), melvin=say("Melvin"), pants=say("Mr. Farty Pants");
const flags = (...ids) => Object.fromEntries(ids.map(id=>["t5_p4_"+id,true]));
const done = (id,...lines) => ({lines,set:flags(id)});
const ready = (ids,content) => ({when:flags(...ids),...content});
const choice = (text,lines,onFinish) => ({text,lines,onFinish});
const retry = text => ({text,lines:["That doesn’t fit. Check the evidence again."],again:true});
const cases = ["weight","records","carter","warehouse"];
export const accessRequirements = flags("case",...cases);

const freightRecords = [
  ["release", 6, 5, "Warehouse release · Lot 17 · 7 o’clock. Released to the carter."],
  ["dispatch", 17, 8, "Dispatch · Lot 17 · 9 o’clock. Cart left for the main bridge."],
  ["return", 18, 5, "Return · Lot 17 · 8 o’clock, same morning. Received back in full."]
];
const roadDirections = "Main bridge south. Stores east. Old Wayroad north, out of service.";
const milestoneInscription = "Trade Town south. Ireland north. The distance has been chipped away.";
const journalEvidence = [
  ["standard", "Standard empty cask · 12 lb."],
  ["tally", "Lot 17 tally · Declared empty. Beam reading 40 lb."],
  ...freightRecords.map(([id, , , text]) => [id, text]),
  ["lorenz", "Lorenz saw Lot 17 go north past the scales. The team was pulling hard."],
  ["ida", "Ida’s bridge register shows no toll entry for Lot 17."],
  ["board", "Market Square road board · " + roadDirections],
  ["marks", "Warehouse · Fresh floor marks behind the sacks."],
  ["rope", "Packing chest · A cut rope with a loop that slips free with one pull."],
  ["warehouse", "Jim recognized the hitch from behind a pub in Ireland."],
  ["milestone", "Old Wayroad milestone · " + milestoneInscription],
  ["rescued", "The carter says he was diverted to the old freight arch. Another wagon was waiting."],
  ["label", "Sealed freight arch · Fresh grease, two sets of recent wheel tracks and a discarded Lot 17 label."]
];


function resident(room,name,...variants) {
  const actor = room.npcs.find(n=>n.name.startsWith(name+" ·"));
  const old = room.conversations[actor.dialogue];
  room.conversations[actor.dialogue]={variants:[...variants,old]};
}
function inspect(room,id,x,y,prompt,...variants) {
  room.interactables.push({id,x,y,w:1,d:.6,prompt,dialogue:id,name:prompt});
  room.conversations[id]={variants};
}
function furnish(room,...items) {
  const extra=furnishedRoom({items});
  room.cottage.standing.push(...extra.cottage.standing);
  room.cottage.ground.push(...extra.cottage.ground);
  room.barriers.push(...extra.barriers.slice(5));
}

export function installRoads(world, saved={}) {
  const road=connectRoad(world,saved);
  for (const room of Object.values(world)) room.cast=cast.map(n=>({...n,joinedWhen:"t5_p4_present_"+n.id}));
  const {trade_square:s,trade_beer:beer,trade_weights:w,trade_records:r,trade_guild:g,
    trade_warehouse:h,trade_toll:t,trade_archive:a,trade_cellar:c,trade_coach:k,trade_porter:p}=world;
  s.conversations.trade_arrival.lines.push(jack("How many pubs has this place got?"),
    pants("Officially?"),jack("I'm going to like it here."));
  s.conversations.trade_arrival.set=flags("arrived");
  s.conversations.trade_square_notice_52_76.lines=["River Quay · South approach. We’ve a hearing to see through before we leave."];
  s.exits.push({id:"south",x:56,y:86.9,w:112,h:.7,dialogue:"south"});
  s.conversations.south={variants:[ready(["complete"],{lines:[jack("I’ll have one more look round before we head home.")]}),
    {lines:[jack("I’m not leaving McGuffin to face that hearing on his own.")]}]};
  inspect(s,"withdrawn",48.5,7.1,"read north road notice",ready(["access"],{lines:["North · Old Wayroad. Pass accepted."]}),
    {lines:["Route withdrawn from public service. Persons proceeding beyond this point are responsible for their own return.",jack("Encouraging."),"Passes issued by Maeve at Carters’ Hall."]});
  installExcursion(road,g,saved);
  const problem=done("case","You came with McGuffin?",jack("I did."),
    "Then you might be able to help him. Lot 17 went missing. The carter hasn't come back either.",
    jack("What's that got to do with Farty?"),
    "They're arguing that independent houses can't be trusted with freight. If the guild agrees, Farty could lose his collection house. The others could be next.",
    jack("And the fellow driving the cart?"),"Apparently they're discussing the barrels first.",
    jack("Then we find where the wagon actually went and see if the books tell the same story."),
    "Start wherever you like. Nora has the weights, Fritz has the records, Maeve knows the carter, and Niamh saw what was left at the warehouse.");
  resident(beer,"Greta",
    {when:{t5_p4_complete:true},lines:["The hearing is over. McGuffin can get back to the collection house now."]},
    {when:{t5_p4_reunion:true,t5_p4_complete:false},set:{...flags("hearing","complete"),t5_p4_farty_away:false},lines:[
      jack("Empty barrels that weren’t empty. Returned before they left. And they ended up on a road that’s shut."),
      "The carter backs you up. With his account, the records and your label, the guild withdraws its objection.",
      "The government inquiry is a separate matter. Mr. McGuffin, you may come down.",
      pants("Ho ho! Gentlemen! You've saved my family's livelihood for the second time!"),jack("How was the hearing?"),
      pants("Dreadful."),melvin("And the luncheon?"),pants("Exceptional."),
      jack("I found a road with Ireland written on it."),pants("Ireland?"),jack("Aye. Somebody's still using the road, too."),
      melvin("Somebody who'd prefer it if nobody knew."),pants("Well, then. We'd best find out who."),
      {speaker:"Chapter complete",text:"The Roads Remember"}]},
    {when:{t5_p4_complete:false,t5_p4_farty_away:false},set:flags("farty_away","melvin_away"),lines:[
      "Mr. McGuffin. They're waiting for you upstairs.",pants("Splendid! These gentlemen are with me."),
      "The proceedings are restricted to accredited brewery representatives.",jack("I'm an exceptionally experienced customer."),
      "We have quite enough of those.",pants("Have a nose about, Jim. I'll find you when we've finished."),
      melvin("I might try the archive. I'd rather like to know who employed me."),jack("Aye. See if they owe you anything."),melvin("An excellent suggestion.")]},
    {when:{t5_p4_complete:false,t5_p4_case:false},...problem});
  if(saved.t5_p4_melvin_away && !saved.t5_p4_complete) {
    a.npcs.push({...cast[0],joinedWhen:null,id:"archive_clerk",leaveWhen:"t5_p4_reunion",dialogue:"reference",x:8,y:8});
    a.conversations.reference={variants:[ready(["rescued","label","milestone"],{
      set:{...flags("reunion"),t5_p4_melvin_away:false},lines:[
        {speaker:"Anselm",text:"We found his reference."},"I was a receiving clerk.",jack("Were you, now?"),
        "Apparently a rather good one. Look. They gave me an excellent reference.",jack("What about your surname?"),
        "Water damage.",jack("Ah, Melvin. I'm sorry."),"That's all right. Somebody thought sufficiently well of me to recommend me.",
        {speaker:" ",text:"Melvin carefully folds the reference and examines the freight label."},
        "This isn't a destination.",jack("What is it, then?"),"A dispatch classification. They used it for goods travelling beyond the regional exchange.",
        jack("Beyond the valley?"),"They weren't supposed to be using it anymore."]}),
      {lines:["Anselm’s found a list of employees. We’re up to the M’s. I do hope I’m a Melvin."]}]};
  }
  inspect(c,"cellar_book",7,6,"check cellar marks",{lines:["Three rings of chalk on the wood. One for each cask in lot 17. No receipt from the quay."]});

  // Move the standard and test loads with the same reversible freight rails.
  w.mechanisms=true;
  w.localScale={goal:40,flag:"t5_p4_level"};
  w.blocks=[12,8,16,20].map((weight,i)=>({id:"t5_p4_load"+i,x:4+2*i,y:12,dx:0,dy:-1,steps:1,weight}));
  w.plates=w.blocks.map(b=>({block:b.id,x:b.x,y:11,requires:"weight",flag:b.id}));
  w.conversations.trade_weights_notice_12_6.variants=[done("tally","Lot 17 · Empty cask. Beam reading 40 lb.",w.conversations.trade_weights_notice_12_6.lines[0])];
  furnish(w,["brewery-barrel",8,5.8]);
  inspect(w,"standard",8,5.8,"inspect standard cask",done("standard","Empty reference cask · 12 lb. This one stays here."));
  resident(w,"Nora",
    {when:{...flags("case","standard","tally","level"),t5_p4_weight:false},
      ...done("weight","Forty on the scale, twelve for the empty cask. That leaves twenty-eight pounds they didn’t declare.",
        jack("So it went out as empty with something inside."),"Aye. What it was, the scale can’t tell you. That’s why I wrote down the weight before they took my good pen.")},
    {when:{t5_p4_case:true,t5_p4_weight:false},lines:["Forty pounds, empty.",jack("That's a substantial amount of nothing."),
      "Exactly. An empty cask of that size weighs twelve.","Use Interact on a cask on any of the four rails to load or unload it. Re-create Lot 17’s recorded 40 lb reading."]});

  for(const [id,x,y,line] of freightRecords) {
    inspect(r,id,x,y,id === "dispatch" ? "read dispatch book" : "read "+id,done(id,line));
  }
  r.cottage.standing.push({
    id: "dispatch-book",
    url: "./assets/art-staging/forgotten-underworks/H-objectives/png/under-dispatch-ledger-world.png",
    size: [16, 16],
    x: 18.2,
    y: 7.05,
    order: 8
  });
  resident(r,"Fritz",
    {when:{...flags("case",...freightRecords.map(d=>d[0])),t5_p4_records:false},lines:[
      "It was entered as a return.",jack("Returned to whom?"),"An excellent question. I was rather hoping you'd know.",
      {text:"Which entry puts the cart back before it left?",choices:[retry("Warehouse release"),retry("Outward dispatch"),
        choice("Return declaration",["The return was logged an hour before dispatch.",jack("So the times can’t both be right."),"Exactly. I can’t tell you who got it wrong. Somewhere between a disciplinary hearing and a very long holiday for somebody, though."],flags("records"))]}]},
    {when:{t5_p4_case:true,t5_p4_records:false},lines:["Read the release on the left shelf, the dispatch book on the desk and the return on the right shelf. Look at the times."]});

  resident(s,"Lorenz",{when:{t5_p4_lorenz:false},...done("lorenz","Lot 17 rolled north past the scales. Never seen a team pull so hard on a cart of empty barrels.")});
  resident(t,"Ida",{when:{t5_p4_ida:false},...done("ida","I checked the register twice. Lot 17 never crossed the main bridge.")});
  const board=s.conversations.trade_square_notice_53_49;
  board.lines.push("Cart routes · " + roadDirections);
  board.set=flags("board");
  resident(g,"Maeve",
    {when:{...accessRequirements,t5_p4_access:false},...done("access",
      jack("Forty pounds for a cask that weighs twelve. Looks like there was cargo nobody declared."),
      "And the books have the cart back before it left.",
      jack("Lorenz saw it heading north and Ida has no bridge toll. The Old Wayroad fits. I’ve seen that hitch in Ireland, too."),
      "That gives us a route. My brother might know what they were carrying.",
      "Take my pass for the north road. Find my brother.","If you find him, tell him I'm furious.",jack("Aye."),"And tell him I've kept his dinner warm.")},
    {when:{t5_p4_case:true,t5_p4_met:false},...done("met","He's a miserable, argumentative bastard who still owes me eleven pence.",
      jack("Friend of yours?"),"My brother.","Ask Lorenz by the scales and Ida at the quay. Check the road board in the square.")},
    {when:{...flags("case","lorenz","ida","board"),t5_p4_carter:false},lines:[{text:"Heavy cart going north, no toll. Where did he go?",choices:[
      retry("He crossed the main bridge."),retry("He returned to the warehouse."),
      choice("He took the old road.",["The Wayroad? That bridge hasn't carried a loaded cart in years.",jack("Somebody might want to tell the cart.")],flags("carter"))]}]},
    {when:{t5_p4_case:true,t5_p4_carter:false},lines:["Lorenz, Ida, and the Market Square board. Then tell me where he went."]});

  h.mechanisms=true;
  h.blocks=[{id:"t5_p4_roll",x:7,y:10,dx:1,dy:0,steps:2}];
  furnish(h,["shop-iron-floor-plate",7,10]);
  h.props.push({id:"rock-small-a",art:"brewery-lever",x:5,y:10,mechanismFlag:"t5_p4_lever"});
  h.interactables.push({id:"catch",x:5,y:10,w:1,d:1,prompt:"release platform lever",
    device:{when:{t5_p4_roll:2},flag:"t5_p4_lever",lockedMessage:"Push the cask to the far end of the rail.",message:"Platform loose. Look behind the sacks."}});
  inspect(h,"marks",7,5.7,"inspect floor grooves",ready(["lever"],done("marks","Fresh grooves run east from behind the sacks to the packing chest.")),
    {lines:["The loading boards are jammed tight."]});
  inspect(h,"rope",17,10,"inspect packing chest",ready(["marks"],done("rope","A cut rope. A loop that slips free with one pull.")),
    {lines:["Packing scraps. What am I looking for?"]});
  resident(h,"Niamh",
    {when:{...flags("case","rope"),t5_p4_store_intro:true,t5_p4_warehouse:false},...done("warehouse",
      jack("I've seen a load tied like this before."),"Where?",jack("Behind a pub. A very long way from here."))},
    {when:{t5_p4_case:true,t5_p4_store_intro:false},...done("store_intro",
      "I've three missing barrels, two broken shelves and a manager who thinks the problem is my attitude.",
      jack("How's your attitude?"),"Deteriorating.","Help me shift that rolling cask, then try the platform lever.")});

  resident(p,"Edda",
    {when:{t5_p4_trunk:true,t5_p4_passenger:false},...done("passenger","Mother packed those the night before.",jack("Before what?"),
      "They were going to see where her mother came from.",jack("Ireland?"),"That's what she called it. I used to think she'd made it up.",
      "Is it lovely?",jack("Aye. It is."))},
    {when:{t5_p4_ticket:false},lines:[{text:"Our trunk’s still at the Old Coach House. Would you ask Dieter for it?",choices:[
      choice("What am I looking for?",["Ticket 62. Mother mended the strap with blue thread."],flags("ticket")),choice("Another time.")]}]});
  if(saved.t5_p4_trunk) furnish(p,["cottage-storage-chest",8,10]);
  resident(k,"Dieter",{when:{t5_p4_ticket:true,t5_p4_trunk:false},lines:["Three labels, two old numbers. Check the repairs as well."]});
  inspect(k,"luggage",17,5,"inspect luggage",
    ready(["trunk"],{lines:["Collected for Porter’s Rest."]}),
    ready(["ticket"],{lines:[{text:"Which trunk was Edda’s?",choices:[
      retry("62 · Brass studs"),choice("62 · Blue stitching",["Neatly folded clothes. Two unused passenger tickets.",jack("I’ll take it to Edda.")],flags("trunk")),
      retry("26 · Blue stitching")]}]}),{lines:["Unclaimed luggage. Ask at Porter’s Rest."]});
}

export function refreshParty(state,story) {
  for(const n of state.npcs) if(n.leaveWhen && story.get(n.leaveWhen)){
    state.npcs=state.npcs.filter(a=>a!==n);
    state.colliders=state.colliders.filter(c=>c.id!=="npc:"+n.id);
  }

  // Older finished saves can carry both away flags if Greta replayed the introduction.
  const complete = story.get("t5_p4_complete");
  const changes = {};
  if (complete) {
    for (const flag of ["t5_p4_farty_away", "t5_p4_melvin_away"]) {
      if (story.get(flag)) changes[flag] = false;
    }
  }
  const present = state.room.cast.filter(n => complete ||
    !story.get(n.id === "pants" ? "t5_p4_farty_away" : "t5_p4_melvin_away"));
  for(const n of state.room.cast) if(!!story.get(n.joinedWhen)!==present.includes(n)) changes[n.joinedWhen]=present.includes(n);
  if(Object.keys(changes).length) story.apply(changes);
  state.party=(state.party||[]).filter(c=>present.some(n=>n.id===c.id));
  syncParty(state,story);
}

const jobNames=["A Little Overweight","The Wrong Way Round","One Carter Short","An Empty Warehouse"];
const jobQuestions = [
  "Was Lot 17 really empty?",
  "Do the freight records agree on when the wagon left and returned?",
  "Which road did the missing carter take?",
  "What did the wagon leave behind at the warehouse?"
];
const jobFindings = [
  "Declared empty. Recorded at 40 lb against a 12 lb empty reference. 28 lb undeclared.",
  "Return logged at 8, dispatch at 9. The records conflict.",
  "The cart went north and has no bridge toll entry. The Old Wayroad fits.",
  "Fresh grooves led to a one-pull hitch Jim recognized from behind the pub in Ireland."
];
// A step is shared by the pin and journal. Never overwrite an unrelated pin.
export function investigation(story) {
  const has=id=>story.get("t5_p4_"+id);
  const todo=(title,trackingId,room,text,x=12,y=9)=>({title,trackingId,room:"trade_"+room,text,x,y,objective:trackingId!==5});
  const leads=[];
  const finished=[];
  const main=(...args)=>leads.push(todo("Current objective",0,...args));
  let text="Farty’s been summoned over Granny’s collection house. Melvin wants to check his employment records.";
  if(!has("case")) main("beer","Meet Greta at the Beer Guild on Brewers’ Row.");
  else {
    text="The hearing may cost Farty his livelihood. Find out where the missing carter took Lot 17 and whether the freight records tell the same story.";
    const steps=[
      !has("standard")?["weights","Inspect the standard cask at the Weighhouse.",8,5.8]:
      !has("tally")?["weights","Read the tally on the Weighhouse table.",12,6]:
      !has("level")?["weights","Re-create the recorded 40 lb reading. Use Interact on the rail casks to load or unload them.",6,12]:["weights","Show Nora the result."],
      !has("release")?["records","Read the release on the Freight Office’s left shelf.",6,5]:
      !has("dispatch")?["records","Read the dispatch book on the Freight Office desk.",17,8]:
      !has("return")?["records","Read the return on the right shelf.",18,5]:["records","Tell Fritz which time conflicts."],
      !has("met")?["guild","Meet Maeve at Carters’ Hall."]:
      !has("lorenz")?["square","Ask Lorenz by the public scales.",51,43]:
      !has("ida")?["toll","Ask Ida at the Quay Office."]:
      !has("board")?["square","Compare the routes on the Market Square board.",53,49]:["guild","Reconstruct the route with Maeve."],
      !has("store_intro")?["warehouse","Ask Niamh about the Warehouse."]:
      has("roll")!==2?["warehouse","Push the rolling cask clear of the platform.",7+Number(has("roll")),10]:
      !has("lever")?["warehouse","Release the platform lever.",5,10]:
      !has("marks")?["warehouse","Look behind the sacks.",7,5.7]:
      !has("rope")?["warehouse","Examine the packing chest.",17,10]:["warehouse","Show Niamh the rope."]
    ];
    cases.forEach((id,i)=>{
      if(has(id)) finished.push({objective:true,text:jobNames[i] + " · " + jobFindings[i]});
      else leads.push({...todo(jobNames[i],i+1,...steps[i]), question:jobQuestions[i]});
    });
    if(!leads.length) {
      if(has("access")) {
        text="Maeve has kept her brother’s dinner warm. His wagon took a road that’s meant to be closed.";
        if(has("complete")) text="The Roads Remember · The guild withdrew its objection. The old road is still carrying freight. Explore at leisure.";
        else if(has("reunion")) main("beer","Present the carter’s account, conflicting records and dispatch label to Greta at the Beer Guild.");
        else if(has("label")&&has("milestone")) main("archive","Take the Lot 17 freight label to Melvin at the Town Archive. Ask what the marks mean.",8,8);
        else if(!has("milestone")) main("wayroad","Search the Old Wayroad. Inspect the ivy-covered direction stone.",32,45);
        else if(!has("crossing")) main("wayroad","Restore the broken goods crossing. Follow the platform’s chain toward the old coaching inn.",36,27);
        else if(!has("rescued")) main("wayroad",has("wreck")?"Speak to Maeve’s brother beside the wreck.":"Clear the enemies from the overturned wagon so Maeve’s brother can get home.",39,11);
        else main("wayroad","Examine the sealed freight arch.",36,7);
      }
      else main("guild","Present all four findings to Maeve at Carters’ Hall.");
    }
  }
  if(has("ticket")&&!has("passenger")) leads.push(has("trunk")?
    todo("The Last Passenger",5,"porter","Return the trunk to Edda at Porter’s Rest."):
    todo("The Last Passenger",5,"coach","Compare the luggage labels at the Old Coach House. Ticket 62, blue stitching.",17,5));
  if(has("passenger")) finished.push({objective:false,text:"The Last Passenger · Edda has the family trunk."});
  const pin=story.get("tracked_side");
  // A completed pin falls back to the first unfinished main objective.
  // A valid manual pin or explicit untrack still wins.
  const active = leads.some(q => q.trackingId === pin) || pin === -1
    ? pin
    : leads.find(q => q.objective)?.trackingId;
  const evidence = journalEvidence.filter(([id]) => has(id)).map(([, line]) => line);
  return {test:true,title:"A Weighty Discrepancy",text,finished,evidence,questPicker:{choices:leads,active}};
}

export function guide(world, room, story) {
  let version = -1;
  let cue, searchCue;
  let arrived = false;

  function target() {
    const {choices, active} = investigation(story).questPicker;
    const job = choices.find(q => q.trackingId === active);
    if (!job) return null;
    if (room.tradePlaza && job.room === "trade_wayroad") {
      return {x:48.5, y:1, label:"North lane west of the Old Coach House", stage:"job:road"};
    }
    const local = job.room === room.id;
    const point = local ? job : room.tradePlaza ? world[job.room].cottage : room.exits[0];
    return {
      x: point.x,
      y: point.y,
      label: local ? job.text : room.tradePlaza ? world[job.room].name : "Return to town",
      stage: (active === 5 ? "side:" : "job:") + active + job.text
    };
  }

  return player => {
    if (version !== story.version) {
      version = story.version;
      const next = target();
      if (!next || !cue || next.stage !== cue.stage || next.x !== cue.x || next.y !== cue.y) {
        arrived = false;
      }
      cue = next;
      searchCue = cue && {...cue, search:true};
    }
    if (!cue || !player) return cue;
    const radius = arrived ? 1.7 : 1.5;
    arrived = Math.hypot(player.x - cue.x, player.y - cue.y) <= radius;
    return arrived ? searchCue : cue;
  };
}
export function marker(npc,story) {
  const name=npc.name.split(" ·")[0], has=id=>story.get("t5_p4_"+id);
  if(name==="Edda"&&(!has("ticket")||has("trunk")&&!has("passenger"))||
     name==="Dieter"&&has("ticket")&&!has("trunk"))return "side";
  if(has("access"))return (name==="Greta"&&has("reunion")&&!has("complete")||
    npc.id==="archive_clerk"&&has("label")&&has("milestone")&&!has("reunion")||
    npc.id==="driver"&&has("wreck")&&!has("rescued"))?"main":null;
  if(!has("case"))return name==="Greta"?"main":null;
  const needed={Nora:!has("weight"),Fritz:!has("records"),Niamh:!has("warehouse"),Lorenz:!has("lorenz"),Ida:!has("ida"),
    Maeve:!has("carter")||story.matches(accessRequirements)&&!has("access")};
  return needed[name]?"main":null;
}

function installExcursion(road,hall,saved){
  const npc=(room,id,name,character,x,y,variants,leaveWhen)=>{
    room.npcs.push({id,name,character:"villager-"+character,x,y,dialogue:id,facing:"south",leaveWhen});
    room.conversations[id]={variants};
  };
  npc(road,"keeper","Gerda · Roadkeeper","elder-woman",42,50,[
    ready(["crossing"],{lines:["Now I can check the drains on the other bank. Thought I’d have to swim."]}),
    {lines:["Coaches stopped. Rain didn’t. I keep the drains clear.","I put warning stakes out by the bridge. Someone keeps pulling them up.",
      "Old ruts have grass in them. See the wet edges on those?"]}]);
  inspect(road,"stone",32,45,"brush aside the ivy",done("milestone","Trade Town ↓     …     IRELAND ↑",jack("Ireland? Somebody knew the way. Why scrape out the distance?")));
  inspect(road,"platform",36,27,"inspect goods platform",
    ready(["crossing"],{lines:["The goods platform sits level with the old stonework."]}),
    {lines:["The goods platform hangs below the broken span. Its chain runs west to the coaching inn, past the freight rail in the yard.",
      {text:"Look closer?",choices:[choice("Follow the chain with your eye.",["A brake in the inn. A loading rail in the yard. Both feed the same weight."]),
        choice("Read the loading instructions.",["Release the brake. Push the yard freight onto the brass pad. Either order."]),choice("Leave it.")]}]});
  inspect(road,"housing",41,29,"inspect counterweight",ready(["crossing"],{lines:["The platform is level."]}),
    ready(["brake"],{lines:["Slack chain. The pan needs a load."]}),ready(["loaded"],{lines:["The pan strains against the brake."]}),
    {lines:["The brake holds fast. The pan hangs empty."]});
  for(const [id,x,y,name,line] of [
    ["bench",13,32,"inspect broken bench","Two bowls and a cup. The mud beside them is still wet."],
    ["fare",16,27,"read timetable","Adult fare · Children half price · Luggage by weight. A notice across tomorrow’s coaches reads ‘Passenger services suspended’. "],
    ["trunk_lid",22,34,"inspect travel trunk","Dust on the luggage racks. A folded shawl waiting in the trunk."],
    ["hoop",30,28,"inspect displaced casks","An Irish cooper’s mark under the hoop. The mud round the staves is fresh."],
    ["scrap",43,8,"inspect torn label","Lot 17 · Empty. A second hand has struck through the destination."]])
    inspect(road,id,x,y,name,{lines:[line.trim()]});
  if(saved.t5_p4_rescued)npc(hall,"driver_home","Maeve’s brother","tradesman",15,11,[{lines:["She was furious. The dinner was lovely."]}]);
  else npc(road,"driver","Carter","tradesman",39,11,[
    ready(["wreck"],done("rescued","Have you come about the barrels?",jack("I've come about you, actually."),"Oh.","That's rather nice.",
      jack("Right, who sent you up a road that’s meant to be shut?"),
      "I was told to turn off the bridge road and take the empty barrels to the old freight arch.",
      "Another wagon was waiting. I was to leave without looking inside. Then the bridge gave way.",
      "I can walk now. I’ll get back to Maeve and give my account.")),
    {lines:["Clear the road first!"]}],"t5_p4_rescued");
  inspect(road,"arch",36,7.35,"examine sealed freight arch",
    ready(["label"],{lines:["The chain is greased. Two sets of wheel tracks end here. The arch is sealed."]}),
    ready(["rescued"],done("label","Fresh grease shines on the lifting chain. The crate bears a discarded label from lot 17.",
      "Two sets of fresh wheel tracks vanish under the sealed arch.",
      jack("Lot 17. Same barrels, same road they say is closed. Melvin might know what to make of this label."))),
    {lines:[jack("The carter first.")]});
}

export function updateRoad(state,story){
  if(story.get("t5_p4_wreck")){
    if(state.enemies.some(e=>e.hp>0))state.enemies=[];
    return;
  }
  const north=state.player.y<19;
  if(north && !state.player.defeated)state.wreckTicks=(state.wreckTicks||0)+1;
  for(const enemy of state.enemies){
    enemy.disabled=!north || enemy.kind==="swarmer" && state.wreckTicks<65;
  }
  if(state.enemies.length && state.enemies.every(e=>e.hp<=0))story.apply(flags("wreck"));
}

// Local schematic. Buildings use their exterior thresholds even when indoors.
export function roadMap(state,story){
  const outside=state.room.wayroad||state.room.tradePlaza;
  const p=outside?state.player:state.room.cottage;
  const road=state.room.wayroad;
  const point=(x,y)=>road?[x*6.5,y*5]:[x*4.2,y*3.45];
  const entries=road?[[36,58,"Town"],[32,45,"Stone"],[42,50,"Gerda"],[16,30,"Inn"],[36,24,"Crossing"],
    ...(story.get("t5_p4_crossing")?[[35,11,"Wagon"],[36,5,"Arch"]]:[])]:
    [[48,4,"North lane"],[27,17,"Beer Guild"],[56,15,"Coach House"],[68,29,"Archive"],[93,29,"Carters"],
     [56,36,"Scales"],[85,41,"Office"],[99,41,"Store"],[53,49,"Market"],[92,67,"Quay"],[56,82,"South"]];
  const [px,py]=point(p.x,p.y);
  const routes=road?"M234 299V130 M234 160H103 M234 251H288":"M235 292V52 M53 59H395 M87 100H400 M42 143H444 M38 190H437 M51 260H435 M149 58V260 M374 58V260 M201 12V230 M307 64V231 M156 231H417";
  const directions = road
    ? story.get("t5_p4_milestone") && milestoneInscription
    : story.get("t5_p4_board") && roadDirections;
  return `<svg viewBox="0 0 470 310" style="width:100%;max-height:55vh;background:#212a24" role="img" aria-label="Local streets, north up">
    ${road?'<rect y="100" width="470" height="30" fill="#385562"/>':""}
    <path d="${routes}" stroke="#8f7a52" stroke-width="7" fill="none"/>
    ${road&&story.get("t5_p4_crossing")?'<path d="M234 130V32" stroke="#8f7a52" stroke-width="7"/>':""}
    ${road&&story.get("t5_p4_shortcut")?'<path d="M234 72H345L364 90V135L396 170L377 215L286 251" stroke="#8f7a52" stroke-width="5" fill="none"/>':""}
    ${entries.map(([x,y,label])=>{const [a,b]=point(x,y);return `<circle cx="${a}" cy="${b}" r="3" fill="#ffc563"/><text x="${a}" y="${b-6}" text-anchor="middle" font-size="14" fill="#ffe4ad" stroke="#212a24" stroke-width="4" paint-order="stroke">${label}</text>`}).join("")}
    <circle cx="${px}" cy="${py}" r="5" stroke="white" stroke-width="2" fill="#008f99"/></svg>${directions ? `<p class="quest-detail">${directions}</p>` : ""}`;
}
