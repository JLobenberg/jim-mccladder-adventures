import { lines as l } from "./lines.js";
import { freightAccess } from "../lastRound.js";
import { tastingVerdict } from "../bitterRivals.js";
import { brewerTable } from "../test4Taste.js";
import { option as o, leave, say } from "./scenes.js";

const mike="Mike McGurk", mark="Mark McFlurp", mel="Melvin", pub="Publican", jack="Jim";
const sampleRecords=[
  ["round_barrel","West cask","rainwater"],
  ["round_porter","Porter","chalk"],
  ["round_cart","Cart","iron and cloves"]
];
export function evidence(g) {
  const missing=sampleRecords.filter(([key])=>!g(key)).map(([,name])=>name);
  const notes=["Ale • iron and cloves.",...sampleRecords.filter(([key])=>g(key)).map(([,name,taste])=>name+" • "+taste+".")];
  const lead=missing.length?"Still to sample: "+missing.join(", ")+".":"Question the seller east of the square.";
  return {notes,missing,lead};
}
const social=["jake_mike","jake_mark","jake_together"];
export function opinion(g) {
  if(!g("t5_jake_intro_burp"))return "jake_assessment";
  if(!g("t5_jake_quiet"))return "jake_quiet";
  if(g("t5_jake_ack")&&!g("t5_jake_samples")&&g("t5_ack_visit")!==g("t5_visit"))return "jake_samples";
  return ["jake_control","jake_discretion","jake_quiet"][Number(g("t5_rotation"))%3];
}
export function optionalScenes({g,story,add,talk,note}) {
  const lead=story.matches(freightAccess)?"late":"early";
  const invite=[o("Another time.","decline"),o("Why does it matter?","why"),o("I’ll get it.",lead,{tc3_bitter_accepted:true})];
  const reconsider=[[mike,"Have you reconsidered?"],[mark,"The potato has."]];
  talk("dispute",g("tc3_bitter_met")?reconsider:l.dispute,{tc3_bitter_met:true},null,invite);
  talk("why",[[mark,"We used to brew here on Thursdays. All three of us."],[mike,"We haven’t brewed together since he died."]],null,null,invite);
  note("decline","Right. Best order a seventh opinion.",mark);
  for(const key of ["early","late"])talk(key,l[key]);
  talk("locker",l.locker,{tc3_bitter_book:true});
  for(const key of ["exchange","later"]) add(key,[...l[key],...l.both],{tc3_bitter_spoken:true});
  const decisions=tastingVerdict().lines.at(-1).choices;
  const unpack=rows=>rows.map(({speaker,text})=>[speaker,text]);
  talk("verdict",l.verdict,null,null,[leave,...decisions.map((d,i)=>o(d.text,"award_"+i))]);
  const recalls=[[mark,"He’s let me near the mash again. I’ve brought a potato."],
    [mike,"We weighed his potato together. The scales have requested a transfer."],
    [mark,"His chair still gets the best light. Come and try what we made."]];
  const callbacks=brewerTable().variants;
  decisions.forEach((d,i)=>{
    add("award_"+i,unpack(d.lines),d.set);
    talk("callback_"+i,g("t5_callback")?unpack(callbacks[i].lines):[recalls[i]],{t5_callback:true});
  });
  const visit=Number(g("t5_visit")),ack=g("tc3_bitter_paid")&&!g("t5_jake_ack");
  const reply=ack?social[g("tc3_bitter_verdict")-1]:"topics";
  talk("jake_intro",l.jake_intro,{t5_jake_met:true},reply);
  for(const key of social)add(key,l[key],{t5_jake_ack:true,t5_ack_visit:visit},"topics");
  const topic=(label,id)=>o(label,id,{["t5_"+id+"_asked"]:true});
  talk("topics",say("Jake McBurp","Jake McBurp"),null,null,[
    ...(g("t5_opinion_visit")!==visit?[o("Give us your professional opinion.",opinion(g))]:[]),
    topic("Who appointed you?","jake_credentials"),topic("What's the worst you've tasted?","jake_carrot"),
    topic("Known these two long?","jake_friendship"),o("I'll leave you to it.",g("t5_departed")?null:"jake_leave")]);
  talk("jake_leave",l.jake_leave,{t5_departed:true});
  for(const key of ["jake_credentials","jake_carrot","jake_friendship"])talk(key,l[key],null,"topics");
  for(const key of ["jake_assessment","jake_quiet","jake_samples","jake_control","jake_discretion"]){
    const progress=key==="jake_assessment"?{t5_jake_intro_burp:true}:key==="jake_samples"?{t5_jake_samples:true}:
      key==="jake_quiet"&&!g("t5_jake_quiet")?{t5_jake_quiet:true}:{t5_rotation:{add:1}};
    add(key,l[key],{...progress,t5_opinion_visit:visit},"topics");
  }
  talk("laundry",g("co_friends")?l.laundry:[l.laundry[0],[mel,"Same blue on the pillar east of the woodland shrine."],l.laundry[2]],{round_missing:true});
  note("thread",g("co_route")?"Check the pillar east of the woodland shrine.":"The blue thread leads beyond the north road. It’s closed until the mayor clears the route.",mel);
  talk("linen",l.linen,{round_linen:true,round_missing:true});
  note("pillar","Just a pillar again. I expect it’s relieved.",mel);
  talk("mend",l.mend,{round_mended:true});
  note("seam","I’ve left the little bit of blue showing.",mel);

  const {missing,notes}=evidence(g);
  const guild=g("round_cask_member")?"minutes":g("round_exposed")?"member":g("round_tasting")?"notes":"guild";
  const main=g("round_offering")&&!g("t5_received");
  const barText=g("co_brew")&&!g("round_offering")?"I’ll keep the book open. Spring first.":!g("co_friends")?"Eastern Lane. Follow the washing.":"The Dry Tap";
  talk("bar",say(barText,pub),null,null,[leave,...(main?[o("Present the Hare’s jug","present")]:[]),o("Ask about the Bottomless Cask",guild)]);
  talk("guild",g("t5_declined")?[[pub,"Ready to put that tongue to work?"],...l.guild.slice(1)]:l.guild,null,null,
    [o("Another time.","later_guild",{t5_declined:true}),o("I’ll try all three.","waters",{round_tasting:true})]);
  note("later_guild","I’ll keep the sample. I doubt it’ll go off.",pub);
  note("waters","Try my west cask, the porter outside to the west and the cart on Bridge Road. Then see the seller east of the square.",pub);
  note("notes",missing.length?"Still to try: "+missing.join(", ")+".":"You’ve your notes. What do you make of them?",pub);
  note("water_cask","Water for the bar.");
  talk("barrel",say(g("round_barrel")?"Plain rainwater. I’d recognise it anywhere.":"Rainwater. Tastes like the back of my neck on the walk home.",jack),{round_barrel:true});
  note("porter",!g("co_publican")?"The Dry Tap’s just beside me. Mind the step. We’re saving up for a second one.":
    (g("co_supper")?"Melvin’s got a regular chair now. We keep his coat on it when he’s out. ":"")+"The publican’s hiring tasters at the bar. Ask about the Bottomless Cask.","Porter");
  talk("flask",g("round_porter")?say("Still chalky. Still free.","Porter"):[["Porter","Have a sip from my flask. Straight from the well."],[jack,"Chalk. I could write my name with my tongue."]],{round_porter:true});
  const rope=!g("cart_open")?"strapped":g("t5_rope")?"knot":"rope";
  talk("cart",say("Bridge Road"),null,null,[o("Taste water","sample"),o("Inspect fastening",rope),leave]);
  talk("sample",g("round_cart")?say("Iron. Cloves. Old spice cask."):[[jack,"Iron from the pump, and… cloves!"],[mel,"They hauled spices in that barrel. I can still smell them. Which is quite a feat."]],{round_cart:true});
  note("advert",g("round_exposed")?"Fresh water! Now with a legally accurate name!":g("round_tasting")?"Watered down? Prove it. You’d have to taste all three waters.":"Finest ale in the square.","Ale Seller");
  talk("seller",l.seller,null,null,[o("Review notes","review"),leave,o("West cask","rain"),o("Porter’s well","chalk"),o("Bridge Road cart","refund")]);
  talk("review",notes.map(t=>["",t]),null,"seller");
  talk("rain",say("No. Rain hasn’t that bite.",jack),null,"seller");
  talk("chalk",say("I’d have chalk on my teeth.",jack),null,"seller");
  talk("refund",l.refund,{round_exposed:true});
  talk("member",l.member,{round_cask_member:true,schnitzel_coin:{add:4}});
  note("minutes","Evening, fellow member. The minutes of our last meeting are still drying.",pub);
  letterScenes({g,talk,note,add});
}

function letterScenes({g,talk,note,add}){
  const mel="Melvin",defer=o("Not yet");
  note("table","The table’s set for supper.");
  talk("hare",l.hare,null,null,[o("Leave it for now"),o("Look for the other book","other",{tc4_rts_started:true})]);
  note("other","The mayor’s at the Village Office. Let’s try there.",mel);
  note("table_lead",g("tc4_rts_complete")?"The seat’s still here. So is the letter.":g("tc4_rts_sorted")?"The collection shelf is by the west end of the bar.":"We should look for the outgoing records at the Village Office.",g("tc4_rts_complete")?"Jim":mel);
  talk("request",l.request,{tc4_rts_requested:true});
  note("requested",g("tc4_rts_complete")?"The records are back in order.":"All three dockets and their counterfoils are on the desk.","Mayor McWuzzle");
  talk("dockets",l.dockets,null,"compare");
  talk("compare",l.compare,null,null,[defer,o("Compare the dockets","outgoing"),...(!g("tc4_rts_thursday")?[o("Look at the other freight order","thursday")]:[]),o("Reread all three dockets","dockets")]);
  talk("thursday",[["Mr. Farty Pants","Four barrels of stout and six dozen pies. Granny’s handwriting!"],["Jim","A wedding?"],["Mr. Farty Pants","Thursday."]],{tc4_rts_thursday:true},"compare");
  talk("outgoing",l.outgoing,null,null,[defer,o("184 · Camp → Hare","wrong"),o("185 · Hare → unreadable","address",{tc4_rts_outgoing:true}),o("186 · Dry Tap → Hare","wrong"),o("Hint","from"),o("Reread all three dockets","dockets")]);
  talk("wrong",say("That one went to the Hare. We want something that left it.",mel),null,"outgoing");
  talk("from",say("Look at FROM rather than TO.",mel),null,"outgoing");
  talk("address",[[mel,"185. One serving vessel. Empty."],["Jim","Where to?"],[mel,"Water’s taken the address."],...l.foils],null,"pair");
  talk("paired",[...l.dockets,...l.foils],null,g("tc4_rts_sorted")?null:"pair");
  talk("pair",l.pair,null,null,[defer,o("184 · Brewery yard","wrong_stub"),o("185 · Dry Tap collection","sorted"),o("186 · Logging camp shed","wrong_stub"),o("Hint","number"),o("Reread all dockets and counterfoils","paired")]);
  talk("wrong_stub",say("Different freight number. Try the little stub again.",mel),null,"pair");
  talk("number",say("Match the number. The places can be different.",mel),null,"pair");
  talk("sorted",[[mel,"Evening collection. Behind the bar at the Dry Tap."],["Jim","We’ve found where an empty jug waited. We still don’t know where it went."]],{tc4_rts_sorted:true});
  note("counter",g("co_supper")?"Public counter open. Outward collection uncertain.":"Local goods received here. Outward private carriage suspended.");
  talk("shelf",l.shelf,{tc4_rts_letter_ready:true},"letter");
  talk("letter",l.letter,null,null,[defer,o("Leave my letter with Melvin","deposit",{tc4_rts_complete:true,...(g("tracked_side")===1?{tracked_side:0}:{})})]);
  add("deposit",l.deposit);
  talk("waiting",[["Jim","Still here."],[mel,"It hasn’t been collected yet."]]);
}
