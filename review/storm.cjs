// Intercept only the offline preview. Keep surge formation, flight and gate intact.
module.exports=p=>require('./surge.cjs')({route:(url,handle)=>p.route(url,route=>handle({
  fulfill:result=>route.fulfill({...result,body:storm(result.body)})
}))})
function storm(source){
 return source.replace("const t=elapsed+offset,k=ease(elapsed/1.53);",`
    const clock=elapsed;
    // Add 1.2 s of pressure and 0.6 s of anticipation. Full-speed release.
    elapsed=clock-1.2*sat(clock/4.2)-.6*sat((clock-7.6)/2.6);
    const t=elapsed+offset,k=ease(elapsed/1.53);
    const bolts=[], recoil=[0,0], heroes=[];
    const brace=ease((clock-7.7)/1.6)*(1-ease((clock-9.93)/.27));
    const thrust=ease((clock-9.91)/.28)*(1-ease((clock-10.22)/.38));`)
 .replace("    doors(c,t);",`
    doors(c,t);
    // Lead ranks fire first, with different files taking each successive volley.
    for(const [pass,start] of [0.32,1.68,3.04,4.47,6.04,7.57,6.37,7.09,7.81,8.53,9.15].entries()){
      for(let rank=0;rank<13;rank++){
        const lane=(rank*5+pass*5)%6, e=wave[rank*6+lane];
        if(pass>=6&&rank<4)continue;
        const age=clock-start-(pass<6?rank*.102:(rank-4)*.082)-.018*sin(e.i*7);
        if(age<-.22||age>.14||e.y<13)continue;
        const x=e.x+(lane<3?7:-7),y=Math.max(4,e.y-18);
        glow(c,x,y,5+9*ease((age+.22)/.22),'#deabffef');
        box(c,x-1,y-1,3,3,'#fff3ff');
        if(age<0)continue;
        const target=(rank+pass)%2;
        if(clock<4.15)recoil[target]=Math.max(recoil[target],sin(PI*age/.14));
        bolts.push({x,y,age,target,lane});
      }
    }`)
 .replace("const [x,y]=pos(i,222","let [x,y]=pos(i,222")
 .replace("c.drawImage(i?a.melvin:a.jim,k<1?",`
      const retreat=ease((clock-.34)/3.23);
      y+=round(-16*(1-retreat)+4*recoil[i]);
      x+=round((i?1:-1)*(6*(1-retreat)+recoil[i]*3));
      heroes.push([x,y-19]);
      c.save();c.translate(x,y);c.rotate((i?1:-1)*(.23*recoil[i]+.12*retreat*(1-ease((clock-4)/.65))));
      c.translate(-x,-y);
      c.drawImage(i?a.melvin:a.jim,clock<3.46?`)
 .replace("if(t>16&&t<18)","c.restore();if(t>16&&t<18)")
 .replace("sat((t-4)/2.6)","sat((clock-3.48)/.72)")
 .replace("c.rotate(t>13.4","c.translate(0,5*brace-6*thrust);c.rotate(-.31*brace+.21*thrust);c.rotate(t>13.4")
 .replace("10+round(3*sin(7*t))","10+round(3*sin(7*t)+11*brace+5*thrust)")
 .replaceAll("reach,-20","reach,-20+9*brace-16*thrust")
 .replace(/for\(const \[i,start\] of \[5\.2[^]*?if\(t>10&&t<12\.3\)/,`
    for(const {x,y,target,lane,age} of bolts){
      let [ex,ey]=heroes[target];
      if(clock>=4.15){
        const radius=ease((t-6.34)/.6);
        const a=(lane-2.5)*.32+.09*sin(x);
        ex=256+75*radius*sin(a);ey=430-65*radius*cos(a);
      }
      const n=Math.max(4,round(Math.hypot(ex-x,ey-y)/10));
      const pts=Array.from({length:n+1},(_,j)=>[mix(x,ex,j/n)+(j&&j<n?6*sin(j*21.4+Math.floor(clock*24)+x):0),mix(y,ey,j/n)]);
      path(c,'#7537e3cc',4,pts);path(c,'#f9eaff',1.6,pts);
      glow(c,ex,ey,16-age*60,'#fffaff');
    }
    if(t>10&&t<12.3)`)
}
