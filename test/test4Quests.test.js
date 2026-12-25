import { journalContext } from "../src/story/journalContext.js";
import { journalStepKey } from "../src/story/journalGuidance.js";
import { readFileSync } from "node:fs";
import { pilotGoal, questSelection } from "../src/story/questSelection.js";
import { companyObjective } from "../src/story/company.js";
import { companyRooms } from "../src/data/company.js";
import { ROOMS } from "../src/data/rooms.js";
import test from "node:test";
import assert from "node:assert/strict";
import { buildWorld, roundGoal } from "../src/data/test4.js";
import { chapters } from "../src/data/test4Chapters.js";
import { roundGoal as test3 } from "../src/data/bitterRivals.js";
import { roundGoal as adventure } from "../src/data/lastRound.js";
import { createStory } from "../src/story/story.js";
import { objectiveCue } from "../src/story/ledgerCompass.js";
import { questWaypoint } from "../src/story/questWaypoint.js";
import { createState } from "../src/sim/index.js";
import { sanitizeSave } from "../src/save/save.js";
import { createJournal } from "../src/ui/journal.js";

const accepted = {tc3_bitter_accepted:true, round_missing:true, round_tasting:true};
function fixture(extra={}, chapter="woods") {
  const flags = {...chapters[chapter].save.story.flags, ...extra};
  const rooms = buildWorld({story:{flags}}, {}, new Map());
  const story = createStory(flags);
  const goal = (id="dry_village") => roundGoal(story, rooms[id]);
  const cue = id => objectiveCue(rooms, rooms[id], story, goal(id));
  return {rooms, story, goal, cue};
}

test("Test 4 leads and stale IDs cannot start quests or change the main route", () => {
  for (const tracked_side of [undefined, 1, 2, 3, 4, 99, true]) {
    const {story,rooms,goal,cue} = fixture({tracked_side, tc3_bitter_met:true});
    const before = story.snapshot();
    assert.deepEqual(goal().questPicker.choices.map(q=>q.trackingId), [0]);
    assert.equal(goal().questPicker.active, 0);
    assert.equal(cue("dry_village").room, "dry_forest");
    for (const other of [test3,adventure]) {
      const legacy = other(story, rooms.dry_village);
      assert.equal(legacy.questPicker, undefined);
      assert.ok(legacy.sides.every(q=>!q.trackingId));
      assert.deepEqual(goal().navigation, legacy.navigation);
    }
    assert.deepEqual(story.snapshot(), before);
  }
});

test("keyboard, pad commands and individual clicks switch the journal pin without changing progress", t => {
  const {story,goal,cue,rooms} = fixture(accepted);
  const before = story.snapshot();
  const element = () => ({
    classList:{toggle(){}, add(){}, remove(){}}, querySelector(){return null},
    append(...children) {this.children = [...(this.children || []), ...children];}
  });
  globalThis.document = {createElement:element};
  t.after(()=>delete globalThis.document);
  const stage = element();
  let device = "keys";
  const journal = createJournal(stage, [], story, undefined, goal, null, ()=>device);
  const panel = stage.children[1];
  const click = id => panel.onclick({target:{closest:()=>({dataset:{quest:String(id)}})}});
  journal.toggle();
  assert.deepEqual(goal().questPicker.choices.map(q=>q.trackingId), [0,2,4,3]);
  journal.input("ArrowDown");
  assert.deepEqual(story.snapshot(),before);
  assert.equal(goal().questPicker.active,0);
  assert.match(panel.children.at(-2).innerHTML,/data-quest="2" aria-pressed="false" class="cursor"/);
  journal.input("Enter");
  assert.equal(goal().questPicker.active, 2);
  assert.equal(cue("dry_village").label, "Logging camp");
  device = "pad";
  journal.input("ArrowDown");
  assert.equal(goal().questPicker.active,2);
  journal.input("Enter");
  assert.equal(goal().questPicker.active, 4);
  journal.toggle(); journal.toggle();
  assert.match(panel.children.at(-2).innerHTML, /data-quest="4" aria-pressed="true"/);
  assert.equal(cue("dry_village").label, "Blue thread");
  device = "mouse";
  click(3);
  assert.equal(cue("dry_village").room, "dry_tap");
  click(1); // not offered
  assert.deepEqual(story.snapshot(), {...before,tracked_side:3});
  const save = {...chapters.woods.save, story:story.toJSON()};
  const loaded = createStory();
  loaded.load(sanitizeSave(JSON.parse(JSON.stringify(save)), rooms.dry_forest, 5).story);
  assert.equal(roundGoal(loaded,rooms.dry_forest).questPicker.active, 3);
  click(3);
  assert.equal(goal().questPicker.active, null);
  assert.equal(cue("dry_village"),null);
  assert.doesNotMatch(panel.children.at(-2).innerHTML, /Tracked/);
  journal.toggle(); journal.toggle();
  journal.input("ArrowDown");
  assert.equal(goal().questPicker.active,null);
  const untracked = {...save,story:story.toJSON()};
  loaded.load(sanitizeSave(untracked,rooms.dry_forest,5).story);
  assert.equal(roundGoal(loaded,rooms.dry_forest).questPicker.active,null);
  click(2);
  click(0);
  assert.deepEqual(story.snapshot(), {...before,tracked_side:0});
  click(0);
  assert.equal(goal().questPicker.active,null);
  assert.equal(cue("dry_village"),null);
  story.apply({round_cask_member:true});
  click(3); // no longer available
  assert.equal(goal().questPicker.active,null);
  click(0);
  assert.equal(goal().questPicker.active,0);
  assert.match(panel.children.at(-2).innerHTML,/aria-hidden="true"><\/i>Tracked/);
});

test("Cask follows remaining samples, seller and payout, then falls back to main", () => {
  const {story,cue,goal} = fixture({...accepted,tracked_side:3});
  assert.equal(cue("uw_2").room, "uw_1");
  assert.equal(cue("dry_forest").room, "dry_village");
  assert.equal(cue("dry_tap").x, 4);
  story.apply({round_barrel:true});
  assert.equal(cue("dry_village").label, "Porter’s flask");
  story.apply({round_porter:true});
  assert.equal(cue("dry_village").room, "dry_crossing");
  assert.equal(cue("dry_crossing").x, 25);
  story.apply({round_cart:true});
  assert.equal(cue("dry_village").label, "Ale seller");
  story.apply({round_exposed:true});
  assert.equal(cue("dry_tap").label, "Publican");
  story.apply({round_cask_member:true});
  assert.equal(goal().questPicker.active, 0);
  assert.equal(cue("dry_village").room, "dry_forest");
});

test("Melvin and Taste respect the village and freight locks, including water before hops", () => {
  const {story,cue} = fixture({...accepted,tracked_side:4, co_route:false, co_recipe:false});
  assert.equal(cue("dry_village").room,"dry_fields");
  story.apply({co_recipe:true});
  assert.equal(cue("dry_village").room,"dry_office");
  story.apply({co_route:true});
  assert.equal(cue("dry_forest").label,"Blue thread");
  story.apply({round_linen:true});
  assert.equal(cue("dry_village").label,"Washing line");
  story.apply({round_mended:true});
  assert.match(cue("dry_village").key,/^main:/);
  story.apply({tracked_side:2,round_water:true});
  assert.equal(cue("dry_forest").label,"Logging camp");
  story.apply({forest_camp:true,round_hops:true,round_water:false});
  assert.equal(cue("dry_forest").label,"Woodland spring");
  story.apply({round_water:true});
  assert.equal(cue("dry_forest").room,"uw_1");
  assert.equal(cue("uw_1").label,"Survey · South wall");
  for (const [flag,label] of [["seen_gauge","Tasting docket"],["clue","Tasting cask"],
      ["calibrated","Gallery steward"],["fight","Tasting locker"],["book","Brewers’ table"]]) {
    story.apply({["tc3_bitter_"+flag]:true});
    assert.equal(cue("uw_1").label,label);
  }
  assert.equal(cue("uw_1").room,"dry_forest");
  assert.equal(cue("dry_tap").x,17.6);
  story.apply({tc3_bitter_paid:true});
  assert.match(cue("dry_tap").key,/^main:/);
});

test("the closed return bolt routes Jim through Survey until the shortcut opens", () => {
  const {rooms,cue} = fixture({...accepted,tracked_side:2,tc3_bitter_book:true},"receiving");
  const state = createState(rooms.uw_1,{});
  state.gates.find(g=>g.id==="tc3_bitter_grille").open = true;
  const bolt = state.gates.find(g=>g.id==="tc3_bitter_bars");
  const exit = cue("uw_1");
  function route() {
    const turn = questWaypoint(state, exit);
    const points = [{x:67,y:75}];
    while (points.length < 30) {
      const next = turn(points.at(-1));
      assert.ok(next);
      points.push(next);
      if (next.x === exit.x && next.y === exit.y) return points;
    }
    assert.fail("the route must reach the south exit");
  }
  assert.ok(route().some(p=>p.x>78 && p.y<69), "go east through Survey");
  bolt.open = true;
  assert.ok(route().every(p=>p.x<=67 && p.y>=73), "take the west shortcut");
});

test("a legacy letter pin survives other acceptances, with no false route after supper", () => {
  const {story,goal,cue} = fixture({...accepted,tracked_side:1,tc4_rts_started:true}, "letter");
  assert.deepEqual(goal().questPicker.choices.map(q=>q.trackingId),[2,4,3,1]);
  assert.equal(cue("dry_village").room, "dry_office");
  story.apply({tc4_rts_sorted:true});
  assert.equal(cue("dry_tap").label,"Collection shelf");
  story.apply({tc4_rts_complete:true});
  assert.equal(goal().questPicker.active,0);
  assert.equal(cue("dry_tap"),null);
});

test("the picker only uses accepted routes provided by a director, with main fallback", () => {
  const {story,rooms} = fixture({...accepted,tracked_side:2});
  const goal = director => questSelection(director(story, rooms.dry_village), story);
  assert.deepEqual(goal(adventure).questPicker.choices.map(q=>q.trackingId), [0,4,3]);
  assert.equal(goal(adventure).questPicker.active, 0);
  assert.equal(goal(test3).questPicker.active, 2);
  story.apply({tracked_side:4});
  for (const director of [adventure,test3]) {
    assert.equal(goal(director).navigation.target,"round_linen");
  }
  story.apply({round_mended:true});
  assert.equal(goal(test3).questPicker.active,0);
  assert.equal(goal(adventure).navigation.room,"dry_forest");
});

test("legacy side jobs supersede the optional ledger until the selected job is complete", () => {
  const story = createStory({co_publican:true, co_assist:true, co_knocking:true, co_affliction:true,
    nell_trail:true, track_nell:true, cart_open:true, farm_help:true, tracked_side:5});
  const goal = () => questSelection(companyObjective(story,"dry_village"), story);
  const cue = id => objectiveCue(companyRooms,companyRooms[id],story,goal());
  assert.deepEqual(goal().questPicker.choices.map(q=>q.trackingId), [0,5,6]);
  assert.equal(cue("dry_crossing").label,"Overturned cart");
  story.apply({cart_note:true,cart_cache:true});
  assert.equal(cue("dry_orchard").label,"Orchard hens");
  story.apply({orchard_clear:true});
  assert.equal(cue("dry_orchard").label,"Orchard stores");
  story.apply({orchard_cache:true});
  assert.equal(cue("dry_village").key,"track:ledger");
  story.apply({tracked_side:6,farm_clear:true});
  assert.equal(cue("dry_village").label,"Farmer Kit");
  story.apply({farm_paid:true,garden_pretzels:2});
  assert.equal(cue("dry_village").key,"track:ledger");
  story.apply({track_nell:false});
  assert.equal(cue("dry_village"),null);
});

test("the first Test Campaign uses its real jobs without inventing a main objective", () => {
  const {quests} = JSON.parse(readFileSync(new URL("../assets/story/quests.json",import.meta.url)));
  const story = createStory();
  const goal = () => questSelection(pilotGoal(quests, story), story);
  const cue = id => objectiveCue(ROOMS,ROOMS[id],story,goal());
  assert.deepEqual(goal().questPicker.choices,[]);
  story.apply({q_ledger_started:true,q_fence_started:true,sign_front_read:true,q_woods_started:true});
  assert.deepEqual(goal().questPicker.choices.map(q=>q.trackingId),[7,8,9,10]);
  assert.equal(cue("clearing_01"),null);
  for (const [tracked_side,label] of [[7,"Unfinished wall"],[8,"Southeast fence"],[9,"Cottage"]]) {
    story.apply({tracked_side});
    assert.equal(cue("clearing_01").label,label);
  }
  story.apply({tracked_side:10});
  assert.equal(cue("clearing_01"),null);
  assert.equal(cue("rotten_woods_01").label,"Cart patrol");
  story.apply({woods_patrol_cleared:true});
  assert.equal(cue("rotten_woods_01").label,"Hollow stump");
  story.apply({q_woods_key_found:true});
  assert.equal(cue("rotten_woods_01").label,"Brewery gate");
  story.apply({brewery_gate_unlocked:true});
  assert.equal(cue("rotten_woods_01"),null);
});

test("journal restores only valid tabs per scope and honors direct map and help requests", t => {
  const {story, goal, rooms} = fixture({...accepted,tracked_side:4});
  const before = story.snapshot(), saved = new Map();
  const node = () => ({
    classList:{toggle(){}, add(){}, remove(){}}, querySelector(){return null},
    append(...items) {this.children = items; if (items.length === 1 && !this.section) this.section = items[0];}
  });
  globalThis.document = {createElement:node};
  t.after(()=>delete globalThis.document);
  const home = rooms.dry_village;
  function open(scope, room = home, getGoal = goal) {
    const stage = node();
    stage.ownerDocument = {defaultView:{localStorage:{
      getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)
    }}};
    const journal = createJournal(stage, [], story, undefined, getGoal, {pages:()=>[]},
      ()=>"keys", room && {room,player:{x:5,y:5}}, scope);
    const panel = stage.children[1];
    const current = () => panel.innerHTML.match(/data-tab="(\w+)" aria-pressed="true"/)[1];
    journal.toggle();
    return {journal,current, section:()=>panel.section.innerHTML};
  }
  const {journal,current} = open("test4");
  assert.equal(current(),"quests");
  journal.input("ArrowRight");
  journal.toggle(); journal.toggle();
  assert.equal(current(),"library");
  journal.toggle("town");
  assert.equal(current(),"town");
  assert.equal(open("test4").current(),"town");
  assert.equal(open("test4.chapter.woods").current(),"quests");
  assert.equal(open("test4",null).current(),"quests");
  // Adventure and Smash receive neither a development preference nor a picker.
  for (const getGoal of [()=>adventure(story,home),()=>({test:true,title:"Smash",text:"Explore."})]) {
    const original = open(null,home,getGoal);
    assert.doesNotMatch(original.section(),/data-quest|class="context"/);
    original.journal.input("ArrowDown");
    original.journal.input("ArrowRight");
    original.journal.toggle();
    original.journal.toggle();
    assert.equal(original.current(),"quests");
  }
  assert.ok(!saved.has("jim.journal.tab.null"));
  journal.help(["health"]);
  assert.equal(current(),"library");
  journal.toggle("missing");
  assert.equal(current(),"quests");
  assert.deepEqual(story.snapshot(),before);
});

test("journal context follows the main step across all thirteen stages regardless of pin", () => {
  const {story,rooms,goal} = fixture({}, "meadow");
  const context = () => journalContext(goal(), rooms.dry_village, story);
  for (const [step, word] of [
    ["co_first",/beaks/], ["co_seal",/directions/], ["co_assist",/seal/], ["co_publican",/Dry Tap/],
    ["co_friends",/might get Jim home/], ["co_recipe",/henhouse/], ["co_route",/delivery number/],
    ["round_hops",/wild hops/], ["round_water",/spring water/], ["co_manifest",/jug/],
    ["co_brew",/signed by Melvin/], ["round_offering",/owes/], ["co_supper",/has had its share/]
  ]) {
    assert.equal(goal().roundStep,step);
    assert.match(context(),word);
    if (step === "co_recipe") {
      story.apply({round_tasting:true,tracked_side:3});
      assert.equal(goal().navigation.target,"round_barrel");
      assert.match(context(),word);
    }
    if (step === "round_hops") {
      story.apply({round_water:true});
      assert.match(context(),/Custodian/);
      story.apply({round_water:false});
    }
    story.apply({[step]:true});
  }
  assert.match(context(),/still in the valley/);
  assert.equal(journalContext(companyObjective(story,"dry_village"),rooms.dry_village,story),"");
});

test("the prologue and lift reveal only reached milestones and do not post extra notices", () => {
  const {story,rooms,goal} = fixture({}, "labyrinth");
  const intro = () => journalContext(goal("wild_halls"),rooms.wild_halls,story);
  assert.match(intro(),/stranger/);
  story.apply({wl_seen_hub:true});
  assert.match(intro(),/Three seals/);
  story.apply({wl_bound:true});
  assert.match(intro(),/altar/);
  story.apply({wild_guard:true});
  assert.match(intro(),/Guardian has fallen/);
  const halls = fixture({}, "receiving");
  for (const [flag,word] of [["visited_uw_1",/deliveries/],["uw_twin",/counterweights/],
    ["uw_regulator",/Foreman/],["uw_seal",/Warden/],["uw_complete",/running again/]]) {
    const stamp = journalStepKey(halls.goal("dry_forest"));
    halls.story.apply({[flag]:true});
    const g = halls.goal("dry_forest");
    assert.equal(journalStepKey(g),stamp);
    const line = journalContext(g,halls.rooms.dry_forest,halls.story);
    assert.match(line,word);
    assert.doesNotMatch(line,/signed|signature/);
  }
});

test("side reminders distinguish leads, discoveries, settlements and the undelivered letter", () => {
  const {story,rooms,goal} = fixture();
  function read(id) {
    const g=goal(), side=g.sides.find(q=>q.id===id);
    assert.ok(side);
    return journalContext(g,rooms.dry_village,story,side);
  }
  assert.match(read("taste"),/Two brewers/);
  assert.match(read("linen"),/underwear/);
  assert.match(read("cask"),/palate/);
  story.apply(accepted);
  assert.match(read("taste"),/late master/);
  assert.match(read("linen"),/north/);
  assert.match(read("cask"),/guild/);
  story.apply({tc3_bitter_book:true,round_linen:true,round_barrel:true,round_cart:true});
  assert.match(read("taste"),/notebook/);
  assert.match(read("linen"),/tear/);
  assert.doesNotMatch(read("cask"),/cloves/);
  story.apply({round_porter:true});
  assert.match(read("cask"),/cloves/);
  story.apply({round_exposed:true});
  assert.match(read("cask"),/refunds/);
  story.apply({tc3_bitter_paid:true,round_mended:true,round_cask_member:true});
  for (const tc3_bitter_verdict of [1,2,3]) {
    story.apply({tc3_bitter_verdict});
    assert.match(read("taste"),/brewing together/);
    assert.doesNotMatch(read("taste"),/half/i);
  }
  assert.match(read("linen"),/someone reading/);
  assert.match(read("cask"),/membership|earned/);
  story.apply(chapters.letter.save.story.flags);
  assert.ok(!goal().sides.some(q=>q.id==="return_to_sender"));
  for (const [flag,word] of [["started",/records/],["requested",/docket/],["sorted",/collection/],
    ["letter_ready",/alive/],["complete",/still waiting/]]) {
    story.apply({["tc4_rts_"+flag]:true});
    assert.match(read("return_to_sender"),word);
  }
  assert.match(goal().sides.find(q=>q.id==="return_to_sender").text,/Awaiting collection at the Dry Tap/);
});
