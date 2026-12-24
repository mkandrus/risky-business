// What a dog says. Made here, nothing recorded. vol 0..1, pan -1..1, high: 1 an ordinary dog, more for a small one
import { parts } from '../audio.js';
function voice(vol, pan, from, to, time, type, breath) {
  const s = parts();
  if (!s) return;
  const { A } = s,
    t = s.now(),
    o = A.createOscillator(),
    throat = A.createBiquadFilter(),
    g = A.createGain(),
    out = s.place(vol, pan);
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(from * 1.25, t + time * 0.25);
  o.frequency.exponentialRampToValueAtTime(to, t + time);
  throat.type = 'bandpass';
  throat.Q.value = 1.4;
  throat.frequency.setValueAtTime(from * 2.2, t);
  throat.frequency.exponentialRampToValueAtTime(from * 3.6, t + time * 0.3);
  throat.frequency.exponentialRampToValueAtTime(from * 1.6, t + time);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.7, t + time * 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(throat).connect(g).connect(out);
  o.start(t);
  o.stop(t + time + 0.02);
  if (breath) s.hiss(out, from * 4, 0.8, breath, time * 0.8);
}
export const bark = (vol, pan, high) => voice(vol, pan, 300 * high, 170 * high, 0.15, 'sawtooth', 0.25);
export const huff = (vol, pan, high) => voice(vol, pan, 190 * high, 120 * high, 0.12, 'triangle', 0.35);
export const whine = (vol, pan, high) => voice(vol * 0.5, pan, 720 * high, 520 * high, 0.45, 'sine', 0);
