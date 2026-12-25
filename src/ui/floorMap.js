import {smashMap} from "./smashMap.js";
import {insideRect} from "../sim/freight.js";

export function floorMap(story,{room,player,gates}) {
  if(room.plan.discoveryOnly)return smashMap(story,{room,player,gates});
  const {plan}=room, surveyed=story.get(plan.survey || "uw_survey");
  const visible=plan.chambers.filter(c=>story.get(c.visit) || surveyed && !c.secret);
  const known=plan.passages.filter(p=>story.get(p.visit) ||
    surveyed && [p.a,p.b].every(id=>visible.some(c=>c.id===id)));
  // Wide floors shrink to stay clear of the key on the right.
  const scale=Math.min(124/room.bounds.maxY,room.inn ? 184/(1.28*room.bounds.maxX) : Infinity);
  const rect=([x,y,r,b],color)=>`<rect x="${x}" y="${y}" width="${r-x}" height="${b-y}" fill="${color}"/>`;
  const rooms=visible.map(c=>rect(c.rect,story.get(c.visit)?"#906032":"#cdb581")).join("");
  const roads=known.map(p=>p.parts.map(box=>rect(box,story.get(p.visit)?"#96663b":"#cdb581")).join("")).join("");
  const floor=plan.rows.map((row,y)=>Array.from(row.matchAll(/\.+/g),m=>
    "M"+m.index+" "+y+"h"+m[0].length+"v1H"+m.index+"Z").join("")).join("");
  const water=gates.filter(g=>g.art==="water" && !g.open && (visible.some(c=>insideRect(g,c.rect)) || known.some(p=>p.parts.some(b=>insideRect(g,b)))))
    .map(g=>rect([g.x-g.w/2,g.y-g.h/2,g.x+g.w/2,g.y+g.h/2],"#548893")).join("");
  const current=(plan.wild || plan.compactLabels) && player && visible.find(c=>insideRect(player,c.rect));
  const names=visible.map(c=>{
    const [l,t,r,b]=c.rect;
    if(c===current || r-l<8 || b-t<4) return "";
    const outline=story.get(c.visit)?"#664328":"#cdb581";
    return `<text stroke="${outline}" stroke-width="1.4" paint-order="stroke" x="${(l+r)/2}" y="${plan.wild && c.id==="landing"?t+3:(t+b)/2+1}" text-anchor="middle" fill="${story.get(c.visit)?"#fff2c7":"#382613"}" font-size="${plan.wild || plan.compactLabels ? 3.3 : 4.3}">${c.label}</text>`;
  }).join("");
  const stairs=plan.fixtures.filter(o=>o.kind==="stairs" && o.label &&
    visible.some(c=>insideRect(o,c.rect))).map(o=>
      `<text x="${o.x}" y="${plan.wild && o.label==="Up"?o.y+1:o.y}" text-anchor="middle" font-size="4" fill="#fff2c7" stroke="#382613" stroke-width="1" paint-order="stroke">${o.label}</text>`).join("");
  const arch=plan.wild && story.get("wl_echo") && room.interactables.find(i=>i.id==="wl_arch");
  const shortcut=arch?rect([arch.x-1.5,arch.y-1.5,arch.x+1.5,arch.y+1.5],"#73e8a2"):"";
  const locks=gates.filter(g=>g.art==="bars" && g.id!=="stoneGrille" && g.id!=="sump" && (known.some(p=>p.parts.some(b=>insideRect(g,b))) ||
    visible.some(c=>insideRect(g,c.rect)))).map(g=>`<rect x="${g.x-2}" y="${g.y-2}" width="4" height="4" stroke="#382613" fill="${g.open?"#73e8a2":"#b52b24"}"/>`).join("");
  const vault=plan.rootV2 && visible.some(c=>c.id==="vault");
  const routes=plan.rootV2 ? `<g font-size="6.5">
    <text y="-17">W · Rotten Woods</text>
    ${vault?`<text y="-9">N · Hoist ${story.get("root_done")?"up":"locked"}</text>
    <text y="-1">E · Dock ${story.get("nell_ledger")?"open":"locked"}</text>`:""}</g>` : "";
  return `<svg viewBox="0 0 300 138" role="img" aria-label="${room.name} floor map" style="display:block;width:100%;font-size:7px">
    <g transform="translate(11 6) scale(${scale*1.28} ${scale})"><defs><clipPath id="walkable"><path d="${floor}"/></clipPath></defs>
    <g clip-path="url(#walkable)">${roads}${rooms}${water}</g>${names}${locks}${stairs}${shortcut}
    ${player?`<circle cx="${player.x}" cy="${player.y}" r="2.6" fill="#ffe463" stroke="#312116"/>`:""}</g>
    <g transform="translate(204 28)" fill="#ffe3a5">${routes}<text y="${vault?7:0}">${room.name}</text>
    <text y="15">${surveyed?"Dungeon Survey":(room.fighter?"Your sketch":"Jim’s sketch")}</text>
    ${player?`<text y="32">● Gold · ${room.fighter?"You":"Jim"}</text>`:""}<text y="44">■ Brown · visited</text>
    ${surveyed?'<text y="56">■ Sand · unexplored</text>':""}
    <text y="68">■ Red · locked</text><text y="80">■ Green · open</text>${current?`<text y="94">In ${current.label}</text>`:""}</g></svg>`;
}
