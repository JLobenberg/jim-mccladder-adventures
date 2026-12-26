// The delayed-reveal cut uses the approved audio and original sprite render. Prior approved master remains in approved-*.bin.
let media;
export function prepareLastStand(){
  return media??=Promise.all(Array.from({length:6},(_,i)=>fetch("./assets/plot/power/last-stand/delayed-"+String(i).padStart(2,"0")+".bin").then(r=>{if(!r.ok)throw Error("Last Stand media unavailable");return r.arrayBuffer();}))).then(parts=>new Blob(parts,{type:"video/mp4"}));
}
export function openLastStand(close,music){
  const dialog=document.createElement("dialog");
  dialog.setAttribute("aria-label","Farty's power reveal");
  dialog.style.cssText="border:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden;background:#100d19";
  dialog.innerHTML='<video playsinline preload="auto" style="width:100%;height:100%;display:block;object-fit:contain"></video><div style="position:absolute;bottom:4%;right:3%;display:flex;gap:.5em"><button>Play / Pause</button><button>Replay</button><button>Back to menu</button></div>';
  const v=dialog.querySelector("video"),buttons=[...dialog.querySelectorAll("button")];
  for(const b of buttons)b.style.cssText="background:#211106dd;color:#ffe7b0;font:bold clamp(14px,2.1vh,22px) Georgia;padding:10px 14px;border:1px solid #dfa453;border-radius:6px;cursor:pointer";
  const [play,replay,back]=buttons;
  v.muted=music.muted;let objectUrl;
  let closed=false;
  function start(){v.play().catch(()=>{play.textContent="Play reveal";play.focus();});}
  function exit(){if(closed)return;closed=true;v.pause();v.removeAttribute("src");v.load();if(objectUrl)URL.revokeObjectURL(objectUrl);dialog.close();dialog.remove();close();}
  play.onclick=()=>{if(v.paused){play.textContent="Play / Pause";start();}else v.pause();};
  replay.onclick=()=>{v.currentTime=0;start();};back.onclick=exit;
  dialog.oncancel=e=>{e.preventDefault();exit();};
  v.onended=()=>{back.textContent="Finish · Back to menu";back.focus();};
  v.onerror=()=>{play.textContent="Video unavailable";play.disabled=true;replay.disabled=true;back.focus();};
  document.body.append(dialog);dialog.showModal();play.textContent="Loading reveal…";play.disabled=true;replay.disabled=true;
  prepareLastStand().then(blob=>{if(closed)return;objectUrl=URL.createObjectURL(blob);v.src=objectUrl;play.disabled=false;replay.disabled=false;play.textContent="Play / Pause";start();}).catch(()=>{play.textContent="Video unavailable";back.focus();});
  return {mix:0,stopSounds(){v.muted=true;},input(code){
    if(code==="KeyO"){music.toggleMute();v.muted=music.muted;return;}
    if(["Escape","b","back"].includes(code)){exit();return;}
    if(["left","right","up","down","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Tab"].includes(code)){
      const step=["left","up","ArrowLeft","ArrowUp"].includes(code)?-1:1,pos=buttons.indexOf(document.activeElement);
      buttons[pos<0?0:(pos+step+buttons.length)%buttons.length].focus();
    }else if(["Enter","Space","KeyE","a"].includes(code)){
      if(buttons.includes(document.activeElement))document.activeElement.click();else play.click();
    }
  }};
}
