// The music of a throw. Every bounce is the next note of a scale, so a long shot plays a tune that wants to end, and the catch ends it.
import { parts } from '../audio.js';
import { clamp } from '../util.js';
const ROOT = 196, // G: the same key as the old "landed it" jingle and friendly to the boombox
  SCALE = [0, 4, 7, 9, 12, 16, 19, 21, 24, 28],
  hz = (n) => ROOT * 2 ** (n / 12);
export class Sound {
  /** parts: where to play. Only the recorder (tools/scenes/throwfx-sound.mjs) passes another */
  constructor(from = parts) {
    this.parts = from;
    this.q = 0;
  }
  /** winding up. The steady tone is audio.js's tension(); this adds a tick at each quarter and a bright one at the top */
  charge(p) {
    const a = this.parts();
    if (!a) return;
    const q = p < 0 ? 0 : Math.min(4, Math.floor(p * 4 + 1e-4));
    if (q > this.q) {
      const d = a.place(0.16 + q * 0.05, 0);
      if (q < 4) {
        a.ping(d, hz([0, 7, 12, 16][q]) * 2, 0.55, 0.07, 'triangle');
        a.hiss(d, 1800 + q * 900, 1.2, 0.25, 0.03);
      } else {
        a.ping(d, hz(24) * 2, 0.6, 0.35, 'triangle');
        a.ping(d, hz(31) * 2, 0.35, 0.45, 'sine', 1, 0.02);
        a.hiss(d, 6200, 0.7, 0.5, 0.14, 'highpass');
      }
    }
    this.q = q;
  }
  /** the paint is in the green: two quick notes that say yes. Brighter when it makes a called shot */
  zone(called) {
    const a = this.parts();
    if (!a) return;
    const d = a.place(called ? 0.3 : 0.17, 0);
    a.ping(d, hz(19) * 2, 0.6, 0.09, 'triangle');
    a.ping(d, hz(called ? 28 : 24) * 2, 0.6, 0.2, 'triangle', 1, 0.055);
  }
  /** special balls. Each trick is two or three sounds at most, and none of them is a note of the bounce scale out of tune */
  ability(what, n = 1) {
    const a = this.parts();
    if (!a) return;
    const d = a.place(0.3, 0);
    if (what === 'turn') a.hiss(d, 700, 1.4, 0.7, 0.3, 'bandpass'), a.ping(d, hz(7), 0.5, 0.3, 'triangle', 2);
    else if (what === 'grab') a.hiss(d, 420, 0.7, 1, 0.12, 'lowpass'), a.ping(d, 120, 0.8, 0.16, 'sine', 0.5);
    else if (what === 'release') a.ping(d, 180, 0.7, 0.14, 'triangle', 2.6), a.hiss(d, 1500, 1, 0.4, 0.06);
    else if (what === 'float') a.hiss(d, 520, 0.5, 0.5, 0.5, 'bandpass');
    else if (what === 'drop') a.ping(d, hz(4) * 2, 0.35, 0.16, 'sine', 0.6);
    else if (what === 'boost')
      for (let i = 0; i < n; i++) a.ping(d, hz([12, 16, 19][i]) * 2, 0.4, 0.12, 'sawtooth', 1.25, i * 0.045);
    else if (what === 'hang') a.ping(d, hz(24) * 2, 0.5, 0.07, 'triangle', 1.3);
    else if (what === 'slam') a.hiss(d, 2400, 0.6, 0.8, 0.2), a.ping(d, 420, 0.6, 0.2, 'triangle', 0.3);
    else if (what === 'impact')
      a.ping(a.place(0.6, 0), 70, 1.2, 0.4, 'sine', 0.5), a.hiss(d, 300, 0.7, 1, 0.2, 'lowpass');
    else if (what === 'hop')
      a.ping(d, hz(0) * 2, 0.7, 0.2, 'triangle', 2.2), a.ping(d, hz(12) * 2, 0.4, 0.2, 'sine', 1.5, 0.05);
    else if (what === 'pull') a.ping(d, 90, 0.7, 0.45, 'sawtooth', 2), a.ping(d, 91.5, 0.5, 0.45, 'sawtooth', 2);
    else if (what === 'mirror')
      a.ping(d, hz(31) * 2, 0.6, 0.5, 'sine'), a.ping(d, hz(36) * 2, 0.3, 0.6, 'sine', 1, 0.03);
    else if (what === 'crack')
      for (let i = 0; i < 4; i++) a.ping(d, 2300 + i * 760, 0.35, 0.1, 'triangle', 0.8, i * 0.028);
  }
  /** the meter is full: a rising pair, once */
  sigReady() {
    const a = this.parts();
    if (!a) return;
    const d = a.place(0.26, 0);
    a.ping(d, hz(12) * 2, 0.5, 0.2, 'triangle');
    a.ping(d, hz(19) * 2, 0.5, 0.4, 'triangle', 1, 0.09);
  }
  /** hands on nothing: a short breath, up for too early, down for too late */
  whiff(why) {
    const a = this.parts();
    if (!a) return;
    const d = a.place(0.22, 0),
      up = why === 'early';
    a.hiss(d, 1300, 0.8, 0.5, 0.09);
    a.ping(d, hz(up ? 7 : 4) * 2, 0.4, 0.13, 'triangle', up ? 1.3 : 0.7);
  }
  release(v, tier) {
    const a = this.parts();
    if (!a) return;
    const k = clamp(v / 17),
      d = a.place(0.32 + 0.3 * k, 0);
    // the arm, then the crack of it
    a.hiss(d, 500 + 700 * k, 0.6, 0.6, 0.2);
    a.hiss(d, 2600 + 2200 * k, 0.9, 0.5 * k + 0.1, 0.08, 'bandpass', 0.02);
    a.ping(d, 150 + 90 * k, 0.6, 0.11, 'sine', 0.4);
    if (tier > 1) {
      a.ping(d, 82, 1.1, 0.5, 'sine', 0.6);
      a.hiss(d, 260, 0.8, 0.9, 0.22, 'lowpass');
    }
  }
  /** n: which bounce, from 1. good: 0 just a bounce, 1 what was called, 2 the last thing called */
  bounce(n, v, good, dist, pan, mine) {
    const a = this.parts();
    if (!a) return;
    const i = Math.min(SCALE.length - 1, n - 1),
      f = hz(SCALE[i]) * 2,
      vol =
        ((mine ? 0.2 : 0.09) + Math.min(5, n) * 0.022 + good * 0.1) *
        clamp(0.35 + v / 14) *
        clamp(1.25 - dist / 45, 0.3, 1),
      d = a.place(vol, pan);
    a.ping(d, f, 0.9, 0.34 + 0.05 * n, 'triangle');
    a.ping(d, f * 4.02, 0.3, 0.07);
    if (n > 2) a.ping(d, f * 1.4983, 0.35, 0.3, 'triangle', 1, 0.012);
    if (n > 4 || good === 2) a.ping(d, f * 2, 0.4, 0.5, 'sine', 1, 0.03);
    if (good) {
      a.ping(d, f * 1.2599, 0.5, 0.45, 'triangle', 1, 0.045);
      a.ping(d, f * 1.4983, 0.5, 0.55, 'triangle', 1, 0.09);
      a.hiss(d, 5200, 0.7, 0.35, 0.1);
      a.ping(d, 98, 1, 0.22, 'sine', 0.5);
    }
  }
  /** the moment the ring touches */
  ready() {
    const a = this.parts();
    if (a) a.ping(a.place(0.13, 0), hz(31) * 2, 0.6, 0.05, 'triangle');
  }
  /** g: 0 snatched, 1 clean, 2 perfect. n: bounces before it. Lands on the root of the tune the bounces were playing */
  caught(g, n, tier) {
    const a = this.parts();
    if (!a) return;
    const d = a.place(0.42 + 0.12 * g + 0.08 * tier, 0),
      b = a.place(0.8, 0);
    a.ping(b, 105, 1.1, 0.2 + 0.05 * tier, 'sine', 0.42);
    a.hiss(b, 1500, 0.6, 0.9, 0.045);
    a.hiss(b, 3600, 0.8, 0.5 + 0.2 * g, 0.09, 'bandpass', 0.006);
    const top = Math.min(3, 1 + g + (n > 2 ? 1 : 0));
    [0, 7, 12, 16, 19, 24].slice(0, 3 + top).forEach((s, i) => {
      a.ping(d, hz(s) * 2, 0.34, 0.55 + 0.25 * g, 'triangle', 1, i * 0.012);
      a.ping(d, hz(s) * 2.006, 0.14, 0.7, 'sine', 1, i * 0.012);
    });
    if (tier > 1)
      for (let i = 0; i < 5; i++) a.ping(d, hz([24, 28, 31, 36, 40][i]) * 2, 0.16, 0.5, 'sine', 1, 0.08 + i * 0.045);
  }
  /** air going out of it */
  miss() {
    const a = this.parts();
    if (!a) return;
    const d = a.place(0.3, 0);
    a.ping(d, 330, 0.5, 0.42, 'triangle', 0.42);
    a.ping(d, 333, 0.2, 0.42, 'sawtooth', 0.42);
    a.hiss(d, 900, 0.8, 0.5, 0.4, 'bandpass', 0.05);
    a.ping(d, 131, 0.7, 0.14, 'sine', 0.7, 0.44);
  }
  fumble() {
    const a = this.parts();
    if (!a) return;
    const d = a.place(0.34, 0);
    a.ping(d, hz(11) * 2, 0.5, 0.09, 'triangle', 1.1);
    a.ping(d, hz(13) * 2, 0.5, 0.13, 'triangle', 1.25, 0.08);
    a.hiss(d, 1900, 1, 0.5, 0.05);
  }
  /** a stroke across the sky */
  sweep(tier) {
    const a = this.parts();
    if (!a) return;
    const d = a.place(0.5, 0);
    a.hiss(d, 900, 0.5, 0.7, 0.3, 'bandpass');
    a.hiss(d, 3800, 0.6, 0.35, 0.24, 'bandpass', 0.05);
    a.ping(d, 74, 1.2, 0.55, 'sine', 0.7, 0.03);
    if (tier > 2) a.ping(d, 111, 0.8, 0.5, 'sine', 0.7, 0.16);
  }
}
