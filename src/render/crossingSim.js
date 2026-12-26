// Ground axes run along the road (x) and across it (z).
const {min,max,hypot,sin,cos}=Math;
export const sat=n=>min(1,max(0,n));
export const smooth=n=>sat(n)**2*(3-2*sat(n));
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const actor=(x,z)=>({x,z,dx:1,dz:0,walk:0,hit:0});
export function crossing(){
  return {jim:actor(-148,0),mel:actor(-175,-26),time:0,film:null,hits:0,swings:0,assist:0,cool:0,
    foes:Array.from({length:24},(_,i)=>({...actor(285+i%5*16,(i*37%97)-48),i,
      delay:i<3?i*.59:3+i*.135,stun:0,attack:0,hp:3,fall:0,angle:0,lift:0}))};
}
function step(a,x,z,speed,dt){
  const d=hypot(x-a.x,z-a.z);
  if(d<.3)return;
  a.dx=(x-a.x)/d;a.dz=(z-a.z)/d;
  const v=min(d,speed*dt);
  a.walk+=v/10;a.x+=a.dx*v;a.z+=a.dz*v;
  if(a.x>-21)a.z=max(-55,min(55,a.z));
}
export function update(s,dt,input,sound=()=>{}){
  const {jim:j,mel:m,foes}=s;
  s.time+=dt;
  for(const a of [j,m,...foes]){a.hit-=dt;a.old=a.walk;}
  s.cool-=dt;s.assist-=dt;
  if(s.film===null){
    const u=Math.sign(input.moveX||0),v=Math.sign(input.moveY||0);
    if(u||v){
      step(j,j.x+100*(u-v*1.73),j.z+100*(u+v*1.73),83,dt);
      j.x=max(-222,min(-29,j.x));j.z=max(-86,min(86,j.z));
    }
    step(m,max(-235,j.x-24),j.z+(j.z>0?-26:26),100,dt);
    if(input.attack&&s.cool<=0){
      s.cool=.37;s.swings++;sound('swing');
      for(const a of foes){
        const d=distance(j,a);
        if(d>49||a.stun>0||(a.x-j.x)*j.dx+(a.z-j.z)*j.dz<.18*d)continue;
        a.hit=.15;a.stun=--a.hp<=0?2:.42;
        if(!a.hp)a.hp=3;
        a.x+=27;if(a.x>-21)a.z=max(-55,min(55,a.z));s.hits++;sound('hit');
      }
    }
    const near=foes.filter(a=>distance(m,a)<98&&a.stun<=0).sort((a,b)=>distance(a,m)-distance(b,m))[0];
    if(near&&s.assist<=0){
      s.assist=1.13;s.target=near;near.stun=.29;near.hit=.14;
    }
    for(const a of foes){
      a.stun-=dt;a.attack-=dt;
      if(s.time<a.delay||a.stun>0)continue;
      const i=a.i,b=i%4===1?m:j;
      if(distance(a,b)<25){
        if(a.attack<=0){a.attack=1.1+i%3*.15;b.hit=.17;}
        continue;
      }
      let x=b.x+12,z=b.z+sin(i*9+s.time)*10;
      if(a.x>0){x=-26;z=42*sin(i*13.7);}
      for(const other of foes){
        const d=distance(a,other);
        if(d>0&&d<22){x+=(a.x-other.x)*(22-d)*.16;z+=(a.z-other.z)*(22-d)*.16;}
      }
      step(a,x,z,68+i%7*4,dt);
    }
    if(s.hits&&s.time>9&&foes.filter(a=>a.x<65).length>=10){
      s.film=4.85;s.cool=0;s.assist=0;
    }
    return;
  }
  const t=s.film=min(20,s.film+dt);
  step(j,-117,21,88,dt);step(m,-149,-10,88,dt);
  j.dx=m.dx=1;j.dz=m.dz=0;
  for(const a of foes){
    const i=a.i,row=i%4,col=Math.floor(i/4);
    const x=-49+col*27+5*sin(i),z=-42+row*28+5*cos(i*8);
    const age=t-12-(x+90)/540-(i%3)*.032;
    if(age<0){step(a,x,z,81+i%5*7,dt);continue;}
    const f=sat(age/(.48+i%5*.042)),k=1-(1-f)**2;
    a.x=x+(46+col*35+sin(i*7)*9-x)*k;
    a.z=z+(row%2?1:-1)*sin(Math.PI*f)*4;
    a.lift=4*f*(1-f)*(24+i%7*4);
    a.fall=f;a.angle=(i%2?1:-1)*(Math.PI*1.5+.32*cos(i))*smooth(f);
  }
}
