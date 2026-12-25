// Development animation. World coordinates are shared by both hands and the bar.
import { arc, ease, paintBody, paintForearm } from "./drink.js";

// The root slows into a staggered stance. Sample landings once in floor space,
// independent of the camera, breathing and the later reach across the bar.
const travel=s=>1210+170*(5+4/Math.PI-Math.min(s,5)-Math.sin(Math.max(0,s-5)*Math.PI/4)*4/Math.PI);
const landings=[travel(0)+94,travel(.5),travel(1.5),travel(2.5),travel(3.5),travel(4.5),travel(5.5),1140,1284];

function leg(pelvis,step,side){
  const n=Math.min(6-side,Math.floor((step-side)/2)*2+side);
  const phase=n<0?1:Math.min(1,step-n);
  const from=landings[Math.max(0,n)],to=landings[n+2];
  const swing=ease(phase,.06,.96);
  const landing=from+(to-from)*swing;
  const depth=side?6:-6;
  const strength=Math.min(1,Math.abs(to-from)/250);
  const lift=Math.sin(Math.PI*phase)**2;
  const angle=strength*(-.28*arc(phase,0,.28,.32,.72)+.12*arc(phase,.62,.83,.84,1));
  const x=landing+83*Math.sin(angle);
  const sole=1146+depth;
  // Leave toe room during push-off and approach the ground heel first.
  const ankle=[x,sole-83-strength*43*lift+Math.min(0,angle)*120-Math.max(0,angle)*39];
  const hip=[pelvis.x+depth*2,pelvis.y+depth];
  const dx=x-hip[0],dy=ankle[1]-hip[1],d=Math.hypot(dx,dy);
  // Two fixed links, knee on the leading (left) side of the hip-ankle line.
  const along=(d*d+244**2-240**2)/(2*d);
  const bend=Math.sqrt(Math.max(0,244**2-along**2));
  const knee=[hip[0]+(along*dx-bend*dy)/d,hip[1]+(along*dy+bend*dx)/d];
  return {hip,knee,ankle,x,sole,lift,angle};
}

function drawLeg(ctx,s,f){
  const {hip,knee,ankle}=f;
  ctx.save();
  ctx.lineCap="round";ctx.strokeStyle="#30221d";ctx.lineWidth=89;
  ctx.beginPath();ctx.moveTo(...hip);ctx.lineTo(...knee);ctx.stroke();
  // Keep the trouser fold over the boot neck as the foot rolls underneath.
  ctx.save();ctx.translate(...ankle);
  ctx.rotate(Math.atan2(knee[0]-ankle[0],ankle[1]-knee[1]));
  ctx.drawImage(s,718,489,193,369,-63,-273,126,292);
  ctx.restore();
  ctx.translate(...ankle);ctx.rotate(f.angle);
  ctx.beginPath();ctx.moveTo(-135,90);ctx.lineTo(-135,16);ctx.lineTo(-45,-15);
  ctx.quadraticCurveTo(-20,-34,43,-11);ctx.lineTo(43,90);ctx.clip();
  ctx.drawImage(s,595,799,316,189,-134,-25,199,118);
  ctx.restore();
}

export function visitorPose(t){
  const step=Math.min(7,Math.max(0,(t-.32)/.5));
  const beat=Math.sin(step*Math.PI);
  const settle=arc(step,5.45,5.95,6.65,7);
  const bob=13*beat**2-14*settle;
  const offer=arc(t,3.83,4.92,5.14,6.31);
  const lean=arc(t,3.61,4.91,5.24,6.48);
  const release=ease(t,5.02,6.28);
  const breath=Math.sin(t*2.04);
  const pelvis={x:travel(step)-15*lean+5*beat,y:596-bob+7*lean};
  const feet=[leg(pelvis,step,0),leg(pelvis,step,1)];
  const x=pelvis.x-71*lean;
  const y=7*breath*(1-offer)-bob+45*lean;
  const handX=x-260-154*offer+131*release;
  const handY=700+y+110*offer+145*release;
  const reach=ease(t,6,7.02), lift=ease(t,7.15,8.24);
  const glass=t<4.92 ? [handX,handY-22] : [710-65*lift,833-228*lift];
  const wrist=[398+108*reach-65*lift,809-49*reach-228*lift-31*Math.sin(Math.PI*reach)];
  return {pelvis,feet,step,x,y,lean,release,handX,handY,glass,wrist,reach,lift,breath};
}

function visitor(ctx,s,p,t){
  const {x,y,lean,step,release,handX,handY}=p;
  ctx.save();
  ctx.fillStyle="#270f05a8";
  ctx.beginPath();ctx.ellipse(p.pelvis.x,1143,258,34,0,0,Math.PI*2);ctx.fill();
  for(const f of p.feet){
    ctx.save();ctx.globalAlpha=1-f.lift;
    ctx.beginPath();ctx.ellipse(f.x-38,f.sole,96,12,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
    drawLeg(ctx,s,f);
  }
  ctx.translate(x,270+y);
  // The shoulders lead the hem when leaning; let the folds follow each step.
  ctx.save();
  const sway=.037*Math.sin(step*Math.PI)*ease(7-step,0,.8);
  ctx.transform(1,0,.14*lean+sway,1,0,0);
  ctx.drawImage(s,15,56,535,954,-211,-108,417,764);
  ctx.restore();
  ctx.translate(-50,3);ctx.rotate(-.12*lean+.018*Math.sin(t*2.04-.6)-.08*arc(t,7.45,7.92,8,8.6));
  ctx.drawImage(s,550,10,365,469,-151,-263,289,371);
  ctx.drawImage(s,181,183,67,69,-71,90,49,51);
  ctx.restore();
  // Elbow tucked into the cloak. The open palm drops away behind the counter.
  ctx.save();ctx.translate(handX,handY);
  ctx.rotate(-.16-.22*lean-.87*release);
  ctx.drawImage(s,924,130,600,313,-95,-93,517,270);
  ctx.restore();
}

function counter(ctx,pub){
  ctx.save();
  ctx.fillStyle="#391809";ctx.fillRect(-1600,832,2490,1600);
  ctx.drawImage(pub,0,557,226,104,-10,902,900,610);
  ctx.drawImage(pub,0,816,1672,125,-782,796,1672,125);
  ctx.fillStyle="#361403";ctx.fillRect(-1600,912,2490,26);
  ctx.fillStyle="#d08438";ctx.fillRect(-1600,912,2490,4);
  ctx.restore();
}

function pint(ctx,s,[x,y],t){
  ctx.save();ctx.translate(x,y);
  const glow=ctx.createRadialGradient(0,-110,20,0,-110,197+9*Math.sin(t*4));
  glow.addColorStop(0,"#fff388bb");glow.addColorStop(1,"#ff920000");
  ctx.fillStyle=glow;ctx.fillRect(-220,-340,440,440);
  ctx.drawImage(s,1030,480,420,460,-142,-248,231,253);
  ctx.restore();
}

function paint(ctx,art,s,pub,t){
  const {width:w,height:h}=ctx.canvas;
  const p=visitorPose(t), zoom=ease(t,2.24,5.98);
  const scale=Math.min(w/(2200-807*zoom),h/(1250-364*zoom));
  ctx.fillStyle="#160d08";ctx.fillRect(0,0,w,h);ctx.save();
  ctx.beginPath();ctx.rect((w-2210*scale)/2,(h-1250*scale)/2,2210*scale,1250*scale);ctx.clip();
  ctx.translate(w/2-(1100-381*zoom)*scale,h/2-(585-141*zoom)*scale);
  ctx.scale(scale,scale);
  ctx.drawImage(pub,-140,-130,2600,1463);
  ctx.beginPath();ctx.rect(-140,-130,2600,1463);ctx.clip();
  visitor(ctx,s,p,t);
  const watch=arc(t,1.12,1.7,3.8,4.8);
  const look=arc(t,3.84,4.19,8.22,8.51);
  const nod=arc(t,4.1,5.27,6.85,8.15);
  const blink=arc(t,.69,.77,.8,.94)+arc(t,3.72,3.8,3.84,4)+arc(t,5.56,5.67,5.73,5.91)+arc(t%10,8.39,8.48,8.55,8.7);
  const dx=29*p.reach-18*p.lift-9*watch,dy=5*p.breath-19*p.lift;
  const wrist=[(p.wrist[0]+25-dx)/.88,(p.wrist[1]-130-dy)/.88];
  const ey=910-72*p.lift;
  const pose={x:dx,y:dy,torso:0,head:.145*nod-.074*watch+.014*p.breath-.065*p.lift,
    blink,glance:look,brow:8*watch+11*p.lift,exhale:.65*arc(t,5.06,5.48,5.6,6.06),cheek:0,lips:0,swallow:0,
    shoulder:16*p.reach+19*p.lift,elbow:[wrist[0]-Math.sqrt(545**2-(ey-wrist[1])**2),ey],wrist};
  ctx.save();ctx.translate(-25,130);ctx.scale(.88,.88);paintBody(ctx,art,pose);ctx.restore();
  counter(ctx,pub);
  if(t>=4.35){
    ctx.save();ctx.globalAlpha=ease(t,4.35,4.92)*(1-p.lift);
    ctx.fillStyle="#36140088";ctx.beginPath();ctx.ellipse(710,832,89,17,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  pint(ctx,s,p.glass,t);
  ctx.save();ctx.translate(-25+dx,130+dy);ctx.scale(.88,.88);
  paintForearm(ctx,art,pose);
  // Retain only Jim's curled fingers, leaving the glass handle visible above and below.
  ctx.translate(...wrist);ctx.scale(.78,.78);ctx.translate(-990,-383);
  ctx.beginPath();ctx.moveTo(963,330);ctx.quadraticCurveTo(990,330,1018,278);
  ctx.bezierCurveTo(1036,250,1091,231,1117,245);
  ctx.quadraticCurveTo(1168,295,1120,307);
  ctx.bezierCurveTo(1176,303,1160,368,1150,368);
  ctx.quadraticCurveTo(1164,409,1141,411);ctx.quadraticCurveTo(1147,448,1072,425);
  ctx.quadraticCurveTo(1019,441,963,436);ctx.quadraticCurveTo(924,383,963,330);ctx.clip();
  ctx.drawImage(art,0,0);ctx.restore();
  ctx.restore();
}
export const strangerScene={label:"The hooded stranger",paint};
