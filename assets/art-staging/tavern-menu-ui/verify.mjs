import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng } from '../../../tools/png.mjs';
import { countPartialAlpha } from '../../../tools/check-assets.mjs';
const root=dirname(fileURLToPath(import.meta.url)), manifest=JSON.parse(readFileSync(resolve(root,'manifest.json'),'utf8'));
const css=readFileSync(resolve(root,manifest.stylesheet),'utf8');
const result=[];
for(const [id,desc] of Object.entries(manifest.assets)){
 const file=resolve(root,desc.file), png=decodePng(readFileSync(file));
 assert.deepEqual([png.width,png.height],desc.size,id+' size');
 assert.equal(countPartialAlpha(png),0,id+' alpha');
 assert(png.data.some((a,i)=>i%4===3&&a===255),id+' empty');
 if(desc.nineSlice){const [t,r,b,l]=desc.nineSlice;assert([t,r,b,l].every(n=>Number.isInteger(n)&&n>0));assert(t+b<png.height&&l+r<png.width,id+' center slice');}
 assert(css.includes('./'+desc.file),id+' referenced by CSS');
 result.push({id,size:desc.size,hardAlpha:true,nineSlice:desc.nineSlice??null});
}
assert.deepEqual(readdirSync(resolve(root,'art')).sort(),Object.values(manifest.assets).map(e=>e.file.substring(4)).sort());
for(const m of css.matchAll(/url\("\.\/(.*?)"\)/g))assert(existsSync(resolve(root,m[1])),'Missing CSS url '+m[1]);
assert(css.includes('#stage.tavern-ui'));
console.log(JSON.stringify({status:'passed',artAssets:result.length,viewport:manifest.viewport,allNativeSizes:true,allHardAlpha:true,nineSlicesValid:true,cssAssetReferencesExist:true,assets:result,browserLayout:'Not executed: local Chromium executable missing. Static layout concept renders reviewed; review.html provides a fixture using current DOM implementations for in-browser testing.'},null,2));
