// The two dogs as Mckane made them (game/snowhouse/dogs.json), as plain shapes to sculpt against: nothing here goes into the game.
//   original('ichi') -> { P, N, F, C, J, K, joints }: standing, in metres before `size`, with the coat as long as it is drawn
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hex, readPng } from '../body/raster.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  read = JSON.parse(fs.readFileSync(path.join(root, 'game/snowhouse/dogs.json'))),
  LOOK = {
    ichi: { k: 'i', size: 1.1, lay: 0.7, long: 1 },
    luna: { k: 'l', size: 0.74, lay: 0.45, long: 1.35, head: 1.16, base: '#f1e2cc', one: '#c98f5c', two: '#75502f', bare: '#5a3230' },
  };
export const JOINTS = { ichi: read.i.joints, luna: read.l.joints };
const arr = (s, T) => {
  const b = Buffer.from(s, 'base64');
  return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
/** full: how much of the length of the coat counts, 0..1 */
export function original(id, full = 0.55) {
  const L = LOOK[id],
    d = read[L.k],
    out = { P: [], N: [], F: [], C: [], AO: [], W: [], B: [], nv: d.fur.nv, joints: d.joints, size: L.size, head: L.head || 1 },
    pic = d.map && readPng(path.join(root, 'previews/dog-cache/map-i.png')),
    heads = new Set(['head', 'jaw', 'tongue', ...d.bones.filter((n) => /^(ear|lid|brow)/.test(n))].map((n) => d.bones.indexOf(n)));
  for (const [m, fur] of [
    [d.fur, 1],
    [d.bits, 0],
  ]) {
    const o = out.P.length / 3,
      p = arr(m.p, Int16Array),
      n = arr(m.n, Int8Array),
      nk = n.length / m.nv,
      pk = p.length / m.nv,
      c = arr(m.c, fur ? Int8Array : Uint8Array),
      ck = c.length / m.nv,
      k = arr(m.k, Uint8Array),
      w = arr(m.w, Uint8Array),
      l = fur && arr(m.l, Uint8Array),
      q = fur && arr(m.m, Uint8Array),
      uv = m.uv && arr(m.uv, Uint16Array),
      uk = uv && uv.length / m.nv,
      at = (a, s, i, j) => a[i * s + j];
    for (let i = 0; i < m.nv; i++) {
      const N = [0, 1, 2].map((j) => at(n, nk, i, j) / 127),
        g = fur ? (l[i] / 4000) * L.long * full : 0,
        h = full;
      for (let j = 0; j < 3; j++)
        out.P.push(at(p, pk, i, j) / 30000 + (fur ? (N[j] * (1 - L.lay * h) + (at(c, ck, i, j) / 127) * L.lay * 1.15 * h) * g : 0));
      out.N.push(...N);
      out.AO.push(1);
      let W = 0,
        B = 0;
      for (let j = 0; j < 4; j++) if (heads.has(k[i * 4 + j])) W += w[i * 4 + j] / 255;
      // the bone it follows most
      for (let j = 1; j < 4; j++) if (w[i * 4 + j] > w[i * 4 + B]) B = j;
      out.B.push(d.bones[k[i * 4 + B]]);
      out.W.push(W);
      if (!fur) out.C.push(...[0, 1, 2].map((j) => Math.min(1, (at(c, ck, i, j) / 255) * 4)));
      else if (pic) {
        const x = Math.min(pic.w - 1, (at(uv, uk, i, 0) / 65535) * pic.w) | 0,
          y = Math.min(pic.h - 1, (1 - at(uv, uk, i, 1) / 65535) * pic.h) | 0;
        out.C.push(...[0, 1, 2].map((j) => pic.px[(y * pic.w + x) * 3 + j] / 255));
      } else {
        let v = hex(L.base);
        [L.one, L.two, L.bare].forEach((s, j) => ((s = hex(s)), (v = v.map((a, e) => a + ((s[e] - a) * q[i * 4 + j]) / 255))));
        out.C.push(...v);
      }
    }
    for (const i of arr(m.i, Uint16Array)) out.F.push(o + i);
  }
  return out;
}
