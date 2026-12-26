import { caption } from "../input/controllers.js";
import { journalContext } from "../story/journalContext.js";
import {rootCellarV2} from "../data/world/rootCellarV2.js";
import {companyRooms} from "../data/company.js";
import {floorMap} from "./floorMap.js";
import { renderMap } from "./maps.js";
import { categories } from "../data/tutorials.js";
import { lessonIcon } from "./tutorialView.js";
// Quest journal: a small panel (toggle with Tab) showing each quest, its current objective, the
// discovery counter and whether the way out is open. Pure DOM; redraws only when the story changed.
import { NO_QUEST, pilotGoal } from "../story/questSelection.js";

export function createJournal(
  stage,
  quests,
  story,
  resources = () => ({ hops: 0, water: 0 }),
  objective = null,
  guide,
  device = () => "keys",
  mapState = null,
  scope = null,
  onClose = null,
  edition = null, regionMap = null
) {
  const panel = document.createElement("div"),
    el = document.createElement("section");
  panel.id = "journal";
  const shade = document.createElement("div");
  shade.id = "journal-shade";
  shade.hidden = true;
  stage.append(shade, panel);
  shade.onclick = close;
  const tabs = mapState?.room.plan ? ["quests","floor","library"] : mapState ? ["quests", "library", "town", "world"] : ["quests", "library"];
  if(mapState?.room.tradeVisit) tabs.splice(tabs.indexOf("town"),1);
  if(regionMap) tabs.splice(1,0,"region");
  const otherFloor=mapState?.room.plan?.wild && !mapState.room.witnessRoad && !mapState.room.plan.wicks && (mapState.room.id==="wild_halls"?"wild_depths":"wild_halls");
  if(otherFloor) tabs.splice(2,0,"otherFloor");
  const dockSurvey=mapState?.room.id==="dry_dock" && story.get("root_v2");
  if (mapState?.room.dungeon?.id === "dry_root" && !mapState.room.plan) tabs.splice(2,0,"cellar");
  if (mapState?.room.plan?.rootV2) tabs.push("town","world");
  if (mapState?.room.worldSite?.floors.includes(mapState.room.id)) tabs.push("world");
  if (edition) {
    tabs.splice(1,0,"notes");
    panel.classList.add("test5-journal");
  }
  let archive = false, reading = false;
  function switchArchive(done) {
    if (!edition || tab !== "quests") return;
    archive = done;
    hintLevel = 0;
    render();
    el.scrollTop = 0;
  }
  const labels = { region:"Local map", notes:"Field Notes", otherFloor:otherFloor==="wild_halls"?"Halls":"Depths",floor:otherFloor?(otherFloor==="wild_halls"?"Depths":"Halls"):"Floor map", cellar: "Cellar", quests: "Quests", library: "Tutorials", town: "Town map", world: "World map" };
  let hintLevel=0;
  function requestHint(){
    if(archive||tab!=="quests"||!objective?.()?.puzzleHelp)return;
    hintLevel=(hintLevel+1)%3;
    render();
    el.scrollTop=0;
  }
  let cursor = null;
  let tab = "quests",
    filter = null,
    selected = 0;
  // Rooms reload the frame. Keep UI preferences outside the adventure save.
  const preference = "jim.journal.tab." + scope;
  let storage;
  try {
    if (scope) storage = stage.ownerDocument?.defaultView?.localStorage;
    const saved = storage?.getItem(preference);
    if (tabs.includes(saved)) tab = saved;
  } catch { /* The current journal still remembers its tab. */ }
  const entries = () => tab === "notes" ? edition.notes.pages() : guide.pages(device(), filter);
  function close() {
    panel.classList.remove("show");
    shown = false;
    shade.hidden = true;
    onClose?.();
  }
  function select(index) {
    reading = false;
    const count = entries().length;
    selected = count ? (index + count) % count : 0;
    render();
  }
  function render() {
    drawn = key();
    const map = tab === "region" || tab === "otherFloor" || tab === "floor" || tab === "world" || tab === "town" || tab === "cellar";
    panel.classList.toggle("field-notes", tab === "notes");
    panel.classList.toggle("cartography", map);
    panel.classList.toggle("quest-log", tab === "quests" && !!objective);
    panel.innerHTML = `<nav>${tabs.map((id) => `<button data-tab="${id}" aria-pressed="${tab === id}">${labels[id]}</button>`).join("")}
      <button data-close>Close ×</button></nav>`;
    if (edition && tab === "quests") {
      const group = document.createElement("div");
      group.className = "quest-tabs";
      group.innerHTML = `<button data-archive="false" aria-pressed="${!archive}">Active</button>
        <button data-archive="true" aria-pressed="${archive}">Completed</button>`;
      panel.append(group);
    }
    panel.append(el);
    if (tab==="region") el.innerHTML=regionMap();
    else if (tab==="floor") el.innerHTML=floorMap(story,mapState);
    else if(tab==="otherFloor") {
      const room=companyRooms[otherFloor];
      el.innerHTML=story.get(room.plan.survey) || room.plan.chambers.some(c=>story.get(c.visit))
        ? floorMap(story,{room,gates:room.gates.map(g=>({...g,open:story.get(g.openWhen)}))})
        : "<p>Uncharted. Explore this floor or find the survey.</p>";
    }
    else if(tab==="cellar" && dockSurvey) {
      const room=rootCellarV2.rooms[0];
      el.innerHTML=floorMap(story,{room,gates:room.gates.map(g=>({...g,open:story.get(g.openWhen)}))});
    }
    else if (map) el.innerHTML = renderMap(tab, story, mapState);
    else if (tab === "quests") draw();
    else if (tab === "notes") {
      const pages = entries(), page = pages[selected];
      el.innerHTML = page ? `<div class="library"><div>${pages.map((p,i) =>
        `<button data-index="${i}" aria-pressed="${selected===i}">${p.title}</button>`).join("")}</div>
        <article><h3>${page.title}</h3><div class="meta">${page.location}</div><p></p></article></div>`
        : "<p>Read a note or inscription to keep its clues here.</p>";
      if (page) el.querySelector("article p").textContent = page.text;
    }
    else {
      const pages = entries(),
        page = pages[selected];
      const groups = Object.entries(categories)
        .map(([id, name]) => {
          const links = pages
            .map((p, i) =>
              p.category === id ? `<button data-index="${i}" aria-pressed="${selected === i}">${p.title}</button>` : ""
            )
            .join("");
          return links ? `<div class="group">${name}</div>${links}` : "";
        })
        .join("");
      el.innerHTML = page
        ? `<div class="library"><div>${groups}</div><article>
        ${lessonIcon(page.item)}<h3>${page.title}</h3><div class="meta">${page.status} · Review</div>
        ${page.lines.map((line, i) => `<p>${i + 1}. ${line}</p>`).join("")}
        ${filter ? '<button data-tab="library">All tutorials</button>' : ""}</article></div>`
        : "<p>Lessons appear here as you encounter them.</p>";
    }
    const footer = document.createElement("footer");
    updateFooter(footer, map);
    panel.append(footer);
    panel.querySelector("[data-index][aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
  }
  function updateFooter(footer, map) {
    if (device()==="pad") {
      footer.textContent=caption("Left stick Scroll   D-pad Move   A Select   LB/RB Page   B Back");
    } else if (map)
      footer.textContent =
        ((tab === "floor" || tab==="otherFloor") ? ((mapState.room.plan.rootV2 && mapState.room.name) || mapState.room.plan.title || (mapState.room.plan.wild ? "Wild Labyrinth" : "Underworks")) : tab === "cellar" ? "Root Cellar" : tab === "world" ? "Visited places" : tab==="region" ? "North up · Blue dot marks Jim" : "Village plan") +
        "   ·   " +
        (["touch","mouse"].includes(device())
            ? "Select a tab to switch maps"
            : "← → Tabs   Esc Back");
    else if (["touch","mouse"].includes(device())) {
      footer.textContent = tab === "notes" ? "Choose a note to reread it. Scroll either page." :
        tab !== "quests" ? "Choose a tab or lesson to read it." :
        el.querySelector("[data-quest]") ? "Select a quest to track it. Select it again to untrack." : "Click a tab to switch pages";
    } else {
      const action = tab === "notes" ? "↑ ↓ Notes   " : tab === "library" ? "↑ ↓ Lessons   " :
        (edition ? (archive ? "Q Active   " : "Q Completed   ") : "") +
        (el.querySelector("[data-quest]") ? "↑ ↓ Select   Enter Track / Untrack   " : "");
      footer.textContent = action + "← → Tabs   PgUp/Dn Scroll   Esc Back";
    }
    panel.classList.toggle("reading", reading);
  }
  function show(next = scope ? tab : "quests", subset = null) {
    if (!tabs.includes(next)) next = "quests";
    try { storage?.setItem(preference, next); } catch { /* Optional preference. */ }
    if(otherFloor && (next==="floor" || next==="otherFloor") && story.get("wl_survey") && !story.get("wl_map_read"))
      story.apply({wl_map_read:true});
    hintLevel=0;
    archive = false;
    reading = false;
    tab = next;
    cursor = null;
    filter = subset;
    selected = 0;
    shown = true;
    shade.hidden = false;
    panel.classList.add("show");
    render();
    panel.scrollTop = el.scrollTop = 0;
    el.querySelector(".quest-picker .cursor")?.scrollIntoView({block:"nearest"});
  }
  function questSection(kind, content) {
    if (!content) return "";
    const heading = kind === "primary" ? "Main Quests" : "Side Quests";
    return `<div class="quest-section ${kind}"><h4>${heading}</h4>${content}</div>`;
  }
  function questButtons(picker, choices = picker?.choices, grouped = false) {
    if (!choices?.length) return "";
    if (!picker.choices.some(q => q.trackingId === cursor)) {
      cursor = picker.choices.find(q => q.trackingId === picker.active)?.trackingId ?? picker.choices[0].trackingId;
    }
    return `<div class="quest-picker" role="group" aria-label="Compass objective">${choices.map(q => {
      const id = q.trackingId, active = id === picker.active;
      return `<button data-quest="${id}" aria-pressed="${active}" class="${id === cursor ? "cursor" : ""}">
        <span>${grouped ? "" : (id ? (q.objective ? "Quest" : "Side") : "Main") + " · "}${q.title}</span>
        <strong>${active ? '<i aria-hidden="true"></i>Tracked' : "Track"}</strong></button>`;
    }).join("")}</div>`;
  }
  // A moving cursor is local to the open journal. Only activation writes a pin.
  function selectQuest(delta, id) {
    if (archive || tab !== "quests") return;
    const goal = objective?.();
    const picker = goal?.questPicker;
    if (!picker && !delta && (goal?.trackLedger || goal?.trackDock)) {
      story.apply({track_nell: !story.get("track_nell")});
      render();
      el.scrollTop = 0;
      return;
    }
    if (!picker?.choices.length) return;
    const {choices, active, nell} = picker;
    if (delta) {
      const index = choices.findIndex(q => q.trackingId === cursor);
      cursor = choices[(index + delta + choices.length) % choices.length].trackingId;
    } else {
      id ??= cursor;
      if (!choices.some(q => q.trackingId === id)) return;
      cursor = id;
      const next = id === active ? NO_QUEST : id;
      story.apply({tracked_side: next, ...(nell && next <= 0 && {track_nell: next === 0})});
    }
    render();
    el.querySelector(".quest-picker .cursor")?.scrollIntoView({block:"nearest"});
  }
  panel.onclick = (e) => {
    const data = e.target.closest("button")?.dataset;
    if (!data) return;
    if (data.hint !== undefined) requestHint();
    else if (data.archive !== undefined) switchArchive(data.archive === "true");
    else if (data.close !== undefined) close();
    else if (data.track !== undefined) selectQuest(0);
    else if (data.quest !== undefined) selectQuest(0, Number(data.quest));
    else if (data.tab) show(data.tab);
    else select(Number(data.index));
  };
  let shown = false,
    drawn = "";

  const key = () => {
    const r = resources();
    return `${device()}/${story.version}/${r.hops}/${r.water}`;
  };

  function draw() {
    drawn = key();
    const { hops, water, supplyLabel } = resources();
    if (objective) {
      const goal = objective();
      const { number, title, text, task, test, pilot, company, location, sides = [], questPicker, local, why, returnText, protectedIngredients, clues: trail = [] } = goal;
      if (pilot) {
        drawJobs(sides, questButtons(questPicker), hops, water);
        return;
      }
      if (test && questPicker) {
        const main = questPicker.choices.filter(q => q.objective);
        const side = questPicker.choices.filter(q => !q.objective);
        const finished = goal.finished.filter(q => q.objective);
        const current = questPicker.choices.find(q => q.trackingId === questPicker.active);
        const investigating = main.some(q => q.trackingId !== 0);
        const progress = investigating || finished.length
          ? `<small class="quest-progress">${finished.length} / 4 leads completed</small>` : "";
        const completed = finished.map(q => `<div class="quest-completed">✓ ${q.text}</div>`).join("");
        const evidence = goal.evidence?.length
          ? `<div class="q"><b>Clues collected</b><ul>${goal.evidence.map(line => `<li>${line}</li>`).join("")}</ul></div>`
          : "";
        const mainCard = `<div class="q primary"><b>${title}</b>${current?.objective ? `<p class="context">${text}</p>` : ""}
          ${progress}<div class="quest-objectives">${questButtons(questPicker, main, true)}${completed}</div>
          ${current?.objective ? `<p class="quest-detail">${current.question ? `<b>${current.question}</b><br>` : ""}${current.text}</p>` : ""}</div>`;
        const sideDetail = current && !current.objective ? `<p class="quest-detail">${current.text}</p>` : "";
        const sideOutcomes = goal.finished.filter(q => !q.objective)
          .map(q => `<div class="q done secondary">✓ ${q.text}</div>`).join("");
        el.innerHTML = questSection("primary", mainCard + evidence) +
          questSection("secondary", questButtons(questPicker, side, true) + sideDetail + sideOutcomes);
        return;
      }
      if (test) {
        el.innerHTML = `<h3>${title}</h3><div class="q"><b>Next step</b><span>${text}</span>
          ${task ? `<span>${task}</span>` : ""}</div>${goal.casebook ? `<div class="q"><b>${goal.casebook.title}</b>${goal.casebook.rows.map(([name, line]) => `<span><strong>${name}.</strong> ${line}</span>`).join("")}</div>` : ""}<div class="meta">Hops ${hops} · Water ${water}</div>`;
        return;
      }
      if (company) {
        if (edition && archive) {
          const outcome = (label, prose) => `<div class="q done"><b>${label}</b><p>${prose}</p></div>`;
          const main = [], side = [];
          if (story.get("wild_crossed")) main.push(outcome("Escape the Labyrinth",
            story.get("in_threshold") ? "Jim escaped the prison, opened the Temporary House and crossed the chasm to Barstool Meadow. The arch sealed behind him." :
            "Jim broke the seal on the passage, defeated the Guardian and stepped out into Barstool Meadow. Still holding his tankard."));
          if (story.get("t5_empty_run")) main.push(outcome("The Empty Run","Nessa got her stool steadied and Odo stamped the party through as empty barrels."));
          if (["complete","north_road","standing_order"].includes(goal.roundStep))
            main.push(outcome("The Last Round", edition.context({...goal,roundStep:"complete",runContext:null},mapState,story)));
          if (story.get("t5_trade_arrived")) main.push(outcome("The North Road",edition.test6?"Jim and Melvin went to Trade Town with Farty to trace the freight and seek support for Granny’s brewery.":"Jim and Melvin accompanied Farty to Trade Town on Guild of the Flatus business."));
          if (story.get("nn_so_done")) main.push(outcome("The Standing Order","Jim showed the town its witness bills. The goods arch is still shut."));
          for (const q of sides) if (q.done) side.push(outcome(q.title, edition.context(goal,mapState,story,q)));
          el.innerHTML = questSection("primary", main.join("")) + questSection("secondary", side.join("")) ||
            "<p>No completed quests yet.</p>";
          return;
        }
        const party = story.get("co_friends")
          ? "Jim · Melvin · Mr. Farty Pants"
          : story.get("co_affliction")
            ? "Jim · Melvin"
            : "Jim";
        const heading = number === 0 ? "Prologue · The Mysterious Pint" :
          mapState?.room.lastRound ? "Act I · The Last Round" : "Act I · The Unlikely Company";
        const tracking = !!story.get("track_nell");
        const shortcut = device() === "pad" ? caption("A · ") : ["touch","mouse"].includes(device()) ? "" : "T · ";
        const track = !questPicker && (goal.trackLedger || goal.trackDock)
          ? `<button data-track aria-pressed="${tracking}">${shortcut}${tracking ? "Untrack" : "Track"} ${goal.trackDock ? "dock" : "ledger"}</button>` : "";
        const mainButtons = questButtons(questPicker, questPicker?.choices.filter(q => q.trackingId === 0), true);
        const sideButtons = questButtons(questPicker, questPicker?.choices.filter(q => q.trackingId !== 0), true);
        const active = questPicker?.active && sides.find(q => q.trackingId === questPicker.active);
        const context = side => {
          if (!questPicker && !edition?.context) return "";
          const prose = edition ? edition.context(goal,mapState,story,side) : journalContext(goal, mapState?.room, story, side);
          return prose ? `<p class="context">${prose}</p>` : "";
        };
        const next = edition ? '<small class="objective-label">Objectives</small>' : "";
        const step = side => edition?.step?.(goal,story,side,mapState?.room);
        const note = q => {
          const detail=step(q);
          const label = `${questPicker && !q.trackingId && !q.done ? "LEAD · " : ""}${q.title}${q.done ? " · Done" : ""}`;
          if (questPicker && q !== active) {
            return q.trackingId && !q.done ? "" : `<div class="q secondary"><b>${label}</b></div>`;
          }
          return `<div class="q secondary${q.done ? " done" : ""}"><b>${label}</b>${context(q)}${next}<span>${detail?.objective ?? q.text}</span>
            ${detail?.evidence ? `<small class="objective-label">Tasting notes</small><span>${detail.evidence}</span>` : ""}</div>`;
        };
        const help=goal.puzzleHelp;
        const hint=help?`<div class="q"><button data-hint>${device()==="pad"?caption("X · "):device()==="keys"?"H · ":""}${["Hint","Show solution","Hide"][hintLevel]} · ${help[0]}</button>${hintLevel?`<span>${help[hintLevel]}</span>`:""}</div>`:"";
        const complete = edition && goal.roundStep === "complete";
        const current = step();
        const main = complete ? `<div class="q"><b>${story.get("t5_trade_arrived")?"Trade Town and the valley":"Explore the valley"}</b><span>${task}</span></div>` :
          current ? `<div class="q primary"><b>Main Quest · ${title}${current.heading ? " · "+current.heading : ""}</b>${context()}${next}
          <span>${current.objective}</span>${number===0 && task?.startsWith("Seals recovered") ? `<span>${task}</span>` : ""}</div>` :
          `<div class="q"><b>${questPicker && !title.startsWith("MAIN · ") ? "MAIN · " : ""}${title}</b>${context()}${next}
          <span>${why ? task : text}</span>
          ${why ? `<span>${why}</span>` : text === task ? "" : `<span>${task}</span>`}</div>`;
        const lead = complete && !story.get("tc4_rts_started") && local;
        const showMain = !mainButtons || questPicker.active === 0;
        const mainContent = `${mainButtons}${showMain ? main : ""}
          ${showMain && !lead && (local || why) ? `<div class="q"><b>${location}</b><span>${local || text}</span></div>` : ""}
          ${showMain && returnText ? `<div class="q"><b>Return route</b><span>${returnText}</span></div>` : ""}
          ${showMain && protectedIngredients ? `<div class="q"><b>Protected for the recipe</b><span>${protectedIngredients}</span><span>Crafting uses backpack supplies only.</span></div>` : ""}
          ${showMain && trail.length ? `<div class="q"><b>On the trail</b>${trail.map(note => `<span>· ${note}</span>`).join("")}</div>` : ""}`;
        const sideContent = `${sideButtons}${active ? note(active) : ""}
          ${lead ? `<div class="q secondary"><b>LEAD · Return to Sender</b></div>` : ""}
          ${sides.filter(q => q !== active && (!edition || !q.done)).map(note).join("")}`.trim();
        el.innerHTML = `${hint}${track}${edition ? "" : `<h3>${heading}</h3>`}
          ${questSection("primary", mainContent)}${questSection("secondary", sideContent)}
          <div class="meta">${local || why ? "" : location + " · "}${party}<br>${supplyLabel ? supplyLabel + " · " : ""}Hops ${hops} · Water ${water}</div>`;
        return;
      }
      const clues = [
        ["dry_sample", "Blue residue in the farm water."],
        ["dry_seal", "Someone dug up through the cemetery."],
        ["dry_private", "Melvin will tell them when he is ready."],
        ["dry_public", "Stand beside Melvin when he tells them."],
        ["dry_map", "The leak starts at the brewery."],
        ["dry_supplies", "Six pumps delivered after closing."],
        ["dry_key", "Someone tampered with the safety pin."]
      ];
      el.innerHTML =
        `<h3>Act I · The Dry Valley</h3>${questButtons(questPicker)}<div class="q"><b>${number}/8 · ${title}</b>
        <span>${text} ${text === task ? "" : task}</span></div>` +
        clues
          .filter(([flag]) => story.get(flag))
          .map(([, note]) => `<div class="q done"><span>· ${note}</span></div>`)
          .join("") +
        `<div class="meta">Hops ${hops} · Water ${water}</div>`;
      return;
    }
    drawJobs(pilotGoal(quests, story).sides, "", hops, water);
  }
  function drawJobs(sides, buttons, hops, water) {
    const rows = sides.map(q => `<div class="q${q.done ? " done" : ""}"><b>${q.done ? "✓" : "•"} ${q.title}</b><span>${q.text}</span></div>`);
    el.innerHTML =
      `<h3>Journal</h3>${buttons}${rows.join("") || '<div class="q"><span>Nothing yet. Talk to people, read signs.</span></div>'}` +
      `<div class="meta">Discoveries: ${Number(story.get("discoveries")) || 0}/3 \u00b7 Road north: ${story.get("exit_unlocked") ? "open" : "blocked"}</div>` +
      (hops || water ? `<div class="meta">Hops: ${hops} \u00b7 Water: ${water}</div>` : "");
  }
  function scrollArea() {
    return tab === "quests" && objective ? el : el.querySelector("article") || panel;
  }
  // Use the same buttons and click handlers as pointer input. Reacquire
  // the button after activation because rendering replaces the entire panel.
  function buttons() {
    return [...panel.querySelectorAll("button:enabled")].filter(b=>b.getClientRects().length);
  }
  function highlight(button) {
    panel.querySelector(".pad-focus")?.classList.remove("pad-focus");
    button?.classList.add("pad-focus");
    button?.scrollIntoView({block:"nearest",inline:"nearest"});
  }
  function navigate(direction) {
    const list=buttons();
    const current=panel.querySelector(".pad-focus") || panel.querySelector(".quest-picker .cursor") ||
      panel.querySelector("[data-archive][aria-pressed=true]") || panel.querySelector("[data-index][aria-pressed=true]") ||
      panel.querySelector("nav [aria-pressed=true]");
    if(!current)return;
    if(direction==="a"){
      const key=JSON.stringify(current.dataset);
      const inNav=!!current.closest("nav");
      current.click();
      if(shown)highlight(buttons().find(b=>!!b.closest("nav")===inNav && JSON.stringify(b.dataset)===key) || panel.querySelector("nav [aria-pressed=true]"));
      return;
    }
    const rows=[];
    for(const b of list){
      const top=b.getBoundingClientRect().top;
      if(!rows.length || Math.abs(top-rows.at(-1)[0].getBoundingClientRect().top)>3)rows.push([]);
      rows.at(-1).push(b);
    }
    const i=rows.findIndex(row=>row.includes(current));
    if(i<0)return;
    const row=rows[i], j=row.indexOf(current);
    const step=direction==="up"||direction==="left"?-1:1;
    if(direction==="left"||direction==="right")
      highlight(row[j+step] || list[(list.indexOf(current)+step+list.length)%list.length]);
    else {
      const next=rows[(i+step+rows.length)%rows.length];
      highlight(next[Math.min(j,next.length-1)]);
    }
  }
  let fraction=0;
  return {
    navigate,
    scrollStick(y=0,dt){
      if(Math.abs(y)<=.22){ fraction=0; return; }
      const area=scrollArea();
      fraction+=Math.sign(y)*(Math.abs(y)-.22)/.78*dt*Math.max(300,area.clientHeight*1.8);
      const pixels=Math.trunc(fraction);
      area.scrollTop+=pixels;
      fraction-=pixels;
    },
    toggle(requestedTab) {
      if (shown && !requestedTab) close();
      else show(requestedTab);
    },
    help(subset = null) {
      show("library", subset);
    },
    input(code) {
      const pad = device() === "pad";
      if (pad && ((reading && code === "Escape") ||
          (!reading && code === "Enter" && (tab === "library" || tab === "notes") && el.querySelector("article")))) {
        reading = !reading;
        updateFooter(panel.querySelector("footer"), false);
        return;
      }
      if (["Escape", "Tab", "KeyM", "KeyI"].includes(code)) close();
      else if (edition && tab === "quests" && code === "KeyQ") switchArchive(!archive);
      else if (tab === "quests" && (code === "ArrowUp" || code === "ArrowDown")) selectQuest(code === "ArrowUp" ? -1 : 1);
      else if (tab === "quests" && (code === "KeyT" || code === "Enter")) selectQuest(0);
      else if (code === "PageUp" || code === "PageDown") {
        const area = scrollArea();
        area.scrollTop += (code === "PageUp" ? -1 : 1) * area.clientHeight * 0.8;
      }
      else if (code==="KeyH" && tab==="quests" && objective?.()?.puzzleHelp) requestHint();
      else if (code === "KeyH" || (filter && code === "Enter")) show("library");
      else if (code === "ArrowRight" || code === "ArrowLeft") {
        const delta = code === "ArrowRight" ? 1 : -1;
        show(tabs[(tabs.indexOf(tab) + delta + tabs.length) % tabs.length]);
      } else if ((tab === "library" || tab === "notes") && (code === "ArrowUp" || code === "ArrowDown"))
        select(selected + (code === "ArrowUp" ? -1 : 1));
    },
    update() {
      if (shown && drawn !== key()) {
        const top = el.scrollTop;
        const panelTop = panel.scrollTop, articleTop = el.querySelector("article")?.scrollTop;
        if (device() !== "pad") reading = false;
        render();
        el.scrollTop = top;
        panel.scrollTop = panelTop;
        if (articleTop) el.querySelector("article").scrollTop = articleTop;
      }
    },
    get open() {
      return shown;
    }
  };
}
