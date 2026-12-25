// Grey-box places made in code, with no files of their own: name the boxes, get everything loadPlace needs. A place says `make: () => boxes({...})` in PLACES.
// b: { s surface, c [x, y, z] middle, h [x, y, z] half sizes, col '#rrggbb', solid false: only seen, seen false: only felt, yaw } or { s, cyl: 1, c, r, h: half height, col }
const b64 = (a) => {
  const u = new Uint8Array(a.buffer);
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
};
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** corners, normals, colours and triangles of a list of shapes, in the packed form decodeGeo in render.js reads */
export function pack(list) {
  const P = [],
    N = [],
    C = [],
    I = [];
  const quad = (a, b, c, d, n, col) => {
    const o = P.length / 3;
    for (const p of [a, b, c, d]) P.push(...p), N.push(...n.map((v) => Math.round(v * 127))), C.push(...col);
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  for (const b of list) {
    const col = rgb(b.col || '#c9c4b8'),
      [x, y, z] = b.c,
      co = Math.cos(b.yaw || 0),
      si = Math.sin(b.yaw || 0),
      at = (p) => [x + p[0] * co + p[2] * si, y + p[1], z - p[0] * si + p[2] * co],
      to = (n) => [n[0] * co + n[2] * si, n[1], -n[0] * si + n[2] * co];
    if (b.cyl) {
      const n = 14,
        q = (i, v) => [Math.sin((i / n) * 2 * Math.PI) * b.r, v * b.h, Math.cos((i / n) * 2 * Math.PI) * b.r];
      const put = (p) => [x + p[0], y + p[1], z + p[2]];
      for (let i = 0; i < n; i++) {
        const m = ((i + 0.5) / n) * 2 * Math.PI;
        quad(put(q(i, -1)), put(q(i + 1, -1)), put(q(i + 1, 1)), put(q(i, 1)), [Math.sin(m), 0, Math.cos(m)], col);
        quad(put([0, b.h, 0]), put(q(i, 1)), put(q(i + 1, 1)), put([0, b.h, 0]), [0, 1, 0], col);
        quad(put([0, -b.h, 0]), put(q(i + 1, -1)), put(q(i, -1)), put([0, -b.h, 0]), [0, -1, 0], col);
      }
      continue;
    }
    const [X, Y, Z] = b.h,
      f = (p) => at(p);
    quad(f([-X, -Y, Z]), f([X, -Y, Z]), f([X, Y, Z]), f([-X, Y, Z]), to([0, 0, 1]), col);
    quad(f([X, -Y, -Z]), f([-X, -Y, -Z]), f([-X, Y, -Z]), f([X, Y, -Z]), to([0, 0, -1]), col);
    quad(f([X, -Y, Z]), f([X, -Y, -Z]), f([X, Y, -Z]), f([X, Y, Z]), to([1, 0, 0]), col);
    quad(f([-X, -Y, -Z]), f([-X, -Y, Z]), f([-X, Y, Z]), f([-X, Y, -Z]), to([-1, 0, 0]), col);
    quad(f([-X, Y, Z]), f([X, Y, Z]), f([X, Y, -Z]), f([-X, Y, -Z]), [0, 1, 0], col);
    quad(f([-X, -Y, -Z]), f([X, -Y, -Z]), f([X, -Y, Z]), f([-X, -Y, Z]), [0, -1, 0], col);
  }
  const n = P.length / 3,
    lo = [0, 1, 2].map((k) => P.reduce((m, v, i) => (i % 3 === k ? Math.min(m, v) : m), 1e9)),
    ext = [0, 1, 2].map((k) => P.reduce((m, v, i) => (i % 3 === k ? Math.max(m, v) : m), -1e9) - lo[k] || 1e-3);
  return {
    n,
    min: lo,
    ext,
    p: b64(new Uint16Array(P.map((v, i) => Math.round(((v - lo[i % 3]) / ext[i % 3]) * 65535)))),
    nr: b64(new Int8Array(N)),
    c: b64(new Uint8Array(C)),
    i: b64(new Uint32Array(I)),
    wide: 1,
  };
}
/** one shape as a ball feels it */
export const solid = (b) =>
  b.cyl
    ? { t: 'cyl', s: b.s, p: b.p, c: b.c, r: b.r, h: b.h }
    : { t: 'box', s: b.s, p: b.p, c: b.c, h: b.h, r: [0, b.yaw || 0, 0] };
/** a whole place. surf: { id: { label, mat, call, risk } }. mesh name -> list, if some boxes should be drawn apart: { matte, glow, ... } by b.m */
export function boxes({ name, surf, list, seaY = -40, sky = 'perugia', sun = [0.35, 0.8, 0.45], dyn = [] }) {
  const by = {};
  for (const b of list) if (b.seen !== false) (by[b.m || 'matte'] ||= []).push(b);
  return {
    name,
    surf,
    col: list.filter((b) => b.solid !== false).map(solid),
    dyn,
    sky,
    sun,
    seaY,
    mesh: Object.fromEntries(Object.entries(by).map(([k, l]) => [k, pack(l)])),
  };
}
