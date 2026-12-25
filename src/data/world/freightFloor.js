// Half-open tile rectangles. One source for the floor, its solid masonry,
// map discovery and encounter boundaries. A passage can have several bends.
import { playlists } from "../music.js";
import { site } from "./sites.js";

export function freightFloor(number,name,w,h,x,y,chambers,passages) {
  const r=site("uw_"+number,w,h,playlists.dungeon,{},null,
    {id:"underworks",style:"cellar",completion:"uw_complete"});
  const plan={doors:{},number,chambers:[],passages:[],fixtures:[],pipes:[],carts:[]};
  Object.assign(r,{name,plan,playerStart:{x,y},props:[],barriers:[],lights:[],rules:[],emitters:[],
    keepEncounter:true,retryOnDefeat:true,localDefeatRetry:true});
  const rows=Array.from({length:h},()=>Array(w).fill("#"));
  const carve=([left,top,right,bottom],tile=".")=>{
    for(let j=top;j<bottom;j++) rows[j].fill(tile,left,right);
  };
  for(const [id,label,...rect] of chambers) {
    carve(rect);
    plan.chambers.push({id,label,rect,visit:"seen_"+id,secret:id.startsWith("secret")});
    const [l,t,right,b]=rect;
    r.lights.push([l+2,t+1],[right-2,b-1]);
  }
  for(const [a,b,...parts] of passages) {
    parts.forEach(rect=>carve(rect));
    plan.passages.push({a,b,parts,visit:"seen_"+a+"_"+b});
  }
  function finish(...solids) {
    for(const rect of solids) carve(rect,"#");
    plan.rows=rows.map(row=>row.join(""));
    // Wall sconces belong to actual walls even at a cutaway corner.
    r.lights=r.lights.map(([x,y])=>{
      const floor=plan.rows[y];
      if(floor[x]===".") return [x,y];
      const nearest=[...floor].reduce((best,c,i)=>c==="." && Math.abs(x-i)<Math.abs(x-best)?i:best,-1000);
      return [nearest+.5,y];
    }).filter(([x])=>x>0);
    r.barriers.push(...floorWalls(plan.rows));
    return r;
  }
  function fixture(kind,x,y,flag,extra={}) {
    plan.fixtures.push({kind,x,y,flag,...extra});
  }
  function device(id,x,y,kind,prompt,action={},visibility={}) {
    const device={flag:kind==="note"?null:id,...action};
    fixture(kind,x,y,device.flag,{deviceId:id,...visibility,label:action.label,control:action.control});
    r.interactables.push({id,x,y:y+.5,w:1.5,d:1,prompt,device,...visibility});
    r.barriers.push({kind:"fitting",x,y,w:1.25,h:.85});
  }
  function gate(id,x,y,w,h,openWhen,art="bars",family) {
    r.gates.push({id,x,y,w,h,openWhen,art,water:art==="water"});
    // Native apertures in tiles, checked against the C pack by the floor tests.
    // Only the middle opens. The jambs join the artwork to the corridor walls.
    family ??= {supply:"key",twin:"twin",store:"secret",regulator:"freight",oath:"boss"}[id];
    if(!family) return;
    plan.doors[id]=family;
    const aperture=family==="key"?1.625:family==="secret"?1.75:2.375;
    const side=(w-aperture)/2;
    for(const sign of [-1,1])
      r.barriers.push({kind:"jamb",x:x+sign*(w-side)/2,y,w:side,h});
  }
  function breakable(id,x,y,art="crate",loot) {
    gate(id,x,y,1,1,id,art);
    r.targets.push({id,x,y,hp:1,radius:.5,breakFlag:id,loot,breakMessage:""});
    r.interactables.push({id,x,y:y+.5,w:1,d:1,hideWhen:id,prompt:"pry apart",device:{flag:id,message:""}});
  }
  function group(zone,...members) {
    const {rect}=plan.chambers.find(c=>c.id===zone);
    for(const [kind,x,y,options] of members)
      r.enemies.push({id:"uw_"+zone+"_"+r.enemies.length,kind,x,y,zone:rect,...options});
  }
  function posts(kind,...points) {
    for(const [x,y] of points) r.obstacles.push({kind,x,y,w:kind==="vat"?2:1,h:1});
  }
  function vent(x,y,off,offset=0,extra={}) {
    r.emitters.push({kind:"steam",x,y,off,offset,period:170,delay:55,life:43,r:1.35,damage:1,...extra});
    fixture("vent",x,y,off);
  }
  function stairs(id,x,y,to,when,lockedMessage) {
    fixture("stairs",x,y,null,{label:id});
    r.exits.push({id,x,y,w:3,h:2,to,when,lockedMessage});
  }
  return {r,plan,finish,fixture,device,gate,group,posts,vent,breakable,stairs};
}

export function floorWalls(rows) {
  const walls=[];
  // Coalesce vertical runs of equal width instead of thousands of boxes.
  const runs=new Map();
  rows.forEach((row,y)=>{
    for(const m of row.matchAll(/#+/g)) {
      const w=m[0].length,x=m.index+w/2,k=x+"/"+w,b=runs.get(k);
      if(b && b.y+b.h/2===y) {b.y+=.5;b.h++;continue;}
      const wall={x,y:y+.5,w,h:1,kind:"wall"};
      runs.set(k,wall);walls.push(wall);
    }
  });
  return walls;
}
