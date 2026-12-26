// Offline composite. Use the same terrain pass for all foreground pixels.
module.exports=p=>require('./ranks.cjs')({route:(url,handle)=>p.route(url,route=>handle({
  fulfill:r=>route.fulfill({...r,body:cliff(r.body)})
}))})
function cliff(s){
 s=s.replace(/const n=Math.max\(4,round\(Math.hypot\(ex-x[^]*?glow\(c,ex,ey,16-age\*60,/, `
      let seed=(round(wall*30)*73856093 ^ x*19349663 ^ y*83492791)>>>0;
      const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      // Split each stroke at irregular offsets normal to its own axis.
      function arc(a,b,depth){
        const pts=[a];
        function split(p,q,k){
          if(!k){pts.push(q);return}
          const u=.37+rand()*.26,dx=q[0]-p[0],dy=q[1]-p[1];
          const off=(rand()-.5)*Math.min(.66,41/Math.max(1,Math.hypot(dx,dy)));
          const m=[p[0]+u*dx-off*dy,p[1]+u*dy+off*dx];
          split(p,m,k-1);split(m,q,k-1);
        }
        split(a,b,depth);return pts;
      }
      const pts=arc([x,y],[ex,ey],Math.hypot(ex-x,ey-y)>145?5:3);
      for(let j=0;j<(strong?4:2);j++){
        const a=pts[Math.floor((.1+rand()*.63)*pts.length)];
        const dx=(j%2?1:-1)*(9+rand()*(strong?30:15));
        const fork=arc(a,[a[0]+dx,a[1]+Math.abs(dx)*.8],3);
        path(c,'#9964efac',strong?4:2,fork);path(c,'#ebe3ff',strong?1.8:.85,fork);
        path(c,'#cab6ff',strong?1.5:.75,arc(fork[4],[a[0]+dx*.3,a[1]+Math.abs(dx)],2));
      }
      path(c,strong?'#7146ffa6':'#7537e3cc',strong?10:4,pts);
      if(strong){
        path(c,'#bc95ff',5,pts);glow(c,ex,ey,30,'#d2fdff');
        c.beginPath();c.arc(ex,ey,6+age*90,0,2*PI);c.strokeStyle='#c3ffed';c.lineWidth=2;c.stroke();
      }
      path(c,'#fffaff',strong?3:1.6,pts);
      glow(c,ex,ey,16-age*60,`)
 const land=s.slice(s.indexOf('function landscape('),s.indexOf('function path('));
 const ordinary=land.slice(0,land.indexOf('  for(let i=0;i<42')) .replace('function landscape','function mountain')+`
  let seed=137;
  const random=n=>Math.floor((seed=seed*16807%2147483647)*n/2147483647);
  box(c,0,0,W,160,'#302c36');
  // Faceted ledges, cracks and scattered moss above the cut stone.
  for(let row=-2;row<=6;row++){
    for(let x=-36;x<W;){
      const w=19+random(34),h=20+random(15),y=row*21+random(12)-6;
      const tint=random(3), moss=random(5)<2;
      for(let j=0;j<w;j++){
        const d=Math.min(j,w-1-j),cap=Math.max(0,7-d)+Math.floor(j/w*4)+Math.floor(sin(j*.32));
        const top=y+cap, depth=h-cap+random(3);
        const side=j>w*.68+sin(j)*2;
        box(c,x+j,top,1,depth,'#332e36');
        if(!d)continue;
        box(c,x+j,top,1,depth-3,side?'#484048':['#716265','#63585b','#84736a'][tint]);
        box(c,x+j,top,1,4+random(4),moss?'#586338':'#998679');
        box(c,x+j,top,1,1+random(2),moss?'#92a34d':'#c1a78c');
        if(random(4)===0)box(c,x+j,top+8,1,random(10),'#2b233456');
        if(moss&&random(3)===0)box(c,x+j,top+3,2,random(13),'#45512f');
      }
      x+=w-2;
    }
  }
  for(let i=0;i<54;i++){
    const x=random(512),y=random(125);
    if(x<147||x>365)c.drawImage(a.fern,x,y);
  }
  glow(c,256,106,109,'#201622ef');
`+land.slice(land.indexOf('  for(let y=144;')).replace('for(let j=0;j<6;j++){','for(let j=0;j<0;j++){').replace('let y=144;y<H','let y=160;y<H')
   .replace("glow(c,x,109,29,'#ff9900ec');","")
   .replace("'#3d2524'","'#393142'").replace("'#ff862a'","'#484050'").replace("'#fff494'","'#837888'");
 return s.replace('doors(c,wall<',`
    if(wall>18.14){
      a.mountain??=mountain(a);
      const q=wall-18.14;
      c.save();
      for(let x=0;x<W;x++){
        const age=q-Math.abs(x-256)/4100+.006*sin(x*.11);
        c.globalAlpha=ease(age/.28);
        const base=(x>=69&&x<155||x>=358&&x<443);
        const h=base?156+round(2+sin(x*.13)*1.3+cos(x*.37)*.7):144;
        c.drawImage(a.mountain,x,0,1,h,x,0,1,h);
        if(base){box(c,x,h-3,1,3,'#201c28a0');box(c,x,h,1,2,'#201c2850');}
        if(age>0&&age<.28){
          c.globalAlpha=.18*sin(PI*age/.28);
          box(c,x,0,1,100,'#abfff0');
          if(x%5===0)box(c,x,50+43*sin(x*.73)-age*37,2,2,'#ffffff');
        }
      }
      c.restore();
    }
    doors(c,wall<`).replace('for(let i=0;i<2;i++){\n      let [x,y]=pos',`
    if(wall>18.14&&wall<18.52){
      const intensity=sin(PI*(wall-18.14)/.38);
      c.save();c.globalAlpha=intensity*intensity;
      glow(c,256,108,108,'#97ffefde');
      glow(c,256,108,44,'#ffffff');
      c.restore();
    }
    for(let i=0;i<2;i++){
      let [x,y]=pos`)+'\n'+ordinary;
}
