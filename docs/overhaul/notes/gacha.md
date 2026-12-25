# Gacha: the balls and the pull

Files: `game/js/balls/*`, `game/js/ball.js`, `game/js/machine.js`, `game/js/ceremony/*`, `game/dev/balls.html`, `assets-src/balls.test.mjs`, `tools/scenes/{balls,balls-time,gacha,gacha-play,gacha-tiers,gacha-sound,gacha-ink,gacha-calls,gacha-all}.mjs`.

## Using it
- From `ball.js`: `entryOf(ball)` name, rarity, look · `statsOf(ball)` bounce weight grip curve speed size, 0..100, bond counted in · `abilityOf(ball)` id, lvl, learnt · `TRICKS[id]` name, one line · `RARITIES` · `specOf(ball)` what the simulation needs, always inside safe limits · `fxOf(ball)` trail and aura as data · `BallMesh`, `thumbOf(R, ball, px)`
- A new ball is saved with `kind` = its id in the catalogue and `trait: 'own'`. Any other trait is a ball from the old game: it keeps its feel, name, bond and scuffs
- 66 balls: 21 common, 18 uncommon, 13 rare, 8 epic, 6 legendary. `node assets-src/balls.test.mjs --table` prints them
- `balls/odds.js`: `pull(rnd, luck, seen)`, `oddsNow(luck)`. The card on the machine is drawn from `oddsNow`, so it cannot lie. Rare or better within 7, legendary within 30, both shown counting down
- `game.pull` runs the show. `game.pull.hands.wear({ skin, sleeve, cuff })` dresses the hands; `game.me.a.hands` is read once at the start
- Tuning groups: Balls, Odds, Ball machine: the pull

## What a new ball needs
Two places. Nothing else has to know about it: machine, odds, card, bag picture and trail follow.
1. **An entry in `list` in `balls/catalogue.js`**, under its rarity:
   - `id` never changes once saved, `name` one or two plain words, no "The", both unlike any other
   - `stats: S(bounce, weight, grip, curve, speed, size)`, 0 to 100. Bounce, grip, curve and speed together average 48 common, 55 uncommon, 62 rare, 69 epic, 77 legendary (2 either way), with at least 14 between the best and the worst. Weight and size are free
   - The trick: a common has `learns: 'hop'` and no `ability`. All others have `ability` and `level`: about 0.35 uncommon, 0.6 rare, 0.8 epic, 0.95 legendary. The tricks are the keys of `TRICKS`. A new trick is work in `sim/abilities.js`, not here
   - `cols`: one or more colour ways of four hex colours, `[main, second, light, deep]`, as you want to see them, small letters
   - If wanted: `lop` (rolls crooked, up to 0.05), `wobble`, `glow`, and a trail in `TRAIL` (otherwise a brush stroke)
2. **A drawing under the same id in `LOOKS` in `balls/looks.js`**: `f` paints it, `v` shapes it if it is not round, `glass: 1` for see-through. The top of that file says what a drawing can use. It is a small shader, not a picture or a model. Without one `balls.test.mjs` fails (the game would show the old ribbon swirl). Flat shapes, no grain, no light painted in: the light is added after
- A legendary can have a painted world of its own: a line in `WORLDS` in `ceremony/pull.js` and a theme in `ceremony/stage.js`. Without one it gets the dragon's
- `names: ['Bill Nye']`: what its first owner called it. It is the first name to tap on the card. Nothing fills it in
- More balls in a rarity do not change the odds of the rarity
- Check: `node assets-src/balls.test.mjs` says which rule is broken. `ONLY=id,id node tools/look.mjs tools/scenes/balls.mjs --url none --size 1440x900 --out previews/look/balls` takes its picture

## The balls of 2015
24 designs the other half of the team made after their own collection (`INSPO_BALLS` in `game/js/ball.js` on origin/main, 48c3509). All of them go into the machine, redrawn. `tools/scenes/balls-2015.mjs` puts theirs (read out of git) next to ours. Strokes get wider as the ball gets smaller (`+px*.3`), so a face still reads far away.

| Rarity | Their names (in the catalogue: `names`) |
|---|---|
| Common | Michelangelo, Mrs. Robinson, Watermelon, Neon Soccer, Court Classic, Beach Volley, Green Tennis, Lil Wayne |
| Uncommon | Bill Nye, Neymar Jr., Mrs. Simi, Dr. Simi, Abraham Pinkerton, Aescylus, Pink Heart, Pink Web |
| Rare | The Ovary, Neymar Sr., The Uterus, Stained Glass, Red Skull |
| Epic | Van Goghgurt, Clear Critter |
| Legendary | The Universe (the space world in its own colours) |

**Close pairs.** Theirs is true to its design, so ours made room. The three we had left the machine and new ones took their place:

| Theirs | Ours, no longer in the machine | Ours, now |
|---|---|---|
| Melon Rind | Watermelon (`melon`) | Melon Slice (`slice`): cut on both sides, so the red shows from every side but the edge |
| Mini Baseball | Baseball (`stitch`) | Denim (`denim`): blue cloth, yellow double stitches, a red label |
| Puzzle Blocks | Stained Glass (`window`) | Rose Window (`rosewindow`): the same flower in pink, violet and mint |
| Green Tennis | | Tennis (`fuzz`), unchanged: yellow against green |

- `ALL=1` with `balls-2015.mjs` draws every ball at 13 px from four sides (`all13-0..3`). Look at it after adding a ball. A ball needs its own colour or a coarse pattern: fine tiles in two warm colours all turn into the same orange
- Closest left at 13 px, mostly on their plain sides: `taffy` and `eyeball`, `miniball` and `kitsune`, `monday` and `puffer`, `ladybird` and `skull`
- A ball with a face has one darker ring with a dot on its plain side (`BACK` in `looks.js`), or you could not see it spin

## A ball somebody has never changes
- Its look, colours, name and stats stay. A better drawing is a new ball with a new id, and the old one moves to `retired` in `catalogue.js`: it cannot be pulled, but opens as it always did (`BY` has it, `BALLS` has not)
- `balls.test.mjs` holds you to it: `assets-src/fixtures/looks-kept.json` has a mark of every drawing with its colours. After adding a ball: `node assets-src/balls.test.mjs --keep`. It only adds, never overwrites
- What the marks do not see: the shared parts (`LIB`, `MAIN`, the light). A change there changes all balls a little, as the new paint did

## Saves from the other half's version
- Their machine has 24 kinds, ours knew nine of them. The other 15 would all have opened as a ribbon swirl. `balls/theirs.js` says which drawing each one gets: ours of the same thing, in the colours it was saved with, with the same face (their seed picks it, in the same steps). Name, bond, scuffs, story and temper are not touched
- The 24 of 2015 look exactly like ours of the same name. They stay old friends (`trait` is a temper, no rarity) and keep their bounce
- `assets-src/fixtures/save-9ad840c.json`: 193 balls made with the code of origin/main 9ad840c, every kind with every temper, every face and colour. `balls.test.mjs` opens it through `saves.js`
- `SAVED=1` with `balls-2015.mjs` draws them next to theirs
- The little photo saved with a ball (`thumb`) stays the one their version took, so in the bag it has their paint until something takes a new one

## New kinds first
Within the rarity you got, a kind you have not met is likelier: 25 times at your first ball, falling evenly to 8 times at your 80th, 8 from then on (`first`, `firstFor`, `fresh` in the tuning group Odds; `freshness(luck)`). The odds of the rarities do not change, and `balls.test.mjs` checks that against the card.

Averages over 4000 simulated players, 66 kinds:

| | Doubles in the first 10 | 20 | 40 | 80 | 150 | First double, half of players by | All 66 met, half by | nine in ten by |
|---|---|---|---|---|---|---|---|---|
| no favour | 0.7 | 2.9 | 10.4 | 34.7 | 92.3 | ball 10 | ball 373 | 551 |
| 3 times (before) | 0.3 | 1.2 | 5.7 | 26.7 | 85.4 | ball 15 | ball 202 | 290 |
| 25 to 8 (now) | 0.0 | 0.2 | 1.7 | 21.9 | 73.7 | ball 31 | ball 149 | 209 |

## The beat chart
At the top of `ceremony/beats.js`. Everything lands on 126 beats a minute: coin, crank (yours), breath, a ladder of light that only climbs, lights out before a legendary, drop, squeeze (yours), entrance (3, 5, 7, 10 or 16 beats), card. A press hurries one beat. A repeat common takes 3.8 s to its card.
Borrowed ideas: Vampire Survivors' chest (everything stops, a counter climbs, length matched to the tune), light through the cracks before a loot box opens (no colour until the first hit, or the wait is spoiled), gacha colour ladders (never promise up and then give down).
Each rarity has its own outline, so it reads without colour: cloud, flower, tall star, comic burst, whole landscape. Flashes: two a second at most.

## Sound levels
- `ceremony/sound.js`: `LEVEL` is a fader per song, so all five sound equally loud (within 1 LUFS). `softTop` is the last thing before the game's speakers: it bends anything too loud, so nothing can crackle
- After changing a song: `node tools/look.mjs tools/scenes/gacha-sound.mjs --url none`. It prints peaks (under 1) and loudness (within 1.5 of each other), and writes wavs to `previews/swarm/gacha/sounds/`

## Legendary, after the first look at all five worlds
- The giant behind the ball is now nearly black in the world's darkest colour, and bigger. In a middle tone it looked like dirty glass
- The ring's four rays are separate seeds outside it. They used to cross the ring with cut-off ends
- Stars, rain and fireworks pass behind the sun (`oM` in `stage.js`), so nothing busy is next to the ball
- The ball comes down after the camera does, or it sinks behind its own name. Names on two lines lift it 2 cm
- Three at once: capsules that wait their turn are hidden during an entrance

## The player names every ball
- `Pull.keep(d, name)` is the only place a ball enters the bag. It refuses an empty name, and a ball it already has. The four names under the box only fill it
- A ball pulled but not named waits in `save.pending`, without a name, until the player is back at the machine
- On a phone the card is tighter and Keep stays in view; held upright it is under the ball (`calmAt`, end of `pull.css`)
- `gacha-play` checks it: empty, spaces, a controller alone, closed in the middle of two
- The card is a `#sheet` without the painted paper and without brush strokes on its buttons (`pull.css`): they hid the ball. `gacha-play` stops if they come back

## Colours in the new paint
- `balls/ink.js` turns `R.mix` into a small table, so shaders can mix colours as you see them and turn them over at the very end: `ink(c)`, or `li(c)` in anything made with `flat()`. `inkFor(R)` runs every frame and only makes the table again when the place or the Finish settings change. Write plain hex colours, never brightened ones
- While the paint covers the street (`Pull.street`): the street is not drawn, the glow is off (`setGrade({ bloom: 0 })`), the machine wears flat paint, and the balls get no street light. Anything see-through in the street would otherwise shine through
- Between pulls the machine's loose parts are drawn as one with its body (`Cabinet.settle`)
- Letters are solid from their first frame. A see-through letter that big was the coloured square at "Whale S"
- `tools/scenes/gacha-ink.mjs` reads colours back from the screen. `tools/scenes/gacha-calls.mjs` counts draws after a pull and says whose they are

## Lines touched in shared files
- `render.js`: `setGrade` knows `bloom` (times the setting). `mix` undid the colour strength wrongly, so every `R.ink` colour came out 12% too strong. Throw effects use it too
- `cloth.js`: the bag's buckle and rings cast no shadow. `map/build.js`: plant shadows no longer send an empty draw
- `game.js`: import `specOf`; `spec()`; `this.setMachine()` near the end of the constructor, before `new ThrowFX(this)`; `pull?.press` in `press`; `pull?.turn` in `turnCam`; `pull?.frame` first in `after`
- `audio.js`: `rig()` added at the end, next to throwfx's `parts()`. `catching.js`: `learnt` in `levelUp`, `missed` in `farewell`
- `main.js`: Juno's "take my last coin" line removed

## Next
- Draws at the machine, all branches together: 191 before a pull, 208 just after, 171 half a second later, at most 25 during an entrance
- `gacha-ink`: the bus drives off while you pull, so its 15 parts show up under "gone from the street". A patch far off its colour: look at the picture first, the ring can lie over it
- A browser run stops after 4 minutes: give `gacha-all` two or three scenes at a time (`RUN=1,2`)
- On the smallest phones a long ball name pushes the last names to tap half under Keep. The card scrolls

## To connect
- Letters: move `ceremony/letters.js` to `shout(name, RARITIES entry, { still: true })` from `ui/shout.js` once swarm/ui is merged, and keep my timing
- `hud.js` still says "Put your coin in"; the wording rule would make it shorter
- Pads: the right stick turns the camera only in play, so on a pad the crank is turned by holding the button
- `camera.js` has an old crank camera that `Pull.frame` now overrides. `R.cube` is no longer used by any ball
- Friends online do not see your pull; they see you stand at the machine
- `game/dev/balls.html` is a bench page for ball pictures. Nothing links to it
