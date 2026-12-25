# Map: Valparaíso built by code

Files: `game/js/map/*`, `game/data/maps/valparaiso.json` (written by `assets-src/bigtown.mjs`, never by hand: see `bigtown.md` for the full-size town), `assets-src/{mapfile,map.test,dares}.mjs`, `tools/scenes/map-*.mjs`.

## Using it
- `loadMap(R, id)` in `map/build.js` gives the place, ready for the game. `buildMap(doc)` gives `{ visual, place, update(item), remove(id), dress(world), stats }`
- `KIT[kind]` in `map/kit.js`: `label`, `defaults`, `options`, `build(item, out)`. `out` (`map/shape.js`) draws and adds what the ball feels in one go
- Front of a piece faces +z at `rot` 0. `rot` 90 faces +x
- `aim: 0` on an item: solid, but the throw solver does not aim at it. Fewer, bigger targets make dares easier to find
- Material names: `wall ground metal prop glass glow water leaf cloth`, plus `mark` (paint on a surface) and `thin` (wires, rails, poles: no shadow)
- `out.plant()` puts a tree or bush in light's `plant()`. The ball hits its lumps and boughs. `map/plants.js` repeats the first dice throws of `paint/foliage.js`: **if `GROW` changes there, change it here**
- `doc.coins`: a coin for climbers, once per save (`save.found[place]`). Balls fly through coins on purpose
- `doc.bell`: where the church bell hangs. It now hangs in a gate over the painted stairs

## Lines in shared files
- `main.js`: the import, and `loadMap` or `loadPlace` when a place opens
- `places.js`: `map: 1` and the two looks of Valparaíso. The old map is the look `first`
- `world.js`: first line of `valparaiso()`
- `game.js`: one line after `w.update(dt)` for the coins
- `solid.test.mjs`, `shots.test.mjs` (ball's): they read places through `readPlace`

## Checks
- `node assets-src/map.test.mjs valparaiso -v`: looks into nothing, backs of things, leaking balls, falling or stuck walkers, coins, size, gaps, dares. `ONLY=flood,eyes,balls,feet,coins,size,dares`
- `SEED=2` gives other dice. Every ball, walker group, place to look from and dare has dice of its own, so a change in one part never hides a fault in another. `ONLY=balls SEED=1 ONE=3108` plays one ball again and prints its way
- `ONLY=flood` needs no luck: it fills the air from the sky down through every gap a ball fits in, and fails if it gets under the town. 15 seconds. Run it after every change to a wall or a floor
- `ONLY=dares` uses the game's own sums (`game/js/dares.js`): every dare a run can ask for has a throw that works from the spot it is given
- `node assets-src/dares.mjs valparaiso 1000`, and with `FIRST=1` for the old map
- `node tools/look.mjs tools/scenes/map-tour.mjs --out <dir>` (16 views), `map-stand` (the throwing places), `map-cost` (triangles by mesh and pass)

## Dares, measured 23 December
Real ball (6.5 cm), hits per 1,000 tries, painted map against the first map. 12 standing places, 3,000 tries each; mural into trash 30,000 each
| Dare | Painted | First | Hits it rests on |
|---|---|---|---|
| Ship's bell | 147.3 | 141.6 | 5,301 / 5,097 |
| Mural, into the trash can | 2.9 | 2.5 | 1,030 / 898 |
| Into the trash can | 507.6 | 396.1 | 18,272 / 14,260 |
| Mural | 396.1 | 371.4 | 14,261 / 13,370 |
| Behind your back, mural | 395.8 | 372.1 | 14,250 / 13,395 |
| Cat's eye | 154.4 | 147.3 | 5,558 / 5,301 |
| Ledge, mural | 18.7 | 20.6 | 673 / 743 |
| Cat's eye, ledge | 25.1 | 26.8 | 904 / 963 |
| Slide, into the barrel | 1.8 | 1.8 | 64 / 65: few hits, so only roughly equal |

- What made the bell hard was not its size: the ball felt 12 flat sides that sent it off sideways. It now feels 18 (`hardSeg`)
- `rim: 0` on this map's walls (`map/build.js`): the paint's edge light turned a whole flat wall grey when seen from the side. Other maps still have it
- The hill ends at z 130. Trees past that hung in the air; `plan/land.mjs` drops them
- `tools/scenes/map-pair.mjs` takes the two pictures to judge by

## Weak
- A few leaves float just off the edge of far trees (`paint/foliage.js`, light's file): they shrink with distance but stay where they were
- The ship's bell shows its shade side to the deck, so it is red-orange from there, not gold, and its colours meet in square steps
- Dares with a thin green, at best from the places tried: mural into the trash can 5 to 10% of the meter, slide into the barrel 5%

## The ends of the street
- `PLACES.valparaiso.walk` is two rectangles: the street (x -17.2 to -9.4, z -32 to 36.8) and the town (to z -16.6 in the north, x 25.6 on the quay). Each limit lies just behind something you can see. Pieces: `map/works.js`
- North: `digger` (sand in its bucket is soft, a ball stays in it), `pipes` (open, a ball can roll through), a works sign, a barrier. South: `lorry`, backed up to the roll door of the coral house, `stall`, crates
- The bus lane has a gate at each end (`life.js`): 2.25 m high, so nobody hops over it. It used to be two bars at z -17 and 36
- A ball that lies still behind them for 1.2 s "rolled away down the street" (`ride.road` in `places.js`, `isOver` in `game.js`)
- A corner of the hill stood in the road at z -28 and in the north tunnel. The hill is drawn from points 6 m apart: cut one point further than you think
- `ONLY=bus`: nothing that stands still is in the way of the 802. `ONLY=names`: every shape has a surface with a label, a material and a yes or no to calling it, in all four towns

## Speckled patches
Two faces in one plane flicker through each other, and with the shade on top it looks like grain. It was the box on top of the tunnels against the wall over the arch. Also found and moved apart: neighbours' corner boards, the landing against the steps, under the deck, the ground between the eastern houses

## Holes that were found, and what closed them
- Between the houses in the east (x 16 to 22) a ball could roll in and fall out under the town: there is earth in the gaps now (`east gap 1` to `6`)
- The sea wall under the street was 0.6 m thick with nothing behind it, and a walker wedged in an arch was pushed out of the back: `earth: 5` on a `wall` puts ground behind it
- The funicular's side walls stopped 3.4 m under the rails. They go down to the bottom now, with an end wall
- A slit of 10 cm under the edge of the quay: the quay is 4 m thick
- Backs that showed were slits of 1 to 7 cm: under flat roofs, under the noses of steps, behind corner boards, at the ends of tin, over the ends of cars. Closed in the kit, so in every piece
