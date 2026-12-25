// Audited Return to Sender: portable feature for a verified private Test4
// registry ONLY. Do not import into shared Last Round/Test3 code.
export const RTS_ID="return_to_sender";
// Stable numeric journal selection, shared by trackable side quests (0 = none).
const trackingId=1;
const prefix="tc4_rts_";
const flag=s=>prefix+s;
const when=(...s)=>Object.fromEntries(s.map(k=>[flag(k),true]));
const set=when;
const q=(speaker,text)=>({speaker,text});
const jack=text=>q("Jim",text), mel=text=>q("Melvin",text);
const farty=text=>q("Mr. Farty Pants",text);
const pub=text=>q("Publican",text), mayor=text=>q("Mayor McWuzzle",text);
const variant=(conditions,lines,effects)=>({when:conditions,lines,...(effects&&{set:effects})});
const gate=(suffix,lines)=>variant(when(suffix),lines);
const station=(suffix,name,prompt,x,y,condition)=>({id:flag(suffix),dialogue:flag(suffix),name,prompt,x,y,w:1.1,d:.6,condition});
export const LETTER_TEXT="I'm alive. I don't know where I am, but I'm trying to get back. I've fallen in with two good men. Keep my stool.";
export const RECEIPT_TEXT="Jim’s letter · Awaiting collection at the Dry Tap · Registered by Melvin.";
const dockets=[
  jack("184 · RETURNED · FROM logging camp · TO Returning Hare."),
  jack("185 · RETURNED · FROM Returning Hare · TO [water damage]."),
  jack("186 · RETURNED · FROM Dry Tap · TO Returning Hare.")
];
const counterfoils=[
  mel("184 · Brewery yard."),
  mel("185 · Evening collection: Dry Tap, leave behind bar."),
  mel("186 · Logging camp shed.")
];
const reveal=[
  mel("185. One serving vessel. Empty."),
  jack("We've spent the morning tracking down an empty jug.")
];
const matched=[
  mel("Evening collection — Dry Tap — leave behind bar."),
  mel("Well, we know where they left it for collection.")
];
const wrongOutgoing=()=>[mel("That one was going back to the Hare.")];
const wrongMatch=()=>[mel("Different freight number.")];
const reread={text:"Reread all dockets and counterfoils",again:true,lines:[...dockets,...counterfoils]};
const defer={text:"Not yet",end:true};
function matchMenu(){
  return {speaker:"Melvin",text:"Docket 185 was sent FROM the Hare. Which counterfoil matches its freight number?",choices:[
    {text:"184 · Brewery yard",again:true,lines:wrongMatch()},
    {text:"185 · Dry Tap collection",set:set("sorted"),lines:matched},
    {text:"186 · Logging camp shed",again:true,lines:wrongMatch()},
    reread,{text:"Hint",again:true,lines:[mel("The freight numbers must match. Compare the number printed on the chosen docket.")]},defer
  ]};
}
function outgoingMenu(){
  return {speaker:"Melvin",text:"Which docket records something sent OUT from the Returning Hare?",choices:[
    {text:"184 · Camp → Hare",again:true,lines:wrongOutgoing()},
    {text:"185 · Hare → unreadable",set:set("outgoing"),lines:[...reveal,...counterfoils,matchMenu()]},
    {text:"186 · Dry Tap → Hare",again:true,lines:wrongOutgoing()},
    {text:"Reread all three dockets",again:true,lines:dockets},
    {text:"Hint",again:true,lines:[mel("Look at FROM rather than TO. The Hare must be the place it came from.")]},defer
  ]};
}
const note=()=>jack(LETTER_TEXT);
function sendMenu(){
  return {speaker:"Melvin",text:"Would you like to leave it with me?",choices:[
    // Ordinary advance/mash can only choose the safe default. A deliberate
    // navigation to the second option or a direct explicit click is required.
    {text:"Not yet",end:true},
    {text:"Leave my letter with Melvin",set:set("complete"),lines:[
      mel("Keep that."),jack("What for?"),mel("In case it goes missing."),
      jack("Turned the page too soon?"),mel("Yes. I really must stop doing that.")
    ]}
  ]};
}
const writeHome=[
  pub("Travellers used to collect parcels here. Can't tell you who still goes that way."),
  jack("Not much of a way out. But look, there's a place for an address. I could at least let them know."),
  farty("Here, a pen."),
  note(),jack("Do you think it'll get there?"),
  mel("I haven't the faintest idea. Would you like me to put it in the right place?"),sendMenu()
];
const rereadLetter=[
  note(),jack("Do you think it'll get there?"),
  mel("I haven't the faintest idea. Would you like me to put it in the right place?"),sendMenu()
];
const roomsData={
  dry_tap:{
    stations:[
      station("hare_mark","Jim","inspect the Hare mark at the supper table",5,11.25,s=>s.get("co_supper")),
      station("shelf","Publican","inspect the collection shelf",7,7.5,s=>s.get(flag("sorted")))
    ],
    conversations:{
      [flag("hare_mark")]:{variants:[
        gate("complete",[jack("The seat’s still here. So is the letter.")]),
        gate("sorted",[mel("The collection shelf is by the west end of the bar.")]),
        gate("started",[mel("We should look for the outgoing records at the Village Office.")]),
        variant({co_supper:true},[
          jack("We've been trying to work out how the stuff was made. Never asked where it went."),
          farty("And it was an excellent brew!"),
          jack("Aye. Shame I'm still here to review it."),
          mel("This only tells us what came in."),
          jack("So there's another book?"),mel("I should think so."),
          {speaker:"Jim",text:"Ask the mayor for the outgoing records?",choices:[
            {text:"Leave it for now",end:true},
            {text:"Look for the other book",set:set("started"),lines:[mel("The mayor's at the Village Office. Let's try there.")]}
          ]}
        ]),
        {lines:[jack("The table's set for supper.")]}
      ]},
      [flag("shelf")]:{variants:[
        gate("complete",[jack("Still here."),mel("It hasn't been collected yet.")]),
        gate("letter_ready",rereadLetter),
        variant(when("sorted"),writeHome)
      ]}
    }
  },
  dry_office:{
    stations:[
      station("mayor","Mayor McWuzzle","request the outgoing records",12,7.45,s=>s.get(flag("started"))),
      station("records","Melvin","inspect freight records and counterfoils",9.5,7.5,s=>s.get(flag("requested")))
    ],
    conversations:{
      [flag("mayor")]:{variants:[
        gate("complete",[mayor("The records are back in order.")]),
        gate("requested",[mayor("All three dockets and their counterfoils are on the desk.")]),
        variant(when("started"),[
          mayor("Meticulously organized."),
          mayor("...Wrong cupboard."),
          mel("Returned to whom? Have a look at where they were coming from.")
        ],set("requested"))
      ]},
      [flag("records")]:{variants:[
        gate("sorted",[...dockets,...counterfoils,...matched]),
        gate("outgoing",[...dockets,...reveal,...counterfoils,matchMenu()]),
        variant(when("requested"),[
          ...dockets,
          {speaker:"Melvin",text:"Ready to compare these?",choices:[
            {text:"Compare the dockets",lines:[outgoingMenu()]},
            {text:"Look at the other freight order",again:true,
              when:{[flag("thursday")]:false},set:set("thursday"),lines:[
              farty("Four barrels of stout and six dozen pies. Granny's handwriting!"),
              jack("A wedding?"),farty("Thursday.")
            ]},
            {text:"Reread all three dockets",again:true,lines:dockets},defer
          ]}
        ])
      ]}
    }
  }
};
export function installReturnToSender(rooms,campaignId){
  if(campaignId!=="test4")return rooms;
  for(const [id,data] of Object.entries(roomsData)){
    const room=rooms[id];
    if(!room)throw new Error("Test4 Return to Sender missing room: "+id);
    if(room.returnToSender)continue;
    room.returnToSender=true;
    room.conversations={...room.conversations,...structuredClone(data.conversations)};
  }
  return rooms;
}
export function syncReturnToSenderStations(state,story){
  if(!state.room?.returnToSender)return;
  const data=roomsData[state.room.id];
  if(!data)return;
  const next=(state.interactables||[]).filter(i=>!i.id?.startsWith(prefix));
  if(story.get("co_supper"))for(const s of data.stations)if(s.condition(story)){
    const {condition,...object}=s;
    next.push(object);
  }
  state.interactables=next;
}
export function returnToSenderQuest(story){
  if(!story.get("co_supper")||!story.get(flag("started")))return null;
  const stage=story.get(flag("complete"))?"complete":story.get(flag("letter_ready"))?"letter":
    story.get(flag("sorted"))?"shelf":story.get(flag("requested"))?"sorting":"mayor";
  const [text,room,id]={
    mayor:["Ask McWuzzle at the Village Office for outgoing freight records.","dry_office",flag("mayor")],
    sorting:[story.get(flag("outgoing"))?"Docket 185: FROM the Returning Hare; compare its matching counterfoil at the records desk.":"Compare From and To on the three dockets at the Village Office.","dry_office",flag("records")],
    shelf:["Docket 185: sent FROM the Hare; evening collection at the Dry Tap. No destination is known.","dry_tap",flag("shelf")],
    letter:["Jim's letter is waiting in the Dry Tap. Read it or deliberately leave it with Melvin.","dry_tap",flag("shelf")],
    complete:[RECEIPT_TEXT,null,null]
  }[stage];
  const navigation=room==="dry_tap"?{room,id,x:7,y:7.5,label:"Collection shelf"}:room?{room,id}:null;
  return {id:RTS_ID,trackingId,title:"Return to Sender",stage,text,done:stage==="complete",navigation};
}
export function mergeReturnToSenderGoal(goal,story,trackedId){
  const quest=returnToSenderQuest(story);
  if(!quest){
    if(story.get("co_supper") && !goal.navigation)
      return {...goal,local:"Optional · Inspect the Hare mark on the west supper table at the Dry Tap."};
    return goal;
  }
  if(trackedId===undefined && story.get("tracked_side")===trackingId) trackedId=RTS_ID;
  return {...goal,sides:[...(goal.sides||[]),quest],
    navigation:trackedId===RTS_ID&&!quest.done?quest.navigation:goal.navigation};
}
// Completion is ONE flag; the receipt, shelf envelope and journal status
// are projections, never independent counters/items. This prevents partial
// or duplicated rewards even if the player skips the closing dialogue.
export function returnToSenderReceipt(story){
  return story.get("co_supper")&&story.get(flag("complete"))?RECEIPT_TEXT:null;
}
export function returnToSenderLetterVisible(story){return !!returnToSenderReceipt(story);}
// Existing dialogue engine applies choice.set before moving to the success
// pages. Wrap the Test4-specific shelf conversation only and persist the
// entire authoritative save synchronously BEFORE returning to any epilogue.
// commit() MUST be true iff the intended store accepted the complete save;
// it must never write a full slot during a disposable chapter run.
export function wrapReturnToSenderDialogue(dialogue,story,{commit,onFailure=()=>{}}={}){
  if(typeof commit!=="function")throw new Error("Return to Sender requires an authoritative commit callback");
  let active=null;
  const wrapped=Object.create(dialogue);
  wrapped.open=(id,...args)=>{
    const opened=dialogue.open(id,...args);
    active=opened&&id===flag("shelf")?id:null;
    if(active&&story.get(flag("sorted"))&&!story.get(flag("letter_ready"))&&!story.get(flag("complete"))){
      // Keep the authored note available on any cancel/defer/reload. Opening
      // first before setting it preserves the initial shelf introduction.
      story.apply(set("letter_ready"));
    }
    return opened;
  };
  wrapped.close=(...args)=>{active=null;return dialogue.close(...args)};
  for(const method of ["advance","chooseIndex"])wrapped[method]=(...args)=>{
    const pending=active&&!story.get(flag("complete"));
    const result=dialogue[method](...args);
    if(pending&&story.get(flag("complete"))){
      const selected=story.get("tracked_side")===trackingId;
      if(selected)story.apply({tracked_side:0});
      let accepted=false;
      try{accepted=commit()===true}catch{}
      if(!accepted){
        story.apply({[flag("complete")]:false,...(selected?{tracked_side:trackingId}:{})});
        dialogue.close();active=null;onFailure();
        return "closed";
      }
    }
    if(!dialogue.isOpen)active=null;
    return result;
  };
  // Only this explicit choice may be cancelled through B/Esc in the runtime.
  // Other dialogue behaviour remains untouched.
  wrapped.isReturnToSenderSendChoice=()=>active===flag("shelf")&&
    dialogue.view().choices?.options.includes("Leave my letter with Melvin")===true;
  return wrapped;
}
