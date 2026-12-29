# Plan: the challenge games

Written 28 December 2026. **Built the same day: steps 1 to 5** (the score, risk, "Exactly", Jam, Best Shot, The Box, the catch gauntlet). Not built: steps 6 to 8 (Dares, Top Shot, RISKY points and rooms still use the old numbers). It answers the owner's notes after they cleared the first jam with 2326 points against a target of 420. The numbers come from `assets-src/score-lab.mjs`: `node assets-src/score-lab.mjs wedding`.

## 1. What this game is like to play

| | What it is here | How we know |
|---|---|---|
| Easy | Hitting big things nearby, however many. The ball ricochets between two objects at arm's length by itself | The steadiest laptop to DJ table throw survives nearly every wobble of the hand |
| Hard | Small or distant targets, and lines where a small error grows with every bounce | Cups to long table fails for most wobbles, although its style is lower than the laptop's |
| Tense | The second or two in which the ball is away from you and you must get to it, near something that keeps balls | This is where a named ball can really be lost |
| Funny | Lines nobody planned: the gnome's hat, then the lamp | They come out of the physics, so they need to be noticed and named, not designed |

Walking is easy here. Getting to a place takes no skill, so arriving should earn nothing. The skill is in choosing a line, throwing it and getting your hands on the ball again.

**A good minute.** You look around and choose something you have not used yet. You call it, which is a promise. You wind up, and the word above the ring tells you what happens if you miss. The ball goes. It clips something extra, which costs you a little. You run and catch it. The target gets its chalk mark, so you look for another, and near the end the easy ones are used up. After the buzzer there is one last throw for double, and you decide whether to try it beside the water with the ball you like best.

**Principles**
1. **Pay for what is difficult, and measure that by trying the throw.** A list of objects cannot know it.
2. **Every throw contains a choice the player makes before letting go:** which target, how exactly to call it, and how close to danger. Luck is welcome and pays less.
3. **The ball is what is at stake, not the player's dignity.** A miss costs a chance or some points. Only the ball can really be lost, and the player always knows how likely that is and to what.

## 2. One score for every game

**Points = ((Hard + Look) × Call + Skill + Risk) × Fresh**

| Part | Rule | Why |
|---|---|---|
| Hard, 0 to 100 | The game repeats your real throw 24 times with fixed small errors. Hard is the percentage that fails | It asks the physics, so no town needs hand-set numbers |
| Look, 0 to 15 | Today's style number, `risk()` in `shots.js`, at most 15 | Pretty lines still earn something. The hand-set object values live on here |
| Call | See below | A promise should pay |
| Skill | Perfect catch +10, pure release +10, parkour or a ball trick during the throw +10 | Each is a skill of its own. Flat, so they cannot multiply each other |
| Risk | Safe 0, A bit risky 5, Risky 15, Very risky 30, Risky business 50. Only where the ball can really be lost | In Freeplay and rooms balls come home, so nothing was risked |
| Fresh | See section 3 | Repeats |

**The reference hand.** There are three error sizes: half, normal and double. Normal means up to 4% of speed and up to 2 degrees sideways and up or down. Each size uses the same eight combinations from a fixed table made with `hash()` in `dmath.js`. A repeat succeeds if the line is made and the ball passes where the thrower, who starts running after 0.4 seconds at 3.8 m/s, can reach it. The errors are the same for everybody.

A called throw behind the back, with a full spin or with a jump adds 10 to Hard each, up to 100 in all, because the simulation does not cover the body. "In the air" needs no bonus: the repeats obey it. For a throw into a cup, a repeat succeeds when the ball lands in it.

**Where it is computed.** One new file, `game/js/score.js`, used by all games. One repeat costs 0.1 to 0.4 ms on this Mac. It runs one repeat per tick while the ball flies, so 24 ticks are enough, and it shows the points when both the catch and the sum are done. In a room it runs in `net/rules.js` on confirmed ticks, from the ball as it left the hand. It sees the place and its scheduled traffic, but no people or dogs, so every computer gets the same number.

**Calling.** There are two settings, on one button while you call. "Normal" is the default.

| | Pays | Extra bounces |
|---|---|---|
| Not called | × 0.5, for the line the ball happened to make | Do not matter |
| Normal | × 1.5 | Each takes off 0.25, never below × 0.75. If you miss the line but catch the ball, it pays as not called |
| Exactly | × 2, and Hard is measured by the strict rule too | One extra bounce and it pays nothing |

If the uncalled value is higher than the called one, Normal pays the higher. Calling Normal can therefore never cost a child points.

**What counts as an extra bounce:** any contact faster than 0.5 m/s that you did not call, with two contacts within 0.05 seconds counted once, as `Judge` does today. In Normal, one bounce on the ground on the way home is free. People and dogs never count. Two bounces on the ground in a row kill every line unless they were called, and they never add more than one. Offline, `game.js` creates its `Judge` without the strict flag, so jams do not follow this rule today.

**Luck** is announced by name ("Lucky! Gnome hat, lamp") with its own sticker.

**Removed from the points:** the multipliers for exact parts, for streaks and for touring the town. Pure releases, parkour and tricks stay as the flat Skill points. Together the old multipliers could make a throw worth more than twelve times as much. Exact parts pay through Hard, and used-up targets do what the tour bonus was for. The bond keeps using today's style and called values, so no relationship changes.

**What the player sees:** `Hard 72 · Called ×1.5 · New target`, then the total. If something was lost: `1 extra bounce`. Words for Hard: Easy below 20, Tricky below 45, Hard below 70, then Very hard.

### Does it work?

"Works" is the share of throws that succeed with a normal wobble. Before and after are points for one called throw without a streak. Named lines use the steadiest throw the solver found, as somebody collecting easy points would.

| Place | Line | Before | After | Kind |
|---|---|---|---|---|
| Patio | laptop > DJ table | 141 | 14 | arm's length |
| Patio | mixer > speaker | 126 | 12 | arm's length |
| Patio | house wall | 39 | 5 | easy |
| Patio | house > pergola > house | 123 | 44 | medium |
| Patio | cups > long table | 126 | 132 | hard |
| Perugia | awning edge > wall > ground | 153 | 15 | easy |
| Perugia | balcony > awning > corner > awning | 225 | 80 | medium |
| Perugia | lookout, works 21% | 54 | 143 | hard |
| Malibu | tower > ramp > tower > ramp | 210 | 33 | easy |
| Malibu | pole > far end of the beach, works 4% | 81 | 152 | hard |
| Snow yard | house wall | 39 | 5 | easy |
| Snow yard | cane > ground | 96 | 141 | hard |

| Agreement with the failure rate (1 is perfect) | Patio | Perugia | Malibu | Snow yard | Valparaíso |
|---|---|---|---|---|---|
| Style, today | 0.65 | 0.37 | 0.25 | 0.54 | 0.43 |
| New, tested with other errors of the same kind | 0.95 | 0.91 | 0.96 | 0.94 | 0.95 |
| New, tested with the different wobble in `sturdiness()` | 0.91 | 0.80 | 0.84 | 0.86 | 0.84 |

The last row is the honest one, because the first test resembles the formula. **A weakness:** two throws at the same line differ by 4 to 8 points of Hard, and one in ten by about 20. A throw that only just works can pay a little more than a clean one.

## 3. Repeats

- **The key is the target, not the shot.** Each target pays 100%, then 50%, then 25%, then nothing. A line with several targets pays their average.
- **Order, the place you stand and ground bounces do not matter.** Otherwise one step sideways or one more bounce makes an old shot new again
- An exact part that you called, such as the edge of the awning, is a target of its own. If you did not call it, it counts as the whole object. The floor is never a target
- Only a throw that scores uses up its targets, so a miss may be tried again at full value
- **Nothing freshens during a run,** because a timer would reward waiting. A new run starts clean
- **What you see:** a used target gets one, two or three chalk strokes, and while you call it the label says `50%`, `25%` or `Used up`

## 4. Risk

**New rule:** risk is the chance that this ball is gone for good if you miss the first catch and run after it. The game imagines the throw 32 times with the fixed errors, normal and double. You miss the first chance and chase the ball at 5.5 m/s after a short delay. It counts only the balls that reach water, a gutter, wheels or another place that keeps them before you reach them.

Speed, height, a long walk and "how exposed you stand" no longer count by themselves. Where the ball goes already shows them.

| Chance of losing it | Below 5% | Below 15% | Below 35% | Below 60% | More |
|---|---|---|---|---|---|
| Word | Safe | A bit risky | Risky | Very risky | Risky business |
| `danger`, 0 to 10, as other files expect it | 0 to 1.4 | 1.5 to 2.9 | 3 to 4.9 | 5 to 6.9 | 7 to 10 |

**The word names the cause:** "Risky: the water". "Safe" shows nothing during a game.

Measured on 48 to 60 throws from each spot, as Safe / A bit risky / Risky / Very risky / Risky business:

| Place | Today | New |
|---|---|---|
| Snow yard (no throw ever lost the ball) | 3 / 13 / 32 / 0 / 0 | 48 / 0 / 0 / 0 / 0 |
| Patio | 11 / 30 / 18 / 1 / 0 | 55 / 4 / 1 / 0 / 0 |
| Perugia | 8 / 36 / 15 / 1 / 0 | 56 / 4 / 0 / 0 / 0 |
| Malibu pier | 0 / 9 / 27 / 24 / 0 | 32 / 11 / 6 / 4 / 7 |
| Valparaíso square | 17 / 17 / 22 / 4 / 0 | 54 / 3 / 2 / 1 / 0 |

Most of the world becomes safe, and the word means something where it appears. Two consequences need care:
- "Dare something very risky together" becomes rarer, and it opens a ball's dream (`BRAVE` in `bond.js`). Every town needs at least one place where such a throw is possible. Check that by script
- The old Valparaíso measurement is wrong. It stood at Rosa's own spot, which is on the counter inside her snack stand, where the kitchen swallows the ball. Player spots must never be taken from `ch.at` unchecked

The chase ignores walls, so it is slightly too optimistic in narrow alleys.

## 5. The games

The person who hosts the jam now offers three games: Jam, Best Shot and The Box. Every game has four medals: bronze, silver, gold, and the host's own score with their name on it. Coins come once per medal: half of today's sum for bronze, the rest at silver, and half as much again at gold. Challenges that are already done stay done. Old best scores are kept but marked as old rules.

### Jam: use up the town in a minute
You have 60 seconds and as many throws as you can make, and all points add up. Targets wear out, so you have to move and look. Calling pauses the clock for up to four seconds, as now. After the buzzer you get **one last throw for double**: you have 12 seconds to let go, and you may first run anywhere you like.
- **Decision:** a quick easy target now, or a harder one that is still new. At the end: where, and how risky, is the last throw?
- **The ball:** if it is lost for good, you go on with the next one. Losing balls is a normal part of this game and ends none of the challenges (the owner, 28 December)
- **Phone:** one tap on the target calls it. **Room:** everybody plays at once, each with their own used targets

### Best Shot: one throw counts
You have five throws and no clock. Only the highest counts, and nothing you did before lowers a throw: no repeats and no penalty for misses. You can stop at any time and keep what you have.
- **Decision:** is the best so far good enough, or do you put the ball at risk again for more?
- **The ball:** losing one costs that throw. Risk points matter most here
- **Medals** are the same in every town: 40, 100, 160, 200. The simulated players did almost equally well everywhere
- **Room:** five throws each, all at once. This is the first half of Top Shot with nobody copying, so it shares that code

### The Box: everything from one place
A chalk box, 2.5 metres wide, is drawn on the ground. You have eight throws and no clock, all points add up, and your feet must be inside when the ball leaves your hand. You may run out to catch. Targets wear out as in the Jam.
- **Decision:** in which order you use up the targets, and when a call is safe enough for Exactly
- **The ball:** the place decides. Each town has one quiet box and, if it has water or a gutter, one next to it with its own medals
- **Phone:** the best of the three for small screens, because you hardly walk. **Room:** the same box for everybody, all at once, with two minutes for the eight throws

### Catch gauntlet: harder tasks, not faster balls
You hand your ball to the host, who throws it back off the walls, in as many rounds as now and with three strikes. Before each round you choose: just catch it for 20, or do it in a harder way for 40. The harder ways come in this order: before it hits the ground, with a jump, after a full spin. A perfect catch adds 10. In the last round the host asks once whether they may throw near the most dangerous thing around, for double. Saying no costs nothing.
- **Decision:** is this ball one to show off with?
- **The ball:** it is your own, in somebody else's hand. A miss costs a strike and the ball goes back to them. The last throw is the one that can lose it
- **Medals:** bronze for finishing, silver for an average of 30 per round, gold for 40, the host's for all tasks without a strike. These are first guesses. I did not simulate them
- **The throws** are chosen by the time you have to spare: about 1.0 second in the first round, down to 0.25 in the last

### Games that stay and use the same numbers
- **Dares:** the run looks for throws by Hard, starting at 15 and rising by 8 per dare, instead of by style. A dare pays its points, called Normal. The streak bonus goes. Three lives stay
- **Top Shot:** the set shot is the one with the most points, without Risk and Skill. Whoever copies it gets the same number. The extra half for being first and the setter's quarters stay. Uncalled drops from 0.75 to 0.5
- **RISKY and the bosses:** no points. Whoever sets a shot may say "exactly", and then it holds for everybody who copies it. The game shows Hard beforehand

**Cut:** the score version of the dare contract, because it is a Jam with somebody else choosing. Best Shot gets no clock and The Box no double last throw, so that the three stay different.

## 6. Targets

**How.** A script lets three simulated players play 400 runs in each town, from four places around the host.

| | Wobble | Catches what they reach | Time between throws | How they choose |
|---|---|---|---|---|
| Beginner | double | 75% | 5.0 s | any target, never calls |
| Regular | normal | 90% | 3.6 s | the best of 5 ideas, calls Normal |
| Expert | half | 97% | 2.6 s | the best of 25 ideas, uses Exactly when it pays |

Bronze is what a beginner reaches in one run out of five. Silver is the regular's middle score. Gold lies halfway between a good run of the regular and a weak run of the expert. The host's own score is the expert's middle score.

**The players are believable:** under today's rules on the patio, the regular scores 1519 in the middle and 2124 or more in one run out of five. The owner's 2326 is a very good run of that player. A regular player beats today's target more than three times over.

The numbers the game uses are in `game/js/adventure/medals.js`, written from `score-lab.mjs` with Skill points included. Bronze is now the beginner's middle score. The tables below are the first estimate.

**Jam**:

| Town | Today's target | Bronze | Silver | Gold | The host |
|---|---|---|---|---|---|
| Patio | 420 | 160 | 550 | 930 | 1300 |
| Perugia | 520 | 100 | 380 | 740 | 1100 |
| Malibu | 580 | 100 | 600 | 1060 | 1550 |
| Valparaíso, from the square | 320 | 110 | 620 | 1100 | 1690 |
| Snow yard, driveway | 420 | 130 | 590 | 1040 | 1500 |

**The Box**, first suggestion:

| Town | Bronze | Silver | Gold | The host |
|---|---|---|---|---|
| Patio | 110 | 320 | 490 | 670 |
| Perugia | 70 | 210 | 400 | 590 |
| Malibu | 90 | 350 | 590 | 840 |

Bronze is meant to be easy, and silver is the first real goal. With the same skill the owner should land between silver and gold on the patio.

**Correcting them.** Each finished run saves its score, its number of throws and its medal in the player's own save, and nothing is sent anywhere. A small script reads the copies that people save. After about 20 runs in a town, move bronze to where 8 of 10 people have it after three tries, and gold to where 1 or 2 of 10 have it. If every town is off in the same direction, correct the simulated players instead.

## 7. Build order

Each step ends in something the family can play.

| Step | What | Files | Tests |
|---|---|---|---|
| 1 | The shared score, wear on targets, medals and the last throw, all in the Jam | new `score.js`, `shots.js`, `game.js`, `adventure/modes.js`, `adventure/roster.js` | new `score.test.mjs`: the table above in five places, and the same throw gives the same number twice. `shots`, `adventure` |
| 2 | Risk, with its cause | `danger.js`, `story.js`, `catching.js`, `hud.js` | `danger`: its checks that speed and height alone are risky have to go. New ones: the snow yard is Safe, and every town has a Very risky place. `bond` |
| 3 | "Exactly", offline | `match.js`, `ui.js`, `shots.js` | `score`, `call` |
| 4 | Best Shot, then The Box | `adventure/modes.js`, `roster.js`, `marks.js` for the chalk | `adventure`, and that every box is on open ground with at least eight targets |
| 5 | Catch gauntlet with tasks | `adventure/modes.js` | `adventure` |
| 6 | Dares, offline Top Shot and RISKY use the score | `dares.js`, `loop.js`, `match.js`, `adventure/modes.js` | `map`, `shots` |
| 7 | Rooms: Top Shot, dare runs, "Exactly", then Best Shot and The Box | `net/top.js`, `net/rules.js`, `net/clean.js`, `net/wire.js` | `top`, `net`, `dares-net`: 8 computers with a bad line, no difference |
| 8 | Set the medals from real runs | `roster.js` | |

**Step 1 first,** because it answers the main complaint, and everything else needs its number.

**PROTO** goes from 12 to 13 once, in step 7. Steps 1 to 6 must not change what rooms compute. `net/top.js` and `net/rules.js` use `Judge` and `risk()`, so new rules in `shots.js` have to be switched on by whoever asks for them, and `risk()` stays as it is.

**A trap in the code:** `meet()` in `shots.js` rebuilds the judge as a plain `Judge`. A subclass silently loses its rules, so strictness has to be a field of `Judge`.

## 8. What the owner decided

1. Losing a ball does not end a Jam, or any other challenge: it is meant to be a frequent fact of life in this game
2. "Exactly" pays nothing after one extra bounce
3. Most throws say nothing about risk. A ball's dream then takes a more deliberate dare
4. Bronze clears a challenge and counts towards the boss. Any of the three games for points will do

## 9. Where the ideas come from

Most of these were only seen in search summaries, not read in full.

- Repeats that pay less but are never forbidden, and say so on screen: [Tony Hawk](https://strategywiki.org/wiki/Tony_Hawk's_Pro_Skater_2/Gameplay), [figure skating](https://soyouwanttowatchfs.squarespace.com/guides/jump-layouts) (a repeated jump is marked and pays 70%)
- Only the best attempts count, so people try hard things: [Street League](https://www.redbull.com/us-en/skateboard-contest-scoring-guide). Best Shot
- Difficulty as the chance to succeed with an unsteady hand: programs that play [pool](https://cdn.aaai.org/AAAI/2006/AAAI06-156.pdf). No game was found that shows players such a number, so how fair it feels has to be tried
- Difficulty and execution as two numbers: diving and [gymnastics](https://en.wikipedia.org/wiki/Code_of_Points_(gymnastics))
- One place, several goals: the [three-point contest](https://en.wikipedia.org/wiki/Three-Point_Contest), Skate's Own the Spot. The Box
- Catching gets harder by task, not by speed: the playground game [Sevens](https://www.education.com/activity/article/Sevens/)
- Risk is felt when the loss is final and has a name: [risk perception](https://en.wikipedia.org/wiki/Risk_perception)
