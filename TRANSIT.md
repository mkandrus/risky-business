# Transit: the plan

From Joice's design talk, 24 December 2026. Nothing is in the game yet. Read before working on travel.

## Decided
- A bus and a subway are the same game: mischief on board, in the spirit of Untitled Goose Game. Annoying people is the temptation, not simply a failure
- A short to-do list of petty goals. Passengers, guard and goals are different every ride, and come from who is aboard, the city's silly customs, and how attentive the guard is that day and in that city
- Rules are the same in every city. People, sounds, layout, obstacles and the rhythm of stops are not
- Stereotypes only of the silly, affectionate kind
- Other legs of a trip, such as the way to the airport and flights, are a loading screen
- **Passengers react to each other,** not only to you. The story you tell afterwards matters more than ticking off the list
- Some passengers are truly asleep
- People get on and off by being swapped while the doors are shut
- The first version uses the normal loading screen after the ride
- Trains and buses are 1.5 to 2 times life size, all by about the same factor, so they keep their sizes against each other
- Every vehicle has a ceiling. The exception would be the top of an open double-decker in London, if London is ever added
- No mending balls, no practice mode on board, and balls don't tell you where to go next

## Ideas, not decided
- Caught by the guard: the ball goes to the station's lost property office, and you can fetch it
- The nonchalant bounce as the main move on board
- Some stations as real places, with ball machines of their own
- Dreams about a thing in another city ("to bounce off a tuk-tuk", told in Valparaíso). Today `options` in `secrets.js` takes things only from the town you are in

## The generator (a sketch in words)
`assets-src/transit/`: `rules.mjs` (20 kinds of goal, the same everywhere), `cities.mjs` (people, things, customs, guards), `ride.mjs` (makes one ride).
```bash
node assets-src/transit/ride.mjs perugia 4
```
```bash
node assets-src/transit/check.mjs
```
The check makes 2000 rides a city and looks for goals nobody aboard can fulfil, and for repeats. It says nothing about physics, difficulty or fun. Facts to look up are under `unsure` in `cities.mjs`.

## What the code allows (read and measured in Node, never tried in a browser)
| Part | State |
|---|---|
| The car brakes and balls drift | Small change: gravity on a ball is one line in `physics.js`. At 1.3 m/s2 on concrete, a ball dropped from 1 m is 0.36, 1.19 and 2.25 m off at the top of its first three bounces. `aimAt` and `rhythm.js` don't know about it yet |
| People from generated data | Small change. Real sleep, and things in their hands that can be called, are new |
| Getting on and off | Walking on and off is real work. Swapping people while the doors are shut avoids it; adding and removing people still has to be written |
| A guard outside Rome | Real work: sight, hearing and naps have to come out of `chapel.js` |
| Next town loads during the ride | Real work: `enter()` in `main.js` clears the old place first. First version: the normal loading screen after the ride |
| Lost property | Small change: a ball that waits in a town (`left`) |
| Size | Simulated in empty boxes, standing in the middle, random throws. **Length matters most:** at 1.5 times life size (4.2 m wide, 3.3 m high), 11% of throws come back when the car is 24 m long and 48% when it is 11 m. A ceiling costs some too. Facing across, the camera has 1.04 m of its 2.75 m at life size, 1.74 at 1.5 times, 2.44 at 2 times. So: wide, tall and short. Seats, poles and people will change this |

- Don't call it `ride` in the game: `cf.ride` already means ways to lose a ball
- Keep it in new files with one-line hooks: `overhaul` changes most of the shared ones, and has no nonchalant bounce

## First playable slice
One grey car, braking, three seated passengers (one asleep), one guard, three goals, one stop with a door that opens.
