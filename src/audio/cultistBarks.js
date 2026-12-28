// Optional nonblocking fight barks. The actor has its own speech player so
// it can never interrupt a real dialogue box or linger into the escape/movie.
export function createCultistBarks(speech,library,random=Math.random){
  const lines=library.filter(v=>v.scene==="cultist_bark");
  const reaction=library.find(v=>v.scene==="cultist_react");
  const reinforcement=library.find(v=>v.scene==="cultist_reinforce");
  let reinforced=false;
  let elapsed=0,last=-1,delay=8+random()*4,wasFight=false,playing=false,reacted=false;
  function stop(){if(playing)speech.stop();playing=false;}
  function reset(){stop();elapsed=0;last=-1;delay=8+random()*4;wasFight=false;reacted=false;reinforced=false;}
  return {
    update(phase,dt,enabled,arrival={}){
      if(phase!=="fight"){
        if(wasFight)reset();
        if(phase==="escalation"){
          if(enabled&&!reacted&&reaction){reacted=true;speech.say(reaction.scene,reaction.speaker,reaction.text);playing=true;return reaction;}
          if(arrival.reinforced&&!reinforced){
            reinforced=true;
            if(enabled&&arrival.safe&&!speech.active&&reinforcement){
              speech.say(reinforcement.scene,reinforcement.speaker,reinforcement.text);playing=true;return reinforcement;
            }
          }
          if(!enabled)stop();
        }else stop();
        return null;
      }
      wasFight=true;
      if(!enabled){stop();return null;}
      elapsed+=Math.max(0,dt);
      if(elapsed<delay||speech.active||!lines.length)return null;
      const available=lines.map((_,i)=>i).filter(i=>i!==last||lines.length===1);
      last=available[Math.min(available.length-1,Math.floor(random()*available.length))];
      const line=lines[last];speech.say(line.scene,line.speaker,line.text);playing=true;
      elapsed=0;delay=8+random()*7;return line;
    },
    // A line the fight itself calls for, when a new round starts.
    line(text,speaker="The Hooded Stranger"){
      const clip=library.find(v=>v.speaker===speaker&&v.text===text);
      if(!clip)return null;
      stop();speech.say(clip.scene,clip.speaker,clip.text);playing=true;elapsed=0;
      return clip;
    },stop,reset
  };
}
