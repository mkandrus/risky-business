# Zuma Beach

The rule of the place: dry sand stops a ball dead, boards and wood keep it going, the sea keeps it.
Code: `game/js/rip/bounce/malibu.js` and `bounce/malibu/` (`town.js` names, `pieces.js` our pieces, `people.js`). His files are untouched.

## Rooms and toys
| Room | Toys |
|---|---|
| Deck (round the bowl) | top bowl, bell over the bowl, bottle drum (land in it), two old surfboards (hard springy), logs, masts, crates |
| Shore | net (drops a ball), Tower 11 with roof, ramp and bell, sand castle, buoy bell in the waves, June's pelican, old landing out past the waves, bait bucket on the yellow truck, rowing boat |
| Yard (hut and car park) | hut roof, sun roof, lunch bell, counter, kitchen, fish wall, van, board rack, whale wall, shed roof, wheel ramp, duckboards |
| Cove | ledge, rock arch, iron float (BONG), sealion's pool, skiff, serpent, shelter, kite stall |

## Ways to lose a ball
The sea (wade in and grab it, up to about 2 m past where you can walk); holes in the boards; Bea's kitchen; the bed in the van; the pelican (a fast ball gets away); the sealion's pool.

## Measured (25 December, `losses.mjs malibu 200`, nobody catching)
Deck 5 to 8%, yard 0 to 10% (the far east corner loses about 1%), shore 17 to 23%, on the landing 45%, cove 1 to 13% and 74% at the pool by the water. All 15 dares are found (`dares.mjs malibu 400`). `level.mjs`: FALL 0, HOLE 0, FIGHT 0, PINCH 0.
`solid.test.mjs` says FAILED, 14% "invisible walls": the sand is drawn by `sea.js`, which the test does not load, and the bowl is drawn by life.js. Not solid: 0.00%.

## Not wired in shared code
- **Burying.** `digs: ['drift']` and six soft patches are there, but nothing calls `Dig.sinks`/`bury` any more. Today a soft patch only stops a ball dead. The words in `dig.js` are about snow, so give them to the place before wiring it.
- **Coming back.** `said` is filled in, but `luck.js` reads only its own `SAID`, so a lost ball here never comes back by itself.
- **The sea.** `malibu.js` wraps `make` and `bring` to set `place.seaY`; the adapter should do this.

## Weak
Holes in the boards look like flat dark rectangles. The yard is easy to keep a ball in. Some dares are generous (bottle drum, bell over the bowl). Nobody has played it with a mouse yet.

## Lessons for the next map
1. His floor decoration is paint only. Put plates under every deck, or the ball feels the ground beneath.
2. The adapter gives a town no water: set `place.seaY`, and keep `cf.seaY` lower so feet do not take the beach for sea.
3. What Life draws (animals, bells) is not solid. Add a shape where it stands, and do not draw a second one.
4. One of his surface names often covers a whole piece; rename single shapes by position after `make`.
5. Names with a dot are picture parts: a dare on `tower.roof` is never found, `towerroof` is.
