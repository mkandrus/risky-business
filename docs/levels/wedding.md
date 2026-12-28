# Tandrus Day: the wedding at the snow house

The snow house at the end of August. Place `wedding`, a version of the snow house and not a town of its own: how that works is in `house.md`, "Two seasons". All of it stands: patio, lawn, garden, front, tent, the people and what there is to play.

## How it is put together
| File | What |
|---|---|
| `game/wedding/plan.js` | **every number**, in metres of the game. `ground(x, z)`, `BEDS`, `FREE`, trees, posts, fences |
| `game/wedding/parts/<name>.js` | the parts: `garden patio flags lawn lower front`, `people` (who), `play` (dares, ways to lose a ball). Each gives `items`, `surf`, `signs`, `falls`, `life`: see the head of `parts/index.js` |
| `game/wedding/kit/index.js` | the toolbox, one import for everything. Every file in `kit/` says in its head how it is used |
| `base/ground.js`, `base/trees.js` | grass, paving, mulch with edging; trees and shrubs in leaf |
| `wedding.json` | house, porch, pergola, fences, neighbours. **Never by hand:** `node tools/wedding/build.mjs && node assets-src/holds.mjs wedding`. It takes the snow house and leaves out winter; `goes()` there says what |
| `place.js`, `show.js`, `sky.js`, `index.js` | joins it all; draws it; the light; rules and words |

A new maker that others can use goes into a **new** file in `kit/` with one line in `kit/index.js`.

## The plan (metres; x to the right, z down the page, y up)
```
 z -44 ............ round end of the street, middle (-14.2, -37.8), radius 16.7
 z -20  START (-12.6, -20.5)      pavement
        driveway x -16.6..-8.8    birch bed      door bed
 z -14  hoop      porch bed   path  steps up      |fence
 z -10  garage doors  | PORCH y 1.46, x -6.5..1.9 |  grass walk, z -10.5..-6.2
        x -15.8 ------ HOUSE ------ x 15.8  ARBOUR (17.2, -8.3): the way in
        side path                    | box | box |       . FENCE (26.5, -5) .
 z 5.8  -------------------- house wall ---+ house bed       fence bed     .
        ping-pong   balcony  steps  | PATIO        MAPLE                (41.9, 4.1)
        y -1.42     x 2..9          | x 6.75..17   (18.1, 6.7)     LAWN   GATE (42.3, 6.8)
 z 13.6 slope to    STAIRS x 0.2..3.2 z 13.6       DARK (18.9, 13.6)       wall bed
        LOWER YARD  roses bed       | kerb z 19.5           fire (34.65, 18.5)  ROCK (40, 20.2)
        y -2.29     swings, slide   | RAMP z 18..22.7, x 2..16.5     south bed
 z 22.6 poplars bed ------------------------- stone wall z 22.4 ---- x 42.3
        x -21.9                                x 17
```
- **Height:** street, lawn, patio 0. Lower yard `LOW` -2.29, ping-pong slab `PAD` -1.42. Slopes and the front garden (0 to 0.6): ask `ground(x, z)`. Beds lie `BED` 0.04 higher. The two boxes: earth at 0.31, rim 0.35. House steps and porch are higher than `ground` says: `STEPS`
- **Patio** corners: (6.8, 5.8) (17, 5.8) (17, 19.5) (10.8, 19.3) (7.6, 14.2) (6.8, 13.2). **Pergola posts:** (9.2, 7.4) (17, 7.5) (16.7, 13.7) (8.7, 13.7). Beams from 3.75, flat roof on top 4.4. Its string of bulbs hangs at 3.3 to 3.6
- **Beds** (`BEDS.<name>` is the ring, `FRONTS` the side with stones), x, z, square metres: `fence` 25.8..41.6, -4.9..5.7, 39 · `wall` 40.2..42.1, 8.3..16.2, 12 · `south` 18.4..35.5, 20.3..22.2, 27 · `house` 16.9..22.7, -4.6..5.3, 22 round the `BOXES` (17..20.2, z -5.6..-1.4 and -0.2..4.4) · `roses` 2.6..10.7, 14.5..19.2, 22 with the bird bath at (6.8, 16.4) · `corner` 2.2..6.6, 11.3..12.7, 4 · `poplars` -21..-1.9, 19.8..22.6, 42 · `west` -21.8..-19.9, 13.4..22.6, 13 · `shrub` -0.7..2, 11.2..12.6, 3 · `porch` -8..-1.2, -15.1..-10.3, 25 · `birch` -1.5..3.6, -18.6..-15.6, 12 · `door` 2.4..5.4, -11.1..-8.1, 7, flush at the house: the lawn beside it is open to the wooden gate (7.45, -9.4) · the grass walk has `shady` along the wall 8.2..15.6, -7.2..-6.2 and `row` along the fence 8.1..15.7, -10.5..-9.4, with 2.1 m of grass between them
- **There already:** lattice (16.7, 0), iron trellis (15, 6), plant stand (16.3, 5), wall clock, big blue pot (18.5, 8.1), blue benches (12..16.7, 18.2), fire set round (34.65, 18.5) (sofa, armchairs, square table) with 0.65 m to the jumping rock (40, 20.2), the old leaning tree behind the rock (41.55, 21.65), swings x -11.6..-7.3 and play tower to -4.5, z 15.6..19.3, slide, ping-pong, pots on the house steps
- **Not there:** patio furniture, the long table and the parasol. The doors and the van work as in the snow (`gates`)
- **Moved on purpose:** the two banner trees. In winter one tree stands in front of the middle of the pergola; that day they stood left and right of it

## What must stay free
`FREE`: about 6 x 6 m each with nothing standing in it and nothing lower than 3.4 m: patio x 9.9..15.9 z 7.5..13.5 (only the house's own bulbs), lawn 22.5..29.5 / 4.5..11.5, lower yard -4..1.4 / 14..19.8 (between stairs and swings), driveway. Also free: the ways through `doors` in `index.js` (`terrace` to `lawn` at z 10.8).

## Adding things
- **A thing:** `piece('lawn table 2', [x, 0, z], degrees, (out) => { clothTable(out, [2.5, 1.15, 0.99], 'gingham teal'); })`. Everything in the kit is drawn and solid at once. What has no shape gets one by itself, without names: give yours a surface
- **A name:** in `surf` of your part `cake: { label: 'the wedding cake', mat: 'cloth', call: true, risk: 4 }`, and `s: 'cake'` on the shape, or `{ surf: 'cake' }` for a whole piece. No two names with the same label. Materials: `MATS` in `js/physics.js`
- **Something to land in:** `out.hard({ t: 'cup', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s: 'jar' })`
- **A dare, a way to lose a ball:** `parts/play.js`.
- **Something that moves:** `export const life = (L) => { const g = L.put((out) => ..., [x, y, z]); L.each((dt, t) => (g.rotation.y = ...)); }`. Only drawn: give it a still shape in `items`
- **A picture:** `signs: { menu: { w, h, k, draw(x, W, H) } }` in your part, then `const sign = signs(own)`. All signs share one sheet of 2048 dots
- **Sines:** from the kit, never `Math.sin`. `engines.test.mjs` checks these folders

## Who is there
The game's own cast, everybody once, and Cousin Luke; nobody invented: `guest(id, {...})` in `parts/people.js`. More at the end of this file. Whoever is one of the kids in the street (you, a friend, the two who come along) is not also standing there: `gone` in `js/locals.js`.

**What one costs:** 23,000 to 39,000 triangles, 4 draws (and once more for the shadow), 0.01 ms of program. With 16 people (three away) on the lawn at 2048 x 1536 on the owner's Mac: 2.6 ms a picture against 2.4 without. That is a fast computer.
**What keeps it cheap:** `Locals.step` moves everybody each picture within 16 m, every second one to 34 m, every fourth beyond, every twelfth behind you. Phones also get rougher bodies from 2.8 m and 6 m on (`lod.js`) and nobody beyond 38 m. **So spread them out** over patio, lawn and lower yard: twelve in one view is 0.4M triangles. 

## Floor and light
- `grass` (new, e 0.7): a ball comes back to a good third of its height and slows down. A lawn is the soft floor of this place, but `cloth` (0.42) or `snow` kills a throw, and then half the map would be useless for HORSE. `mulch` (0.4): one tired hop. Patio, drive, paths: `stone` and `pave` through `patches`
- Sun from behind the patio at 33 degrees, so shadows of leaves lie over the lawn towards the camera. `snowlight` in `sky.js` keeps things out of the sun in their own colour: without it the garden was plum and black

## Run, look, check
`PORT=5240 node serve.mjs`, then in the console at `http://127.0.0.1:5240/`:
```js
const m = await import('/review-boot.js'); await m.go('wedding', []);
await import('/town-shots.js'); await shots('w', [[28, 1.6, 10.5, 15, 2.4, 9.4, 58], [14.5, 1.9, 11, 34, 1.2, 6, 62], [8.6, 2, 13.9, -6, -1.2, 13.5, 64], [-12.6, 1.9, -24, -10, 3, -8, 62]], { w: 640, h: 400, cols: 2 }) // previews/review/w.jpg
```
| Check | Now |
|---|---|
| `node assets-src/solid.test.mjs wedding` | 0.01% not solid, 0.64% invisible |
| `node assets-src/call.test.mjs wedding` | everything can be called, 230 names |
| `node tools/level.mjs wedding 16 40` | FALL 0, HOLE 0, PINCH 0. FLOOR 31: people on cloth, shrubs and cushions, which the tool doesn't see. FIGHT 161: nearly all in the old house, so the command ends with 1 |
| `node assets-src/engines.test.mjs wedding` | the same in Safari and Chrome |
| `node assets-src/dares.mjs wedding 300` | all 16 work. Off the maple into the blue pot is the hardest (2 of 1000) |
| `node assets-src/losses.mjs wedding 100` | see the end of this file |

**Triangles** in view from the lawn to the patio: about 215,000 for the place, the rest of 470,000 is people and dogs. One flower is 24 (`cover`) to 280 triangles (`rose`), most about 130: a thousand in view is 130,000. Plan for 2,000 to 3,000 in the whole garden, not more, and use `grass`, `cover`, `hosta` and shrubs with `blooms` to fill.

## The patio and what hangs over the party (`parts/patio.js`, `parts/flags.js`)
- **Banner:** 17 cards on a string just on the lawn side of the two trees, x about 19, y 3.0 to 3.6, read from the lawn. Its backs are plain colours. Names: the banner, its H, T, Y and a leaf
- **Flags:** `flags()` in `flags.js` sews 32 cloths (the kit's prints and the big patterns), about 690 pennants. Six long lines over the lawn; the longest ends in the old leaning tree by the jumping rock. Over `FREE.lawn` and `FREE.patio` nothing hangs below 3.4 m
- **Dessert table** x 16.4, three tables at z 9.05, 12.4, 15.1. The gaps are the way through at z 10.8 and the pergola post. **DJ** x 7.4 to 9.8, z 8 to 12.4. **Dinner table and parasol** at (13.2, 16)
- **To land in**, no dare uses them yet: `spoons`, `whitecake` (inside its red rim), `galvbin`
- The speaker has the liveliest material there is (`marble`); there is no springier one. Only its cones, a small lamp and a mark on the platter move

## The upper lawn (parts/lawn.js)
Five big tables (red gingham, the pink runner, the patchwork, the sari stripe, the far gingham), mixed chairs, five mosaic tables with pictures, 18 quilts in eight cloths in five islands with cushions and trays, the low checked table and the yellow stool, two benches and the wicker cube under the banner, the fire corner's dressing round `FIRE` (it must match where `tools/wedding/build.mjs` puts the sofas), the drinks table with both jars and cards, and the photo line (`parts/lawn-prints.js`, 45 drawn pictures). To land in: the two juice jars (the juice is sticky), the upturned hat, the basket. The quilts may reach into `FREE.lawn`: they are flat. `level.mjs` counts people standing on cloth table tops and cushions as FLOOR, because it does not see cloth.

## The lower yard and the front (parts/lower.js, parts/front.js)
- **Mushroom tent:** middle (-15.25, 16.2) on the lawn behind the swings, stem 2.4 m, cap 2.72 m (5.4 across), tip 3.6, room for six, groundsheet and rugs on the grass, door towards the stairs (125 degrees), fairy lights over the tip and along the edge. `FREE.lower` lies on the other side of the swings
- Cap, frill, stem (four pieces) and curtain are `loose` pieces: the camera goes through them and they fade in front of it. People do not walk through them
- **Materials:** `kit/soft.js` adds `canopy` (high quiet bounce) and `plush` (a ball stops) to `MATS`
- **To land in:** `softbasket`, `chalkbucket`, `drinktub`, `wateringcan`. **Worth aiming at, for dares:** `bigspot`, `tentcap`, `hula`, `arrowsign`, `bluehydrangea`, `gnomecake`
- **Triangles** (without the painted leaves): lower about 16,000, front about 45,000

## Lorelie's garden (`parts/garden.js`, `parts/garden/`)
| File | What |
|---|---|
| `roses.js` | the way from the patio down to the lower yard: concrete path (drawn in `base/ground.js`, z 12.93 to 14.44), the bird bath at (6.25, 15.35), 28 tall roses of nine sorts, silver lavender, flat stones, the round shrub on the other side |
| `planters.js` | the two boxes, the bed round them, pots, the lattice |
| `fence.js` | the long bed. `F(t, d)`: t metres along the fence, d in front of it. Rust streaks, cap board and post caps on the old boards |
| `arbour.js` `right.js` `lower.js` | arbour with vine, globes and lantern, the bench beside it · arch over the gate, wall bed, laurels, round the jumping rock · along the fence of the lower yard, foot of the rocks |
| `walk.js` | the grass walk beside the house: hydrangeas, hostas, ferns at the wall, flowers between the conifers at the fence |
| `small.js` | things to find, butterflies and bees, and `lighten()`: from 7 m on a kind is drawn without its finest parts, petals and husks not beyond 18 m |
| `tools.js` | `pot`, `potted`, `slab`, `label` (a name for a new label: `NAMES`) |
| `kit/plants.js` | the plants: `clump`, `sprigs`, `climber`, `leafy`, and about 35 kinds. Nine of them roses: a new sort is one line in `ROSES` |

- **Where Lorelie can stand** (about 1 x 1 m, nothing grows there): at the planters **x 21.2, z -0.8**, looking to -x, at the boxes; at the roses **x 7.45, z 15.3**, looking to (-0.8, 0.6), at bird bath and roses
- **Free for the photo line:** the fence from x 28 to 33. Nothing on the boards, nothing in front higher than 0.8 m but one pot at (33.3, 0.3)
- **Balls:** flowers have a soft drum up to two thirds of their height, people walk through. A ball stays lying in a rose bush (at 0.8 m), in the bird bath (two bowls), in the watering can, in the big white rose of Sharon. A dare could use `into: 'bath'`, `'roses'` or `'can2'`
- **Price:** 260,000 triangles of plants in the whole map, up to 210,000 in the widest view (from the lower yard up through everything), 60,000 to 120,000 in most
- The fences are weathered in `tools/wedding/build.mjs` (`OLD`). It also carries the fire set, the arbour's timber and the playset to where they stood that day (`P.put`), and leaves out the bare vine

## The people and what there is to play (`parts/people.js`, `parts/play.js`)
| Where | Who |
|---|---|
| Garden | **Lorelie**, whose garden it is. At the planters, then through under the banner to the roses, then along the long bed: one round is about three minutes. Bends down, looks closely, a watering can in her hand |
| By the banner | **Mckane and Joice**, facing the guests. Either makes sense alone. Kat and Jon on the bench behind them |
| Patio | **Cousin Luke** behind the DJ table, Suja, Avi and Kieran dancing, Bella at the desserts. Sam and Zach dance on the house side: the middle of the floor stays free |
| Lawn | Asher and Freya on the strawberry quilt, Mar and Ivy at the photo line, Tom at the juice, Amy and Scott talking between the juice and the gate, Jade and Robert on the quilts under the old tree, Lou and Harry on the two sofas by the fire |
| Lower yard | Dax and Peri throw a ball to each other (drawn only: `life`), Zoya in the mushroom tent |
| Front | Tristan on the porch steps |

- **Cousin Luke** (`js/cast/luke.js`) is in `CAST` now. When he is being played, the DJ table stands alone
- **New words for people in towns** (above `LOCALS` in `js/locals.js`): `strolls` with a list of corners in `to`, `stoop`, `floor` with the clip `cross`, `soft`, `nods`, `holds`. Online nobody walks: Lorelie is back at her planters as soon as a room begins
- **Sitting:** `at` 0.45 below the seat. Benches with a cushion 0.7, sofas 0.61, and on a sofa 0.5 in front of the cushions at its back, or the legs go through it
- **Sixteen dares,** `w1` to `w16`. `dares.mjs` now also tries `posts` for a dare no spot can do. `into: 'bath'` cannot work, the bowl is too flat: that dare counts a touch
- **Losing a ball:** the juice jars, the roses, the big white bush, deep in the big beds (more than half a metre behind the stones), next door, the window wells. `losses.mjs` counts what lies next door as well. Nobody catches: 1 to 5% in the middle of patio and lawn, 6 to 20% near the beds and in the lower yard, 25 to 30% at the far end of the street, none in the tent. Lorelie, Tom and the neighbour bring them back
- **Speed** on the owner's Mac at 1966 x 1475 with everybody there: lawn 12.6 ms a picture, widest view 12.7, patio 10, about 1.5 million triangles with shadows. **A phone** (`?detail=light`): three of five flowers, no ground cover beyond 16 m, plants go rough at half the distance, cloth patterns at half size, nobody beyond 38 m. The lawn is then 1.1 million. Not tried on a real phone

## Grandma's backyard flowers and backdoor pot scenes (`kit/grandma-flowers.js`, `parts/garden/grandma.js`, `parts/garden/potscenes.js`)
- **Flowers:** 13 lightweight kinds (lantana, black-and-blue salvia, calendula, double meringue/pompom and scarlet coneflowers, lime-and-violet veined petunias, bicolor collarette dahlia, gold coreopsis, heuchera, columbine, squill, hens-and-chicks), 194 instances (~23,000 triangles total, ~18,000 past 7 m via `lighten()`). Six new callable names (`lantana`, `blackblue`, `calendula`, `petunia`, `dahlia`, `coralbell`).
- **Backdoor step pot scenes:** 6 low-poly miniature scenes (2,927 triangles total) set into the existing step pots: thatched tower & blue-roof treehouse, treehouse village & red dragon, frosted greenhouse & chicken coop, stone fairy castle & geode grotto, stump cottage & woodland spirits, and boot cottage & homestead. All use `airy: 1` colliders so balls bounce and can call them by name without snagging players.
- **Collision & patio floor fixes:** `tools/wedding/build.mjs` strips leftover snowhouse ghost colliders (patio slats in front of the DJ, fir trunks at the wooden gate and east wall, front birch core, west-path planter); `index.js` uses `weddingWalk` so the front lawn is open up to the fence and gate; `place.js` marks hanging flags, garlands, chimes, swing chains, and canopy leaves `airy`; `base/ground.js` adds a watertight patio floor collider under `S(G.FLOOR)` and `parts/patio.js` gives patio herb bowls solid cylinder colliders so nobody can fall under the map.
