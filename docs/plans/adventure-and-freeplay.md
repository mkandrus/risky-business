# Plan: merge Transit, and split the game into Adventure and Freeplay

Written 25 December 2026, after reading pull request 5 (`transit`, Joice). Nothing here is decided until McKane and Joice say so.

## Why two modes
Transit makes a ball's life on the road the heart of the game: rides, a guard, lost property, strangers who play you for a ball you left. That is wonderful when you play your own story, and in the way when four people on a sofa want to throw at the snow house. The code already has two games in it: `if (!this.net)`, `if (this.match)`, `d.house`, `SHY`. Say it out loud instead.

| | Adventure | Freeplay |
|---|---|---|
| For | one player and their balls | anybody, any number, right now |
| Balls | your own, from the machine | the 24 family balls and copies of your own |
| Losing one | for real | never: it comes home |
| Travel | by line, through the baggage hall | pick a place, you are there |
| Looking for a missed ball, luck, dreams, passports, chalk, tokens | yes | no: it is thrown back to you |
| Dares, scouts, tapes | yes, for coins | yes, for fun |
| Saved | the save slots, as now | only names, characters and settings |

Local and online multiplayer use the Freeplay rules. The match against a stranger belongs to Adventure.
**Menu:** Adventure (with your favorite ball, today's Play) · Freeplay · Local multiplayer · Online · Controller · Saves · Settings.

## The pull request
Contains all of `main` up to "Controller on the main menu", so git merges it without conflicts. New code sits in `game/js/transit/`; the shared files get small hooks. 13 of the ordinary tests and its own two pass. Not run: `mover`, `net`, `map`, `solid`. Nobody has tried a controller, touch or online with it.

**Has to be fixed first**
1. **Joining an online room in another town breaks.** `Lobby.load` calls `g.travel(id)` before `g.net` exists, so `throughHall` sends the guest to the airport and the lobby gives up with "could not get there". Fix: `g.travel(id, { direct: true })` there, and the same for every trip that isn't a journey
2. **The hall and family balls.** A borrowed ball (`house`) must never be staked, claimed or put in lost property. The stranger already refuses them; the ride's losses have to as well
3. **Look at it in the real game**: light and shadow in the vehicles, the hall and the stations were only seen through a stand-in

## Steps
Each one ends in something playable on `main`.
1. **Merge Transit** on a branch: fix 1 and 2, run all tests, one trip out of each town and one stranger's match in the browser, one online join from another town
2. **`game/js/modes.js`:** one table of rules (`lose`, `search`, `journeys`, `luck`, `story`, `coins`) and `game.rules`. Every scattered check asks it. No change you can see; tests stay green
3. **Freeplay:** the button, a page to pick place, character and ball, no save touched. Local and online move onto the same rules
4. **Adventure gets its own weight:** journeys on, the 70% rule, and the question whether new balls stay behind (`SHY`) is asked again here
5. **After that,** Joice's list in `TRANSIT.md`: stations, rewards for to-dos, more in the airport

## To decide
- Does Freeplay show copies of your own balls, or only the family's? (Suggested: both)
- Do coins and landed shots in Freeplay count for Adventure? (Suggested: no)
- The snow house has no line. In Adventure: straight to the hall? (Suggested: yes, by car)
- Every journey now loads twice. Is the hall on every trip, or is there a way to skip it once you have seen it?
