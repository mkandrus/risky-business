// What moves in the house, and what answers when you touch it. The moving pieces are groups of their own: `live` in rooms.js.
//   const life = new Life(house, app)     life.touch   life.update(dt, eye)
// A room is only made when somebody sees it for the first time, so every piece may still be missing.
import { F } from './plan.js';
import { Sounds } from './sound.js';
const { sin, cos, min, max, abs, PI } = Math;
/** swings on a thread: [room, piece, stiffness, how fast it comes to rest, how much air moves it] */
const SWING = [
  ['porch', 'charm', 30, 0.7, 0.05],
  ['den', 'brass', 14, 0.35, 0.035],
  ['den', 'lantern', 16, 0.4, 0.03],
  ['den', 'beads', 22, 0.6, 0.06],
  ['den', 'puppet0', 26, 0.9, 0.02],
  ['den', 'puppet1', 28, 0.9, 0.02],
  ['dining', 'chandelier', 9, 0.4, 0.008],
  ['bath', 'petals', 12, 0.5, 0.012],
  ['piano', 'rocker', 9, 0.55, 0.0],
  ['piano', 'bears', 13, 0.5, 0.0],
];
/** our own little tune, one line for each touch. [note over middle C, beat, length] */
const TUNE = [
  [[0, 0, 1], [4, 0.5, 1], [7, 1, 1], [12, 1.5, 2], [-12, 0, 2]],
  [[9, 0, 1], [7, 0.5, 1], [4, 1, 1], [7, 1.5, 2], [-7, 0, 2]],
  [[5, 0, 1], [9, 0.5, 1], [12, 1, 1], [9, 1.5, 1], [5, 2, 1], [-7, 0, 2]],
  [[7, 0, 0.5], [5, 0.5, 0.5], [4, 1, 0.5], [2, 1.5, 0.5], [0, 2, 3], [-12, 2, 3], [4, 2, 3]],
]; // prettier-ignore
export class Life {
  constructor(house, app) {
    this.house = house;
    this.t = 0;
    this.swings = SWING.map(([room, name, k, c, air], i) => ({ room, name, k, c, air, i, a: 0, v: 0 }));
    this.line = 0;
    this.ribbon = 0; // seconds it still hangs down
    this.note = 0; // seconds since somebody answered from the DIRECTORS ROOM
    this.spin = 0.25; // of the golden star
    this.duck = 0;
    this.sweet = 0;
    this.wait = []; // [seconds, what then]
    const eye = () => app?.cam?.position,
      say = (kind, at, reach = 11, o) => this.sounds.play(kind, at, eye(), reach, 1, o),
      push = (name, v) => (this.swings.find((s) => s.name === name).v += v),
      touch = (id, words, x, y, z, r, act) => ({ id, words, x, y, z, r, act: () => act([x, y, z]) });
    this.touch = [
      touch('piano', 'Play the piano', -4.78, 0.85, 5.35, 1.35, (at) => (say('piano', at, 16, TUNE[this.line]), (this.line = (this.line + 1) % TUNE.length))), // prettier-ignore
      touch('fire', 'Warm your hands', 1.42, 0.7, -3.75, 1.3, (at) => say('blaze', at)),
      touch('charm', 'Touch the blue glass', -6.8, 1.3, 11.3, 0.9, (at) => (push('charm', 5), say('glass', at))),
      touch('rocker', 'Rock the chair', -5.95, 0.7, 9.05, 1.1, (at) => (push('rocker', 1.1), say('creak', at))),
      touch('bears', 'Rock the bears', -2.62, 0.6, 9.55, 1.0, (at) => (push('bears', 1.5), say('creak', at))),
      touch('sweets', 'Take a sweet', 3.3, 1.0, 12.35, 1.2, (at) => ((this.sweet = 0.6), say('pop', at))),
      touch('director', 'Knock', -1.25, F + 1.2, 13.11, 0.95, (at) => this.knock(at, say)),
      touch('puppets', 'Make them dance', -5.07, F + 1.3, 14.05, 1.0, (at) => (push('puppet0', 5), push('puppet1', -6), say('beads', at))), // prettier-ignore
      touch('star', 'Spin the star', -5.7, F + 1.2, 12.07, 0.85, (at) => ((this.spin = 9), say('glass', at))),
      touch('ribbon', 'Pull the ribbon', 5.45, F + 1.1, 9.95, 0.9, (at) => ((this.ribbon = 6), say('swish', at))),
      touch('duck', 'Squeeze the duck', 1.9, F + 0.6, 21.3, 1.25, (at) => ((this.duck = 1), say('squeak', at))),
      touch('lamp', 'Push the lantern', -7.3, F + 1.2, 12.7, 0.85, (at) => (push('brass', 2.4), push('beads', 2), say('beads', at))), // prettier-ignore
    ];
    this.sounds = new Sounds([
      { kind: 'fire', at: [1.42, 0.4, -4], r: 7, vol: 0.4 },
      { kind: 'fire', at: [5.2, F + 0.4, 12.4], r: 5, vol: 0.3 },
      { kind: 'tick', at: [-6.7, F + 2, 14.05], r: 4.5, vol: 0.3 },
      { kind: 'tick', at: [5.7, F + 1.7, 13.1], r: 3.5, vol: 0.22 },
      { kind: 'bird', at: [9, 3, 7], r: 15, vol: 0.2 },
    ]);
  }
  /** somebody in there knocks back, and pushes a picture under the door */
  knock(at, say) {
    if (this.wait.length) return;
    say('knock', at);
    this.wait.push(
      [1.1, () => say('answer', at)],
      [1.9, () => (say('swish', at), (this.note = this.note || 1e-3))],
      [2.6, () => 0],
    );
  }
  get(room, name) {
    return this.house.rooms[room].live?.[name];
  }
  update(dt, eye) {
    if (!(dt > 0)) return;
    const t = (this.t += dt),
      h = min(dt, 0.04);
    for (const w of this.wait) w[0] -= dt;
    while (this.wait.length && this.wait[0][0] <= 0) this.wait.shift()[1]();
    for (const s of this.swings) {
      s.v += (-s.k * s.a - s.c * s.v) * h;
      s.a += s.v * h;
      const g = this.get(s.room, s.name);
      if (!g) continue;
      const a = s.a * 0.5 + s.air * sin(t * 1.1 + s.i * 1.7);
      if (s.name === 'rocker' || s.name === 'bears') {
        // it rolls on its runners
        const R = s.name === 'rocker' ? 1.05 : 0.756;
        g.rotation.x = a * 0.7;
        g.position.y = R * (1 - cos(a * 0.7));
      } else if (s.name[0] === 'p' && s.room === 'den') {
        // puppets hop on their strings and turn to and fro
        g.rotation.z = a * 0.7;
        g.userData.y ??= g.position.y;
        g.position.y = g.userData.y + min(0.07, abs(s.a) * 0.12);
      } else if (s.name === 'charm') g.rotation.z = a;
      else g.rotation.set(a, g.rotation.y, 0.4 * a + s.air * 0.6 * sin(t * 0.8 + s.i));
    }
    for (let i = 0; i < 4; i++) {
      const g = this.get('den', 'tick' + i);
      if (g) g.rotation.z = hand(t + i * 0.2);
    }
    let g = this.get('bedroom', 'tick');
    if (g) g.rotation.z = hand(t + 0.5);
    if ((g = this.get('craft', 'birds'))) g.rotation.set(0.02 * sin(t * 0.9), g.rotation.y + (0.16 + 0.12 * sin(t * 0.23)) * dt, 0.02 * sin(t * 0.7)); // prettier-ignore
    this.spin += (0.25 - this.spin) * (1 - Math.exp(-0.7 * dt));
    if ((g = this.get('den', 'star'))) g.rotation.y += this.spin * dt;
    if ((g = this.get('corridor', 'butterfly'))) g.scale.x = 0.72 + 0.28 * cos(t * 1.4 + 0.8 * sin(t * 0.6));
    if ((g = this.get('craft', 'ribbon'))) {
      this.ribbon = max(0, this.ribbon - dt);
      const to = this.ribbon > 0 ? 1 : 0.18;
      g.scale.y += (to - g.scale.y) * (1 - Math.exp(-(to === 1 ? 9 : 2.4) * dt));
      g.rotation.x = 0.03 * sin(t * 1.3) + (this.ribbon > 5 ? 0.12 * sin(t * 14) * (this.ribbon - 5) : 0);
    }
    if (this.note) this.note += dt;
    if ((g = this.get('hall', 'note'))) {
      const k = min(1, this.note / 0.5);
      g.visible = k > 0;
      g.userData.z ??= g.position.z;
      g.position.z = g.userData.z - 0.62 * (1 - (1 - k) ** 3);
      g.rotation.y = PI + 0.3 * k;
    }
    this.duck = max(0, this.duck - dt * 1.4);
    if ((g = this.get('bath', 'duck'))) {
      g.userData.y ??= g.position.y;
      g.position.y = g.userData.y + 0.008 * sin(t * 1.7) + 0.02 * sin(this.duck * 12) * this.duck;
      g.scale.set(1 + 0.25 * this.duck * abs(sin(this.duck * 9)), 1 - 0.3 * this.duck * abs(sin(this.duck * 9)), 1);
      g.rotation.z = 0.06 * sin(t * 1.3);
      g.rotation.y += 0.07 * dt;
    }
    this.sweet = max(0, this.sweet - dt);
    if ((g = this.get('kitchen', 'sweets'))) g.rotation.set(0.05 * sin(this.sweet * 40) * this.sweet, g.rotation.y, 0.09 * sin(this.sweet * 31) * this.sweet); // prettier-ignore
    this.sounds.update(dt, eye);
  }
}
/** a hand that jumps from second to second and shakes a little when it lands */
const hand = (t) => {
  const s = Math.floor(t), u = t - s; // prettier-ignore
  return (
    (-PI / 30) * (s + (u < 0.12 ? (u / 0.12) * 1.25 : 1 + 0.25 * Math.exp(-(u - 0.12) * 22) * cos((u - 0.12) * 70)) - 1)
  );
};
