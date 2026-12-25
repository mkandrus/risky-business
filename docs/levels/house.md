# Inside the snow house

The house from Lil Rippers (`game/js/rip/home/`, untouched) as the inside of the snow house. 25 December 2026.

- **Doors:** `gates` of a place, `game/js/gates.js`. Front: porch to hallway. Back: patio steps to dining room. E goes through, behind a loading screen (about half a second to build). You need your ball in your hand; not during a match, a dare run or in the chapel
- **Online:** nobody goes alone. Whoever stands at a door asks with E, everybody gets the question wherever they are: E yes, X stay. One X, or 30 seconds, and it is off. Whoever leaves no longer counts; whoever arrives has to agree too. Free play only, because the letters of a match would be lost. The host keeps the count: `ask`, `answer`, `askAgain` in `net/room.js`. Then the room begins again in the other place, by that door
- **Not a town** (`inside: 'snowhouse'` in its entry): in no menu, and the save says you are at the snow house. Whoever may enter the garden may enter the house
- **The van** beside the driveway drives to the mall in Orem, and the mall's front doors lead back to it. The same `gates`, so online everybody has to agree. A lift costs nothing: whoever has not paid for the other place may visit it this way, but it stays closed on the map, and the save stays where you came from
- **To add a door anywhere:** `gates` in both places, each naming the other. `gates.test.mjs` checks that there is a floor, room to stand and a way back
- **Overlay:** `game/js/rip/bounce/house.js` (rules, names, dares), `house-show.js` (picture; the garden in the windows is painted white)
- **Losing a ball:** the open fire, and the cellar steps behind the little gate. They may come back up from the cellar
- **A safe place is fine here** (the owner, 25 December): the house needs no ways to lose a ball, so the 5 to 20% of the towns does not apply. Measured: 13% in the hallway by the cellar, 0 to 2% elsewhere
- **Balls on carpet:** boards underneath, or every ball would die at once

## Checked
`gates.test.mjs` (three simulated players: all yes, one no, too late, leaving, joining later, during a match, alone). Two real pages against each other: no, then in at the back, out at the front. `solid.test house`: 0.00% not solid, 1.7% invisible walls (his sofas and shelves are plain boxes). Seven of eight dares found from the living floor, the duck from the bathroom

## Weak
- Nobody lives here yet: no people, no dogs. Nothing to climb by hand (edges to hold are left out)
- The front of the house outside and the rooms inside do not match in size or windows
- Not tried: controller, touch, two real computers
