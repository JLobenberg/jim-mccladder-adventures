// Isolated Plot Devices storyboard. Coordinates are ground contacts on the
// stress test's 428×240 view with sqrt(1.4) more width and height.
const W=506,H=284, gate=315, release=12;
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x){x=clamp(x);return x*x*(3-2*x);}
const mix=(a,b,k)=>a+(b-a)*k;
const {sin,cos,PI,round}=Math;
const sources={
  dome:'plot/power/wind-dome',brace:'plot/power/brace',breaker:'plot/power/breaker',
  mug:'sprites/combat/beer-tankard-game',beer:'sprites/combat/beer-spill-projectile-1x',
  jim:'sprites/jack',melvin:'sprites/melvin',pants:'sprites/mr-farty-pants',
  hood:'sprites/opening-stranger',gust:'sprites/smash/wind-gust',burst:'sprites/smash/wind-break',
  tiles:'tiles/terrain',oak:'props/tree-oak-a',stone:'props/wall-stone-a',
  rock:'props/rock-moss-large-a',fern:'props/fern-a'
};
export function attacker(i,t){
  const row=i%6,col=Math.floor(i/6),front=col===0&&row>=1&&row<=4;
  const y=101+row*20+col%2*4;
  const x=214+col*30+Math.abs(row-2.5)*4;
  const enter=front?0:2+col*.52+row*.11;
  const approach=clamp((t-enter)/(front?5.1:4.7));
  const hit=release+(x-155+Math.abs(row-2.5)*5)/235;
  const flight=clamp((t-hit)/(2.3-col*.13));
  const travel=1-(1-flight)**1.35;
  const landing=350+col*37+row%2*8;
  const push=35*ease((t-6.42-col*.06)/.65)*(1-ease((t-10.42)/1.45));
  return {
    x:mix(mix(front?343+row%2*16:531,x,approach)+push,landing,travel)-10*ease((t-18-col*.25)/1.5),
    y:y+(row-2.5)*3*travel, lift:4*flight*(1-flight)*(23-3*col),
    step:approach>0&&approach<1,flight,hit,front
  };
}
function buffer(){
  const el=document.createElement('canvas');el.width=W;el.height=H;
  const ctx=el.getContext('2d');ctx.imageSmoothingEnabled=false;return ctx;
}
function field(a){
  const c=buffer();
  for(let y=0;y<H;y+=16)for(let x=0;x<W;x+=16){
    const n=(x*31+y*23+x*y/16)/16;
    const bridge=x>=288&&x<336;
    const lane=Math.abs(y-144)<55+10*sin(x/36)+n%13;
    const tile=bridge?6+n%2:lane?4+n%2:n%4;
    c.drawImage(a.tiles,tile*16,0,16,16,x,y,16,16);
    if(bridge&&(y<64||y>=224)){
      c.fillStyle='#22475a';c.fillRect(x,y,16,16);
    }
  }
  for(let j=0;j<2;j++){
    const edge=j?224:62;
    for(let x=0;x<W;x+=13){
      if(x>280&&x<345)continue;
      c.drawImage(a.fern,x,edge+round(9*sin(x)));
      if(x%3===0)c.drawImage(a.rock,x-9,edge-12);
    }
    for(let x=0;x<W;x+=34)if(x<263||x>325)c.drawImage(a.oak,x-14,(j?223:0)+round(9*cos(x)));
    for(const x of [265,335])c.drawImage(a.rock,x,edge-8);
    for(let x=288;x<336;x+=16)c.drawImage(a.stone,x,edge-16);
  }
  const shade=c.createRadialGradient(242,143,72,242,143,284);
  shade.addColorStop(0,'#17213c31');shade.addColorStop(1,'#081126ce');
  c.fillStyle=shade;c.fillRect(0,0,W,H);
  return c.canvas;
}
// Time dilation affects the cast, the wave and all 24 bodies together.
// Compress the air at his hands, linger on contact, then release at full speed.
export function storyTime(seconds){
  if(seconds<11.85)return seconds;
  const u=seconds-11.85;
  if(u<.95)return 11.85+.38*u;
  if(u<1.15)return 12.211+.09*(u-.95);
  return 12.229+u-1.15;
}

// Each hinged slab has a moving ground footprint. Project the weathered
// masonry toward the light, exposing its east and south faces as it turns.
function masonry(c,side,angle){
  const hinge=152+side*80;
  function point(u,v,z){
    return [round(gate-u*cos(angle)+v*sin(angle)-z*.38),
      round(hinge-side*(u*sin(angle)+v*cos(angle))-z*.72)];
  }
  function face(col,...points){
    c.fillStyle=col;c.beginPath();
    for(const p of points)c.lineTo(...point(...p));
    c.closePath();c.fill();
  }
  const top=(col,u,v,w,h,z)=>face(col,[u,v,z],[u+w,v,z],[u+w,v+h,z],[u,v+h,z]);
  c.save();c.translate(7,6);top('#0c102599',-9,-10,92,20,0);c.restore();
  const near=-side*8;
  function course(start,len,z,h){
    const a=start,b=start+len;
    face('#232036',[a,8,z],[b,8,z],[b,8,z+h],[a,8,z+h]);
    face('#393349',[a,near,z],[b,near,z],[b,near,z+h],[a,near,z+h]);
    const end=side===1?a:b;
    face('#2d2c43',[end,-8,z],[end,8,z],[end,8,z+h],[end,-8,z+h]);
    top('#393749',a,-8,len,16,z+h);
    top('#818396',a+1,-7,len-2,14,z+h);
    top('#c6bca1',a+1,-7,len-2,2,z+h);
    top('#575775',a+1,4,len-2,3,z+h);
    top('#676a7e',a+3,-3,3,2,z+h);
    top('#a0a297',b-6,-1,3,1,z+h);
  }
  for(let j=0;j<3;j++){
    course(0,80,j*8,8);
    const z=j*8;
    for(let u=0;u<80;u+=16){
      face('#59546a',[u,near,z+1],[u+15,near,z+1],[u+15,near,z+7],[u,near,z+7]);
      face('#47465c',[u,8,z+1],[u+15,8,z+1],[u+15,8,z+7],[u,8,z+7]);
    }
  }
  for(let u=0;u<80;u+=16){
    course(u,16,24,3);
    if(u%32===0){
      top('#423843',u+5,-7,6,14,27);
      top('#c09a55',u+6,-7,3,14,27);
      top('#ffe4a0',u+6,-1,3,3,27);
    }
  }
  // Fixed pivot tower with a raised bronze pintle.
  c.fillStyle='#272335';c.fillRect(gate-14,hinge-27,24,37);
  for(let j=0;j<4;j++){
    c.fillStyle='#565269';c.fillRect(gate-13,hinge-22+j*8,16,7);
    c.fillStyle='#393849';c.fillRect(gate+3,hinge-22+j*8,6,7);
  }
  for(const [r,col] of [[13,'#242134'],[11,'#b7af94'],[9,'#747685'],[6,'#493b36'],[4,'#e2b75e'],[2,'#644747']]){
    c.fillStyle=col;c.fillRect(gate-3-r,hinge-22-r,2*r,2*r);
  }
}

// Keep the original outlines and palette. Bake a light-facing edge and
// contact shading once per sheet, in this preview's private buffers only.
function relight(image,width,height,direction){
  const canvas=document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),d=pixels.data;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    const i=(y*canvas.width+x)*4;
    if(!d[i+3])continue;
    const open=(dx,dy)=>x%width+dx<0||x%width+dx>=width||y%height+dy<0||y%height+dy>=height||
      !d[i+4*(dx+dy*canvas.width)+3];
    const rim=open(direction,-1), shade=open(-1*direction,1);
    const light=rim ? .49 : open(direction*2,-2) ? .16 : 0;
    for(let channel=0;channel<3;channel++){
      const value=d[i+channel]*(shade ? .74 : 1);
      d[i+channel]=mix(value,[167,241,229][channel],light);
    }
  }
  ctx.putImageData(pixels,0,0);
  return canvas;
}
function paint(c,a,t){
  const beat=(start,d)=>ease((t-start)/d);
  function dot(x,y,r,color){c.fillStyle=color;c.fillRect(round(x),round(y),r,r);}
  function arc(x,y,rx,ry,angle,len,color,size=2){
    for(let q=angle;q<angle+len;q+=.013)dot(x+rx*cos(q),y+ry*sin(q),size,color);
  }
  function burst(x,y,start){
    const k=Math.floor((t-start)*9);
    if(k>=0&&k<5)c.drawImage(a.burst,k*36,0,36,36,round(x)-18,round(y)-18,36,36);
  }
  c.drawImage(a.land,0,0);
  for(let i=0;i<24;i++)dot(290+i*17%42,(i*37+t*18)%60+(i%2?224:0),2,'#74abba');
  const charge=beat(8,3.9)*(1-beat(12,.6));
  const seal=beat(17,.65);
  c.fillStyle='rgba(9,12,38,'+(charge*.45+seal*.18)+')';c.fillRect(0,0,W,H);
  const people=[],spells=[];
  // A ground pool beneath the party stays still while the shell rotates.
  const disperse=beat(12,.26);
  const shield=beat(6.34,.66)*(1+.19*disperse);
  if(shield && disperse<1){
    c.save();c.globalAlpha=1-disperse;c.fillStyle='#54eee62e';c.beginPath();c.ellipse(133,159,66*shield,44*shield,0,0,7);c.fill();
    arc(133,159,66*shield,44*shield,t,6.29,'#79eee48a',1);c.restore();
  }
  // Jim flings lager while Melvin knocks his hand loose at the second rank.
  // The first lightning volley lands. The remaining bolts ground on the ward.
  function lightning(x,y,to,end,seed){
    const pts=Array.from({length:14},(_,j)=>[mix(x,to,j/13),mix(y,end,j/13)+
      (j&&j<13?sin(j*17+seed+Math.floor(t*12))*6:0)]);
    for(const [width,color] of [[5,'#5835a9'],[3,'#cb88ff'],[1,'#fffaff']]){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();
      for(const [a,b] of pts)c.lineTo(round(a),round(b));
      c.stroke();
    }
  }
  function person(img,x,y,face,walk,lean=0){
    const frame=walk?1+Math.floor(t*9)%4:0;
    people.push({x,y,draw(){
      c.translate(round(x),round(y));c.rotate(lean);
      c.drawImage(img,frame*24,face*32,24,32,-12,-31,24,32);
    }});
  }
  const retreat=beat(1,4.5), help=beat(18.4,1.6);
  for(let j=0;j<2;j++){
    const attack=t-.35-j*.68,phase=attack%2.15;
    const firing=attack>=0&&attack<4.8&&phase<.86;
    const recoil=Math.max(0,1-Math.abs(t-5.35-j*.39)*3);
    const x=(j?177-68*retreat:160-50*retreat)+(j?20:25)*help-9*recoil;
    const y=j?177-9*help:137+9*help;
    person(j?a.melvin:a.jim,x,y,3,(retreat>0&&retreat<1)||(help>0&&help<1),
      (firing?.24*sin(PI*phase/.86):0)-.38*recoil);
    if(firing)spells.push(()=>{
      const target=attacker(j?4:2,t),k=clamp((phase-.17)/.51);
      const px=round(mix(x+10,target.x,k)),py=round(mix(y-14,target.y-11,k)-16*sin(PI*k));
      if(!j)c.drawImage(a.mug,round(x)+5,round(y)-21,13,13);
      if(j){
        dot(px-4,py-3,8,'#28212a');dot(px-3,py-2,6,'#97ad80');
        for(let n=0;n<3;n++)dot(px+3,py+n*2-2,2,'#c1cb94');
      }else if(k>0)c.drawImage(a.beer,Math.floor(k*3)*16,0,16,16,px-8,py-8,16,16);
      if(k===1)burst(px,py,t-phase+.68);
    });
  }
  const run=clamp((t-4)/2.9),spent=beat(17.4,1.1);
  const recoil=beat(12.21,.13)*(1-beat(12.34,.52));
  const fx=round(mix(-20,158,run)-8*charge-13*spent-8*recoil);
  if(t>6.9&&t<17.42){
    const cel=t<7.65||t>=12&&t<13.25||t>=15&&t<17.1?2:t>10&&t<12?1:0;
    people.push({x:fx,y:157,draw(){
      c.drawImage(a.brace,cel*40,0,40,40,fx-16,120,40,40);
      const palm=fx+[5,0,18][cel];
      const radius=4+charge*9;
      const light=c.createRadialGradient(palm,142,0,palm,142,radius);
      light.addColorStop(0,'#ffffff');light.addColorStop(.35,'#9bffeacf');light.addColorStop(1,'#6dfbed00');
      c.fillStyle=light;c.fillRect(palm-radius,142-radius,2*radius,2*radius);
    }});
  }else person(a.pants,fx,157,3,run>0&&run<1,-.23*charge+.32*beat(12,.2)*(1-beat(12.3,.6))+.24*beat(15,1)+(.98+.04*sin(5*t))*spent);
  for(let i=0;i<24;i++){
    const {x,y,lift,step,flight,front,hit}=attacker(i,t);
    if(x>525)continue;
    const volley=i===2?5.2:i===4?5.59:-2;
    const strike=t<6.4?volley:7+i*.25+(t>8.9?2.03:0);
    const cast=front&&t>=strike-.32&&t<strike+.32;
    people.push({x,y,draw(){
      c.translate(round(x),round(y-lift-(step?Math.abs(2*sin(t*10+i)):0)));
      c.rotate(.61*sin(PI*flight));
      c.drawImage(a.hood,cast?40:0,0,40,40,-16,-32,32,32);
    }});
    burst(x,y-9,hit+2.3-Math.floor(i/6)*.13);
    if(front&&t>=strike&&t<strike+.32)spells.push(()=>{
      const blocked=t>6.4,dy=(i-2.5)*18;
      const to=blocked?133+71*Math.sqrt(1-(dy/62)**2):110;
      const end=blocked?143+dy:i===2?123:163;
      lightning(x-12,y-14,to,end,i);
      burst(to,end,strike);
      if(blocked){
        const radius=5+75*(t-strike);
        arc(to,end,radius*.44,radius,0,6.29,'#fffed7',1);
        arc(to,end,radius*.3,radius*.7,0,6.29,'#92ffff',1);
      }
    });
  }
  gateLeaf(-1);
  people.sort((a,b)=>a.y-b.y);
  for(const p of people){
    c.fillStyle='#110d2370';c.beginPath();c.ellipse(round(p.x),round(p.y),10,3,0,0,7);c.fill();
    c.save();p.draw();c.restore();
  }
  if(shield && disperse<1){
    c.save();c.globalAlpha=1-disperse;
    const frame=Math.floor(t*15)%12;
    c.drawImage(a.dome,160*(frame%4),144*Math.floor(frame/4),160,144,
      round(133-80*shield),round(143-72*shield),round(160*shield),round(144*shield));c.restore();
  }
  spells.forEach(draw=>draw());
  if(charge)for(let i=0;i<52;i++){
    const r=1-(i*.371+t*.68)%1,q=i*14-t*4;
    dot(fx+10+r*90*cos(q),142+r*76*sin(q),1+round(charge),i%3?'#aaf7ee':'#ffe290');
  }
  const wave=155+235*(t-release);
  if(wave>=155&&wave<548){
    const r=Math.min(1,(wave-155)/56);
    for(let j=0;j<18;j++){
      const y=round(145+sin(j*41)*81*r);
      const x=round(wave-31-(j*57)%142);
      c.fillStyle=j%2?'#dbffefa8':'#70efe99e';
      c.fillRect(x,y,round((19+j%6*6)*r),1);
    }
    c.drawImage(a.breaker,Math.floor(t*10)%4*112,0,112,212,round(wave-104*r),round(147-106*r),round(112*r),round(212*r));
    for(let i=0;i<65;i++)dot(wave-(i*23-t*44+900)%104,147+sin(i*67)*90*r,2,'#befff6');
  }
  // Both leaves start folded against the parapets. A second gust catches
  // the free ends after the last cloaks have crossed the hinge line.
  gateLeaf(1);
  // Kick up grit at the leading edge and again where the leaves meet.
  for(const [start,origin,reach] of [[12.22,190,212],[17,gate,38]]){
    const k=(t-start)/.73;
    if(k<0||k>=1)continue;
    for(let i=0;i<44;i++){
      const x=origin+reach*(.25+i%9/12)*k*(origin===gate?sin(i):1);
      const y=152+sin(i*34)*(origin===gate?25:68)-4*k*(1-k)*(i%7+1)*3;
      dot(x,y,round((1-k)*(i%3+1)),i%2?'#e8c990':'#786652');
    }
  }
  function gateLeaf(side){
    const swing=clamp((t-15.85)/1.15)**2*PI/2;
    const hinge=152+side*80;
    masonry(c,side,swing);
    if(t>15&&t<17){
      const k=beat(15,.85);
      const x=round(mix(fx+12,gate-84*cos(swing),k));
      const y=round(mix(143,hinge-side*80*sin(swing)-9,k));
      c.drawImage(a.gust,Math.floor(t*12)%4*24,0,24,24,x-20,y-12,24,24);
      for(let i=0;i<8;i++)dot(x-i*6,y+side*i*2,2,'#abffec');
    }
  }
  burst(gate,146,17);
  if(seal){
    c.fillStyle='#6fffd52d';c.beginPath();c.ellipse(gate-7,134,18*seal,36*seal,0,0,7);c.fill();
    arc(gate-7,134,18*seal,36*seal,0,6.29,'#ffe490');
    for(let j=0;j<160;j++){
      const r=seal*j/14,q=t*2+j*.078;
      dot(gate-7+r*cos(q),134+r*sin(q),2,'#aaffed');
    }
    arc(gate-7,134,15*seal,30*seal,t,4.8,'#abffec');
  }
  if(t>17.8&&t<20.7)for(const [x,y] of [[110+25*help,95+9*help],[109+20*help,136-9*help]]){
    dot(x,y,3,'#fff5ac');c.fillRect(round(x),round(y),3,7);dot(x,y+9,3,'#fff5ac');
  }
}

export const powerReveal={
  label:'Farty’s Power Reveal',duration:23,
  sources:Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,'../../assets/'+v+'.png'])),
  render(out,a,time){
    if(!a.land){
      a.land=field(a);a.frame=buffer();
      for(const name of ['jim','melvin','pants'])a[name]=relight(a[name],24,32,1);
      a.brace=relight(a.brace,40,40,1);
      a.hood=relight(a.hood,40,40,-1);
    }
    paint(a.frame,a,storyTime(Math.min(time,this.duration)));
    const {width,height}=out.canvas,s=Math.min(width/W,height/H);
    out.fillStyle='#080e1b';out.fillRect(0,0,width,height);
    out.imageSmoothingEnabled=false;
    out.drawImage(a.frame.canvas,(width-W*s)/2,(height-H*s)/2,W*s,H*s);
  }
};
