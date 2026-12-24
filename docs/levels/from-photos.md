# A place from a set of phone photos

23 December 2026, one builder. 27 phone photos of a private place in the snow, plus the open map around it. Nothing here says where: places like this stay out of git (see "Keeping it private").

**In short:** the phone writes down where it stood, which way it looked and through which lens. With that, about 100 corners read off 12 photos by eye, and a small sum that fits everything together, the place comes out measured to roughly half a metre on the map and 10 to 20 cm in heights. The reading was done from shrunken photos. That is enough: put the game's camera where the phone was, and the pictures lie on top of each other.

## The steps
Clock: 20 minutes from the first command to the first baked place, without the thinking in between, then about 45 minutes of looking, playing and fixing. Tokens are estimates.

| Step | In | Out | Done by a script | Needed an eye | Tokens, roughly |
|---|---|---|---|---|---|
| 1. Sort | photos | upright small copies, contact sheets | conversion, positions, headings, lens (`mdls`, `sips`) | what is where, which photos matter | 25,000 |
| 2. Map | OpenStreetMap | footprints in metres, turned so the house stands square | all of it | choosing the house | 3,000 |
| 3. Read corners | 12 photos | about 100 points: "left edge of the garage door, top" | rulers drawn on crops | all of it | 20,000 |
| 4. Fit | points, phone data, known sizes | sizes, positions, true cameras, an error for each | all of it, 4 s a run | odd results: a misread corner stands out at once | 15,000 |
| 5. Build | the numbers | one Blender script, the whole place, dressed | geometry, bake, solids | writing it | 45,000 |
| 6. Compare | the fitted cameras | photo beside game, same view | the pictures | what is wrong | 8,000 a round, 5 rounds |
| 7. Play | the running game | dares, matches, losses, holes | the usual tools | which finding matters | 60,000 |

Reading the project's own code and notes first cost about as much as steps 1 to 5 together.

## How well the cameras matched
- **Reading error:** median 2 to 3 pixels in pictures 800 wide, or a third of a degree, over 12 photos and about 100 points. Everything over 9 pixels was a corner I had misread or two things I had taken for one
- **Phone position:** the fit moved cameras 1 to 5 m from where the phone said. One was 10 m off
- **Compass:** within 15 degrees for most pictures held level. Up to 75 off when the phone was tilted or upright: use it as a weak hint, never as truth
- **Lens:** the file says "14 mm" for the wide lens. The fit gave 15 (347 pixels at 800 wide). Same for all, so fit it once
- **Heights:** good to 10 to 20 cm where a door or step is in view. **Along the view** it is weaker: half a metre to a metre
- Known sizes that did the work: garage door 2.13 x 4.88 m, table-tennis table 1.525 m wide, the eye 1.5 m above the ground, concrete blocks 20 x 40 cm (counting courses gave the distance of a wall nothing else could)

## What failed, and why
- **My first guess of a wall was 6 m wrong.** It was in only two photos and I didn't fit it, I guessed from a corner of the map. Counting blocks and laying a line through four ground points put it right in five minutes. Fit everything the player can reach, first
- **scipy didn't load.** The solver is 25 lines of numpy instead: Levenberg-Marquardt with weights that forgive a few bad points
- **Ready-made sky pictures** had the wrong sun height or colour. A painted gradient with the sun where the clock says, and clouds cut from a ready-made sky, took one try
- **Snow has no features**, so nothing on the ground can be matched, and photogrammetry would have found nothing. Shadows of people, trees and fences help the eye but not the sum
- **A rock can't be built from corners.** It took four tries: rings with noise looked like cheese, then like a gem. What worked was laying one blanket of snow over it as a height field, as in the photo
- **A shader that doesn't compile draws nothing, without stopping the game.** Read the console before judging a picture
- **A floor made of many pieces leaks.** Balls fell through three slots. Put one deep slab under everything, fill houses with solid boxes, and shoot 5,000 balls at it

- **Kids walk in straight lines** from the far side of one door to the far side of the next. Seven tables, trees and posts stood on those lines. Walk one kid from every room to every other, by script, before calling a place done

## Making it look like the photos (second pass)
The first version was right in size and wrong in richness: "very low visual quality". Measured against Perugia, within 12 m of the player:

| | Perugia | first version | now |
|---|---|---|---|
| Baked light, dots a metre | 15.6 | 19.6 | 19 to 20 |
| Triangles a square metre | 12.6 | 13 to 17 | about 15, plus 5,000 painted cards |
| **Surface with a picture, bumps and gloss** | **about 95%** | **about 15%** | nearly all |
| Dots a metre in those pictures | 320 to 430 | none | 420 to 800 |

So more triangles or a sharper bake would not have helped. **Count the area that is one flat colour first.**

- **Develop the picture like the phone did** (`expo`, `sat`, `white`, `punch`, `ambient`, `snowlight` of a place, see `look()` in `render.js`). Write the game's film curve in Python, turn it round, and ask it which light gives the colour in the photo. The sky came out right the first time: read its colour at eight heights from photos with known cameras, and paint those. From 19 to 28 apart (CIE76) down to 2 or 3
- **Baked light can be tinted afterwards.** Walls in the shade are warm in a phone picture, snow in the shade is blue. One bake, two multipliers: one for snow, one for everything else
- **Pictures out of the photos:** straighten a patch, divide by a wide blur (that takes the light out), then quilt it (Efros and Freeman: pieces that overlap, cut along the least visible line, wrapped round so that it repeats). Bumps from fine and middle brightness. Good for stone, bark, block. Worth knowing: never let the same piece win twice in a row, mend snow and holes first, and bring the average to a light grey so that a tint decides the colour. A surface that is nearly even (stucco) is better made than cut: every speck repeats. A thing that has one face (a garage door) is one picture, straightened
- They load as `own:<name>` from `game/local/tex/`, so they stay as private as the photos
- **Boulders:** cut the wall into cells round scattered points, big ones low down, and make every cell the tight hull of a few points. They wedge like real ones. Rings with noise never did
- **Snow** is one shader on everything white (`render.js`) and one drawing of what happened to the ground (`tracks.js`): footprints and tyres pressed in as heights, bare ground as a mask whose edge the shader breaks up with noise. That gives sharp edges from 58 dots a metre. Snow that lies on something is one sheet over a height, and its edge dips below the surface so that no saw teeth show
- **Wet ground towards a low sun** turns into one pale mirror. Take most of the shine off
- **Trees need cards** (`twigs.js`): small painted sheets of twigs, fir or leaves. Real thin geometry cost 5 MB and looked worse
- **Blue sky light turns brown twigs purple.** Give thin things a warm tint
- Cars: a skin with shared corners over 25 slices. Loose faces each get their own scrap of light map and look like patchwork
- The first view counts: `look` and `start` of the place, chosen like a photo of the house

## Size: how it was wrong, and how it was found
Somebody who knew the place walked through and said "everything is significantly scaled down". They were right, for three reasons at once:

1. **One wrong "known size" bent everything.** The fit took the garage door for the common 2.13 m. It is 2.44 m. The camera height was a guess too (1.55 m; the person who held it is tall: 1.64). The fit cannot notice: cameras and house shrink together, and the picture still lies on top of the photo to 2 pixels. With tape on five things (door, window sill, window, awning, rock) and the map's outline held at the same time, everything agreed at once: door 5.5 x 2.44 m, which is a standard size, eyes at 1.64 m, outline within 3% of the map
2. **Heights don't fix distances along the ground.** A slope seen from its foot had the right height and two thirds of its length. One paced distance ("14 of my steps") settled it
3. **Life size feels small in a game.** The camera is wide and close behind somebody who runs 6 m/s and is drawn 1.79 m tall with a child's proportions. So the whole place is drawn 1.25 times life size: beside it the players stand like children of 1.43 m. One number (`BIG` in the builder, `SIZE` in `index.js`), with everything else in measured numbers. Pictures that show things of a certain size (bricks, blocks) grow with them; all others keep their dots a metre

**So, before fitting:** ask for two or three sizes from a tape, one paced distance, and one photo with a person of known height standing at a wall, with how far from the wall they stood. **After fitting:** free each known size in turn (`refit.py`) and see whether the others still agree. And put the player beside a door, a garage door and a table, and look.

## Snow
- `ice` (packed snow): bounce 0.90, grip 0.03. A ball keeps 94% of its speed along the ground (56% on concrete) and spin does a quarter of what it does on concrete. Bare patches are laid over it with `patches`: they are where throws work, and players find that out
- `powder` (deep): `stick` takes 80% of all movement at every touch, so a ball stops dead
- `digs` in a place names the surfaces that hide a ball (`game/js/dig.js`). Hold E to dig. Two to four scoops, never more than five. Nothing is saved, so nothing can be lost
- `from`, `leap` and `off` in a dare: thrown from a certain thing, thrown in the air, caught in the air after jumping from it

## What could be automated
| Step | Could be | How |
|---|---|---|
| Sort, map, sky, sun, comparison pictures | now | the scripts exist, they only need names instead of numbers typed in |
| Fit | now | the solver doesn't know what a house is. It takes named unknowns, points made of them, and where each was seen |
| Reading corners | mostly | an AI that sees well reads them at about 3 pixels. Ask for named things from a fixed list (door, eave, ridge, post, fence foot), show it the fit's misses, let it look again |
| Walls, roofs, fences, trees, cars from numbers | yes | one maker each, already written once. This is where the town maker's code should be used |
| Colours | half | sample wall, roof and wood in sun and in shade. The renderer still darkens them, so compare after a bake |
| Which thing is dear to somebody | no | ask. The favourite thing in this place was a rock that I had made knee-high and put in the wrong corner |

## Next for the first place made this way
- Hands that really go into the snow when digging. Now somebody kneels and snow flies, but the arms hang
- The neighbours are boxes from the map: right place, size and material, wrong faces

## Taking the photos next time
- Walk once round everything, a picture every 5 m, phone level, wide lens. Two or three known things in every picture
- Every corner of the house and both ends of every fence, each in at least three pictures
- For anything loved: four sides, and one with a person beside it
- One picture straight at a door or a garage door: that is the ruler

## Keeping it private
`game/local/` is in `.gitignore`. `index.js` there exports a list of places and `game/js/local.js` adds them to the game. Without the folder nothing happens, and it is only looked for on this computer. The Blender script, the photos and the fit stay in a private folder. Search what you are about to commit for the address, names, coordinates and photo names.

## What this and the town maker could share
The town maker reads a map and a style and makes a town of the same kind, with nobody looking. This reads photos and makes one certain place, with somebody looking all the time. Between them is the same middle: **a list of things with places and sizes**. The town maker already writes one (`data/<name>.recipe.json`: each house as place, height, colour, seed) and has a door for hand work (`towns/<name>.py`). Here it exists only as numbers inside a script.

**Proposal: one file, `<place>.scene.json`,** which anybody may fill in and only one builder reads:
```json
{ "frame": { "turn": -1.5, "sun": [213, 18.8], "snow": 0.08 },
  "things": [
    { "id": "h1", "kind": "house", "at": [0, 0], "size": [23.4, 9.3], "yaw": 0, "eave": 3.2, "ridge": 7.1, "wall": "stucco #bfb299", "from": "photo", "sure": 0.4 },
    { "id": "h7", "kind": "house", "at": [17, -20], "size": [17, 14], "yaw": -1.8, "from": "map", "sure": 1.5 },
    { "id": "rock", "kind": "rock", "at": [31.7, 2.3], "size": [1.6, 1.15, 1.3], "from": "hand", "name": "the big rock", "hero": 1, "make": "own/rock.py" } ],
  "ground": [ { "poly": [[0, 0], [9, 0], [9, 5]], "y": 0, "of": "concrete" } ],
  "rooms": {}, "doors": [], "photos": [ { "id": "p1", "cam": [0, 1.5, 9, 280, 2], "lens": 15, "seen": { "h1.ridge.e": [417, 45] } } ] }
```
- **Three sources, one rule:** every number says where it came from and how sure it is, in metres. A photo beats a map, a hand beats both. A second pass may only change what is less sure. So a town made from the map alone gets better every time somebody adds photos of one street
- **The town maker** fills in houses, streets and heights from the map, then rooms and toys. Its checks (`check.mjs`, `solid`, `holes`) run on anything built from the file
- **The photo step** adds `photos` with what was seen where. The fit reads `things` as its first guess and writes better numbers back
- **Hand work** is a `make`: a small script for one thing, which gets its place and size from the file. `hero` things are never moved by a repair
- **First thing to build:** `fit.py` with names out of this file, and the town maker's house maker reading `eave`, `ridge` and `wall`. The makers here (snow on any edge, fences on a slope, cars, bare trees, winter bushes, boulders) then move to a kit both can use
