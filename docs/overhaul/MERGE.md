# Bringing the two halves together

Merged 24 December 2026 on `swarm/both`: origin/main 9ad840c into swarm/join d8aa420. The owner's decision: our versions lead, the other half's extras are added on top, in our look.

**How it was merged.** New files of theirs are all here. Files only they changed are theirs. Files both changed keep **our** version, except `places.js`, `physics.js`, `world.js`, `parts.js`, `shots.js`, `scouts.js` and `lines.js`, which hold both. To see what a file of theirs did: `git diff 95785dbc origin/main -- game/js/<file>`.

**In, and connected:** the snow house as a place (`game/snowhouse/`, `local.js`), packed and deep snow as surfaces, the new Bangkok and Perugia (geometry, dares, ways to lose a ball), their parts and signs.

## Still to bring over

| What | Theirs | Goes into | Who |
|---|---|---|---|
| Snow, tracks, twigs, how a place's picture is developed | `tracks.js`, `twigs.js`, `render.js` (`look()`, snow shader, `own:` pictures) | our paint | light |
| Digging a ball out of deep snow | `dig.js`, hooks in `loop.js`, `hud.js` | our sim (the hidden ball must be the same for everybody) | throwfx |
| Dares from a certain spot (`from`, `leap`, `off`) | `loop.js`, `lines.js` (in) | `dares.js`, `loop.js` | map |
| Cats, gulls, the waiting cable car | `animals.js`, `patience.js` | our town | map |
| Residents | `locals.js`, `sew.js`, `data/locals.json`, `moves_locals.json` | our bodies (`body/`) | body, map, motion |
| Dogs that roam, fetch, dig, can be petted | `dogs.js`, `dogrig.js`, `snowhouse/dogs*` | our paint and sim | throwfx |
| Climbing: ledges, holds, poles, wall kicks | `climb.js`, `moves.js`, `climb.test.mjs`, MOVEMENT.md | `sim/mover.js` | mover, motion |
| Rooms, invite links, relay, several people on one device | `net.js`, `online.js`, `share.mjs`, `serve.mjs` | `net/` | net, ui |
| Three saves, opening menu, character creator | `saves.js`, `wardrobe.js`, `main.js`, `ui.js`, `hud.js` | `ui/` | ui |
| 24 balls | `ball.js`, `machine.js` | `balls/` | gacha |
| Sounds for steps, snow, animals | `audio.js` | `audio.js` | throwfx |
| Pictures and signs on walls | `murals.js`, `soi.js` (in, used by `world.js`) | our paint | light |

## Small faults they fixed. Look whether ours has them
- A press just after a catch threw the ball at once (`de91f5c`)
- A catch got lost when the character changed between turns (`03572cd`)
- Towns without dogs: a bounce stopped the game (`85bcc75`)
- The camera went inside the shirt; a room behind every window (`camera.js`, `glassy` in `render.js`)

## When all of it is in
Delete what nobody uses any more: their `net.js`, `online.js`, `climb.js`, `moves.js`, `sew.js`, and `people.js` with `crew_*.json` once `?oldbody` goes.
