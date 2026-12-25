// Small, hard-edged inlays in the same 16 px grid as the cellar kit.
import {cellHash} from "./terrain.js";

const ink="#181522", brass="#b07338", gold="#ffdc8c", mint="#78ffe0";
const silk={
  ivy:["#123432","#176052","#40946e"],wine:["#3e1629","#7c2732","#ab4a3d"],
  tide:["#10243a","#174565","#338489"],gold:["#28142d","#542849","#994159"]
};

export function keepMasonry(ctx,plan) {
  const [dark,mid,light]=silk[plan.keep];
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  for(const [j,row] of plan.rows.entries()) for(let i=0;i<row.length;i++) {
    const x=i*16,y=j*16,seed=cellHash(i,j);
    if(row[i]==="." && (row[i-1]==="#" || row[i+1]==="#")){
      const left=row[i-1]==="#";
      rect(x+(left?0:12),y,4,16,dark+"aa");
      rect(x+(left?3:12),y,1,16,light+"88");
      if(seed%3===0) rect(x+(left?3:11),y+6,2,2,brass);
    }
    if(row[i]!=="#" || plan.rows[j+1]?.[i]!==".")continue;
    // Crenellations, rain stains and ivy hanging off the parapets.
    if(plan.keep==="ivy" || plan.keep==="tide") {
      if(i%2===0){
        rect(x,y-9,15,10,ink);rect(x+1,y-8,13,8,"#394453");
        rect(x+1,y-8,13,2,"#758175");rect(x+2,y-5,2,4,"#505965");
      }
      for(let n=0;n<seed%5;n++){
        const u=x+cellHash(n+1,i)%13,v=y+n*3;
        rect(u,v,2,9,dark);rect(u-2,v+2,3,3,mid);rect(u+2,v+5,3,3,light);
      }
    }
  }
  for(const {id,rect:[l,t,r,b]} of plan.chambers) {
    if(!["inn","court","atrium","stamp","bench","private","ante","trial","spire"].includes(id))continue;
    const x=(l+r)*8;
    for(let j=t;j<b;j++) {
      const y=j*16;
      if(plan.rows[j][x/16]!=="." )continue;
      rect(x-25,y,50,16,dark+"95");rect(x-21,y,42,16,mid+"95");
      for(const sign of [-1,1]){
        rect(x+sign*24,y,1,16,brass);
        for(let k=0;k<16;k++) {
          const d=Math.abs(k-8);
          rect(x+sign*(14+d),y+k,1,1,light);
          rect(x+sign*(22-d),y+k,1,1,brass);
        }
        rect(x+sign*18-1,y+7,3,3,gold);
      }
    }
  }
  for(const [u,v] of plan.banners) {
    const x=u*16,y=v*16;
    rect(x-16,y-17,32,4,ink);rect(x-15,y-16,30,2,brass);
    for(let i=-10;i<=10;i++) {
      const h=36-Math.abs(i);
      rect(x+i,y-14,1,h+2,ink);
      rect(x+i,y-14,1,h,Math.abs(i)===9?gold:i%5===0?dark:mid);
      rect(x+i,y+h-16,1,2,brass);
    }
    for(let i=-7;i<=7;i++){
      const half=7-Math.abs(i);
      rect(x+i,y-half,2,2,gold);rect(x+i,y+half,2,2,brass);
    }
    rect(x-1,y-2,3,5,gold);
  }
}

export function keepMarks(ctx,room,snap,near,{box,line,ring}) {
  const frame=Math.floor(snap.tick/5);
  function rune([u,v],active,broken) {
    if(!near(u,v))return;
    const x=u*16,y=v*16,c=broken?mint:active?gold:"#90634c";
    ring(x,y,26,ink,4);ring(x,y,26,c,2);ring(x,y,20,c,1);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(x+23*Math.cos(a)-1,y+23*Math.sin(a)-1,4,4,c);
    }
    if(active)ring(x,y,29+frame%10,"#ffe199",1);
    for(const d of [-1,1]){
      line(x-10,y,x,y+d*12,c);line(x+10,y,x,y+d*12,c);
    }
    if(broken)line(x-14,y+13,x+13,y-14,mint,4);
  }
  const trial=room.plan.trial;
  if(trial) rune(trial.disc,!snap.mechanisms[trial.flag],snap.mechanisms[trial.flag]);
  if(room.blackthorn){
    const boss=snap.enemies.find(e=>e.blackthorn);
    room.blackthorn.discs.forEach((d,i)=>rune(d,boss?.seal===i,boss?.broken>i || snap.mechanisms.bk_fell));
    if(boss?.awake && boss.seal!==null) {
      const x=boss.x*16,y=boss.y*16;
      ring(x,y,17,gold);ring(x,y,20,brass,1);
    }
  }
  if(room.plan.keep==="ivy" && snap.mechanisms.bk_done && near(43,64)){
    for(let i=0;i<44;i++){
      const u=cellHash(i,1)%102-51,v=(cellHash(i,2)+frame)%120;
      box(43*16+u,68*16-v,2,3,i%3?gold:mint);
    }
  }
}

export function keepFixture(ctx,kind,x,y,on,tick,{box,line,ring,draw}) {
  const frame=Math.floor(tick/5);
  if(kind==="hearth") {
    const glow=ctx.createRadialGradient(x,y,3,x,y,62);
    glow.addColorStop(0,on?"#60ffd8aa":"#ff8e36aa");glow.addColorStop(1,"#ffb55200");
    ctx.fillStyle=glow;ctx.fillRect(x-62,y-62,124,124);
    box(x-23,y-30,46,39,ink);
    for(let j=0;j<4;j++)for(const d of [-1,1]){
      const u=x+(d<0?-22:14);
      box(u,y-27+j*9,8,8,"#525264");box(u,y-27+j*9,8,2,"#908775");
    }
    box(x-25,y-33,50,6,ink);box(x-24,y-32,48,2,gold);box(x-24,y-30,48,2,brass);
    for(let i=-11;i<13;i+=3) {
      const h=8+cellHash(i+13,frame%8)%13-Math.floor(Math.abs(i)/3);
      box(x+i,y+6-h,3,h,on?mint:"#f55d19");box(x+i,y+9-h,3,h-3,gold);
    }
    box(x-23,y+6,46,3,brass);
    for(let i=0;i<5;i++)box(x+cellHash(frame>>2,i)%22-11,y-14-(frame+i*7)%26,1,2,gold);
  } else if(kind==="pipe") {
    line(x,y+8,x,y-11,ink,9);line(x,y+8,x,y-11,brass,6);
    ring(x,y-11,8,ink,4);ring(x,y-11,8,gold);ring(x,y-11,5,brass,4);
    box(x-3,y-14,7,7,ink);
  } else if(kind==="first") {
    draw("barrel-large-intact",x,y+8);
    if(!on){
      const v=y-32+Math.round(2*Math.sin(frame/3));
      ring(x,v,13,brass);box(x-5,v-4,11,13,ink);box(x-4,v-3,9,11,"#28906d");
      box(x-2,v-9,5,8,mint);box(x-3,v-11,7,3,brass);box(x-4,v,9,4,gold);
      box(x-3,v-2,2,7,"#fff9c6");
    }
  } else if(kind==="coach") {
    box(x-2,y-8,4,17,brass);box(x-20,y-22,40,15,ink);box(x-19,y-21,38,13,"#246353");
    line(x-12,y-15,x+11,y-15,gold);line(x+11,y-15,x+5,y-19,gold);line(x+11,y-15,x+5,y-11,gold);
  } else return false;
  return true;
}
