# The mall in Orem

His winter mall as a ball town. Overlay: `game/js/rip/bounce/orem.js` and `orem/` (`rules.js` names, rooms, dares; `pieces.js` our things; `lose.js` ways to lose a ball; `people.js` seven locals).

## Rooms and toys
| Room | What | Toys |
|---|---|---|
| South | the hall by the doors: machine, start | sleigh bells over the doors, the open door to the snow, mitten bucket, plan of the mall, lamp posts, the giant gumball over the machine |
| Court | the top bowl | brass ribbon (rings), armchairs, gumball stands, bison ride, cocoa cart (awning, pot), shop doors, cleaner's bag |
| West | hall and stream | skylights (bank shot off the roof), the stream, red rock wall, store porch, high bridge |
| North | arcade and playground | claw machine, fish bowl, tree house roof and door, hollow log, stone ball, dinosaur bones, the dig |
| Food | food court | photo booth curtain, tray holes, coin basin, lamps over the tables, hanging signs, great pretzel, cinnamon tub |

The machine stands on a striped rug in the south hall, on your right as you start, under a big gumball.

## Ways to lose a ball
Open door to the car park, cleaner's bag, four open shop doors, stream, fish bowl, cocoa pot, claw machine, the dig, the tree house door, booth curtain, tray holes, coin basin. Each has its own words for going and coming back (`lose.js`).

## Measured (25 December)
- `losses.mjs orem 250`, nobody catching: south 14 to 18%, court 4 to 10%, west 7 to 17%, north 4 to 7%, food 6 to 10%. Catching: 0 to 4%
- `dares.mjs orem 400`: 14 of 14 found. "Ribbon then an armchair" is very hard (2 hits in all), the skylight is found from one standing place of 13
- `level.mjs orem 16 40`: FALL 0, HOLE 0, FIGHT 0, GHOST 0, PINCH 0, FLOOR 15 (12 before this work; the new ones are standing on the claw machine and the like)
- `solid.test.mjs orem`: 0.00% not solid. FAILED for invisible walls, 17.69%, exactly the same without the overlay: it is his big `house` boxes over the shops and up by the ceiling
- Browser: every room looked at, throws into the car park door, curtain, fish bowl and stream all lost the ball, no console errors on a clean load

## Weak
- Invisible walls (above) is far over the limit and is the weakest thing: balls stop short of the drawn roof in places
- The arcade and playground end loses least
- `losses.mjs` prints `never (NaN, ...)` for some throws aimed at a round `ball` collider (his stone ball): the tool reads its missing height
- Scouts, matches, walking between rooms and playing by hand were not tried

## Lessons for the next map
1. A walk-in shop can be narrower than its front: check its `hardBox` list before putting something inside, or it ends up in the wall
2. Scripted throws need a ball again after each loss (`demoBall`), or the page fills with errors that look like the town's
3. `dares.mjs` only throws from `spots`, `homes` and two fixed places: a target seen from one room needs a spot in it
4. Thin boxes just in front of a drawn door or curtain make reliable loss places, with a narrow tune by width
5. Glass for a skylight is easiest as a thin box just under the ceiling, under the drawn well
