# Cappadocia

His cave hotels as a ball town: a town of heights, with a valley on two sides. Overlay: `game/js/rip/bounce/anatolia.js` and `anatolia/` (`rules.js` names, rooms, dares; `pieces.js` our things; `lose.js` ways to lose a ball; `people.js` seven locals).

## Rooms
Arrival (machine, start, the moored balloon, tea stall, sheepdog), bowl terrace, breakfast, upper terrace, garden (pigeon houses, the potter's jars), lamp room.

## Toys
| Room | What | What it does |
|---|---|---|
| Arrival | open basket of the moored balloon, hanging carpet, glass lamps, tea glasses, samovar, copper pans, chimney, clay jars | the basket and the carpet are the big soft catchers |
| Bowl | top bowl, walnut, copper pans, fairy chimney, fountain, copper tray, cat, pigeon holes | |
| Breakfast | bell, chimney, cushions, oven in the floor | |
| Upper | carpet, lamps, loom, yellow door | |
| Garden | three open jars (gong, bell, glass), slatted roof, chimney, holes in a pigeon house, carpet | each jar rings differently |
| Lamp room | hanging lamps, cushions, tray, the air shaft | stone all round, one way in |

## Ways to lose a ball
- **The valley** (the main one): a solid slab nobody sees, 7 m down under the whole town, above his drawn valley floor. Past the low walls a ball falls a long way and is gone. It can be caught before it goes over
- The basket over the garden (it goes up at sunrise), a pigeon, the sheepdog, the bread oven, the drain, the air shaft, the loom, the yellow door

## Measured (25 December)
- `losses.mjs anatolia 200`, nobody catching: 5 to 19% from every spot; caught 85% of the reachable ones, 2 to 9%. The valley is most of it
- `dares.mjs anatolia 400`: 15 of 15 found. "Copper tray into the top bowl" is very hard (under 1 in 1000)
- `level.mjs`: FALL 0, HOLE 0, FIGHT 0, PINCH 0. FLOOR 21 and GHOST 1 are mostly his sofas, walls and doors, as before the work
- `solid.test.mjs`: 0.06% not solid (29% with the valley floor counted). It still says FAILED, for invisible walls, 8.1%: the valley slab is one of them, by design, and some are his walls
- In the browser: the valley, the basket over the garden, the oven, the drain, the dog, the door and the air shaft each took a ball; the fat jar and the moored basket held one. No console errors

## Weak
- The hanging balloon does not leave when it takes a ball. Only the words say so
- A ball can be caught in the loom, but nobody can call the loom: a ball that hits it does not come back to the hand
- Balls that leave past the rock on the west and south are lost "into the valley" too
- Scouts, matches and walking between rooms were not tried. Nobody has played it by hand

## Lessons for the next map
1. A drop is lost most simply with an unseen slab far below and a `ride` on it. Set `low` to the lowest floor, or `level.mjs` calls every walker there a FALL
2. To open something of his that is closed (a basket), wrap his drawing function and swallow `out.box` and `out.hardBox` for that part, then add a `vessel`
3. `luck.js` does read `said` for these towns: a lost ball came back from "a man with a mule"
4. A throw set by script keeps `lastS` from the throw before: set `game.me.lastS = null` first
5. A browser tab in the background shows stale pictures. Draw several camera views into one canvas over the page and take one screenshot
