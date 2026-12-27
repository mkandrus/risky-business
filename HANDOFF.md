# Handoff: Risky Business

Written 22 December 2026. Everything here is on this computer, in this folder. **Read `CLOTHES.md` as well**: it holds the research and reasoning behind the clothes.

## Tandrus Day fixes: Grandma's flowers, backdoor pot scenes, collisions (27 December 2026, branch `gemini-wedding`)
Built in `.claude/worktrees/gemini-wedding` so `main` stays untouched.
- **Grandma's backyard flowers (`game/wedding/kit/grandma-flowers.js`, `game/wedding/parts/garden/grandma.js`):** 13 lightweight flower kinds (~78–136 triangles each with `far` LOD past 7 m; 194 instances, ~23k triangles total / ~18k past 7 m): lantana, black-and-blue salvia, calendula, meringue and pompom double coneflowers, scarlet coneflower, lime-and-violet veined petunias, bicolor collarette dahlia, gold coreopsis, mahogany heuchera, columbine, squill, and hens-and-chicks. Drifts across the fence, house, rose, wall, south, and lower beds plus the upper terracotta backdoor pot; photo line kept below 0.75 m and Lorelie's spots clear
- **Miniature pot scenes (`game/wedding/parts/garden/potscenes.js`):** 6 low-poly fairy-garden dioramas (2,927 triangles total, all `airy: 1` for walking, callable by name) fitted into the existing backdoor-step pots: thatched tower & blue-roof treehouse, treehouse village & red dragon, frosted greenhouse & chicken coop, stone fairy castle & geode grotto, stump cottage & woodland spirits, and boot cottage & homestead
- **Invisible walls & patio pot fall-through fixed:** stripped ghost colliders in `tools/wedding/build.mjs` (20 leftover patio seating slats in front of the DJ, 2 fir trunks at the front-to-back gate, 7 east-wall fir cores, front birch core, west-path planter, winter twig rod) and rebuilt `wedding.json` + `holds_wedding.json`; replaced snowhouse's winter walk clamp in `game/wedding/index.js` with `weddingWalk` matching the open front lawn up to the fence and gate; marked hanging flags, strings, garlands, wind chimes, porch-swing chains, and low overhanging canopy leaves `airy` in `game/wedding/place.js`; added a watertight patio slab floor collider under `S(G.FLOOR)` in `game/wedding/base/ground.js` and solid cylinder colliders on patio herb bowls in `game/wedding/parts/patio.js`
- **Checked:** `solid.test.mjs wedding` (0.01% not solid, 0.60% invisible), `call.test.mjs wedding` (241 callable surfaces), `engines.test.mjs wedding`, `physics.test.mjs`, `shots.test.mjs`, `dares.mjs wedding 300` (all 16 pass), `tools/level.mjs wedding 16 40` (`FALL 0`, `HOLE 0`, `GHOST 0`, `PINCH 0`), full-map 0.25 m floor-hole scan (0 holes), Node `Sim` walk tests (front lawn through wooden gate, DJ dance floor, all patio pots with `minY >= 0`), and live browser walkthrough + screenshot of the backdoor step pots (0 console errors)
- **Next:** review and merge `gemini-wedding` into `main`

## The wedding is finished: people, play, the owner's walk (26 December 2026, branch `wedding-people`)
Everybody of the cast is there, and Cousin Luke plays the music. Sixteen dares, gentle ways to lose a ball. **Read the last section of `docs/levels/wedding.md`.**
- **From the owner's five notes:** the bed at the front door lies at the house and the gate is free; a grass walk with beds on both sides leads round the house, the arbour is its gateway; the old tree stands behind the rock, the fire right beside it; playset and tent 5 m further from the stairs
- **Checked:** solid, call, engines, gates, fares, freeplay, names, secrets, shots, dares, losses, characters, dogs, level (FALL, HOLE, PINCH 0). In the browser: the ways walked by script, everybody hit once, a ball lost and brought back in the juice, a bed and next door, who is missing when Lorelie, Mckane or Tristan is played. The snow house is unchanged
- **Not checked:** a phone, two real pages with Lorelie walking when a room begins (only simulated), a whole match there
- **Next:** at the far end of the street a quarter of all balls are lost if nobody catches. If somebody plays Tom or Lorelie, a ball still comes back "from Tom"

## Tandrus Day is a version of the snow house (26 December 2026, branch `wedding-version`)
One card in the bag, Freeplay and the room, with a button for each season. 15 coins on top of the snow house in Adventure. Doors and the van work from both and lead back to where you came from, online too. The house inside has a summer version. **Read "Two seasons" in `docs/levels/house.md`.**
- **Checked:** gates (extended), fares, freeplay, net, call, engines, solid, names, saves, room, modes; in the browser alone and with two pages in one room
- **Not checked:** a phone, a controller, two real computers. The price is a guess

## The wedding, Tandrus Day: the base (26 December 2026, branch `wedding`)
The snow house on a late summer afternoon, in a folder of its own (`game/wedding/`). **Read `docs/levels/wedding.md`**: plan in metres, toolbox, what must stay free. The snow house is unchanged; its ground numbers moved to `game/snowhouse/ground.js`, which its builder reads too.
- **Checked:** solid, call, level (no falls, no holes), engines, dares, gates, dogs, fares, names; looked at in the browser; the snow house loads and looks as before
- **Not checked:** a phone, a slow computer, online.
- **Next:** the parts, one file each: garden, patio, flags, lawn, lower yard, front, and the other 15 people. Nothing eats a ball yet.

## Everything you see can be called (26 December 2026)
In the maps from Lil Rippers 50 to 93% of what the reticle landed on could not be called: only what the overlays named could, and no test looked. `rip/bounce/named.js` now gives every other surface a name from its piece (the bakery, the living room wall). One thing, several materials: they are its parts. `call.test.mjs` checks every place. Also: the carpet, the terrace and the other floors there count as ground for "catch it in the air" and for a dead ball, as in the older towns.
- The older towns too: `offer()` in `parts.js` makes what their documents leave out callable (far houses, what is called `misc`). Nobody proposes those
- **Not checked:** how the new targets change the dares people get there

## Two more people: Avi and Bella (25 December 2026, branch `phones`)
Sixteen people now. They have what the others have: looks, stats, a colour, a way of moving, a signature move with its own throw, effect, sound, lettering and little film. New moves: **Corner** (a right angle in the air) and **Echo** (one more bounce off thin air). New clothes and hair: `pullover`, `knit`, `fringe`, `honey`. The select screen holds 18 places. `PROTO` is 8 (with Top Shot): everybody reloads before playing together.
- **A private print** for one top is in `game/art/hoodie.js`, which is not in git: copy it by hand to any folder the game is run from. Without it the hoodie is plain. The server gives `/art/` only to who may have `/characters`
- **Checked:** the signature, lend, sim, net, server and clear tests; 10 set shots each, all copied by p14 and p09; the select screen at 1211x908, 844x390, 390x760 and 390x660; both moves in the game on this computer
- **Red:** `anim.test.mjs` says the baby's hand misses the release point by 22 mm. The same throw on the code from before misses by up to 29 mm in 34 of 200 tries: it depends on the dice, and two more people shifted the dice
- **Not checked:** the sounds by ear (only their loudness was measured), a phone, a controller, two computers, how balanced the two are, the new moves in scout searches

## Top Shot (25 December 2026, branch `showdown`)
A fourth way to play in rooms (mode `top`; its name is `TOP_NAME` in `net/clean.js`): a minute to set a shot, everybody is taken to where the best one was thrown from, two minutes to do it, five rounds. Rules in `net/top.js`, the trip in `net/land.js` (command `goto`), the board in `ui.topshot`. `PROTO` is 8. Test: `node assets-src/top.test.mjs`.
- **Score** is style (`risk()` in `shots.js`). The danger of losing the ball (`danger.js`) is left out: it uses `Math.random` and the world as drawn at that moment, so computers would disagree
- **Twice on the ground in a row ends a throw** in this mode, unless that was called (`strict` in `Judge`). In every mode a ball that hops along the ground is worth one bounce of style
- **What was called is the line, exactly that.** Without a call it is up to three things worth aiming at that the ball really hit, and behind the back. Not the ground, a rail or a passer-by, nor a jump, a spin or an early catch: those just happen
- A shot thrown from a moving thing cannot be the set shot: nobody could be put there
- **Checked:** two tabs through five rounds; screens at 1211x908, 844x390 and 390x760 (touch buttons added by hand in a desktop browser). **Not checked:** real phones, a controller (no button for "back to the spot"), two real computers, other towns by hand

## Five towns and a house from Lil Rippers (25 December 2026, branch `lil-maps`)
The maps of LUNCHBOY/lil-rippers as ball towns: the alley, Mexico City, Orem, Malibu, Cappadocia. And his house as the inside of the snow house. **Read `docs/levels/rippers.md`**; each town has its own notes beside it, the house `house.md`.
- His files (`game/js/rip/`, except `bounce/`) stay as they came. Everything of ours is an overlay in `bounce/`. Whatever is drawn is solid by itself (`bounce/whole.js`)
- **Doors** (`game/js/gates.js`): E at a door goes to another place. Online everybody has to agree (`ask` and `answer` in `net/room.js`). Test: `gates.test.mjs`
- New prices in `fares.js` are a first guess: alley 25, Mexico City 30, Malibu 40, Orem 45, Cappadocia 55
- Mended on the way: an online room could not move to another place; a place with its own folder never gave lost balls back (`said`); `toys`, `losses` and `survey` did not start. New: `tools/level.mjs`, `assets-src/ghosts.mjs`
- **Not checked:** nobody has played the five towns by hand. No controller, no touch, no two real computers. No scouts, no matches there. His sounds and music are off
- **Known:** `solid.test.mjs` still says too much "invisible wall" for Orem, Malibu and Cappadocia (plain boxes behind shop fronts and rocks); in real throws 1 to 3% of bounces are more than 20 cm from anything drawn. Burying a ball (`dig.js`) is called by nobody since the overhaul, also in the snow garden

## The overhaul (24 December 2026)
Branch `swarm/both`: everything of `main` at `9ad840c`, with our versions leading. **Read this first; the table below is older and kept for its details.** How each part is built, checked and weak: `docs/overhaul/notes/`.

| Part | State | Notes |
|---|---|---|
| World at 60 steps a second (`game/js/sim/`), the same on every computer | In | `net.md`, `mover.md` |
| Online rooms with rollback, up to eight computers | In. Not tried between two real homes | `net.md` |
| Fourteen people, select screen, stats, signature moves, creator | In. Six people got clothes from photos on 24 December | `wear.md`, `ui.md`, `ball.md` |
| Animation; arms, hands and ball keep clear of the head | In | `motion.md` |
| HORSE: whoever copies is lent the move and the trick | In | `ball.md` |
| 73 balls, rarities, abilities behind the dream, the machine | In | `gacha.md`, `ball.md` |
| Painted look; Valparaíso at full size; nine townspeople; snow house | In | `light.md`, `bigtown.md`, `wear.md`, `snow.md` |
| Climbing: over, up, hanging | In. Wall runs, poles, climbing camera come next | `mover.md` |
| Dogs: chase, carry a ball and give it back, be petted, also online | In | `dogs.md` |

**Changed while merging (24 December, on a Mac):** the throw meter swings up and down while you hold (`sim/throw.js`) · legs stay under the hips on stairs (`anim/feet.js`, `anim/animator.js`) · balls keep their own size far away (`throwfx/signature.js`, `balls/look.js`) · a click that swallows a key release no longer keeps you walking (`doubt` in `main.js`) · doubled chairs in Valparaíso gone · the two dog dares of the snow house were hidden until a dog can carry a ball (`snowhouse/index.js`). The fetch one is back; the tug one stays hidden until tug is built.
**The relationships branch is in too (24 December).** What it is: `RELATIONSHIPS.md`. Its rules work offline only: online rooms, matches and dare runs keep the overhaul's. Checked in the browser: risk word, missing, asking and finding, the walking bounce (10 to 17 m in a row), bag, passport, favorite, leaving, travel, golden token, mashing, junior, net, grate and hook, gutter, chalk, photo, a dream come true, ascending, the shelf in Rome, a dare run, a match. Not checked: a controller, abandoning by hand. `assets-src/diary.js` still speaks to the old engine.
**Keys:** Z slides and lets go of an edge, Q only bounces, E asks who saw your ball. In the snow garden a dog may bring a lost ball before anybody has to ask.
**Climbing (`sim/mover.js`):** a low wall is a wall until you jump at it or sprint. Hanging, Space goes up onto the edge, over a thin wall if there is ground within 5 m, or on to the next edge up to 1.7 m above. Nothing pulls you up by itself. About three edges in four in the towns are window sills with nowhere to go; there the hint says only "Let go".

**Lou's jaw (25 December, branch `lou-jaw`):** the spikes beside the jaw of p09 are gone, and the smaller ones on p06, Raul and Lucho. One line in `shape()`, `body/rig.js`. Clothes of the players did not move. Checked: pictures, Lou in the game in a browser. Pictures of the five townspeople it moved most look right too.

**Open tests:** `clear.test` (arms and sleeves a little too close to the body for six of the first eight people on this Mac). `tools/look.mjs` needs Chrome: set `CHROME` to its path.

**Next:** wall runs, wall kicks, poles, climbing camera · dogs: tug and digging · an editor in the game and a gym · the new look for Bangkok, Perugia and the chapel · catch grades.

**Needs people:** two homes online, a real phone, a real controller, the sounds.

**Known and small:** no left-handers in the simulation (p11 leans away instead) · computer players do not look for balls lower than 0.65 m, so they miss one of p12's portal shots · hidden rooms are still drawn · `game/js/climb.js` is only used by its own test.

**Speed:** `tools/scenes/speed.mjs` measures loading and frames. On the owner's laptop at 1920x1080: Valparaíso loads in about 9 s, then 90 to 130 pictures a second, once 46 while other programs ran.

**The plan from here (25 December):** `docs/plans/adventure-and-freeplay.md`: Transit is merged (step 1, done), then Freeplay, Adventure, and Adventure together as a group. The rules of each mode are one table, `game/js/modes.js` (step 2, done): ask `game.rules`, never which mode it is. Freeplay is on the main menu (step 3, done; `game/js/freeplay.js`). New balls stay behind again, and balls you left can be moved or claimed (step 4, done). Next: step 5, Joice's list, or step 6, travelling together.

## Where things stand

| Piece | State |
|---|---|
| Live page (private artifact) | Works. Older than `main`: has none of the work below |
| GitHub `mkandrus/risky-business` (public), branch `main` | Everything below. The live page is older than this |
| 20. Relationships | **All seven steps built** on branch `relationships`: passports, the scrotum, balls that wait in towns, a favorite, risk measured apart from style, a relationship with two sides, and dreams that come out later. Checked: all tests, and leaving, finding again, abandoning and saving in the browser. Also checked in the browser: the walking bounce, mashing, ascending, relics in Rome, a junior. Not checked: online rooms, group games, controllers, the snow house, how fast attachment feels over a long game. 25 December: a missed ball has to be looked for, secrets made from a ball's history and name, quiet ways to earn them, goodbyes that know what happened, chalk marks. Checked in the browser in Valparaiso, Perugia, Rome and the snow house. Then: only people who saw a ball point it out, loose balls stay in reach, a bug net, gutters that take balls for good, and grates that need a drain hook you find. Tires crush balls. Balls you leave never vanish (since then: the 70% rule, see `TRANSIT.md`). Next: people's opinion on how often searching is fun, then the rest of `docs/playtest/PROPOSALS.md` |
| 22. Transit | **Playable and painted** (on `main` since 25 December): a ride out of each town with passengers who react to a ball beside them, a guard who sees what is in front of them, and a short to-do list; lost property; a baggage hall you walk through between towns; balls you left that get moved, or that somebody has in their hand; a match for one, for keeps; dreams about other towns. `TRANSIT.md` says what is decided and what is open. The 70% rule and playing for keeps are settled with McKane. Checked in headless Chrome with a stand-in for three.js: a whole trip, every loss, all endings of the match, closing the page in the hall and in the middle of a match. Joice has tried the rides in the real game. Not checked: a real controller, touch, online. Her next ideas are in `TRANSIT.md` |
| 1. Clothes | Rebuilt from flat panels. Stable. Shoes no longer cut through the trousers. **Review skipped for now, owner's choice, to save usage. Come back to it** |
| 2. Bounces by surface | Done: cobbles and paving toned down, rough landings show amber on the aiming meter. Needs a human's opinion on feel |
| 3. Kids who scout hard shots | **Built & tuned** (`game/js/scouts.js`, branch `catch-and-scouts`). Requires 2+ distinct non-ground surfaces and `Risky`+ (`r >= 6.5`) shots in Valparaiso and Bangkok |
| 5. Catching, call rules & ball swap | **Done** on branch `catch-and-scouts`: separate `Catch in the air` (`3`, no ground bounce), `Jump to catch` (`4`, mid-jump), and `No catch (let it go)` (`5`) calls; final-ground calls default to 1 ground bounce; mid-challenge ball switching (`B` and bag `J`); probabilistic catch by circle size with fingertip bobbles. Needs human feel check |
| 4. Map builder & Perugia | The owner liked the grey alley ("super cute", "just very small"). **Three rooms, now in two looks from one layout: Stone (matches the other towns) and Blocks (the one the owner liked). Built on branch `stone-perugia`, no longer hidden. Waits for the owner to look at the stone.** Switch in the bag, under Places. Details in `docs/levels/perugia.md` |
| 6. Architectural 3D colliders | **Done** on branch `catch-and-scouts`: true carved window/door/shutter recesses, protruding sills, lintels, cornices, door steps, shutter hoods, awning valances/struts, railing handrails/posts across Valparaíso, Bangkok, Chapel, and Perugia + 3D spatial hash grid in `game/js/physics.js` + fast `col` export mode in `place.py` |
| 7. Every surface bounces | **Done** in all towns, including lamp heads, wires, signs, vehicles and Rome's guards. `place.py` gives anything drawn a matching shape, and `assets-src/solid.test.mjs` checks it. Kept see-through on purpose: nothing. Kept solid but invisible: the net between railing bars, Rome's window glass |
| 7. Readable code | **Done** on branch `readable-code`: `game/js` formatted with Prettier and `game.js` split by job (list in `README.md`). Behaviour unchanged: same syntax trees, tests and a browser run in three places. **Next:** format `physics.js` and `world.js`, then drop them from `.prettierignore` |
| 9. Switch 2 controllers | **Built** on branch `switch2-controllers` (`game/js/pads.js`): Web Bluetooth, no extra app. Menus, the ball machine and replays now work from any controller, and hints show its buttons. Checked with a pretend pair of Joy-Cons sending real-format messages. The owner's real controllers work too (22 December). **Next:** their opinion on stick feel and rumble strength. Controllers now come back by themselves after a dropout, and after a reload if the browser's `enable-web-bluetooth-new-permissions-backend` switch is on (branch `controllers-come-back`; the owner's real ones do this when the sync button is held; other buttons don't wake them). The private live page may not be allowed to use Bluetooth |
| 10. Players and spinning | **Done.** `players.js`: up to 8 people, each with a name, ball and settings, remembered in `save.people`; `prefs()` gives the settings of whoever is playing. The Q spin is gone: a spin is one full circle of running, counted in `control()`. The camera no longer turns to other players unless "Watch the others play" is on |
| 11. Fleshing out towns | **All four done and on the travel list.** Valparaiso (mirador, sea steps), Bangkok (temple yard, crossing), Rome (new paintings, courtyard, sneaking dares), Perugia (three rooms and a loop, in Stone or Blocks). How to make the next one: `docs/levels/README.md`. Known: Bangkok's puddles reflect the old lane even at the crossing; plain buildings past its barriers; Valparaiso's painted stairs are dark at the top, its far hill is plain, its south street has no toys; Perugia's leaves are flat close up |
| 13. Painted Valparaiso | **Built at full size** on `swarm/bigtown`: scale, rooms and dares of the Blender town, drawn again by the kit (`assets-src/bigtown.mjs`). How to rebuild, what differs and what is weak: `docs/overhaul/notes/bigtown.md`. The 802 waits for people, as the cable car does (`docs/overhaul/notes/mover.md`). **Next:** hide rooms one cannot see |
| 14. The fourteen: clothes, hair, bodies | **Ready to merge** on `swarm/wear`: one file per person in `game/js/cast/`, with a baby's and a child's proportions and one very tall person. How to change them, checks and weak spots in `docs/overhaul/notes/wear.md`. **Next:** a person looks at them moving |
| 15. How the fourteen move | **Ready to merge** on `swarm/motion-2`: arms, hands and ball keep out of everybody's own head (`game/js/anim/clear.js`, test `assets-src/clear.test.mjs`), the two small ones have new throws beside the head, wind-ups checked through the game's camera, ducking, own looks and moves online, fingers on the 9 cm ball, both hands on the edge while hanging. Checks and weak spots in `docs/overhaul/notes/motion.md`. **Next:** poles, reach and wall run up (after the submit), and a person plays it |
| 16. Online rooms on the new simulation | **In `swarm/both`**, built on `swarm/rooms`: a room code, up to eight computers, several people at one computer, matches for letters where whoever copies is lent the shot's move and trick, and people made in the game. How it works, checks and weak spots: `docs/overhaul/notes/net.md`. **Next:** a way to give up while joining, and two real computers far apart |
| 16a. HORSE on one computer: whoever copies gets the move and the trick | **Built** on `swarm/ball-lend`. Computer players copy moves and tricks too, wait for the bus or the funicular when a copy needs it, and nobody sees them turn up where they cannot walk to. Counts, how it works, what is weak: `docs/overhaul/notes/ball.md`. **Next:** low balls in their search (`flight` in `lending.js`), the stuck places on the quay (`assets-src/ways.mjs`) |
| 16b. Your own person, menus, the waiting room | **Ready to merge** on `swarm/menu`: made in the creator, saved, on the select screen, played in the street and online with their own body (`tools/scenes/ui-own.mjs` does all of it in two windows). The creator fits a phone held upright, 390x844 and 390x664. Only tried in Chrome on this computer, not on a real phone. Notes: `docs/overhaul/notes/ui.md` |
| 11. Fleshing out towns | **All four done and on the travel list.** Valparaiso (mirador, sea steps), Bangkok (temple yard, crossing), Rome (new paintings, courtyard, sneaking dares), Perugia (three rooms and a loop, in Stone or Blocks). How to make the next one: `docs/levels/README.md`. Known: Perugia's leaves are flat close up |
| 14. Valparaiso, second round | **Built** on branch `ov-valparaiso`, waiting for an independent judge. The town is whole from every place a climber can reach. New: the back lane, the quay with a jetty, a second side to the lower street, 6 dares. The 802 stops and honks for people. `holes.mjs` finds gaps in any town: **next, run it on the others**. Why, how and what is still weak: `docs/levels/valparaiso.md` |
| 15. Valparaiso, third round: people | **Built** on branch `ov-valparaiso`, waiting for a new independent judge. Nine residents who look, duck, clap and grumble (`locals.js`, `sew.js`; a list per town, so other towns can have them), cats and gulls (`animals.js`), a cable car that waits for you (`patience.js`), climbable roofs on the west street, a camera that never goes inside your shirt, a room behind every window (`glassy` in `render.js`), better ships and washing. **Next:** the judge; then residents for Bangkok, Perugia and Rome, starting with real driver and passengers in the tuk-tuk. Research, checks and weak points: `docs/levels/valparaiso.md` |
| 16. Bangkok, second round | **Built** and merged. Not judged yet. Every roof along the lane and west of the crossing can be climbed and is whole, with back streets behind; a footbridge over the crossing; 12 residents and four cats; dares b18 to b21; a kitchen hatch that eats balls; windows with people at home; own reflections at the crossing. Kids don't climb, so matches stay in the street. Why, how and what is still weak: `docs/levels/bangkok.md` |
| 17. Places from photos, snow | **Built** on branch `snow-house`. `game/js/local.js` loads places that exist only on this computer (`game/local/`, not in git; copies in the owner's private folder). Packed snow (`ice`), deep snow (`powder`) that hides a ball until you dig it out (`dig.js`), dares from a certain spot. How it was made and what it could share with the town maker: `docs/levels/from-photos.md`. Next: look at the polish list there once players have tried it. Dressed 23 December: pictures cut from the photos (`own:` materials), snow with real tracks (`tracks.js`), twigs and firs as cards (`twigs.js`), `winterkit.py`. Checked: solid, physics, shots, all dares, matches, digging. Next: neighbours' faces, hands that dig. Second pass, 23 December: refitted to taped sizes, drawn 1.25 times life size, slot between porch and garage closed, `holes.mjs` finds slots between walls. Next: two dares thrown in mid-air were taken out (never finished with the keys), and see "Small things left" in the builder's report |
| 12. Tapes | **Done.** Shots that set off a replay are kept, and equally risky ones from matches, without stopping the match (`tapes.js`, newest 40, in the browser's IndexedDB, not in the save) and watched from the bag. Works across towns. Replays now end on the catch and pick a side with a clear view |
| 8. Exact parts | **Built** on branch `exact-parts`: call the bulb, a window sill, the cat's eye. Details under "Exact parts". Needs a human's opinion on feel |
| 18. Evening of 23 December | Character creator and dogs merged; `TOWNS` in `places.js` is the one list of streets for menus and saves; `a.job` (`work()` in `moves.js`) sends hands to something near the ground; nobody throws within 0.4 s of a catch (`CALM` in `catching.js`); feet no longer snap while standing; everybody has an undershirt body. Checked: four tests, throws in every town, two-player matches. `moves.js`, `people.js` and `wardrobe.js` changed here: merge `overnight` before working on them |
| 21. The two dogs, new | On `swarm/throwfx-2`: sculpted anew, behaviour in the simulation. The owner has passed Luna's head; her body and Ichi's corrections are done and wait for a yes. Both passed on 24 December and are switched on, see `docs/overhaul/notes/dogs.md`. On `swarm/dogplay`: they carry loose balls and always give them back, and everybody online sees the same dogs. HORSE is the same with and without them (`assets-src/horse-dogs.test.mjs`). **Next:** merge `swarm/dogplay`, a person plays it, then digging and tug |
| **How branches work now** (24 December) | `main` has everything: character creator, dogs, online rooms, the evening's fixes. One folder per helper, see `AGENTS.md`. The rooftop routes depend on the climbing rules: after changing them, run `node assets-src/holes.mjs <town>` (or `QUICK=1`) |
| 20. The snow house | **Public since 24 December**, in `game/snowhouse/`: the map, its light, pictures, residents, two dogs. Front and patio rebuilt to measure (`tools/snowhouse/`, see `docs/overhaul/notes/snow.md`); the photos are in the owner's private folder. On `swarm/snowside` (24 December): flag, side window with its sign, arbour and planting, all in `tools/snowhouse/side.mjs`; see `docs/overhaul/notes/snow.md` |
| 19. Playing with somebody far away | **Works, checked with two browser tabs, one of them as an outsider.** `node share.mjs` in the main folder (Tailscale Funnel), then Multiplayer, Online room, Host, "Copy invite link". The link leads to this computer; its key opens places from `game/local` for the guest too. `node share.mjs off` stops it. Without sharing, online rooms use `esm.run/trystero`, which loads whatever version is newest: **next, pin a version**. Not checked: the real tunnel, two houses, a slow connection, a ball buried in snow while somebody watches |
| 13. Parkour & climbing | **v2 grounded parkour built on top of `overnight` (`8d5f3ba`) & independently graded 9.6/10 (PASS)** on branch `parkour-climbing` (`game/js/climb.js`, `people.js`, `camera.js`, `moves.js`, `game.js`, `catching.js`, `match.js`, `assets-src/climb.test.mjs`). **Done:** zero spider-monkeying on flat walls/plaster/tin/glass (0/328 glass grabs across all 4 towns, `lamp.bulb` rejected); momentum-scaled jumps, wall-runs (0.38m standstill vs 1.35m sprint, shallow door-frame/lintel clearance), and wall-kicks; real physical protruding handholds (window sills, lintels, cornices, awnings, Valparaíso west street climb bands, roofs) with grip drain, struggle dip/shiver, and coiled ballistic dyno lunges; stationary + moving slow climbing strictly on clear physical climbables (fences, scaffolds, poles, lamps, trunks); flush hand-on-obstacle speed vault pose; modernized 3-phase mantle matching Claude's long-armed pendulum hang with roof-lip & counter clearance; smooth hang settle eliminating lunge shirt waist-gap; wider 3x2 hanging-foot door-frame rays; camera spring-arm initial-overlap fix (`safeArm = 2.75m` oblique to mural); **full Mover SDF + thin-wall ray clearance guards** (`nearAt`/`rayAt` in `moves.js` for `keepBodyOut`, `weigh`, `shiftBody`, `legs` ball+heel, and `arms` wrist+palm+elbow — eliminates character wall-clipping during throws, catches, pre-catch reaches, and hard braking); **fixed exact-part calling (`mural.eye`)** in `match.js` (removed `if (this.tut)` part block and reset `wide`/`wideOn` when reopening `C`). **Checked:** all 4 Node suites (`climb`, `physics`, `shots`, `solid`), 7-scenario Mover wall-clearance benchmark, 4-town glass sweep, Prettier 3.4.2, and live browser playtests on `127.0.0.1:5188` across Valparaíso & Perugia (0 console errors). **Next:** owner playtest on `127.0.0.1:5188` and merge/push approval |
| 16. Perugia: roofs and people | **Built and merged.** One independent judge: 8, 7, 7, 8 (needs 8 in all). Left to fix: torn plaster edges become tall stone spikes, far hill village floats, vines and olives are boxes and discs, a sign without a bracket. Every house closed from above and behind, hills all the way round, a way over the roofs by the long stair (a bell, a wash tub, a chimney that eats balls, dares vs17 and vs18), seven residents. Both looks. Notes, numbers and what is still weak: end of `docs/levels/perugia.md` |
| 14. Movement | **Round three built, waits for a new independent judge** on branch `ov-movement` (`moves.js`, `catching.js`, `loop.js`, `match.js`, `hud.js`, a few lines in `game.js`, `people.js`, `audio.js`, `scouts.js`). Round two was turned down at 7 / 5 / 7 / 5. Now you turn and run for a ball behind you, looking back; the body and a small sound answer every press at once, and words, score and groans wait until the hand has the ball; a ball that can be had now is taken now; friends leave the line of a throw and the picture. The catch rule, the order of turns and their length are unchanged. How it works, research, numbers and what is still wrong: `MOVEMENT.md`. Checked: the four test files, a dare run, matches with one and two kids, scouts, a replay, a tape from a match and from the shelf, placing a ball in the chapel, catches in Bangkok and Perugia, no console errors. **Next:** the judge, then a human's feel and ears: nobody has heard the new press sound |
| 17. Character creator, saves, opening menu & 2015 ball collection | **Built & verified** on branch `character-creator` (`game/js/wardrobe.js`, `saves.js`, `ball.js`, `machine.js`, `people.js`, `face.js`, `camera.js`, `game.js`, `hud.js`, `main.js`, `players.js`, `match.js`, `ui.js`, `game/css/style.css`). **Done:** 8 playable streetwear base characters (`Milo`, `Juno`, `Teo`, `Sora`, `Kenji`, `Maya`, `Rico`, `Nori`) + live 3D Character Studio (`Character` on Title screen, `Style & character` in The bag `J`); **Opening Menu with 3 save file slots** (`saves.js`, automatic one-time migration of legacy `risky-business` save into Slot 1, active save summary bar, Save files picker with live 3D preview / `New save` / safe 2-step `Erase`, and `Title menu` return in The bag); **Quick Multiplayer launch** with street selector (`Valparaíso`/`Bangkok`/`Perugia`) and **Visual Ball Picker** featuring your bag (real stakes) + **24 procedural 3D balls modeled on the 2015 `Inspo/Balls` collection** (*Michelangelo*, *Van Goghgurt*, *The Universe*, *Bill Nye*, *Neymar Jr.*, *Neymar Sr.*, *Mrs. Robinson*, *Mrs. Simi*, *Dr. Simi*, *Abraham Pinkerton*, *Aescylus*, *Lil Wayne*, *The Ovary*, *The Uterus*, *Watermelon*, *Clear Critter*, *Pink Heart*, *Red Skull*, *Stained Glass*, *Neon Soccer*, *Court Classic*, *Beach Volley*, *Green Tennis*, *Pink Web*); **15 new procedural WebGL2 ball shader models (`uType` 9..23)** added to `ball.js` and rolled in the **25¢ dispenser** (`machine.js`, suggesting the matching 2015 name on Inspo rolls, zero `Inspo/` photos committed). **Checked:** `node --check`, Prettier 3.4.2, Node test suites (`climb`, `physics`, `shots`, `solid`), and live browser playtests on `127.0.0.1:5188` inspecting all 24 ball shaders, Multiplayer ball picker + live play, and 25¢ dispenser crank/reveal (0 console/WebGL errors). **Next:** owner playtest on `127.0.0.1:5188` and merge/push approval |
| 18. Multi-device hot-seat multiplayer | **Built & verified** on branch `online-hotseat` (branched off `character-creator`; `game/js/net.js`, `online.js`, `serve.mjs`, `.github/workflows/pages.yml`, plus hooks in `game.js`, `match.js`, `catching.js`, `camera.js`, `players.js`, `hud.js`, `ui.js`, `main.js`, `wardrobe.js`, `style.css`). **Done:** pluggable room transport (`net.js`) using **Trystero serverless WebRTC P2P** (`esm.run/trystero/nostr` with MQTT fallback) on GitHub Pages / static hosts and a zero-dependency **WebSocket room relay** (`/ws` built into `serve.mjs`, or custom `?relay=wss://...`) locally or via quick tunnel; **Online room lobby** (`Multiplayer` → `Online room` → 4-letter room code + one-click copy `?room=CODE` invite link + auto-join on URL open); **hybrid living-room + remote hot-seat** (each device adds 1–6 local seats with custom Name, Look, 2015 Collection Ball Picker, and Aim/Helper settings, plus optional Host-run `Juno`/`Teo` AI); host-authoritative `R-I-S-K-Y` match state with reconnect resync and `world.t` sync; zero-lag local controls for the active thrower streaming ~15 Hz pose/ball state + live call edits + bounce/throw/outcome events; smooth **3D Spectator Mode** with orbit camera, live call card, personalized per-device turn banners, and floating **crowd reactions** (`🔥`, `👏`, `😱`, `😂` via click or `1`–`4`); ready-to-use GitHub Pages workflow (`.github/workflows/pages.yml`, deploys `game/` only). **Checked:** `node --check`, Prettier 3.4.2, `physics.test.mjs`, `climb.test.mjs`, and full two-tab live browser round-trip test (`Host → Guest → Host → Leave room`) on `127.0.0.1:5188` verifying hybrid living-room + remote lobby sync, live call card, crowd reactions, Maya + Van Goghgurt cross-device rendering, bidirectional turn handoff, and clean exit (**0 console errors** on both tabs). **Next:** owner playtest + approval to merge `online-hotseat` into `main`, push, and enable GitHub Pages in repo Settings |
| 21. The nine townspeople of Valparaiso | **Built** on branch `swarm/residents`: sculpted, in the painted look, dressed as Mckane had them. The driver and passengers of the 802 can be seen through real panes. Checked: skin through cloth in their own movements, names, solid, both painted vehicles, a smoke scene. Nothing left on the list. Notes: `docs/overhaul/notes/wear.md` |

## What the owner asked for last
1. **New rule:** each time an independent reviewer rejects something, research how others solved it before trying again
2. Use that to rethink the clothes: interesting drape, clothes that respond, how they attach to the body
3. Different bounces per surface: cobbles wild, marble nearly none, concrete little, asphalt a bit more
4. In each town, one kid finds a hard shot, tries it and waits there. You walk up and try it. Once you land it, they go and find another
5. "Something strange is happening with the feet/shoes" (trouser legs and shoes, seen in a run and in Juno's walk)
6. They suggested using a **research subagent** in future, to save space in the main conversation

## Roadmap: later, not now
- **Balls from the 2015 trip.** `Inspo/Balls` has 69 photos of the family's real bouncy balls from that trip. Use them to add new kinds of balls to the machines, perhaps some as exact look-alikes. The owner said to keep this for later. When it starts, have a subagent look through the photos and report the kinds in words. The folder isn't in git: ask before committing family photos

- **A made-up town in block colours.** The owner likes the flat colours of the Perugia grey blocks and thinks they'd be fun for an invented place. No real map to follow, so shapes can be built purely for good shots, and it needs few textures. The block version of the alley is commit 4825b59 **The owner's idea for it:** "a beautiful katamari map, specifically the ones when you're really small". See `TINY.md`
- **A whole city to wander.** The owner's long-term wish, inspired by [a New York bike game](https://bikenyc.netlify.app/credits/). Its credits say how: OpenStreetMap cut into tiles, Overture Maps for building shapes, heights and colours, the city's own street-tree census for tree positions, aerial photos for roof colours, and rules for whatever the map lacks. Free textures (Poly Haven, ambientCG) and about 100 Sketchfab models. It runs on three.js, as we do. No source code or write-up is linked, so how it loads the city as you ride is unknown. For us: our map builder uses the same kind of data. Next would be Overture for missing heights, small tiles loaded near the player, and hand-made "spots" set into a rule-made city. Prove one good spot first

## 1. Clothes: next steps
1. Fix the ankle poking through and the knee beak (see "Still wrong" in `CLOTHES.md`)
2. Make a before-and-after picture with `shots/clothes-now.jpg` as the "before"
3. Run the review: `await (await import('/review-boot.js')).go('valparaiso')` on `http://127.0.0.1:5188`, then a **fresh** agent of type `visual-reviewer` with the ten sheets, the measurements and the before-and-after. Never mention earlier rounds. The bar is 8/10 for clothes and for movement; the old clothes last scored 7 and 7.5
4. Check Bangkok and Rome, a dare run and a match

Close-ups: `await feet()` for feet and hems, `peek('name', [['you','back',1.2,1.1]])` for anything. Pictures land in `previews/review/`.

## 2. Bounces: how it works and what's left
`game/js/physics.js`: every material in `MATS` has a grain (fine roughness), and some have a shape: cobbles are rounded stones, corrugated tin and shutters have ribs, slabs and brick have joints. A bump tilts the way the ball leaves. The tilt belongs to the exact spot, so the same throw gives the same hop.

`game/js/places.js` says what each town is made of: `skins` for whole surfaces, `patches` for areas of ground (the cobbles by the mural in Valparaiso, the pavement in Bangkok).

Sideways spread in the test, in degrees: marble 0.2, smooth concrete 1.7, asphalt 4.7, paving 6.0, cobbles 36.6.

Later the same day: cobbles went down to 19.6 and paving to 3.2. `works()` in `loop.js` returns 2 when the ball lands on something rougher than 4 (`wildness`), and the meter draws that part amber.

- Check that Juno and Teo still land a fair share in matches
- Nice touch: a kid says "Mind the cobbles" when a shot crosses them

## 3. Scouts: how it works
Built as below, with three differences: you press `E` near the kid (within 3.2 m), `C` lets you out of the shot, and a kid who waits about 100 seconds with nobody near moves on. Difficulty rises with `save.scouted[town]`. Test: `(await import('/review-boot.js')).scoutTest(3)`, then read `window.scoutLog`.

Updated on branch `catch-and-scouts`:
- Scouts now run `solve(..., { tries: 1600, enough: 120 })`, require at least 2 distinct non-ground surfaces, and enforce `minR = 6.5 + min(2.5, lv * .4)` (fallback `5.5`) with `want = 7.5 + min(5, lv * .75)` and tighter green-zone preference (`n = lv + 6`), filtering out trivial single-wall bounces like `shutter -> ground`.
- **Catching, call rules & ball switching** (same branch):
  - Separate `"Catch in the air"` (`c.air`, key `3` — any uncalled ground bounce fails as `'air'` → `"It touched the ground"`) and `"Jump to catch"` (`c.jump`, key `4` — must catch while mid-jump via `Shift`). Both can be combined (`"and jump to catch it in the air"`).
  - Final-ground calls (e.g. `mural -> ground`) now allow only that **1** bounce off the ground before catching; a 2nd ground bounce fails as `'dead'`. `solve()` also stops on consecutive ground bounces when inventing shots so generated shots honor the 1-bounce rule.
  - Added **sacrificial / no-catch shots** (`c.sac`, key `5` in call editor: `No catch (let it go)`, match `free` moved to `6`). `works()` and `solve()` succeed as soon as the called targets are hit (no return/catch needed); `stepBall()` lands the shot (`"Sent it!"`) and flips the ball to `'loose'` so it still flies off into the sea/canal/bus for real risk.
  - Enabled **mid-challenge ball switching**: removed the bag (`J`) lock during matches, dare runs, and chapel visits, and added quick-swap hotkey `B` (`swapBall()`) whenever you have 2+ balls in your pocket.
  - `tryCatch` allows immediate catches (`k.tt < .2`) once the ball has bounced off a surface, prevents accidental pre-bounce `'early'` catches on called shots, and evaluates the buffered catch *after* `stepBall`.
  - Replaced the slow-mo-stretched `0.24s` auto-catch buffer with a `0.07s` real-time buffer (`rdt`), aligned `halo2` and `tryCatch` on shared `catchDist`, and scaled catch probability by circle size (`catchChance`: 100% at `d <= 0.55 m`, tapering to 12% at `1.65 m`, 0% beyond). `halo2` shifts from white -> orange -> gold -> mint green to show odds. Failed in-reach rolls trigger `bobble()` (cloth slap, `"Off the tips!"` / `"Slipped!"`, pops loose with `0.32s` cooldown so you can still scramble to save it).
- **Checked:** `node --check` on all modified files, `physics.test.mjs`, `shots.test.mjs`, automated simulation checks for air catch, 1-bounce final ground, sacrificial shots + solver, close-range catch, `catchChance`, and scout shots in Valparaíso & Bangkok, plus live browser verification at `http://127.0.0.1:5188` (bought ball, opened call editor `C`, toggled `4 No catch (let it go)`, zero console errors).
- **Next:** human playtest on `127.0.0.1:5188` to tune the catch probability curve / bobble feel and scout difficulty, then commit/merge or continue onto clothes.

Several people can already act at once. Each kid has their own ball, physics and thinking, and `frame()` moves them all.

- One scout per town: Juno in Valparaiso, Teo in Bangkok (`scout` in `places.js`). The other kid stays available for matches
- New file `game/js/scouts.js`, mixed into `Game` like `Loop` and `Luck`. Hook at the top of `ai(k, dt)`, only when there is no match, dare run or chapel visit
- **Look:** walk to a random clear spot, look around, run `solve()` a little each frame, keep a shot of the right difficulty that `rateDare()` says is visible and possible for the player
- **Try:** throw it themselves with `throwSoon()`, then the existing chase and catch. Up to three goes. If they never land it: "I can't do it. You try", worth more
- **Hold:** chalk X on the ground, stand 1.3 m to the side, label over their head
- **Take it on:** `E` nearby sets `this.call` and `k.call`. You must throw from the X. A failed try keeps the shot
- **Landed:** coins by risk, a grudging line, difficulty up one, and off they go. Save the count per town
- Start only when the player has a ball and the tutorial is done (`!this.tut`)

The owner sees this as the better way to test shots than a whole match.

## Exact parts: how they work and how to add one
A part has the name of its surface, a dot, and its own name: `lamp.bulb`, `mural.eye`, `mural.eye.pupil`. A hit on a part also counts for everything before the dots, never the other way round. The rules are in `game/js/parts.js`.

- **Calling:** press `C` and point. A small part is offered even if you're about 3 degrees off. `X` goes on to the whole thing, then to anything smaller inside it. Dares, scouts and matches name parts now and then (`parts` in `solve`)
- **Identical parts** share one name: "a window sill on the blue house" is any of its sills, "the cat's eye" either eye. Parts are named per house, so the sentence always says which one
- **Counting:** like tennis, any of the ball over the painted line is in (`LINE`, 3 cm)
- **Risk** comes from size, and drops a little when there are many. Give `risk` by hand to override it
- **The green** uses the real ball's steps for parts, and a notch is green only if all of it works. The aim helps about two thirds as much as for whole things

**Add a shape** (needs Blender): give the piece `surf='lamp.bulb'` in the town script and name it with `P.tag('lamp.bulb','a streetlight bulb','glass')`. To cut a part out of a scanned model, use `bits`. `facade()` and `awning()` name their own windows, sills, doors, steps, shutters and edges. Then `./build.sh <town> col <any sky> .595 35`: it changes only what's solid, not the baked light.

**Add a painted part:** put it in `PICTURES` in `parts.js`, in fractions of the picture, and let the painter read the same numbers. Letters are placed by measuring the font, so check them by eye.

**Then measure:** `node assets-src/parts.mjs <town> <part>` says from how many places it can be hit and caught, and how much of the meter is green. Remove what nobody can hit (sills across the street in Valparaiso went that way).

- **Checked, 22 December:** all three test files; dare runs, matches and scouts in the browser in Valparaiso and Bangkok; real keys for calling, throwing and near misses
- **Hard on purpose:** the painted finger and ball on the ceiling in Rome need nearly full power from right underneath (green on 5 to 10% of the meter). Wheels of the 802 and the tuk-tuk are 5 to 20%
- **Seen, not fixed:** if a scout's X is right by the ball machine, `E` buys a ball instead of taking the shot

## 4. A map from an address

### Can we use Google Street View? No
There's no official Street View MCP that I found. Google's own Maps MCP covers places, weather and routes (from search results; I didn't test it). The bigger problem is the rules. I read these on Google's site:

- The [Maps Platform terms](https://cloud.google.com/maps-platform/terms) forbid bulk-downloading Street View images and creating content from Google Maps content
- The [tile policies](https://developers.google.com/maps/documentation/tile/policies) give building 3D models as an example of what not to do, and rule out image analysis and machine interpretation

You looking at Street View yourself for a feel of a place is a different thing from a tool that builds from it. This is my reading, not legal advice.

### What we can use instead

| Need | Source | What I found |
|---|---|---|
| Building outlines, streets, steps, shop names | OpenStreetMap, open licence with credit (ODbL) | Tested on five places, 30 to 231 buildings each. No key needed |
| Shape of the hillside | Open terrain tiles | Tested, works. No key needed |
| Building heights | OpenStreetMap | Only 11 to 43% have a height or floor count. Overture Maps may fill gaps; not tested |
| What it looks like | **Your own photos or a phone video walk** | Best source: no licence problem, and it's the memory that matters |
| | Panoramax street photos (CC BY-SA) | Tested: 60 near Perugia's centre, 54 in Seattle's Capitol Hill, none in the Valparaíso, Bangkok or Tokyo spots |
| | Mapillary street photos (CC BY-SA) | Probably wider coverage. Needs a free account key; not tested |

CC BY-SA photos are safest as reference to look at, not as textures in the game: textures would bring credit and share-alike duties.

### The builder, tested on Perugia
Pictures: `shots/perugia-dressed.jpg` and `shots/perugia-dressed-air.jpg`. Fetching takes seconds; building and five pictures take about 35 seconds.

1. `assets-src/maps/fetch.py`: outlines, streets, covered alleys, shop names, slope (OpenStreetMap and open terrain tiles)
2. `assets-src/maps/styles/umbria.json`: what this kind of town looks like (wall colours, stone, shutters, roofs, paving, awnings)
3. `assets-src/maps/dress.py`: adds windows, shutters, doors, shopfronts, roofs, tunnels, steps, lamps, cables and cafe tables by those rules. Streets are as wide as the real gap between houses
4. `assets-src/maps/places/perugia.json`: notes from looking at photos, such as "photo 202, right side: yellow ochre plaster". The builder finds the building by looking from where the photo was taken

```bash
python3 -I assets-src/maps/fetch.py 43.1107 12.3890 125 previews/maps/perugia
```
```bash
python3 assets-src/textures.py sources/ph/tex previews/maps/tex
```
```bash
PH="$PWD/sources/ph" TEXOUT="$PWD/previews/maps/tex" /Applications/Blender.app/Contents/MacOS/Blender -b -P assets-src/maps/dress.py -- previews/maps/perugia umbria sources/ph/hdri/kloofendal_48d_partly_cloudy_puresky.hdr "$PWD/previews/maps/perugia" corso:43.110339:12.388375:350:26:l
```

**Photos.** Wikimedia Commons has 395 openly licensed photos within 150 m of that spot, and only 21 near the Valparaiso one. About twenty of Perugia's are one person's walk (Robot8A, CC BY-SA 4.0) and record position, compass direction and lens, so the same view can be rendered and compared. They are for looking at only: no pixels go into the game. OpenStreetMap needs a credit wherever the map is used.

**Real versus made up.** Real: building outlines, street layout, slope, covered alleys, shop names and roughly where they are. By rule: window positions, most heights, doors, colours without a note, all small objects.

### Perugia in blocks (`assets-src/perugia.py`, branch `more-perugia`)
The owner liked it, and it is now one of two looks: `perugia_stone.py` dresses the same solids in stone. How, and what is left: "Two looks from one layout" in `docs/levels/perugia.md`. **Done:** a square, a lane with a balcony and a terrace round the unchanged alley, 242 to 661 m2, 16 dares. **Checked:** physics, shots and solid tests; the whole loop walked with real keys; calling a ball back between rooms; dare runs in three rooms and a match on the landing, no errors. **Next:** let the kids walk between rooms (the six lines are in `docs/levels/perugia.md`), then the owner's opinion. The notes below are about the first alley, and its shapes still hold, but the stair loss is now a cellar hatch at its foot and the garden gate on the terrace.
- **Build:** `./build.sh perugia full kloofendal_48d_partly_cloudy_puresky .595 35` makes the stone look (over 2 minutes). `LOOK=blocks` in front makes the blocks, into `previews/` unless you add `SAVE=1`. `col` instead of `full` updates only what's solid. Sizes are at the top of the script
- **Sizes:** landing 8 x 11 m; 8 broad steps up 1.2 m; arch 3 m wide, 4 m high; stair 4 m wide, 28 steps, down 4 m over 14 m, then a covered passage that turns left
- **Changed from the plan:** the Corso is only 3.4 m deep, so a ball comes back through the arch. Bell 34 cm, not 25. The drain is a 2.4 m wide mouth at the foot of the brick house, not beside the steps: a small one almost never caught a ball. The cat's balcony is 2.7 x 1.25 m for the same reason
- **Losing a ball:** `ride` in `places.js` has `steps` (the stair), `drain` and `cat`. A `ride` can now end with a test that must also be true, such as "slow enough for the cat". There's no water, so nothing is ever "at sea", and the lucky returns in `luck.js` don't happen here yet
- **Measured:** every toy can be hit and caught from the landing except the Corso, which needs you near the steps. In a rules-only simulation, 13 to 19% of throws nobody tries to catch are lost, and 3 to 8% when the player usually catches. The stair takes most
- **Not real:** the baked light is lifted (`lift` in the script) so nothing is dark. Remove that at step 4. Thin pale lines show where some blocks meet

### First Perugia, rejected (kept in git history, branch `catch-and-scouts`)
- **Location & layout:** Centered on Corso Vannucci meeting the Via Scura archway and stepped medieval alley (`OX=-43.5, OY=2.5` from `previews/maps/perugia/map.json` + `t.png`). Full Umbrian detail + 3D colliders in the ~30 m playable zone, lightweight `far:` skyline outside (~50.5k tris, 3.8 MB JSON, 1.4 MB baked lightmap, `sky_perugia.jpg`).
- **Features:** Carved open stone archway through the Via Scura bridge house with overhead ringable alley bell (`dyn: bell`), 48 stepped herringbone-brick stairs with stone lips (`steps`) and overhead flying-buttress arches, seamless tilted Corso Vannucci stone paving (fixed street-strip seams), playful invented Umbrian shop signs (`PASTICCERIA LUNA`, `CIRCOLO RIMBALZO`, `BAR GOMMA`, etc.), cafe tables & parasols, stone bollards, bench + boombox, bin (`cup`), ball machine, Juno scouting, 8 Perugia dares, and downhill Via Scura loss hazard (`ride: { steps: ... }`).
- **Textures:** Added `rubble`, `ashlar`, `slabs`, `herring` from `previews/maps/tex/` into `textures-src/tex/` and repacked `game/data/textures.json` (116 textures).
- **Architectural 3D colliders (all places):** `Place.facade(..., detail=True)` now carves recessed window/door/shutter openings and emits protruding sills, lintels, surrounds, door steps, and shutter hoods; `Place.awning` emits canopy + valance + strut colliders; `Place.rail` emits handrail + posts + baluster screen; `game/js/physics.js` upgraded to a 3D `(x, y, z)` spatial grid; `Place.export_col` (`col` mode) updates colliders in ~2s without re-baking lightmaps. Regenerated `valparaiso.json` (343 colliders), `bangkok.json` (243), `chapel.json` (88), and `perugia.json` (888).
- **Checked:** `physics.test.mjs` (including new window sill corner oblique deflection, sill top drop, window recess jamb+glass, shutter hood, hotel ledge, and awning valance tests), `shots.test.mjs`, Perugia arch clearance + 13 hard scout shots, and live browser playtest in Perugia on `http://127.0.0.1:5188` (travel from bag, walk to Via Scura arch, throw & bounce off facade with zero console errors).
- **Next:** Playtest Perugia + new architectural corner bounces, optionally layer in personal Perugia photos into `assets-src/maps/places/perugia.json`, and decide whether to commit/merge `catch-and-scouts` or tackle clothes next.

### Old prototype notes (superseded by `perugia.py`)
- Not playable: no collisions, no baked light, nothing exported to the game
- Too heavy for a browser as it is. Only the playable corner should keep full detail
- Thin seams show where street strips meet
- Real shop names are on the signs. Decide whether to keep them

### To decide together
- Which corner of Perugia? Via Scura is a stepped alley off Corso Vannucci, with an arch at the top
- Can you supply photos or a walking video of it?
- Faithful, or "how you remember it"? The second suits this game, and forgives missing data
- One square to play in, or a whole block to roam?

## Rules learned the hard way
- **Towns cost coins, once (25 December).** `game/js/fares.js` has the prices. Saves from before keep every town they have been to. Not balanced by playing yet
- **An iPhone couldn't join a laptop's room (fixed, 25 December).** Safari and Chrome round `Math.sin`, `Math.hypot` and `x ** 1.5` differently in the last digit, and the walls were built with them. In everything that is solid, moves or decides (`sim/`, `map/`, `physics.js`, `parts.js`, `places.js`, a place's own `index.js`) use `sim/dmath.js`. `assets-src/engines.test.mjs` finds slips and plays a long game in both engines (needs a Mac for Safari's)
- **Thumbs, after the first real iPhone (25 December).** iOS took a resting finger away: a held throw ended by itself and nobody could aim. `touch.js` claims `touchstart` and `touchmove` now, and a touch the phone takes away cancels instead of throwing (not confirmed on the phone yet). Calling a shot: tap on the thing (`pickAt` in `loop.js`, `through` in `render.js`), a small panel at the top, twists behind a button, the whole screen turns the view. The camera follows the ball by itself on a phone (`isOn` in `players.js`), and the button at the top left has the settings, in a room too
- **Full screen on phones.** `fullscreen.js`: Android with the first tap, an iPhone from the Home Screen (`game/ui/app.webmanifest`)
- **The ball says its own goodbye (25 December, McKane: "these goodbyes are solid!").** Six voices, from its name first and then its body: grand, quick, heavy, old, light, plain (`voiceOf` in `goodbyes.js`, the words in `goodbye-lines.js`). A page is where it finds itself, something it remembers, its dream; `save.heard` keeps lines from coming back soon. Whimsical and not romantic. It may imagine things after it is gone, and is never wrong about what the player did. Before writing more: `docs/WRITING.md`. Still in the old voice: the strangers, the loudspeaker, passengers and kids' chatter
- **Walking on by yourself after a click (again, 25 December).** In McKane's browser a click swallows the release of every key that is down. The guard in `main.js` only watched the key pressed last, so Shift, a jump or any key right after the click switched it off. Now `game/js/keyguard.js`, with a pretend keyboard in `assets-src/keyguard.test.mjs`. The price: in such a browser whoever really goes on holding W through a click may have to press it again. If it comes back: `copy(keylog())` in the console, right after it happened
- **Missed balls thrown back at random (fixed, 25 December).** The lesson for new players (`tut`) threw every miss back until a *called* shot was landed, began again with every Play and every new ball, and was forgotten when you travelled. Now only before the first landed shot (`game.learning`); five landed shots end the lessons (`lesson` in `saves.js`)
- **The bag opening by itself with Shift + click + W.** Not reproduced: the bag opens when the browser takes the cursor back, and it seems to do that in the middle of a click. Now it stays shut while a key or the mouse is busy, and Esc opens it
- **Stuck direction after a catch (fixed).** When frames drop, the keyboard's "still held" repeat can arrive after the key was let go. `main.js` now ignores repeats for keys that aren't down. Saving also waits about a second, so it no longer lands on the catch
- **Gameplay before world building** (owner, 22 December). Maps are mostly for trying shots
- **Use a research subagent** for reading papers and long pages, and ask for findings only. This conversation filled up on picture sheets, code dumps and papers read in full
- View few pictures at a time. Each big sheet costs a lot of room
- **Every rejection from a reviewer means research first.** Look up how others solved that kind of problem, write down what it changes, then edit. Judge progress by a before-and-after a player would notice, not by the score. (Owner's rule, 22 December)
- **Never put a `//` note in the middle of a line in `physics.js` or `world.js`** until they are formatted too. Lines there are very long, so the note switches off the rest of the line. It has broken loading twice. Use `/* */`
- `node --check` only works here because of `"type": "module"` in `package.json`. It also can't catch the mistake above, so always load the game too
- Wait for the loading screen with `loaded()`. Never hide it by hand
- Test on `127.0.0.1:5188`, never `localhost:5188`: that one may hold the owner's own saved game
- Help that plays for you is a setting, off by default
- Shell commands: a stray `cat >` waiting for input hung for two minutes. Run slow things side by side
- The page is private. Say "updated", not "published"
- `sources/` (Blender source files) and `previews/` aren't in git

## Dogs (branch `dogs`)
- `game/js/dogrig.js`: a dog's body (fur in layers, gaits, paws that stay planted, springs in ears and tail). `game/js/dogs.js`: what they want and do. A place turns them on with `dogs: { file, yard, seed, barks, perches, hides, list }`; without it nothing loads A dog file with `map` and `nor` pictures gets a sculpted skin with short fuzz instead of layered fur; brows move if it has brow bones, and `size` in its look scales the whole dog.
- Small hooks in `game.js`, `main.js` and `hud.js`, sounds in `audio.js` (`Snd.dog`). A ball in a dog's mouth has `st === 'mouth'`; it always comes back, and R calls it back at once
- Checked: ten simulated minutes without leaving the yard, fetch, digging, petting, tug, a match, the other towns
- Next: a look on a slower computer, and tuning how often they do things after somebody has played with them

## Phones and the living room (25 December, branch `phones`)

**Done.** `Living room.command` (`serve.mjs --living`, port 5218) opens a room page with a QR code (`game/js/qr.js`), the address (`lan.mjs` chooses it) and the code, or says why phones can't come. Phones: a lighter picture (`game/js/detail.js`, also in Settings as Picture), a menu button, tappable shot calls, layouts for upright and sideways, no zoom or pull to reload, a locked phone gets back into its room. Phones may cache what they fetched and revalidate it (private things never).

**Checked.** In the desktop browser at phone size with made-up touches: joining by link, picking a ball, a two-device R-I-S-K-Y start without desync, running, looking, throwing, calling a shot. Tests: `qr`, `lan`, `detail`, `rejoin`, `server`, and net, sim, lend, leave, saves, names, modes, freeplay, room. The QR code was read back by Chrome's own reader.

**Not checked.** Any real phone. Starting with `--living` for real (opening to the network, the firewall question, `caffeinate`, opening the browser).

**Open.** A plain http page may not keep a phone's screen awake (no wake lock). The first load is about 31 MB. Phone memory is the main risk on older iPhones: the game holds a few hundred MB. The Controller button does nothing useful on a phone. Three.js and two fonts still come from the internet.

## Speed (25 December, branch `perf`, cut from `phones`)
**Seeing it.** `?speed=1` after the address (remembered; the panel's "off" forgets it): frame time, where the program's time goes, the size the scene and canvas are drawn at, and "test drawing", which times the picture with one part left out at a time. `game/js/speed.js`.

**Done.** The 13 MB of photographs are no longer fetched: `data/colours.json` holds the one colour each becomes (run `assets-src/colours.js` again after `bundle.py`). Valparaíso no longer lists every triangle to ask about snow. Phones only: scene at 1.5x into a 2x canvas with sharpening, shrinking no further than 1.125x; the near shadow picture every other frame.

**Measured on the Mac (M4 Pro), Valparaíso, 844x390 phone setting.** Program 2 to 5 ms a frame (green meter, risk, the kids' searches and their rays; spikes to 6). Simulation 0.05 ms offline, under 0.4 ms a frame with 8 people at 60 ms ping. About 1 to 1.4M triangles a frame, half of them for shadows. Loading: town build 0.5 s warm (plants 0.28, pieces 0.16), far more the first time.

**Not checked.** Any iPhone: all of the above is this Mac.

**First real iPhone (25 December, Chrome on iOS 27, `speed.log`).** 16 to 24 pictures a second, 3 to 12 at the worst. Every part of the program ran 8 to 12 times slower than on the Mac (simulation 0.6 ms, drawing calls 10 to 16 ms for about 210), which is more than the chip explains: Low Power Mode, heat or a browser without its compiler. The panel now times the device itself and says how often the screen asks. The green was the worst: 4 to 15 ms, up to 180 with an exact part called. It has a time limit now (`scan` in `loop.js`, `landing` in `dares.js`). Drawing test at 1x: 32 ms, of which town and people 28, shadows 6, last pass 4, half as sharp saves 5. Ready after 32 s.

**Lighter on phones (25 December).** Nearly half of all drawing was shadows. The one from above is taken every sixth frame, plants are built from lumps with fewer corners (`D.plain`), townspeople are drawn up to 38 m. In Valparaíso: 1.03M triangles down to 0.79M, 260 draw calls down to 223. The owner compared the pictures: fine. The owner's phone (an iPhone 12, hot, no Low Power Mode) had not loaded this or the green's time limit yet: look for a `device` line in `speed.log`.

**Why iPhones are so slow: http (25 December).** The panel's device test took 19.6 ms on an iPhone 12 and 17.2 ms on a newer one, 0.2 ms on the laptop: no compiler. WebKit turns it off for plain http pages that aren't localhost (Enhanced Security; WebKit bug 324968, `EnhancedSecurityTracking.cpp`). `serve.mjs --lan` and `--living` now also serve https one port up with a certificate they make themselves (`secure.mjs`, `home-cert/`, never in git), and send iPhones, iPads and Safari there. The phone warns once. Not yet confirmed on a phone: the `device` line should fall below 1 ms. https is another origin, so what a phone saved under http stays behind there. The numbers above were all taken without a compiler: judge the drawing again before making anything plainer.

**https works; an iPhone 12 dies (25 December).** On a newer iPhone the device test fell from 17.2 to 0.30 ms and loading from 31 to 6.6 s. The owner: a lot cleaner, but just off smooth. Only one measurement, right after loading (21 a second, drawing 4.7 ms, already shrunk to 0.75), so what limits it is not known. An iPhone 12 (Chrome) crashed several times before its first measurement; the cause is not known, memory is the suspect. Phones on the home network now report every loading step and their speed by themselves (`trace.js` to `speed.log`, no panel needed): the last line of a `page` shows where it died. Memory in Valparaíso, measured in Chrome: 390 MB while loading (was 480), a trip 625 (was 800 and more, both towns at once: `forget` in `main.js`). About 70 MB of it are the 138,000 bounce shapes as separate objects (`phys.cols`), 28 MB the fine grid.

**The iPhone 12's crash found (25 December).** It played Valparaíso at 40 to 57 a second and died each time a room took it to the snow house: two towns on top of each other. A guest's phone now loads the page again and starts in the room's town (`restart.js`, its seat waits). Not confirmed on the phone. Not covered: a phone that hosts, and trips in Adventure (only `forget` helps there). Newer phones start near 60 and sink to 30 to 40 in the snow house after a minute or two while the program takes 5 ms: the drawing or the heat, that is the next thing to look at.

**Also (25 December).** Ball machines open the ball menu online too (`swap` in `net/online.js`; not in a match for letters or in Catch). Jeanette and Gooch are back at the snow house: since the overhaul only people with `wear` appear. Gus and Pip are still written down there without one.

**The iPhone 12 plays the snow house (25 December).** The restart works: no crash. 35 to 48 pictures a second there with 4 to 6 ms of program, so the graphics chip is the limit. Half the sharpness saves next to nothing (measured on the Mac), triangles do: `lod.js` gives shadows and people and dogs further away rougher shapes, winter twigs have half their strokes, far and soft shadows take four samples instead of sixteen. Triangles a picture: Valparaíso 0.79M to 0.67M, snow house about 0.95M to 0.70M. Not measured on a phone yet. One newer phone (10.0.0.3) runs programs at 5.9 ms where others need 0.3 and sinks to 25 a second: its compiler seems half off (Lockdown Mode or something like it?), ask the owner. If it still drops: the snow (54k), brick lines (39k), clothes close by.

**Also.** What others do in a room fades with distance (`from`, `faint` in `audio.js`). The selection page has its own layout on phones, upright and sideways (end of `select.css`); making your own person sideways was not looked at. Jeanette is about 70 now, with `set` hair (the short waves with more air, made in `body/store.js`). Mercury (painted from the owner's photos of the real one) and Callisto are family balls 25 and 26 (`joined` in the catalogue keeps the others' looks as they were).

**Additional characters (25 December, night).** The server keeps everybody people made in `characters.json` next to `serve.mjs` (never in git), through `/characters` (`characters.mjs`): only for this computer, the home network and whoever has the invite key. `game/js/characters.js` is the browser's side: it stores whoever is finished, hands over people from before this existed when the game opens, and keeps its own copies for when there is no server. The select screen has "Additional characters" (`openExtras` in `ui/stage.js`), also in a room and in the middle of a game. Picking one makes them this device's own; another name makes another person. There is no button to remove one yet: take them out of the file while the server is off. A link to a room no longer shows the menu first. "Local multiplayer" is called Hotseat RISKY.

**Phones thrown out at the house door, and characters in rooms (25 December, night).** Safari and Chrome build the maps from Lil Rippers a last digit apart (sine, hypot), so the host refused every iPhone in the house, the alley, Mexico City, Orem, Malibu and Cappadocia. `rip/bounce/even.js` puts everything solid on a grid of 1/131072 m, and `engines.test.mjs` now compares every place in `places.js`, so a new town can't be forgotten. A guest who was still loading when the room moved on was thrown out too: `load` in `net/lobby.js` now makes one trip after the other. Tried with a real WebKit page as the guest, on this Mac.
Characters: the room page has "Change character" while everybody plays (`Table.change`), somebody who comes into a running game without ever having picked gets that screen, and what is half made is kept (`save.draft`). A home-screen app on an iPhone has storage of its own, so the host remembers who was made in the room (`Room.made`, kept in the host's `save.madeHere`) and everybody sees them in the list; whoever has nobody of their own keeps the one they pick (`adopt`).

**Q in freeplay and in rooms, Play.command, Grandma's Bluebird (25 December, late).** Q did nothing with a family ball or a copy (so never in freeplay), and never in a room. Alone it is the real bounce now. In a room it is only drawn (`showTap` and on in `bouncing.js`): the rules keep the ball in the hand, so it can't get away, and the others hear of each push by `BTN.BOUNCE`. The simulation ignores that bit, so the protocol number stays 6. `Play.command` (`play.mjs`) lists the servers on this computer and starts the game. The Bluebird is `bluebird` in the catalogue, crocheted in its outline too. Tried in two browser tabs, not on phones: there is no button for the bounce there yet.

**Home and away in one room (25 December).** `Living room.command` hosts, `Invite far away.command` (`share.mjs`, Tailscale Funnel) opens the way in from the internet; the room page then shows "Copy link for far away" (`lookFar` in `net/lobby.js`). Only the hosting computer needs Tailscale. Tried on one Mac with a made-up entrance: host, a phone at home and a far player without any direct connection (all through `relay.mjs`) in one room, walking and changing balls. Not tried: the real Funnel, which the owner's Tailscale account has to allow first.

**Dare runs in a room (25 December).** In free play everybody presses G for a run of their own, all at once. A dare travels as an ordinary called shot with `dare: 1` (begins a run) or `2` (goes on), thought up on the player's own computer (`dareStep`); points, misses and bests are in the shared rules (`s.runs` in `net/rules.js`), so all computers agree and latecomers have them. Board at the top (`ui.board`). PROTO is 5: everybody has to reload. Tried in two tabs: two runs at once, landed, missed, over. Test: `assets-src/dares-net.test.mjs`. Not in it: the extra for a perfect release or catch, which a run on your own has.

**With the maps of Lil Rippers (25 December).** All seven new places load with a phone's light picture: 0.24 to 0.77M triangles, no heavier than the snow house. Tried in one room: a computer and a (made-up) phone vote at the front door of the snow house, both arrive inside, the phone by way of its restart; a dare run in the house. PROTO is 6. Not tried: a real phone in the new towns.

**Next.** Read the panel from the phone. If the drawing is the limit: fewer shadow triangles (leaves), then a 9-tap shadow filter. If the program is: a time budget for the searches (`scan`, scouts, kids, risk). Loading: `slim()` in the Blender towns (0.25 s), plants and pieces of the built town.

