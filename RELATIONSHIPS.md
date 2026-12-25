# You and your ball: the plan

From McKane and Joice's talk, 24 December 2026. Read before touching attachment, risk, dreams or the scrotum.

## Decided
- **Two things build a relationship**: risk (what you dared together) and familiarity (daily bouncing, countries shared). A ball can have a lot of one and little of the other. Each ball may weigh them differently
- **Risk is not style.** Risk is how likely you are to lose the ball: water, slopes, height, hard throws, where you stand, a ball that ends up far away. Style is how you pulled it off
- The bag is called **the scrotum**. That is what the family called the pouches on the trip. (The sling bag people wear is still a bag)
- *(Off for now: `shy` in `modes.js`.)* A ball that hardly knows you doesn't travel. It waits, grey in the scrotum, in the town where you left it. You can abandon it for good
- Lost and abandoned balls you knew stay in the passport, under Lost balls, with a photo of you two
- A dream that costs you the ball (the sea, a ride, the chapel) makes it a **relic**
- One favorite at a time
- A missed ball is **not thrown back**. You go and look for it
- Quiet players can earn a ball's secret too
- Places remember

## Steps
1. **Done: memory and passport.** `story.js` keeps it, `passport.js` shows it
2. **Done: two sides, and later dreams.** See below
3. **Done: mash at the machine.** `machine.js`. All your heart is 16 taps, worth 4 familiarity. The ball remembers: at Best friends it brings up a big love or a shrug
4. **Done: the nonchalant bounce.** Q, or L on a controller. `bouncing.js` and `rhythm.js`
5. **Done: get acquainted or leave it behind**
6. **Done: ascension and relics.** `relics.js`. A deed dream come true and Best friends: "Let it ascend" in its passport. Relics sit on a shelf in the courtyard in Rome. E picks one up; a lost relic goes home by itself. Dreams that cost you the ball make relics without asking
7. **Done: juniors.** `junior.js`. Every relic leaves a golden token (`save.tokens`). The child has the same kind, drifted colors, an even chance of the parent's bounce, one inherited mark, and starts as a stranger

## The nonchalant bounce
The ball really bounces. The hand knows where you are heading and aims for smooth ground, so what the real ground does is up to the ground: about 6 cm off on paving, 30 cm on cobbles, where roughly one bounce in five gets away. You ease and turn slowly while bouncing, so setting off is safe and turning on your heel isn't. Stop tapping and the hand takes the ball; that is ending it, not playing it for you. Not in matches, dare runs, online rooms or Rome. Numbers: top of `rhythm.js`. Check: `node assets-src/bounce.test.mjs`

## How risk works
`danger.js` gives 0 to 10. It imagines throws with nobody there to catch them, using the game's own physics and each town's own rules for losing a ball, so a new town needs nothing extra.

| Part | Up to |
|---|---|
| This throw, 40 times, each a little off: how often is it lost? | 4 |
| This spot: balls leaving it in every direction, because these balls bounce back | 1.75 |
| This aim at every strength: how many go wrong? | 1.5 |
| Speed | 1.5 |
| How far it would fall below your feet | 1.25 |

Ending up more than 20 m away counts as about a third of a loss. One imagined throw takes about 0.4 ms, and at most one or two are done per frame. `node assets-src/danger.test.mjs spots` shows the numbers for every standing place in every town.

## The two sides
All in `bond.js`. `bond` is still the total, so old saves and any `d.bond += n` keep working: only the risk half is stored (`story.risk`) and the rest is familiarity. Old balls start half and half.

| | Grows with | Gives you |
|---|---|---|
| Risk | dangerous catches, brave misses, close calls (the first rescue 12, then 4, 2, 1.5), a first very risky catch | lost balls come back more often |
| Familiarity | style, bounces, minutes in your hand, another day, another country | you see further into its bounces |

- The name of a relationship depends on which side is ahead: Daily driver, Travel buddies or Partners in crime, up to Part of you, Family or Ride or die
- Every ball has a nature (`natureOf`, from its seed): easygoing, loves danger, or likes company. It gains a third more from one side and a third less from the other
- A repeated trick is worth less, within the last 12 throws
- Dreams: a first hint at the first level, a second at Travel buddies, and the secret once you are that close, have bounced in two countries (Perugia and Rome are both Italy) and have either done something very risky or shared two quiet things. The passport says what is missing
- Pace (`node assets-src/bond.test.mjs`): 5 throws to the first level for an ordinary player, 15 to the second, 45 to the third. Needs people's opinion

## Looking for your ball
`search.js`. A ball you miss rolls until it stops, often 8 to 24 m away, and lies there. E asks around, and only a **witness** can answer: somebody it bounced past (4.5 m, in plain sight, not counting friends beside you as it leaves) or who stands near where it lies (6 m). They name a landmark, then point: their name and the ball light up for 5 seconds. Somebody standing by it can also hand it over. If nobody saw it, nobody knows, and nobody comes to help. J, "Stop looking" leaves it where it lies, waiting like any ball you left. Going away or taking another ball does the same. "Show me where my ball is" is a setting, off by default.
It still comes back by itself in matches, dare runs, online rooms, Rome and a new player's first lesson, where searching would stop the game.

A loose ball stays where people can get to. `reach.js` walks each town once in the mind (a little per frame) to know every place you can stand. A bounce that heads for nowhere bounces back this way, and a ball that stops out of reach slips out. No invisible walls, and throws in the air are never touched. Water, buses, chimneys and gutters still take balls.

**Bug net** (`net-tool.js`): hold E near a ball lying up to 2.7 m away, turn until the hoop is over it. For balls behind, under or on top of things. You always have it.

**Gutters and grates** (`holes.js` for where and when, `drains.js` for how they look and work). A gutter takes a slow ball, or one that drops in, for good: no miracle brings it back. Streets run towards them a little. Under a grate the ball waits where you can see it, and neither hand nor net fits. That takes the **drain hook**: one leans on a wall in every town, and once found it is yours everywhere (`save.tools.hook`). Hold E to lift the grate.

**Vehicles** (`tires.js` for the rule, `traffic.js` for the rest). Bouncing off them is plain physics and was already right: measured on the 802 at 8.6 m/s, a ball thrown at its side at 8 comes back at 6 with heavy spin and is dragged 4 along the street; its front launches a still ball at 15 and a thrown one at 21; a corner throws it sideways at 10 to 12. A tire that rolls onto a ball on the road crushes it, for good. Between the wheels it survives. A ball at rest wakes up when something drives close, so lying in the road is dangerous.

**A ball you left is usually still there.** 70% of the time you go back. Otherwise somebody moved it, for that visit, or took it home from the baggage carousel (`TRANSIT.md`). One under a grate is there every time. Left in the road, it waits where nothing drives. Only when the browser has no room left does the save give things up (`makeRoom` in `saves.js`): gone strangers, then photos of gone balls, then the ball that has waited longest, and Teo says so. Never one you carry or a relic.

Checks: `node assets-src/reach.test.mjs` (where missed balls end up, per town) and `node assets-src/holes.test.mjs` (are the holes in good places), `node assets-src/saves.test.mjs` (a full browser).

## Secrets
`secrets.js`. A dream is put together from parts: a **deed** (20 kinds: touch, pair, again, far, walk, home, found...), a **thing or place** from the ball's own history (`story.seen`, its shots, its marks, its parent), sometimes a **twist** (behind your back, without touching the ground), and a **reason** it tells you. One ball in three towns has a few hundred to choose from.
- What pulls: its name (`NAMES`: Nemo towards the sea, Pickle towards food, La Jefa towards bells), its kind (`KINDS`), its nature, and what your other balls don't already dream of
- A twist that might be impossible is tried out by the shot solver first (`dreamStep` in `story.js`)
- `notYetDone` keeps a dream ahead of your best when it is told
- To add one: a line in `options`, a case in `met`, and `node assets-src/secrets.test.mjs list` to read some

## Quiet things
`quiet` in `story.js`. Two open a secret, like one very risky moment does: a 60 m walk without it getting away, looking until you find it (25 s, without anybody pointing), going back for one you left, a third day together, taking it back to its machine, showing it where another was lost, meeting its parent. Bouncing on the move is worth more than on the spot.

## Goodbyes
`goodbyes.js`. Three lines: how it happened, the truest thing about you two (`story`, highest number wins), and a last word. "You knew the risk" is only said when you threw it at a risk of 3 or more.

## Places remember
`marks.js`, kept in `save.marks`, at most 40. Chalk on the ground where a ball was lost, told you its dream, had it come true, ascended or waited. Stand there with another ball and it says something; throw from there and your friends do. Balls that hardly knew you leave no mark.

## For whoever merges
New logic is in new files: `danger.js`, `bond.js`, `story.js`, `passport.js`, `rhythm.js`, `bouncing.js`, `relics.js`, `junior.js`, `search.js`, `secrets.js`, `goodbyes.js`, `marks.js`, `reach.js`, `net-tool.js`, `holes.js`, `drains.js`, `tires.js`, `traffic.js`. Elsewhere there are only hooks: `game.js`, `loop.js` (walking pace), `machine.js`, `chapel.js`, `catching.js`, `luck.js`, `hud.js` (the ball list moved to `passport.js`), `tapes.js`, `ui.js`, `main.js`. In the code `risk()` and `riskWord()` in `shots.js` still mean **style**; rename them once all branches are in.

## Playtests
`assets-src/diary.js` plays the real game in words. How: `docs/playtest/HOW.md`. Reports, the discussion and **the proposals the owner still has to decide on** (`PROPOSALS.md`) are next to it.
