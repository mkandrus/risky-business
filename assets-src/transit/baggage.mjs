// How often a ball you left is still there, and how often somebody claims it. node assets-src/transit/baggage.mjs
import { terminal } from '../../game/js/transit/baggage.js';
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
