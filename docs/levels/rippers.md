# The maps of Lil Rippers, as ball towns

Five places from [LUNCHBOY/lil-rippers](https://github.com/LUNCHBOY/lil-rippers) (commit `421d506`, 25 December 2026), a game about battling tops on a copy of our engine: `alley`, `mexico`, `orem`, `malibu`, `anatolia`. His notes: tops stay in a bowl in the middle and you walk around. Ours: a ball goes everywhere, so everything has to answer it, and some of it has to eat it.

## How it is put together
- `game/js/rip/cities/`, `alley/`, `arena/`: **his files, as they came. Don't edit them**, or his next version can't be laid over them. Change things in the overlay
- `game/js/rip/bounce/<id>.js`: **the overlay, one per town**: rooms, dares, names, people, ways to lose a ball, pieces of ours. The top of `adapter.js` explains every field. Much to say? `bounce/<id>/` for more files
- `bounce/whole.js` gives a shape to everything drawn that has none (30 to 60% of what you saw let a ball through). Only balls touch those shapes; people and the camera keep to his. It is automatic: never add shapes by hand just to close holes
- `bounce/bowl.js`: the bowl for tops is a real bowl now. `bowl` is a name you can call
- Whatever `surf` and `names` leave out gets its name from `PIECES` in `bounce/named.js` (`mexico: { pan: 'the bakery' }`), and is callable. A new map needs a list there. `node assets-src/call.test.mjs <town>` fails when too much of what you see refuses, or when two things have one name
- A name in `names` decides what people call a surface, its material, whether it can be called (`call: true`) and its `risk`. `names: { bus: { '*': 'bus', metal: 'bus.rail' } }`: piece id, then his surface name. Materials: `MATS` in `game/js/physics.js`
- Pieces of ours use the same tools as his: `piece(id, [x, y, z], turn, (out) => ...)` from `cities/kit/build.js`, `cities/kit/draw.js`, and `out.hard({ t: 'cup', c: out.P(0, h / 2, 0), r, h: h / 2 }, { s: 'trash' })` for something a ball can land in. A cup needs a floor of its own
- `locals`, `animals`, `said`, `digs`, `rooms`, `doors`: exactly as in `game/snowhouse/index.js`, the best example

## What each town still needs
In this order. Blocks and play first, dressing last: `README.md` in this folder.
1. **Risk.** Nothing eats a ball yet: `losses.mjs` says 0%. Aim for 5 to 20% if nobody catches. Two to four ways that belong to this place (`ride`), each with words for when it goes, and for when it comes back (`said`)
2. **Names and materials** for everything worth aiming at: 6 or 7 toys a room, each bouncing its own way. Then 10 to 15 dares, from easy to silly
3. **Rooms and doors**, `play`, `safe`, `spots`, `homes`, `bench`, `start`, `posts`
4. **The machine** (`disp: [x, y, z, yaw]`): where you get a ball. Without it there is nothing to get attached to. `where` says where it stands, `tunes` is the boombox
5. **What is missing for throwing:** at least two things to land in, something high that rings, a sloping roof or awning that hands balls back, a wall with room in front of it. Make some small or awkward on purpose
6. **Five to seven people** (`locals`), in our format, each busy with something, with something to say when hit, near, or impressed. His `people.js` has the characters: keep who they are, write new lines. Read `docs/WRITING.md` before writing anything
7. Look at it: the weakest three things, one round, stop

## Checks, all quick
| Question | Command |
|---|---|
| Falls, holes, floors that float, flicker, stuck | `node tools/level.mjs <id> 16 40` |
| Is it solid? | `node assets-src/solid.test.mjs <id> -v` (a minute or two: run it at the end, in the background) |
| Where do balls end up? | `node assets-src/losses.mjs <id>` |
| Can this be hit, and how hard is it? | `node assets-src/toys.mjs <id> x0,z0,x1,z1[,y] name name` |
| Does every dare work? | `node assets-src/dares.mjs <id> 400` |
| Where can people walk? | `node assets-src/survey.mjs <id>` |

**In the game:** `PORT=<yours> node serve.mjs` in the background, open `http://127.0.0.1:<yours>/` in a browser tab of your own, then `const m = await import('/review-boot.js'); await m.go('<id>', [])`. Reload after every edit. Errors: read the console with a small `limit`.

## Lessons from the first three towns
- Small round targets: `cyl`. A `sphere` is silently nothing, and tools aim badly at `ball`
- His `people.js` looks work as they are: `wear:`
- Things his `life.js` draws (animals, bells) have no shape: put one where they stand, and don't draw a second
- His floor decoration is paint only: put a plate under every deck, or the ball feels what is below
- A name with a dot is a part of a picture. For dares use names without one
- One of his names often covers a whole piece: rename single shapes by place, after `make`
- `ride` conditions are asked every step, so they can also push a ball (a current). Sounds only if `game.kids.some((k) => k.sim === s)`
- A flag put on `k.sim` stays for the next throw: stamp it with the time
