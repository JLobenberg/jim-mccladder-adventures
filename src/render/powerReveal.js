import {createSfx,fx} from "../audio/sfx.js";

export function revealAudio(music,volume,audioFactory){
  const player=createSfx({volume,audioFactory,isMuted:()=>music.muted,isHidden:()=>document.hidden,
    sounds:{
      crack:fx("guard-break","bolt",.66), dome:fx("memory-resonance","magic",.78),
      spark:fx("wind-staff-hit","bolt",.68), draw:fx("wind-staff-swing","air"),
      gust:fx("wind-blast-launch","air"), roar:fx("warden-steam-release","rush",.8),
      impact:fx("wind-blast-impact","bolt"), land:fx("keg-thump","fall",.8),
      stone:fx("stone-slide","stone"), chain:fx("freight-chain","hinge",.65),
      slam:fx("door-slam","stone"), ward:fx("memory-echo","magic",.9)
    }});
  const cues=[[5.2,"crack"],[5.59,"crack"],[6.4,"dome"],[7.25,"spark"],[7.78,"spark"],
    [9.28,"spark"],[9.8,"spark"],[11.46,"draw"],[12,"gust"],[12.06,"roar"],
    [12.17,"impact"],[12.57,"land"],[12.72,"land"],[13.42,"gust"],[13.98,"stone"],
    [14.43,"chain"],[14.8,"draw"],[slam,"slam"],[slam+.18,"ward"]];
  let cursor=0;
  return {
    play(){player.stop();cursor=0;},
    stop:player.stop,
    skip(){player.stop();cursor=cues.length;},
    tick(t){
      while(cursor<cues.length&&cues[cursor][0]<=t){
        const [at,cue]=cues[cursor++];
        if(t-at<.22)player.play(cue);
      }
    },
    mute(){music.toggleMute();if(music.muted)player.stop();}
  };
}

// Isolated Plot Devices storyboard. Coordinates are ground contacts on the
// stress test's 428×240 view with sqrt(1.4) more width and height.
const W=506,H=284, gate=315, release=12, slam=15.35;
const launchX=155, blastSpeed=1080;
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
// Individual landing marks (centre x, ground y, roll in radians). The gaps
// leave a clear strip at the hinges, even for bodies facing back toward Jim.
const fallMarks=[
  [359,86,1.37],[345,112,-1.98],[365,131,1.77],[347,157,1.27],[358,189,-1.34],[350,215,1.9],
  [397,95,-1.25],[379,111,1.8],[403,138,-1.93],[379,167,-1.49],[397,181,1.9],[387,208,1.29],
  [431,86,1.81],[416,115,-1.58],[438,129,1.22],[418,154,1.94],[435,192,-1.29],[424,218,-1.69],
  [466,95,-1.92],[450,110,1.42],[482,133,1.91],[466,165,-1.25],[483,180,1.69],[464,207,1.26]
];
export function attacker(i,t){
  const row=i%6,col=Math.floor(i/6),front=col===0&&row>=1&&row<=4;
  // Deterministic variation keeps replay and skip on the same marks.
  const phase=i*17.43, pace=sin(phase);
  const y=101+row*20+col%2*4+2*cos(phase);
  const x=214+col*26+Math.abs(row-2.5)*4+1.5*pace;
  const enter=front?0:1.42+col*.42+row*.08;
  const progress=clamp((t-enter)/(front?5.1:4.05));
  const pause=.47+.22*pace;
  const approach=progress+.032*(progress-clamp((progress-pause)/.035));
  const stride=sin(PI*progress);
  const step=progress>0&&progress<1&&(progress<pause||progress>pause+.035);
  const hit=release+(x-launchX+Math.abs(row-2.5)*5)/blastSpeed;
  const [landing,ground,roll]=fallMarks[i];
  const duration=.56+.021*cos(row*2.51)+.022*pace-.01*col;
  const landed=hit+duration;
  const bounce=clamp((t-landed)/.12);
  const flight=clamp((t-hit)/duration);
  const travel=1-(1-flight)**1.35;
  const push=(35-5*col)*ease((t-6.42-col*.06)/.65)*(1-ease((t-10.42)/1.45));
  return {
    x:mix(mix(front?401+row%2*25:531,x,approach)+push+stride*4*pace,landing,travel),
    y:mix(y+stride*4*sin(phase+progress*6),ground,travel), lift:4*flight*(1-flight)*(22-2*col+6*pace)+10*bounce*(1-bounce),
    landed, angle:roll*ease(flight)+Math.sign(roll)*((.42+.27*pace)*sin(PI*flight)-.1*sin(PI*bounce)),
    step,flight,hit,front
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
    const bridge=x>=288&&x<416;
    const lane=Math.abs(y-144)<55+10*sin(x/36)+n%13;
    const tile=bridge?6+n%2:lane?4+n%2:n%4;
    c.drawImage(a.tiles,tile*16,0,16,16,x,y,16,16);

  }
  for(let j=0;j<2;j++){
    // Two fractured rims over the same 128-pixel void, with strata that
    // fall out of the light below the lip. Leave the crossing itself intact.
    const top=j?224:0;
    c.fillStyle='#090610';c.fillRect(288,top,128,64);
    for(const side of [-1,1]){
      for(let y=0;y<64;y+=2){
        const ledge=round(4*sin(y*.29+side)+2*cos(y*.84));
        const x=352+side*(62+ledge);
        const face=round(9+3*sin(y*.19)+2*cos(y*.61+side));
        for(let d=-4;d<face;d++){
          c.fillStyle=d<0?'#56483c':d<2?'#d2b389':d<5?'#847161':
            d<face-3?(y%12<3?'#2a1f26':'#493744'):'#201620';
          c.fillRect(x-side*d,top+y,1,2);
        }
      }
    }
    const haze=c.createLinearGradient(0,top,0,top+64);
    haze.addColorStop(0,'#ae919f08');haze.addColorStop(.45,'#ae919f32');haze.addColorStop(1,'#09051244');
    c.fillStyle=haze;c.fillRect(288,top,128,64);
    const edge=j?224:62;
    for(let x=0;x<W;x+=13){
      if(x>280&&x<425)continue;
      c.drawImage(a.fern,x,edge+round(9*sin(x)));
      if(x%3===0)c.drawImage(a.rock,x-9,edge-12);
    }
    for(let x=0;x<W;x+=34)if(x<263||x>415)c.drawImage(a.oak,x-14,(j?223:0)+round(9*cos(x)));
    for(const x of [265,415])c.drawImage(a.rock,x,edge-8);
    for(let x=288;x<416;x+=16)c.drawImage(a.stone,x,edge-16);
  }
  // Beyond the threshold the road continues between broken mile stones.
  c.fillStyle='#21192f';c.fillRect(416,0,W-416,H);
  for(let x=416;x<W;x+=16)for(let y=0;y<H;y+=16){
    if(Math.abs(y-144-9*sin(x/24))<74+(x*3+y*7)%17){
      c.drawImage(a.tiles,96+(x+y)%32,0,16,16,x,y,16,16);
      c.fillStyle=(x*13+y*17)%23<5?'#39254cb5':'#4434548c';
      c.fillRect(x,y,16,16);
    }
  }
  for(let j=0;j<2;j++)for(let i=0;i<6;i++){
    const x=420+i*17, y=(j?267:56)+round(13*sin(i*8)), h=21+((i*7+j)%3)*11;
    c.fillStyle='#100f23';c.fillRect(x,y-h,14,h);
    c.fillStyle='#685779';c.fillRect(x,y-h,4,h);
    c.fillStyle='#a18ba5';c.fillRect(x,y-h,13,3);
    c.fillStyle='#d59aff';c.fillRect(x+6,y-h+6,2,7);
    c.drawImage(a.rock,x-12,y-9);
  }
  for(let i=0;i<16;i++){
    const x=390+i*10,y=i%2?252:42;
    const fog=c.createRadialGradient(x,y,0,x,y,54);
    fog.addColorStop(0,'#d5b3ef44');fog.addColorStop(1,'#a17bce00');
    c.fillStyle=fog;c.fillRect(x-54,y-54,108,108);
  }
  const shade=c.createRadialGradient(242,143,72,242,143,284);
  shade.addColorStop(0,'#17213c31');shade.addColorStop(1,'#081126ce');
  c.fillStyle=shade;c.fillRect(0,0,W,H);
  return c.canvas;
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
  // Mist catches the light under the broken edge of the causeway.
  for(const y of [0,224]){
    const mist=c.createRadialGradient(358+19*sin(t*.76+y),y+32,1,358+19*sin(t*.76+y),y+32,55);
    mist.addColorStop(0,'#c6a4ec45');mist.addColorStop(1,'#9775cb00');
    c.fillStyle=mist;c.fillRect(290,y,120,64);
    for(let i=0;i<13;i++)dot(394+i%4*3,y+(64+i*23-t*2)%64,1,'#d09fff');
  }
  const charge=beat(10.65,1.3)*(1-beat(12,.6));
  const seal=beat(slam,.65);
  c.fillStyle='rgba(9,12,38,'+(charge*.45+seal*.18)+')';c.fillRect(0,0,W,H);
  const opening=1-beat(slam-.32,.43);
  if(opening){
    c.save();c.globalAlpha=opening;
    const glow=c.createLinearGradient(285,0,384,0);
    glow.addColorStop(0,'#bd85fc00');glow.addColorStop(.3,'#ffccffd9');glow.addColorStop(1,'#a058ea00');
    c.fillStyle=glow;c.fillRect(285,72,99,160);
    for(let j=0;j<56;j++){
      const y=78+(j*37+160-t*7)%146;
      dot(gate+3*sin(y*.13+t*3),y,2,'#ffe2ff');
      dot(gate+5+(j*43+t*21)%82,y,1,'#e8c1ff');
    }
    c.restore();
  }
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
  const retreat=beat(1,4.5), help=beat(slam+1.4,1.6);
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
  const run=clamp((t-4)/2.9),spent=beat(slam+.4,1.1);
  const recoil=beat(12,.13)*(1-beat(12.13,.52));
  const strain=beat(13.42,.55)*(1-beat(slam,.3));
  const effort=strain*(4+2*sin(t*16)+3*beat(14.5,.8));
  const fx=round(mix(-20,158,run)-8*charge-13*spent-8*recoil-effort);
  if(t>6.9&&t<slam+.42){
    const cel=t<7.65||t>=12&&t<13.25||t>=13.42&&t<slam+.18?2:t>10.65&&t<12?1:0;
    people.push({x:fx,y:157,draw(){
      c.translate(fx,157);
      c.rotate(-effort*.017+.25*sin(PI*beat(slam,.29)));
      c.translate(-fx,-157);
      c.drawImage(a.brace,cel*40,0,40,40,fx-16,120,40,40);
      const palm=fx+[5,0,18][cel];
      const radius=4+charge*9+strain*6;
      const light=c.createRadialGradient(palm,142,0,palm,142,radius);
      light.addColorStop(0,'#ffffff');light.addColorStop(.35,'#9bffeacf');light.addColorStop(1,'#6dfbed00');
      c.fillStyle=light;c.fillRect(palm-radius,142-radius,2*radius,2*radius);
    }});
  }else person(a.pants,fx,157,3,run>0&&run<1,-.23*charge+.32*beat(12,.2)*(1-beat(12.3,.6))+.24*beat(15,1)+(.98+.04*sin(5*t))*spent);
  for(let i=0;i<24;i++){
    const {x,y,lift,step,flight,front,angle,landed}=attacker(i,t);
    if(x>525)continue;
    const volley=i===2?5.2:i===4?5.59:-2;
    const strike=t<6.4?volley:7+i*.25+(t>8.9?2.03:0);
    const cast=front&&t>=strike-(.34+.085*sin(i*17))&&t<strike+.32;
    people.push({x,y,draw(){
      c.translate(round(x),round(y-lift-(step?Math.abs(2*sin(t*(9+1.8*cos(i*17))+i)):0)));
      // Roll about the torso, then settle the cloak flat over its ground shadow.
      const down=ease((flight-.68)/.32);
      c.translate(0,-16+12*down);
      c.rotate(angle);
      c.scale(1-.48*down,1);
      c.translate(0,16);
      c.drawImage(a.hood,cast?40:0,0,40,40,-16,-32,32,32);
    }});
    burst(x,y-9,landed);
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
  const wave=launchX+blastSpeed*(t-release);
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
  // A slower turbulent wake follows the fast pressure front. Dust and
  // leaves spiral in from ground level and stream out through the gate.
  const age=t-release;
  if(age>=0 && age<.87){
    c.save();c.globalAlpha=1-beat(12.58,.29);
    const span=beat(12,.27);
    for(let j=0;j<9;j++){
      const start=age-j*.014;
      if(start<0)continue;
      const centre=174+start*417;
      for(let k=0;k<72;k++){
        const q=start*18+j*2+k*.054;
        const height=(j-4)*18+14*sin(q);
        const x=centre+span*(30*cos(q)-height*height*.005)-k*.62;
        const y=143+height*span;
        dot(x,y,k<18?2:1,j%3?'#98fff3':'#fff3bb');
      }
    }
    for(let i=0;i<64;i++){
      const u=clamp((age-(i%11)*.022)/.57);
      if(!u||u===1)continue;
      const q=i*7+12*u;
      dot(185+i%9*9+u*249+13*sin(q),151+68*sin(i*13)+19*cos(q),i%2+2,i%3?'#c59a55':'#a5c84d');
    }
    c.restore();
  }
  // Both leaves start folded against the parapets. A second gust catches
  // the free ends after the last cloaks have crossed the hinge line.
  gateLeaf(1);
  // Kick up grit at the leading edge and again where the leaves meet.
  for(const [start,origin,reach] of [[12.06,190,212],[slam,gate,38]]){
    const k=(t-start)/.73;
    if(k<0||k>=1)continue;
    for(let i=0;i<44;i++){
      const x=origin+reach*(.25+i%9/12)*k*(origin===gate?sin(i):1);
      const y=152+sin(i*34)*(origin===gate?25:68)-4*k*(1-k)*(i%7+1)*3;
      dot(x,y,round((1-k)*(i%3+1)),i%2?'#e8c990':'#786652');
    }
  }
  function gateLeaf(side){
    const pull=13.42;
    const contact=pull+.56;
    const closing=clamp((t-contact)/(slam-contact));
    const swing=closing**2*PI/2;
    const hinge=152+side*80;
    masonry(c,side,swing);
    if(t<pull||t>slam+.35)return;

    // Air catches the free end of each leaf, then spirals into the ward.
    const reach=beat(pull,contact-pull);
    const x=gate-80*cos(swing)-7, y=hinge-side*80*sin(swing)-16;
    c.save();
    c.globalAlpha=1-beat(slam,.35);
    for(let strand=0;strand<3;strand++){
      const color=['#79f9db','#e9ffff','#8ccfff'][strand];
      for(let j=0;j<=180*reach;j++){
        const u=j/180;
        const q=u*17-t*22+strand*2*PI/3;
        const bend=sin(PI*u);
        const px=mix(fx+18,x,u)+bend*(4*cos(q)-14);
        const py=mix(142,y,u)+bend*(7*sin(q)+side*(13+26*closing));
        dot(px,py,cos(q)>.5?2:1,color);
      }
    }
    if(t>=contact){
      arc(x,y,16,10,t*11,4.8,'#aefff2');
      arc(gate-4,hinge-22,18,12,-t*8,4.5,'#fff2b4',1);
      arc(gate-7,136,24,48,t*10+side*PI/2,2.9*closing,'#bbffff');
    }
    c.drawImage(a.gust,Math.floor(t*12)%4*24,0,24,24,
      round(mix(fx+18,x,reach))-12,round(mix(142,y,reach))-12,24,24);
    c.restore();
  }
  burst(gate,136,slam);
  if(seal){
    c.fillStyle='#6fffd52d';c.beginPath();c.ellipse(gate-7,134,18*seal,36*seal,0,0,7);c.fill();
    arc(gate-7,134,18*seal,36*seal,0,6.29,'#ffe490');
    for(let j=0;j<160;j++){
      const r=seal*j/14,q=t*2+j*.078;
      dot(gate-7+r*cos(q),134+r*sin(q),2,'#aaffed');
    }
    arc(gate-7,134,15*seal,30*seal,t,4.8,'#abffec');
  }
  if(t>slam+.8&&t<slam+3.7)for(const [x,y] of [[110+25*help,95+9*help],[109+20*help,136-9*help]]){
    dot(x,y,3,'#fff5ac');c.fillRect(round(x),round(y),3,7);dot(x,y+9,3,'#fff5ac');
  }
}

export const powerReveal={
  label:'Farty’s Power Reveal',duration:20,
  sources:Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,'../../assets/'+v+'.png'])),
  render(out,a,time){
    if(!a.land){
      a.land=field(a);a.frame=buffer();
      for(const name of ['jim','melvin','pants'])a[name]=relight(a[name],24,32,1);
      a.brace=relight(a.brace,40,40,1);
      a.hood=relight(a.hood,40,40,-1);
    }
    paint(a.frame,a,Math.min(time,this.duration));
    const {width,height}=out.canvas,s=Math.min(width/W,height/H);
    out.fillStyle='#080e1b';out.fillRect(0,0,width,height);
    out.imageSmoothingEnabled=false;
    out.drawImage(a.frame.canvas,(width-W*s)/2,(height-H*s)/2,W*s,H*s);
  }
};
