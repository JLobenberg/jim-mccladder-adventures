// Uses the normal dialogue controller and exact per-beat speech; opening/closing
// occurs on normal input, never on audio end. All images are unique story beats.
export function cultistPanels(stage,advance,speech,shots,conversations,onBeat=()=>{}){
  const el=document.createElement("div");el.id="cultist-panels";el.hidden=true;
  el.innerHTML='<style>#cultist-panels:not([hidden]){position:absolute;inset:0;z-index:120;display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:3%;padding:4%;background:linear-gradient(120deg,#30291c,#161610);color:#ffe9be;text-align:left} #cultist-panels img{width:100%;height:100%;min-height:0;object-fit:contain;cursor:pointer}#cultist-panels section{min-width:0;min-height:0;display:grid;grid-template-rows:auto 1fr auto}#cultist-panels header{font:bold clamp(12px,1.8vw,24px) Georgia;color:#e4ae69;border-bottom:1px solid #846737;padding:.45em 0}#cultist-panels article{align-self:center;font:clamp(14px,2vw,28px)/1.35 Georgia;overflow:auto;max-height:100%}#cultist-panels strong{display:block;color:#ffc86b;margin-bottom:.5em}#cultist-panels button{justify-self:end;padding:.5em 1em;color:#2a1d0b;background:#f4c779;border:1px solid #9e7946;border-radius:5px;font:bold clamp(12px,1.4vw,20px) Georgia}</style><img alt=""><section><header>Old Wayroad · The Stranger</header><article><strong></strong><span></span></article><button>Next</button></section>';
  stage.append(el);
  const img=el.querySelector("img"),btn=el.querySelector("button");
  btn.onclick=img.onclick=()=>advance();
  for(const ids of Object.values(shots))for(const id of ids){const pre=new Image();pre.src="./assets/plot/cultist/"+id+".webp";}
  let last=null; const presented=new Set();
  return (phase,page,hidden)=>{
    const scene=phase==="road_clear"?"cultist_road_clear":phase==="meeting"?"cultist_meet":phase==="escape"?"cultist_escape":shots[phase]?phase:null;
    el.hidden=hidden||!scene||!page.open;
    if(el.hidden){if(last!==null){speech.stop();last=null;}return;}
    const id=shots[scene][page.index],key=scene+":"+page.index;
    if(key!==last){
      last=key;img.src="./assets/plot/cultist/"+id+".webp";
      const line=conversations[scene].lines[page.index];
      speech.say(scene,line.speaker,line.text);
      if(!presented.has(key)){presented.add(key);onBeat(scene,page.index);}
    }
    el.querySelector("header").textContent=phase==="road_clear"?"Old Wayroad":phase.startsWith("rescue")?"Old Wayroad · The Rescue":"Old Wayroad · The Stranger";
    el.querySelector("strong").textContent=page.speaker;
    el.querySelector("span").textContent=page.text;
    btn.textContent=page.hasMore?"Next":page.complete?"Continue":"Next";
  };
}
