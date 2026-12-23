// Bodies for the townspeople, sewn in code when a town loads: a head, hands and shoes borrowed from the kids (data/locals.json, made by
// assets-src/locals.py), and clothes, hair and hats made of rings. One mesh and one material each. Who wears what: locals.js
import { THREE, decodeGeo, G } from './render.js';
import { clamp, lerp, smooth, TAU } from './util.js';
import { Face } from './face.js';
const HEAD = [0, 1.645, -0.004];
/** bones, in the order the clips store them */
export const B = {
  hips: 0,
  spine: 1,
  chest: 2,
  neck: 3,
  head: 4,
  clavL: 5,
  armL: 6,
  foreL: 7,
  handL: 8,
  clavR: 9,
  armR: 10,
  foreR: 11,
  handR: 12,
  thighL: 13,
  shinL: 14,
  footL: 15,
  toeL: 16,
  thighR: 17,
  shinR: 18,
  footR: 19,
  toeR: 20,
};
const PAT = { plain: 0, stripes: 1, check: 2, dots: 3, knit: 4, hair: 5, denim: 6, pin: 7 };
const lin = (h) => new THREE.Color(h).toArray();
const bump = (x, m, w) => Math.exp(-(((x - m) / w) ** 2));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Sew {
  constructor() {
    Object.assign(this, { p: [], n: [], c: [], d: [], f: [], j: [], w: [], i: [] });
  }
  get count() {
    return this.p.length / 3;
  }
  /** weights: [[bone, how much], ...], four at most */
  vert(p, n, c, w, pat = 0, c2 = c, face = [-9, -9]) {
    this.p.push(...p);
    this.n.push(...n);
    this.c.push(...c);
    this.d.push(...c2, pat);
    this.f.push(...face);
    let s = 0;
    for (const q of w) s += q[1];
    for (let k = 0; k < 4; k++) {
      this.j.push(w[k]?.[0] ?? 0);
      this.w.push(w[k] ? w[k][1] / s : 0);
    }
  }
  /** rings of points joined into a sleeve. at(j, i) gives a point, w(p, j) its weights */
  loft(rows, seg, at, w, o = {}) {
    const b = this.count,
      open = !!o.open,
      n = open ? seg + 1 : seg,
      c = lin(o.col || '#ffffff'),
      c2 = lin(o.col2 || o.col || '#ffffff'),
      P = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) P.push(at(j, i));
    const q = (j, i) => P[clamp(j, 0, rows - 1) * n + (open ? clamp(i, 0, n - 1) : (i + n) % n)];
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        let N = unit(cross(sub(q(j, i + 1), q(j, i - 1)), sub(q(j + 1, i), q(j - 1, i))));
        if (o.flip) N = N.map((v) => -v);
        const s = o.shade ? o.shade(j / (rows - 1), i / n) : 1;
        this.vert(
          q(j, i),
          N,
          c.map((v) => v * s),
          typeof w === 'function' ? w(q(j, i), j, i) : w,
          PAT[o.pat || 'plain'],
          c2.map((v) => v * s),
        );
      }
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < seg; i++) {
        const a = b + j * n + i,
          e = b + j * n + (open ? i + 1 : (i + 1) % n),
          t = [a, e, a + n, e, e + n, a + n];
        this.i.push(...(o.flip ? t.reverse() : t));
      }
  }
  /** a tube through points, with a radius at each */
  tube(pts, r, seg, w, o = {}) {
    const up = o.up || [0, 0, 1];
    this.loft(
      pts.length,
      seg,
      (j, i) => {
        const d = unit(sub(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(j - 1, 0)])),
          x = unit(cross(up, d)),
          y = cross(d, x),
          a = (i / seg) * TAU,
          R = Array.isArray(r[j]) ? r[j] : [r[j], r[j]];
        return add(add(pts[j], x, Math.cos(a) * R[0]), y, Math.sin(a) * R[1]);
      },
      w,
      o,
    );
  }
  egg(c, r, w, o = {}) {
    const seg = o.seg || 10,
      m = o.rows || 6;
    this.loft(
      m + 1,
      seg,
      (j, i) => {
        const e = -Math.PI / 2 + (Math.PI * clamp(j, 0.02, m - 0.02)) / m,
          a = (-i / seg) * TAU;
        return [
          c[0] + r[0] * Math.cos(e) * Math.cos(a),
          c[1] + r[1] * Math.sin(e),
          c[2] + r[2] * Math.cos(e) * Math.sin(a),
        ];
      },
      w,
      o,
    );
  }
  /** something turned on a lathe round the head, tilted back a little. pr: [[radius, height], ...] from the bottom up */
  hat(pr, o = {}) {
    const t = o.tilt ?? -0.12,
      C = o.at || [0, 1.7, -0.008],
      seg = 20;
    this.loft(
      pr.length,
      seg,
      (j, i) => {
        const a = (-i / seg) * TAU,
          x = pr[j][0] * Math.cos(a),
          z = pr[j][0] * Math.sin(a) * 1.12,
          y = pr[j][1] + (pr[j][2] || 0) * Math.sin(a);
        return [C[0] + x, C[1] + y * Math.cos(t) - z * Math.sin(t), C[2] + y * Math.sin(t) + z * Math.cos(t)];
      },
      () => [[B.head, 1]],
      o,
    );
  }
  box(c, h, w, o = {}) {
    const col = lin(o.col),
      F = [
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [2, 1],
        [2, -1],
      ];
    for (const [ax, s] of F) {
      const b = this.count,
        u = (ax + 1) % 3,
        v = (ax + 2) % 3,
        n = [0, 0, 0];
      n[ax] = s;
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const p = [0, 0, 0];
        p[ax] = s * h[ax];
        p[u] = x * h[u] * s;
        p[v] = y * h[v];
        const q = o.turn ? o.turn(p) : p;
        this.vert(add(c, q), o.turn ? o.turn(n) : n, col, w);
      }
      this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  /** part of the kids' geometry. each(p, n, c) gives [point, normal, colour, weights, face uv] or null to leave it out */
  part(g, each, flip) {
    const P = g.attributes.position,
      N = g.attributes.normal,
      C = g.attributes.color,
      ix = g.index.array,
      map = new Map(),
      get = (v) => {
        if (map.has(v)) return map.get(v);
        const p = [P.getX(v), P.getY(v), P.getZ(v)],
          n = [N.getX(v), N.getY(v), N.getZ(v)],
          q = each(p, n, [C.getX(v), C.getY(v), C.getZ(v)]);
        let r = -1;
        if (q) {
          r = this.count;
          this.vert(q.p, q.n || n, q.c, q.w, q.pat ? PAT[q.pat] : 0, q.c2 || q.c, q.f);
        }
        map.set(v, r);
        return r;
      };
    for (let i = 0; i < ix.length; i += 3) {
      const t = [get(ix[i]), get(ix[i + 1]), get(ix[i + 2])];
      if (t.every((v) => v >= 0)) this.i.push(...(flip ? [t[0], t[2], t[1]] : t));
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry(),
      f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3));
    g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('color', f(this.c, 3));
    g.setAttribute('aD', f(this.d, 4));
    g.setAttribute('aF', f(this.f, 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(this.j), 4));
    g.setAttribute('skinWeight', f(this.w, 4));
    g.setIndex(this.i);
    return g;
  }
}

/** one person's clothes. k: the parts from data/locals.json, L: what they look like (see LOCALS in locals.js) */
export function dress(k, L) {
  const S = new Sew(),
    skin = lin(L.skin || '#c68a62'),
    wide = L.wide || 1,
    belly = L.belly || 0,
    fem = !!L.fem,
    top = { col: '#e8e4da', pat: 'plain', sleeve: 'long', ...L.top },
    legs = { col: '#3d4a63', kind: 'trousers', ...L.legs };
  // ---- how far the clothes are from the middle, at a height ----
  const T = [
      [0.8, 0.15, 0.12],
      [0.88, 0.166, 0.13],
      [0.95, fem ? 0.172 : 0.162, 0.128],
      [1.04, fem ? 0.15 : 0.155, 0.118],
      [1.12, fem ? 0.138 : 0.153, 0.112],
      [1.22, 0.154, 0.122],
      [1.31, 0.172, 0.124],
      [1.38, 0.178, 0.11],
      [1.425, 0.15, 0.088],
      [1.452, 0.1, 0.074],
      [1.478, 0.07, 0.066],
    ],
    body = (y) => {
      let i = 0;
      while (i < T.length - 2 && T[i + 1][0] < y) i++;
      const t = clamp((y - T[i][0]) / (T[i + 1][0] - T[i][0])),
        g = belly * bump(y, 1.07, 0.13),
        ch = fem ? 0.028 * bump(y, 1.28, 0.06) : 0;
      return [
        lerp(T[i][1], T[i + 1][1], t) * lerp(wide, 1, smooth(1.3, 1.44, y)) + g * 0.03,
        lerp(T[i][2], T[i + 1][2], t) * lerp(1, wide, 0.5) + g * 0.05 + ch * 0.5,
        -0.006 + g * 0.05 + ch * 0.5,
      ];
    },
    round = (y, a, off = 0, e = 0.82) => {
      const [A, D, z] = body(y),
        c = Math.cos(a),
        s = Math.sin(a);
      return [Math.sign(c) * Math.abs(c) ** e * (A + off), y, z + Math.sign(s) * Math.abs(s) ** e * (D + off)];
    },
    trunk = (p) => {
      const y = p[1],
        h = 1 - smooth(0.98, 1.1, y),
        c = smooth(1.14, 1.27, y),
        s = Math.max(0, 1 - h - c),
        side = smooth(0.08, 0.17, Math.abs(p[0])) * smooth(1.33, 1.42, y) * 0.5;
      return [
        [B.hips, h],
        [B.spine, s],
        [B.chest, c * (1 - side)],
        [p[0] > 0 ? B.clavL : B.clavR, c * side],
      ];
    },
    lap = (p) => {
      /* skirts, aprons and coats follow the thighs, then the shins */
      const y = p[1],
        t = smooth(0.99, 0.74, y),
        q = smooth(0.54, 0.42, y),
        l = smooth(-0.09, 0.09, p[0]);
      return [
        [B.hips, 1 - t],
        [l > 0.5 ? B.thighL : B.thighR, t * (1 - q) * Math.max(l, 1 - l)],
        [l > 0.5 ? B.thighR : B.thighL, t * (1 - q) * Math.min(l, 1 - l)],
        [p[0] > 0 ? B.shinL : B.shinR, t * q],
      ];
    };
  // ---- body ----
  const hem = legs.kind === 'skirt' || top.tuck ? 1.0 : (top.hem ?? 0.85),
    ys = [];
  for (let y = hem; y < 1.475; y += 0.042) ys.push(y);
  ys.push(1.478);
  S.loft(ys.length, 22, (j, i) => round(ys[j], (-i / 22) * TAU, top.puff || 0.006), trunk, {
    ...top,
    shade: (v) => (v < 0.04 ? 0.8 : 1),
  });
  /* collar */
  if (top.collar !== 0)
    S.loft(
      4,
      18,
      (j, i) => {
        const a = (-i / 18) * TAU,
          r = [0.072, 0.07, 0.076, 0.084][j],
          y = [1.462, 1.492, 1.5, 1.478][j] - 0.02 * Math.max(0, Math.sin(a));
        return [Math.cos(a) * r, y, Math.sin(a) * r * 0.98 - 0.006];
      },
      () => [
        [B.chest, 0.6],
        [B.neck, 0.4],
      ],
      { col: top.collar || top.col, pat: top.pat === 'knit' ? 'knit' : 'plain', col2: top.col2 },
    );
  /* the front of an open cardigan, or a row of buttons */
  if (top.open)
    S.loft(
      ys.length - 1,
      4,
      (j, i) => round(ys[j], Math.PI / 2 + (i / 4 - 0.5) * (0.42 + 0.3 * smooth(1.25, 1.45, ys[j])), 0.012),
      trunk,
      { col: top.open, open: 1, flip: 1 },
    );
  if (top.buttons)
    for (let i = 0; i < 6; i++) {
      const y = 1.4 - i * 0.075,
        q = round(y, Math.PI / 2, 0.011);
      S.egg(q, [0.009, 0.009, 0.005], trunk(q), { col: top.buttons, seg: 6, rows: 3 });
    }
  // ---- arms ----
  for (const s of [1, -1]) {
    const U = s > 0 ? ['clavL', 'armL', 'foreL', 'handL'] : ['clavR', 'armR', 'foreR', 'handR'],
      [cl, ar, fo, ha] = U.map((n) => B[n]),
      A = [s * 0.18, 1.425, -0.008],
      E = [s * 0.362, 1.2, -0.012],
      H = [s * 0.52, 1.005, 0.022],
      on = (t) =>
        t < 0
          ? [A[0] + s * t * 0.3, A[1] + t * 0.05, A[2]] /* the top of a sleeve goes into the shoulder, not up past it */
          : t < 1
            ? add(A, sub(E, A), t)
            : add(E, sub(H, E), t - 1),
      ew = (t) => {
        const c = 1 - smooth(-0.28, 0.16, t),
          e = smooth(0.84, 1.16, t),
          h = smooth(1.9, 2.05, t);
        return [
          [B.chest, c * 0.45],
          [cl, c * 0.55],
          [ar, (1 - c) * (1 - e)],
          [h > 0.5 ? ha : fo, (1 - c) * e],
        ];
      },
      end = { long: 1.93, rolled: 1.3, short: 0.52, none: 0.02 }[top.sleeve],
      R = (t) =>
        lerp(lerp(0.066, 0.056, clamp(t)), 0.044, clamp(t - 1)) * (L.arms || (fem ? 0.9 : 1)) * lerp(1, wide, 0.4),
      line = (a, b, st) => {
        const o = [];
        for (let i = 0; i <= st; i++) o.push(lerp(a, b, i / st));
        return o;
      },
      sl = line(-0.26, end, Math.max(4, Math.round((end + 0.26) * 6)));
    S.tube(
      [...sl.map(on), on(end - 0.01)],
      [...sl.map((t) => R(t) * (t < 0 ? 0.92 : 1) + 0.004 * Math.sin(t * 21)), R(end) * 0.78],
      11,
      (p, j) => ew(sl[Math.min(j, sl.length - 1)]),
      { ...top, col: top.arms || top.col, pat: top.pat, flip: 0, shade: (v) => (v > 0.97 ? 0.62 : 1) },
    );
    if (end < 1.9) {
      const b = line(end - 0.12, 1.99, 9);
      S.tube(
        b.map(on),
        b.map((t) => lerp(0.043, 0.029, clamp((t - 0.4) / 1.5)) * lerp(1, wide, 0.5)),
        9,
        (p, j) => ew(b[j]),
        {
          col: L.skin,
        },
      );
    }
    // a hand: relaxed, or closed round whatever it holds
    const curl = (L.grip?.[s > 0 ? 'L' : 'R'] ?? 0.45) * 1.9,
      dir = unit(sub(on(2), on(1.6))),
      K = add([0.52, 1.005, 0.03], [dir[0] * s, dir[1], dir[2]], 0.082),
      D0 = [dir[0] * s, dir[1], dir[2]];
    S.part(
      k.handL,
      (p, n, c) => {
        const u = (p[0] - 0.52) * D0[0] + (p[1] - 1.005) * D0[1] + (p[2] - 0.022) * D0[2],
          a = -curl * smooth(0.06, 0.16, u) * (p[2] > 0.075 && u < 0.12 ? 0.3 : 1),
          ca = Math.cos(a),
          sa = Math.sin(a),
          x = p[0] - K[0],
          y = p[1] - K[1],
          q = [K[0] + x * ca - y * sa, K[1] + x * sa + y * ca, p[2]],
          m = [n[0] * ca - n[1] * sa, n[0] * sa + n[1] * ca, n[2]],
          l = clamp((c[0] + c[1] + c[2]) / 1.25, 0.6, 1.2);
        return {
          p: [q[0] * s, q[1], q[2]],
          n: [m[0] * s, m[1], m[2]],
          c: skin.map((v) => v * l),
          w: [
            [fo, 1 - smooth(-0.03, 0.015, u)],
            [ha, smooth(-0.03, 0.015, u)],
          ],
        };
      },
      s < 0,
    );
    // ---- legs ----
    const [th, sh, ft, to] = (s > 0 ? ['thighL', 'shinL', 'footL', 'toeL'] : ['thighR', 'shinR', 'footR', 'toeR']).map(
        (n) => B[n],
      ),
      lw = (p) => {
        const y = p[1],
          h = smooth(0.84, 0.97, y) * 0.6,
          q = smooth(0.57, 0.44, y);
        return [
          [B.hips, h],
          [th, (1 - h) * (1 - q)],
          [sh, (1 - h) * q],
        ];
      },
      cx = (y) => (y > 0.505 ? lerp(0.098, 0.088, (y - 0.505) / 0.425) : lerp(0.104, 0.098, (y - 0.095) / 0.41));
    if (legs.kind !== 'skirt') {
      const e = legs.kind === 'shorts' ? 0.5 : (legs.hem ?? 0.085),
        rows = [];
      for (let y = 0.93; y > e + 0.02; y -= 0.055) rows.push(y);
      rows.push(e, e + 0.012);
      const fl = legs.flare ?? 1;
      S.tube(
        rows.map((y) => [s * cx(y), y, y < 0.5 ? -0.008 : 0.002]),
        rows.map(
          (y, i) =>
            (i === rows.length - 1 ? 0.7 : 1) *
            (y > 0.505 ? lerp(0.066, 0.088, (y - 0.505) / 0.4) : lerp(0.062 * fl, 0.066, (y - 0.09) / 0.41)) *
            lerp(1, wide, 0.6),
        ),
        12,
        lw,
        { ...legs, up: [0, 0, 1] },
      );
    }
    if (legs.kind === 'shorts' || legs.kind === 'skirt') {
      const rows = [0.62, 0.55, 0.5, 0.45, 0.36, 0.26, 0.16, 0.08];
      S.tube(
        rows.map((y) => [s * cx(y), y, -0.01 * bump(y, 0.33, 0.12) - 0.006]),
        [0.06, 0.055, 0.052, 0.05, 0.054, 0.046, 0.036, 0.036],
        10,
        lw,
        { col: legs.socks || L.skin },
      );
    }
    const sc = lin(L.shoes || '#3a3230'),
      sole = lin(L.sole || '#e8e2d6');
    S.part(
      k.shoeL,
      (p, n, c) => {
        const l = clamp((c[0] + c[1] + c[2]) / 2.2, 0.55, 1.05),
          t = p[1] < 0.022 ? sole : sc;
        return {
          p: [p[0] * s, p[1] > 0.1 && L.low ? 0.1 + (p[1] - 0.1) * 0.3 : p[1], p[2]],
          n: [n[0] * s, n[1], n[2]],
          c: t.map((v) => v * l),
          w: [
            [ft, 1 - smooth(0.07, 0.12, p[2])],
            [to, smooth(0.07, 0.12, p[2])],
          ],
        };
      },
      s < 0,
    );
  }
  // ---- skirt, apron, scarf ----
  if (legs.kind === 'skirt') {
    const e = legs.hem ?? 0.36,
      m = 13;
    S.loft(
      m,
      26,
      (j, i) => {
        const y = lerp(1.03, e, j / (m - 1)),
          a = (i / 26) * TAU,
          t = clamp((1.0 - y) / (1.0 - e)),
          q = round(Math.max(y, 0.9), a, 0.012),
          f = 1 + t * (legs.flare ?? 0.22) + t * 0.05 * Math.sin(a * 9);
        return [q[0] * f, y, q[2] * f];
      },
      (p) => (p[1] > 0.98 ? [[B.hips, 1]] : lap(p)),
      legs,
    );
  }
  if (L.apron) {
    const low = L.apron.hem ?? 0.52,
      m = 14,
      fl = legs.kind === 'skirt' ? (legs.flare ?? 0.22) : 0.06;
    S.loft(
      m,
      12,
      (j, i) => {
        const y = lerp(1.33, low, j / (m - 1)),
          wd = y > 1.08 ? 0.62 : 1.18,
          a = Math.PI / 2 + (i / 12 - 0.5) * 2 * wd,
          t = clamp((1.0 - y) / 0.64),
          q = round(Math.max(y, 0.9), a, 0.024),
          f = 1 + t * fl;
        return [q[0] * f, y, q[2] * f + (y < 0.9 ? 0.012 : 0)];
      },
      (p) => (p[1] > 1.0 ? trunk(p) : lap(p)),
      { ...L.apron, open: 1 },
    );
    for (const s of [1, -1])
      S.tube(
        [1.33, 1.38, 1.43, 1.47].map((y, i) => [s * [0.085, 0.09, 0.085, 0.06][i], y, [0.128, 0.108, 0.07, 0.0][i]]),
        [0.008, 0.008, 0.008, 0.008],
        5,
        trunk,
        { col: L.apron.col },
      );
  }
  if (L.scarf)
    S.loft(
      7,
      18,
      (j, i) => {
        const e = (j / 6) * TAU,
          a = (-i / 18) * TAU;
        return [
          Math.cos(a) * (0.078 + 0.024 * Math.cos(e)),
          1.485 + 0.03 * Math.sin(e) - 0.018 * Math.sin(a),
          Math.sin(a) * (0.08 + 0.024 * Math.cos(e)),
        ];
      },
      () => [
        [B.chest, 0.4],
        [B.neck, 0.6],
      ],
      L.scarf,
    );
  // ---- head ----
  const hd = k['head_' + (L.head || 'you')],
    f = { wide: 1, long: 1, deep: 1, ...L.face },
    shape = (p) => {
      const t = smooth(1.5, 1.56, p[1]);
      return [p[0] * lerp(1, f.wide, t), p[1] + (p[1] - 1.6) * (f.long - 1) * t, p[2] * lerp(1, f.deep, t)];
    },
    hw = (p) => {
      const h = smooth(1.49, 1.545, p[1]),
        n = smooth(1.43, 1.48, p[1]) * (1 - h);
      return [
        [B.head, h],
        [B.neck, n],
        [B.chest, 1 - h - n],
      ];
    };
  let mean = 0,
    cnt = 0;
  const C = hd.attributes.color;
  for (let i = 0; i < C.count; i += 7) (mean += C.getX(i) + C.getY(i) + C.getZ(i)), cnt++;
  mean /= cnt;
  S.part(hd, (p, n, c) => {
    /* the shoulders of the head piece stay inside the shirt */
    if (Math.abs(p[0]) > 0.082 && p[1] < 1.51) return null;
    const l = clamp((c[0] + c[1] + c[2]) / mean, 0.55, 1.12);
    return {
      p: shape(p),
      c: skin.map((v) => v * l),
      w: hw(p),
      f: n[2] > 0.02 && p[2] > 0 ? [(p[0] + 0.085) / 0.17, (p[1] - 1.53) / 0.17] : [-9, -9],
    };
  });
  // ---- hair: the head's own shape, a little bigger, down to a hairline ----
  const hr = { kind: 'short', col: '#2a1d18', ...L.hair },
    hc = lin(hr.col),
    hc2 = lin(hr.col2 || hr.col).map((v) => v * (hr.col2 ? 1 : 0.55)),
    dir = (p) => unit(sub(p, HEAD)),
    line = (d) => {
      const a = Math.abs(Math.atan2(d[0], d[2])); /* 0 in front, pi behind */
      return (
        lerp(lerp(hr.front ?? 0.62, hr.side ?? 0.05, smooth(0.5, 1.25, a)), hr.back ?? -0.42, smooth(1.45, 2.1, a)) +
        0.05 * Math.sin(a * 13) * smooth(1.2, 0.3, a)
      );
    },
    shell = (m, thick, col, col2, lump) =>
      S.part(hd, (p, n) => {
        if (p[1] < 1.5) return null;
        const d = dir(p),
          v = m(d, p);
        if (v < -0.09) return null;
        const t = smooth(-0.09, 0.12, v),
          a = Math.atan2(d[0], d[2]),
          q = shape(p),
          o = thick * t * (1 + lump * Math.sin(a * 9 + d[1] * 4) * Math.cos(d[1] * 7)) - 0.002 * (1 - t);
        return {
          p: add(q, d, o),
          c: col.map((v) => v * lerp(0.7, 1, t)),
          c2: col2,
          w: [[B.head, 1]],
          pat: 'hair',
        };
      });
  if (hr.kind !== 'none') shell((d) => d[1] - line(d), hr.thick ?? 0.02, hc, hc2, 0.18);
  if (hr.kind === 'bun')
    S.egg([0, 1.715, -0.118], [0.05, 0.046, 0.044], [[B.head, 1]], {
      col: hr.col,
      col2: hr.col2 || '#8d8780',
      pat: 'hair',
    });
  if (hr.kind === 'curls')
    for (let i = 0; i < 46; i++) {
      const y = 0.95 - (1.35 * (i + 0.5)) / 46,
        a = i * 2.39996,
        r = Math.sqrt(1 - y * y),
        d = [r * Math.cos(a), y, r * Math.sin(a)];
      if (d[2] > 0.15 && y < 0.55) continue;
      const q = [HEAD[0] + d[0] * 0.103, HEAD[1] + d[1] * 0.12, HEAD[2] + d[2] * 0.115 - 0.006],
        z = 0.03 + 0.008 * Math.sin(i * 5);
      S.egg(q, [z, z, z], [[B.head, 1]], { col: hr.col, col2: hr.col2, pat: 'hair', seg: 7, rows: 4 });
    }
  if (hr.kind === 'long') {
    const pt = [1.7, 1.63, 1.55, 1.47, 1.4, 1.33, 1.27];
    S.loft(
      pt.length,
      14,
      (j, i) => {
        const a = Math.PI + (i / 14) * Math.PI,
          r = [0.086, 0.094, 0.098, 0.1, 0.1, 0.092, 0.074][j];
        return [Math.cos(a) * r, pt[j] + 0.012 * Math.sin(i * 2.3), Math.sin(a) * r * 1.05 + 0.008];
      },
      (p) => [
        [B.head, smooth(1.36, 1.52, p[1])],
        [B.chest, 1 - smooth(1.36, 1.52, p[1])],
      ],
      { col: hr.col, col2: hr.col2, pat: 'hair', open: 1 },
    );
  }
  if (hr.kind === 'braid') {
    const pt = [];
    for (let i = 0; i < 13; i++) pt.push([0.02 * Math.sin(i), 1.6 - i * 0.033, -0.12 - 0.012 * Math.sin(i * 0.5)]);
    S.tube(
      pt,
      pt.map((_, i) => (i > 11 ? 0.012 : 0.023 + 0.007 * Math.abs(Math.sin(i * 1.57)))),
      8,
      (p) => [
        [B.head, smooth(1.3, 1.52, p[1])],
        [B.chest, 1 - smooth(1.3, 1.52, p[1])],
      ],
      { col: hr.col, col2: hr.col2, pat: 'hair' },
    );
  }
  if (L.beard) {
    const c = lin(L.beard);
    shell(
      (d, p) =>
        p[2] < -0.012 || p[1] > 1.605
          ? -1
          : Math.min(1.578 - p[1] + 0.028 * smooth(0.02, 0.06, Math.abs(p[0])), p[1] - 1.505) * 9,
      0.017,
      c,
      c.map((v) => v * 0.6),
      0.3,
    );
  }
  // ---- hats and glasses ----
  const h = L.hat;
  if (h) {
    const o = { col: h.col, col2: h.col2, pat: h.pat };
    if (h.kind === 'beanie')
      S.hat(
        [
          [0.105, -0.02],
          [0.108, 0.012],
          [0.106, 0.03],
          [0.105, 0.032],
          [0.101, 0.06],
          [0.082, 0.092],
          [0.046, 0.112],
          [0.004, 0.118],
        ].map((q) => [q[0] * (f.wide * 0.98), q[1]]),
        { ...o, pat: 'knit', tilt: -0.2 },
      );
    if (h.kind === 'beanie' && h.bob) S.egg([0, 1.815, -0.04], [0.026, 0.026, 0.026], [[B.head, 1]], { col: h.bob });
    if (h.kind === 'cap' || h.kind === 'captain') {
      const k_ = h.kind === 'captain';
      S.hat(
        k_
          ? [
              [0.1, -0.012],
              [0.1, 0.03],
              [0.127, 0.05],
              [0.124, 0.066],
              [0.06, 0.078],
              [0.004, 0.08],
            ]
          : [
              [0.101, -0.012],
              [0.102, 0.03],
              [0.096, 0.058],
              [0.07, 0.082],
              [0.03, 0.094],
              [0.004, 0.095],
            ],
        { ...o, tilt: -0.1 },
      );
      if (k_)
        S.hat(
          [
            [0.1015, -0.006],
            [0.1015, 0.024],
          ],
          { col: h.band || '#1d1b22', tilt: -0.1 },
        );
      S.loft(
        3,
        10,
        (j, i) => {
          const a = Math.PI * (0.14 + 0.72 * (i / 10)),
            r = 0.098 + j * (h.peak ?? 0.032);
          return [Math.cos(a) * (0.098 + j * 0.006), 1.682 - j * 0.011, Math.sin(a) * r * 1.12 - 0.004];
        },
        () => [[B.head, 1]],
        { col: h.band || h.col2 || h.col, open: 1 },
      );
    }
    if (h.kind === 'flat')
      S.hat(
        [
          [0.1, -0.006],
          [0.12, 0.022, 0.006],
          [0.118, 0.045, -0.004],
          [0.07, 0.068, -0.016],
          [0.004, 0.072, 0],
        ],
        { ...o, tilt: 0.05, at: [0, 1.703, 0.008] },
      );
    if (h.kind === 'straw')
      S.hat(
        [
          [0.19, -0.012],
          [0.186, -0.002],
          [0.106, 0.008],
          [0.103, 0.03],
          [0.098, 0.068],
          [0.07, 0.088],
          [0.004, 0.092],
        ],
        { ...o, tilt: -0.14 },
      ),
        S.hat(
          [
            [0.1055, 0.01],
            [0.104, 0.034],
          ],
          { col: h.band || '#c5473c', tilt: -0.14 },
        );
    if (h.kind === 'kerchief') {
      const c = lin(h.col);
      S.part(hd, (p) => {
        const d = dir(p);
        if (p[1] < 1.52 || (d[2] > 0.1 && d[1] < 0.5) || d[1] < -0.35) return null;
        return { p: add(shape(p), d, 0.027), c, c2: lin(h.col2 || h.col), w: [[B.head, 1]], pat: h.pat || 'dots' };
      });
      for (const s of [1, -1])
        S.egg([s * 0.025, 1.555, -0.128], [0.03, 0.018, 0.012], [[B.head, 1]], { col: h.col, seg: 7, rows: 4 });
    }
  }
  if (L.glasses)
    for (const s of [1, -1]) {
      const ring = [];
      for (let i = 0; i <= 14; i++)
        ring.push([
          s * 0.034 * f.wide + 0.025 * Math.cos((i / 14) * TAU),
          1.628 + 0.022 * Math.sin((i / 14) * TAU),
          0.107 * f.deep,
        ]);
      S.tube(
        ring,
        ring.map(() => 0.0026),
        5,
        () => [[B.head, 1]],
        { col: L.glasses },
      );
      S.tube(
        [
          [s * 0.06 * f.wide, 1.63, 0.103],
          [s * 0.086 * f.wide, 1.63, 0.05],
          [s * 0.088 * f.wide, 1.63, -0.01],
        ],
        [0.0024, 0.0024, 0.0024],
        5,
        () => [[B.head, 1]],
        { col: L.glasses, up: [0, 1, 0.01] },
      );
    }
  // ---- what they carry: points are in the space of a hand that hangs down (see `rest` in the clips) ----
  for (const q of L.holds || []) {
    const s = q.hand === 'L' ? 1 : -1,
      w = [[s > 0 ? B.handL : B.handR, 1]],
      at = (p) => [s * (0.548 + p[0]), 0.925 + p[1], 0.03 + p[2]];
    if (q.rod) S.tube(q.rod.map(at), q.r, 7, () => w, { col: q.col, up: [1, 0.1, 0] });
    if (q.box) S.box(at(q.at), q.box, w, { col: q.col });
  }
  return S.geometry();
}

const HEADER = 'varying vec3 vR; varying vec4 vD; varying vec2 vF;';
/** cloth, skin, hair and a drawn face, all in one material */
export function skinMat(face, lit = 0) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uFace = { value: face.tex };
    s.uniforms.uNz = G.noise;
    s.uniforms.uLit = { value: lit }; /* a lamp of their own, for somebody indoors */
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 aD; attribute vec2 aF; ${HEADER}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vR=position; vD=aD; vF=aF;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEADER} uniform sampler2D uFace,uNz; uniform float uLit;`)
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.55)*uLit*(.75+.25*normal.y);',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      { float id=floor(vD.a+.5), m=0.; vec3 q=vR; float px=length(fwidth(q))*1.;
        float az=atan(q.x,q.z);
        if(id==1.) m=smoothstep(.42,.58,abs(fract(q.y*17.)-.5)*2.);
        else if(id==2.) m=.5*step(.5,fract((q.x+q.z*.6)*15.))+.5*step(.5,fract(q.y*15.));
        else if(id==3.){ vec2 c=vec2((q.x+q.z*.7)*16.,q.y*16.); c.x+=.5*mod(floor(c.y),2.); m=smoothstep(.30,.22,length(fract(c)-.5)); }
        else if(id==4.) m=.35*(.5+.5*sin((q.x+q.z)*330.))*smoothstep(.006,.001,px);
        else if(id==5.){ float a=atan(q.x,q.z+.02); m=texture2D(uNz,vec2(a*1.1,q.y*.9)).r; m=smoothstep(.35,.75,m)*.8; }
        else if(id==6.) m=.5*texture2D(uNz,q.xy*9.).r;
        else if(id==7.) m=smoothstep(.86,.95,abs(fract((q.x+q.z*.4)*26.)-.5)*2.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vD.rgb,m);
        if(id!=5.&&vF.x<-1.) diffuseColor.rgb*=.93+.14*texture2D(uNz,q.xy*1.3+q.z).r;
        if(vF.x>0.&&vF.x<1.&&vF.y>0.&&vF.y<1.){ vec4 f=texture2D(uFace,vF); diffuseColor.rgb=mix(diffuseColor.rgb,f.rgb,f.a); }
        if(!gl_FrontFacing) diffuseColor.rgb*=.55; }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      if(vF.x<-1.&&vD.a<4.5&&vD.a>-.5){ /* soft folds in the cloth */ vec2 e=vec2(.012,0.); vec2 k=vec2(vR.x+vR.z*.8,vR.y)*.55; float h=texture2D(uNz,k).g, hx=texture2D(uNz,k+e.xy).g-h, hy=texture2D(uNz,k+e.yx).g-h; normal=normalize(normal+vec3(hx,hy,0.)*.9); }`,
      );
  };
  m.customProgramCacheKey = () => 'sewn-local';
  return m;
}
/** the parts of data/locals.json, unpacked once */
export const unpack = (d) => Object.fromEntries(Object.entries(d).map(([n, p]) => [n, decodeGeo(p)]));
export const makeFace = (w) =>
  new Face({ iris: '#4a2d16', lash: '#1b1412', brow: '#2a1d18', lip: '#8a4436', bw: 13, ...w });
