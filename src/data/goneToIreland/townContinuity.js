// Test 6 shares topic IDs, choices and receipts with the older town. Keep
// alternate wording on the same records for live speech and People rereads.
import { PEOPLE, J } from "../world/npcNetwork/talk.js";
import { CAST } from "../world/npcNetwork/cast.js";

export const residents = {
  ...CAST,
  farty: {...CAST.farty, trade:"Brewer", guild:"", about:"Here to find backers for Granny’s brewery. The dough has never risen so well."},
  roisin: {...CAST.roisin, ties:CAST.roisin.ties.map(([when,text])=>[when,when.so_casks ?
    "Burns the Returning Hare on Mr. O’Body’s casks. Her gran made them for the brewery." : text])}
};

const changes = {
  greta_seal: {lines:["The Returning Hare! Only a small house, but LOVELY beer! I cried when they shut!",
    J("Their brewer’s grandson came in with me."), "I know he did! I heard him from here!"]},
  roisin_seal: {lines:["The Returning Hare! Gran made the casks for that brewery. Said it meant they’d come home.",
    ...PEOPLE.roisin.topics.find(t=>t.id==="roisin_seal").lines.slice(1)]},
  farty_hello: {title:"Granny’s petition",lines:["Jim! I’ve filed my petition for Granny’s brewery.", J("In triplicate?"), "Downwind."]},
  farty_business: {ask:"How’s the petition going?"}
};

// Stop, covert relief, or follow a normal-looking load. No result assumes
// that the shipment arrived or that the party has found the prisoners.
const aftermath = {
  agnes:["No order tonight. The bread’s for the watch.","The note’s baked into a twist. Mind you don’t eat the evidence.","Three dozen, as usual. Maeve’s counting the wheels."],
  brid:["One sack by the back door. In case anybody comes up hungry.","Cut thick now, with honey in. The docket still says thin.","Thin as ordered. I’ve hot bowls ready for when they find them."],
  elsa:["The wicks stayed here. We’ll need them on watch.","Two blue threads on the sack with the note. I checked three times.","Same old wicks. Maeve’s lot have their own lamps."],
  roisin:["No more hares for Mr. O’Body. My iron’s cold.","Same hare outside. Better supper inside.","I know every hoop on that load. I’ll know it if it comes back."],
  ida:["I’ve sent Mr. O’Body his money back. We shall build our own wall.","His donation’s in the safe. Untouched. A refund would tip him off.","Loose horse, I wrote. His money stays put till we know the route."],
  fritz:["I read it this time, all of it, and I didn’t sign!","I signed for the usual weight. There’s no column for a note.","I signed at the usual hour. Maeve’s got the time to the minute."],
  niamh:["No loading tonight. We’re watching the gate instead.","We loaded the one with the threads last. First off the cart.","Usual load, usual hour. This time we’ve got eyes on the road."]
};
const revise = t => changes[t.id] ? {...t,...changes[t.id]} : t;
export const speakers = Object.fromEntries(Object.entries(PEOPLE).map(([id,p])=>[id,{
  ...p, beats:p.beats.map(revise), topics:p.topics.map(revise),
  idle:[...(aftermath[id]??[]).map((text,i)=>({when:{so_done:true,so_choice:i+1},lines:[text]})),...p.idle]
}]));
