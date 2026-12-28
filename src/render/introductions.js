// Disposable Test 6 sessions. Start just inside the real proximity triggers.
export function introductionStarts(chapters) {
  function start(source,label,x,y,flags) {
    const save=structuredClone(chapters[source].save);
    Object.assign(save.player,{x,y});
    Object.assign(save.story.flags,flags);
    return {label,save,verified:true};
  }
  return {
    intro_melvin:start("meadow","Meeting Melvin",18,12,{
      wild_reveal:true,arch_arrival:true,arch_sealed:true,co_chicken:true,co_first:true,co_gravy:true
    }),
    intro_tap:start("tap","The Dry Tap Publican",12,8.75,{}),
    intro_farty:start("village","Meeting Mr. Farty Pants",38,27,{
      co_tap:true,gi_tap:true,gi_brief:true,gi_post:true,gi_slate:true,co_publican:true
    })
  };
}

// Zero-based beats, including timed cues. The campaign director still owns
// dialogue, input, both blasts and the transition to the family recipe.
export const ends={intro_melvin:"co_seal",intro_tap:"gi_brief",intro_farty:"co_friends"};
// The director owns first visits and restored beats. Only disposable previews
// can skip the second bar interaction or leave the room on a completion flag.
export function introductionMode(campaign,room,chapter){
  if(campaign!=="test6")return null;
  if(Object.hasOwn(ends,chapter))return "preview";
  return room?.startsWith("trade_")?"campaign":["dry_arrival","dry_crossing","dry_tap","dry_village","dry_fields","dry_forest","uw_1","rw_halls"].includes(room)?"campaign":null;
}
const memoryFields=["nest","gi_hat","gi_coat","rw_nest"];
const memoryWoods=["gi_tree","gi_wet","gi_oak","gi_minute","gi_wait","gi_letter","rw_oak","rw_minute"];
const shots={
  meeting:[[0,"hedge"],[2,"bow"],[17,"hand"],[23,"seal"]],
  publican:[[0,"shoes"],[7,"mark"],[8,"tap-county-reaction"],[13,"ledger"]],
  gi_asking:[[0,"tap-asking"]],
  gi_address:[[0,"tap-address"]],
  gi_handwriting:[[0,"tap-commissioner"],[3,"tap-recount"],[6,"tap-seal"],[9,"referral"],[12,"tap-parcel-shelf"]],
  gi_parcels:[[0,"tap-parcels"]],
  gi_brick:[[0,"tap-parcels"]],
  gi_sorry:[[0,"tap-parcels"]],
  gi_lunch:[[0,"tap-lunch"]],
  gi_slate:[[0,"tap-slate"]],
  bar:[[0,"tap-bar"]],
  guild:[[0,"tap-guild"]],
  later_guild:[[0,"tap-decline"]],
  waters:[[0,"tap-waters"]],
  notes:[[0,"tap-notes"]],
  member:[[0,"tap-member"]],
  minutes:[[0,"tap-minutes"]],
  entrance:[[0,"farty-entrance-doorway"],[1,"farty-entrance-boast"],[2,"farty-entrance-blast1"],[3,"farty-entrance-deadpan"],[5,"farty-entrance-retort"],[7,"farty-entrance-blast2"]],
  pies:[[0,"farty-pies-offer"],[3,"farty-pies-seal"],[5,"farty-pies-table"],[6,"farty-pies-adjust"],[8,"farty-pies-chair"]],
  friends:[[0,"farty-friends-bills"],[2,"farty-friends-worry"],[5,"farty-friends-hen"],[6,"farty-friends-decision"]],
  nest:[[0,"fields-nest"],[4,"fields-recipe"],[8,"fields-coat"],[10,"fields-ticket"],[11,"fields-missing"]],
  gi_hat:[[0,"fields-hat"]],
  gi_coat:[[0,"fields-hat"],[1,"fields-coat"],[3,"fields-ticket"],[4,"fields-missing"]],
  gi_tree:[[0,"oak-tree"]],
  gi_wet:[[0,"oak-wet"]],
  gi_oak:[[0,"oak-box"],[2,"oak-reading"]],
  gi_minute:[[0,"oak-minute"]],
  gi_wait:[[0,"oak-wait"]],
  gi_letter:[[0,"oak-remembered"],[1,"oak-list"],[3,"oak-trace"],[5,"oak-realisation"]],
  brew:[[0,"brew-ladle"],[1,"brew-place-card"],[5,"brew-ready"],[6,"brew-homesick"],[9,"brew-jug"]],
  supper:[[0,"supper-chair"],[7,"supper-failed-pint"],[9,"supper-saved-seat"]],
  roisin_seal:[[0,"roisin-hare"],[2,"roisin-rope"],[3,"roisin-loop"],[4.1,"roisin-release"],[5,"roisin-recognize"],[6,"roisin-ireland"],[11,"roisin-inspect"],[13,"roisin-porters"]],
  gi_casks:[[0,"casks-reveal"],[2,"casks-amused"],[4,"casks-realisation"],[5,"casks-airholes"]]
};
const worldDialogue=new Set(["publican","gi_asking","gi_address","gi_handwriting","gi_parcels",
  "gi_brick","gi_sorry","gi_lunch","gi_slate","bar","guild","later_guild","waters","notes","member","minutes"]);
export function leanNarrativePanel(scene,beat) {
  // Preserve artwork and original voice indices, but let everyday conversation
  // happen in the actual place. The coat reveal, encounters and later lore
  // payoffs are still presented as distinctive illustrations.
  return !worldDialogue.has(scene)&&!(scene==="nest"&&beat<8);
}
export function shot(scene,beat,page,lean=false) {
  if(lean&&!leanNarrativePanel(scene,beat))return undefined;
  if(lean&&scene==="pies")return beat<3?"farty-pies-offer":"farty-pies-seal";
  // Don't cover the actual timed repair and broody-hen animations with a still.
  if(scene==="brew"&&[4,10].includes(beat)||scene==="supper"&&[4,5,6,8,11].includes(beat))return undefined;
  if(scene==="nest"&&(beat===1||beat===3))return undefined;
  // The horse choice inserts one silent beat before the address. Use the
  // actual final narration page rather than guessing its shifted index.
  if(scene==="gi_address" && beat>=4 && page && !page.speaker)return "tap-address-close";
  return shots[scene]?.findLast(([start])=>beat>=start)?.[1];
}
export function introductionView(advance,exit,lean=false,choose=null) {
  const el=document.createElement("div");
  el.id="intro-preview";
  el.hidden=true;
  el.innerHTML=`<style>
    #intro-preview:not([hidden]){position:fixed;inset:0;z-index:200;display:grid;grid-template-columns:57% 1fr;gap:4vmin;padding:4vmin;
      background:radial-gradient(ellipse at left,#41332a,#191610 64%,#0f110e);color:#fff0cb;text-align:left}
    #intro-preview img{width:100%;height:100%;min-height:0;object-fit:contain;cursor:pointer}
    #intro-preview section{display:grid;grid-template-rows:auto 1fr auto;min-height:0}
    #intro-preview header{font:bold clamp(13px,2vmin,22px) Georgia;color:#dca95e;border-bottom:1px solid #856236;padding-bottom:1em}
    #intro-preview article{align-self:center;overflow:auto;max-height:100%;font:clamp(17px,min(2vw,3.6vh),36px)/1.45 Georgia}
    #intro-preview strong{display:block;color:#ffc769;font-size:1.3em;margin-bottom:.4em}
    #intro-preview nav{display:flex;justify-content:space-between}
    #intro-preview button{padding:.55em 1em;border:1px solid #856236;border-radius:6px;font:bold clamp(16px,2.4vmin,26px) Georgia;background:#30241a;color:#ffe3ae}
    #intro-preview nav button:last-child{background:#f4c779;color:#28190b}
    #intro-preview aside button{display:block;font-size:.85em;margin:.3em 0;text-align:left}
    #intro-preview aside button[aria-pressed=true]{background:#f4c779;color:#28190b}
    @media(max-aspect-ratio:1/1){#intro-preview:not([hidden]){grid-template-columns:1fr;grid-template-rows:46% 1fr}}
  </style><img alt=""><section><header></header><article><strong></strong><span></span><aside></aside></article>
    <nav><button>Exit</button><button>Next</button></nav></section>`;
  document.body.append(el);
  const [quit,next]=el.querySelectorAll("button"),image=el.querySelector("img");
  if(exit)quit.onclick=exit;
  else{
    quit.remove();
    next.style.marginLeft="auto";
  }
  image.onclick=next.onclick=()=>{if(!next.disabled)advance();};
  const choices=el.querySelector("aside");
  let last,menu;
  return (director,page,paused)=>{
    // An edition with its own cut of a scene picks its own pictures.
    const id=choose ? choose(director?.scene,director?.beat,page) : shot(director?.scene,director?.beat,page,lean);
    el.hidden=!id||paused;
    if(el.hidden)return;
    if(id!==last){
      last=id;
      image.src=new URL("../../assets/plot/introductions/"+id+".webp",import.meta.url).href;
      el.querySelector("header").textContent=director.scene==="meeting"?"Barstool Meadow":
        director.scene==="walk"?"The North Road":["entrance","pies","friends","brew","mend"].includes(director.scene)?"Eastern Lane":["gi_casks","rw_mouth","rw_jug"].includes(director.scene)?"Receiving Halls · Goods Inward":
        director.scene==="roisin_seal"?"Trade Town · Róisín’s casks":memoryFields.includes(director.scene)?"Common Fields":memoryWoods.includes(director.scene)?"Rotten Woods · The Oak":"The Dry Tap";
    }
    const signature=JSON.stringify(page.choices);
    if(menu!==signature){
      menu=signature;
      choices.replaceChildren();
      page.choices?.options.forEach((label,i)=>{
        const button=document.createElement("button");
        button.textContent=label;
        button.setAttribute("aria-pressed",String(i===page.choices.selected));
        button.onclick=()=>advance(i);
        choices.append(button);
      });
      choices.querySelector('[aria-pressed=true]')?.scrollIntoView({block:"nearest"});
    }
    next.hidden=!!page.choices;
    next.disabled=!page.open||!!page.choices;
    el.querySelector("strong").textContent=page.speaker||"";
    el.querySelector("span").textContent=(page.text||"").replaceAll("\n"," ");
  };
}
