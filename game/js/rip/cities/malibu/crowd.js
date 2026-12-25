// People a long way down the beach: a few flat shapes each, nobody one could ever walk up to. They make the sand look as long as it is.
import { dice, tone } from '../kit/draw.js';
const { PI, sin, cos } = Math;
const SKIN = ['#e9b78f', '#c98a60', '#8f5a42', '#f0c8a4', '#a9704e'],
  HAIR = ['#3a2a34', '#6b4636', '#2b2338', '#b98a52', '#8a8088'],
  WEAR = ['#e8543c', '#2f8fa0', '#ffc93f', '#f4efe2', '#3f5fa8', '#ec7f9a', '#5fae7f', '#f08a4a'];
/** pose: 'stand' 'walk' 'sit' 'reach' (both arms up, at the net) 'wade' (to the knees in water) */
export function person(out, x, y, z, yaw, pose, seed, k = 1) {
  const r = dice(seed * 7 + 3),
    h = r.in(1.05, 1.18) * k * (r() < 0.25 ? 0.72 : 1),
    skin = r.of(SKIN),
    a = r.of(WEAR),
    b = tone(r.of(WEAR), -0.2),
    far = Math.hypot(x, z) > 46, // a few pixels high: fewer sides, no trouser legs
    W = (c) => ({ m: 'thin', c, s: null, seg: far ? 3 : 4, open: 1 }),
    sit = pose === 'sit',
    y0 = sit ? -0.62 * h : pose === 'wade' ? -0.35 : 0;
  out.in(x, y, z, yaw, (q) => {
    const s = pose === 'walk' ? 0.2 : 0.02;
    if (sit) for (const e of [-1, 1]) q.rod([e * 0.09, 0.12, 0], [e * 0.11, 0.16, 0.62 * h], 0.065, W(e > 0 ? b : tone(b, -0.1)));
    else for (const e of [-1, 1]) q.rod([e * 0.08, y0, e * s * h], [e * 0.07, y0 + 0.78 * h, 0], 0.055, { ...W(far ? b : skin), r2: 0.08 }), far || q.rod([e * 0.075, y0 + 0.46 * h, e * s * 0.4 * h], [e * 0.07, y0 + 0.8 * h, 0], 0.09, W(b)); // prettier-ignore
    q.rod([0, y0 + 0.74 * h, 0], [0, y0 + 1.24 * h, 0.02], 0.13, { ...W(a), r2: 0.16, seg: far ? 4 : 5 });
    for (const e of [-1, 1]) {
      const up = pose === 'reach' ? 0.5 : -0.42;
      q.rod([e * 0.17, y0 + 1.2 * h, 0], [e * (0.27 + 0.03 * cos(seed)), y0 + (1.2 + up) * h, e * s * -1.2 + (pose === 'reach' ? 0.16 : 0.03)], 0.04, W(skin)); // prettier-ignore
    }
    q.ball([0, y0 + 1.42 * h, 0.03], 0.115 * (h > 0.9 ? 1 : 1.12), { ...W(skin), seg: far ? 4 : 5, rings: far ? 3 : 4 });
    q.ball([0, y0 + 1.46 * h, -0.015], 0.125 * (h > 0.9 ? 1 : 1.12), { ...W(r.of(HAIR)), seg: far ? 4 : 5, rings: 3 });
  });
}
/** L: [x, z, yaw, pose]. at(x, z) how high the sand is there */
export const crowd = (out, L, at, k = 1) => L.forEach(([x, z, yaw, pose], i) => person(out, x, at(x, z), z, yaw, pose, i + ((x * 3) | 0), k)); // prettier-ignore
/** two sides at a net that runs from north to south at x, somebody waits, somebody jumps */
export const players = (x, z, seed) => [[x - 1.6, z - 1, PI / 2, seed % 2 ? 'reach' : 'stand'], [x - 3.2, z + 1.4, PI / 2, 'walk'], [x + 1.5, z - 0.4, -PI / 2, seed % 2 ? 'stand' : 'reach'], [x + 3.4, z + 1 + sin(seed), -PI / 2, 'walk']]; // prettier-ignore
