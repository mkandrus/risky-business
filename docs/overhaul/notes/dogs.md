# Dogs

**With the searching of `js/search.js` (24 December):** offline a missed ball is put to rest where it lies; while a dog is on its way it waits up to 5 s, so the dog can take it. The dog holds it for its 12 s and tosses it back; is nobody near enough to catch it, it lies in the garden again and is searched for like any other. Tried only with the person 30 to 50 m away.

**Switched on.** Both whole dogs were passed by the owner on 24 December: **do not change Luna's head**. `READY` in `js/dogs/index.js` switches them off everywhere, online too. Another try at the head, with round bundles of hair, is on `swarm/luna-round3` and is not used.

They are in online games too, the same for everybody, and they carry balls. Digging, tug and the bird are not built.

## The bodies

- `tools/dog/clay.js`: the shapes and where each colour goes. Joints and `size` are the originals'. Ichi is a tricolour Pembroke corgi: caramel, ears as broad triangles with a dark rim, a narrow stripe over the forehead, a thin dark line from the eye to the ear, ragged cheeks, a white scarf with ragged ends, white socks. Luna is a poodle mix: a round cream mop, long tan ears, a brown stain at eyes and mouth, a clipped curly body, a feather of a tail. No pom-poms anywhere
- `tools/dog/hair.js`: `lock` and `wool` are hair as part of the clay (head, tail). `curl` is one small curl of the body: a piece of its own that moves with the skin at its root, so it never stretches. Curls keep away from where a leg meets the belly
- Colours that fade (`fades` in `clay.js`, `RAMPS` in `bake.js`): a corner says how far along it is, `looks.js` has the colours from the strongest to the faintest
- Luna's ears hang by their weight (`body.js`) and are pushed off floor and chest. Look at them in twelve poses: `node tools/look.mjs tools/scenes/dogs-ears.mjs`
- Cost, both dogs in the picture at 1920x1080 on an RTX 3060 laptop: 0.5 to 0.7 ms of 8 to 13 ms. With a third of their triangles (41,000 and 40,000 each) still 0.3 ms, so fewer triangles gain at most 0.4 ms
- `node tools/dog/bake.js` writes `game/data/dogs.bin`. It measures the originals, so it needs `previews/dog-cache/map-i.png`, which is not in git
- `hold` in `clay.js` ties the harness and the coat of the shoulder to chest and waist, so they keep their line in a gallop. In a gallop knee and elbow stay down at the belly (`limb` in `body.js`)
- `pale: true` in `paint()`: white stays white out of the sun, one step lighter than other things. Only the dogs use it. `alone: true`: a dog throws no shadow on itself, only its form shades it. The edge of a shadow is as wide as a small dog's back, so it came out as blurred patches. Weak spot: closer than 45 cm to a thin wall that keeps the sun off, a dog can be lit when it should not be
- `room` in `looks.js`: how far a body may come down when it lies or sits. `bite`: where the teeth are, from the middle of the head. `bite()` in `index.js` hangs a ball there by its radius
- What a ball bounces off (`BUILD` in `sim/dogs.js`): trunk, head, front legs, hind legs. The test compares it with the drawn dog
- Compare: `node tools/look.mjs tools/scenes/dogs-same.mjs` (our dogs through the originals' cameras; `STRIP=5` shows a gallop in eight steps, and it prints how high each paw is), `node tools/dog/close.js out.png ichi` (outline against outline)

## Built (24 December)

- `sim/dogs.js`: `wakeDogs(sim, cf.dogs)` makes the grid and puts them there, `stepDogs` runs at the end of `Sim.step`, `restDogs(sim, on)` for HORSE. State: `DF`, `DK`, `MAXD`, `DOG` in `state.js`, saved after the balls, before the clocks. `fast`, `differ` and `sane` in `net/snap.js` know them. All zeros in places without dogs
- They stroll, sniff, sit, lie, dash about, look at throws, step out of the line when somebody winds up, run after a loose ball and pick it up, step out of the line of an aim, are petted (`BTN.USE`, hold E), look up or hide at a loud bounce, sulk when hit
- Balls bounce off them. While `rest` is not 0 (a match) nothing touches them and they lie in the corner furthest from the start
- `js/dogs/index.js` draws them from `session.dog(k)`, `js/dogs/sound.js` is their voice, `js/dogs/body.js` the bodies. Sculpting: `tools/dog/bake.js`
- Test: `node assets-src/dogs.test.mjs`. Pictures: `tools/scenes/dogs-head.mjs` and `dogs-body.mjs` (`DOG=1` Luna, `0` Ichi), `dogs-look.mjs` (both beside a person), `tools/scenes/dogs-play.mjs`

## Carrying a ball (24 December)

- `mine` (may it take this one), `take`, `give`, `hold` (give it back?), `carry` (where to go with it) in `sim/dogs.js`. Only a `LOOSE` ball, not `tossed`, not `wet`. `DOG.CARRY` is running about with it, `DOG.BRING` is on the way to its owner. New in the state: `ball` (slot + 1) and `held` (seconds)
- Ichi teases for 5.5 s before he brings it, Luna brings it at once
- It gives it back: E (`BTN.USE`) next to it at once, from further away it comes first; R (`BTN.RECALL`) at once; by itself when it has reached you, and after 12 s wherever it is; HORSE begins; its owner leaves: in that tick
- `give` sends the ball with `tossTo`, so it flies to its owner and the hand catches it
- The hint is `E Ask for it`, at the bottom right, where the one for petting is
- To get out of an aim a dog takes the shortest real way (`Yard.first`), not the straight line, and keeps to the place it chose. It used to swing from side to side by the long table
- Drawn between the jaws of the dog you see, 0.033 to 0.087 m. Look: `node tools/look.mjs tools/scenes/dogs-carry.mjs`

## Online (24 December)

- `Online` calls `wakeDogs` before the fingerprint of the place, behind the loading screen (0.3 to 0.9 s, once for a place). Who has another yard is not let in
- `rest` holds the tick in which the match began, not just 1. The rules end it with `act('rest', { of })`: if another match has begun by then, it does nothing
- `session.dog(k)`: corrections fade as they do for people
- A lost ball in the garden comes back from where it lies. The safe place is on the other side of the house and it got stuck there. **Not in HORSE**: there it takes the old way, or a place with dogs would play differently from one without
- The rules bring a lost ball back after 5.5 s. If a dog is on its way to it they wait up to 5 s longer (`dogs(k)` in `net/rules.js`), as the game does offline
- People begin in front of the house, the dogs live in the garden behind it: one has to walk there to meet them

## Tests

- `dogs.test.mjs` (20 s): the yard, how they move, aiming, taking and giving back in every way, going back 15 ticks
- `net.test.mjs dogs`, `dogs2`, `dogs3` (a minute each): three and four people, up to 200 ms and 10% loss, somebody late, HORSE twice, somebody leaving while a dog has their ball
- `horse-dogs.test.mjs` (a minute for 12 games): each game twice, with dogs and without, compared tick by tick. `horse-dogs.test.mjs 1000 250` plays 250 others. Matches begin at three or four letters, or they would hardly ever end
- Pictures online: `tools/scenes/net-dogs.mjs`, two players side by side

**The fetch dare** (`s17`) is back: you throw, Ichi picks it up more than 4 m from you, and it ends up in your hand. `fetch()` in `js/dogs/index.js`, each computer for its own ball. The tug dare stays out until there is a tug.

**Tried in the browser** (24 December, two games in one page): the same dogs in both, petting, Ichi with a ball in his mouth in both, giving it back, HORSE and after, leaving with a ball in a mouth, joining late, Valparaíso without dogs. Once, in one of about fifteen throws, the game reported and repaired a difference in `player 1 yaw` (not a dog's number); it did not come back. Looked for afterwards and not found: about 73,000 ticks of six more simulated games, four minutes of two bots in the browser with a check that nothing outside `sim/` writes to the state, and leaving and joining again a dozen times. All the same.

**Not yet:** tug, digging, the bird, the tug dare. `js/dogs.js`, `js/dogrig.js` and `snowhouse/dogs.json` are the old ones: nothing loads them any more, they are kept to read until the rest is done.

# The plan (approved)

Ichi (bold) and Luna (shy) live in the snow house. Everybody online must see the same dog with the same ball, and no dog may ever change a match.

**Keep** from `dogs.js` and `dogrig.js`: the two characters and what they do (stroll, sniff, dig, zoom, shy hiding, belly rub, tug, keep-away, digging a ball out of the snow), the walk that never slides (a paw stays down until it lifts), poses, voices, names, the two dares.

**Rebuild**
- **Looks.** Out: the fur shader, the pictures, `dogs.json` (1.5 MB). In: sculpted with `tools/body` and painted with `paint()` like our people. Ichi: big upright ears, brown with a white bib and a dark back. Luna: a round cream mop with long tan ears. Four to six flat colours each, tufts only in the outline. Prints in the snow belong to light
- **Brain.** `sim/dogs.js`: numbers and `dmath` only, chance from `hash(tick, dog)`. The grid they walk on is made once from the place; the way to a goal is looked up in it, never remembered. Dogs cost no search in the world per tick, so going back 15 ticks stays cheap
- **For the eye only,** not in the state: legs, ears, tail, breath, prints, sounds, the bird

**state.js** gets `MAXD = 2` dogs after the balls, always there, also in towns without dogs:
`on x y z yaw v  act actT  gx gz (goal)  who (slot + 1)  ball (slot + 1)  wind trust wary  rest`
and `BALL.MOUTH: 5`. The ball stays in its owner's place in `sim.balls` and sits at the dog's nose. One new button, `BTN.USE: 8192` (hold: pet, tug, ask for the ball).

**A dog and somebody's ball**
- It takes a ball only when it is `LOOSE`: dropped, over, nobody's shot. Never one in a hand, in `FLY`, on its way back to its owner (`tossed`) or in the sea (`wet`)
- It always gives it back: when you ask, when you press the button for your lost ball, or by itself after 12 s (counted in the state, whatever the dog is doing; the rules that bring a lost ball back wait for it). If the owner leaves, the dog's mouth is empty in the same tick. A dog never loses a ball
- Who has it: the ball's own mode decides. If it is not `MOUTH`, the dog's mouth is empty; a ball in `MOUTH` that no dog holds becomes `LOOSE`. Checked first thing every tick, so `give`, `start` and `leave` need to know nothing about dogs

**HORSE: why a dog can never take a ball out of a set shot.** The first two locks are each enough alone, the third keeps it from turning a ball aside:
1. A set shot and its copy are `FLY` until the rules have judged them. A dog cannot touch `FLY`
2. The command that starts HORSE also sets `rest`, in the same tick on every computer. For a match on one computer `match.js` calls `restDogs(sim, on)`. While `rest` is 1 the code that takes a ball is not reached at all, loose balls included. The rules take it off when the game is over
3. While `rest` is 1 the dogs go and lie down off the yard, and balls and people pass through them, always. So a dog cannot turn a ball aside either, and the search that works out what to lend needs to know nothing about dogs

Test: 500 HORSE games with random throws, dogs on and off. The dogs may take no ball, and every shot must get the same verdict.

**Free play with a called shot:** they step out of your line while you wind up (`p.wind` is in the state), and lock 1 holds. A ball can still bounce off a dog, as off a person.

**Drawing.** From `session.dog(k)` (net makes it: corrections fade out), never from `sim.dogs`. Going back 15 ticks may cost at most 0.3 ms more than without dogs.

**Files.** throwfx: `sim/dogs.js`, `dogs/` (body, walk, sounds). ball (agreed 24 December): `stepDogs` in `Sim.step`, the button for your lost ball, `match.js`. net (agreed 24 December): `snap.js`, `rest` in `start` and at the end, `MOUTH` in views and rules, `session.dog(k)`, a part `dogs` in `net.test.mjs`. light: the house, the snow, prints.

**Open.** Digging a ball out of the snow (`dig.js`) stands under ball in `MERGE.md`, but ball does not have it. A dog can only help dig once that is in the simulation.
