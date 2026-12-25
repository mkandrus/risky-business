# Valparaíso

**There are two.** The one you play is built by code: `assets-src/bigtown.mjs` writes `game/data/maps/valparaiso.json`, with the scale, rooms and dares of the Blender one, and `game/js/map/` turns it into the town. How that works: `docs/overhaul/notes/bigtown.md` and `map.md`. The older one, from Blender, is the look "First version". Everything below the line is about that one.

## The painted town
- Change a number in the draft, run it, run `node assets-src/map.test.mjs valparaiso`, take pictures
- Same plan and same surface names as before, so dares, scouts and luck did not change
- New: the church bell hangs in a gate over the painted stairs (hung on the chapel, returns landed in the lane above and the dare could not be done). A ship's horn and a propeller by the garden wall. Ten coins on roofs
- Loud things: mural, stairs, machine, targets. Everything else stays quiet. Hills get lighter and bluer with distance, with one hot house in five
- A target needs a colour its background does not have: yellow can, gold bell on navy, mint lamps, red horn
- Learned: thin things (wires, rails, bars) flicker and throw scribbled shadows. Use few, make them thick, and give them no shadow
- Learned: a flower box in front of a window hides the sill from the ball. Keep them off windows people call

---

# The first version: how this level grew, and how to do the next one faster

22 December 2026, one builder. About 35 minutes from the first command to the last test.

## Third round, 23 December 2026: somebody lives here

A second independent judge gave completeness 8, surface 8, believability 7, play 7. The town was whole, but empty, and a few things in it worked against the player.

### What the research said, and what it changed
Done before anything was edited. "Read" means the page itself was read, "summary" only a search summary of it, "ours" a conclusion of our own.

| Found | So here |
|---|---|
| Untitled Goose Game: villagers have a loop with their own things and live "a very normal day" until the goose turns up; they put right most of what it does ([interview](https://gamedeveloper.com/design/behind-the-honk-an-i-untitled-goose-game-i-q-a), read) | Nine people, each with a place, something to do and something in their hands. They go back to it after a ball. Nobody shares a round |
| The same game: people and goose turning their **heads** to each other within some distance carries much of the feeling. The villagers are likeable people at work, the pranks are harmless ([interview](https://www.vice.com/en/article/honks-vs-quacks-a-long-chat-with-the-developers-of-untitled-goose-game/), read) | Heads, necks and chests follow a ball before anything else happens. A hit costs dignity, never health |
| People react after 0.2 to 0.4 s; never on the same frame, never all alike ([reactions in game AI](https://gamedeveloper.com/design/you-had-me-at-aaaahhh-on-the-importance-of-reactions-in-game-ai), read) | A random wait of that length before a look, and claps start one after the other |
| Particular lines wear out faster than general ones (same page). Leave 12 to 20 s between remarks and don't repeat the last few ([bark timing](https://pulsegeek.com/articles/dialogue-barks-timing-and-cooldown-best-practices/), read, no evidence given there) | 13 s between remarks, one speaker at a time, and none of a person's last lines again |
| Alba: how densely a place is filled mattered more than its size ([interview](https://filmstories.co.uk/features/how-we-made-alba-a-wildlife-adventure/), read) | One or two people in every part of the town, none in a crowd |
| Rooms behind windows can be drawn per pixel, for the price of a few sums ([interior mapping](https://joostdevblog.blogspot.com/2018/09/interior-mapping-real-rooms-without.html), read) | `glassy()` in `render.js`: a room, curtains, a blind, plants or a cat, different for every pane, no triangles |
| Nothing found: how A Short Hike, Lil Gator Game, Jet Set Radio or Skate place their people, or how small games draw ships | Those parts are ours |

**Risk (ours):** hit somebody three times in a minute and your ball goes into their pocket for three seconds. It always comes back. Never in a match or a dare run.

### Who lives here
The list is `LOCALS` in `game/js/locals.js`; how to add somebody is in `README.md` next to this file.

| Who | Where | Does |
|---|---|---|
| Rosa | in the snack stand | talks, serves. When luck brings back a ball that went through her hatch, she throws it herself |
| Abuela Inés | on a chair by the yellow house | supervises |
| Nico | at the bus stop | phones his mother, paces. The 802 has never stopped |
| Marta | in the open window above the shop | leans out, calls down |
| Don Lucho | at the end of the jetty | fishes |
| Don Tito | the hardware shop, lower street | walks between his door and his pans |
| Carmen | the back lane | hangs up washing |
| The driver, Señora Pilar | the 802, the cable car | behind real glass. They mind when you hit what they drive |

Also three cats, four gulls that leave when you come close, and a flock far out (`animals.js`).

### What else changed
- **The cable car waits** (`patience.js`, `carStep` in `world.js`). It stops about 1.5 m from you, rings, and goes on when you leave. Boards round its underframe keep you from walking in underneath. On its roof you ride along
- **The west street's roofs.** The fault was in neither the climbing nor the shape: `walk()` in `places.js` did not allow anybody past the front of those houses, so no ledge there counted as a place to stand. Now it does. A taller row stands behind them and a taller house at each end, and bands on the walls give the hands something
- **The camera** looks over your head when there is no room behind you, and hides you only where a low roof prevents even that. It helps every town
- Ships with bows, bridges and uneven loads; small fishing boats; a promenade under the houses that stood in the sea; hill houses with five kinds of roof, gaps and gardens
- Washing is cloth: it sways, and the sun comes through (`linen` in `render.js`, `lifekit.py`)
- Walls go 6 cm into the ground. That ended the bright line under them
- High fences at the road works, where there was a barrier you expected to vault

### Measured, third round
| | Before | After |
|---|---|---|
| The town's files (with the people's bodies and clips) | 18.4 MB | 18.0 MB |
| A whole frame, six views at 2048 x 1536 | 16 to 17 ms | 16 to 18 ms, with other programs running |
| Residents and animals, of that | | 0.1 to 0.2 ms, 0.06 ms of it their own sums |
| `holes.mjs`: falls, traps, open horizon | 0, 0, 0 | 0, 0, 0 |
| Stops at nothing, backs, gaps, blank | 50 m, 486 m2, 62, 12 | 56 m, 515 m2, 38, 15 |
| Buried windows, dull places | 0, 30 of 494 | 0, 36 of 574 |
| West street roofs reached with keys only | 0 of 7 (the judge) | 10 of 12 spots, 3 to 9 s |

All twenty dares landed. d7 (the 802) needs the bus in sight: put it there with `before` in `dares()`. Matches on the square and the lower street, scouts on both, a dare run, the walk from the square to the lane, every resident hit once, and the other three towns loaded without errors.

### Weakest things left, third round
- With your back to a wall you see the view but not yourself, so you can't watch your own throw there
- The residents' clothes are simpler than the kids' up close: no loose cloth, stiff hands. A skirt keeps its shape when somebody sits
- They never leave their part of town, and only Nico and Don Tito walk
- The cable car's operator stands behind a floor at the height of the windows. From a roof you can see that it is a floor
- Two spots on the tallest house of the west street, under its door frame, are still hard to climb from
- The lower half of the back lane is as dark as it was
- The browser counts a WebGL warning every frame ("feedback loop"). It was there before this round, in the ball's or the lens drawing in `render.js`, and shows nothing wrong on screen

### What should have been written down, third round
- **Colours without a picture don't need picture coordinates.** Leaving them out saved more than a megabyte, which paid for everything new
- **A clip that sits or leans works for the arms too:** reactions are laid over the upper body only, so nobody gets up to clap
- A person needs about 0.01 ms a frame. Their number is limited by charm, not by speed

## Second round, 23 December 2026: why this town kept having holes

An independent judge listed 30 faults. An earlier round had patched the ones visible from the square, and they grew back, because of three habits:

1. **The town was drawn as fronts.** `facade()` is one wall. Its sides, back and roof were added only where somebody had looked. Then players learned to climb, and "where somebody can look from" changed from two floors to every roof
2. **A wall could face the wrong way in silence.** Only one side of a wall is drawn, and the order of its corners decides which. The treads of the sea steps, the arches and a dozen others were drawn for nobody
3. **Nothing measured it.** `solid.test.mjs` asks whether what you see is solid, not whether what you see is whole

What changed, in the same order:
1. `hillkit.py`: `whole()` draws a house with four sides, a roof with an underside, a stone foot and a filled middle. `terrace()`, `roof()` and `bush()` are closed too. `facade()` is only for a wall with something solid behind it
2. `P.poly(..., n=...)` in `place.py` now turns the corners round if they disagree with `n`
3. `holes.mjs` climbs the whole town with the game's own rules and looks round from everywhere it got to

### What the research said, and what it changed
| Found | So here |
|---|---|
| Block with things that exist, and be consistent: a fence that cannot be hopped feels wrong when other fences can ([Invisible wall, Wikipedia](https://en.wikipedia.org/wiki/Invisible_wall)). Mountains and sea are the borders people accept ([Unity forum](https://discussions.unity.com/t/level-boundaries-subtly/504712)) | Every edge is now a house, a wall over 4.5 m, a gate, or water with a chain in front of it |
| "No middle ground" in climbing: a thing clearly allows it or clearly does not. Uncharted keeps a gap in its ledge heights so that nothing is almost reachable ([80.lv](https://80.lv/articles/defining-environment-language-for-video-games/)) | Low houses can be climbed and are whole. The row behind the square is 4 m taller than its roofs, so it reads as "no" |
| Corner houses have windows, bands and corner boards on **both** street sides. Side walls are plain tin with a few windows ([photos of Cerro Alegre, Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Cerro+Alegre+Valparaiso&title=Special:MediaSearch&type=image)) | `whole()` puts trim and windows on every side it draws |
| The hillside is never a smooth lawn: rough stone walls, dry earth, thick bushes, and stairs squeezed between tall painted walls. Looking down a stair, the next hill closes the view ([photos of its stairs](https://commons.wikimedia.org/w/index.php?search=Valparaiso+escalera+cerro&title=Special:MediaSearch&type=image)) | Stone terraces beside the rails, a painted back lane, a scrub texture, and a headland on each side of the bay |

The photos were only looked at. I found no source on how a shipped game closes the backs of its buildings, so rule 1 above is my own conclusion, not theirs.

### Decided for each place
| Place | Decision |
|---|---|
| Behind the houses by the rails | A proper place: the back lane, from the quay to the top, with a landing at every back door |
| Behind the roofs of the square | Blocked: a taller row of houses, wall against wall |
| Slope between steps and rails | Made whole: stone garden terraces |
| Roofs under the railing | Made whole: three rows with no slots between them |
| Lower street | A proper place, with a second side (two tall houses that stand on the quay) |
| Quay | A proper place, with a jetty out to the water. A chain marks the rest of the edge |
| The south tunnel | It now goes into a headland |

### New places
| Place | Where | To throw at | How a ball gets lost | Dares |
|---|---|---|---|---|
| Lower street | x -17..-9.5, z 8..35, level with the square | hoop, concrete gull, cobbler's boot, frying pans, washtub, striped awnings | the laundry chute (z 29.6..32.4), over the sea wall, the 802 | d15, d16 |
| Quay and jetty | x -4.6..24.7, z 27..42, y -10.2 | fish tub, harbour bell, upturned boat, anchor, big buoy, drying fish, two containers | the sea | d17, d18, d19 |
| Back lane | x 22..25, z -16.6..27, y 5.4 down to -10.2 | goat bell, whale wall and its eye, stack of tyres, washing, gas bottles | it rolls down to the quay | d20 |

The kids walk to all of them except the lane's upper landings (`HILL_ROOMS` and `HILL_DOORS` in `places.js`). Matches were played on the square, the lower street and the quay.

### Measured
- `holes.mjs`, before and after, with the same tool:

| | Falls | Stops at nothing | Backs seen | Gaps | Open horizon | Blank | Buried windows | Dull places |
|---|---|---|---|---|---|---|---|---|
| Before | 4339 ways | 153 m | 2871 m2 | 1696 | 789 | 123 | 28 | 162 of 499 |
| After | 0 | 50 m | 486 m2 | 62 | 0 | 12 | 0 | 30 of 494 |

  What is left of the backs is in pieces of 10 m2 and less: washing and awnings from behind, the edges of steps. Half of the stops are the two bus gates and the boat ropes, which the tool cannot see
- In 80 throws nobody catches, from each spot: the square loses 1 to 6%, the deck 15%, the lower street 4 to 11%, the quay 16 to 34% (the sea is right there), the lane 0%
- Frame time: the same as before, within what I could measure (about 23 ms against 24 ms at 2048 x 1536 with other programs running)

### The 802
It has its own clock (`busStep` in `world.js`). Somebody in its lane slows that clock to a stop; it honks, waits, and goes on when they leave. Where it will be still depends only on time, so shots can be tried ahead. Step out 40 cm in front of it at full speed and it moves you 9 cm.

### The rippling walls
Corrugated iron is an even stripe every 8 cm. A few metres away a stripe is as wide as a pixel, and the picture is then bent like a lens and sharpened, so stripes beat against pixels and draw rings. `RIBS` in `render.js` fades stripes to their own average before they get that thin. It holds for every town. Small copies of a screenshot can still ripple a little: that is the shrinking.

### Time log, second round
| Step | Minutes | Notes |
|---|---|---|
| Reading, research | 15 | |
| `holes.mjs` | 15 | it found the judge's faults, and many he had no time for |
| Rebuilding everything in one go | 25 | `whole()` first, then the layout |
| Bakes | 45 | nine, 4 to 8 minutes each. `./build.sh valparaiso col` (15 s) is enough for falls, stops, toys and matches: use it between them |
| Looking and fixing | 25 | four rounds, all the way round from every place, small pictures |
| Tests and notes | 15 | |

### What should have been written down, second round
- **`facade()` cuts 16 cm into the wall.** Anything drawn less than 17 cm behind its front walls its windows up. It looks like a painted door. `holes.mjs` lists these as BURIED
- **Fill what you close.** A house that is only a shell lets climbers slip into the walls, and then they fall for ever. `whole()`, `arcade()` and `roof()` put solid boxes inside
- **A ball that must stay in something needs a soft bottom.** The hoop, the washtub and the fish tub have a `cloth` floor (net, suds, ice). It also lets a player who jumps in get out
- **A room list is read from the top.** The steps must come before the square, or the kids walk to and fro at the first step
- **A pot over a stair floats.** Work out where the landing ends before placing things: `z1 - steps x run`
- Rods thicker than 9 cm now get end caps in `place.py`. Before, you could look into them

### Weakest things left
- With your back against a wall the view fills with the inside of the shirt. That is the camera, not the town
- The lane is in the shade most of the day. Lamps help, but it is still the darkest place
- The headland's sea wall is one big stone face with one painting
- The top of the containers stops you 20 cm before their edge
- `luck.js` has no line of its own for a ball that comes back from the laundry

## First round: what was added
- **The mirador** (new spot): a plank deck over the roofs, level with the square, through a 5 m opening in the railing. x -0.6..6, z 7..13.4
- **The landing** half-way down the sea steps: a fish wall, gas bottles, a bench, a lamp. y -5.1
- Seven house fronts beside the cable car, an octopus mural, a wall with arches under the street, tunnels at both ends of the street, bus gates, shop fronts, a quay with a shed, nets and containers, a painted square, painted steps, a chapel door
- Fixed: the town was hollow when seen from the sea steps, the shop side street had windows hidden inside a wall, a house stood in the road at the north end

## Build it
`LM=2048 SPP=160 ./build.sh valparaiso full kloofendal_48d_partly_cloudy_puresky .595 47.9`

The sky and the sun height were not written down anywhere. The height comes from the old file: asin(sun y) = 47.9. The sky is a good guess: same light range and same size of `sky_*.jpg` as Perugia, which does name it.

## Time log (minutes, roughly)
| Step | Took | Notes |
|---|---|---|
| Reading the brief, handoff and scripts | 4 | `place.py` and `shots.js` were worth it, the rest could be a page |
| Survey tool and survey | 5 | one lost try: port 5197 belonged to the other builder |
| Grey box and solver check | 3 | 8 s to rebuild solids, 6 s to measure 13 toys |
| Writing the whole dressing in one go | 6 | |
| Bakes | 11 | 5 full ones, 1 to 2.5 minutes each. Mostly waiting |
| Looking, fixing | 6 | three rounds |
| Tests, match, dare run, notes | 6 | |

Redone: two bakes were wasted because the light map silently shrank to mush (see below). One toy was dead because of its data, not its place.

## What should have been written down
- **The light map packs one island per loose face.** Everything drawn with `P.poly` is loose. With the old gap of 3.2 pixels, small faces filled the map with empty gaps. At 1024 the whole map collapsed to dots. `gap=1.6` gave more detail than before (7.8 pixels per metre, was 5.1) with 40% more surface. `bake()` now prints how much of the map is used and warns under 20%
- **Props cost.** `plant` and `plant2` are 5000 triangles each, `crate` 2300, `stool` 840. Four plants made the map collapse. Use `pot()` and `crate()` from `toys.py`
- **Things under about 15 cm get no texel and bake black.** Draw leaves and flowers with `P.far=True; P.of='fence'` (no light map, still solid and named) and give them normals that point up
- **Walls are drawn on one side only.** `leaf` is the only two-sided one. The order of the corners decides which side: the street wall was the wrong way round for the whole life of this town. Check from below and behind
- **Two walls in one plane:** the later one can hide windows and shutters. `facade(side=True)` draws side walls that often do this at corners. Use `side=False` or stop 25 cm short
- **`house()` in the far city only has windows on its north and south faces,** and can land on the road. Keep roads and new fronts in the skip list
- **A `ball` collider needs `h`** or the solver cannot aim at it. `sphere()` adds it
- **A spot works for matches and scouts only if it is level with the square** (within 12 cm) and inside `play`. The kids walk in straight lines, so make openings 4 to 5 m wide and keep posts out of them
- **A way to lose a ball** is one entry in `ride`, named after the last surface touched, with a test. No game code needed

## Tools made (all in `assets-src/`)
- `survey.mjs <town>`: a text map of everywhere a player can walk, invisible walls, drops, and points to take pictures from. `survey.mjs serve 5296` gives the page `pano()`, `shots()` and `cost()`. This saved the most time
- `toys.mjs <town> x0,z0,x1,z1[,y] toy toy...`: can these toys be hit and caught from here? Prints DEAD for the ones to move. `TOWN_FILE=` checks a build that is not in the game yet
- `toys.py`, ready toys: `slide`, `kiosk` (with a hatch that eats balls), `telescope`, `bellframe`, `barrel` (call "into the barrel"), `gas`, `sheets`, `sphere`, `palm`. Scenery: `pot`, `crate`, `bunting`, `stripe`, `disc`. Name the surface first, then `slide(P,(x,y,z),yaw)`
- In `valparaiso.py`, worth moving to `toys.py` when a second town wants them: `front` (house with foot and pitched roof), `balcony`, `wash`, `tunnel`, `antenna`, `dish`

## Recipe
- Spot about 6.5 x 6.5 m with the middle 4 x 5 m empty. Six or seven toys round the edge, one per kind of shot: high, narrow, rolling, soft, ringing, a container
- Toys 1.5 to 5 m from where people stand. All of these were hittable from every standing place
- Solver numbers (12 standing places): slide 100% sturdy, its top 75%, kiosk roof 100%, bell 100%, giant ball 100%, telescope glass 38 to 50%, lamp 75%. Barrel: always found
- Sizes: slide 1.75 m high and 62 cm wide. Kiosk roof drops 40 cm over 2.2 m towards the player. Barrel 60 cm across, 86 cm high. Telescope glass 23 cm. Bell 47 cm, its rim 1.8 m up. Giant ball 84 cm, 3.75 m up
- In the game: the solver's throws were played in the real game for seven toys, and each landed first time. That is a script catching, not a person. Nobody has judged the feel
- The solver says nothing about fun, and "green 100%" on big close things means they are easy

## Next time
1. Run the survey map, then take pictures from below and from behind, not only from the square
2. Grey-box with `toys.py` and `toys.mjs` before thinking about looks
3. Write all the dressing, then do one cheap bake (`LM=2048 SPP=8`, about 1 minute), look, fix, and only then a good one
4. Draw signs and murals in `world.js`: they cost no triangles or light map, and fill a blank wall best

## Still unfinished after the first round (most of it is done now)
- The top of the painted stairs is narrow and dark
- The big far hill to the north and east is smooth green with simple boxes on it
- The street south of z 13 has fronts but no toys. The quay has things on it, but nothing named except crates and drums
- The bell dare only works from the foot of the painted stairs or higher (it was like that before)
- `luck.js` says "Brakes. A hand out of the window" when a ball comes back from the kitchen: it needs its own line
