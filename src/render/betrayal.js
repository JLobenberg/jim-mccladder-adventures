import { createSfx, fx as effect } from "../audio/sfx.js";

// Review copy only. Empty speaker = a player-held stage direction.
export const art = ["shrine","proud","grandmaster","deadpan","curious","attentive","watch","brothers","offer","expulsion","replacements","disbelief","flask","bargain","barred","council","betrayal","departure","sheepish","friends","gale","ward","resolve","moved","laughter","aftermath"];
export const beats = [
  [0,"","The three rest beside an old roadside shrine. John is rummaging through his brewing supplies when Jim notices a familiar crest carved into the stone."],
  [0,"Jim","That's your emblem there, isn't it?"],
  [1,"John","Ah! The illustrious Guild of the Flatus! Finest brewers, defenders and windbreakers in all the valley. Though we did have some trouble with the windows."],
  [1,"Jim","You never told me you belonged to a guild."],
  [2,"John","Belonged? My dear fellow, I was their Grandmaster!"],
  [3,"Melvin","That would explain the hat."],
  [4,"Jim","And what are ye doing out here brewing beer in the middle of a bloody meadow, then?"],
  [5,"","John sets down his flask. His expression changes."],
  [6,"John","Well, Jim… there was a time when that crest meant something. We guarded the old roads. We kept watch through the winters, sometimes for months on end."],
  [7,"John","I'd brew a little something for the brothers to keep their spirits up."],
  [7,"John","Some of those men I'd known since I was a boy. We'd fought beside one another, buried friends together. I trusted them with my life."],
  [7,"Jim","What happened?"],
  [8,"John","One day, a man came to the lodge with an offer. Told us there was a fortune to be made if we reopened one of the roads we'd sworn to keep closed. I told him to take his fortune and shove it."],
  [8,"John","But the promise of riches had already gotten into the heads of some of my brothers. They told me I was holding the guild back. That the old vows were nothing more than superstition."],
  [9,"John","It happened slowly. A brother who spoke against them would find himself relieved of his duties. Another would be accused of breaking some rule nobody had bothered with in a hundred years."],
  [9,"John","One by one, the men I trusted were driven from the lodge."],
  [10,"John","Their places were filled by men who cared more for a heavy purse than their oath. Even my own council began meeting without me."],
  [11,"Jim","They were taking the bloody place from under your nose."],
  [11,"John","Aye. And by the time I understood what was happening, there were precious few brothers left who could do anything about it."],
  [12,"","John looks down at his hands."],
  [12,"John","I'd spent half me life keeping that road shut. There were brothers who never came home from those watches, Jim."],
  [13,"John","We paid dearly for the peace those lads had grown accustomed to. And now they were selling it for a handful of gold."],
  [14,"John","I called a meeting. Thought we could settle it amongst ourselves, as brothers ought to. Instead, they barred the doors behind me."],
  [15,"John","The very man I'd appointed to stand at my right hand stood before the guild and demanded my removal."],
  [16,"John","I looked around that chamber, waiting for someone to speak up. Not one of them did."],
  [16,"","Silence."],
  [17,"John","By morning, I had no guild, no home, and scarcely anything to my name. Took me a good long while to find my feet again."],
  [18,"John","Still. They couldn't take my brewing recipe."],
  [18,"Melvin","Nor, evidently, your wind."],
  [18,"","John manages a small chuckle."],
  [19,"Jim","John, those bastards have got your guild. And from the sound of it, they've got no business running it."],
  [20,"John","We weren't merely guarding roads, Jim. We were holding back an ancient order that once kept this valley in chains. And my own brothers traded that sacred duty for gold, power and empty promises of greatness."],
  [21,"Jim","Then it isn't just your guild those bastards have put in danger, is it?"],
  [22,"John","No. It's the whole valley. We must take back the guild and rid it of the corruption that's taken hold."],
  [22,"Melvin","You haven't abandoned your oath, John. They have."],
  [22,"Jim","Right, then. Let's go knock on their bloody door. I've a few questions of me own."],
  [23,"John","You'd stand beside me? Both of you?"],
  [23,"Melvin","Well, someone has to keep him out of trouble."],
  [23,"","John looks at Jim, then Melvin. For once, he has absolutely nothing to say."],
  [24,"","John lets out a huge fart. Jim and Melvin fall over in disgust."],
  [24,"John","OHOHOHOH!"],
  [25,"Melvin","I'm dead, and I swear I could smell that one."]
];

export function openBetrayal(close, music, speech) {
  const fx = createSfx({sounds:{blast:effect("fart-thunder","poot",1.35)},
    volume:0.5,isMuted:()=>music.muted,isHidden:()=>document.hidden});
  const dialog=document.createElement("dialog");
  dialog.id="betrayal";
  dialog.setAttribute("aria-label","John’s Tragedy");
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
    if(i>index && art[panel]==="laughter" && beats[index][0]!==panel)fx.play("blast");
    index=i;
    image.src=urls[panel];
    image.alt=art[panel];
    dialog.querySelector("header").textContent="John’s Tragedy  ·  "+(i+1)+" / "+beats.length;
    dialog.querySelector("strong").textContent=speaker;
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
  return {mix:0.75,stopSounds:fx.stop,input(code){
    if(["Escape","b","back"].includes(code))leave();
    else if(["ArrowLeft","left","Backspace"].includes(code))back.click();
    else if(["Enter","Space","KeyE","ArrowRight","right","a"].includes(code))next.click();
    else if(code==="KeyO"){music.toggleMute();if(music.muted)fx.stop();}
  }};
}
