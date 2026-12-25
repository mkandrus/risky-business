// Nobody walks on by themselves: a pretend keyboard on a Mac, in a browser that swallows releases after a click, and in one that doesn't
import assert from 'node:assert/strict';
import { KeyGuard } from '../game/js/keyguard.js';
const MOD = /^Shift/;
/** script: [ms, 'down' | 'up' | 'click', key]. What the hand does. mute: a click silences every key that is down, until it is pressed again */
function play(script, { mute, store } = {}, G = null, t0 = 0) {
  const keys = new Set(),
    g = G || new KeyGuard((c) => keys.delete(c), store);
  g.letGo = (c) => keys.delete(c);
  const hand = new Set(),
    silent = new Set(),
    S = [...script],
    end = S.at(-1)[0] + 1500;
  let rep = null,
    ghost = {},
    worst = 0,
    lostHold = 0;
  for (let t = 0; t <= end; t++) {
    const now = t0 + t;
    while (S[0]?.[0] === t) {
      const [, what, k] = S.shift();
      if (what === 'down') {
        hand.add(k);
        silent.delete(k);
        if (g.key(k, false, now)) keys.add(k);
        if (!MOD.test(k)) rep = { k, next: t + 500 };
      } else if (what === 'up') {
        hand.delete(k);
        if (rep?.k === k) rep = null;
        if (!silent.has(k)) g.up(k, now), keys.delete(k);
      } else {
        if (mute) for (const q of hand) silent.add(q);
        g.click(now);
      }
      g.shift(hand.has('ShiftLeft'), now); // every event says so, and the mouse moves all the time
    }
    if (rep && t >= rep.next) {
      rep.next += 83;
      if (!silent.has(rep.k) && g.key(rep.k, true, now)) keys.add(rep.k);
    }
    if (t % 16 === 0) g.tick(now), g.shift(hand.has('ShiftLeft'), now);
    for (const k of keys) hand.has(k) ? delete ghost[k] : (worst = Math.max(worst, t - (ghost[k] ??= t)));
    for (const k of hand) if (!keys.has(k)) lostHold++;
  }
  return { g, keys, worst, lostHold };
}
const W = 'KeyW',
  D = 'KeyD',
  R = 'ShiftLeft';
const tap = (t, n = 90) => [[t, 'click'], [t + n, 'click']]; // prettier-ignore
const CASES = {
  'run, catch, let go': [[0, 'down', W], ...tap(900), [1100, 'up', W]],
  'sprint, catch, let go': [[0, 'down', W], [100, 'down', R], ...tap(900), [1100, 'up', W], [1120, 'up', R]],
  'sprint first, then W': [[0, 'down', R], [60, 'down', W], ...tap(300), [420, 'up', R], [450, 'up', W]],
  'run, jump, catch': [[0, 'down', W], [400, 'down', 'Space'], [520, 'up', 'Space'], ...tap(900), [1050, 'up', W]],
  'run, catch, jump at once': [[0, 'down', W], ...tap(900), [1000, 'down', 'Space'], [1080, 'up', 'Space'], [1090, 'up', W]],
  'run, wind up long, throw': [[0, 'down', W], [100, 'down', R], ...tap(700, 1200), [2000, 'up', W], [2010, 'up', R]],
  'two ways at once': [[0, 'down', W], [50, 'down', D], ...tap(800), [900, 'up', D], [910, 'up', W]],
  'two, one let go before': [[0, 'down', W], [50, 'down', D], [400, 'up', D], ...tap(800), [910, 'up', W]],
  'catch, throw, catch': [[0, 'down', W], [10, 'down', R], ...tap(500), ...tap(800, 400), ...tap(1500), [1700, 'up', W], [1710, 'up', R]],
}; // prettier-ignore
for (const [name, s] of Object.entries(CASES)) {
  const r = play(s, { mute: true });
  assert.equal(r.keys.size, 0, name + ': still walking');
  assert(r.worst <= 660, `${name}: walked on for ${r.worst} ms`);
  console.log(`${name.padEnd(26)} walked on for ${r.worst} ms at most`);
}
/* a browser that tells the truth: after four releases it is believed, and nobody is ever stopped while they hold a key */
let g = null,
  t = 0;
for (let i = 0; i < 5; i++) (g = play(CASES['run, jump, catch'], {}, g, t).g), (t += 5000);
assert(g.trusted);
for (const [name, s] of Object.entries(CASES)) {
  const r = play(s, {}, g, (t += 5000));
  assert.equal(r.lostHold, 0, name + ': stopped although held');
  assert.equal(r.worst, 0);
}
/* even before that: a key that goes on repeating is never let go, sprinting or not */
const long = [[0, 'down', W], [50, 'down', R], ...tap(1000), ...tap(1500), [3000, 'up', W], [3000, 'up', R]]; // prettier-ignore
assert.equal(play(long).lostHold, 0);
/* one swallowed release and it is never trusted again, also after a reload */
const kept = {},
  store = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v) };
play([...CASES['sprint, catch, let go'], [2000, 'down', W], [2100, 'up', W]], { mute: true, store });
g = new KeyGuard(() => {}, store);
g.heard = 99;
assert(g.mute && !g.trusted);
/* a late "still held" after the release is not believed */
g = new KeyGuard(() => {});
g.key(W, false, 0);
g.up(W, 100);
assert.equal(g.key(W, true, 120), false);
/* busy: the cursor taken back now is not somebody pressing Esc */
g = new KeyGuard(() => {});
assert(!g.busy(0));
g.key(W, false, 0);
assert(g.busy(5000));
g.up(W, 5000);
g.click(5100);
assert(g.busy(5400) && !g.busy(6000));
g.key('Escape', false, 9000);
g.key('MetaLeft', false, 9000);
assert(!g.busy(9000), 'Esc and Cmd+Tab still open the bag');
console.log('KEYGUARD OK');
