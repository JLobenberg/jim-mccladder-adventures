// Scripted player for the headless and browser runs. Reads the simulation;
// only ever yields controls (or a request for a screenshot). No teleport,
// world edits, invulnerability or unlocked gates.
export function* wickRoute(s, story, guide) {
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
  const use=function*(x,y,id) {
    yield* go(x,y+1.22);
    yield {moveY:-1};
    yield {interact:id};
    yield* wait(4);
  };
  if(s.room.plan.prison){
    yield* go(18.1,26.3);
    yield {moveX:1};
    yield {interact:"cell_key"};
    yield* go(16.5,25);
    yield* use(16.5,23,"cell_nine");
    yield* use(16.5,21.5,"wild_broken");
  }
  else yield* use(40.5,71.5,"wild_broken");
  for(let n=0;!story.get("t5_c01_first_spoken");n++){
    if(n>160)throw Error("No aggro");
    yield {moveY:-1};
  }
  for(const action of ["dodge","block","attack","ranged","splash"]){
    while(!guide.allowed(action) || guide.paused())yield {};
    const moveY=action==="dodge"?1:-1;
    if(action==="block"){for(let i=0;i<15;i++)yield {block:true};}
    else yield {moveY,press:{action,moveX:0,moveY}};
    yield* wait(12);
  }
  expect("wild_raised");
  yield* fight(["wl_first"]);
  yield* wait(28);
  if(s.room.plan.prison)return;
  yield* path([40.5,72],[40.5,67],[35,67],[35,60],[40,60]);
  yield* use(41,58,"wick_0_0");
  expect("wick_pair");
  yield* go(44.8,59.5);
  yield* go(44.8,47);
  yield* go(33,47);
  yield* path([25,47],[25,56],[19,56]);
  yield* fight(["uw_cut_1"]);
  yield* path([18,56],[18,47],[18,42],[14,41]);
  yield* use(9,36,"wick_2_0");
  yield* use(17,36,"wick_2_2");
  expect("wl_divided");
  yield* path([15,37.5],[15,33],[13,33]);
  yield* use(13,21,"wl_stone");
  yield* path([25.5,22],[25.5,37.5],[31,37.5],[31,47],[33,47]);
  yield* go(35,47);yield* go(35,50.2);yield* use(33,49,"wl_rest");
  yield* path([35,50.2],[35,47],[55,47],[55,55],[61,55]);
  yield* fight(["uw_kiln_3"]);
  yield* path([62,54],[62,43],[62,41.3]);
  yield* use(64,40,"wick_3_3");
  yield* go(67,41.3);yield* go(67,35.3);
  yield* use(70,34,"wick_3_1");
  expect("wl_lit");
  yield* go(67,35.3);
  yield* use(67,21,"wl_flame");
  yield* path([54.5,22],[54.5,37.5],[50,37.5],[50,47],[40,47]);
  yield {shot:"rotunda"};
  yield* use(40,45,"wick_1_0");
  yield* use(35,45,"wick_1_1");
  yield* go(37,46.5);yield* go(37,50.3);
  yield* use(40,49,"wick_1_4");
  expect("wl_song");
  yield* path([38,50.2],[38,34],[40,34],[40,29]);
  yield* fight(["wl_custodian"]);
  yield* wait(12);expect("wl_echo");
  yield* path([40,32],[38,34],[38,38.3]);
  yield* use(40,37,"wl_bound");
  expect("wl_bound");
  yield* path([38,38.3],[38,34],[40,34],[40,16]);
  yield* fight(["wild_keeper"]);
  yield* wait(12);expect("wild_guard");
  yield* use(40,5,"wild_threshold");
}
