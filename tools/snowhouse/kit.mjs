// The pieces the front and the patio of the snow house are built from. Every one is a picture and a solid at once, so nothing you see lets a ball through.
// Numbers are in the measure the house was drawn in (see SIZE in game/snowhouse/index.js); `file()` makes them as large as the game needs.
import { K, open, close, pieces, carve } from './mesh.mjs';
const { PI, cos, sin, hypot, abs, min, max, sqrt } = Math;
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  dim = (h, k) => '#' + rgb(h).map((v) => Math.round(min(255, v * k)).toString(16).padStart(2, '0')).join(''), // prettier-ignore
  sub = (a, b) => a.map((v, i) => v - b[i]),
  add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k),
  dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = hypot(...a) || 1;
    return a.map((v) => v / l);
  },
  lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const dice = (s) => () => ((s = (s * 16807) % 2147483647), s / 2147483647);
/** a point of the old picture of baked light, for things out in the open, for things under a porch, and for things in a corner */
const LIGHT = { out: [0.1161, 0.2768], under: [0.4732, 0.2768], deep: [0.3482, 0.4732] };
/** a point [x, y, z] in front of something at `at` that is turned by yaw: x to its right, y up, z out of its front. yaw 0 looks south */
export const turn = (at, yaw = 0) => (x, y, z) => [at[0] + x * cos(yaw) + z * sin(yaw), at[1] + y, at[2] - x * sin(yaw) + z * cos(yaw)]; // prettier-ignore

export class Place {
  constructor(d) {
    this.d = d;
    this.g = Object.fromEntries(Object.entries(d.mesh).map(([k, m]) => [k, open(m)]));
    this.col = d.col;
    this.more = d.more;
    this.new = { col: [], more: [] };
    this.light = 'out';
    this.mute = 0;
  }
  // ---------- taking away ----------
  /** everything that lies wholly inside a box [x0, x1, y0, y1, z0, z1]: what you see, what is solid, and twigs. Gives it back, so that `put` can set it
   *  down somewhere else. is: { mat(name, colour, piece), solid(collider) } say what counts */
  take(B, is = {}) {
    const E = 0.03,
      inn = (lo, hi) => [0, 1, 2].every((k) => lo[k] >= B[k * 2] - E && hi[k] <= B[k * 2 + 1] + E),
      got = { g: {}, col: [], more: [], cards: {} };
    for (const [k, g] of Object.entries(this.g)) {
      const out = new Set();
      for (const q of pieces(g)) if (inn(q.lo, q.hi) && (!is.mat || is.mat(k, q.col, q))) q.t.forEach((i) => out.add(i));
      if (!out.size) continue;
      got.g[k] = g.T.filter((t, i) => out.has(i)).map((t) => t.map((i) => g.V[i]));
      g.T = g.T.filter((t, i) => !out.has(i));
    }
    const S = B.map((v) => v * K);
    for (const L of ['col', 'more'])
      this[L] = this[L].filter((c) => {
        if (is.solid && !is.solid(c)) return true;
        if (c.t === 'mesh') return this.thin(c, inn, got[L]);
        const h = reach(c);
        if (![0, 1, 2].every((k) => c.c[k] - h[k] >= S[k * 2] - 0.05 && c.c[k] + h[k] <= S[k * 2 + 1] + 0.05)) return true;
        got[L].push(c);
        return false;
      });
    if (is.cards !== false)
      for (const [k, l] of Object.entries(this.d.cards)) {
        const on = (q) => [0, 1, 2].every((i) => q[i] >= S[i * 2] && q[i] <= S[i * 2 + 1]) && (!is.cards || is.cards(k, q));
        got.cards[k] = l.filter(on);
        this.d.cards[k] = l.filter((q) => !on(q));
      }
    return got;
  }
  /** a solid made of triangles holds small details of many things: only the pieces inside go. true if something is left */
  thin(c, inn, got) {
    const V = [];
    for (let i = 0; i < c.v.length; i += 3) V.push([c.v[i] / K, c.v[i + 1] / K, c.v[i + 2] / K, 0, 0, 0, 0, 0, 0]);
    const T = [];
    for (let i = 0; i < c.i.length; i += 3) T.push([c.i[i], c.i[i + 1], c.i[i + 2]]);
    const out = new Set();
    for (const q of pieces({ V, T })) if (inn(q.lo, q.hi)) q.t.forEach((i) => out.add(i));
    if (!out.size) return true;
    const part = (l) => ({ ...c, v: c.v, i: l.flat() });
    got.push(pack(part(T.filter((t, i) => out.has(i)))));
    if (out.size === T.length) return false;
    Object.assign(c, pack(part(T.filter((t, i) => !out.has(i)))));
    return true;
  }
  put(got, [dx, dy, dz], k = 1, mid = [0, 0, 0]) {
    const at = (p, s = 1) => [(p[0] - mid[0] * s) * k + (mid[0] + dx) * s, (p[1] - mid[1] * s) * k + (mid[1] + dy) * s, (p[2] - mid[2] * s) * k + (mid[2] + dz) * s]; // prettier-ignore
    for (const [m, T] of Object.entries(got.g)) {
      const g = this.g[m],
        seen = new Map();
      for (const t of T)
        g.T.push(t.map((v) => (seen.has(v) || seen.set(v, g.V.push([...at(v), ...v.slice(3)]) - 1), seen.get(v)))); // prettier-ignore
    }
    for (const L of ['col', 'more'])
      for (const c of got[L]) {
        const q = { ...c, c: at(c.c, K) };
        for (const e of ['a', 'b']) if (c[e]) q[e] = at(c[e], K);
        if (Array.isArray(c.h)) q.h = c.h.map((v) => v * k);
        else if (c.h !== undefined) q.h = c.h * k;
        if (typeof c.r === 'number') q.r = c.r * k;
        if (c.wall) q.wall = c.wall * k;
        if (c.v) {
          q.v = [];
          for (let i = 0; i < c.v.length; i += 3) q.v.push(...at(c.v.slice(i, i + 3), K));
        }
        this[L].push(q);
      }
    for (const [m, l] of Object.entries(got.cards)) for (const q of l) this.d.cards[m].push([...at(q, K), q[3], q[4], q[5], q[6] * k, ...q.slice(7)]); // prettier-ignore
  }
  /** cut a box out of what you see, through walls that go on beyond it; mats: which materials. Boxes that are solid are cut the same way */
  cut(B, mats, { seen, solid = (c) => c.s === 'house' || c.s === 'roof' } = {}) {
    for (const k of mats) carve(this.g[k], B, seen);
    if (!solid) return;
    const S = B.map((v) => v * K);
    for (const L of ['col', 'more']) {
      const out = [];
      for (const c of this[L]) {
        if (!solid(c)) out.push(c);
        else if (c.t === 'mesh') {
          const V = [];
          for (let i = 0; i < c.v.length; i += 3) V.push([c.v[i] / K, c.v[i + 1] / K, c.v[i + 2] / K]);
          const g = { V, T: [] };
          for (let i = 0; i < c.i.length; i += 3) g.T.push([c.i[i], c.i[i + 1], c.i[i + 2]]);
          if (!carve(g, B)) out.push(c);
          else if (g.T.length) out.push(pack({ ...c, v: g.V.flat().map((v) => v * K), i: g.T.flat() }));
        } else if (c.t === 'box' && [0, 1, 2].every((k) => abs(c.c[k] - (S[k * 2] + S[k * 2 + 1]) / 2) < reach(c)[k] + (S[k * 2 + 1] - S[k * 2]) / 2 - 1e-3)) out.push(...minus(c, S)); // prettier-ignore
        else out.push(c);
      }
      this[L] = out;
    }
  }
  /** everything of one colour in one material gets another */
  dye(mat, from, to) {
    const a = rgb(from).join(),
      b = rgb(to);
    for (const v of this.g[mat].V) if (v.slice(6, 9).join() === a) v.splice(6, 3, ...b);
  }
  // ---------- building ----------
  tri(mat, col, P, N, uv) {
    const g = this.g[mat],
      c = rgb(col),
      l = LIGHT[this.light].map((v) => v * 65535),
      n0 = g.V.length;
    P.forEach((p, i) => g.V.push([...p, ...(Array.isArray(N[0]) ? N[i] : N), ...c, ...(uv ? uv[i] : [0, 0]), ...l]));
    return n0;
  }
  solid(q, aim = 0) {
    if (this.mute || !q.s) return;
    this.new[aim ? 'col' : 'more'].push(q);
  }
  /** a flat shape with corners in order, seen from the side `n` points to. surf: what it is when a ball hits it (null: something else is already there) */
  poly(mat, col, P, n, surf, { uv, both, aim, p, seen = 1 } = {}) {
    let N = unit(cross(sub(P[1], P[0]), sub(P[2], P[0])));
    if (n && dot(N, n) < 0) (P = [...P].reverse()), (N = N.map((v) => -v)), uv && (uv = [...uv].reverse());
    const I = P.length === 3 ? [[0, 1, 2]] : ears(P, N),
      b = seen ? this.tri(mat, col, P, N, uv) : 0;
    if (seen) for (const t of I) this.g[mat].T.push(t.map((i) => i + b));
    if (both) {
      const e = this.tri(mat, col, P, N.map((v) => -v), uv); // prettier-ignore
      for (const t of I) this.g[mat].T.push([t[0] + e, t[2] + e, t[1] + e]);
    }
    if (surf) this.solid(skin(P, I, surf, p), aim);
  }
  /** corners, normals and triangles all given */
  shape(mat, col, P, N, I, surf, o = {}) {
    if (o.seen === 0) return this.solid(skin(P, I, surf), o.aim); // only solid
    const b = this.tri(mat, col, P, N);
    if (o.cols) P.forEach((q, i) => this.g[mat].V[b + i].splice(6, 3, ...rgb(o.cols[i])));
    for (const t of I) this.g[mat].T.push(t.map((i) => i + b));
    if (o.both) for (const t of I) this.g[mat].T.push([t[0] + b, t[2] + b, t[1] + b]);
    if (surf) this.solid(skin(P, I, surf), o.aim);
  }
  /** c: the middle, s: whole size. faces: which sides are seen, such as '+x-x+y'. lean: turned about its own x (radians) */
  box(mat, col, c, s, { yaw = 0, surf, aim, faces = '+x-x+y-y+z-z', seen = 1, p } = {}) {
    const T = turn(c, yaw),
      h = s.map((v) => v / 2);
    if (seen)
      for (const f of faces.match(/[+-][xyz]/g)) {
        const k = 'xyz'.indexOf(f[1]),
          g = f[0] === '+' ? 1 : -1,
          [a, b] = [0, 1, 2].filter((i) => i !== k),
          at = (u, v) => {
            const q = [0, 0, 0];
            q[k] = g * h[k];
            q[a] = u * h[a];
            q[b] = v * h[b];
            return T(...q);
          },
          n = [0, 0, 0];
        n[k] = g;
        this.poly(mat, col, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], sub(turn([0, 0, 0], yaw)(...n), [0, 0, 0]), null, mat === 'own:block' ? { uv: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [(u * h[a]) / 1.2, (v * h[b]) / 1.2]) } : {}); // prettier-ignore
      }
    if (surf) this.solid({ t: 'box', s: surf, c, h, r: [yaw, 0, 0], ...(p && { p }) }, aim);
  }
  /** a bar between two points: round with n sides, or square with n = 4 */
  rod(mat, col, a, b, r, { n = 6, surf, aim, ends = 1, r2 = r, p } = {}) {
    const d = unit(sub(b, a)),
      u = unit(cross(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(d, u),
      P = [],
      N = [],
      I = [];
    for (let i = 0; i <= n; i++) {
      const t = ((i + (n === 4 ? 0.5 : 0)) / n) * 2 * PI,
        q = u.map((w, k) => w * cos(t) + v[k] * sin(t));
      P.push(add(a, q, r), add(b, q, r2));
      N.push(q, q);
      if (i < n) I.push([i * 2, i * 2 + 2, i * 2 + 3], [i * 2, i * 2 + 3, i * 2 + 1]);
    }
    if (n === 4) {
      // flat sides
      for (let i = 0; i < 4; i++) this.poly(mat, col, [P[i * 2], P[i * 2 + 2], P[i * 2 + 3], P[i * 2 + 1]], add(N[i * 2], N[i * 2 + 2]));
    } else this.shape(mat, col, P, N, wind(P, N, I));
    if (ends) for (const [c, k, g] of [[a, 0, -1], [b, 1, 1]]) this.poly(mat, col, Array.from({ length: n }, (_, i) => P[i * 2 + k]), d.map((w) => w * g)); // prettier-ignore
    if (surf) {
      const w = max(r, r2) * (n === 4 ? 0.86 : 1),
        ex = d.map((t, k) => abs(b[k] - a[k]) / 2 + w * sqrt(max(0, 1 - t * t)));
      this.solid({ t: 'rod', s: surf, c: lerp(a, b, 0.5), h: ex, a, b, r: w, ...(p && { p }) }, aim);
    }
  }
  /** something turned on a lathe: rings [radius, height] from the bottom up */
  lathe(mat, col, at, rings, { n = 14, surf, aim, squash = 1, p, seen } = {}) {
    const P = [],
      N = [],
      I = [];
    rings.forEach(([r, y], j) => {
      const a = rings[max(0, j - 1)],
        b = rings[min(rings.length - 1, j + 1)],
        s = unit([b[1] - a[1], -(b[0] - a[0])]);
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * 2 * PI;
        P.push([at[0] + cos(t) * r, at[1] + y, at[2] + sin(t) * r * squash]);
        N.push(unit([cos(t) * s[0], s[1], sin(t) * s[0]]));
        if (j && i < n) {
          const k = (j - 1) * (n + 1) + i;
          I.push([k, k + n + 2, k + 1], [k, k + n + 1, k + n + 2]);
        }
      }
    });
    this.shape(mat, col, P, N, wind(P, N, I), surf, { aim, p, seen });
  }
  /** a lump: a ball pressed into a box, uneven by `rough`. cut: how much of the bottom is missing (0..1) */
  lump(mat, col, c, s, { surf, aim, rough = 0, seed = 3, n = 10, flat = 0, m = 6 } = {}) {
    const r = dice(seed * 7919 + 13),
      ph = [r(), r(), r(), r()].map((v) => v * 6.283),
      P = [],
      N = [],
      I = [],
      f = (u, w) => 1 + rough * (sin(u * 2 + ph[0]) * 0.5 + sin(u * 3 + w * 3 + ph[1]) * 0.35 + cos(w * 4 + ph[2]) * 0.3);
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * 2 * PI,
          w = -PI / 2 + PI * flat * 0.5 + (PI - PI * flat * 0.5) * (j / m),
          k = f(i % n === 0 ? 0 : u, w),
          q = [cos(u) * cos(w), sin(w), sin(u) * cos(w)];
        P.push([c[0] + (q[0] * s[0] * k) / 2, c[1] + (q[1] * s[1] * k) / 2, c[2] + (q[2] * s[2] * k) / 2]);
        N.push(unit([q[0] / s[0], q[1] / s[1], q[2] / s[2]]));
        if (j && i < n) {
          const e = (j - 1) * (n + 1) + i;
          I.push([e, e + n + 2, e + 1], [e, e + n + 1, e + n + 2]);
        }
      }
    this.shape(mat, col, P, N, wind(P, N, I), surf, { aim });
  }
  /** bare twigs that grow from one spot: n of them, `long` long, spreading by `wide`. Drawn by js/twigs.js */
  sprigs(kind, [x, y, z], n, long, wide, seed) {
    const r = dice(seed * 131 + 7);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + r(),
        d = unit([cos(a) * wide, 1, sin(a) * wide]),
        q = [x + cos(a) * 0.03, y, z + sin(a) * 0.03].map((v) => +(v * K).toFixed(3));
      (this.d.cards[kind] ||= []).push([...q, ...d.map((v) => +v.toFixed(3)), +(long * (0.7 + r() * 0.5) * K).toFixed(3), +r().toFixed(2)]); // prettier-ignore
    }
  }
  /** snow lying on something flat: a low pillow over a box of w by d */
  cap(c, w, d, h, surf, { yaw = 0, n = 6 } = {}) {
    const T = turn(c, yaw),
      P = [],
      N = [],
      I = [],
      e = [-1, -0.82, -0.3, 0.3, 0.82, 1],
      y = [0, 0.75, 1, 1, 0.75, 0];
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 6; i++) {
        const k = min(y[i], y[j]) * h * (1 + 0.12 * sin(i * 2.3 + j * 1.7 + c[0] * 5));
        P.push(T((e[i] * w) / 2, k, (e[j] * d) / 2));
        N.push(unit(sub(T(e[i] * (abs(e[i]) > 0.5 ? 0.6 : 0.1), 1, e[j] * (abs(e[j]) > 0.5 ? 0.6 : 0.1)), T(0, 0, 0))));
        if (i && j) {
          const a = (j - 1) * 6 + i - 1;
          I.push([a, a + 1, a + 7], [a, a + 7, a + 6]);
        }
      }
    this.shape('snow', '#f4f7fc', P, N, wind(P, N, I), surf);
  }
  // ---------- the file ----------
  file() {
    const big = (c) => {
      const f = (v) => +(v * K).toFixed(4),
        q = { ...c, c: c.c.map(f), h: Array.isArray(c.h) ? c.h.map(f) : f(c.h) };
      if (c.a) (q.a = c.a.map(f)), (q.b = c.b.map(f));
      if (typeof c.r === 'number') q.r = f(c.r);
      if (c.wall) q.wall = f(c.wall);
      if (c.v) q.v = c.v.map((v) => +(v * K).toFixed(3));
      return q;
    };
    // the skins of one thing go together, 400 triangles at a time
    const own = [],
      by = new Map();
    for (const c of this.new.more) {
      if (c.t !== 'mesh') own.push(c);
      else {
        const k = c.s + '|' + (c.p || '') + '|' + c.c.map((v) => Math.round(v / 6)).join();
        let q = by.get(k);
        if (!q || q.i.length > 1100) by.set(k, (q = { t: 'mesh', s: c.s, ...(c.p && { p: c.p }), v: [], i: [] })), own.push(q);
        const b = q.v.length / 3;
        q.v.push(...c.v);
        q.i.push(...c.i.map((i) => i + b));
      }
    }
    for (const q of own) if (q.t === 'mesh') Object.assign(q, pack(q));
    const { d } = this;
    d.col = [...this.col, ...this.new.col.map(big)];
    d.more = [...this.more, ...own.map(big)];
    d.mesh = Object.fromEntries(Object.entries(this.g).filter(([, g]) => g.T.length).map(([k, g]) => [k, close(g)])); // prettier-ignore
    return d;
  }
}
/** triangles turned so that they face the way their normals say */
const wind = (P, N, I) => I.map((t) => {
    const n = cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]]));
    return dot(n, add(add(N[t[0]], N[t[1]]), N[t[2]])) < 0 ? [t[0], t[2], t[1]] : t;
  }).filter((t) => hypot(...cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]]))) > 1e-7); // prettier-ignore
/** how far a solid reaches from its middle along x, y and z */
function reach(c) {
  if (c.t === 'cyl' || c.t === 'cup') return [c.r, c.h, c.r];
  if (c.t !== 'box') return c.h;
  const [y, p, r] = c.r,
    X = [cos(y) * cos(p), sin(p), -sin(y) * cos(p)],
    Y = [abs(sin(p)) + abs(sin(r)), 1, abs(sin(p)) + abs(sin(r))],
    Z = [sin(y), abs(sin(r)), cos(y)];
  return [0, 1, 2].map((k) => abs(X[k]) * c.h[0] + abs(Y[k]) * (k === 1 ? c.h[1] : abs(sin(p) || sin(r)) * c.h[1]) + abs(Z[k]) * c.h[2]);
}
/** what is left of an upright box outside another box (both in the measure of the file) */
function minus(c, S) {
  const q = Math.round(c.r[0] / (PI / 2));
  if (abs(c.r[0] - (q * PI) / 2) > 0.01) throw new Error('a turned box in the way: ' + JSON.stringify(c));
  const h = q % 2 ? [c.h[2], c.h[1], c.h[0]] : c.h,
    lo = c.c.map((v, k) => v - h[k]),
    hi = c.c.map((v, k) => v + h[k]),
    out = [];
  for (let k = 0; k < 3; k++)
    for (const [a, b] of [[lo[k], S[k * 2]], [S[k * 2 + 1], hi[k]]]) { // prettier-ignore
      if (b - a < 0.004) continue;
      const l = [...lo],
        g = [...hi];
      l[k] = a;
      g[k] = b;
      out.push({ ...c, c: l.map((v, i) => (v + g[i]) / 2), h: l.map((v, i) => (g[i] - v) / 2), r: [0, 0, 0] });
      if (b === hi[k]) hi[k] = a;
      else lo[k] = b;
    }
  return out;
}
/** a flat shape cut into triangles, corner by corner. It may have bays */
function ears(P, N) {
  const u = unit(sub(P[1], P[0])),
    v = cross(N, u),
    Q = P.map((p) => [dot(p, u), dot(p, v)]),
    L = P.map((_, i) => i),
    side = (a, b, c) => (Q[b][0] - Q[a][0]) * (Q[c][1] - Q[a][1]) - (Q[b][1] - Q[a][1]) * (Q[c][0] - Q[a][0]),
    out = [],
    area = L.reduce((s, i) => s + Q[i][0] * Q[(i + 1) % L.length][1] - Q[(i + 1) % L.length][0] * Q[i][1], 0),
    g = area < 0 ? -1 : 1;
  let n = 0;
  while (L.length > 3 && n++ < 900) {
    let done = false;
    for (let i = 0; i < L.length && !done; i++) {
      const [a, b, c] = [L[(i + L.length - 1) % L.length], L[i], L[(i + 1) % L.length]];
      if (side(a, b, c) * g <= 1e-9) {
        if (abs(side(a, b, c)) <= 1e-9) L.splice(i, 1), (done = true);
        continue;
      }
      if (L.some((e) => e !== a && e !== b && e !== c && side(a, b, e) * g >= 0 && side(b, c, e) * g >= 0 && side(c, a, e) * g >= 0)) continue;
      out.push([a, b, c]);
      L.splice(i, 1);
      done = true;
    }
    if (!done) break;
  }
  if (L.length === 3) out.push(L);
  return out.map((t) => (g < 0 ? [t[0], t[2], t[1]] : t));
}
function skin(P, I, s, p) {
  return pack({ t: 'mesh', s, ...(p && { p }), v: P.flat(), i: I.flat() });
}
/** a solid of triangles with only the corners it uses, and its middle and half size */
function pack(c) {
  const at = new Map(),
    v = [],
    i = c.i.map((j) => {
      if (!at.has(j)) at.set(j, v.push(...c.v.slice(j * 3, j * 3 + 3)) / 3 - 1);
      return at.get(j);
    }),
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  v.forEach((q, j) => ((lo[j % 3] = min(lo[j % 3], q)), (hi[j % 3] = max(hi[j % 3], q))));
  return { ...c, c: lo.map((q, k) => (q + hi[k]) / 2), h: lo.map((q, k) => (hi[k] - q) / 2), v, i };
}
