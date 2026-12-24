# Risky Business overhaul: the bible

Read all of this before you start. It is the brief from the creative director. Your own assignment names your files and your bar.

## 1. The game in one breath
You love a silly little rubber ball, and you throw it at the world to show off. Say it, throw it, chase it, catch it. The best second in the game is the one between the last bounce and your hand closing. Everything we build makes that second bigger, clearer or prettier.

## 2. The look: a painting you can run around in
Reference: `previews/ref/woon.webp` in the MAIN checkout (not in git). **Open it. Look at it for real, then look again after each round of your own work.** Match it closely: how figures and faces are built, how light and colour work, how backgrounds are painted. Our own people, places and clothes, drawn that way. More by the same artist: `woon-*.png` in the same folder.

What makes it work, and what we therefore do:
- **Big simple shapes first.** Every object reads as 2 to 4 flat planes of colour. A plane is one confident brush-load, not a gradient. If a surface needs a photo to look interesting, its shape or colour is wrong
- **Two-value light.** One warm key light. Lit side and shadow side meet at one clean, smooth edge. No soft plastic falloff, no mid-grey
- **Shadows change hue, not just brightness.** Orange goes to magenta-red. Yellow to burnt orange. Skin to saturated coral pink. White to lilac. Greens to navy or deep olive. Asphalt to plum. Never multiply by grey, never black
- **Colour does the depth.** Hot saturated subjects against dark, quiet, cool-olive backgrounds. The eye goes to the warmest, lightest, most saturated thing: that must be the ball, then people, then what you can bounce off
- **Clean and calm. Easy on the eyes for an hour.** The player saw a version with torn edges and said: "way too grainy, this would hurt your eyes after playing for a few minutes". So: large clean shapes, smooth confident edges, flat fills. Shadow edges are smooth too. Nothing the paint adds is smaller than about 10 px at 1080p. No holes in shadows, no dashes in wires, no streaks over whole floors or walls. Brush marks are big, few, and only in quiet places such as sky, far trees and the odd shadow end. Never on people, windows, small props or targets. Nothing may crawl or shimmer when the camera moves
- **No black outlines, no edge-detect filter, no paper-grain overlay, no noise over the whole screen**
- **Accents.** Small slabs of near-white highlight (on paint, chrome, glass, hair) and a bounced warm light under things
- **People:** follow `docs/overhaul/CHARACTERS.md`: Woon's proportions, faces, hands and light, wearing our crew's Japanese streetwear
- **Nothing in between.** A photo texture next to a flat-painted wall is what is wrong today. Everything goes through `paint()`

Palette anchors (starting points, tune by eye): vermilion `#f2552c`, coral `#ff7a59`, hot pink `#e8447a`, butter `#ffd56b`, cream `#fff1d6`, lilac `#b9a5e8`, cobalt `#3f4bd1`, ink navy `#1e1b45`, plum shadow `#4a2747`, olive `#6b6428`, deep pine `#1f3330`, sky `#8fd0ee`, mint `#8fe3cf`. Time of day in the first map: late-afternoon gold.

## 3. How it should feel (3Cs)
- **Character:** weight and momentum, but it answers at once. Any input shows on screen within 2 frames. Parkour is expressive and forgiving: it should happen because you ran at something, not because you pressed the right thing
- **Camera:** calm. It never surprises, never jitters, never clips. It frames the ball and you
- **Controls:** the player always does it themselves. Nothing plays for you unless a setting says so
- **Realistic-leaning motion:** real weight shifts, hips lead, arms follow, feet never slide or float. Stylised timing (fast in, settle out), not stiff, not rubber

## 4. The spine: what is already built and must stay true
`game/js/sim/` decides what happens; everything else only draws it. Read `sim/sim.js`, `state.js`, `throw.js`, `input.js`, `session.js` first (they are short and commented).
- 60 ticks a second. State is plain numbers in `sim/state.js`. Same inputs, same bits, on every computer. This is what makes rollback multiplayer possible, so **breaking it breaks the game**: under `sim/` and in `physics.js` no `Math.random`, `Date`, `Math.sin/cos/tan/atan2/exp/log/pow/hypot` (use `sim/dmath.js`), no DOM, no drawing, no timers. `node assets-src/sim.test.mjs` checks it. Keep it green
- The drawing never changes the simulation. It listens to events (`session.on`, and `Game.happened(e)`) and reads `session.view(slot)`
- Preview and real throw are one code path (`sim/preview.js`, `launchFrom`, `stepBall`). Today they agree to 0.00 cm (`tools/scenes/truth.mjs`). Keep it there
- `Kid` in `game.js` gives the old rules code `st`, `sim`, `pend`, `a.pos` as windows onto the simulation. Matches, dares, scouts, tapes, luck and controllers work today. **They must still work when you finish**
- **Every tunable number goes in `tuning.js` via `define()`**, with a good label and range, and is read live (`T.move.run`), never copied at load. The in-game editor is generated from these definitions. Simulation numbers go in groups with `sim: true`
- No build step, no npm dependencies, no downloads. three.js 0.187 comes from the CDN import map. Plain JavaScript modules. No Blender on this machine: anything modelled is made by code we own

Shared contracts: `anim/skeleton.js` (bones), `paint.js` (materials), `sim/preview.js` (aiming), `sim/state.js` (MOVE modes, fields), `session.js` (online and offline look the same). You may *add* to a contract. If you must change one, say so in your notes file, loudly.

Ball abilities agreed up front (ids): `boomerang` curves home after its first bounce · `sticky` grabs the first wall, waits, lets go · `feather` floats: hold the button to fall slowly · `comet` gains speed on each bounce, up to three · `slam` press: straight down, hard · `hop` press: bounces off thin air once · `magnet` drifts to your hands when close · `mirror` first two bounces lose nothing. Rarities: `common`, `uncommon`, `rare`, `epic`, `legendary`.

## Words in the game

The player: "don't use headers like 'the bag', that's AI speak. Just use 'bag'. Cut down on wordiness."

- Labels are the bare word: Bag, Tapes, Room, Drop. No "The" or "Your"
- One or two words for a label, one short factual line for a description, or nothing
- No aphorisms, no wistful lines, no jokes that explain themselves. If the picture says it, delete the text
- People may talk, but in one short sentence, and rarely

## 5. Working together
You are one of ten, each in your own git worktree and branch. You cannot see the others' work.
- **Stay in your files** (your assignment lists them). In shared files (`game.js`, `main.js`, `loop.js`, `hud.js`, `ui.js`, `index.html`, `style.css`) add the smallest hook that works, in its own lines, and leave everything else alone: no reformatting, no reordering, no tidying. Ten branches will be merged
- Work ONLY inside your worktree, with absolute paths. Never touch the main checkout, other worktrees, `dax-work`, `main`, or any remote. **Never push.** Never `git reset`, `stash`, `clean` or delete branches
- Commit to your own branch in sensible steps. End commit messages with the line `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`
- Ignore any older or abandoned overhaul work you find in git's history or reflog. It was rejected. Take nothing from it, not even as an idea
- Do not send anything outside this machine. Reading public web pages for research is fine
- Do not start other agents
- When done, write `docs/overhaul/notes/<your name>.md`: what you built, how to use it (exact exports), every line you touched in shared files, what the integrator must connect, what you know is weak. One page. Plain language

## 6. Seeing your own work
`node tools/look.mjs <script.mjs> --out <dir> --size 1280x720` runs the game headless and saves pictures. Examples in `tools/scenes/`. Add your own scenes there, named after your area.
- **This laptop has very little free memory.** Browsers queue across all ten of you (that is normal: "waiting for a browser slot"). So: do as much as you can in plain `node` tests, take several pictures per run, keep a run under a minute, and never start Chrome yourself or raise `LOOK_SLOTS`
- `page.play()` puts you in the game with a ball. `run(seconds, f)` in the page advances time. `film({...})` draws a contact sheet of a body moving. See `assets-src/autoplay.js`
- **Open every picture you take and judge it like a hostile art director.** Then fix what is wrong and take it again. Expect many rounds. Do not describe work as good that you have not looked at
- If two rounds do not fix something, stop patching. Research how shipped games solved it, then rebuild that piece

## 7. The bar
Would a stranger believe this is a trailer for a game made by a team with taste? If no, it is not done. Specifically: no placeholder shapes, no "good enough for now", no feature that exists but feels bad. Fewer things, finished. Report honestly what falls short: a clear weakness list is worth more than praise.

Budget: 60 fps at 1280x720 on a laptop RTX 3060 with everything in: under about 300 draw calls and 700k triangles for the whole scene, no per-frame garbage in hot loops.

Before your last commit: `npx --yes prettier@3.4.2 --end-of-line auto --write` on the files you own; `node assets-src/sim.test.mjs`, `physics.test.mjs`, `shots.test.mjs`, `solid.test.mjs` (run them side by side) pass; `node tools/look.mjs tools/scenes/smoke.mjs` and `bridge.mjs` have no page errors.
