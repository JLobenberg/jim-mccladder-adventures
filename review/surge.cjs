// Offline only. Keep the stone slab treatment from the 48 comparison.
const fs=require('fs')
module.exports=async p=>p.route('**/src/nativeCrossing.js',async route=>{
 let body=fs.readFileSync(__dirname+'/../src/nativeCrossing.js','utf8')
 body=body.replace('length:24','length:78')
 .replace(/const e=attacker\(i,t\);[^]*?return \{\.\.\.e,x,y,i\};/,`
      const lane=i%6, rank=Math.floor(i/6), phase=i*13.82;
      const skew=sin(phase)*4+cos(phase*3)*2;
      const march=Math.min(1,elapsed/8.4);
      const start=rank<2?marks[i+2][1]:220-rank*34;
      const front=381-30*rank+skew+10*Math.abs(lane-2.5)*(1-ease(rank/4));
      const approach=.86*ease(elapsed/5.45)+.14*march;
      const ground=mix(start,front,approach)+2*sin(phase+t*6)*(1-march);
      const flank=rank<7&&Math.abs(lane-2.5)>=(rank<5?1.5:2.5);
      const hit=(flank?12.72+(425-front)/350:12+(436-front)/1050)+.009*sin(phase);
      const original=attacker(i%24,t);
      const e=attacker(i%24,t-hit+original.hit);
      const u=e.flight, travel=1-(1-u)**1.35;
      const rest=109-8.4*rank+1.2*sin(phase);
      const y=round(mix(ground,rest,travel));
      // Fold the wings back into the arch before passing the jambs.
      const spread=ease((y-159)/161);
      const stagger=(rank%2-.5)*(6+15*spread);
      const file=256+(lane-2.5)*(23+28*spread)+stagger;
      const drift=(2+5*spread)*sin(phase+march*6)+spread*skew;
      const origin=rank<2?mix(marks[i+2][0],file+drift,k):file+drift;
      const x=round(mix(origin,193+24*lane+6*(rank%2)+2*cos(phase),travel));
      if(rank%3===1)e.angle*=-1;
      return {...e,x,y,i};`)
 .replace('c.rotate(angle);','c.rotate(angle);const depth=1-.31*ease(flight);c.scale(depth,depth);')
 body=body.replace("j%2?'#32293a':'#282333'","'#686173'").replace("box(c,u,151-h,1,h,'#171421');",`
      const left=side<0?u:u-width/10;
      for(let y=149;y>151-h+9;y-=18){
        box(c,left,y,width/10+1,2,'#393142');
        box(c,left,y-1,width/10+1,1,'#958b92');
        if(j%5===(y%4?2:0))box(c,u,y-16,1,15,'#484050');
      }
      if(!j||j===9)box(c,u,151-h,2,h,'#423b49');`).replace("'#c69b60'","'#b9afa5'")
 body=body.replace("c.drawImage(a.breaker,", "c.scale(1,.78);c.drawImage(a.breaker,")
 .replace("const {width,height}=out.canvas;",`
    // Split around the heroes, then sweep each wing toward the arch.
    if(t>12.24&&t<13.94)for(const side of [-1,1]){
      const advance=(t-12.72)*350;
      const curl=(s,j)=>{
        const d=advance-s, spread=ease((d+168)/168);
        const reach=d<0?161*spread:Math.max(23,161-d*.84);
        const spin=t*19+j*2-s*.077, radius=(14+j*3)*spread;
        return [256+side*(reach+radius*cos(spin)),425-Math.max(0,d)-20*sin(PI*spread)+radius*.65*sin(spin)];
      };
      c.save();
      c.globalAlpha=ease((t-12.24)/.14)*(1-ease((t-13.62)/.32));
      for(let j=0;j<5;j++){
        const trail=Array.from({length:33},(_,n)=>curl(n*3,j));
        path(c,'#61efdf47',7,trail);
        path(c,j%2?'#cbffffee':'#86edffbd',1.6,trail);
      }
      for(let n=0;n<42;n++){
        const [x,y]=curl((n*29+t*116)%113,n%8);
        box(c,x+8*cos(n),y+8*sin(n),n%3?2:4,2,n%3?'#fff5bd':'#b5cf6d');
      }
      const [x,y]=curl(0,0);
      c.translate(x,y);c.rotate(-PI/2-side*PI/4*(1-ease((advance-110)/65)));
      c.scale(.69,.56*ease((advance+168)/145));
      c.drawImage(a.breaker,Math.floor(t*12)%4*112,0,112,212,-99,-106,112,212);
      c.restore();
    }
    const {width,height}=out.canvas;`)
 await route.fulfill({body,contentType:'text/javascript'})
})
