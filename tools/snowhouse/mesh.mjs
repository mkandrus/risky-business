// Opens the picture part of a place file (`mesh`: one packed mesh a material), lets one cut pieces out of it and put new ones in, and packs it again.
// Everything here is in the measure the house was drawn in; K is what the file is larger by.
export const K = 1.35;
const b64 = (s, T) => {
    const b = Buffer.from(s, 'base64');
    return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  },
  out = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
/** one material: a list of corners [x,y,z, nx,ny,nz, r,g,b, u,v, u1,v1] and triangles of three corner numbers */
export function open(m) {
  const p = b64(m.p, Uint16Array),
    n = b64(m.nr, Int8Array),
    c = b64(m.c, Uint8Array),
    st = c.length / m.n,
    uv = m.uv && b64(m.uv, Float32Array),
    uv1 = m.uv1 && b64(m.uv1, Uint16Array),
    I = b64(m.i, m.wide ? Uint32Array : Uint16Array),
    V = [],
    T = [];
  for (let i = 0; i < m.n; i++) {
    const a = [0, 1, 2].map((k) => ((p[i * 3 + k] / 65535) * m.ext[k] + m.min[k]) / K);
    a.push(n[i * 3] / 127, n[i * 3 + 1] / 127, n[i * 3 + 2] / 127, c[i * st], c[i * st + 1], c[i * st + 2]);
    a.push(uv ? uv[i * 2] : 0, uv ? uv[i * 2 + 1] : 0, uv1 ? uv1[i * 2] : 0, uv1 ? uv1[i * 2 + 1] : 0);
    V.push(a);
  }
  for (let i = 0; i < I.length; i += 3) T.push([I[i], I[i + 1], I[i + 2]]);
  return { V, T, uv: !!uv, uv1: !!uv1, rest: Object.fromEntries(Object.entries(m).filter(([k]) => !['n', 'min', 'ext', 'p', 'nr', 'c', 'uv', 'uv1', 'i', 'wide'].includes(k))) }; // prettier-ignore
}
export function close(g) {
  const at = new Map(),
    V = [],
    I = [];
  for (const t of g.T)
    for (const i of t) {
      if (!at.has(i)) at.set(i, V.push(g.V[i]) - 1);
      I.push(at.get(i));
    }
  const n = V.length,
    min = [1e9, 1e9, 1e9],
    max = [-1e9, -1e9, -1e9];
  for (const v of V) for (let k = 0; k < 3; k++) (min[k] = Math.min(min[k], v[k] * K)), (max[k] = Math.max(max[k], v[k] * K));
  const ext = max.map((q, k) => q - min[k] || 1e-6),
    p = new Uint16Array(n * 3),
    nr = new Int8Array(n * 3),
    c = new Uint8Array(n * 3),
    uv = new Float32Array(n * 2),
    uv1 = new Uint16Array(n * 2),
    wide = n > 65535;
  V.forEach((v, i) => {
    for (let k = 0; k < 3; k++) {
      p[i * 3 + k] = Math.round(((v[k] * K - min[k]) / ext[k]) * 65535);
      nr[i * 3 + k] = Math.round(Math.max(-1, Math.min(1, v[3 + k])) * 127);
      c[i * 3 + k] = Math.round(v[6 + k]);
    }
    uv.set([v[9], v[10]], i * 2);
    uv1.set([v[11], v[12]].map((q) => Math.max(0, Math.min(65535, Math.round(q)))), i * 2);
  });
  return { ...g.rest, n, min, ext, p: out(p), nr: out(nr), c: out(c), ...(g.uv && { uv: out(uv) }), ...(g.uv1 && { uv1: out(uv1) }), i: out(wide ? new Uint32Array(I) : new Uint16Array(I)), ...(wide && { wide: 1 }) }; // prettier-ignore
}
/** pieces that hang together (corners at the same spot count as joined): [{ t: [triangle numbers], lo, hi, col }] */
export function pieces(g) {
  const up = [],
    find = (i) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    },
    spot = new Map(),
    id = g.V.map((v) => {
      const k = v.slice(0, 3).map((q) => Math.round(q * 1500)).join(); // prettier-ignore
      if (!spot.has(k)) spot.set(k, up.push(up.length) - 1);
      return spot.get(k);
    });
  for (const [a, b, c] of g.T) (up[find(id[a])] = find(id[b])), (up[find(id[b])] = find(id[c]));
  const all = new Map();
  g.T.forEach((t, i) => {
    const r = find(id[t[0]]);
    let q = all.get(r);
    if (!q) all.set(r, (q = { t: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], col: g.V[t[0]].slice(6, 9) }));
    q.t.push(i);
    for (const j of t) for (let k = 0; k < 3; k++) (q.lo[k] = Math.min(q.lo[k], g.V[j][k])), (q.hi[k] = Math.max(q.hi[k], g.V[j][k])); // prettier-ignore
  });
  return [...all.values()];
}
/** take away whole pieces for which f(piece) is true */
export function drop(g, f) {
  const gone = new Set();
  let n = 0;
  for (const q of pieces(g)) if (f(q)) (n++, q.t.forEach((i) => gone.add(i)));
  g.T = g.T.filter((t, i) => !gone.has(i));
  return n;
}
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
/** cut everything inside a box [x0, x1, y0, y1, z0, z1] away, through triangles where the edge of the box runs through them. f(corners) may say no */
export function carve(g, [x0, x1, y0, y1, z0, z1], f) {
  const planes = [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1], [2, z0, 1], [2, z1, -1]], // prettier-ignore
    T = [];
  let n = 0;
  for (const t of g.T) {
    const P = t.map((i) => g.V[i]);
    if (planes.some(([k, v, s]) => P.every((p) => (p[k] - v) * s <= 1e-4)) || (f && !f(P))) {
      T.push(t);
      continue;
    }
    n++;
    // what lies outside each plane in turn is kept, the rest goes on to the next plane, and what is left is thrown away
    let poly = P.map((p, i) => [p, t[i]]);
    for (const [k, v, s] of planes) {
      const inn = [],
        ex = [];
      poly.forEach(([p, i], q) => {
        const [o, j] = poly[(q + 1) % poly.length],
          a = (p[k] - v) * s,
          b = (o[k] - v) * s;
        (a >= 0 ? inn : ex).push([p, i]);
        if (a >= 0 !== b >= 0) {
          const m = mix(p, o, a / (a - b)),
            e = [m, g.V.push(m) - 1];
          inn.push(e);
          ex.push(e);
        }
      });
      for (let q = 1; q + 1 < ex.length; q++) T.push([ex[0][1], ex[q][1], ex[q + 1][1]]);
      poly = inn;
      if (poly.length < 3) break;
    }
  }
  g.T = T;
  return n;
}
