// Plays the Hooded Stranger with ordinary inputs. `lag` is reaction time in ticks: the bot
// acts on what was on the floor that long ago. `pints:false` never gives him his pint back.
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createPlayer({lag=12,pints=true,dodge=true,melee=true}={}){
  const past=[];
  return s=>{
    const m=s.midgame,p=s.player,e=s.enemies.find(e=>e.hp>0);
    past.push(structuredClone({e:{x:e.x,y:e.y},pints:m.pints,route:m.route&&{age:m.route.age,lines:m.route.lines,pint:m.route.pint},open:m.until>m.ticks,pull:!!m.duel?.pull}));
    const v=past[Math.max(0,past.length-1-lag)];
    const go=(x,y)=>{const d=Math.hypot(x,y);return d>.12?{moveX:x/d,moveY:y/d}:{};};
    const to=o=>go(o.x-p.x,o.y-p.y);
    if(v.open&&melee){
      if(near(p,v.e)>1.35)return to(v.e);
      return p.attack?{}:{...to(v.e),attack:s.tick%3===0};
    }
    const left=v.route?-v.route.age-lag:Infinity;
    if(pints&&v.pints.length&&left>16){
      // Get behind the nearest glass and knock it at him.
      const k=[...v.pints].filter(k=>near(k,v.e)>1.4).sort((a,b)=>near(a,p)-near(b,p))[0];
      if(k){
        const d=near(k,v.e)||1,ux=(v.e.x-k.x)/d,uy=(v.e.y-k.y)/d,spot={x:k.x-ux*.85,y:k.y-uy*.85};
        if(near(p,spot)<.38)return p.attack?{}:{moveX:ux,moveY:uy,attack:s.tick%3===0};
        return to(spot);
      }
    }
    const hot=v.route?.pint&&v.pints.sort((a,b)=>near(a,p)-near(b,p))[0];
    if(hot&&near(hot,p)<2.5)return {...go(p.x-hot.x||.1,p.y-hot.y),...(dodge&&left<10?{dodge:true}:{})};
    if(v.route&&!v.route.pint&&left<20&&left>-30){
      const l=v.route.lines[0];if(l){const side=Math.sign((p.x-l.x)*-l.dy+(p.y-l.y)*l.dx)||1;return {moveX:-l.dy*side,moveY:l.dx*side,...(dodge&&left<4&&left>-2?{dodge:true}:{})};}
    }
    if(v.pull&&p.y<16)return {moveY:1};
    const d=near(p,v.e);
    if(!pints&&melee){return d>1.35?to(v.e):{...to(v.e),attack:!p.attack};}
    return d<5?go(p.x-v.e.x,p.y-v.e.y+1):d>8?to(v.e):p.y>19?{moveY:-1}:{};
  };
}
