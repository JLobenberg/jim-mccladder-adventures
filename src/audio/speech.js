import {clips} from "./voices.js";

export function createSpeech(music, library=clips, audio=url=>new Audio(url)){
  let current;
  function stop(){
    if(!current)return;
    current.pause();
    current.removeAttribute("src");
    current.load();
    current=null;
  }
  function say(scene,speaker,text){
    stop();
    if(!speaker || music.muted || globalThis.document?.hidden)return;
    const clip=library.find(c=>c.scene===scene && c.speaker===speaker && c.text===text);
    if(!clip)return;
    try{
      current=audio(new URL("../../"+clip.path,import.meta.url).href);
      current.play()?.catch(()=>{});
    }catch{stop();}
  }
  return {say,stop,get active(){return !!current && !current.paused && !current.ended;}};
}
