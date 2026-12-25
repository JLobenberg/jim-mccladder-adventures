import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng } from '../../../tools/png.mjs';
import { checkProp } from '../../../tools/check-assets.mjs';
import { indexDefs, buildColliders, buildTriggers } from '../../../src/sim/props.js';

const root=dirname(fileURLToPath(import.meta.url)), repo=resolve(root,'../../..');
const json=(file)=>JSON.parse(readFileSync(resolve(root,file),'utf8'));
const manifest=json('manifest.json'), native=json('props/manifest.json'), mapping=json('integration-map.json');
const live=json('../../props/manifest.json'), old=json('../environmental-batch-3/environment-palette.json'), palette=json('environment-palette.json');
const def=new Map(native.props.map(e=>[e.id,e])), liveDef=new Map(live.props.map(e=>[e.id,e]));
const colors=new Set(Object.values(palette.groups).flatMap(Object.values).map(x=>x.toUpperCase()));
for (const [name, group] of Object.entries(old.groups)) assert.deepEqual(palette.groups[name],group,'Changed previous palette '+name);
assert.equal(def.size,28); assert.equal(manifest.props.length,28);
assert.deepEqual(readdirSync(resolve(root,'props')).sort(),['manifest.json',...native.props.map(e=>e.file)].sort());
const imgs=new Map(), results=[];
for(const e of manifest.props) {
  const {category,label,connects,...entry}=e;
  assert.deepEqual(def.get(e.id),entry);
  // A promoted prop may share its ID only with its exact live copy.
  if (liveDef.has(e.id)) {
    const liveEntry = liveDef.get(e.id);
    assert.deepEqual(liveEntry, entry, 'Live metadata mismatch: '+e.id);
    assert.deepEqual(readFileSync(resolve(root,'../../props',liveEntry.file)),readFileSync(resolve(root,'props',e.file)));
  }
  const buf=readFileSync(resolve(root,'props',e.file)), im=decodePng(buf); imgs.set(e.id,im);
  assert.deepEqual(checkProp(im,e,e.id),[]);
  const expected={'tree-large':[48,64],'tree-small':[32,48],bush:[16,16],hedge:[16,16],understory:[16,16],stump:[16,16],log:[32,24],'rock-small':[16,16],'rock-large':[32,24]}[category];
  assert.deepEqual(e.size,expected);
  const used=new Set(); let transparent=0, opaque=0, base=[];
  for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){
    const i=(y*im.width+x)*4,a=im.data[i+3],rgb='#'+im.data.subarray(i,i+3).toString('hex').toUpperCase();
    assert(a===0||a===255);
    if(!a){transparent++;assert.equal(rgb,'#000000');}
    else {opaque++;used.add(rgb);assert(colors.has(rgb),e.id+' unlisted color '+rgb);assert(rgb!=='#FF00FF');
      if(y===im.height-1)base.push(x);}
  }
  assert(transparent&&opaque&&base.length);
  assert(base.every(x=>x>=im.width/2-e.footprint.w*8&&x<im.width/2+e.footprint.w*8),e.id+' ground contact exceeds footprint');
  let chunks=[],i=8;while(i+12<=buf.length){const n=buf.readUInt32BE(i);chunks.push(buf.toString('ascii',i+4,i+8));i+=12+n;}
  assert(chunks.every(c=>['IHDR','IDAT','IEND'].includes(c)),e.id+' has unexpected PNG metadata');
  results.push({id:e.id,dimensions:e.size,opaquePixels:opaque,transparentPixels:transparent,paletteColors:used.size,bottomContact:[base[0],base.at(-1)],blocks:e.blocks});
}
const defs=indexDefs(native,'props');
const room={id:'batch-4-test',props:native.props.map((e,i)=>({id:e.id,x:3+i*3,y:10}))};
const colliders=buildColliders(room,defs);
assert.equal(colliders.length,native.props.filter(e=>e.blocks).length);
assert.deepEqual(buildTriggers(room,defs),[]);
for(const [i,e] of native.props.entries()){
  const c=colliders.find(c=>c.id===e.id+'#'+i);
  if(e.blocks)assert.deepEqual(c,{id:e.id+'#'+i,kind:'props',x:3+i*3,y:10-e.footprint.d/2,w:e.footprint.w,h:e.footprint.d});
  else assert.equal(c,undefined);
}
let hedgePairs=0;
const hedges=manifest.props.filter(e=>e.category==='hedge');
for(const left of hedges.filter(e=>e.connects.includes('east')))for(const right of hedges.filter(e=>e.connects.includes('west'))){
  const a=imgs.get(left.id),b=imgs.get(right.id);
  for(let y=0;y<16;y++)assert.deepEqual(a.data.subarray((y*16+15)*4,(y*16+16)*4),b.data.subarray(y*16*4,y*16*4+4));
  hedgePairs++;
}
for(const m of mapping.suggestedPlaceholderReplacements){
  const a=liveDef.get(m.liveId), b=def.get(m.stagedId);
  assert.equal(a.placeholder,true,'Live asset not marked placeholder');
  for(const k of ['size','anchor','footprint','blocks','overhead','doors'])assert.deepEqual(a[k],b[k],m.liveId+': '+k);
}
for(const id of mapping.existingNonPlaceholderTrees){assert(liveDef.has(id));assert.notEqual(liveDef.get(id).placeholder,true);}
console.log(JSON.stringify({status:'passed',nativeProps:results.length,engineCheckPropPassed:results.length,blockingColliders:colliders.length,nonblockingDecorations:results.length-colliders.length,hedgeConnectorPairs:hedgePairs,compatiblePlaceholderMappings:mapping.suggestedPlaceholderReplacements.length,preservedLiveTreeIds:mapping.existingNonPlaceholderTrees,previousPaletteUnchanged:true,nativePngHardAlpha:true,allBottomContactsWithinFootprints:true,results},null,2));
