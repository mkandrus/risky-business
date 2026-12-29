// Does a phone end up with the sharpest picture that costs it nothing? Made-up phones: how many pictures a second each step gives
import { Sharp } from '../game/js/sharp.js';
let bad = 0;
const live = (fps, secs, screen = 3, s = new Sharp(screen)) => {
  let changes = 0;
  for (let t = 0; t < secs; ) {
    const dt = 1 / (fps(s.step, t) * (0.96 + 0.08 * Math.abs(Math.sin(t * 7.3))));
    if (s.tick(dt)) changes++;
    t += dt;
  }
  return { s, changes };
};
const is = (what, got, want, changes, most) => {
  const ok = got.join() === want.join() && changes <= most;
  if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'BAD'} ${what}: ${got.join(' / ')} after ${changes} changes`);
};
const px = ([a, b]) => a * a + 0.6 * b * b;
const run = (what, fps, want, most, screen) => {
  const { s, changes } = live(fps, 180, screen);
  is(what, s.step, want, changes, most);
};
run('fast phone', () => 60, [2, 3], 2);
run('slow whatever the sharpness: not blurred', () => 42, [1.5, 2], 2);
run('pixels are what costs', (s) => Math.min(60, 170 / px(s)), [1.2, 2], 1);
run('fast enough, but not at the very top', (s) => (s[1] > 2 ? 45 : 60), [2, 2], 3);
run('a screen with 2 to 1', () => 60, [2, 2], 1, 2);
run('an ordinary screen', () => 60, [1, 1], 0, 1);
run('gets hot after a minute, and pixels are why', (s, t) => (t < 60 ? 60 : Math.min(60, 330 / px(s))), [2, 2], 5);
run('gets hot after a minute, and pixels are not why', (s, t) => (t < 60 ? 60 : 40), [2, 3], 4);
console.log(bad ? 'FAILED' : 'ALL OK');
process.exit(bad ? 1 : 0);
