// The airport between all cities: which of your balls you see there on a trip, and what became of the ones you left. Plain data, no drawing.
// node baggage.mjs tries it out and prints how often things happen.
import { pathToFileURL } from 'node:url';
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

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  let h = 7;
  const rnd = () => ((h = (h * 48271) % 2147483647) / 2147483647), N = 100000, n = { stays: 0, moved: 0, claimed: 0 }, left = [0, 0, 0, 0, 0];
  let some = 0;
  for (let i = 0; i < N; i++) {
    const b = { id: 'a', state: 'left', wait: { at: 'bangkok' } }, r = terminal([b], 'bangkok', () => false, rnd);
    for (const k in n) n[k] += r[k].length;
    for (let trip = 0; trip < 5 && !terminal([b], 'bangkok', () => false, rnd).claimed.length; trip++) left[trip]++;
    if (terminal(Array.from({ length: 4 }, (_, j) => ({ id: j, state: 'sea' })), 'perugia', (q) => q.state === 'sea', rnd).passing.length) some++;
  }
  const pc = (x) => ((100 * x) / N).toFixed(0) + '%';
  console.log(`One ball left in Bangkok, one trip back: still there ${pc(n.stays)}, missing this time ${pc(n.moved)}, claimed by somebody else ${pc(n.claimed)}`);
  console.log(`Not claimed by anybody after 1 to 5 trips back: ${left.map(pc).join(', ')}`);
  console.log(`With four balls lost for good, a trip on which you come across at least one: ${pc(some)}`);
}
