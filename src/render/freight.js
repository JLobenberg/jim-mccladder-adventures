import { drawGulf, grille } from "./witnessRoad.js";
import { paintTrials } from "./malt.js";
import { paintGuild, paintNetworks } from "./guild.js";
import { keepMasonry, keepMarks, keepFixture } from "./blackthorn.js";
import { pipeSources, outletOpen } from "./pipeEffects.js";
import { gateArt } from "./gateArt.js";
import {paintCaskFloor} from "./casks.js";
import {paintBrawlFloor} from "./kegmaster.js";
import {INN_KINDS,createInnFloor} from "./inn.js";
import {HOUSE_KINDS,createHouseFloor,paintOldRoad} from "./house.js";
import {insideRect,cartPose} from "../sim/freight.js";
import {artFrame,decodeFloorImage} from "./underworksArt.js";
import {cellHash,neighbourMask} from "./terrain.js";

function image(url) {
  const img=new Image();
  img.src=url;
  return img;
}
const underkeep=name=>"./assets/art-staging/dark-dungeon-starter/underkeep-"+name+".png";
const trap=name=>"./assets/art-staging/dungeon-trap-kit/"+name+".png";

export async function paintMasonry(ctx,plan,kit) {
  const tiles=["floor-a","floor-b","floor-c","wall-repeat","wall-left-end","wall-right-end"].map(n=>image(underkeep(n)));
  const atlas=image("./assets/art-staging/environmental-batch-5/tiles/cellar-atlas.png");
  await Promise.all([...tiles,atlas].map(decodeFloorImage));
  const decor=plan.smashTheme && image("./assets/sprites/smash/"+plan.smashTheme+".png");
  if(decor) await decodeFloorImage(decor);
  const inlays=plan.job && image("./assets/sprites/smash/inlays.png");
  if(inlays)await decodeFloorImage(inlays);
  const trim=plan.job && ["ransom","bell","well","yeast"].indexOf(plan.job.id);
  const {rows,repeat}=plan;
  const grid={w:rows[0].length,h:rows.length,cells:rows};
  const corners=[[3,1,-1,"ne"],[6,1,1,"se"],[12,-1,1,"sw"],[9,-1,-1,"nw"]];
  ctx.fillStyle="#111217";
  ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++){
      const seed=repeat?cellHash(x%repeat[0],y%repeat[1]):cellHash(x,y);
      if(row[x]===".") {
        const chamber=plan.chambers.find(c=>insideRect({x,y},c.rect));
        const band=plan.finishes?.[chamber?.id];
        const border=chamber && (x===chamber.rect[0]+1 || x===chamber.rect[2]-2 ||
          y===chamber.rect[1]+1 || y===chamber.rect[3]-2);
        if(!chamber || (band!==undefined && !border) || seed%29===1){
          ctx.drawImage(atlas,(seed%4)*16,16*(band??3),16,16,x*16,y*16,16,16);
          ctx.fillStyle="#15152755";ctx.fillRect(x*16,y*16,16,16);
        } else ctx.drawImage(tiles[seed%3],x*16,y*16);
        if(inlays && border && !chamber.secret){
          const [l,t,r,b]=chamber.rect;
          const across=y===t+1 || y===b-2, along=x===l+1 || x===r-2;
          if(x>l && y>t && x<r-1 && y<b-1){
            ctx.globalAlpha=.52;
            ctx.drawImage(inlays,16*(across&&along?2:across?0:1),16*trim,16,16,x*16,y*16,16,16);
            ctx.globalAlpha=1;
          }
        }else if(border && seed%4===1) {
          ctx.fillStyle="#a88458";ctx.fillRect(x*16+7,y*16+7,2,2);
        }
        if(row[x-1]==="#" || row[x+1]==="#" || rows[y-1]?.[x]==="#"){
          ctx.fillStyle="#080a104f";ctx.fillRect(x*16,y*16,16,16);
        }
      } else if(rows[y+1]?.[x]==="."){
        const index=row[x-1]==="."?4:row[x+1]==="."?5:3;
        ctx.drawImage(tiles[index],x*16,y*16-16);
      } else {
        const mask=neighbourMask(grid,x,y,"#");
        if(mask!==15 && x && y && x<grid.w-1 && y<grid.h-1) kit.draw(ctx,"wall-cap-"+String(mask).padStart(2,"0"),x*16,y*16);
        for(const [bits,dx,dy,side] of corners) {
          if((mask&bits)!==bits || rows[y+dy]?.[x+dx]!==".") continue;
          if(mask===15) kit.draw(ctx,"wall-cap-15",x*16,y*16);
          kit.draw(ctx,"wall-inner-"+side,x*16,y*16);
        }
      }
    }
  });
  for(const c of plan.chambers) {
    const [l,t,r,b]=c.rect;
    const light=ctx.createRadialGradient((l+r)*8,(t+b)*8,4,(l+r)*8,(t+b)*8,Math.max(r-l,b-t)*9);
    const accent=plan.smashTheme==="grove"?"#19cb9950":plan.smashTheme==="foundry"?"#ec612644":null;
    light.addColorStop(0,accent || (plan.number===2 && !plan.wild?"#32938926":"#ffbf6726"));
    light.addColorStop(1,"#0a07142e");
    ctx.fillStyle=light;
    for(let y=t;y<b;y++) for(let x=l;x<r;x++) if(rows[y][x]===".") ctx.fillRect(x*16,y*16,16,16);
  }
  if(plan.keep) keepMasonry(ctx,plan);
  if(plan.house) paintOldRoad(ctx,plan,kit);
  if(decor) for(const {rect:[l,t,r,b]} of plan.chambers) {
    // Room corners stay outside approach lanes and the cart tracks.
    for(const [x,y] of [[l+1,b-3],[r-3,t+1],[l+1,t+1]]){
      if(plan.job && x===r-3)continue;
      if(rows[y][x]!=="." )continue;
      const glow=ctx.createRadialGradient(x*16+16,y*16+16,2,x*16+16,y*16+16,48);
      glow.addColorStop(0,plan.smashTheme==="grove"?"#68ffe98a":"#ff99008a");
      glow.addColorStop(1,"#00000000");
      ctx.fillStyle=glow;
      ctx.fillRect(x*16-32,y*16-32,96,96);
      ctx.drawImage(decor,x*16,y*16);
    }
  }
  // Paint shallow roots into the ground pass once, below actors and props.
  for (const [x,y] of plan.roots || []) {
    const seed=cellHash(x,y);
    for (const [width,color] of [[5,"#21151c"],[3,"#67462e"],[1,"#ad7641"]]) {
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.beginPath();
      for (const dir of [-1,0,1]) {
        const dx=dir*(10+seed%9)+(seed%13)-6, depth=31+((seed+dir*7)%21);
        ctx.moveTo(x*16,y*16-22);
        for(let i=1;i<=5;i++) {
          const bend=cellHash(x+i,y+dir)%9-4;
          const u=x*16+Math.round(dx*i/3)+bend;
          const v=y*16-22+Math.round(i*depth/5);
          ctx.lineTo(u,v);
          if(i===3) {
            ctx.lineTo(u+dx,v+7);
            ctx.lineTo(u+dx+3,v+14);
            ctx.moveTo(u,v);
          }
        }
      }
      ctx.stroke();
    }
  }
  if(plan.bridge) {
    const {x,y,w,h}=plan.bridge;
    for(let j=0;j<h;j++) for(let i=-5;i<w+5;i++) {
      const side=i<0||i>=w;
      const tile=side?(j===0?"pit-n":j===h-1?"pit-s":"pit-center"):"stone-bridge-ns";
      kit.draw(ctx,tile,(x+i)*16,(y+j)*16);
    }
    for(const left of [x-3,x+w+1]) kit.draw(ctx,"stone-parapet",left*16,(y+h)*16);
  }
  for(const cart of plan.carts) {
    const rail=image(trap("trap-rail")); await decodeFloorImage(rail);
    for(let x=cart.x-1;x<cart.end;x+=2) ctx.drawImage(rail,x*16,cart.y*16-8);
  }
}

// Only upload the nearby animated machinery, never a whole floor per tick.
export function freightLayer(room,ctx,kit) {
  const committee=room.guild && image("./assets/sprites/guild/committee.png");
  const pipes=pipeSources(room);
  const {plan}=room;
  const paintInn=room.inn && createInnFloor(room,kit,paintMasonry);
  const paintHouse=room.house && createHouseFloor(room);
  const sources=new Map();
  for(const o of plan.fixtures) if(o.kind==="vent")
    sources.set(o,pipes.find(p=>p.x===o.x && p.y===o.y));
  const art=Object.fromEntries(["trap-carriage-idle","trap-carriage-armed-a","trap-carriage-armed-b",
    "trap-carriage-reset","trap-shutoff-off","trap-shutoff-on"].map(n=>[n,image(trap(n))]));
  for(const control of ["lever","wheel","crank"]) for(const state of ["","-open"]) {
    const id="brewery-"+control+state;
    art[id]=image("./assets/art-staging/environmental-batch-5/props/"+id+".png");
  }
  if(plan.discoveryOnly)for(const id of ["prize","teeth","chime","sidings","fairy-caps","fittings","spore-bed"])
    art[id]=image("./assets/sprites/smash/"+id+".png");
  if(plan.job)art.contract=image("./assets/sprites/smash/job-"+plan.job.id+".png");
  function strip(id,index,w,h,x,y){
    if(art[id]?.naturalWidth)ctx.drawImage(art[id],index*w,0,w,h,x,y,w,h);
  }
  const ink="#1b191e",brass="#d78a38",shine="#ffe09a",live="#71ffe1",wood="#734228";
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
  function line(x,y,X,Y,c,w=2) {
    const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
    for(let i=0;i<=n;i++) box(x+(X-x)*i/n-w/2,y+(Y-y)*i/n-w/2,w,w,c);
  }
  function ring(x,y,r,c,w=2) {
    for(let i=0;i<r*7;i++) box(x+r*Math.sin(i/r),y+r*Math.cos(i/r),w,w,c);
  }
  function stamp(name,x,y) {
    const img=art[name];
    if(img.naturalWidth) ctx.drawImage(img,x-img.width/2,y-img.height);
  }
  function label(s,x,y) {
    ctx.font="bold 10px monospace";ctx.textAlign="center";
    box(x-s.length*3-3,y-10,s.length*6+6,13,ink);
    ctx.fillStyle=shine;ctx.fillText(s,x,y);
  }
  function emblem(kind,x,y,on) {
    const metal=on?live:shine;
    if(kind==="valve") {
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        line(x,y,x+12*Math.cos(a),y+12*Math.sin(a),brass,2);
      }
      ring(x,y,12,metal);
      line(x,y,x+(on?8:-8),y-8,metal,4);
    } else if(kind==="balance") {
      box(x-1,y-9,3,18,brass);line(x-10,y+(on?0:-4),x+10,y+(on?0:4),metal);
      for(const i of [-1,1]) box(x+i*10-4,y+(on?0:i*4)+3,9,3,metal);
    } else {
      ring(x,y,8,metal);ring(x,y,5,brass);box(x-2,y-2,5,5,on?live:ink);
    }
  }
  // Inlaid at native floor resolution. Each hand reads the actual gate signal.
  function clockFace({x,y,hands,complete},flags,frame) {
    x*=16; y*=16;
    const lit=complete && flags[complete];
    for(const [radius,col,width] of [[67,ink,4],[66,brass,2],[61,wood,2],[49,ink,3],[48,brass,1],[24,wood,2]])
      ring(x,y,radius,col,width);
    for(let i=0;i<60;i++){
      const dx=Math.sin(i*Math.PI/30),dy=-Math.cos(i*Math.PI/30);
      const major=i%5===0;
      line(x+dx*60,y+dy*60,x+dx*(major?51:58),y+dy*(major?51:58),major?shine:brass,major?3:1);
      if(major){
        const X=x+dx*66,Y=y+dy*66;
        box(X-3,Y-3,7,7,ink);box(X-2,Y-2,5,5,lit?live:brass);box(X-1,Y-1,2,2,shine);
      }
    }
    for(const {dx,dy,flag} of lit ? [{dx:0,dy:-1,flag:complete}] : hands){
      const at=(d,s)=>[x+dx*d-dy*s,y+dy*d+dx*s];
      const on=flags[flag], color=on?live:wood;
      line(x,y,...at(44,0),ink,7);
      line(x,y,...at(44,0),color,3);
      for(const sign of [-1,1]){
        line(...at(44,0),...at(34,sign*7),ink,6);
        line(...at(44,0),...at(34,sign*7),color,3);
        if(on && (!complete || lit)) line(...at(80,0),...at(73,sign*6),frame%16<8?live:shine,3);
      }
    }
    ring(x,y,10,ink,4);ring(x,y,10,brass);ring(x,y,6,lit?live:shine,3);
    if(lit) label("XIII",x,y+34);
  }
  const broken=new Map();
  const {doors}=plan;
  const draw=(name,x,y,time)=>kit.draw(ctx,name,x,y,time);
  function torch(x,y,on,tick) {
    if(on) {
      const glow=ctx.createRadialGradient(x,y-16,1,x,y-16,38);
      glow.addColorStop(0,"#ffab395c");glow.addColorStop(1,"#ed902300");
      ctx.fillStyle=glow;ctx.fillRect(x-38,y-54,76,76);
    }
    draw(on?"torch-loop":"torch-unlit",x,y,tick);
  }
  const symbols={wl_stone:"warden-seal-world",wl_flame:"ancient-brass-component-world",wl_echo:"wheel-emblem-world"};
  const glyph={vessel:"barrel-small-intact",stone:"warden-seal-world",echo:"wheel-emblem-world"};
  let last=-1,lastSignals="",activation;
  function engraved(points) {
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i-1].map(v=>v*16),[X,Y]=points[i].map(v=>v*16);
      line(x,y,X,Y,ink,5);line(x,y,X,Y,"#ae8450",2);
    }
  }
  return (snap,mesh)=>{
    const frame=Math.floor(snap.tick/4);
    const crossing=plan.carts.some(c=>Math.abs(snap.player.y-c.y)<10 && Math.abs(snap.player.x-c.x)<27);
    // Track edges even off camera. A restored broken cask starts as debris.
    let bursting=false;
    for(const g of snap.gates) if(g.art==="barrel") {
      if(!g.open) broken.set(g.id,null);
      else if(broken.get(g.id)===null) broken.set(g.id,snap.tick);
      const start=broken.get(g.id);
      if(start!=null && artFrame(kit.defs["barrel-break-fx"],snap.tick-start)!==null) bursting=true;
    }
    const running=plan.fixtures.some(o=>o.size && o.kind==="wheel" && snap.mechanisms[o.flag] &&
      Math.abs(o.x-snap.player.x)<24 && Math.abs(o.y-snap.player.y)<16);
    const sample=room.bouts||crossing||running||bursting||snap.brawl?.awake||snap.porter?.awake||snap.inn?.struck||(snap.inn && snap.inn.angle%1)?snap.tick:frame*4;
    // A shutoff or boss threshold can change between four-tick animation samples.
    const signals=pipes.length ? pipes.map(p=>+outletOpen(p,snap)).join("") :
      plan.wild ? snap.mechanismVersion : "";
    if(last===sample && signals===lastSignals && !snap.daylight) return;
    if(plan.wild && snap.mechanisms.wl_bound && activation===undefined) activation=last<0?-100:snap.tick;
    lastSignals=signals;
    last=sample;
    const f=snap.mechanisms, W=ctx.canvas.width,H=ctx.canvas.height;
    const cx=Math.round(snap.player.x),cy=Math.round(snap.player.y);
    mesh.position.set(cx,.04,cy);
    ctx.setTransform(1,0,0,1,W/2-cx*16,H/2-cy*16);
    ctx.clearRect(cx*16-W/2,cy*16-H/2,W,H);
    const near=(x,y)=>Math.abs(x-cx)<W/32+5 && Math.abs(y-cy)<H/32+5;
    if(plan.chasm) drawGulf(ctx,snap,draw,box);
    if(plan.prison) {
      if(!f.cell_key){
        // Scored into the floor beside the bunk, clear of the sleeper and HUD.
        const x=18.45*16,y=26.65*16;
        for(const [color,width] of [["#271a1a",4],["#ffe0a1",2]]){
          line(x-22,y+4,x,y,color,width);
          line(x-8,y-5,x,y,color,width);
          line(x-6,y+8,x,y,color,width);
        }
        label("SPARE",15.75*16,27.2*16);
      }
      for(const x of [7,13,23])for(let j=0;j<4;j++)box(16*x+3*j,16*22-6,1,7,"#d0bb8e");
      for(const x of [7,13,23])line(x*16-1,22*16,x*16+11,22*16-6,"#e0cba1",1);
    }
    if(plan.keep) keepMarks(ctx,room,snap,near,{box,line,ring});
    if(plan.clock && near(plan.clock.x,plan.clock.y)) clockFace(plan.clock,f,frame);
    if(plan.organ) paintNetworks([plan.organ],[],snap,near,box,line);
    if(room.dungeon?.id==="smash") for(const {challenge:q} of plan.chambers) {
      if(!q || !near(q.x,q.y) || f[q.id+"loot"])continue;
      label(f[q.open]?"OPEN":"BONUS",(q.x+5)*16,(q.y-5)*16-20);
      label("?",(q.x-5)*16,(q.y-5)*16-23);
    }
    if(room.bouts) paintTrials(room,snap,near,{box,line,ring,label});
    if(room.guild) paintGuild(ctx,room,snap,draw,near,committee,box,line);
    if(room.casks) paintCaskFloor(ctx,room,snap,draw,near);
    if(paintInn) paintInn(ctx,snap,draw,near);
    if(paintHouse) paintHouse(ctx,snap,draw,near);
    if(room.brawl) paintBrawlFloor(ctx,room,snap,draw);
    // Bronze grooves show the full neighbourhood, even while dormant.
    // Each lamp colours its own half. A complete path glows end to end.
    for(const w of plan.wicks || []) {
      if(!near(w.x,w.y))continue;
      const ids=Object.keys(w.initial);
      if(w.when && !f[w.done]) {
        const missing=["stone","flame"].filter(key=>!f["wl_"+key]);
        if(missing.length) label("NEEDS "+missing.join(" + ").toUpperCase(),w.x*16,w.y*16+24);
      }
      const door=room.gates.find(g=>g.openWhen===w.done);
      if(door) {
        const y=door.y*16+21;
        ids.forEach((id,i)=>{
          const x=door.x*16+(i-(ids.length-1)/2)*10;
          box(x-4,y-4,9,9,ink);
          box(x-2,y-2,5,5,f[w.done]?live:f[id]?shine:wood);
        });
      }
      for(const [a,b] of w.edges){
        const [x,y]=w.points[a], [X,Y]=w.points[b];
        engraved([w.points[a],w.points[b]]);
        for(const i of [a,b])if(f[ids[i]])
          line(w.points[i][0]*16,w.points[i][1]*16,(x+X)*8,(y+Y)*8,f[w.done]?live:shine,2);
        ring((x+X)*8,(y+Y)*8,3,ink);
        ring((x+X)*8,(y+Y)*8,2,f[w.done]?live:brass);
      }
      w.points.forEach(([x,y],i)=>{
        ring(x*16,y*16,10,ink,3);
        ring(x*16,y*16,9,f[w.done]?live:f[ids[i]]?shine:brass);
      });
    }
    for(const path of plan.links || []) engraved(path);
    for(const [path,points] of plan.pipes) {
      const active=path.every((n,i)=>Number(f[plan.circuit.nodes[i]]||0)===n);
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1].map(v=>v*16),[X,Y]=points[i].map(v=>v*16);
        if(Math.min(x,X)>cx*16+W/2+8 || Math.max(x,X)<cx*16-W/2-8 ||
           Math.min(y,Y)>cy*16+H/2+8 || Math.max(y,Y)<cy*16-H/2-8) continue;
        line(x,y,X,Y,ink,8);line(x,y,X,Y,brass,6);line(x,y,X,Y,active?"#198885":wood,4);
        const d=Math.hypot(X-x,Y-y);
        for(let k=8;k<d;k+=16) draw(x===X?"pipe-ns":"pipe-ew",x+k*(X-x)/d-8,y+k*(Y-y)/d-8);
        if(active) line(x,y,X,Y,"#136663",4);
        if(active) for(let k=frame*2%16;k<d;k+=16) box(x+k*(X-x)/d-1,y+k*(Y-y)/d-1,3,3,live);
      }
    }
    for(const g of snap.gates) if(near(g.x,g.y)) {
      if (gateArt(room, g)) continue; // Both states have dedicated meshes.
      const x=g.x*16,y=g.y*16;
      if(g.art==="grille" && !g.open)grille(box,x,y,g.w);
      else if(g.art==="barrel" && g.open) {
        draw("barrel-small-destroyed",x,y+8);
        if(broken.has(g.id)) draw("barrel-break-fx",x,y+8,snap.tick-broken.get(g.id));
      } else if(doors[g.id]) {
        const name="door-"+doors[g.id]+(g.open?"-open":"-closed");
        const {size:[w,h],overlaySockets}=kit.defs[name];
        for(let n=0;n<(g.w*16-w)/2;n+=8) for(const sign of [-1,1]) {
          const left=x+sign*(w/2+n+4)-4;
          box(left,y-10,8,18,ink);
          box(left,y-9,8,15,"#454755");
          box(left,y-9,8,2,"#697884");
        }
        draw(name,x,y+8);
        if(g.id==="stoneVault") for(const dir of [-1,1]) {
          const lit=dir<0?f.wl_handle:f.wl_weight;
          box(x+dir*15-6,y-54,12,12,ink);box(x+dir*15-4,y-52,8,8,lit?shine:wood);
          if(lit) box(x+dir*15-2,y-50,4,4,"#fffada");
        }
        overlaySockets?.forEach(([sx,sy],i)=>{
          const key=i?"wheel":"hook";
          draw("emblem-"+key+(f["uw_"+key]?"-active":"-inactive"),x-w/2+sx+8,y+8-h+sy+16);
        });
      } else if(g.id==="stoneGrille") {
        for(let dx=-22;dx<=22;dx+=7) {
          box(x+dx,y-30,4,38,ink);
          box(x+dx+1,y-30,2,37,"#78808b");
        }
        for(const dy of [-30,3]) box(x-24,y+dy,48,4,ink);
      } else if(g.id==="seam") {
        draw(g.open?"cracked-wall-breached":"cracked-wall-intact",x,y+8);
      } else if(g.id==="library") {
        draw("secret-bookshelf-"+(g.open?"open":"closed"),x,y+8);
      } else if(g.art==="bars" && g.w>g.h && !g.open) {
        for(let i=0;i<g.w;i++) draw("wall-cap-10",x-g.w*8+16*i,y-8);
      } else if(g.art==="bars" && !g.open) {
        if (plan.reinforcedBars) {
          box(x-6,y-g.h*8,12,g.h*16,ink);
          for(const dx of [-5,4]) box(x+dx,y-g.h*8,2,g.h*16,brass);
        }
        for(let n=-g.h*8;n<g.h*8;n+=16) draw("chain-vertical",x-8,y+n);
      }
    }
    for(const o of plan.fixtures) {
      if(!near(o.x,o.y) || (o.revealWhen && !f[o.revealWhen])) continue;
      const x=o.x*16,y=o.y*16,k=o.kind,on=f[o.flag];
      if(k==="elbow" && plan.organ) continue;
      if(o.label && (k==="socket" || k==="note")) label(o.label,x,y+(k==="socket"?20:-21));
      if(plan.keep && keepFixture(ctx,k,x,y,on,snap.tick,{box,line,ring,draw})) continue;
      if(plan.chasm && ["bell","wheel","hook"].includes(k))label(k.toUpperCase(),x,y-(k==="bell"?46:28));
      if(k==="desk" || k==="bridge" || k==="handbell" || INN_KINDS.has(k) || (!plan.prison && HOUSE_KINDS.has(k))) continue;
      if(k==="pennant"){
        strip("contract",12+Math.floor(frame/4)%4,32,40,x-16,y-27);
        continue;
      }
      if(k==="contract"){
        const pose=on?3:[0,1,2,1][Math.floor(frame/3)%4];
        strip("contract",plan.job.index*4+pose,32,40,x-16,y-31);
        if(!on)label("Job",x,y-34);
        continue;
      }
      if(k==="pot"){
        const idx=on?5:f[plan.arena.flag]?1+Math.floor(frame/2)%4:0;
        strip("prize",idx,32,32,x-16,y-24);
        continue;
      }
      if(k==="point"){
        const n=Number(o.deviceId.at(-1));
        const bits=f.rail_song?15:(typeof f.rail_track==="number"?f.rail_track:plan.siding.start);
        const straight=bits & (1<<n);
        strip("sidings",(straight?2:0)+Math.floor(frame/3)%2,48,32,x-24,y-22);
        label((n+1)+(straight?" =":" /"),x,y+24);
        continue;
      }
      if(k==="glowcap" || k==="toadstool"){
        const index=["Moon","Sun","Leaf","Star","Amber","Violet","Jade"].indexOf(o.label);
        if(k==="glowcap" && on)continue;
        const lit=k==="glowcap" || on;
        strip("fairy-caps",index*2+(lit?Math.floor(frame/3)%2:0),32,32,x-16,y-24);
        label(on?"* "+o.label:o.label,x,y-26);
        continue;
      }
      if(k==="tap" && plan.discoveryOnly){
        const oak=o.label==="Bog oak",owned=oak?f.smash_oak:f.smash_hops;
        strip("fittings",(oak?3:0)+(owned?2:Math.floor(frame/4)%2),32,32,x-16,y-24);
        label(owned?"Fitted":oak?"+2 Guard":"+1 Blast",x,y-29);
        continue;
      }
      if(k==="spike"){
        strip(plan.smashTheme==="grove"?"spore-bed":"teeth",on?5:0,32,40,x-16,y-26);
        continue;
      }
      if(k==="pipeSocket") {
        if(!on) draw("pressure-outlet-closed",x,y+8);
      } else if(k==="keySlot") {
        if(on) draw("lift-seal-pedestal-empty",x,y+8);
      } else if(k==="crank") stamp("brewery-crank"+(on?"-open":""),x,y+8);
      else if(k==="inscription") label(o.label,x,y);
      else if(k==="tally") {
        // Two pairs of cuts in the brass trim, above the inspecting player's head.
        box(x-13,y-32,26,15,ink);
        box(x-12,y-31,24,13,brass);
        box(x-11,y-30,22,11,shine);
        draw("scratched-mark",x-13,y-34);
        draw("scratched-mark",x-4,y-34);
      } else if(k==="engraving") draw("warden-floor-centerpiece",x-32,y-32);
      else if(k==="westMark") {
        if(!on) draw("thick-wall-block",x,y+8);
        draw("hook-emblem-world",x,y-6);
      }
      else if(k==="signStone") draw("warden-seal-world",x,y);
      else if(k==="signFlame") draw("ancient-brass-component-world",x,y);
      else if(k==="signEcho") draw("wheel-emblem-world",x,y);
      else if(k==="fallen") draw("broken-wall-end",x,y+20);
      else if(k==="brokenPillar") draw("broken-wall-end",x,y);
      else if(k==="alcove") draw("recessed-alcove",x,y);
      else if(k==="portal") {
        draw("monumental-gateway-"+((plan.chasm?f.span:f.wild_guard)?"activated":"closed"),x,y+8);
        if(snap.daylight) {
          const t=snap.daylight;
          kit.draw(ctx,"monumental-gateway-open",x,y+8,0,t);
          const light=ctx.createRadialGradient(x,y-10,1,x,y-10,100*t+1);
          light.addColorStop(0,"#fffbe0");light.addColorStop(1,"#ffd78300");
          ctx.fillStyle=light;ctx.fillRect(x-100,y-110,200,200);
        }
      } else if(k==="shortcut") {
        draw("recessed-alcove",x,y+8);
        if(f.wl_echo) draw("wheel-emblem-world",x,y-4);
        else draw("chain-vertical",x-8,y-18);
      } else if(k==="rest") {
        ring(x,y,13,ink,5);ring(x,y,12,brass);ring(x,y,8,live,3);
        box(x-2,y-6,4,13,shine);box(x-6,y-2,13,4,shine);
      } else if(k==="chime") {
        const key=o.flag.slice("wl_chime_".length);
        draw("warden-seal-plinth-"+(on?"activated":"empty"),x,y+8);
        if(key==="flame") torch(x,y-19,true,snap.tick);
        else draw(glyph[key],x,y-21);
        label(key.toUpperCase(),x,y-50);
      } else if(k==="books") draw(on?"secret-bookshelf-open":"secret-bookshelf-closed",x,y+8);
      else if(k==="resonant") draw("load-bearing-pillar",x,y+8);
      else if(k==="tablet") draw("warden-seal-plinth-empty",x,y+8);
      else if(k==="bowl") {ring(x,y,8,ink,4);ring(x,y,6,wood);}

      else if(k==="sack") draw(on?"satchel-open":"satchel-closed",x-12,y-12);
      else if(k==="hint") {
        draw("concealed-chain-trace",x-14,y-29);
        if(!on) draw("protruding-lever-tip",x-8,y-20);
        draw("hook-emblem-world",x,y-42);
        draw("scratched-mark",x-8,y+21);
      } else if(k==="bottle") {
        draw("cracked-wall-intact",x,y+8);
        box(x-2,y-17,4,6,brass);box(x-4,y-11,8,10,brass);box(x-2,y-9,4,5,wood);
      } else if(k==="socketWild" || k==="relic") {
        const lit=k==="relic"?!on:!!f.wl_bound;
        if(k==="socketWild" && o.flag==="wl_stone" && lit) draw("warden-guardian-statue",x,y-16);
        if(k==="socketWild") {
          const index=["wl_stone","wl_flame","wl_echo"].indexOf(o.flag);
          torch(x-23,y,lit && snap.tick-activation>=index*13,snap.tick);
          label(["STONE","FLAME","ECHOES"][index],x,y+22);
        }
        draw("warden-seal-plinth-"+(lit?"activated":"empty"),x,y+8);
        if(k==="socketWild" || lit) {
          // Collected seals hover over empty sockets until Jim places all three.
          ctx.globalAlpha=lit?1:on ? .8 : .23;
          draw(symbols[o.flag],x,y-(on && !lit?30:21));
          ctx.globalAlpha=1;
        }
      } else if(k==="brazier") torch(x,y+8,on,snap.tick);
      else if(k==="chest") {
        if(!on && ["uw_pool_chest","uw_vault"].includes(o.flag))
          draw("reservoir-treasure-"+(f.uw_drain?"exposed":"submerged"),x-12,y-16);
      } else if(k==="weight") {
        if(plan.number===3) continue;
        const drop=on?32:0;
        for(let j=-64;j<drop;j+=16) draw("chain-vertical",x-8,y+j);
        draw("suspended-counterweight",x,y+drop+24);
      } else if(k==="sockets") {
        for(let i=0;i<plan.sequence.order.length;i++) {
          const dx=x-24+16*i;
          if(plan.discoveryOnly){strip("chime",i<on?1+frame%4:0,16,16,dx-8,y-75);continue;}
          box(dx-5,y-72,11,10,ink);box(dx-3,y-70,7,6,i<on?(plan.wild?shine:live):wood);
        }
      } else if(k==="stairs") {
        if(o.flag && !on) continue;
        draw(o.label==="Down"?"stone-stair-down":"stone-stair-up",x-16,y-24);
        if(o.label) label(o.label,x,y-26);
      } else if(k==="chain") {
        draw("concealed-chain-trace",x-8,y-10);
        draw("secret-drag-marks",x-16,y+33);
      } else if(k==="lift" && o.flag===room.dungeon.completion) {
        for(let j=0;j<8;j++) for(let i=0;i<8;i++) {
          const v=j===0?"n":j===7?"s":"",u=i===0?"w":i===7?"e":"";
          draw("pit-"+(v&&u?"corner-"+v+u:v||u||"center"),x-64+16*i,y-64+16*j);
        }
        draw("lift-frame-"+(on?"raised":"lowered"),x,y+32);
        draw(on?"freight-lift-platform":"freight-lift-platform-lowered",x-48,y+(on?-20:10));
      } else if(k==="lift") draw("warden-emergency-hoist",x,y+10);
      else if(k==="socket") draw("lift-seal-pedestal-"+(on?"activated":"empty"),x,y+8);
      else if(k==="seal") {
        draw("warden-floor-centerpiece",x-32,y-32);
        draw("warden-seal-plinth-"+(on?"activated":"empty"),x,y+8);
      } else if(k==="vent") {
        const source=sources.get(o);
        const open=source ? outletOpen(source,snap) : !on;
        draw("pressure-outlet-"+(open?"released":"closed"),x,y+8);
      } else if(k==="note") {
        draw(o.deviceId==="uw_diagram"?"engineering-blueprint-world":"dispatch-ledger-world",x,y+8);
      } else if(o.deviceId==="uw_hook" || o.deviceId==="uw_wheel") {
        stamp("brewery-"+(k==="hook"?"lever":"wheel")+(on?"-open":""),x,y+8);
        draw(k+"-emblem-world",x,y-17);
      } else if(o.deviceId==="uw_drain") stamp(on?"brewery-crank-open":"brewery-crank",x,y+8);
      else if(k==="lever") stamp((on || (o.hideWhen && f[o.hideWhen]))?"trap-shutoff-off":"trap-shutoff-on",x,y+8);
      else if(k==="key") {
        if(!on) draw("ordinary-dungeon-key-world",x,y+8);
      } else if(k==="wheel" && o.size) {
        const wheel=o.size===7;
        draw((wheel?"waterwheel":"interlocking-gears")+(on?"-loop":"-idle"),x,y+(wheel?20:0),snap.tick);
        if(plan.number===2) draw("pressure-gauge-"+(on?"pressure":"idle"),x+36,y+10);
      } else if(["hook","wheel","cask","bell"].includes(k)) {
        if(o.scene && k==="hook") draw("barrel-small-intact",x,y+20);
        if(o.scene && k==="wheel") draw("chain-vertical",x-24,y-12);
        if(k==="bell") draw("warden-mechanical-bell",x,y+8);
        else if(k==="cask") draw("barrel-large-intact",x,y+8);
        else draw(k+"-emblem-world",x,y+2);
        box(x-11,y+7,22,3,on?live:brass);
      } else {
        if(k==="balance" && o.control==="weigh") {
          const load=snap.blocks.reduce((v,b)=>v+(b.n===b.steps?b.weight:0),0);
          label(load+" / "+plan.scale.goal,x,y-21);
          line(x-15,y+13,x+15,y+13,ink,4);
          box(x,y+10,2,6,shine);
          box(x+Math.max(-15,Math.min(15,(load-plan.scale.goal)*3)),y+11,3,5,load>plan.scale.goal?"#ff7661":live);
        }
        box(x-12,y-13,25,24,ink);box(x-11,y+8,23,2,on?live:brass);
        if(k!=="cargo") emblem(k,x,y-3,on);
        if(o.label) label(o.label,x,k==="cargo"?y+1:y-21);
      }
    }
    for(const b of snap.blocks || []) if(b.weight) {
      const x=b.x*16,y=b.y*16,w=plan.scale?.units?12:7+b.weight;
      box(x-w,y-10,2*w,18,ink);box(x-w+1,y-9,2*w-2,16,wood);
      for(const n of [-1,1]) box(x+n*(w-3),y-8,2,15,b.weight===6?"#96a7b7":brass);
      label(String(b.weight),x,y+3);
    }
    for(const cart of plan.carts) {
      const at=cartPose(cart,Math.max(0,snap.tick-1),f[cart.off]);
      if(at.warning) for(let i=cart.x;i<=cart.end;i++) box(i*16,cart.y*16-1,7,3,frame%4<2?shine:brass);
      stamp("trap-carriage-"+at.frame,Math.round(at.x*16),at.y*16+8);
    }
    mesh.material.map.needsUpdate=true;
  };
}
