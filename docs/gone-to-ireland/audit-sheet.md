# Audit sheet

*Part of [Gone to Ireland](README.md). A proposal: not approved, and not in the game.*

For whoever checks continuity and progression. It says what has to stay true, so it can be tested without re-reading the scripts.

## What’s been checked already

These ran against the scene table on paper, not against a build. They need running again on the real thing.

- The main road finishes with no optional scenes, walking or side finds.
- 20,000 random playthroughs, each doing a random half of the optional scenes in a random order, all reached the end.
- Every flag a scene needs is set by some other scene.
- Every line fits its box, every choice fits its button, and every line marked † matches the game’s own text.
- No clue on the main road can be paid off before it’s been planted. The one exception is scene 23, which can be skipped and has its own fallback lines.

## Clues and where they pay off

| Planted | What it is | Paid off | Can the player miss the plant? |
| --- | --- | --- | --- |
| 5, 8, 9 | The Irish are the valley’s fairies | 42, 45, 47 | No. The saucers in 8, yes |
| 7 | “What do you make of it?” | 57 | Yes. The line in 57 still works without it |
| 10 | The unlit lamp, the plate over the plate | 43, 45 | Yes. 45 shows both again |
| 12 | Under the floor | 57, “through floor of public house” | Yes |
| 14 | “How are you spelling that?” | 57, no names in the book | No |
| 14 | Trudi looks at the barrel | 36, 48 | No |
| 16 | The stamp goes top right | 32, 33, 41, 54, 58 | No |
| 19 | The forties | 53, and never answered | Yes |
| 20 | It coughed | 36 | Yes |
| 23 | 14, 19, 8 | 34, 35, 55, 56 | Yes, with fallbacks |
| 25 | Fintan’s coat | 54 | Yes. 54 explains who he is |
| 27 | The clerk’s sandwich | 43, 54 | No |
| 28 | The stamp came first | 55, 57 | No |
| 34 | An empty’s twelve stone, and the list | 41, 42, 55, 57 | No |
| 37 | The spoon on the nail | 45, 48 | Yes. 48 shows it |
| 37 | “Humming” | 58 | Yes. 58 works without it |
| 41 | 23, 21, 19 | 42, 45 | No |
| 45 | “If I’m late” | 54, Colm’s card | No |
| 48 | Odo writes their names | 57, the book has none | No |
| 54 | The two caps | 58 | No |

## Who knows what, and when

- **Until 42** Jim suspects the Commission. He doesn’t know how people are moved, and shouldn’t say so.
- **42 to 53** he knows how it’s done. He doesn’t know how many, that he was booked in himself, or that he’s next.
- **54** he knows for certain about Dermot, the clerk, Bishop, Biddy, Colm, Fintan and Eamon.
- **56 and 57** he knows about Thursday, and that the paperwork comes first.
- **Never in this chapter:** who runs it, what’s in the forties, who told Blackmalt about the fire, how to get home.

## The numbers in the book

All in stone. The barrel is always twelve. Eleven people went in: Odo has underlined eleven, and there are eleven lids and eleven dips in the bench. Trudi isn’t one of them, and neither is Jim.

| Who | On their own | In a barrel | Mentioned in |
| --- | --- | --- | --- |
| Colm | 11 | 23 | 20, 37, 41, 42, 45 |
| Biddy | 9 | 21 | 16, 22, 41 |
| Bishop (dog) | 7 | 19 | 25, 41 |
| Trudi | 10 | 22 | 35, 36 |
| Fintan Daly | 11 | 23 | 37, 58 |
| Small Eamon | 17 | 29 | 37, 58 |
| Jim | 14 | 26 | 23, 30, 35, 55, 56, 57 |
| Farty | 19 | 31 | 23, 35, 55, 56, 57 |
| Melvin | 8 | 20 | 23, 35, 55, 56, 57 |
| The forties | ? | 40, every week | 19, 53 |

## Clashes to look for

- **Trade Town** has an Irishman hiding in the hay called Eoin, from Ballyvaughan. He isn’t Small Eamon. If players mix them up, one of them needs renaming.
- **The Temporary House** files do have names in them. The freight book doesn’t. That’s on purpose, and it’s why Coddington has never heard of Jim.
- **The Underworks below the Twin Gate** mustn’t say the lads are still there. They’ve been moved on.
- **Coddington** later shows up at the inspection and at supper. Neither scene should have him surprised by Jim’s name, since he’s had it since scene 14.
- **`t5_dray`** is set by Odo now, not the Traveler. Anything that checks it should still work.
- **Colm** is in the Temporary House’s kitchen. Nobody should say he’s in the Halls.
