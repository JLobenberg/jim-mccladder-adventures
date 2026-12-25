import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { createStory } from "../src/story/story.js";
import { loadDialoguePortraits, indexPortraits, setPortrait } from "../src/ui/portraits.js";
import { buildWorld as third } from "../src/data/bitterRivals.js";
import { buildWorld as fourth } from "../src/data/test4.js";
import { buildWorld as fifth } from "../src/data/test5/index.js";
import { sceneBook } from "../src/data/test5/scenes.js";
import { chapters } from "../src/data/test5/chapters.js";
import { companyRooms } from "../src/data/company.js";
import village from "../src/data/room04.js";

const root = "./assets/art-staging/dialogue-portraits";
const manifest = JSON.parse(readFileSync(root + "/manifest.json"));
const trio = () => indexPortraits(manifest, root, "trio.jpg");
const save = chapters.letter.save;
const commissioner = "Commissioner Sir Reginald B. Coddington";
const hd = id => ({src:root+"/high-res/"+id+".png", highResolution:true});

// Use the actual PNG headers and simulate a failed browser decode on demand.
function images(t, failures = {}) {
  const original = globalThis.Image;
  t.after(() => { if (original) globalThis.Image = original; else delete globalThis.Image; });
  const loads = [];
  globalThis.Image = class {
    async decode() {
      loads.push(this.src);
      const fault = failures[this.src];
      if (fault === "missing") throw new Error("unavailable");
      const bytes = readFileSync(this.src);
      this.naturalWidth = bytes.readUInt32BE(16);
      this.naturalHeight = fault ?? bytes.readUInt32BE(20);
    }
  };
  return loads;
}

test("Test 5 speech uses the actual scene labels, with no face for documents or the shrine", async t => {
  images(t);
  const portraits = trio(), world = fifth(save, {}, portraits);
  const book = sceneBook(createStory());
  const cases = [
    ["wild_halls","wild_pint","Irish publican","irish-publican"],
    ["wild_halls","wild_pint","Stranger","stranger"],
    ["dry_tap","publican","Woman","wedding-traveller"],
    ["dry_tap","publican","Publican","wimblydumf"],
    ["dry_tap","publican",commissioner,"coddington"],
    ["dry_tap","register",commissioner,"coddington"],
    ["dry_tap","challenge","Mayor McWuzzle","mayor-mcwuzzle"],
    ["dry_office","mayor","Mayor McWuzzle","mayor-mcwuzzle"],
    ["dry_forest","offer","Company representative","company-representative"],
    ["dry_village","plan",commissioner,"coddington"],
    ["dry_village","advert","Ale Seller","swiggity-swoggity"],
    ["dry_village","refund","Seller","swiggity-swoggity"],
    ["dry_village","traveller","Traveller","stagblat-ongadonx"],
    ["dry_village","porter","Porter","mr-doofy"],
    ["dry_tap","dispute","Mike McGurk","mike-mcgurk"],
    ["dry_tap","dispute","Mark McFlurp","mark-mcflurp"],
    ["dry_tap","jake_intro","Jake McBurp","jake-mcburp"],
    ["dry_village","margin","Blackmalt"],
    ["dry_forest","water","Otherworld Custodian"]
  ];
  for (const [id,scene,speaker,file] of cases) {
    assert.ok(book[scene].rows.some(([s]) => s === speaker), scene);
    const story = createStory({["t5_scene_"+scene]:true});
    const before = story.toJSON();
    const get = await loadDialoguePortraits({room:world[id],player:{}}, story, portraits);
    assert.deepEqual(get(speaker), file ? hd(file) : undefined, scene);
    assert.equal(get("Visitor"), undefined);
    assert.equal(get(""), undefined);
    assert.deepEqual(story.toJSON(), before);
  }
});

test("Jake's expression is limited to the authored burp beats and clears on the next line", async t => {
  images(t);
  const portraits = trio(), state = {room:fifth(save, {}, portraits).dry_tap,player:{}};
  const story = createStory();
  const get = await loadDialoguePortraits(state, story, portraits);
  for (const scene of ["jake_discretion","jake_assessment"]) {
    story.apply({["t5_scene_"+scene]:true});
    const rows = sceneBook(story)[scene].rows;
    assert.ok(rows.some(([s,text]) => s === "Jake McBurp" && ["burp","BRAAAAAAP"].includes(text)));
    state.t5Burping = true;
    assert.deepEqual(get("Jake McBurp"),hd("jake-mcburp-burp"));
    assert.equal(get("Jim"),portraits.get("Jim"));
    assert.equal(get("Jake McBurp · burp"),undefined);
    state.t5Burping = false;
    assert.deepEqual(get("Jake McBurp"),hd("jake-mcburp"));
    story.apply({["t5_scene_"+scene]:false});
  }
});

test("Role names require the right room, actor and scene, including previous campaigns", async t => {
  images(t);
  const story=createStory(), portraits=trio(), world=fifth(save,{},portraits);
  const lookup = room => loadDialoguePortraits({room,player:{}},story,portraits);
  const tap = await lookup(world.dry_tap);
  for (const role of ["Woman","Irish publican","Stranger","Company representative","Mayor McWuzzle",commissioner])
    assert.equal(tap(role),undefined);
  const swapped = room => ({...room,npcs:room.npcs.map(n=>({...n,character:"other"}))});
  assert.equal((await lookup(swapped(world.dry_tap)))("Publican"),undefined);
  for (const room of [swapped(world.dry_village),companyRooms.dry_village]) {
    const get = await lookup(room);
    for(const role of ["Porter","Visitor","Ale Seller","Traveler","Woman","Farmer Kit"]) assert.equal(get(role),undefined);
  }
  assert.deepEqual((await lookup(village))("Flushmore"), hd("grandmaster-flushmore"));
  assert.deepEqual((await lookup(companyRooms.dry_tap))("Publican"), hd("wimblydumf"));
  for (const build of [third,fourth]) {
    const rooms=build(save,{},portraits);
    assert.deepEqual((await lookup(rooms.dry_village))("Traveler"),hd("stagblat-ongadonx"));
    assert.deepEqual((await lookup(rooms.dry_tap))("Mike McGurk"),hd("mike-mcgurk"));
    assert.equal((await lookup(rooms.dry_tap))("Woman"),undefined);
  }
});

test("Missing and malformed images fall back per speaker and never replace the party map", async t => {
  const loads=images(t,{[hd("mike-mcgurk").src]:"missing",[hd("mark-mcflurp").src]:123,
    [hd("wedding-traveller").src]:0,[root+"/portraits/mark-mcflurp.png"]:"missing"});
  const portraits=trio(), room=fifth(save,{},portraits).dry_tap;
  const before=[...portraits];
  const get=await loadDialoguePortraits({room,player:{}},createStory({t5_scene_publican:true}),portraits);
  assert.deepEqual(get("Mike McGurk"),{src:root+"/portraits/mike-mcgurk.png"});
  assert.equal(get("Mark McFlurp"),undefined);
  assert.equal(get("Woman"),undefined);
  assert.deepEqual(get("Publican"),hd("wimblydumf"));
  assert.equal(get("Jim"),portraits.get("Jim"));
  assert.deepEqual([...portraits],before);
  assert.equal(loads.length,new Set(loads).size);
  assert.ok(!loads.some(path=>path.includes("irish-publican")));
});

test("The original atlas retains all three positions and native art stays pixelated", () => {
  const image={style:{}}, portraits=trio();
  assert.equal(createHash("sha256").update(readFileSync(root+"/"+manifest.highResolution.file)).digest("hex"),
    "6a2bd9b8c59bb9b9973cb1dcc01d66f3adef38d1f93f9602a8c55a3b5e04fa1a");
  for (const [i,speaker] of ["Jim","Melvin","Mr. Farty Pants"].entries()) {
    setPortrait(image,portraits.get(speaker));
    assert.deepEqual(image.style,{objectPosition:i*50+"%",imageRendering:"auto"});
  }
  setPortrait(image,hd("coddington"));
  assert.deepEqual(image.style,{objectPosition:"center",imageRendering:"auto"});
  setPortrait(image,{src:"native.png"});
  assert.deepEqual(image.style,{objectPosition:"center",imageRendering:"pixelated"});
  assert.equal(readdirSync(root+"/high-res").length,15);
});

test("World builders never replace a previously installed brewer portrait with a native image", () => {
  const portraits=new Map([["Mike McGurk",hd("mike-mcgurk")],["Mark McFlurp",hd("mark-mcflurp")],
    ["Jake McBurp",hd("jake-mcburp")],["Jake McBurp · burp",hd("jake-mcburp-burp")]]);
  const expected=[...portraits];
  for(const build of [third,fourth,fifth]) {
    build(save,{},portraits);
    assert.deepEqual([...portraits],expected);
  }
});
