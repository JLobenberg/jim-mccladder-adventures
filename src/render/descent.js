import { drawFist, handle } from "./tankard.js";
import { DROP_SECONDS } from "../data/companyLines.js";

const clamp=t=>Math.min(1,Math.max(0,t));
const lerp=(a,b,t)=>a+(b-a)*clamp(t);
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const W=384,H=216;
function can(w=W,h=H) {
  const c=document.createElement("canvas");
  c.width=w; c.height=h;
  c.getContext("2d").imageSmoothingEnabled=false;
  return c;
}
function box(ctx,x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function shape(ctx,pts,color){ctx.fillStyle=color;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}

function load(src,w,h) {
  const image=new Image();
  image.src="assets/"+src+".png";
  return ()=>image.naturalWidth===w && image.naturalHeight===h ? image : null;
}

// Both openings use the same stone layers, independently of Jim's sprite.
export function createShaft() {
 const archImage=load("art-staging/dark-dungeon-starter/underkeep-arch",32,32);
 const wallImage=load("art-staging/dark-dungeon-starter/underkeep-wall-repeat",16,32);
 const column=load("art-staging/forgotten-underworks/B-architecture/png/under-load-bearing-pillar",32,64);
 function tinted(im,c){const a=can(im.width,im.height),g=a.getContext("2d");g.drawImage(im,0,0);g.globalCompositeOperation="source-atop";box(g,0,0,im.width,im.height,c);return a}
 function drawArch(g,img,cx,y,s){const w=Math.round(img.width*s),h=Math.round(img.height*s);g.drawImage(img,Math.round(cx-w/2),Math.round(y),w,h)}
 let farArch,midArch,nearPillar,nearWall;
 function ready(){
   if(farArch)return true;
   const arch=archImage(), pillar=column(), wall=wallImage();
   if(!arch || !pillar || !wall)return false;
   farArch=tinted(arch,"rgba(10,16,24,.50)");
   midArch=tinted(arch,"rgba(8,12,18,.18)");
   nearPillar=tinted(pillar,"rgba(6,8,14,.31)");
   nearWall=tinted(wall,"rgba(6,8,14,.35)");
   return true;
 }
 function draw(g,u){
  box(g,0,0,W,H,"#101720");box(g,63,0,258,H,"#161f2a");box(g,126,0,132,H,"#10151e");
  // Three depth bands rising relative to falling Jim. Discrete shaded layers
  // preserve pixel clusters and clear hero silhouette.
  for(let i=-2;i<4;i++){
   const y=Math.round(i*82+146-u*129);
   drawArch(g,farArch,192,y,2.6);
  }
  for(let i=-1;i<3;i++){
   const y=Math.round(i*180+185-u*275);
   drawArch(g,midArch,192,y,5.5);
  }
  // Side wall and column silhouettes create foreground occlusion, but clear
  // central fall lane. Existing stone art; no new corridor asset.
  for(let i=-2;i<6;i++){
   const y=Math.round(i*96+118-u*365);
   g.drawImage(nearWall,0,y,56,112);g.drawImage(nearWall,328,y,56,112);
  }
  for(let i=-1;i<3;i++){
   const y=Math.round(i*228+215-u*430);
   g.drawImage(nearPillar,15,y,79,158);g.drawImage(nearPillar,290,y-44,79,158);
  }
  // A few restrained, square warm flecks recede and disappear; NOT attack FX.
  for(let i=0;i<7;i++){
   const q=clamp(u*1.6+i*.04);let x=146+((i*23)%86),y=151-i*16-q*105;
   if(y>0&&q<.92)box(g,x,y,2,2,i%2?"#9a733f":"#d0ab63")
  }
 }
 draw.ready=ready;
 return draw;
}

// All motion follows the final dialogue line's clock, including pause and replay.
export function createDescent(ctx,back,mug) {
 const stranger=load("sprites/opening-stranger",80,40);
 const body=load("art-staging/character-animation-batch-7/sprites/jack-fall",96,32);
 const backdrop=createShaft();
 const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
 const room=can(), layer=can();
 room.getContext("2d").drawImage(back,64,0,256,144,0,0,W,H);
 let fall;
 function prepare() {
   if(fall) return true;
   if(!backdrop.ready() || !body() || !mug.naturalWidth) return false;
   fall=body();
   return true;
 }
 function mugOnGrip(g,x,y,ang,s){
  g.save();g.translate(x,y);g.rotate(ang);g.scale(-1,1);
  g.drawImage(mug,-17.2*s*handle.x,-16.4*s*handle.y,17.2*s,16.4*s);
  g.scale(.8*s,.8*s);g.translate(-3,-3);drawFist(g);g.restore();
 }
 function ring(g,t,staticMode=false){
  const u=staticMode ? .32 : clamp((t-.16)/.98);
  const radius=9+54*ease(u),opacity=(1-clamp((t-1.02)/.35))*.74;
  if(opacity<=0)return;g.save();g.globalAlpha=opacity;
  for(const [r,col] of [[radius,"#d5a55b"],[radius*.64,"#9f693d"]]){
   let previous=null;
   for(let i=0;i<112;i++){
    let a=i*Math.PI*2/112;
    if((i%29)>23||i>48&&i<58){previous=null;continue;}
    const x=Math.round(204+Math.cos(a)*r),y=Math.round(142+Math.sin(a)*r*.29);
    if(previous){const [px,py]=previous;const n=Math.max(Math.abs(x-px),Math.abs(y-py),1);for(let j=0;j<=n;j++)box(g,lerp(px,x,j/n),lerp(py,y,j/n),2,1,col)}
    previous=[x,y];
   }
  }
  g.restore()
 }
 // Break only the floor region around the stool. Receding plank strips use
 // the existing floor crop; no room layout, collision or lore change.
 function floorBreak(g,u){
  u=ease(u);
  const left=176-52*u,right=176+64*u,top=124-10*u,bottom=150+20*u;
  shape(g,[[left,top+6],[left+8,top],[right-16,top-2],[right,top+9],[right-8,bottom-4],[right-22,bottom],[left+14,bottom+2],[left,bottom-9]],"#11131a");
  shape(g,[[left,top+6],[left+8,top],[right-16,top-2],[right,top+9],[right-12,top+12],[right-19,top+5],[left+9,top+8]],"#533525");
  shape(g,[[left,bottom-9],[left+14,bottom+2],[right-22,bottom],[right-8,bottom-4],[right-22,bottom+5],[left+11,bottom+8]],"#ad713f");
  for(let k=0;k<4;k++){
   const y=top+11+k*9,w=22-3*k,delta=Math.round(17*u);
   if(w>0){
    g.drawImage(room,Math.round(left),Math.round(y),w,7,Math.round(left-delta),Math.round(y+u*k),w,7);
    g.drawImage(room,Math.round(right-w),Math.round(y),w,7,Math.round(right-w+delta),Math.round(y+u*(k+1)),w,7);
   }
  }
 }
 const grips=[[26,15],[23,18],[28,13]];
 function fallingJack(g,frame,cx,cy,s,angle){
  g.save();g.translate(Math.round(cx),Math.round(cy));g.rotate(angle);g.scale(s,s);g.drawImage(fall,frame*32,0,32,32,-16,-16,32,32);
  const [gx,gy]=grips[frame]; mugOnGrip(g,gx-16,gy-16,-.20,1);g.restore();
 }
 function shaft(t){
  const a=layer,g=a.getContext("2d"),u=clamp((t-1.30)/1.65);
  backdrop(g,u);
  const frame=u<.24?0:u<.67?1:2;
  const scale=lerp(2.3,1.32,u);
  fallingJack(g,frame,lerp(176,194,u)+Math.sin(u*Math.PI)*13,lerp(81,137,u),scale,lerp(-.17,-Math.PI*.92,ease(u)));
  box(g,0,0,W,H,"rgba(7,10,15,"+(.13*u)+")");
  return a
 }
 return {
   stranger,
   // Latch the fallback for this descent so a late image never causes a cut.
   begin(t) {
     if(t<=.82) prepare();
     const still=motion.matches || !fall;
     const u=still?0:clamp((t-.82)/.58);
     ctx.save();
     if(u) {
       box(ctx,0,0,W,H,"#15141b");
       ctx.translate(192,108);
       ctx.rotate(-.078*ease(u));
       ctx.scale(1+.10*u,1+.10*u);
       ctx.translate(-192,-108);
     }
     return {u,still};
   },
   split(u) { if(u) floorBreak(ctx,u); },
   end(t,{u,still}) {
     ring(ctx,still ? .45 : t,still);
     if(u) box(ctx,0,0,W,H,"rgba(6,10,16,"+(.32*u)+")");
     ctx.restore();
     if(!still && t>=1.30 && t<DROP_SECONDS) {
       ctx.save();
       ctx.globalAlpha=ease((t-1.30)/.25);
       ctx.drawImage(shaft(t),0,0);
       ctx.restore();
     }
     const fade=still?ease((t-.75)/2.05):ease((t-2.95)/(DROP_SECONDS-2.95));
     box(ctx,0,0,W,H,"rgba(0,0,0,"+fade+")");
   }
 };
}
