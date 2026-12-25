# Transit: the plan

From Joice's design talk, 24 December 2026. In the game so far: the airport as a loading screen, balls that get moved or claimed, and dreams about other towns. Read before working on travel.

## Decided
- A bus and a subway are the same game: mischief on board, in the spirit of Untitled Goose Game. Annoying people is the temptation, not simply a failure
- A short to-do list of petty goals. Passengers, guard and goals are different every ride, and come from who is aboard, the city's silly customs, and how attentive the guard is that day and in that city
- Rules are the same in every city. People, sounds, layout, obstacles and the rhythm of stops are not
- Stereotypes only of the silly, affectionate kind
- Other legs of a trip, such as the way to the airport and flights, are a loading screen
- **Passengers react to each other,** not only to you. The story you tell afterwards matters more than ticking off the list
- **Going wrong mostly means losing the ball,** not only disapproval: a dog, a child, the guard or the person themselves takes it, or somebody is called over. Some disapproval stays
- **A ride can take a ball forever,** in every city. It should be rare and get a real goodbye: `farewell` in `catching.js`, with a line of its own for how it went
- Bothered people differ: some don't react or just stare, some are annoyed, some are mad, some join in
- Fewer people than on the real thing where that is packed
- Some passengers are truly asleep
- People get on and off by being swapped while the doors are shut
- The first version uses the normal loading screen after the ride
- Trains and buses are 1.5 to 2 times life size, all by about the same factor, so they keep their sizes against each other
- Every vehicle has a ceiling. The exception would be the top of an open double-decker in London, if London is ever added
- **Real transit maps,** so that you learn the city by playing. Two or three stations a city are places you can walk around in; the others are names you pass
- The map is mostly for looking at. Dreams, a ball in lost property and a missed stop give you reasons to look, but it never becomes a puzzle or a menu
- **One airport terminal, slightly unreal, the same one between all cities.** It is where the game loads and where you look at your balls and their memories
- The airport's baggage carousel goes round with suitcases and, now and then, a ball that isn't yours
- **Balls that are lost for good show up at the airport,** in passing. Relics stay in Rome
- **Somebody else can claim a ball you left behind,** at the baggage claim. A left ball is still in its place 70% of the time you go back. Only some of the times it isn't, you see it claimed
- **You can play that person for it:** HORSE, by the carousel, for keeps. You stake a ball from your bag, and you choose which, but they only accept one that knows you (`knows` in `story.js`): "That one? You two just met." With no such ball there is no match. Win and you have both, lose and both are gone
- **An unclaimed baggage office** by the carousel, with the balls you abandoned. You can only look: giving a ball up is for good
- **Dreams about a thing in another city** ("to bounce off a tuk-tuk, in Bangkok", told in Valparaíso), to see the ocean and come home, and to ride something with you. `ELSEWHERE` and `RIDE` in `secrets.js`: a short list by hand, because other towns aren't loaded. Between a quarter and a third of dreams
- No mending balls, no practice mode on board, and balls don't tell you where to go next

## Ideas, not decided
- Caught by the guard: the ball goes to the station's lost property office, and you can fetch it
- The nonchalant bounce as the main move on board
- A station's lost property stays what it is: balls taken from you on a ride, which you can fetch
- Some stations as real places, with ball machines of their own

## The generator (a sketch in words)
`game/js/transit/`: `rules.js` (20 kinds of goal, the same everywhere), `cities.js` (people, things, customs, guards), `ride.js` (makes one ride). `box.js` makes grey-box places in code. The commands below print things.
```bash
node assets-src/transit/ride.mjs perugia 4
```
```bash
node assets-src/transit/check.mjs
```
The check makes 2000 rides a city and looks for goals nobody aboard can fulfil, and for repeats. It says nothing about physics, difficulty or fun. Facts to look up are under `unsure` in `cities.js`.

`trouble.js` has tempers, dominoes and ways to lose the ball; `plan.js` sizes and furniture; `bounce.mjs` tries throws in each vehicle with the game's own physics.

- **Tempers.** Everybody awake has one for the ride: still, annoyed, mad or joins. Tags push it (a kind person is never mad, a stern one never joins)
- **Dominoes.** A fuss goes to the nearest person who hasn't reacted yet: a sleeper wakes, a stern one shushes, a nosy one asks everybody. It ends when somebody takes the ball, joins in, forgives you, stares or calls the guard. The first tags in `NEXT` that fit decide
- **Losing the ball.** Ten ways, plus goals that cost it by themselves. Each says how to get it back and where it is: on board, in lost property, or gone. About a quarter of goals only cost dignity

## Three vehicles
1.5 times life size across and up, life size along. The same rule for all, so they keep their sizes against each other.

| | Valparaíso, the 802 | Bangkok, the skytrain | Perugia, the MiniMetrò |
|---|---|---|---|
| In the game | 3.6 x 11.6 m, 3.1 high | 4.3 x 21.7 m, 3.2 high | 3.1 x 5.0 m, 3.2 high |
| Real people | 45 seats | about 300 in a car | up to 50, few seats |
| People here at the start | 7 | 9 | 4 |
| In the way | rows of seats with backs, an aisle | long benches, glass by the doors, poles | seats at the ends, a pole, a bicycle |
| What you are afraid of | it leaves: windows, steps, a hole in the floor | it rolls away, past everybody, and the guard is awake | hands: whatever you do, you do to everybody. And the stations on stilts |
| Lost for good, share of goals | about 1 in 9 | about 1 in 28 | about 1 in 30 |

Simulated throws that come back to the hand, from three places in the aisle: 45%, 41% and 53% with furniture and people. Without furniture 32%, 29% and 41%, so **furniture helps**. Making the cars 1.5 times longer changes little in the bus and costs 5 to 7 points in the other two. This replaces an earlier test in empty boxes that blamed length. It says nothing about feel, the camera or walking.

Sizes are outside sizes of the real ones, made a little smaller for the walls. The bus is measured from a sister bus in the USA; how wide and high the Perugia cabin is, is a guess. Nobody rides along to guard the real Perugia cabins, hence The Voice in the ceiling: it has no hands and has to ask passengers to take your ball.

## Balls at the airport
**Built** (`airport.js` the screen, `baggage.js` the rules, `game/css/airport.css`). It covers the loading screen on a trip to another town, straight or after a ride, and `board()` waits for the button. Pressing early is allowed: it then leaves as soon as the town is ready. Not for Rome, places you pass through, online rooms, tapes, or the same town. Check: `node assets-src/transit/airport.test.mjs`
- `wait.away`: moved, missing for this visit only. `wait.office`: in a station's lost property, so never at the airport and never in the street
- State `claimed`: somebody else has it. `claim` and `unclaim` in `baggage.js` do it and undo it
- The match is offered only if the game has `strangerMatch(stake, to, { claimed, who })`, called once you have landed
`game/js/transit/baggage.js` decides on the way to a town what became of the balls you left there: 70% still in place, 20% missing this time ("Somebody moved it. Maybe next time"), 10% claimed by somebody else, for good. The 10% is a guess to try out. At most one claim a trip. Of balls lost for good you meet at most two a trip, and often none.

**The match, first version** (`transit/hall.js`, `stranger.js`, `strangers.js`). Try it with `game.tryStranger()` in the console: a rehearsal, your balls come back. Three letters, B-A-G, five minutes from the first called throw, then last call: fewer letters wins, and if it is even each keeps the ball in their hand. Before that first throw you may walk away with your stake; after it leaving is losing. Waiting a minute with the ball in your hand costs your turn. Nothing in the save moves until it is over, so a reload goes on where you were. The hall is easy: nearly every toy can be hit from everywhere.

**Written before that.** Open: how long it lasts, and what your ball does in their hand. It makes the baggage hall a place you can play in, so it comes after the terminal that is only a loading screen. `docs/playtest/PROPOSALS.md` already says that playing for keeps needs a talk of its own: June wants it, Wren would hate it. So walking away must be possible too.

**To settle with McKane:** the 70% rule (`THERE` in `story.js`) was in his version until `ee04245`, 24 December, which took it out: "Balls never vanish by themselves". So today a left ball is there every time. Bringing it back undoes that decision. Playing it in the game also needs `lostAt` and a goodbye for a claimed ball.

## Real maps
Draw our own from facts (order, names, colours of lines, where you change). Don't copy an operator's map or logo: that artwork is theirs. OpenStreetMap needs its credit.

An idea for which stations to build, not decided: the ones where something **changes**.

| | Lines | Changes at | Then a loading screen or the terminal |
|---|---|---|---|
| Bangkok | Sukhumvit Line | Siam: the other green line. Phaya Thai: the Airport Rail Link | Airport Rail Link to Suvarnabhumi |
| Perugia | MiniMetrò, seven stations | Pian di Massiano: the big car park. Fontivegge: the railway station. Pincetto: escalators up to the old town | train from Fontivegge |
| Valparaíso | 802, Aduana to Avenida Argentina and Barón | Aduana: the end of the line. Plaza Sotomayor: the port. Avenida Argentina: near the coach terminal | coach to Santiago and its airport |

- What happens on board should fit the map: only Perugia's low end is on a viaduct, so only there can a ball fall off a platform (`at` in `cities.js`)
- The terminal has to load too. Today `enter()` in `main.js` clears a place before it fetches the next, so a terminal you can walk around in while a town loads is real work. First version: the loading screen drawn as a gate, with your ball to turn round

## What the code allows (read and measured in Node, never tried in a browser)
| Part | State |
|---|---|
| The car brakes and balls drift | Small change: gravity on a ball is one line in `physics.js`. At 1.3 m/s2 on concrete, a ball dropped from 1 m is 0.36, 1.19 and 2.25 m off at the top of its first three bounces. `aimAt` and `rhythm.js` don't know about it yet |
| People from generated data | Small change. Real sleep, and things in their hands that can be called, are new |
| Getting on and off | Walking on and off is real work. Swapping people while the doors are shut avoids it; adding and removing people still has to be written |
| A guard outside Rome | Real work: sight, hearing and naps have to come out of `chapel.js` |
| Next town loads during the ride | Real work: `enter()` in `main.js` clears the old place first. First version: the normal loading screen after the ride |
| Lost property | Small change: a ball that waits in a town (`left`) |
| Size | See "Three vehicles" |

- Don't call it `ride` in the game: `cf.ride` already means ways to lose a ball
- Keep it in new files with one-line hooks: `overhaul` changes most of the shared ones, and has no nonchalant bounce

## First playable slice
One grey car, braking, three seated passengers (one asleep), one guard, three goals, one stop with a door that opens.
