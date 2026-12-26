# Inside the snow house

The house from Lil Rippers (`game/js/rip/home/`, almost untouched: only the `season` switch in `kit.js`) as the inside of the snow house. 25 December 2026, summer version 26 December.

- **Doors:** `gates` of a place, `game/js/gates.js`. Front: porch to hallway. Back: patio steps to dining room. E goes through, behind a loading screen (about half a second to build). You need your ball in your hand; not during a match, a dare run or in the chapel
- **Online:** nobody goes alone. Whoever stands at a door asks with E, everybody gets the question wherever they are: E yes, X stay. One X, or 30 seconds, and it is off. Whoever leaves no longer counts; whoever arrives has to agree too. Free play only, because the letters of a match would be lost. The host keeps the count: `ask`, `answer`, `askAgain` in `net/room.js`. Then the room begins again in the other place, by that door
- **Not a town** (`inside: 'snowhouse'` in its entry): in no menu, and the save says you are at the snow house. Whoever may enter the garden may enter the house
- **The van** beside the driveway drives to the mall in Orem, and the mall's front doors lead back to it. The same `gates`, so online everybody has to agree. A lift costs nothing: whoever has not paid for the other place may visit it this way, but it stays closed on the map, and the save stays where you came from
- **To add a door anywhere:** `gates` in both places, each naming the other. `gates.test.mjs` checks that there is a floor, room to stand and a way back
- **Overlay:** `game/js/rip/bounce/house.js` (rules, names, dares), `house-show.js` (picture; the garden in the windows is painted white)
- **Losing a ball:** the open fire, and the cellar steps behind the little gate. They may come back up from the cellar
- **A safe place is fine here** (the owner, 25 December): the house needs no ways to lose a ball, so the 5 to 20% of the towns does not apply. Measured: 13% in the hallway by the cellar, 0 to 2% elsewhere
- **Balls on carpet:** boards underneath, or every ball would die at once

## Two seasons
The snow house has a second version, Tandrus Day, and so has the house. To the player it is one place. How it works, for the next place that gets one:
- **An entry of its own** with `version: 'snowhouse'` (`wedding`), and for the house `inside: 'snowhouse', version: 'house', yard: 'wedding'` (`summerhouse`). `season` is the word on its button. It is in no list of towns. Helpers in `places.js`: `sameAs` (the place whatever the season), `townOf`, `seasonOf`, `versionsOf`, `inSeason`, `homeOf(save)`, `nameOf`
- **A save** has the town in `at` and the version last visited in `season`. A room online has `season` too (`goes()` in `net/room.js`), sent with every `room` and `begin`: late joiners, a reloaded page and a new host know it
- **Doors:** `behind(place, gate, season)`. House and garden know their own season. The mall has one door, and it leads to the season you were in last, else to snow
- **Balls:** both seasons are one place, so nothing is stranded. `game.placeId` instead of `place.name` for waiting balls, marks, stories, where a ball was born, scouts. If something stands where a ball was left in the other season, it lies beside it (`waitAt` in `story.js`). `lostAt` keeps the real entry, because it knows how the ball was lost
- **Price:** 15 coins, once, on top of the snow house (`fares.js`). Nothing in Freeplay and online
- **Summer inside:** `season.summer` in `home/kit.js` is on while his rooms are furnished: no fires, no lights, berries or red bows in the green, linen instead of tartan. What is added (flowers in the hearth, sunflowers, presents, shoes, hat, goblets, pennants) and the green garden: `bounce/house-summer.js`. Nothing burns there

## Checked
Both seasons: `gates.test.mjs` goes through all doors of both, alone and with three simulated players, with a late joiner, a reloaded page and a new host. In the browser: the bag, Freeplay, a room of two pages in and out by both doors and the van, a guest's page reloaded in the mall, the host leaving there. The winter house has exactly the same shapes as before.

`gates.test.mjs` (three simulated players: all yes, one no, too late, leaving, joining later, during a match, alone). Two real pages against each other: no, then in at the back, out at the front. `solid.test`, both seasons: 0.00% not solid, 1.6% invisible walls (his sofas and shelves are plain boxes; the limit in the test was 0.5 and is now 2, as for the snow house). Seven of eight dares found from the living floor, the duck from the bathroom

## Weak
- Nobody lives here yet: no people, no dogs. Nothing to climb by hand (edges to hold are left out)
- The front of the house outside and the rooms inside do not match in size or windows
- Not tried: controller, touch, two real computers
- A dream about a thing that is only there in one season says "in The snow house", not which season
