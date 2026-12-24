// Clay. Every shape is a function (x, y, z) => distance in metres, negative inside. Nothing here knows about people.
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v)),
  bell = (v, w) => Math.exp((-v * v) / (w * w));
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = (a) => Math.sqrt(dot(a, a)),
  norm = (a) => {
    const l = len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** smooth union and friends; k is the blend width in metres */
export const smin = (a, b, k) => {
    if (k <= 0) return Math.min(a, b);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  },
  smax = (a, b, k) => -smin(-a, -b, k);
export const union =
    (k, ...f) =>
    (x, y, z) => {
      let d = f[0](x, y, z);
      for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k);
      return d;
    },
  cut =
    (k, f, ...g) =>
    (x, y, z) => {
      let d = f(x, y, z);
      for (const q of g) d = smax(d, -q(x, y, z), k);
      return d;
    },
  both =
    (k, ...f) =>
    (x, y, z) => {
      let d = f[0](x, y, z);
      for (let i = 1; i < f.length; i++) d = smax(d, f[i](x, y, z), k);
      return d;
    },
  mirror = (f) => (x, y, z) => f(Math.abs(x), y, z),
  flip = (f) => (x, y, z) => f(-x, y, z),
  grow = (f, r) => (x, y, z) => f(x, y, z) - r,
  bump = (f, h) => (x, y, z) => f(x, y, z) - h(x, y, z),
  move = (f, a, b, c) => (x, y, z) => f(x - a, y - b, z - c);

export const ball = (c, r) => (x, y, z) => Math.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) - r;
/** axes: optional [ux, uy, uz] unit vectors */
export function egg(c, r, ax) {
  const [cx, cy, cz] = c,
    [a, b, e] = r;
  return (x, y, z) => {
    x -= cx;
    y -= cy;
    z -= cz;
    if (ax) {
      const u = x * ax[0][0] + y * ax[0][1] + z * ax[0][2],
        v = x * ax[1][0] + y * ax[1][1] + z * ax[1][2],
        w = x * ax[2][0] + y * ax[2][1] + z * ax[2][2];
      x = u;
      y = v;
      z = w;
    }
    const k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / e) ** 2),
      k1 = Math.sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (e * e)) ** 2);
    return k1 < 1e-9 ? -Math.min(a, b, e) : (k0 * (k0 - 1)) / k1;
  };
}
/** a capsule whose ends have different radii */
export function bone(a, b, ra, rb = ra) {
  const d = sub(b, a),
    l2 = dot(d, d);
  return (x, y, z) => {
    x -= a[0];
    y -= a[1];
    z -= a[2];
    const t = clamp((x * d[0] + y * d[1] + z * d[2]) / l2);
    return Math.sqrt((x - d[0] * t) ** 2 + (y - d[1] * t) ** 2 + (z - d[2] * t) ** 2) - lerp(ra, rb, t);
  };
}
export const plane = (p, n) => {
  n = norm(n);
  const o = dot(p, n);
  return (x, y, z) => x * n[0] + y * n[1] + z * n[2] - o;
};
export function box(c, h, r = 0, ax) {
  return (x, y, z) => {
    x -= c[0];
    y -= c[1];
    z -= c[2];
    if (ax) {
      const u = x * ax[0][0] + y * ax[0][1] + z * ax[0][2],
        v = x * ax[1][0] + y * ax[1][1] + z * ax[1][2],
        w = x * ax[2][0] + y * ax[2][1] + z * ax[2][2];
      x = u;
      y = v;
      z = w;
    }
    const a = Math.abs(x) - h[0] + r,
      b = Math.abs(y) - h[1] + r,
      e = Math.abs(z) - h[2] + r;
    return (
      Math.min(Math.max(a, b, e), 0) + Math.sqrt(Math.max(a, 0) ** 2 + Math.max(b, 0) ** 2 + Math.max(e, 0) ** 2) - r
    );
  };
}
/** axes from a forward and an up hint: [right, up, forward] */
export const frame = (fwd, up = [0, 1, 0]) => {
  const w = norm(fwd),
    u = norm(cross(up, w));
  return [u, cross(w, u), w];
};

/** a smooth curve through [t, a, b, c...] rows, without overshoot. Returns f(t, column) */
export function curve(rows) {
  const n = rows.length,
    m = rows[0].length - 1,
    t0 = rows[0][0],
    t1 = rows[n - 1][0],
    R = 256,
    T = [];
  for (let c = 1; c <= m; c++) {
    const S = [],
      M = [],
      out = new Float64Array(R + 2);
    for (let i = 0; i < n - 1; i++) S.push((rows[i + 1][c] - rows[i][c]) / (rows[i + 1][0] - rows[i][0]));
    for (let i = 0; i < n; i++)
      M.push(
        i === 0 ? S[0] : i === n - 1 ? S[n - 2] : S[i - 1] * S[i] <= 0 ? 0 : (2 * S[i - 1] * S[i]) / (S[i - 1] + S[i]),
      );
    for (let q = 0, i = 0; q <= R; q++) {
      const t = lerp(t0, t1, q / R);
      while (i < n - 2 && t > rows[i + 1][0]) i++;
      const h = rows[i + 1][0] - rows[i][0],
        s = (t - rows[i][0]) / h,
        s2 = s * s,
        s3 = s2 * s;
      out[q] =
        rows[i][c] * (2 * s3 - 3 * s2 + 1) +
        M[i] * h * (s3 - 2 * s2 + s) +
        rows[i + 1][c] * (3 * s2 - 2 * s3) +
        M[i + 1] * h * (s3 - s2);
    }
    out[R + 1] = out[R];
    T.push(out);
  }
  return (t, c = 0) => {
    const q = clamp((t - t0) / (t1 - t0)) * R,
      i = q | 0;
    return T[c][i] + (T[c][i + 1] - T[c][i]) * (q - i);
  };
}
/**
 * The main tool: a form drawn around a line from a to b, like a limb or a sleeve.
 * rows: [t, front, back, out, in, squareness = 2, shiftFront = 0, shiftOut = 0], radii in metres, t 0..1 along the line.
 * `front` is the direction of the front radius; out = the +side. fold(t, angle, x, y, z) adds height. ends: rounding, or null for open ended.
 */
export function loft({ a, b, front = [0, 0, 1], rows, fold, ends = [0.01, 0.01] }) {
  const w0 = sub(b, a),
    L = len(w0),
    w = norm(w0),
    u = norm(add(front, w, -dot(front, w))),
    v0 = cross(u, w),
    v = v0,
    C = curve(rows.map((r) => [r[0], r[1], r[2], r[3], r[4], r[5] ?? 2, r[6] ?? 0, r[7] ?? 0]));
  const f = (x, y, z) => {
    const X = x - a[0],
      Y = y - a[1],
      Z = z - a[2],
      t = (X * w[0] + Y * w[1] + Z * w[2]) / L,
      p = X * u[0] + Y * u[1] + Z * u[2] - C(t, 5),
      q = X * v[0] + Y * v[1] + Z * v[2] - C(t, 6),
      n = C(t, 4),
      rp = p > 0 ? C(t, 0) : C(t, 1),
      rq = q > 0 ? C(t, 2) : C(t, 3),
      A = Math.abs(p) / rp,
      B = Math.abs(q) / rq,
      k = n === 2 ? Math.sqrt(A * A + B * B) : Math.pow(Math.pow(A, n) + Math.pow(B, n), 1 / n),
      l = Math.sqrt(p * p + q * q);
    let d = k < 1e-4 ? -Math.min(rp, rq) : (l * (k - 1)) / k;
    if (fold) d -= fold(t, Math.atan2(q, p), x, y, z);
    if (ends) {
      if (ends[0] !== null) d = smax(d, -t * L, ends[0]);
      if (ends[1] !== null) d = smax(d, (t - 1) * L, ends[1]);
    }
    return d;
  };
  f.at = (x, y, z) => {
    const X = x - a[0],
      Y = y - a[1],
      Z = z - a[2];
    return {
      t: (X * w[0] + Y * w[1] + Z * w[2]) / L,
      p: X * u[0] + Y * u[1] + Z * u[2],
      q: X * v[0] + Y * v[1] + Z * v[2],
    };
  };
  return f;
}
/** points along a smooth curve through the given points (each may carry extra numbers, all are interpolated) */
export function spline(P, n = 12) {
  const out = [],
    k = P.length - 1,
    at = (i, c) => P[clamp(i, 0, k)][c];
  for (let j = 0; j <= n; j++) {
    const s = (j / n) * k,
      i = Math.min(k - 1, s | 0),
      t = s - i,
      q = [];
    for (let c = 0; c < P[0].length; c++) {
      const a = i ? at(i - 1, c) : 2 * at(0, c) - at(1, c),
        b = at(i, c),
        e = at(i + 1, c),
        f = i + 2 > k ? 2 * at(k, c) - at(k - 1, c) : at(i + 2, c);
      q.push(0.5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - f) * t * t + (3 * b - a - 3 * e + f) * t * t * t));
    }
    out.push(q);
  }
  return out;
}
/** a round cord along points [x, y, z, r] */
export function cord(P, k = 0, n = 0) {
  const S = n ? spline(P, n) : P,
    seg = [];
  for (let i = 0; i < S.length - 1; i++) seg.push(bone(S[i], S[i + 1], S[i][3], S[i + 1][3]));
  return bounded(
    k ? union(k, ...seg) : union(0, ...seg),
    S.map((p) => [p[0], p[1], p[2], p[3]]),
  );
}
/**
 * A lock of hair, a strap, a ribbon: a flat blade along points [x, y, z, width, thickness]. `out` gives the flat side's direction:
 * a point it faces away from (the middle of the head), or a fixed vector. ridge: 0 round .. 1 a crisp middle ridge.
 */
export function blade(P, { from, out = [0, 0, 1], n = 10, ridge = 0.5 } = {}) {
  const S = spline(P, n),
    m = S.length,
    F = S.map((p, i) => {
      const w = norm(sub(S[Math.min(m - 1, i + 1)], S[Math.max(0, i - 1)])),
        o = from ? sub(p, from) : out,
        u = norm(add(o, w, -dot(o, w)));
      return { w, u, v: cross(u, w) };
    });
  const f = (x, y, z) => {
    let best = 1e9;
    for (let i = 0; i < m - 1; i++) {
      const a = S[i],
        b = S[i + 1],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        X = x - a[0],
        Y = y - a[1],
        Z = z - a[2],
        t = clamp((X * dx + Y * dy + Z * dz) / (dx * dx + dy * dy + dz * dz)),
        ex = X - dx * t,
        ey = Y - dy * t,
        ez = Z - dz * t,
        wd = lerp(a[3], b[3], t),
        th = lerp(a[4], b[4], t);
      const e2 = ex * ex + ey * ey + ez * ez;
      if (e2 > (best + wd + th) ** 2 && best < 1e8) continue;
      const A = F[i],
        B = F[i + 1],
        ux = lerp(A.u[0], B.u[0], t),
        uy = lerp(A.u[1], B.u[1], t),
        uz = lerp(A.u[2], B.u[2], t),
        vx = lerp(A.v[0], B.v[0], t),
        vy = lerp(A.v[1], B.v[1], t),
        vz = lerp(A.v[2], B.v[2], t),
        p = Math.abs(ex * ux + ey * uy + ez * uz),
        q = Math.abs(ex * vx + ey * vy + ez * vz),
        w = Math.abs(ex * A.w[0] + ey * A.w[1] + ez * A.w[2]),
        l = Math.sqrt(p * p + q * q + w * w),
        k1 = Math.sqrt((p / th) ** 2 + (q / wd) ** 2 + (w / th) ** 2),
        k2 = p / th + q / wd + w / th,
        k = lerp(k1, k2, ridge),
        d = k < 1e-4 ? -th : (l * (k - 1)) / k;
      if (d < best) best = d;
    }
    return best;
  };
  return bounded(
    f,
    S.map((p) => [p[0], p[1], p[2], Math.max(p[3], p[4])]),
  );
}
/** skip the maths far from a small part. pts: [x, y, z, r] */
export function bounded(f, pts) {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const p of pts)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], p[i] - p[3]);
      hi[i] = Math.max(hi[i], p[i] + p[3]);
    }
  return (x, y, z) => {
    const a = Math.max(lo[0] - x, x - hi[0], 0),
      b = Math.max(lo[1] - y, y - hi[1], 0),
      c = Math.max(lo[2] - z, z - hi[2], 0),
      d = a * a + b * b + c * c;
    return d > 0.0016 ? Math.sqrt(d) : f(x, y, z);
  };
}
/**
 * One designed fold: a ridge along points [x, y, z, width, height], steep on one side and long on the other, like a brush would
 * put it. Returns the height to add at a point. `lean`: direction of the steep side.
 */
export function pleat(P, lean = [0, -1, 0], n = 10) {
  const S = spline(P, n),
    m = S.length,
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const p of S)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], p[i] - p[3] * 1.5);
      hi[i] = Math.max(hi[i], p[i] + p[3] * 1.5);
    }
  const g = (x, y, z) => {
    if (x < lo[0] || y < lo[1] || z < lo[2] || x > hi[0] || y > hi[1] || z > hi[2]) return 0;
    let best = 1e9,
      h = 0;
    for (let i = 0; i < m - 1; i++) {
      const a = S[i],
        b = S[i + 1],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        X = x - a[0],
        Y = y - a[1],
        Z = z - a[2],
        t = clamp((X * dx + Y * dy + Z * dz) / (dx * dx + dy * dy + dz * dz)),
        ex = X - dx * t,
        ey = Y - dy * t,
        ez = Z - dz * t,
        l = Math.sqrt(ex * ex + ey * ey + ez * ez),
        wd = lerp(a[3], b[3], t),
        s = (ex * lean[0] + ey * lean[1] + ez * lean[2]) / (l + 1e-6),
        q = l / (wd * (s > 0 ? 1 - 0.68 * s : 1 - 0.35 * s));
      if (q < best) {
        best = q;
        h = lerp(a[4], b[4], t);
      }
    }
    if (best >= 1) return 0;
    const k = 1 - best;
    return h * k * k * (3 - 2 * k) * (0.55 + 0.45 * k);
  };
  g.line = { S, lean };
  return g;
}
export const sum =
  (...f) =>
  (...a) => {
    let s = 0;
    for (const g of f) s += g(...a);
    return s;
  };
/** a garment from its solid outside: hollow for `deep` metres above each opening, `t` thick. openings: planes, positive outside */
export function shell(solid, t, openings) {
  return (x, y, z) => {
    const s = solid(x, y, z);
    let d = s,
      e = 1e9;
    for (const o of openings) {
      const h = o.f(x, y, z);
      d = smax(d, h, o.round ?? 0.004);
      e = Math.min(e, smax(s + (o.t ?? t), -h - o.deep, 0.01));
    }
    return smax(d, -e, 0.003);
  };
}
