// Development only. Keep the original C01 registration points in fractional
// native pixels until the final draw to the high-resolution canvas.
import {artRoot,sheets,cells,marks} from "./c01Art.js";
import {ease,arc} from "./drink.js";

function pivot(ctx,x,y,a){
  ctx.translate(x,y);ctx.rotate(a);ctx.translate(-x,-y);
}
function cut(ctx,images,cell,outline){
  ctx.save();ctx.beginPath();
  for(const [x,y] of outline)ctx.lineTo(x,y);
  ctx.clip();
  ctx.drawImage(images[cell.sheet],...cell.rect,0,0,...cell.rect.slice(2));
  ctx.restore();
}
function turn(x,y,a){
  return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
}

// Four steps from the back doorway. Interpolate the floor plane in depth
// as well as across the bar. Each boot holds its mark through the other step.
const stops=[[365,113],[348,122],[331,134],[313,146],[292,155],[269,160]];
export function originalPose(t){
  const step=4*ease(t,.14,2.64);
  const feet=[0,1].map(side=>{
    const n=Math.min(2+side,side+2*Math.floor((step-side)/2));
    const phase=n<0?1:Math.min(1,step-n);
    const a=stops[Math.max(0,n)],b=stops[n+2];
    const u=ease(phase,.03,.97),lift=Math.sin(Math.PI*phase)**2;
    return {x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u-5*lift,
      roll:-.24*arc(phase,0,.27,.33,.64)+.13*arc(phase,.62,.79,.83,1),lift};
  });
  const scale=.75+.25*step/4;
  const lean=arc(t,2.54,3.42,3.65,4.5);
  const x=355-18.5*step-3*lean;
  const y=118+10.25*step-1.7*Math.sin(Math.PI*step)**2+.6*ease(t,4.3,5)*Math.sin(2*t);
  const lower=ease(t,2.57,3.37);
  const release=ease(t,3.55,4.36);
  const arm=.26*(1-lower)-Math.asin(1/43)*lower-1.08*release;
  const [sx,sy]=turn(-43,5,arm);
  const offer=[x+(sx-10)*scale,y+(sy-81)*scale];
  const reach=ease(t,3.77,4.74);
  const lift=ease(t,4.93,5.93);
  const nod=arc(t,3.39,4.13,4.55,5.72);
  const jimArm=.87*(1-reach)-.32*lift;
  const [jx,jy]=turn(44,-15,jimArm);
  const jimX=marks.jack[0]-70-1.7*lift;
  const jimY=marks.jack[1]-150-.7*lift;
  const grip=[jimX+58+jx,jimY+78+jy+14];
  const slide=ease(t,3.53,4.71);
  const glass=t<3.38?offer:t<4.74?[225.13-29.13*slide,84]:grip;
  return {x,y,scale,feet,step,lean,arm,release,glass,grip,jimArm,jimX,jimY,nod,lift};
}

function guest(ctx,images,p,t){
  const {x,y,scale,feet,step,lean,arm,release}=p;
  const {listen,offer_grip,offer_release}=cells.stranger;
  for(const foot of feet){
    ctx.save();ctx.translate(foot.x,foot.y);
    ctx.fillStyle="#200d0777";ctx.beginPath();ctx.ellipse(0,foot.lift*5,12*scale,2*scale,0,0,Math.PI*2);ctx.fill();
    ctx.scale(scale,scale);ctx.rotate(foot.roll);
    ctx.strokeStyle="#241912";ctx.lineWidth=11;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(1,-10);ctx.lineTo((x-foot.x)*.62/scale,-34);ctx.stroke();
    ctx.drawImage(images.stranger,43,133,24,18,-14,-18,24,18);ctx.restore();
  }
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.translate(-66,-151);
  ctx.save();ctx.translate(66,57);ctx.transform(1,0,.05*Math.sin(Math.PI*step)+.045*lean,1,0,0);ctx.translate(-66,-57);
  cut(ctx,images,listen,[[0,44],[120,44],[120,136],[94,136],[88,125],[74,136],[69,116],[62,135],[55,130],[44,137],[0,137]]);
  ctx.restore();
  ctx.save();pivot(ctx,66,55,-.105*lean+.02*Math.sin(t*4)-.1*arc(t,5.17,5.76,5.84,6.48));
  cut(ctx,images,listen,[[0,0],[120,0],[120,52],[68,62],[39,53],[0,55]]);ctx.restore();
  // Draw the reaching sleeve under the near fold as the arm returns.
  ctx.save();
  const fold=ease(t,3.91,4.65);
  ctx.translate(66,56);ctx.scale(1-.44*fold,1-.17*fold);ctx.translate(-66,-56);
  pivot(ctx,66,56,arm);
  cut(ctx,images,t<3.53?offer_grip:offer_release,[[0,45],[33,47],[51,59],[61,64],[40,94],[0,95]]);
  ctx.restore();
  if(release){
    ctx.save();
    ctx.beginPath();ctx.rect(66-35*fold,47,85,72);ctx.clip();
    cut(ctx,images,listen,[[40,56],[63,61],[81,64],[82,111],[32,118],[31,72]]);
    ctx.restore();
  }
  ctx.restore();
}

function jim(ctx,images,p,t){
  const {grasp,idle}=cells.jack;
  ctx.save();ctx.translate(p.jimX,p.jimY);
  cut(ctx,images,grasp,[[0,82],[86,84],[92,72],[125,78],[144,160],[0,160]]);
  ctx.save();pivot(ctx,70,87,.04*p.nod-.025*p.lift);
  cut(ctx,images,idle,[[49,54],[75,43],[92,53],[93,81],[85,86],[62,86],[46,74]]);
  ctx.save();pivot(ctx,71,49,.13*p.nod-.07*p.lift+.025*Math.sin(3*t));
  cut(ctx,images,grasp,[[0,0],[125,0],[96,48],[87,57],[60,53],[0,54]]);
  if(arc(t%6.7,1.07,1.14,1.2,1.29)+arc(t,3.64,3.73,3.81,3.91)>.45){
    ctx.fillStyle="#db884d";ctx.fillRect(69,32,6,4);ctx.fillRect(78,31,3,3);
    ctx.fillStyle="#53200e";ctx.fillRect(69,34,6,1);ctx.fillRect(78,33,3,1);
  }
  // A quick intake of breath as the sample lights up his face.
  const jaw=arc(t,2.75,3.14,3.62,4.2);
  if(jaw){
    ctx.fillStyle="#521f11";ctx.fillRect(77,43,6,2*jaw);
    ctx.fillStyle="#bc5b33";ctx.fillRect(79,43+1.6*jaw,3,jaw);
  }
  ctx.restore();ctx.restore();
  ctx.save();pivot(ctx,58,78,p.jimArm);
  cut(ctx,images,grasp,[[53,72],[90,64],[98,52],[109,52],[109,72],[94,72],[63,88],[51,85]]);
  ctx.restore();
  cut(ctx,images,grasp,[[40,56],[56,53],[67,66],[55,73],[54,84],[40,84]]);
  ctx.restore();
}

function render(ctx,images,t){
  const {width:w,height:h}=ctx.canvas,p=originalPose(t);
  const push=ease(t,1.55,4.25);
  const scale=Math.min(w/384,h/216);
  ctx.fillStyle="#160d08";ctx.fillRect(0,0,w,h);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.translate(w/2,h/2);ctx.scale(scale,scale);
  ctx.beginPath();ctx.rect(-192,-108,384,216);ctx.clip();
  ctx.scale(1+.53*push,1+.53*push);ctx.translate(-192-34*push,-108+34*push);
  ctx.drawImage(images.background,0,0);
  const fire=t%.49<.22?cells.props.hearth_a:cells.props.hearth_b;
  ctx.drawImage(images.props,...fire.rect,marks.hearth[0]-32,marks.hearth[1]-61,64,64);
  ctx.drawImage(images.hearth_front,...marks.grate);
  guest(ctx,images,p,t);
  jim(ctx,images,p,t);
  ctx.save();ctx.translate(...p.glass);
  const size=t<3.38?p.scale:1;
  ctx.scale(size,size);
  ctx.drawImage(images.props,...cells.props.pint_luminous.rect,-32,-61,64,64);ctx.restore();
  if(t<3.53){
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(size,size);ctx.translate(-66,-151);pivot(ctx,66,56,p.arm);
    ctx.drawImage(images.grips,...cells.grips.stranger_grip.rect,0,0,144,160);ctx.restore();
  }
  if(t>4.51){
    ctx.save();ctx.translate(p.jimX,p.jimY);pivot(ctx,58,78,p.jimArm);
    ctx.drawImage(images.grips,...cells.grips.jack_grasp.rect,-3,0,144,160);ctx.restore();
  }
  ctx.restore();
}
export const originalScene={label:"Original Art · High-Res Motion",render,
  sources:Object.fromEntries(["background","hearth_front","stranger","jack","props","grips"].map(k=>[k,artRoot+sheets[k][0]]))};
