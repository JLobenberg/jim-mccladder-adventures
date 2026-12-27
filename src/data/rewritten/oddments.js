// Everything in here is optional, and Jim has an opinion about all of it.
// One line each, in the small box. Second looks get a second line.
// [id, x, y, w, lines, more]   x, y = middle of the thing's south edge
//   art: [file, w, h] draws it. prop: a set-dressing id. solid: [w, d] makes it something to walk round.
const net = "npc-network/", trade = "trade-town/props/", kil = "kilderkin/", way = "old-wayroad/props/", home = "cottages/";
const cat = (id, x, y, lines, more = {}) => [id, x, y, 1, lines, { art: [net + "cat.png", 16, 14], prompt: "pet the cat", ...more }];

export const oddments = {
  dry_arrival: [
    ["gate", 30, 31, 3.4, ["Solid stone. No getting back through there.", "Still solid.", "I could ask it nicely. …No."]],
    ["rock", 33.4, 38.6, 1.8, ["A rock. Finally, somebody who’ll listen."]],
    ["goldcaps", 27.2, 38.9, 1, ["Mushrooms. I’ve made enough bad decisions this week."]],
    ["case", 19.8, 35.9, 1.6, ["A suitcase. Whoever packed it was coming back."], { art: [net + "luggage.png", 34, 26], solid: [1.8, .6] }],
    ["milestone", 10.4, 34.9, 1.2, ["A milestone. Somebody’s scratched the number off.", "It’s some distance to somewhere. Grand."]],
    ["log", 16.8, 34.2, 1.6, ["A log. Somebody’s sat here. Somebody wide."], { prop: "fallen-log-a" }],
    ["bench", 13.3, 27.4, 1.8, ["A bench, facing an empty road."], { art: [kil + "bench.png", 32, 20], solid: [1.8, .5], later: [{ when: { rw_told: true }, lines: ["A bench, facing the lane. She’ll have sat here a while."] }] }],
    ["ring", 38.2, 21.3, 1.8, ["A ring of mushrooms. I’ll go round.", "I said I’ll go round."]],
    ["stump", 32, 22, 1.2, ["Two coins in a stump. Finders keepers.", "Just a stump now."], { gift: 2 }],
    cat("cat1", 36.7, 18.7, ["A cat. It’ll allow this.", "It has finished allowing it."]),
    ["sign", 19.6, 5, 2.2, ["VILLAGE ROAD. It doesn’t say which village."]],
    ["chair", 8.6, 8.1, .9, ["One chair by the door. There’s a worn patch where the other was."], { art: [home + "cottage-wooden-chair.png", 16, 24], solid: [.7, .4] }],
    ["flowers", 4.6, 11.7, 1.4, ["Watered this morning, every one of them."]],
    ["wall", 10.1, 7.3, 1.8, ["A good wall for leaning. It’s been well leaned on."]]
  ],
  dry_crossing: [
    ["hens", 12.8, 53.6, 1.2, ["BEWARE OF HENS. It’s been pecked."], { art: [net + "picket.png", 22, 34], solid: [.8, .4] }],
    ["stump", 11, 51, 1.2, ["Forty rings. I’ve known men with less to show for it."]],
    ["log", 11.6, 39.6, 1.6, ["Feathers. A hen’s been here, planning something."]],
    ["river", 13.3, 33.4, .6, ["A fine clean river. Terrible waste of a barrel.", "Not one fish. They’ve heard about the beer."]],
    ["pie", 12, 24.6, 2.4, ["Cold pie. The Drayman’s counting the slices.", "He’s counted them again."]],
    ["times", 11.4, 19.6, 1.8, ["COACHES EVERY HOUR. Somebody’s crossed out EVERY.", "And HOUR. That only leaves COACHES."], { art: [way + "wayroad-passenger-timetable.png", 32, 24], solid: [1.8, .4] }],
    cat("cat2", 7.4, 16.8, ["That’s the same cat.", "Don’t look at me like that. You followed me."]),
    ["ruts", 16.6, 17.2, .8, ["Cart ruts. Deep going down, shallow coming up."]],
    ["spilt", 12, 9.2, 2, ["All empty. He was hauling nothing, very carefully."], { revealWhen: "rw_cart" }],
    ["horse", 13.1, 5.4, 1.8, ["A horse. It’s seen worse than me, and wants me to know.", "Good chat."], { art: [net + "horse.png", 34, 32], solid: [1.7, .5], prompt: "pet the horse" }],
    ["sign", 18.8, 3.6, 2.2, ["DRY TAP. That’s not a name, that’s a warning."]]
  ],
  dry_village: [
    ["officebarrels", 11, 7, 2, ["Office barrels. Stamped, stacked and dry as the mayor."]],
    ["saucer1", 12.8, 6.5, 1, ["Another saucer. Somebody’s seen to this one."]],
    ["tapbarrels", 12, 15, 2, ["Outside a pub, and not one drop between them."]],
    ["tapsign", 16.75, 14, 1.8, ["DRY TAP. Under it, very small: SORRY."]],
    ["graves", 5.5, 18, 2, ["OLD GRAVES, with an arrow. In case you’re in a hurry."]],
    ["bench", 20.4, 11.4, 1.8, ["A bench. IN MEMORY OF THE OTHER BENCH."], { art: [kil + "bench.png", 32, 20], solid: [1.8, .5] }],
    ["tub", 31.4, 14.5, 1, ["No key under the flowerpot. Two coins, though.", "No key. No coins. Flowers."], { art: [kil + "flower-tub.png", 16, 16], solid: [.8, .4], gift: 2 }],
    ["ladder", 36.7, 13.8, 1, ["A ladder, going up to nothing. That’s builders."], { art: [net + "ladder.png", 18, 44], solid: [.7, .3] }],
    ["willow", 29, 27.1, 1.4, ["A willow. Weeping, to be fair to it."]],
    ["river", 34, 28.2, 2, ["Something in there’s looking back."]],
    ["mushrooms", 9, 23, 1, ["Best not. There’s a queue of them."]],
    cat("cat3", 26.6, 14.8, ["You again.", "It’s pretending we’ve not met."]),
    ["saucer2", 36.1, 26.3, .8, ["Stout on the doorstep. They’re very worried about somebody."]],
    ["farmsign", 43, 17.75, 2, ["EASTERN FARMS. The arrow’s got beak marks."]]
  ],
  dry_tap: [
    ["table", 5, 10.8, 2.6, ["One glass, upside down. That’s mourning, in a pub."], { later: [{ when: { co_brew: true }, lines: ["Bread, and somebody to pass it."] }] }],
    ["cards", 19, 10.8, 2.6, ["The lads are playing cards. They’ve no cards."], { hideWhen: "co_brew" }],
    ["cask", 20, 13.5, 2.6, ["I gave it a tap. It sounds like my wallet."]],
    cat("cat6", 14.6, 13.6, ["Of course it is.", "Fine. Sit down. You’ve earned it."], { revealWhen: "co_brew" })
  ],
  dry_cottage_east: [
    ["stove", 4.5, 5.3, 2.4, ["You could roast a horse in that. Don’t tell the horse."]],
    ["window", 12, 4.1, 1.8, ["You can see his washing from here. All of it."]],
    ["jars", 16, 5.1, 2.4, ["Every jar on the shelf says PIE."]],
    ["bed", 20, 7, 1.6, ["The bed bends in the middle. So does the floor."]],
    ["chair", 16, 10.3, 1.8, ["The good chair. Nobody sits in it. Nobody has to say why."]],
    ["kettle", 18.1, 10.1, 1.6, ["The kettle’s warm. I’d say it’s never been cold."]],
    ["chest", 4, 10.6, 1.8, ["Tablecloths. Forty of them, all ironed."]]
  ],
  dry_meadow_cottage: [
    ["fire", 6, 5.3, 2.4, ["The fire’s set for the morning."]],
    ["window", 11, 4.1, 1.8, ["You can see the whole lane from here. Every yard of it."]],
    ["cups", 15, 5.1, 2.4, ["Two good cups, at the front. The rest have dust on."]],
    ["knitting", 17.9, 10.5, 1.8, ["A scarf. It’s about nine feet long. She’s not cast off."]],
    ["chest", 5, 11.1, 1.8, ["A man’s shirts. Folded, with lavender."]]
  ],
  dry_fields: [
    ["sign", 3, 8.6, 1.2, ["KEEP GATE SHUT. There’s no gate."], { art: [net + "picket.png", 22, 34], solid: [.8, .4] }],
    ["hay", 4, 16.4, 2, ["Hay. It’s breathing.", "…That’s hens."], { art: [net + "hay.png", 40, 30], solid: [2.2, .8] }],
    ["fence", 17, 6, 3, ["One side of this fence is for hens. Nobody’s told them which."]],
    ["rock", 28, 15, 1.8, ["The hens have claimed this rock. In writing, sort of."]],
    ["carrots", 21, 19.4, 1.2, ["Carrots, in a very straight line. Somebody had a plan."], { art: [net + "carrots.png", 18, 12] }],
    ["eggs", 28.6, 4, 1.4, ["The egg money. Three coins. The hens owe me.", "They’ve started a new pot. It’s empty."], { art: [kil + "pots.png", 24, 20], solid: [1.3, .5], gift: 3 }]
  ],
  dry_forest: [
    ["lamp", 27.8, 46.4, .8, ["A lamp, lit, in the middle of the day. Somebody left quickly."], { art: [kil + "lamp-lit.png", 16, 48], solid: [.5, .4] }],
    ["cases", 25.6, 40.2, 1.8, ["Three suitcases, three names. All the one handwriting."], { art: [net + "luggage.png", 34, 26], solid: [1.8, .6] }],
    ["scales", 35.4, 33.6, 2.4, ["ALL GOODS WEIGHED. I’d sooner not know.", "It’s the boots. They’re heavy boots."]],
    ["barrier", 30, 29.9, 3.4, ["Barred. And there’s a man with a pencil."], { hideWhen: "rw_names" }],
    ["log", 13.2, 33.2, 1.6, ["Somebody’s carved a heart. M, and then moss."], { prop: "fallen-log-a" }],
    ["hare1", 24.6, 13.8, 1, ["There’s a hare cut in it, running. It’s been running a while."]],
    ["hare2", 31.6, 9.6, 1, ["This one’s lost its face. It happens."]],
    cat("cat4", 29.9, 8.9, ["How is it ahead of me?", "It’s not even out of breath."]),
    ["sign", 40.6, 14.6, 2, ["ROTTEN WOODS. We’re in them. That’s not a sign, that’s gossip."]],
    ["stump", 48, 20.6, 1.2, ["Sawn dead level. You could deal cards on it."]],
    ["cart", 53.6, 16.7, 2.8, ["That’s a lot of rope for a load of empties."]],
    ["savings", 56.2, 19.9, 1.6, ["Two coins in a hollow log. Somebody’s savings. …Mine, now.", "I feel bad about the log."], { prop: "fallen-log-a", gift: 2 }]
  ],
  rw_halls: [
    ["times", 32, 56.6, 1.8, ["DEPARTURES: DAILY. ARRIVALS, and then nothing."], { art: [way + "wayroad-passenger-timetable.png", 32, 24], solid: [1.8, .4] }],
    ["trunks", 24, 40.4, 1.8, ["Trunks. Every one’s been opened, very neatly."], { art: [net + "luggage.png", 34, 26], solid: [1.8, .6] }],
    ["barrels", 26, 62.2, 1.2, ["Barrels. I’m starting to take them personally."]],
    ["pillar", 38, 49.1, 1.4, ["A pillar. Doing its job, which is more than some."]],
    cat("cat5", 30.2, 5.4, ["No. …No. How?", "I give up. Hello."])
  ]
};

export function scatter(rooms) {
  for (const [room, list] of Object.entries(oddments)) {
    const r = rooms[room];
    r.standing ??= [];
    for (const [key, x, y, w, lines, { art, prop, solid, gift, later, prompt = "look", hideWhen, revealWhen } = {}] of list) {
      const id = "odd_" + room.replace(/^(dry|rw)_/, "") + "_" + key;
      if (art) r.standing.push({ id: "rw/" + id, url: "./assets/" + art[0], x, y, size: art.slice(1), ...(revealWhen && { when: revealWhen }), ...(hideWhen && { until: hideWhen }) });
      if (prop) r.props.push({ id: prop, x, y });
      if (solid) (r.barriers ??= []).push({ id, kind: "oddment", x, y: y - solid[1] / 2, w: solid[0], h: solid[1] });
      r.interactables.push({ id, x, y, w, d: .6, prompt, ...(hideWhen && { hideWhen }), ...(revealWhen && { revealWhen }),
        device: { thought: lines, ...(later && { later }), ...(gift && { gift: { flag: id, coins: gift } }) } });
    }
  }
}
