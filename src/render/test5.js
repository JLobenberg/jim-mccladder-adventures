import {roadMedallion} from "./roadMedallion.js";
// Silent business is separate from dialogue. Draw in the same 384×216
// coordinates as the opening, never change the camera or collision bodies.
import { paintInterior } from "./interior.js";
import { tableau } from "./table.js";

const ink="#291928",oak="#994b31",wax="#b63532",gold="#ecad52",paper="#f7d498",cream="#fff3d2",water="#62d5cc";
const art=["jack","mr-farty-pants","melvin","opening-stranger","chicken","jake-mcburp","mike-mcgurk","mark-mcflurp","combat/beer-tankard-game"];
function palette(ctx){
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function frame(x,y,w,h,c){
    rect(x-1,y-1,w+2,h+2,ink);rect(x,y,w,h,c);rect(x+1,y,w-2,1,cream);
  }
  function text(t,x,y,color=ink){
    ctx.fillStyle=color;ctx.font="bold 9px serif";ctx.textAlign="center";ctx.fillText(t,x,y);
  }
  function blot(x,y){
    rect(x-3,y-1,7,4,ink);rect(x-1,y-3,4,8,ink);rect(x+5,y+4,2,2,ink);rect(x-6,y+3,1,1,ink);
  }
  function seal(x,y){
    rect(x-4,y-3,9,7,ink);rect(x-3,y-4,7,9,wax);rect(x-2,y-2,4,3,gold);
    rect(x-2,y-3,1,3,cream);rect(x+1,y-3,1,3,cream);
  }
  function document(x,y,label,signed=false){
    frame(x-36,y-20,72,41,paper);
    text(label,x,y-8);
    for(let i=0;i<3;i++)rect(x-28,y-4+i*4,52-i*5,1,"#bc8d60");
    if(signed){text("Melvin",x-9,y+15);blot(x+9,y+12);}
    else seal(x+24,y+11);
  }
  function seat(x,y){
    frame(x-9,y-24,18,15,oak);rect(x-6,y-20,12,3,ink);
    frame(x-11,y-9,22,5,gold);
    for(const dx of [-9,6])rect(x+dx,y-4,3,6,ink);
  }
  function jug(x,y){
    frame(x+3,y-12,8,9,gold);rect(x+5,y-10,4,5,ink);
    frame(x-4,y-20,8,8,water);frame(x-8,y-14,16,14,"#c47e40");rect(x-6,y-12,12,9,paper);
    rect(x-5,y-20,10,2,cream);rect(x-3,y-10,6,5,"#38785c");rect(x-3,y-12,2,3,"#38785c");rect(x+1,y-12,2,3,"#38785c");
  }
  function bread(x,y){
    frame(x,y,10,6,oak);rect(x+1,y-2,8,5,gold);rect(x+2,y,2,2,cream);
  }
  function counter(x,y){
    frame(x,y,124,19,oak);rect(x+2,y+4,120,2,gold);
    for(const dx of [4,114])rect(x+dx,y+19,6,10,ink);
  }
  return {rect,frame,text,blot,seal,document,seat,jug,bread,counter};
}

export function createInserts(root,state,story){
  const layer=document.createElement("canvas");
  layer.width=384;layer.height=216;
  layer.className="opening";layer.style.zIndex="5";layer.hidden=true;root.append(layer);
  const ctx=layer.getContext("2d");
  ctx.imageSmoothingEnabled=false;
  const {rect,frame,text,seal,document:page,seat,jug,bread,counter}=palette(ctx);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sprites=art.map(file=>{const img=new Image();img.src="./assets/sprites/"+file+".png";return img;});
  function cast(i,x,y,dir=0,n=1){
    const img=sprites[i];if(!img.naturalWidth)return;
    if(i===3)ctx.drawImage(img,0,0,40,40,x-20*n,y-40*n,40*n,40*n);
    else ctx.drawImage(img,0,32*dir,24,32,x-12*n,y-32*n,24*n,32*n);
  }
  function room(type){
    paintInterior(ctx,type);rect(0,0,384,216,"#1c122277");
  }
  function inset(w=166){
    rect(0,0,384,216,"#100b1844");
    frame(192-w/2,44,w,84,ink);rect(193-w/2,45,w-2,82,gold);rect(195-w/2,47,w-6,78,"#4b2a28");
    for(let y=52;y<122;y+=13)rect(197-w/2,y,w-10,1,"#67372d");
  }
  function river(u,low=false){
    rect(113,89,158,34,"#264f44");rect(111,98,161,26,"#463226");
    for(const x of [113,242]){rect(x,49,28,50,ink);rect(x+4,49,18,51,"#6f4530");}
    frame(128,69,50,10,gold);frame(160,66,15,16,oak);rect(177,71,3,11,ink);
    const depth=low?2:11;
    rect(175,80,depth,27,"#408e91");rect(152,106,97,depth,"#337e82");
    for(let j=0;j<6;j++)rect(153+j*16+u*9,106+j%2,5,2,water);
    if(!low)for(let j=0;j<3;j++)rect(175+j*4,80+((j*7+u*13)%21),2,4,cream);
  }
  const initials=(x,y)=>{for(let i=0;i<11;i++)rect(x+2*i,y-i%3,2,3,ink);};
  let signal,started,cut=false;
  const paint=tableau(layer,ctx,reduced,state.room?.id==="dry_tap"&&!story?.get("co_publican"));
  return beat=>{
    if(beat?.signal){signal=beat.signal;started=state.tick;return;}
    const key=beat?.key;
    const nextCut=key==="supper"||key==="register";
    if(cut!==nextCut){
      cut=nextCut;
      root.classList.toggle("t5-cut",cut);
    }
    // The full opening has its own renderer. At the Dry Tap leave the
    // dialogue over the room until the illustration is ready, even on resume.
    if(key!=="wild_pint" && paint(beat))return;
    if(key==="wild_pint" || key==="publican"){
      if(!layer.hidden)layer.hidden=true;
      return;
    }
    if(layer.width!==384){layer.width=384;layer.height=216;ctx.imageSmoothingEnabled=false;}
    // Leave the idle canvas alone. The next visible frame clears it before painting.
    if(!key&&(!signal||state.tick-started>=115)){
      if(!layer.hidden)layer.hidden=true;
      return;
    }
    if(layer.hidden)layer.hidden=false;
    ctx.clearRect(0,0,384,216);
    if(!key){
      const west=signal==="uw_hook";
      const x=west?52:332,drop=reduced?1:Math.min(1,(state.tick-started)/35);
      frame(x-25,49,50,61,ink);text(west?"Hook":"Wheel",x,61,gold);
      for(let j=0;j<3+5*drop;j++)rect(x-2+j%2,64+3*j,4,2,paper);
      frame(x-6,72+drop*18,13,11,oak);rect(x-7,75+drop*18,15,3,gold);
      return;
    }
    const {index:i,age=0,row=[]}=beat;
    const cue=row.length===1?row[0]:"";
    const stinger=key==="register"&&i>0;
    const u=reduced?1:Math.min(1,age*1.4);
    if(cue==="address"){
      inset();page(192,85,"Ireland");initials(167,96);
    }else if(key==="pies"){
      inset();counter(130,84+(i<5?3:0));seat(228,103);
      for(const x of [157,189])bread(x,79);
      if(i>=8)cast(2,228,99+(cue==="nod"?3:0));
      if(i===3||i===4)cast(0,181,119,3);
    }else if(key==="friends"||key==="ruling"||key==="plan"){
      inset();page(153,80,"A.B.");page(231,93,"Gutter");
      if(key==="friends"&&i>=5)cast(4,153,103-5*u,3);
      if(key==="ruling"&&i===3)rect(122,79,62,3,wax);
      if(key==="plan"&&i>2)page(153,91,"Receipt",true);
    }else if(key==="nest"){
      inset(202);cast(0,141,109,3);cast(2,185,109,2);cast(1,217,109);
      const x=162-(i===0?12:i===1?12-12*u:0);
      frame(x,63,7,51,oak);rect(x,81,9,2,paper);text("12",x+15,79,cream);
      rect(235,107,40,5,oak);frame(241,98,24,9,wax);
      cast(4,252,100-(i<3?0:i===3?u:1)*18);
      if(i>=5)page(193,84,"№  27");
    }else if(["inward","outward","warrant","finding","appointment","route"].includes(key?.replace("read_",""))){
      inset(196);const k=key.replace("read_","");
      if(k==="inward"){page(151,82,"№  27");page(232,91,"№  27");}
      else if(k==="appointment"||k==="route"){page(151,82,"Inoperable");page(232,91,"Tomorrow");}
      else page(192,87,({warrant:"GOODS ONLY",finding:"Inoperable",outward:"OUTWARD"})[k]);
    }else if(key==="offer"){
      inset(216);
      for(let j=0;j<(i>=6?3:i>=4?1:0);j++){
        const back=i>=[16,13,14][j];const x=124+68*j,y=back?64:101;
        frame(x-24,y-11,48,22,paper);seal(x,y);
      }
      if(i>=2&&i<7){
        frame(142,52,100,61,paper);rect(152,61,80,41,oak);rect(155,64,74,35,cream);
        rect(180,60,22,9,ink);rect(184,63,13,5,wax);rect(187,65,4,4,gold);rect(184,98,14,5,paper);
      }
      if(cue==="departure")rect(117,58,150,6,ink);
    }else if(key==="joint"||key==="fitting"||key==="trickle"){
      inset();river(reduced?(i%2):age*1.8%1,key==="trickle");
      if(key==="joint"&&i===0){rect(157,65,22,4,wax);rect(157,63,3,8,cream);}
    }else if(key==="provisions"){
      inset();cast(0,147+i*12,106,3);cast(1,231,106,2);
      bread(179+(i?-u*10:u*6),90);bread(190+(i?u*22:u*6),90);
    }else if(key==="lift"){
      inset();
      if(cue==="inspector")page(192,86,"Inspection");
      else{
        for(const x of [146,222]){
          const skip=x===222&&i>=1?Math.round((i===1?u:1)*13):0;
          rect(x-6,51,20,68,ink);
          for(let j=0;j<8;j++){const y=53+(j*8+skip)%64;frame(x+j%2*2,y,6,5,gold);}
        }
        frame(170,65,43,26,oak);rect(191,68,2,15,cream);
        if(i>=1)rect(193,70,6,2,wax);
        if(i>=2){frame(184,87,15,12,gold);rect(181,100,21,3,cream);}
        if(cue==="settle")jug(192,118);
      }
    }else if(["examine","signature","deposit","letter","shelf"].includes(key)){
      inset();const signed=key==="deposit"||key==="signature";
      page(181,84,key==="deposit"?"Counterfoil":key==="signature"?"Returning Hare":key==="examine"?"Folded slip":"Ireland",signed);
      if(key==="signature"||key==="examine")jug(233+(i===4?u*23:0),104);
      else initials(155,94);
    }else if(key==="brew"||key==="pour"){
      inset();counter(130,94);jug(key==="pour"&&i>0?219:192,95);
      if(key==="brew"){bread(142,89);if(i>=2)page(189,77,i<4?"Melvin":"Jim");}
      else{frame(172,93,23,6,gold);cast(2,240,92,2);}
    }else if(key==="present"||key==="challenge"){
      inset(202);frame(135,70,107,38,paper);jug(118,105);
      if(key==="challenge"&&i<9){
        page(154,84,"Returning Hare",true);
        if(i>=1){page(233,84,"Received today");initials(203,94);}
      }else if(i>=2){page(189,84,"Received today");initials(159,94);}
      if(key==="challenge"&&i>=9){seat(256,108);bread(238,102);}
    }else if(key==="supper"||key==="register"&&!i){
      room("tap");
      const shift=key==="register"||i>4?1:i===4?u:0;
      for(let j=0;j<5;j++)seat(114+39*j-(j===1?12*shift:0),119);
      cast(1,117,107,3,2);cast(2,222,107,2,2);
      cast(0,key==="register"||cue==="table"?150:165,108,i===8?1:0,2);
      counter(110,101);counter(208,101);jug(205,107);bread(125,100);bread(250,100);
      if(sprites[8].naturalWidth)ctx.drawImage(sprites[8],178,88-(cue==="drink"?Math.sin(u*Math.PI)*19:0),18,19);
    }else if(stinger){
      room("office");rect(0,0,384,216,"#100c2099");
      counter(120,99);page(160,91,"Jim McCladder");initials(134,103);
      if(i>=2){page(238,88,"Ireland");initials(215,98);}
      if(i>=3){seal(204,99);seal(198+(i===4&&!reduced?Math.sin(age*34):0),83);}
      if(i>=5){seat(297,114);cast(3,327,120,0,2);}
      if(i>=6){rect(173,90,2,5,ink);rect(175,88,3,3,ink);}
      if(cue==="close"){frame(122,67,77,47,wax);rect(0,0,384,216,"rgba(8,6,16,"+u+")");}
    }else if(key==="mend"){
      inset();frame(153,59,78,49,cream);for(let j=0;j<4+i;j++)rect(156+j*7,85-j%2*2,5,2,"#3f7da7");
    }else if(key==="verdict"||key?.startsWith("award_")||key?.startsWith("jake_")){
      inset(200);cast(6,131,100,3);cast(7,253,100,2);seat(167,101);cast(5,207,99);
      counter(130,93);const low=key==="verdict"||key?.startsWith("award_")||key==="jake_quiet";
      if(sprites[8].naturalWidth)ctx.drawImage(sprites[8],190,low?84:75,11,12);
      if(key==="verdict")page(155,88,"Notebook");
      if(key.startsWith("award_"))frame([242,134,184][+key.at(-1)],90,14,5,gold);
    }else if(["desk_menu","review_leaves","paired","address","dockets","pair","outgoing"].includes(key)){
      inset();page(192,86,"Freight");
    }else layer.hidden=true;
  };
}

// Local prop textures, anchored in world space. Visibility follows the
// same flags as the stations, including reloads and late side work.
export function createWorldDetails({THREE,scene,sortOrder,room,document,oldRoad=false}){
  const props=[];
  function existing(url,x,y,w,h,show,door){
    const map=new THREE.TextureLoader().load(url,texture=>{
      if(oldRoad && door && door!=="open")texture.image=roadMedallion(texture.image,door==="activated");
    });
    map.magFilter=map.minFilter=THREE.NearestFilter;map.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:false,alphaTest:.5,depthTest:false}));
    sprite.scale.set(w,h,1);sprite.position.set(x,h/2,y);sprite.renderOrder=sortOrder(y)+1;
    scene.add(sprite);props.push([sprite,show]);
  }
  if(room.valleyArch){
    const {x,y}=room.valleyArch;
    // Low mossy outcrop behind the existing barrier. Nothing on the arrival path.
    if(oldRoad){
      const stone=(type,dx,dy,w,h)=>existing("./assets/props/rock-moss-large-"+type+".png",
        x+dx,y+dy,w,h,f=>f.arch_sealed);
      stone("a",-.55,-.44,4.6,4.35);
      stone("b",1.1,-.36,3.7,3.8);
      stone("b",-2.05,-.23,3.45,3.1);
      stone("a",2.35,-.18,3.1,2.65);
      stone("a",-2.52,.04,2.1,1.4);
      stone("b",2.36,.06,2.2,1.55);
    }
    for(const kind of ["open","activated","closed"])
      existing("./assets/art-staging/forgotten-underworks/A-entrances/png/under-monumental-gateway-"+kind+".png",
        x,y,4.9,4.2,f=>kind===(f.arch_sealed?"closed":!oldRoad && f.t5_scene_arch_arrival?"activated":"open"),kind);
  }
  if(room.plan?.prison)for(const x of room.plan.beds)
    existing("./assets/cottages/cottage-bed-teal.png",x,27.5,2,3,()=>true);
  function place(x,y,paint,show=()=>true){
    const c=document.createElement("canvas");c.width=40;c.height=32;
    const ctx=c.getContext("2d");paint(palette(ctx));
    const map=new THREE.CanvasTexture(c);map.magFilter=map.minFilter=THREE.NearestFilter;map.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,alphaTest:.5,depthTest:false}));
    sprite.scale.set(2.5,2,1);sprite.position.set(x,1,y);sprite.renderOrder=sortOrder(y)+1;
    scene.add(sprite);props.push([sprite,show]);
  }
  const note=({frame,seal})=>{frame(13,13,14,16,paper);seal(20,23);};
  if(room.id==="dry_village"){
    place(17.5,9,note);place(35.5,27,note,f=>f.co_friends);
    place(38,26.8,({jug})=>jug(20,29),f=>f.t5_plan);
    place(42.5,25.2,({frame,rect})=>{frame(11,12,16,14,cream);rect(13,18,12,2,"#2775ad");},f=>f.round_mended);
    place(30,15.5,({frame})=>frame(14,17,11,10,water),f=>f.round_exposed);
  }else if(room.id==="dry_tap"){
    const mail=room.interactables.find(i=>i.id==="gi_mail");
    if(mail)place(mail.x,mail.y-1,note,f=>f.gi_brief&&!f.gi_post);
    place(6.8,11.7,({seat})=>seat(18,29),f=>f.round_offering);
    place(5,10,({jug})=>jug(20,29),f=>f.t5_received);
    for(let n=1;n<=3;n++)place([0,20,18,19][n],10,({frame})=>{frame(13,22,15,3,gold);frame(12,18,5,10,oak);},f=>f.tc3_bitter_verdict===n);
  }else if(room.id==="dry_fields"){
    place(26,10,({frame,rect})=>{frame(4,25,31,6,oak);for(let i=0;i<4;i++)rect(9+i*6,21,5,6,paper);});
    place(26,10,({frame})=>frame(15,16,13,9,wax),f=>!f.co_recipe);
  }else if(room.id==="dry_forest"){
    for(const low of [true,false])place(34,49,({frame,rect})=>{frame(5,14,18,9,gold);rect(22,20,low?2:8,10,water);},f=>!!f.uw_pressure===low);
  }else if(room.id==="dry_office"){
    place(15,7.2,note);place(12,7,note,f=>f.t5_search);
  }else if(room.id==="uw_1")place(48,48,({jug})=>jug(20,29),f=>f.t5_lift_seen_once&&!f.co_manifest);
  return snap=>{for(const [s,show] of props)s.visible=!!show(snap.mechanisms);};
}
