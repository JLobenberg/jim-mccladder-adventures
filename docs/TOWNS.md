# Towns

Two takes on a hub, kept side by side so either can be drawn from.

| | Trade Town | Kilderkin (Claude Town 1) |
|---|---|---|
| Where | Development → Quest & Systems → Trade Town | Development → Town Design → Claude Town 1 |
| Shape | 112 × 88 tiles, flat, seven districts around a square | 66 × 67 tiles, three terraces on one hill |
| Feels like | A busy market town to get lost in | A small harbour village you learn by heart |
| Getting about | Broad cart roads, one bridge in | One line from jetty to tower, loops off both sides, an Undercroft below |
| Doors | 24 buildings, all open | 7 buildings, 4 doors that only answer a knock |
| Changes | None yet | Day and evening, four repairs, a fair |

A lived-in version of Trade Town, with people, hours and quests, is in [NPC_NETWORK.md](NPC_NETWORK.md).

## Kilderkin

`?campaign=claude-town-1&newgame=1`. It has its own save. Nothing in the story campaigns knows about it.

- `src/data/world/kilderkin.js` holds the ground plan, buildings, people and words. `dressTown(world, flags)` rebuilds every room from the story flags each time Jim arrives, so a new time of day or a finished repair is a short fade into a different village.
- `src/render/kilderkin.js` paints terraces, stairs, water, the mill wheel and evening light.
- `src/sim/village.js` runs the two jobs that need more than a flag: spending a stave and carrying the taper.
- `assets/kilderkin/` is **placeholder art** written by `tools/make-kilderkin-art.py` from the approved palette and Trade Town modules. Redraw any file at the same size. Villagers are recolours of the approved three.

Flags: `k_eve` evening, `k_bridge` `k_mill` `k_light` `k_bell` the four jobs, `k_fair` all four done and the bell rung, `k_arch` the quay door unbolted.

**Joining it to the world.** `ROADS` lists the Hill, Bog and Quarry roads with their positions. Give one a `to: { room, x, y }` and its barrier becomes an exit. The ferryman is the obvious fourth.

**Parts worth lifting on their own**

- Terraces: `W` wall and `S` stair cells in a ground plan are painted and made solid automatically.
- The benches: any device with `to` the same room and a changed flag passes the time.
- Evening trade: shopkeepers shut up shop and sell from their pub tables instead.
- The terrace fronts, which share side walls and can be lined up in any order.
- The taper: a timed carry that only asks how well you know the place.

`node --test test/kilderkin.test.js` walks every room in six states of the village and checks that each door, person and counter can be reached, that the taper can be carried in time with or without the bridge, and that the whole slate can be finished.
