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
2. **Half done: the relationship itself.** Risk and style are apart (`danger.js`). Still one number (`bond`). Next: split it into risk and familiarity, and bring dreams out later: hints first, the secret after a second country and one truly risky moment. Today a dream still comes out at the first level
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

What a throw is worth (`worth` in `story.js`): 0.6 x style + 0.9 x risk, less for a trick repeated in the last 12 throws. A miss still counts if the risk was 3 or more.

## For whoever merges
New logic is in the three new files. Elsewhere there are only hooks: `game.js` (4 lines), `catching.js`, `luck.js`, `hud.js` (the ball list moved to `passport.js`), `tapes.js`, `ui.js`, `main.js`. In the code `risk()` and `riskWord()` in `shots.js` still mean **style**; rename them once all branches are in.
