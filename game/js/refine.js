// Smooth surface over a coarse quad mesh (Catmull-Clark, once), as fixed weights. Shared by the game and the tailor (assets-src/tailor.mjs).
export function refine(n, q) {
  const E = new Map(),
    key = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a),
    nq = q.length / 4,
    vf = Array.from({ length: n }, () => []),
    ve = Array.from({ length: n }, () => []);
  for (let f = 0; f < nq; f++)
    for (let k = 0; k < 4; k++) {
      const a = q[f * 4 + k],
        b = q[f * 4 + ((k + 1) % 4)],
        K = key(a, b);
      let e = E.get(K);
      if (!e) {
        E.set(K, (e = { a, b, f: [], i: 0 }));
        ve[a].push(e);
        ve[b].push(e);
      }
      e.f.push(f);
      vf[a].push(f);
    }
  const st = [],
    add = (m) => st.push([...m]),
    face = (f) => {
      const o = new Map();
      for (let k = 0; k < 4; k++) o.set(q[f * 4 + k], 0.25);
      return o;
    },
    mix = (L) => {
      const o = new Map();
      for (const [m, w] of L) for (const [i, x] of m) o.set(i, (o.get(i) || 0) + x * w);
      return o;
    },
    one = (i) => new Map([[i, 1]]),
    F = [];
  for (let f = 0; f < nq; f++) F.push(face(f));
  for (let i = 0; i < n; i++) {
    const be = ve[i].filter((e) => e.f.length < 2);
    if (be.length === 2) {
      const o = be.map((e) => (e.a === i ? e.b : e.a));
      add(
        mix([
          [one(i), 0.75],
          [one(o[0]), 0.125],
          [one(o[1]), 0.125],
        ]),
      );
    } else if (be.length || !vf[i].length) add(one(i));
    else {
      const k = vf[i].length;
      add(
        mix([
          [one(i), (k - 3) / k],
          ...vf[i].map((f) => [F[f], 1 / k / k]),
          ...ve[i].map((e) => [
            mix([
              [one(e.a), 0.5],
              [one(e.b), 0.5],
            ]),
            2 / k / k,
          ]),
        ]),
      );
    }
  }
  const e0 = n,
    El = [...E.values()];
  El.forEach((e, i) => {
    e.i = e0 + i;
    add(
      e.f.length < 2
        ? mix([
            [one(e.a), 0.5],
            [one(e.b), 0.5],
          ])
        : mix([
            [one(e.a), 0.25],
            [one(e.b), 0.25],
            [F[e.f[0]], 0.25],
            [F[e.f[1]], 0.25],
          ]),
    );
  });
  const f0 = n + El.length;
  F.forEach(add);
  const Q = [];
  for (let f = 0; f < nq; f++)
    for (let k = 0; k < 4; k++) {
      const a = q[f * 4 + k],
        b = q[f * 4 + ((k + 1) % 4)],
        z = q[f * 4 + ((k + 3) % 4)];
      Q.push(a, E.get(key(a, b)).i, f0 + f, E.get(key(z, a)).i);
    }
  const off = new Uint32Array(st.length + 1),
    ix = [],
    wt = [];
  st.forEach((s, i) => {
    for (const [j, w] of s) {
      ix.push(j);
      wt.push(w);
    }
    off[i + 1] = ix.length;
  });
  return {
    n: st.length,
    off,
    ix: Uint16Array.from(ix),
    wt: Float32Array.from(wt),
    quads: Uint16Array.from(Q),
    edges: El,
  };
}
export function surface(S, x, out) {
  const { n, off, ix, wt } = S;
  for (let i = 0; i < n; i++) {
    let a = 0,
      b = 0,
      c = 0;
    for (let k = off[i], e = off[i + 1]; k < e; k++) {
      const j = ix[k] * 3,
        w = wt[k];
      a += x[j] * w;
      b += x[j + 1] * w;
      c += x[j + 2] * w;
    }
    out[i * 3] = a;
    out[i * 3 + 1] = b;
    out[i * 3 + 2] = c;
  }
  return out;
}
export function normals(Q, p, nr) {
  nr.fill(0);
  for (let i = 0; i < Q.length; i += 4) {
    const a = Q[i] * 3,
      b = Q[i + 1] * 3,
      c = Q[i + 2] * 3,
      d = Q[i + 3] * 3,
      ux = p[c] - p[a],
      uy = p[c + 1] - p[a + 1],
      uz = p[c + 2] - p[a + 2],
      vx = p[d] - p[b],
      vy = p[d + 1] - p[b + 1],
      vz = p[d + 2] - p[b + 2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const k of [a, b, c, d]) {
      nr[k] += x;
      nr[k + 1] += y;
      nr[k + 2] += z;
    }
  }
  for (let i = 0; i < nr.length; i += 3) {
    const l = 1 / (Math.hypot(nr[i], nr[i + 1], nr[i + 2]) || 1);
    nr[i] *= l;
    nr[i + 1] *= l;
    nr[i + 2] *= l;
  }
  return nr;
}
/** the body the cloth rests on: [bone, a, b, radius at a, radius at b, layer]. x left, y up, z forward */
const m = (p, s) => [p[0] * s, p[1], p[2]];
export const BODY = (w) => {
  const o = [
    ['hips', [-0.05, 0.955, -0.005], [0.05, 0.955, -0.005], 0.112 * w, 0.112 * w, 'T'],
    ['spine', [0, 1.02, -0.004], [0, 1.18, -0.006], 0.12 * w, 0.116 * w, 'T'],
    ['chest', [0, 1.18, -0.006], [0, 1.33, -0.01], 0.118 * w, 0.122 * w, 'T'],
    ['chest', [-0.085, 1.385, -0.008], [0.085, 1.385, -0.008], 0.08, 0.08, 'T'],
    ['neck', [0, 1.42, -0.018], [0, 1.52, -0.012], 0.068, 0.066, 'T'],
  ];
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const S = m([0.18, 1.415, -0.008], s),
      E = m([0.362, 1.2, -0.012], s),
      W = m([0.52, 1.005, 0.022], s);
    o.push(
      ['clav' + n, m([0.1, 1.408, -0.008], s), m([0.172, 1.415, -0.008], s), 0.066, 0.066, 'T'],
      ['arm' + n, S, E, 0.062, 0.056, 'A' + n],
      ['fore' + n, E, W, 0.056, 0.04, 'A' + n],
      ['leg' + n, m([0.088, 0.93, 0], s), m([0.098, 0.505, 0.008], s), 0.092, 0.064, 'L' + n],
      ['shin' + n, m([0.098, 0.505, 0.008], s), m([0.104, 0.12, -0.018], s), 0.064, 0.06, 'L' + n],
      ['foot' + n, m([0.11, 0.035, -0.038], s), m([0.114, 0.035, 0.145], s), 0.055, 0.055, 'L' + n],
      ['foot' + n, m([0.104, 0.115, -0.022], s), m([0.109, 0.08, 0.07], s), 0.057, 0.05, 'L' + n],
      /* a real shoe: heel, sole and tongue */ [
        'hips',
        m([0.045, 0.95, -0.045], s),
        m([0.046, 0.95, -0.045], s),
        0.102 * w,
        0.102 * w,
        'T',
      ],
    );
  }
  return o;
};
