# Snow: the snow house in our paint

Branch `swarm/snow`, on top of `swarm/both`. The place itself is `game/snowhouse/` as its makers left it: layout, sizes, objects, solids and dares are untouched. Only the look is ours. One line changed in its `index.js`: `arrive` is shorter, and somebody says it when you get there (`main.js`; any place may have one).

## How it works
- `game/js/paint/snow.js`: the snow. Colours are the tuning group Snow. White in the sun, a thin warm edge only along shadows, blue out of the sun. `packed(place, entry)` finds every solid that is ice (also through `skins`, minus deep-snow `patches`) and draws it pale ice blue with long gloss strokes: packed snow is slippery and must be seen. Bare ground is grey paving with a few large damp shapes and streaks where wheels went
- `game/js/tracks.js`: footprints, tyres, sledge, bare ground. Same commands as before (`bare tyre feet trample ridge done`). What comes out is shapes with one hard edge. `sprout()` puts grass on bare ground more than five metres from paving
- `game/js/twigs.js`: `cards` become firs of three to five big skirts with snow caps, tapered twigs, and hedges as clumps with snow on top. Short needles high on a wall are a wreath: they are left out, the ring stays
- `game/js/paint/drawn.js`: `OWN`, one colour for each `own:` picture (bark, block, boulder, door, sandstone, siding, stucco), and drawn lines for boards, blocks, bark and the garage door. An `own:` picture that is not listed there still loads and becomes its average colour; if the file is missing the place still loads, with a warning in the console
- `SKIES.winter` in `paint/sky.js`. New fields any sky may use: `round` (one clean sun disc), `clear` in `clouds` (degrees round the sun without a cloud), `halo`, `snowlight` and `snowTint` (light thrown back up from the ground: things out of the sun keep their own colour). `snowlight` is 0 everywhere else, so other towns do not change

## Their `render.js`, piece by piece
| Theirs | Now |
|---|---|
| `filesOf()`, places in a folder of their own | taken |
| `growTwigs(d.cards)`, tracks slots, `linen` | taken, drawn our way |
| `own:` pictures | the name is kept, the photograph is not loaded for the seven names above |
| Snow shader, glints, `glitter()` | replaced by `paint/snow.js`; `glitter()` still exists and adds nothing |
| `look()` | the call stays. Of its numbers only `expo` counts, and the winter sky brings its own. `white punch ambient snowlight sat` are ignored |
| Photo sky | replaced by the painted one |
| Baked light picture | kept, only for "is it closed in here" |
| The dark cones inside the firs | taken out while loading (`without()`), the new firs are solid |
| `glassy` (a room behind every window), `wet2` puddles, swaying linen | left out. Windows are flat dark glass |

## Not used any more
`game/snowhouse/tex/*` and `sky_snowhouse.jpg`. Not deleted: whoever owns the place should say so.

## By hand, for another place like this
A colour for each new `own:` name; what is `ice`; baked dirt in vertex colours of pale plaster (`flat()` in `render.js`).

## Measured
See the end of this page for tests. Pictures: `node tools/look.mjs tools/scenes/snow.mjs` (`ONLY=start,drive,throw` picks). It also says how bright each picture is: the average is .50 to .72, and 1 to 12 % is nearly white.
- Draws, standing, three people: 148 to 154
- Shimmer (`light-shimmer` with three spots in this place, 1920x1080): 0.95 on average, worst 1.73 walking on the terrace. Limit 2.6
- Bangkok, Perugia, the chapel and both Valparaísos load and look as before

## For the big Valparaíso (`game/data/valparaiso.json`)
Tried with their town as it is, standing on roofs and looking over the whole of it. The paint holds: houses far away stay flat clean shapes, windows stay readable.
- **Haze**: with our numbers the hill goes dull olive from about 50 m. Give the town a sky of its own: `{ ...SKIES.gold, haze: 0.45, hazeNear: '#5f6f86', hazeFar: '#b4cbdc', reach: 75 }`. For more colour and less depth leave `hazeNear` and `hazeFar` out
- **Shadows**: crisp ones reach 17 m round a point just ahead of the player, coarser ones 60 m each way. `reach` in a sky sets the second number. The town is 65 by 98 m, so 60 leaves the far end without cast shadows; you can hardly see it, because faces out of the sun are dark anyway. 75 covers it nearly all, outlines get a quarter coarser. More than 90 is not worth it
- **Cost**: 503 to 584 draws for the old geometry without people or ball, 5 to 11 more at 85 m. That is far over 300. It comes from the number of separate meshes, not from the shadows' reach. The redrawn town should be merged by material and by block, and what is on the far hill should have `castShadow = false`
- **Sea**: `kind: 'water'` is finished in the shader and calms down with distance. One large plane is enough

## Side and planting (`tools/snowhouse/side.mjs`)
Flag, side window with the sign and the dartboard, gate post, arbour with old vines, planting front and back. Close pictures: `node tools/look.mjs tools/scenes/snowside.mjs --out previews/run/side` (`ONLY=flag,sign` picks).
- Material `banner` (in `render.js`): small painted things. The second number of `uv` says how freely a corner moves in the wind, 0 is nailed down. Only the picture moves, up to 6 cm; balls bounce off the still shape. One draw for all of them
- `bare(..., { firm })` in `plants.mjs`: down to which fork a bare shrub is solid, 0 is every twig
- The old window left a real hole in the wall. It is closed again, in the colour of that wall

## Front and patio (`tools/snowhouse/front.mjs`, `patio.mjs`)
`node tools/snowhouse/build.mjs && node assets-src/holds.mjs snowhouse` makes the place from the file its makers left in git, minus what was wrong, plus new parts. Order: front, patio, side. Never edit the JSON.
- Patio: old furniture is lifted out first (`clear`), the old steps, slope, roof, balcony and hill go, the new ones come, the furniture is set down at its measured place (`furnish`)
- The sledding hill runs beside the kerb along the fence. `hill(x)` is its height for picture, solid and fence alike: 1.83 m high as before
- A part with a dot in its name (`pergola.roof`) must be given as `p` with the plain surface `pergola`, or no dare can find it. What a dare aims at needs `aim: 1`
- The lofts are filled with solid boxes nobody sees: empty spaces behind walls count as invisible walls in `solid.test`
- The dogs' yard leaves out the steep bank at the corner of the lower slab (`dogs-config.js`): a dog on its way over it touched the edge
- `map.test.mjs` cannot run here: it needs a map document, and this place is a file
- Stucco on the house: `K_STUCCO` in `paint/glsl.js`, only on `own:stucco`. After how others paint plaster (Devidal's stylized plaster, the plaster after Spirited Away on 80.lv): the wall stays almost one colour, the texture is overlapping swipes of a trowel, each one flat tone with one crisp edge that runs out on the other side, light ones warm, dark ones towards lilac, in groups with calm wall between. Soft patches read as clouds, single ridges as hairs: both tried. The lips go first with distance, then the swipes. Pictures: `tools/scenes/stucco.mjs`
