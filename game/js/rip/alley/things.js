// Everything in the alley that is not a house: the ground, walls and fences, stairs, the notice board, lantern strings, what lies beyond the
// roofs. Kit pieces in the manner of game/js/map/street.js. Pure, runs in node.
import { tone, dice } from '../../map/shape.js';
import { cable } from '../../map/street.js';
import { C } from './look.js';
import { holdOn, slope, ridge } from './houses.js';
import { beam, flat, rect, disc, lit, sign, lantern, pool } from './wood.js';
import { washing } from './fronts.js';
import { planter, bicycle, bottles } from './small.js';
import { BOWL_AT } from './plan.js';
const { PI, cos, sin, hypot, atan2, round, max, min } = Math,
  W = (o) => ({ m: 'wall', s: null, ...o });
/** the middle of the paved strip, from the home to the bath house */
const WAY = [[0, 21], [0, 19.4], [0, 13], [0, 7.6], [1.15, 4.7], [3.3, 2.1], [4.05, -1], [4.0, -5], [4.0, -12], [4.05, -20.4], [4.05, -22]]; // prettier-ignore
/** a point on it: s from 0 to 1 over all of its length, t metres to the right */
const way = (() => {
  const L = [],
    at = (u) => {
      const i = min(WAY.length - 4, Math.floor(u)),
        t = u - i,
        P = WAY.slice(i, i + 4);
      return [0, 1].map((k) => {
        const [a, b, c, d] = P.map((p) => p[k]);
        return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      });
    };
  let l = 0,
    o = at(0);
  for (let i = 0; i <= 400; i++) {
    const p = at((i / 400) * (WAY.length - 3) * 0.9999);
    l += hypot(p[0] - o[0], p[1] - o[1]);
    L.push([l, ...p]);
    o = p;
  }
  return {
    long: l,
    at(s, t) {
      let i = 1;
      while (i < 400 && L[i][0] < s) i++;
      const [a, b] = [L[i - 1], L[i]],
        k = (s - a[0]) / (b[0] - a[0] || 1),
        d = [b[1] - a[1], b[2] - a[2]],
        n = hypot(...d) || 1;
      return [a[1] + d[0] * k - (d[1] / n) * t, 0, a[2] + d[1] * k + (d[0] / n) * t];
    },
  };
})();
/** a round patch, as an outline from above: [x, z], ... */
const patch = (x, z, a, b, seed = 1) =>
  Array.from({ length: 16 }, (_, i) => {
    const t = (i / 16) * 2 * PI,
      l = 1 + 0.13 * sin(2 * t + seed) + 0.08 * sin(3 * t - seed * 2);
    return [x + cos(t) * a * l, z - sin(t) * b * l];
  });
/** what is left of the outline P (no hollows, turning left seen from above) when Q is cut out of it: a list of outlines */
const without = (P, Q) => {
  const [a, b] = [P, Q].map((l) => [0, 1].map((k) => [min(...l.map((p) => p[k])), max(...l.map((p) => p[k]))]));
  if ([0, 1].some((k) => a[k][0] >= b[k][1] || b[k][0] >= a[k][1])) return [P];
  const out = [],
    // the part of L on one side (q 1: outside, -1: inside) of the line from u to v
    side = (L, u, v, q) =>
      L.flatMap((p, i) => {
        const n = L[(i + 1) % L.length],
          f = (e) => q * ((v[0] - u[0]) * (e[1] - u[1]) - (v[1] - u[1]) * (e[0] - u[0])),
          [g, h] = [f(p), f(n)],
          t = g / (g - h);
        return [...(g >= 0 ? [p] : []), ...(g * h < 0 ? [[p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]] : [])];
      }),
    size = (L) => L.reduce((s, p, i) => s + p[0] * L[(i + 1) % L.length][1] - L[(i + 1) % L.length][0] * p[1], 0) / 2;
  let rest = P;
  for (let i = 0; i < Q.length && rest.length > 2; i++) {
    const [u, v] = [Q[i], Q[(i + 1) % Q.length]],
      o = side(rest, u, v, 1);
    if (o.length > 2 && size(o) < -1e-4) out.push(o);
    rest = side(rest, u, v, -1);
  }
  return rest.length > 2 && size(rest) < -1e-5 ? out : [P];
};
export const THINGS = {
  jground: {
    label: 'The ground',
    defaults: { size: [24, 0.5, 54] },
    options: {},
    build(it, out) {
      out.with({ m: 'ground', s: 'ground' }, () => {
        out.span([-30, -0.5, -48], [38, 0, 44], { c: C.road, skip: 'XxyYzZ' });
      });
      // Three heights, 1.5 cm apart, so that nothing flickers from far away: the road; the earth and the sand, each cut out of what it lies
      // on; the stones. Feet stand on the middle one
      const LOW = -0.015,
        TOP = 0.015,
        earth = [],
        lay = (P, c) => {
          for (const Q of P.length > 8 ? P.map((p, i) => [mid(P), p, P[(i + 1) % P.length]]) : [P]) {
            const now = earth.splice(0).flatMap((e) => without(e.P, Q).map((q) => ({ P: q, c: e.c })));
            earth.push(...now, { P: Q, c });
          }
        },
        mid = (P) => [0, 1].map((k) => P.reduce((s, p) => s + p[k] / P.length, 0)),
        box = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; // prettier-ignore
      const r = dice(8),
        G = (P, c) => out.poly(P, { m: 'ground', c, s: null }),
        [bx, bz] = [BOWL_AT.x, BOWL_AT.z];
      // the yard: trodden earth, paler in the middle
      G([[-30, LOW, 44], [38, LOW, 44], [38, LOW, -48], [-30, LOW, -48]], C.road); // prettier-ignore
      lay(box(2.4, -8.8, 12.4, 2.25), '#c79a80');
      lay(patch(bx + 0.3, bz, 4.7, 4.5, 2), '#d3a88a');
      // the garden behind the wall
      lay(box(-1.9, -11.2, 2.2, 2), '#b3a565');
      lay(patch(0.4, -5.6, 1.5, 3.4, 4), '#c4b173');
      // old repairs in the asphalt, each one large and flat
      for (const [x, z, a, b, k] of [[-1.3, 16.8, 0.6, 1.1, -0.1], [1.4, 11.2, 0.42, 1.5, 0.1], [-1.35, 8.2, 0.5, 0.9, 0.09], [5.2, -11.6, 0.5, 1.3, -0.08], [2.85, -14.2, 0.4, 1.4, 0.09], [6.6, -19, 1.2, 0.7, -0.08]]) lay(patch(x, z, a, b, x * 3 + z), tone(C.road, k)); // prettier-ignore
      // the paved strip: big flags, three abreast, joints a shade darker
      const w = 2.05;
      for (let i = 0; i < 90; i++) {
        const q = (k) => [way.at((way.long * k) / 90, -w / 2 - 0.03), way.at((way.long * k) / 90, w / 2 + 0.03)],
          [a, b] = q(i),
          [d, c] = q(i + 1);
        if (hypot((a[0] + c[0]) / 2 - bx, (a[2] + c[2]) / 2 - bz) < 3.35) continue;
        lay(
          [a, b, c, d].map(([x, , z]) => [x, z]),
          tone(C.stone2, -0.24),
        );
      }
      const ROUND = Array.from({ length: 26 }, (_, i) => [
        bx + cos((i / 13) * PI) * 2.98,
        bz - sin((i / 13) * PI) * 2.98,
      ]); // the rings of the bowl
      for (let j = 0; j < 3; j++) {
        let s = 0.2 + j * 0.31;
        while (s < way.long - 0.9) {
          const l = 0.62 + r() * 0.5,
            t0 = -w / 2 + (w * j) / 3 + 0.012,
            t1 = -w / 2 + (w * (j + 1)) / 3 - 0.012,
            P = [way.at(s, t0), way.at(s, t1), way.at(s + l - 0.024, t1), way.at(s + l - 0.024, t0)],
            m = [(P[0][0] + P[2][0]) / 2, (P[0][2] + P[2][2]) / 2];
          if (hypot(m[0] - bx, m[1] - bz) > 3.3) {
            const k = tone(C.stone, r.of([0, 0, 0.05, -0.05, 0.1, -0.09]));
            for (const q of without(P.map(([x, , z]) => [x, z]), ROUND)) G(q.map(([x, z]) => [x, TOP, z]), k); // prettier-ignore
          }
          s += l;
        }
      }
      // gutters under the eaves: a dark line and its covers
      for (const [x0, z0, x1, z1] of [
        [-1.93, 19.6, -1.93, 5.2],
        [1.93, 19.6, 1.93, 7.4],
        [2.42, -9.1, 2.42, -19.6],
        [5.72, -9.1, 5.72, -19.6],
      ]) {
        // prettier-ignore
        const L = hypot(x1 - x0, z1 - z0),
          n = round(L / 0.6),
          e = 0.13;
        lay(box(x0 - e, z1, x0 + e, z0), tone(C.road, -0.45));
        for (let i = 0; i < n; i++) {
          const a = z0 - (L * i) / n - 0.015,
            b = z0 - (L * (i + 1)) / n + 0.015;
          G(
            [
              [x0 - e, TOP, a],
              [x0 + e, TOP, a],
              [x0 + e, TOP, b],
              [x0 - e, TOP, b],
            ],
            tone(C.stone2, r.of([0, 0.06, -0.06, 0.1])),
          );
        }
      }
      // two rings of stone round the public bowl
      for (const [r0, r1, n, c] of [[1.75, 2.3, 20, C.stone], [2.34, 2.95, 26, '#e3c4a4']]) // prettier-ignore
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * PI + 0.012,
            b = ((i + 1) / n) * 2 * PI - 0.012,
            q = (t, l) => [bx + cos(t) * l, TOP, bz - sin(t) * l];
          G([q(a, r0), q(a, r1), q(b, r1), q(b, r0)], tone(c, r.of([0, 0, 0.06, -0.06])));
        }
      out.poly(
        disc(bx, 0, 1.7, 28).map(([x, z]) => [x, TOP, bz - z]),
        { m: 'ground', c: '#b98a78', s: null },
      );
      // moss where nobody walks
      for (const [x, z, a, b] of [[11.1, -3.6, 1.35, 1.5]]) lay(patch(x, z, a, b, x + z), C.moss); // prettier-ignore
      for (const e of earth) G(e.P.map(([x, z]) => [x, 0, z]), e.c); // prettier-ignore
    },
  },
  jsteps: {
    label: 'Wooden steps',
    defaults: { size: [0.95, 2.9, 3.4] },
    options: {},
    build(it, out) {
      const [w, h, d] = it.size,
        n = 14,
        c = C.wood2;
      for (let i = 0; i < n; i++) {
        const y = (h * (i + 1)) / n,
          z = (-d * (i + 0.5)) / n;
        out.box([0, y - 0.03, z], [w, 0.06, d / n + 0.05], {
          m: 'wall',
          c: i % 2 ? C.pale : tone(C.pale, -0.08),
          s: 'deck',
        });
      }
      const a = atan2(h, d),
        L = hypot(h, d);
      for (const x of [0.02 - w / 2, w / 2 - 0.02])
        out.box([x, h / 2 - 0.02, -d / 2], [0.06, 0.2, L], { m: 'wall', c, s: null, pitch: a });
      // the rail on the outer side
      for (const k of [0.02, 0.35, 0.68, 0.99])
        out.box([w / 2, h * k + 0.48, -d * k], [0.06, 1.0, 0.06], { m: 'wall', c, s: null });
      out.box([w / 2, h / 2 + 0.95, -d / 2], [0.07, 0.07, L], { m: 'wall', c: tone(c, 0.1), s: null, pitch: a });
      out.box([w / 2, h / 2 + 0.55, -d / 2], [0.04, 0.05, L], { m: 'wall', c, s: null, pitch: a });
      out.hardBox([w / 2, h / 2 + 0.55, -d / 2], [0.06, 0.9, L], { s: 'wood', pitch: a, d: 1 });
    },
  },
  /** the roof you can live on. rail: [x0, x1] pieces along the front */
  jdeck: {
    label: 'A deck on a roof',
    defaults: { size: [5.8, 0, 4.2], rail: [] },
    options: {},
    build(it, out) {
      const [w, , d] = it.size,
        c = C.wood2,
        n = 13;
      out.hardBox([0, -0.05, -d / 2], [w, 0.1, d], { s: 'deck' });
      for (let i = 0; i < n; i++) out.box([0, -0.04, (-d * (i + 0.5)) / n], [w + 0.1, 0.08, d / n - 0.02], W({ m: 'mark', c: tone(C.pale, [0, 0.07, -0.06][i % 3]), skip: 'y' })); // prettier-ignore
      out.poly(
        [
          [-w / 2, -0.05, 0],
          [w / 2, -0.05, 0],
          [w / 2, -0.05, -d],
          [-w / 2, -0.05, -d],
        ],
        W({ m: 'ground', c: C.beam }),
      );
      holdOn(out, -w / 2, w / 2, 0.02, 0.04);
      const rail = (x0, x1) => {
        const k = max(1, round((x1 - x0) / 1.1));
        for (let i = 0; i <= k; i++)
          beam(out, [x0 + ((x1 - x0) * i) / k - 0.035, 0, -0.09], [x0 + ((x1 - x0) * i) / k + 0.035, 0.9, -0.02], c);
        for (const y of [0.3, 0.6]) beam(out, [x0, y, -0.075], [x1, y + 0.05, -0.035], c);
        beam(out, [x0 - 0.06, 0.88, -0.1], [x1 + 0.06, 0.94, 0.0], tone(c, 0.12));
        out.hardBox([(x0 + x1) / 2, 0.47, -0.05], [x1 - x0, 0.94, 0.1], { s: 'wood', d: 1 });
      };
      for (const [a, b] of it.rail) rail(a, b);
      out.in(-w / 2, 0, -d / 2, -PI / 2, (o) => o === out && rail(-d / 2, d / 2));
      // a frame of poles: washing on one side, morning glories on the other
      const P = (x, z) => out.box([x, 1.15, z], [0.07, 2.3, 0.07], { m: 'wall', c, s: 'wood', d: 1 });
      for (const x of [-2.75, -0.35, 2.7]) P(x, -d + 0.2);
      for (const x of [-2.75, -0.35]) P(x, -d + 1.75);
      for (const z of [-d + 0.2, -d + 1.75]) beam(out, [-2.95, 2.26, z - 0.04], [-0.15, 2.36, z + 0.04], c);
      for (let i = 0; i < 6; i++)
        beam(out, [-2.75 + i * 0.48 - 0.03, 2.36, -d - 0.05], [-2.75 + i * 0.48 + 0.03, 2.42, -d + 2.0], tone(c, 0.1));
      const r = dice(5);
      for (let i = 0; i < 9; i++) out.leaves([-2.7 + (i % 5) * 0.56 + r() * 0.2, 2.42 + r() * 0.08, -d + 0.25 + (i % 3) * 0.6], 0.3 + r() * 0.08, { c: i % 2 ? '#6f8f45' : '#86a44e', bloom: ['#7f7fe0', C.pink, '#b9a5e8'][i % 3], tufts: 5, dabs: 6, d: 1, seed: i, s: null }); // prettier-ignore
      for (let i = 0; i < 5; i++) out.leaves([-2.76, 0.5 + i * 0.42, -d + 0.22], 0.2 - i * 0.01, { c: '#6f8f45', bloom: '#7f7fe0', tufts: 4, dabs: 5, d: 1, seed: i + 20, s: null }); // prettier-ignore
      out.rod([-0.35, 2.2, -d + 0.2], [2.7, 2.2, -d + 0.2], 0.016, W({ c: C.pale }));
      washing(out, -0.2, 2.6, 2.18, -d + 0.2, 'towel,sheet,shirt,towel', 3);
      // the bench under the leaves: the best seat in the alley
      out.box([-1.4, 0.375, -d + 0.9], [1.5, 0.055, 0.4], { m: 'wall', c: C.red, s: 'wood' });
      for (const x of [-2.0, -0.8]) out.box([x, 0.18, -d + 0.9], [0.07, 0.36, 0.32], { m: 'wall', c, s: 'wood', d: 1 });
      for (const [x, z, k, q] of [[2.6, -0.45, 1.0, 'geranium'], [2.62, -0.9, 0.85, 'tin'], [2.6, -1.35, 0.95, 'fern'], [-2.62, -0.5, 1.0, 'tin'], [-2.6, -1.0, 0.9, 'geranium']]) planter(out, x, z, k, q); // prettier-ignore
      lantern(out, -0.35, 2.28, -d + 1.75, { c: '#ffe7b8', k: 0.9 });
      lantern(out, -2.75, 2.28, -d + 1.75, { c: C.red, k: 0.9 });
      pool(out, -1.5, 0.012, -d + 1.5, 1.35, 0.9, { a: 0.34 });
    },
  },
  jwall: {
    label: 'A garden wall with tiles on it',
    defaults: { size: [6, 1.75, 0.24] },
    options: {},
    build(it, out) {
      const [w, h, t] = it.size,
        c = it.c || C.plaster;
      out.box([0, h / 2, 0], [w, h, t], { m: 'wall', c, s: 'house', skip: 'y' });
      for (const q of [-1, 1])
        out.box([0, 0.17, q * (t / 2 + 0.012)], [w + 0.03, 0.34, 0.03], W({ c: C.stone2, skip: 'y' }));
      for (const q of [0, PI]) out.in(0, 0, 0, q, (o) => slope(o, -w / 2, w / 2, h, t / 2 + 0.16, 0.16, t / 2 + 0.16, { s: null, rafters: 0, thick: 0.06, pitch: 0.24 })); // prettier-ignore
      out.box([0, h + 0.19, 0], [w, 0.1, 0.14], W({ c: tone(C.tile, 0.1) }));
      out.hardBox([0, h + 0.09, 0], [w, 0.24, t + 0.24], { s: 'roof', d: 1 });
      for (const q of [0, PI]) out.in(0, 0, 0, q, (o) => holdOn(o, -w / 2, w / 2, h + 0.2, t / 2 + 0.13));
    },
  },
  /** split bamboo between posts */
  jfence: {
    label: 'A bamboo fence',
    defaults: { size: [3, 1.6, 0.1] },
    options: {},
    build(it, out) {
      const [w, h] = it.size,
        n = round(w / 0.13),
        c = '#c9a35c';
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / n;
        out.span([x - 0.056, 0.02, -0.03], [x + 0.056, h - ((i * 7) % 3) * 0.02, 0.03], W({ c: tone(c, [0, 0.1, -0.08, 0.04][(i * 5) % 4]), skip: 'y' })); // prettier-ignore
      }
      for (const y of [0.35, h * 0.62, h - 0.2]) for (const q of [-1, 1]) beam(out, [-w / 2, y, q * 0.05 - 0.02], [w / 2, y + 0.05, q * 0.05 + 0.02], tone(c, -0.3)); // prettier-ignore
      for (const x of [-w / 2, w / 2]) out.box([x, h / 2 + 0.05, 0], [0.1, h + 0.1, 0.1], W({ c: C.beam, skip: 'y' }));
      out.hardBox([0, h / 2, 0], [w, h, 0.14], { s: 'wood' });
    },
  },
  jcrate: {
    label: 'A crate',
    defaults: { size: [0.8, 0.8, 0.8] },
    options: {},
    build(it, out) {
      const [w, h, d] = it.size,
        c = it.c || C.wood2,
        k = max(2, round(h / 0.27));
      out.box([0, h / 2, 0], [w - 0.04, h - 0.02, d - 0.04], { m: 'wall', c: tone(c, -0.25), s: null });
      out.hardBox([0, h / 2, 0], [w, h, d], { s: 'wood' });
      for (let i = 0; i < 4; i++)
        out.in(0, 0, 0, (i * PI) / 2, (o) => {
          const a = (i % 2 ? d : w) / 2,
            z = (i % 2 ? w : d) / 2;
          for (let j = 0; j < k; j++) o.span([-a, (h * j) / k + 0.015, z - 0.03], [a, (h * (j + 1)) / k - 0.015, z], W({ c: tone(c, [0, 0.08, -0.05][j % 3]), skip: 'z' })); // prettier-ignore
          for (const q of [-1, 1])
            beam(o, [q * (a - 0.05) - 0.05, 0, z], [q * (a - 0.05) + 0.05, h - 0.03, z + 0.02], tone(c, 0.12), {
              skip: 'z',
            });
        });
      // the lid stands out over the boards and the corner posts
      out.box([0, h - 0.02, 0], [w + 0.07, 0.04, d + 0.07], W({ c: C.pale }));
      holdOn(out, -w / 2, w / 2, h, d / 2);
      if (it.bottles) out.in(0, h, 0, 0.2, (o) => bottles(o, 0, 0));
    },
  },
  jring: {
    label: 'A round bench',
    defaults: { size: [0.95, 0.42, 0.95] },
    options: {},
    build(it, out) {
      const [r, h] = it.size;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 2 * PI + 0.01,
          b = ((i + 1) / 16) * 2 * PI - 0.01,
          q = (t, l, y) => [cos(t) * l, y, -sin(t) * l];
        out.poly(
          [q(a, 0.42, h), q(a, r + 0.04, h), q(b, r + 0.04, h), q(b, 0.42, h)],
          W({ c: tone(C.pale, [0, 0.07, -0.05][i % 3]) }),
        );
        out.poly(
          [q(a, r + 0.04, h - 0.07), q(b, r + 0.04, h - 0.07), q(b, r + 0.04, h), q(a, r + 0.04, h)],
          W({ c: C.wood2 }),
        );
      }
      out.drum([0, 0, 0], r - 0.14, h - 0.03, { m: 'wall', c: C.stone2, s: null, seg: 20 });
      out.hard({ t: 'cyl', c: out.P(0, h / 2, 0), r, h: h / 2 }, { s: 'wood' });
      out.lathe(
        [0, h - 0.02, 0],
        [
          [0.42, 0],
          [0, 0.01],
        ],
        { m: 'ground', c: '#6e4a4a', s: null, seg: 16 },
      );
    },
  },
  /** a board of news under a small roof, and a telephone on its shelf */
  jnews: {
    label: 'Notice board and telephone',
    defaults: { size: [2.6, 2.4, 0.3] },
    options: {},
    build(it, out) {
      const c = C.wood;
      for (const x of [-0.98, 0.98]) out.box([x, 1.15, 0], [0.09, 2.3, 0.09], { m: 'wall', c, s: 'wood', d: 1 });
      out.box([0, 1.5, 0], [1.88, 1.12, 0.06], { m: 'wall', c: '#6f8f6a', s: 'wood' });
      for (const y of [0.92, 2.04]) beam(out, [-0.98, y, -0.04], [0.98, y + 0.07, 0.07], tone(c, 0.1));
      sign(out, 'keijiban', 0, 2.25, 0.03, 1.15, { board: c, t: 0.025, edge: 0.03 });
      for (const [n, x, y, w, r] of [['poster2', -0.62, 1.52, 0.52, 0.02], ['note1', -0.1, 1.76, 0.38, -0.05], ['note2', -0.08, 1.31, 0.3, 0.04], ['poster3', 0.36, 1.56, 0.46, -0.02], ['note1', 0.72, 1.24, 0.3, 0.06], ['note2', 0.77, 1.7, 0.24, -0.06]]) sign(out, n, x, y, 0.036, w, { roll: r }); // prettier-ignore
      for (const [x, y, k] of [[-0.62, 1.84, C.red], [-0.1, 1.88, C.butter], [-0.08, 1.48, C.butter], [0.36, 1.85, C.red], [0.77, 1.84, C.indigo]]) flat(out, disc(x, y, 0.018, 7), 0.05, k); // prettier-ignore
      // solid in front. The half over the garden wall is not, or nobody could walk along the wall
      for (const q of [0, PI]) out.in(0, 0, 0, q, (o) => slope(o, -1.2, 1.2, 2.42, 0.36, 0.2, 0.36, { s: q ? null : 'roof', hold: 0, rafters: 0, thick: 0.05, pitch: 0.24 })); // prettier-ignore
      out.box([0, 2.64, 0], [2.44, 0.1, 0.12], W({ c: tone(C.tile, 0.1) }));
      lit.box(out, [0, 2.36, 0.12], [1.3, 0.04, 0.06], '#ffeab0');
      pool(out, 0, 1.6, 0.045, 0.9, 0.5, { wall: 1, a: 0.26 });
      pool(out, 0.2, 0.014, 0.62, 1.3, 0.5, { a: 0.36 });
      // the telephone: pink, with a cord, in a wooden box with its own little lamp
      out.in(1.45, 0, 0.04, 0, (o) => {
        o.box([0, 0.86, 0], [0.56, 0.05, 0.36], { m: 'wall', c: C.pale, s: 'wood' });
        for (const x of [-0.25, 0.25]) o.box([x, 1.0, -0.02], [0.05, 2.0, 0.28], { m: 'wall', c, s: 'wood', d: 1 });
        lit.flat(o, rect(-0.22, 0.89, 0.22, 1.82), -0.13, '#ffd68c');
        o.box([0, 2.02, 0.02], [0.68, 0.06, 0.44], W({ c: C.tile }));
        sign(o, 'denwa', 0, 1.9, 0.12, 0.44, { board: c, t: 0.02, edge: 0.02 });
        o.poly(
          [
            [-0.15, 0.89, 0.13],
            [0.15, 0.89, 0.13],
            [0.12, 1.08, 0.0],
            [-0.12, 1.08, 0.0],
          ],
          W({ c: C.pink }),
        );
        o.span([-0.13, 0.885, -0.12], [0.13, 1.08, 0.005], W({ c: tone(C.pink, -0.12) }));
        o.poly(
          [
            [-0.06, 0.93, 0.115],
            [0.06, 0.93, 0.115],
            [0.05, 1.03, 0.045],
            [-0.05, 1.03, 0.045],
          ],
          W({ c: C.cream, m: 'mark' }),
        );
        o.tube(
          [
            [-0.17, 1.13, -0.04],
            [-0.12, 1.155, -0.04],
            [0.12, 1.155, -0.04],
            [0.17, 1.13, -0.04],
          ],
          0.03,
          W({ c: tone(C.pink, 0.15) }),
        );
        o.tube(
          [
            [-0.16, 1.12, -0.02],
            [-0.22, 1.0, 0.1],
            [-0.18, 0.92, 0.12],
            [-0.13, 0.94, 0.05],
          ],
          0.009,
          W({ c: C.navy }),
        );
      });
    },
  },
  /** the body of the public bowl: life.js draws it */
  jbowl: {
    label: 'The public bowl, to walk against',
    defaults: { size: [1.22, 0.4, 1.22] },
    options: {},
    build: (it, out) =>
      out.hard({ t: 'cyl', c: out.P(0, it.size[1] / 2, 0), r: it.size[0], h: it.size[1] / 2 }, { s: 'wood' }),
  },
  jpost: {
    label: 'Post box',
    defaults: { size: [0.44, 1.35, 0.44] },
    options: {},
    build(it, out) {
      out.lathe([0, 0, 0], [[0.23, 0], [0.23, 0.12], [0.17, 0.15], [0.19, 0.2], [0.19, 1.05], [0.235, 1.07], [0.235, 1.13], [0.2, 1.22], [0.1, 1.3], [0, 1.32]], { m: 'wall', c: '#e24230', s: 'metal', seg: 20, as: 'cyl' }); // prettier-ignore
      out.box([0, 0.93, 0.185], [0.21, 0.05, 0.03], W({ c: C.navy }));
      sign(out, 'mail', 0, 0.62, 0.197, 0.15);
    },
  },
  jpole: {
    label: 'Power pole',
    defaults: { size: [1.5, 7.6, 0.3], arm: 0 },
    options: {},
    build(it, out) {
      const h = it.size[1],
        c = '#8a6262';
      out.lathe([0, 0, 0], [[0.13, 0], [0.095, h], [0, h + 0.02]], { m: 'wall', c, s: 'wood', seg: 9, as: 'cyl' }); // prettier-ignore
      for (const y of [h - 0.4, h - 0.95]) out.box([0, y, 0.09], [1.3, 0.09, 0.09], W({ c: tone(c, 0.1) }));
      for (const x of [-0.55, 0.55]) for (const y of [h - 0.4, h - 0.95]) out.lathe([x, y + 0.05, 0.09], [[0.03, 0], [0.045, 0.05], [0.02, 0.12], [0, 0.12]], W({ c: '#e6e2d8', seg: 7 })); // prettier-ignore
      if (it.can) out.lathe([0.36, h - 2.4, 0], [[0, 0], [0.2, 0], [0.22, 0.08], [0.22, 0.68], [0.16, 0.76], [0, 0.76]], W({ c: '#8a93b5', seg: 12 })); // prettier-ignore
      // its own lamp, bent over the way
      out.tube(
        [
          [0, 4.55, 0.1],
          [0, 4.85, 0.35],
          [0, 4.8, 0.75],
        ],
        0.025,
        W({ c: C.beam }),
      );
      out.lathe(
        [0, 4.62, 0.78],
        [
          [0.2, 0],
          [0.06, 0.13],
          [0.03, 0.18],
        ],
        W({ c: '#3f7f6c', seg: 12 }),
      );
      out.ball([0, 4.6, 0.78], 0.085, { m: 'glow', c: '#fff0c0', s: null, seg: 10, rings: 6 });
      flat(out, rect(-0.1, 1.45, 0.1, 1.95), 0.128, C.butter);
      flat(out, rect(-0.1, 1.45, 0.1, 1.55), 0.13, C.indigo);
    },
  },
  /** wires overhead: [[from, to, sag], ...] in the place's own space */
  jwires: {
    label: 'Wires',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      for (const [a, b, s] of it.list) cable(out, a, b, s, { r: 0.013, n: 8, c: '#4a3a5e', s: null });
    },
  },
  /** paper lanterns on a string: list of [from, to, sag, how many] */
  jstrings: {
    label: 'Strings of lanterns',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      const K = [C.red, '#ffe7b8', C.red, '#ffc95e'];
      it.list.forEach(([a, b, s, n], j) => {
        const at = cable(out, a, b, s, { r: 0.011, n: 10, c: '#4a3a5e', s: null });
        for (let i = 0; i < n; i++) lantern(out, ...at((i + 0.5) / n), { c: K[(i + j) % 4], k: 0.92 });
      });
    },
  },
  /** what stands in the garden nobody sees from the lane */
  jgarden: {
    label: 'The garden behind the wall',
    defaults: { size: [4, 1, 10] },
    options: {},
    build(it, out) {
      const S = [[0.9, -9.4], [0.5, -8.6], [0.8, -7.8], [0.4, -7.0], [0.65, -6.2], [0.55, -5.3]]; // prettier-ignore
      S.forEach(([x, z], i) => {
        const a = 0.27 + (i % 3) * 0.03;
        out.poly(patch(x, z, a + 0.05, a * 0.84 + 0.05, i).map(([u, v]) => [u, 0.015, v]), { m: 'ground', c: '#93994f', s: null }); // prettier-ignore
        out.poly(Array.from({ length: 11 }, (_, k) => [x + cos((k / 11) * 2 * PI) * a, 0.03, z - sin((k / 11) * 2 * PI) * a * 0.84]), { m: 'ground', c: tone(C.stone, (i % 3) * 0.05 - 0.05), s: null }); // prettier-ignore
      });
      // a stone basin with a bamboo pipe
      out.lathe([-0.7, 0, -5.4], [[0.36, 0], [0.42, 0.3], [0.38, 0.5], [0.3, 0.5], [0.27, 0.42]], { m: 'wall', c: '#a79aa6', s: 'stone', seg: 12, as: 'cyl' }); // prettier-ignore
      out.poly(
        disc(-0.7, 0, 0.29, 14).map(([x, z]) => [x, 0.45, -5.4 - z]),
        { m: 'mark', c: '#79b8cf', s: null },
      );
      out.poly(
        disc(-0.62, 0.05, 0.13, 10, 0.07).map(([x, z]) => [x, 0.452, -5.4 - z]),
        { m: 'mark', c: '#d8eef0', s: null },
      );
      out.rod([-1.35, 0, -5.4], [-1.35, 0.95, -5.4], 0.045, W({ c: '#a9a355', seg: 8 }));
      out.rod([-1.42, 0.88, -5.4], [-0.78, 0.74, -5.4], 0.034, W({ c: '#bdb868', seg: 8 }));
      out.rod([-0.78, 0.73, -5.4], [-0.74, 0.46, -5.4], 0.012, W({ c: '#d8eef0', m: 'thin' }));
      // a log to sit on, a ball somebody lost, ferns
      out.box([1.62, 0.36, -4.4], [0.4, 0.07, 1.3], { m: 'wall', c: C.pale, s: 'wood' });
      for (const z of [-4.85, -3.95])
        out.box([1.62, 0.17, z], [0.32, 0.34, 0.08], { m: 'wall', c: C.wood, s: 'wood', d: 1 });
      out.ball([-1.1, 0.13, -7.6], 0.13, W({ c: C.red, seg: 12, rings: 8 }));
      for (const [x, z, k, q] of [[-1.3, -6.6, 1.5, 'fern'], [-0.2, -4.6, 1.3, 'fern'], [1.9, -7.6, 1.3, 'fern'], [1.85, -2.6, 1.4, 'bamboo'], [-1.4, -10.4, 1.3, 'fern']]) planter(out, x, z, k, q, q === 'fern' ? -0.3 * k : 0); // prettier-ignore
      // the lantern hangs from a bamboo pole, out of the way of those who jump off the wall
      out.rod([1.2, 0, -1.4], [1.2, 2.5, -1.45], 0.035, { m: 'wall', c: '#a9a355', s: 'wood', seg: 8, d: 1 });
      out.rod([1.2, 2.41, -1.3], [1.2, 2.36, -2.5], 0.024, W({ c: '#bdb868', seg: 8 }));
      lantern(out, 1.2, 2.34, -2.4, { c: '#ffe7b8', k: 1 });
      pool(out, 0.7, 0.034, -4.2, 1.2, 1.1, { a: 0.3 });
    },
  },
  jchimney: {
    label: 'The chimney of the bath house',
    defaults: { size: [1.3, 13, 1.3] },
    options: {},
    build(it, out) {
      const h = it.size[1],
        r = it.size[0] / 2,
        k = (y) => r * (1 - 0.32 * (y / h));
      out.lathe([0, 0, 0], [[k(0), 0], [k(h * 0.62), h * 0.62], [k(h * 0.62), h * 0.62, C.cream], [k(h * 0.86), h * 0.86], [k(h * 0.86), h * 0.86, '#b06a60'], [k(h), h], [k(h) * 1.14, h, C.beam], [k(h) * 1.14, h + 0.2], [k(h) * 0.7, h + 0.2], [0, h - 0.2]], W({ c: '#b87468', seg: 18 })); // prettier-ignore
      sign(out, 'yu2', 0, h * 0.74, k(h * 0.74) + 0.03, 1.0, { board: C.red, t: 0.03, edge: 0.05 });
      for (let i = 0; i < 9; i++) out.rod([-0.16, 0.6 + i * 1.35, k(i * 1.35 + 0.6) + 0.05], [0.16, 0.6 + i * 1.35, k(i * 1.35 + 0.6) + 0.05], 0.02, W({ c: C.beam })); // prettier-ignore
      (out.steam ||= []).push([...out.P(0, h + 0.3, 0), 0.9, 6]);
    },
  },
  /** houses beyond the alley: a body, a roof, two windows. list: [x, z, w, d, height of the walls, rise, rot, wall, tile, lit] */
  jfar: {
    label: 'The houses behind',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      it.list.forEach(([x, z, w, d, h, r, rot, c, t, on], i) =>
        out.in(x, 0, z, (rot * PI) / 180, (o) => {
          o.span([-w / 2, 0, -d / 2], [w / 2, h, d / 2], W({ c, skip: 'yY' }));
          for (const q of [-1, 1]) o.poly(q > 0 ? [[w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, h + r, 0]] : [[-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, h + r, 0]], W({ c })); // prettier-ignore
          for (const q of [0, PI]) o.in(0, 0, 0, q, (p) => slope(p, -w / 2 - 0.3, w / 2 + 0.3, h - (r * 0.5) / (d / 2), d / 2 + 0.5, r * (1 + 1 / d), d / 2 + 0.5, { c: t, s: null, rafters: 0, pitch: 0.55 })); // prettier-ignore
          ridge(o, -w / 2 - 0.3, w / 2 + 0.3, h + r + 0.06, 0, { c: t });
          for (const q of [0, 1, 2, 3])
            o.in(0, 0, 0, (q * PI) / 2, (p) => {
              const f = q % 2 ? w / 2 : d / 2,
                l = (q % 2 ? d : w) / 2;
              for (const u of [-0.45, 0.45]) {
                const a = u * l,
                  k = (i * 3 + q * 2 + (u > 0)) % 4 < on;
                flat(p, rect(a - 0.55, h - 1.55, a + 0.55, h - 0.65), f + 0.01, k ? '#ffd58a' : tone(c, -0.4), {
                  m: k ? 'glow' : 'wall',
                });
                beam(p, [a - 0.62, h - 1.62, f], [a + 0.62, h - 1.55, f + 0.07], C.beam);
                beam(p, [a - 0.62, h - 0.65, f], [a + 0.62, h - 0.58, f + 0.07], C.beam);
                beam(p, [a - 0.025, h - 1.55, f], [a + 0.025, h - 0.65, f + 0.04], C.beam);
              }
            });
        }),
      );
    },
  },
  /** the rest of the town as you see it from the roofs, out to the hills: the land, roofs in rings, trees between them */
  jtown: {
    label: 'The town further out',
    defaults: { inner: [36, 45] },
    options: {},
    build(it, out) {
      const r = dice(23),
        o = (c) => ({ m: 'wall', c, s: null }),
        [ix, iz] = it.inner,
        K = [C.tile, C.tile2, C.tile, C.warm],
        H = ['#e2b98a', '#d9a67c', '#efd3ab', '#cf9a78'];
      // just under the edge of the alley's own ground
      out.poly(disc(0, 0, 156, 24).map(([x, z]) => [x, -0.2, -z]), o('#a08489')); // prettier-ignore
      for (const [R, n] of [[42, 20], [54, 24], [69, 28], [88, 32], [112, 36]]) // prettier-ignore
        for (let i = 0; i < n; i++) {
          const t = ((i + r.in(-0.2, 0.2) + (R % 2) / 2) / n) * 2 * PI,
            x = cos(t) * R * r.in(0.96, 1.06),
            z = sin(t) * R * r.in(0.96, 1.06),
            far = hypot(x, z);
          if (Math.abs(x) < ix && Math.abs(z) < iz) continue;
          if (r() < 0.3) {
            const k = r.in(2.4, 3.6);
            out.ball([x, k * 0.9, z], k, { ...o(r() < 0.7 ? '#6f8a45' : '#8d8a48'), seg: 8, rings: 5 });
            continue;
          }
          const w = r.in(8, 11) / 2,
            d = r.in(7, 8.5) / 2,
            h = r.in(4.8, 6),
            e = r.in(1.9, 2.5),
            c = tone(r.of(K), -min(0.12, far / 900)),
            b = r.of(H);
          out.in(x, 0, z, (r() < 0.5 ? 0 : PI / 2) + r.in(-0.12, 0.12), (p) => {
            p.span([-w, -0.2, -d], [w, h, d], { ...o(b), skip: 'yY' });
            for (const q of [0, PI])
              p.in(0, 0, 0, q, (s) => {
                s.poly([[w, h, d], [w, h, -d], [w, h + e, 0]], o(b)); // prettier-ignore
                s.poly([[-w - 0.3, h - 0.25, d + 0.5], [w + 0.3, h - 0.25, d + 0.5], [w + 0.3, h + e, 0], [-w - 0.3, h + e, 0]], o(c)); // prettier-ignore
              });
            p.span([-w - 0.35, h + e - 0.12, -0.2], [w + 0.35, h + e + 0.2, 0.2], o(tone(c, 0.12)));
          });
        }
    },
  },
  /** two rows of hills in the evening air */
  jhills: {
    label: 'Hills',
    defaults: {},
    options: {},
    build(it, out) {
      for (const [R, h, c, s] of [
        [190, 26, '#c3a2bf', 1],
        [150, 15, '#a78bb0', 5],
      ]) {
        // prettier-ignore
        const n = 72,
          y = (a) => h * (0.55 + 0.25 * sin(a * 3 + s) + 0.14 * sin(a * 7 + s * 2) + 0.08 * sin(a * 13 + s));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * PI,
            b = ((i + 1) / n) * 2 * PI,
            q = (t, v) => [cos(t) * R, v, sin(t) * R];
          out.poly([q(a, -6), q(b, -6), q(b, y(b)), q(a, y(a))], { m: 'glow', c, s: null, two: 1 });
        }
      }
    },
  },
  /** odds and ends: [what, x, z, ...] in the place's own space */
  jbits: {
    label: 'Small things',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      for (const [k, x, z, a, b, c] of it.list) {
        if (k === 'plant') planter(out, x, z, a, b, c);
        else if (k === 'bike') bicycle(out, x, z, { yaw: a, c: b, lean: c });
        else if (k === 'bottles') bottles(out, x, z, a);
        else if (k === 'moss') out.leaves([x, 0.02, z], a, { c: C.moss, tufts: 4, dabs: 4, s: null, d: 1, seed: x });
      }
    },
  },
  /** things that move by themselves are pieces of their own, drawn with map.model() */
  jtop: {
    label: 'A very large top',
    defaults: { size: [1.8, 1.8, 1.8] },
    options: {},
    build(it, out) {
      const o = { m: 'wall', s: null, seg: 28 };
      out.lathe([0, 0, 0], [[0, 0], [0.1, 0.16], [0.13, 0.3], [0.13, 0.3, C.navy], [0.62, 0.56], [0.62, 0.56, '#c22f45'], [0.92, 0.66], [0.92, 0.66, C.red], [0.95, 0.74], [0.92, 0.84], [0.92, 0.84, C.red], [0.66, 0.9], [0.66, 0.9, C.butter], [0.42, 0.96], [0.42, 0.96, C.cream], [0.2, 1.0], [0.2, 1.0, C.navy], [0.12, 1.02], [0.11, 1.45], [0.13, 1.5], [0.08, 1.56], [0, 1.57]], { ...o, c: '#ffd56b' }); // prettier-ignore
      // three bright wings, so that you see it turn
      for (let i = 0; i < 3; i++)
        out.in(0, 0, 0, (i * 2 * PI) / 3, (q) => {
          q.poly([[0.68, 0.905, 0.3], [0.9, 0.86, 0.12], [0.9, 0.86, -0.18], [0.5, 0.945, -0.1], [0.5, 0.945, 0.16]], { m: 'mark', c: C.cream, s: null }); // prettier-ignore
          q.span([0.86, 0.68, -0.2], [1.02, 0.82, 0.16], { m: 'wall', c: i ? C.mint : C.butter, s: null });
        });
    },
  },
  jbell: {
    label: 'Bell',
    defaults: { size: [0.3, 0.4, 0.3] },
    options: {},
    build(it, out) {
      out.lathe([0, -0.36, 0], [[0.125, 0], [0.145, 0.0], [0.135, 0.05], [0.105, 0.15], [0.09, 0.24], [0.04, 0.3], [0, 0.31]], { m: 'wall', c: '#d99a3e', s: null, seg: 16 }); // prettier-ignore
      out.lathe(
        [0, -0.32, 0],
        [
          [0.137, 0],
          [0.128, 0.035],
        ],
        { m: 'mark', c: '#ffd98a', s: null, seg: 16 },
      );
      out.rod([0, 0, 0], [0, -0.06, 0], 0.012, W({ c: C.beam }));
      out.rod([0, -0.3, 0], [0, -0.72, 0], 0.011, W({ c: C.red }));
      out.lathe(
        [0, -0.86, 0],
        [
          [0, 0],
          [0.045, 0.01],
          [0.025, 0.13],
          [0, 0.15],
        ],
        W({ c: C.red2, seg: 8 }),
      );
    },
  },
  /** a glass wind chime with a strip of paper */
  jchime: {
    label: 'Wind chime',
    defaults: { size: [0.2, 0.5, 0.2] },
    options: {},
    build(it, out) {
      out.rod([0, 0, 0], [0, -0.12, 0], 0.005, W({ c: C.navy }));
      out.lathe([0, -0.28, 0], [[0.075, 0], [0.1, 0.05], [0.095, 0.11], [0.05, 0.16], [0, 0.17]], { m: 'wall', c: it.c || '#a9e0e6', s: null, seg: 14 }); // prettier-ignore
      out.lathe(
        [0, -0.245, 0],
        [
          [0.097, 0],
          [0.102, 0.035],
        ],
        { m: 'mark', c: C.red, s: null, seg: 14 },
      );
      out.rod([0, -0.2, 0], [0, -0.42, 0], 0.004, W({ c: C.navy }));
      out.poly(
        [
          [-0.035, -0.64, 0],
          [0.035, -0.64, 0],
          [0.035, -0.4, 0],
          [-0.035, -0.4, 0],
        ],
        W({ c: it.paper || C.pink, two: 1 }),
      );
    },
  },
  jball: {
    label: 'A capsule',
    defaults: { size: [0.12, 0.12, 0.12], c: C.pink },
    options: {},
    build(it, out) {
      out.lathe([0, 0, 0], [[0, -0.06], [0.036, -0.048], [0.056, -0.02], [0.06, 0], [0.06, 0, it.c], [0.056, 0.02], [0.036, 0.048], [0, 0.06]], { m: 'wall', c: C.cream, s: null, seg: 14 }); // prettier-ignore
    },
  },
  /** edges for hands where a roof ends in a slope: list of [x, z, y, how wide, which way it looks in degrees] */
  jholds: {
    label: 'Edges to hold',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      for (const [x, z, y, w, a] of it.list) out.in(x, 0, z, (a * PI) / 180, (o) => holdOn(o, -w / 2, w / 2, y, 0));
    },
  },
};
