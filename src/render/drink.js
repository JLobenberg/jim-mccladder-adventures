// Development-only. Coordinates are in the original 1536 x 1024 parts sheet.
export const duration=5.6;
export function ease(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
export const arc=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d);
const rotate=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];

export function drinkPose(t){
  const lift=arc(t,.54,1.94,3.46,4.85);
  const sip=arc(t,1.79,2.72,2.92,3.62);
  const swallow=arc(t,2.5,2.72,2.76,3.08)+.52*arc(t,3.11,3.29,3.34,3.71);
  const glance=arc(t,.12,.26,1.36,1.77)+.48*arc(t,3.64,3.82,4.61,4.78);
  const idle=Math.max(0,t-duration);
  const blink=arc(t,.34,.41,.425,.54)+arc(t,1.82,2.14,3.21,3.65)+arc(t,4.56,4.64,4.7,4.86)
    +arc(idle%5.9,2.68,2.765,2.79,2.94);
  const breathe=Math.sin(t*2*Math.PI/duration);
  const brace=arc(t,.18,.52,.54,.9);
  const lean=arc(t,.49,1.31,1.46,2.43);
  const recoil=arc(t,1.73,2.86,3.01,4.23);
  const exhale=arc(t,3.46,3.98,4.11,4.77);
  const settle=arc(t,4.19,4.87,4.88,5.55);
  const shrug=arc(t,.39,1.57,3.22,4.55);
  const shoulder=16*shrug+11*sip-6*brace-7*settle+3*breathe;
  const brow=7*arc(t,.15,.49,.57,1.28)+4*sip+9*arc(t,3.36,3.88,4.03,5.37);
  const cheek=arc(t,1.65,2.31,2.42,2.79)+.7*arc(t,2.78,3.12,3.14,3.48);
  const lips=arc(t,1.36,1.86,3.43,3.82);
  const nod=arc(t,.23,.79,.81,1.44);
  const head=.013*Math.sin(idle*1.83)+.118*nod+.042*lean-.156*recoil-.029*swallow+.056*exhale-.038*settle;
  const angle=-.03+.009*Math.sin(2.34*idle)+.052*brace-.28*arc(t,.87,2.16,3.22,4.54)-.43*sip-.026*swallow+.038*settle;
  const [dx,dy]=rotate(165+4*lips,-109,head);
  const mouth=[380+dx,385+dy];
  // Out past the chin, then in towards the lips. Descend closer to the chest.
  const arcHeight=lift*(1-lift);
  const lowering=t>3;
  const rim=[mouth[0]*lift+(797-10*brace-9*settle)*(1-lift)+(lowering?98:212)*arcHeight,
    mouth[1]*lift+(510+17*brace+21*settle)*(1-lift)-(lowering?19:109)*arcHeight];
  const [wx,wy]=rotate(-133*.78,216*.78,angle);
  const wrist=[rim[0]+wx,rim[1]+wy];
  // Free elbow below the sleeve. Solve for the wrist instead of scaling the arm.
  const ey=937-52*shrug-39*sip+9*brace+10*settle;
  const elbow=[wrist[0]-Math.sqrt(545**2-(ey-wrist[1])**2),ey];
  return {lift,sip,blink,glance,brow,cheek,lips,exhale,swallow,head,angle,mouth,rim,wrist,elbow,
    x:23*lean-16*recoil-5*brace+10*settle,
    y:9*settle-10*shrug-5*breathe+6*brace+6*exhale,
    torso:.019*lean-.031*recoil+.004*breathe,shoulder};
}

// Use the painted iris and eyebrow, with small overlapping lids in the same palette.
function face(ctx,art,p){
  ctx.save();
  if(p.brow){
    ctx.save();
    ctx.beginPath();ctx.moveTo(377,165);ctx.lineTo(398,135);ctx.lineTo(476,148);
    ctx.lineTo(480,182);ctx.lineTo(459,183);ctx.quadraticCurveTo(433,167,396,179);
    ctx.lineTo(377,185);ctx.clip();
    ctx.drawImage(art,370,123,119,76,370,123-p.brow,119,76);
    ctx.restore();
  }
  const eye=(x,y,width,height,far)=>{
    ctx.save();
    ctx.translate(x,y);ctx.scale(width/46,height/22);
    const lid=ctx.createLinearGradient(0,-7,0,24);
    lid.addColorStop(0,"#803111");lid.addColorStop(.67,"#ec8c49");lid.addColorStop(1,"#ffbe71");
    ctx.fillStyle=lid;
    ctx.beginPath();ctx.moveTo(-2,17);ctx.bezierCurveTo(11,-7,43,-10,48,19);
    ctx.quadraticCurveTo(27,29,-2,17);ctx.fill();
    const shut=p.blink;
    const mid=-14+39*shut+4*p.glance*(1-shut);
    ctx.beginPath();ctx.moveTo(0,16);ctx.quadraticCurveTo(32,mid,46,20);
    ctx.save();ctx.quadraticCurveTo(28,23-4*shut,0,16);ctx.clip();
    if(shut<.96){
      const white=ctx.createLinearGradient(0,0,0,22);
      white.addColorStop(0,"#8c522b");white.addColorStop(.64,"#fff3da");white.addColorStop(1,"#ffdfb7");
      ctx.fillStyle=white;ctx.fillRect(0,0,46,24);
      ctx.drawImage(art,439,185,16,20,far?17:26-4*p.glance,2+7*p.glance,16,20);
    }
    ctx.restore();
    ctx.strokeStyle="#793311";ctx.lineWidth=1.6;ctx.stroke();
    ctx.beginPath();ctx.moveTo(-2,16);ctx.quadraticCurveTo(32,mid,46,20);
    ctx.lineWidth=3;ctx.strokeStyle="#361308";ctx.stroke();
    ctx.restore();
  };
  eye(412,182,45,22,false);
  eye(490,184,16,11,true);
  // A small intake, cheek tension, then parted lips on the exhale.
  ctx.save();
  ctx.beginPath();ctx.ellipse(442,222,27,12,.1,0,2*Math.PI);ctx.clip();
  ctx.drawImage(art,410,207,66,35,410,207-4*p.cheek,66,35);
  ctx.restore();
  const gap=10*p.exhale+p.lips*(5+5*p.cheek-4*p.swallow);
  // Ease the lower lip and beard down together, tapering to zero at the jaw.
  for(let i=0;gap>.1 && i<60;i+=2){
    const dy=gap*Math.sin(Math.PI*(i+1)/60)*.7;
    ctx.drawImage(art,462,265+i,84,2,462,265+i+dy,84,3);
  }
  ctx.save();
  ctx.beginPath();ctx.ellipse(529,276,30,19,0,0,2*Math.PI);ctx.clip();
  ctx.drawImage(art,498,250,62,51,498,250,62+4*p.lips,51+gap);
  ctx.restore();
  if(gap>.1){
    ctx.fillStyle="#57150c";
    ctx.beginPath();ctx.moveTo(504,275);ctx.quadraticCurveTo(519,267,535+4*p.lips,274);
    ctx.quadraticCurveTo(520,268+gap*2,504,275);ctx.fill();
  }
  ctx.restore();
}

export function paintDrink(ctx,art,t){
  const p=drinkPose(t), {width:w,height:h}=ctx.canvas;
  ctx.clearRect(0,0,w,h);
  ctx.save();
  const scale=Math.min(h/875,w/890);
  ctx.translate(w/2-563*scale,h-796*scale);
  ctx.scale(scale,scale);
  paintBody(ctx,art,p);
  paintForearm(ctx,art,p);
  ctx.save();
  paintGrip(ctx,art,p);
  ctx.restore();
  spill(ctx,t);
  ctx.restore();
}

// Little beads break free below the foam. Gravity stays vertical as the mug tips.
function spill(ctx,t){
  for(const [start,size,v] of [[2.28,10,65],[2.36,6,110],[2.85,9,60],[2.91,5,94]]){
    const age=t-start;
    if(age<0||age>.49)continue;
    const drop=drinkPose(start);
    const [dx,dy]=rotate(-10,21,drop.angle);
    const x=drop.rim[0]+dx-v*age,y=drop.rim[1]+dy+1260*age*age;
    ctx.save();ctx.translate(x,y);ctx.rotate(.19);
    ctx.globalAlpha=(1-ease(age,.34,.49))*ease(age,0,.035);
    ctx.fillStyle="#ffbe27";ctx.strokeStyle="#733204";ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,0,size,size*(1+age*3),0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle="#fff7c7";ctx.beginPath();ctx.arc(-size*.3,-size*.6,size*.52,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
}

export function paintBody(ctx,art,p){
  ctx.translate(380+p.x,950+p.y);
  ctx.rotate(p.torso);
  ctx.translate(-380,-950);
  const body=()=>ctx.drawImage(art,0,0,736,1024,0,0,736,1024);
  // Rotation runs into the collar. Keep the moving beard in front of the neck.
  ctx.save();
  ctx.beginPath();ctx.moveTo(0,430);ctx.lineTo(317,350);ctx.lineTo(500,357);ctx.lineTo(736,499);ctx.lineTo(736,1024);ctx.lineTo(160,1024);ctx.lineTo(164,563);ctx.lineTo(0,499);ctx.clip();body();ctx.restore();
  ctx.save();
  ctx.translate(380,385);ctx.rotate(p.head);ctx.translate(-380,-385);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(736,0);ctx.lineTo(736,396);
  ctx.lineTo(430,396);ctx.lineTo(295,367);ctx.lineTo(0,440);ctx.clip();body();
  face(ctx,art,p);
  ctx.restore();
  // Lift the rolled sleeve around the shoulder.
  ctx.save();
  ctx.translate(239,507-p.shoulder);
  ctx.rotate((217-p.elbow[0])*.0008);
  ctx.translate(-239,-507);
  ctx.beginPath();ctx.moveTo(0,455);ctx.lineTo(238,455);
  ctx.bezierCurveTo(355,468,398,587,342,696);
  ctx.lineTo(300,1010);ctx.lineTo(0,1010);ctx.clip();
  body();ctx.restore();
}

export function paintForearm(ctx,art,p){
  const [ex,ey]=p.elbow,[wx,wy]=p.wrist;
  ctx.save();
  ctx.translate(ex,ey);ctx.rotate(Math.atan2(wy-ey,wx-ex));
  ctx.scale(545/467,.73);
  ctx.drawImage(art,780,580,690,400,-145,-187,690,400);ctx.restore();
}

function paintGrip(ctx,art,p){
  // Grip and tankard are a single rigid layer, pivoted on the lip.
  ctx.translate(...p.rim);ctx.rotate(p.angle);ctx.scale(.78,.78);
  // Round the inside of the wrist so it can flex over the forearm.
  ctx.beginPath();ctx.moveTo(-242,-164);ctx.lineTo(-242,147);ctx.lineTo(-109,147);
  ctx.bezierCurveTo(-203,151,-198,278,-112,290);
  ctx.lineTo(-112,395);ctx.lineTo(414,395);ctx.lineTo(414,-164);
  ctx.clip();
  ctx.drawImage(art,880,0,656,565,-242,-164,656,565);
}

export function openDrink(close,scene,soundtrack){
  const dialog=document.createElement("dialog");
  dialog.setAttribute("aria-label",scene?.label??"Jim drinks a beer");
  dialog.style.cssText="border:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden;background:#241508";
  dialog.innerHTML=`<canvas style="width:100%;height:100%;display:block"></canvas>
    <div style="position:absolute;bottom:4%;right:3%;display:flex;gap:10px">
    <button>Replay</button><button>Back</button></div>`;
  const canvas=dialog.querySelector("canvas"),ctx=canvas.getContext("2d");
  const [replay,back]=dialog.querySelectorAll("button");
  const controls=replay.parentElement;
  const buttons=[replay,back];
  if(scene?.duration){
    const skip=document.createElement("button");
    skip.textContent="Skip";
    skip.onclick=()=>{if(ready){soundtrack?.skip();start=performance.now()-scene.duration*1000;}};
    back.before(skip);
    buttons.splice(1,0,skip);
  }
  for(const b of buttons) b.style.cssText="background:#211106dd;color:#ffe7b0;font:bold clamp(16px,2.1vh,24px) Georgia;padding:10px 20px;border:1px solid #dfa453;border-radius:7px;cursor:pointer";
  let frame,start,ready=false;
  const images={};
  const sources=scene?.sources??{
    art:"../../assets/animation/jim.png",pub:"../../assets/animation/pub.png",
    ...(scene?{extra:"../../assets/animation/stranger.png"}:{})
  };
  for(const [key,path] of Object.entries(sources)){
    images[key]=new Image();
    images[key].src=new URL(path,import.meta.url);
  }
  const {art,pub,extra}=images;
  function play(){soundtrack?.play();start=performance.now();}
  function animate(now){
    if(!dialog.open)return;
    const ratio=scene?.sources
      ? scene.restart ? 1 : Math.min(2560/Math.max(dialog.clientWidth,dialog.clientHeight),Math.max(1920/dialog.clientWidth,devicePixelRatio))
      : Math.min(2,devicePixelRatio,1920/dialog.clientWidth);
    const w=Math.round(dialog.clientWidth*ratio),h=Math.round(dialog.clientHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=w;canvas.height=h;
      controls.style.bottom=w/h<1.55?"auto":"4%";
      controls.style.top=w/h<1.55?"3%":"auto";
    }
    const t=(now-start)/1000;
    soundtrack?.tick(t);
    if(scene?.duration && t>=scene.duration && canvas.dataset.finished===w+"x"+h){
      frame=requestAnimationFrame(animate);
      return;
    }
    if(scene?.duration)canvas.dataset.finished=t>=scene.duration?w+"x"+h:"";
    if(scene?.sources)scene.render(ctx,images,t);
    else if(scene)scene.paint(ctx,art,extra,pub,t);
    else paintDrink(ctx,art,t);
    frame=requestAnimationFrame(animate);
  }
  function exit(){
    soundtrack?.stop();cancelAnimationFrame(frame);dialog.close();dialog.remove();close();
  }
  dialog.oncancel=e=>{e.preventDefault();exit();};
  replay.onclick=scene?.restart ? ()=>{soundtrack?.stop();scene.restart();} : play;back.onclick=exit;
  document.body.append(dialog);dialog.showModal();
  Promise.all(Object.values(images).map(image=>image.decode())).then(()=>{
    if(!dialog.open)return;
    if(pub)dialog.style.background=`center / cover url("${pub.src}")`;
    ready=true;play();frame=requestAnimationFrame(animate);
  }).catch(()=>{replay.textContent="Art unavailable";replay.disabled=true;back.focus();});
  return {stopSounds:soundtrack?.stop,input(code){
    if(code==="KeyO"&&soundtrack)return soundtrack.mute();
    if(["Escape","b","back"].includes(code))exit();
    else if(["left","right","up","down","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Tab"].includes(code))
    {
      const pos=buttons.indexOf(document.activeElement);
      const step=["left","up","ArrowLeft","ArrowUp"].includes(code)?-1:1;
      buttons[pos<0?0:(pos+step+buttons.length)%buttons.length].focus();
    }
    else if(["Enter","Space","KeyE","a"].includes(code)){
      if(buttons.includes(document.activeElement))document.activeElement.click();else if(ready)replay.click();
    }
  }};
}
