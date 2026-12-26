import {caption} from "../input/controllers.js";
import {tutorialPreference} from "../story/smashProfiles.js";
import { createGamepad } from "../input/gamepad.js";
import { createNameKeyboard } from "./nameKeyboard.js";
import {fighters,portrait} from "../data/smashFighters.js";

export function chooseFighter(){
  const panel=document.createElement("section");
  panel.id="smash-pick";
  panel.setAttribute("aria-label","Choose your Dungeon Smash fighter");
  panel.innerHTML=`<style>
    #smash-pick{position:fixed;inset:0;z-index:1100;display:grid;place-content:center;text-align:center;
      font:800 min(2.65vh,1.56vw) var(--game-font);color:#fff1cc;
      background:radial-gradient(ellipse at 50% 35%,#245849,#0a241e 67%,#071410)}
    #smash-pick article{width:55em;padding:1.1em 2em;border:.19em double #d8a74e;outline:.18em solid #42261e;
      box-shadow:inset 0 0 0 .22em #361d16,inset 0 0 0 .31em #99662f,0 .8em 3em #0007}
    #smash-pick header{color:#ffd683;letter-spacing:.24em;font-size:.86em;text-transform:uppercase}
    #smash-pick h1{font:900 2.4em Georgia,serif;margin:.13em 0 .55em;text-shadow:0 .09em #452016}
    #smash-pick nav{display:flex;gap:.6em}
    #smash-pick button{color:inherit;font:inherit;background:#102a24;border:.13em solid #87673d;cursor:pointer}
    #smash-pick nav button{flex:1;padding:.65em 0 .6em;line-height:1.3}
    #smash-pick img{width:6.4em;display:block;margin:auto auto .5em;image-rendering:pixelated}
    #smash-pick small{display:block;color:#ffd789;font-size:.83em}
    #smash-pick [aria-pressed=true]{background:#74342c;border-color:#ffe18f;transform:translateY(-.3em);box-shadow:0 .3em #44201a}
    #smash-pick strong{display:block;margin:1em 0 .24em;color:#ffda81;font-size:1.24em}
    #smash-pick blockquote{font:italic 1.17em Georgia,serif;color:#c8f3cb;margin:.7em auto 1em}
    #smash-pick footer{display:flex;justify-content:center;gap:1em;align-items:center}
    #smash-pick footer button{padding:.42em 1.25em}
    #smash-pick #enter-smash{background:#f6c665;color:#321714;border-color:#ffe595;font-weight:1000}
    #smash-pick button:hover,#smash-pick button:focus-visible{outline:2px solid #ffe595}
    #smash-pick [hidden]{display:none}
    #smash-pick form{width:36em;padding:2em;margin:auto;border:.18em double #e7bd6c;background:#112e26;box-shadow:0 1em 4em #0006}
    #smash-pick form h1{font-size:2em;margin:.4em auto .7em}
    #smash-pick form p{line-height:1.5;color:#e8e4cd}
    #smash-pick input{display:block;width:80%;margin:.6em auto 1em;font:inherit;font-size:1.3em;text-align:center;background:#fff1cc;color:#20160b;border:.14em solid #d8a74e;padding:.45em;user-select:text}
    #smash-pick form small{margin:1em auto}
    #smash-pick form button[type=submit]{background:#ffda81;color:#311f14}
    #smash-pick #profile-switch{padding:.3em 1em;max-width:33em;vertical-align:middle;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #smash-pick .manage{padding:.3em .7em;color:#ffda81}
    #smash-pick #book{width:36em;background:#112e26;padding:2em}
    #book h1{font-size:1.9em;overflow-wrap:anywhere}
    #book p{line-height:1.5;margin:1em auto;color:#e8e4cd}
    #book .options{display:grid;gap:.4em;max-height:16em;overflow:auto;padding:.4em}
    #book button{padding:.55em;overflow-wrap:anywhere}
    #book button:focus{outline:.12em solid #ffe595;background:#74342c}
    #book .danger{color:#ffb7a0}
    #book small{margin-top:1em}
  </style><form hidden>
    <header>◆　The regulars’ book　◆</header>
    <h1>Welcome to Dungeon Smash</h1>
    <label>Please enter your name<input aria-label="Player name" maxlength="20" autocomplete="off" placeholder="Your name" required></label>
    <p>We’ll remember your tutorial choices and completed lessons on this device. Use the same name for your next dungeon.</p>
    <small>Type a name or use the controller</small>
    <footer><button type="button">Back</button><button type="submit">Continue　▸</button></footer>
    <br><button class="manage" type="button">Manage Profiles · F2 / ${caption("LB")}</button>
  </form><article><button id="profile-switch"></button> <button class="manage">Manage Profiles · F2 / ${caption("LB")}</button><h1>Choose your fighter</h1>
    <nav>${fighters.map(f=>`<button><img src="${portrait(f)}" alt="">${f.id==="farty"?"Farty":f.name.split(" ")[0]}<small>${f.role}</small></button>`).join("")}</nav>
    <div aria-live="polite"><strong></strong><div class="detail"></div><blockquote></blockquote></div>
    <footer><button id="back-smash">Back</button> ← →　Choose <button id="enter-smash">Enter dungeon　▸</button></footer></article>
  <article id="book" hidden aria-labelledby="book-title">
    <header>◆　The regulars’ book　◆</header>
    <h1 id="book-title"></h1><p role="status"></p>
    <div class="options"></div>
    <small>↑ ↓ Choose　 Enter / ${caption("A")} Select　 Esc / ${caption("B")} Back</small>
  </article>`;
  document.body.append(panel);
  const form=panel.querySelector("form"),field=form.querySelector("input");
  const article=panel.querySelector("article"),change=panel.querySelector("#profile-switch");
  let profile=tutorialPreference(window);
  const gamepad = createGamepad();
  let editor;
  const book=panel.querySelector("#book"), options=book.querySelector(".options");
  let back, fromForm;
  function screen(title,text,buttons,cancel,focus=0){
    book.querySelector("h1").textContent=title;
    book.querySelector("p").textContent=text;
    back=cancel;
    options.replaceChildren();
    for(const [label,act,danger] of buttons){
      const button=document.createElement("button");
      button.textContent=label;
      if(danger)button.className="danger";
      button.onclick=act;
      options.append(button);
    }
    options.children[focus].focus();
  }
  function closeBook(){
    book.hidden=true;
    editName(fromForm || !profile.name);
    if(!article.hidden)cards[index].focus();
  }
  function listProfiles(message="",focus=profile.name){
    const names=profile.profiles();
    const rows=names.map(name=>[name+(name===profile.name?"　·　Current":""),()=>actions(name)]);
    rows.push(["Enter a name",()=>{fromForm=true;closeBook();}],["Back",closeBook]);
    screen("Manage Profiles",message || (names.length?"Choose a player on this device.":"No profiles yet."),rows,closeBook,Math.max(0,names.indexOf(focus)));
  }
  function actions(name){
    const cancel=()=>listProfiles("",name);
    screen(name,"Dungeon Smash tutorials on this device",[
      ["Select profile",()=>{
        if(!profile.profiles().includes(name))return listProfiles("Profile no longer available.");
        profile.select(name);
        profile=tutorialPreference(window);
        fromForm=false;
        closeBook();
      }],
      ["Reset tutorials",()=>confirmChange(name,false)],
      ["Delete profile",()=>confirmChange(name,true),true],
      ["Back",cancel]
    ],cancel);
  }
  function confirmChange(name,remove){
    const cancel=()=>actions(name);
    const text=remove?"Delete this name, its tutorial choice and all learned lessons for every fighter?":
      "Keep this name, clear learned lessons for every fighter and ask about tutorials again next run?";
    screen((remove?"Delete “":"Reset tutorials for “")+name+"”?",text+" Runs and campaign saves stay intact.",[
      ["Cancel",cancel],[remove?"Delete profile":"Reset tutorials",()=>{
        const active=name===profile.name;
        const ok=remove?profile.remove(name):profile.reset(name);
        profile=tutorialPreference(window);
        if(!ok)return listProfiles("Couldn’t update this profile. Check browser storage.",name);
        if(remove && active){fromForm=true;closeBook();field.value="";return;}
        listProfiles(remove?"Deleted “"+name+"”.":"Tutorials reset for “"+name+"”.",name);
      },true]
    ],cancel);
  }
  function manage(){
    editor.close();
    fromForm=!form.hidden;
    form.hidden=article.hidden=true;
    book.hidden=false;
    listProfiles();
  }
  function bookInput(action){
    const buttons=[...options.children], index=buttons.indexOf(document.activeElement);
    if(action==="b")back();
    else if(action==="a" && index>=0)buttons[index].click();
    else if(typeof action==="number")buttons[(index+action+buttons.length)%buttons.length].focus();
  }
  for(const button of panel.querySelectorAll(".manage"))button.onclick=manage;
  function editName(edit){
    editor.close();
    form.hidden=!edit;
    article.hidden=edit;
    if(edit){
      field.value=profile.name;
      field.focus();
      field.select();
      if(gamepad.connected)editor.open("Dungeon Smash · Player name");
    }else{
      change.textContent=profile.name+"　·　"+profile.count+" learned　·　Switch profile (P / Y)";
      change.blur();
    }
  }
  function submit(){
    if(!profile.select(field.value)){
      if(editor.active)return editor.error("Enter a player name");
      field.value="";
      field.reportValidity();
      return;
    }
    profile=tutorialPreference(window);
    editName(false);
  }
  form.onsubmit=e=>{e.preventDefault();submit();};
  change.onclick=()=>editName(true);
  const cards=[...panel.querySelectorAll("nav button")];
  let index=0;
  function select(i){
    index=(i+cards.length)%cards.length;
    cards.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===index)));
    const f=fighters[index];
    panel.querySelector("strong").textContent=f.name+"　·　"+f.hearts+" ♥　·　"+f.skill+" (C / RT)";
    panel.querySelector(".detail").textContent=f.detail;
    panel.querySelector("blockquote").textContent="“"+f.quote+"”";
  }
  select(0);
  return new Promise(resolve=>{
    let frame,previous;
    function finish(back=false){
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown",key);
      panel.remove();
      resolve(back?null:fighters[index].id);
    }
    const cancel=()=>profile.name?editName(false):finish(true);
    form.querySelector("footer button").onclick=cancel;
    editor=createNameKeyboard(form,field,{done:submit,cancel,manage});
    // Swallow the launch press so it never types the first letter.
    gamepad.poll(0);
    editName(!profile.name);
    function key(e){
      if(!book.hidden){
        e.preventDefault();
        if(e.repeat)return;
        if(["Escape","Backspace"].includes(e.code))bookInput("b");
        else if(["Enter","Space","KeyE"].includes(e.code))bookInput("a");
        else if(["ArrowUp","ArrowLeft"].includes(e.code) || (e.code==="Tab" && e.shiftKey))bookInput(-1);
        else if(["ArrowDown","ArrowRight","Tab"].includes(e.code))bookInput(1);
        return;
      }
      if(e.code==="F2" || (document.activeElement?.matches(".manage") && ["Enter","Space"].includes(e.code))){
        e.preventDefault();
        if(!e.repeat)manage();
        return;
      }
      if(!form.hidden){
        if(e.code==="Escape"){e.preventDefault();cancel();}
        return;
      }
      if(e.code==="KeyP" || (document.activeElement===change && ["Enter","Space"].includes(e.code))){
        e.preventDefault();editName(true);return;
      }
      const code=e.code;
      if(["ArrowLeft","ArrowUp","KeyA","KeyW"].includes(code))select(index-1);
      else if(["ArrowRight","ArrowDown","KeyD","KeyS"].includes(code))select(index+1);
      else if(["Escape","Backspace"].includes(code))finish(true);
      else if(["Enter","Space","KeyE"].includes(code)){
        if(!e.repeat)finish(document.activeElement===panel.querySelector("#back-smash"));
      }else return;
      e.preventDefault();
    }
    cards.forEach((b,i)=>{b.onclick=()=>select(i);b.onfocus=()=>select(i)});
    panel.querySelector("#enter-smash").onclick=()=>finish();
    panel.querySelector("#back-smash").onclick=()=>finish(true);
    window.addEventListener("keydown",key);
    function pad(now){
      const {presses}=gamepad.poll(previous===undefined ? 0 : (now-previous)/1000);
      previous=now;
      const action=presses.includes("b") ? "b" : presses.find(b=>["start","a","b","x","y","lb","rb","up","down","left","right"].includes(b));
      if(action){
        const dir=["up","left"].includes(action)?-1:["down","right"].includes(action)?1:0;
        if(!book.hidden)bookInput(dir || action);
        else if(action==="lb")manage();
        else if(!form.hidden){
          editor.open("Dungeon Smash · Player name");
          editor.press(action);
          if(!panel.isConnected)return;
        }else if(action==="y")editName(true);
        else if(["start","a","b"].includes(action))return finish(action==="b");
        else if(dir)select(index+dir);
      }
      frame=requestAnimationFrame(pad);
    }
    frame=requestAnimationFrame(pad);
  });
}
