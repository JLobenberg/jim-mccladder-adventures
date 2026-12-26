// Turns talk.js into conversations the dialogue engine can play, live from the
// story, and turns what's been heard back into something the journal can show.
import { PEOPLE, SCENES, SMALLTALK, SMALLTALK_SETS, SACK_TOPICS } from "./talk.js";
import { own, reader } from "./flags.js";
import { CAST, whereIs } from "./cast.js";

const BYE = "I’ll leave you to it.";
const heardKey = id => "h_" + id;
export const QUEST_ORDER = ["so", "sw", "lh", "ko", "np", "td", "mo"];

const linesOf = (item, has) => (typeof item.lines === "function" ? item.lines(has) : item.lines);
// Keep the facts that shape a variable conversation. New receipts or votes
// mustn't move choice indices or rewrite a meeting in the People tab.
const recallKey = (item, name) => "at_" + item.id + "_" + name;
function setOf(item, has) {
  const set = typeof item.set === "function" ? item.set(has) : item.set;
  if (!item.recall) return set;
  return { ...set, ...Object.fromEntries(item.recall.map(k => [recallKey(item, k), has(k)])) };
}
function replay(item, has, flags) {
  if (!item.recall) return linesOf(item, has);
  const then = Object.assign(k => item.recall.includes(k) ? flags["nn_" + recallKey(item, k)] ?? has(k) : has(k), has);
  return linesOf(item, then);
}
export function readStory(story) {
  const flags = story.snapshot(), has = reader(flags);
  has.mug = Number(flags.mug_tier) || 1;
  return has;
}

// Every option remembers being picked, so a reread shows the choice Jim made.
function playable(lines, id, path = "") {
  return lines.map((line, i) => {
    if (!line.choices) return line;
    return { ...line, choices: line.choices.map((o, j) => {
      const mark = `${path}${i}_${j}`;
      return { text: o.text, set: own({ ...o.set, ["o_" + id + "_" + mark]: true }), ...(o.when && { when: own(o.when) }), ...(o.again && { again: true }),
        ...(o.lines && { lines: playable(o.lines, id, mark + "_") }) };
    }) };
  });
}

const person = (id,edition) => (edition?.speakers ?? PEOPLE)[id] ?? { beats: [], topics: SACK_TOPICS[id] ? [SACK_TOPICS[id]] : [], idle: SMALLTALK[id].map(([when, lines]) => ({ when, lines })) };
const scenesFor = id => SCENES.filter(s => s.who.includes(id));
const matches = (story, when) => story.matches(own(when));
const waiting = (story, item) => !story.get("nn_" + heardKey(item.id)) && matches(story, item.when);
const openTopic = (story, t) => (t.keep ? matches(story, t.when) : waiting(story, t));

// What one person would say if Jim spoke to them this second.
export function resolve(id, story, edition) {
  const has = readStory(story), who = person(id,edition);
  has.test6 = !!edition;
  const beat = scenesFor(id).find(s => waiting(story, s)) ?? who.beats.find(b => waiting(story, b));
  if (beat) return { lines: playable(linesOf(beat, has), beat.id), set: own({ ...setOf(beat, has), [heardKey(beat.id)]: true }) };
  const idle = who.idle.find(i => matches(story, i.when)), turn = story.toJSON().visits["nn_" + id] || 0;
  const line = idle.lines[Math.max(0, turn - 1) % idle.lines.length];
  const set = own(SMALLTALK_SETS[id]) || null;
  if (!who.topics.some(t => openTopic(story, t))) return { lines: [line], set };
  return { set, lines: [{ text: line, choices: [
    ...who.topics.map(t => ({ text: t.ask, when: own({ ...t.when, ...(!t.keep && { [heardKey(t.id)]: false }) }), set: own({ ...setOf(t, has), [heardKey(t.id)]: true }),
      lines: playable(linesOf(t, has), t.id), ...(t.end ? { end: true } : { again: true }) })),
    { text: BYE, end: true }] }] };
}
export const conversation = (id, storyNow, edition) => ({ choiceScope: "nn_" + id, get variants() { return [resolve(id, storyNow(), edition)]; } });

// ---- The mark over somebody's head --------------------------------------------
// Main marks appear only on people Jim has been pointed at, so the town never
// lights up like a checklist. Side marks wait until he has a room for the night.
// A side quest hangs its first mark on one person, two of them only once Jim has
// something to go on; after that, on whoever has more to say about it.
const LEAD = /_seal$/, OPENS = { sw: "agnes", np: "niamh", ko: "roisin", td: "greta", lh: "edda" }, LATER = ["td", "lh"];
export function marker(id, story, showOffers=false) {
  const get = f => story.get("nn_" + f);
  if (!CAST[id]) return null;
  if (!get("so_start")) return id === "lotte" ? "main" : null;
  const items = [...scenesFor(id).filter(s => waiting(story, s)), ...person(id).beats.filter(b => waiting(story, b)), ...person(id).topics.filter(t => !t.quiet && openTopic(story, t))].filter(i => i.q);
  // Test 6's showOffers mode must not advertise supplier topics before
  // Róisín even when an independent side job names them.
  if(showOffers&&!get("so_casks")&&id!=="roisin")for(let i=items.length-1;i>=0;i--)if(items[i].q==="so"&&LEAD.test(items[i].id))items.splice(i,1);
  if (items.some(i => i.q === "so" && (!LEAD.test(i.id) || (get("ld_" + id) && !get("so_four"))))) return "main";
  if (showOffers && items.some(i => i.q !== "so" && i.set?.[i.q+"_start"] &&
      !get(i.q+"_start") && !get(i.q+"_done"))) return "offer";
  return items.some(i => i.q !== "so" && (get(i.q + "_start") ? !get(i.q + "_done") : OPENS[i.q] === id && (!LATER.includes(i.q) || get("so_n")))) ? "side" : null;
}

// ---- Reading it back ------------------------------------------------------------
function spoken(lines, id, name, flags, path = "") {
  return lines.flatMap((line, i) => {
    const out = typeof line === "string" ? [{ who: name, text: line }] : typeof line.text === "string" ? [{ who: line.speaker?.trim() ?? name, text: line.text }] : [];
    for (const [j, o] of (line.choices ?? []).entries()) {
      const mark = `${path}${i}_${j}`;
      if (flags["nn_o_" + id + "_" + mark]) out.push({ who: "Jim", text: o.text, picked: true }, ...spoken(o.lines ?? [], id, name, flags, mark + "_"));
    }
    return out;
  });
}
export function heard(id, flags, edition) {
  const has = reader(flags), who = person(id,edition), name = CAST[id]?.name ?? "";
  has.test6 = !!edition;
  has.mug = 1;
  return [...who.beats, ...who.topics, ...scenesFor(id)].filter(b => flags["nn_" + heardKey(b.id)])
    .map(b => ({ id: b.id, title: b.title ?? b.ask, lines: [...(b.title && !b.ask ? [] : [{ who: "Jim", text: b.ask, picked: true }]), ...spoken(replay(b, has, flags), b.id, name, flags)] }));
}
export const known = (id, flags) => heard(id, flags).length > 0;
export { whereIs };
