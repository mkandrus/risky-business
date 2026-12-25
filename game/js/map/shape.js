// The clay of the map: one object that every kit piece builds into. Each call makes what you see AND what the ball and feet
// touch from the same numbers, so the two can never disagree. No three.js and no browser in here: the tests use it too.
//
//   out.box([x, y, z], [w, h, d], { m: 'wall', c: '#f0b13a', s: 'yellow' })     centre and full size, in the piece's own space
// Options every shape takes:
//   m     material: wall ground leaf metal glass pane (clearer glass) water glow prop cloth, or 'mark' (paint lying on a surface)      c  colour '#rrggbb'
//   s     surface name for the ball ('mural'). Default: the piece's own. s: null means only drawn: for things a solid already covers
//   p     exact part of it ('mural.sill')      d: 1  a detail: solid, but nobody aims at it
// Space: x right, y up, z towards you when you look at the front of a piece. Angles inside pieces are radians, about y.
import { limbsOf, lumpMesh } from './plants.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI, sqrt, abs, min, max, floor } = Math,
  { sin, cos, hypot } = exact;
export const TAU = PI * 2;
/** the same dice every time, so a map looks the same on every visit and in every test */
export const dice = (seed) => {
  let s = (floor(abs(seed) * 7919) % 2147483646) + 1;
  for (let i = 0; i < 3; i++) s = (s * 16807) % 2147483647;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  r.in = (a, b) => a + (b - a) * r();
  r.of = (l) => l[floor(r() * l.length)];
  return r;
};
// ---- colour ----
const LIN = Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 3294.6 : exact.pow((i / 255 + 0.055) / 1.055, 2.4))),
  seen = new Map(),
  parts = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** '#rrggbb' -> linear r, g, b */
export const lin = (h) => {
  let c = seen.get(h);
  if (!c) seen.set(h, (c = parts(h).map((v) => LIN[v])));
  return c;
};
const hex = (a) =>
  '#' +
  a
    .map((v) =>
      floor(max(0, min(255, v + 0.5)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
/** from a to b, k 0..1 */
export const mix = (a, b, k) => {
  const x = parts(a),
    y = parts(b);
  return hex(x.map((v, i) => v + (y[i] - v) * k));
};
/** darker goes towards plum, lighter towards warm cream: shadows change hue, they never go grey. k -1..1 */
export const tone = (a, k) => (k < 0 ? mix(a, '#4a2747', -k) : mix(a, '#fff1d6', k));

/** columns of Ry*Rx*Rz, exactly as physics.js turns a box */
const turn = ([y, x, z]) => {
  const a = cos(x),
    b = sin(x),
    c = cos(y),
    d = sin(y),
    e = cos(z),
    f = sin(z);
  return [c * e + d * f * b, a * f, d * -e + c * f * b, d * e * b - c * f, a * e, f * d + c * b * e, a * d, -b, a * c];
};
const FACES = [
  /* name, then the four corners seen from outside, turning left */
  ['X', [1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]],
  ['x', [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
  ['Y', [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]],
  ['y', [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
  ['Z', [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
  ['z', [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]],
];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (v) => {
    const l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  },
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** the triangles of a flat shape, and its normal when they are not simply a fan. A corner that goes inward would be covered by a fan */
const cutUp = (p) => {
  const n = p.length,
    fan = [];
  for (let i = 1; i < n - 1; i++) fan.push(0, i, i + 1);
  if (n < 4) return { tri: fan };
  const at = (a, b, c) => cross(sub(p[b], p[a]), sub(p[c], p[a])),
    all = [0, 0, 0];
  for (let i = 1; i < n - 1; i++) at(0, i, i + 1).forEach((v, k) => (all[k] += v));
  const m = unit(all),
    way = (a, b, c) => at(a, b, c).reduce((s, v, k) => s + v * m[k], 0);
  let ok = true;
  for (let i = 1; i < n - 1; i++) if (way(0, i, i + 1) < -1e-3) ok = false;
  if (ok) return { tri: fan };
  const left = p.map((_, i) => i),
    tri = [];
  while (left.length > 3) {
    const k = left.findIndex((b, i) => {
      const a = left.at(i - 1),
        c = left[(i + 1) % left.length];
      return way(a, b, c) > 1e-9 && left.every((q) => q === a || q === b || q === c || way(a, b, q) < 0 || way(b, c, q) < 0 || way(c, a, q) < 0); // prettier-ignore
    });
    if (k < 0) return { tri: fan };
    tri.push(left.at(k - 1), left[k], left[(k + 1) % left.length]);
    left.splice(k, 1);
  }
  return { tri: [...tri, ...left], m };
};

export class Out {
  constructor(item) {
    this.item = item;
    this.zone = item.zone || 'near';
    this.surf = item.surf || 'misc';
    this.geo = {};
    this.col = [];
    this.more = [];
    this.pics = []; // paintings: [{ name, o, w, h, yaw, d }] for parts.js and the painter
    this.plants = []; // bushes and trees, drawn by paint/foliage.js
    this.life = []; // things that move or do something: filled in by life.js
    const a = ((item.rot || 0) * PI) / 180;
    this.f = { c: cos(a), s: sin(a), a, x: item.at?.[0] || 0, y: item.at?.[1] || 0, z: item.at?.[2] || 0 };
    this.def = {}; // options for everything inside with()
  }
  // ---- space ----
  P(x, y, z) {
    const f = this.f;
    return [f.x + x * f.c + z * f.s, f.y + y, f.z - x * f.s + z * f.c];
  }
  N(x, y, z) {
    const f = this.f;
    return [x * f.c + z * f.s, y, -x * f.s + z * f.c];
  }
  /** build something in a space of its own: moved to x, y, z and turned by a */
  in(x, y, z, a, fn) {
    const f = this.f,
      [X, Y, Z] = this.P(x, y, z);
    this.f = { c: cos(f.a + a), s: sin(f.a + a), a: f.a + a, x: X, y: Y, z: Z };
    fn(this);
    this.f = f;
    return this;
  }
  /** options for everything built inside fn */
  with(o, fn) {
    const d = this.def;
    this.def = { ...d, ...o };
    fn(this);
    this.def = d;
    return this;
  }
  o(o) {
    const q = { m: 'wall', c: '#ffffff', s: this.surf, ...this.def, ...o };
    if (q.s === undefined) q.s = this.surf;
    return q;
  }
  // ---- what the ball touches ----
  hard(c, o) {
    if (o.s === null) return;
    c.s = o.s;
    if (o.p) c.p = o.p;
    if (o.m === 'cloth' || o.m === 'leaf') c.loose = this.item.id || 'loose';
    (o.d ? this.more : this.col).push(c);
  }
  /** triangles only for the ball: when the drawn thing is finer than it needs to feel. v: points in local space, i: corners */
  skin(v, i, o = {}) {
    o = this.o(o);
    if (o.s === null) return;
    const w = v.map((p) => this.P(...p)),
      lo = [0, 1, 2].map((k) => min(...w.map((p) => p[k]))),
      hi = [0, 1, 2].map((k) => max(...w.map((p) => p[k])));
    this.hard(
      { t: 'mesh', c: lo.map((a, k) => (a + hi[k]) / 2), h: lo.map((a, k) => (hi[k] - a) / 2), v: w.flat(), i },
      o,
    );
  }
  /** a box only for the ball */
  hardBox(c, size, o = {}) {
    o = this.o(o);
    const r = [this.f.a + (o.yaw || 0), o.pitch || 0, o.roll || 0];
    this.hard({ t: 'box', c: this.P(...c), h: size.map((v) => v / 2), r }, o);
  }
  // ---- what you see ----
  mesh(o) {
    const k = this.zone + '|' + o.m;
    return (this.geo[k] ||= { p: [], n: [], c: [], i: [], t: o.m === 'pic' ? [] : null });
  }
  vert(g, w, n, c) {
    g.p.push(w[0], w[1], w[2]);
    g.n.push(n[0], n[1], n[2]);
    g.c.push(c[0], c[1], c[2]);
    return g.p.length / 3 - 1;
  }
  /** a flat shape in world space, corners turning left as you look at it. n: its normal, if you know better */
  face(pts, o, nn = null) {
    const g = this.mesh(o),
      cut = cutUp(pts),
      m = nn || cut.m || unit(cross(sub(pts[1], pts[0]), sub(pts[pts.length - 1], pts[0]))),
      c = lin(o.c),
      a = g.p.length / 3,
      n = pts.length;
    for (let i = 0; i < n; i++) this.vert(g, pts[i], m, o.cs ? lin(o.cs[i]) : c);
    for (const i of cut.tri) g.i.push(a + i);
  }
  /** a flat shape: drawn on its front, solid as a thin skin. two: drawn on both sides. lit: the back gets the light of the front */
  poly(pts, o = {}) {
    o = this.o(o);
    const w = pts.map((p) => this.P(...p));
    this.face(w, o);
    if (o.two)
      this.face(
        // the same first corner, so a bent sheet is cut into the same triangles on both sides
        [w[0], ...w.slice(1).reverse()],
        { ...o, c: o.back || o.c, cs: o.cs && [o.cs[0], ...o.cs.slice(1).reverse()] },
        o.lit && unit(cross(sub(w[1], w[0]), sub(w.at(-1), w[0]))),
      );
    if (o.s !== null) this.skin(pts, cutUp(pts).tri, o);
    return this;
  }
  /** skip: faces not to draw, by letter: X right, x left, Y top, y bottom, Z front, z back. cap: another colour for the top */
  box(c, size, o = {}) {
    o = this.o(o);
    const [hx, hy, hz] = size.map((v) => abs(v) / 2),
      r = turn([o.yaw || 0, o.pitch || 0, o.roll || 0]),
      at = (x, y, z) => {
        x *= hx;
        y *= hy;
        z *= hz;
        return this.P(
          c[0] + r[0] * x + r[3] * y + r[6] * z,
          c[1] + r[1] * x + r[4] * y + r[7] * z,
          c[2] + r[2] * x + r[5] * y + r[8] * z,
        );
      };
    for (const [k, ...q] of FACES)
      if (!o.skip?.includes(k))
        this.face(
          q.map((v) => at(...v)),
          k === 'Y' && o.cap ? { ...o, c: o.cap } : o,
        );
    this.hardBox(c, [hx * 2, hy * 2, hz * 2], o);
    return this;
  }
  /** a box from two corners */
  span(a, b, o) {
    return this.box(
      a.map((v, i) => (v + b[i]) / 2),
      a.map((v, i) => b[i] - v),
      o,
    );
  }
  /** a flat outline [[x, y], ...] (turning left) pulled from z0 to z1 */
  prism(pts, z0, z1, o = {}) {
    o = this.o(o);
    // turning right? turn it round, but keep the first corner, which the flat faces fan out from
    if (
      !o.tri &&
      pts.reduce((a, [x, y], i) => a + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0) < 0
    )
      pts = [pts[0], ...pts.slice(1).reverse()];
    const F = pts.map(([x, y]) => [x, y, z1]),
      B = pts.map(([x, y]) => [x, y, z0]),
      n = pts.length,
      tri = o.tri || pts.slice(2).map((_, i) => [0, i + 1, i + 2]),
      W = (q) => q.map((p) => this.P(...p)),
      f = W(F),
      b = W(B);
    for (const t of tri) {
      this.face(
        t.map((i) => f[i]),
        o,
      );
      this.face(
        [...t].reverse().map((i) => b[i]),
        o,
      );
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (o.smooth) {
        const g = this.mesh(o),
          nn = (k) => {
            const a = pts[(k + n - 1) % n],
              e = pts[(k + 1) % n];
            return this.N(...unit([e[1] - a[1], a[0] - e[0], 0]));
          },
          c = lin(o.rim || o.c),
          q = [
            this.vert(g, f[i], nn(i), c),
            this.vert(g, b[i], nn(i), c),
            this.vert(g, b[j], nn(j), c),
            this.vert(g, f[j], nn(j), c),
          ];
        g.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      } else this.face([f[i], b[i], b[j], f[j]], o.rim ? { ...o, c: o.rim } : o);
    }
    if (o.s !== null) {
      const idx = [];
      for (const t of tri) idx.push(...t, ...t.map((i) => i + n));
      for (let i = 0; i < n; i++) idx.push(i, i + n, ((i + 1) % n) + n, i, ((i + 1) % n) + n, (i + 1) % n);
      this.skin([...F, ...B], idx, o);
    }
    return this;
  }
  /** something round: rings of [radius, height] from the bottom up, standing at c. Closed where the radius is 0 */
  lathe(c, rings, o = {}) {
    o = this.o(o);
    const n = o.seg || 14,
      g = this.mesh(o),
      up = o.tilt || null, // a turn [yaw, pitch, roll] for things that lean
      r = up && turn(up),
      put = (x, y, z) =>
        r
          ? [r[0] * x + r[3] * y + r[6] * z, r[1] * x + r[4] * y + r[7] * z, r[2] * x + r[5] * y + r[8] * z]
          : [x, y, z],
      W = (x, y, z) => {
        const q = put(x, y, z);
        return this.P(c[0] + q[0], c[1] + q[1], c[2] + q[2]);
      },
      M = (x, y, z) => this.N(...put(x, y, z)),
      a = (i) => (i / n) * TAU + (o.turn || 0);
    for (let k = 0; k < rings.length - 1; k++) {
      const [r0, y0, c0] = rings[k],
        [r1, y1] = rings[k + 1],
        l = hypot(r1 - r0, y1 - y0) || 1,
        nr = (y1 - y0) / l,
        ny = (r0 - r1) / l,
        col = c0 || o.c;
      if (l < 1e-5) continue;
      if (o.flat) {
        for (let i = 0; i < n; i++) {
          const p = [a(i), a(i + 1)],
            q = [
              W(r0 * sin(p[0]), y0, r0 * cos(p[0])),
              W(r0 * sin(p[1]), y0, r0 * cos(p[1])),
              W(r1 * sin(p[1]), y1, r1 * cos(p[1])),
              W(r1 * sin(p[0]), y1, r1 * cos(p[0])),
            ];
          this.face(
            r0 < 1e-4 ? [q[0], q[2], q[3]] : r1 < 1e-4 ? [q[0], q[1], q[2]] : q,
            { ...o, c: col },
            M(...unit([sin((p[0] + p[1]) / 2) * nr, ny, cos((p[0] + p[1]) / 2) * nr])),
          );
        }
        continue;
      }
      const cc = lin(col),
        v = [];
      for (let i = 0; i <= n; i++) {
        const s = sin(a(i)),
          q = cos(a(i)),
          m = M(s * nr, ny, q * nr);
        v.push(this.vert(g, W(r0 * s, y0, r0 * q), m, cc), this.vert(g, W(r1 * s, y1, r1 * q), m, cc));
      }
      for (let i = 0; i < n; i++) {
        const j = i * 2;
        if (r0 > 1e-4) g.i.push(v[j], v[j + 2], v[j + 3]);
        if (r1 > 1e-4) g.i.push(v[j], v[j + 3], v[j + 1]);
      }
    }
    if (o.s === null || o.as === 'none') return this;
    if (
      o.as !== 'skin' &&
      !r &&
      rings.length <= 4 &&
      rings.every((q) => q[0] < 1e-4 || abs(q[0] - max(...rings.map((e) => e[0]))) < 0.012)
    ) {
      const R = max(...rings.map((q) => q[0])),
        y0 = rings[0][1],
        y1 = rings.at(-1)[1];
      this.hard({ t: 'cyl', c: this.P(c[0], c[1] + (y0 + y1) / 2, c[2]), r: R, h: (y1 - y0) / 2 }, o);
      return this;
    }
    const e = min(n, o.hardSeg || 10),
      v = [],
      ix = [],
      grow = 1 / sqrt(cos(PI / e)); // a coarser ring for the ball: half outside, half inside the drawn one
    for (const [q, y] of rings)
      for (let i = 0; i < e; i++)
        v.push(
          [c[0] + 0, c[1] + 0, c[2] + 0].map(
            (b, k) => b + put(sin((i / e) * TAU) * q * grow, y, cos((i / e) * TAU) * q * grow)[k],
          ),
        );
    for (let k = 0; k < rings.length - 1; k++)
      for (let i = 0; i < e; i++) {
        const j = (i + 1) % e,
          A = k * e;
        if (rings[k][0] > 1e-4) ix.push(A + i, A + j, A + e + j);
        if (rings[k + 1][0] > 1e-4) ix.push(A + i, A + e + j, A + e + i);
      }
    this.skin(v, ix, o);
    return this;
  }
  /** an upright drum standing on c */
  drum(c, r, h, o = {}) {
    return this.lathe(
      c,
      [
        [0, 0],
        [r, 0],
        [r, h],
        [0, h],
      ],
      o,
    );
  }
  /** a round bar from a to b */
  rod(a, b, r, o = {}) {
    o = this.o({ seg: 6, ...o });
    const g = this.mesh(o),
      A = this.P(...a),
      B = this.P(...b),
      u = unit(sub(B, A)),
      v = unit(cross(u, abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
      w = cross(u, v),
      c = lin(o.c),
      r2 = o.r2 ?? r,
      n = o.seg,
      id = [];
    for (let i = 0; i <= n; i++) {
      const s = sin((i / n) * TAU),
        q = cos((i / n) * TAU),
        m = [0, 1, 2].map((k) => v[k] * q + w[k] * s);
      id.push(
        this.vert(
          g,
          A.map((p, k) => p + m[k] * r),
          m,
          c,
        ),
        this.vert(
          g,
          B.map((p, k) => p + m[k] * r2),
          m,
          c,
        ),
      );
    }
    for (let i = 0; i < n; i++) {
      const j = i * 2;
      g.i.push(id[j], id[j + 2], id[j + 3], id[j], id[j + 3], id[j + 1]);
    }
    if (!o.open) {
      const cap = (P, R, m, f) => {
        const q = [];
        for (let i = 0; i < n; i++) {
          const t = (f * i * TAU) / n;
          q.push(P.map((p, k) => p + (v[k] * cos(t) + w[k] * sin(t)) * R));
        }
        this.face(q, o, m);
      };
      cap(B, r2, u, 1);
      cap(
        A,
        r,
        u.map((k) => -k),
        -1,
      );
    }
    this.hard(
      {
        t: 'rod',
        c: A.map((p, k) => (p + B[k]) / 2),
        h: A.map((p, k) => abs(B[k] - p) / 2 + r * 0.7),
        a: A,
        b: B,
        r: max(r, r2),
      },
      o,
    );
    return this;
  }
  /** a bar that bends through points */
  tube(pts, r, o) {
    for (let i = 0; i < pts.length - 1; i++)
      this.rod(pts[i], pts[i + 1], r, { open: i > 0 && i < pts.length - 2, ...o });
    return this;
  }
  /** a hollow pipe through points, open at both ends. rr: radius at every point. back: the colour inside */
  hose(pts, rr, o = {}) {
    o = this.o({ seg: 14, ...o });
    const n = o.seg,
      g = this.mesh(o),
      R = pts.map((p, i) => {
        const t = unit(sub(pts[min(i + 1, pts.length - 1)], pts[max(0, i - 1)])),
          a = unit(cross(t, abs(t[0]) < 0.9 && abs(t[1]) < 0.01 && abs(t[2]) < 0.01 ? [0, 1, 0] : o.ref || [0, 0, 1])),
          b = cross(t, a);
        return Array.from({ length: n + 1 }, (_, k) => {
          const c = cos((k / n) * TAU),
            s = sin((k / n) * TAU),
            m = [0, 1, 2].map((q) => a[q] * c + b[q] * s);
          return { m, p: p.map((v, q) => v + m[q] * rr[i]) };
        });
      }),
      put = (e, c, f) =>
        R.map((r, i) =>
          r.map((q) =>
            this.vert(
              g,
              this.P(...q.p.map((v, k) => v - (f < 0 ? q.m[k] * 0.004 : 0))),
              this.N(...q.m.map((v) => v * f)),
              lin(o.cs && f > 0 ? o.cs[i] : c),
            ),
          ),
        ),
      A = put(0, o.c, 1),
      B = put(0, o.back || tone(o.c, -0.5), -1);
    for (let i = 0; i < R.length - 1; i++)
      for (let k = 0; k < n; k++) {
        g.i.push(A[i][k], A[i][k + 1], A[i + 1][k + 1], A[i][k], A[i + 1][k + 1], A[i + 1][k]);
        g.i.push(B[i][k], B[i + 1][k + 1], B[i][k + 1], B[i][k], B[i + 1][k], B[i + 1][k + 1]);
      }
    if (o.s !== null) {
      const v = R.flatMap((r) => r.slice(0, n).map((q) => q.p)),
        ix = [];
      for (let i = 0; i < R.length - 1; i++)
        for (let k = 0; k < n; k++)
          ix.push(
            i * n + k,
            i * n + ((k + 1) % n),
            (i + 1) * n + ((k + 1) % n),
            i * n + k,
            (i + 1) * n + ((k + 1) % n),
            (i + 1) * n + k,
          );
      this.skin(v, ix, o);
    }
    return this;
  }
  /** a ball. stripes: colours that go round it */
  ball(c, r, o = {}) {
    o = this.o(o);
    const n = o.seg || 16,
      k = o.rings || 9,
      g = this.mesh(o),
      S = o.stripes;
    for (let i = 0; i < n; i++) {
      const cc = lin(S ? S[floor((i / n) * S.length)] : o.c);
      for (let j = 0; j < k; j++) {
        const q = [
          [i, j + 1],
          [i + 1, j + 1],
          [i + 1, j],
          [i, j],
        ].map(([a, b]) => {
          const t = (a / n) * TAU + (S ? b * 0.28 : 0),
            e = (b / k) * PI,
            m = [sin(e) * sin(t), cos(e), sin(e) * cos(t)];
          return this.vert(g, this.P(c[0] + m[0] * r, c[1] + m[1] * r, c[2] + m[2] * r), this.N(...m), cc);
        });
        if (j < k - 1) g.i.push(q[0], q[1], q[2]);
        if (j) g.i.push(q[0], q[2], q[3]);
      }
    }
    this.hard({ t: 'ball', c: this.P(...c), r, h: [r, r, r] }, o);
    return this;
  }
  /** a lump of leaves: a soft round mass with ragged tufts at the edge */
  leaves(c, r, o = {}) {
    o = this.o({ m: 'leaf', c: '#5b7340', ...o });
    const R = dice((o.seed || 1) + c[0] * 3.1 + c[1] * 1.7 + c[2] * 5.3),
      g = this.mesh(o),
      flat = o.flat || 1,
      n = o.seg || 8,
      k = o.rings || 5,
      top = lin(o.top || tone(o.c, 0.12)),
      low = lin(o.low || tone(o.c, -0.22)),
      mid = lin(o.c),
      slim = (y) => 1 - (o.taper || 0) * (y * 0.5 + 0.5),
      bump = Array.from({ length: (n + 1) * (k + 1) }, () =>
        o.rag ? R.in(1 - o.rag, 1 + o.rag * 0.6) : R.in(0.94, 1.05),
      );
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        const cc = j < k * 0.4 ? top : j >= k * 0.72 ? low : mid,
          q = [
            [i, j + 1],
            [i + 1, j + 1],
            [i + 1, j],
            [i, j],
          ].map(([a, b]) => {
            const t = (a / n) * TAU,
              e = (b / k) * PI,
              m = [sin(e) * sin(t), cos(e), sin(e) * cos(t)],
              l = r * bump[b === 0 || b === k ? b : (a % n) * (k + 1) + b];
            return this.vert(
              g,
              this.P(c[0] + m[0] * l * slim(m[1]), c[1] + m[1] * l * flat, c[2] + m[2] * l * slim(m[1])),
              this.N(...(flat > 1.5 ? unit([m[0], m[1] / flat, m[2]]) : m)),
              cc,
            );
          });
        if (j < k - 1) g.i.push(q[0], q[1], q[2]);
        if (j) g.i.push(q[0], q[2], q[3]);
      }
    for (let i = 0; i < (o.tufts ?? 10); i++) {
      const t = R() * TAU,
        e = R.in(0.25, 2.2),
        m = [sin(e) * sin(t), cos(e), sin(e) * cos(t)],
        w = unit(cross(m, [R() - 0.5, R() - 0.5, R() - 0.5])),
        l = (o.tuft || 0.3) * r * R.in(0.7, 1.2),
        at = (a, b) =>
          this.P(...[0, 1, 2].map((q) => c[q] + (m[q] * (r * 0.9 + l * a) + w[q] * l * b) * (q === 1 ? flat : 1))),
        cc = o.bloom && R() < 0.5 ? lin(o.bloom) : R() < 0.5 ? top : mid,
        N = this.N(...m),
        q = [at(-0.1, -0.35), at(0.55, -0.4), at(1, 0.15), at(0.35, 0.45)].map((p) => this.vert(g, p, N, cc));
      g.i.push(q[0], q[1], q[2], q[0], q[2], q[3], q[0], q[2], q[1], q[0], q[3], q[2]);
    }
    // strokes of a dry brush, lying on the mass: warm where the sun comes from, cool in the shade
    for (let i = 0; i < (o.dabs || 0); i++) {
      const t = R() * TAU,
        e = exact.acos(R.in(-0.75, 1)),
        m = [sin(e) * sin(t), cos(e), sin(e) * cos(t)],
        W = this.N(...m),
        sun = W[0] * -0.62 + W[1] * 0.55 + W[2] * 0.56 + R.in(-0.3, 0.3),
        w =
          flat > 1.5
            ? unit([m[0] * -0.2 + R.in(-0.2, 0.2), 1, m[2] * -0.2 + R.in(-0.2, 0.2)])
            : unit(cross(m, [R() - 0.5, R.in(0.2, 1), R() - 0.5])),
        u = cross(m, w),
        len = (o.dab || 0.42) * r * R.in(0.6, 1.25),
        fat = len * R.in(0.24, 0.42),
        lift = 1.0 + R.in(0.02, 0.045) / r,
        cc =
          o.bloom && R() < 0.3
            ? lin(o.bloom)
            : lin(
                sun > 0.55
                  ? o.sun || tone(o.c, 0.3)
                  : sun > 0.15
                    ? R() < 0.6
                      ? o.top || tone(o.c, 0.12)
                      : o.c
                    : R() < 0.6
                      ? o.low || tone(o.c, -0.25)
                      : o.cool || mix(o.c, '#1f2c52', 0.5),
              ),
        P = (a, b) =>
          this.P(
            ...[0, 1, 2].map(
              (q) =>
                c[q] +
                m[q] * r * lift * (q === 1 ? flat : slim(m[1])) +
                (w[q] * len * a + u[q] * fat * b) * (q === 1 && flat < 1 ? flat : 1),
            ),
          ),
        q = [P(-0.5, -0.1), P(-0.1, -0.5), P(0.5, -0.2), P(0.45, 0.25), P(-0.1, 0.5)].map((p) =>
          this.vert(g, p, W, cc),
        );
      for (let k = 1; k < 4; k++) g.i.push(q[0], q[k], q[k + 1]);
    }
    // the ball meets the ragged edge, not the smooth mass under it
    const soft = o.dabs ? 0.022 : 0;
    if (flat === 1 && r < 0.9)
      this.hard({ t: 'ball', c: this.P(...c), r: r + soft, h: [r + soft, r + soft, r + soft] }, o);
    else if (o.s !== null) {
      const v = [],
        ix = [];
      for (let b = 0; b <= k; b++)
        for (let a = 0; a < n; a++) {
          const l = r * bump[b === 0 || b === k ? b : a * (k + 1) + b] + soft,
            e = (b / k) * PI,
            t = (a / n) * TAU;
          v.push([
            c[0] + sin(e) * sin(t) * l * slim(cos(e)),
            c[1] + cos(e) * l * flat,
            c[2] + sin(e) * cos(t) * l * slim(cos(e)),
          ]);
        }
      for (let j = 0; j < k; j++)
        for (let i = 0; i < n; i++)
          ix.push(
            (j + 1) * n + i,
            (j + 1) * n + ((i + 1) % n),
            j * n + ((i + 1) % n),
            (j + 1) * n + i,
            j * n + ((i + 1) % n),
            j * n + i,
          );
      this.skin(v, ix, o);
    }
    return this;
  }
  /** a painted plant. o: { kind: 'bush' | 'tree' | 'pine', at, size, color, color2, share, seed, dab }. A ball hits its lumps and its boughs */
  plant(o) {
    const w = { ...o, at: this.P(...(o.at || [0, 0, 0])), seed: o.seed ?? 1 },
      { lumps, limbs } = limbsOf(w),
      f = this.f;
    this.plants.push(w);
    this.f = { c: 1, s: 0, a: 0, x: 0, y: 0, z: 0 };
    for (const l of lumps) {
      const { v, i } = lumpMesh(l, o.far);
      this.skin(v, i, { d: 1, m: 'leaf' });
    }
    for (const [a, b, r0, r1] of limbs) {
      const r = (r0 + r1) / 2;
      this.hard(
        { t: 'rod', a, b, r, c: a.map((v, q) => (v + b[q]) / 2), h: a.map((v, q) => abs(v - b[q]) / 2 + r) },
        this.o({ d: 1 }),
      );
    }
    this.f = f;
    return this;
  }
  /** a sheet with real waves in it: tin on a roof, cloth on a line. a: a corner, u: along the waves' row, v: along the waves. All [x, y, z] */
  waves(a, u, v, o = {}) {
    o = this.o({ pitch: 0.16, deep: 0.022, ...o });
    const L = hypot(...u),
      n = max(1, Math.round(L / o.pitch)),
      N = unit(cross(u, v)),
      prof = o.soft
        ? [0, 0.17, 0.33, 0.5, 0.67, 0.83].map((t) => [t, 0.5 - 0.5 * cos(t * TAU)])
        : [
            [0, 0],
            [0.34, 0],
            [0.5, 1],
            [0.84, 1],
          ],
      X = [];
    for (let i = 0; i < n; i++) for (const [t, h] of prof) X.push([(i + t) / n, h * o.deep]);
    X.push([1, 0]);
    const at = (t, h, k) => this.P(...[0, 1, 2].map((q) => a[q] + u[q] * t + v[q] * k + N[q] * h));
    for (let i = 0; i < X.length - 1; i++) {
      const [t0, h0] = X[i],
        [t1, h1] = X[i + 1],
        c = o.cols ? o.cols[floor(((t0 + t1) / 2) * o.cols.length)] : o.c;
      this.face([at(t0, h0, 0), at(t1, h1, 0), at(t1, h1, 1), at(t0, h0, 1)], { ...o, c });
      if (o.two) this.face([at(t1, h1, 0), at(t0, h0, 0), at(t0, h0, 1), at(t1, h1, 1)], { ...o, c: o.back || c });
    }
    if (o.s !== null) {
      const h = o.deep / 2,
        q = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ].map(([s, k]) => [0, 1, 2].map((e) => a[e] + u[e] * s + v[e] * k + N[e] * h));
      this.skin(q, [0, 1, 2, 0, 2, 3], o);
    }
    return this;
  }
  /** a painting on a wall that faces +z: its lower left corner at x, y, z. The picture itself is drawn in pictures.js */
  picture(name, x, y, z, w, h, o = {}) {
    const g = this.mesh({ m: 'pic' }),
      W = [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ].map(([a, b]) => this.P(a, b, z)),
      n = this.N(0, 0, 1),
      id = W.map((p) => this.vert(g, p, n, [1, 1, 1]));
    g.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
    (g.names ||= []).push(name);
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ])
      g.t.push(u, v);
    this.pics.push({ kind: 'picture', name, o: this.P(x, y, z), w, h, yaw: this.f.a, d: 0, ...o });
    return this;
  }
}
