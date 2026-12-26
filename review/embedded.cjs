// Single-frame material override. Reuse all projection, shape and registration code.
module.exports=p=>require('./embeddedCliff.cjs')({route:(url,handle)=>p.route(url,route=>handle({
 fulfill:r=>route.fulfill({...r,body:stone(r.body)})
}))})
function stone(s){
 const i=s.indexOf('function doors('),j=s.indexOf('export function framing',i)
 let d=s.slice(i,j).replace("glow(c,256,108,90-44*seal,'#85fff9');",'')
 const palette={'686173':104,'393142':62,'958b92':129,'484050':71,'423b49':61,'b9afa5':138,
 '100f17':50,'907359':105,'352938':56,'927875':115,'b19884':132,'edd2a7':157,'c3a683':139,'ffdfa4':162,
 'b6a8ae':143,'153e50':114,'ffdb89':144,'c1fff6':60}
 d=d.replace(/#([0-9a-f]{6})/g,(v,k)=>palette[k]?'#'+palette[k].toString(16).repeat(3):v)
 d=d.replace('function doors(c,t){','function drawStone(c,t){')
 return s.slice(0,i)+s.slice(i,j).replace("function doors(","function activeDoor(")+d+`
 function doors(c,t){
   const fade=ease((t-15.90)/1.98);
   if(fade<1)activeDoor(c,t);
   if(!fade)return;
   c.save();c.globalAlpha=fade;
   const layer=document.createElement('canvas');layer.width=W;layer.height=H;
   const g=layer.getContext('2d');
   drawStone(g,t);
   for(const x of [169,343]){
     box(g,x-6,115,12,5,'#444444');box(g,x-4,103,8,12,'#626262');box(g,x-2,100,4,13,'#838383');
   }
   const img=g.getImageData(0,0,W,H),a=img.data,orig=a.slice();
   for(let y=45;y<152;y++)for(let x=155;x<355;x++){
     const n=(y*W+x)*4;
     if(!a[n+3])continue;
     const grain=round(5*sin(x*17+y*38)+4*sin(y*.7+x*.4)+3*cos(x*3-y*7));
     const relief=Math.hypot(x-256,y-108)<31 ? .38*(orig[n-4*W-4]-orig[n+4*W+4]):0;
     a[n]=a[n+1]=a[n+2]=orig[n]+grain+relief;
   }
   g.putImageData(img,0,0);c.drawImage(layer,0,0);c.restore()
 }
 `+s.slice(j)
}
