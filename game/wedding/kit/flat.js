// Shapes on the ground: cutting one out of another, and laying one over a slope. Corners are [x, z]. Pure, runs in node
const { min, max, floor, abs } = Math;
const area = (P) => P.reduce((s, [x, z], i) => s + x * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * z, 0) / 2;
/** turning left */
export const left = (P) => (area(P) < 0 ? [...P].reverse() : P);
/** a shape that may have bays, as triangles */
export function ears(ring) {
  const P = left(ring),
    L = P.map((_, i) => i),
    side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    out = [];
  for (let n = 0; L.length > 3 && n < 2000; n++) {
    const k = L.findIndex((b, i) => {
      const [p, q, r] = [P[L.at(i - 1)], P[b], P[L[(i + 1) % L.length]]];
      return side(p, q, r) > 1e-9 && L.every((e) => { const o = P[e]; return o === p || o === q || o === r || side(p, q, o) < 0 || side(q, r, o) < 0 || side(r, p, o) < 0; }); // prettier-ignore
    });
    if (k < 0) {
      L.splice(1, 1); // three corners in a line
      continue;
    }
    out.push([P[L.at(k - 1)], P[L[k]], P[L[(k + 1) % L.length]]]);
    L.splice(k, 1);
  }
  return [...out, L.map((i) => P[i])].filter((t) => area(t) > 1e-6);
}
/** cuts a shape without bays along the line a -> b: what is left of it, and what is right */
const cut = (P, a, b) => {
  const f = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]),
    L = [],
    R = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      s = f(p),
      t = f(q);
    if (s >= 0) L.push(p);
    if (s <= 0) R.push(p);
    if (s * t < 0) {
      const m = [p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)];
      L.push(m);
      R.push(m);
    }
  });
  return [L, R].map((l) => (l.length > 2 && area(l) > 1e-6 ? l : null));
};
/** the part of P inside Q, both without bays */
export const both = (P, Q) => {
  for (let i = 0; i < Q.length && P; i++) P = cut(P, Q[i], Q[(i + 1) % Q.length])[0];
  return P;
};
const box = (P) => [0, 1].flatMap((k) => [min(...P.map((p) => p[k])), max(...P.map((p) => p[k]))]);
/** a list of shapes without bays, minus a ring of any shape */
export function minus(list, ring) {
  for (const Q of ring.length > 3 ? ears(ring) : [left(ring)]) {
    const [a, b, c, d] = box(Q),
      out = [];
    for (const P of list) {
      const [e, f, g, h] = box(P);
      if (e >= b || f <= a || g >= d || h <= c) {
        out.push(P);
        continue;
      }
      let rest = P;
      for (let i = 0; i < Q.length && rest; i++) {
        const [l, r] = cut(rest, Q[i], Q[(i + 1) % Q.length]);
        if (r) out.push(r);
        rest = l;
      }
    }
    list = out;
  }
  return list;
}
export const disc = (x, z, r, n, { sin, cos }) =>
  Array.from({ length: n }, (_, i) => [x + cos((i / n) * 6.283185) * r, z + sin((i / n) * 6.283185) * r]);
/** a band along a line, w wide */
export const band = (L, w) => {
  const N = L.map((p, i) => {
    const a = L[max(0, i - 1)],
      b = L[min(L.length - 1, i + 1)],
      l = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) || 1;
    return [((b[1] - a[1]) / l) * (w / 2), (-(b[0] - a[0]) / l) * (w / 2)];
  });
  return [...L.map((p, i) => [p[0] + N[i][0], p[1] + N[i][1]]), ...L.map((p, i) => [p[0] - N[i][0], p[1] - N[i][1]]).reverse()]; // prettier-ignore
};
/**
 * Lays shapes over the ground and draws them: cut into squares of `cell` where it is not level, so that they follow it.
 *   out: the clay     list: shapes [[x, z], ...]     y(x, z): how high     o: { cell, c, m, s, d ... } as every shape of map/shape.js
 */
export function lay(out, list, y, o = {}) {
  const cell = o.cell || 0,
    v = [],
    ix = [],
    flush = () => ix.length && out.skin(v.splice(0), ix.splice(0), { m: 'ground', d: 1, ...o }),
    put = (P) => {
      const V = left(P).reverse().map(([x, z]) => [x, y(x, z), z]), // prettier-ignore
        n = v.length;
      // which way it looks, from all corners: the first three may lie in one line
      const N = [0, 0, 0];
      V.forEach((p, i) => {
        const q = V[(i + 1) % V.length];
        for (let k = 0; k < 3; k++) N[k] += (p[(k + 1) % 3] - q[(k + 1) % 3]) * (p[(k + 2) % 3] + q[(k + 2) % 3]);
      });
      const l = Math.sqrt(N[0] * N[0] + N[1] * N[1] + N[2] * N[2]) || 1;
      out.face(V.map((p) => out.P(...p)), out.o({ m: 'ground', ...o, s: null }), out.N(...N.map((e) => e / l))); // prettier-ignore
      if (o.s === null) return;
      v.push(...V);
      for (let i = 2; i < V.length; i++) ix.push(n, n + i - 1, n + i);
      if (ix.length > 900) flush();
    };
  for (const ring of list)
    for (const P of ring.length > 3 && !o.convex ? ears(ring) : [left(ring)]) {
      if (!cell) {
        put(P);
        continue;
      }
      const [a, b, c, d] = box(P);
      for (let i = floor(a / cell); i * cell < b; i++)
        for (let j = floor(c / cell); j * cell < d; j++) {
          const x = i * cell, z = j * cell, e = x + cell, f = z + cell, // prettier-ignore
            q = both(P, [[x, z], [e, z], [e, f], [x, f]]); // prettier-ignore
          if (!q) continue;
          // a slope that bends needs two flat halves
          const [t, u] = cut(q, [x, z], [e, f]);
          const flat = abs(y(x, z) + y(e, f) - y(e, z) - y(x, f)) < 0.002;
          if (flat) put(q);
          else for (const h of [t, u]) if (h) put(h);
        }
    }
  flush();
}
