// Keep the controls outside the scaled canvas. Each simultaneous contact owns
// just its own action, and cannot click through to a newly opened dialogue.
export function createTouch({stick,cluster,intent,press,allowed,blocked,command,skill,cancel,extra=[]}){
  const coarse=matchMedia("(pointer:coarse)");
  const root=document.createElement("div");
  root.id="thumbs";root.hidden=true;
  const fire=cluster.querySelector("[data-fire]");
  const controls=[];
  function button(parent,label,id){
    const b=document.createElement("button");
    b.type="button";b.textContent=label;b.dataset.touch=id;parent.append(b);
    controls.push([b,id]);return b;
  }
  const held=new Map();
  for(const [id,label] of [["attack","Smack"],["splash",skill||"Foam"],["block","Block"],["dodge","Dodge"]]){
    const b=button(cluster,label,id);
    b.onpointerdown=e=>{
      if(e.button!==0||held.has(id)||blocked()||!allowed(id))return;
      e.preventDefault();b.setPointerCapture(e.pointerId);
      held.set(id,e.pointerId);intent[id]=true;
      if(id!=="block")press(id);
    };
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
      if(held.get(id)!==e.pointerId)return;
      held.delete(id);intent[id]=false;
    };
  }
  const drawer=document.createElement("div");drawer.hidden=true;
  const toggle=button(root,"☰","menu");
  toggle.ariaLabel="Quick menu";
  const close=()=>{if(drawer.hidden)return;drawer.hidden=true;toggle.ariaExpanded="false";};
  toggle.onclick=()=>{drawer.hidden=!drawer.hidden;toggle.ariaExpanded=String(!drawer.hidden);};
  for(const [id,cmd] of [["Pause","start"],["Backpack","pack"],["Journal","back"],["Brew","lt"],["Drink","y"],["Check","check"]]){
    button(drawer,id,id).onclick=()=>{close();if(!blocked()&&allowed(id))command(cmd);};
  }
  // Extra abilities (the midgame prototype): shown only once `ready()`, in the cluster's top row.
  for(const x of extra){
    const b=button(cluster,x.label,x.id);
    b.onpointerdown=e=>{if(e.button===0&&!blocked()){e.preventDefault();x.press();}};
  }
  const isReady=id=>extra.find(x=>x.id===id)?.ready();
  button(cluster,"Use","use").onclick=()=>{if(!blocked())command("a");};
  root.append(stick,cluster,drawer);document.body.append(root);
  stick.hidden=cluster.hidden=false;
  root.oncontextmenu=e=>e.preventDefault();
  root.onpointerdown=e=>{if(e.target!==toggle&&!drawer.contains(e.target))close();};
  function clear(){
    for(const id of held.keys())intent[id]=false;
    held.clear();close();
    if(stick.style.length){stick.style.removeProperty("--dx");stick.style.removeProperty("--dy");}
  }
  let mode="";
  return {get enabled(){return coarse.matches;},clear,update(paused,pad,aiming){
    const active=coarse.matches&&!pad&&!paused;
    const next=active?controls.map(([,id])=>+!!allowed(id)+2*!!isReady(id)).join("")+allowed("ranged")+aiming:"";
    if(mode===next)return;
    mode=next;root.hidden=!active;
    document.body.classList.toggle("thumb-play",active);
    if(!active){cancel();return;}
    for(const [b,id] of controls)b.hidden=extra.some(x=>x.id===id)?!isReady(id)||aiming:!allowed(id);
    fire.hidden=!allowed("ranged");
    for(const b of cluster.querySelectorAll("[data-turn]"))b.hidden=!aiming;
  }};
}
