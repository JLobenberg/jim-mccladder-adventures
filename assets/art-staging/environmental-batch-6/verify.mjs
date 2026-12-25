import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodePng} from '../../../tools/png.mjs';
import {checkProp} from '../../../tools/check-assets.mjs';
import {indexDefs,buildColliders,buildTriggers} from '../../../src/sim/props.js';
const root=dirname(fileURLToPath(import.meta.url)),json=f=>JSON.parse(readFileSync(resolve(root,f),'utf8'));
const man=json('manifest.json'),prev=json('../environmental-batch-5/environment-palette.json'),pal=json('environment-palette.json');
for(const [k,v] of Object.entries(prev.groups))assert.deepEqual(pal.groups[k],v);
const colors=new Set(Object.values(pal.groups).flatMap(Object.values).map(c=>c.toUpperCase())),stats=[],images=new Map();
const px=(p,x,y)=>p.data.subarray((y*p.width+x)*4,(y*p.width+x)*4+4);
const read=f=>{const b=readFileSync(resolve(root,f)),p=decodePng(b);let i=8;while(i+12<=b.length){let n=b.readUInt32BE(i),k=b.toString('ascii',i+4,i+8);assert(['IHDR','IDAT','IEND'].includes(k),f+' '+k);i+=12+n;}return p;};
function crop(im,i,w,h){let data=Buffer.alloc(w*h*4);for(let y=0;y<h;y++)im.data.copy(data,y*w*4,(y*im.width+i*w)*4,(y*im.width+(i+1)*w)*4);return{width:w,height:h,data};}
let total=0,anchored=0,staticRefs=0,stableEquipment=0;
for(const e of man.animations){
 assert(e.layout==='horizontal'&&e.loop===true&&e.fps>0);
 const [w,h]=e.frameSize,p=read(e.file);assert.deepEqual(e.sheetSize,[w*e.frameCount,h]);assert.deepEqual([p.width,p.height],e.sheetSize);
 let frames=[],distinct=new Set(),baseSignature=null;
 for(let i=0;i<e.frameCount;i++){
  const f=crop(p,i,w,h);frames.push(f);distinct.add(f.data.toString('hex'));let opaque=0,transparent=0;
  for(let o=0;o<f.data.length;o+=4){const a=f.data[o+3],c='#'+f.data.subarray(o,o+3).toString('hex').toUpperCase();assert(a===0||a===255,e.id);if(a){opaque++;assert(colors.has(c),e.id+' '+c);}else{transparent++;assert.equal(c,'#000000');}}
  assert(opaque>0,e.id+' empty frame '+i);if(e.opaque)assert.equal(transparent,0);else assert(transparent>0);
  if(e.layer==='y-sorted'){
    const def={size:e.frameSize,anchor:e.anchor,footprint:e.footprint,blocks:e.blocks};assert.deepEqual(checkProp(f,def,e.id+' frame '+i),[]);
    let b=[];for(let x=0;x<w;x++)if(px(f,x,h-1)[3])b.push(x);assert(b.every(x=>x>=w/2-e.footprint.w*8&&x<w/2+e.footprint.w*8),e.id+' bottom contact');
    if(baseSignature===null)baseSignature=b;else assert.deepEqual(b,baseSignature,e.id+' moving base');anchored++;
  }
  if(e.id.startsWith('grass-sway'))assert([...Array(w).keys()].some(x=>px(f,x,h-1)[3]));
 }
 assert(distinct.size>=2,e.id+' is static');assert.deepEqual(read(e.frameZeroFallback),frames[0],e.id+' static fallback mismatch');
 if(e.staticRef){assert.deepEqual(read(e.staticRef),frames[0],e.id+' static reference mismatch');staticRefs++;}
 if(e.id==='vat-bubbles-a'||e.id==='hearth-flicker-a'){
   // Outside the narrowly bounded surface or fire pocket, the entire
   // approved static prop remains pixel-identical through every frame.
   const box=e.id==='vat-bubbles-a'?[10,12,36,22]:[12,23,36,43];
   for(const f of frames)for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<box[0]||x>=box[2]||y<box[1]||y>=box[3])assert.deepEqual(px(f,x,y),px(frames[0],x,y),e.id+' equipment silhouette changed');
   stableEquipment++;
 }
 images.set(e.id,frames);total+=e.frameCount;stats.push({id:e.id,sheetSize:e.sheetSize,frames:e.frameCount,distinctFrames:distinct.size,fps:e.fps,layer:e.layer});
}
const water=man.animations.filter(e=>e.id.startsWith('stream-water-'));assert.equal(water.length,4);
const sea=images.get(water[0].id)[0],edge=px(sea,0,0);let waterEdgeFrames=0,bankEdgeFrames=0;
for(const e of water)for(const f of images.get(e.id)){for(let n=0;n<16;n++)for(const [x,y] of [[n,0],[n,15],[0,n],[15,n]])assert.deepEqual(px(f,x,y),edge);waterEdgeFrames++;}
for(const [id,x] of [['stream-bank-west',15],['stream-bank-east',0]])for(const f of images.get(id)){for(let n=0;n<16;n++){assert.deepEqual(px(f,n,0),px(f,n,15));assert.deepEqual(px(f,x,n),edge);}bankEdgeFrames++;}
for(const f of images.get('celtic-ground-pulse-a'))for(let y=11;y<21;y++)for(let x=11;x<21;x++)assert.equal(px(f,x,y)[3],0,'decorative pulse centre');
const propMan=json('static/manifest.json'),live=json('../../props/manifest.json'),defs=indexDefs(propMan,'props');
for(const e of propMan.props){assert(!live.props.some(l=>l.id===e.id));const f=read('static/'+e.file);assert.deepEqual(checkProp(f,e,e.id),[]);}
const room={id:'ambient-props-review',props:propMan.props.map((e,i)=>({id:e.id,x:i+1,y:3}))},c=buildColliders(room,defs);
assert.equal(c.length,1);assert.equal(buildTriggers(room,defs).length,0);
assert.deepEqual(readdirSync(resolve(root,'animations')).sort(),man.animations.map(e=>e.id+'.png').sort());
assert.deepEqual(readdirSync(resolve(root,'static')).sort(),['manifest.json',...man.animations.map(e=>e.id+'.png')].sort());
console.log(JSON.stringify({status:'passed',animationSheets:man.animations.length,nativeFrames:total,checkedYSortedFrames:anchored,exactStaticReferences:staticRefs,unchangedEquipmentStructures:stableEquipment,waterInteriorEdgeFrames:waterEdgeFrames,waterBankEdgeFrames:bankEdgeFrames,staticProps:propMan.props.length,staticBlockingColliders:c.length,priorPaletteUnchanged:true,hardAlpha:true,stats},null,2));
