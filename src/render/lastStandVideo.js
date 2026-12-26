// The delayed-reveal cut uses the approved audio and original sprite render. Prior approved master remains in approved-*.bin.
let media;
export function prepareLastStand(){
  if(media)return media;
  const pending=Promise.all(Array.from({length:6},(_,i)=>fetch("./assets/plot/power/last-stand/delayed-"+String(i).padStart(2,"0")+".bin").then(r=>{if(!r.ok)throw Error("Last Stand media unavailable");return r.arrayBuffer();}))).then(parts=>new Blob(parts,{type:"video/mp4"}));
  media=pending;pending.catch(()=>{if(media===pending)media=null;});return pending;
}
export const HORDE_LINE={time:3.1,duration:2.51,text:"Great Mercivul Jayyzus!",path:"./assets/audio/voices/cultist/bark-horde.mp3"};
export function hordeOffset(time,duration=HORDE_LINE.duration){
  const offset=time-HORDE_LINE.time;return offset>=0&&offset<duration?offset:null;
}
export function openLastStand(close,music){
  const dialog=document.createElement("dialog");
  dialog.setAttribute("aria-label","Farty's power reveal");
  dialog.style.cssText="border:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden;background:#100d19";
  dialog.innerHTML='<video playsinline preload="auto" style="width:100%;height:100%;display:block;object-fit:contain"></video><div style="position:absolute;bottom:4%;right:3%;display:flex;gap:.5em"><button>Play / Pause</button><button>Replay</button><button>Back to menu</button></div>';
  const v=dialog.querySelector("video"),buttons=[...dialog.querySelectorAll("button")];
  for(const b of buttons)b.style.cssText="background:#211106dd;color:#ffe7b0;font:bold clamp(14px,2.1vh,22px) Georgia;padding:10px 14px;border:1px solid #dfa453;border-radius:6px;cursor:pointer";
  const [play,replay,back]=buttons;
  const voice=new Audio(HORDE_LINE.path);voice.preload="auto";voice.volume=.92;
  const caption=document.createElement("div");
  caption.style.cssText="position:absolute;bottom:12%;left:6%;right:6%;text-align:center;color:#ffe9be;font:bold clamp(16px,2.6vh,30px) Georgia;text-shadow:0 2px 3px #000,1px 0 2px #000;pointer-events:none";caption.hidden=true;
  caption.textContent="Jim: "+HORDE_LINE.text;caption.setAttribute("data-horde-caption","");dialog.append(caption);
  let pendingVoice=false;
  function syncVoice(){
    const offset=hordeOffset(v.currentTime,Number.isFinite(voice.duration)?voice.duration:HORDE_LINE.duration);
    caption.hidden=offset===null||v.seeking;
    if(offset===null||v.paused||v.seeking||v.muted||music.muted||document.hidden||closed){
      voice.pause();return;
    }
    if(!voice.readyState)return;
    if(Math.abs(voice.currentTime-offset)>.20)voice.currentTime=offset;
    if(voice.paused&&!pendingVoice){pendingVoice=true;voice.play().catch(()=>{}).finally(()=>{pendingVoice=false;});}
  }
  for(const event of ["timeupdate","play","pause","seeking","seeked","volumechange","ended"])v.addEventListener(event,syncVoice);
  voice.addEventListener("loadedmetadata",syncVoice);
  document.addEventListener("visibilitychange",syncVoice);
  v.muted=music.muted;let objectUrl;
  let closed=false;
  function start(){v.play().catch(()=>{play.textContent="Play reveal";play.focus();});}
  function exit(){if(closed)return;closed=true;voice.pause();voice.removeAttribute("src");voice.load();document.removeEventListener("visibilitychange",syncVoice);v.pause();v.removeAttribute("src");v.load();if(objectUrl)URL.revokeObjectURL(objectUrl);dialog.close();dialog.remove();close();}
  play.onclick=()=>{if(!objectUrl){loadReveal();return;}if(v.paused){play.textContent="Play / Pause";start();}else v.pause();};
  replay.onclick=()=>{voice.pause();voice.currentTime=0;v.currentTime=0;start();};back.onclick=exit;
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
  return {mix:0,stopSounds(){v.muted=true;voice.pause();},input(code){
    if(code==="KeyO"){music.toggleMute();v.muted=music.muted;syncVoice();return;}
    if(["Escape","b","back"].includes(code)){exit();return;}
    if(["left","right","up","down","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Tab"].includes(code)){
      const step=["left","up","ArrowLeft","ArrowUp"].includes(code)?-1:1,pos=buttons.indexOf(document.activeElement);
      buttons[pos<0?0:(pos+step+buttons.length)%buttons.length].focus();
    }else if(["Enter","Space","KeyE","a"].includes(code)){
      if(buttons.includes(document.activeElement))document.activeElement.click();else play.click();
    }
  }};
}
