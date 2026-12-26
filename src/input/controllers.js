// Standard Gamepad indices describe positions, even when the printed letters differ.
const names=["A","B","X","Y","LB","RB","LT","RT","View","Start","LS","RS","↑","↓","←","→"];
const layouts={
  Xbox:names,
  Nintendo:["B","A","Y","X","L","R","ZL","ZR","−","+","LS","RS"],
  PlayStation:["✕","○","□","△","L1","R1","L2","R2","Share","Options","L3","R3"]
};
export function family(id=""){
  if(/nintendo|switch pro|pro controller|057e/i.test(id))return "Nintendo";
  if(/dualshock|dualsense|playstation|054c|sony.*wireless controller/i.test(id))return "PlayStation";
  return "Xbox";
}
const key="jim-mccladder.pad.";
function read(k){try{return localStorage.getItem(key+k)}catch{return null}}
function write(k,v){try{localStorage.setItem(key+k,v);return true}catch{return false}}
let preference=read("labels"), active;
export function selectLabels(pad){active=pad}
export function caption(text,pad=active){
  const layout=layouts[preference]||layouts[family(pad?.id)];
  if(layout===names||!text)return text;
  return text.replace(/\b(A|B|X|Y|LB|RB|LT|RT|LS|RS|View|Start)\b/g,k=>
    k==="View"&&layout===layouts.PlayStation&&/dualsense|0ce6|0df2/i.test(pad?.id)?"Create":layout[names.indexOf(k)]||k);
}

const signature=p=>[p.id,p.buttons.length,p.axes.length].join("/");
const maps=new Map();
function bindings(p){
  const id=signature(p);
  if(!maps.has(id)){
    let m;
    try{m=JSON.parse(read(id))}catch{}
    maps.set(id,Array.isArray(m)&&m.length===16&&m.every(Number.isInteger)?m:null);
  }
  return maps.get(id);
}
export const down=b=>!!b&&(typeof b==="number"?b>.5:b.pressed||b.value>.5);
export function normalize(p){
  if(p.mapping==null||p.mapping==="standard")return p;
  if(p.mapping!==""||!p.buttons||!p.axes)return null;
  const m=bindings(p);
  if(!m)return null;
  // Bind only controls actually demonstrated by the user. Negative codes
  // encode a confirmed HID eight-way hat on the final axis, neutral > 1.
  const h=p.axes.at(-1);
  return {index:p.index,id:p.id,axes:p.axes,buttons:m.map(i=>{
    if(i>=0)return p.buttons[i];
    const delta=(Math.round((h+1)*3.5)+1+i+8)%8;
    return Number(Math.abs(h)<=1.001 && (delta<=1||delta===7));
  })};
}

export function controllerTest(gamepad,close){
  const root=document.createElement("section");
  root.style.cssText="position:fixed;inset:0;z-index:9999;background:#191a14;color:#ffe2a1;text-align:center;overflow:auto;padding:5vmin;font:clamp(15px,3vmin,24px)/1.45 system-ui;overflow-wrap:anywhere";
  root.innerHTML='<h2>Controller test</h2><div></div><p></p><button></button> <button>Register raw buttons</button> <button>Back (Esc)</button>';
  document.body.append(root);
  const [labels,register,back]=root.querySelectorAll("button");
  for(const btn of [labels,register,back])btn.style.cssText="font:inherit;padding:.35em;margin:.3em;color:inherit;background:#49351a";
  const status=root.querySelector("div"),note=root.querySelector("p");
  status.style.whiteSpace="pre-line";
  status.style.userSelect="text";
  let lastPress="", lastDevice, neutral, target,steps=[],ready=false;
  const cycle=["Auto",...Object.keys(layouts)];
  labels.onclick=()=>{
    preference=cycle[(cycle.indexOf(preference)+1)%cycle.length];
    write("labels",preference);
  };
  register.onclick=()=>{
    target=target?null:gamepad.raw;
    neutral=target?.axes.at(-1);ready=false;steps=[];note.textContent="";
  };
  back.onclick=()=>{root.remove();close()};
  function tick(){
    if(!root.isConnected)return;
    const p=gamepad.raw;
    if(target&&(!p||signature(target)!==signature(p))){target=null;note.textContent="Controller changed. Registration cancelled."}
    labels.textContent="Button labels · "+(preference||"Auto");
    register.hidden=!p||p.mapping!=="";
    register.textContent=target?"Cancel registration":"Register raw buttons";
    if(!p)status.textContent=gamepad.error||"No controller visible to the browser. Focus this window and press a face button. For USB, check the data cable.";
    else{
      const buttons=Array.from(p.buttons,down).flatMap((d,i)=>d?[i]:[]);
      if(lastDevice!==p.index){lastDevice=p.index;lastPress=""}
      if(buttons.length)lastPress=buttons.join(", ");
      const mapped=normalize(p);
      const held=mapped?names.filter((_,i)=>down(mapped.buttons[i])).map(n=>caption(n,p)):[];
      status.textContent=`#${p.index} · ${p.id} · ${p.mapping||"raw"} · ${mapped?(preference&&preference!=="Auto"?preference:family(p.id)):"needs registration"}
Buttons (${p.buttons.length}) · ${buttons.join(", ")||"—"}     Game · ${held.join(" ")||"—"}   Last · ${lastPress||"—"}
Axes · ${Array.from(p.axes,(v,i)=>i+"="+v.toFixed(2)).join("  ")}
${target?"": "Test buttons freely. Hold Start / + / Options to return."}`;
      if(target){
        const i=steps.length,h=p.axes.at(-1),hat=p.axes.length>=5&&neutral>1;
        if(!buttons.length&&(!hat||h>1))ready=true;
        const code=buttons.length===1?buttons[0]:!buttons.length&&hat&&i>=12&&Math.abs(h)<=1.001?-1-Math.round((h+1)*3.5):null;
        if(ready&&code!==null&&!steps.includes(code)){
          steps.push(code);ready=false;
        }
        note.textContent="Release, then press "+caption(names[steps.length],p)+" ("+(steps.length+1)+"/16). Stick axes must be 0 and 1.";
        if(steps.length===16){
          maps.set(signature(p),steps);
          note.textContent=write(signature(p),JSON.stringify(steps))?"Registered on this browser.":"Registered for this page only.";
          target=null;
        }
      }
    }
    requestAnimationFrame(tick);
  }
  tick();

  return {input(code){
    if(code==="Escape")back.onclick();
    if(code==="start"&&!target)setTimeout(()=>{
      if(root.isConnected&&gamepad.raw&&down(normalize(gamepad.raw)?.buttons[9]))back.onclick();
    },750);
  }};
}
