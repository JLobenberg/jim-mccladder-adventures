# Gone to Ireland

**Playable adaptation in Development → Test Campaigns → Test Campaign 6.** The script below is the source proposal. Its story details remain provisional. The full run has a separate save. Chapter starts are disposable.

- Start at **The Stool · From the Arch** for the whole Valley arc, **Village Investigation** for the missing clerk, **Return Empty** for the Woods or **Goods Inward · Receiving Halls** for the Twin Gate.
- The shelf, the clerk’s desk, Odo’s six casks and the oak use existing interaction and choice controls. Odo weighs a different set of three when you switch banks. Speak to Nessa again to ride. The optional six letters provide a warning about the hanging book. Jim’s slate is in Field Notes.
- The two catches reveal different evidence. The book records Jim’s decision, then the pipe at the stairs leads into the existing Pressure Works route. The choice doesn’t replace the later campaign. After supper the north road leads to Trade Town with its scheduled cast, market board and brewers’ stall.
- This pass uses the existing maps and actors. Some encounters are told through dialogue. The proposed hedge passage, timed companion hints, bespoke puzzle animations and additional side quests are still design ideas.

This chapter runs from the stone arch to the stairs beyond the Twin Gate, inside the Receiving Halls. It’s built on Test Campaign 5 as it stood on December 24.

## What changed in this version

The story’s the same. What’s different is how much of it the player finds instead of being told, and how far it stretches.

| | Today | First version | This version |
| --- | --- | --- | --- |
| Where it ends | The Halls’ door | The Halls’ door | Inside, past the Twin Gate |
| Text the player must sit through, up to the Halls’ door | 154 boxes | About 460 | About 340 |
| The same, inside the Halls | – | – | About 60 |
| Longest single scene | 21 boxes | 26 | 24 |

- **Three big answers moved inside the Halls.** How many people were taken, that Jim was booked in as a barrel, and that he, Farty and Melvin are down for Thursday. Before the gate he only works out how it’s done.
- **Mandatory talk became something to do.** A shelf of parcels, the clerk’s corner, a weighing plate, and Odo’s book, which the player reads for themselves.
- **Some talk now happens while walking.** Nobody has to stop for it.
- **You can go back and ask people things.** Up to three topics each. None are needed.
- **A fight now breaks up the quiet stretch** between Peg’s kitchen and the gate.
- **Every required puzzle has its clue in the same room,** because of the Temporary House’s kitchen.

These stayed whole, or nearly: the hedge, “Which county?”, Trudi in the barrel, Melvin’s letters, Peg’s two spoons, the ride on the cart, and Odo asking their names.

## The chapter in one page

In the valley, Ireland is a fairy story. The Irish are what the fairies are at home: people leave a saucer of stout on the wall for them and don’t say the name after dark. So when somebody vanishes, the neighbours say, kindly, that Ireland took them.

Jim is the one person who knows that’s a lie. He’s from Ireland, and he’s seen the beds they’re really in.

**Part One, The Stool.** Jim walks out of the arch and meets Melvin. A living Irishman and a dead man have a fright, because each is the other’s ghost story. An old woman asks Jim to tell her son the door’s not locked.

**Part Two, The Last Post.** Two trails leave the Dry Tap. One is the pint: who brewed it, and could another take Jim home? The other is the paperwork: who signed for him? The missing postwoman copied the freight list onto the backs of six letters, and six frightened people have put them to very odd uses.

**Part Three, Return Empty.** Nobody signs for an empty barrel. That’s how people are moved. Jim has to go back and tell Peg, and then he goes in after her son.

**Part Four, Goods Inward.** The west wing shows who came this way. The east wing shows who’s next. The Twin Gate needs both, and so does the truth: they write it down first, and then they go out and make it happen.

**Underneath it** is one road with two ends. At home they blamed the fairies. Here they blamed the Irish. Nobody went and looked.

**Jim changes a little.** He was locked up for telling a good story to the wrong listener. In this chapter he learns to ask, then to keep quiet, then to tell two friends the truth. At the end he picks up the pen.

## How it flows

```mermaid
flowchart TD
  subgraph one["Part One: The Stool"]
    arch["Out of the arch<br/>A stool, a chicken and a man in a hedge"] --> saucer["Three saucers<br/>'Ireland took him'"]
  end
  subgraph two["Part Two: The Last Post"]
    tap["The Dry Tap<br/>Which county? And where does a stamp go?"]
    tap --> pint["Who brewed the pint?<br/>Farty’s cottage, then Granny’s book"]
    tap --> letters["Who signed for Jim?<br/>Six letters on the postwoman’s round"]
    pint --> office["The Village Office<br/>The jug’s number, and a stamp that came early"]
    letters --> office
  end
  subgraph three["Part Three: Return Empty"]
    hops["Hops and spring water<br/>In any order"]
    oak["Melvin’s oak, and a cask that coughs<br/>In any order"]
    hops --> gate["Odo’s gate<br/>What are you called?"]
    oak --> people(["How it’s done<br/>An empty weighs twelve stone. These don’t"]) --> spoons["Nessa, Peg and two spoons"] --> gate
  end
  subgraph four["Part Four: Goods Inward"]
    hook["West, the Hook<br/>Who came this way?"]
    wheel["East, the Wheel<br/>Who’s next?"]
    hook --> book(["The Twin Gate<br/>They write it down first"])
    wheel --> book
    book --> verse["The second verse"]
  end
  saucer --> tap
  office --> hops
  office --> oak
  gate --> hook
  gate --> wheel
```

The two answers in rounded boxes can’t be reached until both of their trails have been followed.

## What the player’s doing, stretch by stretch

| Stretch | They do | They find | They listen to |
| --- | --- | --- | --- |
| Barstool Meadow | The chicken | Saucers, the arch, the stool | Melvin in the hedge. Peg, briefly |
| Bridge Road | Fights, the cart | Chalk on the road, casks that ring | Jim and Melvin, as they walk |
| The Dry Tap | Pick a parcel, raise a toast | A wet peg, a letter under two pints | “Which county?” |
| Village and fields | The flocks, the nest, a scarecrow | Gravy, a coat, notices with wet paste | Farty. The guessing game |
| Village Office | Work out the clerk’s corner | The book, the coat, the stamp and its docket | The mayor, once they’ve worked it out |
| Rotten Woods | Fights, the weighing plate, the right oak | Odo’s book, the spoon, the signs | Trudi, the Custodian, Melvin’s letters |
| Back to the meadow | Steady the stool | Lamps in the windows | Nessa, Peg, then the cart |
| The gate | The roadblock, the stamp | An empty pitch, a penny | Odo, and the man with the offer |
| Receiving Halls | Fights, the Hook, the Wheel | Lids, caps, cards, a cuff, red wax | Three friends, then the Twin Gate |

## What Jim finds out, and from whom

Nobody Jim talks to lies to him. Each of them holds one true piece and has the wrong story for it. Putting the pieces side by side is the player’s job.

| Who | What they saw | What they made of it |
| --- | --- | --- |
| Melvin | He knew the hare at a glance | He can’t think how |
| Peg Halloran, Meadow Cottage | Her son went to work two summers ago. A letter came from him in the night | He’s dead, so she hasn’t opened it |
| The gentleman with a ledger | He didn’t blink at Ireland. He asked which county, then how to spell McCladder | He says nothing at all |
| The publican | A nine-stone parcel of stationery came in at four and was gone by five | He knows exactly what it was, and has kept quiet |
| The Fitter, Crooked Workshop | An empty barrel that didn’t ring. It coughed | He said bless you |
| Mayor McWuzzle | A stamp saying GONE TO IRELAND, a week before anybody went | Very considerate of them |
| The Egg Seller, Common Fields | Her dog barked at the freight cart for a year, then stopped | Ireland took him too |
| The Ale Seller | Fourteen stone, nineteen, eight | A bit of business on the side |
| Mr. Farty Pants | A recipe with “twenty-one stone of empty” in it | He’s been leaving it out of the gravy |
| Trudi, in a barrel | She was weighed and waved through | Mortified |
| Nessa, the carter | Colm lifted an empty and said there was somebody in it | Her fault |
| Odo, at the freight gate | The weight of every load for years | He was worried about his floor |

## When each answer lands

| Answer | First hint | The player knows |
| --- | --- | --- |
| Ireland didn’t take anybody | The saucers | At Peg’s lane (9) |
| Somebody planned it | The stamp and its docket (27) | In front of the mayor (28) |
| How people are moved | Trudi looks at a barrel (14) | In the woods (42) |
| Where Colm went | The spoon on a nail (37) | In Peg’s kitchen (45) |
| **How many, and who** | Odo’s book (37) | **At the Hook (54)** |
| **Who’s next** | The guessing game (23) | **At the Wheel (56)** |
| **Jim was a barrel, and why Coddington couldn’t spell him** | “How are you spelling that?” (14) | **At the Twin Gate (57)** |

**Still open at the end**

- What’s in the barrels that weigh forty stone every single week.
- Who runs it.
- Who told somebody in the valley where Jim would put his fire.
- Where the two lads were moved on to, and where Biddy Tansey is. She’s always one step ahead.
- How Jim gets home.

## Puzzles, and things to find

Every puzzle uses a rule the player has already been shown, its clue is in the same room, and a wrong answer gets a joke and another go. The journal page has the full list of hints.

**On the main road**

| Puzzle | What they do | What they work out |
| --- | --- | --- |
| Where does a stamp go? (16) | Choose one of four parcels behind the bar | The honest one has its stamp in the top right |
| The clerk’s corner (27) | Look round a missing man’s desk | The stamp for vanished people came before anybody vanished |
| Six casks and a dial (35) | Knock on them, or roll them onto the plate | One of the empties isn’t |
| The dry side (40) | Find the right oak | Mushrooms like the wet |
| Odo’s stamp (48) | Slide the tally in | Notch down for empties. Already in the game |
| The Hook and the Wheel (54, 56) | As they are today | Who came this way, and who’s next |

**Off it**

| Find | Where | What it gives |
| --- | --- | --- |
| Pour him a small one | The arch, using the chalk rhyme | A cupboard of gifts for the Irish, and an Irish coin |
| An empty rings | The cart on Bridge Road | The knocking trick, early |
| Two pints on an envelope | Mike and Mark’s table | Letter one. The only toast they’ll both drink to |
| The one that didn’t ring | Crooked Workshop | Letter two, and the cough |
| The good gravy | Farty’s hearth | Letter three |
| Himself | Common Fields | Letter four, and a coat Jim knows |
| The breakfast’s very reliable | Dry Tap, if Jim freed Dermot | “By barrel. It was all included.” |
| Mislaid | Notice board, fingerpost, the Halls | Five notices that know more each time |
| Eleven lids | The Guardroom | What the little holes are for |
| The ones that weigh forty | The Cask Hall | A question, and no answer |
| The week ahead | The Survey Office | Whose cuff that is |
| The round, in order | Dry Tap, with all six letters | Biddy’s warning, her stamp, twelve coins |
| The old way round | Rotten Woods, after that | A wood of true and forged signs, her camp, and a short cut to the Twin Gate |

The four optional quests already in Test 5 (A Matter of Taste, Lost Unmentionables, The Bottomless Cask, Return to Sender) are untouched.

## What it fixes in Test Campaign 5

- **Jim meets the Commissioner and nothing happens.** He breaks out of the Commission’s prison, then gives the Commissioner his name and address, and neither of them notices. Here that’s the best scene in the pub, and the reason for it is a clue that pays off at the Twin Gate.
- **The prison is forgotten.** Between the arch and Trade Town, Jim never tells anyone he was locked up. Here he tells Melvin on the road.
- **Biddy’s letters never turn up.** Her round book says the freight list is on the backs of the envelopes. No envelope appears after that.
- **Two lads go missing in the opening, and that’s the last of them.** Here Jim finds a coat, then their caps, then hears one of them.
- **Nobody ever explains the barstool.** Barstool Meadow has one stool and no bar. Now there’s a reason.
- **The empties errand is a long walk back and forth.** Now the walk back is where the story turns, and Nessa drives them the rest of the way.
- **The Receiving Halls have no story of their own.** They’re a dungeon between Jim and a jug. Now both wings have something to say, and nothing about the layout, fights or levers has to change.

## What stays, and what’s cut

Every fight, every reward and the four optional quests stay. The hops, the water and Melvin’s letter now come before the trip for the tally. The chicken, the walk and the keg, the henhouse and the tea in the hedge play word for word. The pies, the freight search, the spring, the stamp and the offer of a pub keep their lines and gain a few.

**These lines are in the game now and this version drops them,** all from the scene with Coddington in the Dry Tap:

- The sign, OUTWARD • GOODS ONLY.
- *Coddington:* Name and place of receipt, please. It becomes “Which county?”
- *Jim:* Now, a few nights before that, there was a delivery—
- *Coddington:* Secure the records. No visitors before tomorrow’s inspection. I see no reason to revise our findings.

“Every road out’s shut to the likes of us” moves to the publican’s follow-ups. Say if you want any of them back.

One stop drops off the main road. Odo now explains how the tally works, so asking the Traveler in the square becomes optional. The Pressure Works, the Vault, supper and Trade Town follow as they do now.

## New canon, for your yes or no

All of this is new. The first three hold the chapter up. The rest can each be dropped or changed without breaking it. Number 13 is new in this version, and 4, 8 and 9 have grown.

| # | What becomes true | If you say no | Your call |
| --- | --- | --- | --- |
| 1 | The valley treats the Irish as fairy folk, and says “gone to Ireland” of anybody who vanishes | The chapter needs a different idea | Not decided yet |
| 2 | Valley witnesses are moved as empty barrels. Jim was booked in as one, then came through the pub floor instead. “Delivered direct” | The chapter needs a different answer | Not decided yet |
| 3 | The Commission sent the mayor a GONE TO IRELAND stamp a week early | The clerk’s corner loses its point, and the first real proof waits until the Halls | Not decided yet |
| 4 | Coddington knows Ireland is real and has never heard of Jim, because the freight book only has weights in it | He stays a blank, and we cut two lines | Not decided yet |
| 5 | Biddy Tansey got out, and is in the valley a step ahead of Jim | Her letters were posted before she was caught | Not decided yet |
| 6 | The Cottager in Barstool Meadow is Peg Halloran. Her son Colm dug the tunnel in Room 5, signed, and now works in the kitchen | Peg waits for a son Jim has never met. It’s weaker | Not decided yet |
| 7 | Melvin had a friend at the post who kept writing to him after he died | Biddy’s note is in the oak, but it’s only about the sums | Not decided yet |
| 8 | The two missing lads are Fintan Daly and Small Eamon. They came through, and were moved on that morning | The caps belong to nobody Jim can name, and the chapter needs a new last scene | Not decided yet |
| 9 | Next Thursday’s list has Jim, Farty and Melvin on it, with a cask made to measure for each | Jim goes in for Colm alone | Not decided yet |
| 10 | The Ale Seller sells people’s weights to somebody | The guessing game is only a gag | Not decided yet |
| 11 | The barstool was left out for an Irishman, generations ago | It’s only Colm’s stool | Not decided yet |
| 12 | The company’s man asks for the letters, and Blackmalt’s drawing puts the fire where Jim would | The offer plays as it does today | Not decided yet |
| 13 | Eleven have been taken through the Halls. Seven have names: Dermot, the clerk, Colm, Bishop, Biddy, Fintan and Small Eamon | We say “some”, and leave the number open | Not decided yet |

**What number 8 commits you to.** The lads were in the Halls that morning, and they aren’t now. The floors below shouldn’t find them. The trail leads on towards Trade Town.

**Small names are new too.** The woman with the wedding shoes becomes Trudi, and the Egg Seller’s dog is Bishop. Both are easy to change.

## The biggest risk now

**It’s still about twice the reading of today’s version.** I cut what the player has to sit through by about a quarter, and spread it out. I didn’t want to cut further on paper, because what’s left is mostly jokes that set something up. Only playing it will tell.

The heaviest stretch is the one from Nessa to the Halls’ door. It’s where the heart is, so I broke it up with a fight and a walk instead of thinning it.

**If it still reads long, cut in this order:**

1. The company man asking about envelopes (49)
2. “Nobody counts an empty” (29), down to Melvin’s line
3. The question to the Custodian (39)
4. The middle of “Bless you” (36)
5. The guessing game (23), which has its fallback lines ready

I’d keep the hedge, the oak, the two spoons, the comment cards and the Twin Gate whole, even then.

## Where the rest is

| File | What’s in it |
| --- | --- |
| [Scripts 1: The Stool](scripts-1-the-stool.md) | Scenes 1 to 13, the arch to Bridge Road |
| [Scripts 2: The Last Post](scripts-2-the-last-post.md) | Scenes 14 to 33, the village, the fields and the letters |
| [Scripts 3: Return Empty](scripts-3-return-empty.md) | Scenes 34 to 49, the woods, Peg’s kitchen and the gate |
| [Scripts 4: Goods Inward](scripts-4-goods-inward.md) | Scenes 50 to 58, inside the Receiving Halls |
| [Journal and triggers](journal-and-triggers.md) | What the journal says, how the hints work, and exactly when every scene plays |
| [Build plan](build-plan.md) | For Astra. What to reuse, where things go, the art, the order and the tests |
| [Audit sheet](audit-sheet.md) | For Audit. What has to stay true, and where each clue pays off |

If you only read four scenes, read 5, 45, 54 and 57.
