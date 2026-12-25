// From clay to triangles: dual contouring (keeps hems and pleats crisp), quadric reduction, clean normals, open-air shading.
import { smax } from './sdf.js';

const E = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];
export const gradient = (f, x, y, z, e = 4e-4) => {
  const a = f(x + e, y - e, z - e),
    b = f(x - e, y - e, z + e),
    c = f(x - e, y + e, z - e),
    d = f(x + e, y + e, z + e);
  const X = a - b - c + d,
    Y = -a - b + c + d,
    Z = -a + b - c + d,
    l = Math.sqrt(X * X + Y * Y + Z * Z) || 1;
  return [X / l, Y / l, Z / l];
};
/** box: [[x0,y0,z0],[x1,y1,z1]], h: size of a cell. Returns { P: Float64Array, F: Uint32Array } */
export function contour(f, [lo, hi], h) {
  const B = 6,
    N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h / B) * B + 1),
    [nx, ny, nz] = N,
    V = new Float32Array(nx * ny * nz).fill(NaN),
    id = (i, j, k) => (k * ny + j) * nx + i,
    X = (i) => lo[0] + i * h,
    Y = (j) => lo[1] + j * h,
    Z = (k) => lo[2] + k * h,
    blocks = [];
  const R = B * h * 0.87 * 1.7;
  const known = new Uint8Array(((nx - 1) / B) * ((ny - 1) / B) * ((nz - 1) / B)),
    todo = [];
  const want = (i, j, k) => {
    if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return;
    const q = (((k / B) * (ny - 1)) / B + j / B) * ((nx - 1) / B) + i / B;
    if (!known[q]) (known[q] = 1), todo.push([i, j, k]);
  };
  for (let k = 0; k < nz - 1; k += B)
    for (let j = 0; j < ny - 1; j += B)
      for (let i = 0; i < nx - 1; i += B) if (Math.abs(f(X(i + B / 2), Y(j + B / 2), Z(k + B / 2))) <= R) want(i, j, k);
  // some clay overstates its distance, so a block can be missed: wherever the surface leaves a block, the next one is wanted too
  while (todo.length) {
    const [i, j, k] = todo.pop(),
      side = [0, 0, 0, 0, 0, 0],
      count = (B + 1) ** 2;
    blocks.push(i, j, k);
    for (let c = 0; c <= B; c++)
      for (let b = 0; b <= B; b++)
        for (let a = 0; a <= B; a++) {
          const q = id(i + a, j + b, k + c);
          if (V[q] !== V[q]) V[q] = f(X(i + a), Y(j + b), Z(k + c)) || 1e-9;
          if (V[q] >= 0) continue;
          if (a === 0) side[0]++;
          if (a === B) side[1]++;
          if (b === 0) side[2]++;
          if (b === B) side[3]++;
          if (c === 0) side[4]++;
          if (c === B) side[5]++;
        }
    side.forEach((n, w) => {
      if (!n || n === count) return;
      const d = w & 1 ? B : -B;
      want(i + (w < 2 ? d : 0), j + (w === 2 || w === 3 ? d : 0), k + (w > 3 ? d : 0));
    });
  }
  const cell = new Map(),
    P = [],
    H = new Map();
  const hit = (a, b, pa, pb) => {
    const key = a * 3 + (b - a === 1 ? 0 : b - a === nx ? 1 : 2);
    let r = H.get(key);
    if (r) return r;
    let t0 = 0,
      t1 = 1,
      v0 = V[a],
      v1 = V[b],
      p;
    for (let n = 0; n < 4; n++) {
      let t = n === 2 ? (t0 + t1) / 2 : t0 + ((t1 - t0) * v0) / (v0 - v1);
      p = [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t];
      const v = f(p[0], p[1], p[2]);
      if (Math.abs(v) < 1e-6) break;
      if (v < 0 === v0 < 0) (t0 = t), (v0 = v);
      else (t1 = t), (v1 = v);
    }
    r = { p, n: gradient(f, p[0], p[1], p[2], h * 0.12) };
    H.set(key, r);
    return r;
  };
  for (let q = 0; q < blocks.length; q += 3)
    for (let k = blocks[q + 2]; k < blocks[q + 2] + B; k++)
      for (let j = blocks[q + 1]; j < blocks[q + 1] + B; j++)
        for (let i = blocks[q]; i < blocks[q] + B; i++) {
          const c = id(i, j, k),
            o = [c, c + 1, c + nx, c + nx + 1, c + nx * ny, c + nx * ny + 1, c + nx * ny + nx, c + nx * ny + nx + 1];
          let s = 0;
          for (let n = 0; n < 8; n++) if (V[o[n]] < 0) s |= 1 << n;
          if (!s || s === 255) continue;
          const hs = [];
          let mx = 0,
            my = 0,
            mz = 0;
          for (const [a, b] of E) {
            if (((s >> a) & 1) === ((s >> b) & 1)) continue;
            const at = (n) => [X(i + (n & 1)), Y(j + ((n >> 1) & 1)), Z(k + (n >> 2))],
              r = hit(o[a], o[b], at(a), at(b));
            hs.push(r);
            mx += r.p[0];
            my += r.p[1];
            mz += r.p[2];
          }
          const n = hs.length;
          mx /= n;
          my /= n;
          mz /= n;
          // least squares: the point where the tangent planes meet, held near the middle of the crossings
          let a = 0.09 * n,
            b = 0,
            d = 0,
            e = a,
            g = 0,
            l = a,
            u = 0,
            v = 0,
            w = 0;
          for (const r of hs) {
            const [x, y, z] = r.n,
              t = x * (r.p[0] - mx) + y * (r.p[1] - my) + z * (r.p[2] - mz);
            a += x * x;
            b += x * y;
            d += x * z;
            e += y * y;
            g += y * z;
            l += z * z;
            u += x * t;
            v += y * t;
            w += z * t;
          }
          const c0 = e * l - g * g,
            c1 = d * g - b * l,
            c2 = b * g - d * e,
            D = a * c0 + b * c1 + d * c2,
            m = h * 0.6,
            cl = (q) => (q < -m ? -m : q > m ? m : q);
          const dx = (c0 * u + c1 * v + c2 * w) / D,
            dy = (c1 * u + (a * l - d * d) * v + (b * d - a * g) * w) / D,
            dz = (c2 * u + (b * d - a * g) * v + (a * e - b * b) * w) / D;
          cell.set(c, P.length / 3);
          P.push(mx + cl(dx), my + cl(dy), mz + cl(dz));
        }
  const F = [],
    quad = (a, b, c, d, fl) => {
      a = cell.get(a);
      b = cell.get(b);
      c = cell.get(c);
      d = cell.get(d);
      if (a === undefined || b === undefined || c === undefined || d === undefined) return;
      const g = (i, j) =>
        (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2;
      const t = g(a, c) < g(b, d) ? [a, b, c, a, c, d] : [a, b, d, b, c, d];
      if (fl) for (let i = 0; i < 6; i += 3) F.push(t[i], t[i + 2], t[i + 1]);
      else F.push(...t);
    };
  for (const c of cell.keys()) {
    const v = V[c] < 0,
      s = nx * ny;
    if (v !== V[c + 1] < 0) quad(c, c - nx, c - nx - s, c - s, !v);
    if (v !== V[c + nx] < 0) quad(c, c - s, c - s - 1, c - 1, !v);
    if (v !== V[c + s] < 0) quad(c, c - 1, c - 1 - nx, c - nx, !v);
  }
  return { P: Float64Array.from(P), F: Uint32Array.from(F) };
}

/** Garland and Heckbert reduction. weight(x,y,z): how precious the detail is there. drop(x,y,z) true: that triangle may vanish */
export function reduce({ P, F }, want, { weight, err = Infinity, spike = 0.25 } = {}) {
  const nv = P.length / 3,
    nf = F.length / 3,
    Q = new Float64Array(nv * 10),
    adj = Array.from({ length: nv }, () => []),
    dead = new Uint8Array(nf),
    gone = new Uint8Array(nv),
    ver = new Uint32Array(nv);
  P = P.slice();
  F = F.slice();
  const nrm = (a, b, c) => {
    const ux = P[b * 3] - P[a * 3],
      uy = P[b * 3 + 1] - P[a * 3 + 1],
      uz = P[b * 3 + 2] - P[a * 3 + 2],
      vx = P[c * 3] - P[a * 3],
      vy = P[c * 3 + 1] - P[a * 3 + 1],
      vz = P[c * 3 + 2] - P[a * 3 + 2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx,
      l = Math.sqrt(x * x + y * y + z * z);
    return [x / (l || 1), y / (l || 1), z / (l || 1), l / 2];
  };
  for (let i = 0; i < nf; i++) {
    const a = F[i * 3],
      b = F[i * 3 + 1],
      c = F[i * 3 + 2],
      [x, y, z, ar] = nrm(a, b, c),
      d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]);
    let w = ar;
    if (weight) w *= weight(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]);
    const q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d];
    for (const v of [a, b, c]) {
      adj[v].push(i);
      for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k] * w;
    }
  }
  const heap = []; // [cost, a, b, va, vb, x, y, z]
  const up = (i) => {
      const e = heap[i];
      while (i) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= e[0]) break;
        heap[i] = heap[p];
        i = p;
      }
      heap[i] = e;
    },
    pop = () => {
      const r = heap[0],
        e = heap.pop(),
        n = heap.length;
      if (n) {
        let i = 0;
        for (;;) {
          let c = i * 2 + 1;
          if (c >= n) break;
          if (c + 1 < n && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[c][0] >= e[0]) break;
          heap[i] = heap[c];
          i = c;
        }
        heap[i] = e;
      }
      return r;
    };
  const q = new Float64Array(10);
  const cost = (x, y, z) =>
    q[0] * x * x +
    2 * q[1] * x * y +
    2 * q[2] * x * z +
    2 * q[3] * x +
    q[4] * y * y +
    2 * q[5] * y * z +
    2 * q[6] * y +
    q[7] * z * z +
    2 * q[8] * z +
    q[9];
  const push = (a, b) => {
    for (let k = 0; k < 10; k++) q[k] = Q[a * 10 + k] + Q[b * 10 + k];
    const ax = P[a * 3],
      ay = P[a * 3 + 1],
      az = P[a * 3 + 2],
      bx = P[b * 3],
      by = P[b * 3 + 1],
      bz = P[b * 3 + 2],
      mx = (ax + bx) / 2,
      my = (ay + by) / 2,
      mz = (az + bz) / 2,
      l2 = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
    const D =
      q[0] * (q[4] * q[7] - q[5] * q[5]) - q[1] * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * q[5] - q[4] * q[2]);
    let best = [mx, my, mz],
      c = cost(mx, my, mz);
    const s = q[0] + q[4] + q[7];
    if (Math.abs(D) > 1e-4 * s * s * s) {
      const x =
          (-q[3] * (q[4] * q[7] - q[5] * q[5]) +
            q[6] * (q[1] * q[7] - q[2] * q[5]) -
            q[8] * (q[1] * q[5] - q[2] * q[4])) /
          D,
        y =
          (q[3] * (q[1] * q[7] - q[5] * q[2]) -
            q[6] * (q[0] * q[7] - q[2] * q[2]) +
            q[8] * (q[0] * q[5] - q[2] * q[1])) /
          D,
        z =
          (-q[3] * (q[1] * q[5] - q[4] * q[2]) +
            q[6] * (q[0] * q[5] - q[1] * q[2]) -
            q[8] * (q[0] * q[4] - q[1] * q[1])) /
          D;
      if ((x - mx) ** 2 + (y - my) ** 2 + (z - mz) ** 2 < l2 * 1.5) {
        const e = cost(x, y, z);
        if (e < c) (c = e), (best = [x, y, z]);
      }
    }
    // a little dislike of long edges keeps triangles even on flat places
    heap.push([Math.max(c, 0) + l2 * l2 * 2e-5, a, b, ver[a], ver[b], ...best]);
    up(heap.length - 1);
  };
  for (let i = 0; i < nf; i++)
    for (let k = 0; k < 3; k++) {
      const a = F[i * 3 + k],
        b = F[i * 3 + ((k + 1) % 3)];
      if (a < b) push(a, b);
    }
  let live = nf;
  while (live > want && heap.length) {
    const [c, a, b, va, vb, x, y, z] = pop();
    if (c > err) break;
    if (gone[a] || gone[b] || ver[a] !== va || ver[b] !== vb) continue;
    // both ends' rings may share exactly two neighbours, and no triangle may turn over
    const na = new Set(),
      sh = new Set();
    for (const t of adj[a]) if (!dead[t]) for (let k = 0; k < 3; k++) na.add(F[t * 3 + k]);
    for (const t of adj[b]) if (!dead[t]) for (let k = 0; k < 3; k++) if (na.has(F[t * 3 + k])) sh.add(F[t * 3 + k]);
    if (sh.size > 4) continue;
    let ok = true;
    for (const [v, o] of [
      [a, b],
      [b, a],
    ]) {
      for (const t of adj[v]) {
        if (dead[t]) continue;
        const i = F[t * 3],
          j = F[t * 3 + 1],
          k = F[t * 3 + 2];
        if (i === o || j === o || k === o) continue;
        const n0 = nrm(i, j, k),
          sx = P[v * 3],
          sy = P[v * 3 + 1],
          sz = P[v * 3 + 2];
        P[v * 3] = x;
        P[v * 3 + 1] = y;
        P[v * 3 + 2] = z;
        const n1 = nrm(i, j, k);
        let lm = 0;
        for (const [m, n] of [
          [i, j],
          [j, k],
          [k, i],
        ])
          lm = Math.max(
            lm,
            (P[m * 3] - P[n * 3]) ** 2 + (P[m * 3 + 1] - P[n * 3 + 1]) ** 2 + (P[m * 3 + 2] - P[n * 3 + 2]) ** 2,
          );
        P[v * 3] = sx;
        P[v * 3 + 1] = sy;
        P[v * 3 + 2] = sz;
        if (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] < spike || n1[3] < lm * 0.02) {
          ok = false;
          break;
        }
      }
      if (!ok) break;
    }
    if (!ok) continue;
    P[a * 3] = x;
    P[a * 3 + 1] = y;
    P[a * 3 + 2] = z;
    for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k];
    gone[b] = 1;
    ver[a]++;
    for (const t of adj[b]) {
      if (dead[t]) continue;
      const i = t * 3;
      if (F[i] === a || F[i + 1] === a || F[i + 2] === a) {
        dead[t] = 1;
        live--;
        continue;
      }
      for (let k = 0; k < 3; k++) if (F[i + k] === b) F[i + k] = a;
      adj[a].push(t);
    }
    adj[a] = adj[a].filter((t) => !dead[t]);
    adj[b] = null;
    const nb = new Set();
    for (const t of adj[a]) for (let k = 0; k < 3; k++) if (F[t * 3 + k] !== a) nb.add(F[t * 3 + k]);
    for (const v of nb) push(Math.min(a, v), Math.max(a, v));
  }
  return tidy(P, F, dead);
}
function tidy(P, F, dead) {
  const map = new Map(),
    p = [],
    f = [];
  for (let t = 0; t < F.length / 3; t++) {
    if (dead?.[t]) continue;
    for (let k = 0; k < 3; k++) {
      const v = F[t * 3 + k];
      let i = map.get(v);
      if (i === undefined) {
        map.set(v, (i = p.length / 3));
        p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
      }
      f.push(i);
    }
  }
  return { P: Float64Array.from(p), F: Uint32Array.from(f) };
}
/** drop triangles whose three corners all pass the test */
export const drop = ({ P, F }, test) => {
  const bad = [],
    d = new Uint8Array(F.length / 3);
  for (let i = 0; i < P.length / 3; i++) bad.push(test(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
  for (let t = 0; t < d.length; t++) d[t] = bad[F[t * 3]] && bad[F[t * 3 + 1]] && bad[F[t * 3 + 2]] ? 1 : 0;
  return tidy(P, F, d);
};
/** pull corners back onto the clay after reduction */
export function settle(m, f, n = 2, max = 0.003) {
  for (let i = 0; i < m.P.length; i += 3)
    for (let k = 0; k < n; k++) {
      const d = f(m.P[i], m.P[i + 1], m.P[i + 2]);
      if (Math.abs(d) < 2e-5 || Math.abs(d) > max) break;
      const g = gradient(f, m.P[i], m.P[i + 1], m.P[i + 2]);
      for (let c = 0; c < 3; c++) m.P[i + c] -= g[c] * d;
    }
  return m;
}
/**
 * Colour areas with knife-sharp borders. areas: [{ id, f }] applied in order: where f < 0 the triangle belongs to id. Triangles are
 * cut along f = 0, so a stripe is as crisp as a drawn line however few triangles there are.
 * cuts: more lines to slice along first. { f, on }: only where `on` is true, so stripes can stop dead at a seam
 */
export function zones(m, areas) {
  let P = Array.from(m.P),
    F = Array.from(m.F),
    A = m.A ? Array.from(m.A) : new Array(F.length / 3).fill(0);
  for (const area of areas) {
    const own = () => area.id;
    if (area.fine) [F, A] = refine(P, F, A, area.f, area.fine);
    // cuts: slice along each line first, then ask which side every piece is on. Exact for stripes thinner than a triangle
    for (const line of area.cuts || [area.f]) {
      const f = line.f || line,
        on = line.on;
      const D = [];
      for (let i = 0; i < P.length; i += 3) {
        const d = f(P[i], P[i + 1], P[i + 2]);
        D.push(Math.abs(d) < 2e-4 ? 0 : d);
      }
      const mid = new Map(),
        G = [],
        B = [];
      const between = (a, b) => {
        const k = a < b ? a * 1e7 + b : b * 1e7 + a;
        let i = mid.get(k);
        if (i !== undefined) return i;
        let t = D[a] / (D[a] - D[b]);
        let x, y, z;
        let t0 = 0,
          t1 = 1;
        for (let n = 0; n < 6; n++) {
          x = P[a * 3] + (P[b * 3] - P[a * 3]) * t;
          y = P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * t;
          z = P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * t;
          const d = f(x, y, z);
          if (Math.abs(d) < 1e-4) break;
          if (d < 0 === D[a] < 0) t0 = t;
          else t1 = t;
          t = (t0 + t1) / 2;
        }
        i = P.length / 3;
        P.push(x, y, z);
        D.push(0);
        mid.set(k, i);
        return i;
      };
      for (let t = 0; t < F.length / 3; t++) {
        const v = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]],
          s = v.map((i) => Math.sign(D[i]));
        if (on && !on(...[0, 1, 2].map((k) => (P[v[0] * 3 + k] + P[v[1] * 3 + k] + P[v[2] * 3 + k]) / 3))) {
          G.push(...v);
          B.push(A[t]);
          continue;
        }
        if (area.cuts && !on) {
          // only edges that really pass near the stripe are sliced, so the rest of the garment keeps its big triangles
          const near = (a, b) => {
              if (D[a] * D[b] >= 0) return false;
              const m = [0, 1, 2].map((k) => (P[a * 3 + k] + P[b * 3 + k]) / 2);
              return (
                Math.abs(area.f(...m)) <
                0.002 + 0.5 * Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2])
              );
            },
            e = [0, 1, 2].filter((k) => near(v[k], v[(k + 1) % 3]));
          if (e.length < 2) {
            if (!e.length) G.push(...v), B.push(A[t]);
            else {
              const [k] = e,
                m = between(v[k], v[(k + 1) % 3]);
              G.push(v[k], m, v[(k + 2) % 3], m, v[(k + 1) % 3], v[(k + 2) % 3]);
              B.push(A[t], A[t]);
            }
            continue;
          }
        }
        if (!(s.includes(1) && s.includes(-1))) {
          G.push(...v);
          B.push(
            area.cuts
              ? A[t]
              : s.includes(-1) ||
                  (!s.includes(1) &&
                    f(
                      (P[v[0] * 3] + P[v[1] * 3] + P[v[2] * 3]) / 3,
                      (P[v[0] * 3 + 1] + P[v[1] * 3 + 1] + P[v[2] * 3 + 1]) / 3,
                      (P[v[0] * 3 + 2] + P[v[1] * 3 + 2] + P[v[2] * 3 + 2]) / 3,
                    ) < 0)
                ? own(A[t])
                : A[t],
          );
          continue;
        }
        const poly = [[], []];
        for (let k = 0; k < 3; k++) {
          const a = v[k],
            b = v[(k + 1) % 3];
          if (s[k] <= 0) poly[0].push(a);
          if (s[k] >= 0) poly[1].push(a);
          if (s[k] * s[(k + 1) % 3] < 0) {
            const i = between(a, b);
            poly[0].push(i);
            poly[1].push(i);
          }
        }
        poly.forEach((q, w) => {
          for (let k = 1; k < q.length - 1; k++) {
            G.push(q[0], q[k], q[k + 1]);
            B.push(w || area.cuts ? A[t] : own(A[t]));
          }
        });
      }
      F = G;
      A = B;
    }
    if (area.cuts)
      for (let t = 0; t < A.length; t++) {
        const c = [0, 1, 2].map((k) => (P[F[t * 3] * 3 + k] + P[F[t * 3 + 1] * 3 + k] + P[F[t * 3 + 2] * 3 + k]) / 3);
        if (area.f(...c) < 0) A[t] = own(A[t]);
      }
  }
  return { P: Float64Array.from(P), F: Uint32Array.from(F), A };
}
/** corners closer together than d become one: many lines cut across each other leave splinters nobody sees */
function weld({ P, F, A }, d) {
  const to = Array.from({ length: P.length / 3 }, (_, i) => i),
    root = (i) => {
      while (to[i] !== i) i = to[i] = to[to[i]];
      return i;
    };
  for (let t = 0; t < F.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = root(F[t + k]),
        b = root(F[t + ((k + 1) % 3)]);
      if (a === b) continue;
      if (Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) < d)
        to[Math.max(a, b)] = Math.min(a, b);
    }
  const G = [],
    B = [];
  for (let t = 0; t < F.length; t += 3) {
    const v = [root(F[t]), root(F[t + 1]), root(F[t + 2])];
    if (v[0] === v[1] || v[1] === v[2] || v[2] === v[0]) continue;
    G.push(...v);
    B.push(A[t / 3]);
  }
  return { ...tidy(P, Uint32Array.from(G)), A: B };
}
/** halve every edge longer than `size` that lies near the border f = 0 */
function refine(P, F, A, f, size) {
  for (let pass = 0; pass < 5; pass++) {
    const D = [];
    for (let i = 0; i < P.length; i += 3) D.push(f(P[i], P[i + 1], P[i + 2]));
    const mid = new Map();
    let some = 0;
    for (let t = 0; t < F.length; t += 3)
      for (let k = 0; k < 3; k++) {
        const a = F[t + k],
          b = F[t + ((k + 1) % 3)],
          key = a < b ? a * 1e7 + b : b * 1e7 + a;
        if (mid.has(key)) continue;
        const l = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
        if (l <= size || Math.min(Math.abs(D[a]), Math.abs(D[b])) > l * 0.5) continue;
        mid.set(key, P.length / 3);
        P.push((P[a * 3] + P[b * 3]) / 2, (P[a * 3 + 1] + P[b * 3 + 1]) / 2, (P[a * 3 + 2] + P[b * 3 + 2]) / 2);
        some++;
      }
    if (!some) break;
    const G = [],
      B = [];
    for (let t = 0; t < F.length; t += 3) {
      const v = [F[t], F[t + 1], F[t + 2]],
        m = v.map((a, k) => {
          const b = v[(k + 1) % 3];
          return mid.get(a < b ? a * 1e7 + b : b * 1e7 + a);
        }),
        n = m.filter((q) => q !== undefined).length,
        add = (...q) => (G.push(...q), B.push(A[t / 3]));
      if (!n) add(...v);
      else if (n === 3) add(v[0], m[0], m[2]), add(m[0], v[1], m[1]), add(m[2], m[1], v[2]), add(m[0], m[1], m[2]);
      else {
        // turn it so that the first edge is halved and, with two, the second too
        const k = n === 1 ? m.findIndex((q) => q !== undefined) : (m.findIndex((q) => q === undefined) + 1) % 3,
          [a, b, c] = [v[k], v[(k + 1) % 3], v[(k + 2) % 3]],
          p = m[k],
          q = m[(k + 1) % 3];
        if (n === 1) add(a, p, c), add(p, b, c);
        else add(p, b, q), add(a, p, q), add(a, q, c);
      }
    }
    F = G;
    A = B;
  }
  return [F, A];
}
/**
 * Corners with their own normals. Smooth places share one; where the clay has an edge each side keeps its own. `nf`: a simpler
 * clay used only for shading (the trick clean drawn faces use), `mixN(x,y,z)` 0..1 how much of it.
 */
export function finish(m, f, { nf, mixN, crease = 0.87, ao, tint, aoR = 0.05, aoMin = 0 } = {}) {
  const { P, F } = m,
    A = m.A || new Array(F.length / 3).fill(0),
    out = { P: [], N: [], AO: [], T: [], A: [], F: [] },
    seen = new Map(),
    base = [],
    occ = ao || f;
  for (let i = 0; i < P.length; i += 3) base.push(gradient(f, P[i], P[i + 1], P[i + 2], 9e-4));
  for (let t = 0; t < F.length / 3; t++) {
    const v = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]],
      c = [0, 1, 2].map((k) => (P[v[0] * 3 + k] + P[v[1] * 3 + k] + P[v[2] * 3 + k]) / 3);
    const a = v[0] * 3,
      b = v[1] * 3,
      e = v[2] * 3,
      u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]],
      w = [P[e] - P[a], P[e + 1] - P[a + 1], P[e + 2] - P[a + 2]];
    let g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const gl = Math.sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2) || 1;
    g = g.map((q) => q / gl);
    for (const i of v) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
      let n = base[i];
      if (n[0] * g[0] + n[1] * g[1] + n[2] * g[2] < crease) {
        const s = [0, 1, 2].map((k) => p[k] + (c[k] - p[k]) * 0.3);
        const q = gradient(f, s[0], s[1], s[2], 5e-4);
        n = q[0] * g[0] + q[1] * g[1] + q[2] * g[2] < 0.5 ? g : q;
      }
      const real = n,
        flat = nf ? (mixN ? mixN(...p) : 1) : 0;
      if (flat > 0) {
        const k = flat;
        const q = gradient(nf, ...p, 1e-3);
        n = n.map((r, j) => r + (q[j] - r) * k);
        const l = Math.sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2) || 1;
        n = n.map((r) => r / l);
      }
      const key = i + ':' + A[t];
      let list = seen.get(key),
        at = -1;
      if (!list) seen.set(key, (list = []));
      for (const j of list) if (out.N[j * 3] * n[0] + out.N[j * 3 + 1] * n[1] + out.N[j * 3 + 2] * n[2] > 0.93) at = j;
      if (at < 0) {
        at = out.P.length / 3;
        list.push(at);
        out.P.push(...p);
        out.N.push(...n);
        out.A.push(A[t]);
        let o = 0,
          w = 0.5;
        for (let s = 1; s <= 5; s++) {
          const r = (aoR * s) / 5;
          o += w * Math.max(0, r - occ(p[0] + real[0] * r, p[1] + real[1] * r, p[2] + real[2] * r)) * (5 / s / aoR);
          w *= 0.75;
        }
        // where the drawing says flat, corners do not darken either
        out.AO.push(Math.max(aoMin, 1 - o * 0.75 * (1 - Math.min(1, flat * 1.04))));
        out.T.push(tint ? tint(p[0], p[1], p[2], n) : 0);
      }
      out.F.push(at);
    }
  }
  return out;
}
/**
 * The shadow at the foot of a fold, laid on like a brush stroke: a thin ribbon just off the cloth, wide where the fold is deep and
 * running out to a point. o.brush: [{ S: [[x, y, z, width, height]], lean, on? (x, y, z) => keep }]
 */
function brush(r, f, o) {
  const T = r.F.length,
    tri = [];
  for (let t = 0; t < T; t += 3) {
    const v = [0, 1, 2].map((k) => [0, 1, 2].map((c) => r.P[r.F[t + k] * 3 + c]));
    tri.push({
      v,
      c: [0, 1, 2].map((c) => (v[0][c] + v[1][c] + v[2][c]) / 3),
      r: Math.max(...v.map((p) => Math.hypot(...[0, 1, 2].map((c) => p[c] - (v[0][c] + v[1][c] + v[2][c]) / 3)))),
    });
  }
  /** how far along n from p the outermost cloth lies, or null */
  const cast = (p, n, reach = 0.012) => {
    let best = null;
    for (const {
      v: [a, b, c],
      c: m,
      r: R,
    } of tri) {
      const dx = m[0] - p[0],
        dy = m[1] - p[1],
        dz = m[2] - p[2];
      if (dx * dx + dy * dy + dz * dz > (R + reach) ** 2) continue;
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        h = [n[1] * g[2] - n[2] * g[1], n[2] * g[0] - n[0] * g[2], n[0] * g[1] - n[1] * g[0]],
        det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2];
      if (det > -1e-12) continue; // only cloth that faces us
      const q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]],
        u = (q[0] * h[0] + q[1] * h[1] + q[2] * h[2]) / det;
      if (u < -0.001 || u > 1.001) continue;
      const w = [q[1] * e[2] - q[2] * e[1], q[2] * e[0] - q[0] * e[2], q[0] * e[1] - q[1] * e[0]],
        y = (n[0] * w[0] + n[1] * w[1] + n[2] * w[2]) / det;
      if (y < -0.001 || u + y > 1.001) continue;
      const d = (g[0] * w[0] + g[1] * w[1] + g[2] * w[2]) / det;
      if (Math.abs(d) < reach && (best === null || d > best)) best = d;
    }
    return best;
  };
  const area = (p) => {
    let id = 0;
    for (const a of o.areas || []) if (a.f(...p) < 0) id = a.id;
    return id;
  };
  // round dots laid on the cloth, nine corners and a middle each. { id, r, at: [[x, y, z]] }
  const { id: dot, r: R, at: spots = [] } = o.discs || {};
  for (const c of spots) {
    const n = gradient(f, ...c, 3e-3),
      s = Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [1, 0, 0],
      l = Math.hypot(...s),
      a = s.map((v) => v / l),
      b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]],
      ring = [];
    for (let i = 0; i < 10; i++) {
      const q = (i / 9) * Math.PI * 2,
        w = i < 9 ? R : 0,
        p = c.map((v, k) => v + (a[k] * Math.cos(q) + b[k] * Math.sin(q)) * w),
        d = cast(p, n);
      if (d === null) break;
      ring.push(p.map((v, k) => v + n[k] * (d + 0.0014)));
    }
    if (ring.length < 10) continue; // half over an edge
    const at = r.P.length / 3;
    for (const p of ring) r.P.push(...p), r.N.push(...n), r.A.push(dot), r.AO.push(1), r.T.push(0);
    for (let i = 0; i < 9; i++) r.F.push(at + 9, at + i, at + ((i + 1) % 9));
  }
  // drawn lines: strips of one width along a path. { S: [[x, y, z]], up: direction of the width, w, id }
  for (const { S, up, w, id, on } of o.strips || []) {
    let last = null;
    for (const q of S) {
      const n = gradient(f, q[0], q[1], q[2], 3e-3),
        k = up[0] * n[0] + up[1] * n[1] + up[2] * n[2];
      let a = up.map((v, c) => v - n[c] * k);
      const l = Math.hypot(...a) || 1;
      a = a.map((v) => v / l);
      const pair = [];
      if (!on || on(q[0], q[1], q[2]))
        for (const e of [-0.5, 0.5]) {
          const p = [0, 1, 2].map((c) => q[c] + a[c] * w * e),
            d = cast(p, n);
          if (d === null) break;
          pair.push([...p.map((v, c) => v + n[c] * (d + 0.0016)), ...n]);
        }
      if (pair.length < 2) {
        last = null;
        continue;
      }
      const now = pair.map((v) => {
        r.P.push(v[0], v[1], v[2]);
        r.N.push(v[3], v[4], v[5]);
        r.A.push(id);
        r.AO.push(1);
        r.T.push(0);
        return r.P.length / 3 - 1;
      });
      if (last)
        for (const t of [
          [last[0], now[0], now[1]],
          [last[0], now[1], last[1]],
        ]) {
          const [A, B, C] = t.map((i) => r.P.slice(i * 3, i * 3 + 3)),
            u = B.map((v, c) => v - A[c]),
            g = C.map((v, c) => v - A[c]),
            d =
              (u[1] * g[2] - u[2] * g[1]) * n[0] +
              (u[2] * g[0] - u[0] * g[2]) * n[1] +
              (u[0] * g[1] - u[1] * g[0]) * n[2];
          r.F.push(...(d > 0 ? t : [t[0], t[2], t[1]]));
        }
      last = now;
    }
  }
  for (const { S, lean, on } of o.brush || []) {
    const top = Math.max(...S.map((q) => q[4])),
      N = 14,
      rows = [];
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * (S.length - 1),
        j = Math.min(S.length - 2, u | 0),
        q = S[j].map((v, c) => v + (S[j + 1][c] - v) * (u - j)),
        k = Math.max(0, q[4]) / 0.016,
        dir = [0, 1, 2].map((c) => S[j + 1][c] - S[j][c]);
      let n = gradient(f, q[0], q[1], q[2], 3e-3);
      // across the fold, on the cloth, towards the steep side
      let a = [n[1] * dir[2] - n[2] * dir[1], n[2] * dir[0] - n[0] * dir[2], n[0] * dir[1] - n[1] * dir[0]];
      const l = Math.hypot(...a) || 1,
        sg = Math.sign(a[0] * lean[0] + a[1] * lean[1] + a[2] * lean[2]) || 1;
      a = a.map((v) => (v / l) * sg);
      const w0 = q[3] * 0.1,
        w1 = w0 + q[3] * 0.62 * Math.min(1.15, k) ** 1.2,
        row = [];
      if (!on || on(q[0], q[1], q[2]))
        for (let e = 0; e < 3; e++) {
          const p = [0, 1, 2].map((c) => q[c] + a[c] * (w0 + ((w1 - w0) * e) / 2));
          const d0 = f(...p);
          n = gradient(f, ...p, 2e-3);
          for (let c = 0; c < 3; c++) p[c] -= n[c] * d0;
          const d = cast(p, n);
          if (d === null) break;
          row.push([...p.map((v, c) => v + n[c] * (d + 0.0018)), ...n]);
        }
      rows.push(row.length === 3 && q[4] > top * 0.03 ? row : null);
    }
    // a stroke that only half lies on the cloth would leave a loose patch: keep the longer runs only
    for (let i = 0; i <= N; i++) {
      let j = i;
      while (j <= N && rows[j]) j++;
      if (j - i < 6) for (let k = i; k < j; k++) rows[k] = null;
      i = j;
    }
    const id = rows.map((w) => w && area(w[1])),
      at = {};
    const vert = (i, e, a) => {
      const key = i + ',' + e + ',' + a;
      if (at[key] !== undefined) return at[key];
      const w = rows[i][e];
      r.P.push(w[0], w[1], w[2]);
      r.N.push(w[3], w[4], w[5]);
      r.A.push(a);
      r.AO.push(1);
      r.T.push(1);
      return (at[key] = r.P.length / 3 - 1);
    };
    for (let i = 0; i < N; i++) {
      if (!rows[i] || !rows[i + 1]) continue;
      for (let e = 0; e < 2; e++) {
        const a = id[i],
          q = [vert(i, e, a), vert(i + 1, e, a), vert(i + 1, e + 1, a), vert(i, e + 1, a)],
          g = (x, y, z) => {
            const A = [0, 1, 2].map((c) => r.P[y * 3 + c] - r.P[x * 3 + c]),
              B = [0, 1, 2].map((c) => r.P[z * 3 + c] - r.P[x * 3 + c]),
              n = rows[i][e].slice(3);
            const d =
              (A[1] * B[2] - A[2] * B[1]) * n[0] +
              (A[2] * B[0] - A[0] * B[2]) * n[1] +
              (A[0] * B[1] - A[1] * B[0]) * n[2];
            if (Math.abs(d) < 1e-9) return;
            r.F.push(...(d > 0 ? [x, y, z] : [x, z, y]));
          };
        g(q[0], q[1], q[2]);
        g(q[0], q[2], q[3]);
      }
    }
  }
}
/** edges with a triangle on one side only: 0 for a closed mesh */
export function holes({ F }) {
  const e = new Map();
  for (let t = 0; t < F.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = F[t + k],
        b = F[t + ((k + 1) % 3)],
        q = a < b ? a * 1e7 + b : b * 1e7 + a;
      e.set(q, (e.get(q) || 0) + (a < b ? 1 : -1));
    }
  let n = 0;
  for (const v of e.values()) if (v) n++;
  return n;
}
/** the usual run, start to end */
export function sculpt(f, o) {
  const t = Date.now();
  let m = contour(f, o.box, o.cell);
  const full = m.F.length / 3,
    torn = holes(m);
  if (torn) console.warn(`${o.name}: ${torn} open edges. The clay reaches its box, or is not a clean solid there`);
  if (o.hide) m = drop(m, o.hide);
  m = reduce(m, o.tris, o);
  if (o.settle !== 0) settle(m, f);
  if (o.areas) m = zones(m, o.areas);
  if (o.weld) m = weld(m, o.weld);
  const r = finish(m, f, o);
  if (o.brush || o.strips || o.discs) brush(r, f, o);
  if (o.log !== false)
    console.log(
      `${(o.name || '').padEnd(14)} ${full} -> ${r.F.length / 3} triangles, ${r.P.length / 3} corners, ${((Date.now() - t) / 1000).toFixed(1)}s`,
    );
  return r;
}
export { smax };
