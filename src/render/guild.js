import { traceWind } from "../sim/guild.js";

export function guildPose(e,row,walk,tick) {
  const conducting=e.awake && !e.exposed;
  const col=e.exhaling ? 7 : e.attack?.phase==="windup" ? 5 : e.attack?.phase==="active" ? 6 :
    conducting ? [5,5,6,7][Math.floor(tick/12)%4] : e.exposed ? 7 : walk;
  return {row,col};
}

const ink="#211721", brass="#d28435", gold="#ffdb7b", jade="#65ffcc", pink="#ff93c7", red="#ff6844";
const vectors={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};

export function paintGuild(ctx,room,snap,draw,near,portrait,box,line) {
  const flags=snap.mechanisms, frame=Math.floor(snap.tick/4);
  // Tall gilt organ ranks and woven runners mark the three main entrances.
  for(const [cx,cy,n] of [[56,14,17],[51,44,7],[61,44,7],[62,81,7],[34,15,5],[83,13,7]]) {
    if(!near(cx,cy)) continue;
    const x=cx*16,y=cy*16;
    for(let j=0;j<n;j++) {
      const i=j-(n-1)/2,X=x+10*i,h=19+(n-2*Math.abs(i))*2;
      box(X-5,y-h,10,h,ink);box(X-4,y-h+2,8,h-4,"#925033");
      box(X-3,y-h+2,5,h-4,brass);box(X-2,y-h+2,2,h-4,gold);
      box(X-4,y-h+2,8,2,gold);box(X-3,y-h+5,6,4,ink);
      box(X-4,y-6,8,2,gold);
    }
    box(x-n*5-2,y,n*10+4,6,ink);box(x-n*5-1,y+1,n*10+2,2,brass);
  }
  for(const [x,y,h,color] of [[56,13,13,"#742851"],[56,31,7,"#722f48"],[56.5,62,13,"#24605c"],
    [10,27,12,"#92312a"],[102,28,5,"#17535a"],[56,2,6,"#762744"]]) {
    if(!near(x,y)) continue;
    box(x*16-29,y*16,58,h*16,ink);box(x*16-27,y*16,54,h*16,color);
    for(const d of [-1,1]) {
      box(x*16+d*23,y*16,1,h*16,"#d79550");
      for(let i=0;i<h*2;i++) box(x*16+d*20-1,y*16+i*8,2,3,"#c98c57");
    }
    for(let j=0;j<h;j++) for(const d of [-1,1]) {
      line(x*16,y*16+j*16,x*16+d*8,y*16+j*16+8,"#491f3480",2);
      line(x*16+d*8,y*16+j*16+8,x*16,y*16+j*16+16,"#491f3480",2);
    }
  }
  const [u,v]=room.guild.portrait;
  if(near(u,v) && portrait.naturalWidth) {
    const x=u*16-48,y=v*16-41;
    box(x-5,y-5,106,76,ink); box(x-4,y-4,104,72,brass); box(x-3,y-3,102,70,gold);
    box(x-2,y-2,100,68,ink);
    ctx.save();ctx.imageSmoothingEnabled=true;
    ctx.drawImage(portrait,x,y,96,64);
    ctx.restore();
  }
  for(const ch of room.guild.channels)
    for(let x=ch.x;x<ch.x+ch.w;x++) for(let y=ch.y;y<ch.y+ch.h;y++) if(near(x,y)) {
      draw("reservoir-floor-deep",x*16,y*16);
      box(x*16+2,y*16+(frame+x*3)%14,5,1,"#8cdce5");
      box(x*16+9,y*16+(frame+y*5)%12,3,1,"#5a9caf");
    }
  paintNetworks(room.guild.networks,room.plan.fixtures,snap,near,box,line);
  const ma=snap.enemies.find(e=>e.guildRole==="ma");
  if(ma?.hp>0 && !ma.exposed && near(ma.x,ma.y)) {
    for(let i=0;i<28;i++){
      const a=(i+frame*.2)*Math.PI/14;
      box(ma.x*16+21*Math.cos(a),ma.y*16+13*Math.sin(a),3,3,i%2?pink:gold);
    }
  }
}

export function paintNetworks(networks,fixtures,snap,near,box,line) {
  const flags=snap.mechanisms, frame=Math.floor(snap.tick/4);
  // Backplates and rivets are deliberately pixel aligned like the cellar atlas.
  function plate(x,y,color) {
    box(x-11,y-8,22,18,ink); box(x-8,y-11,16,23,ink);
    box(x-10,y-7,20,14,color); box(x-7,y-10,14,20,color);
    box(x-8,y-6,16,12,ink); box(x-6,y-8,12,16,ink);
    for(const i of [-7,6]) for(const j of [-7,6]) box(x+i,y+j,2,2,gold);
  }
  function bell(x,y,color) {
    box(x-2,y-7,4,2,color);box(x-4,y-5,8,8,color);box(x-6,y+2,12,2,color);
    box(x-1,y+5,3,2,color);box(x-3,y-4,2,5,"#fffbdf");
  }
  for(const o of fixtures) if(o.kind==="handbell" && near(o.x,o.y)) {
    const x=o.x*16,y=o.y*16;
    plate(x,y,"#95b6df");
    for(let i=0;i<=4;i++) for(const d of [0,5]) box(x-6+d+i,y-i,1,i*2+1,"#c7ecff");
  }
  for(const net of networks) {
    if(!net.parts.some(p=>near(p.x,p.y))) continue;
    const {ports,live,runs,leak}=traceWind(net,flags);
    const gate=snap.gates.find(g=>g.id===net.flag);
    const flow=leak?red:jade;
    for(const p of net.parts) if(p.shape==="B" || p.shape==="*") {
      const g=p.shape==="*"?snap.gates.find(g=>g.id==="gf_gallery"):gate;
      if(!g) continue;
      const x=p.x*16,y=p.y*16,X=g.x*16,Y=g.y*16;
      const bend=g.h>g.w?[X+(x>X?14:-14),y]:[x,Y+(y>Y?14:-14)];
      const end=g.h>g.w?[bend[0],Y]:[X,bend[1]];
      for(const [color,w] of [[ink,4],[live.has(p.key)?flow:"#9d7855",2]]) {
        line(x,y,...bend,color,w);line(...bend,...end,color,w);line(...end,X,Y,color,w);
      }
    }
    net.pipes.forEach(([a,b],i)=>{
      const [x,y,X,Y]=[a.x,a.y,b.x,b.y].map(x=>x*16);
      const dx=Math.sign(X-x),dy=Math.sign(Y-y),length=Math.abs(X-x)+Math.abs(Y-y);
      for(const [color,w] of [[ink,9],["#a16637",7],[runs[i]?"#16685e":"#463039",5]]) line(x,y,X,Y,color,w);
      for(let j=16;j<length-8;j+=16) {
        const cx=x+dx*j,cy=y+dy*j;
        box(cx-2-Math.abs(dy)*3,cy-2-Math.abs(dx)*3,4+Math.abs(dy)*6,4+Math.abs(dx)*6,brass);
      }
      if(runs[i]) for(let j=frame%13;j<length;j+=13) {
        const d=runs[i]>0?j:length-j;
        box(x+dx*d-1,y+dy*d-1,3,3,flow);
      }
    });
    for(const p of net.parts) {
      const x=p.x*16,y=p.y*16,on=live.has(p.key);
      const color=on?flow:gold;
      plate(x,y,p.shape==="D"?red:p.shape==="S"?on?jade:"#71717d":p.shape==="*"?pink:brass);
      if(p.shape==="S") {
        for(let j=0;j<4;j++){
          const a=(on?frame:0)*.3+j*Math.PI/2;
          line(x,y,x+5*Math.cos(a),y+5*Math.sin(a),on?jade:"#817178",3);
        }
        box(x-1,y-1,3,3,gold);
      } else if(p.shape==="D") {
        for(const d of [-1,1]) line(x-4,y+d*4,x+4,y-d*4,red,3);
      } else if(p.shape.length===1) bell(x,y,on?flow:p.shape==="*"?pink:gold);
      else {
        for(const d of ports[p.key]) {
          const [dx,dy]=vectors[d];
          line(x,y,x+dx*10,y+dy*10,ink,8);line(x,y,x+dx*11,y+dy*11,color,4);
        }
        if(p.drives) {
          for(let j=0;j<3;j++) {
            const y0=y-25-j*9;
            for(const side of [-1,1]) {
              line(x+side*5,y0,x,y0-4,ink,5);
              line(x+side*5,y0,x,y0-4,pink,2);
            }
          }
        }
        if(p.gear) {
          box(x-6,y-17,12,7,ink);
          for(let j=0;j<p.gear;j++) box(x+(p.gear===1?-2:-5+j*6),y-16,4,4,pink);
        }
      }
    }
  }
}
