# The full-size Valparaíso, drawn again by our kit: the plan

## Where it stands
Every room is drawn: square, street, harbour, steps, rails, back lane, roofs. About 285,000 triangles without leaves.

**Rebuild:** `python3 assets-src/plan/record.py` (once; writes `plan/valparaiso.calls.json`, not in git), then `node assets-src/bigtown.mjs` (one minute), then `node assets-src/holds.mjs valparaiso`. `LEFT=1` lists the calls of their script nobody has drawn. What is not a named piece yet is a `raw`: plain boxes and rods at their place in our paint.

**Light.** The sun stands at -24, 44 (small town: -45, 26), so that it reaches the road and the steps of the lane. `light.depth` and `light.hue` in the map document make the shade lighter and less violet, for this place only (`paint/sky.js`, `paint/light.js`). Rule: about a third of every view in sun, neighbours in different colours. The fronts of the western street never see the sun: their paints are chosen for how they look in shade, so in the list they are yellower than they look.

**The hill behind the houses.** `lies` in `plan/land.mjs` carries the ground on behind the last houses in the north and beside the containers, as in theirs, so a ball thrown over them lands. The houses and trees on the hill still stand by the old corners (`y`): change those and all of them move.

**Pictures:** `tools/scenes/big-square.mjs`, `big-lower.mjs`, `big-upper.mjs`, `big-final.mjs` for the six that show it best, and `big-round.mjs` for once round the whole town. `ONLY=` picks some.

**Shapes that differ from theirs, on purpose**
- Toys, trees, pots, crates and the like bring their own shape (`SWAP` in `fit.mjs`)
- Lamp 2 stands at the west end of the railing, not in the middle of the view
- New and solid: the stone bastion behind the harbour, the flank of the south tunnel, ivy on the lane wall (15 cm thick), five corks (`cork 1` to `5`) in the slots round the ochre house and under the square's edge, where a ball could fall through for good
- No windows on the two walls of the painted stairs
- The bucket on the jetty is an open cup

**Left out:** the three small fish over that bucket, the halo in the shrine, the ring and the dark mouth of the boot sign, the ring of the anchor, one sprayed name by the containers.

**Checked on 24 December:** `map.test`, `physics`, `shots`, `solid valparaiso` (0.01% not solid), `holds --check` and `mover-climb.mjs` pass.

**Weak**
- One view is 210,000 to 500,000 triangles with leaves (the plan said 200,000), in 4 to 11 ms on this computer; theirs took 10 to 19 ms. Rooms you cannot see are not hidden yet, only what is behind the camera
- Whoever rides on the roof of the cable car is brushed off by the roof over the stop at the bottom. At the top they stay on: see "What waits for people" in `mover.md`

Theirs gives place and size, ours the look. Both towns stand on the same coordinates: the square, the deck, the painted stairs, the long steps and the street are in the same spot. Looked at from 2,600 random places on the square, ours and theirs end at the same wall or floor (5 cm) in 65% of all looks, on the deck 72%, in the street 49%, on the quay 36%, in the back lane 5%. So the square is mostly fitting what we have; the lane and the western roofs are new.

## From their numbers to our document
1. `python assets-src/plan/record.py` runs `valparaiso.py` without Blender, with a place that draws nothing, and writes down every call: 2,921 calls with their real numbers. It works, and takes a second.
2. `assets-src/bigtown.mjs` (to write) turns calls into kit pieces with one rule per kind (`whole` -> house, `facade` -> house front with the same openings, `stairs` -> steps, `whole` + `facade` corners -> one house, ...), adds the look from a list of its own (colour, cladding, roof, sign, clutter), and writes `game/data/maps/valparaiso.json`. Each piece carries its room. A call no rule takes is listed, so nothing is lost in silence.
3. The far hills are ours (`hill`, `town`, `trees`, `ship`, `crane`), moved to the new edges.

## What a ball touches
- `col` and `surf` of `game/data/valparaiso.json` are the contract. 4,537 shapes. The kit draws, and does not add to them.
- `more` (4,567 details: sills, bars, leaves) belongs to what was drawn. Where a piece is drawn again its details are ours, under the same names (`yellow.window`, `mural.eye`).
- A piece may bring its own shape only if it is on a list, `SWAP`, with the reason.
- New test, `fit`: each drawn surface lies within 2.5 cm of a shape, and each shape one can see lies within 2.5 cm of something drawn.
- One reader for all: `readPlace()` in `mapfile.mjs`. It now has no small town to read and takes the big one's shapes by itself. The dares test and an online table for two already run on them. Later it adds our document on top, so net, dares, `solid` and `map.test` always see what the game sees.
- The 802 and the cable car move into `life.js` with their paths, both on `sim/waits.js`: they wait for people online too, the same for everybody. That replaces the switched-off waiting in `world.js`.

## Blocks per room
Triangles are estimates from what our pieces cost now (house 1,900, car 1,750, lamp 660, crate 600).

| Order | Room | Theirs | The kit has | It lacks | Triangles |
|---|---|---|---|---|---|
| 1 | Square and deck | 11 houses, 2 stairs, deck, fence, ledge, mosaic, 12 toys | nearly all | flowers on the fence, power box with a door | 45,000 |
| 2 | Street, lower street | 12 houses, 2 tunnels, awnings, bus stop, hoop, gull, boot, pans, washtub, laundry chute | houses, tunnels, cars, awnings, digger, fruit lorry, signs | hoop, concrete gull, boot, pans, laundry chute, bus stop | 40,000 |
| 3 | Long steps, landing | steps, fish wall, gas, bench | all | | 12,000 |
| 4 | Low roofs under the railing | 8 houses, tanks, aerials, chimneys | all | dish | 18,000 |
| 5 | Quay, jetty | 3 houses, containers, bollards, chain, 22 planks | boats, containers, bollards, buoy, bell | upturned boat, anchor, fish tub, drying fish, nets, derrick, jetty | 22,000 |
| 6 | Rails and the houses beside them | 7 houses, 12 terraces, 2 stations | track, car, houses, terraces, balcony | open lower station, agave | 28,000 |
| 7 | Back lane | the same 7 houses from behind, 8 above, 7 stairs, long wall | houses, steps, wall, pots, washing, murals | garden door, ivy, tyres, wall bell, shrine | 30,000 |
| 8 | Western roofs | 7 taller houses, washing, tanks | all | stair hut | 18,000 |
| 9 | Beyond | hills, 500 houses, port, ships | all | | 66,000 |

Together about 280,000 (theirs: 270,000). One view: at most 200,000 and 60 draw calls, as the small town has now (200,549 and 47).

## Pieces by room
Batches get the room as part of their key. A room is drawn if it is in the picture and in the list of rooms that can be seen from where the camera is. That list is measured once by the tool that looks out of 700 places, not guessed. `map-cost.mjs` gets a line per room.

## What moves over
- Street ends: their road works stand at z -17.2 and 36.2, ours at -32 and 37. Digger, pipes, cat sign and "Solo bus 802" go to the north one, the fruit lorry and stall to the south one. Their fences are 3.1 m high shapes: digger and lorry stand behind them or take their place. That is the first entry in `SWAP`.
- Mural, REBOTE, the shop signs, octopus, fish: same walls, same place.
- Cats, gulls, the car that waits: `swarm/town-life`, merged first. Cat 1 stays on the wall, 2 on the car, 3 on the quay, 4 on the barrier. Their three cats and four gulls go.
- Residents: all nine keep their places from `locals.js`; the town is where they expect it. They need from the body maker nine bodies with our heads and hands; from the animation agent sit, lean, phone, fish, hang washing, clap, duck; from the sim one shape each, whose place depends only on the shared time (Nico and Don Tito walk). Looking and talking is only drawn.

## Order of work
1. Merge `swarm/town-life`. Converter, the shapes under our pieces, `fit`.
2. **Square and all you see from it** (rooms 3, 4, 6 as far as visible). Four cameras, theirs and ours side by side: the spawn towards the mural; the ochre house and the fence; the deck towards the sea; the corner of the street looking north. Then stop for a verdict.
3. Lower street, quay, rails, lane, western roofs, one at a time, each with its numbers, `fit`, its dares, and `map.test` for that room.

## Risks
- Their street stops at z -17.2 in the north, ours went on to -32. The digger, the pipes and the tunnel stand much closer to the square there: how that reads needs a picture, not a number.
- `map.test.mjs` needs drawn pieces: on this branch it does not run until the square exists.
- Windows are cut 16 cm deep in theirs. Ours are flatter: glass goes where their shape is, frames may stand in front of it.
