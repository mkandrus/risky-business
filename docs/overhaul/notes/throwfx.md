# Throw effects

Everything you see and hear of a throw. It listens to the simulation and draws. It never changes, slows or pauses it, and never takes the controls or the view.

## What is there

**Quiet is the rule** (the owner, 24 December: "that's too noisy"). In flight at most two cues, while aiming at most three. Lines 2.5 px at 720 high, cream with a thin ink edge, no glow, no ring round a ring. Colour only when it says something: mint = now or it works, red = lost. Nothing bigger than a head, except a signature name and its effect. The flat screen (`hud.js`) follows the same numbers.

- **Aiming**: a thin line to the first bounce, dabs after it that get fainter, small flat numbers. Mint when the throw does what was called, red from where the ball is lost
- **The gauge** (`gauge.js`) is an open ring round the aiming dot, where the eyes are. Cream paint fills it clockwise from the lower left, a mint block says where to stop, in the block all of the paint turns mint. The middle is always empty. In the gap below, a small sign only when the ball would be lost (orange paint) or the throw goes high. It stood beside the body for a day: in front of the shot it was in the way, at the edge of the picture nobody looked at it. A number that would lie under the band moves along its line (`clear()` in `path.js`). `tools/scenes/throwfx-gauge.mjs` checks that it is centred, empty inside, and clear of head and ball
- **Flight**: a thin trail and one mark on the ground. The dot is where to stand, the ring closes on it, both turn mint when it is time to close your hands. Out of the picture: one small arrow at the edge. Only somebody's first three catches show a small hand beside it
- **Show**: four levels, measured from the real throw. The highest get the thrower's eyes painted across the wall (`cutin.js`, `portrait.js`) and one two-tone frame
- **Eight ball abilities**: one shape each
- **Signature throws**: name over the head (each at their own height) for 1.2 s, or until the ball comes by once it has been read, its own sound, then an effect for each move. One thing at a time: no cut-in, no flash, no speed lines and no other throw sound with it. Your eye goes to the name, the person, the ball:
  - From the hand on there is no mark on the ground. It comes back for the last half second before your hands
  - The ball is drawn at least 13 px in radius, with a white spot behind it and a fat trail in the thrower's colour (`lift()`: same hue, brighter)
  - `grow()` in `signature.js` draws the ball of Giant much bigger than the simulation's (0.8 m, `HUGE`). It bounces and catches at the simulation's size. Where it lands: ground shake, dust, a hoop, cracks
  - The name moves away from the ball, from Portal's holes and from the anchor
- **Catch, whiff, miss**: one word at most
- **Sound**: each bounce is the next note of a scale, the catch ends the tune

- **Colours**: `ink('#rrggbb')` gives what to draw so that it is seen as that colour (`R.ink` in `render.js`; `tools/scenes/ink.mjs` checks it: within 15 of 255, and coral reads wrong there only because the aiming dot sits on it). `lift()` lightens a player's colour that is too dark to read. Nothing is see-through: over shade and strong colours it turned to mud. Give a mark an `alpha` and `marks.js` makes a ring thinner and anything else smaller
- **Numbers** never lie on top of each other: a later bounce on the same spot moves aside (`part()` in `path.js`)

Settings are under "Throw effects" in tuning. Reduced motion turns off cut-ins, flashes, held pictures and letter entrances.

## Signature events

All fourteen moves run on the simulation's own events: `sigready sigarm sigoff sigthrow sig sigturn sigmark sigend signo`. Which move a player has comes from `p.sig`, not from the drawing. `tools/scenes/throwfx-sig.mjs` plays them with the real key (R) and says what arrived, how long the name stood, whether it covered the ball and whether a cut-in was there.

Portal: `sig` has the way in (x y z), the way out (tx ty tz) and its surface (nx ny nz). The ball is through at once, so the first hole stays 0.24 s to be seen, then snaps shut; the second bursts and throws out paint. Both are turned a little to the camera when they would lie too flat. Anchor: `sig` has the point it hangs from (tx ty tz). The rope is drawn from there to the ball, and springs back when `sigend` comes.

The simulation sends no `hit` for the wall of Wall, so its spring and sound hang on `sigend` with `why: 'bounces'`.

## Sounds

`sigsound(id, 'end')` is a third sound, only for Portal (a gulp and a cork) and Anchor (rubber).

`tools/scenes/throwfx-sound.mjs` records them through the game's own output and says the true peak, `assets-src/soundsheet.py` measures loudness. Ready sounds are -28 LUFS, throws -20, all within 1. Bell and gong used to clip far over 1; they are now about as loud as the best catch.

## Catch grades

`node assets-src/grades.mjs` catches 50 real throws with good and 50 with bad timing. With good timing (within 50 ms): 31 Perfect, 0 Clean, 19 Caught. Not fair: a press that is a little early closes the hands at 0.88 m, and the grade uses that distance, not how near the ball would have come. Tried in a copy, in `catchBall` in `sim/throw.js` (ball owns it): grade by `loose ? d : passing(p, b, -T.catch.late, 0.15).best`. Good timing then gives 32 Perfect, 6 Clean, 12 Caught. Not in the game: the meter and the tests hang on it

## Exports

- `throwfx/index.js`: `game.tfx`. `begin(e, sure)`, `update(dt)`, `undo(slot, type, tick)`, `signature(kid, person, { quiet })` (name and sound with no throw, for the select screen; returns `{ end() }`)
- `sigsound.js`: `sigsound(id, 'ready' | 'throw', { dist, pan, vol })` returns `{ stop() }`; `LEVEL`
- `throwfx/gauge.js`: `sweet(a, b)`, the green band

## Lines in shared files

- `game.js`: the import, `this.tfx = new ThrowFX(this)` last in the constructor, `happened(e, sure = true)` calls `begin`, `after` calls `update`. The slow motion near a catch is behind `T.throwfx.slowmo`, off
- `hud.js`: `this.tfx` switches off the old arc, meter, landing ring, halo, trail, arrow and number labels
- `loop.js`: the aim is sent while a move waits in the ball (`b.sigR`), or Volley, Wall and Pinball marks have nothing to aim at. `letGo` uses `sweet()`. One line at the top of `thrown`, `juiceHit`, `juiceCatch`. `miss` calls `sag()`
- `catching.js`: one line in `bobble`. `caught` takes the grade from the simulation. Results are one word, `shotName()` names the called shot
- `audio.js`: `parts()` at the end
- `ui/shout.js`, `ui/el.js`, `data/ui/risky.ttf`: taken from swarm/ui unchanged. On a conflict take ui's

## For whoever joins this up

- `tools/scenes/throwfx-all.mjs` plays several scenes in one browser: `SCENES=throwfx-aim,throwfx-check`
- `game.lookOf(kid)`: the filled look, skin resolved, the `HAIR` entry merged in. Without it every cut-in shows the same made-up face
- `kid.who`: the entry of `cast/index.js`. Used: `sig`, `sigName`, `colour`
- The css for `.shout` is in ui's branch. Without it names show as plain text
- Online: call `undo` for an event that did not happen, or send `{ type: 'undo', slot, was, tick }`
- A second camera must leave layer 3 off, or it sees the effects

## Weak

- Never played by a person, never tried on a phone or with real network play
- Nobody has listened to the sounds. They were measured only
- `preview()` makes new arrays twice a frame while you aim
- The motion part has a pose for each signature (`actor.ready(id)`), but nothing in the game calls it yet
- The people of `swarm/wear` are not on this branch. `PEOPLE=1` in `throwfx-sig.mjs` needs a build with them: a throwaway clone with `swarm/motion` and `swarm/wear` merged in

## Next

- The boombox aerial in Valparaiso crosses the picture when you stand at (0, 0) and aim at (0, 2.6, -9). Mover has been told: it should fade
- Catch grades: the change above, in `catchBall`, is the ball part's to make
- Somebody should listen to the sounds

## The ball in front of the ring, and far away

- `gauge.js` `ball()`: while the ball in your hand is in front of the ring it fades to a third (`fade()` in `veil.js`). It is whole again the moment it leaves the hand.
- Lost throws: the whole ring gets its ink edge, or it disappears on red and white stripes.
- `signature.js` `least()`: in the air (and when it rolls away after a miss) the ball keeps shrinking with distance, softly towards 4.5 px (6 on an upright phone). It was a fixed 13 px once: from 6 m on it stopped shrinking and looked as if it grew. In the hand and in the last half metre before a catch it has its own size. `clear()` keeps the bigger picture out of walls, `rim()` is its thin ink edge. The simulation's ball does not change.
- `loose.js`: what has gone from in front of the camera stays away for 0.5 s, so a railing does not blink.
- Tests: `tools/scenes/throwfx-ring.mjs`, `tools/scenes/throwfx-size.mjs`.
