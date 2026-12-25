# Making a place, fast

Put together on 22 December 2026 from the notes of four builders (Valparaiso, Bangkok, Rome, Perugia). Each took 25 to 60 minutes. Their own files hold the details; this is what to do.

**Two rules above all**
1. **Play it in blocks before dressing it.** Perugia's first version was dressed first and rejected. The second was blocks, played, liked, then dressed, and that was the cheapest town of all
2. **Judge only the running game,** from the player's camera. Offline pictures and solver numbers both flatter

## The order
| Step | Do | Check before going on | Time |
|---|---|---|---|
| 1. Paper | Rooms, heights and a loop first, then toys. Numbers for every wall | Every edge of the ground ends in something | 5 min |
| 2. Blocks | All rooms as named boxes: floors, walls, toys, ways to lose a ball. `./build.sh <place> col` | `toys.mjs`: no dead toys. `losses.mjs`: 5 to 20% lost if nobody catches | 10 min |
| 3. **The owner plays the blocks** | | At least six shots they like. Room to run. Right size | |
| 4. Edges | Close every view with something believable. This fixes more than any toy | `survey.mjs`, then pictures from below and behind too | 5 min |
| 5. Dress | Everything in one go, from the kits. Signs and murals drawn in code: they cost nothing and fill walls best | `./build.sh <place> budget` | 10 min |
| 6. Cheap bake, look, fix | `LM=2048 SPP=16 ./build.sh <place>`. Same camera list each round. List the ten weakest things | Nothing black, focal point brightest | 3 to 5 rounds |
| 7. Good bake, real play | Dares, a scout, a match, walking the loop, calling a ball back | All tests, no errors | 10 min |

## Numbers that worked
- **Room:** 8 x 11 to 12 x 14 m, middle 6 x 6 m empty, walls 5 m or more, joined by gaps 2.5 to 5 m wide. Three rooms and a loop of about 25 seconds make a town
- **Toys:** 6 or 7 a room, 1.5 to 6 m from where people stand, one of each: a tub, something high that rings, something small, something soft, something sloping, a flat wall. Nothing to aim at above 5.5 m
- **Tubs must be deep,** 80 cm or more, or balls hop out. Hoops 72 cm across. Holes that eat balls 2.4 m wide
- **A sloping roof** (about 33 degrees, eaves 4.3 m) hands balls back
- **Losing a ball,** if nobody catches: 5 to 20% in a room, 30% on a long stair
- The solver finds nearly everything hittable. **Expect new rooms to be too easy,** and make a few toys small or awkward on purpose

## Tools
| Question | Command |
|---|---|
| Where can a player walk? Holes, invisible walls? | `node assets-src/survey.mjs <place>` |
| Can these toys be hit and caught from here? | `node assets-src/toys.mjs <place> x0,z0,x1,z1[,y] toy toy` |
| Where do balls end up? | `node assets-src/losses.mjs <place>` |
| Is the town whole from everywhere a player can **climb** to? Falls, see-through walls, sky where town should be, bare walls, dull corners | `node assets-src/holes.mjs <place>` (3 to 5 minutes; `QUICK=1` looks from fewer places; `-v` lists everything; `TOWN_FILE=` reads another build) |
| Is everything solid? | `node assets-src/solid.test.mjs <place>` |
| Will the light be sharp? | `./build.sh <place> budget` |
| Pictures from any point, portraits, a ball at everybody | `town-shots.js` in the browser: `boot()`, `shots()`, `me()`, `peltAll()` |
| Pictures at every stop, frame time, playing every dare | `town-survey.js` in the browser: `look()`, `cost()`, `dares()` |
| Walk the loop, call balls back between rooms | `walk-page.js` in the browser: `walkTo`, `recall`, `scoutAt`, `matchAt` |
| Do two looks play the same? | `node assets-src/looks.mjs` |

`spotcheck.mjs` and `town-survey.js` overlap with `toys.mjs` and `survey.mjs`. Whoever makes the next place: fold them together.

## Ready-made pieces (`assets-src/`)
- `toys.py`: slide, kiosk with a hatch, telescope, bell frame, barrel, washing, palm, pot, crate, bunting
- `streetkit.py`: jars, tyres, hoop, drum, elephant, tree, balcony, shelves for shop windows, lantern, barrier, hump road, and smooth shapes from points
- `yardkit.py`: washing with basket, organ, scaffold, tub, wall fountain, orange tree, scooter, wall bell, sign board
- `hillkit.py`: things that are whole from behind: `whole` (a house with four sides, roof and foot), `terrace`, `slab`, `arcade`, `bush`, `ivy`, `agave`, `dish`, `fish`
- `roofkit.py`: for climbers: `deck` (a roof to stand on), `flats` (a block with its life hanging out of the windows), `tank`, `ladder`, `cage`, `ac`, `pool`, `planter`, `tree`, `tower`, `shed` (keeps small things out of the light map)
- `stonekit.py`: dresses plain boxes as real walls: plaster over brick, windows, doors, shops, corner stones, eaves, ivy, pots

## People, animals and signs of life
Five to nine people are enough: one or two in every part of a town, each busy with something. They look at balls, duck, clap and grumble by themselves.

**To add somebody,** add an entry under your town in `LOCALS` (`game/js/locals.js`; what each word means is written above the list):
```js
{ id: 'rosa', name: 'Rosa', at: [0.3, 0, 11], yaw: Math.PI / 2, size: 0.97,
  does: [['talk', 9], ['hand', 2.3], ['', 0, { to: [2, 11], face: 0 }]],     // clip, seconds; or walk somewhere
  look: { head: 'juno', fem: 1, skin: '#c98f66', hair: { kind: 'curls', col: '#4a1f1a' }, top: { col: '#f2b134', pat: 'dots' }, legs: { kind: 'skirt' } },
  says: { hit: [...], near: [...], clap: [...], miss: [...], hello: [...], keep: [...], back: [...] } }
```
- **Looks** (`sew.js`): heads you, juno, guard; hair short, bun, curls, long, braid; hats beanie, cap, captain, flat, straw, kerchief; tops plain, stripes, check, dots, knit; skirt, trousers, shorts, apron, scarf, glasses, beard. Give each a different outline, not only different colours
- **Clips:** those in `assets-src/moves_locals.py` and all of the kids'. To add one: a line there, then `python3 -I assets-src/moves_locals.py`
- `sits: 1` for a chair, `window: 1` for a window of the kind `'open'` in `facade()`, `in: 'bus'` for a vehicle, `returns: ['larder']` for whoever throws a lost ball back
- Players may call them as targets, but nobody ever proposes it (`shy`)
- Cats and gulls: `ANIMALS` in `animals.js`. Washing, ships and boats: `lifekit.py`. Set `P.panes = 1` in the town's script and every window gets a room of its own; `P.night = 1` too for a town after dark
- **Look and test:** `await import('/town-shots.js'); await boot(); await shots('x', game.locals.list.map((p) => at(p, 2.4)))` for portraits, `peltAll()` to hit everybody once, `game.locals.ms` for the cost of a frame

**The maps of Lil Rippers** (alley, Mexico City, Orem, Malibu, Cappadocia): `rippers.md`

**A place from photos,** or one that must stay private: `from-photos.md`. It also explains packed snow, digging, and dares from a certain spot

## Traps
**Light:** tints only darken, so start from pale textures and pick tints two steps lighter. Bake with `guided=True`. Many tiny loose faces blur every wall: share corners. Things under 15 cm bake black: draw them without baked light. Props are heavy (`plant` is 5,000 triangles); use `pot`. A lamp in a list is not a lamp in the town: look

**Climbing:** the wall round a roof must drop less than 34 cm on the inside, or people hang from it and never get up

**Whole:** players climb. `facade()` is only a front: use `whole()` from `hillkit.py` wherever somebody could get behind or above it. Rows of houses go wall against wall: a 20 cm slot is black, and somebody will fall into it. Run `holes.mjs` before the first bake (`col` is enough for falls and stops) and again after it

**Solid:** a box with its sizes the wrong way round is drawn but not solid. `P.reach` must match `bounds`

**Rules in `places.js`:** `play` is where loose balls are handed back, scouts look and tests stand. `safe` is where a returned ball starts and needs open sky. Towns with rooms give both per room, plus `path` and `playAt` so kids find their way: copy Perugia's `ROOMS`. Call floors `ground`, `road` or `steps`, or bounces on them don't count as the ground. A new way to lose a ball is one line in `ride`, plus a line in `SAID` in `luck.js` for when it comes back

**Testing:** set `game.noReplay = true`, or the replay stops the script. Close the bag if it opens by itself in a hidden pane

## Working with several builders
One place each, own folder and branch, own port, one bake at a time. Two at once is comfortable. Tell them which shared files they may touch. New kits and tools in new files, so nothing clashes
