# Perugia: growing a small good spot into three rooms

22 December 2026, one builder, about 25 minutes. Still in flat colour blocks, on purpose: the owner plays it before anything is dressed. Hidden: open `/?wip`.

## What is there
Ground to walk on went from 242 to 661 m2. The alley's own shapes are the same to the millimetre, only its greys became warm.

| Room | Floor | Things to hit | Ways to lose a ball |
|---|---|---|---|
| Landing (unchanged) | 0 | arch, shutters, basin, flying arch, awning, lantern, bell | drain, cat |
| Square, 12 x 14 m, through the arch and right | +1.2 | loggia and its columns, fountain and its top bowl, parasol, clock, griffin, cafe awning | the escalator (Perugia really has them) |
| Lane and high balcony | +1.2 | little arch, bridge house, shutters, shrine, washing | over the balcony |
| Long stair | 0 to -4 | washing, shutters, letter box, door canopy, stair balcony | the cellar hatch at the foot |
| Terrace, 12 x 10 m | -4 | well, tower bell, low roof, olive tree, valley arch, scooter, steep stair | over the wall into the valley, or under the little gate |

The loop: landing, arch, Corso, lane, high balcony, steep stair, terrace, long stair, landing. About 26 seconds at a run. A passage off the lane leads to a balcony over the long stair.

**Colours mean something:** green shutters, teal awnings, blue things a ball can land in, yellow things that ring or shine, pink cloth and balconies, lilac thin arches, orange lamps, brick red places a ball gets lost.

## Build it
`LM=2048 SPP=128 ./build.sh perugia full kloofendal_48d_partly_cloudy_puresky .595 35` takes 24 seconds. With `LM=1024 SPP=8` it takes 7: good enough for everything but the last picture.

## Time log (minutes, roughly)
| Step | Took | Notes |
|---|---|---|
| Reading the brief, handoff, scripts and game rules | 6 | The rules for tossing a ball back and losing it are only in `game.js`. Written down below |
| Plan on paper, then all the blocks in one go | 5 | Every wall, toy and loss got numbers before any code |
| First build, survey, solver | 1 | All dares worked first time |
| Losses, cellar hatch, wider escalator | 2 | Found by `losses.mjs`, invisible in pictures |
| Checks across levels, and the way-finding for kids | 6 | Two versions thrown away, see below |
| Pictures, tests, notes | 5 | |

Waiting was almost nothing: blocks bake in seconds. **Do all the layout work in blocks.**

## What should have been written down
- **`play` is a box and `safe` is where a returned ball starts from,** 2.4 m above the higher of you and the ball. With walls between rooms, one box for the whole town drops balls inside houses. In `places.js` both can be a `get` that looks up the room the player is in: see `ROOMS`
- **`safe` needs open sky.** Under a low roof the ball hits the ceiling. That is why the way round the bend has only a short roof
- **`deepY` below the lowest floor** means a ball lying anywhere comes back by itself after 2 seconds
- **Kids walk in straight lines** and only at the landing's height do they know where to go. See "Needs a change in the game"
- **A box whose sizes are the wrong way round is drawn but not solid.** `block()` in `perugia.py` now sorts them
- **`spots` are for kids in matches,** so only places they can walk to belong there. Places in other rooms go in `posts` as [x, z, floor]: `shots.test.mjs` and `losses.mjs` stand there too
- **`FLOOR` in `shots.js`** knows only `ground`, `road`, `steps`, `quay` and `roofs`. Name every floor `ground`, or a bounce on it doesn't count as the ground
- **The solver aims at most 5.5 m above your feet,** so a bell seen from two levels has to hang between them
- **A view needs the land to rise.** Flat fields 7 m below were hidden by a 95 cm wall. Fields that climb 1 m every 11 m show over it

## Tools made (in `assets-src/`)
- `losses.mjs <town> [throws]`: throws balls from every spot and says where they end up, and how many are lost to what. Takes seconds
- `walk-page.js` (served by `survey.mjs serve` as `/walk.js`), for the running game: `walkTo` walks a route with the real keys and watches the camera, `recall` calls a ball back from every room to every other, `scoutAt` and `matchAt` check the kids on each level
- `playMatch(turns, badAt, calls)` in `autoplay.js` takes your own calls. It only knew the mural
- In `perugia.py`, ready to move to `toys.py`: `cup` (a tub, well or bowl), `ring` (an arch of wedges), `archwall` (a wall with a round hole), `rail`, `pane` and `pair` (windows, doors, shutters on any wall)

## Recipe
- **One wall in front of an entrance, the room to the side of it.** The Corso front stays 3.4 m behind the arch, so the old shot through it works, and the square is a surprise
- Rooms 10 to 14 m across, walls 5 m or higher, joined by something 2.5 to 4 m wide
- Six toys per room, one of each: a tub, a high ringing one, a small one, a soft one, a sloping one, a round one
- Losses when nobody catches: landing 6 to 18%, square 5 to 7%, terrace 10 to 21%, on the long stair about 30%. When the player usually catches: 1 to 9%
- Mouths that eat balls must be 2.4 m wide or more. The escalator at 2.2 m took 1 to 4% of throws, at 3.6 m 5 to 7%
- Solver, from all over each room: every toy can be hit from 89% of places or more. Tightest greens: clock face 25%, high balcony 35%, cafe awning 45%, low roof and valley arch 50%. **Probably too easy**, but nobody has played it

## Needs a change in the game (not made here)
Kids can't find their way between rooms, and scouts look for places at the player's height. `places.js` now has `path(from, to)` and `playAt(point)` for Perugia, ready to use. Six lines in `match.js` and `scouts.js` use them; tried and working on 22 December, then taken out again because those files belong to someone else:
- `scoutSpot`: use `this.cf.playAt?.(from) || this.cf.play`, take `y0` from the kid's own place (`from`), and look for ground from `y0 + 1.2`
- `ai`, before `if (to)`: `if (to && this.cf.path) to = this.cf.path(a.pos, { x: to.x, y: to.y ?? 0, z: to.z })`, give the fetched ball's `to` its `y`, and let `k.late` run to 25 seconds when there is a path

With them, Juno and Teo walked from the landing to an X on the terrace in 17 seconds and both made the shot. Without them they get stuck on a wall, throw from there and miss.

## Next time
1. Draw the loop and the heights first, then the toys
2. Run `losses.mjs` as soon as there are walls
3. Give every room its way-finding data (`ROOMS`, `DOORS`) from the start. Better still, let the town script write it

## Still unfinished
- No textures, final light or props, on purpose. The light is still lifted
- The far houses and hills look grey, because their shadow side faces you
- The lane is a corridor, with little way to lose a ball in its north half
- Nobody has judged the feel
