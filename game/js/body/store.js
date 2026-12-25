// Unpacks game/data/body/people.bin (written by tools/body/pack.js). No three.js here, so the picture tools can use it too.
import { Relief } from './face.js';
export async function unzip(buf) {
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
/** raw: the unzipped file. Returns { pieces: { name: piece }, relief } */
export function open(raw) {
  const dv = new DataView(raw.buffer, raw.byteOffset),
    hl = dv.getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl))),
    o = 4 + hl,
    pieces = {};
  const u16 = (at, n) => {
      const a = new Uint16Array(n);
      for (let i = 0; i < n; i++) a[i] = raw[o + at + i] | (raw[o + at + n + i] << 8);
      return a;
    },
    zag = (v) => (v >>> 1) ^ -(v & 1);
  for (const h of head.pieces) {
    const { n, t, at } = h,
      P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      q = u16(at[0], n * 3);
    for (let k = 0; k < 3; k++)
      for (let i = 0, v = 0; i < n; i++) P[i * 3 + k] = h.lo[k] + ((v += zag(q[k * n + i])) / h.Q) * h.size;
    for (let i = 0, a = 0, b = 0; i < n; i++) {
      a = (a + raw[o + at[1] + i]) & 255;
      b = (b + raw[o + at[1] + n + i]) & 255;
      let x = (a / 255) * 2 - 1,
        y = (b / 255) * 2 - 1;
      const z = 1 - Math.abs(x) - Math.abs(y),
        e = Math.max(-z, 0);
      x += x >= 0 ? -e : e;
      y += y >= 0 ? -e : e;
      const l = Math.sqrt(x * x + y * y + z * z);
      N[i * 3] = x / l;
      N[i * 3 + 1] = y / l;
      N[i * 3 + 2] = z / l;
    }
    const ix = u16(at[5], t * 3),
      F = new Uint16Array(t * 3);
    for (let i = 0, top = 0; i < F.length; i++) {
      F[i] = top - ix[i];
      if (ix[i] === 0) top++;
    }
    const bytes = (i) => raw.slice(o + at[i], o + at[i] + n);
    pieces[h.name] = { ...h, P, N, F, AO: bytes(2), T: bytes(3), A: bytes(4), hidden: {} };
  }
  for (const c of head.covers)
    pieces[c.of].hidden[c.by] = raw.slice(o + c.at, o + c.at + Math.ceil(pieces[c.of].n / 8));
  const table = (r) => ({
    ...r,
    data: new Int16Array(raw.slice(o + r.at, o + r.at + r.nx * r.ny * 2).buffer),
    noses: r.noses && Object.fromEntries(Object.entries(r.noses).map(([k, t]) => [k, table(t)])),
  });
  for (const n of ['hand', 'hand~']) if (pieces[n]) twin(pieces[n]);
  if (pieces.waves) pieces.set = airy(pieces.waves);
  return { pieces, relief: new Relief(table(head.relief)) };
}

/** short waves, blow-dried and set: the same cut with more air in it, at the sides, on top and behind. The hairline stays where it was */
function airy(p) {
  const P = p.P.slice(),
    ease = (a, b, v) => {
      const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]],
      // nothing at the nape and at the very front, where hair lies on skin
      k = ease(1.42, 1.53, y) * (1 - 0.75 * ease(0.07, 0.12, z));
    P[i] = x * (1 + 0.15 * k);
    P[i + 1] = y + 0.028 * ease(1.55, 1.63, y) * (1 - 0.4 * ease(0.08, 0.12, z));
    if (z < 0.02) P[i + 2] = 0.02 + (z - 0.02) * (1 + 0.13 * k);
  }
  return { ...p, name: 'set', P };
}
/** a piece sculpted for one side: add its mirror image */
export function twin(p) {
  const n = p.n,
    two = (a, w, neg) => {
      const b = new a.constructor(a.length * 2);
      b.set(a);
      b.set(a, a.length);
      if (neg) for (let i = 0; i < n; i++) b[(n + i) * w] *= -1;
      return b;
    };
  for (const [k, w, neg] of [
    ['P', 3, 1],
    ['N', 3, 1],
    ['AO', 1],
    ['T', 1],
    ['A', 1],
  ])
    p[k] = two(p[k], w, neg);
  const F = two(p.F, 1);
  for (let i = p.F.length; i < F.length; i += 3) {
    const a = F[i] + n;
    F[i] = F[i + 1] + n;
    F[i + 1] = a;
    F[i + 2] += n;
  }
  p.F = F;
  for (const k in p.hidden) {
    const h = p.hidden[k],
      b = new Uint8Array(Math.ceil((2 * n) / 8));
    for (let i = 0; i < 2 * n; i++) if (h[i % n >> 3] & (1 << (i % n & 7))) b[i >> 3] |= 1 << (i & 7);
    p.hidden[k] = b;
  }
  p.n = 2 * n;
}
