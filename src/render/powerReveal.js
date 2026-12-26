// Isolated Plot Devices storyboard. Coordinates are ground contacts on the
// stress test's 428×240 view with sqrt(1.4) more width and height.
const W=506,H=284, gate=315, release=12;
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x){x=clamp(x);return x*x*(3-2*x);}
const mix=(a,b,k)=>a+(b-a)*k;
const {sin,cos,PI,round}=Math;
const sources={
  brace:'plot/power/brace',breaker:'plot/power/breaker',
  mug:'sprites/combat/beer-tankard-game',beer:'sprites/combat/beer-spill-projectile-1x',
  jim:'sprites/jack',melvin:'sprites/melvin',pants:'sprites/mr-farty-pants',
  hood:'sprites/opening-stranger',gust:'sprites/smash/wind-gust',burst:'sprites/smash/wind-break',
  tiles:'tiles/terrain',oak:'props/tree-oak-a',stone:'props/wall-stone-a',
  rock:'props/rock-moss-large-a',fern:'props/fern-a'
};
export function attacker(i,t){
  const row=i%6,col=Math.floor(i/6),front=col===0&&row>=1&&row<=4;
  const y=101+row*21+col%2*5;
  const x=214+col*30+Math.abs(row-2.5)*4;
  const enter=front?0:2+col*.52+row*.11;
  const approach=clamp((t-enter)/(front?5.1:4.7));
  const hit=release+(x-155+Math.abs(row-2.5)*5)/235;
  const flight=clamp((t-hit)/(2.3-col*.13));
  const travel=1-(1-flight)**1.35;
  const landing=350+col*37+row%2*8;
  const push=8*ease((t-7.2-row*.05)/.3)*(1-ease((t-8)/.6));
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
  const fx=round(mix(-20,158,run)-6*charge-13*spent);
  if(t>6.9&&t<17.42){
    const cel=t<7.65||t>=12&&t<13.25||t>=15&&t<17.1?2:t>10&&t<12?1:0;
    people.push({x:fx,y:157,draw(){c.drawImage(a.brace,cel*40,0,40,40,fx-16,120,40,40);}});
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
      const to=blocked?133+59*Math.sqrt(1-(dy/56)**2):110;
      const end=blocked?147+dy:i===2?123:163;
      lightning(x-12,y-14,to,end,i);
      burst(to,end,strike);
    });
  }
  gateLeaf(-1);
  people.sort((a,b)=>a.y-b.y);
  for(const p of people){
    c.fillStyle='#110d2370';c.beginPath();c.ellipse(round(p.x),round(p.y),10,3,0,0,7);c.fill();
    c.save();p.draw();c.restore();
  }
  spells.forEach(draw=>draw());
  const shield=beat(6.45,.5)*(1-beat(12,.45));
  if(shield){
    c.fillStyle='#76e7ff1f';c.beginPath();c.ellipse(133,147,58*shield,56*shield,0,0,7);c.fill();
    for(let j=0;j<3;j++)arc(133,147,shield*(59+j*3),shield*(56+j*3),-1.5,3,['#defeff','#73ffd9','#83cfff'][j],1+j%2);
    for(let i=0;i<9;i++)arc(133,147,60,55,t*2+i*.7,.31,'#ffdf83');
  }
  if(charge)for(let i=0;i<52;i++){
    const r=1-(i*.371+t*.68)%1,q=i*14-t*4;
    dot(fx+10+r*90*cos(q),142+r*76*sin(q),1+round(charge),i%3?'#aaf7ee':'#ffe290');
  }
  const wave=155+235*(t-release);
  if(wave>=155&&wave<548){
    const r=Math.min(1,(wave-155)/56);
    c.drawImage(a.breaker,Math.floor(t*10)%4*112,0,112,212,round(wave-104*r),round(147-106*r),round(112*r),round(212*r));
    for(let i=0;i<65;i++)dot(wave-(i*23-t*44+900)%104,147+sin(i*67)*90*r,2,'#befff6');
  }
  // Both leaves start folded against the parapets. A second gust catches
  // the free ends after the last cloaks have crossed the hinge line.
  gateLeaf(1);
  function gateLeaf(side){
    const swing=clamp((t-15.85)/1.15)**2*PI/2;
    const hinge=152+side*80;
    for(let j=0;j<10;j++){
      const x=round(gate-(j*8+4)*cos(swing));
      const y=round(hinge-side*(j*8+4)*sin(swing));
      c.drawImage(a.stone,x-8,y-23);
      dot(x-1,y-8,3,seal?'#aaffe9':'#edbc64');
    }
    c.drawImage(a.stone,gate-8,hinge-30);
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
    arc(gate,147,14*seal,36*seal,0,6.29,'#ffe490');
    arc(gate,147,11*seal,30*seal,t,4.8,'#abffec');
  }
  if(t>17.8&&t<20.7)for(const [x,y] of [[110+25*help,95+9*help],[109+20*help,136-9*help]]){
    dot(x,y,3,'#fff5ac');c.fillRect(round(x),round(y),3,7);dot(x,y+9,3,'#fff5ac');
  }
}

export const powerReveal={
  label:'Farty’s Power Reveal',duration:22,
  sources:Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,'../../assets/'+v+'.png'])),
  render(out,a,time){
    if(!a.land){a.land=field(a);a.frame=buffer();}
    paint(a.frame,a,Math.min(time,this.duration));
    const {width,height}=out.canvas,s=Math.min(width/W,height/H);
    out.fillStyle='#080e1b';out.fillRect(0,0,width,height);
    out.imageSmoothingEnabled=false;
    out.drawImage(a.frame.canvas,(width-W*s)/2,(height-H*s)/2,W*s,H*s);
  }
};
