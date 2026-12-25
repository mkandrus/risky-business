# Transit: the plan

From Joice's design talk, 24 December 2026. **In the game now:** a ride out of each town, in painted vehicles and stations; lost property; a baggage hall you walk through between towns; and a match by the carousel for a ball you left. Joice has tried it once. Read before working on travel.

## Decided
- A bus and a subway are the same game: mischief on board, in the spirit of Untitled Goose Game. Annoying people is the temptation, not simply a failure
- **Keep it simple** (Joice's first try, 24 December: the list was too complex, she couldn't tell who was who or how to get a reaction). One rule for everybody: bounce near somebody and they look, then speak up, then crack, each in their own way (`people.js`). A to-do is a person and one thing to do to them, in about five words. Names, moods and speech are over people's heads, gold for whoever is on the list, with an arrow at the edge of the screen when they are out of sight
- **The guard sees what is in front of their eyes, and nothing else** (`guard.js`): 60 degrees to each side, 6 to 7.5 metres, not through things, not in the dark. The card and the label only report that. They turn round now and then, or at a noise, and you have half a second to catch the ball. Never put a timer behind it that the body doesn't show
- A short to-do list of petty goals. Passengers, guard and goals are different every ride, and come from who is aboard, the city's silly customs, and how attentive the guard is that day and in that city
- Rules are the same in every city. People, sounds, layout, obstacles and the rhythm of stops are not
- Stereotypes only of the silly, affectionate kind
- Other legs of a trip, such as the way to the airport and flights, are a loading screen. The baggage hall in between is a place in the world, not a screen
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
- **One airport terminal, slightly unreal, the same one between all cities.** You walk through it, and it is where you look at your balls and their memories
- The airport's baggage carousel goes round with suitcases and, now and then, a ball that isn't yours
- **Balls that are lost for good show up at the airport,** in passing. Relics stay in Rome
- **Somebody else can claim a ball you left behind,** at the baggage claim. A left ball is still in its place 70% of the time you go back (settled with McKane). On about 40% of the trips somebody has one of yours
- **You can play that person for it:** HORSE, by the carousel, for keeps. You stake a ball from your bag, and you choose which, but they only accept one that knows you (`knows` in `story.js`): "That one? You two just met." With no such ball there is no match. Win and you have both, lose and both are gone. McKane likes playing for keeps
- **An unclaimed baggage office** by the carousel, with the balls you abandoned. You can only look: giving a ball up is for good
- **Dreams about a thing in another city** ("to bounce off a tuk-tuk, in Bangkok", told in Valparaíso), to see the ocean and come home, and to ride something with you. `ELSEWHERE` and `RIDE` in `secrets.js`: a short list by hand, because other towns aren't loaded. Between a quarter and a third of dreams
- No mending balls, no practice mode on board, and balls don't tell you where to go next

- Caught by the guard: the ball goes to the station's lost property, and you can fetch it at the counter
- The nonchalant bounce (Q) is the main move on board
- A station's lost property is balls taken from you on a ride. The unclaimed baggage office at the airport is balls you gave up
- Some stations are real places, with a ball machine of their own

## The ride, as built
Leave a town (the scrotum, "Set off") and you get the choice: take the line, or skip to the airport. Three lines, one a town: `game/js/transit/lines.js`.
| | From, to | Built stations |
|---|---|---|
| Valparaíso, 802 | Plaza Sotomayor, Avenida Argentina | both ends |
| Bangkok, skytrain | Phloen Chit, Phaya Thai | both ends and Siam |
| Perugia, MiniMetrò | Pincetto, Fontivegge | both ends |

- `onboard.js` runs it: doors, braking, the guard, the to-do list, tempers, dominoes, losses. `lines.js` builds the places, `folk.js` dresses the people, `game/css/ride.css` is the panel
- Nine kinds of goal are played (`PLAYED` in `onboard.js`), and each has been done in each city by a test. The longer ones further down `rules.js` are ideas for later
- The guard looks up now and then, with a warning. Too many strikes and the ball is in lost property. A ball down the gap or out of the window is gone for good
- H says how each goal is done, G skips to the airport, E at the way out leaves the station
- The end of the line sends `wishEvent(ball, { type: 'rode', place: town })`, which is what dreams about riding wait for

**Grey on purpose:** the vehicles and stations are boxes with a sign, a map, a bench, a counter and a machine. No recorded sounds of their own, no real textures.

## The generator (a sketch in words)
`game/js/transit/`: `rules.js` (the kinds of goal, the same everywhere), `people.js` (how people react, and what floats over their heads), `cities.js` (people, things, customs, guards), `ride.js` (makes one ride). `lines.js` and `hall.js` say what a ball touches, `clay.js` and `hallclay.js` draw it with the map kit (`map/shape.js`), `art.js` has every sign and poster, `stage.js` puts it on the screen. Change a shape in the first two and the drawing has to follow by hand: it may stand out no more than a finger from what is solid. The commands below print things.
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
**Built** (`hall.js` the room, `terminal.js` what you do in it, `baggage.js` the rules). `throughHall` in `terminal.js` sends every trip to another town through the hall, straight or after a ride. Not for Rome, online rooms, tapes, or the same town. You come in by the carousel and leave by gate 25; G goes straight to the gate. In between: the belt (now and then with a ball on it), the office of unclaimed baggage behind its glass, a desk where you declare your ball, the board, the loudspeaker. Your friends are not there. Check: `node assets-src/transit/airport.test.mjs`
- `save.flight`: where you are going and what you will find. Close the page in the hall and you are back in the hall
- `wait.away`: moved, missing for this visit only. `wait.office`: in a station's lost property, so never at the airport and never in the street
- State `claimed`: somebody else has it. That is only written down when it is over: until you let go, lose or board, the ball is still `left`
- Whoever stands at the carousel is who you play: `strangerFor(ball)` in `strangers.js`. Boarding while they still have it asks once more

**How often** (`terminal` in `baggage.js`): 70% of the balls are where you left them (`STAYS`). On 40% of the trips somebody has one of yours (`KEEPS`), from any town, as long as you have a ball lying somewhere. One exception: if the only one lies exactly where you are going, it is 30%, because it can't be in its place and in somebody's hand. The rest of the missing ones are back next time. Of balls lost for good you meet at most two a trip, and often none.

**The match, first version** (`transit/hall.js`, `stranger.js`, `strangers.js`). Try it with `game.tryStranger()` in the console: a rehearsal, your balls come back. Three letters, B-A-G, five minutes from the first called throw, then last call: fewer letters wins, and if it is even each keeps the ball in their hand. Before that first throw you may walk away with your stake; after it leaving is losing. Waiting a minute with the ball in your hand costs your turn. Nothing in the save moves until it is over, so a reload goes on where you were. The hall is easy: nearly every toy can be hit from everywhere.

`docs/playtest/PROPOSALS.md` already says that playing for keeps needs a talk of its own: June wants it, Wren would hate it. So walking away must be possible too.

**Settled with McKane, 24 December:** the 70% rule comes back when you leave a ball (his `ee04245` had taken it out), and playing for keeps stays.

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

## On the overhaul's engine (merged with `main`, 24 December 2026)
- **People** are the townsfolk's bodies and clothes: `wearOf` in `folk.js` makes a look like those in `cast/locals.js`, the same for the same name every time. `wear` in a resident may be such a look instead of a name
- **The five strangers** are whole people (`asPerson` in `strangers.js`) with numbers and a signature move. One takes the place of the first friend with `Kid.be`
- **`kid.leave()`** in `game.js`: a friend who isn't here at all. Used on board and in the hall
- **A held ball** is out of the simulation (`k.lay()`), or your own hands would close on it
- **The floor pulls** through `phys.push`, one hook in `Physics.step`
- Residents walk about again, but only on board (`job` in `locals.js`): that is never online
- H is the game's own key for help. While it shows everything, it also says how each goal is done
- **70% and `shy` (`modes.js`):** both are on (McKane, 25 December). A ball you left just before a trip can't be with a stranger yet on that same trip (`wait.fresh`), and one from the machine at a station travels with you, however new

## Next: Joice's ideas, nothing decided yet
- Make the stations more interesting
- Some kind of reward for finishing the to-dos on a ride. Now it is one or two coins each
- More to do with people and things in the airport

## Merged into `main`, 25 December
Changed on the way in:
- `travel(id, { direct: true })` goes straight there, without the hall. Joining friends online uses it: before, a guest in another town ended up at the airport. Balls you left are safe on such a trip, and a match by the carousel waits in the save
- Trains and the airport can't be picked as a place for an online room, and somebody who opens a room on board or in the hall gets their last town
- Local multiplayer from the main menu no longer sends you back to the hall when you had saved in the middle of a trip
- Borrowed family balls (`house`) come home instead of going to lost property, and can't be put up against a stranger
- The scrotum holds 12 (`T.odds.bag`) at the counter and after a match too, not 8
- After losing to a stranger the next ball from the scrotum comes to hand

Seen in the real game: light and shadow on the bus, in the skytrain, in the MiniMetrò and in the hall; the whole MiniMetrò ride, the hall, a lost match, the gate, the snow house by way of the hall, and joining online from a moving train.
Not tried: a controller, touch, winning a match by hand, the whole bus and skytrain rides to the end, and walking out by the exit instead of skipping. The tips on the to-do card say (Q) in plain words, so they don't follow a changed key.

## Still open
- Joice has tried the rides in the real game, 24 December. Difficulty, length and fun are still guesses, and nobody has reported on the hall or a match with a stranger
- All looking so far was with a stand-in for three.js, so without real light, brush strokes or shadows
- Every trip now loads twice: the hall, which is quick, and then the town. The town could load while you look round
- The aiming ring doesn't know that the car brakes
- Rides with other people online: not made, not tried
- The painted vehicles, stations and hall have only been seen through a stand-in for three.js with flat light. Look at them in the real game first: light, shadows, how dark the ceilings are
- Don't call it `ride` in the game: `cf.ride` already means ways to lose a ball
