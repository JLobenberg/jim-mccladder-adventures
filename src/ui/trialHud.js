export function createTrialHud(stage,state,story){
  const card=document.createElement("div");
  card.id="malt-rank";
  card.hidden=true;
  const stats=document.createElement("div"),cue=document.createElement("div");
  cue.style.color="#fff5db";
  card.append(stats,cue);
  stage.append(card);
  let until=0,notice="";
  return {
    earned({xp,promotion}){
      notice="+"+xp+" XP"+(promotion ? "  ·  "+promotion : "");
      until=state.tick+135;
    },
    update(hidden){
      card.hidden=hidden;
      if(hidden) return;
      const {level,xp,next,attack}=state.progression.current;
      const {bouts}=state.room;
      const i=bouts.findIndex(b=>!story.get(b.flag));
      const round=i<0 ? "Purse" : (i+1)+"/"+bouts.length+"  "+bouts[i].name;
      const line=`${round}    ·    Lv ${level}    ·    ${xp}${next?"/"+next:""} XP${next?"":" MAX"}    ·    +${attack} ATK`;
      const hint=story.get("malt_done") ? "Trials complete · New Game resets this course" :
        state.tick<until ? notice : i>0 && state.player.y>bouts[i].retry.y+3 ? "West spring restores hearts  ·  Head north to fight" : bouts[i]?.hint ?? "North · Collect the winner’s purse";
      if(stats.textContent!==line) stats.textContent=line;
      if(cue.textContent!==hint) cue.textContent=hint;
      cue.style.color=state.tick<until?"#8fffd4":"#fff5db";
    }
  };
}
