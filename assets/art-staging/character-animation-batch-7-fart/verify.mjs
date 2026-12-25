import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng } from '../../../tools/png.mjs';
import { checkSheet, frameBounds } from '../../../tools/check-assets.mjs';

const root=dirname(fileURLToPath(import.meta.url)), repo=resolve(root,'../../..');
const read=f=>readFileSync(resolve(repo,f)), blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const m=JSON.parse(readFileSync(resolve(root,'manifest.json'),'utf8')), [e]=m.sheets;
const srcBytes=read(m.source.file), gasBytes=read(e.effects.file);
assert.equal(blob(srcBytes),m.source.blob,'Source movement art changed');
assert.equal(blob(gasBytes),e.effects.sourceBlob,'Existing gas art changed');
const src=decodePng(srcBytes), gas=decodePng(gasBytes), sheet=decodePng(readFileSync(resolve(root,e.file)));
assert.deepEqual([src.width,src.height],[120,128]);
assert.deepEqual([gas.width,gas.height],e.effects.sheetSize);
assert.deepEqual([sheet.width,sheet.height],[144,128]);
assert.deepEqual(e.frameSize,[24,32]);assert.deepEqual(e.anchor,[12,32]);
assert.deepEqual(e.rows,['south','north','west','east']);assert.equal(e.frameCount,6);
const check=checkSheet(sheet,{frameW:24,frameH:32,cols:6,rows:4},e.id);assert.deepEqual(check.errors,[]);
const palette=new Set(),used=new Set();
for(let i=0;i<src.data.length;i+=4)if(src.data[i+3])palette.add(src.data.subarray(i,i+3).toString('hex'));
const px=(p,x,y)=>p.data.subarray((y*p.width+x)*4,(y*p.width+x)*4+4);
let count=0,distinctByRow=[],boots=0,idles=0;
for(let r=0;r<4;r++){
 const distinct=new Set();
 for(let c=0;c<6;c++){
  const data=[];
  for(let y=0;y<32;y++)for(let x=0;x<24;x++){
   const v=px(sheet,x+c*24,y+r*32), a=v[3],color=v.subarray(0,3).toString('hex');
   assert(a===0||a===255,'Partial alpha');
   if(a){assert(palette.has(color),'Unexpected color');used.add(color);}else assert.equal(color,'000000');
   if(y>=26&&x>=7&&x<=16)assert.deepEqual(v,px(src,x,y+r*32),'Planted boot mismatch');
   if(c===0)assert.deepEqual(v,px(src,x,y+r*32),'Idle changed');
   data.push(v.toString('hex'));
  }
  assert.equal(frameBounds(sheet,c*24,r*32,24,32).maxY,31,'Feet baseline changed');
  distinct.add(data.join(''));count++;boots++;if(c===0)idles++;
 }
 assert.equal(distinct.size,6,'Every pose must be distinct');distinctByRow.push(distinct.size);
}
assert.equal(e.durationsMs.length,6);assert(e.durationsMs.every(t=>Number.isInteger(t)&&t>0));assert.equal(e.releaseFrame,3);
assert.equal(e.durationsMs.slice(0,e.releaseFrame).reduce((a,b)=>a+b,0),e.releaseAtMs);
assert.equal(e.effects.startFrame,e.releaseFrame);assert.equal(e.audio.releaseFrame,e.releaseFrame);
assert.equal(e.effects.durationsMs.length,e.effects.frameCount);assert.equal(e.effects.frameCount*32,gas.width);assert.equal(e.effects.loop,false);assert.equal(e.loop,false);
for(const f of [e.audio.existingDiscreet,e.audio.existingHeavy])assert(existsSync(resolve(repo,f)),'Missing existing sound '+f);
console.log(JSON.stringify({status:'passed',nativeSheetSize:[sheet.width,sheet.height],frameSize:e.frameSize,totalFrames:count,distinctByRow,identicalSourceIdleFrames:idles,identicalSourceBootFrames:boots,sourcePaletteColors:palette.size,usedColors:used.size,hardAlpha:true,sourceMovementBlobUnchanged:m.source.blob,existingGasBlobUnchanged:e.effects.sourceBlob,existingAudioPathsPresent:true,releaseAtMs:e.releaseAtMs,warnings:check.warnings},null,2));
