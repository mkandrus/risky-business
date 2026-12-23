# How people move

Written 23 December 2026. Read it before touching `game/js/moves.js` or `assets-src/moves.py`.

## The short version
People used to be posed by formulas: hands were aimed at points in space and springs smoothed those points. Human arms move in arcs from the shoulder, so it looked alien however much each pose was fixed. Now **recorded and hand-made clips turn every joint**. Code only does what a clip can't know: keep feet still on the ground, get hands to the ball, look at things, lean, wait.

Climbing is posed in `people.js` (`if (pk)` in `Actor.update`), not by clips. The clips hand over to it and take back afterwards.

## Each frame (`Mover.step`)
1. **Pick a clip.** Standing: one of a person's ways of standing. Moving: two neighbours from their `gait` list, mixed by speed. Walks and runs are counted in strides, so any two stay in step
2. **Match the real speed.** About half of a speed difference goes into quicker steps, the rest into longer ones (`scale`). Moving sideways or back uses side and back clips, with the hips turned to the travel and the shoulders kept on the aim (`warp`)
3. **One-off actions** (`shot`): wind-up, throw, cheers, sulks, habits. Whole body when standing, from the waist up when moving
4. **`melt`**: every change of clip is instant, and the leftover difference fades away. This is why nothing pops. Call it whenever you switch anything
5. **`extras`**: weight shifts, lean, ready stance, wind-up coil, watching, reaching with the chest. Then `gaze`
6. **`legs`**: a foot is `plant` (fixed in the world), `swing` (follows the clip), `step` (a catch-up step), `air` or `free`. The ball of the foot is what stays put. If a leg can't reach, the heel comes up first, then the hips come down. Each foot asks the ground its own height, so stairs work
7. **`arms`**: the clip's arms, bent towards a target only as far as needed: ready, reach, catch, wall, ball flips
8. **`write`**: to the bones, with a cap on joint speed as a last safety net

`snapshot` and `restore` are untouched, so kept tapes store and play as before.

## Throwing and catching
- The ball leaves `RELEASE` seconds after the button: 0.11 overhand, 0.115 over the head (was 0.062 and 0.088). `throwSoon` and the aim meter (`works`) both use that number. Change it there and nowhere else
- The wind-up plays while the button is held and leans further back as the meter fills
- Throwing over your own head has no clip: `overHead` swings the arms from the shoulder
- No catching clips exist anywhere we looked, so catches are made here. See below

## How a hand meets the ball
The rule for what counts as a catch (`catchDist`, `catchChance`) reaches further than an arm. The button decides **whether**, at once, but nothing says so yet. Two stages:
- **At the press**, always, also when it is late, early or hopeless: `reachOut` plays a small swish, and `Mover.snatch` sends hands, knees and shoulders off. `grab1` is the hand that closes on air
- **At contact**: sound, freeze, burst, words, score, streak, groan. `caught` hands `result` to `join` as `settle`. Never call `result` for a catch at the press again, and don't let the screen give it away: while `k.join` is set, `hud.js` looks the same for a catch and a fumble, and slow motion ends for both. `k.lag` takes the wait off the pauses that follow, so a turn still takes 2.0 s from the button. Keys that need a ball in hand (`C G E B T J`) wait in `join.keys`

How it gets there:
1. `join` in `catching.js` runs the physics on from the ball's exact state, and `Mover.whereToMeet` picks **when, where and which hand**: the first good moment, near the body, no sooner than arm and body can be there. After a bounce, or more than 35 cm above or below where the ball was at the press, only if nothing else works
2. The ball flies on along that path, untouched. `shiftBody` moves the drawn body by what the arm can't cover (step, lean, squat, hop). `arms` puts the palm, not the wrist, on the ball on the last frame
3. `joined` fires on that frame: ball in palm, then everything that tells you so
4. `catchUp` then moves the person's place in the game to where the body went, so the lunge isn't taken back
- **Before the button**, `lookAhead` asks the same question every frame, so hands and shoulders are already going there. They stop 7 cm short
- A left-hand catch stays in the left hand (`holdL`) until both hands meet
- Fumbles wait for the touch too. Picking a ball off the ground uses `pickUp`. Gifts set `a.meet` themselves
- Cheers wait until the arms have given with the ball

## Getting under a ball
`footwork` in `loop.js` picks `a.heading`, the way the body points. `a.yaw` stays on the ball because the catch rule uses it: never mix them up
- Slow, or the first 0.07 s: face the ball, shuffle or backpedal (100STYLE side and back clips, up to 2.4 times as quick, feet down as long as in a walk)
- Fast: turn and run where you are going, opened up to 0.5 rad towards the ball, 0.85 when it is nearly there. `open` turns the shoulders, `gaze` looks back over one of them and stays with that one
- `low`: with the ball nearly there, quicker shorter steps with less time in the air
- Before the button the body may lean towards the ball (`slide`), but feet only leave the ground for a real catch (`hop`)
- `eager`: braking for a ball sinks and steps, it doesn't lean back
- `outOfLine` in `match.js`: friends step out of a throw, out of your way and out of the picture. Scouts too

## Weight
- **`weigh`**: the drawn body lags behind every change of speed and springs back. That one thing gives the lean into a start, the overshoot and braking foot at a stop, and the plant in a turn. Feet and game position don't move for it
- **Runs**: `steps(speed)` sets cadence, `DOWN` how long a foot may stay down, and the phase lingers on the ground
- **Jumps** are joint angles over the flight (`HOP`, `LEAP`). The crouch overlaps the first 0.16 s of a jump that has already left. `dip` lets the hips fall on after landing
- **Groans** (`GROAN`, `groanHand`): you grab your head, Teo folds onto his knees, Juno covers her face

## Climbing poses
`dangle` is a pendulum under the hands with late legs, regrips and kicks. It measures the wall at hip, knee and foot height and stays off it. `kneeOut` and `footTip` set knees and soles per pose

## Who is who
The `WHO` table: clips for standing, walking, running, throwing, cheering, sulking and habits, plus numbers for bounce, looseness and how much they care about your ball. The player is easy and even, Juno is cool, Teo can't keep still, guards walk with their hands behind their backs.

## Adding a clip
1. Look first: `python3 -I assets-src/moves.py raw out.png q climb-wall` draws a Mesh2Motion file as stick figures
2. Add a line to `build()` in `assets-src/moves.py`: `still` for actions, `stride` for a walk on the spot, `loop` for a recorded 100STYLE walk, `stand` for standing about
3. `python3 -I assets-src/moves.py`, then use its name in `WHO`

Sources are in `sources/mocap/`, not in git. Unpack the 100STYLE files you need into `sources/mocap/unpacked/100style/`, with `Frame_Cuts.csv`. Their licences are in the README and in the bag; 100STYLE must stay credited.

## Checking it
`assets-src/moves-check.js`, from the console on a local server:
```js
const m = await import('/moves-check.js'); await m.boot();
await m.strips('look', ['run', 'throwGame']);   // pictures in previews/review/
m.watch('run', 1.5)                             // foot slip, biggest joint jump, arm and leg timing, time frozen, cost
m.pops('reverse'); m.climbPops()                // every joint that jumps, and what was going on
m.catchJob(0, 102)                              // then window.catchAll: palm to ball at contact, over about 70 catches
await m.catchStrips('c', [0, 2, 3]); m.traceCatch(4)   // the same catches as pictures, and as numbers
m.gait(); m.stillness(10); m.spots()            // cadence and ground time, how still they stand, places to climb
await m.tape('t', () => human({}))              // whatever happens, through the player's own camera
```

## What was learned
- **100STYLE was recorded in a small room.** People walk in curves and never pass about 2.4 m/s. `loop` unrolls the curve. Full runs had to come from Mesh2Motion, which is hand-made
- **Mesh2Motion files are packed** with meshopt, in three different ways. `moves.py` unpacks them itself, so Blender isn't needed
- **Our bones rest at no rotation**, so moving a clip onto them is one line per bone
- **Springs shared with climbing hold whole poses there and small nudges here.** Handing over without clearing them flung the arms about
- Stepping off a kerb counted as a jump. Now only a real jump or a drop over 32 cm does
- Actual speed, not wished-for speed, drives the legs. That stopped the sprint on the spot

## Research for round two (23 December 2026)
Done after an independent judge turned down round one, before anything was edited. "Read" means the page itself was read; "summary" means only a search summary of it; "ours" means worked out here.

**Making a hand meet a ball**
- Two of Konami's baseball patents describe our exact problem: the area where a catch counts is bigger than the glove. The game predicts where the ball will be some 10 or 20 frames ahead, picks the catching motion that can be there, then spreads the leftover gap over those frames (1/20th, 2/20ths...) so glove and ball meet on the last one. The arm is solved backwards from the glove. **The ball's path is never touched** ([US6461237](https://patents.google.com/patent/US6461237B1/en), [US6503144](https://patents.google.com/patent/US6503144B1/en), read)
- FIFA's turns are warped as they play so that any move can end at a given point at a given moment ([McComas and Sanmiya, GDC 2010](https://gdcvault.com/play/1012342/Animation-Warping-for-Responsiveness-in), summary). Unreal's Motion Warping is the same idea: a window of time, a target, and the whole body shifted by the end of the window ([docs](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-warping-in-unreal-engine), read)
- A hand sent in a straight line to the meeting point looks "unrealistic and robotic"; the fastest part of the reach goes with a jump of the eyes ([Eyecatch, UBC](https://www.cs.ubc.ca/research/eyecatch/eyecatch.pdf), summary)
- Good and bad catchers differ in how fast the wrist is still moving on contact ([PMC4938428](https://pmc.ncbi.nlm.nih.gov/articles/PMC4938428), summary)
- Nothing public was found on how NBA 2K, Madden or EA FC steer a ball

*What it changes:* round one decided the catch and moved the ball in the same frame. Now the button decides **whether**, at once and by the same rule, and a separate step decides **when and where**: look along the ball's real path, find the first moment the body can be there, move the body by the gap over that time, and only then join ball and hand.

**Weight**
- Runners need about 0.13 s in the air per step whatever their top speed, 6 to 11 m/s (Weyand 2000, [summary](https://pmc.ncbi.nlm.nih.gov/articles/PMC7595692)). Strides at 4.5 m/s: 92 a minute and 2.96 m (Fukuchi 2017, in the first research notes). So at 6.3 m/s: about 3.2 steps a second, 0.18 s down and 0.13 s up, **on the ground a bit over half the time** (ours). Round one: 2.4 steps, 30% on the ground
- Braking steps are long on the ground (about 0.23 s each) with the body well behind the front foot; the first ones take the most force ([Harper 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9474351), summary). A person needs metres to stop from 6 m/s. Our game stops in 24 cm and must keep doing so
- Never delay a jump for its wind-up: the body leaves at once and the crouch overlaps it, 2 to 4 frames. A landing reads at 4 to 8 frames of give; longer feels sluggish. A stop must be interruptible ([platformer guide](https://mocaponline.com/blogs/mocap-news/platformer-animation-guide), [common mistakes](https://www.gamedeveloper.com/programming/common-mistakes-in-game-animation), summary)

*What it changes:* the drawn body is allowed to be somewhere else than the game's position for a moment. It runs on past a stop and comes back, sinks after a landing, and stays low on the first frames of a jump.

**Climbing**
- Two different hangs, never mixed: *braced* (feet on the wall, knees bent, hips held off it) and *free* (nothing under the feet, body long) ([Unreal climbing thread](https://forums.unrealengine.com/t/advanced-climbing-system/51566/60), summary)
- Climbers hang from straight arms, so bones carry the weight, and push with the legs ([REI](https://www.rei.com/learn/expert-advice/climbing-techniques.html), summary). Knees-out "frog" is real, but only when resting close to a wall: in motion one knee drives at a time, like a ladder
- Arms locked to a hold look "cemented" ([Animation Mentor](https://www.animationmentor.com/?p=101165), summary): the body has to keep moving under them. Epic's own example lets everything below the arms swing freely
- Jusant's team called the climbing animation one of the game's big features and built it on a live control rig ([interview](https://www.dsogaming.com/?p=174521), summary). No numbers for hip distance were found anywhere

*What it changes:* the hang is a pendulum hanging from the hands, with long arms, knees forward and nearly together. Climbing and wall running are ladder-like: opposite hand and foot, one knee at a time.

## Research for round three (23 December 2026)
Done after the second judge, before the chasing and catching were edited. "Read", "summary" and "ours" as above.

**Going back for a high ball**
- Coaches agree: drop step on the side the ball is on, hips turn, crossover, run. Not a long backpedal, which also makes the ball seem to jump about ([TeamSnap](https://teamsnap.com/community/skills-drills/baseball/fielding/16-outfield-fly-ball-mechanics), [Dick's](https://www.dickssportinggoods.com/protips/sports-and-activities/softball/softball-outfielder-tips-catch-fly-ball), summary). For a ball overhead you run away from the thrower and turn your head to find it ([Human Kinetics](https://us.humankinetics.com/blogs/excerpt/proper-footwork-key-to-catching-fly-balls), read)
- The glove goes up at the last moment, and the ball is taken at its highest point (Dick's and others, summary)
- Fielders arrive at the place just as the ball does. They steer by how the angle to the ball changes, and stop doing so a few hundred milliseconds before the catch, when the hands start ([McLeod and Dienes 1996](https://users.sussex.ac.uk/~dienes/McLeod%20&%20Dienes%201996.pdf), [2006](https://users.sussex.ac.uk/~dienes/McLeod%20Reed%20&%20Dienes%202006.pdf), summary)
- Running backwards means more and shorter steps, with the foot down longer (31% of a stride against 26%) than running forwards ([Arata](https://darkwing.uoregon.edu/~btbates/backward/alan.htm), [review](https://link.springer.com/article/10.1007%2Fs40279-018-0877-5), summary)
- Nothing was found on how sports games choose between backpedal and turn, or on footbag and juggling. A short backpedal before the turn is ours

*What it changes:* above 2.9 m/s nobody runs backwards any more. Arms wait until the last 0.15 to 0.4 s.

**A press now, a result later**
- Sound and movement should start within a frame or two of the press, before the outcome is known; about 100 ms still feels direct ([100 ms rule](https://gamejuice.pages.dev/articles/controls-responsiveness-100ms-rule), [Bloodborne](https://gamedeveloper.com/design/bloodborne-what-defines-responsive-controls), summary; practice, not measurement). Studies of delay put the noticeable point anywhere from 25 ms up, about 60 to 100 ms in fast games ([review](https://epub.uni-regensburg.de/75259/1/Diss.pdf), summary)

*What it changes:* the press and the result each get their own answer. The time between them is kept short by meeting the ball sooner.

**Now, or after the bounce?**
- A catching robot picks time and pose together: hand on the ball's path, within what its joints can do in the time left, moving as little as possible, and the arm rather than the feet ([Dong 2020](https://ar5iv.labs.arxiv.org/html/2003.07489), read). No source weighs a bounce; ours: anything possible before it wins

*What it changes:* `whereToMeet` pays for waiting, for a change of height and for a bounce, on top of what arms and legs can't do.

## Measured, 23 December 2026
Round three, before and after, by the judge's own scripts unless marked:

| | Before | After |
|---|---|---|
| No foot down near the ball, running backwards | 52% | 8% |
| The same, sideways | 46% | 12% |
| Spells of more than 14 pictures with no foot down, longest | 9 in 14 throws, 75 | 7 in 15 throws, 23 (all running forwards, most in slow motion) |
| Press to first visible answer (ours, same ball with and without the button) | nothing at all if out of reach | next picture, sometimes the second |
| Words, sound and streak against contact | 3 to 19 pictures early | the same picture |
| Press to contact, median and longest | 8 and 25 pictures (judge) | 4 and 15 |
| Height change, press to contact, for the balls pressed high | up to 1.4 m (judge) | up to 0.5 m |
| Palm to ball under 6 cm, worst (`catchJob(0, 102)`) | 96%, 24 cm | 96%, 15 cm |
| Throws at a friend that hit | Juno 5 of 5 (judge) | 0 of 20, Teo 0 of 20 |
| Press to the next turn in a match | 2.0 s | 2.0 s |
| Time per person per picture | 0.07 ms | 0.07 to 0.09 ms |

Round two:

| | Before | After |
|---|---|---|
| Palm to ball at contact, median | 45 cm | 0 cm |
| Catches under 6 cm | 0 of 48 | 96% of 71 |
| Worst catch | 128 cm | 24 cm |
| Bend in the ball's path before contact | jumped to the hand | none |
| Button to contact | at once | 0.10 s on average, 0.26 s if pressed early, 0.39 s at most |
| Steps a second at 6.3 m/s | 2.4 (judge) | 3.3 |
| Time with a foot down, running | 30% (judge) | 51% |
| Hip bounce, running | 15 to 18 cm (judge) | 8 cm |
| Hips sinking after a standing jump | 2 cm (judge) | 11 cm |
| Player motionless at rest | 33% (judge) | 7% |
| Motionless while hanging | 99% (judge) | 3% |

## Still wrong
- Pressing very late, with the ball already past, can still leave a gap: the worst of 96 was 15 cm. The ball outruns any arm there
- An early press is still a visible wait of up to a quarter of a second, because the ball isn't there yet
- A low ball about to touch down, out of reach, is still taken after the bounce
- The run between slow and normal speed still has moments of 0.1 to 0.15 s with no foot down; in slow motion they look long
- Back against a wall, the camera is still inside or right beside the body. Lifting it over the head was tried and lost the player altogether
- A vault still has no hand on the wall
- A ball passing straight through the body, which the rules allow, makes the arms reach behind the back
- After a lunge onto a ledge the shirt rides up for a few frames and shows a gap at the waist
- A foot can graze a door frame while hanging: only two lines per foot are measured
- Recorded walks beside hand-made runs: there is a seam at about 3 to 4 m/s
- Everybody recorded was grown up. `kid` adds bounce and quicker steps, which is a guess
- Standing on a slope keeps feet flat, not tilted to it. Fine on stairs; running up stairs a foot slips up to 8 cm
- Mantle poses are the old ones
- Juno's and Teo's throws were not studied as closely as the player's
