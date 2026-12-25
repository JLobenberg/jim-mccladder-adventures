import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { decodePng } from '../../../tools/png.mjs';
import { buildTileGrid, tileFor } from '../../../src/render/terrain.js';

const root=dirname(fileURLToPath(import.meta.url));
const read=f=>readFileSync(join(root,f));
const json=f=>JSON.parse(read(f));
const manifest=json('manifest.json'), pal=json(manifest.palette);
const batch1=json('../environmental-batch-1/environment-palette.json');
for(const [group,colors] of Object.entries(batch1.groups))assert.deepEqual(pal.groups[group],colors,'Batch 1 palette changed: '+group);
const approved=new Set(Object.values(pal.groups).flatMap(g=>Object.values(g)).map(s=>s.slice(1).toLowerCase()));
const pngs={}, sha256=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const px=(p,x,y)=>p.data.subarray((y*p.width+x)*4,(y*p.width+x+1)*4);
const sides={north:{bit:1,coord:i=>[i,0],opposite:'south',start:8,end:2},east:{bit:2,coord:i=>[15,i],opposite:'west',start:1,end:4},south:{bit:4,coord:i=>[i,15],opposite:'north',start:8,end:2},west:{bit:8,coord:i=>[0,i],opposite:'east',start:1,end:4}};
const edge=(p,side,i)=>px(p,...sides[side].coord(i));
const eq=(a,b,label)=>assert.ok(a.equals(b),label);
function open(f,w,h,mode='opaque'){
 const b=read(f),p=decodePng(b);
 assert.deepEqual([p.width,p.height],[w,h],f+' dimensions');
 let opaque=0,transparent=0,colors=new Set();
 for(let i=0;i<p.data.length;i+=4){
  let a=p.data[i+3];assert.ok(a===0||a===255,f+' partial alpha');
  let c=p.data.subarray(i,i+3).toString('hex');
  if(a===255){opaque++;colors.add(c);assert.ok(approved.has(c),f+' off-palette '+c);}
  else {transparent++;assert.equal(c,'000000',f+' hidden RGB');}
 }
 assert.ok(opaque>0,f+' empty');
 if(mode==='opaque')assert.equal(transparent,0,f+' expected opaque');
 if(mode==='decal')assert.ok(transparent>0,f+' expected transparent');
 for(let pos=8;pos+8<=b.length;){let len=b.readUInt32BE(pos),name=b.toString('ascii',pos+4,pos+8);assert.ok(!['iCCP','gAMA','sRGB','cHRM'].includes(name),f+' embedded color metadata');pos+=len+12;}
 pngs[f]={width:w,height:h,opaque,transparent,colors:colors.size,sha256:sha256(b)};return p;
}
function bare(f){return decodePng(read(f));}
function atlasMatch(tile,atlas,col,row,label){for(let y=0;y<16;y++)for(let x=0;x<16;x++)eq(px(tile,x,y),px(atlas,col*16+x,row*16+y),label+' atlas mismatch');}
assert.equal(manifest.tileSize,16);assert.equal(manifest.tiles.length,16);assert.equal(manifest.tracks.length,8);
assert.deepEqual(manifest.baseAtlas.size,[64,64]);assert.equal(manifest.baseAtlas.padding,0);
const baseAtlas=open(manifest.baseAtlas.file,64,64);
const palCount=Object.values(pal.groups).flatMap(Object.values).length;
const swatches=open('environment-palette.png',palCount,1);
for(const [i,h] of Object.values(pal.groups).flatMap(Object.values).entries())assert.equal(px(swatches,i,0).subarray(0,3).toString('hex'),h.slice(1).toLowerCase(),'swatch order');
const bases={},byGroup={},ids=new Set(),cells=new Set();
for(const t of manifest.tiles){
 assert.ok(!ids.has(t.id));ids.add(t.id);assert.deepEqual(t.size,[16,16]);assert.ok(t.opaque&&t.walkable);
 assert.ok(t.col>=0&&t.col<4&&t.row>=0&&t.row<4);
 const cell=t.col+','+t.row;assert.ok(!cells.has(cell));cells.add(cell);
 const p=open(t.file,16,16);atlasMatch(p,baseAtlas,t.col,t.row,t.id);bases[t.id]=p;(byGroup[t.edgeGroup]??=[]).push([t.id,p]);
}
assert.equal(cells.size,16);
let baseEdgeComparisons=0;
for(const group of Object.values(byGroup))for(const [aid,a] of group)for(const [bid,b] of group)for(let i=0;i<16;i++){
 eq(edge(a,'east',i),edge(b,'west',i),aid+'/'+bid+' E-W seam');
 eq(edge(a,'south',i),edge(b,'north',i),aid+'/'+bid+' S-N seam');baseEdgeComparisons+=2;
}
const grass=bare('../environmental-batch-1/tiles/lush-grass-a.png');
const transitions={};let transitionBorderComparisons=0,transitionPairComparisons=0,engineMaskChecks=0;
const liveDef=json('../../tiles/terrain.json');
const int=manifest.integration;
assert.deepEqual(int, json('integration-map.json'));
const def={...liveDef,base:{...liveDef.base,...int.base},transitions:{...liveDef.transitions,...int.transitionOrigins}};
for(const [kind,d] of Object.entries(manifest.transitionSets)){
 assert.deepEqual(d.size,[64,64]);assert.equal(d.columns,4);assert.equal(d.rows,4);assert.equal(d.padding,0);
 assert.deepEqual(d.bits,{north:1,east:2,south:4,west:8});assert.equal(d.masks.length,16);
 const atlas=open(d.file,64,64);const surface=bases[kind==='dirt'?'country-dirt-a':'worn-footpath-a'];
 const masks=[];
 for(const m of d.masks){
  assert.equal(m.index,masks.length);assert.equal(m.col,m.index%4);assert.equal(m.row,Math.floor(m.index/4));
  const p=open(m.file,16,16);atlasMatch(p,atlas,m.col,m.row,kind+' mask '+m.index);masks.push(p);
  if(m.index===0)eq(p.data,grass.data,kind+' mask 0 must be exact grass');
  if(m.index===15)eq(p.data,surface.data,kind+' mask 15 must be exact road');
  // Active side is 16 exact road pixels matched against the opposing base edge.
  // Inactive side consists of exact grass, except 5px corner spill from either
  // perpendicular active side. This is the current cardinal-only limitation.
  for(const [side,desc] of Object.entries(sides))for(let i=0;i<16;i++){
    let isSoil=Boolean(m.index&desc.bit)||Boolean((m.index&desc.start)&&i<=4)||Boolean((m.index&desc.end)&&i>=11);
    const expected=edge(isSoil?surface:grass,desc.opposite,i);
    eq(edge(p,side,i),expected,kind+' mask '+m.index+' '+side+' pixel '+i);transitionBorderComparisons++;
  }
  // Verify all 16 cardinal masks via the engine's real tileFor function.
  const ch=kind==='dirt'?'d':'p',mat=[['g','g','g'],['g','g','g'],['g','g','g']];
  if(m.index&1)mat[0][1]=ch;if(m.index&2)mat[1][2]=ch;if(m.index&4)mat[2][1]=ch;if(m.index&8)mat[1][0]=ch;
  const grid=buildTileGrid({rows:mat.map(r=>r.join('')),legend:{g:'grass',d:'dirt',p:'path'}});
  let chosen=tileFor(grid,1,1,def);
  if(m.index===0)assert.ok(def.base.grass.some(([col,row])=>chosen.col===col&&chosen.row===row));
  else assert.deepEqual(chosen,{col:d.origin[0]+m.col,row:d.origin[1]+m.row},kind+' engine transition mapping '+m.index);
  engineMaskChecks++;
 }
 transitions[kind]=masks;
 // Two neighboring grass cells have no active bit against one another.
 // When their tangent road bits agree, the entire shared edge must match.
 for(let a=0;a<16;a++)for(let b=0;b<16;b++){
   if(!(a&2)&&!(b&8)&&(a&5)===(b&5))for(let i=0;i<16;i++){eq(edge(masks[a],'east',i),edge(masks[b],'west',i),kind+' matched horizontal tangent seam');transitionPairComparisons++;}
   if(!(a&4)&&!(b&1)&&(a&10)===(b&10))for(let i=0;i<16;i++){eq(edge(masks[a],'south',i),edge(masks[b],'north',i),kind+' matched vertical tangent seam');transitionPairComparisons++;}
 }
}
let trackEdgeComparisons=0;const trackP={};
for(const t of manifest.tracks){
 assert.ok(!ids.has(t.id));ids.add(t.id);assert.deepEqual(t.size,[16,16]);assert.deepEqual(t.anchor,[8,16]);assert.equal(t.blocks,false);assert.equal(t.layer,'ground-decal');
 const p=open(t.file,16,16,'decal');trackP[t.id]=[t,p];
 for(const side of Object.keys(sides))if(!t.connectAlong.includes(side))for(let i=0;i<16;i++)assert.equal(edge(p,side,i)[3],0,t.id+' unwanted border pixel '+side);
}
for(const [a,p] of Object.values(trackP))for(const [b,q] of Object.values(trackP))for(const side of a.connectAlong){
  const opposite=sides[side].opposite;if(!b.connectAlong.includes(opposite))continue;for(let i=0;i<16;i++){eq(edge(p,side,i),edge(q,opposite,i),a.id+' / '+b.id+' '+side+' seam');trackEdgeComparisons++;}
}
// Confirm that the candidate has not touched even a single pixel outside
// the explicitly enumerated copy operations, including placeholder stone.
const liveBytes=read('../../tiles/terrain.png');
assert.equal(blob(liveBytes),int.originalTerrainSha,'Live terrain changed since audit. Rebuild the integration preview against the new source; do not overwrite it.');
const live=decodePng(liveBytes),candidate=bare('previews/engine-atlas-candidate-1x.png');
assert.deepEqual([candidate.width,candidate.height],int.expectedLiveAtlasSize);
const patched=new Set();let candidatePixels=0;
for(const o of int.copyOperations){
 const p=bare(o.from);const [sx,sy]=o.src.map(n=>n*16),[dx,dy]=o.dest.map(n=>n*16),[w,h]=o.extent.map(n=>n*16);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let k=(dy+y)*live.width+dx+x;assert.ok(!patched.has(k),'duplicate candidate patch pixel');patched.add(k);eq(px(candidate,dx+x,dy+y),px(p,sx+x,sy+y),'candidate patch pixel mismatch');candidatePixels++;}
}
let preservedCandidatePixels=0;
for(let y=0;y<live.height;y++)for(let x=0;x<live.width;x++)if(!patched.has(y*live.width+x)){eq(px(live,x,y),px(candidate,x,y),'unexpected candidate change');preservedCandidatePixels++;}
// The pure road preview must be the exact game-selected atlas cells at 1x,
// without decoration overlays or character art.
const map=json('review-maps.json'),g=buildTileGrid({rows:map.road,legend:{g:'grass',d:'dirt',p:'path'}});
const preview=bare('previews/road-engine-only-1x.png');assert.deepEqual([preview.width,preview.height],[384,216]);
let enginePreviewPixels=0;
for(let y=0;y<preview.height;y++)for(let x=0;x<preview.width;x++){let {col,row}=tileFor(g,Math.floor(x/16),Math.floor(y/16),def);eq(px(preview,x,y),px(candidate,col*16+x%16,row*16+y%16),'engine-only road preview');enginePreviewPixels++;}
console.log(JSON.stringify({status:'PASS',productionPngs:Object.keys(pngs).length,terrainBaseTiles:16,transitionMasks:32,trackDecals:8,paletteSwatches:palCount,baseEdgeComparisons,transitionBorderComparisons,transitionPairComparisons,trackEdgeComparisons,engineMaskChecks,candidatePixels,preservedCandidatePixels,enginePreviewPixels,partialAlphaPixels:0,offPalettePixels:0,pngs},null,2));
