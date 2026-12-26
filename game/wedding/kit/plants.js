// The plants of a cottage garden in August, on top of flowers.js: more kinds for flower() and drift(), and how to set them. Pure, runs in node.
//   clump(out, kind, [x, z], [rx, rz], n, { a, colors, seed, k, s, inside, y })   n plants of one kind in an oval, a: turned. inside: a ring they stay in
//   sprigs(out, kind, at(i, r) -> [x, y, z, [nx, ny, nz]], n, { colors, k, seed })   leaves or flowers lying on any surface: a wall, a hedge, a beam
//   climber(out, [[x, y, z], ...], [nx, ny, nz], w, n, { kind, colors, k, blooms: [[kind, n, colors, k]] })   a plant on a wall along points, w wide
//   leafy(out, [x, y, z], [w, h, d], colour, { n, kind, colors, seed, blooms, surf })      shrub() of trees.js with real leaves standing out of it
// Kinds: nasturtium.g nasturtium.fall cherry husk aster.g susan tomato squash zinnia coreopsis spire hollyhock goldenrod sedum silver santolina
//   iresine basil rosemary plume moss, roses: rose.scarlet .crimson .white .blush .apricot .butter .striped .sunset .rambler, for sprigs: sprig
//   glossy grapeleaf grapes sharon sharon.blue clematis petal
// Every kind draws what matters from afar first and sets b.far there. parts/garden/small.js leaves out the rest when nobody stands near.
import { dice, tone } from '../../js/map/shape.js';
import { limbsOf } from '../../js/map/plants.js';
import { cos, hypot, sin } from '../../js/sim/dmath.js';
import { inside } from '../../snowhouse/ground.js';
import { BED, ground } from '../plan.js';
import { KINDS } from './flowers.js';
import { shrub } from './trees.js';
const { PI, floor, max, min, sqrt } = Math,
  TAU = PI * 2,
  GOLD = 2.39996;
// ---------- pencil strokes. b: the pen of flowers.js
/** a leaf folded along its middle, one half in the light: a its way round, up how steeply, fall how far the tip hangs */
const fold = (b, [x, y, z], a, l, w, c, { up = 0.5, fall = 0.4, c2 = tone(c, 0.2), own = 0, at: m = 0.45 } = {}) => {
    const s = sin(a),
      q = cos(a),
      at = (t, e) => [x + s * l * t + q * w * e, y + l * (up * t - fall * t * t), z + q * l * t - s * w * e],
      A = at(0, 0),
      B = at(1, 0);
    b.put([A, at(m, 0.5), B], [s * 0.3 + q * 0.4, 0.85, q * 0.3 - s * 0.4], c2, own);
    b.put([A, B, at(m, -0.5)], [s * 0.3 - q * 0.4, 0.85, q * 0.3 + s * 0.4], c, own);
  },
  /** three leaflets, as roses and tomatoes have them */
  trio = (b, p, a, l, w, c, o = {}) => {
    const u = o.up ?? 0.3,
      e = [p[0] + sin(a) * l * 0.5, p[1] + l * 0.5 * u, p[2] + cos(a) * l * 0.5];
    fold(b, e, a, l * 0.75, w, c, o);
    fold(b, e, a + 1.25, l * 0.6, w * 0.85, tone(c, -0.08), o);
    fold(b, e, a - 1.25, l * 0.6, w * 0.85, tone(c, 0.05), o);
  },
  /** one flat stroke, seen from two sides by turns: half as dear as pen.stem */
  stalk = (b, [x, y, z], [p, q, r], w = 0.008, c = '#5f8a44', a = 0) => {
    const s = sin(a) * w,
      k = cos(a) * w;
    b.put([[x - k, y, z + s], [x + k, y, z - s], [p + k * 0.6, q, r - s * 0.6], [p - k * 0.6, q, r + s * 0.6]], [sin(a) * 0.7, 0.6, cos(a) * 0.7], c, 0); // prettier-ignore
  },
  /** a frame on a flower that looks up and towards a: at(turn, away, high) */
  face = ([x, y, z], r, a, tip) => {
    const s = sin(a),
      q = cos(a),
      N = [s * sin(tip), cos(tip), q * sin(tip)],
      B = [s * cos(tip), -sin(tip), q * cos(tip)],
      at = (t, k, h = 0) => {
        const u = sin(t) * k,
          v = cos(t) * k;
        return [x + (q * u + B[0] * v + N[0] * h) * r, y + (B[1] * v + N[1] * h) * r, z + (-s * u + B[2] * v + N[2] * h) * r]; // prettier-ignore
      };
    return { at, N };
  },
  /** small daisies: n pointed petals */
  star = (b, p, r, n, a, tip, { c, eye = '#f2c23c', er = 0.3, cup = 0, fat = 0.8 } = {}) => {
    const { at, N } = face(p, r, a, tip),
      e = (PI / n) * fat;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU;
      b.put([at(t, 0.05, 0), at(t - e, 0.5, cup * 0.4), at(t, 1, cup), at(t + e, 0.5, cup * 0.4)], N, c, c ? 0 : 1);
    }
    if (eye) b.put([0, 1, 2, 3].map((i) => at((i / 4) * TAU, er, 0.07)), N, eye, 0); // prettier-ignore
  },
  /** broad petals with a round end, n of them, from r0 out to r, rising to cup, in colour c or in that of the plant */
  petals = (b, F, n, r, { r0 = 0.12, cup = 0.15, low = 0.02, fat = 0.95, turn = 0, c, own = c ? 0 : 1, cs } = {}) => {
    const e = (PI / n) * fat;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + turn;
      b.put([F.at(t, r0, low), F.at(t - e, r * 0.72, cup * 0.75), F.at(t - e * 0.45, r, cup), F.at(t + e * 0.45, r, cup), F.at(t + e, r * 0.72, cup * 0.75)], F.N, cs ? cs[i % cs.length] : c, own); // prettier-ignore
    }
  },
  /** a dark cone in the middle of a daisy */
  cone = (b, F, r, h, c, n = 5) => {
    for (let i = 0; i < n; i++) b.put([F.at((i / n) * TAU, r, 0), F.at(((i + 1) / n) * TAU, r, 0), F.at(0, 0, h)], F.N, i % 2 ? c : tone(c, 0.12), 0); // prettier-ignore
  },
  /** the paper lantern of a ground cherry: five ribs, a point below */
  husk = (b, [x, y, z], r, c, c2, lean = 0) => {
    const P = (t, k, h) => [x + sin(t) * r * k + h * r * lean, y + r * h, z + cos(t) * r * k];
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * TAU,
        u = ((i + 1) / 5) * TAU,
        m = (t + u) / 2,
        k = i % 2 ? c : c2;
      b.put([P(t, 1, 0.3), P(u, 1, 0.3), P(0, 0, 1.0)], [sin(m) * 0.6, 0.8, cos(m) * 0.6], tone(k, 0.15), 0);
      b.put([P(u, 1, 0.3), P(t, 1, 0.3), P(0, 0, -1.55)], [sin(m) * 0.9, 0.35, cos(m) * 0.9], k, 0);
    }
  },
  spin = (n, f, o = 0) => {
    for (let i = 0; i < n; i++) f(i * GOLD + o, i, (i + 0.5) / n);
  },
  out2 = (a, q, y) => [sin(a) * q, y, cos(a) * q],
  far = (b) => (b.far = b.i.length);
const LEAF = { deep: '#457a3a', mid: '#5d9342', fresh: '#7eb04b' };
// ---------- roses: every sort has its own habit, its own flower and its own colours
/** a full rose. C: outer, inner, heart. cs: outer petals in several colours by turns */
const roseHead = (b, p, r, a, tip, C, { cs, inner, loose = 0 } = {}) => {
    const F = face(p, r, a, tip);
    petals(b, F, 5, 0.96, { cup: 0.3, fat: 1.2, low: -0.22, c: C[0], cs });
    petals(b, F, 5, 0.76, { cup: 0.58, fat: 1.12, turn: 0.63, c: C[1], cs: inner, low: -0.05 });
    if (loose) return cone(b, F, 0.24, 0.3, C[2], 5);
    petals(b, F, 4, 0.52, { cup: 0.72, fat: 1.1, turn: 0.2, c: C[2], low: 0.1 });
    b.put([0, 1, 2, 3, 4].map((i) => F.at((i / 5) * TAU, 0.27, 0.6)), F.N, tone(C[2], -0.12), 0); // prettier-ignore
  },
  bud = (b, [x, y, z], r, c) => {
    for (let i = 0; i < 4; i++) {
      const t = (i / 4) * TAU,
        u = t + TAU / 4,
        n = [sin(t + 0.78) * 0.9, 0.4, cos(t + 0.78) * 0.9],
        A = [x + sin(t) * r, y, z + cos(t) * r],
        B = [x + sin(u) * r, y, z + cos(u) * r];
      b.put([A, B, [x, y + r * 2.6, z]], n, c, 0);
      b.put([B, A, [x, y - r * 0.9, z]], n, '#6f9a4a', 0);
    }
  },
  /** canes: how many, h: how high, w: how far they lean out, r: size of a flower, side: flowers further down, arch: they bow over, truss: flowers on a tip */
  roseBush =
    (C, { canes = 6, h = 1.9, w = 0.34, r = 0.125, side = 1, arch = 0, leaf = '#3f7440', truss = 1, ...o }) =>
    (b) => {
      const late = [];
      spin(canes, (a, i, t) => {
        const q = w * (0.35 + 0.65 * sqrt(t)),
          H = h * (1 - 0.13 * ((i * 2) % 4)),
          P = (v) => out2(a, 0.05 + q * (v * 0.55 + v * v * (0.45 + arch * 1.6)), H * (v - arch * 0.42 * v * v * v)),
          p = P(1);
        for (let k = 0; k < 3; k++) stalk(b, P(k / 3), P((k + 1) / 3), 0.014 - k * 0.003, k ? '#6c8a48' : '#6b6a42', a + k * 1.57 + 0.8); // prettier-ignore
        for (let k = 0; k < 9; k++) {
          const v = 0.12 + k * 0.094,
            go = () => trio(b, P(v), a + k * 2.2, 0.27 - v * 0.08, 0.13, k % 3 ? leaf : tone(leaf, 0.14), { up: 0.35, fall: 0.35 }); // prettier-ignore
          if (k % 3 === 1) late.push(go);
          else go();
        }
        for (let k = 0; k < truss; k++) {
          const c = k ? out2(a + k * 2.1, r * 1.25, -r * 0.35) : [0, 0, 0];
          roseHead(b, p.map((v, j) => v + c[j]), r * (1 - 0.1 * (k % 3)), a + k * 2.1, 0.35 + 0.22 * (i % 3) + (k ? 0.4 : 0) + arch * 0.5, C, o); // prettier-ignore
        }
        if (i < side * canes) {
          const e = out2(a + 0.7, q * 0.9 + 0.16, H * (0.6 + 0.09 * (i % 3)));
          late.push(() => stalk(b, P(0.5), e, 0.007, '#6c8a48', a));
          roseHead(b, e, r * 0.86, a + 0.7, 0.85, C, o);
        }
        if (i % 2) {
          const e = out2(a - 0.8, q + 0.1, H * 0.93);
          late.push(() => (stalk(b, P(0.75), e, 0.006, '#6c8a48', a), bud(b, e, r * 0.27, C[1])));
        }
      });
      far(b);
      for (const f of late) f();
    };
const ROSES = {
  scarlet: [['#e23a2a', '#cf2a22', '#a81c1e'], { h: 2.25, canes: 6, side: 0.7 }],
  crimson: [['#a3182f', '#861026', '#5f0a1c'], { h: 1.85, canes: 6, w: 0.36, leaf: '#36663c' }],
  white: [['#fffdf6', '#fdf3e0', '#f6e2ba'], { h: 2.75, canes: 6, w: 0.3, r: 0.14, side: 0.7 }],
  blush: [['#f9cfd2', '#f4aebb', '#e98aa2'], { h: 1.6, canes: 7, w: 0.42, r: 0.13, leaf: '#4f8248' }],
  apricot: [['#fbc793', '#f6a568', '#e9813f'], { h: 2.05, canes: 6, w: 0.34, r: 0.135 }],
  butter: [['#fbe58c', '#f7d45c', '#ecb535'], { h: 1.9, canes: 6, w: 0.36, leaf: '#5a8c44' }],
  // a stripe of white, a stripe of raspberry: Rosa mundi
  striped: [['#fff0ee', '#f7d5da', '#d8406a'], { h: 1.45, canes: 7, w: 0.42, r: 0.13, cs: ['#d93a66', '#fff1ee', '#e76a8c', '#fff1ee', '#d93a66'], inner: ['#fff1ee', '#d93a66', '#fff1ee', '#ef9db2', '#d93a66'] }], // prettier-ignore
  sunset: [['#ee5a4a', '#f98f4e', '#fbd257'], { h: 2.0, canes: 6, w: 0.34, r: 0.13, leaf: '#446f3a' }],
  // small flowers in bunches on long bows: this one climbs through all the others
  rambler: [['#f7a9c4', '#fbd3df', '#fff0c8'], { h: 2.9, canes: 6, w: 0.62, r: 0.075, side: 1, arch: 0.42, truss: 4, loose: 1, leaf: '#5b9148' }], // prettier-ignore
};
const own = { colors: ['#ffffff'] }; // colours of its own, no dye
for (const [k, [C, o]] of Object.entries(ROSES)) KINDS['rose.' + k] = { h: o.h, w: o.w * 2.2, ...own, draw: roseBush(C, o) }; // prettier-ignore
/** colours of their petals by the name of the sort, for what lies on the ground */
export const ROSE = Object.fromEntries(Object.entries(ROSES).map(([k, [C]]) => [k, C[0]]));
// ---------- everything else
/** a leaf of a nasturtium: a plate on its stalk with pale rays from the middle */
const plate = (b, p, r, a, c, tip = 0.35) => {
    const F = face(p, r, a, tip);
    b.put(Array.from({ length: 7 }, (_, i) => F.at((i / 7) * TAU, 1)), F.N, c, 0); // prettier-ignore
    for (let i = 0; i < 3; i++) b.put([F.at(i * 2.1 - 1.4, 0.13, 0.05), F.at(i * 2.1 + 1.4, 0.13, 0.05), F.at(i * 2.1, 0.86, 0.05)], F.N, tone(c, 0.42), 0); // prettier-ignore
  },
  /** its flower: five broad petals, a dark throat, a spur behind */
  trumpet = (b, p, r, a, tip = 0.95) => {
    const F = face(p, r, a, tip);
    petals(b, F, 5, 1, { cup: 0.38, fat: 1.02, r0: 0.1, low: -0.12 });
    b.put([0, 1, 2, 3, 4].map((i) => F.at((i / 5) * TAU, 0.34, 0.1)), F.N, '#8f1f16', 0); // prettier-ignore
    b.put([F.at(0, 0.2, -0.1), F.at(PI, 0.2, -0.1), F.at(0, 0, -0.95)], [0, -0.3, -0.9], '#d9871f', 0);
  };
const PLATES = ['#6fa646', '#82b552', '#5b9442', '#92c062'];
// prettier-ignore
Object.assign(KINDS, {
  /** a cushion of round leaves, and trumpets that look out of it */
  'nasturtium.g': { h: 0.42, w: 0.66, colors: ['#f4701c', '#f8b524', '#dc3226', '#f58a35', '#fbd04a', '#b8241f'], draw(b) {
    spin(13, (a, i, t) => plate(b, out2(a, 0.33 * sqrt(t), 0.33 - 0.22 * t + 0.035 * (i % 3)), 0.092 + 0.02 * (i % 3), a, PLATES[i % 4], 0.25 + t * 0.6));
    spin(6, (a, i, t) => trumpet(b, out2(a, 0.31 * sqrt(t) + 0.03, 0.41 - 0.18 * t), 0.092, a, 0.6 + t * 0.6), 1.1);
    far(b);
    spin(13, (a, i, t) => stalk(b, out2(a, 0.06, 0), out2(a, 0.33 * sqrt(t), 0.31 - 0.22 * t), 0.006, '#a4c56a', a)); } },
  /** the same going over an edge: it starts at 0, runs out to +z and hangs down 0.5 */
  'nasturtium.fall': { h: 0.2, w: 0.5, colors: ['#f4701c', '#f8b524', '#dc3226', '#f58a35'], draw(b) {
    for (const [x, d, i] of [[-0.12, 0.34, 0], [0.1, 0.52, 1]]) {
      const P = (t) => [x * (1 + t * 0.7), 0.1 + 0.08 * sin(t * 5) * (1 - t) - d * max(0, t - 0.32) * 1.47, 0.02 + 0.24 * min(1, t * 2.4) + 0.03 * sin(t * 7)];
      for (let k = 0; k < 4; k++) stalk(b, P(k / 4), P((k + 1) / 4), 0.007, '#9cbf62', 1.2);
      for (let k = 0; k < 7; k++) { const p = P(0.08 + k * 0.145), s = k % 2 ? 1 : -1; plate(b, [p[0] + s * 0.07, p[1] + 0.03, p[2] + 0.035], 0.082 + 0.014 * (k % 3), s * 0.6, PLATES[(k + i) % 4], 1.0); }
      for (const v of [0.3, 0.62, 0.96]) { const p = P(v + i * 0.04), s = v > 0.5 ? 1 : -1; trumpet(b, [p[0] + s * 0.07, p[1], p[2] + 0.085], 0.088, s * 0.45, 1.35); }
    } } },
  /** ground cherry: wide, low, forked, heart-shaped leaves, and a lantern under every fork */
  cherry: { h: 0.52, w: 1.0, ...own, draw(b) {
    const L = ['#7dab4a', '#679a43', '#8fb857'];
    spin(9, (a, i, t) => {
      const q = 0.16 + 0.32 * sqrt(t), y = 0.44 - 0.2 * t, p = out2(a, q, y), m = out2(a - 0.25, q * 0.5, y * 0.75);
      stalk(b, [0, 0, 0], m, 0.011, '#93a65a', a + 1.5);
      stalk(b, m, p, 0.008, '#93a65a', a);
      for (const [e, d, l] of [[p, a, 0.24], [p, a + 1.5, 0.19], [m, a - 1.3, 0.22]]) fold(b, e, d, l, l * 0.78, L[(i + (l > 0.2)) % 3], { up: 0.28, fall: 0.42, at: 0.35 });
      const c = i % 3 === 2 ? ['#b7c56a', '#a3b858'] : i % 3 ? ['#e8cc86', '#d9b768'] : ['#efd9a0', '#dfc27a'];
      husk(b, [p[0] * 1.16, y - 0.06, p[2] * 1.16], 0.066, ...c);
      husk(b, [m[0] * 1.7, m[1] + 0.02, m[2] * 1.7], 0.058, ...(i % 2 ? c : ['#ead194', '#d8ba70']));
    }); } },
  /** one that has dropped, dry and torn, with the yellow berry in it */
  husk: { h: 0.08, w: 0.1, ...own, draw(b) { husk(b, [0, 0.055, 0], 0.064, '#eed7a2', '#d9bd7c', 0.55); b.head([0.05, 0.035, 0.035], 0.028, { n: 5, c: '#f5b32a', flat: 1 }); } },
  /** Michaelmas daisies: a bush under a cloud of small stars */
  'aster.g': { h: 0.78, w: 0.6, colors: ['#8a63d2', '#a27be0', '#d678b8', '#f6eef8', '#6a6fd6', '#ec9cc4'], draw(b) {
    spin(17, (a, i, t) => star(b, out2(a, 0.3 * sqrt(t), 0.72 - 0.3 * t + 0.05 * (i % 3)), 0.07 + 0.008 * (i % 3), 8, a, 0.25 + t * 0.75));
    spin(7, (a, i, t) => { const q = 0.24 * sqrt(t);
      stalk(b, out2(a, 0.03, 0), out2(a, q, 0.6 - 0.16 * t), 0.008, '#6f8f4a', a);
      fold(b, out2(a, q * 0.6, 0.3), a + 0.6, 0.2, 0.07, LEAF.deep); fold(b, out2(a, q * 0.8, 0.44), a - 0.9, 0.18, 0.06, LEAF.mid); });
    far(b);
    spin(10, (a, i, t) => fold(b, out2(a, 0.2 * sqrt(t), 0.12 + 0.05 * (i % 4)), a + 2, 0.2, 0.06, i % 2 ? LEAF.mid : LEAF.deep)); } },
  /** black-eyed Susan: petals that hang a little from a dark cone */
  susan: { h: 1.05, w: 0.56, colors: ['#f6b51c', '#f9c630', '#efa514'], draw(b) {
    spin(8, (a, i, t) => { const p = out2(a, 0.28 * sqrt(t), 0.98 - 0.26 * t - 0.07 * (i % 3)), F = face(p, 0.125, a, 0.25 + t * 0.6), n = 9, e = (PI / n) * 0.8;
      for (let k = 0; k < n; k++) { const u = (k / n) * TAU; b.put([F.at(u, 0.1, 0.02), F.at(u - e, 0.7, -0.06), F.at(u, 1, -0.2), F.at(u + e, 0.7, -0.06)], F.N, k % 3 ? '#ffffff' : '#c26a10', k % 3 ? 1 : 0.7); }
      cone(b, F, 0.27, 0.36, '#3b1f1a');
      stalk(b, out2(a, 0.05, 0), p, 0.011, '#5f8a44', a); });
    spin(8, (a, i, t) => fold(b, out2(a, 0.06 + 0.1 * t, 0.08 + 0.07 * i), a + 0.7, 0.3, 0.12, i % 2 ? LEAF.deep : LEAF.mid, { up: 0.6, fall: 0.5 }));
    far(b);
    spin(6, (a) => fold(b, out2(a, 0.04, 0.02), a, 0.32, 0.13, LEAF.mid, { up: 0.5, fall: 0.5 }), 0.4); } },
  /** as high as its cage, with trusses of fruit in every state */
  tomato: { h: 1.75, w: 0.7, ...own, draw(b) {
    stalk(b, [0, 0, 0], [0.03, 0.9, 0], 0.018, '#7f9a55'); stalk(b, [0.03, 0.9, 0], [-0.02, 1.7, 0.03], 0.014, '#7f9a55', 1);
    spin(30, (a, i, t) => trio(b, out2(a, 0.06, 0.15 + 1.45 * t), a, 0.38 - 0.14 * t, 0.15, ['#54853c', '#6a9c47', '#47773a'][i % 3], { up: 0.35, fall: 0.55 }));
    spin(12, (a, i, t) => b.head(out2(a, 0.2 + 0.04 * (i % 2), 0.32 + 1.05 * t), 0.052 + 0.012 * (i % 3), { n: 6, c: ['#d92c1f', '#e8481f', '#f08a2a', '#c21f1c', '#9fbf4f'][(i * 3) % 5], flat: 0.85 }), 0.5); } },
  /** squash: plates as big as a hat, two yellow stars */
  squash: { h: 0.62, w: 1.25, ...own, draw(b) {
    spin(9, (a, i, t) => { const q = 0.5 * sqrt(t), y = 0.58 - 0.26 * t, c = ['#5f9a48', '#74ab50', '#4f8a42'][i % 3], F = face(out2(a, q, y), 0.24 + 0.03 * (i % 2), a, 0.25 + t * 0.45);
      stalk(b, out2(a, 0.05, 0), out2(a, q * 0.9, y - 0.02), 0.016, '#93b56a', a + 0.8);
      const R = Array.from({ length: 10 }, (_, k) => F.at((k / 10) * TAU + 0.31, k % 2 ? 1 : 0.76, k % 2 ? -0.1 : 0));
      for (let k = 0; k < 10; k++) b.put([F.at(0, 0, 0.12), R[k], R[(k + 1) % 10]], F.N, k % 2 ? c : tone(c, 0.13), 0); });
    for (const [a, q] of [[0.9, 0.36], [3.6, 0.3]]) { const F = face(out2(a, q, 0.5), 0.15, a, 0.6); petals(b, F, 5, 1, { c: '#f9b51f', cup: 0.42, fat: 0.8 }); cone(b, F, 0.16, 0.3, '#e8891a'); } } },
  zinnia: { h: 0.8, w: 0.46, colors: ['#ec3f7a', '#f2661f', '#d9262f', '#f59ac0', '#fbc22c', '#b93aa0'], draw(b) {
    spin(6, (a, i, t) => { const p = out2(a, 0.2 * sqrt(t), 0.76 - 0.2 * t - 0.05 * (i % 2)), F = face(p, 0.088, a, 0.2 + 0.5 * t);
      petals(b, F, 8, 1, { cup: 0, fat: 0.85 }); petals(b, F, 6, 0.64, { cup: 0.22, low: 0.12, turn: 0.4, c: '#ffd9a0', own: 0.8 }); cone(b, F, 0.2, 0.42, '#f3c033', 4);
      stalk(b, out2(a, 0.03, 0), p, 0.009, '#6c9447', a);
      fold(b, out2(a, 0.06, 0.2 + 0.05 * i), a + 1, 0.2, 0.08, LEAF.mid, { up: 0.5 }); fold(b, out2(a, 0.05, 0.12 + 0.05 * i), a - 2, 0.22, 0.09, LEAF.fresh, { up: 0.5 }); }); } },
  /** many small dark red daisies with a yellow rim, on stalks like threads */
  coreopsis: { h: 0.6, w: 0.5, ...own, draw(b) {
    spin(14, (a, i, t) => { const p = out2(a, 0.26 * sqrt(t), 0.56 - 0.17 * t + 0.05 * (i % 3)), F = face(p, 0.062, a, 0.3 + 0.5 * t);
      b.put(Array.from({ length: 8 }, (_, k) => F.at((k / 8) * TAU, 1, 0)), F.N, i % 5 ? '#f7bb2e' : '#e8762a', 0);
      star(b, F.at(0, 0, 0.09), 0.054, 6, a, 0.3 + 0.5 * t, { c: i % 4 ? '#8f1d22' : '#ae2a22', eye: '#5a1716', fat: 1 });
      stalk(b, out2(a, 0.1 * t, 0), p, 0.005, '#6f9348', a); });
    far(b);
    spin(16, (a, i, t) => fold(b, out2(a, 0.16 * t, 0.03 + 0.02 * i), a, 0.17, 0.02, i % 2 ? LEAF.mid : LEAF.deep, { up: 1.1, fall: 0.4 })); } },
  /** larkspur and other tall spires, two tones of blue */
  spire: { h: 1.75, w: 0.5, colors: ['#4f5fd6', '#6d58cf', '#7f9be8', '#a783dc'], draw(b) {
    spin(4, (a, i, t) => { const p = out2(a, 0.15 * sqrt(t), 0), H = 1.68 - 0.2 * i, y0 = 0.66 - 0.06 * i;
      stalk(b, p, [p[0] * 1.3, H, p[2] * 1.3], 0.012, '#6b8f4c', a);
      for (let k = 0; k < 9; k++) { const v = k / 9, e = k * GOLD, q = 0.04 * (1 - v); star(b, [p[0] * 1.2 + sin(e) * q, y0 + (H - y0) * v, p[2] * 1.2 + cos(e) * q], 0.075 * (1 - v * 0.62), 5, e, 1.25, { eye: v < 0.7 ? '#f3f0ff' : null, er: 0.22, fat: 1.05 }); } });
    spin(9, (a, i) => fold(b, out2(a, 0.05, 0.05 + 0.05 * i), a, 0.3, 0.16, i % 2 ? LEAF.mid : LEAF.fresh, { up: 0.7, fall: 0.6 })); } },
  hollyhock: { h: 2.25, w: 0.6, colors: ['#e2517f', '#f6c3cf', '#8f1f3e', '#fbe7b0', '#f28aa0'], draw(b) {
    for (const [x, z, H] of [[0, 0, 2.2], [0.16, 0.1, 1.75]]) {
      stalk(b, [x, 0, z], [x + 0.04, H, z], 0.017, '#7c9a58'); stalk(b, [x, 0, z], [x + 0.04, H, z], 0.017, '#6d8c4e', 1.57);
      for (let k = 0; k < 8; k++) { const v = k / 8, e = k * GOLD + x * 9, F = face([x + sin(e) * 0.06, H * (0.4 + 0.56 * v), z + cos(e) * 0.06], 0.12 * (1 - v * 0.55), e, 1.2);
        if (k < 7) { petals(b, F, 5, 1, { cup: 0.3, fat: 1.08 }); cone(b, F, 0.24, 0.3, '#f4e08a', 4); } else bud(b, F.at(0, 0, 0), 0.03, '#a8c070'); } }
    spin(9, (a, i, t) => { const F = face(out2(a, 0.12 + 0.2 * (1 - t), 0.14 + 0.85 * t), 0.17 * (1 - t * 0.4), a, 0.5); b.put(Array.from({ length: 6 }, (_, k) => F.at((k / 6) * TAU, k % 2 ? 1 : 0.8, 0)), F.N, i % 2 ? '#6c9a4c' : '#7fab58', 0); }); } },
  goldenrod: { h: 1.15, w: 0.5, colors: ['#f0c02a', '#e9ae1c', '#f6d24a'], draw(b) {
    spin(6, (a, i, t) => { const p = out2(a, 0.2 * sqrt(t), 0.95 - 0.16 * t); stalk(b, out2(a, 0.03, 0), p, 0.009, '#6f8f45', a);
      for (const [d, l] of [[0, 0.24], [1.6, 0.17], [-1.6, 0.17]]) fold(b, p, a + d, l, 0.07, '#d99a14', { own: 0.75, up: 0.9, fall: 0.7 });
      for (let k = 0; k < 4; k++) fold(b, out2(a, 0.12, 0.2 + 0.17 * k), a + k * 2.2, 0.17, 0.035, k % 2 ? LEAF.mid : LEAF.deep); }); } },
  sedum: { h: 0.46, w: 0.5, colors: ['#d86a90', '#e58fa8', '#b9486e'], draw(b) {
    spin(7, (a, i, t) => { const p = out2(a, 0.19 * sqrt(t), 0.4 - 0.08 * t); b.head(p, 0.09, { n: 7, flat: 0.42 }); stalk(b, out2(a, 0.05, 0), p, 0.012, '#9dbb80', a);
      fold(b, out2(a, 0.08, 0.13), a + 0.8, 0.14, 0.08, '#93b884'); fold(b, out2(a, 0.1, 0.22), a - 1.2, 0.13, 0.07, '#a7c795'); }); } },
  /** the big silver cushions beside the bird bath: a dome of fine grey-green blades, a few faded spikes */
  silver: { h: 0.72, w: 1.0, colors: ['#9d8fce', '#b3a6da'], draw(b) {
    const C = ['#a9bba6', '#c6d2bf', '#98ad98', '#d6dfce', '#b8c6b2'],
      dome = (n, o) => spin(n, (a, i, t) => { const e = 1.98 * sqrt(t), s = sin(e), c = cos(e), d = a + 0.5 * ((i % 3) - 1), l = 0.13 + 0.025 * (i % 4), w = 0.013;
        // a sprig that stands off the dome, its broad side to whoever looks at it
        const p = out2(a, s * 0.37, 0.23 + c * 0.33), q = [p[0] + sin(d) * s * l * 0.75, p[1] + l * (0.55 + 0.45 * c), p[2] + cos(d) * s * l * 0.75], m = p.map((v, k) => (v + q[k]) / 2);
        b.put([p, [m[0] + cos(a) * w, m[1], m[2] - sin(a) * w], q, [m[0] - cos(a) * w, m[1], m[2] + sin(a) * w]], [sin(a) * s * 0.8, 0.45 + 0.5 * c, cos(a) * s * 0.8], C[i % 5], 0); }, o);
    b.head([0, 0.23, 0], 0.385, { c: '#93a793', n: 10, flat: 0.88 });
    dome(170, 0);
    spin(26, (a, i, t) => { const e = 1.5 * sqrt(t), p = out2(a, sin(e) * 0.5, 0.25 + cos(e) * 0.5); stalk(b, out2(a, sin(e) * 0.36, 0.23 + cos(e) * 0.33), p, 0.003, '#b8c6b2', a); b.spike(p, 0.065, 0.012); });
    far(b);
    dome(190, 0.9); } },
  santolina: { h: 0.42, w: 0.6, ...own, draw(b) {
    b.head([0, 0.12, 0], 0.25, { c: '#93a68c', n: 8, flat: 0.8 });
    spin(34, (a, i, t) => { const e = 1.6 * sqrt(t); b.leaf(out2(a, sin(e) * 0.22, 0.12 + cos(e) * 0.18), a, 0.13, 0.034, i % 2 ? '#c2cfb8' : '#a5b79c', { up: 1.4 * cos(e) + 0.5, fall: 0.1 }); });
    spin(8, (a, i, t) => { const p = out2(a, 0.25 * sqrt(t), 0.42 - 0.1 * t); stalk(b, out2(a, 0.15 * sqrt(t), 0.25), p, 0.004, '#a5b79c', a); b.head(p, 0.026, { n: 5, c: '#f0c93a' }); }); } },
  /** green leaves with a yellow net of veins */
  iresine: { h: 0.62, w: 0.6, ...own, draw(b) {
    spin(17, (a, i, t) => { const q = 0.05 + 0.17 * t, y = 0.56 - 0.42 * t, l = 0.21 + 0.03 * (i % 3), up = 0.55, fall = 0.55, s = sin(a), c = cos(a),
        P = (v, e) => [s * (q + l * v) + c * e, y + l * (up * v - fall * v * v) + 0.006, c * (q + l * v) - s * e], N = [s * 0.3, 0.9, c * 0.3];
      fold(b, out2(a, q, y), a, l, 0.15, i % 3 ? '#5f9a3c' : '#77ad45', { up, fall, c2: '#8abb4c' });
      b.put([P(0.02, -0.009), P(0.02, 0.009), P(0.93, 0)], N, '#f6ee9a', 0);
      for (const v of [0.24, 0.46]) for (const d of [-1, 1]) b.put([P(v - 0.045, 0), P(v + 0.045, 0), P(v + 0.18, d * 0.052)], N, '#f3ea8e', 0); });
    spin(4, (a) => stalk(b, [0, 0, 0], out2(a, 0.1, 0.5), 0.01, '#b5525f', a)); } },
  basil: { h: 0.4, w: 0.44, ...own, draw(b) {
    spin(24, (a, i, t) => fold(b, out2(a, 0.17 * sqrt(t), 0.34 - 0.24 * t), a, 0.13, 0.1, ['#6fb03c', '#86c24a', '#5c9c38'][i % 3], { up: 0.5, fall: 0.6, at: 0.5 }));
    spin(3, (a) => b.spike(out2(a, 0.07, 0.33), 0.09, 0.009, '#dfe8c8')); } },
  rosemary: { h: 0.7, w: 0.5, ...own, draw(b) {
    spin(11, (a, i, t) => { const p = out2(a, 0.2 * sqrt(t), 0.62 - 0.24 * t), m = out2(a, 0.09 * sqrt(t), 0.1); stalk(b, [m[0] * 0.4, 0, m[2] * 0.4], p, 0.007, '#8a8262', a);
      for (let k = 0; k < 6; k++) { const v = 0.25 + k * 0.14; b.leaf(p.map((q, j) => m[j] + (q - m[j]) * v), a + k * GOLD, 0.11, 0.022, k % 2 ? '#7f9c84' : '#a3b9a0', { up: 1.1, fall: 0.2 }); }
      if (i % 2) star(b, p, 0.03, 5, a, 0.9, { c: '#8fa0e6', eye: null }); }); } },
  /** a tall grass with feathers in the light */
  plume: { h: 1.5, w: 0.9, ...own, draw(b) {
    spin(26, (a, i) => b.leaf(out2(a, 0.04, 0), a, 0.8 + 0.12 * (i % 3), 0.026, ['#9fb860', '#86a64e', '#c4c97c'][i % 3], { up: 1.55, fall: 0.95 }));
    spin(7, (a, i, t) => { const p = out2(a, 0.12 + 0.2 * t, 1.2 - 0.12 * t); stalk(b, [0, 0, 0], p, 0.006, '#c9bb84', a);
      for (const d of [0, 1.57]) { const [s, c] = [sin(a + d) * 0.045, cos(a + d) * 0.045]; b.put([p, [p[0] + s, p[1] + 0.13, p[2] + c], [p[0] * 1.35, p[1] + 0.34, p[2] * 1.35], [p[0] - s, p[1] + 0.13, p[2] - c]], [0, 0.8, 0.5], d ? '#f1e2bd' : '#e3cb9c', 0); } }); } },
  moss: { h: 0.09, w: 0.4, colors: ['#ffffff', '#d9b8f0', '#f6c4dc'], draw(b) {
    spin(12, (a, i, t) => b.pad(out2(a, 0.17 * sqrt(t), 0.05 - 0.03 * t), 0.06, a, ['#7fae52', '#94bd63', '#6b9a48'][i % 3], 5));
    spin(6, (a, i, t) => star(b, out2(a, 0.16 * sqrt(t), 0.085 - 0.03 * t), 0.026, 5, a, 0.3, { eye: null }), 0.7); } },
  // ---------- for sprigs(), climber() and blooms(): up is away from the wall
  /** eight leaves, lying round. They take the colour they are given */
  sprig: { h: 0.1, w: 0.4, colors: ['#5d9342', '#7eb04b', '#457a3a'], draw(b) { spin(8, (a, i, t) => fold(b, out2(a, 0.1 * t, 0.02 + 0.03 * (i % 3)), a, 0.15 + 0.03 * (i % 2), 0.085, '#33582c', { own: 0.8, c2: '#e5ecae', up: 0.45, fall: 0.5 })); } },
  /** laurel: long, dark, and a light on every leaf */
  glossy: { h: 0.14, w: 0.5, colors: ['#3f7a3c', '#35693a', '#528c44'], draw(b) { spin(7, (a, i, t) => fold(b, out2(a, 0.05 * t, 0.02 + 0.02 * i), a, 0.25, 0.1, '#1f4a34', { own: 0.7, c2: '#cfe6a8', up: 0.7, fall: 0.45, at: 0.55 })); } },
  /** the vine on the arbour */
  grapeleaf: { h: 0.12, w: 0.5, colors: ['#6fa043', '#86b34f', '#5a8c3c', '#a9b94e'], draw(b) {
    spin(4, (a, i) => { const F = face(out2(a, 0.13, 0.03 + 0.03 * i), 0.15, a, 0.35), R = [1, 0.62, 0.95, 0.6, 0.8, 0.3, 0.8, 0.6, 0.95, 0.62].map((k, j) => F.at((j / 10) * TAU, k, k > 0.7 ? -0.08 : 0.04));
      for (let j = 0; j < 10; j++) b.put([F.at(0, 0, 0.1), R[j], R[(j + 1) % 10]], F.N, j < 5 ? '#e8efb0' : '#3f6a30', 0.8); }); } },
  /** hangs down from where it is put */
  grapes: { h: 0.1, w: 0.2, colors: ['#5b3a78', '#6d4a8c', '#86a04a'], draw(b) { for (const [x, y, z, r] of [[0, -0.05, 0, 0.055], [0.045, -0.09, 0.02, 0.045], [-0.04, -0.1, 0.02, 0.045], [0.01, -0.14, -0.03, 0.042], [0, -0.19, 0.01, 0.036], [0.005, -0.235, 0, 0.024]]) b.head([x, y, z], r, { n: 5, flat: 1 }); } },
  /** rose of Sharon, wide open. The white one has a pale heart, the blue one a red */
  sharon: { h: 0.1, w: 0.2, colors: ['#fefdf9'], draw(b) { petals(b, face([0, 0, 0], 0.145, 0, 0), 5, 1, { cup: 0.24, fat: 1.15 }); star(b, [0, 0.01, 0], 0.055, 5, 0, 0, { c: '#e6e39a', eye: null, fat: 1.1 }); b.spike([0, 0.02, 0], 0.085, 0.014, '#fbf0b4'); } },
  'sharon.blue': { h: 0.1, w: 0.2, colors: ['#8d86e2', '#a398ea'], draw(b) { petals(b, face([0, 0, 0], 0.14, 0, 0), 5, 1, { cup: 0.26, fat: 1.1 }); star(b, [0, 0.01, 0], 0.075, 5, 0, 0, { c: '#8c1f52', eye: null, fat: 1.1 }); b.spike([0, 0.02, 0], 0.085, 0.014, '#fbf0b4'); } },
  /** clematis and other stars on a climber */
  clematis: { h: 0.05, w: 0.2, colors: ['#7a4ac0', '#9a6ad8', '#c23f7a', '#fff6fa'], draw(b) { star(b, [0, 0.02, 0], 0.12, 6, 0, 0, { eye: '#f6edc0', er: 0.2, fat: 1.15, cup: 0.1 }); } },
  /** what has fallen */
  petal: { h: 0.02, w: 0.1, colors: ['#e23a2a'], draw(b) { b.put([[0, 0.006, -0.045], [0.035, 0.018, 0], [0.012, 0.012, 0.045], [-0.033, 0.02, 0.012]], [0, 1, 0], null, 1); } },
});
// ---------- setting them out
const add = (out, kind, at, color, k, yaw, up = null) => (out.flowers ||= []).push({ kind, at, color, k, yaw, up });
/** a soft drum that a ball meets and people don't. It ends below the blossoms: a ball goes in among them first, and gives up there */
export const drum = (out, x, y, z, r, h, s = 'flowers') => out.hard({ t: 'cyl', c: [x, y + h / 2, z], r, h: h / 2, airy: 1 }, { s, d: 1 }); // prettier-ignore
export function clump(out, kind, [x, z], [rx, rz], n, o = {}) {
  const K = KINDS[kind];
  if (!K) throw new Error('no such plant: ' + kind);
  const r = dice((o.seed || 1) * 17 + x * 3.1 + z * 1.7 + n),
    a = o.a || 0,
    k = o.k || 1,
    colors = o.colors || K.colors,
    y = o.y === undefined ? (u, v) => ground(u, v) + BED : () => o.y,
    put = [];
  for (let i = 0; i < n; i++) {
    const q = sqrt((i + 0.35) / n),
      t = i * GOLD + r() * 0.5,
      u = sin(t) * q * rx,
      v = cos(t) * q * rz,
      X = x + u * cos(a) + v * sin(a) + (r() - 0.5) * 0.1,
      Z = z - u * sin(a) + v * cos(a) + (r() - 0.5) * 0.1,
      c = colors[floor(r() * colors.length)],
      e = k * (0.85 + r() * 0.3),
      w = o.yaw === undefined ? r() * TAU : o.yaw + (r() - 0.5) * 0.7;
    if (o.inside && !inside(o.inside, X, Z)) continue;
    add(out, kind, [X, y(X, Z), Z], c, e, w);
    put.push([X, Z]);
  }
  if (o.hard === 0 || !put.length || K.h * k < 0.12) return put;
  // one drum for a small group, more for a long one
  const m = max(1, Math.round(max(rx, rz) / 0.55)),
    long = rx > rz ? 0 : 1,
    half = [rx, rz][long];
  for (let i = 0; i < m; i++) {
    const e = m > 1 ? ((i + 0.5) / m) * 2 - 1 : 0,
      near = put.filter(([X, Z]) => {
        const d = [(X - x) * cos(a) - (Z - z) * sin(a), (X - x) * sin(a) + (Z - z) * cos(a)][long];
        return m === 1 || Math.abs(d - e * half) <= half / m + 1e-6;
      });
    if (!near.length) continue;
    const X = near.reduce((s, p) => s + p[0], 0) / near.length,
      Z = near.reduce((s, p) => s + p[1], 0) / near.length;
    drum(out, X, y(X, Z), Z, min(0.55, max(0.14, min(rx, rz) * 0.75 + K.w * k * 0.2)), K.h * k * 0.62, o.s);
  }
  return put;
}
export function sprigs(out, kind, at, n, o = {}) {
  const r = dice((o.seed || 1) * 29 + n),
    colors = o.colors || KINDS[kind].colors;
  for (let i = 0; i < n; i++) {
    const [x, y, z, N] = at(i, r),
      l = hypot(...N) || 1;
    add(out, kind, out.P(x, y, z), colors[floor(r() * colors.length)], (o.k || 1) * (0.8 + r() * 0.4), r() * TAU, out.N(...N.map((v) => v / l))); // prettier-ignore
  }
}
export function climber(out, pts, N, w, n, o = {}) {
  const T = hypot(N[0], N[2]) || 1,
    S = hypot(N[0], N[2]) < 0.01 ? [1, 0, 0] : [N[2] / T, 0, -N[0] / T], // along the wall
    flat = Math.abs(N[1]) > 0.7,
    at = (i, r) => {
      const t = r() * (pts.length - 1),
        j = min(pts.length - 2, floor(t)),
        p = pts[j].map((v, k) => v + (pts[j + 1][k] - v) * (t - j)),
        e = (r() + r() - 1) * w,
        f = (r() + r() - 1) * w * 0.55,
        d = 0.02 + r() * 0.09;
      return [p[0] + S[0] * e + N[0] * d, p[1] + (flat ? 0 : f) + N[1] * d, p[2] + S[2] * e + N[2] * d + (flat ? f : 0), [N[0] + (r() - 0.5) * 0.9, N[1] + 0.35 + (r() - 0.5) * 0.5, N[2] + (r() - 0.5) * 0.9]]; // prettier-ignore
    };
  if (o.stem !== 0) for (let i = 1; i < pts.length; i++) out.rod(pts[i - 1], pts[i], 0.018, { r2: 0.014, m: 'thin', c: o.bark || '#7d6a50', s: null, seg: 4, open: 1 }); // prettier-ignore
  sprigs(out, o.kind || 'sprig', at, n, o);
  for (const [kind, m, colors, k] of o.blooms || [])
    sprigs(out, kind, (i, r) => {
        const q = at(i, r);
        return [q[0] + N[0] * 0.1, q[1] + N[1] * 0.1, q[2] + N[2] * 0.1, q[3]];
      }, m, { colors, k, seed: (o.seed || 1) + 5 }); // prettier-ignore
}
/** leaves standing out all over a painted shrub, so that near by it is one. blooms: [[kind, n, colors, k]] */
export function leafy(out, [x, y, z], [w, h, d], color, o = {}) {
  const q = { color2: tone(color, 0.2), share: 0.3, seed: 1, ...o, kind: 'bush' };
  const { def } = out,
    from = out.plants.length;
  out.def = { ...def, s: o.surf || 'leaves' };
  // a high one is two on top of each other, or it would be a cone
  if (h > 1.25 * min(w, d)) {
    shrub(out, [x, y, z], [w, h * 0.55, d], color, q);
    shrub(out, [x, y + h * 0.36, z], [w * 0.94, h * 0.62, d * 0.94], color, { ...q, seed: q.seed + 50 });
  } else shrub(out, [x, y, z], [w, h, d], color, q);
  out.def = def;
  // on the lumps themselves, wherever none covers another
  const L = out.plants.slice(from).flatMap((p) => limbsOf(p).lumps),
    size = L.map(([, [a, b, c]]) => a * b + b * c + a * c),
    all = size.reduce((a, b) => a + b, 0),
    on = (deep, lift) => (i, r) => {
      for (let t = 0; ; t++) {
        let j = 0;
        for (let v = r() * all; j < L.length - 1 && v > size[j]; j++) v -= size[j];
        const [c, q] = L[j],
          v = 1 - deep * r(),
          a = r() * TAU,
          e = sqrt(max(0, 1 - v * v)),
          n = [sin(a) * e, v, cos(a) * e],
          p = n.map((k, m) => c[m] + k * q[m] * lift);
        if (t < 12 && (p[1] < out.f.y + y + 0.08 || L.some(([d, w], m) => m !== j && hypot(...p.map((k, g) => (k - d[g]) / w[g])) < 0.96))) continue; // prettier-ignore
        return [...p, n.map((k, m) => k / q[m] + (m === 1 ? 0.25 / q[1] : 0))];
      }
    },
    f = out.f;
  out.f = { c: 1, s: 0, a: 0, x: 0, y: 0, z: 0 }; // lumps are in metres of the place
  if (o.n !== 0) sprigs(out, o.kind || 'sprig', on(1.5, 1), o.n || Math.round(w * h * 9), { colors: o.colors || [color, tone(color, 0.16), tone(color, -0.12)], k: o.k, seed: o.seed }); // prettier-ignore
  for (const [kind, n, colors, k] of o.blooms || []) sprigs(out, kind, on(1.3, 1.08), n, { colors, k, seed: (o.seed || 1) + 3 }); // prettier-ignore
  out.f = f;
}
