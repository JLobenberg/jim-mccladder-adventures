// Only the private Test 4 registry owns the
// verified save-shaped fixtures; callers must not accept user-supplied flags.
const ID = /^[a-z0-9][a-z0-9_-]*$/;
const RUN = /^[a-z0-9][a-z0-9_-]{5,63}$/;
const validId = s => typeof s === "string" && ID.test(s);
const validRun = s => typeof s === "string" && RUN.test(s);
export function verifiedChapterList(fixtures){
  return Object.entries(fixtures||{}).filter(([id,f])=>validId(id)&&
    f?.verified===true&&typeof f.label==="string"&&f.label.trim()&&
    f.save?.v===2&&typeof f.save.room==="string"&&f.save.story?.flags&&
    Number.isFinite(f.save.player?.x)&&Number.isFinite(f.save.player?.y))
    .map(([id,f])=>({id,label:f.label}));
}
export function chapterLaunchUrl(path,fixtures,id,run,campaign="test4"){
  if(!["test4","test5","test6","test7","rewritten"].includes(campaign)) return null;
  if(!verifiedChapterList(fixtures).some(f=>f.id===id)||!validRun(run)) return null;
  const q=new URLSearchParams({campaign,chapter:id,chapterRun:run,skiptitle:"1"});
  return path+"?"+q.toString();
}
export function resolveChapter(params,fixtures,campaign="test4"){
  if(!["test4","test5","test6","test7","rewritten"].includes(campaign)) return null;
  if(params.get("campaign")!==campaign||!params.has("chapter")) return null;
  const id=params.get("chapter"), run=params.get("chapterRun");
  if(["campaign","chapter","chapterRun","skiptitle"].some(k=>params.getAll(k).length!==1) ||
     params.get("skiptitle")!=="1" || !validRun(run)||!verifiedChapterList(fixtures).some(f=>f.id===id)) return {invalid:true};
  return {id,run,sessionOnly:true,sessionId:campaign+".chapter."+id+"."+run,
    // No 'newgame' flag is needed or applied to any save store.
    seed:structuredClone(fixtures[id].save)};
}
export function chapterQuery(chapter){
  return chapter&&!chapter.invalid?"&chapter="+encodeURIComponent(chapter.id)+"&chapterRun="+encodeURIComponent(chapter.run):"";
}
