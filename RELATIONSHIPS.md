# You and your ball: the plan

From McKane and Joice's talk, 24 December 2026. Read before touching attachment, risk, dreams or the scrotum.

## Decided
- **Two things build a relationship**: risk (what you dared together) and familiarity (daily bouncing, countries shared). A ball can have a lot of one and little of the other. Each ball may weigh them differently
- **Risk is not style.** Risk is how likely you are to lose the ball: water, slopes, height, hard throws, where you stand, a ball that ends up far away. Style is how you pulled it off
- The bag is called **the scrotum**. That is what the family called the pouches on the trip. (The sling bag people wear is still a bag)
- A ball that hardly knows you doesn't travel. It waits, grey in the scrotum, in the town where you left it. You can abandon it for good
- Lost and abandoned balls you knew stay in the passport, under Lost balls, with a photo of you two
- A dream that costs you the ball (the sea, a ride, the chapel) makes it a **relic**
- One favorite at a time

## Steps
1. **Done: memory and passport.** `story.js` keeps it, `passport.js` shows it
2. **Done: two sides, and later dreams.** See below
3. Mash the button at the machine to show how much you like a new ball. Your character celebrates to match
4. A nonchalant bounce while walking, on its own button: tap, tap, tap. Cobbles still throw it off
5. **Done early: get acquainted or leave it behind.** It needs step 4 to feel fair, as bouncing around is meant to be the easy way in
6. Ascension: a ball whose dream came true, and who is close to you, can go to the Sistine Chapel. Relics can be visited and played with there, and return to their spot if lost
7. Ascending gives a token for the machine: out comes the ball's junior. Similar, not a copy, and it doesn't know you yet

## How risk works
`danger.js` gives 0 to 10. It imagines throws with nobody there to catch them, using the game's own physics and each town's own rules for losing a ball, so a new town needs nothing extra.

| Part | Up to |
|---|---|
| This throw, 24 times, each a little off: how often is it lost? | 4 |
| This spot: balls leaving it in every direction, because these balls bounce back | 1.75 |
| This aim at every strength: how many go wrong? | 1.5 |
| Speed | 1.5 |
| How far it would fall below your feet | 1.25 |

Ending up more than 20 m away counts as about a third of a loss. One imagined throw takes about 0.4 ms, and at most one or two are done per frame. `node assets-src/danger.test.mjs spots` shows the numbers for every standing place in every town.

## The two sides
All in `bond.js`. `bond` is still the total, so old saves and any `d.bond += n` keep working: only the risk half is stored (`story.risk`) and the rest is familiarity. Old balls start half and half.

| | Grows with | Gives you |
|---|---|---|
| Risk | dangerous catches, brave misses, close calls, a first very risky catch | lost balls come back more often |
| Familiarity | style, bounces, minutes in your hand, another day, another country | you see further into its bounces |

- The name of a relationship depends on which side is ahead: Daily driver, Travel buddies or Partners in crime, up to Part of you, Family or Ride or die
- Every ball has a nature (`natureOf`, from its seed): easygoing, loves danger, or likes company. It gains a third more from one side and a third less from the other
- A repeated trick is worth less, within the last 12 throws
- Dreams: a first hint at the first level, a second at Travel buddies, and the secret once you are that close, have bounced in two countries (Perugia and Rome are both Italy) and have done something very risky. The passport says what is missing
- Pace (`node assets-src/bond.test.mjs`): 5 throws to the first level for an ordinary player, 15 to the second, 45 to the third. Needs people's opinion

## For whoever merges
New logic is in four new files: `danger.js`, `bond.js`, `story.js`, `passport.js`. Elsewhere there are only hooks: `game.js` (4 lines), `catching.js`, `luck.js`, `hud.js` (the ball list moved to `passport.js`), `tapes.js`, `ui.js`, `main.js`. In the code `risk()` and `riskWord()` in `shots.js` still mean **style**; rename them once all branches are in.
