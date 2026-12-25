// Also driven in Chromium. Only reads sim state and yields normal controls.
export function* maltRoute(s,story){
  const p=s.player;
  function* go(x,y){
    for(let i=0;i<450;i++){
      const moveX=Math.abs(p.x-x)<.09?0:Math.sign(x-p.x);
      const moveY=Math.abs(p.y-y)<.09?0:Math.sign(y-p.y);
      if(!moveX && !moveY) return;
      yield {moveX,moveY};
    }
    throw Error("Blocked at "+[p.x,p.y]+" going to "+[x,y]);
  }
  for(const [i,b] of s.room.bouts.entries()){
    const y=b.retry.y-4;
    yield* go(11.5,y+1.5);
    const distance=e=>Math.hypot(e.x-p.x,e.y-p.y);
    const shots=new Set();
    for(let tick=0;tick<1800 && !story.get(b.flag);tick++){
      const foes=s.enemies.filter(e=>e.hp>0 && e.zone[1]===y-10).sort((a,b)=>distance(a)-distance(b));
      const e=i===4 ? foes.find(a=>a.trialRole==="witch") ?? foes[0] : foes[0];
      if(!e){yield {};continue;}
      for(const foe of foes) if(foe.move && foe.t===20 && !shots.has(foe.move)){
        shots.add(foe.move);
        yield {shot:"malt-"+i+"-"+foe.move};
      }
      const dx=e.x-p.x,dy=e.y-p.y;
      const moveX=Math.abs(dx)*2.4<Math.abs(dy)?0:Math.sign(dx);
      const moveY=Math.abs(dy)*2.4<Math.abs(dx)?0:Math.sign(dy);
      const action=e.trialRole==="shield" && !e.open && !p.cooldowns.splash && p.loadout.fill>=2?"splash":"attack";
      const rush=foes.find(a=>a.move==="charge" && !a.open);
      if(rush && rush.t>=49 && !p.attack && !p.dodge && !p.cooldowns.dodge){
        yield {moveX:1,moveY:0,press:{action:"dodge",moveX:1,moveY:0}};
      } else if(rush && rush.t>=19 && rush.t<=48 && e===rush) yield {block:true};
      else if(distance(e)>1.47) yield {moveX,moveY};
      else if(!p.attack && !p.knockTicks) yield {moveX,moveY,press:{action,moveX,moveY}};
      else yield {};
    }
    if(!story.get(b.flag)) throw Error("Bout incomplete "+i);
    yield {shot:"malt-won-"+i};
    yield* go(11.5,y-6.7);
    if(i===0 || i===2){
      yield* go(17,y-6.7);
      yield {moveY:-1}; yield {interact:true};
    }
    yield* go(6,y-6.7);
    yield {moveY:-1}; yield {interact:true};
    yield* go(11.5,y-6.7);
  }
  yield* go(11.5,5.2);
  yield {moveY:-1}; yield {interact:true};
  for(let i=0;i<15;i++) yield {};
  yield {shot:"malt-purse"};
}
