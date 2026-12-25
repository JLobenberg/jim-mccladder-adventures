// Incidental party business. No dialogue cursor, quest effects or simulation
// actors. Only the current Adventure slot's story holds durable progress.
export const introduction = [
  ["pants", "There I go again."],
  ["jack", "You’re gonna be going somewhere else if you do that again."],
  ["melvin", "Phewew, glad I’m already dead."],
  ["jack", "I don’t know how I’m still alive. Or how you are, Farty Pants. At least I can walk away from you."]
];
const replies = [
  [["jack","Could you at least walk behind us?"], ["pants","I was. The wind changed."]],
  [["jack","Are you finished, or is there another verse?"], ["pants","Just the chorus."]],
  [["jack","That pie’s been following us for miles."], ["pants","Compliments to the chef!"]],
  [["melvin","I believe the birds have stopped singing."], ["pants","A very attentive audience."]],
  [["melvin","I miss having a cold."], ["pants","You can borrow my handkerchief."]],
  [["melvin","Well. That’s cleared the path."], ["pants","A magnificent finale!"]],
  [["jack","I can taste the onions."], ["melvin","So can I. And I was buried without a tongue."]]
];
const triple = [["melvin","Okay, that one almost killed me, and I’m already dead."], ["jack","I’d hold me breath if I were you."]];
const rescue = [["pants","Stand back. I’ve had lunch."], ["jack","For once, I’m glad you did."]];
const delay = random => 120 + Math.floor(random() * 181);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

function exchange(last, count, melvin, random) {
  if (count === 3) return { index:replies.length, lines:triple };
  const choices = replies.map((_,i) => i).filter(i => i !== last &&
    (melvin || replies[i].every(([id]) => id !== "melvin")));
  const index = choices[Math.floor(random() * choices.length)];
  return { index, lines:replies[index] };
}

function safe(state, story) {
  const {player:p, room, party} = state;
  return story.get("co_friends") && party.some(c => c.id === "pants") &&
    !room.indoor && !room.dungeon && room.id !== "dry_fields" &&
    !p.defeated && !p.attack && !p.dodge && !p.queuedAction && !p.blocking && !p.guardBroken &&
    !p.knockTicks && !p.pushTicks && !p.invuln && !state.projectiles.length && !state.hazards.length &&
    !party.some(c => c.swing || distance(c,p) > 6) &&
    !state.enemies.some(e => e.hp > 0 && (e.mode !== "idle" || distance(e,p) < 10)) &&
    !(room.exits || []).some(e => Math.abs(p.x-e.x) < e.w/2+1 && Math.abs(p.y-e.y) < e.h/2+1);
}

// Advance from actual walking time. Room loads restore whole seconds only,
// so reloading never shortens the wait. A paused scene never accrues time.
export function createRoaming(state, story, sheet, play, random = Math.random) {
  const p = state.player, pocket = state.room.rescuePocket;
  const release = sheet.releaseAtMs / 1000;
  const cycle = sheet.durationsMs.reduce((a,b)=>a+b,0) / 1000;
  let remaining = story.get("puff_wait");
  if (!Number.isInteger(remaining) || remaining < 0 || remaining > 300) remaining = false;
  let scene = null, inside = false, quiet = 0;
  const walk = () => Math.hypot(p.vx,p.vy) > .1 && Math.hypot(p.x-p.prevX,p.y-p.prevY) > .0001;
  function begin(kind, count, lines, index) {
    const line = story.get("puff_line");
    const resume = kind === "intro" && Number.isInteger(line) && line >= 1 && line <= lines.length ? line : 0;
    scene = { kind, count, lines, index, time:resume ? cycle : 0, played:resume ? 1 : 0,
      line:resume ? resume-1 : 0, read:0, lead:kind === "rescue" ? .65 : 0 };
  }
  function start(melvin, dt) {
    if (!walk()) return;
    if (pocket && !inside && distance(p,pocket) <= pocket.radius && !story.get("puff_rescue")) {
      inside = true;
      begin("rescue",1,rescue);
      return;
    }
    if (!story.get("puff_opened")) {
      if (melvin) begin("intro",1,introduction);
      return;
    }
    if (remaining === false) remaining = delay(random);
    remaining = Math.max(0,remaining-dt);
    if (Math.ceil(remaining) !== story.get("puff_wait")) story.apply({puff_wait:Math.ceil(remaining)});
    if (remaining > 0) return;
    const last = story.get("puff_last"), roll = random();
    const count = roll < .07 && melvin && last !== replies.length ? 3 : roll < .28 ? 2 : 1;
    const {index,lines} = exchange(last,count,melvin,random);
    begin("ambient", count,lines,index);
  }
  function next() {
    remaining = delay(random);
    story.apply({puff_wait:remaining});
  }
  return function update(dt, blocked) {
    const melvin = state.party.some(c => c.id === "melvin");
    if (pocket && distance(p,pocket) > pocket.radius + 1) inside = false;
    if (blocked || !safe(state,story) || (!melvin && scene?.lines.some(([id]) => id === "melvin"))) {
      scene = null;
      quiet = 0;
      return null;
    }
    quiet += dt;
    if (!scene && quiet >= .5) start(melvin,dt);
    if (!scene) return null;
    const s = scene, saving = s.kind === "rescue";
    s.time += dt;
    const elapsed = s.time - s.lead;
    if (s.played < s.count && elapsed >= s.played*cycle + release) {
      if (!s.played) {
        if (saving) story.apply({puff_rescue:true});
        else if (s.kind === "intro") story.apply({puff_line:1});
        else {
          story.apply({puff_last:s.index});
          next();
        }
      }
      s.played++;
      play(saving ? "rescue" : "short");
    }
    const since = elapsed - (s.count-1)*cycle - release;
    const puff = elapsed - Math.max(0,s.played-1)*cycle - release;
    const sound = s.played && puff < .45;
    const line = s.lines[s.line];
    if (saving || since >= .45) {
      s.read += dt;
      const duration = saving && !s.line ? s.lead + release : Math.max(2.2, .85 + line[1].length / 15);
      if (s.read >= duration) {
        s.read = 0;
        if (++s.line >= s.lines.length) {
          if (s.kind === "intro") {
            story.apply({puff_opened:true, puff_line:0});
            next();
          }
          scene = null;
          return null;
        }
        if (s.kind === "intro") story.apply({puff_line:s.line+1});
      }
    }
    return {
      kind:s.kind, time:s.time, count:s.count, since,
      pose:elapsed >= 0 && elapsed < s.count*cycle ? elapsed % cycle : null,
      caption:sound ? ["pants",saving ? "[PFFFFRRRRP!]" : "[Pfft!]"] :
        saving || since >= .45 ? s.lines[s.line] : null
    };
  };
}
