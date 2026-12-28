// Title screen menu logic (pure: no DOM). Screens: "main" (Continue? / public campaigns / Development / Options / How to Play),
// "campaign" (a campaign that has a save: Continue / New Game), "confirm" (starting over would erase that campaign's
// save), "controls" (How to Play) and "options". view() is plain data for the DOM (title layout: the logo on the left
// over the art). `getOptions()` -> { music: bool, fullscreen: bool, display: "auto" | "stretch", vibration: bool } supplies the current settings for the labels.
import { volumeRows, sliderRows } from "./audioOptions.js";
import { controlsHeading, controlRows } from "./controls.js";

// Explicit launch IDs keep menu placement independent of gameplay flags like
// dungeon and sessionOnly. Register each Development launch here once.
const DEV_GROUPS = [
  { id: "test-campaigns", label: "Test Campaigns", tip: "Try different campaign revisions from oldest to newest.", launches: ["test", "test2", "test3", "test4", "test5", "test6", "test7", "rewritten"] },
  { id: "dungeons", label: "Dungeons", tip: "Test various dungeon concepts and layouts.", launches: [
    "labyrinth", "labyrinth-legacy", "sandbox", "cellar", "root-cellar-v2", "dock",
    "dungeon-crawl", "dungeon-crawl-v2", "dungeon-type-1", "dungeon-type-2", "dungeon-type-3", "claude-dungeon", "claude-dungeon-2", "claude-dungeon-3", "dungeon-2-0", "guild-of-the-flatus-dungeon", "blackthorn-keep"
  ] },
  { id: "combat", label: "Combat", tip: "Test combat systems.", launches: ["combat", "ranged-aim-test", "brewhand-pilot", "brewhand-fork", "malt-trials", "midgame", "midgame-levels", "stress", "first-cultist-story", "first-cultist"] },
  { id: "boss-design", label: "Boss Design", tip: "Fight experimental bosses.", launches: ["claude-boss-1"] },
  { id: "town-design", label: "Town Design", tip: "Walk around experimental towns and hubs.", launches: ["claude-town-1"] },
  { id: "animation", label: "Animation", tip: "Preview illustrated cutscenes.", launches: ["drink","stranger","originalMotion"] },
  { id: "plot-devices", label: "Plot Devices", tip: "Review draft story scenes.", launches: ["betrayal","intro_farty","intro_melvin","intro_tap","powerReveal","farty-reveal-claude","farty-reveal-claude-short","first-cultist-aftermath","powerRevealOriginal","lost-crossing"] },
  { id: "expanse", label: "The Expanse", tip: "Walk the roads beyond the gate.", launches: ["expanse-region","realmStudy"] },
  { id: "isometric", label: "Isometric Testing", tip: "Play the Lost Roads crossing.", launches: ["isoReveal"] },
  { id: "systems", label: "Quest & Systems", tip: "Test various game systems.", launches: ["taste", "trade-town", "roads-remember"] }
];
const REVISION_NOTES = {
  test: "Rotten Woods · Brewery of Doom",
  test2: "Wild Labyrinth · Companions",
  test3: "The Last Round · Tasting Vault",
  test5: "The Last Round · Freight and supper",
  test6: "Gone to Ireland · The missing post",
  test7: "Same story · Shorter exchanges and less repetition",
  rewritten: "Meadow to Trade Town · All new maps",
  test4: "Reworked story · Chapter select"
};
const BACK = { id: "back", label: "Back" };
const SMALL = "Jim McCladder";
const FOOTER = "Up / Down  Navigate   \u2022   Enter  Select";

// campaigns: [{ id, label, hasSave }] (each campaign has its own save file); lastId: the campaign played last, which
// the top "Continue" resumes. pick() returns "continue:<id>" | "new:<id>" (no save to lose) | "erase:<id>" (start over, save wiped)
// | "music" / "fullscreen" | null.
export function createTitleMenu({ campaigns = [{ id: "test", label: "Test Campaign", hasSave: false }], lastId = null, slotCampaign = null, test4Chapters = [], test5Chapters = [], test6Chapters = [], rewrittenChapters = [], getOptions = () => ({ music: true, fullscreen: false }) } = {}) {
  let screen = "main";
  let selected = 0;
  let target = null; // the campaign a confirm / campaign screen is about
  const onOff = (v) => (v ? "On" : "Off");
  const byId = (id) => campaigns.find((c) => c.id === id);
  const campaignItem = c => ({ id: "campaign", label: c.label, campaign: c.id });
  const tools = new Map(campaigns.filter(c => c.development).map(c => [c.id, campaignItem(c)]));
  const chapters = { test4:test4Chapters, test5:test5Chapters, test6:test6Chapters, test7:test6Chapters, rewritten:rewrittenChapters };
  for (const key of Object.keys(chapters)) if (tools.has(key))
    tools.set(key, { ...tools.get(key), id:key+"-chapters" });
  const chapterRows = key => chapters[key].filter(c => /^[a-z0-9][a-z0-9_-]*$/.test(c.id) && typeof c.label === "string" && c.label.trim()).map(c => ({id:"chapter", campaign:key, chapter:c.id,label:c.label}));
  if (tools.has("test6")) tools.set("drink",{id:"drink",label:"Jim drinks a beer"});
  if (tools.has("test6")) tools.set("stranger",{id:"stranger",label:"The hooded stranger"});
  if (tools.has("test6")) tools.set("originalMotion",{id:"originalMotion",label:"Original Art · High-Res Motion"});
  if (tools.has("test6")) tools.set("betrayal",{id:"betrayal",label:"John’s Tragedy"});
  if (tools.has("test6")) {
    tools.set("intro_melvin",{id:"intro_melvin",label:"Meeting Melvin"});
    tools.set("intro_tap",{id:"intro_tap",label:"The Dry Tap Publican"});
    tools.set("powerReveal",{id:"powerReveal",label:"Farty’s Power Reveal"});
    tools.set("powerRevealOriginal",{id:"powerRevealOriginal",label:"Farty’s Power Reveal · Original Preview"});
    tools.set("realmStudy",{id:"realmStudy",label:"Original Visual Study"});
    tools.set("isoReveal",{id:"isoReveal",label:"Lost Roads · Isometric Reveal Test"});
    tools.set("intro_farty",{id:"intro_farty",label:"Meeting Mr. Farty Pants"});
  }
  if (tools.has("test3")) tools.set("taste", { id: "taste", label: "Tasting Vault · Practice" });
  const folders = DEV_GROUPS.map(({ launches, ...group }) => ({
    ...group, rows: launches.map(key => tools.get(key)).filter(Boolean)
  })).filter(folder => folder.rows.length);
  const shortcut = slotCampaign === "adventure" && byId("adventure") && tools.has("test6");
  if (shortcut) folders.find(f => f.id === "test-campaigns").rows.push({
    id: "campaign", campaign: "adventure", label: "Original Adventure · Save Slots"
  });
  const folderFor = id => folders.find(folder => folder.id === id);
  const resume = slotCampaign ? null : byId(lastId) && byId(lastId).hasSave ? byId(lastId) : campaigns.find((c) => c.hasSave) || null; // what Continue resumes
  const items = () => {
    if (screen === "development") return [...folders, BACK];
    if (screen.endsWith("-chapters")) {
      const campaign = screen.split("-")[0];
      return [{id:"campaign",label:"Play Full Campaign",campaign},...chapterRows(campaign),BACK];
    }
    const folder = folderFor(screen);
    if (folder) return [...folder.rows, BACK];
    if (screen === "confirm") return [{ id: "back", label: "Keep my progress" }, { id: "erase", label: "Erase and start over" }];
    if (screen === "campaign") return [{ id: "continue", label: "Continue" }, { id: "ask-erase", label: "New Game" }, { id: "back", label: "Back" }];
    if (screen === "controls") return [{ id: "back", label: "Back" }];
    if (screen === "options") {
      const o = getOptions();
      return [{ id: "music", label: `Sound: ${onOff(o.music)}` }, { id: "fullscreen", label: `Fullscreen: ${onOff(o.fullscreen)}` }, { id: "display", label: `Screen: ${o.display === "stretch" ? "Stretch to fill" : "Auto"}` }, { id: "vibration", label: `Vibration: ${onOff(o.vibration !== false)}` }, {id:"controller",label:"Controller Test"}, ...volumeRows(o), { id: "back", label: "Back" }];
    }
    return [...(resume ? [{ id: "continue", label: campaigns.length > 1 ? "Continue · " + (resume.id === "adventure" ? "Adventure" : resume.label) : "Continue", campaign: resume.id }] : []),
      ...campaigns.filter(c => !c.development).flatMap(c => c.id==="adventure" && tools.has("test6") ? [campaignItem(c),tools.get("test6")] : [campaignItem(c)]),
      ...(folders.length ? [{ id: "development", label: "Development" }] : []),
      { id: "options", label: "Options" }, { id: "controls", label: "How to Play" }];
  };
  const go = (s, sel) => { screen = s; selected = sel; };
  // Back from an erase prompt returns directly to the chosen test, just
  // like Back from Continue. Only the Development branch needs this trail.
  const trail = [];
  const enter = id => {
    trail.push({ screen, selected });
    go(id, 0);
  };
  const api = {
    move(delta) { const n = items().length; selected = (selected + delta + n) % n; },
    select(i) { if (Number.isInteger(i) && i >= 0 && i < items().length) selected = i; },
    // Confirm the highlighted item (or item i).
    pick(i = selected) {
      api.select(i);
      const item = items()[selected], id = item.id;
      if (id === "campaign") {
        const c = byId(shortcut && screen === "main" && item.campaign === "adventure" ? "test6" : item.campaign);
        if (c.id === slotCampaign) return "slots";
        if (!c.hasSave) return `new:${c.id}`;
        target = c.id;
        const next = !chapters[c.id] && resume?.id === c.id ? "confirm" : "campaign";
        if (c.development) enter(next);
        else go(next, 0);
        return null;
      }
      if (id.endsWith("-chapters")) { enter(id); return null; }
      if (id === "chapter") return "chapter:" + item.campaign + ":" + item.chapter;
      if (id === "continue") return `continue:${item.campaign || target}`;
      if (id === "ask-erase") { go("confirm", 0); return null; } // safe choice is pre-selected
      if (id === "erase") return `erase:${target}`;
      if (id === "development" || folderFor(id)) { enter(id); return null; }
      if (id === "back") { api.back(); return null; }
      if (id === "controls") { go("controls", 0); return null; }
      if (id === "options") { go("options", 0); return null; }
      return id;
    },
    back() {
      const parent = trail.pop();
      if (parent) go(parent.screen, parent.selected);
      else if (screen !== "main") go("main", 0);
    },
    view() {
      const label = (byId(target) || {}).label || "";
      const folder = folderFor(screen);
      const base = screen === "main" ? { layout: "left", small: "", subtitle: "and the Lost Roads of\nSchnitzelfritz Valley", big: "JIM\nMcCLADDER", heading: "", lines: [], footer: FOOTER }
        : screen === "controls" ? { layout: "center", small: "", big: "How to Play", heading: controlsHeading(), lines: controlRows(), scroll: true }
        : screen === "development" ? { layout: "center", small: SMALL, big: "Development", heading: "", lines: [], scrollItems: true }
        : screen.endsWith("-chapters") ? { layout:"center",small:"Test Campaigns",big:byId(screen.split("-")[0]).label,heading:"",lines:[],scrollItems:true }
        : folder ? { layout: "center", small: "Development", big: folder.label, heading: "", lines: [], scrollItems: true }
        : screen === "options" ? { layout: "center", small: "", big: "Options", heading: "Drag sliders or use Left / Right.", lines: [] }
        : screen === "campaign" ? { layout: "center", small: SMALL, big: label, heading: "", lines: [] }
        : { layout: "center", small: "", big: "Jim McCladder", heading: `Start over? Your saved progress in ${label} will be erased.`, lines: [] };
      const rows=items(), current=rows[selected];
      if (screen === "test-campaigns") base.summaries = rows.map(row => REVISION_NOTES[row.campaign] || "");
      const tip = screen !== "main" ? current.tip :
        current.id === "campaign" && current.campaign === "adventure" ? "Help Jim find a pint in Schnitzelfritz Valley, where the dead walk and the taps run dry." :
        current.id==="campaign" && current.campaign==="smash" ? "Choose a fighter and brave a randomly generated dungeon to rescue brewers or recover lost treasures." :
        current.id==="development" ? "Try test campaigns, explore dungeons and experiment with game mechanics." : null;
      return { screen, ...base, ...(tip && {tip}), items: rows.map((x) => x.label), ...sliderRows(rows), selected };
    }
  };
  return api;
}
