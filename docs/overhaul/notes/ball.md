# ball

The ball now does the same thing every time, goes where you point, and is about 13 cm across so you can see it. The eight abilities work, and the preview shows exactly what the real ball will do. Every number is in the tuning panel: groups `ball`, `throw`, `catch`, `fit`, `abil`.

## Players: stats and signature moves
`sim/stats.js` is the only place that turns the six numbers into anything, `sim/signature.js` holds the meter and the fourteen moves. Tuning groups `stats` and `sig`. The header of `signature.js` explains every field and event.
- `setPlayer(sim, slot, { stats, sig, height })` right after `sim.join`. It empties the meter
- What counts in flight travels with the ball (`sArm sAim sSpin sigR`), so the preview and the solver are always that player's own throw
- Range from 1 to 10: top throw speed -16% / +16%, time to let go late -19% / +23%, reach -16% / +16%, run -12% / +12%, jump -10% / +10%
- **Height**: `smallOf(tall)`, under 1.35 m, throws with both hands from over the head, in the middle, 0.15 m in front: 1.30 m up for 1.05 m. `handHigh(tall)` gives the height for whoever plans a throw. Reach, legs and climbing are the same for everybody. There is no hop
- **Roller** slows down going up and drops off when it has no speed left, so it comes back to you. Before that it rolled over the roofs and out of town
- **Ghost** gets through things up to 4 m thick, and comes out under a roof only if it went in under one, so it does not leave the chapel. It waits 4 seconds at most
- **Rewind** comes home at 30 m/s at most, however far you ran. After a second it is in your hand whatever was in the way
- **Portal** goes in where it is and comes out at the thing you point at, straight away from it, as fast as it went in. It starts at that surface, so touching it does not count as a hit. No room there, nothing there, over 25 m away or over a bin: `signo`, and the move keeps waiting
- **Anchor** hangs the ball on a rope to a point 2.5 m above it (less under a roof) and it swings round that without losing speed. Press again to let go; otherwise it lets go after 2.5 s or when it hits something
- A catch press left over from a lost ball used to catch the next ball one tick after the throw. Fixed in `stepHands`
- **The aim changes at release.** `stepHands` moves `p.aimx/y/z` off the wall when the ball leaves. A preview of a throw takes the aim as pointed, from before that. Give it the moved one and it is moved twice: 0.046 cm off in one throw of some 1500. `throwfx/path.js` does it right
- A ball somebody else catches (`share.js`) loses its move: it is an ordinary ball again

### Balance, measured
Share of throws that do the dare, 200 throws from the best throw each player found, with human mistakes and an empty meter. p13 and p14 came later: 75.9 and 74.8. p09 with 1.98 m and new numbers 77.1, p06 with 1.88 m 75.0 (d6 only 4 for both, against 14 to 42 for others). Means over 20 dares in the four towns: ordinary 77.6, p01 77.2, p02 75.1, p03 77.0, p04 76.0, p05 75.2, p06 75.7, p07 76.0, p08 75.5, p09 78.2, p10 75.2, p11 76.3, p12 75.8. One dare can be 15 points off by the luck of the search (`b6`, `vs10`, `d6`), so do not read much into a single cell.

The child p07 against an ordinary player: d6 42 to 20 (longer search), d8 19 to 20, b7 (blind throws) 0.8 to 1.0, b14 98 to 98, b15 67 to 67, b4 64 to 71, d2 100 to 99, vs3 97 to 98. vs10 is 59 to 75, one search each, which is 27% more throws. Thrown blindly, without practice, they do need more on d2 and b15. `node tools/look.mjs tools/scenes/dares-people.mjs` counts blind throws at the bus, boat and bells in the running game.

p14, the smallest (0.85 m, arm 4, speed 2), can do every dare in the four towns. The hardest: vs16 11%, d6 12%, d8 17%, b11 33%, b10 34%. In the running game d7, d8, b7 and b8 all come up in blind throws.

The moves themselves are proven to work, not balanced against each other.

## Next, first: a Clean catch that people see
Not started. The throw effects agent counted 50 catches with good timing: 31 Perfect, 0 Clean, 19 Caught. A slightly early press closes the hands at 0.88 m, and `catchBall` in `sim/throw.js` grades that distance. Grade how close the ball comes instead: `loose ? d : passing(p, b, -T.catch.late, 0.15).best` gave 32, 6 and 12 in their trial. Wanted: about half Perfect, a quarter Clean, a quarter Caught, and a test for the three. It changes the sim (the meter fills by grade), so tell net.

## HORSE: whoever copies gets the move and the trick

The rule is in `PLAYERS.md`. There used to be a search that worked out what somebody needs. It is gone: too complicated for what it did.

- `sim/loan.js`: `lend(sim, slot, loan)` and `lend(sim, slot, null)` are all that writes. A loan is a flat object of numbers, only what is lent. Giving back restores every number, the meter too. A second loan takes the place of the first. It survives `give()`; `setPlayer` ends it
- `useOf(p, b)`: what a copier gets, `{ kind, lvl }` and `sig` if a move was ready. Only reads, true in the tick of the `throw` event and right after it. `rides(phys, call)`: does the shot need something that drives (then wait up to `ROUND` seconds)
- `EVEN` in `state.js`: the same numbers for everybody. Only `game/js/lending.js` uses it, for a match on one computer with two or more people. Never online
- `game/js/lending.js`, one computer: `loanOf(k)` says what somebody should have right now and `lendFrame()` sees to it. Computer players start from the setter's throw and change it until it does the call with their arm and ball (`copying`)
- A shot off the bus or the funicular: computer players first look for a throw that works right now. If there is none, they wait at the spot until the thing is back where it was, `ROUND` (50) seconds at most, and look at it (`copyOf`, `comes`, `c.when`). `LEAD` is the 2.1 s from the start of the wind-up to the ball leaving the hand: every plan reckons with things as they will be then. People: nothing changed
- Not every spot can be walked to (`node assets-src/ways.mjs` lists where they get stuck). Somebody who is stuck turns up near the spot where the camera sees neither the old nor the new place, and walks the rest (`appear`, `shows`, `waysTo`). Stuck in full view: first they walk out of it. If nowhere is hidden for 25 seconds, they throw from where they stand, and that copy is mostly lost
- What `inputOf` gets is a share of what somebody can run. For a copy it is divided by their own speed, or slow ones never keep to their plan. For all other running of computer players it still is not
- The start of a throw stays with the body: people under 1.35 m throw from beside the head (`handOf`)

Tests: `node assets-src/lend.test.mjs` (quick), `... shots 40 out.txt` (each of the fourteen sets 40 shots, p14, p09 and p11 copy them; hours on a busy machine), `tools/scenes/lend-here.mjs` and `lend-kids.mjs` (browser). `... first 5 out.txt` takes 70 set shots until p14 and p09 land one each, and says for the hard ones how often the setter would do it again. `... kids 3 previews/kids.json` makes the shots for `lend-kids.mjs` (NTH=0,1,2: only these, three at most in one run; TRACE=1: where everybody is). `lend-appear.mjs`: turning up out of sight, as a strip of pictures. `dares-small.mjs`: the dares that need the running game.

Counted on 24 December 2026, ball sizes as on the cards. 70 set shots: 130 of 130 copies by p14 and p09, 6 of them after more than 200 throws. Computer players in the browser, their deliberate misses switched off: 80 of 84 with the 14 moves, 6 of 6 off the bus and the funicular. Known: p12's portal shot (plant, blue) always fails for them, because `flight` leaves out balls lower than 0.65 m; p14 and p09 do it at the first try. `assets-src/range.mjs` finds throws for the tests, the game does not use it.

## Contract changes
- **Ball radius is about 0.065 m** (was 0.033). `specOf` must give `r` in metres, 0.05 to 0.085, times `T.ball.size`. `sim.give` keeps every number in safe limits. A radius under 0.045 is taken for an old saved ball and doubled.
- **`kind` is a number**, `abilityIndex(id)`. `lvl` runs from 0 to 1, so gacha must scale its level. `grav drag curve` are multipliers, 1 is ordinary.
- `hit` events: `kick` is gone, `i` (incoming velocity) is new. Surfaces have no random grain any more, and `wildness()` always returns 0.
- `simulate(phys, b, T, onHit, onStep, p)` lost its step-size argument. It calls `onStep` 60 times a second.
- New player field `arm`: how far the throwing arm stretches, less near a wall.

## Exports
- `sim/throw.js`: `throwAt(phys, spec, hand, aim, power, lob, t)` gives a ball in flight. Also `fit(spec)`, `fitAim`, `reaches`, `speedOf(power, lob)`, `launchFrom`, `stepBall`, `handOf`, `reachOf`, `catchDist`
- `sim/preview.js`: `preview(phys, { ball, hand, aim, power, lob, t, bounces, time, stop, p, press })` gives `{ points, hits, b, aim, miss, short }`. `short` means not enough power. `press(i, b)` answers "is the button down in tick i?"; leave it out for no press. Magnet needs `p`.
- `sim/abilities.js`: `ABILITIES` (`name` and `say` are for the screen), `abilityIndex(id)`

## Abilities
| | does | costs |
|---|---|---|
| boomerang | after a bounce, turns back to where you threw from | not to where you are now |
| sticky | waits on the first wall. Press to let go early | loses speed |
| feather | hold to fall slowly | a limited amount |
| comet | faster after each of three bounces | harder to catch |
| slam | press: straight down | once, and a weak bounce |
| hop | press: jumps off the air. At level 1, later is higher | once |
| magnet | after a bounce, bends to you | only while you stand still |
| mirror | two perfect bounces | the third one cracks |

## What the integrator must connect
1. **mover**: `BTN.ABILITY` is on Q (one line in `loop.js`). Controller and touch have no button for it yet.
2. **throwfx**: `ability` event `{ id, kind, lvl, what, n, x, y, z, nx, ny, nz }`. `what`: `turn`, `grab` `release`, `float` `drop`, `boost`, `hang` `slam` `impact`, `hop`, `pull`, `mirror` `crack`. Nothing draws these yet.
3. **throwfx**: `catch` now has `q` (0 to 1), `grade` (`perfect` `clean` `snatched`), `off` and `early`. New event `whiff { d, why: 'early' | 'late', off, miss, x, y, z }`. The old `juiceCatch` in `loop.js` still works out its own grade, and `catching.js` still says "Snatched" on its own rule. Both should read the event, or the screen and the simulation will disagree.
4. **gacha**: `specOf`, as above. `ball.js` is yours: I only changed the radii in `TRAITS`.
5. **motion, body**: the hand holds a 6.5 cm radius ball. `handOf` uses `arm`.
6. **map**: `MATS` can have `scrub`, `comb` (`'down'` or `'level'`) and `roll`. Bins are a ring with a soft floor.
7. **net**: run both sides on the same `tuning` values. They change the simulation.

## Lines touched in shared files
- `loop.js`: imports, `speed()`, `works()`, and the Q line in `control()`
- `hud.js`: import, the aim dots use `throwAt`
- `game.js`: import, `fallOf`, `spec()`, ball scale in `equip`, one line in the toss
- `ball.js` radii, `audio.js` pitch (one line), `parts.js` `LINE` 0.03 to 0.05, `chapel.js` (one sound's radius)
- `sim/state.js` `arm` and `r`, `sim/sim.js` `give()` calls `fit`

## Tests
`node assets-src/signature.test.mjs [part] [move,move]`: parts `moves hard preview memory back stats`. `memory` throws the same throws on a fresh computer and after an hour of play and wants every tick equal, bit for bit. `hard` takes four minutes, so give it some moves at a time. `node assets-src/players.test.mjs town [dares] [players] [throws]`: every player does the same dares with human mistakes; slow, about 15 s for one player and one dare.
`node assets-src/ball.test.mjs` (flight, bounces, aim) and `node assets-src/abilities.test.mjs` (abilities, catching, stats, going back 12 ticks). Pictures: `node tools/look.mjs tools/scenes/ball-look.mjs`

## Measured, before and after
| | before | after |
|---|---|---|
| third bounce moves, for 0.5% change in the throw, worst surface | 407 cm | 7.9 cm |
| floor of triangles against one flat floor, after 1.5 s | 273 cm apart | 0.02 cm |
| flat throw misses the aim point by (99% of throws) | 79 cm | 0.04 cm |
| lob misses it by (99%) | 248 cm | 0.02 cm |
| touches the wall where you point (99%) | 273 cm | 0.04 cm |
| biggest jump in angle for 0.25% more power | 19 degrees | 5.9 degrees |
| energy gained in one tick without an ability, at most | 1.02 J/kg | 0.0000 |
| working out one throw | 12 µs | 92 µs |

Existing dares: none is impossible. The share of random throws that do a dare from its best spot rose from 32 to 35% in Valparaiso, 32 to 35% in Bangkok, 49 to 53% in Perugia and 41 to 45% in the chapel. The new solver only tries throws a player can make, so the two are not exactly the same measure.

## Still weak
- **Long throws ask more of the player.** Of all throws, 75% come back somewhere you can reach, against 80% before. The softest throws lost most (0.15 power: 66%, was 100%), probably because the ball now goes where you point instead of dropping short. I did not prove the cause.
- **Perugia's `vs16`** (off the high balcony into the well) is harder: 0.3% from the best spot, was 0.6%, over 4000 throws. `d6` and `b6` are slightly harder. These were always the rare ones. Watch them with real players.
- **Curve is quiet on an ordinary throw**, because the ball leaves the hand without spin (`T.throw.spin` is 0). It shows after the first bounce.
- **Lob and flat meet at the edge of your range.** 91% of lobs go at least 50 cm higher than the flat throw. The rest are near full stretch.
- **Hop at level 0** does not reward good timing: pressing late reaches 4.5 m, early 4.8 m. At level 1 it does: 6.1 m late, 5.0 m early.
- **Nobody has played it with hands.** Catch windows are measured (650 ms at 4 m/s, 317 ms at 14 m/s), not felt.
- Magnet, comet, boomerang and mirror were checked by tests and drawn paths, not by a real throw in the browser.
