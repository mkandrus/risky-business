// The hut that sells lunch, and the shade before it. 0, 0, 0 is the middle of its front on the ground, +z where one stands to buy something.
// It looks away from the sun: dark wood outside, its lamps on inside. Everything in it is something somebody here cooks with, sells or forgot.
import { HUE, tone, dice, beam, flat, rect, disc, lit, inside, shelf, goods, floorOn, cloth, holdOn, pool, steam, cable, arc } from '../kit/draw.js'; // prettier-ignore
import { shell } from '../kit/build.js';
import { stool, table, crate, planter, bicycle } from '../kit/things.js';
import { C } from './look.js';
import { lowRoof } from './town.js';
import { board } from './beach.js';
import { sign } from './signs.js';
const { PI, sin, cos, abs, max, min } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  S = (c, o) => ({ m: 'thin', c, s: null, ...o });
/** the dark wood that holds up everything with a roof on this beach */
export const POST = '#5c3a44',
  POST2 = '#74494a',
  POST3 = '#43293a';
const FRUIT = { lemon: '#ffd23e', lime: '#8fbf4a', orange: '#ff9f3e', melon: '#f0506f', rind: '#3f7a4c' };
/** a beam with four sides from a to b, r half as thick */
export const bar = (out, a, b, r, c, o) => out.rod(a, b, r * 1.35, W(c, { seg: 4, ...o }));
/** a lamp of painted tin that hangs from y0 down to y, its light in it */
export function lamp(out, x, y0, y, z, c = HUE.red, k = 1) {
  out.rod([x, y + 0.2 * k, z], [x, y0, z], 0.009, S(POST3, { seg: 4, open: 1 }));
  out.lathe([x, y, z], [[0.2 * k, 0], [0.19 * k, 0.03 * k], [0.09 * k, 0.12 * k], [0.05 * k, 0.2 * k], [0, 0.21 * k]], W(c, { seg: 14 })); // prettier-ignore
  out.lathe([x, y + 0.002, z], [[0, 0.012], [0.185 * k, 0]].reverse(), { m: 'glow', c: '#fff0bf', s: null, seg: 14, two: 1 });
  out.ball([x, y - 0.01, z], 0.055 * k, { m: 'glow', c: '#fff6d8', s: null, seg: 8, rings: 6 });
}
/** a float of green, blue or amber glass in its net of cord, as they wash up now and then */
export function float(out, x, y, z, r, c, y0) {
  if (y0) out.rod([x, y + r, z], [x, y0, z], 0.008, S('#c9a680', { seg: 3, open: 1 }));
  out.ball([x, y, z], r, W(c, { seg: 10, rings: 7 }));
  out.ball([x - r * 0.3, y + r * 0.42, z + r * 0.62], r * 0.3, { m: 'glow', c: tone(c, 0.7), s: null, seg: 6, rings: 4 });
  for (const t of [0, PI / 3, (2 * PI) / 3]) for (let i = 0; i < 8; i++) {
    const p = (a) => [x + sin(a) * r * 1.04 * cos(t), y + cos(a) * r * 1.03, z + sin(a) * r * 1.03 * sin(t)];
    out.rod(p((i / 8) * 2 * PI), p(((i + 1) / 8) * 2 * PI), 0.006, S('#d9bd94', { seg: 3, open: 1 }));
  } // prettier-ignore
}
/** the colours of old bottle glass that has been in the sea */
export const SEAGLASS = ['#4f9f94', '#6fb8a4', '#3f8a98', '#86c4a8'];
/** a wafer cone with its scoops. lying: hung on a wall as a sign */
export function icecream(out, x, y, z, k, cs) {
  out.lathe([x, y, z], [[0.004 * k, 0], [0.075 * k, 0.24 * k], [0.082 * k, 0.24 * k], [0.082 * k, 0.27 * k], [0, 0.27 * k]], W('#d9964e', { seg: 10 })); // prettier-ignore
  cs.forEach((c, i) => {
    const r = (0.088 - i * 0.008) * k;
    out.ball([x + (i % 2 ? 0.012 : -0.008) * k, y + (0.31 + i * 0.115) * k, z], r, W(c, { seg: 10, rings: 7 }));
    out.lathe([x, y + (0.265 + i * 0.115) * k, z], [[r * 0.9, 0], [r * 1.12, 0.018 * k], [r * 0.95, 0.045 * k]], W(tone(c, 0.18), { seg: 9 }));
  });
}
const bun = (out, x, y, z, r, c, o = {}) => {
  out.lathe([x, y, z], [[r * 0.9, 0], [r, r * 0.35], [r * 0.82, r * 0.8], [r * 0.4, r * 1.02], [0, r * 1.05]], { m: 'glow', c, s: null, seg: 9 });
  for (let i = 0; i < 3; i++) out.poly([[-0.5, 0.02], [0.5, 0.02], [0.45, 0.28], [-0.45, 0.28]].map(([u, v]) => [x + (u * 0.6 + (i - 1) * 0.55) * r, y + r * (0.86 + v * 0.1), z + r * (0.62 - v * 0.9)]), { m: 'glow', c: o.c2 || tone(c, 0.45), s: null }); // prettier-ignore
};
const jug = (out, x, y, z, c, slice) => {
  // a tall jar with a tap, half full, slices floating in it
  out.box([x, y + 0.03, z], [0.26, 0.06, 0.26], W(POST2));
  out.lathe([x, y + 0.06, z], [[0.11, 0], [0.13, 0.03], [0.13, 0.27]], { m: 'glow', c, s: null, seg: 12 });
  out.lathe([x, y + 0.33, z], [[0.13, 0], [0.13, 0.1], [0.1, 0.14], [0.1, 0.17]], { m: 'glow', c: '#fff6dc', s: null, seg: 12 }); // prettier-ignore
  out.lathe([x, y + 0.5, z], [[0.115, 0], [0.115, 0.025], [0.03, 0.04], [0.03, 0.07], [0, 0.07]], W(C.teal, { seg: 10 }));
  for (const [u, v] of [[-0.05, 0.13], [0.045, 0.2], [0.0, 0.28], [0.06, 0.11]]) lit.flat(out, disc(x + u, y + v, 0.034, 9), z + 0.134, slice), lit.flat(out, disc(x + u, y + v, 0.024, 9), z + 0.137, tone(slice, 0.55)); // prettier-ignore
  out.rod([x, y + 0.1, z + 0.12], [x, y + 0.1, z + 0.19], 0.014, W('#c9ccd6', { seg: 6 }));
  out.rod([x, y + 0.1, z + 0.18], [x, y + 0.055, z + 0.18], 0.011, W('#c9ccd6', { seg: 6 }));
};
/** a straw hat on a nail, seen from the front */
export const hat = (out, x, y, z, r, band, a = 0) => {
  const e = (k, dy, s = 1) => disc(0, 0, r * k, 18, r * k * 0.93 * s).map(([u, v]) => [x + u * cos(a) - v * sin(a), y + dy + u * sin(a) + v * cos(a)]);
  flat(out, e(1, 0), z, '#e0b26a'), flat(out, e(0.93, 0.004), z + 0.006, '#efc985'), flat(out, e(0.6, 0.006), z + 0.012, band);
  flat(out, e(0.53, 0.012), z + 0.018, '#f4d596'), flat(out, e(0.3, 0.03, 0.6), z + 0.024, '#fae3b0');
}; // prettier-ignore
/**
 * A climbing plant in flower on a front: leaves dark and small, blossoms in threes, ragged, the wall showing through.
 * L: [x, y, r] blobs it grows over. n: how thick
 */
export function vine(out, L, z = 0.05, n = 27, cs = ['#f0428a', '#ff77ad', '#c92f7c'], seed = 3, big = 1.4) {
  const r = dice(seed),
    kite = (x, y, e, a, l, w, c) => {
      const u = [cos(a), sin(a)],
        t = r.in(-0.1, 0.12);
      out.poly([[x, y, e], [x + u[0] * l * 0.5 + u[1] * w, y + u[1] * l * 0.5 - u[0] * w, e + t * l], [x + u[0] * l, y + u[1] * l, e + 0.06 * l], [x + u[0] * l * 0.5 - u[1] * w, y + u[1] * l * 0.5 + u[0] * w, e + 0.35 * l]], S(c, { two: 1 })); // prettier-ignore
    };
  for (const [cx, cy, R] of L) {
    const m = Math.round(n * R * R * 4 + 8);
    for (let i = 0; i < m; i++) {
      const a = r() * 2 * PI, q = R * Math.sqrt(r()) * r.in(0.8, 1.18), x = cx + cos(a) * q * 1.1, y = cy + sin(a) * q; // prettier-ignore
      if (y < 0.05) continue;
      kite(x, y, z + r.in(0, 0.14), r() * 6.3, r.in(0.12, 0.2) * big, 0.045 * big, r.of(['#355a42', '#48724a', '#2c4a40', '#5d8a4e']));
      if (r() < 0.62) {
        const b = r() * 6.3, c = cs[Math.floor(r() * r() * 3)], e = z + r.in(0.1, 0.24); // prettier-ignore
        for (let k = 0; k < 3; k++) kite(x, y, e, b + k * 2.1, r.in(0.08, 0.12) * big, 0.042 * big, tone(c, k * 0.07));
      }
    }
  }
}
/** its inside, behind the counter: x0..x1, H high, D deep */
function kitchen(out, x0, x1, H, D) {
  const B = -D + 0.02;
  inside(out, x0, x1, H, D, '#f6b765', { floor: '#a8623f' });
  // tiles behind the stove, a dark strip of shade under the ceiling
  lit.flat(out, rect(x0, 0.9, x1, 1.38), B, '#fbe3b0');
  for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) lit.flat(out, rect(x0 + i * 0.15, 0.92 + j * 0.15, x0 + i * 0.15 + 0.15, 1.07 + j * 0.15), B + 0.003, '#6fbcc0'); // prettier-ignore
  lit.box(out, [(x0 + x1) / 2, H - 0.17, B + 0.05], [x1 - x0, 0.17, 0.08], '#8f4a3c');
  // the fridge with its drinks
  lit.box(out, [x0 + 0.4, 0, B + 0.25], [0.72, 1.98, 0.5], '#2f7f8c');
  lit.flat(out, rect(x0 + 0.1, 0.28, x0 + 0.7, 1.78), B + 0.506, '#fff3cf');
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 6; i++) { const x = x0 + 0.16 + i * 0.095, y = 0.32 + j * 0.37; lit.flat(out, [[x - 0.035, y], [x + 0.035, y], [x + 0.035, y + 0.17], [x + 0.013, y + 0.22], [x + 0.013, y + 0.28], [x - 0.013, y + 0.28], [x - 0.013, y + 0.22], [x - 0.035, y + 0.17]], B + 0.512, [HUE.red, '#ffb03e', '#4fa36a', '#e85a8a'][(j + (i > 2)) % 4]), lit.flat(out, rect(x - 0.035, y + 0.05, x + 0.035, y + 0.12), B + 0.52, HUE.cream); } // prettier-ignore
    lit.flat(out, rect(x0 + 0.1, 0.285 + j * 0.37, x0 + 0.7, 0.315 + j * 0.37), B + 0.516, '#c9d8d8');
  }
  lit.flat(out, [[x0 + 0.56, 0.3], [x0 + 0.63, 0.3], [x0 + 0.45, 1.76], [x0 + 0.38, 1.76]], B + 0.528, '#ffffff');
  lit.box(out, [x0 + 0.74, 0.8, B + 0.52], [0.025, 0.5, 0.03], '#dfe6ea', { flat: 1 });
  goods(out, x0 + 0.1, x0 + 0.76, 1.98, B + 0.3, 'bs', { seed: 4, k: 0.7 });
  // the bench along the back: the hot plate, corn and fish on it, the pot, plates, the machine for soft ice
  const y = 0.92,
    a = x0 + 0.85;
  lit.box(out, [(a + x1) / 2, 0, B + 0.24], [x1 - a, y, 0.48], '#c9673f');
  lit.box(out, [(a + x1) / 2, y - 0.04, B + 0.25], [x1 - a + 0.02, 0.045, 0.52], '#dfe3ea');
  lit.box(out, [a + 0.5, y, B + 0.27], [0.86, 0.09, 0.42], '#4a3a4f');
  for (let i = 0; i < 5; i++) out.rod([a + 0.18 + i * 0.09, y + 0.11, B + 0.16], [a + 0.2 + i * 0.09, y + 0.11, B + 0.42], 0.032, { m: 'glow', c: i === 3 ? '#e8a030' : '#ffd23e', s: null, seg: 7 }); // prettier-ignore
  for (let i = 0; i < 3; i++) lit.box(out, [a + 0.7 + (i % 2) * 0.12, y + 0.09, B + 0.2 + i * 0.09], [0.13, 0.03, 0.06], ['#f0b070', '#e89a5a', '#f6c286'][i]); // prettier-ignore
  steam(out, a + 0.4, y + 0.2, B + 0.3, 0.2, 0.7);
  out.lathe([a + 1.16, y, B + 0.25], [[0.15, 0], [0.16, 0.24], [0.17, 0.25], [0.15, 0.27], [0.03, 0.31], [0.03, 0.35], [0, 0.35]], { m: 'glow', c: '#d13048', s: null, seg: 12 }); // prettier-ignore
  lit.flat(out, rect(a + 1.03, y + 0.05, a + 1.29, y + 0.1), B + 0.416, '#ff8a6a');
  for (let i = 0; i < 6; i++) lit.box(out, [a + 1.5, y + i * 0.022, B + 0.26], [0.24 - (i % 2) * 0.02, 0.016, 0.2], i % 3 ? '#fff6e4' : '#7fc4c8'); // prettier-ignore
  const m = x1 - 0.3;
  lit.box(out, [m, y, B + 0.26], [0.42, 0.62, 0.42], '#e6ebf0'), lit.box(out, [m, y + 0.62, B + 0.24], [0.36, 0.1, 0.34], '#c4ccd8');
  lit.box(out, [m, y + 0.3, B + 0.5], [0.34, 0.2, 0.08], '#ff8fb4');
  for (const s of [-0.09, 0, 0.09]) lit.box(out, [m + s, y + 0.2, B + 0.53], [0.03, 0.12, 0.03], '#5a5f7a', { flat: 1 }), lit.ball(out, m + s, y + 0.36, B + 0.56, 0.022, HUE.navy); // prettier-ignore
  // two shelves: jars and bottles, boxes and tins
  for (const [h, what, seed, k] of [[1.42, 'jjvvjbvvjs', 3, 0.86], [1.78, 'bsbvvbjbsk', 9, 0.8]]) shelf(out, a, h > 1.5 ? x1 - 0.06 : x1 - 0.62, h, B, 0.24, '#7a4538'), goods(out, a + 0.04, (h > 1.5 ? x1 : x1 - 0.55) - 0.08, h, B + 0.12, what, { seed, k, cols: ['#ffd23e', HUE.red, '#4fa36a', '#ff9f4a', C.teal, HUE.pink, '#8fbf4a', HUE.cream] }); // prettier-ignore
  // what hangs from the ceiling: pans, ladles, bananas, onions, red peppers
  const T = H - 0.02,
    z = -0.95;
  lit.box(out, [(x0 + x1) / 2, H - 0.13, z], [x1 - x0 - 0.1, 0.035, 0.035], '#7a4538');
  const at = (i) => x0 + 0.3 + i * 0.37;
  for (const [i, r, c] of [[0, 0.13, '#c9673f'], [1, 0.1, '#8f93a8'], [5, 0.12, '#5a4a5f']]) lit.box(out, [at(i), H - 0.36, z], [0.022, 0.22, 0.02], c, { flat: 1 }), lit.flat(out, disc(at(i), H - 0.44, r, 14), z + 0.012, c), lit.flat(out, disc(at(i), H - 0.44, r * 0.74, 14), z + 0.016, tone(c, 0.3)); // prettier-ignore
  for (let i = 0; i < 7; i++) lit.flat(out, arc(at(2) - 0.02 + (i % 4) * 0.02, H - 0.36 - i * 0.02, 0.1, PI * 1.02, PI * 1.72, 5).concat(arc(at(2) - 0.02 + (i % 4) * 0.02, H - 0.31 - i * 0.02, 0.1, PI * 1.1, PI * 1.64, 5).reverse()), z + i * 0.006, i % 2 ? '#ffd23e' : '#f2b92e'); // prettier-ignore
  for (let i = 0; i < 12; i++) lit.flat(out, [[-0.012, 0.03], [-0.03, -0.01], [0, -0.1], [0.022, 0]].map(([u, v]) => [at(3.2) + (i % 3) * 0.035 - 0.03 + u, H - 0.2 - i * 0.035 + v]), z + (i % 2) * 0.008, i % 3 ? '#d13030' : '#f25538'); // prettier-ignore
  for (let i = 0; i < 6; i++) lit.ball(out, at(4.1) + (i % 2) * 0.05, H - 0.2 - i * 0.055, z + (i % 2) * 0.01, 0.042, i % 2 ? '#fff0d6' : '#e8c9b0');
  void T;
  // the clock, a calendar with a day ringed, somebody's child as they painted themselves
  lit.flat(out, disc(x1 - 0.32, 1.98, 0.11, 16), B + 0.13, '#c9304a'), lit.flat(out, disc(x1 - 0.32, 1.98, 0.09, 16), B + 0.135, '#fff8e8');
  lit.flat(out, [[x1 - 0.327, 1.98], [x1 - 0.313, 1.98], [x1 - 0.314, 2.05], [x1 - 0.326, 2.05]], B + 0.14, HUE.navy), lit.flat(out, [[x1 - 0.325, 1.974], [x1 - 0.265, 1.99], [x1 - 0.265, 2.0], [x1 - 0.325, 1.986]], B + 0.14, HUE.navy); // prettier-ignore
}
/** what stands on the counter, h high, and in front of it */
function wares(out, x0, x1, h) {
  // sweet bread and pies under glass
  const [a, b, z0, z1, k] = [x0 + 0.12, x0 + 1.06, -0.34, -0.02, 0.46];
  lit.flat(out, rect(a, h + 0.02, b, h + k), z0, '#ffe2a0');
  for (const y of [h, h + 0.22, h + k]) out.box([(a + b) / 2, y + 0.012, (z0 + z1) / 2], [b - a + 0.03, 0.024, z1 - z0 + 0.03], y > h + 0.3 ? W(C.teal2) : { m: 'glow', c: '#e9b070', s: null }); // prettier-ignore
  for (const x of [a, b]) for (const z of [z0, z1]) out.rod([x, h, z], [x, h + k, z], 0.011, W(C.teal2, { seg: 4 }));
  for (let i = 0; i < 5; i++) bun(out, a + 0.11 + i * 0.18, h + 0.24, -0.13 - (i % 2) * 0.05, 0.075, ['#d98a45', '#ff9fb4', '#e8a85a', '#8f5a3c', '#ffd98a'][i]); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const x = a + 0.13 + i * 0.225;
    out.lathe([x, h + 0.025, -0.16], [[0.075, 0], [0.098, 0.05], [0.09, 0.055], [0, 0.075]], { m: 'glow', c: ['#d99a55', '#b9683c'][i % 2], s: null, seg: 10 }); // prettier-ignore
    out.lathe([x, h + 0.085, -0.16], [[0.07, 0], [0.05, 0.02], [0, 0.024]], { m: 'glow', c: ['#d13048', '#ffd23e', '#5a3f8f', '#ff8f5e'][i], s: null, seg: 10 }); // prettier-ignore
  }
  lit.flat(out, [[a + 0.62, h + 0.03], [a + 0.68, h + 0.03], [a + 0.82, h + k - 0.02], [a + 0.76, h + k - 0.02]], z1 + 0.004, '#fff8e4');
  // two jars with taps, glasses upside down on a cloth
  jug(out, x0 + 1.32, h, -0.2, '#ffe06a', FRUIT.lemon), jug(out, x0 + 1.63, h, -0.2, '#ff8f98', FRUIT.melon);
  for (let i = 0; i < 6; i++) out.lathe([x0 + 1.9 + (i % 3) * 0.085, h, -0.3 + ((i / 3) | 0) * 0.09], [[0.036, 0], [0.028, 0.11], [0, 0.112]], W(i % 2 ? '#bfe6e4' : '#e4f4ee', { seg: 7 })); // prettier-ignore
  // the bell, the jar for tips, sauces, a holder full of cones, paper with today's joke on it
  out.lathe([x0 + 2.3, h, -0.08], [[0.07, 0], [0.07, 0.015], [0.055, 0.045], [0.02, 0.066], [0.02, 0.08], [0, 0.08]], W('#ffc93f', { seg: 12 })); // prettier-ignore
  out.lathe([x0 + 2.55, h, -0.2], [[0.075, 0], [0.08, 0.05], [0.08, 0.16], [0.06, 0.19], [0.065, 0.21]], { m: 'glow', c: '#f6e2b4', s: null, seg: 11 }); // prettier-ignore
  lit.flat(out, disc(x0 + 2.525, h + 0.12, 0.009, 7), -0.117, HUE.navy), lit.flat(out, disc(x0 + 2.575, h + 0.12, 0.009, 7), -0.117, HUE.navy); // prettier-ignore
  lit.flat(out, arc(x0 + 2.55, h + 0.1, 0.034, PI, 2 * PI, 7), -0.117, HUE.red);
  [HUE.red, '#ffc93f', '#6fa84a', '#8f4a2f'].forEach((c, i) => out.lathe([x0 + 2.8 + i * 0.085, h, -0.16 - (i % 2) * 0.07], [[0.032, 0], [0.034, 0.12], [0.012, 0.155], [0.006, 0.2], [0, 0.2]], W(c, { seg: 8 }))); // prettier-ignore
  out.box([x0 + 3.42, h + 0.16, -0.2], [0.5, 0.02, 0.2], W(POST2));
  for (const s of [-0.23, 0.23]) out.box([x0 + 3.42 + s, h + 0.08, -0.2], [0.02, 0.16, 0.2], W(POST2));
  [['#ff9fb4', '#fff0d6'], ['#8fe3cf'], ['#7a4a3c', '#ffd98a', '#e85a7a'], ['#ffd23e']].forEach((k, i) => icecream(out, x0 + 3.24 + i * 0.12, h + 0.04, -0.2, 0.86, k)); // prettier-ignore
}
export function hut(out, [w, h, d]) {
  const a = w / 2,
    room = [-2.62, 1.3, 2.2, 1.9],
    [x0, x1, H, D] = room,
    BLK = '#ead9c0';
  shell(out, w, h, d, { c: BLK, side: '#e6d3b8', rooms: [room], parapet: 0, top: C.tile, depth: 0.12, inner: POST2 }); // prettier-ignore
  kitchen(out, x0, x1, H, D);
  // the counter: planks in dark green blue, a fish and a wave painted on them long ago, a thick pale board on top that has been wiped ten thousand times
  out.span([x0 + 0.02, 0, -0.42], [x1 - 0.02, 0.96, 0.1], { m: 'wall', c: C.teal2, s: 'wood', skip: 'y' });
  for (let i = 0; i < 15; i++) flat(out, rect(x0 + 0.06 + i * 0.26, 0.05, x0 + 0.285 + i * 0.26, 0.93), 0.106, tone(C.teal2, [0, 0.07, -0.06, 0.03][(i * 5) % 4])); // prettier-ignore
  flat(out, rect(x0 + 0.04, 0.05, x1 - 0.04, 0.13), 0.112, '#123f52');
  out.span([x0 - 0.08, 0.96, -0.46], [x1 + 0.08, 1.02, 0.22], { m: 'wall', c: '#e2b483', cap: '#f0cb98', s: 'wood', d: 1 });
  sign(out, 'catch', (x0 + x1) / 2, 0.55, 0.113, 3.3);
  wares(out, x0, x1, 1.02);
  // the frame of the opening, its shutter folded up under the roof
  for (const x of [x0 - 0.06, x1 + 0.06]) beam(out, [x - 0.07, 0, 0], [x + 0.07, H + 0.1, 0.07], POST);
  beam(out, [x0 - 0.16, H, 0], [x1 + 0.16, H + 0.13, 0.08], POST);
  // to its right the wall: today's board, the chest of ices, hats for those who forgot theirs, a rack of cards
  beam(out, [1.44, 0, 0], [a, 0.62, 0.03], C.teal2, { skip: 'z' });
  sign(out, 'menu', 1.98, 1.6, 0.03, 0.94, { board: POST, t: 0.04, edge: 0.05 });
  for (const [x, y, r, c, t] of [[2.72, 2.12, 0.17, HUE.red, 0.2], [2.72, 1.74, 0.16, C.teal, -0.15], [2.74, 1.37, 0.17, HUE.butter, 0.1]]) hat(out, x, y, 0.02, r, c, t); // prettier-ignore
  out.in(2.05, 0, 0.36, 0, (q) => {
    q.span([-0.52, 0.06, -0.3], [0.52, 0.8, 0.3], { m: 'wall', c: '#f0567a', s: 'metal' });
    q.span([-0.55, 0.8, -0.33], [0.55, 0.86, 0.33], W('#fff0e0'));
    q.span([-0.48, 0, -0.26], [0.48, 0.06, 0.26], W(POST3));
    q.box([0, 0.875, 0.0], [0.94, 0.03, 0.5], W('#bfe6ee'));
    const r = dice(5);
    for (let i = 0; i < 15; i++) q.box([-0.38 + (i % 5) * 0.19, 0.895, -0.15 + ((i / 5) | 0) * 0.15], [0.13, 0.03, 0.075], W(r.of([HUE.red, HUE.butter, C.teal, '#ff9fb4', '#8f5a3c', HUE.mint]), { yaw: r.in(-0.25, 0.25) })); // prettier-ignore
    sign(q, 'ices', 0, 0.45, 0.306, 0.82);
  });
  // the porch
  porch(out, a, h);
  lowRoof(out, w, h, d);
  // on the roof: the name with a row of bulbs, the chimney of the stove, a cooler nobody misses, a long board
  sign(out, 'hut', -0.2, h + 0.92, 0.1, 4.1, { board: POST, t: 0.08, edge: 0.09, s: 'wood' });
  for (const x of [-1.9, 1.5]) bar(out, [x, h + 0.2, 0.05], [x, h + 1.3, 0.02], 0.045, POST), bar(out, [x, h + 0.8, 0], [x, h + 0.35, -0.75], 0.035, POST2); // prettier-ignore
  for (let i = 0; i < 15; i++) out.ball([-2.32 + i * 0.303, h + 1.4, 0.16], 0.045, { m: 'glow', c: i % 3 ? '#fff0bf' : '#ffd26b', s: null, seg: 7, rings: 5 }); // prettier-ignore
  out.lathe([-2.2, h + 0.2, -2.1], [[0.12, 0], [0.12, 0.75], [0.22, 0.78], [0.2, 0.84], [0.05, 1.0], [0, 1.0]], W('#8a7f92', { seg: 10 }));
  steam(out, -2.2, h + 1.2, -2.1, 0.22, 1.0);
  out.in(2.3, h + 0.35, -1.6, 0.4, (q) => (q.box([0, 0.2, 0], [0.62, 0.36, 0.42], W(HUE.red)), q.box([0, 0.41, 0], [0.66, 0.08, 0.46], W(C.white)))); // prettier-ignore
  board(out, 2.5, (u, v, e) => [0.4 + u, h + 0.56 + v * 0.62 + e * 0.2, -0.62 - v * 0.5 + e * 0.8], ['#ffb9a0', HUE.red, C.white]);
  east(out, a, h, d), west(out, a, h, d);
}
/** a roof of striped canvas on dark posts before the counter, and everything that hangs from it */
function porch(out, a, h) {
  const Z = 2.35, // how far it reaches
    y0 = h - 0.04,
    y1 = 2.42,
    y = (z) => y0 + ((y1 - y0) * (z - 0.3)) / (Z + 0.2 - 0.3),
    P = [-a + 0.05, 1.42, a - 0.05],
    n = 18,
    p = (2 * a + 0.4) / n;
  for (const x of P) {
    out.rod([x, -0.2, Z], [x + 0.02, y1 - 0.12, Z], 0.085, { ...W(POST, { seg: 7, r2: 0.07 }), s: 'post' });
    for (const s of x === P[0] ? [1] : x === P[2] ? [-1] : [-1, 1]) bar(out, [x, 1.86, Z], [x + s * 0.42, y1 - 0.14, Z], 0.03, POST2); // prettier-ignore
    out.lathe([x, 0, Z], [[0.17, 0], [0.15, 0.16], [0, 0.17]], W('#b9a5a4', { seg: 7 }));
  }
  bar(out, [-a - 0.2, y1 - 0.13, Z], [a + 0.2, y1 - 0.13, Z], 0.065, POST), bar(out, [-a - 0.1, y0 - 0.2, 0.12], [a + 0.1, y0 - 0.2, 0.12], 0.055, POST); // prettier-ignore
  for (let i = 0; i <= 8; i++) {
    const x = -a + 0.02 + ((2 * a - 0.04) * i) / 8;
    bar(out, [x, y(0.1) - 0.09, 0.1], [x, y(Z + 0.15) - 0.05, Z + 0.15], 0.038, i % 2 ? POST2 : POST);
  }
  for (let i = 0; i < n; i++) {
    const u = -a - 0.2 + i * p,
      c = i % 2 ? '#fbeed6' : HUE.red;
    out.poly([[u, y(Z + 0.2), Z + 0.2], [u + p, y(Z + 0.2), Z + 0.2], [u + p, y(0.3), 0.3], [u, y(0.3), 0.3]], { m: 'wall', c, s: 'cloth', two: 1, back: i % 2 ? '#b88c84' : '#a33f52' }); // prettier-ignore
    cloth(out, [[u, y1, Z + 0.21], [u + p, y1, Z + 0.21], [u + p, y1 - 0.2 - (i % 2) * 0.05, Z + 0.23], [u, y1 - 0.2 - (i % 2) * 0.05, Z + 0.23]], c, { amp: 0.035, ph: i * 0.6, n: [1, 2] }); // prettier-ignore
  }
  holdOn(out, -a, a, y1 + 0.02, Z + 0.22);
  // lamps, with their light on the boards
  for (const x of [-1.9, -0.65, 0.6]) lamp(out, x, y(0.75) - 0.05, 2.0, 0.78, C.teal);
  pool(out, -0.65, 0.032, 0.95, 2.1, 0.8, { a: 0.42 });
  // a floor of old boards, sand between them, a mat
  floorOn(out, rect(-a, 0.02, a, 2.6), POST2, 0.018);
  for (let i = 0; i < 9; i++) floorOn(out, rect(-a + (i % 3) * 0.06, 0.02 + i * 0.29, a - ((i * 2) % 3) * 0.07, 0.29 + i * 0.29), tone('#a5705a', [0, 0.07, -0.07][(i * 2) % 3]), 0.022); // prettier-ignore
  floorOn(out, rect(-0.75, 0.32, 0.45, 0.95), '#7a3f52', 0.027), floorOn(out, rect(-0.68, 0.38, 0.38, 0.89), '#c9604a', 0.031), floorOn(out, rect(-0.6, 0.45, 0.3, 0.82), '#e8a04a', 0.035); // prettier-ignore
  // at the left post glass floats, at the right one a net of balls, a string of shells between them
  [[-2.62, 1.98, SEAGLASS[0], 0.12], [-2.34, 1.82, SEAGLASS[2], 0.1]].forEach(([x, q, c, r]) => float(out, x, q, Z, r, c, y1 - 0.16)); // prettier-ignore
  const r = dice(8);
  for (let i = 0; i < 9; i++) out.ball([2.35 + r.in(-0.14, 0.14), 1.72 + r.in(-0.16, 0.22), Z + r.in(-0.12, 0.12)], r.in(0.09, 0.13), W(r.of([HUE.red, HUE.butter, C.teal, HUE.cream, HUE.pink]), { seg: 9, rings: 6 })); // prettier-ignore
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * 2 * PI,
      q = (k, R) => [2.35 + cos(t + k) * R, 0, Z + sin(t + k) * R];
    for (const s of [0.9, -0.9]) {
      const L = [[2.35, 2.2, Z], [q(0, 0.24)[0], 1.92, q(0, 0.24)[2]], [q(s, 0.24)[0], 1.6, q(s, 0.24)[2]], [2.35, 1.42, Z]]; // prettier-ignore
      for (let k = 0; k < 3; k++) out.rod(L[k], L[k + 1], 0.007, S('#e9d3a8', { seg: 3, open: 1 }));
    }
  }
  const at = cable(out, [P[0], y1 - 0.2, Z], [P[1], y1 - 0.2, Z], 0.16, { r: 0.008, c: '#c9a680' });
  for (let i = 1; i < 22; i++) {
    const [x, q, z] = at(i / 22), l = 0.09 + (i % 3) * 0.05; // prettier-ignore
    if (x < -1.95) continue;
    out.rod([x, q, z], [x, q - l, z], 0.004, S('#c9a680', { seg: 3, open: 1 }));
    out.poly([[x, q - l + 0.01, z], [x - 0.035, q - l - 0.03, z], [x, q - l - 0.065, z], [x + 0.035, q - l - 0.03, z]], S(['#fff3e0', '#ffc9b0', '#e8a0a8', '#f4dcae'][i % 4], { two: 1 })); // prettier-ignore
  }
  // stools at the counter, crates of lemons and melons, the water bowl of whoever's dog is here
  for (const [x, c] of [[-2.0, HUE.red], [-1.15, C.butter], [0.62, HUE.red]]) stool(out, x, 0.62, c, 0.7);
  crate(out, -2.72, 0.42, 0.42, 0.36, 0.5, { c: '#b5764c' }), crate(out, -2.7, 0.44, 0.4, 0.3, 0.46, { c: '#c98a4c', y: 0.36, yaw: 0.12 }); // prettier-ignore
  for (let i = 0; i < 11; i++) out.ball([-2.85 + (i % 4) * 0.1, 0.69 + (i > 7 ? 0.06 : 0), 0.28 + (((i / 4) | 0) % 3) * 0.13], 0.055, W(i % 5 ? FRUIT.lemon : FRUIT.lime, { seg: 7, rings: 5 })); // prettier-ignore
  for (const [x, z, k] of [[1.28, 1.55, 1], [1.62, 1.72, 0.85], [1.46, 1.4, 0.8]]) {
    out.ball([x, 0.17 * k, z], 0.19 * k, W(FRUIT.rind, { seg: 12, rings: 8 }));
    for (let i = 0; i < 5; i++) { const t = i * 1.26; for (let j = 1; j < 5; j++) { const q = (f) => [x + sin(f) * cos(t) * 0.194 * k, 0.17 * k + cos(f) * 0.194 * k, z + sin(f) * sin(t) * 0.194 * k]; out.rod(q(j * 0.5), q(j * 0.5 + 0.5), 0.012, S('#8fc07a', { seg: 3, open: 1 })); } } // prettier-ignore
  }
  out.lathe([2.6, 0, 1.75], [[0.15, 0], [0.12, 0.07], [0.1, 0.07], [0.09, 0.03], [0, 0.03, '#8fd8e8']], W(HUE.cobalt, { seg: 12 }));
  planter(out, -2.72, 2.05, 1.15, 'geranium'), planter(out, 2.72, 2.72, 1.3, 'fern');
}
/** the end one sees first, from the steps: the sign, gas bottles, crates, a bicycle, a plant that has taken the corner */
function east(out, a, h, d) {
  out.in(-a, 0, -d / 2, -PI / 2, (q) => {
    const l = d / 2;
    beam(q, [-l, 0, 0], [l, 0.62, 0.03], C.teal2, { skip: 'z' });
    // courses of blocks where the paint has come off
    for (const [x0, y0, x1, y1] of [[-1.5, 0.66, -0.72, 0.98], [0.9, 0.7, 1.5, 0.9]]) {
      flat(q, [[x0, y0], [x1, y0 + 0.04], [x1 - 0.12, y1], [x0 + 0.2, y1 + 0.05]], 0.006, '#c9a08a');
      for (let i = 0; i < 3; i++) flat(q, rect(x0 + 0.1 + i * 0.22, y0 + 0.08, x0 + 0.115 + i * 0.22, y0 + 0.24), 0.01, '#9f7468');
      flat(q, rect(x0 + 0.06, y0 + 0.15, x1 - 0.1, y0 + 0.165), 0.01, '#9f7468');
    }
    sign(q, 'lunch', 0.12, 1.66, 0.03, 2.0, { board: POST, t: 0.05, edge: 0.06 });
    // the light over the sign
    for (const x of [-0.45, 0.7]) q.rod([x, 2.5, 0], [x, 2.55, 0.32], 0.016, W(POST3, { seg: 5 })), q.lathe([x, 2.4, 0.34], [[0.12, 0], [0.05, 0.1], [0, 0.14]], W(HUE.red, { seg: 10 })), q.ball([x, 2.4, 0.34], 0.045, { m: 'glow', c: '#fff0bf', s: null, seg: 7, rings: 5 }); // prettier-ignore
    // gas bottles in their cage, crates, a broom
    for (const [x, c] of [[-1.22, '#d8533f'], [-0.86, '#e8e0d4']]) q.lathe([x, 0, 0.24], [[0.13, 0], [0.16, 0.04], [0.16, 0.5], [0.12, 0.6], [0.05, 0.64], [0.05, 0.72], [0, 0.72]], { m: 'wall', c, s: 'metal', seg: 12 }); // prettier-ignore
    for (const y of [0.18, 0.62]) beam(q, [-1.44, y, 0.42], [-0.64, y + 0.035, 0.45], POST3);
    for (let i = 0; i < 6; i++) beam(q, [-1.44 + i * 0.155, 0, 0.43], [-1.42 + i * 0.155, 0.64, 0.45], POST3);
    crate(q, 0.98, 0.3, 0.52, 0.38, 0.4, { c: '#b5764c' }), crate(q, 1.02, 0.28, 0.5, 0.3, 0.38, { c: '#8f5a44', y: 0.38, yaw: -0.14 });
    for (let i = 0; i < 9; i++) q.ball([0.84 + (i % 4) * 0.11, 0.72 + (i > 7 ? 0.05 : 0), 0.18 + ((i / 4) | 0) * 0.12], 0.058, W(i % 4 ? FRUIT.orange : FRUIT.lemon, { seg: 7, rings: 5 })); // prettier-ignore
    q.rod([0.5, 0.02, 0.3], [0.42, 1.35, 0.04], 0.014, W('#d9a05e', { seg: 5 })), q.prism([[0.38, 0], [0.62, 0], [0.55, 0.24], [0.45, 0.24]], 0.24, 0.36, W('#c98a4c')); // prettier-ignore
    vine(q, [[1.42, 2.55, 0.42], [1.5, 2.0, 0.34], [1.55, 1.45, 0.24], [1.02, 2.72, 0.34], [0.5, 2.78, 0.24], [1.6, 0.85, 0.18]], 0.06, 46);
    q.rod([1.6, 0, 0.1], [1.52, 2.6, 0.1], 0.035, W('#7a5048', { seg: 5, r2: 0.02 }));
  });
}
/** the other end: the keeper's own door, half open, their chair, washing up to dry */
function west(out, a, h, d) {
  out.in(a, 0, -d / 2, PI / 2, (q) => {
    const l = d / 2;
    beam(q, [-l, 0, 0], [l, 0.62, 0.03], C.teal2, { skip: 'z' });
    beam(q, [-0.55, 0, 0], [0.45, 2.1, 0.04], POST);
    flat(q, rect(-0.46, 0.02, 0.36, 2.02), 0.045, '#ffc06a', { m: 'glow' }), flat(q, rect(-0.46, 0.02, 0.36, 0.5), 0.048, '#c97a4a', { m: 'glow' }); // prettier-ignore
    goods(q, -0.4, 0.2, 1.2, 0.02, 'bj', { seed: 2, k: 0.8 });
    // strings of beads for a door
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) flat(q, disc(-0.42 + i * 0.09, 1.96 - j * 0.16 - (i % 2) * 0.05, 0.026, 6), 0.075, [HUE.red, C.teal, HUE.butter, HUE.pink][(i + j) % 4]); // prettier-ignore
    q.span([0.78, 0.38, 0.12], [1.26, 0.43, 0.56], { m: 'wall', c: HUE.butter, s: 'wood' }), q.span([0.78, 0.43, 0.1], [1.26, 0.92, 0.14], W(tone(HUE.butter, -0.1))); // prettier-ignore
    for (const x of [0.82, 1.22]) for (const z of [0.16, 0.52]) q.rod([x, 0, z], [x, 0.38, z], 0.018, W(POST, { seg: 5 }));
    planter(q, -1.1, 0.35, 1.2, 'geranium'), planter(q, -0.78, 0.45, 0.8, 'tin');
  });
}
/**
 * The shade between the hut and the bowl: a frame of dark timber the sea has brought, cloth and slats across it, tables under it.
 * In metres of the beach. One can climb on it and run along it
 */
export function shade(out) {
  const X = [-3.5, 0.1, 3.7],
    Z = [5.75, 8.55],
    H = 2.62,
    r = dice(17);
  for (const x of X) for (const z of Z) {
    const t = [r.in(-0.06, 0.06), r.in(-0.05, 0.05)];
    out.rod([x + t[0], -0.3, z + t[1]], [x, H - 0.05, z], 0.11, { ...W(r.of([POST, POST2]), { seg: 7, r2: 0.085 }), s: 'post' });
    // stones round its foot
    for (let i = 0; i < 4; i++) { const a = r() * 6.3, k = r.in(0.07, 0.12); out.lathe([x + cos(a) * 0.2, 0, z + sin(a) * 0.2], [[k, 0], [k * 0.9, k * 0.7], [0, k]], W(tone('#b39a98', r.in(-0.2, 0.2)), { seg: 6, turn: a })); } // prettier-ignore
  } // prettier-ignore
  for (const z of Z) for (let i = 0; i < 2; i++) bar(out, [X[i] - (i ? 0 : 0.45), H, z], [X[i + 1] + (i ? 0.45 : 0), H + r.in(-0.02, 0.03), z], 0.075, i ? POST : POST2); // prettier-ignore
  for (const x of X) for (const z of Z) bar(out, [x, H - 0.55, z], [x + (x > 3 ? -0.45 : 0.45), H - 0.05, z], 0.035, POST2);
  for (let i = 0; i <= 8; i++) bar(out, [-3.7 + i * 0.95, H + 0.1, Z[0] - 0.5 - r.in(0, 0.12)], [-3.7 + i * 0.95 + r.in(-0.05, 0.05), H + 0.1, Z[1] + 0.45], 0.05, i % 2 ? POST : POST2); // prettier-ignore
  // two sails over it, laced to the frame, and slats of driftwood where there is no sail
  const top = H + 0.17,
    sail = (x0, x1, cs) => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const [u, v] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n],
          m = (x) => top - 0.0 * sin((PI * (x - x0)) / (x1 - x0));
        out.poly([[u, m(u), Z[1] + 0.3], [v, m(v), Z[1] + 0.3], [v, m(v), Z[0] - 0.35], [u, m(u), Z[0] - 0.35]], { m: 'wall', c: cs[i % 2], s: 'cloth', two: 1, back: tone(cs[i % 2], -0.42) }); // prettier-ignore
        cloth(out, [[u, top, Z[0] - 0.36], [v, top, Z[0] - 0.36], [v, top - 0.24, Z[0] - 0.4], [u, top - 0.24, Z[0] - 0.4]], cs[i % 2], { amp: 0.05, ph: i, n: [1, 2] }); // prettier-ignore
      }
    };
  sail(-3.75, -0.5, [HUE.butter, '#fbeed6']), sail(1.35, 3.9, [C.teal, '#fbeed6']);
  for (let i = 0; i < 9; i++) bar(out, [-0.5, H + 0.18, Z[0] - 0.35 + i * 0.43], [1.35, H + 0.18, Z[0] - 0.35 + i * 0.43 + r.in(-0.06, 0.06)], 0.032, r.of(['#cdb7a6', '#b99a8a', POST2])); // prettier-ignore
  out.hardBox([0.1, H + 0.12, 7.15], [7.9, 0.12, 3.7], { s: 'deck' });
  for (const [z, yaw] of [[Z[0] - 0.42, PI], [Z[1] + 0.42, 0]]) out.in(0.1, 0, z, yaw, (q) => holdOn(q, -3.8, 3.8, top + 0.01, 0.02)); // prettier-ignore
  // lamps at different heights. The spoons that ring in the wind are in life.js
  [[-2.6, 6.6, HUE.red], [-1.1, 7.6, HUE.butter], [1.9, 6.5, HUE.red], [2.9, 7.7, HUE.pink]].forEach(([x, z, c], i) => lamp(out, x, H, 2.06 + (i % 2) * 0.1, z, c, 1.05)); // prettier-ignore
  // three tables, each with what somebody is having
  for (const [x, z, c, k] of [[-2.3, 7.1, '#e8b27a', 0], [0.9, 7.45, C.teal, 1], [2.75, 6.7, '#e8b27a', 2]]) {
    table(out, x, z, { r: 0.42, c, foot: POST });
    if (k < 2) for (let i = 0; i < 3; i++) stool(out, x + sin(i * 2.1 + 0.6 + k) * 0.86, z + cos(i * 2.1 + 0.6 + k) * 0.86, [HUE.red, C.teal, C.butter][(i + k) % 3]); // prettier-ignore
    meal(out, x, 0.735, z, k);
  }
  // a bench made of a plank and two crates, a cushion on it
  crate(out, -3.1, 8.35, 0.4, 0.34, 0.4, { c: '#a5705a' }), crate(out, -1.7, 8.35, 0.4, 0.34, 0.4, { c: '#a5705a' });
  out.box([-2.4, 0.38, 8.35], [2.0, 0.07, 0.4], { m: 'wall', c: '#d9b088', s: 'wood' });
  out.box([-2.9, 0.45, 8.35], [0.5, 0.1, 0.36], W(HUE.pink, { yaw: 0.1 }));
  for (const [x, z] of [[-2.6, 6.7], [1.9, 6.6]]) pool(out, x, 0.03, z, 1.0, 0.7, { a: 0.3 });
}
function meal(out, x, y, z, k) {
  const plate = (u, v, c = C.white) => out.lathe([x + u, y, z + v], [[0.07, 0], [0.115, 0.018], [0.1, 0.018], [0, 0.01]], W(c, { seg: 12 })),
    cup = (u, v, c, straw) => { out.lathe([x + u, y, z + v], [[0.03, 0], [0.04, 0.12], [0.034, 0.11], [0, 0.1, straw]], W(c, { seg: 9 })); out.rod([x + u, y + 0.08, z + v], [x + u + 0.03, y + 0.2, z + v + 0.02], 0.006, S(HUE.red, { seg: 4 })); }; // prettier-ignore
  if (k === 0) {
    // two people, one of whom does not like tomatoes
    plate(-0.18, 0.1), plate(0.19, -0.06, HUE.butter), cup(0.02, 0.24, '#d8f0ee', '#ffe06a'), cup(-0.02, -0.24, '#d8f0ee', '#ff8f98');
    for (const [u, v, a] of [[-0.18, 0.1, 0.4], [0.19, -0.06, -0.6]]) out.in(x + u, y + 0.02, z + v, a, (q) => { q.prism([[-0.075, 0.0], [0.075, 0.0], [0.06, 0.05], [0, 0.072], [-0.06, 0.05]], -0.022, 0.022, W('#f0c070')); for (let i = 0; i < 4; i++) q.ball([-0.045 + i * 0.03, 0.058, 0], 0.017, W([HUE.red, '#6fa84a', '#fff0d6'][i % 3], { seg: 6, rings: 4 })); }); // prettier-ignore
    for (let i = 0; i < 4; i++) out.ball([x - 0.27 + (i % 2) * 0.035, y + 0.028, z + 0.12 + ((i / 2) | 0) * 0.035], 0.016, W(HUE.red, { seg: 6, rings: 4 }));
  } else if (k === 1) {
    // half a melon, a book lying on its face, sunglasses
    plate(-0.1, -0.12, HUE.cream);
    for (let i = 0; i < 3; i++) out.in(x - 0.12 + i * 0.05, y + 0.02, z - 0.14 + i * 0.03, 0.3 * i, (q) => { q.prism([[-0.07, 0], [0.07, 0], [0, 0.12]], -0.012, 0.012, W(FRUIT.melon)); q.box([0, 0.004, 0], [0.15, 0.014, 0.03], W(FRUIT.rind)); }); // prettier-ignore
    out.in(x + 0.16, y, z + 0.1, 0.5, (q) => { for (const s of [1, -1]) q.box([s * 0.065, 0.025, 0], [0.135, 0.02, 0.18], W(s > 0 ? HUE.cobalt : '#3239a8', { roll: -s * 0.3 })); }); // prettier-ignore
    cup(-0.2, 0.18, '#ffd9c0', '#ffe06a');
  } else {
    // four in a row, played with bottle caps, red to move
    out.box([x, y + 0.008, z], [0.44, 0.016, 0.44], W('#fff0d6', { yaw: 0.2 }));
    out.in(x, y + 0.018, z, 0.2, (q) => {
      for (let i = 0; i < 16; i++) if ((i + ((i / 4) | 0)) % 2) floorOn(q, rect(-0.2 + (i % 4) * 0.1, -0.2 + ((i / 4) | 0) * 0.1, -0.1 + (i % 4) * 0.1, -0.1 + ((i / 4) | 0) * 0.1), '#b5604a', 0.001); // prettier-ignore
      for (const [i, c] of [[0, HUE.red], [5, HUE.red], [6, C.teal2], [9, C.teal2], [10, HUE.red], [13, C.teal2], [3, C.teal2]]) q.lathe([-0.15 + (i % 4) * 0.1, 0, -0.15 + ((i / 4) | 0) * 0.1], [[0.032, 0], [0.028, 0.018], [0, 0.02]], W(c, { seg: 9 })); // prettier-ignore
    });
    for (const [u, v] of [[-0.52, -0.55], [0.62, 0.45]]) crate(out, x + u, z + v, 0.42, 0.42, 0.42, { c: '#c98a4c', yaw: 0.3 });
  }
}
void [bicycle, max, min, abs];
