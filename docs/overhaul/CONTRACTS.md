# Seams between the ten

Worktree and branch names: `ball mover body motion light map throwfx gacha net ui` (branch `swarm/<name>`, folder `.claude/worktrees/<name>`).
If a seam names another agent's file, build against this page and test with your own stand-in. Never write that file.

## Who owns what
| Name | Owns (may rewrite freely) |
|---|---|
| ball | `physics.js`, `shots.js`, `sim/throw.js`, `sim/abilities.js`, `sim/preview.js`, tests in `assets-src/*.test.mjs` |
| mover | `sim/mover.js`, `camera.js`, input reading (`inputOf`, keys, mouse, touch) in `game.js`, `pads.js` |
| body | new `body/` (sculpt, wardrobe, faces, materials set-up through `paint()`), `tools/body/`, generated files in `game/data/body/` |
| motion | `anim/` except `skeleton.js`: animator, pose library, IK, springs, `anim/actor.js` |
| light | `paint.js`, `render.js`, new `paint/` (sky, foliage shader, post) |
| map | new `map/` (kit, builder, document loader), `game/data/maps/valparaiso.json`, `docs/levels/` note for it |
| throwfx | new `throwfx/` (gauge, aim preview drawing, catch cue, ceremony, cut-ins), `fx.js` |
| gacha | new `balls/` (catalogue, looks, stats), `ball.js`, `machine.js`, new `ceremony/` (the pull) |
| net | new `net/` (rollback session, transport, lobby logic), `session.js`, `serve.mjs` |
| ui | `ui.js`, `hud.js` layout, `css/`, `parts.js`, `index.html`, new `ui/` |

`sim/state.js` and `sim/sim.js` are shared: ball, mover and net may each add fields or small lines, never remove or rename.

## A body (body makes it, motion moves it)
`body/body.js`: `makeBody(look = {}) -> { root: THREE.Group, bones, look, set(look), face, dispose() }`
- `bones` is what `makeBones(THREE)` returns; every mesh inside `root` is skinned to those bones
- `face.set(name, amount = 1)` with names `neutral happy grin focus wow sad smug wince sleepy`; `face.look(x, y)` gaze -1..1; `face.blink(k)`; `face.talk(k)`
- `look` is plain JSON, everything the customizer can change: `{ seed, height, build, skin, face: {...}, hair: { style, color, tip }, top: { id, colors, print }, bottom, shoes, hat, extra: [] }`. `body/wardrobe.js` exports `WARDROBE` (`{ slot: [{ id, name, colors, options }] }`) and `LOOKS` (named looks: `you`, `juno`, `teo`, `guard`)

## An actor (motion makes it, the game uses it)
`anim/actor.js`: `class Actor` replaces the one in `people.js` with the same outside face: search the game for `.a.` and `new Actor` for every field and method the rules use (`pos yaw vel hold emote throwNow catchNow look hand reach back crouch cheer sad mood jolt snapshot restore root ...`). `new Actor({ look, id })`
- `anim/animator.js`: `class Animator { constructor(bones, face) ; update(dt, view, ctx) }`. `view` is `session.view(slot)`: movement mode, speeds, wind-up, power. No game rules in there, and it never changes the simulation
- Until the real body arrives, motion tests on a simple mannequin it builds itself on the shared skeleton

## The hand and the ball
The simulation decides where the ball leaves from (`handOf` in `sim/throw.js`). The animated hand must be AT that point at release (IK), not the other way round.

## A map document (map writes it, the editor will edit it later)
`game/data/maps/<id>.json`: `{ id, name, sky, light, spawn, bounds, items: [{ id, kind, at: [x,y,z], rot: degrees about y, size: [w,h,d], surf, skin, color, ...options }] }`
- `map/kit.js`: `KIT[kind] = { label, defaults, options: { key: [default, min, max, label] }, build(item, out) }`. `build` adds BOTH what you see and what the ball and feet touch, from the same numbers, so they can never disagree
- `map/build.js`: `buildMap(doc) -> { visual: THREE.Group, place }`, with `place` in exactly the format `new Physics(place, movers)` and the rules read today
- Must rebuild one changed item quickly: the editor will drag things

## Balls
`balls/catalogue.js`: `BALLS = [{ id, name, rarity, line, stats: { bounce, weight, grip, curve, speed, size }, ability, level, look: {...} }]`, stats 0..100 with 50 ordinary. `specOf(ballData) -> { r, e, ex, lop, curve, grav, drag, kind, lvl }` feeds `sim.give`. Old saved balls (`kind`, `trait`) must still load and keep their names, bonds and scuffs.
Ability ids, fixed: `none boomerang sticky feather comet slam hop magnet mirror`. gacha refers to them by id with `abilityIndex(id)`; ball implements them.

## Events
From `session.on(f(e, confirmed))`: `hit wet jump land wind cancel release throw catch fumble spun ability respawn`, plus from mover `slide wallrun vault mantle walljump roll step`. Each has `slot` and `tick`. Drawing and sound react at once, score only when `confirmed`. A rolled-back event can be fired again: effects must be keyed by `slot:type:tick` so none plays twice.

## Ceremony and time
Online, the simulation can never slow down or pause. So slow motion, zooms and cuts are camera, picture and sound only. Offline too, by default. You must always be able to run and catch while a ceremony plays.
