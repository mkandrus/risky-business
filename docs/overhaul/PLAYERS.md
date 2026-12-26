# Players

Real people, drawn in our style, replace you, Juno and Teo. You pick one on a select screen like Tony Hawk's Pro Skater. Each has their own stats and one signature move. All clothes are our street style, designed to suit the person. Children are the exception: they keep the clothes from their photo.

Photos: `previews/ref/people/`. Never commit them, never send them anywhere, never name a person in a commit message.

## One person = one data file

`game/js/cast/<id>.js`, plain data, no code. `game/js/cast/index.js` lists them. Nobody's name appears anywhere else in the code.

```js
export default {
  id: 'p01',
  name: '...',          // from the owner
  hand: 'right',        // throwing hand
  look: { face: {}, hair: {}, body: {}, wear: {} }, // body agent defines
  moves: 'springy',     // style of movement, motion agent defines
  stats: { arm: 6, aim: 6, hands: 6, speed: 6, jump: 6, spin: 6 }, // 1 to 10, always 36 together
  sig: 'swap',          // signature move, see below
  sigName: 'Swap',      // shown over their head, one or two words
  colour: '#..',        // their colour on screen
};
```

## Stats

| Stat | What it changes |
|---|---|
| Arm | top throw speed |
| Aim | width of the green zone, how steady the aim is |
| Hands | catch reach and timing |
| Speed | run and sprint |
| Jump | jump height, air control |
| Spin | how much the ball curves |

- 6 is today's tuning. 1 and 10 are felt at once but never decide a match: about 20% either way. Exact ranges live in `tuning.js` (`sim: true`)
- They multiply with the ball's stats in one place. The preview stays exactly the real throw
- Numbers in the sim state, so rollback and online keep working

## Signature moves

A meter fills with clean shots, catches at full stretch and parkour on the way to a ball. Once per throw. Every dare and shot can still be done without it.

With a full meter and the ball in hand, the signature button readies the signature throw. Press again to take it back. You aim and time it like any throw. The meter is spent when the ball leaves the hand.

### The signature throw

Everyone has their own, never shared:

- **Animation**: their own wind-up, release and follow-through, made for the person and the move, not a faster normal throw. The ball leaves the hand at the usual tick, so aim, preview and online play stay the same. The show is in the wind-up pose you hold and in the follow-through. Moving or catching cuts the follow-through short
- **Name**: the move's name over their head in big stylized letters, in their colour, own entrance per move. On release, about 1.2 seconds. It follows the head, stays on screen, never covers the ball or its path
- **Sound**: their own, about a second, known with eyes shut. A short part when readied, the main hit on release. Made in code like all our sound, no copied sounds
- Everyone nearby sees and hears it, online too, quieter with distance. Three at once must still be clear

### In flight

Some moves start by themselves (giant, ghost, roller, pinball). For the others you choose the moment with the same button while the ball flies (swap, freeze, steer, rewind, volley, zip, bubble, wall, portal, anchor, corner, echo).

| id | What it does |
|---|---|
| swap | you change places with the ball in the air |
| freeze | the ball stops dead for a second, then flies on where you aim |
| steer | you steer the ball for 1.5 seconds |
| giant | the ball swells to three times its size for two bounces |
| rewind | the ball flies its path backwards into your hand |
| volley | kick or head it straight on without catching: a second throw |
| ghost | it passes through the first thing it hits |
| roller | it sticks to what it hits and rolls along it, up walls too |
| pinball | the next three bounces go to the targets you marked |
| zip | the ball pulls you through the air to it |
| bubble | the ball floats up in a bubble; pop it and it drops straight down |
| wall | a springy wall appears in front of the ball, and the ball bounces off it |
| portal | a painted hole opens in front of the ball and another where you aim; the ball flies out of that one, straight away from the surface, just as fast |
| anchor | the ball is on a rope from the spot where it is: it swings round that spot; press again to let go |
| corner | the ball turns a sharp right angle, to the side of its path you point at, just as fast |
| echo | the ball bounces once more in mid-air, as off the surface it last hit; before any bounce, as off a floor |

**No move and no ball trick is ever impossible to match.** In HORSE whoever copies a set shot gets the setter's move, with a full meter, and the setter's ball trick, for that one turn.
Everything else stays their own: stats, ball, temper, friendship. Nothing is worked out beforehand; if the shot needs a bus or the funicular, they can wait for the next one.
Only when two or more people play a match on one computer does everybody have the same numbers: all stats 6, an ordinary ball. It ends with the match.

None may repeat a ball ability (boomerang, sticky, feather, comet, slam, hop, magnet, mirror). Moves are handed out when we know the people: the move should suit the person.

## Who does what

- **Ball**: stats and signature moves in `sim/` (`sim/signature.js`), the meter, tests
- **Body**: `look`, wardrobe, the people
- **Motion**: `moves`, the signature throw animation for each person
- **Throw effects**: the look of each move and of a full meter, the name over the head, the sounds, cut-in faces from `look`
- **UI**: the select screen, the meter, all names from data
- **Mover**: the button on keys, controller and touch; speed and jump
- **Net**: the picks and the meter over the network
