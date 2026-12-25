import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { decodePng } from '../../../tools/png.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const read=f=>readFileSync(join(root,f));
const json=f=>JSON.parse(read(f));
const manifest=json('manifest.json'), palette=json(manifest.palette);
const approved=new Set(Object.values(palette.groups).flatMap(g=>Object.values(g)).map(s=>s.toLowerCase().slice(1)));
const pngs={}; const hash=b=>createHash('sha256').update(b).digest('hex');
const px=(p,x,y)=>p.data.subarray((y*p.width+x)*4,(y*p.width+x+1)*4);
function open(f, w, h, opacity){
 const b=read(f), p=decodePng(b); assert.deepEqual([p.width,p.height],[w,h],f+' dimensions');
 let transparent=0, opaque=0, colors=new Set();
 for(let i=0;i<p.data.length;i+=4){
  const a=p.data[i+3];assert.ok(a===0||a===255,f+' partial alpha');
  if(a===255){opaque++;let c=p.data.subarray(i,i+3).toString('hex');assert.ok(approved.has(c),f+' non-palette color '+c);colors.add(c);}
  else {transparent++;assert.equal(p.data.subarray(i,i+3).toString('hex'),'000000',f+' hidden RGB');}
 }
 assert.ok(opaque>0,f+' empty');
 if(opacity==='opaque')assert.equal(transparent,0,f+' expected opaque');
 if(opacity==='decal')assert.ok(transparent>0,f+' expected transparent');
 for(let k=8;k+8<=b.length;){let len=b.readUInt32BE(k),type=b.toString('ascii',k+4,k+8);assert.ok(!['iCCP','gAMA','sRGB','cHRM'].includes(type),f+' embedded color profile');k+=len+12;}
 pngs[f]={width:w,height:h,opaque,transparent,colors:colors.size,sha256:hash(b)};return p;
}
assert.equal(manifest.tileSize,16); assert.equal(manifest.tiles.length,32);assert.equal(manifest.decals.length,12);
const a=open(manifest.atlas.file,64,128,'opaque');
const swatch=open('environment-palette.png',Object.values(palette.groups).flatMap(g=>Object.values(g)).length,1,'opaque');
assert.equal(swatch.width,38);
const cells=new Set(), ids=new Set(), groups={};
for(const t of manifest.tiles){
 assert.match(t.file,/^tiles\/[a-z0-9-]+\.png$/);assert.ok(!ids.has(t.id));ids.add(t.id);
 assert.deepEqual(t.size,[16,16]);assert.ok(t.col>=0&&t.col<4&&t.row>=0&&t.row<8);
 const cell=t.col+','+t.row;assert.ok(!cells.has(cell));cells.add(cell);
 const p=open(t.file,16,16,'opaque');
 for(let y=0;y<16;y++)for(let x=0;x<16;x++)assert.ok(px(p,x,y).equals(px(a,t.col*16+x,t.row*16+y)),t.id+' atlas mismatch');
 (groups[t.edgeGroup]??=[]).push({id:t.id,p});
}
assert.equal(cells.size,32); assert.deepEqual(manifest.base.grass,[[0,0],[1,0],[2,0],[3,0]]);
let adjacentChecks=0;
for(const group of Object.values(groups)){
 for(const first of group)for(const second of group){
  for(let i=0;i<16;i++){
   assert.ok(px(first.p,15,i).equals(px(second.p,0,i)),first.id+' / '+second.id+' E-W edge at '+i);
   assert.ok(px(first.p,i,15).equals(px(second.p,i,0)),first.id+' / '+second.id+' S-N edge at '+i);
   adjacentChecks+=2;
  }
 }
}
for(const d of manifest.decals){
 assert.match(d.file,/^decals\/[a-z0-9-]+\.png$/);assert.ok(!ids.has(d.id));ids.add(d.id);
 assert.deepEqual(d.size,[16,16]);assert.deepEqual(d.anchor,[8,16]);assert.equal(d.blocks,false);
 const p=open(d.file,16,16,'decal');
 for(let j=0;j<16;j++)assert.ok([px(p,0,j),px(p,15,j),px(p,j,0),px(p,j,15)].every(c=>c[3]===0),d.id+' edge clip');
}
const report={status:'PASS',productionPngs:Object.keys(pngs).length,terrainTiles:32,transparentDecals:12,atlasCells:cells.size,edgeGroups:Object.fromEntries(Object.entries(groups).map(([g,ts])=>[g,ts.length])),adjacentBoundaryPixelComparisons:adjacentChecks,partialAlphaPixels:0,nonPalettePixels:0,pngs};
console.log(JSON.stringify(report,null,2));
