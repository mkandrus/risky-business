// What you hear at home: the fire, clocks, a bird outside, and what the things say that you touch. Quiet, near where it comes from.
//   const s = new Sounds(list)    list: [{ kind, at: [x, y, z], r, vol }]     s.update(dt, eye)     s.play(kind, at, eye, reach, vol, more)
import { parts, Take } from '../fx/speaker.js';
const { hypot, random, max } = Math,
  r = (a, b) => a + (b - a) * random();
/** one short sound each. k: a Take, see fx/speaker.js */
const MAKE = {
  fire: (k) => k.sample('fire', 0.16, r(0.88, 1.22)),
  blaze: (k) => k.sample('blast', 0.23).sample('fire', 0.44),
  tick: (k) => k.sample('tick', 0.085, 0.9),
  bird: (k) => k.sample('bird', 0.18, r(0.88, 1.2)),
  piano: (k, notes) => {
    for (const [n, b, l] of notes) k.sample('key', 0.34, 2 ** (n / 12), b * 0.42, 0.55 + 0.28 * l);
  },
  glass: (k) => k.sample('glass', 0.31),
  beads: (k) => k.sample('beads', 0.45),
  creak: (k) => k.sample('creak', 0.24),
  knock: (k) => k.sample('knock', 0.42),
  answer: (k) => k.sample('knock', 0.31, 0.78).sample('chime', 0.24, 1.5, 0.48),
  swish: (k) => k.sample('wind', 0.27, 1.4),
  squeak: (k) => k.sample('squeak', 0.19, 1.6),
  pop: (k) => k.sample('pop', 0.38, 1.4),
};
const WAIT = { fire: [0.45, 1.1], tick: [1, 1], bird: [6, 15] };
export class Sounds {
  constructor(list) {
    this.list = list.map((q) => ({ ...q, wait: r(0.5, 3) }));
  }
  update(dt, eye) {
    if (!eye) return;
    for (const q of this.list) {
      q.wait -= dt;
      if (q.wait > 0) continue;
      q.wait = r(...WAIT[q.kind]);
      this.play(q.kind, q.at, eye, q.r, q.vol);
    }
  }
  play(kind, at, eye, reach = 9, vol = 1, more) {
    const S = parts();
    if (!S) return;
    const d = eye ? hypot(at[0] - eye.x, (at[1] - eye.y) * 1.6, at[2] - eye.z) : 0,
      v = max(0, 1 - d / reach) ** 1.6 * vol;
    if (v < 0.02) return;
    MAKE[kind](new Take(S, v), more);
  }
}
export { MAKE };
