import { rescueQuest, sideQuests } from "./companyQuests.js";
import { deliveryFollowup } from "../data/world/detours.js";
import { roadTalk } from "../data/roadTalk.js";
import { defense, textFor } from "../data/tutorials.js";
import { DROP_SECONDS, lines, wakeBanter, pieBanter } from "../data/companyLines.js";
import { places, companyRooms } from "../data/company.js";
import { syncParty } from "../sim/party.js";
import { buildEnemies } from "../sim/enemies.js";

const groups = roadTalk.map(({ room, when, lines }) => ({ room, when, ids: Object.keys(lines) }));
export const exchanges = groups.flatMap(group => group.ids);
const defaultScripts = Object.assign({}, lines, ...roadTalk.map(group => group.lines));

export function eligibleExchanges(room, story) {
  if (!story.get("co_affliction")) return [];
  return groups.filter(group => (!group.room || room === group.room) && story.matches(group.when))
    .flatMap(group => group.ids).filter(id => !story.get(flag(id)));
}

const route = [
  ["chicken", "dry_arrival", "Find civilization."],
  ["co_first", "dry_arrival", "Smash the chicken with your Tankard or dodge its peck."],
  ["affliction", "dry_arrival", "Meet the stranger by the bushes east of the bend."],
  ["walk", "dry_crossing", "Follow the north road to Schnitzelfritz."],
  ["assist", "dry_crossing", "Clear the road with Melvin."],
  ["tap", "dry_village", "Follow the road west to the tankard sign."],
  ["publican", "dry_tap", "Enter the tavern and approach the publican."]
];
const flag = (id) => (id.startsWith("wild_") || id.startsWith("co_") ? id : "co_" + id);
export function companyObjective(story, room, padMode = false, area = companyRooms[room]) {
  if (area?.plan?.wild) {
    const has=k=>story.get("wl_"+k);
    const names={stone:"Stone",flame:"Flame",echo:"Echoes"};
    const found=Object.keys(names).filter(has).map(k=>names[k]);
    const missing=Object.values(names).filter(name=>!found.includes(name));
    const text=story.get("wild_guard")?"Open the daylight gateway beyond the Guardian.":
      has("bound")?"Face the Guardian north of the Rotunda.":
      room==="wild_depths" && has("echo")?"Return to the Rotunda through the Echo arch or the stairs.":
      found.length===3?"Place the seals in the altar at the centre of the Rotunda.":
      room==="wild_depths"?(has("song")?"Face the Echo Custodian.":"Explore the branches and sound the four pillars."):
      !has("seen_hub")?"Find a way out. Follow the passage north.":
      missing.length===3?"Recover Stone, Flame and Echoes in any order.":"Recover "+missing.join(" and ")+".";
    const clues=[];
    if(has("seen_west")) clues.push(has("divided")?"The divided stone has opened.":"Two locks on the Stone Vault.");
    if(has("handle")) clues.push("A switch behind the barrels. Something heavy moved on the other side of the wall.");
    if(has("weight")) clues.push("The cask has settled on the plate.");
    if(has("seen_east")) clues.push(has("lit")?"All four flames burn.":"The grooves link the gallery torches.");
    if(has("song")) clues.push("The four notes opened the Sentinel Chamber.");
    else if(has("song_misses")>=2) clues.push("Hint · The Archive tablet describes what the vessel received.");
    if(has("echo")) clues.push("The Echo arch links the Sentinel Chamber to the Rotunda.");
    const task=found.length?"Seals recovered · "+found.join(" · "):"Search the ruins.";
    // Stay neutral while seals can be searched for locally. Only direct
    // travel to another floor once the objective calls for it.
    const navigation = story.get("wild_guard") ? { id: "wild_threshold", room: "dry_arrival" } :
      has("echo") ? { id: "wl_return", room: "wild_halls" } :
      has("seen_hub") && has("stone") && has("flame") ? { id: "wl_echo", room: "wild_depths" } :
      { id: "wl_search", search: true, label: "Wild Labyrinth" };
    return {navigation,number:0,title:"Escape the Labyrinth",location:area.name,task,text,clues,company:true};
  }
  if (area?.objectives) {
    const [, text] = area.objectives.find(([flag]) => !flag || !story.get(flag));
    // Original Labyrinth is a single northbound chain. Backtracking
    // changes the next exit, not which clearing still needs attention.
    let clearing = companyRooms.wild_grove;
    while (clearing) {
      const north = clearing.exits.find(e => e.id === "north");
      if (!north?.to || !story.matches(north.when)) break;
      clearing = companyRooms[north.to.room];
    }
    const navigation = story.get("wild_guard") ? { id: "wild_threshold", room: "dry_arrival" } :
      { id: "wild_path", room: clearing?.id };
    return { navigation, number: 0, title: area.name, location: area.name, task: text, text, company: true };
  }
  let local = area?.plan?.rootV2 ? area.hints.find(([flag])=>story.get(flag))?.[1] || area.hint : undefined;
  if (area?.dungeon?.id === "dry_root") {
    local = ({
      dry_root: story.get("root_drain") ? "Take the east sluice to the vats." : "Pumps north · Survey Office south.",
      dry_survey: story.get("root_survey") ? "Cellar map copied · North to the hall." : "Check the surveyor’s desk.",
      dry_settling: story.get("root_guardian_key") ? "North to the Deep Vault." : story.get("root_settled") ? "Take the key from the empty tank." : "Divert the return pipe west of the tank.",
      dry_pump: story.get("root_return") ? "East to the settling tank · Stores west." :
        story.get("root_drain") ? "South to the sluice · Stores west." :
        story.get("root_air") ? "Open the east drain." : "Vent the west pipe by the vat.",
      dry_stores: "Return east to the pumps.",
      dry_vats: story.get("root_waves") ? "North to the Settling Chamber." : "Clear the vat floor.",
      dry_vault: "Dodge the Guardian’s marked strikes."
    })[room] || local;
    if (story.get("root_done") && room === "dry_vault") {
      local = !story.get("nell_ledger") ? (story.get("track_nell") ? "Hoist north." : "Ledger on the barrels northwest · Hoist north.") :
        story.get("dock_trail") ? "Hoist north · Dock east." : "Freight gate east · Hoist north.";
    }
  }
  if (story.get("nell_ledger") && !story.get("dock_trail") && area?.dungeon?.id === "dry_root") {
    local = ({
      dry_root:"East to the vats, then north to the vault.",
      dry_survey:"North to the hall, then east to the vats.",
      dry_pump:story.get("root_return") ? "East to the tank, then north to the vault." : "South to the hall, then east to the vats.",
      dry_stores:"East to the pumps, then back to the vault.",
      dry_settling:"North to the vault, then east.",
      dry_vats:"North through the tank to the vault."
    })[room] || local;
  }
  const base = { number: 1, location: places[room], company: true, sides: sideQuests(story), local };
  const main = rescueQuest(story, room, area?.dungeon?.id === "dry_root");
  if (main) return { ...base, ...main };
  const [beat, goal, task] = route.find(([id]) => !story.get(flag(id)));
  let text = task;
  if (goal !== room) {
    if (room === "dry_orchard") text = story.get("orchard_gate") ? "North to Bridge Road or east to the meadow." : "Return east to Barstool Meadow.";
    if (room === "dry_arrival") text = "Take the north road with Melvin.";
    if (room === "dry_crossing") text = "Continue north across the bridge.";
  }
  if (beat === "co_first") text = story.get("lesson_sparring") > 0 ? "Practice with the chicken." : textFor(defense, padMode ? "pad" : "keys");
  if (room === "dry_tap" && beat === "publican") text = "Walk up to the bar.";
  // The sign and the publican are one trip, even before the sign's scene plays.
  const navigation = beat === "tap" ? { id: "co_publican", room: "dry_tap" } : { id: flag(beat), room: goal };
  return { ...base, title: "The Unlikely Company", text, task, navigation };
}

export function nextScene(state, story) {
  const { room, player: p } = state;
  const has = (name) => story.get(flag(name));
  const near = (x, y, r) => Math.hypot(p.x - x, p.y - y) <= r;
  switch (room.id) {
    case "wild_grove":
    case "wild_halls":
      if (room.plan?.wild && has("wake") && story.get("wl_seen_hub") && !has("wild_inscription")) return "wild_inscription";
      if (!has("pint")) return "wild_pint";
      if (!has("wake")) return "wild_wake";
      break;
    case "dry_arrival":
      if (!has("pint")) return "pint";
      if (!has("wake")) return "wake";
      if (!has("chicken") && near(16, 12, 4.6)) return "chicken";
      if (has("co_first") && !has("gravy")) return "gravy";
      if (has("gravy") && !has("leaf") && near(19, 11.25, 3)) return "leaf";
      if (has("leaf") && !has("affliction")) return "affliction";
      if (has("affliction") && !has("orchard_hint") && near(8, 11, 3)) return "orchard_hint";
      break;
    case "dry_crossing":
      if (!has("walk")) return "walk";
      if (has("co_help") && !has("assist")) return "assist";
      break;
    case "dry_village":
      if (!has("tap") && near(14, 14, 5)) return "tap";
      if (has("publican") && !has("pies") && near(38, 27, 3.2)) return "pies";
      if (has("pies") && !has("friends")) return "friends";
      break;
    case "dry_tap":
      if (!has("publican") && near(12, 6, 3.2)) return "publican";
      if (has("publican") && story.get("cart_note") && !has("delivery") && near(12, 6, 3.2)) return "delivery";
      break;
    case "dry_fields":
      if (has("fields_clear") && has("business") && !has("knocking") &&
          !p.attack && !p.dodge && !p.knockTicks && !state.hazards.length) return "knocking";
      break;
    case "dry_office":
      if (has("friends") && !has("business") && near(12, 6, 3.2)) return "business";
      break;
  }
  return null;
}

// Story state is serialized by the existing slot store. Save the source line
// rather than its page so switching screen sizes never skips part of a scene.
export function createCompany({ state, story, conversations, dialogue, paginate, notify, stage, director }) {
  const scripts = director?.scripts || defaultScripts;
  const sceneFor = director?.nextScene || nextScene;
  conversations["company-road"] = { lines: ["East to Barstool Meadow. If the milestone follows you home, please return it."] };
  conversations["company-lane"] = {
    lines: ["Eastern Lane. Follow the washing round the bend to the cottage of Mr. Farty Pants."]
  };
  const id = state.room.id;
  function offerLead() {
    conversations.delivery_followup = deliveryFollowup;
    state.interactables = [...state.interactables, { id:"delivery_followup", dialogue:"delivery_followup",
      name:"Publican", prompt:"ask about Nell’s rounds", x:12, y:7.25, w:4, d:1 }];
  }
  if (id === "dry_tap" && story.get("co_delivery")) offerLead();
  if (id === "dry_tap" && story.get("co_publican") && story.get("co_knocking")) {
    conversations.knock_followup = { variants: [
      { when: { co_pipe_lead:true }, lines:["Farm and brewery share a pipe. Follow the searchers’ mark to Timber Road."] },
      { set:{ co_pipe_lead:true }, lines:[
        {speaker:"Jim",text:"Two knocks, then one. There’s someone under the fields."},
        "Hear that? I can tap the pipe under this bar and the cellar hears it. The old brewery line runs right under the farm.",
        "Follow the searchers’ mark north to Timber Road. If you hear it again, stop and listen."
      ] }
    ] };
    // Adjacent bar stations keep the optional cart conversation independent.
    state.interactables = [...state.interactables, {id:"knock_followup",dialogue:"knock_followup",name:"Publican",
      prompt:"tell the publican about the knock",x:15.5,y:7.25,w:2,d:1}];
  }
  // Returning from the pub, recruiting a companion and leaving the mayor
  // each open a short new window for a relevant village exchange.
  function talkArea() {
    if (id !== "dry_village") return "talked_" + id;
    if (story.get("co_business")) return "talked_mayor";
    if (story.get("co_friends")) return "talked_trio";
    return story.get("co_publican") ? "talked_pub" : "talked_village";
  }
  let reveal = id === "dry_arrival" && story.get("wild_crossed") && !story.get("wild_reveal") ? 0 : null;
  let memoryTime = null;
  let pintConfirmed = false;
  let scene = null,
    pageMap = [],
    lastBeat = -1,
    age = 0,
    wait = Number(story.get("co_wait"));
  const waiting = id === "dry_arrival" ? "co_chicken" : id === "dry_crossing" ? "co_walk" : null;
  if (waiting && !story.get(waiting)) state.enemies = [];
  syncParty(state, story);
  function savedLine(key) {
    let index = story.get("line_" + key);
    // Old saves used lines 5–8 for the shorter exchange. Resume at the
    // laugh or preserve the exact line once the search had resumed.
    if (key === "leaf" && !story.get("leaf_banter") && index >= 5) {
      index = index < 9 ? 5 : index + wakeBanter.length - 4;
    } else if (key === "leaf" && story.get("leaf_banter") === true && index >= 12) {
      // The first version of the wake had eight lines, including Melvin's cutoff.
      index += wakeBanter.length - 8;
    }
    if (key === "pies" && !story.get("pie_banter") && index >= 11) index += pieBanter.length;
    if (key === "publican" && !story.get("nell_intro") && index >= 12) index += 4;
    return Number.isInteger(index) && scripts[key][index] ? index : 0;
  }
  function begin(key) {
    scene = key;
    const start = savedLine(key);
    const script = scripts[key].map(([speaker, text, variant]) => ({
      speaker, text: variant?.crossed && story.get("wild_crossed") ? variant.crossed : text
    }));
    pageMap = script.flatMap(({ text, speaker }, i) => Array(paginate ? paginate(text, speaker).length : 1).fill(i));
    const set = { [flag(key)]: true, ...director?.effects?.[key] };
    // The old meadow director checks these two prerequisites independently.
    if (key === "wild_pint") set.co_pint = true;
    if (key === "wild_wake") set.co_wake = true;
    conversations["company-" + key] = { lines: script, set };
    dialogue.open("company-" + key);
    while (pageMap[dialogue.view().index] < start && dialogue.isOpen) {
      dialogue.update(60);
      dialogue.advance();
    }
    lastBeat = -1;
  }
  function finish() {
    const old = scene;
    scene = null;
    // Hand control back where Jim finished walking past Melvin on the road.
    if (old === "affliction") {
      const melvin = state.room.cast[0];
      const x = melvin.x - 1.25,
        y = melvin.y - 1.15;
      Object.assign(state.player, { x, y, prevX: x, prevY: y, facing: { x: 0, y: -1 } });
    }
    const staging = director?.staging?.[old];
    // Saves restore a south-facing player. A scene may keep its final
    // facing so the same interaction is available after a reload.
    if (staging?.exitFacing) state.player.facing = { ...staging.exitFacing };
    const join = staging?.joinAs ?? old;
    syncParty(state, story, join);
    if (join === "affliction" || join === "friends") {
      notify((join === "friends" ? "Mr. Farty Pants" : "Melvin") + " has joined your party!", 3100);
      stage.sound("join");
    }
    if (old === "chicken" || old === "walk") {
      state.projectiles = [];
      state.player.attack = null;
      state.enemies = buildEnemies(state.room);
    }
    if (old === "delivery") {
      offerLead();
      dialogue.open("delivery_followup", "Publican");
    }
    stage.end(old);
  }
  function roadScene(dt) {
    const p = state.player;
    if (!story.get("co_affliction") || state.room.indoor || state.room.quiet || state.enemies.some(e => e.hp > 0 && (!e.ordinary || e.mode !== "idle")) ||
        p.attack || p.dodge || p.knockTicks || state.hazards.length || state.projectiles.length) return;

    if (state.room.id === "dry_fields" && !story.get("co_fields_clear")) return;
    // Resume even a first line (zero) before counting more walking time.
    const choices = eligibleExchanges(id, story);
    const resumed = choices.find(k => Number.isInteger(story.get("line_" + k)));
    if (resumed) return resumed;
    if (!choices.length || Math.hypot(p.vx, p.vy) < 0.1) return;
    wait = Math.min(18, wait + dt);
    if (Math.floor(wait) > Number(story.get("co_wait"))) story.apply({ co_wait: Math.floor(wait) });
    const area = talkArea();
    if (wait < (story.get(area) ? 18 : 3)) return;
    story.apply({ [area]: true, co_wait: 0 });
    wait = 0;
    return choices[0];
  }
  return {
    get revealing() { return reveal !== null; },
    skipReveal() {
      if (reveal === null) return;
      reveal = null;
      stage.end("reveal");
      story.apply({ wild_reveal: true });
    },
    get remembering() { return memoryTime !== null; },
    advance() {
      if (memoryTime !== null || reveal !== null) return "idle";
      const page = dialogue.view();
      const line = pageMap[page.index];
      // A confirm on the completed final page counts even while the existing
      // drinking animation finishes. Never carry it into the wake-up dialogue.
      if (scene === "wild_pint" && page.complete && !page.hasMore &&
          (line !== lastBeat || age < DROP_SECONDS)) {
        pintConfirmed = true;
        return "idle";
      }
      // Hold the question on its last page. A save mid-memory can replay
      // from the question, and the reply won't start typing offscreen.
      if (scene && page.complete && pageMap[page.index + 1] !== line && scripts[scene][line]?.[2]?.memory) {
        memoryTime = 0;
        return "memory";
      }
      return dialogue.advance();
    },
    get active() {
      return !!scene || reveal !== null;
    },
    update(dt, blocked, holdBanter = false) {
      if (blocked) return;
      if (reveal !== null) {
        reveal += dt;
        stage.reveal(reveal, () => this.skipReveal());
        if (reveal < 4.6) return;
        this.skipReveal();
        return;
      }
      if (state.player.defeated) {
        stage.pose(null, 0, 0);
        return;
      }
      if (memoryTime !== null) {
        memoryTime += dt;
        if (!stage.memory(memoryTime)) return;
        memoryTime = null;
        dialogue.advance();
      }
      if (scene && !dialogue.isOpen) finish();
      if (!scene && !dialogue.isOpen) {
        if (state.awaitingEncounter && story.get(state.room.encounterWhen)) {
          state.awaitingEncounter = false;
          state.enemies = buildEnemies(state.room);
        }
        const key = sceneFor(state, story) || (!holdBanter && roadScene(dt));
        if (key) begin(key);
      }
      if (scene) {
        const beat = pageMap[dialogue.view().index];
        const staging = director?.staging?.[scene];
        if (lastBeat !== beat) {
          // On a restored page, hold the pose without repeating a one-shot cue.
          const resumed = staging?.resumeSettled && lastBeat === -1 && Number.isInteger(story.get("line_" + scene));
          lastBeat = beat;
          age = resumed ? 2 : 0;
          const progress = { ["line_" + scene]: beat };
          if (scene === "leaf") progress.leaf_banter = 2;
          if (scene === "pies") progress.pie_banter = true;
          if (!director && scene === "publican") progress.nell_intro = true;
          story.apply(progress);
          if (!resumed) stage.cue(scene, beat);
        }
        age += dt;
        const pose = staging?.pose?.(beat);
        if (pose) stage.pose(pose[0], pose[1], age, staging);
        else stage.pose(scene, beat, age);
        if (pintConfirmed && age >= DROP_SECONDS) {
          pintConfirmed = false;
          dialogue.advance();
        }
        return;
      }
      stage.pose(null, 0, 0);
    }
  };
}
