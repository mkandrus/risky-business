# Perugia: growing a small good spot into three rooms

22 December 2026, one builder, about 25 minutes, in flat colour blocks. The owner liked it. Later the same day it was dressed in stone: see "Two looks from one layout" below.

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
This is the block look. For the stone one see the next part. Put `LOOK=blocks` in front.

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
- In the block look the light is lifted, and the far houses look grey because their shadow side faces you
- The lane is a corridor, with little way to lose a ball in its north half
- Nobody has judged the feel

# Two looks from one layout

22 December 2026, 22:32 to 23:07. One builder. The stone look sits on exactly the same solids as the blocks: the same 469 shapes, toys, names and 16 dares.

## How it works
- `perugia.py` is the layout. Every size and every solid lives there, so a layout change reaches both looks
- `LOOK=blocks` draws the layout as it is. Otherwise `perugia_stone.py` throws the drawing away, keeps the solids, and draws a stone town on them. It stops with an error if the dressing adds a solid to the layout
- `stonekit.py` is the reusable half: nothing in it knows about Perugia
- Trim (frames, sills, eaves, lanterns, pots) is solid too, through `Place.seal()`, but it goes into `more`, apart from the layout

| Do this | Command |
|---|---|
| Stone, quick look (45 s) | `LM=2048 SPP=16 ./build.sh perugia full kloofendal_48d_partly_cloudy_puresky .595 35` |
| Stone, final (2 min 20 s) | the same with `LM=3072 SPP=96` |
| Blocks, into `previews/` | `LOOK=blocks LM=2048 SPP=128 ./build.sh perugia full ...` |
| Blocks, into the game, after a layout change | the same with `SAVE=1` |
| Are both the same to a ball? | `node assets-src/looks.mjs` |
| Everything solid, both looks | `node assets-src/solid.test.mjs perugia perugia_blocks` |

In the game: the bag, Places, "Look: Stone". Or in the console `game.save.looks = { perugia: 'blocks' }`, then travel.

## Tools and pieces (`assets-src/stonekit.py`)
A wall is `(axis, face, side)`: `('z', -4, 1)` runs along z, stands at x = -4 and looks towards +x. `u` runs along it, `v` is height.

| Piece | Use |
|---|---|
| `Walls(P, boxes, eyes).paint(style, floors)` | Draws walls on plain boxes. Leaves out what another box covers and what nobody could see from `eyes`. `style(face)` gives the texture, a brick or stone foot that follows the ground (`base`), and fallen plaster (`patch`) |
| `window`, `door`, `shopwin`, `leaf`, `surround` | `d=.03` when the layout already has a pane there, 0 for extra ones. Windows take shutters, bars, curtains, flower boxes |
| `course`, `quoins`, `eave`, `downpipe`, `tiles` | Stone bands, corner stones, roof edges, pipes, small tiled roofs |
| `Green(P, sun)` | `ivy`, `pot`, `ball`. Leaves carry no baked light. In the shade say `lit=False`, or they glow |
| `tex-umbria.py` | Makes `cotto` (herringbone), `mattone` (brick) and `coppi` (roof tiles) from textures we had |

In `perugia_stone.py`, worth moving when a second town wants them: `lantern`, `lampost`, `hang`, `clock`, `vespa`, `cat`, `griffin`, `olive`, `fountain`, `linen`, `gable` (far houses), `cypress`.

## What made it look right
- **Pale textures.** `herring`, `brick` and `conc` are dark, and a tint can only darken. The first bake was brown and murky. Three paler textures fixed more than all the lamps
- **Pink and cream stones in turn** on every arch, as in the real town. That makes the arches the brightest things
- **One wall, two or three materials:** plaster above, brick or stone below with a ragged edge, dressed stone only round openings
- **Light:** sky strength 3 for the bake (the blocks use 1.3 and `lift()`), a warmer sun, and over 20 lamps that really exist, each next to a lantern you can see. `dress()` returns them, so a lamp cannot be listed and then forgotten
- **Something at the end of every view:** the sundial through the arch, the bell tower down the stair, the hill town through the valley arch
- **Windows stand out instead of in.** The solid wall cannot be cut, so the glass is flush and the stone frame stands 8 to 10 cm in front of it. From the street it looks recessed

## Ten weakest things after the first full pass, and what happened
1. Everything too dark and too red: paler textures, more sky
2. The olive tree was a green ball: small clumps of thin leaves over a dark middle
3. The broken edge of the plaster was a zigzag: longer runs, less height, one piece of light map
4. Doors and posts nearly black: paler wood
5. Painted shop names could not be read on brick: a pale painted board behind them
6. The griffin was a camel with a cactus on it: feathers fan out, legs without knobs
7. The far town was a row of skyscrapers: low houses that sit on the ridge
8. Under the parasol it was black: its two sides crossed
9. Corner stones and trim too white and regular: mixed sizes and colours
10. Blank wall by the steep stair: a door, a barred window, a lamp and a pipe

## Time log (clock times)
| Clock | Step |
|---|---|
| 22:32 | Reading, pictures of the blocks and the other towns, a look at photos on Wikimedia Commons, planning |
| before 22:45 | Three textures, then the kit and the whole town written in one go |
| 22:45 | First bake in the game |
| 22:46 to 22:58 | Five rounds of cheap bake, look, fix. One silly bug: a variable called `T` was both the terrace floor and the sun, so the scooter flew |
| 22:58 | Good bake, 2 min 20 s. One was stopped half-way for a last fix |
| 23:01 to 23:07 | Tests, play, contact sheet, notes |

## What should have been written down
- `P.reach` must match `bounds`. Its default is 40 m, and far houses beyond that are drawn but not solid. `solid.test.mjs` finds it
- Decals get no baked light. In the shade they look grey-blue next to a warm wall: paint them warmer than you want them
- `solid.test.mjs` looked for invisible walls from the empty ground between a town's outer walls. For towns with rooms (`playAt`) it now looks from inside the rooms, on a finer grid
- Neighbouring pieces with their own bit of light map show seams. Share corners

## Next time
1. Layout as plain boxes with names, played and liked, then dressed by `Walls`. This order cost the least of any town
2. Write the camera list first and use it for every round
3. Start from pale textures and check one wall in the game before dressing thirty

## Checked
- 469 layout solids the same in both looks. Solid test passes for both. Every dare can be done in both, from about as many places
- Stone, in the running game: the whole loop walked, balls called back between rooms, three scout shots, six dares, a short match, no errors. Blocks: switched with the button in the bag, three dares
- Milliseconds a frame, five views each, same window: stone 3.4 to 5.3, Valparaiso 4.1 to 6.4, Bangkok 4.0 to 7.5, blocks 2.9 to 4.0
- Data: 9.2 MB for stone, 1.3 MB for blocks, and 0.9 MB of new shared textures
- Fixed on the way, in both looks: a ball called back in the lane hit the bridge house and never came. The lane now has three places to throw it from (`ROOMS` in `places.js`)

## Still not right in stone
- (Done on 23 December, see below: leaves, washing, lane, hills)
- The square's paving looks a little grey in the shade
- The hills are plain shapes, and olive trees in the fields are balls when you look down from the high balcony
- Nobody has judged the feel, and the owner has not seen it

# Climbing came, and the roofs with it

23 December 2026, one builder. Players could now reach roofs, backs and far sides that nobody had built.

## What was wrong
`holes.mjs` found 290 ways to fall out of the world, all with one cause: the houses by the long stair were climbable, and behind them was nothing. Roofs were flat boxes, tall houses had no tops, and from above the hills ended like cut cardboard.

## What changed
Everything solid is in `perugia.py`, so it holds for both looks. The rooms on the ground, their toys and the 16 dares are where they were.

- **Every house is closed.** `gabled()` puts a filled, pitched roof on a house that ended flat. The slope (.22) is the one the stone look's eaves already had, so the two meet
- **The convent** (x 9..16, z -6..27) fills the empty side. Its wall is 5 m above the roofs: it reads as "no"
- **`walk()`** keeps players above 8.6 m over the roofs by the long stair. Before that rule they found a way up to 12 m
- **Broad walls** at the south edge of the roofs. Over them is the valley, and that is where a ball goes
- **Hills all the way round,** fields wherever you can look out, a town going up the hill behind the Corso. Nothing is left open, so `holes.mjs` needs no exception for this town
- The dressing for all of this is in `perugia_roofs.py`, next to `perugia_stone.py`

## The way over the roofs
Up from the landing beside the bar awning, or by the ladder on the high balcony. Past the washing, over the little bridge to the nun's garden. Down the ladder at the south end to the low roof, and drop to the terrace.

| Thing | Where | Notes |
|---|---|---|
| Wash tub, dish, weathercock, washing | west roof | the weathercock is the small hard one: green 30% from the other roof |
| Convent bell, pigeon house, chimney, tomatoes | east roof | |
| Losing a ball | | over the south wall, off the edge and into the cellar, or down the chimney into the soup. Nobody catches: 10 to 20% |
| Dares | | vs17 into the wash tub, vs18 ring the convent bell |

The kids cannot climb, so there is no X for them up there.

## Who lives here
Gino outside his bar, Signora Pina at the window over the long stair, Nonno Ettore on his bench, Fabio and the scooter he calls Celestina, Aldo and Bruno at chess, Suor Letizia on the roof. She throws back what went down the chimney. Two more cats. The same people live in the block look; their table, stools, bench and window are in the layout.

## What should have been written down
- **`openwin()`:** a wall in this town is a solid box, so a window cannot be cut into it. A dark pane, open shutters, and somebody standing 26 cm inside the wall look like an open window
- **`Walls` draws only what `eyes` can see.** New places to stand need new eyes, or their walls are missing
- **A name decides what can be climbed:** only surfaces in `SLOW_CLIMB` in `climb.js`. The ladders are called `scaffold`
- Two or three bakes at once share one graphics card: a good bake then takes ten minutes instead of three. `./build.sh perugia col` is enough for falls, toys and dares
- **Look into the bake's log.** When the graphics card runs out of memory Blender carries on and leaves whole materials black (stone and wood, once). `build.sh` prints the error; `grep Memory` finds it
- **Drop a ball into every hole that should eat one,** in the running game. The roof ran through the inside of the chimney, and no picture showed it
- `peltAll()` throws from the front. Somebody with a table or a plant bed in front of them needs a throw from the side

## Measured
| | Before | After |
|---|---|---|
| Stone, `holes.mjs`: falls, stops at nothing, open horizon | 290 ways, 20 m, 2145 | 0, 5 m, 0 |
| Backs seen, blank patches, dull places | 600 m2, 2, 18 of 162 | 75 m2, 15, 5 of 180 |
| Blocks: falls, stops, backs, open | 332 ways, 12 m, 123 m2, 2192 | 0, 1 m, 15 m2, 0 |
| Stone files (town and light map) | 9.2 MB | 12.9 MB |
| A frame, seven views at 2048 x 1536 | 8.4 to 11.1 ms | 9 to 11 ms, with other programs running |

All 18 dares in both looks, three scouts, a match on the landing and one in the square, four shots of a dare run, everybody hit once, balls called back between roofs, landing and terrace, the ladders and the bridge climbed with keys only, the other towns loaded.

## Weakest things left
- The kids never come up to the roofs: no scouts, no matches there
- From the terrace you can come down from the roofs but not climb back up. The way up is the ladder on the high balcony or the wall by the bar
- The residents' look is the one from Valparaiso: stiff hands, painted-on clothes. Pina's window in the block look is only a dark square
- Big doors are still nearly black: the wood picture is dark, and a tint cannot lighten it
- The far hills are pale in the haze, and their woods are only patches of colour
- vs16 (off the high balcony, into the well) is still the odd one out: the script needed 3 to 11 tries
- The east roof is easier than it looks: everything on it can be hit from everywhere
