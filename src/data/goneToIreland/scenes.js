// Selected beats from the four public scripts. Effects commit only at a
// scene boundary, so retrying a puzzle or resuming a page never skips a lead.
import { prologueScenes, prologueNext } from "./prologue.js";
import * as L from "./lines.js";
import { wayScenes } from "./countryRoad.js";
import { option as ask, leave, safe, nextScene } from "../test5/scenes.js";
import { needsTally } from "../test5/emptyRun.js";

const jim=text=>["Jim",text], mel=text=>["Melvin",text], read=text=>["",text];
const farty=text=>["Mr. Farty Pants",text];
export const dryTapVoiceScenes=["publican","gi_asking","gi_address","gi_handwriting"];
// The original four scenes have fixed captions; follow-ups may vary with
// quest progress, so the voice manifest enumerates each exact spoken variant.
export const dryTapFollowupScenes=["gi_lunch","gi_slate","bar","guild","later_guild","waters","notes","member","minutes"];
export const fartyVoiceScenes=["entrance","pies","friends","gi_casks"];
export const memoryVoiceScenes=["nest","gi_coat","gi_wet","gi_oak","gi_wait","gi_letter"];
export const lateCompanyVoiceScenes=["brew","supper"];
export const voiceScene=id=>id==="meeting"||dryTapVoiceScenes.includes(id)||dryTapFollowupScenes.includes(id)||fartyVoiceScenes.includes(id)||memoryVoiceScenes.includes(id)||lateCompanyVoiceScenes.includes(id)?id:null;
export const letters=["gi_env1","gi_env2","gi_env3","gi_env4","gi_truth","gi_oak"];
export function script(id,base,g) {
  const book={};
  function add(key,rows,set,next,choices,cancel=false){book[key]={rows,set,next,choices,cancel};}
  function retry(key,row,next){add(key,[row],null,next);}
  const when=(flag,row)=>g(flag)?[row]:[];
  for(const [id,text] of Object.entries({gi_visitor:"A second place set at the table.",gi_kettle:"The kettle’s on.",gi_recipe:"Gravy. Serves six or one Mr. Pants.",gi_bark:"Only the nail left.",gi_early:"Check the weights and the oak north of the logging camp. Then talk to Nessa.",gi_visit:"Peg’s at the Meadow Cottage.",gi_supplies:"Hops at the camp. Water at the spring. Best get both."}))add(id,[read(text)]);
  if(id==="entrance"){
    const rows=base.entrance.rows.slice();
    rows[0]=farty("Visitors! Come in, come in! Mind the pies!");
    rows[5]=jim("Do that again and it’ll be Mr. Banjaxed by the time I’m through with ye!");
    return {...base.entrance,rows};
  }
  if(id==="pies"){
    const rows=base.pies.rows.slice();
    rows[3]=jim("See this seal? Kept it off a pint a hooded fella gave me in Ireland. Next I knew, I was in a cell.");
    rows[4]=farty("Granny’s hare. In Ireland, you say? Here, lad, mind the short leg.");
    return {...base.pies,rows};
  }
  if(id==="north_road")return {...base.north_road,rows:[
    farty("I’ve a petition to put to the brewers in Trade Town. For Granny’s sake. Will you come along, Jim?"),
    jim("Aye. That brew didn’t get me home. But follow the freight and we might find where they took the lads."),
    ...base.north_road.rows.slice(2)
  ]};
  add("meeting",[...L.hedge,...L.hand],{...base.meeting.set,gi_hedge:true});
  add("gi_kindness",[read("A saucer of stout on every wall. On the last one, a note. FOR THE IRISH."),...L.kindness],{gi_peg:true});
  add("gi_kitchen",[
    ...when("tr_custom",jim("A light left burning means you’re expected. I read that on a stone.")),
    ["Peg","That stool’s Colm’s. He’d sit out there with two spoons and one dinner. Always found somebody for the other spoon."]]);
  add("gi_stool",[...when("tr_hen",jim("You again? I held the door for you!")),read("C. HALLORAN. One leg is wedged level with a brass disc.")]);
  add("publican",L.county,null,null,[ask("Just my name and the pub.","gi_address"),ask("The whole story. There was a horse.","gi_address",{gi_told_horse:true}),ask("Who’s asking?","gi_asking")]);
  add("gi_asking",[["Gentleman","The ledger."]],null,"gi_address");
  add("gi_address",[...when("gi_told_horse",read("He writes HORSE and underlines it.")),
    jim("Jim McCladder. My usual pub in Ireland. Here, I’ll write it down."),
    ["Gentleman","I haven’t time for fairy-tale talk, sir. And how are you spelling that?"],jim("The way it sounds."),
    ["Gentleman","Thank you. That’s a new one to me."],read("The ledger snaps shut. Nobody breathes till he’s gone.")],{gi_tap:true});
  add("gi_handwriting",[...L.handwriting,["Publican","Somebody left a parcel on the collection shelf. For whoever knows where a stamp goes. Try my sister’s postcard if you’re stuck."]],{gi_brief:true});
  add("gi_parcels",[read("Beside the shelf, a postcard. Stamp in the top right. ‘This is how you do it, you eejit.’")],null,null,
    ["Bottom left · To whom it concerns","Top left · A genuine parcel","No stamp · Gravy","Top right · No hurry"].map((text,i)=>ask(text,["gi_brick","gi_sorry","gi_lunch","gi_slate"][i])),true);
  retry("gi_brick",read("A brick, with the compliments of the Commission."),"gi_parcels");
  retry("gi_sorry",read("The same sort of brick. This one says SORRY."),"gi_parcels");
  retry("gi_lunch",["Publican","That’s my lunch."],"gi_parcels");
  add("gi_slate",[...L.parcel,...when("ev_round",jim("The freight list! She copied it on the backs. I read her round book.")),...L.slate],
    {gi_post:true,gi_slate:true,co_publican:true});
  add("gi_toast",L.toast,null,null,[ask("To the potato!","gi_mike"),ask("To the man who taught you.","gi_letter1"),leave],true);
  retry("gi_mike",["Mike McGurk","I’d sooner drink to the drought."],"gi_toast");
  add("gi_letter1",[read("Both pints come up. Jim gets the envelope free. He leaves his own glass raised a moment longer."),read("THU. EMPTY 40. Same every week. Beside the stamp, THEY.")],{gi_env1:true});
  add("gi_pipe",L.pipe,{gi_env2:true,gi_cough:true});
  add("gi_gravy",L.gravy,{gi_env3:true});
  // The visible fence by the nest replaces an unrendered scarecrow. The hat
  // and its optional letter remain a second inspection, not a progression gate.
  const coat=[read("There’s a decent coat hanging on the fence beside the nest, like a scarecrow. A bus ticket in the pocket. Single."),
    mel("What’s a bus?"),jim("A sort of rumour. That’s Fintan Daly’s coat. He owes me a fiver."),
    read("Jim checks the other pocket. It’s not in it."),jim("First Nora and Dinny. Then himself and Small Eamon. I made a joke about the fairies."),
    mel("Perhaps the book remembers him as well.")];
  add("nest",[...base.nest.rows,...(!g("gi_coat")?coat:[])],{...base.nest.set,gi_coat:true},base.nest.next,base.nest.choices,base.nest.cancel);
  add("gi_hat",[read("A paper hat folded from an envelope on the fencepost. The stamp’s in the top right. Twelve hens are watching it.")],null,null,
    [ask("Give him a cabbage.","gi_coat"),...(g("gi_env3")?[ask("Give him the roofer’s bill.","gi_coat")]:[]),leave],true);
  add("gi_coat",[read("Under the hat, MON. EMPTY 19. (Barked.) DOWN. The hens keep their distance."),
    ...(!g("gi_coat")?coat:[])],{gi_env4:true,gi_coat:true});
  add("gi_frame",[read("Six stamps fit the six windows. THEY WRITE IT DOWN BEFORE HAND."),mel("She always said the round only made sense if you did it in order."),
    read("Under the last stamp, in tiny writing. FRIDAY — NEXT WEEK’S LOADS. CHECK THE BOOK BETWEEN THE CHAINS.")],{gi_frame:true});
  add("gi_dermot",[["Dermot","Course I’m home. Same way I went. By barrel."],jim("I’ll have whatever he’s having.")],{gi_dermot:true});
  wayScenes(add,g);
  // Village investigation: two register pages, a wall notice, three clerk's things.
  add("gi_clerk",[g("gi_finding")||g("t5_leaf")>=4?L.clerk[0]:mel("A clerk would keep these in order."),...L.clerk.slice(1)],{gi_inspect:true});
  if(!g("co_route")){
    const leaf=Number(g("t5_leaf")), menu=base.desk_menu;
    const review=leaf?[ask("Review records","review_leaves")]:[];
    book.desk_menu={...menu,choices:[
      leaf===0?ask("Match Granny’s number","inward"):leaf===1?ask("Turn to the house’s outward book","outward"):ask("Read the warrant","gi_warrant"),
      ...review,ask("Close",null)]};
  }
  if(base.warrant)add("gi_warrant",base.warrant.rows,null,"desk_menu");
  add("gi_notice",[read("Pinned by the Commission. Great Freight Lift • permanently inoperable. Final inspection • tomorrow."),
    jim("He’s found out tomorrow that it didn’t work today."),["Mayor McWuzzle","No, that’s just as bad."]],{gi_finding:true});
  add("gi_pointNotice",[["Mayor McWuzzle","If it’s the lift you want, read what Coddington’s pinned on my wall first."]]);
  add("gi_coatCheck",[read("A coat on its hook. His scarf’s still in the sleeve."),jim("Nobody who’s ever been to Ireland would go without a coat.")],{gi_hook:true});
  add("gi_absences",[read("ABSENCES. GONE TO IRELAND. D. Pell, 14 May. Then the clerk, C. Halloran, Bishop (dog), B. Tansey, post."),
    ...when("tr_read",mel("C. Tully. Back for supper. No stamp. At least his letter got through."))],{gi_names:true});
  add("gi_docket",[read("One rubber stamp, GONE TO IRELAND. A docket in the lid. With the compliments of the Commission. Delivered 7 May.")],{gi_date:true});
  const seen={book:g("gi_names")||g("gi_clerk"),docket:g("gi_date")||g("gi_clerk"),coat:g("gi_hook")};
  const things={book:"The absence book",docket:"The stamp docket",coat:"The clerk’s coat"};
  const held=Object.keys(things).filter(k=>seen[k]);
  if(held.length<2)add("gi_compare",[["Mayor McWuzzle",seen.book?"A book of names. Very sad. What else is there on his desk side of the room?":
    seen.docket?"That came with my stamp. What have you got to set beside it?":"Have a look at what he left. The book, the stamp box, anything."]]);
  else add("gi_compare",[["Mayor McWuzzle","Show me, then. What’s the first thing?"]],null,null,
    [...held.map(k=>ask(things[k],"gi_first_"+k)),leave],true);
  for(const first of held){
    add("gi_first_"+first,[["Mayor McWuzzle","And what goes beside it?"]],null,null,
      [...held.filter(k=>k!==first).map(k=>ask(things[k],[first,k].includes("coat")?"gi_wrong":"gi_answer")),leave],true);
  }
  retry("gi_wrong",["Mayor McWuzzle","It’s a sad coat. It doesn’t tell me when anything happened."],"gi_compare");
  add("gi_answer",[read("Jim lays the docket beside the first name in the book."),...L.mayor,jim("I’ve seen the beds they put people in.")],{gi_absences:true},"route");
  add("route",[farty("With the public lift we can move our own goods. Coddington’s notice says it’s finished. I’ll lodge an objection."),
    jim("So we fix the lift, fetch Granny’s jug and brew the Hare. And see who else has gone down on it."),
    ...base.route.rows.slice(2),["Mayor McWuzzle","Empty loads pass free. Try Odo at the southern fork in the Rotten Woods."],
    mel("The card said M. The oak, dry side. I should like to see that.")],{co_route:true});
  add("gi_weigh",L.weigh,{gi_odo:true,t5_dray:true});
  add("gi_dial",[["Odo","An empty’s twelve stone. Give the rims a knock. CLANG. Twelve stone."]],
    null,null,Array.from({length:3},(_,i)=>ask("Weigh cask "+(i+1),"gi_knock"+i)),true);
  for(let i=0;i<3;i++){
    // Old saves have up to three counted casks across two banks. If all
    // three have been counted already, any knock must let the scene finish.
    const k="gi_test"+i,count=Number(g("gi_knocks"));
    if(count>=3||(!g(k)&&count>=2))add("gi_knock"+i,[read("The needle jumps to twenty-two.")],{[k]:true,gi_knocks:3},"gi_trudi");
    else if(g(k))retry("gi_knock"+i,mel("Twelve. I’ve a feeling we’ve met this barrel."),"gi_dial");
    else add("gi_knock"+i,[read("CLANG. Twelve stone. "+(count+1)+" different casks tried.")],{[k]:true,gi_knocks:count+1},"gi_dial");
  }
  add("gi_trudi",L.trudi,{gi_trudi:true});
  add("gi_ledger",L.ledger,{gi_ledger:true,gi_spoon_seen:true});
  add("water",[...L.soup,...(g("round_vessel")?[["Otherworld Custodian","One bottle. You have found the jug. Good."],...base.water.rows.slice(1,-1)]:base.water.rows.slice(0,-1)),
    mel(g("round_hops")?(g("co_manifest")?"That’s the ingredients. Back to Farty’s kettle.":"That’s the ingredients. We can sort the brew after we follow the freight."):"Hops at the logging camp, whenever we’re ready.")],base.water.set);
  add("hops",[...base.hops.rows.slice(0,-1),jim(g("round_water")?(g("co_manifest")?"Water and hops. Now for Farty’s kettle.":"Water and hops. Now let’s see who’s down there."):"Spring water when we pass the shrine.")],base.hops.set);
  // The tasting side job points toward the freight route, not a shopping list.
  if(["dispute","why"].includes(id)&&g("co_route"))return {...base[id],choices:base[id].choices.map(c=>c.next==="early"?{...c,next:"late"}:c)};
  add("gi_tree",[read("Three trunks. A tin box marked M. is nailed low on the dry side. Mushrooms like the damp.")],null,null,
    [ask("Search the moss and mushrooms","gi_wet"),ask("Look under the bare roots","gi_oak"),leave],true);
  retry("gi_wet",mel("You’d need a boat to sit there."),"gi_tree");
  add("gi_oak",L.oak,null,null,[ask("Give him a minute.","gi_minute"),ask("Are you all right?","gi_wait")]);
  add("gi_minute",[read("Jim looks at another tree. Farty comes and looks at it with him. It’s a very ordinary tree.")],null,"gi_letter");
  add("gi_wait",[mel("I will be. I’d like to do it over here, if that’s all right.")],null,"gi_letter");
  add("gi_letter",[mel("I’d thought, you see, that perhaps nobody had noticed."),read("MELVIN. An empty’s twelve stone. Check me? B.T. Beside the stamp, HAND."),
    read("12. 12. 23. 12. 21. 12. 19. 12."),mel("She’s added it perfectly."),jim("So what’s wrong with it?"),mel("Nothing’s wrong with the sum, Jim. It’s the empties that are wrong.")],{gi_oak:true});
  add("gi_sums",L.sums,null,null,[ask("Potatoes.","gi_spuds"),ask("A very large cheese.","gi_cheese"),ask("A lad of about twenty.","gi_people")]);
  retry("gi_spuds",mel("I’ve met Mark’s potatoes. They’re quieter."),"gi_sums");
  retry("gi_cheese",farty("Oh, I do hope so."),"gi_sums");
  add("gi_people",[...when("gi_dermot",jim("By barrel. Dermot TOLD me.")),jim("Those barrels could carry a man up this road in daylight. Nobody counts an empty."),
    mel("I didn’t count them either. It was my book, once."),jim("You were dead, Melvin."),mel("That’s no excuse.")],{gi_people:true});
  add("carter",L.nessa,null,null,[ask("To find Colm Halloran.","gi_cart"),ask("Say nothing.","gi_cart",{gi_listened:true})]);
  add("gi_cart",[["Nessa","He rode on my tailboard. Used to wait for me on that stool. He went to lift down an empty and it wouldn’t lift."],
    ["Nessa","‘There’s somebody in this one,’ he said. He thought he was being funny."],["Nessa","I told Peg it was ‘Ireland’. She was so good about it, I couldn’t stick it."],
    ...when("gi_listened",["Nessa","You’re the first that didn’t tell me it wasn’t my fault."]),["Nessa","You’d best see her at the Meadow Cottage."]],{t5_carter:true});
  add("gi_truth",[...L.peg,...when("gi_spoon_seen",jim("One’s on a nail at Odo’s gate.")),...when("read_five",jim("Somebody dug a tunnel with a spoon in Room Five.")),
    jim("I reckon that spoon puts him on the same road as me. There’s a locked house beyond the arch."),["Peg","Is he well?"],jim("I wish I knew."),["Peg","You’ll tell me if you hear?"],
    jim("I will."),["Peg","Good. Now, the letter."]],null,null,
    [ask("I’ll bring him home.","gi_promise"),ask("I can’t promise you he’ll be home.","gi_honest")]);
  add("gi_promise",[["Peg","Don’t say it unless you mean it."],jim("I mean it. I don’t know that I can. They’re two different things.")],{gi_promise:true},"gi_plate");
  add("gi_honest",[["Peg","No. Thank you for not."]],null,"gi_plate");
  add("gi_plate",[["Peg","Would you read it to me? My eyes aren’t what they were."],mel("I could do it. I’ve a feeling I used to."),
    mel("‘Mam. I’m grand. The food’s not bad. I dug a hole, don’t ask. I’ve signed something, and they’ve given me an apron.’"),
    mel("‘If I’m late, put a plate over the plate. Colm.’"),read("On the table there’s a plate over the plate. There has been for two summers."),
    ["Peg","I’ll sit up, so. That bit of brass is under the stool. Nessa thinks I don’t know. Tell her the kettle’s on."]],{gi_truth:true});
  add("take_brass",[base.take_brass.rows[0],jim("Notch down. Best take it to Nessa.")],{t5_brass:true});
  add("gi_road",L.road,{gi_ride:true});
  add("stamp",[...L.spoon,["Odo","Notch down for empties. Mind the handle."]],null,null,base.stamp.choices,true);
  add("empty_stamp",[base.empty_stamp.rows[0],["Odo","I’ve to put down what you weigh."],read("He licks the pencil. He doesn’t write anything."),
    ["Odo","What are you called?"],read("JIM McCLADDER. MR. PANTS. MELVIN. The first line with nothing in the weight column."),
    ...base.empty_stamp.rows.slice(1),["Nessa","I’ll take Trudi round the west road."],["Odo","What’ll I put?"],["Trudi","Put mother of the bride."]],{t5_empty_run:true,gi_spoon:true});
  const offer=base.offer.rows;
  add("offer",[...offer.slice(0,9),["Company representative","And any envelopes you may have picked up on the way."],jim("What envelopes?"),["Company representative","I’m only told what to ask for, sir."],...offer.slice(9)],base.offer.set);
  add("gi_mouth",L.mouth,{gi_door:true});
  add("gi_lids",L.lids,{gi_lids:true});
  add("gi_board",[...L.board,...base.desk.rows],{gi_board:true});
  add("gi_caps",L.caps,{gi_caps:true,gi_cards:true});
  add("gi_casks",[...L.casks,...when("ev_rota",jim("Three fresh beds in the new wing. I saw them."))],{gi_casks:true});
  add("gi_book",[...L.book.slice(0,6),...when("gi_frame",jim("They write it down beforehand. She told us.")),...L.book.slice(6)],null,null,
    [ask("Cross it out.","gi_cross"),ask("Write their names in.","gi_names"),ask("Tear it out.","gi_tear")]);
  for(const [i,[key,line]] of [[ "gi_cross",mel("One line through all three. I don’t think they’ve a column for that.")],
    ["gi_names",farty("Jim McCladder, Melvin, Mr. Pants… Put ‘cook’.")],["gi_tear",jim("They’ll have to go straight to Friday.")]].entries())
    add(key,[line,jim("I’ve been delivered once. I’ll not be delivered twice.")],{gi_thursday:i+1,gi_book:true});
  add("gi_song",L.pipeSong,{gi_moved:true});
  prologueScenes(add,g);
  return book[id];
}

export function next(state,story) {
  if(!safe(state))return;
  if(state.room.ireland)return prologueNext(state,story);
  const {room,player:p}=state,g=story.get;
  const auto=nextScene(state,story);
  if(room.id==="dry_arrival" && g("co_seal")&&!g("gi_peg")&&p.y<8&&p.x<32)return "gi_kindness";
  if(auto==="publican"&&g("gi_tap"))return;
  if(room.id==="dry_forest"&&g("gi_trudi")&&g("gi_oak")&&!g("gi_people"))return "gi_sums";
  // Test 6 can follow the people before collecting the family’s ingredients.
  // Use the same representative, location, and durable scene flag as Test 5.
  if(!auto&&room.id==="dry_forest"&&g("co_route")&&!needsTally(g)&&!g("t5_package_declined")&&Math.hypot(p.x-79,p.y-18)<=6)return "offer";
  if(room.id==="uw_1"&&!g("gi_moved")){
    if(!g("gi_door"))return "gi_mouth";
    if(g("uw_hook")&&!g("gi_caps"))return "gi_caps";
    if(g("uw_wheel")&&!g("gi_casks"))return "gi_casks";
    if(g("uw_twin")&&g("gi_caps")&&g("gi_casks")&&!g("gi_book")&&p.y<21&&p.x>42&&(p.x<55||p.y<10))return "gi_book";
    if(g("gi_book")&&p.x>70&&p.y<10)return "gi_song";
  }
  return auto;
}
