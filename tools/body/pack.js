// One small file for the whole wardrobe. Everything is rounded, turned into differences and squeezed; game/js/body/store.js undoes it.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { relief } from './relief.js';
const oct = (x, y, z) => {
  const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  x /= s;
  y /= s;
  if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
  return [Math.round((x * 0.5 + 0.5) * 255), Math.round((y * 0.5 + 0.5) * 255)];
};
/** corners in the order the triangles first use them */
function order(m) {
  const map = new Map(),
    F = [];
  // walk the surface so neighbours stay close together
  const nf = m.F.length / 3,
    by = Array.from({ length: m.P.length / 3 }, () => []),
    done = new Uint8Array(nf);
  for (let t = 0; t < nf; t++) for (let k = 0; k < 3; k++) by[m.F[t * 3 + k]].push(t);
  for (let s = 0; s < nf; s++) {
    if (done[s]) continue;
    const q = [s];
    done[s] = 1;
    for (let h = 0; h < q.length; h++) {
      const t = q[h];
      let v = [m.F[t * 3], m.F[t * 3 + 1], m.F[t * 3 + 2]];
      const f = v.findIndex((i) => !map.has(i));
      if (f > 0) v = [v[f], v[(f + 1) % 3], v[(f + 2) % 3]];
      for (const i of v) {
        if (!map.has(i)) map.set(i, map.size);
        F.push(map.get(i));
        for (const o of by[i]) if (!done[o]) (done[o] = 1), q.push(o);
      }
    }
  }
  return { list: [...map.keys()], F };
}
/** one sculpted piece as it is packed. put: adds bytes to the file and says where they went */
function encode(p, cache, put) {
  const planes = (a) => {
      const n = a.length,
        b = new Uint8Array(n * 2);
      for (let i = 0; i < n; i++) (b[i] = a[i] & 255), (b[n + i] = (a[i] >> 8) & 255);
      return b;
    },
    zig = (d) => ((d << 1) ^ (d >> 31)) & 65535;
  const m = JSON.parse(fs.readFileSync(path.join(cache, p.name + '.json'))),
    { list, F } = order(m),
    n = list.length,
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.P.length; i++)
    (lo[i % 3] = Math.min(lo[i % 3], m.P[i])), (hi[i % 3] = Math.max(hi[i % 3], m.P[i]));
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]),
    Q = Math.min(16383, Math.ceil(size / 0.00012)),
    pos = new Uint16Array(n * 3),
    nr = new Uint8Array(n * 2),
    ao = new Uint8Array(n),
    ti = new Uint8Array(n),
    ar = new Uint8Array(n),
    qp = [];
  for (let k = 0; k < 3; k++) {
    let last = 0;
    list.forEach((v, i) => {
      const q = Math.round(((m.P[v * 3 + k] - lo[k]) / size) * Q);
      pos[k * n + i] = zig(q - last);
      last = q;
      qp[i * 3 + k] = lo[k] + (q / Q) * size;
    });
  }
  const pv = [0, 0];
  list.forEach((v, i) => {
    const o = oct(m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]);
    nr[i] = (o[0] - pv[0]) & 255;
    nr[n + i] = (o[1] - pv[1]) & 255;
    pv[0] = o[0];
    pv[1] = o[1];
    ao[i] = Math.round((m.AO[v] * 255) / 16) * 16 > 255 ? 255 : Math.round((m.AO[v] * 255) / 16) * 16;
    ti[i] = Math.round((m.T[v] * 255) / 8) * 8 > 255 ? 255 : Math.round((m.T[v] * 255) / 8) * 8;
    ar[i] = m.A[v];
  });
  let top = 0;
  const ix = new Uint16Array(F.length);
  F.forEach((v, i) => {
    ix[i] = top - v;
    if (v === top) top++;
  });
  return {
    qp,
    entry: {
      name: p.name,
      slot: m.slot,
      parts: m.parts,
      bind: m.bind,
      print: m.print,
      meta: m.meta,
      n,
      t: F.length / 3,
      lo,
      size,
      Q,
      at: [put(planes(pos)), put(nr), put(ao), put(ti), put(ar), put(planes(ix))],
    },
  };
}
export async function pack(PIECES, cache, out) {
  const { covers } = await import('./parts/index.js');
  const head = { pieces: [], covers: [] },
    chunks = [];
  let at = 0;
  const put = (b) => {
    b = Buffer.from(b.buffer ?? b, b.byteOffset ?? 0, b.byteLength ?? b.length);
    chunks.push(b);
    at += b.length;
    return at - b.length;
  };
  const all = {};
  for (const p of PIECES) {
    const { qp, entry } = encode(p, cache, put);
    all[p.name] = { p, qp, n: entry.n };
    head.pieces.push(entry);
  }
  // who hides what: corners far enough inside something worn over them are never drawn, so they can never poke through
  for (const a of PIECES) {
    if (!a.cover) continue;
    for (const b of PIECES) {
      if (!covers(a, b)) continue;
      const { qp, n } = all[b.name],
        bits = new Uint8Array(Math.ceil(n / 8));
      let c = 0;
      for (let i = 0; i < n; i++)
        if (a.cover(qp[i * 3], qp[i * 3 + 1], qp[i * 3 + 2], b)) (bits[i >> 3] |= 1 << (i & 7)), c++;
      if (c) head.covers.push({ by: a.name, of: b.name, at: put(bits) });
    }
  }
  const r = relief();
  const flat = (t) => ({ ...t, data: undefined, noses: undefined, at: put(t.data) });
  head.relief = { ...flat(r), noses: Object.fromEntries(Object.entries(r.noses).map(([k, t]) => [k, flat(t)])) };
  const h = Buffer.from(JSON.stringify(head)),
    L = Buffer.alloc(4);
  L.writeUInt32LE(h.length);
  const raw = Buffer.concat([L, h, ...chunks]),
    z = zlib.deflateRawSync(raw, { level: 9 });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'people.bin'), z);
  console.log(
    `people.bin: ${head.pieces.length} pieces, ${(z.length / 1024).toFixed(0)} KB (${(raw.length / 1024).toFixed(0)} KB unpacked)`,
  );
}

/** put the named pieces into the file that is there, new or in place of their old selves. Everything else stays as it is */
export async function add(PIECES, names, cache, out) {
  const { covers } = await import('./parts/index.js'),
    { open } = await import('../../game/js/body/store.js'),
    file = path.join(out, 'people.bin'),
    raw = zlib.inflateRawSync(fs.readFileSync(file)),
    hl = raw.readUInt32LE(0),
    head = JSON.parse(raw.subarray(4, 4 + hl).toString()),
    data = raw.subarray(4 + hl),
    have = open(new Uint8Array(raw)).pieces,
    chunks = [];
  let at = 0;
  const put = (b) => {
    b = Buffer.from(b.buffer ?? b, b.byteOffset ?? 0, b.byteLength ?? b.length);
    chunks.push(b);
    at += b.length;
    return at - b.length;
  };
  // everything that stays, moved up over whatever goes
  const move = (from, len) => put(data.subarray(from, from + len)),
    kept = head.pieces.filter((h) => !names.includes(h.name));
  for (const h of kept) {
    const L = [h.n * 6, h.n * 2, h.n, h.n, h.n, h.t * 6];
    h.at = h.at.map((a, i) => move(a, L[i]));
  }
  const n = Object.fromEntries(kept.map((h) => [h.name, h.n]));
  head.covers = head.covers.filter((c) => !names.includes(c.by) && !names.includes(c.of));
  for (const c of head.covers) c.at = move(c.at, Math.ceil(n[c.of] / 8));
  for (const t of [head.relief, ...Object.values(head.relief.noses || {})]) t.at = move(t.at, t.nx * t.ny * 2);
  const made = {};
  for (const name of names) {
    const { qp, entry } = encode(
      PIECES.find((p) => p.name === name),
      cache,
      put,
    );
    made[name] = { qp, n: entry.n };
    kept.push(entry);
  }
  head.pieces = kept;
  for (const a of PIECES) {
    if (!a.cover) continue;
    for (const b of PIECES) {
      if (!(names.includes(a.name) || names.includes(b.name)) || !covers(a, b)) continue;
      // a hand is packed for one side only
      const P = made[b.name]?.qp || have[b.name]?.P,
        count = made[b.name]?.n || n[b.name];
      if (!P) continue;
      const bits = new Uint8Array(Math.ceil(count / 8));
      let c = 0;
      for (let i = 0; i < count; i++)
        if (a.cover(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], b)) (bits[i >> 3] |= 1 << (i & 7)), c++;
      if (c) head.covers.push({ by: a.name, of: b.name, at: put(bits) });
    }
  }
  const h = Buffer.from(JSON.stringify(head)),
    L = Buffer.alloc(4);
  L.writeUInt32LE(h.length);
  const z = zlib.deflateRawSync(Buffer.concat([L, h, ...chunks]), { level: 9 });
  fs.writeFileSync(file, z);
  console.log(`people.bin: ${head.pieces.length} pieces, ${(z.length / 1024).toFixed(0)} KB, added ${names.join(' ')}`);
}
