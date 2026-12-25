// Release gate for the private Test Campaign 5 art package.
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { sheets, floorSheets, supplemental, artRoot } from "../src/render/c01Art.js";

const root=new URL(artRoot,new URL("../src/render/c01Art.js",import.meta.url));
const extra=supplemental(JSON.parse(await readFile(new URL("supplement.json",root),"utf8")));
const metadataOnly=process.argv.includes("--manifest-only");
for (const [file,w,h,sha,bytes] of Object.values({...sheets,...floorSheets,...extra.files})) {
  assert.match(sha,/^[0-9a-f]{64}$/,file);
  if(metadataOnly){
    console.log("Metadata only, PNG not checked",file,w,h);
    continue;
  }
  const png=await readFile(new URL(file,root));
  if(bytes)assert.equal(png.length,bytes,file);
  assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a",file);
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h],file);
  assert.equal(createHash("sha256").update(png).digest("hex"),sha,file);
  console.log("OK",file,w,h,"SHA-256 verified");
}
