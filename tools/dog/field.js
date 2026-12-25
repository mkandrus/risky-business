// A shape made of points with normals (the original dogs) as clay: (x, y, z) => distance, smoothed, the same left and right. So our dogs
// have the build of the originals to the centimetre, without their fur.
const S = 0.005;
/** points: { P, N }. box: [lo, hi], symmetrical in x. blur: how many times to smooth */
export function field({ P, N }, [lo, hi], blur = 2, near = 0.02) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / S) + 1),
    G = new Float32Array(n[0] * n[1] * n[2]).fill(9),
    at = (i, j, k) => (k * n[1] + j) * n[0] + i,
    r = Math.ceil(near / S),
    best = new Float32Array(G.length).fill(1e9),
    sum = new Float32Array(G.length),
    wei = new Float32Array(G.length);
  // around the points: how far along their normals, the closest ones counting most
  for (let q = 0; q < P.length; q += 3) {
    const c = [0, 1, 2].map((j) => Math.round((P[q + j] - lo[j]) / S));
    for (let k = Math.max(0, c[2] - r); k <= Math.min(n[2] - 1, c[2] + r); k++)
      for (let j = Math.max(0, c[1] - r); j <= Math.min(n[1] - 1, c[1] + r); j++)
        for (let i = Math.max(0, c[0] - r); i <= Math.min(n[0] - 1, c[0] + r); i++) {
          const x = lo[0] + i * S - P[q],
            y = lo[1] + j * S - P[q + 1],
            z = lo[2] + k * S - P[q + 2],
            d = Math.sqrt(x * x + y * y + z * z);
          if (d > near) continue;
          const g = at(i, j, k),
            w = 1 / (d + 0.0015) ** 4;
          if (d < best[g]) best[g] = d;
          sum[g] += w * (x * N[q] + y * N[q + 1] + z * N[q + 2]);
          wei[g] += w;
        }
  }
  for (let g = 0; g < G.length; g++) if (best[g] < 1) G[g] = Math.sign(sum[g] / wei[g]) * Math.min(best[g], Math.abs(sum[g] / wei[g]) + 0.001);
  // everywhere else: out from what is known
  const step = [1, -1, n[0], -n[0], n[0] * n[1], -n[0] * n[1]];
  let edge = [];
  for (let g = 0; g < G.length; g++) if (G[g] < 9) edge.push(g);
  while (edge.length) {
    const next = [];
    for (const g of edge)
      for (const s of step) {
        const h = g + s;
        if (h < 0 || h >= G.length || G[h] < 9) continue;
        G[h] = G[g] + (G[g] < 0 ? -S : S);
        next.push(h);
      }
    edge = next;
  }
  // left and right the same
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0] >> 1; i++) {
        const a = at(i, j, k),
          b = at(n[0] - 1 - i, j, k);
        G[a] = G[b] = (G[a] + G[b]) / 2;
      }
  soften(G, step, blur);
  return read(G, lo, n);
}
function soften(G, step, times) {
  const B = new Float32Array(G.length);
  for (let t = 0; t < times; t++)
    for (const s of [1, step[2], step[4]]) {
      for (let g = 0; g < G.length; g++) B[g] = G[g] * 0.5 + ((G[g - s] ?? G[g]) + (G[g + s] ?? G[g])) * 0.25;
      G.set(B);
    }
}
const read = (G, lo, n) => (x, y, z) => {
  const a = Math.min(n[0] - 1.001, Math.max(0, (x - lo[0]) / S)),
    b = Math.min(n[1] - 1.001, Math.max(0, (y - lo[1]) / S)),
    c = Math.min(n[2] - 1.001, Math.max(0, (z - lo[2]) / S)),
    i = a | 0,
    j = b | 0,
    k = c | 0,
    u = a - i,
    v = b - j,
    w = c - k,
    g = (k * n[1] + j) * n[0] + i,
    X = 1,
    Y = n[0],
    Z = n[0] * n[1],
    m = (o) => (G[o] * (1 - u) + G[o + X] * u) * (1 - v) + (G[o + Y] * (1 - u) + G[o + Y + X] * u) * v,
    // outside the box: at least as far as the box is
    out = Math.hypot(Math.max(0, lo[0] - x, x - lo[0] - (n[0] - 1) * S), Math.max(0, lo[1] - y, y - lo[1] - (n[1] - 1) * S), Math.max(0, lo[2] - z, z - lo[2] - (n[2] - 1) * S)); // prettier-ignore
  return m(g) * (1 - w) + m(g + Z) * w + out;
};
/** which of a few kinds the coat is at a place: kinds(p) => index. Gives one function each, negative where it is that kind */
export function kinds({ P }, kind, count, [lo, hi], blur = 5, near = 0.014) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / S) + 1),
    r = Math.ceil(near / S),
    A = Array.from({ length: count }, () => new Float32Array(n[0] * n[1] * n[2])),
    at = (i, j, k) => (k * n[1] + j) * n[0] + i;
  for (let q = 0; q < P.length; q += 3)
    for (const s of [1, -1]) {
      const c = [P[q] * s, P[q + 1], P[q + 2]].map((v, j) => Math.round((v - lo[j]) / S)),
        K = A[kind(q / 3)];
      if (!K) continue;
      for (let k = Math.max(0, c[2] - r); k <= Math.min(n[2] - 1, c[2] + r); k++)
        for (let j = Math.max(0, c[1] - r); j <= Math.min(n[1] - 1, c[1] + r); j++)
          for (let i = Math.max(0, c[0] - r); i <= Math.min(n[0] - 1, c[0] + r); i++) {
            const l = Math.hypot(i - c[0], j - c[1], k - c[2]) / r;
            if (l < 1) K[at(i, j, k)] += (1 - l) ** 2;
          }
    }
  // the same weight everywhere, however many points there are
  for (let g = 0; g < A[0].length; g++) {
    let t = 1e-6;
    for (const K of A) t += K[g];
    for (const K of A) K[g] /= t;
  }
  const f = A.map((K) => (soften(K, [1, -1, n[0], -n[0], n[0] * n[1], -n[0] * n[1]], blur), read(K, lo, n)));
  return f.map((g, a) => (x, y, z) => {
    let m = -1;
    f.forEach((h, b) => b !== a && (m = Math.max(m, h(x, y, z))));
    return (m - g(x, y, z)) * 0.04;
  });
}
