import {caption} from "../input/controllers.js";
// The journal inside Trade Town: quests, people, clues and a town map. Test 5’s own
// jobs and field notes are listed too, so nothing goes missing at the bridge.
// Same panel, colours and controls as journal.js; everything shown is worked out from
// the story, so there is nothing extra to save except which quest is tracked.
import { questLog, clues, curios } from "../data/world/npcNetwork/quests.js";
import { CAST } from "../data/world/npcNetwork/cast.js";
import { heard, known, readStory } from "../data/world/npcNetwork/speech.js";
import { SQUARE, YARD, hour, where } from "../data/world/npcNetwork/town.js";

const MAP = 1.85;
const TABS = { quests: "Quests", people: "People", clues: "Clues", town: "Town" };
const esc = text => String(text).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const paras = text => esc(text).split("\n\n").map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
const STYLE = `
#journal.network{width:min(96%,calc(300 * var(--unit)));display:none;flex-direction:column;overflow:hidden}
#journal.network.show{display:flex}
#journal.network>section{overflow:hidden;min-height:0;display:flex;flex-direction:column}
#journal.network .library{height:calc(136 * var(--unit));grid-template-columns:34% 1fr;min-height:0}
#journal.network .library>div,#journal.network article{overflow-y:auto;max-height:none;height:100%;scrollbar-width:thin;box-sizing:border-box}
#journal.network .library button small{display:block;opacity:.75;font-size:.82em}
#journal.network .library button{text-align:left;width:100%}
#journal.network article h3{margin-top:0}
#journal.network article p{margin:.35em 0}
#journal.network .now{border-left:calc(1.5 * var(--unit)) solid #e8bd54;padding-left:.55em;color:#fff2cb}
#journal.network .now.side{border-color:#7fb8a0}
#journal.network .said{margin:.1em 0 .1em .4em}
#journal.network .said b{color:#f1d38a}
#journal.network .said.jack{color:#bfe0c6}
#journal.network .said.note{font-style:italic;color:#b4c6b6}
#journal.network h4{margin:.7em 0 .2em;color:#f1d38a;font-size:1em}
#journal.network .tie{color:#cfe3cf}
#journal.network .track strong{color:inherit}
#journal.network svg{display:block;width:100%;height:calc(136 * var(--unit));background:#1c352b;font-family:var(--game-font)}
`;

export function createNetworkJournal({ townEdition, stage, story, device, world, room, player, valley, onClose }) {
  const doc = stage.ownerDocument, panel = doc.createElement("div"), body = doc.createElement("section"), shade = doc.createElement("div"), style = doc.createElement("style");
  style.textContent = STYLE;
  panel.id = "journal"; panel.className = "network";
  shade.id = "journal-shade"; shade.hidden = true;
  stage.append(style, shade, panel);
  let shown = false, tab = "quests", drawn = "", reading = false;
  const picked = { quests: 0, people: 0, clues: 0 }; // where you were on each page
  const flags = () => story.snapshot();
  const pin = () => Number(story.get("nn_track")) || 0;
  const tracked = q => q.active && pin() === q.n;

  // ---- Pages: [{ title, sub, group, html, quest }]
  const pages = {
    quests() {
      const log = questLog(flags(),!!townEdition), at = where;
      const page = q => {
        const target = q.target && at(q.target, flags(), world);
        return { quest: q.active ? q : null, title: (tracked(q) ? "♣ " : "") + q.title, group: q.done ? "Finished" : q.main ? "Main quest" : "Side quests",
          html: `<h3>${esc(q.title)}</h3>${paras(q.summary)}${q.done ? "" : `<p class="now${q.main ? "" : " side"}"><b>Next</b><br>${esc(q.task)}</p>`}
            ${target ? `<div class="meta">${esc(target.name)}</div>` : ""}${q.steps.map(s => `<div class="q done"><span>✓ ${esc(s.text)}</span></div>`).join("")}
            ${q.active ? `<p><button class="track" data-track aria-pressed="${tracked(q)}">${tracked(q) ? "♣ Tracked" : "Track this"}</button></p>` : ""}` };
      };
      return [...log.filter(q => q.active && q.main), ...log.filter(q => q.active && !q.main), ...log.filter(q => q.done)].map(page).concat(elsewhere());
    },
    people() {
      const now = flags(), has = readStory(story);
      return Object.entries(townEdition?.residents ?? CAST).filter(([id]) => known(id, now)).map(([id, p]) => ({ title: p.name, sub: p.trade,
        html: `<h3>${esc(p.name)}</h3><div class="meta">${esc([p.trade, p.guild].filter(Boolean).join(" · "))}</div>${paras(p.about)}<p class="tie">${esc(p.haunt)}</p>
          ${p.ties.filter(([when]) => story.matches(prefix(when))).map(([, text]) => `<p class="tie">· ${esc(text)}</p>`).join("")}
          ${heard(id, now, townEdition).map(talk => `<h4>${esc(talk.title)}</h4>${talk.lines.map(l => `<p class="said${l.who === "Jim" ? " jack" : l.who ? "" : " note"}">${l.who && l.who !== "Jim" ? `<b>${esc(l.who)}</b> ` : l.who ? "<b>Jim</b> " : ""}${esc(l.text)}</p>`).join("")}`).join("")}` }));
    },
    clues() {
      const found = curios(flags()), n = found.filter(c => c.found).length;
      return [...clues(flags()).map(c => ({ title: (c.clash ? "? " : "") + c.title, group: c.clash ? "Doesn’t add up" : "Clues", html: `<h3>${esc(c.title)}</h3>${paras(c.text)}` }))
        .sort((a, b) => (a.group === b.group ? 0 : a.group === "Clues" ? 1 : -1)),
        ...(n ? [{ title: `Small things ${n}/${found.length}`, group: "For the pleasure of it", html: `<h3>Small things, ${n} of ${found.length}</h3>${found.map(c => (c.found ? `<h4>${esc(c.title)}</h4>${paras(c.text)}` : `<h4>· · ·</h4>`)).join("")}` }] : []),
        ...(valley?.().notes ?? []).map(p => ({ title: p.title, group: "Field notes", html: `<h3>${esc(p.title)}</h3><div class="meta">${esc(p.location)}</div>${paras(p.text)}` }))];
    }
  };
  function elsewhere() {
    if (!valley) return [];
    const { goal, context } = valley();
    return (goal.sides ?? []).filter(q => !q.done && q.text).map(q => ({ title: q.title, group: "Back in the valley",
      html: `<h3>${esc(q.title)}</h3>${paras(context(goal, q) || "")}<p class="now side"><b>Next</b><br>${esc(q.text)}</p><div class="meta">South, over the bridge. Track it once you’re back in the valley.</div>` }));
  }
  const prefix = when => Object.fromEntries(Object.entries(when).map(([k, v]) => ["nn_" + k, v]));

  function town() {
    const t = world[SQUARE], W = t.bounds.maxX, H = t.bounds.maxY, quest = questLog(flags(),!!townEdition).find(tracked), to = quest && where(quest.target, flags(), world);
    const doors = t.interactables.filter(i => /^trade_[a-z]+$/.test(i.id));
    const X = x => (x * MAP).toFixed(1); // streets drawn wider than they are, so the names fit
    const block = d => `<rect x="${X(d.x) - 4}" y="${d.y - 5}" width="8" height="3.6" rx=".4" fill="#a9683a"/><text x="${X(d.x)}" y="${d.id === "trade_weights" ? d.y - 6 : d.y + 1}" text-anchor="middle" font-size="2.7" fill="#f4e6c5">${esc(world[d.id].name.replace(/^The /, ""))}</text>`;
    const door = id => doors.find(d => d.id === id) ?? null;
    const spot = r => (r === SQUARE ? null : r === "nn_loft" ? door("trade_court") : r === YARD ? { x: 48.5, y: 4 } : door(r));
    const dot = (p, c) => p && `<circle cx="${X(p.x)}" cy="${p.y - 3.2}" r="1.7" fill="${c}" stroke="#13271f" stroke-width=".5"/>`;
    return `<svg viewBox="${X(4)} 0 ${X(W - 8)} ${H - 4}" preserveAspectRatio="xMidYMid meet"><rect x="0" y="78" width="${X(W)}" height="10" fill="#3e6770"/><rect x="${X(52)}" y="76" width="${X(8)}" height="12" fill="#8a8c80"/>
      <g fill="#5c4f3c" transform="scale(${MAP} 1)">${roadsOf(t)}</g>${doors.map(block).join("")}
      ${story.get("nn_yard_open") ? `<text x="${X(50.5)}" y="3.6" font-size="2.7" fill="#f1d38a">↑ Passenger Yard</text>` : ""}
      ${to ? dot(spot(to.room) ?? to, "#e8bd54") : ""}${dot(spot(room.id) ?? player, "#cfe3cf")}
      <text x="${X(6)}" y="82.4" font-size="3.2" fill="#fff2cb">${to ? `<tspan fill="#e8bd54">●</tspan> ${esc(quest.title)}` : ""}  <tspan fill="#cfe3cf">●</tspan> Jim</text></svg>`;
  }
  let roadSvg = "";
  const roadsOf = t => roadSvg ||= t.terrain.rows.flatMap((row, y) => [...row.matchAll(/[^g]+/g)].map(m => `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1.05"/>`)).join("");

  // ---- Drawing
  const list = () => pages[tab]?.() ?? [];
  const EMPTY = { people: "Nobody yet. Say hello to somebody.", clues: "Nothing to go on yet.", quests: "" };
  function render() {
    drawn = device() + "/" + story.version;
    const items = list(), at = picked[tab] = Math.max(0, Math.min(items.length - 1, picked[tab] ?? 0));
    const nav = Object.entries(TABS).map(([id, name]) => `<button data-tab="${id}" aria-pressed="${tab === id}">${name}</button>`).join("");
    let group = null;
    body.innerHTML = tab === "town" ? town() : !items.length ? `<p>${EMPTY[tab]}</p>` : `<div class="library"><div>${items.map((p, i) => {
      const head = p.group && p.group !== group ? `<div class="group">${group = p.group}</div>` : "";
      return `${head}<button data-index="${i}" aria-pressed="${i === at}">${esc(p.title)}${p.sub ? `<small>${esc(p.sub)}</small>` : ""}</button>`;
    }).join("")}</div><article>${items[at].html}</article></div>`;
    panel.innerHTML = `<nav>${nav}<button data-close>Close ×</button></nav>`;
    const foot = doc.createElement("footer");
    foot.textContent = footer(items);
    panel.append(body, foot);
    panel.classList.toggle("reading", reading);
    body.querySelector("[data-index][aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
  }
  function footer(items) {
    const d = device(), track = tab === "quests" && items[picked.quests]?.quest;
    if (tab === "town") return hour(story) + "   ·   " + (d === "pad" ? caption("D-pad ← → Tabs   B Back") : d === "keys" ? "← → Tabs   Esc Back" : "Choose a tab");
    if (d === "pad") return caption(`↑ ↓ Select   ${track ? "A Track / Untrack   " : ""}LB/RB Scroll   ← → Tabs   B Back`);
    if (d === "keys") return `↑ ↓ Select   ${track ? "Enter Track / Untrack   " : ""}PgUp/PgDn Scroll   ← → Tabs   Esc Back`;
    return tab === "quests" ? "Choose a quest, then track it. One at a time." : "Choose a name to reread everything they said.";
  }
  function track() {
    const q = tab === "quests" && list()[picked.quests]?.quest;
    if (q) { story.apply({ nn_track: tracked(q) ? -1 : q.n }); render(); }
  }
  function select(i) { const n = list().length; if (n) { picked[tab] = (i + n) % n; render(); } }
  function show(next = tab) {
    tab = TABS[next] ? next : "quests";
    if (tab === "quests" && !shown) picked.quests = Math.max(0, list().findIndex(p => p.quest && tracked(p.quest)));
    shown = true; shade.hidden = false; panel.classList.add("show");
    render();
  }
  function close() { shown = false; shade.hidden = true; panel.classList.remove("show"); onClose?.(); }
  shade.onclick = close;
  panel.onclick = e => {
    const data = e.target.closest("button")?.dataset;
    if (!data) return;
    if (data.close !== undefined) close();
    else if (data.tab) show(data.tab);
    else if (data.track !== undefined) track();
    else if (data.index !== undefined) select(Number(data.index));
  };
  return {
    get open() { return shown; },
    scrollStick(y=0,dt){
      if(Math.abs(y)<=.22)return;
      const article=body.querySelector("article");
      if(article)article.scrollTop+=Math.sign(y)*(Math.abs(y)-.22)/.78*dt*Math.max(300,article.clientHeight*1.8);
    },
    toggle(next) { shown && !next ? close() : show(next); },
    help() { show("quests"); },
    input(code) {
      const names = Object.keys(TABS), step = { ArrowLeft: -1, ArrowRight: 1 }[code];
      if (["Escape", "Tab", "KeyM", "KeyI"].includes(code)) close();
      else if (step) show(names[(names.indexOf(tab) + step + names.length) % names.length]);
      else if (code === "ArrowUp" || code === "ArrowDown") { if (tab !== "town") select(picked[tab] + (code === "ArrowUp" ? -1 : 1)); }
      else if (code === "Enter" || code === "KeyT" || code === "KeyE") track();
      else if (code === "PageUp" || code === "PageDown") { const a = body.querySelector("article"); if (a) a.scrollTop += (code === "PageUp" ? -.8 : .8) * a.clientHeight; }
    },
    update() { if (shown && drawn !== device() + "/" + story.version) render(); }
  };
}
