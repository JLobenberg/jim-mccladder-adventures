// Development only. Keep the original C01 registration points in fractional
// native pixels until the final draw to the high-resolution canvas.
import {artRoot,sheets,cells,marks,counter,setDown} from "./c01Art.js";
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

// C01's counter exchange, after the ordinary tankard has been stowed.
// Two steps to the offer mark, then lean over the planted feet and withdraw.
const stops=[[319,159],[299,159],[284,159],[261,159]];
export function originalPose(t){
  const step=2*ease(t,.14,2.35);
  const feet=[0,1].map(side=>{
    const n=Math.min(side,side+2*Math.floor((step-side)/2));
    const phase=n<0?1:Math.min(1,step-n);
    const a=stops[Math.max(0,n)],b=stops[n+2];
    const u=ease(phase,.03,.97),lift=Math.sin(Math.PI*phase)**2;
    return {x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u-5*lift,
      roll:-.24*arc(phase,0,.27,.33,.64)+.13*arc(phase,.62,.79,.83,1),lift};
  });
  const scale=1;
  const lean=arc(t,2.35,3.37,3.65,4.5);
  const x=309-17*step+(setDown[0]-marks.offer[0])*lean;
  const y=marks.offer[1]+lean-1.7*Math.sin(Math.PI*step)**2+.6*ease(t,4.3,5)*Math.sin(2*t);
  const lower=ease(t,2.57,3.37);
  const release=ease(t,3.55,4.36);
  const arm=.12*(1-lower)-1.08*release;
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
  const glass=t<3.38?offer:t<4.74?[counter[0]-12*slide,counter[1]]:grip;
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
  ctx.restore();ctx.restore();
  ctx.save();pivot(ctx,58,78,p.jimArm);
  cut(ctx,images,grasp,[[53,72],[90,64],[98,52],[109,52],[109,72],[94,72],[63,88],[51,85]]);
  ctx.restore();
  cut(ctx,images,grasp,[[40,56],[56,53],[67,66],[55,73],[54,84],[40,84]]);
  ctx.restore();
}

function render(ctx,images,t){
  const {width:w,height:h}=ctx.canvas,p=originalPose(t);

  const scale=Math.min(w/384,h/216);
  ctx.fillStyle="#160d08";ctx.fillRect(0,0,w,h);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.translate(w/2,h/2);ctx.scale(scale,scale);
  ctx.beginPath();ctx.rect(-192,-108,384,216);ctx.clip();
  ctx.translate(-192,-108);
  ctx.drawImage(images.background,0,0);
  const fire=t%.49<.22?cells.props.hearth_a:cells.props.hearth_b;
  ctx.drawImage(images.props,...fire.rect,marks.hearth[0]-32,marks.hearth[1]-61,64,64);
  ctx.drawImage(images.hearth_front,...marks.grate);
  for(const [cell,at] of [[cells.props.barrel_released,marks.barrel],[cells.publican.folded_arms,marks.stand]]){
    ctx.drawImage(images[cell.sheet],...cell.rect,at[0]-cell.anchor[0],at[1]-cell.anchor[1],...cell.rect.slice(2));
  }
  guest(ctx,images,p,t);
  jim(ctx,images,p,t);
  // Grasp waist and strap anchor from C01 supplement.json.
  ctx.drawImage(images.belt,p.jimX+58-16,p.jimY+86-3);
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
  sources:{belt:artRoot+"banishment/c01-personal-belt-tankard.png",...Object.fromEntries(["background","hearth_front","publican","stranger","jack","props","grips"].map(k=>[k,artRoot+sheets[k][0]]))}};
