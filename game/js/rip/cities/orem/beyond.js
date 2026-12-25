// What one sees through the window of the food court and through the doors: the parking lot in the snow, firs, and right behind it the long
// mountain with the afternoon on it. All of it `glow`, in the colours of that hour.
import { rect, disc, dice, mix } from '../kit/draw.js';
import { C } from './look.js';
const { round } = Math,
  G = (out, pts, c) => out.poly(pts, { m: 'glow', c, s: null, two: 1 });
/**
 * Timpanogos: a long massive ridge with several tops, close behind the town. It is one folded sheet of land: spurs come down towards you from
 * every top, gullies lie between them, belts of rock run across. The afternoon sun stands to the right: snow in five colours, by how a piece lies to it.
 * x to the right, y up, in metres: the line of the ridge
 */
const TIMP = [[-280, 26], [-196, 40], [-172, 37], [-140, 55], [-118, 50], [-92, 68], [-72, 62], [-44, 84], [-30, 78], [-12, 93], [6, 82], [24, 85], [44, 70], [66, 75], [86, 58], [112, 62], [140, 44], [172, 48], [200, 32], [280, 28]]; // prettier-ignore
const LIT = ['#8f8bcb', '#b1b1e2', '#d5cfec', '#ffe7cb', '#fffaf0'],
  ROCK = ['#7b70ac', '#9185b8', '#b295ac', '#d3a392', '#e6b99c'],
  OAK = ['#6f639f', '#85719f', '#a07c98', '#bd8b84', '#d3a088'];
const ridge = (out) => {
  const r = dice(23),
    line = (x) => {
      const k = Math.max(
          1,
          TIMP.findIndex((p) => p[0] >= x),
        ),
        [a, b] = [TIMP[k - 1], TIMP[k]];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    },
    NU = 58,
    NV = 11,
    tri = (t) => 1 - 4 * Math.abs(t - Math.floor(t) - 0.5), // -1 in a gully, 1 on a spur
    land = (u, v) => {
      const x = -260 + (520 * u) / NU,
        t = v / NV,
        // the spurs lean, and are not all as far apart
        w = (x + 9 * Math.sin(x * 0.03) + t * 22 * Math.sin(x * 0.021 + 1)) / 52,
        spur = tri(w) + 0.4 * t * tri(w * 2.3 + 0.3),
        y = line(x) * 1.2 * (1 - t) ** 1.35 + spur * 12 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8 * (0.5 + line(x) / 130) - 7 * t, // prettier-ignore
        j = v ? 1 : 0;
      return [x + (r() - 0.5) * 3.4 * j, y + (r() - 0.5) * 2.6 * j, -262 + 128 * t + (spur * 6 + (r() - 0.5) * 3) * j];
    },
    P = Array.from({ length: NV + 1 }, (_, v) => Array.from({ length: NU + 1 }, (_, u) => land(u, v))),
    sun = [0.6, 0.5, 0.62],
    paint = (a, b, c) => {
      const [p, q] = [b, c].map((k) => k.map((n, i) => n - a[i])),
        n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
        l = Math.hypot(...n) * (n[2] < 0 ? -1 : 1) || 1,
        s = (n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]) / l,
        y = (a[1] + b[1] + c[1]) / 3,
        x = (a[0] + b[0] + c[0]) / 3,
        i = s < 0.34 ? 0 : s < 0.54 ? 1 : s < 0.7 ? 2 : s < 0.88 ? 3 : 4,
        // belts of rock, a little wavy, broken by the gullies; oak brush at the foot
        b0 = (y + 3 * Math.sin(x * 0.05) + 60) % 17,
        kind = y < 9 + 3 * Math.sin(x * 0.11) ? OAK : b0 < 4.6 && y < 88 && r() > 0.24 ? ROCK : LIT;
      G(out, [a, b, c], kind[i]);
    };
  for (let v = 0; v < NV; v++)
    for (let u = 0; u < NU; u++) {
      const [a, b, c, d] = [P[v][u], P[v][u + 1], P[v + 1][u + 1], P[v + 1][u]];
      if ((u + v) % 2) paint(a, b, c), paint(a, c, d);
      else paint(a, b, d), paint(b, c, d);
    }
};
const fir = (out, x, z, h, c, snow = C.snow2) => {
  for (let i = 0; i < 3; i++) {
    const y = h * (0.12 + i * 0.27),
      w = h * (0.24 - i * 0.055);
    G(out, [[x - w, y, z + i * 0.02], [x + w, y, z + i * 0.02], [x, y + h * 0.42, z + i * 0.02]], c); // prettier-ignore
    G(out, [[x - w * 0.55, y + h * 0.19, z + i * 0.02 + 0.01], [x - w * 0.02, y + h * 0.13, z + i * 0.02 + 0.01], [x, y + h * 0.42, z + i * 0.02 + 0.01]], snow); // prettier-ignore
  }
  G(out, [[x - h * 0.02, 0, z - 0.02], [x + h * 0.02, 0, z - 0.02], [x + h * 0.02, h * 0.15, z - 0.02], [x - h * 0.02, h * 0.15, z - 0.02]], '#5a3f6a'); // prettier-ignore
};
const lamp = (out, x, z, h = 5) => {
  G(out, [[x - 0.05, 0, z], [x + 0.05, 0, z], [x + 0.05, h, z], [x - 0.05, h, z]], '#4a3f78'); // prettier-ignore
  G(out, [[x - 0.6, h, z], [x + 0.6, h, z], [x + 0.6, h + 0.1, z], [x - 0.6, h + 0.1, z]], '#4a3f78'); // prettier-ignore
  for (const s of [-0.45, 0.45]) G(out, disc(x + s, h - 0.08, 0.16, 8).map(([a, b]) => [a, b, z + 0.03]), '#fff0bf'); // prettier-ignore
};
/** a car under its cap of snow, seen from the side */
const car = (out, x, z, c, k = 1) => {
  const p = (L, col, d = 0) => G(out, L.map(([a, b]) => [x + a * k, b, z + d]), col); // prettier-ignore
  p([[-2, 0.35], [2, 0.35], [2, 0.95], [1.2, 1.05], [-1.9, 1.05]], c); // prettier-ignore
  p([[-1.5, 1.05], [0.9, 1.05], [0.35, 1.55], [-1.1, 1.55]], mix(c, '#2b2458', 0.55), 0.01); // prettier-ignore
  p(
    [
      [-1.25, 1.55],
      [0.5, 1.55],
      [0.35, 1.72],
      [-1.05, 1.74],
    ],
    C.snow,
    0.02,
  );
  p(
    [
      [0.95, 1.06],
      [2, 0.96],
      [1.9, 1.08],
      [1.05, 1.16],
    ],
    C.snow,
    0.02,
  );
  for (const a of [-1.25, 1.25])
    p(disc(a, 0.36, 0.34, 10), '#2b2458', 0.02), p(disc(a, 0.36, 0.15, 8), '#a99fd0', 0.03);
};
/** through the window of the food court. 0, 0, 0 on the floor in the middle of the glass, -z away from it */
export function mountains(out) {
  ridge(out);
  // foothills, in the shade already
  for (const [z, c, h, s] of [[-120, '#75689f', 4, 4]])
    for (let i = -14; i < 14; i++) {
      const y = (u) => h * (0.6 + 0.26 * Math.sin(u * 0.7 + s) + 0.14 * Math.sin(u * 1.9 + s * 2));
      G(out, [[i * 10, -8, z], [i * 10 + 10, -8, z], [i * 10 + 10, y(i + 1), z], [i * 10, y(i), z]], c); // prettier-ignore
    }
  // lights of the valley
  const r = dice(9);
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * 190,
      y = 0.6 + r() * 2.6,
      s = 0.2 + r() * 0.18;
    G(out, [[x - s, y - s, -118], [x + s, y - s, -118], [x + s, y + s, -118], [x - s, y + s, -118]], i % 4 ? '#ffd56b' : '#fff1d6'); // prettier-ignore
  }
  // snow on the ground, a swept road, cars
  G(out, [[-130, -0.05, -117], [130, -0.05, -117], [60, -0.05, 0.1], [-60, -0.05, 0.1]], '#f6eef4'); // prettier-ignore
  G(out, [[-90, 0, -40], [90, 0, -40], [70, 0, -18], [-70, 0, -18]], '#c9bcd8'); // prettier-ignore
  for (let i = -7; i <= 7; i++) G(out, [[i * 3 - 0.07, 0.03, -24], [i * 3 + 0.07, 0.03, -24], [i * 2.8 + 0.07, 0.03, -19], [i * 2.8 - 0.07, 0.03, -19]], '#fffaf4'); // prettier-ignore
  [[-15, '#d1566a'], [-10.2, '#3f6cc8'], [-3.6, '#f0b04a'], [1.6, '#e9e2f6'], [8.2, '#3f9a8f'], [14.4, '#a04a9a']].forEach(([x, c], i) => car(out, x, -21.5 - (i % 2) * 0.3, c)); // prettier-ignore
  for (const x of [-18, -6, 6, 18]) lamp(out, x, -28);
  for (const [x, z, h] of [[-30, -48, 9], [-25, -46, 7], [-20, -50, 10], [-13, -49, 6.5], [11, -48, 7], [17, -50, 9.5], [22, -47, 7.5], [29, -49, 10], [35, -48, 8]]) fir(out, x, z, h, '#4f7a78'); // prettier-ignore
  for (const [x, z, h] of [[-8.2, -8, 4.2], [-6.3, -10, 3], [7.4, -7.5, 3.6], [9.3, -9.5, 4.8]]) fir(out, x, z, h, C.fir, C.snow); // prettier-ignore
  // a bank of snow along the glass
  for (let i = -9; i < 9; i++) {
    const y = (u) => 0.34 + 0.16 * Math.sin(u * 1.3) + 0.08 * Math.sin(u * 3.1);
    G(out, [[i, -0.1, -1.2], [i + 1, -0.1, -1.2], [i + 1, y(i + 1), -1.2], [i, y(i), -1.2]], C.snow); // prettier-ignore
  }
}
/** before the doors, seen from inside: 0, 0, 0 in the middle of the doors, +z away from the hall */
export function south(out) {
  G(out, [[-70, 0, 30], [70, 0, 30], [70, 12, 30], [-70, 12, 30]], '#dfe6ea'); // prettier-ignore
  G(out, [[-70, 0, 29.5], [70, 0, 29.5], [70, 4.0, 29.5], [16, 3.4, 29.5], [-16, 3.1, 29.5], [-70, 2.8, 29.5]], '#b9a9d2'); // prettier-ignore
  G(out, [[-60, -0.03, 0.2], [60, -0.03, 0.2], [70, -0.03, 30], [-70, -0.03, 30]], '#f6eef4'); // prettier-ignore
  G(out, [[-1.8, 0, 0.42], [1.8, 0, 0.42], [2.6, 0, 12], [-2.6, 0, 12]], '#e2d6e6'); // prettier-ignore
  G(out, [[-70, 0.03, 12], [70, 0.03, 12], [70, 0.03, 17], [-70, 0.03, 17]], '#c9bcd8'); // prettier-ignore
  car(out, -5.2, 14, '#d1566a');
  car(out, 5.6, 14.4, '#3f9a8f');
  for (const x of [-3.6, 3.6]) lamp(out, x, 9, 3.6);
  for (const [x, h] of [[-9, 6], [-6.5, 4.4], [8, 5.6], [10.5, 7]]) fir(out, x, 20, h, '#4f7a78'); // prettier-ignore
  for (const s of [-1, 1]) G(out, [[s * 1.8, 0, 1], [s * 6, 0, 1], [s * 6, 0.7, 1], [s * 3, 0.55, 1], [s * 2, 0.2, 1]], C.snow); // prettier-ignore
}
export { rect, round };
