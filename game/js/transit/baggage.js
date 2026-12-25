// The airport between all cities: which of your balls you see there on a trip, and what became of the ones you left. Plain data, no drawing.
// node assets-src/transit/baggage.mjs prints how often things happen.
export const STAYS = 0.7, /* how often a ball is still where you left it, each time you go back there */
  CLAIMED = 0.33, /* of those that aren't: how often you see somebody else pick it up from the carousel. The others are only missing this time: somebody moved them */
  PASSING = 2; /* most balls that were lost for good you come across on one trip */

/** balls: { id, name, state, wait: { at, grate } }, as in the save. to: where you are flying. lost(b): is it lost for good? rnd: seeded, please.
 *  Decided here, on the way, so that you may see it leave with somebody before you find its place empty. Under a grate nobody can take it */
export function terminal(balls, to, lost, rnd) {
  const seen = { stays: [], moved: [], claimed: [], passing: [] };
  for (const b of balls)
    if (b.state === 'left' && b.wait?.at === to) {
      const k = b.wait.grate || rnd() < STAYS ? 'stays' : rnd() < CLAIMED && !seen.claimed.length ? 'claimed' : 'moved'; /* one at a time: it is a moment, not a parade */
      seen[k].push(b);
    }
  const l = balls.filter(lost);
  while (l.length && seen.passing.length < PASSING && rnd() < 0.5) seen.passing.push(l.splice(Math.floor(rnd() * l.length), 1)[0]);
  return seen;
}
