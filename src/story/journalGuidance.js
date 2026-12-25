import { keepGoal } from "../data/world/blackthorn.js";
import { houseGoal } from "../data/world/temporaryHouse.js";
import { tankardTip } from "../data/tutorials.js";
import {jobStep} from "../data/world/smashJobs.js";
// Derive the displayed next step without adding quest flags or changing
// saves. Notices compare actual content rather than arbitrary story edits.
export function journalStepKey(goal) {
  if (!goal) return "";
  return JSON.stringify([goal.number,goal.title,goal.text,goal.task,goal.local,goal.why,
    goal.returnText,goal.trackLedger,goal.trackDock,goal.clues,goal.complete,
    goal.sides?.map(q=>[q.title,q.text,!!q.done])]);
}

export function testJournalGoal({room,story,kind,complete=false,padMode=false}) {
  if (!kind) return null;
  if(room.plan?.keep) return keepGoal(room,story);
  if(room.house) return houseGoal(room,story);
  if (kind === "aim") {
    const ranged = padMode ? "RB" : "X";
    return {test:true,title:"4-Axis Combat",
      text:`Every vessel can aim. Tap ${ranged} to shoot toward the target you face; hold ${ranged} to aim, use ${padMode ? "the D-pad" : "the arrow keys"} to change target, then release.`,
      task:`Move in eight directions. ${tankardTip(padMode)} ${padMode ? "LB blocks · B dodges · RT uses Foam Splash." : "Shift blocks · Space dodges · C uses Foam Splash."}`};
  }
  if (kind === "pilot") {
    const fork=room.id==="wild_fork";
    return {test:true,title:fork ? "Labyrinth Fork · Combat Test" : room.name,
      text:complete ? "Test clear. Retry from the pause menu to start another bout." :
        fork ? "Clear the eastern ruins. Read the Brewhand’s windup, then block or dodge and counter." :
          "Fight the Brewhand. A planted windup carries through a hit; block or dodge and counter.",
      task:tankardTip(padMode)+(padMode ? " LB blocks · B dodges." : " Shift blocks · Space dodges."),complete};
  }
  if (kind === "brewery") return {test:true,title:"Brewery Combat Test",
    text:story.get("brewery_test_cleared") ? "The north gate is open. Walk through it for the debrief." : "Clear the brewery and its reinforcement waves to open the north gate."};
  const task = room.dungeon?.completion && story.get(room.dungeon.completion)
    ? room.completeHint || (kind === "sandbox" ? "Complete. Return to explore or reset from the developer panel." : "Complete. Return to explore or restart from the pause menu.")
    : room.hints?.find(([flag])=>story.get(flag))?.[1] || room.hint;
  if(room.plan?.job){
    const j=room.plan.job;
    const remaining=room.plan.goals?.filter(g=>!story.get(g.flag)).map(g=>g.label);
    const next=remaining?.length ? "Find "+remaining.join(", ")+". " : "";
    return {test:true,title:j.title,text:j.brief+" "+jobStep(room,story),task:next+task};
  }
  if(room.plan?.goals) {
    const missing=room.plan.goals.filter(g=>!story.get(g.flag)).map(g=>g.label);
    const extra=missing.length ? "Still needed · "+missing.join(" · ") : "Gate unlocked · North of the Gate room";
    return {test:true,title:room.name,text:task,task:extra};
  }
  const seq=room.plan?.sequence;
  const hint=seq && !story.get(seq.flag) && story.get(seq.flag+"_misses")>=2 ? seq.hint : null;
  return {test:true,title:room.name,text:task,...(hint && {task:hint})};
}
