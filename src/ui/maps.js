// Both generations of Adventure saves use the same journal. Keep town interiors
// on the village node, and draw roads only between discovered destinations.
import { companyRooms, places } from "../data/company.js";
import { ROOMS, WORLD_GRAPHS } from "../data/rooms.js";

const oldTown = "schnitzelfritz_01";
const wild = {
  wild_halls: [150, 88], wild_depths: [150, 36],
  wild_grove: [54, 110],
  wild_pass: [150, 110],
  wild_fork: [246, 110],
  wild_mill: [246, 66],
  wild_court: [150, 66],
  wild_basin: [54, 66],
  wild_gate: [54, 22]
};
function outdoors(id) {
  if (id==="dry_root_v2" || id==="dev_root_cellar_v2") return "dry_root";
  const room = companyRooms[id];
  return wild[id] ? id : room?.dungeon?.id ?? (room?.indoor ? "dry_village" : id);
}
const company = {
  dry_arrival: [150, 116],
  dry_orchard: [54, 116],
  dry_crossing: [150, 82],
  dry_forest: [150, 14],
  dry_root: [247, 14],
  dry_village: [150, 48],
  dry_fields: [247, 48]
};
const legacy = {
  dry_meadow: [150, 109],
  dry_garden: [54, 109],
  dry_graves: [54, 67],
  [oldTown]: [150, 67],
  dry_farm: [247, 67],
  dry_woods: [150, 25],
  dry_hollow: [247, 25]
};

export function recordVisit(story, id) {
  const here = outdoors(id);
  if (wild[here]) {
    if (!story.get("visited_" + here)) story.apply({["visited_" + here]:true});
    return;
  }
  if (!(company[here] || legacy[here])) return;
  const seen = new Set([here]);
  if (here === "dry_root") {
    seen.add(id);
    if (story.get("root_air") || story.get("root_drain")) seen.add("dry_pump");
    if (story.get("root_waves")) seen.add("dry_vats");
    if (story.get("root_done")) seen.add("dry_vault");
    if (story.get("got_root_cache_0")) seen.add("dry_stores");
  }
  // Older slots predate map flags. Recover only locations proven by their
  // route or completed story beats. Optional detours need a recorded visit.
  if (company[here]) {
    seen.add("dry_arrival");
    if (story.get("co_walk")) seen.add("dry_crossing");
    if (here === "dry_fields" || story.get("co_tap") || story.get("co_pies") || story.get("co_business"))
      seen.add("dry_village");
    if (seen.has("dry_village")) seen.add("dry_crossing");
    if (story.get("co_fields_clear")) seen.add("dry_fields");
  } else {
    seen.add("dry_meadow");
    if (story.get("dry_brief") || ["dry_farm", "dry_woods", "dry_hollow"].includes(here)) seen.add(oldTown);
    if (story.get("dry_sample") || story.get("dry_flock")) seen.add("dry_farm");
    if (story.get("dry_rest")) seen.add("dry_graves");
    if (here === "dry_hollow" || story.get("dry_trail") || story.get("dry_supplies")) seen.add("dry_woods");
    if (story.get("dry_guardian")) seen.add("dry_hollow");
  }
  const flags = {};
  for (const key of seen) if (!story.get("visited_" + key)) flags["visited_" + key] = true;
  if (Object.keys(flags).length) story.apply(flags);
}

export function worldMap(story, id, site) {
  const trade = story.get("t5_north") && id?.startsWith("trade_");
  const inside = site?.floors.includes(id);
  const here = inside ? site.key : outdoors(id),
    modern = !!(trade || inside || company[here] || wild[here]);
  const rooms = modern ? companyRooms : ROOMS;
  const nodes = Object.entries(wild[here] ? wild : modern ? company : legacy)
    .filter(([key]) => key === here || story.get("visited_" + key))
    .map(([key, [x, y]]) => ({
      key,
      x,
      y,
      name: places[key] || WORLD_GRAPHS.adventure.regions[key].name,
      current: key === here
    }));
  const roads = [];
  for (const node of nodes)
    for (const exit of rooms[node.key].exits) {
      if (exit.when?.orchard_gate && !story.get("orchard_gate")) continue;
      const dest = nodes.find((n) => n.key === exit.to?.room);
      if (dest && node.key < dest.key) roads.push([node, dest]);
    }
  // Interior surveys stay on their own tab. Only the public entrance
  // appears on the regional map, regardless of the number of floors.
  if (site && story.get(site.visited)) {
    const { key, name, x, y } = site;
    const marker = { key, name, x, y, current: inside };
    const approach = nodes.find(n => n.key === site.from);
    nodes.push(marker);
    if (approach) roads.push([approach, marker]);
  }
  if (modern && !wild[here] && story.get("t5_north")) {
    // Fit a fifth stop above the Woods without covering the compass.
    for(const n of nodes)n.y=35+(n.y-14)*.8;
    const marker={key:"trade_square",name:"Trade Town",x:150,y:8,current:trade};
    nodes.push(marker);
    const woods=nodes.find(n=>n.key==="dry_forest");
    if(woods)roads.push([woods,marker]);
  }
  return { nodes, roads };
}

export function townMap(story, { room, player }) {
  const modern = !!room.cottage || !!companyRooms[room.id] || !!room.plan?.rootV2;
  const town = modern ? companyRooms.dry_village : ROOMS[oldTown];
  const door = town.interactables.find((i) => i.door?.room === room.id);
  const pin = (room.cottage?.parent === town.id ? room.cottage : door) || (room.id === town.id ? player : null);
  const marks = modern
    ? [
        ["Village Office", 15, 7],
        ["The Dry Tap", 14, 14],
        ["Eastern Cottage", 38, 26]
      ]
    : [
        ["Mayor & pub", 14, 14],
        ["Flushmore", 34, 14],
        ["Eastern Cottage", 38, 26]
      ];
  marks.push(["Southern Bridge", town.bridge.x, town.bridge.y + town.bridge.depth / 2]);
  const closed = (room.townExits || town.exits).filter((z) => z.blocked || !story.matches(z.when));
  return { town, marks, closed, pin };
}

const at = (x, y, body) => `<g transform="translate(${x} ${y})">${body}</g>`;
const tree =
  '<path fill="#60482b" d="M-1 -4h2v4h-2z"/><path fill="#405f3b" d="M0 -11l5 9h-10z"/><path fill="#77934c" d="M0 -11v7h-4z"/>';
const house =
  '<path fill="#624125" d="M-5 -7h10v7h-10z"/><path fill="#ffe2a1" d="M-4 -6h8v5h-8z"/><path fill="#994525" stroke="#61391e" d="M-6 -6l3 -5h6l3 5z"/><path fill="#502e20" d="M-1 -4h2v4h-2z"/>';
const pin = '<circle r="4.7" fill="#fff5bf" stroke="#572b1e"/><path fill="#b12d1c" d="M0 -4l3.5 4 -3.5 4 -3.5 -4z"/>';
const compass =
  '<text y="-10" text-anchor="middle">N</text><circle r="7" fill="none" stroke="#84643a"/><path d="M0 -9l3 11 -3 -2 -3 2z" fill="#923619"/><path d="M0 9l-3 -8 3 1 3 -1z"/>';
const paper = `<defs><pattern id="grain" width="37" height="27" patternUnits="userSpaceOnUse">
<rect width="37" height="27" fill="#efd598"/><path d="M1 4h3m11 14h2m5 -10h4m-1 14h1" stroke="#c59a5d" opacity=".35"/></pattern></defs>
<rect width="300" height="138" fill="url(#grain)"/><rect x="2" y="2" width="296" height="134" fill="none" stroke="#856039"/> `;
function world(story, state) {
  const { nodes, roads } = worldMap(story, state.room.cottage?.parent ?? state.room.id, state.room.worldSite);
  const path = roads.map(([a, b]) => `M${a.x} ${a.y}L${b.x} ${b.y}`).join(" ");
  const groves = [
    [19, 110],
    [263, 114],
    [99, 50],
    [29, 44],
    [201, 92]
  ]
    .map(([x, y]) => at(x, y, tree + at(7, 4, tree) + at(13, -2, tree)))
    .join("");
  return `${paper}${groves}${at(54, 15, compass)}
    <path fill="none" stroke="#957043" stroke-width="1" d="M12 21l9 -10 7 8 5 -5 7 7M211 68l9 -12 8 8 6 -7 10 12M80 84l8 -10 8 10"/>
    <path d="${path}" stroke="#855328" stroke-width="2" stroke-dasharray="3 2"/>
    ${nodes
      .map((n) =>
        at(
          n.x,
          n.y,
          `
      <rect x="-43" y="5" rx="2" width="86" height="12" fill="${n.current ? "#254231" : "#f7e4b2"}" stroke="#86582b"/>
      <text y="13.4" text-anchor="middle" fill="${n.current ? "#fff2bd" : "#442c18"}">${n.name}</text>
      ${n.current ? pin : '<circle r="3.4" fill="#fff0ba" stroke="#624221" stroke-width="1.5"/>'}`
        )
      )
      .join("")}
    ${at(14, 61, pin)}<text x="22" y="63">Jim</text>`;
}

function town(story, state) {
  const { town, marks, closed, pin: jack } = townMap(story, state);
  const { bridge: b } = town;
  // Four chart units per ground tile. Jim and the signs use the same axes.
  const tile = (x, y, body) => at(x * 4, y * 4, body);
  const roads = town.terrain.rows
    .map((row, y) =>
      [...row.matchAll(/p+|d+/g)]
        .map(
          (m) =>
            `<rect x="${4 * m.index}" y="${4 * y}" width="${4 * m[0].length}" height="4" fill="${m[0][0] === "p" ? "#ffe6a9" : "#d6ad70"}"/>`
        )
        .join("")
    )
    .join("");
  const props = town.props
    .map((p) => {
      const icon =
        p.id === "house-small-a"
          ? house
          : /^tree-|^valley-/.test(p.id)
            ? tree
            : p.id.startsWith("fence-h")
              ? '<path stroke="#836137" stroke-width="1.6" d="M-2 0h4"/>'
              : "";
      return icon ? tile(p.x, p.y, icon) : "";
    })
    .join("");
  const number = (i) =>
    `<circle r="4.6" fill="#273d2b" stroke="#ffe8af"/><text y="2.3" text-anchor="middle" fill="#fff3c8">${i + 1}</text>`;
  const shut = '<path stroke="#993923" stroke-width="2" d="M-3 -3l6 6m0 -6l-6 6"/>';
  return `${paper}<g transform="translate(5 5)">
    <rect width="192" height="128" fill="#aab16a"/>${roads}
    <rect y="${4 * b.y}" width="192" height="${4 * b.depth}" fill="#589396"/>
    ${tile(b.x, b.y, '<path fill="#955528" stroke="#613c23" d="M-8 -2h16v12h-16z"/><path stroke="#efbf76" d="M-7 1h14m-14 3h14m-14 3h14"/>')}
    ${props}${at(14, 20, compass)}
    ${closed.map((z) => tile(z.x, z.y, shut)).join("")}
    ${marks.map(([, x, y], i) => tile(x + 2.3, y - 1, number(i))).join("")}
    ${jack ? tile(jack.x, jack.y, pin) : ""}</g>
    <text x="205" y="17" font-size="10">Schnitzelfritz</text>
    <path stroke="#ac7b40" d="M205 22h84m-84 69h84"/>
    ${marks.map(([label], i) => at(211, 33 + i * 15, number(i) + `<text x="9" y="2.5">${label}</text>`)).join("")}
    ${jack ? at(211, 103, pin) + '<text x="220" y="105">Jim</text>' : '<text x="205" y="105">Jim is out of town</text>'}
    ${closed.length ? at(211, 117, shut) + '<text x="220" y="119">Closed road</text>' : ""}`;
}
// Read connections from the playable rooms. The unmarked service bolt
// never appears on a survey, even if both rooms have already been visited.
const plan = {
  dry_stores:[50,47], dry_pump:[147,47], dry_settling:[244,47],
  dry_root:[147,80], dry_vats:[244,80], dry_vault:[244,14], dry_survey:[147,111]
};
export function cellarMap(story, id) {
  const freight = !!story.get("nell_ledger");
  // Compress the three existing columns only when the east branch is known.
  const columns = {50:41,147:115,244:189};
  const layout = freight ? {...plan,dry_dock:[263,14]} : plan;
  const nodes = Object.entries(layout).map(([key,[x,y]]) => ({
    key,x:freight ? columns[x] ?? x : x,y,name:places[key],current:key===id,
    visited:key===id || !!story.get("visited_"+key) || (freight && key==="dry_vault")
  })).filter(n => n.visited || story.get("root_survey") || n.key==="dry_dock");
  const routes = [];
  for (const a of nodes) for (const exit of companyRooms[a.key].exits) {
    const b = nodes.find(n => n.key === exit.to?.room);
    if (!b || (exit.when?.root_return && !story.get("root_return"))) continue;
    if (routes.some(r => r.a === b && r.b === a)) continue;
    const reverse = companyRooms[b.key].exits.find(z => z.to?.room === a.key);
    routes.push({a,b,locked:!story.matches(exit.when) || !story.matches(reverse?.when)});
  }
  return {nodes,routes};
}

function cellar(story,state) {
  const {nodes,routes} = cellarMap(story,state.room.id);
  const half = story.get("nell_ledger") ? 34 : 41;
  return paper + '<text x="11" y="16" font-size="10">Root Cellar</text>' +
    '<text x="11" y="27">'+(story.get("root_survey") ? "Maintenance survey" : "Survey Office south of hall")+'</text>' +
    routes.map(({a,b,locked}) =>
      `<path stroke="${locked ? "#983821" : "#604026"}" stroke-width="2" ${locked ? 'stroke-dasharray="3 2"' : ""} d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`).join("") +
    nodes.map(n=>at(n.x,n.y,`<rect x="${-half}" y="-9" width="${half*2}" height="18" rx="2"
      fill="${n.current ? "#254231" : n.visited ? "#f9e9c1" : "#d6b97e"}" stroke="#6c4626"
      ${n.visited ? "" : 'stroke-dasharray="3 2"'}/>
      <text text-anchor="middle" font-size="${half===34 ? 6 : 7}" y="2.5" fill="${n.current ? "#fff0c6" : "#412b19"}">${n.name}</text>
      ${n.current ? at(6-half,0,pin) : ""}`)).join("") +
    at(15,76,pin)+'<text x="23" y="78">Jim</text><text x="10" y="91">Solid · visited</text>'+
    '<text x="10" y="103">Dotted · unexplored</text><text x="10" y="115" fill="#983821">Red · closed</text>'+
    (story.get("root_done") ? '<text x="290" y="131" text-anchor="end">Vault north · Hoist to Rotten Woods</text>' : "") +
    (state.room.id === "dry_dock"
      ? '<text x="10" y="131">Dock · '+(story.get("dock_drained") ? "drained" : "flooded")+'</text>'
      : '<text x="10" y="131">Sluice · '+(story.get("root_drain") ? "drained" : "flooded")+'</text>');
}

export function renderMap(tab, story, state) {
  const site = state.room.worldSite;
  const region = state.room.tradeVisit ? state.room.name : site?.floors.includes(state.room.id) ? site.name :
    (state.room.cottage && state.room.name) || places[state.room.id] || WORLD_GRAPHS.adventure.regions[state.room.id]?.name;
  return `<svg viewBox="0 0 300 138" role="img" aria-label="${tab} map. Jim is in ${region}." fill="#452d19" style="display:block;width:100%;font-size:7px">
    ${tab === "cellar" ? cellar(story,state) : tab === "town" ? town(story, state) : world(story, state)}</svg>`;
}
