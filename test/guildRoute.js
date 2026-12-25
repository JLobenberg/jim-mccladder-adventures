// Scripted player for the headless and browser runs. Reads the simulation;
// only ever yields controls (or a request for a screenshot). No teleport,
// world edits, invulnerability or unlocked gates.
export function* guildRoute(s, story) {
  const p=s.player;
  const pos=()=>[p.x.toFixed(2),p.y.toFixed(2)].join(",");
  const wait=function*(n) {while(n-->0) yield {};};
  const go=function*(x,y) {
    for(let t=0;t<500;t++) {
      const moveX=Math.abs(x-p.x)<.09?0:Math.sign(x-p.x);
      const moveY=Math.abs(y-p.y)<.09?0:Math.sign(y-p.y);
      if(!moveX && !moveY) return;
      yield {moveX,moveY};
    }
    throw Error("Stuck at "+pos()+" en route to "+[x,y]);
  };
  const path=function*(...points) {for(const point of points) yield* go(...point);};
  const hit=function*(dx,dy,n=1,ranged=false) {
    for(let j=0;j<n;j++) {
      while(p.attack || p.knockTicks || (ranged && p.cooldowns.spill)) yield {};
      yield {moveX:dx,moveY:dy,press:{action:ranged?"ranged":"attack",moveX:dx,moveY:dy}};
      yield* wait(ranged?42:26);
    }
  };
  const expect=flag=>{if(!story.get(flag)) throw Error("Missing "+flag+" at "+pos());};
  const fight=function*(ids) {
    for(let t=0;t<650;t++) {
      const d=e=>Math.hypot(e.x-p.x,e.y-p.y);
      const e=s.enemies.filter(e=>ids.includes(e.id) && e.hp>0).sort((a,b)=>d(a)-d(b))[0];
      if(!e) return;
      const dir=(a,b)=>Math.abs(a)*2.4<Math.abs(b)?0:Math.sign(a);
      const dx=e.x-p.x,dy=e.y-p.y,x=dir(dx,dy),y=dir(dy,dx);
      if(d(e)<1.83) yield* hit(x,y);
      else yield {moveX:x,moveY:y};
    }
    throw Error("Stuck in combat at "+pos());
  };
  const heal=function*(x,y) {
    yield* go(x,y+1.2);
    yield {moveY:-1}; yield {interact:true};
  };
  yield {shot:"foyer"};
  yield* hit(0,-1,1,true);
  expect("gf_foyer");
  yield* path([54.5,88.5],[54.5,83],[56.5,81],[56.5,73],[56.5,71]);
  yield* wait(9);
  yield {shot:"reeds"};
  yield* wait(44);yield {shot:"toot"};
  yield* fight(s.enemies.slice(0,2).map(e=>e.id));
  yield* go(56.5,67);yield* go(56.5,64);
  yield* heal(60,63);
  yield* path([56.5,64],[56.5,53],[24.7,52.5],[24.7,51.5]);
  yield* hit(-1,0,2);
  yield* go(24.7,47.5);yield* hit(-1,0);
  yield* go(24.7,55.5);yield* hit(-1,0,3);
  expect("gf_fork");
  yield* path([22,53.5],[20,50.5],[7.5,50.5],[7.5,38.5]);
  yield* fight(["gf_chef","gf_sous"]);
  expect("gf_clean");
  yield* path([11.5,33],[11.5,21.5],[26.3,21.5],[26.3,20.5]);
  yield* hit(1,0,3);yield* go(26.3,15.5);yield* hit(1,0,2);
  yield* path([29,17],[29,19.5],[33.5,19.5]);
  yield* hit(0,-1,2,true);
  yield {shot:"lungs"};
  yield* hit(0,1,2);
  expect("gf_west");
  yield* path([35.5,19.5],[35.5,37.5],[39.5,37.5],[39.5,45.5],
    [48,45.5],[48,52.5],[87.3,52.5],[87.3,53.5]);
  yield* hit(1,0,3);
  yield* path([91,51],[93.3,48.5]);
  yield* hit(1,0,2);
  expect("gf_twins");
  yield* path([95.8,49.5],[104.5,49.5],[104.5,38],[104.5,31],[99.5,31],[99.5,18.5],[86.7,18.5],[86.7,19.5]);
  yield* hit(-1,0,3);yield* go(86.7,14.5);yield* hit(-1,0,3);
  expect("gf_east");
  yield* path([84,16],[80,17],[77.5,17],[77.5,31.5],[71.5,31.5],[71.5,45.5],
    [63,45.5],[63,51.5],[62.7,51.5]);
  yield* hit(-1,0);
  yield* path([62.7,49],[51.7,49],[51.7,51.5]);yield* hit(-1,0);
  yield* go(51.7,55.5);yield* hit(-1,0,2);
  yield* go(60.3,55.5);yield* hit(1,0,3);
  yield* go(60.3,46.5);yield* hit(1,0,2);
  expect("gf_organ");
  yield* path([59,48],[56,49]);
  yield {shot:"organ"};
  yield* path([56,35.2]);yield* heal(50,34);
  yield* path([56,35.2],[56,25],[50.7,19.5],[50.7,18.5]);
  const ma=s.enemies.find(e=>e.guildRole==="ma");
  for(let verse=1;verse<=3;verse++) {
    if(verse!==2) yield* hit(-1,0,2);
    if(verse===3) yield* go(61.3,18.5);
    if(verse!==1) yield* hit(1,0,2);
    if(!ma.exposed) throw Error("Still shielded at "+pos());
    yield* go(56,18.5);
    if(verse===1) yield {shot:"opening"};
    yield* hit(0,-1,4);
    if(verse===1) yield* go(61.3,18.5);
    if(verse===2) {
      yield* go(50.7,18.5);
      yield {shot:"boss"};
    }
  }
  expect("gf_bow");
  yield* go(56,6.2);yield {moveY:-1};yield {interact:true};
  expect("gf_done");
  yield {shot:"supper"};
}
