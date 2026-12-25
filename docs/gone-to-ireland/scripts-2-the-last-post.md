# Scripts, Part Two: The Last Post

*Part of [Gone to Ireland](README.md). A proposal: not approved, and not in the game.*

Schnitzelfritz Village and the Common Fields. The key is at the top of Part One.

## 14. Which county?

**Story.** The Dry Tap, first visit, by itself near the bar. Replaces the first half of `publican`. The box calls Trudi “Woman”, as it does now, and calls him “Gentleman with a ledger”. A hooded cloak is dripping on the peg by the door. Sets `gi_tap`.

| Who | Line |
| --- | --- |
| Trudi | They turned me back. My daughter’s getting married tomorrow. Can’t you send her the shoes? † |
| Publican | Local deliveries only now. I’m sorry. † |
| Jim | What road’s that barrel taking out, then? † |
| Gentleman | Commercial freight. By warrant. † |
| Trudi | Put me down as a small barrel. † |
| Gentleman | There’s no provision for that. † |
| | *She looks at the barrel for slightly longer than you’d expect. Then she goes out, with the shoes.* |
| Jim | This was on a pint I had in Ireland. Do you know the mark? † |
| | *The whole pub stops. Somebody touches wood. Somebody touches Melvin, by mistake.* |
| Publican | We don’t say that one in here after dark. |
| Jim | It’s the middle of the day. |
| Publican | We’re not mad about it then, either. |
| Gentleman | Which county? |
| | *He’s the only one in the room who hasn’t looked up.* |
| **Choose** | *How much do you tell him?* |
| ▸ | **Just the name and the pub.** (goes on) |
| ▸ | **The whole thing. There was a horse.** *He writes down HORSE. He underlines it.* (Sets `gi_told_horse`.) |
| ▸ | **Who’s asking?** Gentleman: The ledger. (Asks again.) |
| Jim | Jim McCladder. My usual pub in Ireland. Here, I’ll write it down. † |
| Gentleman | And how are you spelling that? |
| Jim | The way it sounds. |
| Gentleman | Thank you. That’s a new one to me. |
| Gentleman | That completes the particulars. Kindly stay clear of the works. † |
| | *He shuts the ledger and goes. Nobody breathes till the door’s closed.* |

## 15. The man with the lovely handwriting

**Story.** Half its old length. Talk to the publican. Replaces the second half of `publican`. Sets `co_publican`, as now. The rest of what he knows is in “Who to ask”.

| Who | Line |
| --- | --- |
| Jim | I can brew beer in me pocket. That particular bastard’s beyond me. † |
| Publican | Do you know who you’ve just given your address to? |
| Jim | A fella with lovely handwriting. |
| Publican | Commissioner Sir Reginald B. Coddington. |
| | *Jim stops with the tankard halfway up.* |
| Jim | Of the COMMISSION? They’d me under lock and key till this morning! |
| Melvin | He asked you how to spell it. |
| Publican | The Returning Hare! That’s their brewery seal. They shut before I took this place. † |
| Jim | If that pint brought me here, maybe another could get me home. Who’d know the recipe? † |
| Publican | Mr. Farty Pants. His family brewed it. Eastern Lane, cottage by the washing. † |
| Jim | Come again… Mr. Farty Pants? Is this a joke? † |
| Publican | (Snickers.) It’s… an endearing nickname. Go talk with him. All things in due time. † |
| Jim | Ah, grand. As if me day hadn’t been strange enough already. † |

## 16. Where does a stamp go?

**Puzzle.** The publican stops Jim at the door, lifts the flap in the bar and leaves him to it. Four flat parcels on the shelf. Jim can look at each before he opens any. Sets `gi_post`.

| Who | Line |
| --- | --- |
| Publican | One more thing. Somebody left word. “Give it to whoever knows where a stamp goes.” It’s one of those four. I daren’t look. |
| | *By the mirror, in plain sight: a postcard from the publican’s sister, with the stamp in the top right. “This is how you do it, you eejit.”* |
| | *Parcel one. Stamp bottom left. TO WHOM IT CONCERNS.* |
| | *Parcel two. Stamp top left. A GENUINE PARCEL.* |
| | *Parcel three. No stamp. There’s gravy coming through the paper.* |
| | *Parcel four. A small square stamp, top right. NO HURRY.* |
| **Choose** | *Open one.* |
| ▸ | **Parcel one.** *It’s a brick, with the compliments of the Commission.* (Asks again.) |
| ▸ | **Parcel two.** *It’s the same sort of brick. This one says “sorry”.* (Asks again.) |
| ▸ | **Parcel three.** Publican: That’s my lunch. (Asks again.) |
| ▸ | **Parcel four.** (goes on) |
| | *A folded card, with six slots cut in it. THE TAP. THE WORKSHOP. THE COTTAGE. THE FIELDS. THE MEADOW. M., THE OAK, DRY SIDE.* |
| | *On the back: “Six went round the night I came home. Never mind the letters. Read the backs. B.T.”* |
| Jim | The freight list. She copied it on the backs. (Only if Jim read her round book in Room 6.) |
| Publican | Three weeks ago, nine stone of stationery came in on that shelf at four in the morning. By five there was only the brown paper, folded, and a coin for the storage. |

## 17. The slate

**Story.** Straight on from scene 16. Opens a new journal page.

| Who | Line |
| --- | --- |
| Jim | Have you a slate? |
| Publican | You’ve no tab here. |
| Jim | It’s not for what I owe. |
| | *OWED TO J. McCLADDER. One: who poured it? Two: who signed for me? Three: who else?* |
| Melvin | That’s very neat. You’ve left room at the bottom. |
| Jim | There’ll be more. |

## 18. An empty peg

**Extra.** By the door, after scene 14. Sets `gi_peg_wet`.

| Who | Line |
| --- | --- |
| | *An empty peg, and a puddle under it.* |
| Publican | Some fella, in out of the rain. |
| Jim | It hasn’t rained. |
| Publican | No. |

## 19. Two pints on an envelope

**Extra.** The east table, after scene 17. Letter one of six. Sets `gi_env1`. A Matter of Taste is untouched and can come before or after.

| Who | Line |
| --- | --- |
| | *An envelope, with a pint at each end of it. Neither pint has moved in some time.* |
| Mike | I’d lift mine, only he’d say I’d conceded. |
| Mark | I’d lift mine, only he’d say I’d finished. |
| Mike | The master would’ve knocked our heads together. |
| Mark | He did. Thursdays. |
| **Choose** | *Raise the tankard.* |
| ▸ | **To four ingredients!** *Mike lifts his.* Mark: I’ll drink to that when there’s five. (Asks again.) |
| ▸ | **To the potato!** *Mark lifts his.* Mike: I’d sooner drink to the drought. (Asks again.) |
| ▸ | **The next round’s on me.** *They put the new pints down beside the old ones. Now there’s four.* (Asks again.) |
| ▸ | **To the man who taught you.** (goes on) |
| | *Both pints come up. Nobody says anything. Jim has the envelope out from under them, and then he leaves it a moment longer anyway.* |
| | *On the back: THU, EMPTY 40. THU, EMPTY 40. THU, EMPTY 40. Same every week, to the ounce. Beside the stamp, very small: THEY.* |
| Jim | Forty stone of empty. |

## 20. The one that didn’t ring

**Extra.** The Crooked Workshop, after scene 17. Letter two of six. Sets `gi_env2`, `gi_cough`. The Fitter keeps the two lines he has now.

| Who | Line |
| --- | --- |
| Fitter | The letter? It’s in the pipe. Made a lovely washer. |
| Jim | Did you read it first? |
| Fitter | It came in the night with no hand on it. You don’t read those. You put iron round them. |
| **Choose** | *He’s a spanner in his hand.* |
| ▸ | **Stand well clear.** *The pipe sneezes on Melvin, who thanks it.* |
| ▸ | **Stand where you are.** *The pipe sneezes on Jim.* |
| | *An envelope with a neat round hole through it. On the back: TUE, EMPTY 12. EMPTY 2… and then the hole. He’s kept the middle. The middle says 3. Beside the stamp: WRITE.* |
| Fitter | Twelve’s right. An empty’s twelve stone, and it rings. Any more than that and it isn’t one. |
| Jim | Would you ever get one that didn’t ring? |
| Fitter | The once. A company lad rolled it in for a hoop. I gave it a knock, same as always. |
| Jim | And? |
| Fitter | It coughed. |
| | *Somewhere at the back of the shop, a drip.* |
| Jim | What did you do? |
| Fitter | I said bless you. You would, wouldn’t you? |
| Fitter | They’d it out the door before I’d the second hoop on. I should have said something. |

## 21. The cottage

**Unchanged.** `entrance`, `pies` and `friends` play as they do now. One exchange is added to `pies`, after “It’s the bloody floor!” and before the table moves.

| Who | Line |
| --- | --- |
| Farty | Is it true you grant wishes? The Irish? |
| Jim | I only ever granted the one, and she gave it back. |

## 22. The good gravy

**Find.** A recipe pinned up by Farty’s hearth, after scene 17. It used to play by itself. Now the player finds it. Letter three of six. Sets `gi_env3`.

| Who | Line |
| --- | --- |
| | *A gravy recipe, on the back of an envelope. Two onions. Pound of flour. Twenty-one stone of empty.* |
| Farty | I did think it was a lot. I’ve been leaving it out. |
| | *Under the gravy, in a small square hand: MON, EMPTY 12. EMPTY 12. EMPTY 21. Beside the stamp: IT.* |
| Melvin | What does it say on the front? |
| Farty | The roofer. Fourth reminder. I’ve been leaving that out as well. |

## 23. Guess your weight

**Story.** The village crossroads, first time past the Ale Seller with Farty. By itself. Sets `gi_weights`. It should feel like a gag and nothing else. It isn’t paid off until scenes 55 and 56.

| Who | Line |
| --- | --- |
| Ale Seller | Guess your weight, gents! Penny if I’m wrong! |
| Jim | Go on. |
| Ale Seller | Fourteen stone. |
| Jim | That’s mostly tankard. |
| Ale Seller | Nineteen. |
| Farty | Ho ho! Only nineteen! I must bring you a pie. |
| Ale Seller | And the gentleman’s… eight. I’m very sorry for your loss. |
| Melvin | Thank you. It was some time ago. |
| | *The seller writes three numbers on a cuff, and moves along.* |

## 24. The dog who went to Ireland

**Extra.** The farmhouse in the Common Fields, after scene 17. The Egg Seller keeps the two lines she has now. Sets `gi_bishop`.

| Who | Line |
| --- | --- |
| Egg Seller | The letter? I gave it to Himself outside. I’ll not have post from over there near the eggs. |
| Jim | Who’s Himself? |
| Egg Seller | The scarecrow. He’s minding the hens till Bishop’s back. |
| Jim | And who’s Bishop? |
| Egg Seller | My dog. Ireland took him. |
| Jim | Ireland took your DOG? |
| Egg Seller | Same week as Peg’s Colm. He barked at the freight cart every Thursday for a year. Then one Thursday he didn’t. |
| Melvin | What sort of dog was he? |
| Egg Seller | Suspicious. |

## 25. Himself

**Extra.** The scarecrow by the field path, once the flocks are clear. Two things to press E on: the hat and the coat. The hat is letter four of six.

| Who | Line |
| --- | --- |
| | *The hat. A scarecrow in a hat folded out of an envelope. The stamp’s in the top right. Twelve hens are watching it.* |
| **Choose** | *You can’t leave him bareheaded.* |
| ▸ | **Give him a cabbage.** *The hens don’t seem to mind.* |
| ▸ | **Give him the roofer’s bill.** *The hens keep a respectful distance. Everybody does. (After scene 22.)* |
| ▸ | **Take it and run.** *Three pullets take it personally. (One small fight.)* |
| | *On the back: MON, EMPTY 12. EMPTY 19. (Barked.) Beside the stamp: DOWN. (Sets `gi_env4`.)* |
| Jim | How does an empty bark? |
| | *The coat. Good wool. Too good for the job. There’s something in the pocket. (Sets `gi_coat`.)* |
| | *A bus ticket. Single.* |
| Melvin | What’s a bus? |
| Jim | It’s a sort of rumour. Hold on. I know this coat. That’s Fintan Daly’s. He owes me a fiver. |
| | *Jim checks the other pocket.* |
| Jim | It’s not in it. |
| Farty | He’s from Ireland? |
| Jim | From across the road. Himself and Small Eamon haven’t been seen in days. I was told it the same night, in the pub. |
| Farty | How small is he? |
| Jim | Six foot four. There was already an Eamon. |
| Jim | They said the old folk were blaming the fairies. And I made a joke of it. |
| | *The scarecrow’s sleeve lifts, and drops.* |
| Egg Seller | That was in the hedge below the freight road. Good coat. Nobody in it. (If Jim asks her, before or after.) |

## 26. Granny’s book

**Unchanged.** `fields`, both flocks and `nest` play as they do now.

## 27. The clerk’s corner

**Puzzle.** The Village Office. The freight search plays as it does now through its five papers. Then the mayor opens the clerk’s corner, and the player works it out from four things there. Sets `gi_clerk` once the book and the docket have both been read.

| Who | Line |
| --- | --- |
| Melvin | A clerk would have caught that date. |
| Mayor | Mine would. That’s his desk. He went out for a sandwich, and Ireland took him. |
| | *The coat, still on its hook. His scarf’s in the sleeve.* |
| Jim | Nobody who’s ever been to Ireland would go without a coat. |
| | *The desk. A plate with a paper doily on it, laid out ready.* |
| Melvin | He was only going to be ten minutes. |
| | *The book. ABSENCES. A red stamp beside every name. GONE TO IRELAND. “D. Pell, 14 May. The clerk. C. Halloran, carter’s boy. Bishop (dog). B. Tansey, post.”* |
| | *The stamp’s in its box, with the docket still in the lid. “One rubber stamp, GONE TO IRELAND. With the compliments of the Commission. 7 May.”* |
| | *On an older page, in brown ink: C. Tully, toll-house. “Gone up the road. Back for supper.” Nobody’s ever stamped it.* |

## 28. The stamp that came early

**Story.** A third of its old length, because the player has already seen it. Talk to the mayor after `gi_clerk`. Sets `gi_absences`.

| Who | Line |
| --- | --- |
| **Choose** | *What do you show him?* |
| ▸ | **The plate.** Mayor: I dust it. I don’t know what else to do with it. (Asks again.) |
| ▸ | **The coat.** Mayor: I did think it was a bit cold for that. (Asks again.) |
| ▸ | **The stamp, and the docket.** (goes on) |
| Mayor | Very considerate of them. It saves me writing it out each time. |
| Melvin | It’s dated the seventh, Your Worship. |
| Mayor | Yes, it came the week before. |
| Jim | Before what? |
| Mayor | Before the first one w— |
| | *The mayor looks at the stamp. He puts it down on the desk. Then he moves it a bit further away.* |
| Mayor | I stamped every one. I went round to the houses. I said it as kindly as I could. |
| Jim | None of them’s in Ireland. And I’ve seen the beds they’re in. |

## 29. Nobody counts an empty

**Story.** Straight on into `route`, which plays as it does now. These lines replace the two the empties run adds to its end.

| Who | Line |
| --- | --- |
| Mayor | Mind, the freight gate’s barred. I’ve seen the empties go in, though. † |
| Melvin | We never counted those. You sign for a full one. You sign for a broken one. Nobody ever signed for an empty. |
| | *Jim takes out the slate.* |

## 30. Mislaid

**Extra.** The notice board outside the Village Office, the fingerpost in the Rotten Woods, and the wall of the Receiving Halls. Five notices, each one pasted over the last. Nobody ever sees who does it. The paste is always wet.

| Who | Line |
| --- | --- |
| | *Before the Dry Tap. MISLAID. One parcel, nine stone. If found, do not open. If opened, do not read.* |
| | *After the Dry Tap. MISLAID. One guest, fourteen stone. Answers to Jim. Talks. (Add “Claims a horse.” if he told the gentleman.)* |
| | *After the Village Office. MISLAID, as above. Now accompanied by one (1) deceased and one (1) cook. Do not accept pie.* |
| Farty | Do not ACCEPT it? |
| | *In the woods, once both ingredients are in hand. MISLAID. Never mind. We know where they’re going.* |
| | *Inside the Receiving Halls, by the door. FOUND.* |

## 31. The breakfast’s very reliable

**Extra.** Only if Jim opened the road and spoke to Dermot in the Temporary House. He’s in the Dry Tap from `co_friends` on. Sets `gi_dermot`.

| Who | Line |
| --- | --- |
| Publican | Dermot’s back! From Ireland! He’s the first there’s ever been! |
| Dermot Pell | Room 9! How are you settling in? |
| Jim | Dermot, would you ever tell these people where you were? |
| Dermot Pell | I’ve told them. Ireland. It’s mostly corridors. The breakfast’s very reliable. |
| Jim | That’s NOT IRELAND! |
| Dermot Pell | Well, you’d say that. You only had the one room. |
| Melvin | How did you get there, Mr. Pell? |
| Dermot Pell | By barrel. I thought it was a bit much, but it was all included. |

## 32. The round, in order

**Extra.** All six letters, back at the shelf in the Dry Tap. Put each one in its slot in Biddy’s card. Sets `gi_frame`.

| Who | Line |
| --- | --- |
| | *Six stamps in a row. Beside each one, a word in very small print. THEY. WRITE. IT. DOWN. BEFORE. HAND.* |
| Publican | She always said the round only made sense if you did it in order. |
| | *Behind the card: a square rubber stamp, twelve coins, and a pencil map of a gap in a hedge. (Opens the Postwoman’s Gap, a short cut in the Rotten Woods.)* |
| Melvin | She’s left you her stamp, Jim. |
| Jim | Left it for whoever did the round. |

## 33. The old way round

**Extra.** The Rotten Woods, through the Postwoman’s Gap from scene 32. A small wood of four forks. Every fork has two signs, one true and one forged. The stamp belongs in the top right. A wrong turn loops straight back to the last fork, past something worth seeing. Sets `gi_camp`.

| Who | Line |
| --- | --- |
| | *Fork one. A small square stamp, top right: “Left at the holly. Mind the badger.”* |
| | *Beside it, stamp on the left: “Right! Right is lovely! Yours faithfully, A Genuine Postwoman.”* |
| Melvin | She wouldn’t say “lovely”. |
| | *Fork two. True: “Uphill. It’s shorter.” Forged: “Please wait here for a guide.”* |
| | *There’s a bench at the forged one. It’s very comfortable. It’s been sat on.* |
| | *Fork three. Both signs have the stamp top right. One’s still wet.* |
| Jim | They’re learning. |
| Farty | That one’s spelled “beware” right. She never had time to spell. |
| | *Fork four has one sign. “If you’ve come this far you know the way. B.T.”* |
| | *A hollow under a hedge. A bicycle. A kettle, still warm. Three cups set out, upside down.* |
| | *Under the third cup: “If you’ve done the round, you’ve earned the tea. I’ve gone on ahead, to look for the others.”* |
| | *The far side of the hollow comes out in the freight yard, beside the Twin Gate. It’s open from now on, both ways.* |

## Who to ask, in the village

**Ask.** Talk to somebody again and Jim can bring something up. No more than three topics each. None of it is needed, all of it is true, and each topic greys out once it’s been heard.

| Who | Line |
| --- | --- |
| Publican | **The Commissioner.** That man forgets nothing. He fined me once over a single missing receipt. |
| Publican | **The roads.** Every road out’s shut to the likes of us. And they’re after this shelf now. † |
| Publican | **Biddy Tansey.** She was our post. The whole valley thinks Ireland has her, and I’ve let them. It’s the one place nobody’ll go looking. |
| Mayor | **The clerk.** Quiet lad. Never once late. I should have gone out looking for him. |
| Mayor | **C. Tully.** Before my time. Nobody had the heart to close the page. (Jim says he’s met him: “He hit me with a door.” Or, if he got his letter: “He’s had some post. It did him good.”) |
| Mayor | **Twenty-one stone of empty.** I’d ask Odo, at the freight gate. Weighing things is his whole life. (After scene 22.) |
| Fitter | **The cough, again.** So I wasn’t imagining it. I’d half hoped I was. (After scene 42.) |
| Egg Seller | **Bishop.** He was a good dog. He’d carry an egg in his mouth the length of that field and never crack it. (After scene 42.) |

## Said while walking, in the village

**Walking.** Said over their heads as they go. The first one carries a clue that used to be a mandatory conversation.

| Who | Line |
| --- | --- |
| Melvin | If he’d locked you up, Jim, I think he’d know how to spell you. |
| Jim | That’s what’s bothering me. And he never blinked at Ireland. He wanted to know which county. |
| | *After scene 28, on the north road.* |
| Farty | My uncle went to Ireland once. |
| Jim | Did they stamp him? |
| Farty | No, he was in the shed. He owed my aunt money. |
