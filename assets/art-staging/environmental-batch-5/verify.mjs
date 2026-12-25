import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodePng} from '../../../tools/png.mjs';
import {checkProp,checkTerrainDef} from '../../../tools/check-assets.mjs';
import {buildTileGrid,tileFor} from '../../../src/render/terrain.js';
import {indexDefs,buildColliders,buildTriggers} from '../../../src/sim/props.js';
const root=dirname(fileURLToPath(import.meta.url));
const json=f=>JSON.parse(readFileSync(resolve(root,f),'utf8'));
const man=json('manifest.json'),pal=json('environment-palette.json'),prior=json('../environmental-batch-4/environment-palette.json');
const palette=new Set(Object.values(pal.groups).flatMap(Object.values).map(c=>c.toUpperCase()));
for(const [k,v] of Object.entries(prior.groups))assert.deepEqual(pal.groups[k],v);
const imgs=new Map(),stats=[];
function read(f,dim,hard,transparent){const b=readFileSync(resolve(root,f)),im=decodePng(b);assert.deepEqual([im.width,im.height],dim,f);
 let op=0,tr=0;const colors=new Set();
 for(let i=0;i<im.data.length;i+=4){const a=im.data[i+3],c='#'+im.data.subarray(i,i+3).toString('hex').toUpperCase();assert(a===0||a===255,f);if(a){op++;assert(palette.has(c),f+' '+c);colors.add(c);}else{tr++;assert.equal(c,'#000000',f);}}
 assert(op>0);if(transparent)assert(tr>0,f);else assert.equal(tr,0,f);
 let off=8;while(off+12<=b.length){let n=b.readUInt32BE(off),k=b.toString('ascii',off+4,off+8);assert(['IHDR','IDAT','IEND'].includes(k),f+' '+k);off+=12+n;}
 stats.push({file:f,size:dim,opaquePixels:op,transparentPixels:tr,colors:colors.size});return im;}
const px=(p,x,y)=>p.data.subarray((y*p.width+x)*4,(y*p.width+x)*4+4);
for(const e of man.tiles){const im=read(e.file,[16,16],true,false);imgs.set(e.id,im);}
for(const e of man.decals){assert.equal(e.layer,'ground');assert.equal(e.blocks,false);read(e.file,e.size,true,true);}
let collisions=0,triggers=0;
for(const cat of ['props','buildings']){
 const live=json('../../'+cat+'/manifest.json')[cat],engine=json(cat+'/manifest.json')[cat],defs=indexDefs(engine,cat);
 assert.equal(engine.length,man[cat].length);assert.deepEqual(readdirSync(resolve(root,cat)).sort(),['manifest.json',...engine.map(e=>e.file)].sort());
 for(const e of man[cat]){const {notes,...entry}=e;assert.deepEqual(engine.find(x=>x.id===e.id),entry);
 assert(!live.some(x=>x.id===e.id),'live id collision '+e.id);
 const im=read(cat+'/'+e.file,e.size,true,!['cellar-door-arched-a','cellar-arch-ruin-a'].includes(e.id)&&!e.id.startsWith('cellar-wall'));
 assert.deepEqual(checkProp(im,e,e.id),[]);
 const xs=[];for(let x=0;x<im.width;x++)if(px(im,x,im.height-1)[3])xs.push(x);
 assert(xs.length&&xs.every(x=>x>=im.width/2-e.footprint.w*8&&x<im.width/2+e.footprint.w*8),e.id+' bottom footprint');
 }
 const room={id:'batch5-review',props:engine.map((e,i)=>({id:e.id,x:i*10+1,y:15}))};
 const boxes=buildColliders(room,defs);assert.equal(boxes.length,engine.length);
 for(let i=0;i<engine.length;i++){const e=engine[i],c=boxes[i];assert.deepEqual(c,{id:e.id+'#'+i,kind:cat,x:i*10+1,y:15-e.footprint.d/2,w:e.footprint.w,h:e.footprint.d});}
 collisions+=boxes.length;const doors=buildTriggers(room,defs);triggers+=doors.length;assert.equal(doors.length,cat==='buildings'?1:0);
}
const atlasDef=json('tiles/cellar-atlas.json');
const atlas=read('tiles/cellar-atlas.png',[64,Math.ceil(man.tiles.length/4)*16],true,false); // atlas's final row may have unused slots; handled below.
assert.deepEqual(checkTerrainDef(atlasDef,atlas),[]);
for(const e of man.tiles){const im=imgs.get(e.id);for(let y=0;y<16;y++)for(let x=0;x<16;x++)assert.deepEqual(px(im,x,y),px(atlas,x+e.atlas[0]*16,y+e.atlas[1]*16),e.id);}
const families=[...new Set(man.tiles.filter(t=>t.kind==='base').map(t=>t.family))];let edges=0,pairs=0;
for(const family of families){let tiles=man.tiles.filter(t=>t.family===family),master=imgs.get(tiles[0].id);assert.equal(tiles.length,4);
 for(const e of tiles){let p=imgs.get(e.id);for(let n=0;n<16;n++)for(const [x,y] of [[n,0],[n,15],[0,n],[15,n]])assert.deepEqual(px(master,x,y),px(p,x,y));edges++;}
 const g=buildTileGrid({rows:Array(8).fill('ffffffff'),legend:{f:family}});
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){const {col,row}=tileFor(g,x,y,atlasDef);assert(tiles.some(t=>t.atlas[0]===col&&t.atlas[1]===row));}
}
const details=man.tiles.filter(t=>t.kind==='detail');
for(const [a,b] of [['east','west'],['south','north']])for(const t of details.filter(e=>e.connections.includes(a)))for(const u of details.filter(e=>e.connections.includes(b))){
 const p=imgs.get(t.id),q=imgs.get(u.id);for(let n=5;n<=10;n++)assert.deepEqual(a==='east'?px(p,15,n):px(p,n,15),a==='east'?px(q,0,n):px(q,n,0),t.id+' '+u.id);pairs++;
}
const liveP=json('../../props/manifest.json').props.find(e=>e.id==='wall-stone-a'),liveB=json('../../buildings/manifest.json').buildings.find(e=>e.id==='house-small-a');
const newP=man.props.find(e=>e.id==='cellar-wall-a'),newB=man.buildings.find(e=>e.id==='cottage-thatch-a');
for(const [l,n] of [[liveP,newP],[liveB,newB]]){assert.equal(l.placeholder,true);for(const k of ['size','anchor','footprint','blocks','overhead','doors'])assert.deepEqual(l[k],n[k],l.id+' '+k);}
console.log(JSON.stringify({status:'passed',tiles:man.tiles.length,baseFamilies:families.length,subtleVariants:edges,decals:man.decals.length,props:man.props.length,buildings:man.buildings.length,engineCheckPropPassed:collisions,engineCheckTerrainDefPassed:true,engineCollisionBoxes:collisions,doorTriggers:triggers,compatiblePlaceholderCandidates:2,drainageConnectorPairs:pairs,priorPaletteUnchanged:true,stats},null,2));
