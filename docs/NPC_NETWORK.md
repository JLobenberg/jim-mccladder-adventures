# Trade Town in Test Campaign 5

Trade Town, lived in: 18 people, 11 neighbours, the two who come with Jim, seven questlines and eight small things to find, on the existing town map. It began as the "Claude NPC Network" prototype. **All of its lore is provisional.**

Play it: it is where Test Campaign 5 goes after supper. Take the north road with Farty and Melvin. For a quick way in: title screen → Development → Test Campaigns → Test Campaign 5 → **Trade Town** (a disposable run, like the other chapters). The town used to have its own launcher under Quest & Systems; that is gone.

It is only in Test 5. The named Adventure, the Trade Town map test, The Roads Remember and Kilderkin are untouched.

## The idea in one paragraph

One customer, Mr. N. O’Body, has been paying for thin oats, lamp wicks and casks stamped with a hare. Nobody in town sees the whole bill until Jim brings four orders to Anselm. An undated minute records a gate closure and three stranded passengers. An old instruction to charge their board to nobody became an account in somebody’s name. Who is using it now?

## How it joins on to Test 5

- Jim saw the delivery, told the publican and woke up locked in. Anselm can show him the witness stamp with any four of six receipts. Optional evidence from the prison, House or Ash and Echo can change Jim’s reply. Eoin tells his own story without claiming authorship of Jim’s clues.
- **Farty and Melvin** cross the bridge with Jim, then go about their own errands: Farty in the Barm House on guild business, Melvin in the Carters' Hall with his list of names. Both are in the Taproom of an evening, both come to the meeting, and both fall in behind Jim again when he crosses back over the bridge.
- **The journal** in town is the town's own, and also lists whatever is unfinished "Back in the valley" and Jim's field notes. Outside town, the normal Test 5 journal shows the town's main job as the current objective.
- **Tracking:** the town keeps its own pin (`nn_track`), so a side quest pinned in the valley is still pinned on the way back.
- It ends at the closed arch in the freight yard. After that the valley is free to explore, as before.

The bills establish who supplied the prison. The account holder, the contents of the extra casks and the source of the knocking remain open.

## How each of them talks

Everybody has one way of talking. If a line would work just as well in somebody else’s mouth, it’s wrong. Most of these people aren’t trying to be funny, and a sad line doesn’t need a joke beside it or a clever one after it.

| Who | How they talk |
| --- | --- |
| Lotte | Quick, busy, always feeding you |
| Greta | LOUD. Exclaims everything. Never says Klaus’s name |
| Klaus | Formal and exact. Full sentences. Doesn’t see the joke |
| Nora | Plain facts and numbers. No jokes at all |
| Gert | Trails off… doesn’t finish |
| Agnes | Shouts about bread |
| Bríd | Gossip. “Love”, “between ourselves”, “you didn’t hear that from me” |
| Elsa | Short, stiff and precise |
| Róisín | Cheerful superstition. “Gran said” |
| Eoin | Shy and grateful. Says how he feels |
| Ida | A schoolteacher. Tells you to stand up straight |
| Edda | Quiet and plain |
| Ernst | The bridge |
| Fritz | “Sorry.” Panics |
| Maeve | Orders. Short ones |
| Niamh | Young and cross |
| Dieter | “HA!” Then, once he’s asked properly, no jokes at all |
| Anselm | Lonely. Delighted you came. Wanders off the subject |

## Who knows whom

Solid lines are what people will tell you. Dotted lines are found out.

```mermaid
graph LR
  subgraph Taproom
    lotte[Lotte<br>innkeeper]
  end
  subgraph Brewers[Brewers' Row and Guild Walk]
    greta[Greta<br>Beer Guild]
    klaus[Klaus<br>Spirits Guild]
    dieter[Dieter<br>ostler]
    anselm[Anselm<br>archivist]
  end
  subgraph Square[Market Square]
    nora[Nora<br>weigh clerk]
    agnes[Agnes<br>baker]
    brid[Bríd<br>grocer]
    gert[Gert<br>scale mechanic]
  end
  subgraph Yard[Freight yard]
    maeve[Maeve<br>carter]
    niamh[Niamh<br>porter]
    fritz[Fritz<br>freight clerk]
    edda[Edda<br>retired porter]
  end
  subgraph River[Lanes and quay]
    elsa[Elsa<br>weaver]
    roisin[Róisín<br>cooper]
    eoin[Eoin<br>eel man]
    ida[Ida<br>toll keeper]
    ernst[Ernst<br>boatman]
  end
  nobody((Mr. N.<br>O'Body))

  lotte ---|sisters| greta
  greta ---|not speaking| klaus
  lotte -.-|bolted their door| klaus
  nora ---|sealed her bakery| agnes
  gert -.-|sweet on| nora
  gert -.-|altered her scale| agnes
  brid ---|buys sacks from| elsa
  maeve ---|taught, then lost| niamh
  fritz -.-|filed her letters under Weather| niamh
  niamh ---|lodges with| edda
  edda ---|counts her carts| maeve
  ida ---|bridge took his fares| ernst
  ida -.-|her loose horse is the seventh cart| edda
  dieter -.-|drove the last coach her mother missed| edda
  anselm ---|late with her books| ida
  roisin -.-|her kobold is a man| eoin

  brid ==>|oats| nobody
  elsa ==>|wicks| nobody
  roisin ==>|casks| nobody
  gert ==>|the scale| nobody
  ida ==>|a loose horse| nobody
  fritz ==>|night hours| nobody
  dieter -.->|wrote the first "nobody"| nobody
```

People keep hours. By day they work, by evening they are in the Taproom, on their steps or in the yard, and after the last lamp only Lotte, Anselm, Ida, Edda and the pony are about. Sit on a bench, or go up to bed, to move the clock.

## How the quests lean on each other

```mermaid
graph TD
  A[Lotte: a room paid for by nobody] --> B{Any 4 of 6 orders}
  B -->|Bríd, Elsa, Róisín, Gert, Ida, Fritz or Niamh| C[Anselm lays them side by side]
  C --> D{The minute}
  D -->|work out where Passenger Row was| E[Closing Night, undated]
  D -->|both strongbox keys| E
  E --> F[Dieter's confession]
  E --> G[Passenger Yard: timetable, pegs, arch]
  F --> H[Lotte calls the town together]
  G --> H
  H --> I[The meeting: stop it, send a note, or follow it]
  I --> J[The morning after, and the arch]

  SW[Short Weight<br>Agnes, Nora, Gert] -.->|the scale is an order| B
  LH[The Loose Horse<br>Ida, Edda, the pony] -.->|opens the yard early| G
  LH -.->|the horse is an order| B
  NP[Nobody Pays<br>Niamh, Maeve, Fritz] -.->|night hours are an order| B
  SW -.->|short loads strengthen the porters' case| NP
  TD[Two Sides of a Door<br>Greta, Klaus, Lotte] ==>|turns both keys| D
  KO[The Kobold of Coopers' Court<br>Róisín, Eoin] -.->|a second witness| I
  SW & LH & NP & TD & KO -.->|change votes| MO[The Motion<br>is Ireland real?]
  MO --> I
```

Only the solid chain is needed. Orders, the yard and all six side quests can be done in any order, and the yard can be reached before anyone admits it exists.

| Quest | What Jim does | Ways it can go | Reward |
|---|---|---|---|
| **The Standing Order** (main) | Compare orders, place a vanished street, hear a confession, address the town | 2 ways to the minute, gentle or hard on Dieter, 3 endings | Pewter Stein, 20 coins |
| Short Weight | Weigh a loaf twice, find the thread, get Gert to say it | He tells her alone, writes it down, or Agnes shouts it | 6 coins, 2 pretzels, the bakery |
| The Loose Horse | Tail a cart with no driver through the town at night | Put it in the toll book, or keep it out | 8 coins, a way into the yard |
| The Kobold of Coopers' Court | Work out what to leave in a saucer | Eoin lodges at the pub, at Porter's Rest, or stays a kobold | A painted pebble |
| Nobody Pays | Hear three sides, find eleven unopened letters | Bill Mr. O'Body, split it, or no more night work | 10 coins, stocked shops |
| Two Sides of a Door | Look at one door from both ends | Lotte owns up, or it was the frost | Stout, two foams, both keys |
| The Motion | Nothing directly: help people and they change their minds | Carried or not | The last word on the slate |

Billing Mr. O'Body is only offered if Bríd has mentioned that he pays in advance.

**Accounts that don't agree**, listed in the journal as open until Jim finds out why: horse or cart, fourteen ounces or sixteen, who bolted the door, whether Niamh asked, what the hare means, and Dieter's luggage.

**Small things:** Nobody's bread, the flood line, carrots on the wall, the census of sacks, the cat, the bench plaque, under the table, Ernst's sock.

## What changes in town

| When | You see |
|---|---|
| Short Weight | Seal off the bakery, bread and bunting on the stall, Agnes indoors, Gert at the scales, a bakery counter to buy from |
| Nobody Pays | Crates and picket sign gone, carts working, Fittings and General Goods fully stocked, Fritz seen in a pub |
| Two Sides of a Door | Greta and Klaus at the same end of the bar, their joint brew on sale |
| The Loose Horse | A lamp and a bucket on the quay for the pony, who is now in the yard by day |
| The Kobold | Eoin wherever he was found a home, a less offended cat |
| The minute, or the pony | The north gate that was "never a road" stands open |
| The meeting | Lamps up the north lane, the last coach out for a wash, Dieter beside it, a corrected slate |
| Evening and night | Lamplight, packed-up stalls, locked doors, people elsewhere |

## Finding your way

- **!** marks somebody with something for the main quest. **+** marks a side quest. On arrival only Lotte is marked. After her there are at most six across the whole town.
- **Journal (Tab):** Quests (summary, next step, track one), People (what Jim has learned about each, and everything they said, with his answers), Clues, Town map.
- The compass follows the tracked quest through doors, up ladders and after the cart. If the person it wants is asleep, it points to bed.

## Where things are

| File | Holds |
|---|---|
| `src/data/world/npcNetwork/talk.js` | Every word anybody says. Change dialogue here |
| `…/cast.js` | People, hours, places, relationships |
| `…/quests.js` | Journal text, objectives, clues |
| `…/town.js` | The place, and how flags change it |
| `…/speech.js`, `…/flags.js` | Turning words into conversations; flag rules |
| `src/data/test5/emptyRun.js`, `chapters.js` | The road in and out, the party splitting up; the Trade Town chapter |
| `src/sim/nightCart.js` | The pony. Speed and distances in `CART` |
| `src/render/npcNetwork.js`, `src/ui/networkJournal.js` | Dusk and the cart; the journal |
| `assets/npc-network/` | **Placeholder art** from `tools/make-npc-network-art.py`. Redraw any file at the same size |

The town owns the `nn_` flags. `installRun` in `src/data/test5/emptyRun.js` connects it to Test 5. Town-only hooks handle the cast, night cart, journal and narrator display. For another town, reuse the conversation compiler, history, derived conditions and marker logic. Supply a separate flag namespace, cast, schedules, map bindings and quest data. Keep opening evidence read-only.

## Tested

`node --test test/npcNetwork.test.js` plays the network with the real dialogue engine: 60 runs following the journal in shuffled order with random answers, 25 runs that wander first and finish afterwards, every branch taken, every line heard at least once, rewards paid once. It walks every room in nine states of the town and checks that each person, door and object can be reached.

## Before any of this joins the named Adventure

Review the undated closure, Dieter’s testimony, Eoin’s escape and the second hand on the account before carrying them forward. The origins of the Hare and the workings of the gates remain open. Greta also appears in The Roads Remember. Keep its cast separate for now.
