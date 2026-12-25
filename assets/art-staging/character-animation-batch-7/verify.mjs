import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodePng} from '../../../tools/png.mjs';
import {checkSheet,frameBounds} from '../../../tools/check-assets.mjs';
const root=dirname(fileURLToPath(import.meta.url)),repo=resolve(root,'../../..');
const man=JSON.parse(readFileSync(resolve(root,'manifest.json'),'utf8'));
const read=(f)=>readFileSync(resolve(repo,f)),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const d=buf=>decodePng(buf),px=(p,x,y)=>p.data.subarray((y*p.width+x)*4,(y*p.width+x)*4+4);
const source={};
for(const [id,sha] of Object.entries(man.sourceCharacterBlobs)){let b=read('assets/sprites/'+id+'.png');assert.equal(blob(b),sha,'Source sprite changed '+id);source[id]=d(b);}
const att=man.sheets[0].attachment,mug=read(att.file);assert.equal(blob(mug),att.sourceBlob,'Tankard image changed');
assert.deepEqual([d(mug).width,d(mug).height],att.sourceSize);
const stats=[];let total=0,boots=0;
for(const e of man.sheets){
 const b=readFileSync(resolve(root,e.file)),p=d(b),src=source[e.character],colors=new Set();
 for(let i=0;i<src.data.length;i+=4)if(src.data[i+3])colors.add(src.data.subarray(i,i+3).toString('hex'));
 assert.deepEqual(e.frameSize,[24,32]);assert.deepEqual(e.sheetSize,[e.frameCount*24,e.rows.length*32]);assert.deepEqual(e.anchor,[12,32]);
 const check=checkSheet(p,{frameW:24,frameH:32,cols:e.frameCount,rows:e.rows.length},e.id);assert.deepEqual(check.errors,[]);
 let distinct=[],used=new Set();
 for(let r=0;r<e.rows.length;r++){let row=['south','north','west','east'].indexOf(e.rows[r]),seen=new Set();assert(row>=0);
 for(let c=0;c<e.frameCount;c++){
  let f=[],nonempty=0,blank=0;
  for(let y=0;y<32;y++)for(let x=0;x<24;x++){let v=px(p,c*24+x,r*32+y),a=v[3],color=v.subarray(0,3).toString('hex');
   assert(a===0||a===255);if(a){assert(colors.has(color),e.id+' color outside source palette '+color);used.add(color);nonempty++;}else{assert.equal(color,'000000');blank++;}
   f.push(v.toString('hex'));
   // Compare planted boots (not the baked idle mug outside the feet).
   if(y>=26&&x>=7&&x<=16)assert.deepEqual(v,px(src,x,row*32+y),e.id+' boot mismatch '+r+','+c);
  }
  const bounds=frameBounds(p,c*24,r*32,24,32);assert(nonempty&&blank&&bounds.maxY===31);boots++;total++;seen.add(f.join(''));
 }assert(seen.size>=3,e.id+' static row');distinct.push(seen.size);}
 assert(e.durationsMs?.length===e.frameCount||e.frameTicks?.length===e.frameCount);
 if(e.frameTicks)assert.equal(e.frameTicks.reduce((a,b)=>a+b,0),18);
 if(e.attachment){assert.equal(e.attachment.gripFramePx.length,e.frameCount);assert.equal(e.attachment.rotationDegrees.length,e.frameCount);for(const [x,y] of e.attachment.gripFramePx)assert(x>=0&&x<24&&y>=0&&y<32);}
 stats.push({id:e.id,sheetSize:e.sheetSize,rows:e.rows,frameCount:e.frameCount,totalFrames:e.frameCount*e.rows.length,distinctByRow:distinct,sourcePaletteColors:colors.size,usedColors:used.size,warnings:check.warnings});
}
assert.deepEqual(readdirSync(resolve(root,'sprites')).sort(),man.sheets.map(e=>e.id+'.png').sort());
console.log(JSON.stringify({status:'passed',totalSheets:man.sheets.length,totalFrames:total,engineCheckSheetPassed:man.sheets.length,identicalSourceBootFrames:boots,sourcePaletteMatches:true,hardAlpha:true,baseline:'Source row 30 (one-pixel transparent gap; accepted engine checker warning)',tankardGameBlobUnchanged:att.sourceBlob,stats},null,2));
