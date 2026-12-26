import {roadMedallion} from "./roadMedallion.js";
import { getJson, decodeFloorImage } from "../areaLoad.js";
import {cellHash} from "./terrain.js";
export { decodeFloorImage };

export const packs=["B-architecture","C-interactives","DE-search-secrets","F-machinery","G-landmarks","H-objectives"];
const root="./assets/art-staging/forgotten-underworks/";

// Only V2 loads the manifests. Static tiles must be decoded before the one-shot
// ground pass. Nearby props and sheets are requested on their first use.
export async function loadUnderworksArt(floor,wild=false,chasm=false) {
  const defs={};
  await Promise.all((wild?["A-entrances",...packs]:packs).map(async pack=>{
    const base=root+pack+"/";
    const {assets}=await getJson(base+"manifest.json");
    for(const asset of assets) defs[asset.id.slice(6)]={...asset,url:base+asset.file};
  }));
  // Shared by the labyrinth and Smash. Images load only when a lamp is drawn.
  for(const state of ["loop","unlit"]) {
    defs["torch-"+state]={url:"./assets/art-staging/dark-dungeon-starter/underkeep-torch-"+state+".png",
      size:[16,24],anchor:[8,24],...(state==="loop" && {frames:6,timingMs:100,loop:true})};
  }
  function bitmap(name) {
    const def=defs[name];
    if(!def.image) {
      def.image=new Image();
      def.image.src=def.url;
    }
    return def.image;
  }
  const required = Object.keys(defs).filter(n =>
    (wild && floor === 1 && n.startsWith("monumental-gateway")) ||
    n === "barrel-break-fx" || /^wall-(cap|inner)/.test(n) ||
    (!wild && floor === 2 && n.startsWith("reservoir-")));
  await Promise.all(required.map(n => decodeFloorImage(bitmap(n))));
  if(chasm)for(const kind of ["closed","activated"]){
    const def=defs["monumental-gateway-"+kind];
    def.roadImage=roadMedallion(def.image,kind==="activated");
  }
  function draw(ctx,name,x,y,ticks=0,opening=0) {
    const img=defs[name].roadImage || bitmap(name);
    if(!defs[name].roadImage && !img.naturalWidth) return;
    const def=defs[name], [w,h]=def.frameSize||def.size, [ax,ay]=def.frameAnchor||def.anchor;
    const frame=artFrame(def,ticks);
    if(opening>0) {
      // Reveal the open arch from its centre without stretching the masonry.
      const gap=Math.round(opening*w/2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x-gap,y-ay,2*gap,h);
      ctx.clip();
    }
    if(frame!==null) ctx.drawImage(img,w*frame,0,w,h,x-ax,y-ay,w,h);
    if(opening>0) ctx.restore();
  }
  return {defs,draw};
}

export function artFrame(def,ticks) {
  if(!def.frames) return 0;
  const frame=Math.floor(ticks*1000/(60*def.timingMs));
  return def.loop?frame%def.frames:frame<def.frames?frame:null;
}

export function paintReservoir(ctx,id,dry,art) {
  const {width,height}=ctx.canvas;
  ctx.clearRect(0,0,width,height);
  for(let y=0;y<height;y+=16) for(let x=0;x<width;x+=16) {
    const edge=x===0||y===0||x===width-16||y===height-16;
    const variant=cellHash(x/16,y/16)%9;
    const water=edge?"floor-shallow":variant<2?"water-variation-"+(variant+1):"floor-deep";
    art.draw(ctx,"reservoir-"+(dry?"floor-drained":water),x,y);
    if(edge && dry) art.draw(ctx,"reservoir-waterline-stain",x,y);
    if((id==="pool" && Math.abs(x+8-width/2)<24) || (id==="rc2_sluice" && Math.abs(y+8-height/2)<24))
      art.draw(ctx,"reservoir-walkway-"+(dry?"exposed":"flooded"),x,y);
  }
}

export function cacheSkins(flag) {
  const kind={uw_rations:"supply-sacks",uw_stash:"search-crate",uw_sump:"toolbox",
    uw_supplies:"supply-sacks",uw_foreman_cache:"reinforced-crate"}[flag];
  return kind?[kind+"-closed",kind+"-open"]:null;
}
