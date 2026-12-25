import test from "node:test";
import assert from "node:assert/strict";
import {createTitleMenu} from "../src/ui/titleMenu.js";
import {verifiedChapterList,chapterLaunchUrl,resolveChapter,chapterQuery} from "../src/data/test4ChapterRouting.js";
import {createSession} from "../src/save/session.js";
import {saveKey,LAST_CAMPAIGN_KEY} from "../src/save/save.js";
const fixtures={
  meadow:{verified:true,label:"Meadow",save:{v:2,room:"dry_arrival",story:{flags:{demo:true},visits:{}},player:{x:1,y:2,hp:5}}},
  office:{verified:false,label:"Return to Sender",save:{v:2,room:"dry_office",story:{flags:{}},player:{x:1,y:2}}}
};
const campaigns=[{id:"adventure",label:"Start the Adventure",hasSave:true},
 {id:"test3",label:"Test Campaign 3",development:true,hasSave:true},
 {id:"test4",label:"Test Campaign 4",development:true,hasSave:true}];
function choose(m,label){const i=m.view().items.indexOf(label);assert.ok(i>=0,label);return m.pick(i)}
function enter(m){choose(m,"Development");choose(m,"Test Campaigns");choose(m,"Test Campaign 4")}
test("Test4 is nested with full campaign first and only verified fixtures",()=>{
  const m=createTitleMenu({campaigns,slotCampaign:"adventure",test4Chapters:verifiedChapterList(fixtures)});
  enter(m);assert.deepEqual(m.view().items,["Play Full Campaign","Meadow","Back"]);
  choose(m,"Play Full Campaign");assert.deepEqual(m.view().items,["Continue","New Game","Back"]);
  assert.equal(m.pick(0),"continue:test4");
  m.back();assert.equal(m.view().selected,0);
  m.move(1);assert.equal(m.pick(),"chapter:test4:meadow");
  m.move(1);m.pick();assert.equal(m.view().items[m.view().selected],"Test Campaign 4");
  m.back();assert.equal(m.view().items[m.view().selected],"Test Campaigns");
});
test("full Test4 fresh route, protected reset, and Test3 route remain unchanged",()=>{
  const fresh=campaigns.map(c=>c.id==="test4"?{...c,hasSave:false}:c);
  const m=createTitleMenu({campaigns:fresh,slotCampaign:"adventure",test4Chapters:verifiedChapterList(fixtures)});
  enter(m);assert.equal(m.pick(),"new:test4");m.back();choose(m,"Test Campaign 3");assert.equal(m.pick(),"continue:test3");m.back();
  const saved=createTitleMenu({campaigns,slotCampaign:"adventure"});enter(saved);
  choose(saved,"Play Full Campaign");choose(saved,"New Game");
  assert.equal(saved.view().selected,0);assert.equal(saved.pick(1),"erase:test4");saved.back();
  assert.equal(saved.view().screen,"test4-chapters");assert.equal(saved.view().selected,0);
});
test("shortcut launch rejects unknown/unverified and gives unique session keys; cannot leak into Test3",()=>{
  assert.equal(chapterLaunchUrl("game.html",fixtures,"office","abcdef"),null);
  assert.equal(chapterLaunchUrl("game.html",fixtures,"meadow","bad"),null);
  const url=chapterLaunchUrl("game.html",fixtures,"meadow","abcdef");
  const p=new URLSearchParams(url.split("?")[1]); assert.equal(p.has("newgame"),false);
  const run=resolveChapter(p,fixtures);assert.equal(run.sessionOnly,true);
  assert.match(chapterQuery(run),/chapter=meadow&chapterRun=abcdef/);
  run.seed.story.flags.demo=false;assert.equal(fixtures.meadow.save.story.flags.demo,true);
  const bad=new URLSearchParams("campaign=test4&chapter=office&chapterRun=abcdef");
  assert.equal(resolveChapter(bad,fixtures).invalid,true);
  p.set("campaign","test3");assert.equal(resolveChapter(p,fixtures),null);
  const data=new Map([[saveKey("test4"),"full slot"],[saveKey("test3"),"old"],[saveKey("adventure"),"real"],[LAST_CAMPAIGN_KEY,"adventure"],["jim.play.test4.0","full session"]]);
  const before=new Map(data);const storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const session=createSession(run.sessionId,run.run,storage);
  assert.ok(session.write(run.seed,null));assert.deepEqual(session.read().save,run.seed);
  assert.equal(createSession(run.sessionId.replace("abcdef","ghijkl"),"ghijkl",storage).read(),null);
  session.clear();assert.deepEqual(data,before);
});

test("ambiguous or incomplete chapter URLs never resolve to a playable run",()=>{
  const base="campaign=test4&chapter=meadow&chapterRun=abcdef&skiptitle=1";
  for(const s of [base+"&chapter=meadow", base+"&campaign=test3", base+"&chapterRun=abcdef",
    base+"&skiptitle=1",base.replace("skiptitle=1",""),base.replace("abcdef","../unsafe")]){
    assert.equal(resolveChapter(new URLSearchParams(s),fixtures).invalid,true,s);
  }
});

test("real chapter entries route to unique temporary sessions, even with a stray reset parameter",async()=>{
  const {chapters}=await import("../src/data/test4Chapters.js");
  const list=verifiedChapterList(chapters);
  assert.deepEqual(list.map(c=>c.id),["labyrinth","meadow","tap","woods","receiving","supper","letter"]);
  const m=createTitleMenu({campaigns,slotCampaign:"adventure",test4Chapters:list});
  enter(m);
  const keys=new Set();
  for(const {id,label} of list){
    assert.equal(choose(m,label),"chapter:test4:"+id);
    for(const run of ["first-run","second-run"]){
      const params=new URLSearchParams(chapterLaunchUrl("game.html",chapters,id,run).split("?")[1]);
      params.set("newgame","1");
      const chapter=resolveChapter(params,chapters);
      assert.equal(chapter.sessionOnly,true);
      assert.notEqual(chapter.sessionId,"test4.0");
      assert.ok(!keys.has(chapter.sessionId));
      keys.add(chapter.sessionId);
      assert.equal(!!chapter.seed.story.flags.co_supper,id==="letter");
      assert.ok(!chapter.seed.story.flags.tc4_rts_started);
    }
  }
});
