// Read the same flags that open doors and grant loot. Old slots need no
// second quest log to migrate, and reading the journal cannot grant anything.
const clues = [
  ["co_publican", "Nell, the brewery cart driver, missed her round."],
  ["co_business", "The mayor sent six people after her. None returned."],
  ["co_knocking", "Two knocks, then one. Something answered under the farms."],
  ["co_pipe_lead", "The publican says the farm and old brewery share a pipe."],
  ["nell_trail", "Timber Road · Six names and a slip diverting Nell’s run to the cellar."],
  ["nell_marks", "Six chalk strokes mark the Deep Vault records."],
  ["nell_ledger", "Dispatch ledger · The six followed Nell’s marks beneath the old brewery."],
  ["visited_dry_dock", "Receiving Dock · Freight passage east of the Deep Vault."],
  ["dock_trail", "Freight tally · Nell’s mark and six sets of prints lead down to the lower malt store."]
];

export function rescueQuest(story, room, inCellar = false) {
  // A player may have walked past the fingerpost or beaten the Guardian
  // before the dispatch book existed. Neither route requires backtracking.
  const ledger = story.get("nell_ledger");
  const cleared = story.get("root_done");
  const searching = ledger || cleared || story.get("nell_trail") || story.get("nell_marks") ||
    inCellar || story.get("visited_dry_root");
  const knocked = searching || story.get("co_knocking");
  const requested = knocked || story.get("co_business");
  if (!requested && !story.get("co_publican")) return null;
  const main = {
    title: "MAIN · Find Nell" + (requested ? " and the six" : ""),
    clues: clues.filter(([flag]) => story.get(flag)).map(([, text]) => text)
  };
  const back = {
    dry_tap: "Leave the pub by the south door.",
    dry_office: "Leave the office by the south door.",
    dry_crossing: "Cross the bridge north to town.",
    dry_arrival: "Take the north road to town.",
    dry_orchard: story.get("orchard_gate") ? "North to Bridge Road." : "Return east to the meadow."
  }[room];
  if (knocked) {
    if (ledger) {
      if (story.get("dock_trail")) return { ...main,
        text:"End of this preview. You can still explore.",
        returnText:room === "dry_dock" ? "West to the Deep Vault, then north by the hoist." : null,
        task:"Nell and the six are still missing. The stairs to the lower malt store have collapsed. That route isn’t playable yet." };
      const why = "Nell signed for her last delivery at this dock. The six followed her marks below.";
      if (room === "dry_dock") return { ...main, why, trackDock:true,
        task:"Compare the freight tally with Nell’s ledger.",
        text:story.get("dock_drained") ? "Check the casks on the east bank." : "Divert the water at the handle by the north vat." };
      return { ...main, trackDock:true,
        task:"Find the receiving dock beneath the old brewery. Take the east freight gate in the Deep Vault.",
        why:"Nell and the six are still missing. Check the last stop in her ledger for their trail.",
        text:back || (room === "dry_forest" ? "Return to the Deep Vault via the north hoist." :
          room === "dry_fields" ? "West to town, then north to the woods." : inCellar ? "Find Nell’s last stop · Receiving Dock." : "North to the woods · Old brewery freight route.") };
    }
    const text = back || ({
      dry_fields: "West to town, then north to the woods.",
      dry_village: "Take the north gate to Timber Road.",
      dry_forest: "Read the sign at the southern fork."
    })[room] || "Check the fork on Timber Road.";
    if (searching) {
      const directions = inCellar ? "Search for Nell’s dispatch ledger." :
        room === "dry_forest" ? cleared ? "Take the north hoist back to the Deep Vault." :
          "Follow the cart road northeast to the cellar stairs." : text;
      return { ...main, text: directions, trackLedger: true,
        task: "Search Root Cellar for Nell’s dispatch ledger.",
        why: "It lists every stop on her last run. The six may have followed her route." };
    }
    return { ...main, navigation: { id: "nell_trail", room: "dry_forest" }, text, task: "Someone answered beneath the farms. Follow the searchers’ mark to Timber Road in the Rotten Woods." };
  }
  if (requested) return { ...main, navigation: { id: "co_knocking", room: "dry_fields" },
    text: back || (room === "dry_fields" ? story.get("co_fields_clear") ? "Listen for Nell’s knock." : "Clear the hens from the fields." : "Follow the east road to the farms."),
    task: "Six searchers went after Nell. Check the eastern farms for their trail." };
  if (story.get("co_friends")) return { ...main, navigation: { id: "co_business", room: "dry_office" },
    text: room === "dry_office" ? "Approach McWuzzle’s desk." : back || "Meet the mayor north of the pub.",
    task: "Ask the mayor who went looking for Nell." };
  return { ...main, navigation: { id: "co_friends", room: "dry_village" }, text: back || "Follow Eastern Lane to the pies.",
    task: "Nell is missing. Ask her friend at the eastern cottage." };
}

export function sideQuests(story) {
  const quests = [];
  if (story.get("cart_note") || story.get("cart_open")) {
    const route = story.get("cart_route"), cache = story.get("cart_cache");
    const done = !!((route && story.get("forest_load")) || (cache && story.get("orchard_cache")));
    let text = "Check the overturned cart east of Bridge Road.";
    if (story.get("cart_note")) text = "Take Nell’s note to the publican at the Dry Tap.";
    if (story.get("co_delivery")) text = "Ask the publican at the bar about Nell’s rounds.";
    if (route) text = done ? "Slip checked. The publican might enjoy the story." : !story.get("co_knocking") ?
      "When the north gate opens, check the logging camp cart in the Rotten Woods." :
      "Read the slip on the cart at the west logging camp in the Rotten Woods.";
    if (cache) text = done ? "Stores recovered. Tell the publican what you found." :
      "West of the meadow, clear the hens and open the orchard chest.";
    if (story.get("cart_reported")) text = route ? "The publican recognized Nell’s repair." : "Melvin remembered the missing pretzel.";
    quests.push({id:"rounds",title:"Nell’s Rounds", text, done});
  }
  if (story.get("farm_help") || story.get("farm_paid")) {
    const paid = !!story.get("farm_paid"), deal = story.get("farm_haggle");
    const reward = deal ? "two foam refills" : "two pretzels";
    const pending = story.get(deal ? "garden_foam" : "garden_pretzels") > 0;
    const text = paid ? (pending ? "Gift pending · Make room in the backpack." : "Kit gave you " + reward + ".") :
      story.get("farm_clear") ? "Return to Kit in the southwest garden." :
      "Drive the hens out of Kit’s southwest garden." + (deal ? " Fee · two foam refills." : "");
    quests.push({id:"seedlings",title:"Kit’s Seedlings", text, done:paid && !pending});
  }
  return quests;
}
