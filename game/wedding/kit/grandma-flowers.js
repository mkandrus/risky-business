// Grandma's backyard flower varieties on top of flowers.js: lightweight, vibrant, low-poly (~75-136 tris each). Pure, runs in node.
// Every kind draws its main blooms and primary leaves first, then sets b.far so parts/garden/small.js drops fine detail past 7 m.
import { tone } from '../../js/map/shape.js';
import { cos, sin } from '../../js/sim/dmath.js';
import { KINDS } from './flowers.js';
const { PI, sqrt } = Math,
  TAU = PI * 2,
  GOLD = 2.39996;
const spin = (n, f, o = 0) => {
    for (let i = 0; i < n; i++) f(i * GOLD + o, i, (i + 0.5) / n);
  },
  out2 = (a, q, y) => [sin(a) * q, y, cos(a) * q],
  far = (b) => (b.far = b.i.length),
  own = { colors: ['#ffffff'] };
/** a folded two-triangle leaf along its midrib, one half brighter */
const fold = (b, [x, y, z], a, l, w, c, { up = 0.5, fall = 0.4, c2 = tone(c, 0.2), at: m = 0.45 } = {}) => {
    const s = sin(a),
      q = cos(a),
      at = (t, e) => [x + s * l * t + q * w * e, y + l * (up * t - fall * t * t), z + q * l * t - s * w * e],
      A = at(0, 0),
      B = at(1, 0);
    b.put([A, at(m, 0.5), B], [s * 0.3 + q * 0.4, 0.85, q * 0.3 - s * 0.4], c2, 0);
    b.put([A, B, at(m, -0.5)], [s * 0.3 - q * 0.4, 0.85, q * 0.3 + s * 0.4], c, 0);
  },
  /** one flat quad stem */
  stalk = (b, [x, y, z], [p, q, r], w = 0.007, c = '#5a8740', a = 0) => {
    const s = sin(a) * w,
      k = cos(a) * w;
    b.put([[x - k, y, z + s], [x + k, y, z - s], [p + k * 0.6, q, r - s * 0.6], [p - k * 0.6, q, r + s * 0.6]], [sin(a) * 0.7, 0.6, cos(a) * 0.7], c, 0); // prettier-ignore
  },
  /** local frame looking up and towards a: at(turn, radial, height) */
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
  /** flat polygon disc on a flower frame: n-2 triangles */
  disc = (b, F, n, r, h, c, turn = 0) => {
    b.put(Array.from({ length: n }, (_, i) => F.at((i / n) * TAU + turn, r, h)), F.N, c, 0); // prettier-ignore
  },
  /** n single-triangle wedge petals: crisp, broad-tipped, 1 tri each */
  wedges = (b, F, n, r, { r0 = 0.14, cup = 0.1, low = 0, fat = 0.82, turn = 0, cs } = {}) => {
    const e = (PI / n) * fat;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + turn;
      b.put([F.at(t, r0, low), F.at(t - e, r, cup), F.at(t + e, r, cup)], F.N, cs[i % cs.length], 0);
    }
  },
  /** n single-triangle pointed star petals: tip at r, base at r0 */
  points = (b, F, n, r, { r0 = 0.18, cup = 0.1, low = 0, fat = 0.72, turn = 0, cs } = {}) => {
    const e = (PI / n) * fat;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + turn;
      b.put([F.at(t - e, r0, low), F.at(t, r, cup), F.at(t + e, r0, low)], F.N, cs[i % cs.length], 0);
    }
  },
  /** n two-triangle diamond petals for large showy blooms */
  diamonds = (b, F, n, r, { r0 = 0.1, cup = 0, mid = 0.62, mcup = 0, fat = 0.85, turn = 0, cs } = {}) => {
    const e = (PI / n) * fat;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + turn;
      b.put([F.at(t, r0, 0.02), F.at(t - e, r * mid, mcup), F.at(t, r, cup), F.at(t + e, r * mid, mcup)], F.N, cs[i % cs.length], 0); // prettier-ignore
    }
  },
  /** spiky raised dome cone: n triangles */
  cone = (b, F, r, h, c, c2 = tone(c, 0.18), n = 5, base = 0.04) => {
    for (let i = 0; i < n; i++)
      b.put([F.at((i / n) * TAU, r, base), F.at(((i + 1) / n) * TAU, r, base), F.at(0, 0, h)], F.N, i % 2 ? c : c2, 0); // prettier-ignore
  },
  /** scalloped maple-like leaf for heuchera: n triangles */
  scallop = (b, p, r, a, tip, c, c2, n = 6) => {
    const F = face(p, r, a, tip),
      R = Array.from({ length: n }, (_, k) => F.at((k / n) * TAU, k % 2 ? 1 : 0.76, k % 2 ? -0.1 : 0.05));
    for (let k = 0; k < n; k++) b.put([F.at(0, 0, 0.12), R[k], R[(k + 1) % n]], F.N, k % 2 ? c : c2, 0);
  },
  /** fleshy succulent rosette: outer + inner pointed leaf rings */
  rosette = (b, [x, y, z], r, outer, inner, heart) => {
    const ring = (n, rad, h, up, turn, cs) => {
      const e = (PI / n) * 0.72;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU + turn;
        b.put(
          [
            [x + sin(t - e) * rad * 0.36, y + h * 0.35, z + cos(t - e) * rad * 0.36],
            [x + sin(t) * rad, y + h + up, z + cos(t) * rad],
            [x + sin(t + e) * rad * 0.36, y + h * 0.35, z + cos(t + e) * rad * 0.36],
          ],
          [sin(t) * 0.45, 0.88, cos(t) * 0.45],
          cs[i % cs.length],
          0,
        );
      }
    };
    ring(outer, r, r * 0.14, r * 0.24, 0, ['#669958', '#79ab68', '#8a7260']);
    ring(inner, r * 0.62, r * 0.28, r * 0.38, 0.4, ['#7eb36e', '#94c680']);
    if (heart) ring(heart, r * 0.32, r * 0.44, r * 0.4, 0.8, ['#9ed088', '#b0dc98']);
  },
  /** shared double pompom coneflower builder */
  doubleCone = ({ skirt, crown, crown2, eye }) => ({
    h: 0.68,
    w: 0.52,
    ...own,
    draw(b) {
      const tops = [];
      spin(5, (a, i, t) => {
        const p = out2(a, 0.06 + 0.19 * sqrt(t), 0.65 - 0.15 * t - 0.03 * (i % 2)),
          F = face(p, 0.084 + 0.008 * (i % 2), a, 0.22 + t * 0.5);
        tops.push([a, p]);
        wedges(b, F, 7, 1, { r0: 0.2, cup: -0.36, low: 0.02, fat: 0.86, cs: skirt });
        wedges(b, F, 6, 0.56, { r0: 0.16, cup: 0.42, low: 0.12, fat: 0.92, turn: 0.45, cs: crown });
        cone(b, F, 0.44, 0.54, crown[0], crown2, 5, 0.14);
        disc(b, F, 4, 0.16, 0.56, eye);
      });
      spin(6, (a, i) => fold(b, out2(a, 0.06, 0.14 + 0.05 * i), a + 0.5, 0.24, 0.085, i % 2 ? '#4c7e39' : '#5e9244', { up: 0.6, fall: 0.45 })); // prettier-ignore
      far(b);
      for (const [a, p] of tops) stalk(b, out2(a, 0.03, 0), p, 0.008, '#5a8740', a);
      spin(6, (a, i) => fold(b, out2(a, 0.04, 0.04 + 0.03 * i), a, 0.22, 0.078, i % 2 ? '#447434' : '#56893f', { up: 0.45, fall: 0.4 }), 0.7); // prettier-ignore
    },
  });
const NEW_KINDS = {
  /** spreading mound with crimson-orange-gold tri-color umbel pompoms */
  lantana: {
    h: 0.55,
    w: 0.7,
    ...own,
    draw(b) {
      const tops = [];
      spin(6, (a, i, t) => {
        const p = out2(a, 0.07 + 0.22 * sqrt(t), 0.49 - 0.19 * t + 0.03 * (i % 2)),
          F = face(p, 0.076 + 0.008 * (i % 2), a, 0.25 + t * 0.65);
        tops.push([a, p]);
        wedges(b, F, 5, 1.04, { r0: 0.32, cup: 0.06, low: -0.08, fat: 0.96, cs: ['#d92238', '#c61c30'] });
        wedges(b, F, 5, 0.72, { r0: 0.2, cup: 0.34, low: 0.16, fat: 0.94, turn: 0.62, cs: ['#f56d16', '#fc861c'] });
        disc(b, F, 4, 0.35, 0.44, '#fdd926');
      });
      spin(12, (a, i, t) => fold(b, out2(a, 0.26 * sqrt(t), 0.36 - 0.2 * t), a, 0.15 + 0.03 * (i % 2), 0.095, ['#427832', '#528c3a', '#396b2d'][i % 3], { up: 0.45, fall: 0.5, at: 0.42 }), 0.5); // prettier-ignore
      far(b);
      for (const [a, p] of tops) stalk(b, out2(a, 0.05, 0.04), p, 0.007, '#587e3c', a);
      spin(8, (a, i, t) => fold(b, out2(a, 0.22 * sqrt(t), 0.14 - 0.08 * t), a + 1.1, 0.14, 0.085, i % 2 ? '#3b6d2e' : '#4a8036', { up: 0.35, fall: 0.45 }), 1.2); // prettier-ignore
    },
  },
  /** tall arching dark stems with electric cobalt-blue hooded flowers from jet-black calyces */
  'salvia.blackblue': {
    h: 1.05,
    w: 0.55,
    ...own,
    draw(b) {
      const stems = [];
      spin(5, (a, i, t) => {
        const H = 1.04 - 0.18 * t - 0.04 * (i % 2),
          q = 0.14 + 0.14 * sqrt(t),
          P = (v) => out2(a, 0.03 + q * (0.45 * v + 0.85 * v * v), H * (v - 0.16 * v * v * v));
        stems.push([a, P]);
        stalk(b, P(0.42), P(0.98), 0.007, '#1d1526', a);
        for (let k = 0; k < 5; k++) {
          const v = 0.46 + k * 0.11,
            dir = a + (k % 2 ? 0.95 : -0.95),
            p = P(v),
            F = face(p, 0.058 * (1 - k * 0.07), dir, 1.32);
          b.put([F.at(0, 0.08, -0.18), F.at(-0.7, 0.52, 0.12), F.at(0.7, 0.52, 0.12)], F.N, k % 2 ? '#161020' : '#241833', 0); // prettier-ignore
          b.put([F.at(0, 0.35, 0.08), F.at(-0.55, 0.95, 0.32), F.at(0.4, 1.18, 0.42)], F.N, k % 2 ? '#1446f0' : '#245cff', 0); // prettier-ignore
          b.put([F.at(0, 0.36, 0.02), F.at(0.55, 1.05, -0.22), F.at(-0.45, 1.02, -0.18)], F.N, k % 2 ? '#0e36cf' : '#1b4ce8', 0); // prettier-ignore
        }
      });
      spin(8, (a, i, t) => fold(b, out2(a, 0.08 + 0.1 * t, 0.1 + 0.04 * (i % 3)), a, 0.22, 0.095, ['#5fa43a', '#72b846', '#4d8f34'][i % 3], { up: 0.65, fall: 0.45 }), 0.4); // prettier-ignore
      far(b);
      for (const [a, P] of stems) {
        stalk(b, P(0), P(0.45), 0.008, '#262030', a);
        const top = P(0.98),
          F = face(top, 0.026, a, 0.4);
        b.put([F.at(-0.9, 0.4, 0), F.at(0.9, 0.4, 0), F.at(0, 0, 1.4)], F.N, '#191224', 0);
      }
      spin(8, (a, i, t) => fold(b, out2(a, 0.06 + 0.08 * t, 0.03 + 0.03 * (i % 3)), a + 0.9, 0.18, 0.075, i % 2 ? '#549636' : '#68ac42', { up: 0.5, fall: 0.4 }), 1.1); // prettier-ignore
    },
  },
  /** low bushy pot marigold: multi-layered tangerine-orange double rosettes with olive-yellow centers */
  calendula: {
    h: 0.38,
    w: 0.48,
    ...own,
    draw(b) {
      const tops = [];
      spin(5, (a, i, t) => {
        const p = out2(a, 0.05 + 0.17 * sqrt(t), 0.36 - 0.11 * t + 0.02 * (i % 2)),
          F = face(p, 0.075 + 0.007 * (i % 2), a, 0.22 + t * 0.58);
        tops.push([a, p]);
        wedges(b, F, 9, 1, { r0: 0.18, cup: 0.06, fat: 0.9, cs: ['#f76810', '#fc7f18'] });
        wedges(b, F, 7, 0.68, { r0: 0.16, cup: 0.28, low: 0.08, fat: 0.92, turn: 0.35, cs: ['#ff971e', '#ffac28'] });
        disc(b, F, 4, 0.24, 0.22, '#a4ac24');
      });
      spin(8, (a, i, t) => fold(b, out2(a, 0.12 * sqrt(t), 0.12 - 0.06 * t), a, 0.19, 0.072, ['#7cb454', '#8ec462', '#6ca34a'][i % 3], { up: 0.55, fall: 0.42 }), 0.6); // prettier-ignore
      far(b);
      for (const [a, p] of tops) stalk(b, out2(a, 0.03, 0), p, 0.007, '#6ea248', a);
      spin(6, (a, i, t) => fold(b, out2(a, 0.1 * sqrt(t), 0.05 - 0.03 * t), a + 1.2, 0.16, 0.062, i % 2 ? '#70a84c' : '#82ba58', { up: 0.4, fall: 0.38 }), 1.3); // prettier-ignore
    },
  },
  /** cream-white drooping skirt + sunny canary-yellow ruffled pompom crown + lime center */
  'echinacea.meringue': doubleCone({
    skirt: ['#fffdf4', '#f6efd8'],
    crown: ['#fad832', '#ffe65a'],
    crown2: '#e6ba1e',
    eye: '#88c438',
  }),
  /** coral-peach / magenta-red drooping skirt + rich pompom crown + lime center */
  'echinacea.pompom': doubleCone({
    skirt: ['#ea546a', '#f47864'],
    crown: ['#e03658', '#f66a58'],
    crown2: '#c42246',
    eye: '#94c63c',
  }),
  /** tall single scarlet-vermilion coneflower with dark mahogany-bronze spiky dome */
  'echinacea.scarlet': {
    h: 0.78,
    w: 0.52,
    ...own,
    draw(b) {
      const tops = [];
      spin(5, (a, i, t) => {
        const p = out2(a, 0.05 + 0.19 * sqrt(t), 0.76 - 0.18 * t - 0.03 * (i % 2)),
          F = face(p, 0.098 + 0.008 * (i % 2), a, 0.2 + t * 0.5);
        tops.push([a, p]);
        diamonds(b, F, 7, 1, { r0: 0.16, cup: -0.34, mid: 0.62, mcup: -0.1, fat: 0.76, cs: ['#e22a22', '#f24228', '#c81d22'] }); // prettier-ignore
        cone(b, F, 0.32, 0.42, '#471d16', '#8a3d1c', 5, 0.04);
      });
      spin(6, (a, i) => fold(b, out2(a, 0.06, 0.14 + 0.06 * i), a + 0.6, 0.25, 0.088, i % 2 ? '#4a7c38' : '#5a8e42', { up: 0.65, fall: 0.48 })); // prettier-ignore
      far(b);
      for (const [a, p] of tops) stalk(b, out2(a, 0.03, 0), p, 0.009, '#5a8640', a);
      spin(5, (a, i) => fold(b, out2(a, 0.04, 0.04 + 0.03 * i), a, 0.22, 0.08, i % 2 ? '#437234' : '#53853d', { up: 0.45, fall: 0.4 }), 0.8); // prettier-ignore
    },
  },
  /** low mounding ruffled trumpets with chartreuse-lime rims, velvety violet-purple star veins and cream throats */
  'petunia.veined': {
    h: 0.28,
    w: 0.48,
    ...own,
    draw(b) {
      const tops = [];
      spin(6, (a, i, t) => {
        const p = out2(a, 0.05 + 0.18 * sqrt(t), 0.26 - 0.11 * t + 0.02 * (i % 2)),
          F = face(p, 0.076 + 0.008 * (i % 2), a, 0.45 + t * 0.65);
        tops.push([a, p]);
        wedges(b, F, 5, 1.04, { r0: 0.18, cup: 0.22, low: -0.12, fat: 0.98, cs: ['#c8e458', '#d8ef72'] });
        points(b, F, 5, 0.86, { r0: 0.22, cup: 0.23, low: -0.02, fat: 0.78, cs: ['#49146e', '#5f1d8c'] });
        disc(b, F, 4, 0.24, 0.02, '#faf5cc');
      });
      spin(10, (a, i, t) => fold(b, out2(a, 0.16 * sqrt(t), 0.12 - 0.08 * t), a, 0.15, 0.08, i % 2 ? '#50883c' : '#629c46', { up: 0.32, fall: 0.48 }), 0.5); // prettier-ignore
      far(b);
      for (const [a, p] of tops) stalk(b, out2(a, 0.04, 0.02), p, 0.006, '#5c9142', a);
      spin(6, (a, i, t) => fold(b, out2(a, 0.14 * sqrt(t), 0.05 - 0.03 * t), a + 1.1, 0.13, 0.072, i % 2 ? '#457a36' : '#589040', { up: 0.24, fall: 0.42 }), 1.2); // prettier-ignore
    },
  },
  /** upright collarette bicolor dahlia: crimson-magenta outer rays, creamy-yellow inner collar, golden center */
  'dahlia.collar': {
    h: 0.72,
    w: 0.52,
    ...own,
    draw(b) {
      const tops = [];
      spin(4, (a, i, t) => {
        const p = out2(a, 0.06 + 0.17 * sqrt(t), 0.7 - 0.18 * t),
          F = face(p, 0.11 + 0.008 * (i % 2), a, 0.25 + t * 0.52);
        tops.push([a, p]);
        diamonds(b, F, 8, 1, { r0: 0.14, cup: 0.06, mid: 0.64, mcup: 0.08, fat: 0.9, cs: ['#cc1a52', '#e22864', '#b31446'] }); // prettier-ignore
        points(b, F, 8, 0.58, { r0: 0.18, cup: 0.28, low: 0.12, fat: 0.72, turn: 0.39, cs: ['#fff5b8', '#ffe882'] });
        disc(b, F, 4, 0.24, 0.22, '#f4b61e');
      });
      spin(6, (a, i) => fold(b, out2(a, 0.06, 0.18 + 0.06 * i), a + 0.7, 0.23, 0.11, i % 2 ? '#34642e' : '#427538', { up: 0.45, fall: 0.45 })); // prettier-ignore
      far(b);
      for (const [a, p] of tops) stalk(b, out2(a, 0.03, 0), p, 0.009, '#4c793a', a);
      spin(6, (a, i) => fold(b, out2(a, 0.05, 0.05 + 0.04 * i), a, 0.21, 0.095, i % 2 ? '#2f5b2a' : '#3d6d34', { up: 0.4, fall: 0.42 }), 0.9); // prettier-ignore
    },
  },
  /** bushy golden-yellow notched daisies ringed with a bold crimson-mahogany halo and golden-orange center */
  'coreopsis.gold': {
    h: 0.45,
    w: 0.48,
    ...own,
    draw(b) {
      const tops = [];
      spin(7, (a, i, t) => {
        const p = out2(a, 0.05 + 0.19 * sqrt(t), 0.43 - 0.13 * t + 0.02 * (i % 2)),
          F = face(p, 0.068 + 0.007 * (i % 2), a, 0.22 + t * 0.55);
        tops.push([a, p]);
        wedges(b, F, 8, 1, { r0: 0.18, cup: 0.04, fat: 0.86, cs: ['#fad01c', '#ffe038'] });
        disc(b, F, 5, 0.48, 0.06, i % 2 ? '#8c171f' : '#a81e24');
        disc(b, F, 4, 0.22, 0.12, '#f29418');
      });
      spin(8, (a, i, t) => fold(b, out2(a, 0.1 * sqrt(t), 0.12 - 0.06 * t), a, 0.19, 0.042, i % 2 ? '#5a913e' : '#6ea34a', { up: 0.85, fall: 0.4 }), 0.5); // prettier-ignore
      far(b);
      for (const [a, p] of tops) stalk(b, out2(a, 0.04, 0), p, 0.005, '#689844', a);
      spin(6, (a, i, t) => fold(b, out2(a, 0.11 * sqrt(t), 0.04 - 0.02 * t), a + 1.1, 0.16, 0.036, i % 2 ? '#4d8236' : '#609642', { up: 0.75, fall: 0.35 }), 1.2); // prettier-ignore
    },
  },
  /** low mounded accent foliage of broad scalloped mahogany-burgundy maple leaves with silvery sheen */
  heuchera: {
    h: 0.32,
    w: 0.52,
    ...own,
    draw(b) {
      spin(12, (a, i, t) => {
        const q = 0.05 + 0.18 * sqrt(t),
          y = 0.23 - 0.14 * t + 0.02 * (i % 3);
        scallop(b, out2(a, q, y), 0.095 + 0.016 * (i % 2), a, 0.28 + t * 0.65, ['#6a2134', '#561b2c', '#7c2a3e'][i % 3], i % 3 === 0 ? '#906274' : '#803448', 6); // prettier-ignore
      });
      for (const [a, h] of [
        [0.7, 0.31],
        [3.8, 0.29],
      ]) {
        const p = out2(a, 0.08, h);
        stalk(b, out2(a, 0.02, 0.08), p, 0.004, '#6b2838', a);
        const F = face(p, 0.026, a, 0.8);
        b.put([F.at(0, 0, 0.8), F.at(-0.9, 0.7, -0.3), F.at(0.9, 0.7, -0.3)], F.N, '#f2c4cc', 0);
      }
      far(b);
      spin(6, (a, i, t) => {
        const p = out2(a, 0.14 * sqrt(t), 0.08 - 0.04 * t);
        scallop(b, p, 0.082, a + 0.5, 0.4 + t * 0.5, '#521828', '#702a3c', 5);
        stalk(b, out2(a, 0.03, 0), p, 0.005, '#5c1f30', a);
      }, 0.9); // prettier-ignore
    },
  },
  /** airy perennial with nodding lavender-blue/periwinkle star-bell blooms, cream tips and yellow centers */
  columbine: {
    h: 0.52,
    w: 0.45,
    ...own,
    draw(b) {
      const tops = [];
      spin(6, (a, i, t) => {
        const p = out2(a, 0.06 + 0.16 * sqrt(t), 0.5 - 0.15 * t + 0.02 * (i % 2)),
          F = face(p, 0.06 + 0.006 * (i % 2), a, 1.38 + t * 0.35);
        tops.push([a, p]);
        points(b, F, 5, 1, { r0: 0.22, cup: -0.18, low: 0.02, fat: 0.78, cs: ['#6874de', '#7c88ec'] });
        wedges(b, F, 5, 0.58, { r0: 0.14, cup: 0.36, low: 0.06, fat: 0.82, turn: 0.63, cs: ['#fcf8e8', '#f2ebd0'] });
        disc(b, F, 4, 0.2, 0.34, '#f7d038');
        for (const t2 of [0.5, 3.6]) b.put([F.at(t2 - 0.3, 0.26, -0.05), F.at(t2 + 0.3, 0.26, -0.05), F.at(t2, 0.42, -0.82)], F.N, '#5460c6', 0); // prettier-ignore
      });
      spin(6, (a, i) => fold(b, out2(a, 0.08, 0.08 + 0.03 * (i % 3)), a, 0.16, 0.095, i % 2 ? '#508a56' : '#629e68', { up: 0.5, fall: 0.45 }), 0.4); // prettier-ignore
      far(b);
      for (const [a, p] of tops) stalk(b, out2(a, 0.03, 0), p, 0.005, '#5a8e58', a);
      spin(8, (a, i, t) => fold(b, out2(a, 0.12 * sqrt(t), 0.04 + 0.04 * (i % 2)), a + 1.1, 0.12, 0.072, i % 2 ? '#49804f' : '#5c9662', { up: 0.42, fall: 0.4 }), 1.2); // prettier-ignore
    },
  },
  /** tiny border bulb with glossy green strap leaves and bright cornflower-blue 6-pointed nodding stars */
  squill: {
    h: 0.16,
    w: 0.28,
    ...own,
    draw(b) {
      const tops = [];
      spin(6, (a, i, t) => {
        const p = out2(a, 0.03 + 0.095 * sqrt(t), 0.15 - 0.055 * t),
          F = face(p, 0.038 + 0.004 * (i % 2), a, 0.9 + t * 0.35);
        tops.push([a, p]);
        points(b, F, 6, 1, { r0: 0.16, cup: 0.14, fat: 0.76, cs: ['#3876f4', '#508eff', '#2862de'] });
        disc(b, F, 3, 0.22, 0.12, '#dcebff');
      });
      spin(8, (a, i) => fold(b, out2(a, 0.02, 0), a, 0.135 + 0.02 * (i % 2), 0.024, i % 2 ? '#3a7e36' : '#4d9442', { up: 0.95, fall: 0.7 }), 0.4); // prettier-ignore
      far(b);
      for (const [a, p] of tops) stalk(b, out2(a, 0.015, 0), p, 0.004, '#44863c', a);
      spin(4, (a, i) => fold(b, out2(a, 0.03, 0), a + 0.8, 0.12, 0.022, i % 2 ? '#347432' : '#468a3e', { up: 0.8, fall: 0.65 }), 1.1); // prettier-ignore
    },
  },
  /** ground-hugging symmetrical fleshy green succulent rosettes nestled against dark river cobbles with pale-pink star blooms */
  henchicks: {
    h: 0.12,
    w: 0.34,
    ...own,
    draw(b) {
      rosette(b, [0, 0.008, 0], 0.088, 8, 6, 3);
      for (const [a, q, r] of [
        [0.4, 0.115, 0.056],
        [2.5, 0.11, 0.052],
        [4.6, 0.12, 0.054],
      ])
        rosette(b, out2(a, q, 0.006), r, 6, 4, 0);
      const blooms = [];
      for (const [a, q, h] of [
        [1.3, 0.06, 0.115],
        [3.5, 0.075, 0.105],
        [5.4, 0.055, 0.12],
      ]) {
        const p = out2(a, q, h),
          F = face(p, 0.028, a, 0.35);
        blooms.push([a, p]);
        points(b, F, 5, 1, { r0: 0.18, cup: 0.22, fat: 0.8, cs: ['#f4b6c8', '#fce0e8'] });
      }
      far(b);
      for (const [a, p] of blooms) stalk(b, out2(a, 0.02, 0.02), p, 0.005, '#7c9a68', a);
      for (const [a, q, r, c] of [
        [1.45, 0.135, 0.044, '#48464a'],
        [3.55, 0.14, 0.038, '#5c585c'],
        [5.55, 0.13, 0.042, '#3b3a3e'],
      ]) {
        const p = out2(a, q, 0.005),
          F = face(p, r, a, 0.15);
        cone(b, F, 1, 0.55, c, tone(c, 0.14), 5, 0);
      }
    },
  },
};
Object.assign(KINDS, NEW_KINDS);
export const GRANDMA_KINDS = Object.keys(NEW_KINDS);
