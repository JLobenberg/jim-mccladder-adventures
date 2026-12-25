// Rebuild the three native-resolution gameplay strips with node tools/make-keg-effects.mjs.
// Front spray is upright, the warning and remaining spill lie on the floor.
import { encodePng } from "./png.mjs";
import { writeFileSync } from "node:fs";

function strip(name, w, h, count, baseline, draw) {
  const width = w*count, pixels = Buffer.alloc(width*h*4);
  for (let frame=0; frame<count; frame++) {
    function dot(x,y,color) {
      x = Math.round(x)+w/2;
      y = Math.round(y)+baseline;
      if (x<0 || x>=w || y<0 || y>=h) throw Error(name+" frame "+frame+" out of bounds");
      pixels.writeUInt32BE(color*256+255,4*(width*y+w*frame+x));
    }
    function oval(x,y,rx,ry,color) {
      for(let j=-Math.floor(ry);j<=ry;j++) for(let i=-Math.floor(rx);i<=rx;i++)
        if ((i/rx)**2+(j/ry)**2<=1) dot(x+i,y+j,color);
    }
    draw(frame,dot,oval);
  }
  writeFileSync("assets/sprites/combat/"+name+".png",encodePng(width,h,pixels));
}

const dark=0x483029, caramel=0x9e5a16, amber=0xce871b, gold=0xe6aa30, sun=0xffd45a;
const froth=0xffe899, cream=0xfff5d6, white=0xfffffa;
const tau=2*Math.PI;

// Inward pointing notches converge on the actual edge at impact.
strip("keg-target",64,64,10,32,(f,dot,oval)=>{
  for(let i=0;i<8;i++){
    const a=i*tau/8, u=Math.cos(a), v=Math.sin(a);
    const mark=(r,s,c)=>dot(u*r-v*s,v*r+u*s,c);
    for (const border of [true,false]) {
      const b=Number(border);
      const color=border ? 0x42191c : f>6 ? 0xffdc74 : 0xff5842;
      for(let j=-3-b;j<=3+b;j++)
        for(let k=-b;k<=1+b;k++) mark(18+Math.abs(j)*.65+k,j,color);
    }
    if(i%2===0) for(let j=-2;j<=2;j++) mark(27-f*.55+Math.abs(j),j,cream);
  }
  oval(0,0,3+f*.48,2+f*.27,0x332224);
});

strip("keg-spill",48,48,13,24,(f,dot,oval)=>{
  // Lobed, irregular edge with a broken foam collar. The radius stays
  // legible even in the last frame, while the foam recedes into bubbles.
  for(let y=-22;y<=22;y++) for(let x=-22;x<=22;x++) {
    const a=Math.atan2(y,x), d=Math.hypot(x,y);
    const edge=18.6+1.1*Math.sin(a*7+1)+1.3*Math.cos(a*11)+.7*Math.sin(a*17+f*.4);
    if(d>edge) continue;
    const lip=edge-d;
    dot(x,y,lip<1 ? dark : lip<2.2 ? caramel : lip<3.4 ? sun :
      Math.sin(x*.3+y*.8+f*.5)+Math.cos(x*.55-y*.26)>1 ? gold : amber);
  }
  for(let i=0;i<36;i++) {
    const a=i*tau/36, r=16+1.4*Math.sin(7*a+1);
    const x=Math.cos(a)*r, y=Math.sin(a)*r;
    const size=Math.max(.6,2.7+.85*Math.sin(13*a)-f*.16);
    oval(x,y,size,size*.78,froth);
    oval(x-.4,y-.6,size*.7,size*.55,cream);
  }
  for(let i=0;i<23;i++){
    const age=(i*7+f)%9, a=i*2.4, r=4+i%9;
    const x=r*Math.cos(a), y=r*Math.sin(a)-age*.35;
    if(age<7) {
      oval(x,y,.6+age*.2,.55+age*.13,age<4 ? sun : cream);
      if(age>4) dot(x,y,amber);
    }
  }
});

strip("keg-spray",80,64,16,48,(f,dot,oval)=>{
  // Each jet follows a ballistic arc. Later-launched beer forms a shorter
  // tail and tears away into individual droplets as the crown collapses.
  function foam(x,y,r) {
    oval(x,y,r,r,0xb16b27);
    oval(x,y-.7,r*.92,r*.88,froth);
    oval(x-.5,y-1,r*.75,r*.73,cream);
    dot(x-1,y-1,white);
  }
  const jets=[[-30,19,1],[-17,32,0],[8,37,0],[27,25,1],[33,13,0],[-9,22,2],[16,15,2],[-24,11,2]];
  for (const [dx,height,delay] of jets) {
    const age=f-delay;
    if(age<0) continue;
    const duration=5+height*.18;
    for(let k=22;k>=0;k--) {
      const t=(age+.5-k*.14)/duration;
      if(t<0 || t>1 || age>5 && k%5) continue;
      const x=dx*t*(1-k*.016), y=-4*height*t*(1-t)*(1-k*.038);
      const r=Math.max(.7,3.6-.41*age+k*.052);
      oval(x,y,r,r,caramel);
      oval(x,y-.6,r*.82,r*.83,gold);
      oval(x-.4,y-1,r*.55,r*.6,sun);
      if(k===0 || (k===8 && age<5)) foam(x,y,Math.max(1,r*1.16));
    }
  }
  for(let i=0;i<32;i++){
    const t=(f-i%3+.6)/(7+i%9);
    if(t<0 || t>1) continue;
    const x=(i%2 ? -1 : 1)*(10+i*13%27)*t, y=-4*(14+i*17%29)*t*(1-t)+t*(i%11-5);
    oval(x,y,1+i%2,1+i%2,i%3 ? amber : caramel);
    oval(x,y-.7,.8+i%2,.8+i%2,i%3 ? cream : sun);
  }
  for(const [dx,h,n] of [[-30,30,11],[26,35,13],[-18,18,9],[33,17,10]]) {
    const t=(f+.1)/n;
    if(t>=1) continue;
    const x=dx*t, y=-4*h*t*(1-t)+t*5, a=dx+7*t;
    for(let j=-4;j<=4;j++) for(let k=-2;k<=2;k++) {
      const edge=Math.abs(k)===2 || Math.abs(j)===4;
      dot(x+j*Math.cos(a)-k*Math.sin(a),y+j*Math.sin(a)+k*Math.cos(a),
        edge ? dark : j===-2 ? 0xa5abaa : k===-1 ? 0xe2b778 : 0x95612e);
    }
  }
  if(f<8) for(let i=0;i<11;i++){
    const a=i*tau/11, radius=5+f*1.8;
    foam(Math.cos(a)*radius,Math.sin(a)*radius*.43-2,5-f*.52);
  }
});
