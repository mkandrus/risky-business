# Clothes, hair and body shapes of the cast

One person is one file, `game/js/cast/pNN.js`. This work owns `hair`, `body` (not the skin colour) and `wear`. The faces belong to `face.js` and are approved: leave them.

## Make and look
- `node tools/body/add.js <pieces>` sculpts only those and adds them to `people.bin`, leaving every other piece as it is. `bake.js` sculpts from today's sources, which no longer give quite the packed pieces of some older clothes
- A top may print a private drawing (`print: 'private'`), from `game/art/`, which is not in git. Without the file the top is plain (`prints.js`)
- `node tools/body/bake.js [pieces]` sculpts pieces and packs `game/data/body/people.bin`. Without names: all of them, about three minutes
- `node tools/body/view.js out.png turn|row|pose p01 p02`. `BLACK=1` draws only the shapes: no two people may look alike there
- `node tools/body/poke.js p01 [--save dir]`: skin where cloth should be, shirt through hair. `SHORT` and `VEE` at the top must know a new short sleeve or open neck
- `node tools/look.mjs tools/scenes/cast.mjs --out previews/look`: everybody in the street, in the game's own light, with their triangles

## Where things are
- `tools/body/parts/jackets.js`: every jacket worn open, made with the shirt inside it. `outfit()` makes up to four pieces, so each edge is a real edge: `name`, `name-in`, `name-co`, `name-bits`. List the last three under `more` in `wardrobe.js`
- `tops.js`, `bottoms.js`, `shoes.js`, `extras.js`, `hair.js` (`cut` for short hair, `mane` for long)
- Drawings: `game/js/body/prints.js`. The horse, the number nine and the badge are our own. Keep it so: no team's logo or lettering
- A hat leaves out every hair area whose name starts with `crown`. `crownroot` (only `pixie`) is painted in `hair.root`, like `root`
- `backflow` is made for the cap: flat where the band sits, thicker only below it. `beard-sideburns` has the hair's own light and, without a colour of its own, the hair's colour
- Long hair has to know the shirt under it: `thick: 'name of the top'` in `mane()`. Change somebody's top and their hair must be baked again

## Other proportions
- `look.body.limbs` in the cast file: `'baby'` (see `BUILDS` in `game/js/body/rig.js`) or numbers, each a part of the shared length: `leg`, `arm`, `trunk`, `hand`, and more
- Everything is still drawn on the one shared body; `build()` moves corners and bones afterwards
- The animator reads `body.rest`, one place per bone. It is undefined for people with the shared lengths. The larger head is not in it: that is `body.look.head`
- The anchors on the romper are drawn stretched so that they are right on the short legs. They read `BUILDS.baby`

- `face.chinSize` (0; p12: -0.15) changes only the chin, from the lower lip down
- Small faces have their own noses: `baby` (p14) and `child` (p07), under 1 cm of reach where a grown-up's `button` has 2. With them the blush has a soft rim. The face shape `baby` also gives the profile: full forehead, dip between the eyes, chin set back, cheeks out to the sides and not forward, or they hide the nose from the side
- `hair.ends` (a colour) dyes the ends of long hair; plum where a lock begins to turn and a light tone at the tips are worked out from it. The locks run through the border: with one edge at one height it looked like a scarf. Only `shag` has the drawing for it; another haircut needs its own `ends` in `tools/body/parts/hair.js`. p12 is she/her: brown hair, purple ends all the way round, never streaks higher up
- `body.neck` (0 to 1) makes a thick neck on square shoulders; `shoulders` may go past 1 (p09: 3.4, p06: 2.6). Hair and clothes follow

## The face in the cut-in
- `game/js/throwfx/portrait.js` photographs the person themselves: three stills on one strip, for each direction, kept until the light changes. `cutin.js` asks `game.lookOf(kid)` for the look and prepares strips between throws, one small step a frame
- Who frowns how: `OWN`, by `face.rest`. Anybody under 1.3 m is delighted instead
- Long hair is bent back from the jaw down (`blow`), so that coloured ends come into the picture
- All faces at once: `tools/scenes/throwfx-faces.mjs`

## The nine of Valparaiso
- They wear what they wore in Mckane's version. Same age, build, skin, hair, beard, colours and things in their hands: that is a rule, not a taste. Before changing one, put the old and new next to each other, same pose and angle, in daylight
- Looks: `game/js/cast/locals.js`. Places, movements, words: `game/js/locals.js`. Their clothes: `tools/body/parts/town.js`, items and colours in `game/js/body/town.js`
- A collar is one smooth egg to the light (`nf`, `mixN: 1` in the piece): two flat points, no spots. Trousers end 14 mm inside a loose top at the waist, or they come through as torn patches
- `girth` in the cast file and `clear()` in `resident.js` turn the arm out from the shoulder, so hands never sink into the hips
- `look.body.light` gives them their own shared paint (`K_OWN` in `paint/glsl.js`): in shade yellow stays yellow and brown skin stays brown. The players are not touched by it
- One lamp: `lamp` on Rosa in `locals.js`, `lampRoom()` in `paint/light.js`. It is a box in the shader, only light, no bulb to see. Everything outside the box stays as it was
- Skin through cloth, in their own movements: `node tools/look.mjs tools/scenes/town-poses.mjs`, then `TOWN=1 node tools/body/poke.js rosa ines ...`. Last count: 0 to 2 pixels of skin. Second number, shirt corners: Marta 3 and 4 in `hand`, up to 9 mm
- `poke.js` without `TOWN` also puts them in the players' poses. Rosa and Pilar score 200 to 2,800 there: bare legs under a flying skirt, in poses they never use
- Pilar and the passenger stand on the floor of the painted cable car (y 0.57). Its red lower half is one closed block: from above it cuts them at the hip. The player's camera never gets inside (`tools/scenes/ride-camera.mjs`: 0 of 600 views), so it stayed
- The 802 has real panes in its walls, a floor (y 0.74), seats and a wheel: `side()`, `front()`, `cabin()` in `map/vehicles.js`. Raul and three passengers sit in it. The ball still hits the whole closed shell, panes too. Its glass is the material `pane`: half as dense as other glass, with a fainter stripe. `node assets-src/vehicles.test.mjs` checks that for both painted vehicles; the line "bus, funicular" in `solid.test.mjs` measures the old models. Pictures: `tools/scenes/bus.mjs`
- A brown mark under a nose, or a hard line along a jaw: that was `under()` in `paint/post.js`, the line under a chin. Where skin hangs over skin it now needs something in front 5 cm further up as well. From the side there is no such line at a jaw or under the ends of hair: the skin shader notes in its alpha (.18 to .04) that a head is seen from the side, from the neck and head bones (`turn` in `paint()`). The front is untouched. The pale line under Kieran's nose is the nose ring, not a mark. All faces from the side: `tools/scenes/profiles.mjs`, look at `low`, close and from below

## Good to know
- p04 wears nothing on the head, ever. No hat, headband or bandana
- Cloth thinner than a piece's `cell` vanishes
- The hem of a cropped jacket is as high as the wrists: `make()` in `tops.js` keeps it from cutting the cuffs
- Above 1.37 m the head keeps its own shape: `shape()` in `rig.js`. Without that, broad shoulders dent a bald head
- The arm part of `shape()` fades out between 1.30 and 1.34 m. Without that, broad shoulders pull the corners of the jaw out into spikes, worst on p09 (25 mm). See it with `PACK=1 node tools/body/view.js out.png heads p09`

## Next
- The street still draws the three old figures (`people.js`). The new people appear there once `swarm/motion` is joined; until then only the select screen shows them
- p13 and p14 are not in `CAST` in `game/js/cast/index.js` yet, so nobody can pick them
- The heaviest to draw, by triangles: p08 (38,500, over the 35,000 we aimed for), p01, p10, p09. By piece: the satin jacket 9,200, the plain tee 7,800, the hoodie 7,700, the dyed tee 7,100. In a plain renderer all fourteen took about the same, 0.2 to 0.35 ms each; not measured again in the new paint. There are no lighter versions for people far away yet
- Long hair of p08, p10 and p13 still goes a few centimetres into the collar in some poses (`poke.js`, second number)
- p04's loose sleeve shows a little skin in the wind-up, p13's cuff a little with the arms up
- Anchors on p14's sleeves stretch when the arms go up; one by the armpit is squeezed
- Worn by none of the fourteen but still packed: the bowling shirt, the rugby shirt, the sling
