// Who else lives at the beach: the sealion of the pool, dolphins, the pelican that waits for June. Drawn here, moved by life.js.
import { whole, lump, soft, patch } from '../kit/pets.js';
import { HUE, tone } from '../kit/draw.js';
const { sin, cos, PI } = Math,
  INK = '#2b2547';
/** upright in the water, looking to +z. Its flippers are pieces of their own: flipper(out, side) */
export function sealion(out) {
  const C1 = '#8a5a50',
    C2 = '#c08a72',
    H = lump([0, 0.68, 0.05], [0.135, 0.125, 0.15], 0.95);
  whole(out, lump([0, 0.12, -0.05], [0.25, 0.36, 0.23]), C1, 16, 10);
  soft(out, [[0, 0.2, -0.04], [0, 0.42, -0.02], [0, 0.6, 0.02], [0, 0.7, 0.04]], [0.2, 0.115], C1, 14, 10); // prettier-ignore
  // the pale bib
  whole(out, lump([0, 0.24, 0.05], [0.17, 0.25, 0.155]), C2, 14, 9);
  whole(out, H, C1, 18, 12);
  const S = lump([0, 0.645, 0.18], [0.085, 0.062, 0.075]);
  whole(out, S, '#e2b89c', 14, 9);
  out.ball([0, 0.69, 0.245], 0.027, { m: 'prop', c: INK, s: null, seg: 9, rings: 6 });
  for (const s of [-1, 1]) {
    patch(out, H, s * 0.62, 1.38, 0.15, 0.2, INK, 0.005);
    patch(out, H, s * 0.62 - 0.05, 1.27, 0.05, 0.07, '#ffffff', 0.009);
    patch(out, H, s * 0.95, 1.78, 0.17, 0.11, '#e88a80', 0.003);
    soft(out, [[s * 0.125, 0.71, 0.0], [s * 0.15, 0.69, -0.03], [s * 0.155, 0.655, -0.04]], [0.02, 0.01], tone(C1, -0.15), 6, 5); // prettier-ignore
    for (const [a, b] of [[0.03, 0.1], [0, 0.11], [-0.03, 0.1]]) out.rod([s * 0.06, 0.645 + a * 0.4, 0.225], [s * (0.06 + b), 0.64 + a, 0.235], 0.0035, { m: 'thin', c: '#fff3e2', s: null, seg: 3, open: 1 }); // prettier-ignore
  }
  // a wide smile under the nose
  soft(out, [-1, -0.5, 0, 0.5, 1].map((t) => [t * 0.058, 0.622 + 0.02 * t * t, 0.245 - 0.028 * t * t]), [0.006, 0.006], '#8a3a48', 5, 12);
}
export function flipper(out, s) {
  soft(out, [[0, 0, 0], [s * 0.05, 0.0, 0.12], [s * 0.05, 0.06, 0.24], [s * 0.02, 0.13, 0.33]], [0.07, 0.035], '#7a4c46', 9, 9); // prettier-ignore
  soft(out, [[0, 0.03, 0.2], [s * 0.02, 0.11, 0.3], [s * 0.01, 0.19, 0.36]], [0.055, 0.028], '#7a4c46', 8, 6);
}
/** looking to +z, 1.7 m long, its back a bow */
export function dolphin(out) {
  const c = '#8fb4cc', p = (t) => [0, 0.16 * cos((t - 0.45) * 2.4) - 0.1, -0.85 + 1.7 * t], n = 9, R = [0.02, 0.07, 0.13, 0.185, 0.2, 0.19, 0.16, 0.12, 0.05, 0.025]; // prettier-ignore
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 7; j++) {
      const q = (k, a) => { const [, y, z] = p(k / n); return [sin(a) * R[k] * 0.92, y + cos(a) * R[k], z]; }, [a, b] = [(j / 7) * 2 * PI, ((j + 1) / 7) * 2 * PI]; // prettier-ignore
      out.poly([q(i, a), q(i + 1, a), q(i + 1, b), q(i, b)], { m: 'thin', c: cos((a + b) / 2) < -0.35 ? '#fffaf0' : tone(c, cos((a + b) / 2) > 0.5 ? -0.16 : 0.1), s: null, two: 1 });
    }
  const f = (P) => out.poly(P, { m: 'thin', c: tone(c, -0.2), s: null, two: 1 });
  f([[0, 0.22, 0.02], [0, 0.24, -0.2], [0, 0.42, -0.24]]);
  for (const s of [-1, 1]) f([[s * 0.14, -0.02, 0.32], [s * 0.15, -0.05, 0.14], [s * 0.38, -0.2, 0.08]]), f([[0, -0.1, -0.76], [s * 0.05, -0.14, -0.9], [s * 0.32, -0.14, -1.02]]); // prettier-ignore
}
/** white water where one of them comes out or goes in, 1 m high */
export function spray(out) {
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, r = 0.25 + 0.3 * ((i * 0.37) % 1), h = 0.5 + 0.5 * ((i * 0.61) % 1), [u, v] = [cos(a), sin(a)]; // prettier-ignore
    out.poly([[u * r * 0.5 - 0.13, 0, v * r * 0.4], [u * r * 0.5 + 0.13, 0, v * r * 0.4], [u * r * 2.2, h, v * r]], { m: 'glow', c: i % 3 ? '#fffaf0' : '#c9ecec', s: null, two: 1 });
  }
}
/** on its perch, feet at 0, looking to +z. The head is a piece of its own */
export function pelican(out) {
  const c = '#8f8296';
  whole(out, lump([0, 0.27, -0.03], [0.15, 0.16, 0.23]), c, 14, 9);
  for (const s of [-1, 1]) {
    whole(out, lump([s * 0.125, 0.28, -0.08], [0.045, 0.115, 0.23]), tone(c, -0.2), 9, 7);
    out.rod([s * 0.06, 0, 0.0], [s * 0.06, 0.14, -0.02], 0.014, { m: 'prop', c: '#e8924a', s: null, seg: 5 });
    out.poly([[s * 0.06 - 0.045, 0.012, 0.07], [s * 0.06 + 0.045, 0.012, 0.07], [s * 0.06, 0.012, -0.03]], { m: 'prop', c: '#e8924a', s: null });
  }
  out.box([0, 0.24, -0.29], [0.13, 0.03, 0.14], { m: 'prop', c: tone(c, -0.3), s: null, pitch: 0.3 });
  soft(out, [[0, 0.3, 0.12], [0, 0.42, 0.19], [0, 0.55, 0.12], [0, 0.66, 0.1]], [0.075, 0.045], '#fff3e2', 9, 10);
}
/** its head and that bill. jaw(out): the lower half with the pouch, turns at the same place */
export function pelicanHead(out) {
  const H = lump([0, 0.02, 0.02], [0.062, 0.07, 0.085]);
  whole(out, H, '#fff3e2', 12, 8);
  for (const s of [-1, 1]) patch(out, H, s * 0.95, 1.35, 0.24, 0.22, INK, 0.004), patch(out, H, s * 0.95 - 0.08, 1.25, 0.08, 0.08, '#ffffff', 0.007);
  out.prism([[-0.032, 0], [0.032, 0], [0.012, 0.024], [-0.012, 0.024]], 0.08, 0.4, { m: 'prop', c: HUE.butter, s: null });
  soft(out, [[0, 0.085, -0.02], [0, 0.11, -0.07], [0, 0.09, -0.12]], [0.02, 0.006], '#e8b04a', 6, 5);
}
export function pelicanJaw(out) {
  soft(out, [[0, -0.03, 0.05], [0, -0.065, 0.16], [0, -0.05, 0.27], [0, -0.012, 0.39]], [0.042, 0.012], '#ff9a4c', 9, 10);
}
