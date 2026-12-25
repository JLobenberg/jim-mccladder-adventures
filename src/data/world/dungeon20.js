// The Thirteenth Hour. The clocks are landmarks as well as progress indicators.
// Anything needed to finish is a mechanism, never a consumable or a random drop.
import { freightFloor } from "./freightFloor.js";
import { kegmasterCellar } from "./claudeBoss1.js";

const id = "dungeon-2-0";
function setFloor({r, plan, device, group}, roomId) {
  r.id = roomId;
  r.dungeon = { id, style: "cellar", completion: "bell_paid" };
  r.completeHint = "The Thirteenth Hour is yours. Explore freely. The clock office north of Bartley has a lift back to the hall.";
  Object.assign(plan, {title:"The Thirteenth Hour", survey:"bell_survey", compactLabels:true, solidCover:true});
  const note = (key,x,y,prompt,...lines) =>
    device(key,x,y,"note",prompt,{control:"chalk",zone:key,lines});
  const watch = (zone,flag,...crew) => {
    const start = r.enemies.length;
    group(zone,...crew);
    r.triggers.push({id:flag,whenDefeated:r.enemies.slice(start).map(e=>e.id),set:{[flag]:true}});
  };
  const rest = (key,x,y) => device(key,x,y,"rest","drink from the spring",{flag:null,control:"rest"});
  return {note,watch,rest};
}

function hall() {
  const floor = freightFloor(1,"I · Borrowed Time",84,68,42,62,[
    ["punch","Clock In",34,54,50,65], ["dial","The Face",32,26,52,44],
    ["watch","Night Watch",5,32,22,47], ["winder","Windlass",7,11,23,23],
    ["secret_pay","Pay Office",5,52,17,61], ["wash","Washhouse",62,39,79,53],
    ["round","Half Pint",59,56,78,66], ["load","The Weight",61,12,79,25], ["loft","Belfry",33,4,51,15]
  ],[
    ["punch","dial",[40,43,44,55]],
    // S-bends into each wing. The high return galleries fold back over these.
    ["dial","watch",[26,38,33,42],[26,38,30,51],[19,47,30,51],[18,43,22,51]],
    ["watch","winder",[9,22,13,33],[9,24,20,28],[16,20,20,33]],
    ["winder","dial",[22,15,30,19],[26,15,30,32],[26,28,34,32]],
    ["watch","secret_pay",[9,46,11,54]],
    ["dial","wash",[51,38,57,42],[54,38,58,51],[54,47,63,51]],
    ["wash","round",[65,52,69,57]],
    ["round","punch",[49,59,54,62],[52,56,55,62],[52,56,60,59]],
    ["wash","load",[73,24,77,40],[63,29,77,33],[63,29,67,40]],
    ["load","dial",[54,17,62,21],[54,17,58,32],[50,28,58,32]],
    ["dial","loft",[40,14,44,27]]
  ]);
  const {r,plan,finish,fixture,device,gate,stairs,posts,breakable,vent} = floor;
  const {note,watch,rest} = setFloor(floor,"bell_hall");
  plan.finishes = {punch:1,round:2,dial:0,winder:2,load:3,secret_pay:1,loft:1};
  plan.bridge = {x:40,y:46,w:4,h:6};
  plan.checkpoint = {flag:"seen_dial",x:42,y:40};
  plan.clock = {x:42,y:35, hands:[{flag:"bell_wound",dx:-1,dy:0},{flag:"bell_weight",dx:1,dy:0}],
    complete:"bell_midnight"};
  r.hint = "Why does the pub clock strike thirteen? Clock in at the lever. A survey on the desk will fill in your floor maps.";
  r.hints = [
    ["bell_midnight","Both hands are lit. Cross north through the clock hall to the belfry stairs."],
    ["bell_wound","East wing · Follow the pipes north. Move the barrel along its rail onto the blue plate."],
    ["bell_weight","West wing · Defeat the Night Watch. Turn the windlass beyond their gate."],
    ["seen_dial","Try either lower side passage. The night watch guards one clock hand. The washhouse leads to the other."],
    ["bell_in","Find both hands of the clock across the bridge."]
  ];
  note("bell_contract",39,58,"read the night contract",
    "‘Shift ends at midnight.’ In smaller ink, ‘Midnight is at Mr McCask’s discretion.’",
    "‘Pull the lever to clock in. Should you ever clock out, tell us how.’");
  device("bell_survey",46,58,"desk","copy the floor plans",{message:"Floor plans copied to the Journal. A few walls look thicker than they should."});
  device("bell_in",44.5,55.5,"lever","clock in",{message:"A timecard punches itself. Jim McCladder. Seventeen years late."});
  gate("turnstile",42,53,4,1,"bell_in","bars","freight");
  posts("barrel",[35.5,63],[36.5,63],[48.5,63],[48.5,62]);
  posts("pillar",[36,32],[48,32],[36,38],[48,38],[37,12],[47,12]);
  note("bell_face",37,28,"read the clockmaker’s plate",
    "‘West winds the spring. East hangs the weight. Together they bring on midnight.’",
    "‘Enter by the lower passages. The upper doors release from the other side.’");
  rest("bell_spring",47,28);
  gate("midnight",42,24,4,1,"bell_midnight","bars","boss");
  r.rules.push({flag:"bell_midnight",when:{bell_weight:true,bell_wound:true},message:"Midnight strikes. The north gate in the clock hall rises."});
  watch("watch","bell_watch",["grunt",16,41],["shambler",10,37],["brewhand",16,35]);
  gate("watch_gate",11,30,4,1,"bell_watch","bars","freight");
  gate("watch_arch",18,30,4,1,"bell_watch","bars","freight");
  posts("barrel",[6.5,38],[6.5,39],[7.5,38],[20.5,36],[20.5,37],[8.5,21]);
  breakable("bell_lunch",7.5,39,"barrel","pub_pretzel");
  note("bell_roll",19,44,"read the watch rota","‘No one goes north till the watch is dead.’ Three names. All ticked. In pencil.");
  // A scuffed bookshelf and a lever tip in the same sightline.
  gate("library",10,48,2,1,"bell_books","crack");
  fixture("chain",10,47);
  device("bell_books",7.5,45,"hint","tug the loose chain",{message:"A bookshelf slides aside to the south."});
  device("bell_pay",9,55,"chest","collect back pay",{bundle:["iron_band","pub_pretzel"],coins:17});
  note("bell_stub",14,56,"read a torn payslip","‘To Melvin. Seventeen years’ overtime. Paid in full to next of kin.’ The signature’s torn off.");
  device("bell_wound",14,15,"crank","wind the long hand",{message:"The west hand catches. The gallery east of here leads straight back."});
  fixture("wheel",14,13,"bell_wound",{size:4});
  posts("vat",[9,14],[20,14],[20,21]);
  gate("west_cut",31,30,1,4,"bell_wound");

  // A side bet. Ignore the taproom entirely, or clear it for supplies and
  // a back way to the starting desk if the survey was missed.
  watch("round","bell_tab",["lobber",74,61],["swarmer",65,61],["swarmer",68,63]);
  gate("bar_tab",51,60.5,1,3,"bell_tab");
  posts("vat",[62,63],[72,58],[72,63]);
  device("bell_snacks",61,59,"chest","claim the kitty",{when:{bell_tab:true},
    lockedMessage:"The house still has a bet on the chickens.",bundle:["pub_pretzel","fresh_foam_refill"],coins:5});
  note("bell_bet",76,62,"read the odds","‘Two to one on the chickens.’ Underneath, a little muddy footprint and ‘Double it.’");
  r.rules.push({flag:"bell_bar",when:{bell_tab:true},message:"The house loses. The west hatch slides back to Clock In."});
  posts("vat",[64,41],[70,41],[74,51],[77,42],[74,14],[66,14]);
  posts("barrel",[72,49],[73,49],[63,51],[77,46]);
  note("bell_plumber",65,48,"read the plumber’s bill","‘Valve on the far side of the vats. Labour, two coins. Finding the valve, twenty.’ — Flushmore");
  device("bell_dry",76,48,"lever","bleed the steam pipes",{message:"The pipes to the north fall silent."});
  for (const [x,y,offset] of [[65,36,0],[69,31,60],[75,34,100],[75,27,20]]) vent(x,y,"bell_dry",offset);
  r.blocks = [{id:"bell_cart",x:73,y:19,dx:-1,dy:0,steps:5}];
  r.plates = [{x:68,y:19,flag:"bell_weight",requires:"block"}];
  note("bell_rail",69,15,"read the cooper’s instructions","‘The clock needs a weight. The barrel will do. Push it west, one notch at a time.’");
  gate("east_cut",53,30,1,4,"bell_weight");
  r.rules.push({flag:"bell_return",when:{bell_weight:true,bell_wound:false},message:"The east hand catches. The west passage leads back to the clock."});
  breakable("bell_foam",76,15,"barrel","fresh_foam_refill");
  fixture("engraving",42,12);
  note("bell_ledger",36,8,"read the clock log","‘11.59. Sent the lads home.’ Below it, in a different hand, ‘Which home? Mine’s a post office now.’");
  stairs("Down",42,7,{room:"bell_works",x:40,y:57},{bell_midnight:true});
  return finish([59,62,61,66],[61,64,64,66],[74,56,78,59],[75,64,78,66],[32,26,35,28],[49,26,52,28],[32,42,36,44],[48,42,52,44],
    [5,32,8,35],[20,32,22,34],[7,11,10,13],[61,12,64,16],[77,12,79,15],
    [62,39,63,44],[68,44,72,46],[75,50,79,53],[33,4,37,6],[47,4,51,6]);
}

function works() {
  const floor = freightFloor(2,"II · After Hours",80,68,40,57,[
    ["well","The Well",32,53,48,65], ["hour","Turntable",30,32,50,48],
    ["spindle","Pendulum",4,25,18,42], ["brake","The Brake",9,12,24,21],
    ["toll","Toll House",57,13,75,27], ["coil","The Coil",62,35,77,49],
    ["secret_rest","Break Room",4,53,16,64], ["secret_time","Lost Time",63,56,75,63], ["choir","The Chimes",29,12,51,24],
    ["descent","Last Call",34,2,46,7]
  ],[
    ["well","hour",[38,47,42,54]],
    ["well","secret_rest",[26,56,33,59],[24,52,27,59],[19,52,25,55],
      [19,52,22,64],[15,61,20,64],[15,55,20,58]],
    ["hour","spindle",[22,38,31,42],[22,38,26,49],[7,45,26,49],[7,41,11,46]],
    ["spindle","brake",[12,20,16,26]],
    ["brake","hour",[20,20,24,30],[20,26,35,30],[31,26,35,33]],
    ["hour","coil",[49,38,56,42],[53,38,57,53],[53,50,66,54],[62,48,66,51]],
    ["coil","toll",[70,26,74,36],[59,29,74,33],[59,26,63,33]],
    ["toll","hour",[52,18,58,22],[52,18,56,30],[45,26,56,30],[45,26,49,33]],
    ["coil","secret_time",[71,48,73,57]],
    ["hour","choir",[38,23,42,33]],["choir","descent",[38,6,42,13]]
  ]);
  const {r,plan,finish,fixture,device,gate,stairs,posts,breakable,vent} = floor;
  const {note,watch,rest} = setFloor(floor,"bell_works");
  plan.finishes = {hour:0,spindle:3,choir:1,coil:2,secret_time:1,well:2};
  plan.checkpoint = {flag:"seen_hour",x:40,y:45};
  plan.finalCheckpoint = {flag:"seen_choir",when:{bell_released:true},rect:[29,12,51,24],x:40,y:22};
  r.hint = "Turn the clock’s hand with the crank. Only the gate it points to will open. Look for two catches in the side wings.";
  r.hints = [
    ["bell_song","Follow the chimes north. Take the stairs to the Kegmaster’s cellar."],
    ["seen_choir","The marks in the choir tell the night shift’s story. Press the four objects in order."],
    ["bell_released","Both catches are free. Point the hand north at the turntable and head into the choir."],
    ["bell_brake","Turn the hand east. Clear the Toll House beyond the coiled passage."],
    ["bell_toll","Turn the hand west. Follow the pendulum tracks to the brake beyond."]
  ];
  stairs("Up",40,62,{room:"bell_hall",x:42,y:11});
  rest("bell_well",35,56);
  // Reading both torn slips pays off even if Jim found the lower half first.
  gate("payroll",29,57.5,1,3,"bell_forgery");
  r.rules.push({flag:"bell_forgery",when:{read_bell_stub:true,read_bell_kin:true},
    message:"The slips fit! A lock clicks west of the Well."});
  note("bell_payroll",33.5,59.5,"inspect the payroll slot","‘Staff only. Present both halves of your payslip.’ A bookcase and a cracked stone are scratched below.");
  device("bell_bonus",7,56,"chest","open the union fund",{bundle:["pub_pretzel","fresh_foam_refill"],coins:34});
  note("bell_pension",12,61,"read Melvin’s appeal",
    "‘Dear Bartley, being dead is hardly grounds for deducting all my living expenses.’",
    "‘Appeal denied. Postage deducted.’");
  posts("barrel",[5,62],[6,62],[14,54]);
  posts("vat",[10,57],[10,60]);
  note("bell_docket",45,56,"read the brewer’s diary","‘I’ve seen McCask bottle a whole hour. He sells it back to us on Sundays.’");
  posts("pillar",[34,62],[46,62],[33,36],[47,36],[33,45],[47,45]);
  plan.clock = {x:40,y:40,hands:[
    {flag:"bell_west",dx:-1,dy:0},{flag:"bell_north",dx:0,dy:-1},{flag:"bell_east",dx:1,dy:0}
  ]};
  // The hand can only be turned at the centre, well clear of all moving gates.
  // Every spoke can be walked back. Both outer routes also unlatch a bypass.
  device("bell_hand",40,40,"crank","advance the clock hand",{control:"dial",stops:[
    {gate:"bell_west",message:"Nine · The west gate opens towards the Pendulum."},
    {gate:"bell_north",message:"Twelve · The north gate opens towards the Chimes."},
    {gate:"bell_east",message:"Three · The east gate opens towards the Toll House."}
  ]});
  note("bell_directions",44,45,"read the dial",
    "‘Go where the hand points. Brake to the west, toll to the east. Both before twelve.’",
    "‘Turn the crank again to change gates. The brake stops the steam at the Toll House.’");
  gate("west_hand",28,40,1,4,"bell_west");
  gate("east_hand",51,40,1,4,"bell_east");
  gate("north_hand",40,31,4,1,"bell_north","bars","iron");
  gate("choir_latch",40,25,4,1,"bell_released","bars","boss");
  note("bell_latch",41,28,"inspect the two catches","The left chain runs to the brake. The right bears the seal of the toll collectors.");
  r.rules.push({flag:"bell_released",when:{bell_brake:true,bell_toll:true},message:"Both catches release. Point the clock hand north."});
  gate("brake_cut",33,31,4,1,"bell_brake","bars","wood");
  gate("toll_cut",47,31,4,1,"bell_toll","bars","wood");
  for (const [y,offset] of [[37,0],[33,96],[29,0]])
    plan.carts.push({x:5,end:17,y,period:192,offset,off:"bell_brake"});
  note("bell_warning",15,40,"read the warning","‘When the brass rails flash, let the carts pass. We can replace a man. We can’t replace a cart.’");
  fixture("wheel",15,15,"bell_brake",{size:7});
  device("bell_brake",19,16,"lever","throw the brake",{message:"The western catch lifts. The carts and the eastern steam lines fall quiet."});
  note("bell_hook",11,18,"read the hoist log","‘First the hook took hold. Then the cask left the floor. I was still in it.’");
  posts("vat",[11,14],[22,14],[65,37],[74,47],[75,47]);
  device("bell_food",22,23,"chest","open the lunch tin",{bundle:["pub_pretzel","fresh_foam_refill"]});

  // An inner cut through the coil hides behind a rack of breakable casks.
  for (let i=0;i<3;i++) breakable("bell_coil_"+i,69.5+i,41.5,"barrel",i===1?"pub_pretzel":null);
  posts("barrel",[64,47],[75,37],[75,38],[65,24],[66,24]);
  for (const [x,y,offset] of [[72,31,20],[61,31,100],[67,21,45]]) vent(x,y,"bell_brake",offset);
  watch("toll","bell_toll",["grunt",64,19],["lobber",71,16],["swarmer",60,23],["shambler",70,23]);
  note("bell_tariff",59,16,"inspect the toll book","‘Turn the wheel to lift the load. Ring the bell only when the floor is clear.’");
  r.rules.push({flag:"bell_receipt",when:{bell_toll:true,bell_brake:false},message:"The toll is paid. The west passage curves back to the dial."});
  device("bell_tips",69,16,"chest","raid the tip jar",{when:{bell_toll:true},lockedMessage:"The collectors are watching.",bundle:["pub_pretzel"],coins:7});
  gate("seam",72,51,2,1,"bell_tunnel","crack");
  fixture("chain",72,49);
  r.plates = [{x:70.5,y:41.5,flag:"bell_tunnel"}];
  r.rules.push({flag:"bell_draft",when:{bell_tunnel:true},message:"The cracked wall south of the barrels gives way."});
  note("bell_tracks",65,39,"read a smuggler’s scrawl","‘Shift the barrels and stand where the middle one was. Mind the draught.’");
  device("bell_time",66,57,"chest","open a stopped clock",{bundle:["oak_stave","fresh_foam_refill"],coins:13});
  note("bell_kin",72,58,"unfold a scrap of payslip","‘Next of kin, M. McCask.’ The M has been carefully changed to a B.");

  plan.sequence = {flag:"bell_song",prefix:"ring_",order:["hook","cask","wheel","bell"],
    response:"A brass stud lights up.",miss:"A dull clunk. Start again. The night porter left a verse by the pillars.",
    hint:"The porter’s order is hook, cask, wheel, then bell.",
    solved:"Thirteen strokes. The stairs beyond the north gate are open.",sealed:"The last note is still hanging in the air."};
  for (const [symbol,x] of [["wheel",32],["bell",37],["hook",43],["cask",48]])
    device("ring_"+symbol,x,16,symbol,"press the "+symbol,{control:"sequence",symbol});
  fixture("sockets",40,18,"bell_song_step");
  posts("pillar",[32,21],[48,21]);
  note("bell_verse",35,21,"read the porter’s verse",
    "‘A claw of iron. A belly of oak. A circle of spokes. At last I spoke.’",
    "‘The hook caught the barrel. The wheel hauled it up. Only then did I ring for the porter.’");
  rest("bell_choir",45,21);
  gate("last_call",40,10,4,1,"bell_song","bars","boss");
  stairs("Down",40,4,{room:"bell_cellar",x:17,y:27},{bell_song:true});
  return finish([32,53,34,56],[46,53,48,56],[30,46,34,48],[46,46,50,48],
    [4,25,9,27],[9,12,12,13],[57,13,61,15],[72,13,75,15],
    [67,38,73,41],[67,43,73,45],
    [29,12,33,14],[47,12,51,14],[29,22,32,24],[48,22,51,24]);
}

function cellar() {
  const floor = kegmasterCellar([["office","Clock Office",9,1,25,6]],[["cellar","office",[15,5,19,8]]]);
  const {r,plan,stairs,device,gate} = floor;
  const {note,rest} = setFloor(floor,"bell_cellar");
  r.name = "III · Closing Time";
  plan.finishes.office = 1;
  r.lights = r.lights.filter(([x])=>x!==17);
  r.playerStart = {x:17,y:27};
  r.hints = [["cb1_done","The office north of Bartley is open. Ring the timekeeper’s bell to clock out."]];
  stairs("Up",17,29,{room:"bell_works",x:40,y:6.5});
  rest("bell_last",20.5,28);
  gate("office",17,6.5,4,1,"cb1_done","bars","wood");
  device("bell_paid",17,3,"bell","clock out",{when:{cb1_done:true},set:{schnitzel_coin:{add:13}},
    message:"The Thirteenth Hour · Complete! Jim gets his hour back. And thirteen coins for working through lunch."});
  device("bell_coffer",12,3,"chest","open Bartley’s strongbox",{bundle:["cellar_apron","pub_pretzel"],coins:13});
  note("bell_epilogue",20,3,"read Jim’s timecard","‘Reason for leaving early?’ In Jim’s hand, ‘I was thirsty an hour ago.’");
  device("bell_lift",23,3,"lift","ride the lift to the clock hall",{when:{bell_paid:true},lockedMessage:"Clock out at the bell first.",to:{room:"bell_hall",x:42,y:35}});
  return r;
}

export const dungeon20 = {
  id, label:"Dungeon2.0", start:"bell_hall", rooms:[hall(),works(),cellar()],
  initial:{mug_tier:3,cb1_free:true,bell_west:true},kit:{pub_pretzel:2,water:2,hops:2}
};
