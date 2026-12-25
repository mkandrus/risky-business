# Plan: merge Transit, then Freeplay, Adventure, and Adventure together

Written 25 December 2026, after reading pull request 5 (`transit`, Joice). What McKane has decided stands under "Decided". Everything else is a proposal. **Steps 1 to 4 are done** (25 December); steps 5 to 9 have no code yet.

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
**Menu:** Adventure (with your favorite ball, today's Play; inside: Alone or Together) · Freeplay · Local multiplayer · Online · Controller · Saves · Settings.

## The pull request
Contains all of `main` up to "Controller on the main menu", so git merges it without conflicts. New code sits in `game/js/transit/`; the shared files get small hooks. 13 of the ordinary tests and its own two pass. Not run: `mover`, `net`, `map`, `solid`. Nobody has tried a controller, touch or online with it.

**Has to be fixed first**
1. **Joining an online room in another town breaks.** `Lobby.load` calls `g.travel(id)` before `g.net` exists, so `throughHall` sends the guest to the airport and the lobby gives up with "could not get there". Fix: `g.travel(id, { direct: true })` there, and the same for every trip that isn't a journey
2. **The hall and family balls.** A borrowed ball (`house`) must never be staked, claimed or put in lost property. The stranger already refuses them; the ride's losses have to as well
3. **Look at it in the real game**: light and shadow in the vehicles, the hall and the stations were only seen through a stand-in

## Decided (McKane, 25 December)
- Freeplay offers copies of your own balls next to the family's. Nothing that happens to a copy reaches the real one
- Coins and landed shots from Freeplay do not count for Adventure
- The baggage hall is part of every journey in Adventure, also when you have seen it. It can't be skipped (the ride still can, as Joice built it: "Skip to the airport")
- There will be an Adventure for a group, in which you have to move as a group

## Adventure together
Two to six people online, each with their own save and their own balls, on one journey. **Nobody goes anywhere alone:** the group is always in the same town, the same vehicle, the same hall.

How it could play (proposal):
- **Leaving is something you do together.** The door closes when everybody is on board, the gate opens when everybody stands at it. One person still looking for a ball holds up the group, and that is the point: do you help look, or talk them into leaving it?
- **Your ball is yours and can be lost for real.** But friends are the best witnesses: whoever saw it can point, pick it up and throw it back. Finding somebody else's ball counts for both of you
- **On board you share one to-do list and one guard.** One distracts, another bounces. If the guard takes a ball, the group decides at the next stop: get off and fetch it, or ride on
- **In the hall a stranger takes on the group** for a ball one of you left. Everybody may play, one ball is at stake, and its owner has to agree
- **People come and go.** A seat is kept for somebody who drops out, as in rooms now. The group may move on without them, and they come back in wherever it is. Whoever joins late gets in at the next stop, not in the middle of a ride
- Each save keeps its own story. The group remembers who is in it and where it was, so you can go on another evening

What makes it hard: online, everything must happen in the shared simulation (`game/js/sim/`), the same on every computer. Today the relationship rules and the whole of Transit run outside it and only offline. The dogs show the way: numbers in `state.js`, chance from `hash(tick, id)`, drawn from the session.

| Piece | Today | Needed |
|---|---|---|
| Changing town as a room | the host picks a place before the start | the running room travels: everybody ready, load, begin again with the same people |
| The hall | offline | small: a place like any other, with the belt and the board the same for all |
| Your own ball's story (bond, dreams, passport, loss) | offline | each computer keeps it for its own ball only, from confirmed events, never from ones that may be taken back |
| A missed ball that stays where it lies | online it comes back by itself | a rule of the room: resting balls stay in the simulation, anybody may pick one up |
| Balls you left in a town | bodies that only you have | not solid online, or everybody would need everybody's |
| Rides: car, brakes, doors, guard, passengers, to-dos | offline, outside the simulation | the big one: guard, doors, tempers and the pull of the floor become state |

## Steps
Each one ends in something playable on `main`.
1. **Done. Merge Transit** on a branch: fix 1 and 2, run all tests (also `mover`, `net`, `map`, `solid`), one trip out of each town and one stranger's match in the browser, one online join from another town
2. **Done. `game/js/modes.js`:** one table of rules (`lose`, `search`, `journeys`, `luck`, `story`, `coins`, `group`) and `game.rules`. Every scattered check asks it. No change you can see; tests stay green. Write it so that a rule can hold online too, or step 6 starts by undoing it
   As built: `lose, search, journeys, luck, story, coins, shy`, with a row for `adventure` and one for `freeplay`. `group` waits for step 6, when something can ask for it. `this.net` stayed wherever the reason is technical
3. **Done. Freeplay:** the button, a page to pick place, character and ball (family balls and copies of your own), no save touched. Local and online move onto the same rules
   As built (`game/js/freeplay.js`): an ordinary street with a save of its own that is never stored. Your balls come along as copies, `house: true`, so everything that protects a family ball protects them. Names, characters you made and settings go back to the real save, and so does what you picked last (`save.freeplay`). The row `freeplay` also holds online and for Local multiplayer, so online no longer pays coins
   Chosen on the way, and fine with McKane: B and the ball machine open a page with every ball; Rome isn't in Freeplay, because it keeps the balls you bring; the character you pick there doesn't change who you are in Adventure; "Players" on one screen is gone from Adventure's match page, because there balls can be lost (Local multiplayer is on the main menu); the scrotum has a button Main menu
4. **Done. Adventure gets its own weight:** journeys and the 70% rule stay on, and a ball that hardly knows you stays behind again (McKane, 25 December). Nothing is left behind before you really go: "Stay a bit" keeps everybody. A ball left just before a trip can't be with a stranger on that same trip, and one from a station's machine comes along
5. **Joice's list** in `TRANSIT.md`: stations, rewards for to-dos, more in the airport. Can run beside the others
6. **Together, first part: travel as a group.** A running room goes from town to town through the hall; the gate waits for everybody. Freeplay rules for balls. Already fun, and it tests the hard part of the network early
7. **Together, second part: real stakes.** Your own ball, missed balls that stay, friends who find them, each story in its own save
8. **Together, third part: the ride.** Transit into the simulation: car and doors, then the guard, then passengers and the to-do list
9. **Together, last part:** the stranger against the group, and going on another evening

Steps 1 to 4 are small to middling. 6 and 7 are about as much as dogs online each. 8 is the largest piece of work in this plan.

## Still to decide
- The snow house has no line. In Adventure straight to the hall? (Suggested: yes, by car)
- Together on one computer? There is no split screen: people take turns, and taking turns doesn't fit walking about together. (Suggested: online only at first)
- Can the group leave somebody behind on purpose? (Suggested: no. That is the rule of the mode)
- Must everybody agree, or is most of the group enough? (Suggested: everybody, with a nudge for the last one after a while)
- What happens to your ball if you drop out in the middle of a ride? (Suggested: it stays yours, safe in your save)
