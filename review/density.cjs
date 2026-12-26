// Render-only substitution. Serve the branch root on 50639 and run with Playwright.
const fs=require('fs')
module.exports=async p=>p.route('**/src/nativeCrossing.js',async route=>{
 let body=fs.readFileSync(__dirname+'/../src/nativeCrossing.js','utf8')
 body=body.replace('length:24','length:48').replace('const e=attacker(i,t);',`
      const lane=i%6,rank=Math.floor(i/6);
      const e=attacker(i%24,t-.021*rank);
      const u=e.flight, v=1-(1-u)**1.35;
      const jitter=sin(i*36.13);
      const lateral=101+20*lane+4*(rank%2)+1.7*jitter;
      const advance=214+23*rank+Math.abs(lane-2.5)*4+2*jitter;
      const settle=11+12.8*(7-rank)+1.4*jitter;
      e.x=mix(advance,315+(151-settle)/.78,v);
      e.y=mix(lateral,88+25*lane+5*(rank%2)+2*jitter,v);
      if(rank>=4)e.angle*=-1;
      `).replace('152-(i+2-marks.length)*17','148-Math.floor((i+2-marks.length)/6)*23')
      .replace('c.rotate(angle);','c.rotate(angle);const depth=1-.22*ease(flight);c.scale(depth,depth);')
 body=body.replace("j%2?'#32293a':'#282333'","'#686173'").replace("box(c,u,151-h,1,h,'#171421');",`
      const left=side<0?u:u-width/10;
      for(let y=149;y>151-h+9;y-=18){
        box(c,left,y,width/10+1,2,'#393142');
        box(c,left,y-1,width/10+1,1,'#958b92');
        if(j%5===(y%4?2:0))box(c,u,y-16,1,15,'#484050');
      }
      if(!j||j===9)box(c,u,151-h,2,h,'#423b49');`).replace("'#c69b60'","'#b9afa5'")
 await route.fulfill({body,contentType:'text/javascript'})
})
