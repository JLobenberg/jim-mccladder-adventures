# Scripts, Part One: The Stool

*Part of [Gone to Ireland](README.md). A proposal: not approved, and not in the game.*

Barstool Meadow and Bridge Road.

**How to read these.** † means the line is in the game now, word for word. *Italics* are what the player sees or reads. ▸ is something the player can choose.

- **Story** stops the player and has to be heard.
- **Walking** is said over their heads as they go. Nobody stops.
- **Find** and **Puzzle** are things the player looks at and works out for themselves.
- **Ask** and **Extra** are optional.
- **Unchanged** plays as it does today.

## 1. Out of the arch

**Story.** Barstool Meadow, on arrival. Scene `arch_arrival`, unchanged.

| Who | Line |
| --- | --- |
| Jim | Ah. So that’s that, then. † |
| Jim | Grass. Birds. A barstool. Now if I can find the rest of the pub, I can ask where I am. † |

## 2. The arch, looked at again

**Extra.** Press E on the arch. Sets `gi_arch`.

| Who | Line |
| --- | --- |
| | *Behind him there’s no bridge and no passage. There’s a stone arch, with a field on the other side of it.* |
| Jim | That’s a field. |
| | *He walks through it. It’s still a field.* |
| | *The sill’s worn hollow in the middle, on both sides.* |
| Jim | Nobody wears a step down going nowhere. |
| | *Once Jim knows the rhyme (scene 12) he can do what it says. Beer Blast the sill, and the beer runs down a groove and under the stone. Something clicks. (Sets `gi_niche`.)* |
| | *A little cupboard in the arch, full of things people have left for the Irish. Buttons. One good sock. A note: “Please send rain. Not Tuesday.” And a coin.* |
| Jim | That’s one of OURS. |

## 3. The stool

**Extra.** The stool beside the arch. Sets `gi_stool` to 1 (stood up) or 2 (sat). If Jim freed the hen in the Temporary House, play version B and set `gi_hen_seat`.

| Who | Line |
| --- | --- |
| | *One barstool. No bar. It’s been knocked over. There’s a brass disc under the short leg to keep it level.* |
| **Choose** | *What does Jim do with it?* |
| ▸ | **Sit down.** *He sits. It’s exactly the right height. That never happens.* Jim: Well, wherever this is, they were expecting somebody. |
| ▸ | **Stand it up and leave it.** Jim: There. Somebody’ll want that. |
| | *Version B. The hen from Room 4 is on the stool. She got out ahead of him.* |
| Jim | You might’ve held the door. |
| | *She doesn’t move.* |

## 4. The chicken

**Unchanged.** Plays as it does now: `chicken`, the fight, then `gravy`.

## 5. The gentleman in the hedge

**Story.** Kept whole. By itself at the rustling bush, after the chicken. Replaces the first half of `meeting`. Sets `gi_hedge`.

| Who | Line |
| --- | --- |
| Melvin | No. That’s a leaf. † |
| Jim | Sweet merciful Jaysus! You’re dead! † |
| Melvin | Yes. I was rather upset about it at the time. † |
| Jim | Jim McCladder. And yourself? † |
| Melvin | Melvin the Zombie. I’ve forgotten my surname. And lost my underwear. † |
| Jim | Melvin will do. Where are we? † |
| Melvin | Schnitzelfritz Valley. † |
| Jim | And where in Ireland’s that? † |
| | *Melvin gets up very slowly, and backs into the hedge.* |
| Melvin | Where did you say? |
| Jim | Ireland. |
| Melvin | Oh, good heavens. You’re one of the Thirsty People. |
| Jim | The what? |
| Melvin | One doesn’t say the name. You turn the milk. You carry people off. You can’t give a straight answer. |
| Jim | Well, that last one’s fair. |
| | *Melvin throws a pinch of salt at him.* |
| Jim | There’s no such thing as zombies! |
| Melvin | There’s no such thing as Ireland! |
| | *They look at each other for some time.* |
| Melvin | I’d always hoped that if I ever met one, I’d be wearing underwear. |

## 6. Hold out a hand

**Story.** Half its old length. Control comes back with Melvin still in the hedge. Prompt: “Hold out a hand”. Sets `co_leaf`, `co_affliction`, `co_seal`, as now.

| Who | Line |
| --- | --- |
| | *Melvin counts the fingers. He seems relieved by the number.* |
| Melvin | You’re warm. The books all say damp. |
| Jim | That’ll be Galway you’re thinking of. |
| Jim | I walked out through that stone gate down there. † |
| Melvin | Through it? Those old gates only work in nursery rhymes. Did you bump your head? † |
| Jim | Only on the way out. † |
| Melvin | Hold still. That lead seal under your tankard handle. The Returning Hare! † |
| Melvin | We checked the brewer’s mark against the freight book. How on earth do I know that? † |
| Jim | I kept it off a sample a stranger gave me in Ireland. Who’d know the brew? † |
| Melvin | The publican at the Dry Tap. North across the bridge. I’ll take you. I was going that way. † |
| Jim | You’re not worried I’ll turn the milk? |
| Melvin | I’m dead, Jim. I take it black. |

## 7. What sort of a cell?

**Walking.** Said over their heads as they go north through the meadow. Nobody stops. Four short exchanges, a little apart. If the player runs on, the rest wait for the next quiet stretch of road.

| Who | Line |
| --- | --- |
| Jim | I was in a cell till this morning. |
| Melvin | We haven’t got a cell. We’ve a shed, for the goat. |
| | *A bit further on.* |
| Jim | There was a night porter. And a house with its walls on castors. |
| Melvin | That does sound like a bump on the head. |
| | *A bit further on.* |
| Jim | There were other people’s beds in it. |
| Melvin | But there’s nobody missing. Well. There’s the post. And Peg Halloran’s boy. But Ireland took them. |
| Jim | US? We can’t organise a BUS! |
| | *Near the crossroads.* |
| Jim | You’ve a sensible face on you, Melvin. What do you make of it? |
| Melvin | Nobody’s asked me what I make of anything in a good while. May I have until Tuesday? |

## 8. Three saucers

**Find.** Three saucers of stout along the meadow road, each one nearer to Peg’s lane. Any of them can be looked at. The third is still in her hand.

| Who | Line |
| --- | --- |
| | *The first is on a garden wall, with a stone on it against the wind.* |
| Jim | Somebody’s forgotten their pint. |
| | *The second is on a gatepost. It has a doily.* |
| Melvin | Don’t touch it, Jim. It’s not for us. |
| Jim | Who’s it for? |
| Melvin | Well. It’s for you. |

## 9. The one kindness

**Story.** Less than half its old length. By itself at the end of Peg’s lane, after `co_seal`. Sets `gi_peg`.

| Who | Line |
| --- | --- |
| | *An old woman is putting down the third saucer. She takes two steps back and looks at the sky.* |
| Peg | I’m not looking at you. I’m told you don’t like it. |
| Jim | Missus, is that for me? |
| Peg | You leave it out, and they leave you alone. |
| Jim | That has never once worked. |
| Peg | Would you do me the one kindness, sir? If you see my Colm over there, tell him the door’s not locked. |
| | *She goes in. The curtain moves.* |
| Melvin | Two summers now. He went out to work, and Ireland took him. |
| Jim | Melvin. I’m FROM Ireland. I’d have heard. |

## 10. Peg’s kitchen

**Extra.** The Meadow Cottage, any time after scene 9. Peg keeps the two lines she has now. Three things to look at, and two to ask her.

| Who | Line |
| --- | --- |
| | *The table. Two places laid. One has a plate over the plate, to keep it warm.* |
| | *The window. A lamp on the sill, clean and full of oil. It isn’t lit.* |
| Jim | “A lamp left burning means we’re expecting you.” I saw that cut in a wall. (Only if Jim read the stone by the Long Table.) |
| | *The mantel. A letter, unopened, under a horseshoe. The stamp’s in the top right corner.* |
| Peg | Leave that be. It came in the night, with nobody carrying it. It’s his writing. |
| Peg | I know what a letter from Ireland means, sir. It means they’re dead. |
| Peg | So I haven’t opened it. |
| **Choose** | *Ask Peg* |
| ▸ | **About the stool.** Peg: My gran left that out for one of you. And her gran. Nobody ever came. Jim: I’d have come sooner if I’d known there was a seat. |
| ▸ | **Did a hen come through here?** Peg: She did. She was shorter than I’d expected. Lovely manners. Jim: You thought she was one of us. Peg: I didn’t like to ask. (Only if Jim freed the hen.) |
| ▸ | **Mind yourself, missus.** Peg: Safe home, sir. |

## 11. Bridge Road

**Unchanged.** `walk`, the keg memory, the hens, `assist`, the tea hedge and the cart rope all play as they do now.

## 12. Chalk on the road

**Walking.** Children’s hopscotch squares on the last stretch north. The words come up as Jim walks across them. Sets `gi_rhyme`.

| Who | Line |
| --- | --- |
| | *ONE FOR THE TABLE. TWO FOR THE DOOR. THREE FOR THE IRISHMAN UNDER THE FLOOR.* |
| | *POUR HIM A SMALL ONE AND BID HIM GOOD DAY, AND NEVER, NO NEVER, INVITE HIM TO STAY.* |
| Melvin | It’s only a skipping rhyme. |
| Jim | Under the floor. Melvin, that’s how I LEFT. The floor opened. |
| Melvin | I’d always assumed it was needed to rhyme. |

## 13. An empty rings

**Extra.** Three casks by the overturned cart. Knock (E) or smack them. Sets `gi_ring`.

| Who | Line |
| --- | --- |
| | *CLANG.* |
| Melvin | Empty. An empty rings. |
| | *THUD.* |
| Melvin | Full. |
| | *SLOSH.* |
| Jim | Half full. |
| Melvin | Half empty. |
| Jim | You would. |
