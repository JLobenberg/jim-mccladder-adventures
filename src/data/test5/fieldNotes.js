import { sceneBook, notices, leaves } from "./scenes.js";

// Only authored readings belong here. Loose books are switches, surveys
// unlock maps, and examination prompts and signposts aren't documents.
const readings = {
  prison_block:{cell_tally:"Nine tallies",cell_copy:"The hidden copy",cell_catch:"Warders’ lever"},
  last_threshold:{span_order:"Withdrawal order",span_reply:"How to cross"},
  wild_wicks: { wick_lesson:"Lamplighter’s rule", wick_row:"Slate rubbing", wick_ring:"Kiln tally & freight slip", wl_bowl:"Charcoal rubbing", wick_cross:"Echo inscription" },
  wild_halls: { wild_stone:"Entrance engraving", wl_watch:"Traveller’s note", wl_west_hint:"Divided stone", wl_fire_hint:"Scorched tablet" },
  wild_depths: { wl_journal:"Traveller’s journal", wl_tablet:"Archive tablet" },
  uw_1: { uw_memo:"Warden’s docket", uw_note:"Stocktake ledger", tc3_bitter_docket:"Master’s docket" },
  uw_2: { uw_diagram:"Pump diagram", uw_invoice:"Freight manifest" },
  uw_3: { uw_plaque:"Maintenance plaque" }
};
const office = "Village Office", village = "Schnitzelfritz Village";
const titles = ["Inward register","Outward register","Freight warrant","Inspection finding","Inspection appointment"];
const flag = id => "t5_note_" + id;

export function createNotes(world, story, {chapter, loaded} = {}) {
  const g = story.get, catalog = new Map(), devices = new Map();
  const book = sceneBook(story);
  const add = (id,title,location,lines,proof=false) => {
    catalog.set(id,{id,title,location,text:lines.join("\n"), proof:!chapter && !!proof});
  };
  for (const [room, entries] of Object.entries(readings)) {
    const source = world[room];
    if(!source)continue;
    for (const [id,title] of Object.entries(entries)) {
      const variant = source.conversations[id]?.variants[0];
      if (variant) {
        const read = Object.keys(variant.set)[0];
        // Older saves could inspect the empty bowl before there was a rubbing.
        add(id,title,source.name,variant.lines.map(l=>l.text ?? l),id!=="wl_bowl" && g(read));
      } else {
        const message = source.interactables.find(i=>i.id===id)?.device?.message;
        if (!message) continue; // The optional tasting gallery may not be installed yet.
        add(id,title,source.name,[message]);
        devices.set(id,message);
      }
    }
  }
  const text = id => book[id].rows.filter(([speaker])=>!speaker).map(([,line])=>line);
  add("notice","Disposal notice",village,[notices[0]]);
  add("suspension","Suspension notice",village,[notices[1]]);
  add("margin","Blackmalt’s margin note","Eastern Lane",[book.margin.rows[0][1]]);
  add("circular","Society circular",office,text("circular"));
  leaves.forEach((id,i)=>add(id,titles[i],office,text(id),g("t5_leaf")>i));
  add("reliefs","Dispatch reliefs",world.uw_3.name,text("reliefs"));
  add("signature","Signed delivery slip",world.uw_1.name,[book.signature.rows[0][1]],g("co_manifest"));
  add("locker","Master’s Tasting Notebook",world.uw_1.name,text("locker"),g("tc3_bitter_book"));
  add("dockets","Returned freight",office,text("dockets"),g("tc4_rts_outgoing") || g("tc4_rts_thursday"));
  add("foils","Counterfoils",office,text("address"),g("tc4_rts_sorted"));
  add("letter","Jim’s letter","Dry Tap",text("letter"),g("tc4_rts_complete"));

  const pages = () => [...catalog.values()].filter(n=>n.proof || g(flag(n.id)));
  // A new run can defer its first read across floors. Never coach a
  // returning advanced save or treat a chapter's seeded flags as readings.
  if (!g("t5_notes_version")) story.apply({t5_notes_version:1,
    t5_notes_known:!!(chapter || pages().length || (loaded && (g("wl_seen_hub") || g("wild_crossed") || g("co_first"))))});
  function finish(key) {
    if (!key) return;
    let id = key.replace(/^read_/,"");
    if (id==="notice" && g("t5_suspended")) id="suspension";
    if (id==="paired") { finish("dockets"); id="foils"; }
    if (id==="address") id="foils";
    if (!catalog.has(id) || g(flag(id)) || catalog.get(id).proof) return;
    story.apply({[flag(id)]:true,...(!g("t5_notes_known") && {t5_notes_known:true,t5_notes_pending:true})});
    return true;
  }
  return {pages,finish,devices};
}
