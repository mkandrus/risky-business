import { parts, Take } from '../../fx/speaker.js';
const { hypot, random, max } = Math,
  r = (a, b) => a + (b - a) * random();
export { r as some };
const cue = (name, gain, wait, rate = 1) => ({
  wait,
  play: (k) => k.sample(name, gain, rate * r(0.91, 1.1)),
});
export const SOUNDS = {
  tops: cue('hit', 0.23, [2.5, 7]),
  bell: cue('bell', 0.32, null, 0.67),
  shopbell: cue('shopbell', 0.26),
  chirp: cue('bird', 0.14, [1.2, 5]),
  coo: cue('coo', 0.14, [4, 10]),
  water: cue('water', 0.078, [0.52, 0.69]),
  splash: cue('splash', 0.26),
  cups: cue('glass', 0.15, [1.5, 6]),
  bark: cue('bulldog', 0.25, [14, 40]),
  pant: cue('pant', 0.18),
  purr: cue('purr', 0.19),
  wings: cue('moth', 0.15, null, 1.42),
  leaves: cue('leaves', 0.14, [3, 8]),
};
export class Sounds {
  constructor(list, make = {}) {
    this.make = { ...SOUNDS, ...make };
    this.list = list.map((q) => ({ vol: 1, r: 9, ...q, t: r(0.5, 4) }));
  }
  update(dt, eye) {
    if (!eye) return;
    for (let i = 0; i < this.list.length; i++) {
      const q = this.list[i];
      if ((q.t -= dt) > 0) continue;
      const w = q.wait || this.make[q.kind].wait || [3, 9];
      q.t = r(w[0], w[1]);
      this.play(q.kind, q.at, eye, q.r, q.vol);
    }
  }
  play(kind, at, eye, reach = 9, vol = 1, pan = 0) {
    const S = parts();
    if (!S) return;
    const d = eye ? hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z) : 0,
      v = max(0, 1 - d / reach) ** 1.6 * vol;
    if (v >= 0.02) this.make[kind].play(new Take(S, v, pan));
  }
}
