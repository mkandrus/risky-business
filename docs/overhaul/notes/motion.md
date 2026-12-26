# Motion: how bodies move

**What it is.** Everybody in the game (you, Juno, Teo, the chapel guards) now moves with a new animator, all made by code. The new bodies are on by default. Add `?oldbody` to the address to play with the old ones and compare.

## The pieces (all in `game/js/anim/`)
| File | What it does |
|---|---|
| `actor.js` | `class Actor({ look, id })`: same outside face as the old one. Set `a.phys`, and for people in the simulation `a.view = session.view(slot)` and `a.alpha` each frame. Extra: `a.fumble()`, `a.steps` (footfalls so far), `a.onstep(foot, speed)` |
| `animator.js` | `class Animator(bones, face, who)`: `update(dt, view, ctx)`, `throwNow caught fumbled emote knock jolt reset`, `.ball`. The top of the file explains the order of work |
| `gait.js` `feet.js` | walk, jog, run and sprint driven by distance; feet planted in the world |
| `poses.js` `pose.js` | the pose library in centimetres and degrees, and clips with their own timing per body part |
| `signatures.js` | the signature throws, from wind-up to the last pose; `SMALL`, how a child throws; `USUAL`, everyday overhand throws of people who have their own (p06 and p09, two different football throws) |
| `tot.js` | everything the baby (p14) does its own way: toddle, hop, tummy slide, plop and clap, heave, and the signature `anchor` |
| `fit.js` | other sizes and left-handers: the same 1.68 m right-handed body in a scaled or mirrored world |
| `rig.js` `math.js` | limbs that reach, joints, springs solved exactly. `measure(rest)` reads one person's own bone lengths |
| `clear.js` | keeps arms, hands and ball out of the head and the trunk, see "Arms and the head" |
| `loose.js` | hems, sleeves, cuffs, hair, scarf, bag |
| `shape.js` `mannequin.js` | the stand-in body, with a simple face (nine moods, blink, gaze) |
| `whichbody.js` `pick.js` | which body to wear; new or old actor |

Emotes: `pump big bail clap wave point shrug comeon bow groove`. Sliders are in tuning under **Animation**.

## Sixteen ways to move
A way to move is data in `poses.js`: `STYLES`, `IDLES`, `TOUCH`, `SIMPLE`, `AWAIT` (all five needed), and if wanted `RUNS`, a pose laid over the run. `WAYS` maps p01 to p14 to them, and wins over `who.moves` in the cast files, which still all say `springy`. They should say:

p01 springy, p02 dancer, p03 lazy, p04 showoff, p05 runner, p06 heavy, p07 eager, p08 loose, p09 steady, p10 careful, p11 sneaky, p12 square, p13 flowing, p14 tot, p15 lanky, p16 breezy

## Signature throws
They play when the simulation has `p.sigOn` set, by `SIGS[p.sig].id`. They change the picture only: the ball leaves at the same tick and place. The right hand is held at that place, so in `let_` (the moment of release) only legs, back and free arm are free. `then` is what follows. For anybody under 1.35 m the ball leaves BESIDE the head (`smallOf` in `sim/throw.js`: 19 cm to the side, 12 cm ahead, 1.2 x height - 0.3 m up).

**Always check a wind-up through the game's own camera** (`motion-signature.mjs` saves `sig-pNN-camera`). It stands to the right of the thrower. A ball held out to the left leaves the picture, and the gauge then jumps to the middle and covers the target. So the ball stays on the right.

## Pictures
- `node tools/anim/silhouettes.mjs [ids] [--out f]`: black shapes. `WHOLE=1` the whole throw, `SPIN=1` one pose from eight sides. The angles are in `tools/anim/people.mjs`
- `node tools/anim/sheets.mjs ways runs strips vaults`: `runs` has the names left off on purpose. `ONLY=p01,p02` picks people, `REAL=1` wears their clothes (needs `swarm/wear`)
- `WHO=p02,p04,p07 node tools/look.mjs tools/scenes/motion-signature.mjs`: in the real game (needs `game/js/cast/`). `USUAL=1`: their everyday throw
- `node tools/anim/one.mjs p14 [stand toddle stop jump slide fall heave sig]`: one person in their own body, without a browser

## Bodies with their own lengths
`body.rest` (where each bone is at rest, before scaling, in the order of `BONES`; undefined for the shared build) goes to `animator.suit({ rest })`, with `size` and `head`. Poses stay as they are: centimetres for hips and feet are multiplied by `rig.body.step`, the length of the leg against the shared one, and how far the feet stand apart by the width of the hips. For tools without three.js: `suitFor(id)` in `tools/anim/people.mjs`. Anything new that uses a length must take it from `rig.body`, or it is wrong for p14, whose leg is a third as long.

**The baby.** `OWN.tot` in `tot.js` is read by the animator in the places where somebody may do a thing entirely their own way (`this.own`). It cannot get its hands over its head, so a big throw is heaved up from beside the hip with the body turned, past the side of the head. It never looks sad, hurt or cross: `MOOD` turns those faces round, and a hard landing or a lost ball becomes the plop.

## Knees, other sizes
The limit on how suddenly a knee changes speed was not raised. For other sizes it is multiplied by the length of the leg, because short legs step faster. In a vault the hips stay 42 cm above the feet, or the knee points at the sky.

## Seen by the player
The camera stands behind you, over the shoulder. So a wind-up has to work from there, not from the side: the ball beside the body on the side of the throwing hand, about 0.3 m out, and the free hand not over the middle of the picture. Turned away by more than about 60 degrees the ball leaves the picture (it did, for eleven of fourteen). `tools/scenes/motion-aim.mjs` plays all fourteen through the game's own camera and puts them on one sheet, with numbers: `KIND=throw,lob,sig,back`, `WHO=p01,p09`.

## Arms and the head
The user saw p07 throw with both arms through their own head. Two causes. The simulation let the ball go over the middle of the head, and arms of 26 cm do not get past a head that reaches 31 cm above the shoulder and is as wide as an adult's. And nothing knew where the head was: poses were drawn for an adult's, and hands went to a ball, a nape or home in a straight line. That second one hit adults too (up to 16 cm deep).

Now: the ball leaves beside the head, p07 throws like a small pitcher (`SMALL`), p14 heaves with the body turned. And `clear.js` turns the whole arm about the shoulder after every pose, blend and reach. First the elbow swings outwards and the hand stays put, then the hand goes round. Bends and lengths stay. It keeps last tick's turn and only gives back what stays clear, or arms tremble. A big head also nods less (`rig.nod`), and p14's arms leave its head alone (`stubby`).

`clear.js` knows the head as an egg. Wide sleeves and hair that stands out further than that are listed per person in `WEAR`; measure again when somebody's clothes or hair change.

**No hand is sent where no arm can go.** That was the cause of nearly every arm that went through a head in a catch (up to 10 cm on p05): the hand was sent behind the head or to the wrong side of it, the solver never settled, and the elbow jumped to another bend every tick. `roomFor` in animator.js now does it for everybody: the further back a place is, the more the hand keeps to its own side, beside the head; and it stays off its own shoulder. In front an arm may still cross. `rig.arm` starts looking where the last tick ended, and where it does not settle it takes the best try, not the last. The ball itself comes round the head and the chest on its way to the hand. A hand that already rests on the nape stays there to scratch, and lets go when the head rolls.

**Test:** `node assets-src/clear.test.mjs [p07 p14]`, `WHY=1` for every kind, `ONLY=throw`, `SEED=8` for other dice in the idles: always run at least two, the idles depend on them. About a minute a person. All fourteen, everything they do, every tick, against their real meshes with hair and hat. At most 1 cm in the head, 1.5 while catching or scratching, without exceptions. The chest is printed, not judged: sleeves lie on jackets. In the game: `tools/scenes/motion-throw.mjs` films the release through the game's camera and prints the air between ball and head.

## The arm that is shown is the arm that was asked for
The idle stretch was drawn as an arm going up, and what one saw was an arm hanging down in a shoulder turned right round. Every test passed, because none compared the two. The causes, and what stands there now:

- **A resting hand held on.** `touches` (animator.js) lays a hand on the hip or in the pocket. It went on doing so while a habit lifted the arm. Now a hand is only laid down as far as the pose brings it near that place (`LAY`)
- **The stretch went behind the head**, so `clear.js` pushed the whole arm aside, most with wide sleeves. An arm raised in front and laid back is also turned about itself by 150 degrees and more. It now goes up at the side, the inside of the elbow to the head. Over a big head no arm reaches: those have a clip of their own (`HABITS.stretch.big`). Draw raised arms with `out`, not with `fwd`
- **The cloth of the shoulder** takes half of the arm's turn (`share` in body/rig.js). Past half a circle the short way round changes sides and the cloth jumped across. It now remembers which way round it was
- **The crossover began a tick early.** At the end of every gesture and throw the arm fell by up to 130 degrees in one tick. `settle` now goes by what is really shown (`shown`)
- **Reaching for a ball on the middle line**, the pose changed from right to left and back in one tick: now a little of both (`either` in `reachPose`). Where pose and ball are in opposite directions, the elbow has a memory (`steady` in rig.js)
- **After a lob** the arm swung on behind the shoulder and folded through it. It stays in front now
- **p14's other arm** in throws: raised as others raise it, it was in the cheek and was forced down, wrung. It stays below the jaw

**Test:** part of `clear.test.mjs` (`tools/anim/arms.mjs`), with every habit and gesture out of every way to stand. Elbow and hand at most 30 cm from the pose (resting on the hip 40), never on the other side of the shoulder, and limits for how far shoulder and cloth turn, in a tick and in all. Throws with a show to them and catches have wider ones: there the ball leads. In the game: `tools/scenes/motion-stretch.mjs`, `WHO=p08,p01`.

## The camera side of a throw
The player always looks from behind. A ball that goes round behind the head is outside it, and still looks as if the arm went through. So in every overarm throw hand and ball stay beside the head, on the side of the throwing arm:

- `pastTheEar` (animator.js) leads the hand: from where it was held, back a little beside the ear, up and forward to the release. A lob is a pendulum past the hip, a signature throw keeps its own poses. All of them are kept clear of the outline of the head, with room for what a camera over either shoulder sees nearer to it (`beside`). Afterwards the arm swings on round the shoulder, not faster than about 17 cm a tick
- `leanAway`: the ball leaves where the simulation says. Is that too near to the head, then head and trunk lean away and the arm comes over the top. Today only p11 does: they are left-handed and the simulation lets every ball go on the right (see the requests below). With a `left` field there the lean goes by itself
- `aimed`: the way the throw goes. Not `p.yaw`: that is the body, and it turns back to where somebody runs as soon as the ball has left
- Behind the back is meant to cross. A lob or a throw from behind the back becomes a usual one if its key is let go together with the button: the hand then comes from wherever it was

`tools/anim/eye.mjs` is the game's camera (camrig.js) without a browser. clear.test uses it for the camera side, over both shoulders: at least 4 cm from the middle of the head, at most 3 over its edge, at most 25 a tick but for the last two before the ball leaves (40 for signatures and out of a throw from behind the back). p04's signature holds the ball behind the head with both hands: that is its idea, so there only the letting go counts. `WHY=1` prints every kind of throw, `BALL=0.057` takes another ball. In the game: `WHO=p05 EVERY=1 ZOOM=2.6 node tools/look.mjs tools/scenes/motion-throw.mjs`.

## Fingers on the ball
`rig.closed` bends each half of a finger until its skin touches the ball, and no further, for this hand and this ball. `arm.wrap` says how much of that is on: all of it while holding, none once the ball has left or is flipped up. How thick palm and fingers are is `body.skin` and `body.grip`, measured on the real hands. Skin to ball, held still: 4 mm of air at most, 2 mm inside at most (p01, p02, p06, p07, p09, p14; the root of the thumb is further off, as in a real hand). Pictures: `tools/scenes/motion-hand.mjs`.

## Hanging
`ctx.edge` (actor.js, from `edgeOf` in `sim/mover.js`) is the exact edge. `onEdge` lays both palms on it and goes hand over hand along it (`shimmy`). `hangBy` then moves the drawn body until arms that are a little bent reach it: near enough for short arms, far enough out for a big head. So a small body hangs nearer to the wall and higher than the simulation says, a tall one lower. p14 cannot get its hands past its head: it holds on under the chin and looks over the edge. The `hang` part of clear.test (`ONLY=hang`) checks all fourteen, still and along the edge. In the game: `tools/scenes/motion-hang.mjs`.

## Ducking
`Animator.under()`: for people taller than 1.74 m the simulation gives `p.room` (feet to the lowest thing overhead) and `p.roomA` (the same a quarter of a second ahead). What is missing, plus 6 cm, is spread over neck, back, hips and knees. Down quickly, up slowly. Only the picture: throws and paths don't change, so the ball still leaves at the usual height and the hand reaches up for it. Pictures: `node tools/anim/one.mjs p09 duck`.

## Online
`net/online.js` makes the same body as `game.js` (`newActor`). It puts old bodies away with `body.dispose()`, because outfits are shared and counted. `Kid.bodyOf` in `game.js` throws geometry away by hand instead: nothing breaks, but the count never goes down and finished outfits stay in memory. Pictures: `tools/scenes/motion-net.mjs`.

## Asked of others
- **Whoever owns `game.js`:** `a.body?.dispose()` in `Kid.bodyOf`, see "Online"
- **Simulation (ball):** a `left` field for a person, set from `cast.hand`, that flips the side term (0.18) in `handOf`, and is in the net fingerprint. Until then a left-hander's arm crosses over to a ball that leaves on the right. The animator already passes `ASK.left`
- **Ball:** `signature.test.mjs hard volley,rewind` fails, on `swarm/ball` as it is too: same simulation, same test
- **Integrator:** light and ball merged without `swarm/throwfx` crash on the first throw (`R.ink is not a function`). The fix is `ink(h)` in that branch's `render.js`
- **Light:** without `swarm/light` people are solid black in shadow. That is the old paint, not the bodies

## For the integrator
1. **Real bodies:** in `anim/whichbody.js` change the one line to `export { makeBody } from '../body/body.js';`. The actor calls `makeBody({ id: 'you' | 'juno' | 'teo' | 'guard' })`. If body wants its own `LOOKS`, look them up there
2. **Parkour:** the animator reads `p.mode` and the start, middle and end points in `sim/state.js`. The simulation did not make those moves in this branch, so they were only tested on scripted paths. Check them against mover's real numbers first
3. **Old saved tapes** say "from an older version of us": the skeleton has a different number of bones
4. `people.js` is still loaded, for `?oldbody` and `makeProp`. When nobody wants the old bodies, delete its Actor and the `crew_*.json` loading in `main.js`

## Lines touched in shared files
- `game.js`: the import, `newActor(...)` in `Kid`, two lines at the end of `show1` (`a.view`, `a.alpha`)
- `chapel.js`: the import and `newActor(...)`
- `loop.js`: one line after `this.stepT -= ...`, so steps are heard when a foot lands
- `catching.js`: `k.a.fumble?.()` in `bobble`

## Checks
`node assets-src/anim.test.mjs` measures foot slide, joints, the hand at release and broken numbers (`WHY=1` says where the worst is). `node tools/anim/sheets.mjs [names]` draws contact sheets without a browser. `tools/scenes/motion.mjs` films the real game (`ONLY=run,throw`), `motion-places.mjs` visits a match, a replay, the chapel and Bangkok.

Measured at 24ea9d0 (all fourteen, p06, p07, p09 and p14 in their own bodies), in brackets the limit:
- planted foot moves 0.14 cm (0.3), when throwing 0.27 (1.2), in a signature throw 0.90 (1.2)
- planted foot off the ground 0.43 cm (1), in a signature throw 0.93 (1): close, so check it after any change to those poses
- knee, change of speed: 71 thousand °/s² walk to run (90), 142 anywhere on the flat (170)
- hand at the release: 1.5 mm standing (2), 5.5 mm running (8), other sizes and left-handers 1.5 mm (8)
- vault: soles 10 cm over the top, feet 40 cm over the path
- about 0.1 to 0.2 ms a frame for one body in node, simulation included
- knees of other bodies are measured times the length of their own leg: p14 57, everybody else at most 84 (170)

## Weak spots
- A ball caught at the back of one's own head: the arm comes round in one tick. In the test the ball gets there straight through the person. Behind the back called off together with the button: the arm turns by up to 180 degrees a tick, as the body whirls round
- Pale streaks beside a raised arm on jackets (p03, p05, p09, p10): paint on the cloth, pulled long. They were there before, in cheers too
- The first step at 144 frames a second is sharper than it should be (310 thousand °/s², no limit set)
- Knees in the signature throws reach 152 thousand °/s². Measured, no limit set
- A child's hop on the run lifts the hips up to 40 cm (at 1.68 m scale) to reach the ball. The reach is right, look at it again when a child can be played

## Climbing: the poses it needs (not built, waiting for mover's plan)
Read from origin/main: `climb.js`, the `pk` part of `people.js`, `MOVEMENT.md`. Their person is about 1.7 m, with fixed numbers: feet hang 1.56 m under the edge, hands 44 cm apart, the body 34 cm off the wall. There climbing was posed by formulas, not clips. Here it would be poses and `Clip`s like everything else, and the rig puts hands and feet on the points.

| Pose | What the body does | What it needs from the simulation |
|---|---|---|
| Hang, feet on the wall | Arms long, knees bent, hips off the wall, one sole higher | edge point, wall normal, both hand points, is there wall at foot height |
| Hang, nothing under the feet | Body long, swings under the hands, legs follow late | the same |
| Arriving at the hang | Short dip after a jump, one hand after the other | time since the grab, speed at the grab |
| Shimmy | One hand lets go, moves, grips; then the other. The hips follow, feet cross over or swing | speed along the edge, step phase (like `gait`) |
| Reach (jump from hold to hold) | 0.11 s of loading, then long, one knee up, one arm ahead | time to push-off, direction, the next hand points as early as possible |
| Pull up | Pull, chest over the edge, press down, one foot up, stand | start, edge, end, time from 0 to 1. MANTLE already has a pose for the last half |
| Fence, scaffold | Like a ladder: opposite hand and foot, one at a time | four holding points, or up and sideways speed plus the wall |
| Pole, lamp post, palm trunk | Hands one above the other, knees and soles from both sides. A pose of its own: theirs uses the fence for it, with hands 50 cm apart on a thin pole | middle and thickness of the pole |
| Running up the wall | Like running, tipped back: a foot pushes down the wall, the other knee comes up, at the top both hands go for the edge | upward speed, step phase, height of the edge |
| Wall kick | Both knees bent, push off, turn away from the wall, arms open | the moment, the direction away |
| Losing grip | Hands slip one after the other, then the fall that exists already | how much grip is left, from 0 to 1 |

The ball: nobody can hold on with both hands and a ball in one. Theirs says nothing about it in the pose. Proposal: it goes into the pocket at the grab and comes back at the landing. This is a rule, so ball and mover decide.

**Sizes.** The table is measured on the real bodies: how high the closed hand gets with the arm straight up, standing flat.

| | Tall | Hand up | Above the head |
|---|---|---|---|
| p02, p03, p04, p10, p11, p13 | 1.63 to 1.70 | 1.71 to 1.82 | 4 to 16 cm |
| p01, p05, p08, p12 | 1.78 to 1.80 | 1.92 to 1.96 | 13 to 16 cm |
| p06 | 1.88 | 2.02 | 14 cm |
| p09 | 1.98 | 2.18 | 20 cm |
| p07 | 1.05 | 1.06 | 1 cm |
| p14 | 0.85 | 0.75 | 10 cm **below** the top of the head |

The rest is estimated from it, not tried out:
- (Solved, see "Hanging".) **p14** cannot hang: the hands don't get past the head, so the head would be in the wall. It needs its own way: hugging a pole, belly over a low edge, legs kicking. Best limited to low things and poles
- **p07** hangs with the face at the edge, not under it. Possible with the head back and the elbows bent outwards, but no long hang. Shimmy with very short steps
- **How far down you hang** has to come from the body: 1.56 m is right for 1.7 m. For p09 about 1.8, for p07 about 1.0. With 1.56 for everybody, p09 squats and p07 holds on to nothing
- **Hands 44 cm apart** are right up to p06 and p09; p07 needs about 25 cm. On the sill of a narrow window that is a real difference
- **p06 and p09**: wide chest and thick sleeves. 34 cm off the wall is tight with the knees bent; more like 40. The pull up has the belly over the edge, so the jacket goes through the ledge first of all here
- **p13, p02** and everybody with long loose hair or an open jacket: cloth and hair hang straight down in a hang, but swing through the wall in a reach. The wall would have to be a limit for `loose.js`
- **p11** is left-handed. That matters only for who reaches first; the mirror takes care of it, as long as the points are given in the world and not as left and right of the simulation

## Next (not started)
- p14 on stairs, at a wall and over a rail: only the flat, throws, the slide and the plop were looked at
