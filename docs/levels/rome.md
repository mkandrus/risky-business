# Rome: notes for the next level builder

22 December 2026, 22:22 to about 22:50 (26 minutes on the clock). One builder (an AI agent), one worktree. Rome is the odd one out: no matches, no scouts, only sneaking.

## What the survey found (before)
| Problem | How often a player sees it |
|---|---|
| Lower walls: painted curtains that looked like corrugated garage doors | All the time |
| The entrance wall: 13 x 12 m of bare brown, with a painted-on door | Every time you turn round. It is behind you at the start |
| Everything brown and dim | Always |
| Painted people were striped balloons without faces | Always |
| The wall under the big painting, and the ends of the ceiling: bare | From the altar half |
| Floor: one big tile repeated, dark blotches | Always |
| Nothing to throw at except walls and benches, and no dares | Always |

## What was built
- **All paintings redrawn** (`art.js`): people with faces, six different stories with a bouncy ball hidden in each, one big painting that fills the altar wall up to the ceiling, "how it all began" over the entrance (a ball machine as a temple), curtains with real folds, an inlaid floor
- **Toys in the room:** two tapestries (soft, silent), organ pipes on a singers' balcony 4 m up (very loud), scaffold with a dust sheet that guards cannot see through, a plaster tub to land in, a NO BALLS sign, a carpet, tall candlesticks
- **The guards' courtyard** (the new spot), through the open door behind the start. 10.4 x 9 m. Washing over a basket, fountain, porch roof, two orange trees, porter's bell, scooter, stone cat, oil jars, iron gate with a lane and a dome behind it. The fourth gold ring is behind the big jar
- **Loud and quiet** (`CARRY` in `chapel.js`): cloth is silent, wood carries a little, marble more, bells across the whole room. A ring on the floor shows how far. Teo's cough covers any noise. A wall stops it
- **A guard asleep on his feet** in the courtyard. Anything loud wakes him for five seconds
- **Six dares.** One only pays if no guard saw the throw
- **A way to lose a ball:** the washing basket (`ride.laundry`)

Data: 0.7 MB before, 2.5 MB after. Triangles: 30,000. A frame: 16.6 to 16.8 ms before, 16.4 to 17.0 after. Both sit at the screen's own speed (60 a second), so small differences would not show.

## Build it
`LM=2048 SPP=160 ./build.sh chapel full kloofendal_48d_partly_cloudy_puresky .595 47.9`. Takes 1 min 20 s. The sky and numbers are the same as Valparaíso's: the sun in the old file (47.9 degrees up, azimuth 155) gave it away.

## Time log
Rough, and some steps ran at the same time.

| Step | Minutes | Notes |
|---|---|---|
| Reading brief, notes, scripts | 4 | Port 5199 was taken by another builder's server. I used 5201 |
| Survey and pictures | 2 | `town-survey.js` and `look()` |
| All solids and dressing in one go, solver | 2 | Grey box and dressing were the same step: the toys are functions |
| Paintings and `chapel.js` | 2 | Drawn in code, so no bake to wait for |
| Bakes | 6 | Four at 2048. The first, at 16 samples, had dark speckles everywhere |
| Looking, fixing, real play, tests | 10 | |
| Notes | 2 | |

## What should have been written down
- **`guided=True` in `bake()`** removes speckles at once. 16 samples without it looked mouldy; 96 with it was clean. Use it always. It costs 4 s
- **Tints multiply.** `wood` with `#7a4a2e` comes out almost black, `plaster` with a strong orange comes out red. Pick tints two steps lighter than you want
- **A picture can be a floor or a ceiling.** Give the faces a mesh name from `FLAT` that nothing else uses (here `plastic`), set the uv yourself, and swap the map in `world.js`. No tiles, no joints in the light map. Half a floor plus `MirroredRepeatWrapping` gives 300 dots a metre
- **Light leaks in along seams** where a thin wall meets a box that pokes through it. A dark `far` box behind the wall stops it
- **A cup must be deep, not wide.** The tub at 52 cm deep kept 2 of 12 throws, although the solver said it could be hit from everywhere. At 82 cm deep it kept 4 of 9, which is fair for two coins. The fountain bowl is only 42 cm deep and still spits: it kept 1 of 5
- **The replay stops a test script.** After a shot worth 9 or more the game plays the tape. Set `game.noReplay = true` first
- **Exposure is one number for a whole town.** Dark room plus sunny yard needs two: `chapel.js` moves `uExpo` when you walk through the door

## Tools made here
| Tool | What it does |
|---|---|
| `await s.dares()` in `town-survey.js` | Plays every dare in the running game, from the stops nearest to the target, and says which land and pay. `before(id)` puts guards or buses where you want them. Do two or three ids at a time |
| `assets-src/compare.sh old 5202` | Serves the game as it was at the last commit on another port, for before pictures |
| `assets-src/compare.sh sheet out.jpg a.jpg b.jpg` | Before and after, side by side |

## Pieces to reuse (`assets-src/yardkit.py`)
Declare the surface first. `o` is on the ground (or on the wall, for `organ` and `wallbell`), yaw as in `toys.py`.
| Piece | Use |
|---|---|
| `washing(P,a,b)` and `wicker(P,o)` | Soft target over a basket that eats balls. Needs a `ride` named after the basket |
| `organ(P,o,yaw)` | Balcony with pipes that ring |
| `scaffold(P,o,yaw)` | Dust sheet (soft, blocks sight), paint pots, a bucket on a rope (`scaffold.bucket`) |
| `tubbucket(P,o)` | Wide open cup on the floor |
| `wallfountain(P,o,yaw)` | Bowl is a cup, face over it is a part |
| `topiary(P,o,k=1)` | Clipped orange tree, soft crown |
| `scooter`, `wallbell`, `board` | Small hard things |

## Recipe, with numbers
- **Yard:** 10.4 x 9 m, toys against the walls, the middle 6 x 6 m empty. 20 places to stand, every toy could be hit from all 20
- **How forgiving** (0 to 100): washing 100, porch roof 100, tapestry 100, organ 87, dust sheet 87, tree 87, sign 75, scooter 75, porter's bell 62, stone cat 25
- **Parts:** green on the meter is 40% for the bucket, 55% for a tree crown, 60% for the woven ball, 75% for the headlight (but only from 6 places)
- **Losing a ball:** 13% of uncaught throws in the yard end in the basket, none in the room
- **For sneaking:** one silent toy, one that hides you, one that is far too loud but worth it, and a way to cover the noise. The loud one is what makes the quiet ones matter

## Next time I would
1. Bake with `guided=True` from the start
2. Play every "into" for real before believing the solver
3. Fix pictures first. Redrawing them changed the room more than any new thing in it, and cost no triangles

## Still unfinished
- `catching.js` says "Behind a post" for every ball left here, also for the one behind the jar in the courtyard
- The far lane behind the gate is plain houses
- The fountain spits balls out
- Hitting a guard's hat was tested with guards standing still
- Only scripts have played it. Nobody has judged the feel
