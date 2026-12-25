import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { decodePng } from '../../../tools/png.mjs';
import { buildTileGrid, tileFor } from '../../../src/render/terrain.js';

const root=dirname(fileURLToPath(import.meta.url));
const read=f=>readFileSync(join(root,f)),json=f=>JSON.parse(read(f));
const manifest=json('manifest.json'),palette=json(manifest.palette),previous=json('../environmental-batch-2/environment-palette.json');
for(const [group,colors] of Object.entries(previous.groups))assert.deepEqual(palette.groups[group],colors,'Previous palette changed: '+group);
const approved=new Set(Object.values(palette.groups).flatMap(Object.values).map(h=>h.slice(1).toLowerCase()));
const pngs={},sha256=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const px=(p,x,y)=>p.data.subarray((y*p.width+x)*4,(y*p.width+x+1)*4),eq=(a,b,label)=>assert.ok(a.equals(b),label);
const sides={north:{bit:1,coord:i=>[i,0],opposite:'south',start:8,end:2},east:{bit:2,coord:i=>[15,i],opposite:'west',start:1,end:4},south:{bit:4,coord:i=>[i,15],opposite:'north',start:8,end:2},west:{bit:8,coord:i=>[0,i],opposite:'east',start:1,end:4}};
const edge=(p,k,i)=>px(p,...sides[k].coord(i));
const bare=f=>decodePng(read(f));
function open(f,w,h,mode='opaque'){
 const b=read(f),p=decodePng(b);assert.deepEqual([p.width,p.height],[w,h],f+' dimensions');
 let opaque=0,transparent=0,colors=new Set();
 for(let i=0;i<p.data.length;i+=4){
  let a=p.data[i+3],c=p.data.subarray(i,i+3).toString('hex');
  assert.ok(a===0||a===255,f+' partial alpha');
  if(a===255){opaque++;colors.add(c);assert.ok(approved.has(c),f+' off-palette '+c);}
  else{transparent++;assert.equal(c,'000000',f+' hidden RGB');}
 }
 assert.ok(opaque>0,f+' empty');
 if(mode==='opaque')assert.equal(transparent,0,f+' expected opaque');
 if(mode==='mixed')assert.ok(transparent>0,f+' contains expected empty cells');
 for(let k=8;k+8<=b.length;){let len=b.readUInt32BE(k),name=b.toString('ascii',k+4,k+8);assert.ok(!['iCCP','gAMA','sRGB','cHRM'].includes(name),f+' embedded color metadata');k+=len+12;}
 pngs[f]={width:w,height:h,opaque,transparent,colors:colors.size,sha256:sha256(b)};return p;
}
function atlasMatch(tile,atlas,col,row,label){for(let y=0;y<16;y++)for(let x=0;x<16;x++)eq(px(tile,x,y),px(atlas,col*16+x,row*16+y),label+' atlas mismatch')}
assert.equal(manifest.tileSize,16);assert.equal(manifest.tiles.length,24);
assert.deepEqual(manifest.baseAtlas.size,[64,96]);assert.equal(manifest.baseAtlas.padding,0);
const a=open(manifest.baseAtlas.file,64,96),palColors=Object.values(palette.groups).flatMap(Object.values),sw=open('environment-palette.png',palColors.length,1);
palColors.forEach((h,i)=>assert.equal(px(sw,i,0).subarray(0,3).toString('hex'),h.slice(1).toLowerCase(),'palette swatch'));
const ids=new Set(),cells=new Set(),bases={},groups={};
for(const t of manifest.tiles){
 assert.ok(!ids.has(t.id));ids.add(t.id);assert.deepEqual(t.size,[16,16]);assert.ok(t.opaque&&t.walkable);
 assert.ok(t.col>=0&&t.col<4&&t.row>=0&&t.row<6);const cell=t.col+','+t.row;assert.ok(!cells.has(cell));cells.add(cell);
 const p=open(t.file,16,16);atlasMatch(p,a,t.col,t.row,t.id);bases[t.id]=p;(groups[t.edgeGroup]??=[]).push([t.id,p]);
}
assert.equal(cells.size,24);
let baseEdgeComparisons=0;
for(const group of Object.values(groups))for(const [aid,a] of group)for(const [bid,b] of group)for(let i=0;i<16;i++){
 eq(edge(a,'east',i),edge(b,'west',i),aid+'/'+bid+' E-W');eq(edge(a,'south',i),edge(b,'north',i),aid+'/'+bid+' N-S');baseEdgeComparisons+=2;
}
// The medallion is fixed 2x2, not a family of freely interchangeable tiles.
const ornament=manifest.ornament,med=open(ornament.file,32,32);assert.equal(ornament.blocks,false);assert.equal(ornament.quadrants.length,4);
const flag=bases['courtyard-flagstone-a'];let ornamentExternalComparisons=0;
for(const q of ornament.quadrants){
 assert.ok(!ids.has(q.id));ids.add(q.id);assert.deepEqual(q.size,[16,16]);const p=open(q.file,16,16);atlasMatch(p,med,q.col,q.row,q.id);
 for(const side of Object.keys(sides)){
  const external=(side==='north'&&q.row===0)||(side==='south'&&q.row===1)||(side==='west'&&q.col===0)||(side==='east'&&q.col===1);
  if(external)for(let i=0;i<16;i++){eq(edge(p,side,i),edge(flag,sides[side].opposite,i),q.id+' exterior '+side);ornamentExternalComparisons++;}
 }
}
// Transition border pixels are exact material signatures. On an inactive
// side only the first/last five pixels may spill from an adjacent active bit.
// Matched tangent bits between adjacent transition cells yield exact seams.
const grass=bare('../environmental-batch-1/tiles/lush-grass-a.png'),dirt=bare('../environmental-batch-2/tiles/country-dirt-a.png'),stone=bases['cobble-street-a'];
let borderComparisons=0,transitionPairComparisons=0;
const maps={};
for(const [field,t] of Object.entries(manifest.transitionSets)){
 assert.deepEqual(t.size,[64,64]);assert.equal(t.columns,4);assert.equal(t.rows,4);assert.deepEqual(t.bits,{north:1,east:2,south:4,west:8});assert.equal(t.masks.length,16);
 const atlas=open(t.file,64,64),bg=field==='grass'?grass:dirt,arr=[];assert.equal(t.engineAuto,field==='grass');
 for(const q of t.masks){
  assert.equal(q.index,arr.length);assert.equal(q.col,q.index%4);assert.equal(q.row,Math.floor(q.index/4));
  const p=open(q.file,16,16);atlasMatch(p,atlas,q.col,q.row,field+' mask '+q.index);arr.push(p);
  if(q.index===0)eq(p.data,bg.data,field+' mask 0');if(q.index===15)eq(p.data,stone.data,field+' mask 15');
  for(const [side,d] of Object.entries(sides))for(let i=0;i<16;i++){
   const isStone=Boolean(q.index&d.bit)||Boolean((q.index&d.start)&&i<=4)||Boolean((q.index&d.end)&&i>=11);
   eq(edge(p,side,i),edge(isStone?stone:bg,d.opposite,i),field+' mask '+q.index+' '+side+' pixel '+i);borderComparisons++;
  }
 }
 for(let a=0;a<16;a++)for(let b=0;b<16;b++){
  if(!(a&2)&&!(b&8)&&(a&5)===(b&5))for(let i=0;i<16;i++){eq(edge(arr[a],'east',i),edge(arr[b],'west',i),field+' matched horizontal tangent seam');transitionPairComparisons++;}
  if(!(a&4)&&!(b&1)&&(a&10)===(b&10))for(let i=0;i<16;i++){eq(edge(arr[a],'south',i),edge(arr[b],'north',i),field+' matched vertical tangent seam');transitionPairComparisons++;}
 }
 maps[field]=arr;
}
const int=manifest.integration;assert.deepEqual(int,json('integration-map.json'));const def=json(int.definition),liveDef=json('../../tiles/terrain.json');
assert.equal(def.image,'terrain.png');assert.equal(def.tileSize,16);assert.ok(!def.placeholder);assert.deepEqual(def.base,int.base);assert.deepEqual(def.transitions,int.transitions);assert.equal(def.transitionBase,liveDef.transitionBase);assert.deepEqual(def.priority,liveDef.priority);
const liveBytes=read('../../tiles/terrain.png');assert.equal(blob(liveBytes),int.originalTerrainSha,'Live terrain has changed. Rebuild staged candidate before applying.');
const live=decodePng(liveBytes),candidate=open(int.file,256,80,'mixed');
const used=new Set(),patched=new Set();let candidatePixels=0,preservedCandidatePixels=0;
for(const o of int.copyOperations){
 const p=bare(o.from),[sx,sy]=o.src.map(x=>x*16),[dx,dy]=o.dest.map(x=>x*16),[w,h]=o.extent.map(x=>x*16);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(dy+y)*256+dx+x;assert.ok(!patched.has(k),'overlapping atlas patch');patched.add(k);eq(px(candidate,dx+x,dy+y),px(p,sx+x,sy+y),'candidate patch pixel');candidatePixels++;
 }
}
for(let y=0;y<80;y++)for(let x=0;x<256;x++)if(!patched.has(y*256+x)){eq(px(candidate,x,y),px(live,x,y),'unintended candidate change');preservedCandidatePixels++;}
function cell(c,r,id){
 const k=c+','+r;assert.ok(!used.has(k),'overlapping terrain definition cell '+k);used.add(k);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const xx=c*16+x,yy=r*16+y;assert.ok(patched.has(yy*256+xx),id+' references unpatched placeholder pixel');assert.equal(px(candidate,xx,yy)[3],255,id+' transparent used cell');}
}
for(const [name,positions] of Object.entries(def.base)){assert.equal(positions.length,4,name+' base variant count');for(const [c,r] of positions)cell(c,r,name);}
for(const [name,[c,r]] of Object.entries(def.transitions))for(let y=0;y<4;y++)for(let x=0;x<4;x++)cell(c+x,r+y,name+' transition');
assert.equal(used.size,64);assert.equal(candidatePixels,used.size*256);assert.equal(preservedCandidatePixels,4096);
// Exercise ALL existing auto transitions, including final dirt/path from B2.
// The dirt-to-stone artwork is a manual kit because the live engine has
// exactly one transition base (grass).
let engineMaskChecks=0;
for(const [type,ch] of [['dirt','d'],['path','p'],['stone','s']])for(let n=0;n<16;n++){
 const mat=[['g','g','g'],['g','g','g'],['g','g','g']];
 if(n&1)mat[0][1]=ch;if(n&2)mat[1][2]=ch;if(n&4)mat[2][1]=ch;if(n&8)mat[1][0]=ch;
 const q=buildTileGrid({rows:mat.map(r=>r.join('')),legend:{g:'grass',d:'dirt',p:'path',s:'stone'}});
 const chosen=tileFor(q,1,1,def);
 if(n===0)assert.ok(def.base.grass.some(([col,row])=>chosen.col===col&&chosen.row===row));
 else assert.deepEqual(chosen,{col:def.transitions[type][0]+n%4,row:def.transitions[type][1]+Math.floor(n/4)},type+' mask '+n);
 engineMaskChecks++;
}
const review=json('review-maps.json'),grid=buildTileGrid({rows:review.village,legend:{g:'grass',d:'dirt',p:'path',s:'stone'}});
const preview=bare('previews/village-autotile-1x.png');assert.deepEqual([preview.width,preview.height],[384,216]);let previewPixels=0;
for(let y=0;y<216;y++)for(let x=0;x<384;x++){const {col,row}=tileFor(grid,Math.floor(x/16),Math.floor(y/16),def);eq(px(preview,x,y),px(candidate,col*16+x%16,row*16+y%16),'exact autotiled preview');previewPixels++}
console.log(JSON.stringify({status:'PASS',productionPngs:Object.keys(pngs).length,baseTiles:24,transitionMasks:32,ornamentQuadrants:4,paletteSwatches:palColors.length,baseEdgeComparisons,ornamentExternalComparisons,transitionBorderComparisons:borderComparisons,transitionPairComparisons,engineMaskChecks,fullyReplacedEngineCells:used.size,candidatePixels,preservedCandidatePixels,enginePreviewPixels:previewPixels,partialAlphaPixels:0,offPalettePixels:0,pngs},null,2));
