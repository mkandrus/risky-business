# Mexico City

His café quarter as a ball town. Overlay: `game/js/rip/bounce/mexico.js` and `mexico/` (`rules.js` names, rooms, dares; `pieces.js` our things; `lose.js` ways to lose a ball; `people.js` seven locals).

## Rooms
South street (machine, start, bus, sweet potato cart, hopscotch), the park, the café terrace, the courtyard behind the arch, and north (both small streets and the lane).

## Toys
| Room | What | What it does |
|---|---|---|
| South | bus, camote chimney and drawer, bus door, toy stall roof, little flowerpot, sky square | tin, landings, small targets |
| Park | top bowl, water ring, drains, benches, lamps, jacarandas, ice cream tower and bell | the water carries a ball round; the tower is a big curved marble wall |
| Café | two awnings and a parasol (cloth), bakery bell, waiter's tub, open middle door, tables | soft things next to things that eat |
| Courtyard | axolotl basin, clay frog, big jar, iron stair, washing, floor drain | the axolotl keeps a ball 6 times in 10, else pushes it back at you |
| North | painted wall, wash tub, garden wall, gap under the shutter, canopy | |

## Ways to lose a ball
Drain in the water, bus door, bus roof, camote drawer, camote chimney, open café door, waiter's tub, axolotl, courtyard drain, garden wall, shutter gap.

## Measured (25 December)
- `losses.mjs mexico 300`, nobody catching: south 9 to 12%, park 4 to 7%, café 4 to 5%, courtyard 12 to 13%, north 1 to 8%. Caught 85% of the reachable ones: 0 to 5%
- `dares.mjs mexico 400`: 14 of 14 found. Wash tub off the painted wall is very hard (under 1 in 1000); painted wall, frog and axolotl are found from only one standing place of 12
- `level.mjs`: FALL 0, HOLE 0, FIGHT 0, PINCH 0. FLOOR 16 and GHOST 1 (the café) are mostly his tables, streets and doors
- `solid.test.mjs`: 0.00% not solid. It still says FAILED for invisible walls, 1.11% (1.27% before this work)

## Weak
- `said` (how a lost ball comes back) is written but `luck.js` only knows its own towns, so nothing comes back here yet
- The bus does not drive off when it takes a ball
- Scouts, matches and walking between rooms were not tried. Nobody has played it by hand

## Lessons for the next map
1. Cylinders are `cyl` and balls are `ball`. A `sphere` is silently nothing, and `toys.mjs` cannot aim at `ball`: use `cyl` for a small target
2. His `people.js` looks work as `wear:` directly. No new faces to make
3. `k.sim` is one object from throw to throw: a flag a ride sets on it stays. Stamp it with the time
4. A ride condition is called every step, so it can also push a ball (the water current). Do sounds and speech only when `game.kids.some(k => k.sim === s)`
5. A dare cannot be "land on top of" something nobody can catch from: the solver finds nothing. Aim dares at the side
