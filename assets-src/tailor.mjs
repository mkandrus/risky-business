// The tailor. Cuts shirts and trousers as flat front-and-back panels, sews them, and lets real fine cloth fall on the body, so folds land where cloth
// would put them. What it saves: a coarse cloth for the game to simulate, and the fine folded cloth that is wrapped around it.
//   node assets-src/tailor.mjs you|juno|teo|guard [--obj]     -> previews/tailor/<who>.json      then: node assets-src/tailor.mjs --join
// Ideas from Pixar's "Costumes of Soul" (2021) and "Art-Directed Costumes at Pixar" (2018): flat panels, a bad fit on purpose, extra length that stacks, a render cloth warped to a simple one.
import fs from 'node:fs';
import { refine, surface, normals, BODY } from '../game/js/refine.js';
const C = 0.03,
  R = 4,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  lerp = (a, b, t) => a + (b - a) * t,
  sm = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const WEAR = {
  // half: half the flat width; hem, under: heights on the body; drop: how far the shoulder seam falls down the arm is what is left of half after the shoulder
  you: {
    tee: {
      half: 0.29,
      base: 0.262,
      hem: 0.872,
      under: 1.185,
      slv: 0.165,
      cuff: 0.195,
      ang: 0.76,
      nw: 0.078,
      tip: 1.42,
    },
    pants: { hem: 0.05, hw: 0.16, waist: 1.045, crotch: 0.745, hip: 0.295 },
  },
  juno: {
    tee: { half: 0.312, base: 0.285, hem: 0.918, under: 1.17, slv: 0.15, cuff: 0.21, ang: 0.72, nw: 0.08, tip: 1.415 },
    pants: { hem: 0.032, hw: 0.18, waist: 1.05, crotch: 0.755, hip: 0.292 },
  },
  teo: {
    tee: { half: 0.302, base: 0.28, hem: 0.858, under: 1.18, slv: 0.175, cuff: 0.205, ang: 0.74, nw: 0.08, tip: 1.418 },
    pants: { hem: 0.285, hw: 0.225, waist: 1.03, crotch: 0.725, hip: 0.31 },
  },
  guard: {
    tee: {
      half: 0.25,
      base: 0.235,
      hem: 0.905,
      under: 1.215,
      slv: 0.135,
      cuff: 0.16,
      ang: 0.82,
      nw: 0.074,
      tip: 1.435,
    },
    pants: { hem: 0.06, hw: 0.118, waist: 1.045, crotch: 0.79, hip: 0.228 },
  },
};
/** a mesh of named points; shared names are sewn together */
class Cloth {
  constructor() {
    this.id = new Map();
    this.f = [];
    this.p = [];
    this.side = [];
    this.tag = [];
    this.q = [];
    this.cells = [];
    this.leg = [];
  }
  v(name, flat, side, pos, tag = -1) {
    let i = this.id.get(name);
    if (i === undefined) {
      i = this.p.length;
      this.id.set(name, i);
      this.p.push(pos);
      this.f.push(flat);
      this.side.push(side);
      this.tag.push(tag);
    } else {
      if (tag >= 0) this.tag[i] = tag;
      if (this.side[i] !== side) this.side[i] = 0;
    }
    return i;
  }
}
function tee(o, r) {
  const g = new Cloth(),
    { half: W, nw } = o,
    cn = Math.round(nw / C),
    cs = Math.round((W - nw) / C),
    nc = cn + cs,
    nr = Math.round((o.under - o.hem) / C),
    ka = Math.round((o.tip - o.under) / C),
    nm = Math.round(o.slv / C),
    snp = 1.505;
  const U = (i) => {
      const a = Math.abs(i) / r,
        s = Math.sign(i);
      return s * (a <= cn ? (a / cn) * nw : nw + ((a - cn) / cs) * (W - nw));
    },
    top = (u, s) => {
      const a = Math.abs(u);
      return a <= nw
        ? snp - (s > 0 ? 0.07 : 0.02) * Math.sqrt(Math.max(0, 1 - (a / nw) ** 2))
        : lerp(snp, o.tip, (a - nw) / (W - nw));
    };
  const flat = (i, j, s) => {
    const u = U(i),
      J = j / r;
    return J <= nr
      ? [u * lerp(o.base / W, 1, sm(0, 1, J / nr)), lerp(o.hem, o.under, J / nr)]
      : [u, lerp(o.under, top(u, s), (J - nr) / ka)];
  };
  const place = ([u, v], s) => {
    const t = clamp(Math.abs(u) / W),
      sh = sm(1.2, 1.47, v),
      a = lerp((0.235 / 0.295) * W, W * 0.97, sh * t),
      d = lerp(0.165, 0.115, sh) * Math.sqrt(Math.max(0, 1 - t * t)) * (1 - 0.55 * sm(1.4, 1.51, v));
    return [(u / W) * a, v + 0.02 * sh, s * d - 0.004];
  };
  const nameB = (i, j, s) => {
    const e = Math.abs(i) === nc * r,
      J = j / r;
    if (e && J <= nr) return `x${i},${j}`;
    if (j === (nr + ka) * r && Math.abs(i) >= cn * r) return `s${i}`;
    return `b${i},${j},${s}`;
  };
  const B = (i, j, s) => {
    const f = flat(i, j, s);
    return g.v(nameB(i, j, s), f, s, place(f, s), j === 0 ? 0 : j === (nr + ka) * r && Math.abs(i) <= cn * r ? 1 : -1);
  };
  // sleeves, in the same plane as the body, angled down
  const tip = [W, o.tip],
    dir = [Math.cos(o.ang), -Math.sin(o.ang)],
    ct = [tip[0] + o.slv * dir[0], tip[1] + o.slv * dir[1]],
    cb = [ct[0] + o.cuff * dir[1] * 1, ct[1] - o.cuff * dir[0]];
  const AS = [0.18, 1.425, -0.008],
    AD = [0.6288, -0.7774, -0.0138];
  const V = (t, k, s, sg) => {
    if (t === 0) return B(sg * nc * r, nr * r + k, s);
    const T = t / r / nm,
      K = k / r / ka,
      a0 = flat(nc * r, nr * r + k, s),
      a1 = [lerp(cb[0], ct[0], K), lerp(cb[1], ct[1], K)],
      f = [lerp(a0[0], a1[0], T), lerp(a0[1], a1[1], T)];
    const seam = k === 0 ? 'u' : k === ka * r ? 'o' : s,
      an = Math.PI * (1 - K),
      w = (lerp(o.tip - o.under, o.cuff, T) / Math.PI) * 1.02,
      along = 0.135 + (o.slv + 0.02) * T; // ring around the arm
    const c = [AS[0] + AD[0] * along, AS[1] + AD[1] * along, AS[2]],
      up = [0.7774, 0.6288, 0];
    let pos = [c[0] + up[0] * Math.cos(an) * w, c[1] + up[1] * Math.cos(an) * w, c[2] + s * Math.sin(an) * w];
    const b0 = place(a0, s),
      bl = sm(0, 0.45, T);
    pos = pos.map((x, i) => lerp(b0[i], x, bl));
    return g.v(
      `l${sg},${t},${k},${seam}`,
      [f[0] * sg, f[1]],
      s,
      [pos[0] * sg, pos[1], pos[2]],
      t === nm * r ? (sg > 0 ? 2 : 3) : -1,
    );
  };
  const cell = (at, i0, j0, flip) => {
    const ids = [];
    for (let b = 0; b <= r; b++) for (let a = 0; a <= r; a++) ids.push(at(i0 + (flip ? r - a : a), j0 + b));
    g.cells.push(ids);
    for (let b = 0; b < r; b++)
      for (let a = 0; a < r; a++) {
        const k = b * (r + 1) + a;
        g.q.push(ids[k], ids[k + 1], ids[k + r + 2], ids[k + r + 1]);
      }
  };
  for (const s of [1, -1]) {
    for (let i = -nc; i < nc; i++) for (let j = 0; j < nr + ka; j++) cell((a, b) => B(a, b, s), i * r, j * r, s < 0);
    for (const sg of [1, -1])
      for (let t = 0; t < nm; t++)
        for (let k = 0; k < ka; k++) cell((a, b) => V(a, b, s, sg), t * r, k * r, s * sg < 0);
  }
  return g;
}
function pants(o, r) {
  const g = new Cloth(),
    n = Math.round(o.hip / C),
    jc = Math.round((o.crotch - o.hem) / C),
    jt = Math.round((o.waist - o.crotch) / C),
    body = 1.17 - o.hem;
  // the two legs are cut wide and hang apart; the waist is gathered
  const F = (i, j, leg) => {
    const J = j / r,
      x = Math.abs(i) / r / n;
    if (J >= jc) {
      const t = (J - jc) / jt,
        w = lerp(o.hip, 0.232, sm(0.45, 1, t));
      return [Math.sign(i) * x * w, lerp(o.crotch, o.waist, t)];
    }
    const t = J / jc,
      k = sm(0, 1, t),
      wd = lerp(o.hw * 2, o.hip, Math.pow(t, 1.4)),
      c = wd / 2;
    return [leg * (c - wd / 2 + x * wd), lerp(o.hem, o.crotch, t)];
  };
  const P = (i, j, s, leg) => {
    const J = j / r,
      x = Math.abs(i) / r / n,
      f = F(i, j, leg),
      top = J >= jc;
    let nm;
    const outer = Math.abs(i) === n * r;
    if (outer) nm = `o${i},${j}`;
    else if (i === 0 && J < jc) nm = `i${leg},${j}`;
    else if (i === 0 && J === jc) nm = 'c';
    else nm = `p${i},${j},${s}`;
    let pos;
    const y = Math.max(0.13 + 0.02 * rnd(), lerp(0.15, 1.045, clamp((f[1] - o.hem) / (o.waist - o.hem))));
    const Y = o.hem > 0.1 ? f[1] : lerp(f[1], y, sm(0.75, 0.2, f[1]));
    if (top) {
      const w = f[0],
        t = clamp(x),
        a = lerp(0.215, 0.165, sm(0.9, 1.04, f[1]));
      pos = [
        Math.sign(i) * t * a,
        Y,
        s * lerp(0.15, 0.132, sm(0.9, 1.04, f[1])) * Math.sqrt(Math.max(0, 1 - t * t)) * (1 - 0.0 * w),
      ];
      if (i === 0 && J === jc) pos = [0, Y, 0];
      if (J < jc + 3 && x < 0.3) pos[2] *= lerp(0.35, 1, clamp((J - jc) / 3 + x));
    } else {
      const an = Math.PI * (1 - x),
        t = J / jc,
        ra = (lerp(o.hw * 2, o.hip, Math.pow(t, 1.4)) / Math.PI) * 0.98,
        cx = lerp(0.108, 0.104, t);
      pos = [leg * (cx + Math.cos(an) * ra), Y, s * Math.sin(an) * ra - lerp(0.004, 0, t)];
    }
    const id = g.v(nm, f, s, pos, j === 0 ? 0 : J === jc + jt ? 1 : -1);
    g.leg[id] = J < jc ? leg : 0;
    return id;
  };
  const cell = (leg, i0, j0, s, flip) => {
    const ids = [];
    for (let b = 0; b <= r; b++) for (let a = 0; a <= r; a++) ids.push(P(i0 + (flip ? r - a : a), j0 + b, s, leg));
    g.cells.push(ids);
    for (let b = 0; b < r; b++)
      for (let a = 0; a < r; a++) {
        const k = b * (r + 1) + a;
        g.q.push(ids[k], ids[k + 1], ids[k + r + 2], ids[k + r + 1]);
      }
  };
  for (const s of [1, -1])
    for (let i = -n; i < n; i++) for (let j = 0; j < jc + jt; j++) cell(i >= 0 ? 1 : -1, i * r, j * r, s, s < 0);
  return g;
}
/** lengths come from the flat pattern; across a seam, measured round it */
function threads(g, bend) {
  const n = g.p.length,
    Q = g.q,
    E = new Map(),
    key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a),
    L = (a, b) => Math.hypot(g.f[a][0] - g.f[b][0], g.f[a][1] - g.f[b][1]),
    out = [],
    seen = new Set(),
    put = (a, b, l, k, c) => {
      if (a === b) return;
      const K = key(a, b);
      if (seen.has(K)) return;
      seen.add(K);
      out.push([a, b, l, k, c]);
    };
  for (let i = 0; i < Q.length; i += 4)
    for (let k = 0; k < 4; k++) {
      const a = Q[i + k],
        b = Q[i + ((k + 1) % 4)],
        K = key(a, b);
      let e = E.get(K);
      if (!e) E.set(K, (e = { a, b, o: [] }));
      e.o.push([Q[i + ((k + 3) % 4)], Q[i + ((k + 2) % 4)]]);
    } // o: the points across from a and from b
  for (const e of E.values()) {
    put(e.a, e.b, L(e.a, e.b), 1, 1);
  }
  for (let i = 0; i < Q.length; i += 4) {
    put(Q[i], Q[i + 2], L(Q[i], Q[i + 2]), 0.25, 0.25);
    put(Q[i + 1], Q[i + 3], L(Q[i + 1], Q[i + 3]), 0.25, 0.25);
  }
  for (const e of E.values())
    if (e.o.length === 2) {
      const [p, q] = e.o;
      for (const [m, x, y] of [
        [e.a, p[0], q[1]],
        [e.b, p[1], q[0]],
      ])
        put(x, y, L(x, m) + L(m, y), bend, bend);
    }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return { out, E };
}
/** poses the clothes are fitted in: arm lift (radians up from the tailoring pose), reach forward, elbow; hip lift and knee bend */
const POSES = {
  rest: {},
  down: { lift: -0.46, fwd: 0.1, elbow: 0.25 },
  up: { lift: 1.75, fwd: 0.25, elbow: 0.35 },
  stand: {},
  bent: { hip: 1.05, knee: 1.35 },
};
const rot = (p, c, ax, a) => {
  const v = p.map((q, i) => q - c[i]),
    s = Math.sin(a),
    k = Math.cos(a),
    d = v[0] * ax[0] + v[1] * ax[1] + v[2] * ax[2],
    x = [ax[1] * v[2] - ax[2] * v[1], ax[2] * v[0] - ax[0] * v[2], ax[0] * v[1] - ax[1] * v[0]];
  return v.map((q, i) => c[i] + q * k + x[i] * s + ax[i] * d * (1 - k));
};
function bend_(b, from, to, t) {
  const A = from || {},
    B = to || {},
    g = (k) => lerp(A[k] || 0, B[k] || 0, t);
  let P = [b[1], b[2]];
  const s = b[1][0] + b[2][0] > 0 ? 1 : -1;
  if (/^(arm|fore)/.test(b[0])) {
    const S = [0.18 * s, 1.415, -0.008],
      E = [0.362 * s, 1.2, -0.012];
    if (b[0][0] === 'f')
      P = P.map((p) =>
        rot(
          p,
          E,
          [0.63 * s * 0 + 0.6, -0.78 * 0, 0].map((v, i) => (i === 0 ? 1 : 0)),
          -g('elbow'),
        ),
      );
    P = P.map((p) => rot(p, S, [0, 0, 1], g('lift') * s)).map((p) => rot(p, S, [1, 0, 0], -g('fwd')));
  }
  if (/^clav/.test(b[0])) {
    const l = Math.max(0, g('lift'));
    P = [P[0], [P[1][0] - 0.012 * l * s, P[1][1] + 0.03 * l, P[1][2]]];
  }
  if (/^(leg|shin|foot)/.test(b[0])) {
    const H = [0.088 * s, 0.93, 0],
      K = [0.098 * s, 0.505, 0.008];
    if (b[0][0] !== 'l') P = P.map((p) => rot(p, K, [1, 0, 0], g('knee')));
    P = P.map((p) => rot(p, H, [1, 0, 0], -g('hip')));
  }
  return P;
}
function drape(g, kind, o, { steps, its, bend, pad, self = 0.007, start, from = null, to = null }) {
  const T0 = Date.now(),
    n = g.p.length,
    ribs = kind === 'tee' ? new Set(g.tag.flatMap((t, i) => (t === 1 ? [i] : []))) : new Set(),
    x = Float64Array.from((start || g.p).flat()),
    v = new Float64Array(n * 3),
    p0 = new Float64Array(n * 3),
    { out } = threads(g, bend),
    m = out.length,
    A = Uint32Array.from(out.map((c) => c[0])),
    B = Uint32Array.from(out.map((c) => c[1])),
    Le = Float64Array.from(out.map((c) => c[2] * (ribs.has(c[0]) && ribs.has(c[1]) ? 0.9 : 1))),
    Ke = Float64Array.from(out.map((c) => c[3]));
  if (!start) for (let i = 0; i < n * 3; i++) x[i] += (rnd() - 0.5) * 0.004;
  const shape = (t) =>
    BODY(1)
      .concat(
        kind === 'tee'
          ? [
              ['hips', [-0.052, 1.03, -0.008], [0.052, 1.03, -0.008], 0.116, 0.116, 'T'],
              ['hips', [-0.06, 0.95, -0.008], [0.06, 0.95, -0.008], 0.124, 0.124, 'T'],
            ]
          : [],
      )
      .map((b) => [b[0], ...bend_(b, from, to, t), ...b.slice(3)])
      .filter((b) => (kind === 'tee' ? !/shin|foot/.test(b[0]) : !/arm|fore|clav|neck/.test(b[0])))
      .map((b) => ({
        b: b[0],
        a: b[1],
        d: b[2].map((q, i) => q - b[1][i]),
        r0: b[3] + pad(b[0], b[5]),
        dr: b[4] - b[3],
      }))
      .map((b) => ((b.L = 1 / (b.d[0] ** 2 + b.d[1] ** 2 + b.d[2] ** 2 + 1e-12)), b));
  let body = shape(1);
  const pinned = new Float64Array(n),
    tgt = x.slice();
  if (kind === 'pants')
    for (let i = 0; i < n; i++)
      if (g.f[i][1] > o.waist - 0.001) {
        const an = Math.atan2(x[i * 3], x[i * 3 + 2]);
        pinned[i] = 1;
        tgt[i * 3] = Math.sin(an) * 0.163;
        tgt[i * 3 + 2] = Math.cos(an) * 0.134 - 0.008;
        tgt[i * 3 + 1] = o.waist;
      }
  if (kind === 'tee')
    for (let i = 0; i < n; i++)
      if (g.tag[i] === 1) {
        const u = clamp(g.f[i][0] / o.nw, -1, 1),
          s = g.side[i] || (g.p[i][2] > 0 ? 1 : -1),
          an = Math.asin(u);
        pinned[i] = 0.55;
        tgt[i * 3] = u * (o.nw + 0.002);
        tgt[i * 3 + 2] = -0.014 + s * Math.cos(an) * (s > 0 ? 0.088 : 0.066);
        tgt[i * 3 + 1] = 1.492 - (s > 0 ? 0.052 : 0.01) * Math.cos(an) - 0.006 * Math.abs(u);
      }
  const dt = 1 / 170,
    floorY = new Float64Array(n);
  for (let i = 0; i < n; i++) floorY[i] = kind === 'pants' ? o.waist - (o.waist - g.f[i][1]) * 1.01 : -9;
  const near = new Map(),
    cell = self * 1.0,
    H = (a, b, c) => (a * 73856093) ^ (b * 19349663) ^ (c * 83492791),
    nb = Array.from({ length: n }, () => new Set());
  if (self)
    for (const c of out) {
      nb[c[0]].add(c[1]);
      nb[c[1]].add(c[0]);
    }
  const collide = (fr) => {
    for (const b of body)
      for (let i = 0; i < n; i++) {
        const j = i * 3,
          px = x[j] - b.a[0],
          py = x[j + 1] - b.a[1],
          pz = x[j + 2] - b.a[2],
          u = clamp((px * b.d[0] + py * b.d[1] + pz * b.d[2]) * b.L),
          qx = px - b.d[0] * u,
          qy = py - b.d[1] * u,
          qz = pz - b.d[2] * u,
          r = b.r0 + b.dr * u,
          d2 = qx * qx + qy * qy + qz * qz;
        if (d2 < r * r && d2 > 1e-12) {
          const d = Math.sqrt(d2),
            s = (r - d) / d;
          x[j] += qx * s;
          x[j + 1] += qy * s;
          x[j + 2] += qz * s;
          if (fr) for (let k = 0; k < 3; k++) x[j + k] += (p0[j + k] - x[j + k]) * fr;
        }
      }
    if (kind === 'pants' && !(to && to.hip))
      for (let i = 0; i < n; i++)
        if (x[i * 3 + 1] < 0.022) {
          x[i * 3 + 1] = 0.022;
          if (fr) {
            x[i * 3] += (p0[i * 3] - x[i * 3]) * 0.8;
            x[i * 3 + 2] += (p0[i * 3 + 2] - x[i * 3 + 2]) * 0.8;
          }
        }
  };
  const apart = () => {
    near.clear();
    for (let i = 0; i < n; i++) {
      const h = H(Math.floor(x[i * 3] / cell), Math.floor(x[i * 3 + 1] / cell), Math.floor(x[i * 3 + 2] / cell));
      let l = near.get(h);
      if (!l) near.set(h, (l = []));
      l.push(i);
    }
    for (let i = 0; i < n; i++) {
      const a = Math.floor(x[i * 3] / cell),
        b = Math.floor(x[i * 3 + 1] / cell),
        c = Math.floor(x[i * 3 + 2] / cell);
      for (let da = -1; da < 2; da++)
        for (let db = -1; db < 2; db++)
          for (let dc = -1; dc < 2; dc++) {
            const l = near.get(H(a + da, b + db, c + dc));
            if (l && l.length < 60)
              for (const k of l)
                if (k > i && !nb[i].has(k)) {
                  const dx = x[k * 3] - x[i * 3],
                    dy = x[k * 3 + 1] - x[i * 3 + 1],
                    dz = x[k * 3 + 2] - x[i * 3 + 2],
                    d2 = dx * dx + dy * dy + dz * dz;
                  if (d2 < self * self && d2 > 1e-14) {
                    const d = Math.sqrt(d2),
                      s = ((self - d) / d) * 0.5;
                    x[i * 3] -= dx * s;
                    x[i * 3 + 1] -= dy * s;
                    x[i * 3 + 2] -= dz * s;
                    x[k * 3] += dx * s;
                    x[k * 3 + 1] += dy * s;
                    x[k * 3 + 2] += dz * s;
                  }
                }
          }
    }
  };
  for (let st = 0; st < steps; st++) {
    if (from !== to && st < steps * 0.62) body = shape(sm(0, 0.6, st / steps));
    const damp = Math.exp(-dt * lerp(2, 14, st / steps)),
      gr = -7 * dt * dt * sm(0, 0.15, st / steps + 0.03);
    p0.set(x);
    for (let i = 0; i < n * 3; i++) {
      x[i] += v[i] * dt * damp;
      if (i % 3 === 1) x[i] += gr;
    }
    for (let it = 0; it < its; it++) {
      for (let c0 = 0; c0 < m; c0++) {
        const c = it & 1 ? m - 1 - c0 : c0,
          a = A[c] * 3,
          b = B[c] * 3,
          dx = x[b] - x[a],
          dy = x[b + 1] - x[a + 1],
          dz = x[b + 2] - x[a + 2],
          l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9,
          s = ((l - Le[c]) / l) * 0.5 * Ke[c];
        x[a] += dx * s;
        x[a + 1] += dy * s;
        x[a + 2] += dz * s;
        x[b] -= dx * s;
        x[b + 1] -= dy * s;
        x[b + 2] -= dz * s;
      }
      for (let i = 0; i < n; i++) {
        if (pinned[i]) for (let k = 0; k < 3; k++) x[i * 3 + k] += (tgt[i * 3 + k] - x[i * 3 + k]) * pinned[i] * 0.7;
        if (!(to && to.hip) && x[i * 3 + 1] < floorY[i]) x[i * 3 + 1] = floorY[i];
      }
      if (it % 3 === 2 || it === its - 1) collide(it === its - 1 ? 0.5 : 0);
    }
    if (self && st % 2 === 0) {
      apart();
      collide(0);
    }
    if (!(x[0] === x[0]) || Date.now() - T0 > 40000)
      throw new Error(`${kind}: ${x[0] === x[0] ? 'too slow' : 'blew up'} at step ${st} of ${steps}`);
    const q = 1 / dt;
    for (let i = 0; i < n * 3; i++) v[i] = clamp((x[i] - p0[i]) * q, -3, 3);
  }
  g.p = Array.from({ length: n }, (_, i) => [x[i * 3], x[i * 3 + 1], x[i * 3 + 2]]);
  return g;
}
/** the same garment at twice the resolution, starting from the coarse drape */
function finer(cut, o, a, r) {
  const b = cut(o, r * 2),
    pos = new Array(b.p.length);
  a.cells.forEach((ids, c) => {
    const q = b.cells[c],
      S = r + 1,
      T = 2 * r + 1;
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const u = x / 2,
          v = y / 2,
          i = Math.min(Math.floor(u), r - 1),
          j = Math.min(Math.floor(v), r - 1),
          s = u - i,
          t = v - j,
          P = (k) => a.p[ids[k]],
          A = P(j * S + i),
          B = P(j * S + i + 1),
          D = P((j + 1) * S + i),
          E = P((j + 1) * S + i + 1);
        pos[q[y * T + x]] = [0, 1, 2].map(
          (k) => (A[k] * (1 - s) + B[k] * s) * (1 - t) + (D[k] * (1 - s) + E[k] * s) * t,
        );
      }
  });
  b.p = pos;
  return b;
}
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
function make(who, kind) {
  const o = WEAR[who][kind],
    cut = kind === 'tee' ? tee : pants,
    under = who === 'juno' ? 0.004 : 0.01,
    pad = (b, l) =>
      kind === 'tee'
        ? l[0] === 'A'
          ? under
          : b.startsWith('leg')
            ? 0.03
            : b === 'hips'
              ? 0.024
              : 0.008
        : b === 'foot'
          ? 0
          : b.startsWith('foot')
            ? 0.012
            : b.startsWith('shin')
              ? 0.004
              : 0.008,
    t0 = Date.now();
  let g = cut(o, 1);
  drape(g, kind, o, { steps: 340, its: 26, bend: 0.1, pad, self: 0 });
  g = finer(cut, o, g, 1);
  drape(g, kind, o, { steps: 150, its: 22, bend: 0.05, pad, self: 0.008, start: g.p });
  g = finer(cut, o, g, 2);
  drape(g, kind, o, { steps: 90, its: 20, bend: 0.035, pad, self: 0.0055, start: g.p });
  // fold sets: the same fine cloth again, after the body has moved into each key pose
  const keep = g.p,
    sets = {};
  for (const k of kind === 'tee' ? ['down', 'up'] : ['stand', 'bent']) {
    g.p = keep;
    if (k !== 'stand')
      drape(g, kind, o, {
        steps: 190,
        its: 18,
        bend: 0.03,
        pad,
        self: 0.0055,
        start: keep,
        from: POSES.rest,
        to: POSES[k],
      });
    sets[k] = g.p;
  }
  g.p = keep;
  return finish(who, kind, o, g, cut, t0, sets);
}
function finish(who, kind, o, g, cut, t0, sets) {
  const c = cut(o, 1),
    n = c.p.length,
    map = new Int32Array(n).fill(-1);
  c.cells.forEach((ids, k) => {
    const f = g.cells[k],
      T = R + 1;
    map[ids[0]] = f[0];
    map[ids[1]] = f[R];
    map[ids[2]] = f[T * R];
    map[ids[3]] = f[T * R + R];
  });
  // coarse cloth: the fine one with its folds averaged out
  const N = g.p.length,
    adj = Array.from({ length: N }, () => new Set()),
    ec = new Map();
  for (let i = 0; i < g.q.length; i += 4)
    for (let k = 0; k < 4; k++) {
      const a = g.q[i + k],
        b = g.q[i + ((k + 1) % 4)],
        K = a < b ? a * 1e6 + b : b * 1e6 + a;
      ec.set(K, (ec.get(K) || 0) + 1);
      adj[a].add(b);
      adj[b].add(a);
    }
  const rim = Array.from({ length: N }, () => []);
  for (const [K, v] of ec)
    if (v === 1) {
      const a = Math.floor(K / 1e6),
        b = K % 1e6;
      rim[a].push(b);
      rim[b].push(a);
    }
  const calm = (P0) => {
    let S = P0.map((p) => [...p]);
    for (let it = 0; it < 14; it++)
      S = S.map((p, i) => {
        const L = rim[i].length ? rim[i] : [...adj[i]];
        const q = [0, 0, 0];
        for (const j of L) for (let k = 0; k < 3; k++) q[k] += S[j][k] / L.length;
        return p.map((v, k) => v * 0.4 + q[k] * 0.6);
      });
    return S;
  };
  const S = calm(g.p);
  const coarse = (S) => {
      const cp = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cp[i * 3 + k] = S[map[i]][k];
      return cp;
    },
    cp = coarse(S),
    q = Uint16Array.from(c.q),
    M = refine(n, q);
  let mp, mn, fp, fn;
  const use = (P) => {
    mp = surface(M, coarse(calm(P)), new Float32Array(M.n * 3));
    mn = normals(M.quads, mp, new Float32Array(M.n * 3));
    fp = Float32Array.from(P.flat());
    fn = normals(g.q, fp, new Float32Array(N * 3));
  };
  // each fine point: which smooth quad it belongs to, where in it, and how far the fold carries it from there
  const own = new Uint16Array(N).fill(65535),
    at = new Uint8Array(N),
    T = R + 1,
    enc = {};
  c.cells.forEach((ids, f) => {
    const F = g.cells[f],
      corner = [
        [0, 0, 1, 0, 0, 1],
        [R, 0, 0, 1, -1, 0],
        [R, R, -1, 0, 0, -1],
        [0, R, 0, -1, 1, 0],
      ];
    for (let k = 0; k < 4; k++) {
      const [x0, y0, ax, ay, bx, by] = corner[k];
      for (let b = 0; b <= R / 2; b++)
        for (let a = 0; a <= R / 2; a++) {
          const i = F[(y0 + ay * a + by * b) * T + x0 + ax * a + bx * b];
          if (own[i] !== 65535) continue;
          own[i] = f * 4 + k;
          at[i] = a + b * 4;
        }
    }
  });
  const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    un = (a) => {
      const l = Math.hypot(...a) || 1;
      return a.map((v) => v / l);
    };
  const V3 = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];
  let big = 0;
  const frame = (i) => {
    const Q = [0, 1, 2, 3].map((k) => M.quads[own[i] * 4 + k]),
      u = (at[i] & 3) / 2,
      v = (at[i] >> 2) / 2,
      w = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v],
      P = [0, 0, 0],
      nr = [0, 0, 0];
    Q.forEach((j, k) => {
      for (let d = 0; d < 3; d++) {
        P[d] += mp[j * 3 + d] * w[k];
        nr[d] += mn[j * 3 + d] * w[k];
      }
    });
    const nn = un(nr),
      e = V3(mp, Q[1]).map((x, d) => x - mp[Q[0] * 3 + d]),
      t = un(e.map((x, d) => x - nn[d] * dot(e, nn))),
      b = X(nn, t);
    return { P, nn, t, b };
  };
  // where a fold doubles back on itself, ease it open: it would cut through itself once the wearer moves
  const adjA = adj.map((a) => [...a]);
  const ease = (P) => {
    const base = calm(P);
    let Q = P;
    for (let pass = 0; pass < 3; pass++) {
      const F1 = Float32Array.from(Q.flat()),
        nf = normals(g.q, F1, new Float32Array(N * 3)),
        F0 = Float32Array.from(base.flat()),
        nb = normals(g.q, F0, new Float32Array(N * 3));
      let w = Q.map((p, i) => {
        const d = nf[i * 3] * nb[i * 3] + nf[i * 3 + 1] * nb[i * 3 + 1] + nf[i * 3 + 2] * nb[i * 3 + 2],
          m = Math.hypot(p[0] - base[i][0], p[1] - base[i][1], p[2] - base[i][2]);
        return Math.max(sm(0.6, 0.2, d), sm(0.013, 0.024, m));
      });
      for (let it = 0; it < 4; it++) w = w.map((v, i) => Math.max(v, 0.8 * Math.max(...adjA[i].map((j) => w[j]))));
      for (let it = 0; it < 8; it++)
        Q = Q.map((p, i) =>
          w[i] < 0.02
            ? p
            : p.map((v, k) => {
                let s = 0;
                const L = rim[i].length ? rim[i] : adjA[i];
                for (const j of L) s += Q[j][k];
                return lerp(v, s / L.length, 0.8 * w[i]);
              }),
        );
    }
    return Q;
  };
  for (const k in sets) sets[k] = ease(sets[k]);
  for (const [k, P] of Object.entries(sets)) {
    use(P);
    const off = new Float32Array(N * 3),
      nl = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const F = frame(i),
        d = V3(fp, i).map((x, k) => x - F.P[k]),
        z = V3(fn, i);
      [F.t, F.b, F.nn].forEach((ax, k) => {
        off[i * 3 + k] = dot(d, ax);
        nl[i * 3 + k] = dot(z, ax);
      });
      big = Math.max(big, Math.hypot(...d));
    }
    enc[k] = {
      off: b64(Int16Array.from(off, (v) => Math.round((clamp(v, -0.12, 0.12) / 0.12) * 32767))),
      nl: b64(Int8Array.from(nl, (v) => Math.round(clamp(v, -1, 1) * 127))),
    };
  }
  // how long each thread of the coarse cloth can get: the longest it is in any pose
  const Ls = Object.values(sets)
    .concat([g.p])
    .map((P) => coarse(calm(P)));
  // how the coarse cloth follows the bones
  const names = ['hips', 'spine', 'chest', 'clavL', 'clavR', 'armL', 'armR', 'legL', 'legR', 'shinL', 'shinR'],
    W = [],
    arm = new Float32Array(n),
    cuffD = new Float32Array(n).fill(0.5);
  if (kind === 'tee') {
    for (let i = 0; i < n; i++) {
      const x = Math.abs(cp[i * 3]),
        y = cp[i * 3 + 1],
        z = cp[i * 3 + 2],
        along = (x - 0.18) * 0.6288 + (y - 1.425) * -0.7774 + (z + 0.008) * -0.0138,
        sleeve = Math.abs(c.f[i][0]) > o.half + 1e-6,
        K = clamp((c.f[i][1] - o.under) / (o.tip - o.under));
      arm[i] = sleeve ? sm(-0.04, 0.085, along) : sm(-0.01, 0.13, along) * sm(-0.05, 0.35, K) * sm(0.16, 0.26, x);
      if (c.tag[i] >= 2) arm[i] = 1;
    }
    const ad = Array.from({ length: n }, () => new Set());
    for (let i = 0; i < q.length; i += 4)
      for (let k = 0; k < 4; k++) {
        ad[q[i + k]].add(q[i + ((k + 1) % 4)]);
        ad[q[i + ((k + 1) % 4)]].add(q[i + k]);
      }
    for (let it = 0; it < 3; it++) {
      const a = arm.slice();
      for (let i = 0; i < n; i++)
        if (c.tag[i] < 2) {
          let s = 0;
          for (const j of ad[i]) s += a[j];
          arm[i] = 0.5 * a[i] + (0.5 * s) / ad[i].size;
        }
    }
    for (let i = 0; i < n; i++)
      if (Math.abs(c.f[i][0]) > o.half - 0.06) {
        const T = [o.half + o.slv * Math.cos(o.ang), o.tip - o.slv * Math.sin(o.ang)];
        cuffD[i] = clamp((T[0] - Math.abs(c.f[i][0])) * Math.cos(o.ang) - (T[1] - c.f[i][1]) * Math.sin(o.ang), 0, 0.5);
      }
  }
  for (let i = 0; i < n; i++) {
    const x = kind === 'pants' && c.leg[i] ? c.leg[i] * 0.1 : cp[i * 3],
      y = cp[i * 3 + 1],
      w = {},
      sd = x > 0 ? 'L' : 'R';
    if (kind === 'tee') {
      const a = arm[i],
        core = 1 - a,
        h1 = sm(1.0, 1.12, y),
        h2 = sm(1.16, 1.3, y),
        cl = 0.55 * sm(0.06, 0.16, Math.abs(x)) * sm(1.28, 1.38, y);
      w.hips = core * (1 - h1);
      w.spine = core * h1 * (1 - h2);
      w.chest = core * h1 * h2 * (1 - cl);
      w['clav' + sd] = core * h1 * h2 * cl;
      w['arm' + sd] = a;
    } else {
      const l = 1 - sm(0.8, 0.98, y),
        k = 1 - sm(0.35, 0.67, y),
        leg = c.leg[i] ? (c.leg[i] > 0 ? 1 : 0) : clamp(0.5 + x / 0.1);
      w.hips = 1 - l;
      w.legL = l * (1 - k) * leg;
      w.legR = l * (1 - k) * (1 - leg);
      w.shinL = l * k * leg;
      w.shinR = l * k * (1 - leg);
    }
    W.push(w);
  }
  const F16 = Int16Array.from(g.f.flat(), (v) => Math.round((v / 2) * 32767)),
    sd = Int8Array.from(g.side),
    tg = Int8Array.from(g.tag);
  console.log(
    who,
    kind,
    n,
    'coarse',
    M.n,
    'smooth',
    N,
    'fine | biggest fold',
    (big * 100).toFixed(1),
    'cm | hem',
    Math.min(...g.p.map((p) => p[1])).toFixed(3),
    'widest',
    Math.max(...g.p.filter((p, i) => Math.abs(g.f[i][0]) <= (o.half || 9)).map((p) => Math.abs(p[0]))).toFixed(3),
    '|',
    ((Date.now() - t0) / 1000).toFixed(1) + 's',
  );
  if (process.argv.includes('--obj'))
    fs.writeFileSync(
      `previews/tailor/${who}_${kind}.obj`,
      g.p.map((p) => `v ${p.map((v) => v.toFixed(5)).join(' ')}`).join('\n') +
        '\n' +
        Array.from(
          { length: g.q.length / 4 },
          (_, i) =>
            'f ' +
            g.q
              .slice(i * 4, i * 4 + 4)
              .map((v) => v + 1)
              .join(' '),
        ).join('\n') +
        '\n',
    );
  if (process.argv.includes('--obj'))
    for (const [k, P] of Object.entries(sets))
      fs.writeFileSync(
        `previews/tailor/${who}_${kind}_${k}.obj`,
        P.map((p) => `v ${p.map((v) => v.toFixed(5)).join(' ')}`).join('\n') +
          '\n' +
          Array.from(
            { length: g.q.length / 4 },
            (_, i) =>
              'f ' +
              g.q
                .slice(i * 4, i * 4 + 4)
                .map((v) => v + 1)
                .join(' '),
          ).join('\n') +
          '\n',
      );
  const r3 = (a) => Array.from(a, (v) => +v.toFixed(4));
  return {
    n,
    p: r3(cp),
    poses: Ls.slice(0, 2).map(r3),
    q: [...q],
    b: c.tag,
    flat: r3(c.f.flat()),
    side: c.side,
    leg: kind === 'pants' ? Array.from({ length: n }, (_, i) => c.leg[i] || 0) : undefined,
    names,
    wt: W.map((w) => names.map((k) => +(w[k] || 0).toFixed(3))),
    a: kind === 'tee' ? Array.from(arm, (v) => +v.toFixed(2)) : undefined,
    s: kind === 'tee' ? Array.from(cuffD, (v) => +v.toFixed(3)) : undefined,
    cut: o,
    fine: {
      n: N,
      own: b64(own),
      at: b64(at),
      sets: enc,
      flat: b64(F16),
      side: b64(sd),
      tag: b64(tg),
      q: b64(Uint16Array.from(g.q)),
    },
  };
}
const who = process.argv[2];
fs.mkdirSync('previews/tailor', { recursive: true });
if (who === '--join') {
  const old = JSON.parse(fs.readFileSync('game/data/garments.json')),
    out = {};
  for (const w of Object.keys(WEAR)) {
    const d = Object.fromEntries(
        ['tee', 'pants'].map((k) => [k, JSON.parse(fs.readFileSync(`previews/tailor/${w}_${k}.json`))]),
      ),
      bones = JSON.parse(fs.readFileSync(`game/data/crew_${w}.json`))[0].bones.map((b) => b.n);
    for (const k of ['tee', 'pants']) {
      const g = d[k],
        j = [],
        ww = [];
      for (const r of g.wt) {
        const t = r
            .map((v, i) => [v, i])
            .sort((a, b) => b[0] - a[0])
            .slice(0, 4),
          s = t.reduce((a, b) => a + b[0], 0) || 1;
        for (const [v, i] of t) {
          j.push(bones.indexOf(g.names[i]));
          ww.push(+(v / s).toFixed(3));
        }
      }
      g.j = j;
      g.w = ww;
      delete g.wt;
      delete g.names;
    }
    if (old[w]?.bag) d.bag = old[w].bag;
    out[w] = d;
  }
  fs.writeFileSync('game/data/garments.json', JSON.stringify(out));
  console.log('garments.json', (fs.statSync('game/data/garments.json').size / 1e6).toFixed(1), 'MB');
} else if (WEAR[who])
  for (const k of ['tee', 'pants'])
    if (!['tee', 'pants'].includes(process.argv[3]) || process.argv[3] === k)
      fs.writeFileSync(`previews/tailor/${who}_${k}.json`, JSON.stringify(make(who, k)));
