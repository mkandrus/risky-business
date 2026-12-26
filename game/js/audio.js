// All sound is made live, so every bounce answers what was hit, how hard, and how big the ball is.
import { clamp } from './util.js';
import { BALL_R } from './sim/state.js';
let A,
  main, // everything, for mute
  out, // the effects
  tunes, // the music
  wet,
  noiseBuf,
  muted = false,
  musicBus;
try {
  muted = localStorage.getItem('risky-mute') === '1';
} catch {}
/** 0 to 1, as the sliders stand */
const LEVEL = { music: 1, fx: 1 };
try {
  const l = JSON.parse(localStorage.getItem('risky-volume') || '{}');
  for (const k in LEVEL) if (l[k] >= 0 && l[k] <= 1) LEVEL[k] = l[k];
} catch {}
export const level = (k) => LEVEL[k];
/** the same as loudness: ears hear in steps, so half way along is a quarter of the power */
const gainOf = (k) => LEVEL[k] ** 2;
export function setLevel(k, v) {
  if (!(k in LEVEL) || !(v >= 0 && v <= 1)) return;
  LEVEL[k] = v;
  const g = k === 'music' ? tunes : out;
  if (g) g.gain.setTargetAtTime(gainOf(k), now(), 0.03);
  try {
    localStorage.setItem('risky-volume', JSON.stringify(LEVEL));
  } catch {}
}
/** for the few sounds that are not made here: 0 when muted, 1 as loud as they are */
export const loudness = () => (muted ? 0 : gainOf('fx'));
const now = () => A.currentTime;
export function start() {
  if (A) {
    A.resume();
    return;
  }
  A = new (window.AudioContext || window.webkitAudioContext)();
  main = A.createGain();
  main.gain.value = 0.9;
  out = A.createGain();
  out.gain.value = gainOf('fx');
  tunes = A.createGain();
  tunes.gain.value = gainOf('music');
  out.connect(main);
  tunes.connect(main);
  const c = A.createDynamicsCompressor();
  c.threshold.value = -14;
  c.ratio.value = 5;
  main.connect(c).connect(A.destination);
  noiseBuf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = A.createBuffer(2, A.sampleRate * 1.1, A.sampleRate);
  for (let k = 0; k < 2; k++) {
    const q = ir.getChannelData(k);
    for (let i = 0; i < q.length; i++) {
      const t = i / A.sampleRate;
      q[i] =
        (Math.random() * 2 - 1) * Math.exp(-t * 6.5) * (t < 0.012 ? 0 : 1) +
        (Math.abs(t - 0.031 - k * 0.006) < 0.0004 ? 0.7 : 0) +
        (Math.abs(t - 0.067 + k * 0.004) < 0.0004 ? 0.45 : 0);
    }
  }
  wet = A.createConvolver();
  wet.buffer = ir;
  const wg = A.createGain();
  wg.gain.value = 0.3;
  wet.connect(wg).connect(out);
  setMute(muted);
  ambience();
  beat();
  scene(night);
}
/** remembered on this device. Every button with data-mute says how it is, and a click on one changes it (main.js) */
export const setMute = (m) => {
  muted = m;
  try {
    if (m) localStorage.setItem('risky-mute', '1');
    else localStorage.removeItem('risky-mute');
  } catch {}
  globalThis.document?.querySelectorAll?.('[data-mute]').forEach((b) => (b.textContent = soundIs(b.dataset.mute)));
  if (main) main.gain.setTargetAtTime(m ? 0 : 0.9, now(), 0.05);
};
export const isMuted = () => muted;
/** for a button: 'On', or with its name in front: 'Sound: on' */
export const soundIs = (name) => (name ? `${name}: ${muted ? 'off' : 'on'}` : muted ? 'Off' : 'On');
/** true while the browser is holding the sound back */
export const waiting = () => A?.state === 'suspended';
/** how much is left of something somebody else does, so many metres away: all of it beside you, nothing beyond the end of the street */
export const faint = (dist) => {
  const t = clamp((dist - 8) / 27, 0, 1);
  return (1 - t * t * (3 - 2 * t)) / (1 + dist * 0.22);
};
/** how loud somebody else's ball is, where your own is 1.5 */
const WHISPER = 0.6;
let there = null; // while from() runs: where all of it comes from
/** make these sounds over there. dist: metres from the ears. pan: -1 left, 1 right. Far away they are quiet and dull, and then gone */
export function from(dist, pan, f) {
  const v = faint(dist) * 0.4;
  if (!A || v < 0.01) return;
  const was = there;
  there = { v, pan, dull: 9000 / (1 + dist * 0.25) };
  try {
    f();
  } finally {
    there = was;
  }
}
const place = (vol, pan) => {
  const g = A.createGain(),
    p = A.createStereoPanner();
  g.gain.value = vol * (there?.v ?? 1);
  p.pan.value = clamp(pan + (there?.pan ?? 0) * 0.8, -1, 1);
  if (there) {
    const l = A.createBiquadFilter();
    l.type = 'lowpass';
    l.frequency.value = there.dull;
    g.connect(l).connect(p);
  } else g.connect(p);
  p.connect(out);
  p.connect(wet);
  return g;
};
const ping = (d, f, a, t, type = 'sine', bend = 1, at = 0) => {
  const o = A.createOscillator(),
    g = A.createGain(),
    s = now() + at;
  o.type = type;
  o.frequency.setValueAtTime(f, s);
  if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f * bend, s + t);
  g.gain.setValueAtTime(0, s);
  g.gain.linearRampToValueAtTime(a, s + 0.0015);
  g.gain.exponentialRampToValueAtTime(0.0001, s + t);
  o.connect(g).connect(d);
  o.start(s);
  o.stop(s + t + 0.02);
};
const hiss = (d, f, q, a, t, type = 'bandpass', at = 0) => {
  const n = A.createBufferSource(),
    b = A.createBiquadFilter(),
    g = A.createGain(),
    s = now() + at;
  n.buffer = noiseBuf;
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  g.gain.setValueAtTime(a, s);
  g.gain.exponentialRampToValueAtTime(0.0001, s + t);
  n.connect(b).connect(g).connect(d);
  n.start(s, Math.random());
  n.stop(s + t + 0.02);
};
let murmured = 0;
/** somebody else's ball: a soft knock, whatever it hit. With eight people a railing that rings for everybody is all one hears, so no notes,
 *  nothing for small bounces, and never two at the same moment */
function murmur(v, r, dist, pan) {
  const vol = Math.pow(clamp(v / 14, 0.02, 1), 0.8) * WHISPER * faint(dist);
  if (v < 1.5 || vol < 0.004 || now() - murmured < 0.05) return;
  murmured = now();
  const d = place(vol, pan);
  ping(d, (300 * BALL_R) / r, 0.6, 0.05, 'sine', 0.6);
  hiss(d, 700, 0.7, 0.35, 0.03, 'lowpass');
}
/** theirs: the ball of somebody else in the room. It is only heard near where it bounces; your own you hear all the way */
export function bounce(tone, v, r, dist, pan, theirs = false) {
  if (!A) return;
  if (theirs) return murmur(v, r, dist, pan);
  const k = clamp(v / 14, 0.02, 1),
    vol = (Math.pow(k, 0.8) * 1.5) / (1 + dist * 0.14);
  if (vol < 0.004) return;
  const d = place(vol, pan),
    p = BALL_R / r,
    j = 0.97 + Math.random() * 0.06;
  ping(d, 340 * p * j * (1 + k * 0.25), 0.85, 0.075, 'sine', 0.55);
  ping(d, 860 * p * j, 0.28, 0.035, 'sine', 0.7);
  hiss(d, 2600, 0.8, 0.32 * k + 0.08, 0.018); // rubber
  if (tone === 'stone') hiss(d, 900, 1, 0.3, 0.03);
  if (tone === 'plaster') {
    ping(d, 150 * j, 0.5, 0.1, 'sine', 0.7);
    hiss(d, 520, 1, 0.4, 0.05);
  }
  if (tone === 'tin') {
    for (const f of [231, 387, 612, 943, 1420]) ping(d, f * j, 0.2, 0.28 + Math.random() * 0.25, 'triangle');
    hiss(d, 3400, 1.5, 0.5, 0.12);
  }
  if (tone === 'metal') for (const f of [713, 1490, 2380, 3720]) ping(d, f * j, 0.2, 0.55 + Math.random() * 0.5);
  // these two ring for seconds on many notes at once, so each note is quiet: together about as loud as your best catch, never clipping
  if (tone === 'bell') {
    const d = place(vol * 0.12, pan);
    for (const [f, a, t] of [
      [262, 0.5, 5],
      [524, 0.45, 4],
      [629, 0.4, 3.4],
      [786, 0.32, 2.8],
      [1048, 0.3, 2.2],
      [1572, 0.16, 1.4],
    ]) {
      ping(d, f, a * 1.6, t);
      ping(d, f * 1.003, a, t);
    }
  }
  if (tone === 'gong') {
    const d = place(vol * 0.13, pan);
    for (const [f, a, t] of [
      [98, 0.9, 6],
      [147, 0.6, 5],
      [196.5, 0.5, 4.4],
      [263, 0.4, 3.6],
      [349, 0.3, 3],
      [521, 0.16, 2],
    ]) {
      ping(d, f, a * 1.5, t, 'sine', 0.985);
      ping(d, f * 1.006, a, t);
    }
    hiss(d, 700, 0.6, 0.4, 0.3);
  }
  if (tone === 'wood') {
    ping(d, 245 * j, 0.7, 0.09, 'triangle', 0.85);
    ping(d, 520 * j, 0.3, 0.05);
  }
  if (tone === 'plastic') ping(d, 190 * j, 0.6, 0.12, 'triangle', 0.8);
  if (tone === 'cloth') hiss(d, 420, 0.7, 0.7, 0.09, 'lowpass');
  if (tone === 'glass') for (const f of [1900, 3100, 4700]) ping(d, f * j, 0.2, 0.25);
}
export const sfx = {
  /** a hand bell, two strokes, so far away */
  ding: (dist) => {
    if (!A || dist > 40) return;
    for (const wait of [0, 220])
      setTimeout(() => {
        const d = place(0.35 / (1 + dist * 0.12), 0);
        for (const [f, a, t] of [
          [1244, 1, 0.9],
          [2510, 0.5, 0.5],
          [3730, 0.25, 0.3],
        ])
          ping(d, f, a * 0.6, t);
      }, wait);
  },
  /** the 802: a short one and a long one, two notes each */
  honk: (dist) => {
    if (!A || dist > 45) return;
    const v = 0.16 / (1 + dist * 0.12),
      t0 = now() + 0.02;
    for (const [at, len] of [
      [0, 0.12],
      [0.2, 0.34],
    ])
      for (const f of [349, 440]) {
        const o = A.createOscillator(),
          e = A.createGain(),
          lp = A.createBiquadFilter();
        o.type = 'sawtooth';
        o.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.value = 1500;
        e.gain.setValueAtTime(0, t0 + at);
        e.gain.linearRampToValueAtTime(v, t0 + at + 0.02);
        e.gain.setValueAtTime(v, t0 + at + len);
        e.gain.linearRampToValueAtTime(0, t0 + at + len + 0.06);
        o.connect(lp).connect(e).connect(out);
        o.start(t0 + at);
        o.stop(t0 + at + len + 0.1);
      }
  },
  throw: (k) => {
    if (!A) return;
    const d = place(0.25 + k * 0.4, 0);
    hiss(d, 700 + k * 900, 0.7, 0.5, 0.16 + k * 0.06);
  },
  catch: (g = 1) => {
    if (!A) return;
    const d = place(1.15, 0);
    hiss(d, 850, 0.7, 1.1, 0.05, 'lowpass');
    ping(d, 185, 1, 0.09, 'sine', 0.5);
    hiss(d, 2400, 0.6, 0.6, 0.028);
    hiss(d, 1300, 1.4, 0.5, 0.06, 'bandpass', 0.004);
    if (g === 2) {
      ping(d, 1318, 0.22, 0.3, 'triangle', 1, 0.03);
      ping(d, 1976, 0.16, 0.35, 'triangle', 1, 0.06);
    }
  },
  reach: () => {
    if (!A) return;
    const d = place(0.2, 0);
    hiss(d, 1700, 0.8, 0.55, 0.07);
    ping(d, 640, 0.22, 0.035, 'triangle', 1.35);
  },
  plip: (v = 0.6) => {
    if (!A) return;
    const d = place(0.5 * v, Math.random() - 0.5);
    ping(d, 620, 0.7, 0.1, 'sine', 2.3);
    ping(d, 980, 0.4, 0.08, 'sine', 1.9, 0.09);
  },
  gull: () => {
    if (!A) return;
    const d = place(0.22, 0.2);
    for (let i = 0; i < 4; i++) {
      ping(d, 980 + Math.random() * 160, 0.5, 0.2, 'sawtooth', 0.7, i * 0.2);
    }
  },
  note: (i) => {
    if (!A) return;
    const d = place(0.42, 0),
      n = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, Math.max(0, i))],
      f = 523.25 * 2 ** (n / 12);
    ping(d, f, 0.55, 0.5, 'triangle');
    ping(d, f * 2, 0.25, 0.35);
    ping(d, f * 3, 0.1, 0.2);
    hiss(d, 6000, 0.8, 0.15, 0.05);
  },
  line: () => {
    if (!A) return;
    ping(place(0.1, 0), 1320, 0.5, 0.05);
  },
  green: () => {
    if (!A) return;
    const d = place(0.2, 0);
    ping(d, 1760, 0.5, 0.05, 'triangle');
    ping(d, 2640, 0.3, 0.04);
  },
  pure: () => {
    if (!A) return;
    const d = place(0.34, 0);
    ping(d, 1046, 0.5, 0.28, 'triangle');
    ping(d, 1568, 0.4, 0.34, 'triangle', 1, 0.03);
    ping(d, 2093, 0.3, 0.4, 'sine', 1, 0.06);
  },
  dare: () => {
    if (!A) return;
    const d = place(0.3, 0);
    ping(d, 392, 0.5, 0.1, 'square');
    ping(d, 587, 0.5, 0.16, 'square', 1, 0.09);
  },
  splash: (dist, pan) => {
    if (!A) return;
    const d = place(1 / (1 + dist * 0.05), pan);
    hiss(d, 900, 0.5, 0.9, 0.5);
    hiss(d, 2600, 0.5, 0.5, 0.8, 'bandpass', 0.05);
    ping(d, 420, 0.5, 0.18, 'sine', 2.4, 0.04);
  },
  crank: () => {
    if (!A) return;
    const d = place(0.5, 0);
    ping(d, 900 + Math.random() * 200, 0.4, 0.03, 'square');
    hiss(d, 2400, 2, 0.6, 0.02);
  },
  coin: () => {
    if (!A) return;
    const d = place(0.5, 0);
    ping(d, 2093, 0.4, 0.5);
    ping(d, 3136, 0.35, 0.6, 'sine', 1, 0.06);
  },
  land: (r) => {
    if (!A) return;
    const d = place(0.38, 0);
    [0, 4, 7, 11, 14]
      .slice(0, 2 + Math.min(3, (r / 3) | 0))
      .forEach((n, i) => ping(d, 392 * 2 ** (n / 12), 0.4, 0.5, 'triangle', 1, i * 0.055));
    hiss(d, 5000, 0.7, 0.22, 0.3);
  },
  bail: () => {
    if (!A) return;
    const d = place(0.34, 0);
    ping(d, 220, 0.6, 0.35, 'sawtooth', 0.55);
    ping(d, 165, 0.5, 0.45, 'triangle', 0.6, 0.1);
  },
  tick: () => {
    if (!A) return;
    ping(place(0.18, 0), 1500, 0.5, 0.03, 'square');
  },
  tape: () => {
    if (!A) return;
    const d = place(0.35, 0);
    hiss(d, 1800, 0.5, 0.7, 0.25);
    ping(d, 300, 0.3, 0.22, 'sawtooth', 3);
  },
  letter: () => {
    if (!A) return;
    const d = place(0.5, 0);
    hiss(d, 1200, 0.4, 0.9, 0.22);
    hiss(d, 4200, 0.8, 0.5, 0.28);
  },
  step: (k) => {
    if (!A) return;
    const d = place(0.1 + 0.07 * k, (Math.random() - 0.5) * 0.2);
    hiss(d, 500 + Math.random() * 300, 0.9, 0.8, 0.045);
  },
};
function ambience() {
  const mk = (f, q, a, lf, dp) => {
    const n = A.createBufferSource(),
      b = A.createBiquadFilter(),
      g = A.createGain(),
      l = A.createOscillator(),
      lg = A.createGain();
    n.buffer = noiseBuf;
    n.loop = true;
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.value = a;
    l.frequency.value = lf;
    lg.gain.value = a * dp;
    l.connect(lg).connect(g.gain);
    n.connect(b).connect(g).connect(out);
    n.start();
    l.start();
  };
  mk(240, 0.5, 0.035, 0.09, 0.6);
  mk(620, 0.4, 0.018, 0.05, 0.7);
  const gull = () => {
    if (!night && !muted && document.visibilityState === 'visible') {
      const d = place(0.05 + Math.random() * 0.05, Math.random() * 1.6 - 0.8),
        n = 2 + ((Math.random() * 4) | 0);
      for (let i = 0; i < n; i++) {
        ping(d, 1150 + Math.random() * 120, 0.5, 0.26, 'sawtooth', 0.72, i * 0.3);
        ping(d, 1720, 0.3, 0.22, 'triangle', 0.75, i * 0.3);
      }
    }
    setTimeout(gull, 7000 + Math.random() * 16000);
  };
  setTimeout(gull, 4000);
}
let night = 0,
  cr; /** gulls by day; crickets, a hum and a lower key at night */
export function scene(n) {
  night = n ? 1 : 0;
  if (!A) return;
  if (night && !cr) {
    cr = A.createGain();
    cr.gain.value = 0;
    cr.connect(out);
    for (const [f, r, p] of [
      [4300, 17, -0.6],
      [4750, 21, 0.5],
      [3900, 13, 0.1],
    ]) {
      const o = A.createOscillator(),
        g = A.createGain(),
        l = A.createOscillator(),
        lg = A.createGain(),
        pn = A.createStereoPanner();
      o.frequency.value = f;
      g.gain.value = 0.5;
      l.type = 'square';
      l.frequency.value = r;
      lg.gain.value = 0.5;
      pn.pan.value = p;
      l.connect(lg).connect(g.gain);
      o.connect(g).connect(pn).connect(cr);
      o.start();
      l.start();
    }
    const h = A.createOscillator(),
      hg = A.createGain();
    h.type = 'sawtooth';
    h.frequency.value = 100;
    hg.gain.value = 0.6;
    const lp = A.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    h.connect(lp).connect(hg).connect(cr);
    h.start();
  }
  if (cr) cr.gain.setTargetAtTime(night ? 0.012 : 0, now(), 0.5);
}
let busN, busG;
export function engine(dist, pan) {
  if (!A) return;
  if (!busN) {
    busN = A.createOscillator();
    busN.type = 'sawtooth';
    busN.frequency.value = 74;
    const h = A.createOscillator();
    h.type = 'triangle';
    h.frequency.value = 311;
    const f = A.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    busG = A.createGain();
    busG.gain.value = 0;
    busG.p = A.createStereoPanner();
    busN.connect(f);
    const hg = A.createGain();
    hg.gain.value = 0.3;
    h.connect(hg).connect(f);
    f.connect(busG).connect(busG.p).connect(out);
    busN.start();
    h.start();
  }
  busG.gain.setTargetAtTime(dist > 60 ? 0 : 0.22 / (1 + dist * 0.22), now(), 0.1);
  busG.p.pan.setTargetAtTime(clamp(pan, -1, 1), now(), 0.1);
}
let tn;
export function tension(p, g) {
  if (!A) return;
  if (!tn) {
    const o = A.createOscillator(),
      n = A.createBufferSource(),
      f = A.createBiquadFilter(),
      v = A.createGain();
    o.type = 'triangle';
    n.buffer = noiseBuf;
    n.loop = true;
    f.type = 'bandpass';
    f.Q.value = 3.5;
    v.gain.value = 0;
    const og = A.createGain();
    og.gain.value = 0.3;
    o.connect(og).connect(v);
    n.connect(f).connect(v);
    v.connect(out);
    o.start();
    n.start();
    tn = { o, f, v };
  }
  const t = now();
  if (p < 0) {
    tn.v.gain.setTargetAtTime(0, t, 0.02);
    return;
  }
  tn.v.gain.setTargetAtTime(0.035 + p * 0.05, t, 0.03);
  tn.o.frequency.setTargetAtTime((g ? 330 : 220) * 2 ** (p * 0.9), t, 0.02);
  tn.f.frequency.setTargetAtTime(400 + p * 2600, t, 0.02);
}
let heatF, heatG;
export function heat(h) {
  if (heatF) {
    heatF.frequency.setTargetAtTime(2600 + h * 9000, now(), 0.3);
    heatG.gain.setTargetAtTime(1 + h * 0.7, now(), 0.3);
  }
}
// the boombox: a lazy tape loop
export function boombox(vol, pan) {
  if (musicBus) {
    musicBus.gain.setTargetAtTime(vol, now(), 0.15);
    musicBus.p.pan.setTargetAtTime(clamp(pan, -1, 1), now(), 0.15);
  }
}
function beat() {
  musicBus = A.createGain();
  musicBus.gain.value = 0.12;
  musicBus.p = A.createStereoPanner();
  const lp = A.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2600;
  heatF = lp;
  heatG = A.createGain();
  const hp = A.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 95;
  lp.connect(hp).connect(heatG).connect(musicBus).connect(musicBus.p).connect(tunes);
  const bpm = 84,
    s16 = 60 / bpm / 4;
  let n = 0,
    t = now() + 0.2;
  const ch = [
      [57, 60, 64, 67, 71],
      [62, 65, 69, 72, 76],
      [55, 59, 62, 65, 69],
      [60, 64, 67, 71, 74],
    ],
    bass = [45, 50, 43, 48],
    f = (m) => 440 * 2 ** ((m - 69 - (night ? 3 : 0)) / 12),
    mel = [76, 0, 79, 76, 74, 0, 72, 0, 74, 72, 0, 69, 0, 0, 67, 69];
  const v = (type, fr, a, len, at, det = 0) => {
    const o = A.createOscillator(),
      g = A.createGain();
    o.type = type;
    o.frequency.value = fr;
    o.detune.value = det + Math.sin(at * 2.1) * 9;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(a, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, at + len);
    o.connect(g).connect(lp);
    o.start(at);
    o.stop(at + len + 0.02);
  };
  const nz = (fr, a, len, at, ty = 'highpass') => {
    const s = A.createBufferSource(),
      b = A.createBiquadFilter(),
      g = A.createGain();
    s.buffer = noiseBuf;
    b.type = ty;
    b.frequency.value = fr;
    g.gain.setValueAtTime(a, at);
    g.gain.exponentialRampToValueAtTime(0.0008, at + len);
    s.connect(b).connect(g).connect(lp);
    s.start(at, Math.random());
    s.stop(at + len + 0.02);
  };
  setInterval(() => {
    if (!A || A.state !== 'running') return;
    if (t < now()) t = now() + 0.05;
    while (t < now() + 0.25) {
      const s = n % 16,
        bar = ((n / 16) | 0) % 4,
        at = t + (s % 2 ? s16 * 0.22 : 0);
      if (s === 0 || s === 7 || s === 10) {
        const o = A.createOscillator(),
          g = A.createGain();
        o.frequency.setValueAtTime(130, at);
        o.frequency.exponentialRampToValueAtTime(46, at + 0.1);
        g.gain.setValueAtTime(0.95, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.24);
        o.connect(g).connect(lp);
        o.start(at);
        o.stop(at + 0.26);
      }
      if (s === 4 || s === 12) {
        nz(1500, 0.5, 0.15, at, 'bandpass');
        v('triangle', 190, 0.3, 0.09, at);
      }
      if (s % 2 === 0) nz(7000, s % 4 ? 0.13 : 0.07, 0.04, at);
      if (s === 0 || s === 6)
        ch[bar].forEach((m, i) => {
          v('sine', f(m), 0.11, s ? 0.5 : 0.95, at + i * 0.012);
          v('triangle', f(m), 0.045, s ? 0.3 : 0.6, at + i * 0.012, 6);
        });
      if (s === 0 || s === 3 || s === 10) v('triangle', f(bass[bar]), 0.5, 0.3, at);
      if (((n / 64) | 0) % 2 && mel[s]) v('sine', f(mel[(s + bar * 3) % 16] || 72), 0.1, 0.32, at);
      n++;
      t += s16;
    }
  }, 90);
}
/** for things that make their own music, like the ball machine. duck(k, t): turn the street down to k over t seconds */
export const rig = () =>
  A
    ? {
        A,
        out,
        wet,
        noise: noiseBuf,
        duck: (k, t) => {
          if (!heatG) return;
          heatG.gain.cancelScheduledValues(now());
          heatG.gain.setTargetAtTime(k, now(), t / 3);
        },
      }
    : null;
/** for effects that make their own sounds (throwfx/sound.js): the parts everything here is made of, or null before the first click */
export const parts = () => (A ? { A, out, wet, now, place, ping, hiss, noise: noiseBuf } : null);
