// Development-only. Coordinates are in the original 1536 x 1024 parts sheet.
export const duration=5.6;
function ease(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
const arc=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d);
const rotate=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];

export function drinkPose(t){
  const lift=arc(t,.58,1.96,3.45,4.85), sip=arc(t,1.95,2.67,2.98,3.46);
  const swallow=arc(t,2.56,2.74,2.78,3.04)+.65*arc(t,3.05,3.17,3.21,3.41);
  const lean=arc(t,.3,1.45,1.73,2.52)+.7*arc(t,3.09,3.91,4.1,5.12);
  const settle=arc(t,4.47,4.88,4.9,5.56);
  const breath=Math.sin(2*Math.PI*t/duration);
  const head=.08*lean-.18*sip-.026*swallow+.04*settle;
  const angle=-.03-.23*lift-.48*sip-.035*swallow;
  const [dx,dy]=rotate(165,-109,head);
  const mouth=[380+dx,385+dy];
  const rim=[mouth[0]*lift+797*(1-lift)+65*Math.sin(lift*Math.PI),
    mouth[1]*lift+(510+14*settle)*(1-lift)];
  const [wx,wy]=rotate(-133*.78,216*.78,angle);
  const wrist=[rim[0]+wx,rim[1]+wy];
  const elbow=[194+32*lift-15*sip,941-50*lift-35*sip];
  return {lift,sip,blink:arc(t,1.92,2.13,3.22,3.43)+arc(t,4.8,4.89,4.95,5.08),head,angle,mouth,rim,wrist,elbow,
    x:14*lean-15*sip,y:6*settle-8*lift-4*breath-4*swallow,
    torso:.035*lean-.052*sip+.01*breath,shoulder:lift*14+sip*12};
}

export function paintDrink(ctx,art,t){
  const p=drinkPose(t), {width:w,height:h}=ctx.canvas;
  ctx.clearRect(0,0,w,h);
  ctx.save();
  const scale=Math.min(h/875,w/890);
  ctx.translate(w/2-563*scale,h-796*scale);
  ctx.scale(scale,scale);
  ctx.translate(380+p.x,950+p.y);
  ctx.rotate(p.torso);
  ctx.translate(-380,-950);
  const body=()=>ctx.drawImage(art,0,0,736,1024,0,0,736,1024);
  // Rotation runs into the collar. Keep the moving beard in front of the neck.
  ctx.save();
  ctx.beginPath();ctx.rect(0,350,736,674);ctx.clip();body();ctx.restore();
  ctx.save();
  ctx.translate(380,385);ctx.rotate(p.head);ctx.translate(-380,-385);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(736,0);ctx.lineTo(736,396);
  ctx.lineTo(430,396);ctx.lineTo(295,367);ctx.lineTo(0,440);ctx.clip();body();
  if(p.blink){
    ctx.beginPath();ctx.rect(396,173,70,p.blink*39);ctx.clip();
    const lid=ctx.createLinearGradient(0,179,0,208);
    lid.addColorStop(0,"#8d3814");lid.addColorStop(.65,"#e98038");lid.addColorStop(1,"#ffc16d");
    ctx.fillStyle=lid;ctx.beginPath();ctx.moveTo(408,199);ctx.quadraticCurveTo(431,156,462,200);
    ctx.quadraticCurveTo(442,214,408,199);ctx.fill();
    ctx.strokeStyle="#53200d";ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(409,197);ctx.quadraticCurveTo(434,211,458,201);ctx.stroke();
  }
  ctx.restore();
  // Lift the rolled sleeve around the shoulder.
  ctx.save();
  ctx.beginPath();ctx.moveTo(0,400);ctx.lineTo(253,450);ctx.lineTo(339,519);
  ctx.lineTo(382,635);ctx.lineTo(311,762);ctx.lineTo(300,1010);ctx.lineTo(0,1010);ctx.clip();
  ctx.translate(0,-p.shoulder);body();ctx.restore();
  const [ex,ey]=p.elbow,[wx,wy]=p.wrist;
  ctx.save();
  ctx.translate(ex,ey);ctx.rotate(Math.atan2(wy-ey,wx-ex));
  ctx.scale(Math.hypot(wx-ex,wy-ey)/467,.73);
  ctx.drawImage(art,780,580,690,400,-145,-187,690,400);ctx.restore();
  // Grip and tankard are a single rigid layer, pivoted on the lip.
  ctx.translate(...p.rim);ctx.rotate(p.angle);ctx.scale(.78,.78);
  // Round the inside of the wrist so it can flex over the forearm.
  ctx.beginPath();ctx.moveTo(-242,-164);ctx.lineTo(-242,147);ctx.lineTo(-109,147);
  ctx.bezierCurveTo(-203,151,-198,278,-112,290);
  ctx.lineTo(-112,395);ctx.lineTo(414,395);ctx.lineTo(414,-164);
  ctx.clip();
  ctx.drawImage(art,880,0,656,565,-242,-164,656,565);
  ctx.restore();
}

export function openDrink(close){
  const dialog=document.createElement("dialog");
  dialog.setAttribute("aria-label","Jim drinks a beer");
  dialog.style.cssText="border:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden;background:#241508";
  dialog.innerHTML=`<canvas style="width:100%;height:100%;display:block"></canvas>
    <div style="position:absolute;bottom:4%;right:3%;display:flex;gap:10px">
    <button>Replay</button><button>Back</button></div>`;
  const canvas=dialog.querySelector("canvas"),ctx=canvas.getContext("2d");
  const [replay,back]=dialog.querySelectorAll("button");
  const controls=replay.parentElement;
  for(const b of [replay,back]) b.style.cssText="background:#211106dd;color:#ffe7b0;font:bold clamp(16px,2.1vh,24px) Georgia;padding:10px 20px;border:1px solid #dfa453;border-radius:7px;cursor:pointer";
  let frame,start,ready=false;
  const art=new Image(),pub=new Image();
  art.src=new URL("../../assets/animation/jim.png",import.meta.url);
  pub.src=new URL("../../assets/animation/pub.png",import.meta.url);
  function play(){start=performance.now();}
  function animate(now){
    if(!dialog.open)return;
    const ratio=Math.min(2,devicePixelRatio,1920/dialog.clientWidth);
    const w=Math.round(dialog.clientWidth*ratio),h=Math.round(dialog.clientHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=w;canvas.height=h;
      controls.style.bottom=w/h<1.55?"auto":"4%";
      controls.style.top=w/h<1.55?"3%":"auto";
    }
    const t=(now-start)/1000;
    paintDrink(ctx,art,t<duration?t:duration+.14*Math.sin((t-duration)*1.6));
    frame=requestAnimationFrame(animate);
  }
  function exit(){
    cancelAnimationFrame(frame);dialog.close();dialog.remove();close();
  }
  dialog.oncancel=e=>{e.preventDefault();exit();};
  replay.onclick=play;back.onclick=exit;
  document.body.append(dialog);dialog.showModal();
  Promise.all([art.decode(),pub.decode()]).then(()=>{
    if(!dialog.open)return;
    dialog.style.background=`center / cover url("${pub.src}")`;
    ready=true;play();frame=requestAnimationFrame(animate);
  }).catch(()=>{replay.textContent="Art unavailable";replay.disabled=true;back.focus();});
  return {input(code){
    if(["Escape","b","back"].includes(code))exit();
    else if(["left","right","up","down","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Tab"].includes(code))
      (document.activeElement===replay?back:replay).focus();
    else if(["Enter","Space","KeyE","a"].includes(code)){
      if(document.activeElement===back)exit();else if(ready)play();
    }
  }};
}
