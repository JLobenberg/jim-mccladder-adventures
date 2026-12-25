import { gate, inspect, join, site } from "./sites.js";
import { prop } from "../dryValley.js";

// The freight passage leaves the east side of the vault. Its westbound
// return is always open, including before the water has been diverted.
export function receivingDock(vault) {
  const dock = site("dry_dock", 30, 18, vault.musicPlaylist, { west:9 }, "west", vault.dungeon);
  dock.name = "Receiving Dock";
  dock.quiet = true;
  join(vault, "east", dock, "west", "nell_ledger", "The freight gate needs the dispatch record.");
  gate(vault, "east", "nell_ledger");
  vault.lights = [[19,7],[19,12]];
  dock.lights = [[7,5],[11,7],[11,12],[17,7],[17,12],[25,6],[25,14]];
  const put = (art,x,y) => dock.props.push(prop("rock-small-a",x,y,art));
  for (const x of [4,6,8,19,21,23,25]) {
    put("brewery-bottle-rack-a",x,3);
    put("barrel-pair",x,15);
  }
  for (const x of [11,17]) for (const y of [5,13])
    dock.obstacles.push({kind:"pillar",x,y,w:1,h:1});
  for (const y of [5,13]) dock.obstacles.push({kind:"vat",x:4,y,w:2.5,h:1.5});
  put("toppled-cart",20,6);
  // No portal: the rubble occupies the ruined landing, not an authored exit.
  dock.props.push(prop("rock-large-a",24,7,"brewery-fallen-landing"));
  put("brewery-tapped-barrel-a",21,12);
  put("brewery-barrel-a",23,12);
  // Keep the far bank completely inaccessible until the crossing drains.
  dock.gates.push({ id:"dock-channel", x:14,y:9,w:4,h:18,water:true,openWhen:"dock_drained" });
  inspect(dock,{...prop("rock-small-a",8,6,"brewery-wheel"),mechanismFlag:"dock_drained"},"dock-drain","Freight sluice","divert the water",[
    {when:{dock_drained:true},lines:["The water runs under the loading floor now."]},
    {lines:["The handle turns. Water rushes down a side pipe, exposing the crossing to the east."],
      set:{dock_drained:true}}
  ]);
  const evidence = [
    "Six sets of muddy boot prints lead down the steps. Across the lowest tread, in fresh chalk, the same double loop.",
    {speaker:"Jim",text:"The lower malt store. Right. Nobody’s crossing a name off that list yet."}
  ];
  const set = { dock_trail:true, track_nell:false };
  inspect(dock,{...prop("rock-small-a",23,9,"barrel-pair"),displayIcon:"mason_ledger"},
    "dock-mark","Freight tally","compare the tally with Nell’s ledger",[
      {when:{dock_trail:true},lines:["Lower malt store · Six sets of prints on the stairs. The landing below has fallen in."]},
      {when:{dock_drained:true,co_affliction:true},lines:[
        {speaker:"Jim",text:"End of the road. A wall and two barrels of nothing."},
        {speaker:"Melvin",text:"Jim. The tail of the g. Twice round, just like the one in Nell’s book."},
        "A chalk mark curls under ‘Receiving’. It repeats on the back of a cask.",
        {speaker:"Jim",text:"Ah. We’re looking at the wrong side of the delivery."},
        "Behind the casks, a stair sign reads ‘Lower malt store’. The landing below has fallen in.",
        ...evidence
      ],set},
      {when:{dock_drained:true},lines:[
        "The double loop on the tally matches Nell’s handwriting in the ledger. It repeats behind a cask by the stairs to the lower malt store. The landing below has fallen in.",
        ...evidence
      ],set},
      {lines:["The tally is across the flooded channel."]}
    ]);
  return dock;
}
