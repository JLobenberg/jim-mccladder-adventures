import { caption } from "../input/controllers.js";
import { smashBackstory } from "../data/smashTalk.js";
import { landingLines } from "../data/smashLessons.js";
import { portrait } from "../data/smashFighters.js";
import { lessonIcon } from "./tutorialView.js";

// Only one card at a time. The story card is independent of the tip preference.
export function createSmashIntro(stage, fighter, job, pad, topic, preference, learned, skipRun) {
  let touch=false;
  const asking=topic==="ask", note=topic==="story";
  let page=0;
  const panel=document.createElement("section");
  panel.id="smash-intro";
  panel.setAttribute("role","dialog");
  panel.setAttribute("aria-modal","true");
  panel.setAttribute("aria-labelledby","smash-tip-title");
  panel.innerHTML=`<article>
    <header>Dungeon Smash <span></span></header>
    <div class="lesson-body" aria-live="polite">
      <div class="emblem"></div>
      <div><h2 id="smash-tip-title"></h2><p></p></div>
    </div>
    <nav></nav>
    <footer><small>Review anytime in Journal → Tutorials</small></footer>
  </article>`;
  const find=selector=>panel.querySelector(selector);
  function add(parent,action,label){
    const button=document.createElement("button");
    button.dataset.action=action;
    button.textContent=label+" ";
    button.append(document.createElement("kbd"));
    find(parent).append(button);
    return button;
  }
  const primary=add("nav",asking?"yes":"next",asking?"Yes":note?"Continue":"Got it");
  const secondary=asking?add("nav","no","No"):note?null:add("nav","skip","Skip this run");
  const disable=!asking && !note && add("footer","all","Skip all tutorials");
  let selected=primary, open=true;
  function draw(){
    let title, lines, item;
    if(asking){
      title="Would you like in-game tutorials?";
      lines=["Start with a short guide, then get quiet hints as you explore. Choose Got it to remember a page. Change tutorials anytime in Pause."];
    }else if(note){
      title=job.title;
      lines=smashBackstory(job,fighter);
    }else{
      ({title,item}=topic[page]);
      lines=landingLines(topic[page].ids,fighter,pad,touch);
    }
    find("header span").textContent=asking?"Before you start":note?"A note from Nell":"Field guide · "+(page+1)+" / "+topic.length;
    find("h2").textContent=title;
    find("p").textContent=lines.join(asking || note?"\n\n":"\n");
    find(".emblem").innerHTML=!item?'<img alt="" src="'+portrait(fighter)+'">':lessonIcon(item);
    for(const button of [primary,secondary].filter(Boolean)){
      button.classList.toggle("chosen",button===selected);
      const k=button.querySelector("kbd");
      k.hidden=touch || asking && button!==selected;
      k.textContent=button===selected?(pad?caption("A"):"Enter"):(pad?caption("B"):"K");
    }
    if(disable)disable.querySelector("kbd").textContent=touch?"":pad?caption("Start"):"Esc";
  }
  function act(action){
    if(!open || !action)return;
    if(asking && (action==="left" || action==="right")){
      selected=action==="left"?primary:secondary;
      selected.focus();
      draw();
      return;
    }
    if(action==="confirm")action=selected.dataset.action;
    if(asking && !["yes","no"].includes(action))return;
    if(asking || action==="all")preference.set(action==="yes");
    if(action==="next" && !note){
      learned(topic[page].ids);
      if(++page<topic.length){draw();return;}
    }
    if(action==="skip" && !note)skipRun();
    open=false;
    window.removeEventListener("keydown",key,true);
    panel.remove();
  }
  function key(e){
    if(e.ctrlKey || e.metaKey || e.altKey || e.code==="KeyF")return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if(e.repeat)return;
    if(e.code==="Tab"){
      const list=[...panel.querySelectorAll("button")];
      const i=list.indexOf(document.activeElement);
      list[(i+(e.shiftKey?-1:1)+list.length)%list.length].focus();
      return;
    }
    const focused=panel.contains(document.activeElement) && document.activeElement.dataset.action;
    if(["Enter","Space","KeyE"].includes(e.code))act(focused || "confirm");
    else if(asking)act(({ArrowLeft:"left",ArrowRight:"right",ArrowUp:"left",ArrowDown:"right",KeyY:"yes",KeyN:"no"})[e.code]);
    else if(e.code==="Escape")act(note?"skip":"all");
    else if(e.code==="KeyK")act("skip");
  }
  panel.onfocusin=e=>{
    if(asking && e.target!==selected){selected=e.target;draw();}
  };
  panel.onclick=e=>act(e.target.closest("button")?.dataset.action);
  stage.append(panel);
  window.addEventListener("keydown",key,true);
  draw();
  return {
    get open(){return open;},
    input(isPad,presses,isTouch=false){
      if(!open)return;
      if(isPad!==pad||touch!==isTouch){touch=isTouch;pad=isPad;draw();}
      const bindings=asking?{left:"left",up:"left",right:"right",down:"right",a:"confirm"}:
        {a:"confirm",b:"skip",start:note?"skip":"all"};
      act(bindings[presses.find(b=>bindings[b])]);
    }
  };
}
