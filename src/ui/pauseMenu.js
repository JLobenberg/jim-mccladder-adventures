// In-game menu logic (pure: no DOM). Screens: "main" (Resume / Save Game / Settings / Controls / Exit to Main
// Menu), "controls", "confirm-exit" (unsaved changes), "summary" (pilot / dungeon cleared), "defeat" (0 hp: Retry Room / Return to Main Menu).
// pick() returns an action for main.js: "resume" | "save" | "music" | "fullscreen" | "display" | "vibration" | "compass" | "exit" | "save-exit" | "retry" | null.
import { volumeRows, sliderRows } from "./audioOptions.js";
import { controlsHeading, controlRows } from "./controls.js";
import { deathLine } from "../sim/smashTrail.js";
import { createStory } from "../story/story.js";

// Travel reloads the frame. Keep the rotation in this tab, independent
// of campaign checkpoints, saved slots and Smash's seeded death count.
let deaths;
export function nextCampaignEpitaph() {
  const key = "jim.ui.obituaries";
  if (deaths === undefined) {
    deaths = 0;
    try {
      const count = Number(sessionStorage.getItem(key));
      if (Number.isSafeInteger(count) && count >= 0) deaths = count;
    } catch { /* Start in memory. */ }
  }
  // Give the existing line selector its own disposable counter. It must
  // never read or write the actual story of either game mode.
  const line = deathLine(createStory({smash_deaths: deaths++}), 0);
  try { sessionStorage.setItem(key, String(deaths)); } catch { /* Continue in memory. */ }
  return line;
}

export function defeatPresentation(line) {
  return { small: "", big: "You died", heading: line, lines: [] };
}

const onOff = (v) => (v ? "On" : "Off");

// `getOptions()` -> { music, fullscreen, display } supplies the live settings for the Music / Fullscreen / Screen lines.
export function createPauseMenu({ allowed = () => true, smash = false, sessionOnly = false, panel = null, party = null, retry = false, defeatRetry = "Retry Room", getOptions = () => ({ music: true, fullscreen: false, display: "auto" }) } = {}) {
  let screen = "main", returnScreen = "main";
  let selected = 0;
  let notice = "", epitaph="", retreatLabel="";
  let summary = [], summaryTitle = "Pilot Complete";
  const items = (o = getOptions()) => ({
    main: [{ id: "resume", label: "Resume" }, ...(retry ? [{id:"retry",label:typeof retry==="string"?retry:"Retry Bout"}] : []), ...(panel ? [{id:"panel",label:"Developer panel"}] : []), ...(o.hitboxes !== undefined ? [{id:"hitboxes",label:`Hitboxes: ${onOff(o.hitboxes)}`}] : []), ...(allowed("Backpack") ? [{ id: "inventory", label: "Inventory" }] : []), ...(sessionOnly ? [] : [{ id: "save", label: "Save Game" }]),
        ...(party ? [{ id: "party", label: "Party" }] : []),
        { id: "settings", label: "Settings" },
        { id: "controls", label: "Controls" }, ...(allowed("Journal") ? [{ id: "tutorials", label: "Tutorials" }] : []), { id: "exit", label: "Exit to Main Menu" }],
    settings: [
        { id: "music", label: `Sound: ${onOff(o.music)}` }, { id: "fullscreen", label: `Fullscreen: ${onOff(o.fullscreen)}` },
        { id: "display", label: `Screen: ${o.display === "stretch" ? "Stretch to fill" : "Auto"}` },
        { id: "vibration", label: `Vibration: ${onOff(o.vibration !== false)}` },
        ...(o.compass !== undefined ? [{ id: "compass", label: `${o.compassGuidance ? "Compass guidance" : "Compass"}: ${onOff(o.compass)}` }] : []),
        ...(smash && o.tips !== undefined ? [{id:"tips",label:`In-game tutorials: ${onOff(o.tips)}`}] : []),
        ...volumeRows(o), { id: "back", label: "Back" }],
    party: [{id:"back", label:"Back"}],
    panel: panel?.items(),
    flags: [{id:"back",label:"Back"}],
    wipe: [{id:"back",label:"Cancel"},{id:"erase-lab",label:"Reset sandbox"}],
    controls: [{ id: "back", label: "Back" }],
    "confirm-exit": sessionOnly
      ? [{ id: "exit-now", label: "Exit to Main Menu" }, { id: "back", label: "Cancel" }]
      : [{ id: "save-exit", label: "Save and exit" }, { id: "exit-now", label: "Exit without saving" }, { id: "back", label: "Cancel" }],
    summary: [{ id: "resume", label: "Keep exploring" }, ...(smash ? [{id:"retry",label:"New Dungeon"}] : []), { id: "exit", label: "Exit to Main Menu" }],
    defeat: [{ id: "retry", label: smash ? "Return to "+retreatLabel : defeatRetry }, { id: "exit", label: "Return to Main Menu" }]
  })[screen];
  const go = (s, sel = 0) => { screen = s; selected = sel; notice = ""; };
  const api = {
    open() { go("main"); },
    openParty() { if (party) go("party"); },
    openPanel() { if (panel) go("panel"); },
    openSummary(lines, title = "Pilot Complete") { summary = lines; summaryTitle = title; go("summary"); },
    openDefeat(line, label) { epitaph=line; retreatLabel=label; go("defeat"); }, // 0 hp in a room that waits for a choice: Retry Room / Return to Main Menu
    // Shows a one-line message ("Game saved") until the next move.
    setNotice(text) { notice = text; },
    move(delta) { const n = items().length; selected = (selected + delta + n) % n; },
    select(i) { if (Number.isInteger(i) && i >= 0 && i < items().length) selected = i; },
    pick(i = selected) {
      api.select(i);
      const id = items()[selected].id;
      if (panel && ["panel","flags","wipe"].includes(id)) { go(id); return null; }
      if (panel && ["panel","flags","wipe"].includes(screen)) {
        if (id==="back") { screen==="panel" ? go("main",1) : go("panel"); return null; }
        if (id==="reset" || id==="erase-lab") return id;
        notice=panel.run(id); return null;
      }
      if (id === "party") { api.openParty(); return null; }
      if (screen === "party") { go("main"); selected = items().findIndex(x => x.id === "party"); return null; }
      if (id === "controls" || id === "settings") { go(id); return null; }
      if (id === "back") {
        const focus = screen === "confirm-exit" ? "exit" : screen;
        go(focus === "exit" ? returnScreen : "main");
        selected = items().findIndex(x => x.id === focus);
        return null;
      }
      if (id === "exit") {
        returnScreen = screen; go("confirm-exit"); return null;
      }
      if (id === "exit-now") return "exit";
      if (id === "save") return "save";
      return id; // resume | save-exit | music | fullscreen | display (the toggles keep the menu open)
    },
    back() {
      if (["panel","flags","wipe"].includes(screen)) { screen==="panel" ? go("main",1) : go("panel"); return; }
      if (["party", "controls", "settings", "confirm-exit"].includes(screen)) api.pick(items().length - 1); },
    view() {
      const v = {
        main: { small: smash ? "Dungeon Smash" : sessionOnly ? "Temporary session" : "", big: "Paused", heading: notice, lines: [] },
        settings: { small: "", big: "Settings", heading: "Drag sliders or use Left / Right.", lines: [] },
        party: { small:"", big:"Party", lines:screen === "party" ? party() : [] },
        panel: {small:"",big:"Developer",heading:notice,lines:[]},
        flags: {small:"",big:"Dungeon state",heading:"Flags and counters",lines:screen==="flags" ? panel.flags() : [],scroll:true},
        wipe: {small:"",big:"Start over?",heading:"Erase only the Dungeon Sandbox save?",lines:[]},
        controls: { small: "", big: "Controls", heading: controlsHeading(), lines: controlRows(), scroll: true },
        "confirm-exit": smash
          ? { small: "", big: "Return to main menu?", heading: "Your current dungeon run will end.", lines: [] }
          : sessionOnly
          ? { small: "", big: "End session?", heading: "Leaving discards this test run.", lines: [] }
          : { small: "", big: "Save before leaving?", heading: notice || (returnScreen === "defeat" ? "Save the last checkpoint before defeat?" : "Leaving without saving discards changes since your last save."), lines: [] },
        summary: { small: "", big: summaryTitle, heading: "", lines: summary },
        defeat: smash || epitaph ? defeatPresentation(epitaph) : { small: "", big: "Defeated", heading: "The cellar wins this round.", lines: [] }
      }[screen];
      return { screen, ...v, items: items().map((x) => x.label), ...sliderRows(items()), selected };
    }
  };
  return api;
}
