// Native-pixel scenery, baked once per room. Only the renderer sees these
// substitutes: collision, visibility flags and interaction anchors stay authored.
import { cellHash } from "./terrain.js";

function brush(ctx, seed) {
  const roll = n => cellHash(++seed, 157) % n;
  function dot(color,x,y,w=1,h=1) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(color,x,y,u,v,r=0) {
    const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for(let i=0;i<=n;i++) dot(color,x+(u-x)*i/n-r,y+(v-y)*i/n-r,2*r+1,2*r+1);
  }
  return {roll,dot,line,ctx};
}

const ink="#251e28", shadow="#442e30", wood="#724331", bark="#a66d46", split="#e5ab65";
function snag(b,w,h,variant) {
  const {roll,dot,line,ctx}=b;
  const x=w/2, y=h-3, fork=y-[20,16,23,13][variant], lean=variant%2?4:-4;
  if(variant<2){ctx.translate(w,0);ctx.scale(-1,1);}
  const branches=[
    [[x,y],[x-2,fork+5],[x+lean,fork-6],[x+lean-2,7]],
    [[x,fork+3],[x-9,fork-2],[x-12,13],[3,10]],
    [[x,fork+1],[x+8,fork-4],[w-5,15],[w-3,9]],
    [[x+lean,fork-7],[x+7,12],[x+8,5]]
  ];
  if(variant===2){
    branches.pop();
    branches[0][3]=[x-3,fork-10];
    branches[2]=[[x,fork+4],[x+5,fork],[x+7,fork-4]];
  }else if(variant===0){
    branches[1]=[[x,fork+3],[x-6,fork],[x-9,19]];
    branches[3][2]=[x+13,8];
  }
  for(const [i,path] of branches.entries()){
    for(const [pad,c] of [[1,ink],[0,shadow]]){
      for(let k=1;k<path.length;k++)
        line(c,...path[k-1],...path[k],pad+(i===0?4-k:3-k));
    }
    for(let k=1;k<path.length;k++){
      const [a,d]=path[k-1], [u,v]=path[k];
      line(wood,a-1,d,u-1,v,i===0?1:0);
      line(bark,a-2,d,u-2,v);
    }
  }
  for(const s of [-1,1]){
    if(variant!==2||s===-1){
    line(ink,x+s*9,fork-2,x+s*12,fork-10);
    line(ink,x+s*12,fork-10,x+s*15,fork-12);
    line(ink,x+s*11,16,x+s*8,9);
    }
    for(let i=0;i<3;i++){
      const tip=x+s*(5+i*4), base=y+1-roll(3);
      line(ink,x+s*2,y-7,tip,base,1);
      line(wood,x+s*2,y-7,tip,base);
      line(bark,x+s*2,y-8,tip,base-1);
    }
  }
  line(ink,x-1,y-12,x-2,y-7,1);
  line(bark,x+1,y-12,x,y-6);
  dot(split,x-2,y-14,2);
  // Ragged crowns with hanging lichen and amber dead leaf tips.
  for(const [cx,cy] of [[5,11],[w-7,12],[x+lean,6],[x+8,5]].slice(0,[2,4,1,3][variant])){
    for(let i=0;i<(variant===1?16:8);i++){
      const a=cx+roll(14)-7,d=cy+roll(9)-3;
      dot("#26312b",a-5,d-2,10,6);
      dot("#34432c",a-3,d-3,6,6+roll(5));
      dot("#596331",a-3,d-2,6,5);
      dot("#849039",a-2,d-2,4,2);
      dot("#c79338",a,d-2,2);
      dot("#858336",a,d+3,1,roll(9));
    }
  }
  for(let i=0;i<[2,0,4,3][variant];i++){
    const a=x+(i%2?3:-6),d=y-6-i*3;
    dot(ink,a,d,5,2); dot("#b74f22",a,d-1,5,2);
    dot("#ffb148",a+1,d-2,3); dot("#f3d389",a,d,4);
  }
}

function rail({dot,line,roll},w,h,coop) {
  const y=h-5;
  for(const d of [y-8,y-3]){
    dot(ink,0,d,w,5);dot(wood,0,d+1,w,3);dot(bark,0,d+1,w);
    for(let i=0;i<w/3;i++) dot(shadow,roll(w),d+2,3);
  }
  for(let x=6;x<w;x+=16){
    dot(ink,x,y-12,5,17);dot(wood,x+1,y-11,3,15);
    dot(split,x+1,y-11,3);dot(bark,x+1,y-10,1,13);
    for(const d of [y-7,y-2]) dot("#c7b08a",x+2,d);
    for(let i=0;i<8;i++) line(i%2?"#968034":"#555526",x+1,y+4,x-6+roll(15),y-roll(4)+3);
  }
  if(!coop)return;
  // Raised nesting shed, peaked front and overlapping clay shingles.
  dot(ink,6,17,36,23);
  for(let a=7;a<42;a+=5){
    dot(a%2?"#93492b":wood,a,19,4,20);
    dot(bark,a,21,1,16);dot(shadow,a+2,24+roll(10),1,4);
  }
  for(let i=0;i<=18;i++)dot(i%4?wood:shadow,24-i,3+i,1+i*2);
  for(const s of [-1,1]){
    for(let i=0;i<=19;i++)dot(ink,24+s*i-4,i+1,9,4);
    for(let i=0;i<=19;i++){
      const left=24+s*i;

      dot(i%4===0?"#853524":"#bb5130",left-3,i+2,7,2);
      if(i%4===1)dot("#ed8841",left-2,i+2,5);
    }
  }
  for(const end of [5,43]){
    line(ink,24,3,end,22,1);
    line(split,24,3,end,22);line(bark,24,4,end,23);
  }
  dot(ink,22,12,5,5);dot(split,22,17,5);
  dot(ink,17,24,14,16);dot(split,16,23,16);dot(bark,16,24,1,14);
  for(let i=0;i<7;i++)dot(i%2?wood:bark,17-(i>>1),39+i,14+2*(i>>1));
  for(let i=0;i<35;i++){
    const a=6+roll(34);
    if(a<17||a>29)line(i%2?"#db953e":"#ffde73",a,39+roll(4),a+3,37+roll(6));
  }
  for(const a of [9,13,33]){dot("#d79453",a,36,4,4);dot("#fff0c6",a,35,3,4);}
}

function litter(ctx, grid, woods) {
  const {dot,roll,line}=brush(ctx,83);
  if(woods){
    const pixels=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height), p=pixels.data;
    for(let i=0;i<p.length;i+=4){
      const g=p[i+1];
      if(g>p[i]+5){p[i]=g*.79;p[i+1]=g*.86;p[i+2]=g*.48;}
    }
    ctx.putImageData(pixels,0,0);
  }
  grid.cells.forEach((row,j)=>row.forEach((cell,i)=>{
    if(woods ? cell!=="grass" : cell!=="dirt"||i<9||i>26||j<5||j>17)return;
    const x=i*16+roll(12)+2,y=j*16+roll(12)+2;
    if(roll(woods?4:6)===0){
      for(let k=0;k<17;k++){
        const a=x+roll(20)-12,d=y+roll(10)-5;
        dot(woods?"#40262d55":"#743c2050",a,d,4+roll(6),2);
      }
      if(woods){
        dot("#473535",x-6,y,12,3);dot("#614342",x-4,y+1,11,3);
        dot("#b28763",x-3,y+1,4);dot("#b28763",x+3,y+2,2);
      }
    }
    if(woods){
      if(!roll(3))for(let k=0;k<4;k++){
        const a=x+roll(12)-6,d=y+roll(12)-6;
        dot("#49342d",a,d,3,2);dot(k%2?"#ad642a":"#c09142",a+1,d-1,2,2);
      }
      if(!roll(12))for(let k=0;k<3;k++){
        const a=x+k*4,d=y+roll(5);
        dot("#ded288",a,d,1,4);dot("#6f3022",a-2,d,5,2);dot("#e77e31",a-1,d-1,3,2);
      }
    }else{
      const count=j<8||j>=15?10:roll(4);
      for(let k=0;k<count;k++){
        const a=x+roll(16)-8,d=y+roll(10)-5;
        line(k%2?"#d5a043":"#f1ce74",a,d,a+2+roll(4),d+roll(6)-3);
      }
      if(!roll(6))for(let k=0;k<3;k++){
        const a=x+k*5,d=y+k%2*5;
        dot("#775134",a,d,1,4);dot("#775134",a-1,d+1,3);
      }
    }
  }));
}

// The freight road runs east. Frame the open track with masonry on
// either shoulder, baked above the treeline but below the walking party.
function freightPortal(ctx,exit) {
  if (!exit) return;
  const edge=Math.round((exit.x+exit.w/2)*16), mid=Math.round(exit.y*16);
  const {dot,line,roll}=brush(ctx,917);
  for(let i=0;i<4;i++)dot("#17121e38",edge-40+i*10,mid-32,40-i*10,64);
  for(let x=edge-55;x<edge;x+=8){
    dot(ink,x,mid-13,5,27);
    dot(wood,x+1,mid-12,3,25);
    dot(bark,x+1,mid-12,1,24);
  }
  for(const side of [-1,1]){
    const rail=mid+side*9;
    dot(ink,edge-57,rail-1,57,4);
    dot("#b3ac91",edge-57,rail,57);
    dot("#656070",edge-57,rail+1,57);
    for(let x=edge-53;x<edge;x+=8)dot(ink,x,rail+1);
    const y=mid+side*32-15;
    dot("#17121e88",edge-47,y+4,47,31);
    dot(ink,edge-44,y,44,30);
    for(let row=0;row<4;row++){
      for(let i=0;i<3;i++){
        const x=edge-43+14*i,t=y+1+7*row;
        dot("#494050",x,t,13,6);
        dot(["#797175","#817b72","#6e6974"][roll(3)],x,t,12,4);
        dot("#bbb19b",x,t,10+roll(3));
        dot("#99938b",x,t+1,1,3);
        dot("#4b4952",x+3+roll(8),t+2,2);
      }
    }
    for(const x of [edge-39,edge-11]){
      dot(ink,x,y-3,9,34);
      dot(wood,x+1,y-2,6,32);
      dot(bark,x+2,y-2,2,31);
      for(const t of [y,y+22]){
        dot(ink,x,t,9,6);
        dot("#986531",x+1,t+1,7,4);
        dot(split,x+1,t+1,7);
        dot("#ffe3a3",x+3,t+2,2,2);
      }
    }
    const x=edge-35,t=y+13;
    dot(ink,x-5,t-6,11,13);
    dot("#ea812b",x-3,t-4,7,9);
    dot("#fff7ad",x-2,t-3,5,6);
    for(let r=7;r<=13;r+=3)dot("#ffad3926",x-r,t-r,2*r,2*r);
    dot(ink,x-5,t-6,11,2);
    dot(ink,x-5,t+4,11,2);
    dot(split,x-4,t-6,8);
  }
  // Enamel nameboard, drawn in native pixels so no font is required.
  dot(ink,edge-45,mid-39,44,13);
  dot(bark,edge-44,mid-38,42,11);
  dot(shadow,edge-43,mid-37,40,9);
  const glyph={T:[7,2,2,2,2],W:[5,5,7,7,5],I:[7,2,2,2,7],N:[5,7,7,7,5],
    G:[7,4,5,5,7],A:[2,5,7,5,5],E:[7,4,6,4,7]};
  [..."TWIN GATE"].forEach((c,i)=>glyph[c]?.forEach((bits,j)=>{
    for(let k=0;k<3;k++)if(bits&(4>>k))dot("#ffe5a3",edge-41+4*i+k,mid-35+j);
  }));
  for(const color of [ink,"#ffda78"]){
    const x=edge-13+(color===ink?1:0);
    for(const sign of [-1,1])line(color,x-5,mid+5*sign,x,mid,1);
  }
}

export function createValleyArt(room, makeCanvas = () => document.createElement("canvas")) {
  const woods=room.id==="dry_forest";
  if(!room.test5||(!woods&&room.id!=="dry_fields"))return null;
  const cache=new Map();
  function sprite(w,h,variant){
    const id="valley-"+[w,h,variant].join("-");
    if(!cache.has(id)){
      const canvas=makeCanvas();
      canvas.width=w;canvas.height=h;
      const b=brush(canvas.getContext("2d"),variant*87);
      if(woods)snag(b,w,h,variant);
      else if(variant!==4)rail(b,w,h,w===48);
      cache.set(id,{id,canvas,size:[w,h]});
    }
    return cache.get(id);
  }
  return {
    trees:woods?[1,3].map(v=>sprite(32,48,v).canvas):null,
    ground:(ctx,grid)=>litter(ctx,grid,woods),
    portal:woods ? ctx=>freightPortal(ctx,room.exits.find(e=>e.id==="east")) : null,
    prop(p,def){
      if(p.art)return null;
      const v=cellHash(Math.round(p.x*10),Math.round(p.y*10))%4;
      if(woods&&p.id.startsWith("tree-"))return sprite(...def.size,v);
      if(!woods&&p.id==="fence-h-a"){
        // Each shed includes three rails. Hide the two already baked
        // neighbours without removing either of their collision footprints.
        if(p.y===6&&(p.x===12||p.x===22))return sprite(48,48,v);
        if(p.y===6&&[11,13,21,23].includes(p.x))return sprite(16,24,4);
        return sprite(16,24,v);
      }
      return null;
    }
  };
}
