# Perugia: the plan for a second try

The first in-game version was rejected by the owner on 22 December 2026 ("kinda garbage"). This plan comes from a research pass. The owner has approved building it. **Steps 1 and 2 are built in grey (branch `perugia-grey`) and wait for the owner to play them.** What changed from the sizes below is in `HANDOFF.md`.

**Update, later on 22 December:** the bigger town asked for below is built in colour blocks (branch `more-perugia`). What it became, with numbers: `docs/levels/perugia.md`. The owner played and liked it.

**Update, late on 22 December:** steps 3 to 6 are built (branch `stone-perugia`) as the Stone look, on the same solids as the blocks. It waits for the owner to look at it.

## Two looks (owner's decision, 22 December)
Perugia should match the art style of the other towns, and the block version stays as an alternate look. `perugia.json` is the real one; `perugia_blocks.json` and `lm_perugia_blocks.jpg` are the blocks, kept exactly as the owner liked them. The same layout and toys in both. The switch is in the bag, under Places, for any place with `looks` in `places.js`: `looks: [['', 'Stone'], ['blocks', 'Blocks']]`. Both are in

## The owner played the grey blocks (22 December)
"Super cute", "what's there is good, it's just very small". So:

- **Keep the alley as it is and grow the town around it.** Do steps 1 and 2 again for the new parts, in blocks, before any walls or light
- **Up:** through the arch into a small square on the Corso, about 12 x 14 m: a fountain, a loggia or arcade, a bar with an awning
- **Down:** the long stair becomes somewhere to play, then round the bend to a terrace with the valley view, about 12 x 10 m
- **A loop:** a second way between top and bottom, narrow, with a balcony or bridge, so you can run round and shots can pass between levels
- About three times the ground to play on, in three linked rooms. Each needs its own 4 to 6 toys and its own way to lose a ball. Not one wide open street: that was the first mistake

## What went wrong, and what others do
1. **Settle the toy before the art.** Skater XL [tried hundreds of spot layouts with players](https://gamingbolt.com/skater-xl-interview-early-access-post-launch-support-map-design-and-more), then built maps from what worked. We started from the map
2. **Too big is a common grey-box fault.** [Compress, and test with real movement before art](https://book.leveldesignbook.com/process/blockout). Ours was 25 x 48 m
3. **One thing must dominate,** through [contrast in height, density or shape](https://book.leveldesignbook.com/process/blockout/massing/composition). An [Italian alley breakdown](https://80.lv/articles/creating-an-italian-alley-environment-with-ue4/) puts its brightest light at the focal point. Ours was the darkest thing there
4. **Narrow alleys need designed light:** strong bounce light and [lamps that soften the change from light to dark](https://80.lv/articles/recreating-nostalgic-3d-alley-of-peace-set-in-italy)
5. **Tiling textures need layers.** Plaster above, brick or stone below, dressed stone only at edges, dirt at wall feet and under sills
6. **Put the view [just after a pinch point](https://code.tutsplus.com/level-design-views-and-vistas--cms-25036a).** One framed valley view; walls or bends close every other line of sight
7. **Props say who lives there.** One household and one bar, not scattered cafe sets

## What to build
A landing inside Via Scura, below the arch. Corso Vannucci becomes a bright slice seen through it.

- **Shape:** landing 8 x 11 m. Eight broad steps up to the arch. Below, a 4 m wide stair drops about 4 m over 14 m and turns into a second covered passage. Walls 9 to 12 m
- **Focal point:** the arch, about 3 m wide and 4 m high, under an ochre bridge room with one shuttered window
- **Toys:** arch, broad steps, flying arch overhead, green shutters, metal bar awning, small wall bell (25 cm), lantern, stone basin (the cup shot)
- **Sun:** late afternoon from the west, about 35 degrees high, raking uphill onto the arch. Try it in grey-box
- **Colours:** faded apricot and ochre plaster, rose-brown brick, grey-cream stone, dusty green shutters. Strong colour only on laundry, a scooter, one sign and the kids
- **Losing a ball:** down the stair and round the bend; an open drain beside the steps; a balcony where a cat keeps it
- **Backdrop:** two or three layers of stepped roofs, one bell tower, hazy hills. No flat painted windows close enough to read

## Order of work, with a check at each step
| Step | Check before going on |
|---|---|
| 1. Grey boxes, colliders, characters | The owner plays it. At least six different fun shots? If not, stop and change it |
| 2. Ways to lose a ball | Do losses feel fair, and happen without trying? |
| 3. Big shapes and backdrop, still grey | Turn all the way round at eye height from three spots: no gaps, arch obvious |
| 4. Sun, lamps and a test bake on plain clay | Steps and faces readable everywhere, arch brightest |
| 5. Wall materials | Side by side with Valparaiso, in the game. No single material on most walls |
| 6. Main props, then small ones | The owner sees it before the final bake |

Judge only what the running game shows, never offline renders: a nice render hid the problems last time. Every surface must be bounceable.

**Reuse** from `assets-src/perugia.py`: windows, doors, shutters, arches, steps, roofs. **Drop:** the wide street, automatic shops, the far-house generator.

## Not confirmed
What Via Scura looks like today. No photo identified as it was found, so family photos would help most. Someone should look through the openly licensed ones before step 5.
