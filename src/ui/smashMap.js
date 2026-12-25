import {insideRect} from "../sim/freight.js";

// Build paths from visited floor tiles only. Passage rectangles run into
// the centres of rooms, so mask unvisited rooms even along a known road.
export function smashMap(story,{room,player,gates}){
  const {plan}=room;
  const seen=plan.chambers.filter(c=>story.get(c.visit));
  const current=seen.find(c=>insideRect(player,c.rect));
  const rooms=new Set(seen.map(c=>c.id));
  const roads=plan.passages.filter(p=>story.get(p.visit) || (rooms.has(p.a)&&rooms.has(p.b))).flatMap(p=>p.parts);
  const paths=new Map();
  const colors={Gallery:"#608286",Puzzle:"#685583",Traps:"#963e34",Battle:"#855330",Rest:"#23655a"};
  const tiles=plan.rows.map((row,y)=>Array.from(row,(v,x)=>{
    if(v!==".")return "";
    const tile={x,y};
    const c=plan.chambers.find(c=>insideRect(tile,c.rect));
    if(c)return rooms.has(c.id)?colors[c.type]:"";
    return roads.some(rect=>insideRect(tile,rect))?"#967859":"";
  }));
  for(const [y,row] of tiles.entries()){
    for(let x=0;x<row.length;){
      const color=row[x],start=x++;
      while(row[x]===color)x++;
      if(color)paths.set(color,(paths.get(color)||"")+"M"+start+" "+y+"h"+(x-start)+"v1H"+start+"Z");
    }
  }
  const known=o=>tiles[Math.floor(o.y)]?.[Math.floor(o.x)];
  const icon=(o,color,r=1.4)=>`<circle cx="${o.x}" cy="${o.y}" r="${r}" stroke="#23171c" stroke-width=".55" fill="${color}"/>`;
  const details=[];
  for(const o of room.obstacles.filter(known))details.push(icon(o,"#362526",.85));
  for(const h of room.emitters.filter(known))if(!story.get(h.off))details.push(icon(h,"#ff6752",1));
  for(const c of plan.carts.filter(known))if(!story.get(c.off))details.push(`<path d="M${c.x} ${c.y}H${c.end}" stroke="#ff6752" stroke-width="1"/>`);
  for(const o of plan.fixtures.filter(known)){
    if(o.kind==="contract" && !story.get(o.flag))details.push(icon(o,"#ffef69",2.3));
    if(o.kind==="point" && story.get("rail_song"))continue;
    if(["chest","pot"].includes(o.kind) && !story.get(o.flag))details.push(icon(o,"#ffbd39"));
    if(["lever","key","glowcap","point","toadstool","crank","hook","wheel","bell","cask"].includes(o.kind) && o.deviceId && !story.get(o.flag))details.push(icon(o,"#9cffd0"));
    if(o.kind==="tap" && !story.get(o.label==="Hop oil"?"smash_hops":"smash_oak"))details.push(icon(o,"#ffbd39"));
    if(o.kind==="stairs")details.push(`<text x="${o.x}" y="${o.y}" font-size="4">${o.label}</text>`);
  }
  for(const g of gates.filter(known))if(g.art==="bars")details.push(`<path d="M${g.x-g.w/2} ${g.y}h${g.w}" stroke="${g.open?"#83ffbc":"#ff6445"}" stroke-width="1.7"/>`);
  for(const n of room.npcs.filter(known))details.push(icon(n,"#e7aaff"));
  const scale=Math.min(123/plan.rows.length,183/plan.rows[0].length);
  return `<svg viewBox="0 0 300 138" role="img" aria-label="${room.name} explored map" style="display:block;width:100%;font-size:7px">
    <g transform="translate(${(193-plan.rows[0].length*scale*1.18)/2} 7) scale(${scale*1.18} ${scale})">
      ${Array.from(paths,([color,d])=>`<path fill="${color}" stroke="${color}" stroke-width=".15" d="${d}"/>`).join("")}
      <g text-anchor="middle" fill="#fff6d9" stroke="#20150f" stroke-width="1" paint-order="stroke" font-size="3.2">
        ${details.join("")}
        ${seen.map(({rect:[l,t,r,b],label,type})=>`<text x="${(l+r)/2}" y="${type==="Gallery"?(t+b)/2+1:t+3.5}">${label}</text>`).join("")}
      </g>
      ${icon(player,"#ffffff",2)}
    </g>
    <g transform="translate(200 14)" fill="#ffe6bf">
      <text font-size="9">${room.name}</text>
      <text y="13">${seen.length} / ${plan.chambers.length} explored</text>
      <text y="26" fill="#fff">${current?current.challenge?.title ?? (current.type+" · "+current.label):"Passage"}</text>
      ${["You","Unopened loot","Switch or key","Live trap","Regular","Objective"].map((s,i)=>`<circle cx="2" cy="${40+i*12}" r="2.5" fill="${["white","#ffbd39","#9cffd0","#ff6752","#e7aaff","#ffef69"][i]}"/><text x="10" y="${42+i*12}">${s}</text>`).join("")}
      <text y="118">Deaths　${Number(story.get("smash_deaths"))}</text>
    </g></svg>`;
}
