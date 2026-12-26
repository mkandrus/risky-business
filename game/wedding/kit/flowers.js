// Flowers by the hundred: each kind is one small shape, drawn many times with colours of its own, so a whole bed is a single draw. Pure, runs in node.
//   drift(out, kind, ring, density, { colors, seed, k, y, s })     a group of one kind. ring: corners [x, z] in metres of the place, such as BEDS.fence,
//                                                                  or { path: [[x, z], ...], w } for a band. density: plants a square metre. k: size
//   flower(out, kind, [x, y, z], { color, k, yaw })                just one, in the space of the piece: pots, vases, a rose on its own
//   blooms(out, kind, [x, y, z], [w, h, d], n, { colors, seed })   n flowers on the outside of a shrub of that size (see shrub() in trees.js)
//   bouquet(out, [x, y, z], { seed, h, glass, colors })            single garden flowers in a glass bottle
// A drift is soft: people walk through it, a ball loses its way. KINDS is the list. A new one: add a line that draws it with the pen below
import { dice, lin } from '../../js/map/shape.js';
import { sin, cos, hypot } from '../../js/sim/dmath.js';
import { inside } from '../../snowhouse/ground.js';
import { BED, ground } from '../plan.js';
import { band } from './flat.js';
const { PI, max, min, floor, sqrt } = Math;
/** what a kind is drawn with. Everything stands on 0, 0, 0 and is as large as in life times 1.35. own 1: takes the colour of the plant */
class Pen {
  constructor() {
    Object.assign(this, { p: [], n: [], c: [], own: [], i: [] });
  }
  put(P, N, c, own) {
    const b = this.p.length / 3,
      k = lin(c || '#ffffff');
    P.forEach((p, i) => {
      this.p.push(...p);
      this.n.push(...(Array.isArray(N[0]) ? N[i] : N));
      this.c.push(...k);
      this.own.push(own);
    });
    for (let i = 2; i < P.length; i++) this.i.push(b, b + i - 1, b + i);
  }
  /** a pointed leaf from a point: a its way round, up how steeply, l long, w wide, fall: how far its tip hangs */
  leaf([x, y, z], a, l, w, c = '#5f8f45', { up = 0.6, fall = 0.25, own = 0 } = {}) {
    const [s, q] = [sin(a), cos(a)],
      at = (t, e) => [x + s * l * t + q * w * e, y + l * (up * t - fall * t * t), z + q * l * t - s * w * e];
    this.put([at(0, 0), at(0.5, 0.5), at(1, 0), at(0.5, -0.5)], [s * 0.35, 0.93, q * 0.35], c, own);
  }
  /** a round leaf on a stalk, facing up and a little out */
  pad([x, y, z], r, a, c = '#6fa045', n = 6) {
    this.put(Array.from({ length: n }, (_, i) => [x + sin((i / n) * 2 * PI) * r, y + 0.2 * r * sin((i / n) * 2 * PI - a), z + cos((i / n) * 2 * PI) * r]), [sin(a) * 0.3, 0.95, cos(a) * 0.3], c, 0); // prettier-ignore
  }
  stem([x, y, z], [a, b, d], w = 0.008, c = '#5f8a44') {
    this.put(
      [
        [x - w, y, z],
        [x + w, y, z],
        [a + w * 0.6, b, d],
        [a - w * 0.6, b, d],
      ],
      [0, 0.6, 0.8],
      c,
      0,
    );
    this.put(
      [
        [x, y, z - w],
        [x, y, z + w],
        [a, b, d + w * 0.6],
        [a, b, d - w * 0.6],
      ],
      [0.8, 0.6, 0],
      c,
      0,
    );
  }
  /** a flower of n petals that looks up and towards a. cup > 0: petals go up, < 0: they hang. eye: colour of its middle */
  bloom([x, y, z], r, n, a = 0, { tip = 0.5, cup = 0.15, eye = '#f0c040', er = 0.3, fat = 0.75, c, high = 0.06 } = {}) {
    const [s, q] = [sin(a), cos(a)],
      T = [q, 0, -s], // to its right
      N = [s * sin(tip), cos(tip), q * sin(tip)],
      B = [s * cos(tip), -sin(tip), q * cos(tip)],
      at = (u, v, h) => [x + (T[0] * u + B[0] * v) * r + N[0] * h * r, y + (T[1] * u + B[1] * v) * r + N[1] * h * r, z + (T[2] * u + B[2] * v) * r + N[2] * h * r]; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * PI,
        e = (PI / n) * fat,
        f = (k, d, h) => at(sin(t + d) * k, cos(t + d) * k, h);
      this.put([f(0.1, 0, 0), f(0.72, -e, cup * 0.7), f(1, 0, cup), f(0.72, e, cup * 0.7)], N, c, c ? 0 : 1);
    }
    if (eye) this.put(Array.from({ length: 5 }, (_, i) => at(sin((i / 5) * 2 * PI) * er, cos((i / 5) * 2 * PI) * er, high)), N, eye, 0); // prettier-ignore
  }
  /** a round head: hydrangea, rose, allium. flat < 1: squashed */
  head([x, y, z], r, { n = 6, flat = 0.85, c, own = c ? 0 : 1 } = {}) {
    const ring = (h, q, t) => Array.from({ length: n }, (_, i) => [sin(((i + t) / n) * 2 * PI) * q, h, cos(((i + t) / n) * 2 * PI) * q]), // prettier-ignore
      A = ring(0.55, 0.78, 0),
      B = ring(-0.35, 0.9, 0.5),
      P = (v) => [x + v[0] * r, y + v[1] * r * flat, z + v[2] * r],
      face = (L) => this.put(L.map(P), L, c, own);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face([A[i], A[j], [0, 1, 0]]);
      face([B[i], A[j], A[i]]);
      face([B[i], B[j], A[j]]);
    }
  }
  /** a tall spike of blossom: salvia, lavender, delphinium */
  spike([x, y, z], h, r, c) {
    for (const a of [0, 1.05, 2.1]) this.put([[x - sin(a) * r * 0.7, y, z - cos(a) * r * 0.7], [x + sin(a) * r, y + h * 0.35, z + cos(a) * r], [x, y + h, z], [x - sin(a) * r, y + h * 0.35, z - cos(a) * r]], [cos(a) * 0.7, 0.7, -sin(a) * 0.7], c, c ? 0 : 1); // prettier-ignore
  }
}
const around = (n, f, o = 0) => { for (let i = 0; i < n; i++) f(i * 2.39996 + o, i, (i + 0.5) / n); }, // prettier-ignore
  G = { deep: '#4f7f3c', fresh: '#74a64a', grey: '#9fb096', blue: '#6c9a80', lime: '#9cc255' };
/** h: how high, w: how wide a plant is, for the shape a ball feels. colors: what it comes in when nobody says */
export const KINDS = {
  /** Michaelmas daisies and other asters: a loose bush full of small stars */
  aster: { h: 0.62, w: 0.42, colors: ['#8f6fd0', '#c879c4', '#f1e9f6', '#6f7fd8'], draw(b) {
    around(6, (a, i, t) => { const p = [sin(a) * 0.2 * sqrt(t), 0.34 + 0.24 * (1 - t) + 0.04 * (i % 3), cos(a) * 0.2 * sqrt(t)]; b.stem([p[0] * 0.2, 0, p[2] * 0.2], p); b.bloom(p, 0.075, 8, a, { eye: '#f2c23c', tip: 0.35 + t * 0.4, er: 0.32 }); b.leaf([p[0] * 0.6, 0.12 + 0.05 * i * 0.6, p[2] * 0.6], a + 0.7, 0.17, 0.05, G.deep); }); } }, // prettier-ignore
  /** white and yellow marguerites, coreopsis */
  daisy: { h: 0.5, w: 0.36, colors: ['#fffaf0', '#fff3d8'], draw(b) {
    around(5, (a, i, t) => { const p = [sin(a) * 0.15 * sqrt(t), 0.36 + 0.1 * (i % 3), cos(a) * 0.15 * sqrt(t)]; b.stem([0, 0, 0], p); b.bloom(p, 0.085, 7, a, { eye: '#e8ae2c', tip: 0.4 }); b.leaf([0, 0.02, 0], a, 0.2, 0.05, G.fresh, { up: 0.9 }); }); } }, // prettier-ignore
  /** dark red with a yellow edge */
  helenium: { h: 0.75, w: 0.36, colors: ['#a82a24', '#c8452a', '#d98a2a'], draw(b) {
    around(5, (a, i, t) => { const p = [sin(a) * 0.15 * sqrt(t), 0.55 + 0.1 * (i % 3), cos(a) * 0.15 * sqrt(t)]; b.stem([0, 0, 0], p); b.bloom(p, 0.085, 6, a, { eye: '#5a2a1c', tip: 0.5, cup: -0.2, high: 0.2 }); b.leaf([p[0] * 0.4, 0.1 + i * 0.07, p[2] * 0.4], a + 1, 0.2, 0.045, G.deep); }); } }, // prettier-ignore
  /** black-eyed Susan */
  rudbeckia: { h: 0.95, w: 0.45, colors: ['#f4b41e', '#f7c437', '#eda417'], draw(b) {
    around(6, (a, i, t) => { const p = [sin(a) * 0.2 * sqrt(t), 0.66 + 0.11 * (i % 3), cos(a) * 0.2 * sqrt(t)]; b.stem([p[0] * 0.3, 0, p[2] * 0.3], p, 0.01); b.bloom(p, 0.12, 8, a, { eye: '#3a221c', tip: 0.55, cup: -0.16, high: 0.24, er: 0.27 }); b.leaf([p[0] * 0.4, 0.08 + i * 0.06, p[2] * 0.4], a + 0.8, 0.26, 0.09, G.deep); }); } }, // prettier-ignore
  coneflower: { h: 1.0, w: 0.4, colors: ['#d8689c', '#e58ab0', '#f6ead8'], draw(b) {
    around(4, (a, i, t) => { const p = [sin(a) * 0.15 * sqrt(t), 0.72 + 0.1 * (i % 3), cos(a) * 0.15 * sqrt(t)]; b.stem([0, 0, 0], p, 0.01); b.bloom(p, 0.12, 8, a, { eye: '#a8501f', tip: 0.25, cup: -0.5, high: 0.3, er: 0.36 }); b.leaf([p[0] * 0.3, 0.05 + i * 0.1, p[2] * 0.3], a + 1.2, 0.25, 0.08, G.deep); }); } }, // prettier-ignore
  /** blue salvia, veronica */
  salvia: { h: 0.8, w: 0.34, colors: ['#4a55c8', '#6a5ad0', '#5b78d8'], draw(b) {
    around(6, (a, i, t) => { const q = 0.13 * sqrt(t), p = [sin(a) * q, 0.3 + 0.05 * (i % 3), cos(a) * q]; b.stem([0, 0, 0], p); b.spike(p, 0.4 + 0.08 * (i % 2), 0.035); b.leaf([p[0] * 0.5, 0.06 + i * 0.03, p[2] * 0.5], a + 0.5, 0.18, 0.05, G.blue); }); } }, // prettier-ignore
  /** a round grey-green cushion with thin violet spikes */
  lavender: { h: 0.62, w: 0.66, colors: ['#8f7fd0', '#a08ad8'], draw(b) {
    b.head([0, 0.17, 0], 0.3, { c: G.grey, n: 8, flat: 0.72 });
    around(14, (a, i, t) => { const q = 0.27 * sqrt(t), p = [sin(a) * q, 0.4 - 0.16 * t, cos(a) * q]; b.leaf([p[0] * 0.8, p[1] - 0.14, p[2] * 0.8], a, 0.2, 0.03, '#b0bfa4', { up: 1.1, fall: 0 }); b.spike([p[0] * 1.1, p[1] + 0.06, p[2] * 1.1], 0.13, 0.014); }); } }, // prettier-ignore
  /** low cushions of violet: verbena, campanula, thyme */
  cushion: { h: 0.26, w: 0.44, colors: ['#8a5fd0', '#b070d8', '#e06fae', '#fff2f6'], draw(b) {
    b.head([0, 0.05, 0], 0.21, { c: G.deep, n: 7, flat: 0.7 });
    around(11, (a, i, t) => { const q = 0.2 * sqrt(t); b.bloom([sin(a) * q, 0.21 - 0.12 * t, cos(a) * q], 0.044, 5, a, { eye: '#fff2c0', er: 0.25, tip: t * 0.9 }); }); } }, // prettier-ignore
  /** round leaves on thin stalks, trumpets in orange, yellow and red. It spills over whatever it grows in */
  nasturtium: { h: 0.36, w: 0.6, colors: ['#f2761f', '#f6b02a', '#d8362a', '#f59a4a'], draw(b) {
    around(11, (a, i, t) => { const q = 0.3 * sqrt(t), y = 0.24 - 0.17 * t + 0.03 * (i % 3); b.stem([sin(a) * q * 0.4, 0, cos(a) * q * 0.4], [sin(a) * q, y, cos(a) * q], 0.006, '#8ab05a'); b.pad([sin(a) * q, y, cos(a) * q], 0.075 + 0.02 * (i % 2), a, i % 3 ? '#7fb04e' : '#96c25c'); }); // prettier-ignore
    around(5, (a, i, t) => { const q = 0.24 * sqrt(t); b.bloom([sin(a) * q, 0.3 - 0.1 * t, cos(a) * q], 0.075, 5, a, { eye: '#7a1f16', er: 0.16, tip: 0.8, cup: 0.35, fat: 1.0 }); }, 1); } }, // prettier-ignore
  /** ground cherries: a sprawling plant with small paper lanterns, straw and green, and some that have dropped */
  groundcherry: { h: 0.5, w: 0.75, colors: ['#e6c67a', '#d8b968', '#c9cf7a'], draw(b) {
    around(9, (a, i, t) => { const q = 0.33 * sqrt(t), y = 0.36 - 0.2 * t; b.stem([0, 0, 0], [sin(a) * q, y, cos(a) * q], 0.009, '#7f9a4c'); b.leaf([sin(a) * q * 0.6, y, cos(a) * q * 0.6], a, 0.24, 0.15, i % 2 ? '#7fa84c' : '#6a9644', { up: 0.25, fall: 0.35 }); }); // prettier-ignore
    around(7, (a, i, t) => { const q = 0.34 * sqrt(t), y = i > 4 ? 0.035 : 0.2 - 0.08 * t; b.head([sin(a) * q, y, cos(a) * q], 0.042, { n: 4, flat: 1.25 }); }, 0.6); } }, // prettier-ignore
  /** a tall rose, well over a head high: long canes, dark leaves, big full flowers */
  rose: { h: 2.1, w: 0.7, colors: ['#d8242c', '#fbf4ea', '#f2a0b0', '#f6b98a', '#f5d873', '#a01a34'], draw(b) {
    around(5, (a, i, t) => { const q = 0.3 * sqrt(t), h = 1.35 + 0.17 * ((i * 3) % 5), p = [sin(a) * q, h, cos(a) * q], m = [p[0] * 0.45, h * 0.5, p[2] * 0.45]; // prettier-ignore
      b.stem([sin(a) * 0.05, 0, cos(a) * 0.05], m, 0.016, '#6a7a44'); b.stem(m, p, 0.012, '#6f8a48');
      for (let k = 0; k < 6; k++) { const v = 0.22 + k * 0.14, e = v < 0.5 ? [m[0] * v * 2, h * v, m[2] * v * 2] : m.map((w, j) => w + (p[j] - w) * (v * 2 - 1)); b.leaf(e, a + k * 2.1, 0.2, 0.12, k % 2 ? '#4a7a42' : '#3d6a3c', { up: 0.3, fall: 0.3 }); } // prettier-ignore
      b.head([p[0], h + 0.02, p[2]], 0.085, { n: 6, flat: 0.8 }); b.bloom([p[0], h - 0.01, p[2]], 0.13, 6, a, { eye: null, tip: 0.15, cup: 0.2, fat: 1.1 }); // prettier-ignore
      if (i % 2) b.head([p[0] * 1.3 + 0.08, h * 0.74, p[2] * 1.3], 0.07, { n: 5 });
    }); } }, // prettier-ignore
  daylily: { h: 0.95, w: 0.6, colors: ['#f08a2a', '#f6c23a', '#d8522a'], draw(b) {
    around(12, (a, i) => b.leaf([0, 0, 0], a, 0.5 + 0.1 * (i % 3), 0.045, i % 2 ? G.fresh : G.deep, { up: 1.1, fall: 0.75 }));
    around(3, (a) => { const p = [sin(a) * 0.14, 0.84, cos(a) * 0.14]; b.stem([0, 0, 0], p, 0.01); b.bloom(p, 0.13, 6, a, { eye: '#f8d860', er: 0.14, tip: 0.8, cup: 0.45, fat: 0.8 }); }); } }, // prettier-ignore
  hosta: { h: 0.5, w: 0.8, colors: ['#c9b8e8', '#e8e0f4'], draw(b) {
    around(12, (a, i, t) => b.leaf([0, 0.04, 0], a, 0.24 + 0.16 * t, 0.2, ['#7fa85c', '#9cbf78', '#6a9658'][i % 3], { up: 1.1 - t * 0.6, fall: 0.4 })); // prettier-ignore
    around(2, (a) => { b.stem([0, 0, 0], [sin(a) * 0.06, 0.5, cos(a) * 0.06]); b.spike([sin(a) * 0.06, 0.44, cos(a) * 0.06], 0.2, 0.03); }); } }, // prettier-ignore
  fern: { h: 0.55, w: 0.8, colors: ['#ffffff'], draw(b) {
    around(9, (a, i) => { for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.2, l = 0.46, x = sin(a) * l * t, z = cos(a) * l * t, y = l * (1.35 * t - 1.05 * t * t); for (const s of [-1, 1]) b.leaf([x, y, z], a + s * 1.15, 0.15 * (1.15 - t), 0.05, i % 2 ? '#6fa04a' : '#5a8f42', { up: 0.1, fall: 0.2 }); } b.leaf([0, 0, 0], a, 0.46, 0.03, '#5a8a40', { up: 1.35, fall: 1.05 }); }); } }, // prettier-ignore
  geranium: { h: 0.42, w: 0.42, colors: ['#e0342c', '#f0608a', '#fff0ee'], draw(b) {
    around(8, (a, i, t) => { const q = 0.19 * sqrt(t); b.pad([sin(a) * q, 0.22 - 0.08 * t, cos(a) * q], 0.08, a, i % 2 ? '#6f9a48' : '#5a8840'); });
    around(4, (a, i, t) => { const p = [sin(a) * 0.13 * sqrt(t), 0.36 + 0.03 * i, cos(a) * 0.13 * sqrt(t)]; b.stem([0, 0.05, 0], p, 0.006); b.head(p, 0.062, { n: 6, flat: 0.75 }); }); } }, // prettier-ignore
  /** an ornamental grass */
  grass: { h: 0.6, w: 0.5, colors: ['#ffffff'], draw(b) {
    around(16, (a, i) => b.leaf([sin(a) * 0.03, 0, cos(a) * 0.03], a, 0.46 + 0.12 * (i % 3), 0.024, ['#9ab85a', '#7fa34c', '#c2c878'][i % 3], { up: 1.25, fall: 0.6 })); } }, // prettier-ignore
  /** ferny leaves close to the ground */
  cover: { h: 0.14, w: 0.44, colors: ['#ffffff'], draw(b) {
    around(12, (a, i, t) => b.leaf([sin(a) * 0.16 * t, 0.02, cos(a) * 0.16 * t], a, 0.15, 0.07, [G.fresh, G.deep, G.lime][i % 3], { up: 0.6, fall: 0.35 })); } }, // prettier-ignore
  // ---------- single flowers, for blooms(), pots and bottles. They open upwards; blooms() turns them outwards
  /** rose of Sharon: a wide open flower */
  hibiscus: { h: 0.1, w: 0.2, colors: ['#fdfaf6', '#fff6f8'], draw(b) { b.bloom([0, 0, 0], 0.13, 5, 0, { eye: '#b8325a', er: 0.24, tip: 0, cup: 0.25, fat: 1.15, high: 0.1 }); b.spike([0, 0.02, 0], 0.07, 0.012, '#fbe9a0'); } }, // prettier-ignore
  mophead: { h: 0.16, w: 0.3, colors: ['#8fa0e8', '#c79ae0', '#f0b4cc'], draw(b) { b.head([0, 0.04, 0], 0.16, { n: 8, flat: 0.75 }); around(9, (a, i, t) => { const q = 0.15 * sqrt(t); b.bloom([sin(a) * q, 0.17 - 0.1 * t, cos(a) * q], 0.045, 4, a, { eye: '#fff8e0', er: 0.2, tip: t }); }); } }, // prettier-ignore
  star: {
    h: 0.05,
    w: 0.1,
    colors: ['#fffaf0'],
    draw(b) {
      b.bloom([0, 0, 0], 0.06, 7, 0, { tip: 0 });
    },
  },
  rosehead: { h: 0.1, w: 0.2, colors: ['#d8242c'], draw(b) { b.head([0, 0.03, 0], 0.08, { n: 6 }); b.bloom([0, 0, 0], 0.12, 6, 0, { eye: null, tip: 0, cup: 0.25, fat: 1.1 }); } }, // prettier-ignore
};
const shapes = {};
/** the shape of a kind: { p, n, c, own, i } */
export const shapeOf = (k) => {
  if (!shapes[k]) KINDS[k].draw((shapes[k] = new Pen()));
  return shapes[k];
};
const add = (out, kind, at, color, k, yaw, up = null) => (out.flowers ||= []).push({ kind, at, color, k, yaw, up });
const kindOf = (kind) => {
  if (!KINDS[kind]) throw new Error('no such flower: ' + kind);
  return KINDS[kind];
};
export function flower(out, kind, at, o = {}) {
  add(out, kind, out.P(...at), o.color || kindOf(kind).colors[0], o.k || 1, (o.yaw || 0) + out.f.a);
}
export function drift(out, kind, area, density = 6, o = {}) {
  const K = kindOf(kind),
    ring = area.path ? band(area.path, area.w || 0.6) : area,
    r = dice((o.seed || 1) * 19 + kind.length * 3.7 + ring[0][0]),
    colors = o.colors || K.colors,
    X = ring.map((p) => p[0]),
    Z = ring.map((p) => p[1]),
    s = 1 / sqrt(density),
    k = o.k || 1,
    y = typeof o.y === 'number' ? () => o.y : o.y || ((x, z) => ground(x, z) + BED),
    cells = new Map();
  let row = 0,
    n = 0;
  for (let z = min(...Z) + s / 2; z < max(...Z); z += s * 0.87, row++)
    for (let x = min(...X) + s * (row % 2 ? 0.25 : 0.75); x < max(...X); x += s) {
      const a = x + (r() - 0.5) * s * 0.55,
        b = z + (r() - 0.5) * s * 0.55,
        c = colors[floor(r() * colors.length)],
        q = k * (0.82 + r() * 0.36),
        t = r() * 6.283;
      if (!inside(ring, a, b)) continue;
      add(out, kind, [a, y(a, b), b], c, q, t);
      n++;
      const g = floor(a / 0.55) + ',' + floor(b / 0.55),
        e = cells.get(g) || cells.set(g, { x: 0, z: 0, n: 0 }).get(g);
      (e.x += a), (e.z += b), e.n++;
    }
  // what a ball feels: a soft drum for every half metre where something grows
  const R = min(0.34, max(0.16, (K.w * k) / 2 + 0.06)),
    H = K.h * k * 0.42;
  for (const e of cells.values()) {
    const [x, z] = [e.x / e.n, e.z / e.n];
    out.hard({ t: 'cyl', c: [x, y(x, z) + H, z], r: R, h: H }, { s: o.s || 'flowers', d: 1 });
  }
  return n;
}
export function blooms(out, kind, [x, y, z], [w, h, d], n, o = {}) {
  const r = dice((o.seed || 1) * 23 + x + z),
    colors = o.colors || kindOf(kind).colors;
  for (let i = 0; i < n; i++) {
    const v = 0.96 - 1.05 * ((i + 0.5) / n),
      a = i * 2.39996 + r() * 0.6,
      q = sqrt(max(0, 1 - v * v)),
      N = [sin(a) * q, v, cos(a) * q],
      l = 0.93 + r() * 0.1,
      up = [N[0] / w, N[1] / h + 0.25 / h, N[2] / d],
      u = hypot(...up);
    add(out, kind, out.P(x + (N[0] * w * l) / 2, y + h * (0.5 + (N[1] * l) / 2), z + (N[2] * d * l) / 2), colors[floor(r() * colors.length)], (o.k || 1) * (0.85 + r() * 0.3), r() * 6.28, out.N(...up.map((e) => e / u))); // prettier-ignore
  }
}
export function bouquet(out, [x, y, z], o = {}) {
  const r = dice((o.seed || 1) * 31 + 2),
    h = o.h || 0.24,
    R = h * 0.17,
    C = o.colors || ['#f4b41e', '#d8362a', '#8f6fd0', '#fbf4ea', '#e8609a', '#f2761f'];
  out.lathe([x, y, z], [[0, 0], [R, 0.004], [R, h * 0.52], [R * 0.45, h * 0.76], [R * 0.5, h], [R * 0.36, h]], { m: 'pane', c: o.glass || '#cfe4dc', s: null, seg: 8 }); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(x, y + h / 2, z), r: R, h: h / 2 }, { s: 'bottle', d: 1 });
  for (let i = 0, n = 2 + floor(r() * 3); i < n; i++) {
    const a = i * 2.4 + r() * 2,
      l = h * (0.55 + r() * 0.5),
      p = [x + sin(a) * h * 0.24, y + h + l, z + cos(a) * h * 0.24];
    out.rod([x, y + h * 0.3, z], p, 0.004, { m: 'thin', c: '#5f8a44', s: null, seg: 3, open: 1 });
    flower(out, r() < 0.3 ? 'rosehead' : 'star', p, { color: C[floor(r() * C.length)], k: 0.55 + r() * 0.35 });
  }
}
