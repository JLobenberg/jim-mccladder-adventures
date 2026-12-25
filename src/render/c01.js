import { hareSeal } from "./hareSeal.js";
import { createShaft } from "./descent.js";
import { poseTime } from "./cutsceneTime.js";
import { getJson, decodeImage } from "../areaLoad.js";
import { artRoot, sheets, floorSheets, floor, cells, marks, carry, walk, approach, counter, setDown, hand, add, sub, supplemental } from "./c01Art.js";

const clamp = t=>Math.min(1,Math.max(0,t));
const ease = u=>clamp(u)**2*(3-2*clamp(u));
const mix = (a,b,u)=>a.map((x,i)=>Math.round(x+(b[i]-x)*clamp(u)));
// Keep the base on the counter at both ends of the body grip.
const uprightGrip = [32,47];
const graspBase = add(hand("jack_grasp",marks.jack),sub(cells.props.pint_luminous.anchor,uprightGrip));
const cycle = (frames,t,ms)=>frames[Math.floor(t/ms)%frames.length];

function publican(i,t,still) {
  // Finish the greeting clear of Jim and his mug. Cross only on his reply.
  const greeting = [300,159];
  if (i===0 || (i===1 && t<1500)) {
    const at = i===0 ? mix(marks.initial,greeting,still ? 1 : t/1200)
                     : mix(greeting,marks.lower,still ? 1 : t/1500);
    return [still ? carry[0] : cycle(carry,t,150),at];
  }
  if (i===1 && t<1830) return ["lower_barrel",marks.lower];
  if (i===1 && t<2610 && !still) return ["listen",mix(marks.lower,marks.stand,ease((t-1830)/780))];
  if (i===14 && t>=1040) return ["startled_reach",marks.stand];
  if ([2,4,8,11,12].includes(i)) return ["folded_arms",marks.stand];
  if (i===5 && t<400) return ["wipe_glass",marks.stand];
  return [i===10 || (i===3 && t<180) ? "nod" : "listen",marks.stand];
}

// Keep the offered glass clear of the mug on the bar until Jim lifts it.
const present=[309,159];
function stranger(i,t,still) {
  if (i<7) return null;
  if (i===7 && t<1600 && !still) {
    const k=approach.findIndex(([ms])=>ms>t);
    const [start,x,y,s]=approach[k-1], [end,a,b,z]=approach[k];
    const u=(t-start)/(end-start);
    return [t<250 ? "listen" : cycle(walk,t-250,170),mix([x,y],[a,b],u),s+(z-s)*u];
  }
  if (i===8 && t>=90 && t<330) return ["offer_grip",[274,160]];
  if (i<9) return ["listen",marks.offer];
  if (i===9 && t<550) return ["listen",still ? present : mix(marks.offer,present,ease(t/550))];
  if (i<12) return ["offer_grip",present];
  if (i===12 && t<1250) return ["offer_grip",mix(present,marks.offer,still ? +(t>=820) : ease((t-660)/420))];
  if (i===12 && t<1890) return ["offer_grip",mix(marks.offer,setDown,still ? +(t>=1800) : ease((t-1250)/640))];
  if (i===12 && t<1990) return ["offer_release",setDown];
  if (i===12 && t<2220 && !still) return ["retract",mix(setDown,marks.offer,ease((t-1990)/230))];
  // Hold the same facing as he backs away. The publican reacts only
  // after the stranger is stationary again.
  if (i===14 && t>=800) return ["retract",[300,159]];
  if (i===14 && t>=650) return ["walk_b",[286,159]];
  return ["retract",marks.offer];
}

function jack(i,t,still) {
  switch (i) {
    case 1:return t<850 ? "gesture_left" : "gesture_right";
    case 2:return "nod";
    case 3:case 9:return "boast";
    case 4:return t<420 ? "nod" : t<640 ? "reach" : t<950 ? "grasp" :
      t<1450 ? "raise_drink" : t<1580 ? "grasp" : t<1810 ? "reach" : "idle";
    case 6:return t<1150 ? "idle" : t<1520 ? "knot_prepare" : "knot_pull";
    case 7:case 10:return "nod";
    case 11:return "delight";
    case 12:return t<480 ? "boast" : t<660 ? "reach" : t<820 ? "grasp" :
      t<1080 ? "stow_tankard" : t<2190 ? "idle" : t<2390 ? "reach" : t<2570 ? "grasp" :
      t<3070 ? "raise_drink" : "grasp";
    case 13:return "grasp";
    case 14:return t<410 ? "grasp" : t<560 ? "reach" : t<1040 ? "swallow_interrupt" :
      t<1340 ? "loss_of_support" : t<1660 || still ? "fall_feet_first" : "fall_flail";
    default:return "idle";
  }
}

// Expand both rims together so the splintered ends are visible throughout.
export function aperture(t,still) {
  if(t<880 || (still && t<1040))return null;
  if(t>=1040)return [...floor.origin,176,56];
  const u=ease((t-945)/95);
  const w=33+Math.round(55*u);
  return [164-w,159-Math.round(25*u),2*w,3+Math.round(53*u)];
}

// A shot is a function of one beat and one clock. The two vessels have
// independent, mutually exclusive locations. The carry cels include the keg.
export function shot(i,t,still=false) {
  const pub=publican(i,t,still), guest=stranger(i,t,still);
  const poseTimeMs=i===14 && !still && t>=1340
    ? 1000*poseTime(t/1000,1.34) : t;
  const pose=jack(i,poseTimeMs,still);
  const ordinary = i<12 ? (i===4 && ["grasp","raise_drink"].includes(pose) ? "hand" : "bar") :
    i>12 || t>=820 ? "belt" : t>=660 ? "hand" : "bar";
  const sample = i<9 || (i===9 && t<550) ? null :
    i<12 || (i===12 && t<1890) ? "stranger" :
    (i===12 && t<2390) || (i===14 && t>=280) ? "bar" : "jack";
  return {pub,guest,pose,ordinary,sample,pickup:i===12 ? mix(counter,add(graspBase,[6,0]),ease((t-2240)/150)) : null,
    barrel:i>=2 || (i===1 && t>=1830),
    flame:!still && t%490>=220 ? "hearth_b" : "hearth_a",
    steady:i===8 && guest[0]==="offer_grip",
    opening:i===14 ? aperture(t,still) : null,
    gap:i===14 && t>=1040,
    shout:i===14 && t>=1040 && t<1640,
    // Slide the released pint along the bar, clear of the flailing hand.
    pull:i===12 && sample==="jack" ? Math.round(6*(1-ease((t-2390)/150))) : 0,
    slide:i===14 && t>=280 && !still ? ease((t-280)/340) : 1,
    shaft:i===14 && !still && t>=2010 ? clamp((poseTimeMs-1340-16*1000/24)/980) : null,
    dark:i===14 ? ease((t-1850)/950) : 0,
    fall:i===14 && !still ? clamp((poseTimeMs-1340)/860) : 0,

    fade:i===14 ? ease((t-(still?1970:2540))/(still?1080:510)) : 0};
}

export function createC01Painter(ctx,images,extra,still,backdrop,seal) {
  let attached=false;
  function tag(x,y,target=ctx){
    if(seal)target.drawImage(seal,x-6,y-7,12,14);
  }
  ctx.imageSmoothingEnabled=false;
  const {poses,handle,waist,stowHand}=extra;
  function draw(cell,at,scale=1,anchor=cell.anchor,target=ctx) {
    const [,,w,h]=cell.rect;
    target.drawImage(images[cell.sheet],...cell.rect,
      Math.round(at[0]-anchor[0]*scale),Math.round(at[1]-anchor[1]*scale),Math.round(w*scale),Math.round(h*scale));
  }
  function held(grip,at,ordinary=false) {
    const tilted=grip==="jack_drink";
    const prop=ordinary ? cells.props.tankard_ordinary :
      cells.props[tilted ? "pint_luminous_tilted" : "pint_luminous"];
    const [x,y]=hand(grip,at);
    ctx.save();ctx.translate(x,y);
    if(ordinary && tilted)ctx.rotate(-.42);
    // Jim wraps his fingers over the glass. Tip the rim toward his mouth
    // without flipping the handle to the other side during the sip.
    const wrap=!ordinary && grip!=="stranger_grip";
    const anchor=wrap ? (tilted ? [39,51] : uprightGrip) : prop.handle;
    if(wrap && tilted)ctx.rotate(-.58);
    draw(prop,[0,0],1,ordinary ? handle : anchor);
    if(!ordinary&&!wrap)tag(-16,5);
    ctx.restore();
    draw(cells.grips[grip],wrap ? add(at,tilted ? [-2,0] : [-3,0]) : at);
  }
  function body(pose,at,belt,target=ctx) {
    const cell=poses[pose]??cells.jack[pose];
    draw(cell,at,1,cell.anchor,target);
    if(!belt)return;
    const origin=sub(at,cell.anchor);
    draw(poses.belt_tankard,add(origin,waist[pose]),1,poses.belt_tankard.anchor,target);
    if(attached)tag(...add(add(origin,waist[pose]),[3,8]),target);
    if(pose==="stow_tankard")draw(poses.stow_grip_front,add(origin,stowHand),1,[0,0],target);
  }
  // Only the actor is masked. Restrict destination-in to the part below
  // the floor plane, leaving the upper body and the pub untouched.
  let actor;
  function descend(pose,y) {
    if(!actor){
      const surface=ctx.canvas.ownerDocument.createElement("canvas");
      surface.width=384;surface.height=216;
      actor=surface.getContext("2d");
      actor.imageSmoothingEnabled=false;
    }
    actor.clearRect(0,0,384,216);
    body(pose,[164,y],true,actor);
    actor.save();
    actor.beginPath();
    actor.rect(0,floor.plane,384,216-floor.plane);
    actor.clip();
    actor.globalCompositeOperation="destination-in";
    actor.drawImage(images.mask,...floor.origin);
    actor.restore();
    ctx.drawImage(actor.canvas,0,0);
  }
  function plate(image,[x,y,w,h]) {
    ctx.drawImage(image,0,0,176,56,x,y,w,h);
  }
  function collapse(frame) {
    const {pub,guest,pose,fall}=frame;
    draw(cells.props.barrel_released,marks.barrel);
    draw(poses.startled_reach,pub[1]);
    draw(cells.stranger[guest[0]],guest[1]);
    draw(cells.props.pint_luminous,marks.sample);
    if(pose==="loss_of_support")body(pose,marks.jack,true);
    else {
      // Keep both fall cels on the same waist trajectory across the pose swap.
      const cell=poses[pose];
      const waistY=still ? 132 : 94+Math.round(180*fall*fall);
      descend(pose,waistY+cell.anchor[1]-waist[pose][1]);
    }
  }
  function cry() {
    ctx.save();
    ctx.font="bold 14px Georgia, serif";
    ctx.textAlign="center";
    ctx.lineJoin="round";
    ctx.lineWidth=3;
    ctx.strokeStyle="#29140d";
    ctx.fillStyle="#fff2cd";
    ctx.strokeText("JIM!",102,29);
    ctx.fillText("JIM!",102,29);
    ctx.restore();
  }
  function room(frame) {
    const {flame,opening,gap,dark,shout}=frame;
    ctx.drawImage(images.background,0,0);
    if(gap)ctx.drawImage(images.stool,...floor.stool);
    draw(cells.props[flame],marks.hearth);
    ctx.drawImage(images.hearth_front,...marks.grate);
    if(opening)plate(images.rear,opening);
    if(gap)collapse(frame);
    else cast(frame);
    if(opening)plate(images.front,opening);
    if(dark){
      ctx.fillStyle="rgba(9,8,19,"+dark*.88+")";
      ctx.fillRect(0,0,384,216);
    }
    if(shout)cry();
  }
  function cast({pub,guest,pose,ordinary,sample,barrel,steady,slide,pickup,pull,inspect}) {
    if(barrel)draw(cells.props.barrel_released,marks.barrel);
    const actors=[[pub[1][1],()=>draw(poses[pub[0]]??cells.publican[pub[0]],pub[1])]];
    if(guest)actors.push([guest[1][1],()=>draw(cells.stranger[guest[0]],guest[1],guest[2])]);
    actors.push([marks.jack[1],()=>body(pose,marks.jack,ordinary==="belt")]);
    for(const [,paint] of actors.sort(([a],[b])=>a-b))paint();
    if(ordinary==="bar")draw(cells.props.tankard_ordinary,marks.tankard);
    if(steady)draw(cells.grips.stranger_grip,guest[1]);
    if(ordinary==="hand" || sample==="jack")
      held(pose==="raise_drink"?"jack_drink":"jack_grasp",add(marks.jack,[pull,0]),ordinary==="hand");
    if(sample==="stranger")held("stranger_grip",guest[1]);
    if(sample==="bar"){
      draw(cells.props.pint_luminous,pickup ?? mix(graspBase,marks.sample,slide));
    }
    if(sample==="bar"&&!attached){
      if(inspect&&pose==="grasp"){
        tag(191,81);
        draw(cells.grips.jack_grasp,marks.jack);
        ctx.drawImage(seal,315,24,64,72);
      }else{
        tag(202,75);
        if(pose==="reach")draw(cells.grips.jack_reach,marks.jack);
      }
    }
    if(pose==="reach" && sample!=="bar")draw(cells.grips.jack_reach,marks.jack);
  }
  let prior,showShaft;
  return (i,t,reaction)=>{
    // Split the original set-down and lift around the inspection.
    const inspecting=i===13 && t<1000;
    const frame=i===13 ? shot(12,2220+Math.max(0,t-1000),still) : shot(i>13?i-1:i,t,still);
    if(reaction){
      const laugh=reaction==="laugh" || reaction==="chuckle";
      const nod=!still && (t>=380 && t<550 || reaction==="laugh" && t>=700 && t<840);
      frame.pub=[laugh && nod ? "nod" : reaction==="listen" ? "folded_arms" : "listen",marks.stand];
      frame.pose=laugh ? (nod ? "nod" : "delight") : reaction==="listen" ? "idle" : reaction;
    }
    attached=i>13 || (i===13 && t>=720);
    if(i===12 && t>=2190)frame.pose="idle";
    if(inspecting)frame.pose=t<180?"reach":t<720?"grasp":"stow_tankard";
    frame.inspect=inspecting;
    frame.attached=attached;
    const {fade}=frame;
    const stamp=fade===1 ? "black" : JSON.stringify(frame);
    if(stamp===prior)return;
    prior=stamp;
    if(frame.shaft!==null)showShaft ??= !!backdrop?.ready();
    if(frame.shaft!==null && showShaft){
      // Match cut from the floor lip to the same dressed flail cel below it.
      const u=frame.shaft;
      backdrop(ctx,u);
      const [x,y]=mix([164,72],[192,128],u);
      const cell=poses[frame.pose];
      body(frame.pose,add([x,y],sub(cell.anchor,[80,96])),true);
    }else room(frame);
    if(fade){
      ctx.fillStyle="rgba(0,0,0,"+fade+")";
      ctx.fillRect(0,0,384,216);
    }
  };
}

// Keep the existing room loader in charge until every plate, cel and
// supplement decodes. No artist stand-ins or partial scene in the game.
export async function loadC01(root) {
  const backdrop=createShaft();
  const url=file=>new URL(artRoot+file+new URL(import.meta.url).search,import.meta.url);
  const extra=supplemental(await getJson(url("supplement.json")));
  const images={};
  await Promise.all(Object.entries({...sheets,...floorSheets,...extra.files}).map(async ([name,[file,w,h]])=>{
    const img=new Image();
    img.src=url(file).href;
    await decodeImage(img);
    if(img.naturalWidth!==w || img.naturalHeight!==h)throw Error("C01 size mismatch: "+file);
    images[name]=img;
  }));
  const canvas=document.createElement("canvas");
  canvas.width=384;canvas.height=216;canvas.className="opening c01";

  let paint=createC01Painter(canvas.getContext("2d",{alpha:false}),images,extra,
    matchMedia("(prefers-reduced-motion: reduce)").matches,backdrop,hareSeal());
  return {
    paint(i,t,reaction) {
      // Reveal Jim’s belt only after the player releases the inspection or fall.
      root.classList.toggle("c01-fall",(i===13 && t>550)||(i===15 && t>0));
      paint(i,t,reaction);
      if(!canvas.isConnected){root.classList.add("c01-active");root.append(canvas);}
    },
    close() {
      canvas.remove();root.classList.remove("c01-active","c01-fall");
      paint=null;canvas.width=canvas.height=0;
    }
  };
}
