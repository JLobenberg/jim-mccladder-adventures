import { createSfx } from "../audio/sfx.js";

// Review copy only. Empty speaker = a player-held stage direction.
export const art = ["shrine","proud","deadpan","curious","attentive","watch","gale","ward","brothers","offer","expulsion","replacements","disbelief","flask","bargain","barred","council","betrayal","departure","sheepish","friends","laughter","aftermath"];
export const beats = [
  [0,"","The three rest beside an old roadside shrine. Mr. Farty Pants is rummaging through his brewing supplies when Jim notices a familiar crest carved into the stone."],
  [0,"Jim","That's your emblem there, isn't it?"],
  [1,"John","Ah! The illustrious Guild of the Flatus! Finest brewers, defenders and windbreakers in all the valley. Though we did have some trouble with the windows."],
  [1,"Jim","You never told me you belonged to a guild."],
  [1,"John","Belonged? My dear fellow, I was their Grandmaster! John McGuffin, at your service."],
  [2,"Melvin","Grandmaster? Well, that puts the brewing operation into perspective."],
  [3,"Jim","And what are ye doing out here brewing beer in the middle of a bloody meadow, then?"],
  [4,"","John sets down his flask. His expression changes."],
  [5,"John","Well, Jim… that crest was a promise. We kept watch on the old roads all winter, in case the cult came back."],
  [6,"John","The whole valley once bent its knee to the Order of the Hollow Crown. Our forebears fought to break their hold. I took my oath because I never wanted another generation to live in chains."],
  [7,"John","We swore to keep the roads shut. One wind mage could turn a cart on its side. A dozen of us, with our staffs planted, could turn an army."],
  [8,"John","I'd brew a little something for the brothers to keep their spirits up."],
  [8,"John","Some of those men I'd known since I was a boy. We'd fought beside one another, buried friends together. I trusted them with my life."],
  [8,"Jim","What happened?"],
  [9,"John","One day, a man came to the lodge. Open just one road, he said, and we'd have enough gold to buy half the valley. And the power to rule the rest."],
  [9,"John","I reckoned I knew whose business he was about. I couldn't prove it. I told him to take his fortune and shove it."],
  [9,"John","But the promise of riches had already gotten into the heads of some of my brothers. They told me I was holding the guild back. That the old vows were nothing more than superstition."],
  [10,"John","It happened slowly. A brother who spoke against them would find himself relieved of his duties. Another would be accused of breaking some rule nobody had bothered with in a hundred years."],
  [10,"John","One by one, the men I trusted were driven from the lodge."],
  [11,"John","Their places were filled by men who cared more for a heavy purse than their oath. Even my own council began meeting without me."],
  [12,"Jim","They were taking the bloody place from under your nose."],
  [12,"John","Aye. And by the time I understood what was happening, there were precious few brothers left who could do anything about it."],
  [13,"","John looks down at his hands."],
  [13,"John","I'd spent half me life keeping that road shut. There were brothers who never came home from those watches, Jim."],
  [14,"John","We paid dearly for the peace those lads had grown accustomed to. And now they were selling it for a handful of gold."],
  [15,"John","I called a meeting. Thought we could settle it amongst ourselves, as brothers ought to. Instead, they barred the doors behind me."],
  [16,"John","The very man I'd appointed to stand at my right hand stood before the guild and demanded my removal."],
  [17,"John","I looked around that chamber, waiting for someone to speak up. Not one of them did."],
  [17,"John","I could have borne losing my title, Jim. But the men I trusted traded their oath for a purse of gold and promises of power. They'd forgotten what our brothers died to protect. And it was the people of this valley who'd pay for it."],
  [17,"","Silence."],
  [18,"John","By morning, I had no guild, no home, and scarcely anything to my name. Took me a good long while to find my feet again."],
  [19,"John","Still. They couldn't take my brewing recipe."],
  [19,"Melvin","Nor, evidently, your wind."],
  [19,"","John manages a small chuckle."],
  [20,"Jim","John, if they open that road, how many more poor devils might end up like me?"],
  [20,"John","One would be too many. I've got to take the guild back and root out the rot before the cult gains another inch. But how do I face the lads I left behind?"],
  [20,"Melvin","John. They drove you out. You never abandoned them."],
  [20,"Jim","Right, then. Let's go knock on their bloody door. I've a few questions of me own."],
  [20,"John","You'd stand beside me? Both of you?"],
  [20,"Melvin","That's what he just said."],
  [20,"","John looks at Jim, then Melvin. For once, he has absolutely nothing to say."],
  [21,"","John lets out a huge fart. Jim and Melvin fall over in disgust."],
  [21,"John","OHOHOHOH!"],
  [22,"Melvin","I'm dead, and I swear I could smell that one."]
];

// Keep the recording key independent of the visible name.
export const captionSpeaker = (i,speaker) => i<=4 && speaker==="John" ? "Mr. Farty Pants" : speaker;

export function openBetrayal(close, music, speech) {
  const fx = createSfx({sounds:{blast:{file:"farty-pants/fart-heavy.wav",gain:1.8}},
    volume:0.5,isMuted:()=>music.muted,isHidden:()=>document.hidden});
  const dialog=document.createElement("dialog");
  dialog.id="betrayal";
  dialog.setAttribute("aria-label","The Guild’s Betrayal");
  dialog.innerHTML=`<style>
    #betrayal{box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;border:none;
      padding:4vmin;display:grid;grid-template-columns:57% 1fr;gap:4vmin;color:#fff0cb;
      background:radial-gradient(ellipse at left,#41332a,#191610 64%,#0f110e);text-align:left}
    #betrayal img{width:100%;height:100%;min-height:0;object-fit:contain;align-self:center;cursor:pointer}
    #betrayal section{display:grid;grid-template-rows:auto minmax(0,1fr) auto;min-height:0;min-width:0}
    #betrayal header{color:#dca95e;letter-spacing:.09em;font:bold clamp(12px,1.9vmin,20px) Georgia;padding-bottom:1em;border-bottom:1px solid #856236}
    #betrayal article{align-self:center;max-height:100%;overflow:auto;font:clamp(16px,min(2vw,3.6vh),36px)/1.4 Georgia}
    #betrayal strong{display:block;color:#ffc769;font-size:1.3em;margin-bottom:.4em}
    #betrayal nav{display:flex;gap:8px;padding-top:10px}
    #betrayal button{font:bold clamp(14px,2.4vmin,23px) Georgia;background:#30251c;border:1px solid #ab834d;border-radius:5px;color:#ffe7b0;padding:.65em;cursor:pointer}
    #betrayal button:last-child{margin-left:auto;background:#f4c779;color:#28190b}
    #betrayal button:disabled{opacity:.4}
    @media(max-aspect-ratio:1/1){#betrayal{grid-template-columns:1fr;grid-template-rows:46% 1fr}
      #betrayal article{font-size:clamp(16px,2.5vh,26px)}}
  </style><img><section><header></header><article aria-live="polite"><strong></strong><span></span></article>
    <nav><button>Exit</button><button>Back</button><button>Next</button></nav></section>`;
  const [exit,back,next]=dialog.querySelectorAll("button");
  const image=dialog.querySelector("img");
  const urls=art.map(id=>new URL("../../assets/plot/"+id+".webp"+(id==="betrayal"?"?v=bowed":""),import.meta.url).href);
  let index=0;
  function show(i){
    if(i>=beats.length)return leave();
    const [panel,speaker,line]=beats[i];
    speech?.say("tragedy",speaker,line);
    if(art[panel]==="laughter" && beats[index][0]!==panel)fx.play("blast");
    index=i;
    image.src=urls[panel];
    image.alt=art[panel];
    dialog.querySelector("header").textContent= (i<=4?"The Guild’s Betrayal":"John’s Tragedy")+"  ·  "+(i+1)+" / "+beats.length;
    dialog.querySelector("strong").textContent=captionSpeaker(i,speaker);
    dialog.querySelector("span").textContent=line;
    dialog.querySelector("span").style.fontStyle=speaker?"normal":"italic";
    dialog.querySelector("article").scrollTop=0;
    back.disabled=i===0;
    next.textContent=i===beats.length-1?"Finish":"Next";
  }
  function leave(){
    if(!dialog.open)return;
    fx.stop();
    speech?.stop();
    dialog.close();dialog.remove();close();
  }
  exit.onclick=leave;
  back.onclick=()=>show(Math.max(0,index-1));
  image.onclick=next.onclick=()=>show(index+1);
  dialog.oncancel=e=>{e.preventDefault();leave();};
  document.body.append(dialog);show(0);dialog.showModal();next.focus();
  // Keep the title player running. Only lower its mix while this preview is open.
  return {mix:0.75,input(code){
    if(["Escape","b","back"].includes(code))leave();
    else if(["ArrowLeft","left","Backspace"].includes(code))back.click();
    else if(["Enter","Space","KeyE","ArrowRight","right","a"].includes(code))next.click();
    else if(code==="KeyO")music.toggleMute();
  }};
}
