// The signature throws, each with a sound of its own, made in code like every other sound here.
//
//   sigsound('steer', 'ready')                     a quarter of a second: the move is loaded, ball still in hand
//   sigsound('steer', 'throw', { dist, pan })      about a second: it leaves the hand
//   sigsound('portal', 'end')                      only portal (the ball pops out) and anchor (the rope lets go) have one
//   ... .stop()                                    fades out at once: online it turned out not to have happened
//
// They go through the shared output of audio.js, so mute, distance and the limiter work as for everything else. Every one keeps to
// its own kind of sound, not only its own notes: a whistle, two swapping notes, cut glass, a swell, a whip, bells, tape, drums, a
// ghost, rolling wood, water, a spring, a skate turning, a shout in a tunnel. tools/scenes/throwfx-sound.mjs records them, assets-src/soundsheet.py measures.
import { parts } from './audio.js';
import { clamp } from './util.js';
/** how loud each one is at the source: [ready, throw, end]. Set by measuring, so all come out alike: about -28 and -20 LUFS, under the big catch */
export const LEVEL = {
  steer: [0.17, 0.2],
  swap: [0.4, 0.26],
  freeze: [0.34, 0.34],
  giant: [0.19, 0.18],
  zip: [0.92, 0.32],
  rewind: [0.28, 0.4],
  volley: [0.4, 0.28],
  ghost: [1.1, 0.27],
  roller: [0.54, 0.33],
  pinball: [0.36, 0.23],
  bubble: [0.264, 0.25],
  wall: [0.255, 0.333],
  portal: [0.172, 0.222, 0.336],
  anchor: [0.247, 0.3, 0.419],
  corner: [0.55, 0.28],
  echo: [0.49, 0.53],
};
/** the small set of tools all of them are made with. Times are seconds from the start, lists are [time, value, time, value...] */
class Kit {
  constructor(a, vol, pan, room) {
    const { A, out, wet, now } = a;
    this.A = A;
    this.a = a;
    this.t = now() + 0.005;
    this.src = [];
    this.bus = A.createGain();
    this.bus.gain.value = vol;
    // nothing up there but glare
    const lp = A.createBiquadFilter(),
      p = A.createStereoPanner();
    lp.type = 'lowpass';
    lp.frequency.value = 6500;
    lp.Q.value = 0.5;
    p.pan.value = clamp(pan, -1, 1);
    this.bus.connect(lp).connect(p).connect(out);
    if (room && wet) {
      const w = A.createGain();
      w.gain.value = room;
      p.connect(w).connect(wet);
    }
  }
  /** a value that follows a list. exp: in ratios, as the ear hears pitch */
  run(param, list, exp) {
    const t = this.t;
    if (typeof list === 'number') return param.setValueAtTime(list, t);
    param.setValueAtTime(list[1], t + list[0]);
    for (let i = 2; i < list.length; i += 2)
      if (exp) param.exponentialRampToValueAtTime(list[i + 1], t + list[i]);
      else param.linearRampToValueAtTime(list[i + 1], t + list[i]);
  }
  end(list) {
    return list[list.length - 2] + 0.03;
  }
  gain(g, to = this.bus) {
    const n = this.A.createGain();
    n.gain.value = 0;
    this.run(n.gain, g, false);
    n.connect(to);
    return n;
  }
  side(p, to = this.bus) {
    const n = this.A.createStereoPanner();
    this.run(n.pan, p, false);
    n.connect(to);
    return n;
  }
  low(f, q = 0.7, to = this.bus) {
    const n = this.A.createBiquadFilter();
    n.type = 'lowpass';
    n.Q.value = q;
    this.run(n.frequency, f, true);
    n.connect(to);
    return n;
  }
  play(n, g) {
    n.start(this.t + g[0]);
    n.stop(this.t + this.end(g));
    this.src.push(n);
  }
  /** vib: [how often, how far in Hz] */
  tone(type, f, g, to = this.bus, vib = null) {
    const o = this.A.createOscillator();
    o.type = type;
    this.run(o.frequency, f, true);
    if (vib) {
      const l = this.A.createOscillator(),
        d = this.A.createGain();
      l.frequency.value = vib[0];
      d.gain.value = vib[1];
      l.connect(d).connect(o.frequency);
      this.play(l, g);
    }
    o.connect(this.gain(g, to));
    this.play(o, g);
  }
  noise(type, f, q, g, to = this.bus) {
    const n = this.A.createBufferSource(),
      b = this.A.createBiquadFilter();
    n.buffer = this.a.noise;
    n.loop = true;
    b.type = type;
    b.Q.value = q;
    this.run(b.frequency, f, true);
    n.connect(b).connect(this.gain(g, to));
    this.play(n, g);
  }
  /** struck: loud at once, gone in d seconds */
  hit(type, f, t, a, d, to = this.bus) {
    this.tone(type, f, [t, 0, t + 0.003, a, t + d * 0.25, a * 0.42, t + d * 0.6, a * 0.12, t + d, 0], to);
  }
  tap(f, q, t, a, d) {
    this.noise('bandpass', f, q, [t, 0, t + 0.002, a, t + d * 0.4, a * 0.25, t + d, 0]);
  }
  bell(f, t, a, d) {
    this.hit('sine', f, t, a, d);
    this.hit('sine', f * 2.004, t, a * 0.4, d * 0.6);
    this.hit('sine', f * 2.76, t, a * 0.22, d * 0.3);
  }
  /** a struck string played backwards: it grows out of nothing and is cut off */
  back(f, t, a, d) {
    const g = [t, 0, t + d * 0.45, a * 0.12, t + d * 0.75, a * 0.42, t + d - 0.006, a, t + d, 0];
    this.tone('triangle', f, g);
    this.tone(
      'sine',
      Array.isArray(f) ? f.map((v, i) => (i % 2 ? v * 2 : v)) : f * 2,
      g.map((v, i) => (i % 2 ? v * 0.3 : v)),
    );
  }
  stop() {
    const t = this.a.now();
    this.bus.gain.cancelScheduledValues(t);
    this.bus.gain.setTargetAtTime(0, t, 0.02);
    for (const n of this.src)
      try {
        n.stop(t + 0.12);
      } catch {
        // it was over already
      }
  }
}
/** a cork: a hollow knock that jumps up, and a breath after it */
const cork = (k, t) => {
    k.tone('sine', [t, 190, t + 0.045, 640, t + 0.12, 520], [t, 0, t + 0.003, 1.3, t + 0.05, 0.7, t + 0.14, 0]);
    k.tone('sine', [t, 130, t + 0.1, 55], [t, 0, t + 0.003, 1.1, t + 0.13, 0]);
    k.tap(1700, 0.8, t, 1.6, 0.05);
    k.noise('bandpass', [t + 0.03, 900, t + 0.3, 2400], 1.2, [t + 0.03, 0, t + 0.06, 0.35, t + 0.3, 0]);
  },
  /** a brass bell on a ship: not quite in tune with itself, with a hard clapper */
  ship = (k, t, a, d) => {
    for (const [f, v, l] of [
      [622, 1, 1],
      [628, 0.5, 0.9],
      [1251, 0.55, 0.7],
      [1690, 0.4, 0.45],
      [2510, 0.22, 0.3],
    ])
      k.hit('sine', f, t, a * v, d * l);
    k.tap(3000, 1, t, a * 0.6, 0.02);
  },
  /** a rubber band let go: down at once, then it flaps */
  twang = (k, t, a) => {
    const f = [t, 520],
      g = [t, 0, t + 0.003, a];
    for (let i = 1; i < 12; i++) f.push(t + i * 0.042, (150 + 90 * 0.8 ** i) * (i % 2 ? 1 - 0.32 * 0.86 ** i : 1 + 0.45 * 0.86 ** i)); // prettier-ignore
    g.push(t + 0.14, a * 0.55, t + 0.32, a * 0.2, t + 0.5, 0);
    k.tone('triangle', f, g);
    k.tone('sawtooth', f, g.map((v, i) => (i % 2 ? v * 0.32 : v)), k.low(1500, 2)); // prettier-ignore
    k.tap(900, 0.8, t, a * 1.2, 0.04);
  };
/** each: [ready, throw, how much of the street's echo, end] */
const SOUNDS = {
  // a whistle that will not go straight
  steer: [
    (k) => {
      const f = [0, 700, 0.09, 1050, 0.24, 860];
      k.tone('sine', f, [0, 0, 0.03, 0.8, 0.16, 0.6, 0.25, 0]);
      k.noise('bandpass', f, 9, [0, 0, 0.03, 0.5, 0.25, 0]);
    },
    (k) => {
      const f = [0, 620, 0.17, 1240, 0.36, 1130, 0.56, 690, 0.8, 1180, 1.05, 1380],
        g = [0, 0, 0.035, 0.75, 0.3, 0.7, 0.55, 0.62, 0.85, 0.5, 1.08, 0];
      k.tone('sine', f, g, k.bus, [6.2, 16]);
      k.tone('sine', f.map((v, i) => (i % 2 ? v * 2 : v)), g.map((v, i) => (i % 2 ? v * 0.09 : v))); // prettier-ignore
      k.noise('bandpass', f, 10, g.map((v, i) => (i % 2 ? v * 0.8 : v))); // prettier-ignore
      k.tone('sine', [0, 150, 0.16, 62], [0, 0, 0.004, 0.9, 0.18, 0]);
    },
    0.5,
  ],
  // a low note on the left and a high one on the right change places, and you hear them pass
  swap: [
    (k) => {
      k.hit('triangle', 392, 0, 0.7, 0.16, k.side(-0.6));
      k.hit('triangle', 659, 0.1, 0.7, 0.2, k.side(0.6));
    },
    (k) => {
      for (const [from, to, s] of [
        [392, 659, -1],
        [659, 392, 1],
      ]) {
        const p = k.side([0, s * 0.8, 0.2, s * 0.8, 0.44, -s * 0.8]),
          f = [0, from, 0.2, from, 0.44, to],
          g = [0, 0, 0.004, 0.75, 0.09, 0.34, 0.2, 0.2, 0.42, 0.3, 0.444, 0.8, 0.56, 0.36, 0.8, 0.12, 1.1, 0];
        k.tone('triangle', f, g, p);
        k.tone('sine', f.map((v, i) => (i % 2 ? v * 2 : v)), g.map((v, i) => (i % 2 ? v * 0.25 : v)), p); // prettier-ignore
      }
      k.noise('bandpass', [0.18, 500, 0.31, 1500, 0.44, 500], 1.4, [0.18, 0, 0.31, 0.5, 0.45, 0]);
      for (const t of [0, 0.44]) k.tone('sine', [t, 140, t + 0.12, 60], [t, 0, t + 0.004, 0.8, t + 0.15, 0]);
    },
    0.5,
  ],
  // glass fills up and stops dead. No echo: the silence is the sound
  freeze: [
    (k) => {
      k.bell(1480, 0, 0.6, 0.2);
      k.bell(2217, 0.06, 0.45, 0.18);
    },
    (k) => {
      const s = 0.62,
        shake = k.A.createGain(),
        l = k.A.createOscillator(),
        d = k.A.createGain();
      shake.gain.value = 0.72;
      l.frequency.value = 15;
      d.gain.value = 0.28;
      l.connect(d).connect(shake.gain);
      k.play(l, [0, 0, s, 0]);
      shake.connect(k.bus);
      for (const [i, f] of [1047, 1568, 2093, 2794, 3322].entries()) {
        const a = 0.34 / (1 + i * 0.35),
          t = i * 0.045;
        k.tone('sine', [t, f * 0.985, t + 0.12, f], [t, 0, t + 0.004, a, t + 0.1, a * 0.5, s - 0.02, a * 1.15, s, a * 1.1, s + 0.006, 0], shake); // prettier-ignore
      }
      k.tone('sine', [0, 130, 0.14, 55], [0, 0, 0.004, 0.9, 0.17, 0]);
    },
    0,
  ],
  // low, and it only gets bigger, until it lands
  giant: [
    (k) => k.tone('triangle', [0, 98, 0.28, 139], [0, 0, 0.2, 0.9, 0.3, 0], k.low([0, 300, 0.28, 700])),
    (k) => {
      const f = k.low([0, 180, 0.72, 1000, 1.1, 160], 1.2),
        g = [0, 0, 0.3, 0.22, 0.6, 0.62, 0.74, 0.8, 0.86, 0.3, 1.15, 0];
      k.tone('sawtooth', [0, 55, 0.74, 110], g, f, [7, 2]);
      k.tone('sawtooth', [0, 82.6, 0.74, 165.4], g, f);
      k.tone('triangle', [0, 110, 0.74, 220], g, f);
      k.tone('sine', [0.74, 130, 1.0, 46], [0.74, 0, 0.745, 1.2, 0.95, 0.5, 1.2, 0]);
      k.noise('lowpass', 320, 0.7, [0.74, 0, 0.745, 1, 0.98, 0]);
    },
    0.4,
  ],
  // a whip: up, crack, and the line sings after it
  zip: [
    (k) => {
      for (let i = 0; i < 5; i++) k.hit('square', 420 + i * 110, i * 0.038, 0.3, 0.03, k.low(2600));
    },
    (k) => {
      k.noise('bandpass', [0, 280, 0.3, 3400], 2.6, [0, 0, 0.2, 0.7, 0.29, 1.5, 0.31, 0]);
      k.tone('sawtooth', [0, 95, 0.3, 980], [0, 0, 0.2, 0.25, 0.29, 0.55, 0.305, 0], k.low([0, 500, 0.3, 2800]));
      k.tap(2100, 0.7, 0.31, 1.5, 0.09);
      k.tone('sine', [0.31, 520, 0.4, 90], [0.31, 0, 0.313, 1, 0.44, 0]);
      k.tone('triangle', [0.33, 740, 0.95, 494], [0.33, 0, 0.35, 0.42, 0.6, 0.2, 1, 0], k.bus, [21, 26]);
    },
    0.6,
  ],
  // tape running the wrong way: notes that begin at their end
  rewind: [
    (k) => k.back(587, 0, 0.8, 0.25),
    (k) => {
      k.back(784, 0, 0.7, 0.24);
      k.back(659, 0.2, 0.7, 0.24);
      k.back(523, 0.4, 0.75, 0.24);
      k.back([0.6, 392, 1.02, 784], 0.6, 0.95, 0.42);
      k.noise('bandpass', [0, 2400, 0.6, 700, 1.0, 2600], 1.1, [0, 0, 0.24, 0.22, 0.6, 0.16, 1, 0.42, 1.02, 0]);
    },
    0.25,
  ],
  // two drums and a horn: ba-DAM
  volley: [
    (k) => {
      k.hit('sine', [0, 210, 0.08, 110], 0, 0.9, 0.09);
      k.hit('sine', [0.12, 260, 0.2, 140], 0.12, 0.9, 0.09);
    },
    (k) => {
      k.tone('sine', [0, 190, 0.07, 110], [0, 0, 0.003, 0.6, 0.09, 0]);
      k.tone('sine', [0.12, 210, 0.3, 52], [0.12, 0, 0.123, 1.3, 0.22, 0.6, 0.42, 0]);
      k.tap(1300, 0.7, 0.12, 1.4, 0.1);
      const f = k.low([0.13, 2600, 0.7, 420], 1),
        g = [0.13, 0, 0.145, 0.34, 0.28, 0.22, 0.44, 0.14, 0.8, 0];
      for (const n of [196, 294, 392.8, 494]) k.tone('sawtooth', [0.13, n * 0.95, 0.17, n], g, f);
    },
    0.45,
  ],
  // two voices that do not agree, and a lot of breath
  ghost: [
    (k) => k.noise('bandpass', [0, 380, 0.3, 900], 5, [0, 0, 0.2, 1.5, 0.32, 0]),
    (k) => {
      const f = [0, 370, 0.3, 494, 0.75, 415, 1.15, 311],
        g = [0, 0, 0.26, 0.42, 0.7, 0.36, 1.2, 0];
      k.tone('sine', f, g, k.side(-0.5), [4.6, 9]);
      k.tone('sine', f.map((v, i) => (i % 2 ? v * 1.022 : v)), g, k.side(0.5), [3.7, 9]); // prettier-ignore
      k.noise('bandpass', [0, 500, 0.3, 1000, 1.15, 420], 5, [0, 0, 0.26, 1.2, 0.7, 0.7, 1.2, 0]);
    },
    0.8,
  ],
  // wood rolling over a kerb, faster and faster
  roller: [
    (k) => {
      for (let i = 0; i < 3; i++) k.hit('triangle', [i * 0.09, 300, i * 0.09 + 0.04, 240], i * 0.09, 0.8, 0.05);
    },
    (k) => {
      for (let i = 0; i < 17; i++) {
        const t = 0.92 * (i / 17) ** 0.62,
          f = 230 + i * 17;
        k.hit('triangle', [t, f * 1.25, t + 0.03, f], t, 0.5 + 0.02 * i, 0.055);
        k.tap(900 + i * 40, 1.6, t, 0.3, 0.02);
      }
      k.noise('lowpass', [0, 160, 0.9, 520], 0.8, [0, 0, 0.5, 0.6, 0.92, 1, 1.08, 0]);
      k.tone('triangle', [0, 58, 0.95, 116], [0, 0, 0.5, 0.4, 0.92, 0.6, 1.08, 0]);
    },
    0.3,
  ],
  // drops upwards in water, and a small pop
  bubble: [
    (k) => k.tone('sine', [0, 260, 0.14, 720], [0, 0, 0.02, 0.9, 0.1, 0.6, 0.16, 0]),
    (k) => {
      [0, 0.17, 0.31, 0.43, 0.53, 0.62].forEach((t, i) => {
        const f = 210 * 1.19 ** i;
        k.tone(
          'sine',
          [t, f, t + 0.13, f * 2.5],
          [t, 0, t + 0.02, 0.8, t + 0.09, 0.5, t + 0.15, 0],
          k.side(i % 2 ? 0.45 : -0.45),
        );
      });
      k.tone('sine', [0.86, 900, 0.9, 260], [0.86, 0, 0.862, 1, 0.93, 0]);
      k.tap(1500, 0.8, 0.86, 0.9, 0.04);
    },
    0.45,
  ],
  // a spring let go: every swing is smaller and a little faster than the one before
  wall: [
    (k) =>
      k.tone('triangle', [0, 150, 0.05, 250, 0.11, 150, 0.17, 220, 0.25, 180], [0, 0, 0.01, 0.9, 0.12, 0.6, 0.26, 0]),
    (k) => {
      const f = [0, 180];
      let t = 0;
      for (let i = 0; i < 13; i++) {
        t += 0.085 * 0.965 ** i;
        f.push(t, 180 * (i % 2 ? 1 / (1 + 0.55 * 0.8 ** i) : 1 + 0.9 * 0.8 ** i));
      }
      const g = [0, 0, 0.006, 0.9, 0.3, 0.5, 0.7, 0.22, t, 0];
      k.tone('triangle', f, g);
      k.tone('sawtooth', f.map((v, i) => (i % 2 ? v * 2 : v)), g.map((v, i) => (i % 2 ? v * 0.3 : v)), k.low(1800)); // prettier-ignore
      k.tone('sine', [0, 160, 0.1, 60], [0, 0, 0.003, 1.1, 0.14, 0]);
    },
    0.4,
  ],
  // three bells, hit by something in a hurry
  pinball: [
    (k) => k.bell(1175, 0, 0.8, 0.28),
    (k) => {
      const N = [880, 1175, 880, 1480, 1175, 1480, 1175];
      let t = 0;
      N.forEach((f, i) => {
        k.bell(f, t, 0.5, 0.3);
        k.tone('sine', [t, 210, t + 0.04, 110], [t, 0, t + 0.002, 0.5, t + 0.05, 0]);
        t += 0.115 * 0.88 ** i;
      });
      k.bell(1175, t, 0.62, 0.55);
      k.bell(1760, t, 0.4, 0.5);
    },
    0.4,
  ],
  // everything is sucked down a drain, and a cork comes out
  portal: [
    (k) => {
      k.tone('sine', [0, 330, 0.24, 70], [0, 0, 0.12, 0.5, 0.22, 1, 0.245, 0], k.bus, [17, 14]);
      k.noise('bandpass', [0, 1400, 0.24, 240], 2.2, [0, 0, 0.14, 0.6, 0.23, 1.3, 0.245, 0]);
    },
    (k) => {
      const s = 0.62,
        g = [0, 0, 0.2, 0.28, 0.5, 0.8, s - 0.02, 1, s, 0];
      // down and down, turning faster, and shut
      k.tone('sine', [0, 392, s, 49], g, k.bus, [9, 16]);
      k.tone('triangle', [0, 262, s, 41], g.map((v, i) => (i % 2 ? v * 0.7 : v)), k.low([0, 900, s, 260])); // prettier-ignore
      k.noise('bandpass', [0, 2100, s, 190], 1.8, [0, 0, 0.25, 0.5, s - 0.03, 1.7, s, 0]);
      cork(k, 0.74);
    },
    0.45,
    (k) => {
      // one gulp and out
      k.tone('sine', [0, 260, 0.09, 80], [0, 0, 0.07, 0.9, 0.095, 0]);
      k.noise('bandpass', [0, 1500, 0.09, 300], 2, [0, 0, 0.08, 1.2, 0.095, 0]);
      cork(k, 0.09);
    },
  ],
  // a ship's bell, old wood under it, then rubber
  anchor: [
    (k) => {
      ship(k, 0, 0.7, 0.5);
      k.tone('sawtooth', [0.06, 95, 0.3, 128], [0.06, 0, 0.1, 0.2, 0.3, 0], k.low(700, 5));
    },
    (k) => {
      ship(k, 0, 0.85, 0.75);
      ship(k, 0.2, 0.6, 0.7);
      // the creak: a row of tiny slips, closer and closer, never quite even
      let t = 0.16;
      for (let i = 0; i < 24; i++) {
        t += 0.03 - i * 0.0006 + ((i * 7) % 5) * 0.0022;
        k.noise('bandpass', 420 + i * 16 + ((i * 5) % 7) * 22, 7, [t, 0, t + 0.002, 1.5 * Math.sin(((i + 1) / 25) * Math.PI), t + 0.02, 0]); // prettier-ignore
      }
      twang(k, 0.88, 0.85);
    },
    0.5,
    (k) => twang(k, 0, 1),
  ],
  // wheels turning on the spot: a scrape that stops dead on a clack, and off the other way
  corner: [
    (k) => {
      k.hit('square', 330, 0, 0.5, 0.06, k.side(-0.7, k.low(2400)));
      k.hit('square', 495, 0.09, 0.5, 0.1, k.side(0.7, k.low(2800)));
    },
    (k) => {
      const l = k.side([0, -0.8, 0.34, -0.3, 0.36, 0.8]);
      k.noise('bandpass', [0, 900, 0.34, 2900], 3.5, [0, 0, 0.05, 0.9, 0.3, 1.3, 0.345, 0], l);
      k.tone('sawtooth', [0, 220, 0.34, 330], [0, 0, 0.05, 0.22, 0.3, 0.34, 0.345, 0], k.low([0, 1100, 0.34, 2200], 4, l)); // prettier-ignore
      for (const [f, t] of [
        [392, 0.38],
        [587, 0.52],
        [784, 0.66],
      ]) {
        k.hit('square', f, t, 0.34, t > 0.6 ? 0.42 : 0.1, k.side(0.6, k.low(2600)));
        k.tap(2200, 1.4, t, 0.9, 0.03);
      }
      k.tone('sine', [0.36, 170, 0.46, 60], [0.36, 0, 0.364, 1.1, 0.5, 0]);
    },
    0.3,
  ],
  // a hollow knock, and the same knock coming back from further off each time
  echo: [
    (k) => {
      for (const [t, v] of [
        [0, 0.9],
        [0.11, 0.35],
      ])
        k.hit('sine', [t, 620, t + 0.06, 430], t, v, 0.08);
    },
    (k) => {
      [1, 0.58, 0.34, 0.2, 0.12].forEach((v, i) => {
        const t = i * 0.2,
          to = k.side(i ? (i % 2 ? 0.75 : -0.75) : 0, k.low(4200 / (1 + i * 0.7)));
        k.hit('sine', [t, 540, t + 0.09, 270], t, v, 0.16, to);
        k.hit('triangle', [t, 1080, t + 0.05, 810], t, v * 0.45, 0.09, to);
        k.tap(1400, 1.1, t, v * 0.7, 0.035);
      });
    },
    0.75,
  ],
};
/** part: 'ready' or 'throw'. a: only for measuring, the parts of another sound output */
export function sigsound(id, part, { dist = 0, pan = 0, vol = 1 } = {}, a = parts()) {
  const s = SOUNDS[id];
  if (!a || !s) return null;
  const i = { ready: 0, end: 2 }[part] ?? 1,
    f = s[i === 2 ? 3 : i];
  if (!f) return null;
  const v = (LEVEL[id][i] * vol) / (1 + dist * 0.14); // the same falling off as a bounce
  if (v < 0.004) return null;
  const k = new Kit(a, v, pan, s[2]);
  f(k);
  return k;
}
