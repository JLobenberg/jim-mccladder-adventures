import { playlists } from "../music.js";

// The condemned route exists only in the standalone development registry.
const kit="old-wayroad/", prop=kit+"props/wayroad-", tile=kit+"tiles/wayroad-";
const machinery="art-staging/forgotten-underworks/F-machinery/png/under-";
const trade="trade-town/props/trade-";
function art(room,file,x,y,w,h,depth=0,width=w/16,order,swap){
  const url=id=>"./assets/"+id+".png";
  room.standing.push({id:file,url:url(file),size:[w,h],x,y,order,
    ...(swap&&{flag:"t5_p4_"+swap[0],alternate:url(swap[1])})});
  if(depth)room.barriers.push({x,y:y-depth/2,w:width,h:depth});
}
function gate(room,id,x,y,w,h){
  room.gates.push({id,x,y,w,h,openWhen:"t5_p4_"+id,customSurface:true});
}
function boom(room,x,y,id){
  art(room,prop+"toll-barrier-closed",x,y,80,80,0,0,undefined,[id,prop+"toll-barrier-open"]);
  for(const dx of [-2,2])room.barriers.push({x:x+dx,y:y-.45,w:1,h:1});
  gate(room,id,x,y-.45,3.1,.85);
}
export function connectRoad(world,saved){
  const town=world.trade_square;
  for(let i=0;i<17;i++)town.terrain.rows[i]=town.terrain.rows[i].slice(0,47)+"ppp"+town.terrain.rows[i].slice(50);
  town.props=town.props.filter(p=>p.x!==50||p.y!==6);
  town.barriers.push({x:45.5,y:3.5,w:3,h:7},{x:51.5,y:3.5,w:3,h:7});
  for(const x of [45,51])for(const y of [2,4,6])town.props.push({id:"tree-oak-a",x,y});
  boom(town,48.5,7,"access");
  town.exits.push({id:"north",x:48.5,y:1,w:3,h:2,when:{t5_p4_access:true},to:{room:"trade_wayroad",x:36,y:56}});
  const road=world.trade_wayroad={id:"trade_wayroad",name:"The Old Wayroad",musicPlaylist:playlists.woods,
    bounds:{minX:0,minY:0,maxX:72,maxY:60},playerStart:{x:36,y:56},wayroad:true,
    terrain:{legend:town.terrain.legend,rows:[]},props:[],barriers:[],standing:[],obstacles:[],gates:[],triggers:[],
    npcs:[],targets:[],interactables:[],conversations:{},mechanisms:true,
    exits:[{id:"south",x:36,y:59,w:4,h:2,to:{room:town.id,x:48,y:4}}],
    blocks:[{id:"t5_p4_cargo",x:28,y:31,dx:1,dy:0,steps:2}],
    plates:[{x:30,y:31,requires:"block",flag:"t5_p4_loaded"}],
    rules:[{when:{t5_p4_brake:true,t5_p4_loaded:true},flag:"t5_p4_crossing",message:"Chains rattle. The goods platform locks level."}],
    enemies:saved.t5_p4_wreck?[]:[["shambler",29,13],["grunt",44,14],["swarmer",40,9]].map(([kind,x,y],i)=>({
      id:"wreck_"+i,kind,x,y,targetZones:[[0,0,72,19]],zone:[22,6,51,19],sight:16}))};
  const put=(...args)=>art(road,...args);
  const wall=(x,y,w,h)=>road.barriers.push({x,y,w,h});
  const rows=Array.from({length:60},()=>Array(72).fill("g"));
  const trail=[[53,14],[56,18],[56,27],[61,34],[58,43],[44,50]];
  const near=(x,y)=>trail.some(([a,b],i)=>{
    if(!i)return false;
    const [c,d]=trail[i-1],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)));
    return Math.hypot(x-a-t*u,y-b-t*v)<1.8;
  });
  // Merge runs of inaccessible woodland into horizontal collision boxes.
  for(let y=0;y<60;y++){
    let start;
    for(let x=0;x<=72;x++){
      const seed=(x*53+y*31+x*y*7)%97;
      const clearing=(y>=7&&y<=18&&x>=23&&x<=50)||(y>=13&&y<=16&&x>=50&&x<=53)||
        (y>=26&&y<=36&&x>=9&&x<=44)||(y>=34&&y<=42&&x>=29&&x<=44)||
        (y>=43&&x>=30&&x<=44);
      const side=near(x,y);
      const wood=x<72 && (y<19||y>26) && !clearing && !side;
      if(wood){
        start??=x;
        if(x%2===y%3%2 && y%2===0 && seed<83)
          put("props/"+(seed<36?"tree-oak-a":"tree-birch-a"),x+.5,y+.7,seed<36?48:32,seed<36?64:48);
      }else if(start!==undefined){wall((start+x)/2,y+.5,x-start,1);start=undefined;}
      if(x===72)continue;
      if(side||x>=34&&x<=37||y>=30&&y<=32&&x>=19&&x<=34||y>=49&&y<=51&&x>=37&&x<=44)
        rows[y][x]=side?"d":seed<22?"p":"s";
      if(x>=9&&x<=23&&y>=26&&y<=35)rows[y][x]="s";
      if(y>=20&&y<=25)rows[y][x]="s";
    }
  }
  // Broken banks distinguish the edge of the traversable apron from the gorge.
  for(const y of [20,27])for(let x=1;x<72;x+=2){
    if((x>=34&&x<=39)||(x>=55&&x<=59))continue;
    if((x+y)%5<2)put("props/rock-moss-large-a",x,y,32,24);
    else put("props/bush-woodland-a",x,y,16,16);
  }
  road.terrain.rows=rows.map(row=>row.join(""));
  for(const [x,w] of [[0,35],[38,17],[58,14]])wall(x+w/2,23,w,8);
  gate(road,"crossing",36.5,22.5,3,5);
  boom(road,56.5,19,"shortcut");
  for(let y=19;y<=26;y++){
    for(const [x,part] of [[34,"parapet-west"],[38,"parapet-east"]])put(tile+"bridge-"+part,x+.5,y+1,16,16,0,0,-1);
    for(let x=0;x<3;x++){
      put(tile+"bridge-deck",55.5+x,y+1,16,16,0,0,-1);
      if(y<20||y>24)put(tile+"bridge-deck",35.5+x,y+1,16,16,0,0,-1);
    }
  }
  put(tile+"goods-platform-withdrawn",36.5,25,48,80,0,0,-.8,["crossing",tile+"goods-platform-restored"]);
  for(let y=7;y<55;y++)if(y<19||y>26)for(const x of [35,37])
    put(kit+"overlays/wayroad-muddy-rut-ns-"+((x+y)%3?"a":"b"),x+.5,y+1,16,16,0,0,-.6);
  for(let x=17;x<=33;x++)put(kit+"overlays/wayroad-muddy-rut-ew-"+(x%2?"b":"a"),x+.5,32,16,16,0,0,-.6);
  put(prop+"milestone",32,45,24,32,.5,.85);
  put(prop+"sealed-freight-arch",36,7,96,80);
  put("art-staging/valley-batches-1-2/props/toppled-cart",35,11,48,32,1.15);
  put(trade+"cargo-crate",43,8,24,24,.7);
  put(trade+"cargo-crate",38.4,8,24,24,.7);
  put(trade+"market-stall-green",45,49,64,48,1);
  put(trade+"crate-stack",25,29,32,32,1);
  put(trade+"cask-cradle",30,28,32,24,.8);
  put("cottages/cottage-storage-chest",22,34,32,24,.8);
  put("cottages/home-side-table",13,32,32,24,.7);
  put("cottages/home-bookcase",11,28,32,48,.8);
  put(prop+"inn-wall",16,27,96,96,1,6);
  put(prop+"passenger-timetable",16,27,32,24,0,0,27.2);
  for(const x of [9,23])for(const y of [27,28,29,34,35,36])put("cottages/cottage-stone-wall-cap-v",x,y,16,16,1);
  for(const x of [10,11,12,13,19,20,21,22])put("cottages/cottage-stone-wall-cap-h",x,36,16,16,1);
  for(let x=19;x<41;x++)put(machinery+"chain-horizontal",x+.5,29,16,16,0,0,-.5);
  put(machinery+"suspended-counterweight",41,29,32,48,.8);
  road.standing.at(-1).counterweight=true;
  for(const [x,y,id] of [[19,29,"brake"],[53,14,"shortcut"]])
    road.props.push({id:"rock-small-a",art:"brewery-lever",x,y,mechanismFlag:"t5_p4_"+id});
  road.interactables.push({id:"brake",x:19,y:29,w:1,d:1,prompt:"release platform brake",device:{flag:"t5_p4_brake",message:"Brake released. The chain runs free."}},
    {id:"bolt",x:53,y:14,w:1,d:1,prompt:"slide service bolt",device:{flag:"t5_p4_shortcut",message:"The east crossing is open."}});
  return road;
}
