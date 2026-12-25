import { inZone } from "../src/sim/interact.js";
import { readFileSync } from "node:fs";
import { indexDefs } from "../src/sim/props.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createStory } from "../src/story/story.js";
import { companyRooms } from "../src/data/company.js";
import { cellarMap, recordVisit, worldMap, townMap, renderMap } from "../src/ui/maps.js";

import { firstPassage, ledgerCue } from "../src/story/ledgerCompass.js";
import { companyObjective } from "../src/story/company.js";
import { makeSave, sanitizeSave } from "../src/save/save.js";
import { createState } from "../src/sim/state.js";

test("world map reveals only visited routes and keeps discoveries local to a slot", () => {
  const first = createStory(),
    second = createStory();
  recordVisit(first, "dry_arrival");
  recordVisit(first, "dry_orchard");
  second.load(first.toJSON());
  const map = worldMap(second, "dry_arrival");
  assert.equal(map.roads.length, 1);
  assert.deepEqual(
    map.nodes.map((n) => n.key),
    ["dry_arrival", "dry_orchard"]
  );
  recordVisit(second, "dry_crossing");
  assert.equal(worldMap(first, "dry_arrival").nodes.length, 2);
  assert.equal(worldMap(second, "dry_crossing").roads.length, 2);
});

test("old saves recover required routes without disclosing optional locations", () => {
  const story = createStory({ co_tap: true });
  recordVisit(story, "dry_tap");
  const map = worldMap(story, "dry_tap");
  assert.deepEqual(
    map.nodes.map((n) => n.key),
    ["dry_arrival", "dry_crossing", "dry_village"]
  );
  assert.equal(map.nodes.find((n) => n.current).key, "dry_village");
  const legacy = createStory({ dry_brief: true });
  recordVisit(legacy, "dry_farm");
  assert.deepEqual(
    worldMap(legacy, "dry_farm").nodes.map((n) => n.key),
    ["dry_meadow", "schnitzelfritz_01", "dry_farm"]
  );
});

test("town plan follows road locks and locates Jim indoors without changing story state", () => {
  const story = createStory(),
    state = { room: companyRooms.dry_tap };
  const { pin, closed } = townMap(story, state);
  assert.deepEqual([pin.x, pin.y], [14, 14]);
  story.apply({ co_business: true });
  assert.equal(townMap(story, state).closed.length, closed.length - 1);
  const before = story.toJSON();
  assert.match(renderMap("town", story, state), /The Dry Tap/);
  assert.doesNotMatch(renderMap("world", story, state), /Abandoned Garden/);
  assert.deepEqual(story.toJSON(), before);
});

const cueFor = (story, id) => ledgerCue(companyRooms, companyRooms[id], story, companyObjective(story, id));

test("ledger compass requires explicit per-slot tracking and retires at the dispatch book", () => {
  const story = createStory({ co_knocking: true, cart_note: true });
  const id = "dry_forest";
  assert.ok(!companyObjective(story, id).trackLedger);
  story.apply({ nell_trail: true });
  const objective = companyObjective(story, id);
  assert.ok(objective.trackLedger);
  assert.equal(cueFor(story, id), null);
  story.apply({ track_nell: true });
  assert.deepEqual(companyObjective(story, id), objective);
  const room = companyRooms.dry_tap;
  const defs = indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")), "props");
  const slot = sanitizeSave(makeSave(createState(room, defs), story), room, 5);
  const loaded = createStory(slot.story.flags);
  assert.ok(cueFor(loaded, id));
  story.apply({ track_nell: false });
  assert.equal(cueFor(story, id), null);
  loaded.apply({ nell_ledger: true });
  assert.equal(cueFor(loaded, id), null);
  assert.ok(!companyObjective(loaded, id).trackLedger);
});

test("the ledger follows actual one-way thresholds, including the pub, orchard latch and north hoist", () => {
  const story = createStory({ track_nell: true, nell_trail: true, co_affliction: true, co_assist: true });
  assert.equal(cueFor(story, "dry_tap"), null, "the north gate still blocks the route");
  story.apply({ co_knocking: true });
  function exit(id, side) {
    const zone = companyRooms[id].exits.find(e => e.id === side);
    assert.deepEqual(cueFor(story, id), { x: zone.x, y: zone.y, room: zone.to.room });
  }
  exit("dry_tap", "door");
  exit("dry_office", "door");
  exit("dry_fields", "west");
  exit("dry_arrival", "north");
  exit("dry_crossing", "north");
  exit("dry_village", "north");
  exit("dry_orchard", "east");
  story.apply({ orchard_gate: true });
  exit("dry_orchard", "north");
  exit("dry_forest", "east");
  story.apply({ root_done: true });
  exit("dry_forest", "north");
});

test("cellar guidance never provides a target anywhere in the dungeon, even after victory", () => {
  const story = createStory({ track_nell: true });
  for (const room of Object.values(companyRooms).filter(r => r.dungeon?.id === "dry_root")) {
    for (const root_done of [false, true]) {
      story.apply({ root_done });
      assert.deepEqual(cueFor(story, room.id), { search: true });
      assert.doesNotMatch(companyObjective(story, room.id).local || "", /ledger|northwest/i);
    }
  }
});

test("door routing respects the office lock, direction and blocked transitions", () => {
  const village = companyRooms.dry_village;
  const story = createStory();
  assert.equal(firstPassage(companyRooms, village, "dry_office", story), null);
  story.apply({ co_friends: true });
  for (const id of ["dry_office", "dry_tap"]) {
    assert.equal(firstPassage(companyRooms, village, id, story), village.interactables.find(i => i.id === id));
  }
  const woods = { ...companyRooms.dry_forest, exits: companyRooms.dry_forest.exits.map(z => ({ ...z, blocked: true })) };
  assert.equal(firstPassage({ ...companyRooms, dry_forest: woods }, woods, "dry_root", story), null);
});

test("only the signed ledger reveals the east freight route, and tracking stops at the dock", () => {
  const story = createStory({co_knocking:true,root_done:true,root_survey:true,track_nell:true});
  const vault = companyRooms.dry_vault;
  const map = () => cellarMap(story,vault.id);
  const gate = vault.exits.find(z=>z.id==="east");
  assert.equal(gate.to.room,"dry_dock");
  assert.ok(!story.matches(gate.when));
  assert.ok(!map().nodes.some(n=>n.key==="dry_dock"));
  assert.equal(firstPassage(companyRooms,vault,"dry_dock",story),null);
  story.apply({nell_ledger:true});
  assert.equal(map().nodes.length,8);
  const freight = map().routes.find(r=>r.b.key==="dry_dock");
  assert.ok(!freight.locked && !freight.b.visited);
  assert.equal(freight.a.key,vault.id);
  assert.ok(freight.b.x > freight.a.x && freight.b.y === freight.a.y);
  assert.deepEqual(cueFor(story,vault.id),{x:gate.x,y:gate.y,room:"dry_dock"});
  assert.equal(cueFor(story,"dry_forest").room,"dry_vault");
  assert.deepEqual(cueFor(story,"dry_dock"),{search:true});
  recordVisit(story,"dry_dock");
  assert.ok(map().nodes.find(n=>n.key==="dry_dock").visited);
  assert.equal(worldMap(story,"dry_dock").nodes.find(n=>n.current).key,"dry_root");
  story.apply({dock_trail:true});
  assert.equal(cueFor(story,"dry_dock"),null);
  assert.equal(cueFor(story,vault.id),null);
});

test("cellar thresholds land beyond the reciprocal trigger, including the two north hoists", () => {
  const opposite = { north:"south", south:"north", east:"west", west:"east" };
  const story = createStory();
  for (const room of Object.values(companyRooms)) {
    if (room.dungeon?.id !== "dry_root" && room.id !== "dry_forest") continue;
    for (const exit of room.exits) {
      const next = companyRooms[exit.to.room];
      if (room.id === "dry_forest" && !next.dungeon) continue;
      const back = next.exits.find(z => z.to.room === room.id);
      assert.ok(back, room.id);
      assert.equal(inZone(exit.to, back), false);
      const lift = exit.id === "north" && back.id === "north";
      if (lift) {
        assert.equal(exit.to.hoist, room.id === "dry_vault" ? "Up" : "Down");
        assert.deepEqual(exit.when, { root_done:true });
        assert.ok(!story.matches(exit.when));
      } else {
        assert.equal(back.id, opposite[exit.id]);
        assert.equal(exit.to.hoist, undefined);
      }
      assert.equal(exit.to.x, next.spawns[back.id].x);
      assert.equal(exit.to.y, next.spawns[back.id].y);
    }
  }
});

test("dock tracking follows the cellar plan and switches at the service bolt", () => {
  const story = createStory({ co_knocking:true, root_done:true, nell_ledger:true, track_nell:true,
    root_survey:true, root_waves:true, root_guardian_key:true, root_drain:true });
  const check = (room, direction) => {
    const door = companyRooms[room].exits.find(e => e.id === direction);
    assert.deepEqual(cueFor(story, room), { x:door.x, y:door.y, room:door.to.room });
    assert.ok(cellarMap(story, room).routes.some(({a,b,locked}) =>
      !locked && [a.key,b.key].includes(room) && [a.key,b.key].includes(door.to.room)));
  };
  check("dry_root", "east");
  check("dry_pump", "south");
  check("dry_vats", "north");
  check("dry_settling", "north");
  check("dry_vault", "east");
  story.apply({root_return:true});
  check("dry_pump", "east");
  check("dry_root", "east");
});
