// What you hear in the alley: a wind chime, frying, tops somewhere, evening insects. Quiet, and only near where it comes from.
//   const s = new Sounds(list)    list: [{ kind, at: [x, y, z], r }]     s.update(dt, eye)     s.play(kind, at)
import { parts, Take } from '../fx/speaker.js';
const { hypot, random, max } = Math,
  r = (a, b) => a + (b - a) * random();
/** one short sound each. k: a Take, see fx/speaker.js */
const MAKE = {
  chime: (k) => k.sample('chime', 0.14, r(0.85, 1.24)),
  fry: (k) => k.sample('fry', 0.11, r(0.94, 1.1), 0, 0.63),
  tops: (k) => k.sample('contact', 0.26, r(0.87, 1.18)).sample('hit', 0.14, 1.15, 0.17),
  insect: (k) => k.sample('insect', 0.063, r(0.9, 1.1)),
  drip: (k) => k.sample('drip', 0.24, r(0.87, 1.3)),
  bell: (k) => k.sample('shopbell', 0.27),
  capsule: (k) => k.sample('capsule', 0.43),
  purr: (k) => k.sample('purr', 0.19, 0.97),
};
const WAIT = { chime: [4, 11], fry: [0.5, 0.9], tops: [2.5, 7], insect: [0.9, 2.6], drip: [1.6, 3.4] };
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
  play(kind, at, eye, reach = 9, vol = 1, pan = 0) {
    const S = parts();
    if (!S) return;
    const d = eye ? hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z) : 0,
      v = max(0, 1 - d / reach) ** 1.6 * vol;
    if (v < 0.02) return;
    MAKE[kind](new Take(S, v, pan));
  }
}
export { MAKE };
