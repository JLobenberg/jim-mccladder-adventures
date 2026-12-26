// Keep the same robe outline, stance and registration. Tint only existing cloth.
module.exports=p=>require('./pressure.cjs')({route:(url,handle)=>p.route(url,route=>handle({
  fulfill:r=>route.fulfill({...r,body:ranks(r.body)})
}))})
function ranks(s){
 return s.replace('const wall=elapsed;',`
    if(!a.files){
      a.files=[0,.36,.65].map(strength=>{
        if(!strength)return a.hood;
        const robe=document.createElement('canvas');robe.width=80;robe.height=40;
        const ctx=robe.getContext('2d');ctx.drawImage(a.hood,0,0);
        const data=ctx.getImageData(0,0,80,40),d=data.data;
        for(let i=0;i<d.length;i+=4){
          const y=Math.floor(i/320),x=i/4%40;
          if(!d[i+3]||d[i+1]<=d[i]||d[i+1]<30)continue;
          const trim=y<9||y>=34||y>=17&&y<=20||Math.abs(x-22)<2;
          const tint=strength*(trim?1:.32);
          d[i]+=tint*46;d[i+1]-=tint*30;d[i+2]+=tint*103;
        }
        ctx.putImageData(data,0,0);return robe;
      });
    }
    const champion=i=>[44,51,61,70].includes(i);
    const wall=elapsed;`)
 .replace('c.drawImage(a.hood,i<6','c.drawImage(a.files[champion(i)?2:i>=36?1:0],i<6')
 .replace('bolts.push({x,y,age,target,lane});','bolts.push({x,y,age,target,lane,strong:champion(e.i)});')
 .replace('{x,y,target,lane,age} of bolts','{x,y,target,lane,age,strong} of bolts')
 .replace("path(c,'#7537e3cc',4,pts);",`
      if(strong){
        path(c,'#6635fd88',12,pts);path(c,'#bc95ff',6,pts);
        for(const f of [.26,.54,.76]){
          const [bx,by]=pts[Math.floor(n*f)],dx=f===.54?-1:1;
          const fork=[[bx,by],[bx+11*dx,by+5],[bx+8*dx,by+12],[bx+21*dx,by+20]];
          path(c,'#af7effcc',4,fork);path(c,'#fffaff',1.5,fork);
        }
        glow(c,ex,ey,30,'#d2fdff');
        c.beginPath();c.arc(ex,ey,6+age*90,0,2*PI);c.strokeStyle='#c3ffed';c.lineWidth=2;c.stroke();
        path(c,'#ffffff',3,pts);
      }else path(c,'#7537e3cc',4,pts);`)
}
