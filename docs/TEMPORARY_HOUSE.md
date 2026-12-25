# Claude Dungeon 3 (WL): The Temporary House

Development → Dungeons → **Claude Dungeon 3 (WL)**. Its own save (Continue and New Game work), its own campaign id (`claude-dungeon-3`). It changes no other campaign, dungeon or story file.

**Everything under "New lore" is provisional.** Nothing outside this dungeon reads it, so any of it can be dropped, renamed or kept. WL is taken to mean Wild Labyrinth: the dungeon is built so it could stand where the labyrinth stands, starting when Jim wakes after the stranger's pint and ending on the lane to Barstool Meadow.

## The story

Jim wakes in Room 9 of a guest house that is all corridors. The walls are on castors.

It used to be the Halfway House: two doors, one table, and eighty paces of straight road between Ireland and the valley. The Temporary Commission for the Safe and Orderly Suspension of Certain Roads took it over "for six weeks". They closed the road to people, kept it open for barrels underneath, and put anybody who noticed in a room upstairs. The mason they hired was paid by the yard. He hung the walls across the road on castors and told nobody except the wall.

| Question | Answer, and where Jim finds it |
| --- | --- |
| Who built it | The Halfway House. The stone in the Long Table room, the guest book in the hidden hearth |
| Who changed it, and why | The Commission, to hold witnesses. Mason D. Fitch's drawing |
| Why Jim is here | He saw a barrel, two men and the back door. His arrival form, and his file |
| Who came before | Biddy Tansey (6), Dermot Pell (7), a hen (4), the man who dug (5 to 8), Cuthbert Tully (1) |
| Who works here now | Guests who signed. The badges on the kitchen floor |
| What the boss wants | To be relieved, so he can go home. He was, nineteen years ago. They had locked up the postwoman, so nobody brought him the letter |
| Who's next | The publican, the snug, and the man at the bus stop. The New Wing |

## New lore, for approval

1. The Temporary Commission, and its hooded cloaks as a uniform. No. 7 bought Jim's pint, so the stranger is a job and not one man.
2. The Halfway House, and that people once went to Ireland and back as a matter of course.
3. The barrels run on the same road, every Thursday, weighing 40 when an empty one weighs 12. What is in them is never said.
4. Biddy Tansey posted herself out as nine stone of stationery, to the shelf behind the bar at the Dry Tap. She has not been seen since.
5. A clerk passed the parcel and left a small blot. This is meant to be Melvin. He is not named, and nothing breaks if it isn't him.
6. Lead hares come with "presentation pints" and are meant to be collected afterwards. Jim still has his.
7. Two hands in Jim's file disagree: remove him, or let him run and see what he walks into.
8. Jim's friends in Ireland are on the list, and cloak No. 3 is already out for the publican.
9. Tully, Una, Dermot, Biddy and D. Fitch as people.

**It leans on** the opening (the back door, two men and a barrel, the snug, the pint, the horse nobody believes), the hare seal, the Dry Tap, and the idea that most of the valley thinks Ireland is a story.

**It leaves open** who runs the Commission, what is in the barrels, where Biddy went, and how Jim gets home. The arch under the house is bolted from the other side.

## How it plays

`src/data/world/temporaryHouse.js` holds the rooms, words, evidence and journal. `src/sim/house.js` runs the pieces, `src/sim/porter.js` the boss, `src/render/house.js` the drawing. It also uses the inn toolkit from Claude Dungeon 2 (doors, barred rooms, false walls, retry points).

- **Walls on castors** (`room.house.walls`). Shove one and it rolls to the other end of its rail. `only` is the side it can first be shoved from, `brake` a flag that holds it. Ropes on the floor show the rail. A smack, a shot or Interact all work.
- **Notices.** The Commission's are framed. The notes scratched under them come with a little envelope. Stamp top right is Biddy, and true. Stamp on the left is the staff pretending.
- **Kitchen.** Send supper to every room with somebody in it. The register lies, the rooms don't, and Jim counts himself.
- **Goods.** A gate that reads labels and never looks up. Be a twenty-stone barrel.
- **Waiting Room.** Four rolling walls, six shoves. Each wall shuts one gap and opens the one beside it. A hand bell puts them back.
- **Interview.** Three drums make a statement. True ones open the drawer it was filed in. Seeing nothing gets you an apron and a fight.
- **Mr Tully.** He carries his own front door as a shield. Get behind it, let him charge a wall, or roll a wall into him. Smack the keys back. Between rounds he asks for his post, and Jim may have it. Each defeat makes the next try slower and shorter.
- **The way out.** The front door opens only when the road through the house is clear. Three walls stand across it, and the last one is the wall outside Room 9.

Nothing needs a guess. The journal names the next job, adds a plainer hint after a few misses, and gives the Waiting Room answer outright after ten shoves or three rings of the bell.

## The route (spoilers)

1. Room 9: shove the west wall. Reception, up through the Guest Corridor, east to the Long Table. In the corridor, the wall between Rooms 5 and 7 rolls (Room 6: round book, and Tully's letter).
2. Kitchen, northwest: win the fight, flag 4, 7 and 9, send supper up. Take the stamp and the dumbwaiter.
3. Goods Road: take the BARREL label, hang 1 and 5, stand on the plate. Win the fight at the arch, take the stamp, go up the goods stair.
4. Records: shove the west wall for the shortcut to the Cloakroom. Waiting Room: north, south, south, north, north, east. Interview: A BARREL, TWO MEN, THE BACK DOOR. The stamp is in drawer 9.
5. Sign Form 3, shove the north wall, meet Mr Tully.
6. West through the New Wing to the Front Hall. Shove the wall south of it, then the one outside Room 9. Walk out.

Optional: the hearth behind the Old Road's east wall, the mason's cupboard south of the Barrel Rows, the Complaints fight, drawers 1, 6, 7 and F, the note in Room 9, and letting the hen, Dermot and Tully out.

## Art and sound

`assets/temporary-house/` holds the Night Porter, generated by `tools/make-porter-art.py` from the Malt Trials shield sheet. He is a placeholder for the art side. Fixtures, envelopes and rolling walls are drawn in code. Furniture, trees and people are existing art, and all sound is existing sound.

## Tests

`test/temporaryHouse.test.js` plays the dungeon twice, on foot: once doing only what it asks, once doing everything and saving on the way. It also searches every position of the Waiting Room walls, and puts bots of different skill in front of Mr Tully.
