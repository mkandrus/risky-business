// The song of the pull, made live. Everything is in D, so whatever lands together sounds meant.
// Louder and fuller for rarer balls, never harsher. It borrows the game's own speakers (rig() in audio.js) and turns the street
// down while it plays.
//
//   const s = new PullSound(rig)     rig() -> { A, out, wet, noise } or null before the first click
//   s.start() s.stop()               the street goes quiet, comes back
//   s.coin(n) s.click(k) s.breath() s.roll(len, lvl) s.hit(step) s.dark(len) s.boom()
//   s.drop() s.tap(v) s.squeak(k) s.pop() s.fanfare(step, beat) s.letter(i, step) s.box(on) s.count(i)
import { T } from '../tuning.js';
const f = (m) => 440 * 2 ** ((m - 69) / 12);
const D3 = 50;
// the ladder goes up through the key, one chord per step
const STEP = [
  [62, 66, 69],
  [64, 67, 71],
  [66, 69, 73],
  [67, 71, 74, 78],
  [69, 74, 78, 81, 86],
];
// how loud each entrance's song is played, common first, so all five sound equally loud. Measured: tools/scenes/gacha-sound.mjs
const LEVEL = [4.8, 1.4, 1.1, 1, 0.74];
// the last thing before the speakers: straight up to KNEE, then it bends over and never passes TOP. Nothing can crackle
const KNEE = 0.45,
  TOP = 0.7;
const softTop = (A) => {
  const w = A.createWaveShaper(),
    n = 4097,
    c = new Float32Array(n);
  // the curve covers -4..4
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 8 - 4,
      a = Math.abs(x);
    c[i] = Math.sign(x) * (a < KNEE ? a : KNEE + (TOP - KNEE) * Math.tanh((a - KNEE) / (TOP - KNEE)));
  }
  w.curve = c;
  w.oversample = '2x';
  const pre = A.createGain();
  pre.gain.value = 1 / 4;
  pre.connect(w);
  return [pre, w];
};
export class PullSound {
  constructor(rig) {
    this.rig = rig;
  }
  get on() {
    const r = this.rig();
    if (!r || r.A.state !== 'running') return null;
    if (!this.bus) {
      this.A = r.A;
      this.noise = r.noise;
      this.bus = r.A.createGain();
      const [pre, top] = softTop(r.A);
      this.bus.connect(pre);
      top.connect(r.out);
      this.send = r.A.createGain();
      this.send.gain.value = 0.5;
      this.send.connect(r.wet);
      this.r = r;
    }
    this.bus.gain.value = T.pull.music;
    return this;
  }
  start() {
    if (!this.on) return;
    this.r.duck?.(0.12, 0.25);
    this.group();
  }
  stop() {
    if (!this.bus) return;
    this.hush(0.2);
    this.box(false);
    this.r.duck?.(1, 0.9);
  }
  /** everything scheduled goes through one group, so a skip can silence what is still to come */
  group() {
    this.g = this.A.createGain();
    this.g.gain.value = 1;
    this.g.connect(this.bus);
    this.g.connect(this.send);
  }
  hush(t = 0.08) {
    if (!this.g) return;
    const g = this.g;
    g.gain.setTargetAtTime(0, this.A.currentTime, t / 3);
    setTimeout(() => g.disconnect(), 900 + t * 1000);
    this.group();
  }
  // ---- instruments
  tone(type, hz, vol, len, at = 0, o = {}) {
    const A = this.A,
      s = A.currentTime + Math.max(0, at),
      q = A.createOscillator(),
      g = A.createGain();
    q.type = type;
    q.frequency.setValueAtTime(hz, s);
    if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, s + (o.bend ?? len));
    if (o.det) q.detune.value = o.det;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.linearRampToValueAtTime(vol, s + (o.a ?? 0.003));
    if (o.hold) g.gain.setValueAtTime(vol, s + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0002, s + len);
    let n = q;
    if (o.lp) {
      const b = A.createBiquadFilter();
      b.type = 'lowpass';
      b.frequency.setValueAtTime(o.lp, s);
      if (o.lpTo) b.frequency.exponentialRampToValueAtTime(o.lpTo, s + (o.lpT ?? len));
      b.Q.value = o.q ?? 0.8;
      n = q.connect(b);
    }
    n.connect(g).connect(o.dry ? this.bus : this.g);
    q.start(s);
    q.stop(s + len + 0.03);
  }
  hiss(hz, q, vol, len, at = 0, o = {}) {
    const A = this.A,
      s = A.currentTime + Math.max(0, at),
      n = A.createBufferSource(),
      b = A.createBiquadFilter(),
      g = A.createGain();
    n.buffer = this.noise;
    n.loop = true;
    b.type = o.type || 'bandpass';
    b.frequency.setValueAtTime(hz, s);
    if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, s + len);
    b.Q.value = q;
    if (o.rise) {
      g.gain.setValueAtTime(0.0002, s);
      g.gain.exponentialRampToValueAtTime(vol, s + len * 0.96);
      g.gain.linearRampToValueAtTime(0, s + len);
    } else {
      g.gain.setValueAtTime(vol, s);
      g.gain.exponentialRampToValueAtTime(0.0002, s + len);
    }
    n.connect(b).connect(g).connect(this.g);
    n.start(s, Math.random());
    n.stop(s + len + 0.02);
  }
  kick(vol = 0.9, at = 0) {
    this.tone('sine', 150, vol, 0.34, at, { to: 42, bend: 0.12 });
    this.hiss(1800, 0.7, vol * 0.3, 0.02, at);
  }
  snare(vol = 0.3, at = 0) {
    this.hiss(1900, 0.8, vol, 0.13, at);
    this.tone('triangle', 210, vol * 0.6, 0.08, at, { to: 150 });
  }
  hat(vol = 0.08, at = 0) {
    this.hiss(8200, 0.9, vol, 0.045, at, { type: 'highpass' });
  }
  clap(vol = 0.35, at = 0) {
    for (const d of [0, 0.011, 0.024]) this.hiss(1500, 1.1, vol, d ? 0.1 : 0.03, at + d);
  }
  crash(vol = 0.35, at = 0, len = 1.8) {
    this.hiss(5200, 0.35, vol, len, at, { type: 'highpass' });
    this.hiss(9000, 0.5, vol * 0.5, len * 0.6, at, { type: 'highpass' });
  }
  pluck(m, vol = 0.25, at = 0, len = 0.4) {
    this.tone('triangle', f(m), vol, len, at);
    this.tone('sine', f(m) * 2, vol * 0.4, len * 0.6, at);
    this.hiss(5000, 1, vol * 0.25, 0.012, at);
  }
  bell(m, vol = 0.18, at = 0, len = 1.3) {
    this.tone('sine', f(m), vol, len, at);
    this.tone('sine', f(m) * 2.76, vol * 0.35, len * 0.45, at);
    this.tone('sine', f(m) * 5.4, vol * 0.12, len * 0.2, at);
  }
  brass(m, vol = 0.12, at = 0, len = 0.35) {
    for (const d of [-7, 6])
      this.tone('sawtooth', f(m), vol, len, at, { det: d, a: 0.018, hold: len * 0.5, lp: 700, lpTo: 3200, lpT: 0.07 });
  }
  voice(m, vol = 0.06, at = 0, len = 1.6) {
    for (const [d, w] of [
      [-9, 700],
      [8, 1150],
      [0, 2600],
    ])
      this.tone('sawtooth', f(m), vol * (w > 2000 ? 0.35 : 1), len, at, {
        det: d,
        a: 0.09,
        hold: len * 0.55,
        lp: w,
        q: 3.4,
      });
  }
  bass(m, vol = 0.4, at = 0, len = 0.28) {
    this.tone('triangle', f(m), vol, len, at, { hold: len * 0.4 });
    this.tone('sawtooth', f(m), vol * 0.25, len * 0.7, at, { lp: 420 });
  }
  // ---- the pull
  coin(n = 0) {
    if (!this.on || !this.g) return;
    const up = [0, 4, 7, 12, 16][n] ?? 16;
    this.hiss(3500, 3, 0.3, 0.02);
    this.tone('square', 1900, 0.05, 0.03);
    this.bell(86 + up, 0.2, 0.05, 0.8);
    this.bell(93 + up, 0.13, 0.11, 0.9);
    this.hiss(900, 2, 0.3, 0.05, 0.2);
    this.tone('sine', 140, 0.35, 0.14, 0.2, { to: 70 });
  }
  /** one tooth of the ratchet. k 0..1 round the turn */
  click(k, heavy) {
    if (!this.on || !this.g) return;
    const s = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][Math.min(11, Math.floor(k * 12))];
    this.hiss(2600, 2.2, 0.42, 0.016);
    this.tone('square', 1100 + k * 500, 0.07, 0.02);
    this.tone('sine', heavy ? 95 : 190, heavy ? 0.6 : 0.25, heavy ? 0.16 : 0.05, 0, { to: 60 });
    this.pluck(D3 + 12 + s, 0.09 + k * 0.1, 0.004, 0.24);
  }
  breath() {
    if (!this.on || !this.g) return;
    this.hush(0.03);
    this.hiss(700, 1.2, 0.16, 0.36, 0, { to: 2200, rise: true });
  }
  /** what fills the gap before the next step: a roll that tightens */
  roll(len, step) {
    if (!this.on || !this.g) return;
    const n = Math.round(len * (9 + step * 2));
    for (let i = 0; i < n; i++) {
      const k = i / n;
      this.snare(0.035 + 0.13 * k * k, len * (1 - (1 - k) ** 1.25));
    }
    this.hiss(400, 1.4, 0.06 + step * 0.03, len, 0, { to: 3800, rise: true });
    this.tone('sawtooth', f(38 + step * 2), 0.07, len, 0, { to: f(50 + step * 2), lp: 300, lpTo: 1600, a: len * 0.7 });
  }
  hit(step) {
    if (!this.on || !this.g) return;
    this.kick(0.75 + step * 0.05);
    this.clap(0.16 + step * 0.05);
    if (step > 1) this.crash(0.07 * step, 0, 0.6 + step * 0.3);
    const c = STEP[step];
    c.forEach((m, i) => {
      this.pluck(m, 0.2, i * 0.012, 0.5);
      if (step > 1) this.brass(m - 12, 0.04 + step * 0.012, 0, 0.3);
      if (step > 2) this.bell(m + 12, 0.08, 0.02 + i * 0.03, 1);
    });
    this.bass(c[0] - 24, 0.4, 0, 0.35);
  }
  dark(len) {
    if (!this.on || !this.g) return;
    this.hush(0.02);
    this.tone('sine', 120, 0.5, 0.5, 0, { to: 28 });
    // a heartbeat in each of the first two pictures. In the third, nothing at all
    for (const t of [0.06, 0.16, 0.39, 0.49]) this.tone('sine', 62, 0.75, 0.16, len * t, { to: 40 });
  }
  /** a rivet lets go: ping, and it rolls away */
  ping() {
    if (!this.on || !this.g) return;
    for (const [t, m, v] of [
      [0, 98, 0.16],
      [0.17, 95, 0.08],
      [0.27, 96, 0.05],
      [0.33, 95, 0.03],
    ])
      this.bell(m, v, t, 0.5);
  }
  boom() {
    if (!this.on || !this.g) return;
    this.tone('sine', 110, 1, 1.5, 0, { to: 26, bend: 0.6 });
    this.kick(1);
    this.crash(0.5, 0, 2.6);
    this.hiss(240, 0.6, 0.8, 0.7, 0, { type: 'lowpass' });
    for (const m of STEP[4]) {
      this.brass(m - 12, 0.1, 0, 0.9);
      this.voice(m, 0.05, 0, 1.6);
      this.bell(m + 12, 0.1, 0.03, 2);
    }
    this.bass(D3 - 12, 0.6, 0, 0.9);
  }
  drop() {
    if (!this.on || !this.g) return;
    this.tone('sine', 1500, 0.2, 0.42, 0, { to: 330 });
    this.tone('triangle', 1500, 0.06, 0.42, 0, { to: 330 });
    this.hiss(700, 1.5, 0.4, 0.05);
  }
  tap(v = 1) {
    if (!this.on || !this.g) return;
    this.tone('sine', 640, 0.35 * v, 0.05, 0, { to: 330 });
    this.hiss(2100, 2, 0.3 * v, 0.02);
  }
  squeak(k) {
    if (!this.on || !this.g) return;
    this.tone('triangle', 380 + k * 620, 0.12, 0.05, 0, { to: 460 + k * 760 });
    this.hiss(1400 + k * 2200, 6, 0.12, 0.04);
  }
  pop(step = 0) {
    if (!this.on || !this.g) return;
    this.tone('sine', 260, 0.9, 0.09, 0, { to: 1100 });
    this.hiss(1500, 0.8, 0.7, 0.05);
    this.hiss(4200, 0.5, 0.2 + step * 0.05, 0.5, 0.02, { type: 'highpass' });
  }
  letter(i, step) {
    if (!this.on || !this.g) return;
    this.hiss(900, 0.8, 0.35 + step * 0.05, 0.05);
    this.tone('sine', 170, 0.4, 0.09, 0, { to: 80 });
    this.pluck(74 + [0, 4, 7, 12][i % 4] + Math.min(12, Math.floor(i / 4) * 2), 0.08, 0, 0.2);
  }
  count(i) {
    if (!this.on || !this.g) return;
    this.tone('square', f(86 + (i % 5) * 2), 0.03, 0.03);
  }
  /** b: seconds in a beat */
  fanfare(step, b) {
    if (!this.on || !this.g) return;
    this.hush(0.05);
    // the song has its own fader, so the letters stamped over it stay as they are
    const all = this.g,
      song = this.A.createGain();
    song.gain.value = LEVEL[step];
    song.connect(all);
    this.g = song;
    this.song(step, b);
    this.g = all;
  }
  song(step, b) {
    const P = (seq, w) => seq.forEach(([t, m, l = 1, v = 1]) => w([].concat(m), t * b, l * b, v)),
      lead = (ms, t, l, v) => ms.forEach((m) => (this.brass(m, 0.1 * v, t, l), this.pluck(m + 12, 0.12 * v, t, l)));
    if (step === 0) {
      // a kazoo, trying its best
      P(
        [
          [0, 74, 0.45],
          [0.5, 74, 0.2],
          [0.75, 78, 0.2],
          [1, 81, 1.2],
        ],
        (m, t, l) =>
          m.forEach((q) => this.tone('sawtooth', f(q), 0.09, l, t, { lp: 1900, q: 5, a: 0.02, hold: l * 0.6 })),
      );
      this.kick(0.5);
      this.clap(0.22, b);
      return;
    }
    if (step === 1) {
      P(
        [
          [0, 74, 0.4],
          [0.5, 78, 0.4],
          [1, 81, 0.4],
          [1.5, 78, 0.4],
          [2, [81, 86], 1.6],
        ],
        (m, t, l) => m.forEach((q) => this.pluck(q, 0.24, t, l * 1.6)),
      );
      for (let i = 0; i < 8; i++) this.hat(0.09, i * b * 0.5);
      for (const t of [0, 1, 2]) this.kick(0.6, t * b);
      this.clap(0.25, b);
      this.bass(50, 0.35, 0);
      this.bass(57, 0.35, b);
      this.bass(50, 0.4, 2 * b, 0.6);
      return;
    }
    if (step === 2) {
      // it falls from the sky (2 beats), lands, then sings
      this.tone('sine', 2600, 0.12, 2 * b, 0, { to: 240 });
      this.hiss(5000, 1, 0.2, 2 * b, 0, { to: 700, rise: true });
      const t0 = 2;
      this.kick(1, t0 * b);
      this.crash(0.3, t0 * b, 1.8);
      P(
        [
          [0, [74, 78], 0.4],
          [0.5, [74, 78], 0.4],
          [0.75, [76, 79], 0.3],
          [1, [78, 81], 0.9],
          [2, [81, 85], 0.45],
          [2.5, [83, 86], 2.2],
        ],
        (m, t, l) => lead(m, t + t0 * b, l, 0.9),
      );
      for (const t of [2, 3, 4, 4.5]) this.kick(0.6, t * b);
      for (const t of [3, 4]) this.clap(0.26, (t + 0) * b);
      for (let i = 0; i < 9; i++) this.hat(0.08, (2 + i * 0.5) * b);
      for (const [t, m] of [
        [2, 38],
        [3, 45],
        [4, 43],
        [4.5, 50],
      ])
        this.bass(m, 0.45, t * b, 0.4);
      return;
    }
    if (step === 3) {
      // it bounces round the whole screen: a stab for every wall
      P(
        [
          [0, [67, 71, 74], 0.3],
          [0.75, [69, 73, 76], 0.3],
          [1.5, [71, 74, 78], 0.3],
          [2.25, [73, 76, 79], 0.3],
          [3, [74, 78, 81], 0.6],
          [4, [74, 78, 81], 0.3],
          [4.5, [76, 79, 83], 0.3],
          [5, [78, 81, 86], 0.8],
          [6, [79, 83, 86], 0.4],
          [6.5, [81, 85, 88], 0.4],
          [7, [83, 86, 90], 2.6],
        ],
        lead,
      );
      for (let i = 0; i < 18; i++) this.hat(0.07, i * 0.5 * b);
      for (const t of [0, 0.75, 1.5, 2.25, 3, 4, 5, 6, 7]) this.kick(0.75, t * b);
      for (const t of [1, 3, 5, 7]) this.clap(0.3, t * b);
      for (const [t, m] of [
        [0, 43],
        [1, 45],
        [2, 47],
        [3, 50],
        [4, 43],
        [5, 45],
        [6, 47],
        [7, 38],
      ])
        this.bass(m, 0.45, t * b, 0.42);
      this.crash(0.3, 3 * b, 1.4);
      this.crash(0.42, 7 * b, 2.4);
      for (let i = 0; i < 8; i++) this.bell(86 + [0, 4, 7, 9][i % 4] + (i > 3 ? 12 : 0), 0.07, (7 + i * 0.25) * b, 1);
      return;
    }
    // ---- legendary: a real tune, with everybody singing
    this.boom();
    const mel = [
      [0, [74, 78, 81], 1.4],
      [1.5, 81, 0.45],
      [2, [83, 86], 0.9],
      [3, [81, 85], 0.9],
      [4, [78, 81, 86], 1.9],
      [6, 86, 0.45],
      [6.5, 88, 0.45],
      [7, [85, 90], 0.9],
      [8, [83, 86, 91], 1.4],
      [9.5, 90, 0.45],
      [10, [81, 88], 0.9],
      [11, [83, 86], 0.9],
      [12, [81, 86, 90, 93], 3.8, 1.2],
    ];
    P(mel, lead);
    const ch = [
      [0, 38, [62, 66, 69]],
      [2, 43, [62, 67, 71]],
      [4, 47, [62, 66, 71]],
      [6, 45, [61, 64, 69]],
      [8, 43, [62, 67, 71]],
      [10, 45, [61, 64, 69]],
      [12, 38, [62, 66, 69, 74]],
      [14, 38, [62, 66, 69, 74]],
    ];
    for (const [t, m, c] of ch) {
      for (const q of c) this.voice(q, 0.05, t * b, 2.1 * b);
      for (const o of [0, 0.75, 1.5]) this.bass(m, 0.5, (t + o) * b, 0.36);
      for (let i = 0; i < 8; i++) this.bell(c[i % c.length] + 24 + (i > 3 ? 12 : 0), 0.045, (t + i * 0.25) * b, 0.6);
    }
    for (let t = 0; t < 14; t++) {
      this.kick(0.8, t * b);
      if (t % 2) this.clap(0.32, t * b);
      this.hat(0.09, (t + 0.5) * b);
    }
    for (const t of [4, 8, 12]) this.crash(0.42, t * b, 2.6);
    for (let i = 0; i < 6; i++) this.tone('sine', 98, 0.5, 0.22, (11 + i / 6) * b, { to: 60 }); // drums into the last line
  }
  /** the quiet part: a music box, for as long as you like */
  box(on, step = 0) {
    clearInterval(this.bt);
    this.bt = 0;
    if (!on || !this.on || !this.g) return;
    const A = this.A,
      b = 60 / 74 / 2,
      tune = [
        81, 0, 78, 0, 74, 0, 78, 81, 83, 0, 81, 0, 78, 0, 0, 0, 79, 0, 78, 0, 76, 0, 74, 76, 78, 0, 74, 0, 69, 0, 0, 0,
      ],
      low = [50, 47, 43, 45];
    let i = 0,
      t = A.currentTime + 0.4;
    this.bt = setInterval(() => {
      if (A.state !== 'running') return;
      while (t < A.currentTime + 0.4) {
        const at = t - A.currentTime,
          m = tune[i % 32],
          q = low[Math.floor(i / 8) % 4];
        if (m) {
          this.bell(m + 12, 0.075, at, 1.5);
          if (step > 2 && i % 4 === 0) this.voice(m - 12, 0.014, at, 1.8);
        }
        if (i % 8 === 0) this.tone('sine', f(q + 12), 0.1, 2.2, at, { a: 0.02 });
        if (i % 4 === 2) this.pluck(q + 24 + (i % 8 === 2 ? 0 : 4), 0.035, at, 0.9);
        i++;
        t += b;
      }
    }, 120);
  }
}
