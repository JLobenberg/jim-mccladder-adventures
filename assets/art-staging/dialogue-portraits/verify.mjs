import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodePng} from '../../../tools/png.mjs';
import {countPartialAlpha,frameBounds} from '../../../tools/check-assets.mjs';
const root=dirname(fileURLToPath(import.meta.url)), repo=resolve(root,'../../..');
const manifest=JSON.parse(readFileSync(resolve(root,'manifest.json'),'utf8'));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const read=f=>readFileSync(resolve(repo,f));
const ui=JSON.parse(read(manifest.existingDialogueLayout.file));
const pf=ui.portraitFrame,layout=manifest.existingDialogueLayout;
assert.deepEqual(ui.frame.textRectWithPortrait,layout.textRectWithPortrait);
assert.deepEqual(ui.frame.textRect,layout.textRectWithoutPortrait);
assert.deepEqual(pf.size,layout.portraitFrameSize);
assert.deepEqual(pf.positionRelativeToFrame,layout.positionRelativeToFrame);
assert.deepEqual(pf.portraitRect,layout.portraitRect);
assert.deepEqual([pf.portraitRect[2],pf.portraitRect[3]],manifest.frameSize);
assert.equal(layout.positionRelativeToFrame[0]+pf.portraitRect[0],layout.imagePositionRelativeToDialogueFrame[0]);
assert.equal(layout.positionRelativeToFrame[1]+pf.portraitRect[1],layout.imagePositionRelativeToDialogueFrame[1]);
assert(layout.positionRelativeToFrame[0]+pf.size[0]<layout.textRectWithPortrait[0],'Portrait frame intersects text');
const frame=decodePng(read(layout.portraitFrameFile));
assert.deepEqual([frame.width,frame.height],pf.size);assert.equal(countPartialAlpha(frame),0);
const verifiedRefs=manifest.sourceReferences.map(r=>({path:r.path,unchangedAtAudit:blob(read(r.path))===r.sha}));
assert(verifiedRefs.every(r=>r.unchangedAtAudit),'Reference source differs from audited originals');
const stats=[],allNames=new Set();
for(const e of manifest.portraits){
 const p=decodePng(readFileSync(resolve(root,e.file)));
 assert.deepEqual([p.width,p.height],manifest.frameSize,e.id);
 assert.equal(countPartialAlpha(p),0,e.id+' partial alpha');
 const unique=new Set(),mask=new Set();let clear=0;
 for(let i=0;i<p.data.length;i+=4){
  const a=p.data[i+3];if(a===0){clear++;assert.equal(p.data.subarray(i,i+3).toString('hex'),'000000');}
  else {assert.equal(a,255);mask.add(i/4);unique.add(p.data.subarray(i,i+3).toString('hex'));}
 }
 assert(clear>0&&mask.size>0);assert(unique.size<=22,e.id+' overly large palette');
 let seen=new Set(),stack=[mask.values().next().value];while(stack.length){const i=stack.pop();if(seen.has(i)||!mask.has(i))continue;seen.add(i);const x=i%32,y=Math.floor(i/32);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let xx=x+dx,yy=y+dy;if(xx>=0&&xx<32&&yy>=0&&yy<32)stack.push(yy*32+xx);}}
 assert.equal(seen.size,mask.size,e.id+' stray detached opaque pixels');
 for(const name of e.speakerNames){assert(!allNames.has(name));allNames.add(name);}
 const b=frameBounds(p,0,0,32,32);
 stats.push({id:e.id,size:[p.width,p.height],opaquePixels:mask.size,transparentPixels:clear,paletteColors:unique.size,opaqueBounds:b,hardAlpha:true,connectedSilhouette:true,sha:blob(readFileSync(resolve(root,e.file)))});
}
assert.deepEqual(readdirSync(resolve(root,'portraits')).sort(),manifest.portraits.map(r=>r.id+'.png').sort());
console.log(JSON.stringify({status:'passed',assets:stats,verifiedRefs,fitExistingPortraitFrame:true,dialogueTextRectangleClear:true,browserIntegration:'Not implemented; static concept previews only.'},null,2));
