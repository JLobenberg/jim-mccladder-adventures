import {effectsLevel} from "../audio/levels.js";
// Grounded-reveal cut retains the precise delayed timeline and AAC stream. Prior approved and delayed masters remain intact.
let media;
export function prepareLastStand(){
  if(media)return media;
  const pending=Promise.all(Array.from({length:6},(_,i)=>fetch("./assets/plot/power/last-stand/grounded-"+String(i).padStart(2,"0")+".bin").then(r=>{if(!r.ok)throw Error("Last Stand media unavailable");return r.arrayBuffer();}))).then(parts=>new Blob(parts,{type:"video/mp4"}));
  media=pending;pending.catch(()=>{if(media===pending)media=null;});return pending;
}
export const HORDE_LINE={time:3.1,duration:2.51,text:"Great Mercivul Jayyzus!",path:"./assets/audio/voices/cultist/bark-horde.mp3"};
export function hordeOffset(time,duration=HORDE_LINE.duration){
  const offset=time-HORDE_LINE.time;return offset>=0&&offset<duration?offset:null;
}
// These timestamps refer to the exact delayed Last Stand source (30 fps):
// 9.6s: Farty has reached the friends; shield first appears around 9.9s.
// 17.4s: full wind dome, immediately before the frontal release.
export const RESCUE_CUES=[
  {id:"arrival",time:9.667,speaker:"Mr. Farty Pants",text:"What in God’s name were ye fellas doin’ out here? Right, you lot. Back through that gate. You’ve no claim on this land!",art:"./assets/plot/cultist/farty-rescue-arrival.webp",voice:"./assets/audio/voices/cultist/farty-rescue-arrival.mp3"},
  {id:"shield",time:17.4,speaker:"Mr. Farty Pants",text:"You’ll not be laying another finger on them.",art:"./assets/plot/cultist/farty-rescue-shield.webp",voice:"./assets/audio/voices/cultist/farty-rescue-shield.mp3"}
];
export function nextRescueCue(time,seen){
  return RESCUE_CUES.find(c=>time>=c.time&&!seen.has(c.id))??null;
}
// Original high-view film only. The same existing recorded exclamation is
// spoken once over two consecutive stills. RESCUE_CUES stays unchanged for
// Claude's interactive version, which imports those two rescue panels.
export const HORDE_CUE={
  id:"horde",time:HORDE_LINE.time,speaker:"Jim",text:HORDE_LINE.text,voice:HORDE_LINE.path,
  frames:[
    {art:"./assets/plot/cultist/horde-reaction.webp",alt:"An exhausted Jim and Melvin see the first cultists advance."},
    {art:"./assets/plot/cultist/horde-advance.webp",alt:"A mass of hooded cultists advances out of the glowing road gate."}
  ]
};
export const LAST_STAND_CUES=[HORDE_CUE,...RESCUE_CUES];
export const nextLastStandCue=(time,seen)=>LAST_STAND_CUES.find(c=>time>=c.time&&!seen.has(c.id))??null;
export const hordeFrameAt=seconds=>seconds>=1.3?1:0;

export function openLastStand(close,music){
  const dialog=document.createElement("dialog");
  dialog.setAttribute("aria-label","Farty's power reveal");
  dialog.style.cssText="border:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden;background:#100d19";
  dialog.innerHTML='<video playsinline preload="auto" style="width:100%;height:100%;display:block;object-fit:contain"></video><div style="position:absolute;bottom:4%;right:3%;display:flex;gap:.5em"><button>Play / Pause</button><button>Replay</button><button>Back to menu</button></div>';
  const v=dialog.querySelector("video"),buttons=[...dialog.querySelectorAll("button")];
  for(const b of buttons)b.style.cssText="background:#211106dd;color:#ffe7b0;font:bold clamp(14px,2.1vh,22px) Georgia;padding:10px 14px;border:1px solid #dfa453;border-radius:6px;cursor:pointer";
  const [play,replay,back]=buttons;
  const voice=new Audio(HORDE_LINE.path);voice.preload="auto";voice.volume=.92*effectsLevel.value;
  const caption=document.createElement("div");
  caption.style.cssText="position:absolute;bottom:12%;left:6%;right:6%;text-align:center;color:#ffe9be;font:bold clamp(16px,2.6vh,30px) Georgia;text-shadow:0 2px 3px #000,1px 0 2px #000;pointer-events:none";caption.hidden=true;
  caption.textContent="Jim: "+HORDE_LINE.text;caption.setAttribute("data-horde-caption","");dialog.append(caption);
  const seen=new Set();
  let activeCue=null,activeNarration=null,pendingNarration=false,frameHandle=null,hordeFrame=0,hordeTimer=null;
  const narrationVoices=new Map(LAST_STAND_CUES.map(c=>{
    const a=new Audio(c.voice);a.preload="auto";a.volume=effectsLevel.value;
    for(const frame of c.frames??[{art:c.art}]){const img=new Image();img.src=frame.art;}
    return [c.id,a];
  }));
  const controls=v.nextElementSibling;
  const panel=document.createElement("div");
  panel.setAttribute("data-rescue-panel","");
  panel.setAttribute("role","group");
  panel.setAttribute("aria-label","Farty's intervention");
  panel.style.cssText="position:absolute;inset:0;z-index:3;display:none;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:3%;padding:4%;background:linear-gradient(120deg,#30291c,#161610);color:#ffe9be;text-align:left;box-sizing:border-box";
  panel.innerHTML='<img alt="" style="width:100%;height:100%;min-height:0;object-fit:contain;cursor:pointer"><section style="min-width:0;min-height:0;display:grid;grid-template-rows:auto 1fr auto"><header style="font:bold clamp(12px,2vh,24px) Georgia;color:#e4ae69;border-bottom:1px solid #846737;padding:.45em 0">Old Wayroad · The Rescue</header><article style="align-self:center;font:clamp(14px,2.5vh,28px)/1.35 Georgia;overflow:auto;max-height:100%"><strong style="display:block;color:#ffc86b;margin-bottom:.5em"></strong><span></span></article><button style="justify-self:end;padding:.5em 1em;color:#2a1d0b;background:#f4c779;border:1px solid #9e7946;border-radius:5px;font:bold clamp(12px,2vh,20px) Georgia">Continue</button></section>';
  const panelImage=panel.querySelector("img"),advance=panel.querySelector("button");
  dialog.append(panel);
  function syncNarration(){
    const a=activeNarration;
    if(!a)return;
    if(closed||music.muted||document.hidden){a.pause();return;}
    if(a.paused&&!a.ended&&!pendingNarration){
      pendingNarration=true;a.play().catch(()=>{}).finally(()=>{pendingNarration=false;});
    }
  }
  function showCue(c){
    if(closed||activeCue||seen.has(c.id))return;
    seen.add(c.id);activeCue=c;
    v.pause();v.currentTime=c.time;voice.pause();
    activeNarration=narrationVoices.get(c.id);activeNarration.currentTime=0;
    hordeFrame=0;
    if(c.id==="horde"){
      panel.querySelector("header").textContent="Old Wayroad · The Horde";
      showHordeFrame(0);
      // Muted playback or a failed/blocked voice can still advance the art.
      hordeTimer=setTimeout(()=>{if(activeCue===c&&(music.muted||activeNarration?.paused))showHordeFrame(1);},1500);
    }else{
      panel.querySelector("header").textContent="Old Wayroad · The Rescue";
      panelImage.src=c.art;panelImage.alt="Farty protects his companions";advance.textContent="Continue";
    }
    panel.querySelector("strong").textContent=c.speaker;panel.querySelector("span").textContent=c.text;
    panel.dataset.cue=c.id;panel.style.display="grid";controls.style.visibility="hidden";caption.hidden=true;
    advance.focus();syncNarration();
  }
  function showHordeFrame(index){
    if(activeCue?.id!=="horde")return;
    hordeFrame=index;
    const frame=HORDE_CUE.frames[index];
    panelImage.src=frame.art;panelImage.alt=frame.alt;
    advance.textContent=index===0?"Next":"Continue";
  }
  narrationVoices.get("horde").addEventListener("timeupdate",()=>{
    if(activeCue?.id==="horde"&&hordeFrame===0&&hordeFrameAt(activeNarration.currentTime)===1)showHordeFrame(1);
  });
  function advanceCue(){
    if(activeCue?.id==="horde"&&hordeFrame===0){showHordeFrame(1);return;}
    dismissCue();
  }
  function dismissCue(resume=true){
    if(!activeCue)return;
    clearTimeout(hordeTimer);hordeTimer=null;
    activeNarration?.pause();activeNarration=null;activeCue=null;
    panel.style.display="none";delete panel.dataset.cue;controls.style.visibility="visible";
    if(resume){play.focus();start();}
  }
  advance.onclick=panelImage.onclick=advanceCue;
  function checkCue(){
    if(closed||activeCue||v.paused||v.seeking)return;
    const c=nextLastStandCue(v.currentTime,seen);if(c)showCue(c);
  }
  function frameCue(){checkCue();if(!closed)frameHandle=v.requestVideoFrameCallback(frameCue);}
  v.addEventListener("timeupdate",checkCue);
  if(v.requestVideoFrameCallback)frameHandle=v.requestVideoFrameCallback(frameCue);
  document.addEventListener("visibilitychange",syncNarration);
  let pendingVoice=false;
  function syncVoice(){
    // The cinematic interlude owns the exact voiced line now; don't replay
    // that line over the resumed film or repeat the old subtitle.
    if(seen.has("horde")){caption.hidden=true;voice.pause();return;}
    const offset=hordeOffset(v.currentTime,Number.isFinite(voice.duration)?voice.duration:HORDE_LINE.duration);
    caption.hidden=offset===null||v.seeking;
    if(activeCue||offset===null||v.paused||v.seeking||v.muted||music.muted||document.hidden||closed){
      voice.pause();return;
    }
    if(!voice.readyState)return;
    if(Math.abs(voice.currentTime-offset)>.20)voice.currentTime=offset;
    if(voice.paused&&!pendingVoice){pendingVoice=true;voice.play().catch(()=>{}).finally(()=>{pendingVoice=false;});}
  }
  for(const event of ["timeupdate","play","pause","seeking","seeked","volumechange","ended"])v.addEventListener(event,syncVoice);
  voice.addEventListener("loadedmetadata",syncVoice);
  document.addEventListener("visibilitychange",syncVoice);
  v.muted=music.muted;v.volume=effectsLevel.value;let objectUrl;
  let closed=false;
  function start(){if(activeCue)return;v.play().catch(()=>{play.textContent="Play reveal";play.focus();});}
  function exit(){if(closed)return;closed=true;dismissCue(false);for(const a of narrationVoices.values()){a.pause();a.removeAttribute("src");a.load();}document.removeEventListener("visibilitychange",syncNarration);if(frameHandle!==null)v.cancelVideoFrameCallback?.(frameHandle);voice.pause();voice.removeAttribute("src");voice.load();document.removeEventListener("visibilitychange",syncVoice);v.pause();v.removeAttribute("src");v.load();if(objectUrl)URL.revokeObjectURL(objectUrl);dialog.close();dialog.remove();close();}
  play.onclick=()=>{if(!objectUrl){loadReveal();return;}if(v.paused){play.textContent="Play / Pause";start();}else v.pause();};
  replay.onclick=()=>{dismissCue(false);seen.clear();voice.pause();voice.currentTime=0;v.currentTime=0;back.textContent="Back to menu";start();};back.onclick=exit;
  dialog.oncancel=e=>{e.preventDefault();exit();};
  v.onended=()=>{back.textContent="Finish · Back to menu";back.focus();};
  v.onerror=()=>{play.textContent="Video unavailable";play.disabled=true;replay.disabled=true;back.focus();};
  document.body.append(dialog);dialog.showModal();play.textContent="Loading reveal…";play.disabled=true;replay.disabled=true;
  function loadReveal(){
    if(closed||objectUrl)return;
    play.textContent="Loading reveal…";play.disabled=true;replay.disabled=true;
    prepareLastStand().then(blob=>{
      if(closed)return;objectUrl=URL.createObjectURL(blob);v.src=objectUrl;play.disabled=false;replay.disabled=false;play.textContent="Play / Pause";start();
    }).catch(()=>{
      if(closed)return;play.textContent="Retry reveal";play.disabled=false;replay.disabled=true;play.focus();
    });
  }
  loadReveal();
  return {mix:0,get narrating(){return !!activeCue;},stopSounds(){v.muted=true;voice.pause();activeNarration?.pause();},input(code){
    if(code==="KeyO"){music.toggleMute();v.muted=music.muted;syncVoice();syncNarration();return;}
    if(["Escape","b","back"].includes(code)){exit();return;}
    if(activeCue){if(["Enter","Space","KeyE","a"].includes(code))advanceCue();return;}
    if(["left","right","up","down","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Tab"].includes(code)){
      const step=["left","up","ArrowLeft","ArrowUp"].includes(code)?-1:1,pos=buttons.indexOf(document.activeElement);
      buttons[pos<0?0:(pos+step+buttons.length)%buttons.length].focus();
    }else if(["Enter","Space","KeyE","a"].includes(code)){
      if(buttons.includes(document.activeElement))document.activeElement.click();else play.click();
    }
  }};
}
