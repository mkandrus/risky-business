// What lies behind it all: the valley with its pointed rocks, the castle rock with a hundred windows, flat hills in the haze, poplars along the
// stream. Nobody walks there. The further away, the calmer.
import { hills } from '../kit/ground.js';
import { floorOn, dice, tone } from '../kit/draw.js';
import { C } from './look.js';
import { tower, hat } from './rock.js';
const { PI, sin, cos, hypot } = Math,
  LOW = -13;
/** groups of them: [x, z, how many, how far apart, their size, how high] */
const GROUPS = [
  [-24, -34, 6, 4.4, 3.4, 15], [-7, -44, 6, 5, 3.6, 13], [15, -40, 6, 5, 3.4, 12], [35, -30, 6, 5, 3.6, 12], [44, -6, 6, 6, 3.6, 11],
  [-46, -52, 7, 8, 5, 21], [-22, -74, 7, 9, 5.4, 17], [12, -80, 7, 9, 5.4, 15], [66, -52, 7, 9, 5.4, 16], [72, -14, 6, 10, 5.4, 15], [40, 26, 6, 8, 4.4, 14],
  // and behind the upper terrace, where one looks between the houses
  [-36, 6, 5, 5, 3.6, 14], [-40, 32, 6, 7, 4.4, 16], [-66, 14, 6, 9, 5.4, 18], [-16, 44, 6, 7, 4.4, 14], [12, 46, 6, 7, 4.2, 14], [-30, 72, 6, 10, 5.4, 18], [34, 62, 6, 10, 5.4, 17],
]; // prettier-ignore
const PROFS = [
  (s, H) => [[0, s * 1.35], [H * 0.16, s], [H * 0.5, s * 0.78], [H * 0.8, s * 0.38], [H, 0.05]],
  (s, H) => [[0, s * 1.2], [H * 0.2, s * 0.9], [H * 0.6, s * 0.76], [H * 0.84, s * 0.34], [H, s * 0.32]],
  (s, H) => [[0, s * 1.3], [H * 0.3, s * 1.02], [H * 0.66, s * 0.82], [H * 0.9, s * 0.4], [H, 0.05]],
]; // prettier-ignore
/** small dark windows on a skin: cheap, for what is far. [angle, height] */
const eyes = (out, T, L, w, h, c) => {
  for (const [a, y] of L) {
    const [u, v] = T.put(a, y),
      p = T.S(u, v),
      d = hypot(p[0], p[2]) || 1,
      n = [p[0] / d, p[2] / d],
      q = (s, t) => [p[0] + n[0] * 0.12 + n[1] * s, p[1] + t, p[2] + n[1] * 0.12 - n[0] * s];
    out.poly([q(-w, 0), q(w, 0), q(w, h * 0.7), q(0, h), q(-w, h * 0.7)], { m: 'mark', c, s: null, two: 1 });
  }
};
export function valley(out) {
  // its floor, in a few calm fields
  floorOn(
    out,
    Array.from({ length: 20 }, (_, i) => [cos((i / 10) * PI) * 150, sin((i / 10) * PI) * 150]),
    '#ecccbc',
    LOW,
  );
  const r = dice(7);
  for (const [x, z, a, b, c] of [[-20, -30, 24, 9, '#c8cc8c'], [16, -34, 22, 8, '#f3dcc4'], [40, -14, 16, 14, '#bcc684'], [-4, -62, 34, 9, '#dcd39a'], [44, -52, 26, 9, '#c9cc94'], [-50, -40, 20, 12, '#f2d8c6'], [66, 10, 16, 20, '#d6cf98']]) // prettier-ignore
    floorOn(out, Array.from({ length: 14 }, (_, i) => { const t = (i / 7) * PI; return [x + cos(t) * a * (0.9 + 0.1 * sin(3 * t)), z + sin(t) * b * (0.9 + 0.12 * sin(2 * t + x))]; }), c, LOW + 0.05 + r() * 0.1); // prettier-ignore
  GROUPS.forEach(([x, z, n, d, k, h], g) => {
    for (let i = 0; i < n - 1; i++) {
      const t = i * 2.4 + g,
        q = d * Math.sqrt(i + 0.3),
        s = k * (0.62 + r() * 0.5),
        H = h * (0.62 + r() * 0.5) * (i ? 1 : 1.15),
        X = x + cos(t) * q,
        Z = z + sin(t) * q * 0.7,
        far = hypot(X, Z) > 58,
        c = C.far[(i + g) % 4],
        kind = (i + g * 2) % 5 === 1 ? 1 : (i + g) % 2 ? 0 : 2;
      const yaw = r() * 6,
        see = ((Math.atan2(-X, -Z) - yaw) * 180) / PI; // its back is never seen, so it has none
      out.in(X, LOW - 0.5, Z, yaw, (o) => {
        const T = tower(o, {
          prof: PROFS[kind](s, H), folds: far ? 4 : 5, seg: 2, fold: 0.13, rows: 99, twist: 14, seed: i + g, hard: 0, from: see - 124, to: see + 124,
          lean: [sin(i * 3 + g) * s * 0.3, 0], bands: [[H * 0.3, tone(c, -0.05)], [H * 0.62, c], [H * 0.68, tone('#f1c0ae', 0.15)], [H, tone(c, 0.2)]],
        }); // prettier-ignore
        if (kind === 1) hat(o, T.top[0], H - 0.3, T.top[1], s * 0.4, s * 0.62, { hard: 0, seed: i });
        if (!far && i % 2) eyes(o, T, [[see - 40, H * 0.55], [see, H * 0.5], [see + 22, H * 0.6], [see + 60, H * 0.42]], 0.2, 0.7, '#7a4a70'); // prettier-ignore
      });
    }
  });
  // the castle rock: a whole town lives in it. It stands a little to the right of the middle, as you look over the bowl
  const lit = [],
    dark = [];
  out.in(33, LOW, -66, 0, (o) => {
    const T = tower(o, {
      prof: [[0, 17], [4, 13.5], [10, 11], [16, 8.6], [21, 6.6], [25, 4.6], [27.5, 3.4], [28.5, 0.1]], folds: 11, seg: 2, fold: 0.16, rows: 99, seed: 3, hard: 0, oval: 0.16, lean: [-3, 0],
      bands: [[4, '#eccfc4'], [11, '#f6e0d2'], [12, '#eab7a6'], [21, '#fbeadb'], [22, '#eec09e'], [30, '#fdf0e2']],
    }); // prettier-ignore
    for (let y = 5; y < 26; y += 2.1)
      for (let a = -85; a < 85; a += 11) if (r() < 0.62) (r() < 0.4 ? lit : dark).push([a + r() * 6, y + r()]);
    eyes(o, T, dark, 0.34, 1.1, '#8a5a7c');
    eyes(o, T, lit, 0.34, 1.1, '#ffd27a');
  });
  for (const [x, z, s, H] of [[21, -60, 5.5, 17], [45, -62, 6, 19], [27, -54, 4, 11], [38, -55, 4.4, 12]]) // prettier-ignore
    out.in(x, LOW, z, 0, (o) => {
      const T = tower(o, { prof: PROFS[2](s, H), folds: 6, seg: 2, rows: 99, seed: x, hard: 0, bands: [[H * 0.4, '#f0d4c6'], [H * 0.46, '#eab7a6'], [H, '#fbe9da']] }); // prettier-ignore
      eyes(
        o,
        T,
        Array.from({ length: 9 }, () => [-70 + r() * 140, H * (0.25 + r() * 0.5)]),
        0.3,
        0.95,
        '#8a5a7c',
      );
    });
  // poplars along the stream
  for (let i = 0; i < 30; i++) {
    const x = -36 + i * 3.1 + r() * 1.4,
      z = -26 - 4 * sin(i * 0.5) - (i % 2) * 2 + i * 0.35,
      h = 7.5 + r() * 4;
    out.lathe([x, LOW, z], [[0.12, 0], [0.75, h * 0.2], [0.9, h * 0.45], [0.55, h * 0.78], [0, h]], { m: 'thin', c: i % 3 ? C.poplar : '#d8c060', s: null, seg: 7 }); // prettier-ignore
  }
}
export const rims = (out) => {
  hills(out, [
    [172, 27, '#cdaedd', 2],
    [142, 18, '#dfb7cf', 5],
    [114, 9, '#edc6c0', 1.5],
  ]);
  // the hills end above the floor of the valley, which lies deeper here than elsewhere: their feet
  const q = (i, v) => [cos((i / 36) * PI) * 114, v, sin((i / 36) * PI) * 114];
  for (let i = 0; i < 72; i++) out.poly([q(i, LOW - 0.5), q(i + 1, LOW - 0.5), q(i + 1, -5.9), q(i, -5.9)], { m: 'glow', c: '#edc6c0', s: null, two: 1 }); // prettier-ignore
};
