import test from "node:test";
import assert from "node:assert/strict";
import { createTitleMenu } from "../src/ui/titleMenu.js";
import { nameKeys, editText } from "../src/ui/nameKeyboard.js";
const C = (hasSave) => [{ id: "test", label: "Test Campaign", hasSave }];
const WITH = { campaigns: C(true), lastId: "test" };
const WITHOUT = { campaigns: C(false), lastId: "test" };

test("without a save the choices are Test Campaign, Options and How to Play; the adventure starts at once", () => {
  const m = createTitleMenu(WITHOUT);
  assert.deepEqual(m.view().items, ["Test Campaign", "Options", "How to Play"]);
  assert.equal(m.pick(), "new:test");
});

test("with a save, Continue comes first and is selected", () => {
  const m = createTitleMenu(WITH);
  assert.deepEqual(m.view().items, ["Continue", "Test Campaign", "Options", "How to Play"]);
  assert.equal(m.view().selected, 0);
  assert.equal(m.pick(), "continue:test");
});

test("selection wraps", () => {
  const m = createTitleMenu(WITH);
  m.move(-1);
  assert.equal(m.view().selected, 3);
  m.move(1);
  assert.equal(m.view().selected, 0);
});

test("Test Campaign over a save asks first, with the safe choice selected", () => {
  const m = createTitleMenu(WITH);
  m.move(1);
  assert.equal(m.pick(), null);
  const v = m.view();
  assert.equal(v.screen, "confirm");
  assert.match(v.heading, /erased/);
  assert.equal(v.selected, 0);
  assert.equal(v.items[0], "Keep my progress");
  assert.equal(m.pick(), null, "confirming the safe choice goes back");
  assert.equal(m.view().screen, "main");
  assert.equal(m.view().selected, 0, "back on Continue");
  m.pick(1); m.move(1);
  assert.equal(m.pick(), "erase:test");
});

test("back() leaves the confirmation; clicking an item picks it", () => {
  const m = createTitleMenu(WITH);
  m.pick(1);
  m.back();
  assert.equal(m.view().screen, "main");
  assert.equal(m.pick(0), "continue:test");
  m.select(9);
  assert.equal(m.view().selected, 0, "out-of-range select ignored");
});

test("Options toggles music and fullscreen from live settings; the main screen uses the title layout", () => {
  const opts = { music: true, fullscreen: false };
  const m = createTitleMenu({ ...WITHOUT, getOptions: () => opts });
  assert.equal(m.view().layout, "left");
  assert.match(m.view().footer, /Navigate/);
  m.move(1);
  assert.equal(m.pick(), null);
  assert.deepEqual(m.view().items, ["Sound: On", "Fullscreen: Off", "Screen: Auto", "Vibration: On", "Controller Test", "Music volume", "Game effects volume", "Back"]);
  assert.equal(m.view().layout, "center");
  assert.equal(m.pick(0), "music");
  opts.music = false; opts.fullscreen = true;
  assert.deepEqual(m.view().items, ["Sound: Off", "Fullscreen: On", "Screen: Auto", "Vibration: On", "Controller Test", "Music volume", "Game effects volume", "Back"]);
  assert.equal(m.view().screen, "options", "toggling stays on the screen");
  assert.equal(m.pick(2), "display");
  opts.display = "stretch";
  assert.equal(m.view().items[2], "Screen: Stretch to fill");
  assert.equal(m.pick(3), "vibration");
  assert.equal(m.pick(4), "controller");
  assert.equal(m.pick(7), null);
  assert.equal(m.view().screen, "main");
});

test("Continue identifies which campaign will resume", () => {
  const campaigns = [...C(true), { id: "adventure", label: "Start the Adventure", hasSave: true }];
  for (const [lastId, name] of [["test", "Test Campaign"], ["adventure", "Adventure"]]) {
    const menu = createTitleMenu({ campaigns, lastId });
    assert.equal(menu.view().items[0], "Continue · " + name);
    assert.equal(menu.pick(), "continue:" + lastId);
  }
});

test("a named Adventure always opens its slot list, even when another campaign was played last", () => {
  const campaigns = [{ id: "adventure", label: "Start the Adventure", hasSave: true }, ...C(true)];
  const menu = createTitleMenu({ campaigns, slotCampaign: "adventure", lastId: "test" });
  assert.equal(menu.pick(), "slots");
  menu.pick(1);
  assert.equal(menu.view().screen, "campaign");
});

function pickLabel(menu, label) {
  const row = menu.view().items.indexOf(label);
  assert.notEqual(row, -1, label);
  return menu.pick(row);
}

const groups = {
  "Test Campaigns": ["test", "test2", "test3", "test4", "test5", "test6", "test7", "rewritten"],
  Dungeons: ["labyrinth", "labyrinth-legacy", "sandbox", "cellar", "root-cellar-v2", "dock",
    "dungeon-crawl", "dungeon-crawl-v2", "dungeon-type-1", "dungeon-type-2", "dungeon-type-3", "claude-dungeon", "claude-dungeon-2", "claude-dungeon-3", "dungeon-2-0", "guild-of-the-flatus-dungeon", "blackthorn-keep"],
  Combat: ["combat", "ranged-aim-test", "brewhand-pilot", "brewhand-fork", "malt-trials", "midgame", "midgame-levels", "stress", "first-cultist-story", "first-cultist"],
  "Boss Design": ["claude-boss-1"],
  "Town Design": ["claude-town-1"],
  Animation: ["drink","stranger","originalMotion"],
  "Plot Devices": ["betrayal","intro_farty","intro_melvin","intro_tap","powerReveal","farty-reveal-claude","farty-reveal-claude-short","first-cultist-aftermath","powerRevealOriginal","lost-crossing"],
  "The Expanse": ["expanse-region","realmStudy"],
  "Isometric Testing": ["isoReveal"],
  "Quest & Systems": ["taste", "trade-town", "roads-remember"]
};

test("numbered campaign summaries stay with their rows and out of chapter selection", async () => {
  const { CAMPAIGNS } = await import("../src/data/campaigns.js");
  const menu = createTitleMenu({ campaigns: CAMPAIGNS });
  pickLabel(menu, "Development");
  pickLabel(menu, "Test Campaigns");
  const { items, summaries } = menu.view();
  assert.deepEqual(items, [1, 2, 3, 4, 5, 6].map(n => "Test Campaign " + n).concat("Test Campaign 7 · Tighter Dialogue","Claude’s Rewritten Campaign","Back"));
  [/Brewery/, /Labyrinth/, /Tasting Vault/, /Chapter/, /Freight/, /Ireland/, /Shorter exchanges/].forEach((pattern, i) => assert.match(summaries[i], pattern));
  assert.match(summaries[7], /Trade Town/);
  assert.equal(summaries[8], "");
  menu.pick(3);
  assert.equal(menu.view().summaries, undefined);
  menu.back();
  assert.equal(menu.view().selected, 3);
});

test("every Development launch has one category and its original action", async () => {
  const { CAMPAIGNS } = await import("../src/data/campaigns.js");
  const { listSaves } = await import("../src/save/save.js");
  const menu = createTitleMenu({ campaigns: listSaves(CAMPAIGNS, null), slotCampaign: "adventure" });
  assert.deepEqual(menu.view().items, ["Start the Adventure", "Test Campaign 6", "Dungeon Smash", "Development", "Options", "How to Play"]);
  assert.equal(menu.pick(0), "new:test6");
  assert.equal(menu.pick(2), "new:smash");
  pickLabel(menu, "Development");
  assert.deepEqual(menu.view().items, [...Object.keys(groups), "Back"]);
  const launches = [];
  for (const [folder, ids] of Object.entries(groups)) {
    pickLabel(menu, folder);
    const v = menu.view();
    assert.equal(v.big, folder);
    assert.ok(v.scrollItems);
    assert.equal(v.selected, 0);
    const labels = ids.map(id => id === "realmStudy" ? "Original Visual Study" : id === "isoReveal" ? "Lost Roads · Isometric Reveal Test" : id === "intro_melvin" ? "Meeting Melvin" : id === "powerRevealOriginal" ? "Farty’s Power Reveal · Original Preview" : id === "powerReveal" ? "Farty’s Power Reveal" : id === "intro_tap" ? "The Dry Tap Publican" : id === "intro_farty" ? "Meeting Mr. Farty Pants" : id === "betrayal" ? "John’s Tragedy" : id === "originalMotion" ? "Original Art · High-Res Motion" : id === "stranger" ? "The hooded stranger" : id === "drink" ? "Jim drinks a beer" : id === "taste" ? "Tasting Vault · Practice" : CAMPAIGNS.find(c => c.id === id).label);
    if (folder === "Test Campaigns") labels.push("Original Adventure · Save Slots");
    assert.deepEqual(v.items, [...labels, "Back"]);
    ids.forEach((id, row) => {
      let action = menu.pick(row);
      if (["test4","test5","test6","test7","rewritten"].includes(id)) {
        assert.equal(action,null);
        action = pickLabel(menu,"Play Full Campaign");
        menu.back();
      }
      assert.equal(action, ["drink","stranger","originalMotion","betrayal","intro_farty","intro_melvin","intro_tap","powerReveal","powerRevealOriginal","isoReveal","realmStudy","taste"].includes(id) ? id : "new:" + id);
      launches.push(action);
    });
    if (folder === "Test Campaigns") assert.equal(pickLabel(menu,"Original Adventure · Save Slots"),"slots");
    menu.move(1);
    assert.equal(menu.view().items[menu.view().selected], "Back");
    menu.pick();
    assert.equal(menu.view().items[menu.view().selected], folder);
  }
  const expected = CAMPAIGNS.filter(c => c.development).map(c => "new:" + c.id);
  assert.deepEqual(launches.sort(), [...expected, "taste","drink","stranger","originalMotion","betrayal","intro_farty","intro_melvin","intro_tap","powerReveal","powerRevealOriginal","isoReveal","realmStudy"].sort());
  menu.back();
  assert.equal(menu.view().items[menu.view().selected], "Development");
});

test("saved tests retain Continue, protected reset and focus while temporary launches ignore stale saves", async () => {
  const { CAMPAIGNS } = await import("../src/data/campaigns.js");
  const { listSaves } = await import("../src/save/save.js");
  const storage = { getItem: () => JSON.stringify({ v: 2, room: "wild_gate" }) };
  const menu = createTitleMenu({ campaigns: listSaves(CAMPAIGNS, storage), slotCampaign: "adventure", lastId: "test3" });
  assert.equal(menu.pick(), null);
  assert.equal(menu.pick(), "continue:test6");
  menu.back();
  assert.equal(menu.pick(2), "new:smash");
  pickLabel(menu, "Development");
  for (const [folder, ids] of Object.entries(groups)) {
    pickLabel(menu, folder);
    ids.forEach((id, row) => {
      if (["drink","stranger","originalMotion","betrayal","intro_farty","intro_melvin","intro_tap","powerReveal","powerRevealOriginal","isoReveal","realmStudy","taste"].includes(id)) return assert.equal(menu.pick(row), id);
      if (CAMPAIGNS.find(c => c.id === id).sessionOnly) return assert.equal(menu.pick(row), "new:" + id);
      menu.pick(row);
      if (["test4","test5","test6","test7","rewritten"].includes(id)) pickLabel(menu,"Play Full Campaign");
      assert.equal(menu.pick(), "continue:" + id);
      menu.back();
      if (["test4","test5","test6","test7","rewritten"].includes(id)) menu.back();
      assert.equal(menu.view().selected, row);
      menu.pick();
      if (["test4","test5","test6","test7","rewritten"].includes(id)) pickLabel(menu,"Play Full Campaign");
      pickLabel(menu, "New Game");
      assert.equal(menu.view().selected, 0);
      assert.equal(menu.view().items[0], "Keep my progress");
      assert.equal(menu.pick(1), "erase:" + id);
      menu.back();
      if (["test4","test5","test6","test7","rewritten"].includes(id)) menu.back();
      assert.equal(menu.view().big, folder);
      assert.equal(menu.view().selected, row);
    });
    menu.back();
    assert.equal(menu.view().items[menu.view().selected], folder);
  }
});

test("Development hides empty categories and Practice without Test Campaign 3", () => {
  const menu = createTitleMenu({ campaigns: [{ ...C(false)[0], development: true }] });
  pickLabel(menu, "Development");
  assert.deepEqual(menu.view().items, ["Test Campaigns", "Back"]);
});

test("Wild Labyrinth always starts in the Halls, even with stale save data", async () => {
  const { CAMPAIGNS, campaignById } = await import("../src/data/campaigns.js");
  const { companyRooms } = await import("../src/data/company.js");
  const { openingMusic } = await import("../src/data/music.js");
  const { createStory } = await import("../src/story/story.js");
  const { nextScene } = await import("../src/story/company.js");
  const { listSaves } = await import("../src/save/save.js");
  const storage = { getItem: () => JSON.stringify({ v: 2, room: "wild_gate" }) };
  const menu = createTitleMenu({ campaigns: listSaves(CAMPAIGNS, storage), slotCampaign: "adventure" });
  menu.move(menu.view().items.indexOf("Development"));
  menu.pick();
  pickLabel(menu, "Dungeons");
  menu.select(menu.view().items.indexOf("Wild Labyrinth"));
  assert.equal(menu.view().items[menu.view().selected], "Wild Labyrinth");
  assert.equal(menu.pick(), "new:labyrinth");
  const shortcut = campaignById("labyrinth");
  assert.equal(shortcut.sessionOnly, true);
  const room = companyRooms[shortcut.start];
  assert.equal(room.id, "wild_halls");
  assert.equal(nextScene({ room, player: room.playerStart }, createStory(shortcut.initial)), null);
  assert.deepEqual(openingMusic(room, shortcut.initial), {});
});

test("temporary runs offer an exit confirmation without saving or sandbox controls", async () => {
  const { createPauseMenu } = await import("../src/ui/pauseMenu.js");
  const menu = createPauseMenu({ sessionOnly: true });
  assert.ok(!menu.view().items.includes("Save Game"));
  assert.ok(!menu.view().items.includes("Developer panel"));
  menu.move(-1);
  menu.pick();
  assert.deepEqual(menu.view().items, ["Exit to Main Menu", "Cancel"]);
  menu.back();
  assert.equal(menu.view().screen, "main");
  menu.pick();
  assert.equal(menu.pick(), "exit");
  assert.ok(createPauseMenu().view().items.includes("Save Game"));
});

test("Root Cellar starts a fresh temporary Company run with the farm gate open and cellar untouched", async () => {
  const { CAMPAIGNS, campaignById } = await import("../src/data/campaigns.js");
  const { companyRooms } = await import("../src/data/company.js");
  const { createStory } = await import("../src/story/story.js");
  const { companyObjective } = await import("../src/story/company.js");
  const { listSaves } = await import("../src/save/save.js");
  const { createInventory, addItem } = await import("../src/sim/inventory.js");
  const storage = { getItem: () => JSON.stringify({ v: 2, room: "dry_vault" }) };
  const menu = createTitleMenu({ campaigns: listSaves(CAMPAIGNS, storage), slotCampaign: "adventure" });
  pickLabel(menu, "Development");
  pickLabel(menu, "Dungeons");
  assert.equal(menu.view().items.filter(label => label === "Root Cellar").length, 1);
  assert.equal(pickLabel(menu, "Root Cellar"), "new:cellar");
  const c = campaignById("cellar");
  assert.ok(c.development && c.sessionOnly);
  const hall = companyRooms[c.start], story = createStory(c.initial);
  assert.equal(hall.id, "dry_root");
  assert.equal(hall.dungeon.id, "dry_root");
  assert.ok(story.matches(companyRooms.dry_village.exits.find(z => z.id === "north").when));
  assert.ok(hall.cast.every(n => story.get(n.joinedWhen)));
  assert.ok(hall.gates.every(g => !story.get(g.openWhen)));
  assert.ok(!Object.keys(c.initial).some(k => k.startsWith("root_") || k.startsWith("got_")));
  assert.match(companyObjective(story,hall.id).local,/Pumps north/);
  const pack = createInventory();
  for (const [id, qty] of Object.entries(c.kit)) assert.ok(addItem(pack,id,qty).ok);
  assert.ok(pack.backpack.includes(null));
});

test("Party is available only with a roster and returns focus to its pause row", async () => {
  const { createPauseMenu } = await import("../src/ui/pauseMenu.js");
  assert.ok(!createPauseMenu().view().items.includes("Party"));
  const party = ["Jim · 4/5 hearts"];
  const menu = createPauseMenu({ party: () => party });
  const row = menu.view().items.indexOf("Party");
  menu.pick(row);
  assert.deepEqual(menu.view().lines, party);
  menu.back();
  assert.equal(menu.view().selected, row);
  party.push("Melvin");
  menu.openParty();
  assert.deepEqual(menu.view().lines, party);
  menu.pick();
  assert.equal(menu.view().screen, "main");
});

test("Adventure, Smash and Development describe their destinations on the main menu",()=>{
  const m=createTitleMenu({campaigns:[
    {id:"adventure",label:"Start the Adventure",hasSave:true},
    {id:"smash",label:"Dungeon Smash"},
    {id:"test3",label:"Test 3",development:true}
  ]});
  for(const [i,label] of m.view().items.entries()){
    m.select(i);
    const tip=m.view().tip;
    if(label==="Start the Adventure")assert.match(tip,/Jim.*pint.*Schnitzelfritz Valley/);
    else if(label==="Dungeon Smash")assert.match(tip,/randomly generated dungeon/);
    else if(label==="Development"){
      assert.match(tip,/test campaigns/);
      m.pick();
      assert.match(m.view().tip, /oldest to newest/);
      m.pick();
      assert.equal(m.view().tip,undefined);
      m.back();m.back();
    }else assert.equal(tip,undefined);
  }
});

test("Development popups follow the selected category and clear on Back and inside folders", async () => {
  const { CAMPAIGNS } = await import("../src/data/campaigns.js");
  const menu = createTitleMenu({ campaigns: CAMPAIGNS });
  pickLabel(menu, "Development");
  const tips = {
    "Test Campaigns": "Try different campaign revisions from oldest to newest.",
    Dungeons: "Test various dungeon concepts and layouts.",
    Combat: "Test combat systems.",
    "Boss Design": "Fight experimental bosses.",
    "Town Design": "Walk around experimental towns and hubs.",
    Animation: "Preview illustrated cutscenes.",
    "Plot Devices": "Review draft story scenes.",
    "The Expanse": "Walk the roads beyond the gate.",
    "Isometric Testing": "Play the Lost Roads crossing.",
    "Quest & Systems": "Test various game systems."
  };
  for (const label of menu.view().items) {
    assert.equal(menu.view().tip, tips[label], label);
    if (label === "Back") break;
    menu.pick();
    assert.equal(menu.view().tip, undefined);
    menu.back();
    assert.equal(menu.view().tip, tips[label]);
    menu.move(1);
  }
});

test("the pad keyboard reaches every key, wraps and keeps its column across wide keys", () => {
  const pad = nameKeys();
  assert.equal(pad.press("a"), "Q");
  pad.press("left");
  assert.equal(pad.press("a"), "P");
  pad.press("up");
  assert.equal(pad.press("a"), "0");
  pad.press("up");
  assert.equal(pad.press("a"), "Done");
  pad.press("left");
  assert.equal(pad.press("a"), "Cancel");
  pad.press("down");
  assert.equal(pad.press("a"), "8");
  const seen = new Set();
  for (const row of pad.rows()) {
    for (let i = 0; i < row.length; i++) {
      const [r,c] = pad.position();
      seen.add(r + ":" + c);
      assert.equal(pad.press("right"), undefined);
    }
    assert.equal(pad.press("down"), undefined);
  }
  assert.equal(seen.size,pad.rows().flat().length);
});

test("pad shortcuts and clickable keys share shift, accents, space and explicit confirmation", () => {
  const pad = nameKeys();
  assert.equal(pad.press("rb"), undefined);
  assert.equal(pad.press("a"), "q");
  assert.equal(pad.press("a",[4,1]), "é");
  assert.equal(pad.press("a",[5,0]), undefined);
  assert.equal(pad.press("a",[4,1]), "É");
  assert.equal(pad.press("a",[5,1]), "Space");
  assert.equal(pad.press("a",[2,9]), "'");
  assert.equal(pad.press("a",[3,7]), "-");
  assert.equal(pad.press("x"), "Erase");
  assert.equal(pad.press("b"), "Cancel");
  assert.equal(pad.press("y"), "Done");
  assert.equal(pad.press("start"), "Done");
  assert.equal(pad.press("pack"), undefined);
});

test("controller typing replaces the selected name, corrects one character and honors each field limit", () => {
  for (const maxLength of [16,20]) {
    const field = { value:"Old", selectionStart:0, selectionEnd:3, maxLength,
      setRangeText(text, start, end, mode) {
        assert.equal(mode,"end");
        this.value=this.value.slice(0,start)+text+this.value.slice(end);
        this.selectionStart=this.selectionEnd=start+text.length;
      }
    };
    for(const key of ["J","i","n","Erase","m","Space","2"])editText(field,key);
    assert.equal(field.value,"Jim 2");
    field.selectionStart=field.selectionEnd=0;
    editText(field,"Erase");
    assert.equal(field.value,"Jim 2");
    field.selectionEnd=field.value.length;
    editText(field,"Erase");
    assert.equal(field.value,"");
    for(let i=0;i<24;i++)editText(field,"Q");
    assert.equal(field.value,"Q".repeat(maxLength));
    field.selectionStart=0;
    editText(field,"É");
    assert.equal(field.value,"É");
  }
});

test("the main logo reads in title order with a two-line subtitle", () => {
  const { big, subtitle } = createTitleMenu(WITHOUT).view();
  assert.equal(subtitle.split("\n").length, 2);
  assert.equal([big, subtitle].join(" ").replaceAll("\n", " "),
    "JIM McCLADDER and the Lost Roads of Schnitzelfritz Valley");
});

test("Start the Adventure shares the full Test 6 save and safe restart prompt", async () => {
  const { CAMPAIGNS } = await import("../src/data/campaigns.js");
  const menu = createTitleMenu({slotCampaign:"adventure",campaigns:CAMPAIGNS.map(c=>({...c,hasSave:true}))});
  for (const route of [["Start the Adventure"],["Development","Test Campaigns","Test Campaign 6","Play Full Campaign"]]) {
    for(const label of route)pickLabel(menu,label);
    assert.equal(menu.view().big,"Test Campaign 6");
    assert.equal(menu.pick(), "continue:test6");
    pickLabel(menu,"New Game");
    assert.equal(menu.view().selected,0);
    assert.equal(menu.view().items[0],"Keep my progress");
    assert.equal(menu.pick(1),"erase:test6");
    menu.back();
  }
});

test("Test 6 shortcut reuses chapter menu and returns to its launching row",async()=>{
 const {CAMPAIGNS}=await import("../src/data/campaigns.js");
 const m=createTitleMenu({campaigns:CAMPAIGNS,test6Chapters:[{id:"sample",label:"Sample start"}]});
 m.move(1);m.pick();const rows=m.view().items;assert.equal(m.view().screen,"test6-chapters");m.back();
 assert.equal(m.view().items[m.view().selected],"Test Campaign 6");pickLabel(m,"Development");pickLabel(m,"Test Campaigns");pickLabel(m,"Test Campaign 6");
 assert.deepEqual(m.view().items,rows);assert.equal(pickLabel(m,"Sample start"),"chapter:test6:sample");
});

test("Expanse paths connect the gate and waystation; open chasm and masonry stop movement",async()=>{
 const {canWalk}=await import("../src/render/expanseStudy.js");
 for(let x=163;x<700;x++)assert.equal(canWalk(x,271),true,'causeway '+x);
 for(let y=116;y<475;y++)assert.equal(canWalk(404,y),true,'fork '+y);
 for(const [x,y] of [[150,220],[655,238],[280,230],[460,415],[530,486]])
   assert.equal(canWalk(x,y),false);
});

test("title volume sliders expose separate live values and keep their menu open", () => {
  const m=createTitleMenu({...WITHOUT,getOptions:()=>({music:true,musicVolume:.25,effectsVolume:.75})});
  m.pick(m.view().items.indexOf("Options"));
  const v=m.view();
  assert.deepEqual(v.sliders.filter(Boolean),[{id:"music-volume",value:.25},{id:"effects-volume",value:.75}]);
  assert.equal(m.pick(v.items.indexOf("Music volume")),"music-volume");
  assert.equal(m.view().screen,"options");
});
