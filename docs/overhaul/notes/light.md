# Light: the paint, the sky, the leaves and the finish

Files: `game/js/paint.js`, `game/js/render.js`, `game/js/paint/*`, `tools/scenes/light*.mjs`. No shared file was touched.

## Using it
- `paint({ color, kind, ... })` from `paint.js`. Kinds: `wall ground leaf skin cloth hair metal glass water glow prop`. The colour you give is the colour **in the sun**; shade becomes another hue. Extras: `stroke gloss wet metal drift rim slab crease glow` (see the top of the file). Vertex colours, skinning, instancing and an optional float attribute `ao` (0 dark, 1 open) all work
- `plant([{ kind: 'bush'|'tree'|'pine'|'grass'|'vine', at, size, color, seed }])` from `paint/foliage.js` returns a Group; `.dispose()` frees it
- `R.setSky('gold'|'noon'|'night'|'inside' | {...json})`. JSON fields are in `SKIES` in `paint/sky.js`. `rich` (0..1) sets how deep the middle tones sit
- `R.setGrade({ sat, contrast, lift, exposure, tint, vignette, streaks, impact, impactColors, center, in, hold, out })`. Fades by itself, returns `{ stop() }`
- Writing your own shader? `LIGHT` in `paint/glsl.js` plus the uniforms `L` in `paint/light.js` give the same sun, shade and haze
- Flat effects in the scene that must be seen in an exact colour: `R.ink('#f2552c')` gives the colour to draw. It undoes the grade of the last pass (`mix` in `render.js`, kept in step with `paint/post.js` by hand). `tools/scenes/ink.mjs` reads the colours back from the screen: every colour of the palette within 8 of 255. Its coral tile lies under the aiming ring and reads as mint; that is the test, not the colour. The throw effects use it
- Live tuning groups: Light, Brush, Air and distance, Finish, and the shade colours

## The clean look (the player's rule: calm, no grain, nothing that crawls)
Every border comes from one smooth step. Nothing in the paint may break it up again.
- Shadows go through a wide smooth filter (`rbPcf`) and are cut at the middle: one clean outline, and holes and splinters smaller than the filter vanish. Both sides of a surface cast (`shadowSide`), or light leaks out in a comb under ledges
- Walls and floors have at most one second tone, very close, in patches metres wide (`drift`, 0 = none). It fades out before it gets small. The shade is looked up from the plain colour and gets the same faint tint afterwards: looked up with the tint, a patch you hardly see in the sun turned hot pink in the shade
- Tones on a form only a few pixels wide melt into one (`calm` in `rbPaint`)
- Wires, rails, bars, painted lines: `slim(geometry)` from `paint/slim.js` takes them out of a merged geometry; draw them with `paint({ thin: true })`. Never thinner than 1.5 pixels, they fade instead. Give them `castShadow = false`. Loose flakes are dropped. With a four-number vertex colour it also marks sills and frames
- `paint({ trim: true })`: the shaded side is a darker shade of the thing's own colour, not violet
- Last pass (`calm` in `paint/post.js`): shade strips under about 6 pixels take the colour of their neighbour, small shadows lose a third of their colour. Painted surfaces tell it what is shade through the alpha of the picture (1 to .75, skin .5 to .25). Your own shader should write alpha 1
- After the bend, `smoothF` smooths what stairs are left. Resolution never goes below 0.75. No sharpening, no grain
- Proof: `tools/scenes/light-shimmer.mjs`, one number for how much the picture crawls while you turn and walk. Numbers under "Measured"
- Any test that moves the camera itself must first stop the game with `game.frame = () => {}`. Otherwise the game puts the camera back behind the player between two frames. The shimmer test and the first film were wrong because of this

## What was taken from Woon, and where to turn it
- Skin in shade is rose, one step from the lit skin, in sun a pale butter slab: tuning group Skin (`T.skin.light, tan, dark, slab, touch, sun`). It only affects `kind: 'skin'`, and only skin-coloured pixels. Six tones side by side: `tools/scenes/light-skin.mjs`. Double-sided skin (the drawn features of a face) is lit as if it faces you, whichever way its triangles are wound: the mirrored eye is wound the other way
- Shiny things (`gloss`) turn pink on top. Hair has none: haircuts have their shine drawn on as strands, and a ring over that looked like pale patches
- The short dark red line under chins, sleeves and hems is made in `paint/post.js` (`under`) from depth, on skin only, directly below something hanging 2 to 9 cm in front, up to 8 m. It is not an outline. Strength: `T.grade.touch`. Skin geometry can also draw it with `ao` = 0

## For the map
- Leaves: `plant()` in `paint/foliage.js`: smooth lumps with leaf shapes round the rim. `far: 1` for plants nobody walks up to (a quarter of the triangles)
- Plaza floor: `#d9b8a2`, agreed with map
- Shade colour of any colour: `shadeOf(hexToLinear)` in `paint/palette.js` (`hex()` and `toHex()` are next to it). The swatches are `PAIRS`
- Contact and cast shadow for your own shader: `rbOver`, `rbSun`, `rbShade`, `rbHaze` in `LIGHT`, `paint/glsl.js`
- Only things with `castShadow` count, for both the sun and the dark under things

## Old materials
Every MeshStandard/Physical/Lambert/Phong/Toon material is painted by itself. Photo textures are averaged to one colour when they load; drawn art (murals, signs, prints) is kept. This works by accessors on three's material prototypes in `paint.js`, so **a three.js upgrade must be checked against it**.

## To connect
- Map: call `R.setSky(doc.sky)` on load; use `plant()` and `ao`
- Body: `paint({ kind: 'skin' | 'cloth' | 'hair' })`
- Throw effects: `R.setGrade`. Two-tone impact also draws faint rays from `center`
- Ball and gacha: `R.cube` is now a still picture, retaken after 7 m of walking
- The sun's position is set by `paint/shadows.js` on every render. Setting `R.sun.position` elsewhere does nothing; use the sky's `sun`

## Draws
- Every frame: the eye and the near sun. At most one more picture per frame: the shadows from above (every second frame), or the far sun (after 24 m, a new sun, and five times after loading), or one side of the ball's mirror (after the ball moved 7 m)
- People are left out of the far sun's picture: it is kept for minutes, and their shadow would stay behind

| Valparaíso, new town | draws |
|---|---|
| Four old people in view, standing | 237 and 324 in turn |
| Four approved people (`swarm/face`), standing | 163 and 212 in turn, 239 when the far sun is retaken |
| A throw with the three old people, before | middle 291, worst 416 |
| The same now | middle 297, worst 354 (369 in `throwfx-check`) |

The goal is 300. Standing with the approved people is under it. A throw with the old people is not, for short moments; an old body is about 12 pieces, an approved one 4. A throw with approved people has not been measured: they are not in the game yet.

## Measured (23 December, RTX 3060 laptop, other programs running)
- Shimmer, average of six moves, lower is calmer, limit 2.6. Old square: before the paint 5.06, first paint 1.78, now 1.09. New town: 1.69. That is with the ground spot of the test moved, because the player stood right in front of the lens there; at the old spot the average was 2.09 and that one walk 4.78
- Numbers in older messages (2.21, 3.16, 6.18) came from a broken test: do not compare with them
- A frame at 1920x1080 in the new town with four people on screen. Middle values of two runs, the second on a calmer machine and on the version joined with swarm/integrate (65910fd). Old people: graphics card 10.2 and 6.6 ms, processor 14.0 and 8.4. Approved people: graphics card 6.6 and 4.9, processor 10.6 and 5.8
- Old square, three people, three runs each, middle: graphics card 21 to 22 ms before the paint, 9 to 16 after; processor 26 to 28 before, 9 to 18 after
- Approved heads in this paint, five people, in the sun, half in it and in the shade: skin in every tone, nobody neon, both eyes alike

## Weak spots
- Old trousers (the green ones, and the jeans a little) still get dark spots at the knees when lit from the front: folds in the old geometry that turn just out of the sun. The clothes on `swarm/face` do not have them
- Close up (1.5 m) the shadow of the chin on a shirt has a soft edge
- The chapel is the slowest place for the graphics card: 44 ms in `light-map` on a busy machine, against 15 to 25 in the towns. One run, cause not looked for
- Compiling: about 38 painted programs, roughly 0.4 s each on a loaded machine. First load can take 40 s or more there
- Old maps are over the triangle budget (1.0 to 2.6 million against 700k). They were before; the new map must fix it
- Old towns: loose leaf cards become clumps when the place loads (`gather`), which is only a likeness
- Thin things, flags and leaves cast no shadow, on purpose: theirs were dashes and spots

## Next
- When the approved people play in the game: count the draws of a throw again. The test that broke the peak down by pass was a scratch script; `throwfx-check` prints the lowest and highest count
- `game/js/ui/figure.js` has its own hair material without gloss. The paint does that by itself now, so it can go
- `tools/scenes/ink.mjs`: move the board a little so the aiming ring is not over the coral tile
