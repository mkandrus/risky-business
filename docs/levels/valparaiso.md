# Valparaíso: how this level grew, and how to do the next one faster

22 December 2026, one builder. About 35 minutes from the first command to the last test.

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

## Still unfinished
- The top of the painted stairs is narrow and dark
- The big far hill to the north and east is smooth green with simple boxes on it
- The street south of z 13 has fronts but no toys. The quay has things on it, but nothing named except crates and drums
- The bell dare only works from the foot of the painted stairs or higher (it was like that before)
- `luck.js` says "Brakes. A hand out of the window" when a ball comes back from the kitchen: it needs its own line
