// The gap is painted over the same seven rows blocked by the span gate.
// Keep its banks stationary while the loose lights rise from below.
export function drawGulf(ctx,snap,draw,box){
  const top=11*16, bottom=18*16, left=16*16;
  const fog=ctx.createLinearGradient(0,top,0,bottom);
  for(const [t,c] of [[0,"#090f24"],[.31,"#1b2047"],[.65,"#42437a"],[.87,"#23647b"],[1,"#85dec9"]])
    fog.addColorStop(t,c);
  box(0,top,36*16,bottom-top,fog);
  const f=snap.mechanisms;
  for(let i=0;i<90;i++){
    const x=(i*131)%576,y=top+4+(i*53)%98;
    box(x,y,3+i%34,1,"#72ccec35");
    box(x,top+108-((i*37+Math.floor(snap.tick/(4+i%5)))%108),1,2,"#ddfff4af");
  }
  for(let x=12*16;x<24*16;x+=8){
    const h=9+(x*13)%37;
    box(x,top,8,h,"#0b1022");
    box(x,top,6,h-4,"#272941");
    box(x,top,1,h-1,"#48435a");
  }
  for(const x of [183,365]){
    box(x,top+20,8,82,"#12183285");
    box(x-3,top+19,14,5,"#383454");
    box(x-1,top+17,10,2,"#7a749a");
    box(x+3,top+12,2,5,"#b5fff8");
  }
  const length=[0,2,4,7][Number(f.span_step)]||0;
  for(let i=0;i<length;i++){
    const y=bottom-16*(i+1);
    box(left,y,64,16,"#181a32");
    for(let j=0;j<4;j++)box(left+16*j+1,y+1,15,14,(i+j)%2?"#515475":"#434663");
    for(const edge of [left,left+60]){
      box(edge,y,4,16,"#96703f");box(edge+1,y,2,15,"#ffdf8d");
    }
    box(left+30,y+5,5,5,"#8affe2");
  }
  for(const x of [left-8,left+72]){
    draw("chain-vertical",x-8,bottom-18);
    box(x-4,bottom-7,8,8,"#292436");box(x-2,bottom-6,4,5,f.span?"#86ffe3":"#ffc063");
  }
}
export function grille(box,x,y,w){
  const l=x-8*w;
  for(let i=l;i<l+w*16;i+=7){
    box(i,y-28,4,36,"#10131f");box(i+1,y-28,2,36,"#798291");
  }
  for(const dy of [-28,-11,4]){
    box(l,y+dy,16*w,5,"#13131f");box(l,y+dy+1,16*w,2,"#53596c");
    for(let j=l+2;j<l+16*w;j+=14)box(j,y+dy+1,2,2,"#d7a050");
  }
  box(x-5,y-13,10,10,"#78492e");box(x-4,y-12,8,8,"#d39a4e");box(x-1,y-10,2,5,"#291f28");
}
