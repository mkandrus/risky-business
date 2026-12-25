# The alley

Lil Rippers' old shopping lane, as the place bouncy balls come from. Overlay: `game/js/rip/bounce/alley.js`, with `alley/toys.js` (pieces), `people.js`, `play.js` (what happens while you play).

## Rooms and toys
| Room | What is in it |
|---|---|
| The lane | The ball machine in front of Top Shelf, the first ball on a post (gold, hard), bargain tub, sweet jar (small), noodle pot, capsule machines, post box, tin roof, awning, the great top (spins when hit), two walls close together |
| The yard | Top bowl, hall bell (rings), tournament drum, rain barrel, offering box, big tree, notice board |
| The deck | Wind chimes, water tank (goes bong), washtub, open skylight, the frame of morning glories |
| The bath end | Yellow bath bucket, gong basin, shutter that rattles, milk crates, the noren (a ball goes through the cloth) |

People: Fumi (toys), Sato (noodles), Mrs Ota (sweets), Kenji (bicycles), Mimi (on the tree bench), Hana (bath).

## Ways to lose a ball
Gratings with no lid (lane, yard, bath end), the three cats, the noodle pot, the big tree, the offering box, the skylight, the vines, under the bath curtain.

## Measured (25 December)
- `losses.mjs`, nobody catching: lane 10-13%, yard 5-10%, deck 9-13%, bath end 12-21% (the two spots nearest the bath are the 21%)
- `dares.mjs alley 400`: 15 of 15 found. Hard ones: ping-pong left right left (1 in 1000), the great top (5 in 1000)
- `level.mjs alley 16 40`: FALL 0, HOLE 0, FIGHT 0, PINCH 1: a walker can wedge on the bicycle inside the repair shop (-3.0, 0.9, 5.6), which is all his shapes
- `solid.test.mjs`: nothing unsolid. Invisible walls 0.82% (0.51% before the adaptation, already over the limit). The added part is mostly shapes for things the test does not see drawn: lanterns, the great top, the tree and the vines

## Weak
- Nobody has played it by hand yet
- The stories of how a lost ball comes back (`said`) do nothing until `luck.js` reads them (see Shared changes)
- The sento chimney is too far and high to be a toy

## Shared changes wanted
- `luck.js`: for places of their own, `SAID[id] = LOCAL[id].said`, or no lost ball ever comes back
- `assets-src/losses.mjs`: a target that is a `ball` shape has no `h`, so the throw becomes NaN. Use `c.r`. This overlay uses short cylinders instead

## For the next map
1. Surface names with a dot (`wall.left`) are read as parts of a thing and dares never find them
2. Lanterns, cloth and whatever `life.js` draws have no shape. Add them by hand
3. A flat disc drawn inside a tub gets a shape of its own called `misc`: rename it through `names`
4. Flat ground holds most loose balls, so a grating about 0.8 x 1.7 m per room gives the 5 to 20%
5. Townspeople need `wear` (the body of `cast/locals.js`), not the old `look`
