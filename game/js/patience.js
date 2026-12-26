// Things that run on rails or roads, but wait for people. Each has its own clock, which slows down and stops while somebody is in the way.
// Where it will be still depends only on time, as long as nobody moves, so shots can be tried ahead. The 802 does the same in world.js.
import { loudness } from './audio.js';
export class Patience {
  /** w: the world, whose clock `t` it follows */
  constructor(w) {
    Object.assign(this, { w, late: [[-1e9, 0]], go: 1, waited: 0, bellT: 0 });
  }
  /** its own time, at any moment t. In the past too, for replays */
  at(t) {
    const L = this.late,
      now = this.w.t,
      d = t - now;
    let i = L.length - 1;
    if (d >= 0) return now - L[i][1] + d * this.go;
    while (i > 0 && L[i][0] > t) i--;
    return t - L[i][1];
  }
  /** blocked: somebody is in the way. Stops in about half a metre, starts again gently */
  step(dt, blocked, brake = 4.5) {
    this.go = blocked ? Math.max(0, this.go - dt * brake) : Math.min(1, this.go + dt * 0.7);
    if (this.go < 1) {
      this.late.push([this.w.t, this.late.at(-1)[1] + dt * (1 - this.go)]);
      if (this.late.length > 1500) this.late.splice(1, 500);
    }
    this.waited = blocked ? this.waited + dt : 0;
    this.bellT = Math.max(0, this.bellT - dt);
  }
}
let A;
/** a hand bell, two strokes */
export function ding(dist) {
  if (!loudness() || dist > 40 || !navigator.userActivation?.hasBeenActive) return;
  A ||= new AudioContext();
  const v = (0.2 * loudness()) / (1 + dist * 0.12),
    t0 = A.currentTime + 0.02;
  for (const at of [0, 0.22])
    for (const [f, k, len] of [
      [1244, 1, 0.9],
      [2510, 0.5, 0.5],
      [3730, 0.25, 0.3],
    ]) {
      const o = A.createOscillator(),
        e = A.createGain();
      o.frequency.value = f;
      e.gain.setValueAtTime(0, t0 + at);
      e.gain.linearRampToValueAtTime(v * k, t0 + at + 0.004);
      e.gain.exponentialRampToValueAtTime(0.0004 * loudness(), t0 + at + len);
      o.connect(e).connect(A.destination);
      o.start(t0 + at);
      o.stop(t0 + at + len + 0.05);
    }
}
