// Last Stand (36de73a) reduced to the 112×96 underworks cell, anchor (56,96).
// Draw once per texture. Shared room assets and puzzle portals stay untouched.
export function roadGate(image,kind){
  const canvas=document.createElement("canvas");
  canvas.width=image.width;canvas.height=image.height;
  const c=canvas.getContext("2d");
  const open=kind==="open", active=kind==="activated", lit=open||active;
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const ink="#26232f", edge=lit?"#edd2a7":"#a5a29e";
  const block=(x,y,w,h,face)=>{
    box(x,y,w,h,ink);
    box(x+1,y+1,w-2,h-2,face);
    box(x+1,y+1,w-2,1,edge);
    box(x+w-3,y+2,2,h-3,"#211a303f");
  };
  // The open passage must completely cover the underlying leaves during
  // the Threshold's centre-out daylight wipe.
  const crown=x=>Math.round(61-23*Math.sqrt(Math.max(0,1-((x-56)/39)**2)));
  for(let x=17;x<95;x++){
    const top=crown(x);
    box(x,top,1,93-top,open?"#13131f":ink);
    if(!open && x!==55 && x!==56){
      for(let y=91;y>top;y-=9){
        const start=Math.max(y-7,top);
        box(x,start,1,y-start+1,lit?"#686173":"#68686a");
        box(x,start,1,1,lit?"#958b92":"#909092");
        if((x+2*y)%31===0)box(x,start+1,1,y-start,"#45434a");
      }
    }
  }
  if(open){
    for(let i=0;i<4;i++)block(22-i,78+4*i,68+2*i,5,"#454352");
    for(const x of [18,90])box(x,58,4,34,"#393142");
  }else{
    for(const y of [69,83]){
      box(18,y,76,3,ink);
      box(18,y,76,1,lit?"#907359":"#838383");
    }
    for(const side of [-1,1])for(let j=-11;j<=11;j++){
      const x=55+j*3,y=72+Math.round(side*j*1.1);
      box(x-1,y,5,3,"#49444d");box(x,y,3,2,lit?"#b6a8ae":"#929292");
    }
  }
  for(let x=18;x<=94;x+=4)
    block(x-2,crown(x)-3,5,7,lit?"#927875":"#737376");
  block(52,32,8,11,lit?"#c3a683":"#89898a");
  for(const x of [12,100]){
    for(let j=0;j<9;j++)block(x-7,50+5*j,14,6,j%2?"#867b78":"#756f73");
    for(const y of [48,89])block(x-9,y,18,7,lit?"#b19884":"#878788");
    box(x-4,72,8,3,ink);
    if(lit){
      const light=c.createRadialGradient(x,68,1,x,68,15);
      light.addColorStop(0,"#ff8a00dd");light.addColorStop(1,"#ff8a0000");
      box(x-15,53,30,30,light);
    }
    box(x-2,66,5,6,lit?"#ff862a":"#555559");
    box(x-1,64,2,7,lit?"#fff494":"#989899");
  }
  if(open)return canvas;
  c.translate(56,69);
  c.scale(.5,.5);
  c.beginPath();c.arc(0,0,30,0,2*Math.PI);
  c.fillStyle=active?"#153e50":"#727272";c.fill();
  c.strokeStyle=active?"#ffdb89":"#909090";c.lineWidth=3;c.stroke();
  c.strokeStyle=active?"#c1fff6":"#3c3c3c";
  for(let i=0;i<2;i++){
    c.rotate(Math.PI);
    c.beginPath();
    for(const p of [[-22,-4],[-9,-10],[11,-4],[18,-11],[10,-18],[4,-14]])c.lineTo(...p);
    c.stroke();
  }
  return canvas;
}

// Older cached loaders supplied a boolean and requested only the two shut states.
export const roadMedallion=(image,active)=>roadGate(image,active?"activated":"closed");
