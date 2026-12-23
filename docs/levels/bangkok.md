# Bangkok: notes for the next level builder

22 December 2026, 21:33 to about 22:30. One builder (an AI agent), one worktree. Times are clock times.

## What the survey found (before)
480 of the 716 m2 a player could walk on was a bare strip of road floating in white nothing: no houses, no light, nothing to call.

| Problem | How often a player sees it |
|---|---|
| The crossing: 60 m long, invisible walls down both sides, void beyond | From the whole west half of the lane |
| The longtail boat passed through the road | Every 24 s |
| A footbridge you could not step onto | Every visit to the east end |
| A temple gate that was only a picture of a gate | Same |
| Far bank: five copies of one box | Behind every shot at the ledge |
| Noodle shop's end wall: 7 x 11 m of blank plaster | From the crossing |
| The middle shophouse and the far bank could not be called | Two big surfaces wasted |

## What was built
1. **The temple yard** (the new spot), through the gate, about 10 x 10 m: five bells, drum, elephant, frangipani tree, three dragon jars (one open), a hall with a porch and a two-tier roof, two nagas for a railing, a turtle pond
2. **The crossing** is a street: barber, open tyre shop, karaoke bar, green shophouse, catfish mural with a takraw hoop. A barrier at each end with an arm that swings open for the tuk-tuk
3. **A hump bridge**, so the boat goes under the road. Balls roll off it
4. **The footbridge** can be climbed as far as a wooden gate: a high place to throw from
5. **The far bank**: stilt houses with doors, porches, washing, boats and spirit houses. Can be called now
6. **The lane's upper floors**: balcony, washing, dish, water tanks. Goods in the shop windows. A fruit boat under the ledge
7. **Light** where the toys are. The seven live lamps now follow the player (`bangkok()` in `world.js`)

Now 620 m2 to walk on, 41 stops, and named things in view from every one.

Data: 7.4 MB before, 11.7 MB after. Triangles: 67,000 before, 142,000 after. Milliseconds a frame, measured in turns on a busy computer: 21 to 29 before, 21 to 29 after. On a quieter one: 13.6 to 16.3 before, 13.2 to 14.9 for the first pass.

## Time log
| Clock | Step | Waiting or redoing |
|---|---|---|
| 21:33 | Reading the code, brief and handoff; survey tool; pictures | A sheet of 36 pictures takes 11 s. The preview server has a list of allowed scripts and had to be restarted |
| 21:36 | Plan and `streetkit.py` | |
| 21:40 | Temple yard as plain solids, then the solver | 5 s to rebuild solids, 17 s to test 21 things from 22 places |
| 21:44 | Crossing, bridge, far bank, boats | 93,000 paint triangles at first: five copies of a 5,000-triangle plant |
| 21:46 | Signs, mural, swinging arms, bells, live lamps | |
| 21:47 | **First bake, wasted: walls like camouflage** | 2 min 16 s of bake, then finding out why |
| 21:50 | Light map budget check, shared corners, second bake | 3 to 4 min at 3072 |
| 22:00 | Better nagas, trunk and lanterns, full windows, light, dares, third bake | A dare that needed two hard things in a row could not be done. Removed |
| 22:05 | Real play: walking, toys, scout, dare run, match | |
| 22:08 | Two better bakes, full tests, second survey | The survey found a 30 cm hole in the floor under the gate |

About a third of the time was bakes. Only the last one had to be good.

## What should have been written down
- **The build command for each town.** For Bangkok: `./build.sh bangkok full qwantani_dusk_2_puresky .609 10`. The two numbers are where the sun is in the sky picture; `sun_of()` in `assets-src/sky.py` gives them
- **Many small pieces blur every wall.** Each loose piece of surface needs a border in the light map. 100,000 separate faces left nothing for the walls. Aim for 14 or more dots a metre; Bangkok has 27 at 3072
- **The solver never aims above 5.5 m** at whole things (parts are fine). A dish on a roof is a dead toy; on the wall at 5 m it works
- **`play` decides three things**: where a loose ball is handed back, where scouts look for spots, and where `parts.mjs` stands people. It is one rectangle, so keep a new area level with the old one and joined by a straight gap
- **Kids walk in straight lines.** A new match spot must be reachable that way from every other one. Through a 2.6 m gate is fine
- **A lamp near head height must be weak** (under 40): the game shines it on people too
- `render.js` reflects a box the size of the old lane in wet ground. Outside it, puddles show the wrong lights. Use dry ground there, or give the box a size per town
- `physics.test.mjs` drops a ball on the hotel ledge at x = 2.0. Keep that spot clear

## Tools made here
| Tool | What it does | Saves |
|---|---|---|
| `node assets-src/town-survey.js <town>` | Where a player can get to, invisible walls, holes, what can be called from each stop. 2 s | Walking about looking |
| `look()` and `cost()` in the same file, in the browser | Pictures from the player's camera at every stop, and milliseconds a frame | Placing cameras by hand |
| `node assets-src/spotcheck.mjs <town> [x0,x1,z0,z1] [things]` | Can each thing be hit and caught, how forgiving, and where uncaught balls go. Works on plain grey solids | Finding dead toys after dressing them |
| `./build.sh <town> budget ...` (`P.budget()` in `place.py`) | How sharp the baked light will be, in 5 s | A wasted bake |

Order that worked: survey, solids only (`col`), `spotcheck.mjs`, `budget`, rough bake (`SPP=16`), look, fix, good bake (`SPP=64`).

## Pieces to reuse (`assets-src/streetkit.py`)
`P` is the place, `s` a surface name. All are solid.

| Piece | Use |
|---|---|
| `cyl` | `Place.cyl=streetkit.cyl` at the top of a town: smooth, and one piece in the light map |
| `grid`, `lathe`, `tube`, `egg`, `ring`, `disc` | Smooth shapes from points: jars, snakes, trunks, statues, tyres |
| `jar(P,x,y,z,s,k,cup=True)` | Dragon jar. `cup` lets a ball stay in, so "into" works |
| `tyres(P,x,y,z,s,n)` | Tyre stack, also a cup |
| `basket(P,x,y,z,s,arm=wall_point)` | Takraw hoop with a net |
| `drum`, `elephant`, `frangipani` | Temple things. The first two take a name for a part |
| `laundry(P,a,b,s,colours)` | Soft, high target between two points |
| `balcony(P,W,u,v,w,s)`, `dish`, `shelf(P,W,u,v,w,rows,R)` | Dress a `facade()`. `shelf` fills a lit window |
| `lantern`, `barrier`, `pot` | Small street things. `pot` is 120 triangles, the prop `plant` is 5,000 |
| `slope(P,tex,tint,x0,x1,z0,z1,Y,n,s)` | A road with a height function: hump bridges |

## Recipe, with numbers
- **Yard for one player and two kids:** 10 x 10 m, 8 x 6 m of it empty. Toys round the edge, 3 to 6 m from the middle
- **Toys:** 7 or 8 in a yard. One soft (tree), one that rings (bells), one narrow part (trunk, 25 cm), one to land in (jar mouth 60 cm), one roof that sends balls back, two walls
- **Sizes that worked:** bells 64 cm at 2 m; drum 1.1 m across; trunk 25 to 10 cm thick; hoop 72 cm across at 3 m. At 60 cm it could be hit from 15 of 40 places and hardly at all from the match spot
- **A roof at 33 degrees**, eaves at 4.3 m, gives balls back from every place in the yard
- **Line a big toy up with an opening.** The bells face the gate, so they can be tried from the lane, 10 m away
- **Losing a ball:** if nobody catches, 29% are lost in the yard (25 canal, 4 pond), 35% in the lane (48% before the far bank was rebuilt), 9% on the crossing
- **The solver against play:** 13 toys thrown for real with the solver's aim, 12 landed first time, the hoop on the second. The solver flatters: "can be hit" was true of nearly everything. Look at how forgiving it is, and at the green in `parts.mjs`: drum skin 90%, trunk 85%, parasol 50%, lamp bulb 35%

## By hand, should be a tool
- Choosing which walls need sides: hidden sides took 2,000 m2 of light map
- Checking that the kids can walk between match spots. I did it in the console
- Before and after pictures: run the old version on another port with `ROOT=`, same `look()` spots

## Next time I would
1. Run `budget` before the first bake, always
2. Build all the solids of every area first, test them all, then dress. The crossing was dressed before its numbers were in
3. Start from the edges. A closed street with plain houses fixed more of the town than any toy
4. Keep to one new spot. The yard, crossing and bridge were three, and that is the most one session can hold
