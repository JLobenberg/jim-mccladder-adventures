// Test 7's environmental pass. Never edit the base registry: all mandatory
// coordinates in the original north/central Meadow remain unchanged.
export const MEADOW_W = 64, MEADOW_H = 52;
export const ARRIVAL = Object.freeze({ x: 17.5, y: 43.5 });
const art=(room,id,file,x,y,size,order)=> {
  (room.standing ??= []).push({id:"lean/"+id,url:"./assets/"+file,x,y,size,...(order?{order}:{})});
};
const prop=(room,id,x,y)=>room.props.push({id,x,y});
const check=(room,id,x,y,prompt,message,w=1.3)=>room.interactables.push({
  id:"lean_"+id,x,y,w,d:.8,prompt,device:{message}
});
const pickup=(room,id,kind,x,y)=>room.pickups.push({id:"lean_"+id,kind,x,y});
function quietInspection(room,id,message){
  const target=room.interactables.find(i=>i.id===id);
  // These particular inspections never award an item or alter story state.
  // Keep their stations, but use the normal transient world-inspect caption.
  if(target){delete target.gi;delete target.dialogue;target.leanHud=true;target.device={message};}
}
function patchTerrain(room,w,h){
  const old=room.terrain.rows;
  const cells=Array.from({length:h},(_,y)=>[...(old[y]??"").padEnd(w,"g")]);
  const fill=(x0,y0,x1,y1,ch)=> {
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)cells[y][x]=ch;
  };
  const road=(points,half=1.35,ch="p")=>{
    for(let k=1;k<points.length;k++){
      const [ax,ay]=points[k-1],[bx,by]=points[k], d=Math.hypot(bx-ax,by-ay);
      for(let i=0;i<=Math.ceil(d*2);i++){
        const t=Math.min(1,i/Math.ceil(d*2)),cx=ax+(bx-ax)*t,cy=ay+(by-ay)*t;
        for(let y=Math.max(0,Math.floor(cy-half));y<Math.min(h,Math.ceil(cy+half));y++)
          for(let x=Math.max(0,Math.floor(cx-half));x<Math.min(w,Math.ceil(cx+half));x++)
            if(Math.hypot(x+.5-cx,y+.5-cy)<half)cells[y][x]=ch;
      }
    }
  };
  return {cells,fill,road,done:()=>room.terrain={...room.terrain,rows:cells.map(r=>r.join(""))}};
}
function expandMeadow(m,save) {
  m.leanMeadow=true;
  const {fill,road,done}=patchTerrain(m,MEADOW_W,MEADOW_H);
  // Arrival at a secluded stone outcrop, not directly at the encounter.
  // The worn lane passes the ridge and reconnects to the old meadow.
  fill(15,40,22,43,"s");
  fill(14,44,23,49,"d");
  road([[18,46],[23,46],[25,40],[23,34],[20,29],[17,22],[16,18],[16,13]],1.75);
  // Two small walkable loops, with their discoveries visible from the forks.
  road([[23,35],[18,33],[12,35],[8,39],[10,44],[17,46]],1.25,"d");
  fill(6,35,12,39,"d");
  road([[24,39],[30,40],[35,43],[44,42],[50,38],[53,31],[52,23],[45,17],[40,12]],1.2,"d");
  fill(46,32,54,36,"d");
  road([[51,34],[44,32],[38,30],[31,29],[23,34]],1.15,"d");
  road([[52,23],[57,18],[55,11],[48,11],[40,12]],1.1,"d");
  done();
  m.bounds={...m.bounds,maxX:MEADOW_W,maxY:MEADOW_H};
  m.barriers=m.barriers.filter(b=>!["south0","east0","north18","west13"].includes(b.id)&&b.kind!=="arch");
  m.barriers.push({id:"north18",kind:"forest",x:41,y:0,w:46,h:3},
    {id:"south0",kind:"forest",x:32,y:52,w:64,h:3},
    {id:"east0",kind:"forest",x:64,y:26,w:3,h:52},
    {id:"west13",kind:"forest",x:0,y:32.5,w:3,h:39});
  m.edges=[{side:"north",start:0,end:14},{side:"north",start:18,end:64},{side:"south",start:0,end:64},
    {side:"east",start:0,end:52},{side:"west",start:0,end:9},{side:"west",start:13,end:52}];
  // Existing sealed arch uses the approved medallion and the same reveal.
  // The far side can never be entered again through the gate.
  if(m.valleyArch) {
    m.valleyArch={...ARRIVAL};
    m.barriers.push({id:"lean_arrival_arch",kind:"arch",x:ARRIVAL.x,y:ARRIVAL.y-.5,w:3.7,h:1});
  }
  m.playerStart={x:ARRIVAL.x,y:ARRIVAL.y+.5};
  // The actual barstool (including its much later tally quest) is beside
  // the gate where Jim remarks on it. The original station ID remains.
  const stool={x:15.2,y:46.25};
  Object.assign(m.props.find(p=>p.id==="fallen-stool"),stool);
  Object.assign(m.interactables.find(i=>i.id==="dry-stool"),stool);
  Object.assign(m.interactables.find(i=>i.id==="gi_way_stones"),{x:20.8,y:44.2});
  if(save?.room===m.id && save.player && save.story?.flags?.in_threshold &&
      !save.story.flags.arch_arrival && save.player.y<32){
    Object.assign(save.player,m.playerStart);
  }
  // Clear silhouettes: stone outcrop, deserted roadside lunch, fairy-ring
  // approach, and old freight traces. No new blocker crosses a trail.
  for(const [id,x,y] of [
    ["rock-moss-large-a",12,42],["rock-moss-large-b",20.5,42],["rock-moss-large-a",14,39],
    ["tree-oak-a",8,33],["tree-willow-a",5,42],["tree-birch-a",10,47],
    ["tree-woodland-b",27,47],["tree-birch-b",33,47],["tree-oak-b",40,47],
    ["tree-willow-b",52,45],["tree-oak-a",59,40],["tree-birch-a",57,29],
    ["tree-willow-a",60,18],["tree-woodland-a",58,8],["tree-oak-b",51,6],
    ["tree-birch-b",50,16],["tree-woodland-b",42,37],["tree-woodland-a",38,35],
    ["rock-moss-large-b",45,32],["rock-moss-small-a",49,32],["rock-moss-small-b",53,33],
    ["fallen-log-a",11,35],["fence-h-a",6.5,36],["fence-h-a",7.5,36],["fence-h-a",9.5,36],
    ["mushrooms-gold-a",51,35],["mushrooms-red-a",50,36],["mushrooms-gold-a",52,35.5],
    ["bush-flowering-a",56,32],["fern-b",55,34],["stump-a",49,33],
    ["rock-moss-small-a",28,34],["rock-moss-small-b",30,35],["fallen-log-a",29,30],
    ["fern-a",14,31],["bush-flowering-a",13,30],["tree-oak-a",10,29],
    ["tree-woodland-a",5,28],["tree-oak-b",6,24],["fern-a",7,31],["bush-flowering-a",5,32],
    ["rock-moss-large-a",4,46],["rock-moss-small-b",6,47],["tree-willow-a",13,50],
    ["tree-birch-a",32,49],["tree-birch-b",36,48],["bush-flowering-a",39,49],
    ["tree-woodland-b",45,47],["tree-willow-a",47,48],["bush-flowering-a",55,46],
    ["tree-woodland-a",58,43],["tree-birch-b",61,38],["fern-a",59,36],
    ["rock-moss-large-b",58,19],["rock-moss-large-a",60,20],["rock-moss-small-b",58,21],
    ["tree-birch-a",62,15],["tree-woodland-b",61,10],["bush-woodland-a",57,14],
    ["tree-oak-a",45,3],["tree-willow-a",50,3],["bush-flowering-a",52,8]
  ])prop(m,id,x,y);
  // A lived-in but abandoned picnic, not another NPC or journal quest.
  prop(m,"pie-table",9.6,38);
  art(m,"picnic-case","npc-network/luggage.png",7.4,38.6,[34,26]);
  art(m,"old-wayside","old-wayroad/props/wayroad-milestone.png",27,36,[24,32]);
  art(m,"left-cart","npc-network/cart-loaded.png",32,38,[48,28]);
  m.ruts=[...(m.ruts??[]),[29,38],[30,38],[31,38]];
  // Legible physical evidence first; inspection is optional and very short.
  check(m,"picnic",9.6,38.55,"Look at the deserted lunch","Four places laid. Only the birds have been here.");
  check(m,"freight",32,38.4,"Check the old freight cart","The wheels cut deep ruts. The cargo is marked EMPTY.",2.1);
  check(m,"wayside",27,36.35,"Inspect the old road marker","The arrow is worn away. The old road continues into the grass.");
  pickup(m,"picnic_pretzel","pub_pretzel",10.8,39.5);
  pickup(m,"ring_water","water",49.5,37);
  // One optional breakable supply case. No locks/quest prerequisites.
  m.gates.push({id:"lean_picnic_cache",x:7.5,y:33.5,w:1,h:1,openWhen:"lean_picnic_cache",art:"crate"});
  m.targets.push({id:"lean_picnic_cache",x:7.5,y:33.5,hp:1,radius:.55,breakFlag:"lean_picnic_cache",loot:"yeast_clump",breakMessage:"A little brewing yeast, kept dry."});
  // Saucers are a visual language, repeated on the actual path before Peg.
  for(const [i,x,y] of [[0,18.3,15.1],[1,12.8,10.2],[2,18.4,6.8]]){
    art(m,"saucer"+i,"npc-network/saucer.png",x,y,[19,11]);
    prop(m,"rock-moss-small-a",x-.65,y-.12);
  }
  art(m,"glade_saucer","npc-network/saucer.png",43,21.1,[19,11]);
  // A little note at the third saucer gives a visible lead for Peg's scene.
  art(m,"saucer_note","props/office-notice.png",19.35,6.55,[16,32]);
  quietInspection(m,"gi_way_stones","Old stones facing the gate. Somebody wanted to see who came out.");
  quietInspection(m,"gi_way_picnic","Laid for four. Nobody’s sat down in a while.");
  return m;
}

export function dressLeanWorld(w,save) {
  const m=expandMeadow(w.dry_arrival,save);
  // The Last Threshold stays exactly as built, except where it delivers Jim.
  const passage=w.last_threshold.interactables.find(i=>i.id==="valley_passage");
  Object.assign(passage.device.to,m.playerStart);
  const road=w.dry_crossing;
  // The toll yard is no longer a sign floating in a field. Existing freight
  // items reinforce its later significance without announcing the culprit.
  art(road,"toll-load","npc-network/cart-loaded.png",26.5,37,[48,28]);
  art(road,"toll-crate","trade-town/props/trade-crate-stack.png",24.6,38.7,[32,32]);
  art(road,"toll-tally","npc-network/tally.png",25,34.65,[30,16]);
  road.ruts.push([22,37],[24,37],[26,37],[15,24],[17,24]);
  art(road,"farm-baggage","npc-network/luggage.png",8.9,20,[34,26]);
  art(road,"lane-stone","old-wayroad/props/wayroad-milestone.png",7.1,31.7,[24,32]);
  quietInspection(road,"gi_way_hops","HOPS FOR THE VILLAGE. Over the bridge, past the toll, keep the barrels upright.");
  quietInspection(road,"gi_way_toll","TOLL: ONE PENNY A CASK. Below, newer paint: EMPTIES FREE.");
  return w;
}

// Bring the actual people into the Dry Tap when its ordinary dialogue no
// longer covers the room. Reuse native 24x32 villager art, never the shared
// pub actors or their story/collision definitions.
export function addLeanTapActors(world,characters){
  const tap=world.dry_tap;
  const entries=[
    {id:"lean_trudi",name:"Trudi",character:"lean-trudi",x:9.15,y:8.2,facing:"north"},
    {id:"lean_gentleman",name:"Gentleman",character:"lean-gentleman",x:15.7,y:8.2,facing:"south"}
  ];
  Object.assign(characters,{
    "lean-trudi":"./assets/npc-network/villager-nora.png",
    "lean-gentleman":"./assets/npc-network/villager-klaus.png"
  });
  tap.leanTapActors=entries;
  tap.extraCast=[...(tap.extraCast??[]),...entries];
  return world;
}
export function leanTapPoses(room,story,key,beat,t){
  return (room.leanTapActors??[]).map(actor=>{
    const trudi=actor.id==="lean_trudi";
    const entered=story.get("gi_tap");
    const leaving=trudi&&key==="publican"&&beat===6;
    const elapsed=leaving?Math.min(1,t/1.45):0;
    const hidden=entered||(trudi&&((key==="publican"&&beat>6)||["gi_asking","gi_address"].includes(key)||elapsed===1));
    return {...actor,hidden,
      x:actor.x+(leaving?1.9*elapsed:0),y:actor.y+(leaving?5.3*elapsed:0),
      facing:leaving?{x:0,y:1}:trudi?{x:0,y:-1}:{x:-.6,y:.8},
      moving:leaving&&elapsed<1,walk:t*3};
  });
}
