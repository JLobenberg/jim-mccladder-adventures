// Test 6 shares topic IDs, choices and receipts with the older town. Keep
// alternate wording on the same records for live speech and People rereads.
import { PEOPLE, J, N } from "../world/npcNetwork/talk.js";
import { CAST } from "../world/npcNetwork/cast.js";

export const residents = {
  ...CAST,
  farty: {...CAST.farty, trade:"Brewer", guild:"", about:"Here to find backers for Granny’s brewery. The dough has never risen so well."},
  roisin: {...CAST.roisin, ties:CAST.roisin.ties.map(([when,text])=>[when,when.so_casks ?
    "Burns the Returning Hare on Mr. O’Body’s casks. Her gran made them for the brewery." : text])}
};

// Only the authored knot demonstration is illustrated/voiced. Other topics
// and their option identities are left untouched.
function illustrateKnot(lines, parent = null) {
  return lines.map((line, i) => {
    const beat = parent === null ? i : parent + (i + 1) / 10;
    const row = typeof line === "string" ? {text:line} : {...line};
    const speaker = row.speaker ?? "Róisín";
    const narrative = {scene:"roisin_seal",beat,speaker:speaker.trim(),text:row.text};
    return {...row,narrative,...(row.choices ? {choices:row.choices.map(choice => ({
      ...choice,...(choice.lines ? {lines:illustrateKnot(choice.lines,beat)} : {})
    }))} : {})};
  });
}
const changes = {
  dieter_hello: {lines:PEOPLE.dieter.beats.find(t=>t.id==="dieter_hello").lines.map(line=>
    typeof line==="string" ? line.replace(/Ireland!/g,"‘Ireland’!") : line)},
  greta_seal: {lines:["The Returning Hare! Only a small house, but LOVELY beer! I cried when they shut!",
    J("Their brewer’s grandson came in with me."), "I know he did! I heard him from here!"]},
  lotte_hello: {set:{so_start:true,ld_roisin:true},lines:[
    ...PEOPLE.lotte.beats.find(t=>t.id==="lotte_hello").lines.slice(0,-1),
    "Try Róisín first. She makes the barrels, down in Coopers’ Court. Then Bríd at the grocer’s, or Ida at the toll. Did you eat yet?"]},
  roisin_seal: {when:{so_start:true},set:{so_casks:true,ld_brid:true,ld_ida:true,ld_fritz:true},lines:illustrateKnot([
    "The Returning Hare! Gran made the casks for that brewery. Said it meant they’d come home.",
    J("Who’s paying for them now?"),"Mr. O’Body! Six small ones a month! Here, I’ll show you how he has us rope them together.",
    // Use her existing cooper’s cask and a narrated demonstration, which
    // works even when she is talking at the Taproom instead of her shop.
    N("She makes a small ring in a length of rope. One loose end, the same knot around every cask."),
    {text:"Mind the loose end!",choices:[
      {text:"Pull it.",lines:[N("One pull. The whole knot comes free.")],set:{qm_knot:true}},
      {text:"What happens if you pull it?",lines:["This!",N("One pull. The whole knot comes free.")],set:{qm_knot:true}}
    ]},
    J("I know that knot. I saw it round a barrel behind my local."),"In IRELAND?",
    J("I told the whole bar about it. Then I woke up here."),
    "It only came this spring! He sent a drawing! Gran said never tie up a hare, but he pays in advance.",
    "So they DO get there! And not one’s ever come home?",J("No. I came instead."),
    N("She looks him over, the way she’d look at a cask."),"…You’ve held up very well.",
    J("Who comes for them?"),"Fritz’s porters. After dark. I never look. It’s bad luck."])},

  farty_hello: {title:"Granny’s petition",lines:["Jim! I’ve filed my petition for Granny’s brewery.", J("In triplicate?"), "Downwind."]},
  farty_business: {ask:"How’s the petition going?"}
};

// Flatten the reachable spoken lines of the actual topic for the voice manifest.
export function roisinNarrativeLines() {
  const seen = new Set(), rows=[];
  const visit=lines=>lines.forEach(line=>{
    const cue=line.narrative;
    if(cue.speaker && cue.text && !seen.has(JSON.stringify([cue.speaker,cue.text]))){
      seen.add(JSON.stringify([cue.speaker,cue.text])); rows.push([cue.speaker,cue.text]);
    }
    for(const option of line.choices??[]) if(option.lines)visit(option.lines);
  });
  visit(changes.roisin_seal.lines);
  return rows;
}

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
const suppliers=new Set(["brid_seal","ida_seal","gert_seal","elsa_seal","fritz_seal","niamh_seal"]);
const revise = t => changes[t.id] ? {...t,...changes[t.id]} :
  // Only Test 6's first lead is ordered. Side jobs, and all supplier choices
  // after the knot, are unchanged.
  suppliers.has(t.id)?{...t,when:{...t.when,so_casks:true}}:t;
export const speakers = Object.fromEntries(Object.entries(PEOPLE).map(([id,p])=>[id,{
  ...p, beats:p.beats.map(revise), topics:p.topics.map(revise),
  idle:[...(aftermath[id]??[]).map((text,i)=>({when:{so_done:true,so_choice:i+1},lines:[text]})),...p.idle]
}]));
