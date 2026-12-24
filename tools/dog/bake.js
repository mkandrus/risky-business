// Sculpt the dogs and write game/data/dogs.bin:   node tools/dog/bake.js [ichi] [luna] [--quick]
// --quick is coarse and writes no game file: only the picture (tools/dog/view.js) uses it. Finished dogs wait in previews/dog-cache.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { sculpt } from '../body/mesh.js';
import { bone, smax } from '../body/sdf.js';
import { BONES, DOGS } from './clay.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const CACHE = path.join(root, 'previews/dog-cache');
/** every colour a dog can have, in the order of the file. What each one looks like is in game/js/dogs/looks.js */
export const PARTS = [
  'base',
  'one',
  'two',
  'inner',
  'eye',
  'glint',
  'nose',
  'tongue',
  'inside',
  'lid',
  'strap',
  'patch',
  'curl',
  'collar',
  'iris',
  'light',
  'deep',
  'shine',
];
const I = Object.fromEntries(BONES.map((b, i) => [b, i]));
/** colours that fade: a corner says how far along it is, looks.js has the colours from the strongest to the faintest */
export const RAMPS = ['mouth', 'ear', 'tear'];
/** the colour of a corner, as a word: for the pictures outside the game, where a fade goes in steps */
export const tint = (look, a) =>
  a < 64
    ? look[PARTS[a]]
    : look[RAMPS[(a >> 6) - 1]].at(Math.round(((a & 63) / 63) * (look[RAMPS[(a >> 6) - 1]].length - 1)));
const faded = (name, t) => 64 + RAMPS.indexOf(name) * 64 + Math.round(Math.min(1, Math.max(0, t)) * 63);
/** which bones a corner of the coat follows: the nearest few, each as thick as it is there */
function weigh({ J, hold }) {
  const seg = [],
    add = (b, p, q, r) => seg.push({ b: I[b], f: bone(p, q, r), side: b.match(/^(?:[FH]|ear)([LR])/)?.[1] });
  add('hips', [0, J.hips[1], J.hips[2] - 0.04], J.hips, 0.065);
  add('waist', J.waist, J.waist.with(2, J.waist[2] + 0.001), 0.075);
  add('chest', J.chest, [0, J.chest[1], J.chest[2] + 0.04], 0.08);
  add('neck', J.neck, [0, (J.neck[1] + J.head[1]) / 2, (J.neck[2] + J.head[2]) / 2], 0.05);
  add('head', J.head, [0, J.head[1], J.head[2] + 0.1], 0.062);
  ['tail', 'tail2', 'tail3', 'tail4', 'end'].forEach((a, i, t) => t[i + 1] && add(a, J[a], J[t[i + 1]], 0.025));
  for (const s of 'LR') {
    const e = J['ear' + s],
      t = J['ear' + s + '2'];
    add('ear' + s, e, t, 0.024);
    add(
      `ear${s}2`,
      t,
      t.map((v, k) => v + (v - e[k]) * 1.2),
      0.026,
    );
    for (const g of 'FH') {
      const n = g + s,
        [a, b, c, q] = [...'abcd'].map((k) => J[n + k]);
      add(
        n + 'a',
        // the shoulder stays with the chest, so the harness keeps its line in a gallop
        a.map((v, k) => v + (b[k] - v) * (g === 'F' ? 0.6 : 0.35)),
        b,
        0.034,
      );
      add(n + 'b', b, c, 0.026);
      add(n + 'c', c, q, 0.024);
      add(n + 'd', q, [q[0], 0.012, q[2] + 0.03], 0.026);
    }
  }
  // high up on a leg the trunk counts more: the harness keeps its line, and the coat does not tear when a leg reaches out
  const above = Object.fromEntries(
    ['FL', 'FR', 'HL', 'HR'].map((n) => [
      I[n + 'a'],
      [J[n + 'b'][1] + (J[n + 'a'][1] - J[n + 'b'][1]) * 0.25, n[0] === 'F' ? 0.8 : 0.35],
    ]),
  );
  return (x, y, z, only) => {
    if (only) return [[I[only], 1]];
    const w = [];
    for (const g of seg) {
      if (g.side && (g.side === 'L') !== x > 0 && Math.abs(x) > 0.004) continue;
      const u = above[g.b];
      w.push([g.b, Math.max(0, g.f(x, y, z)) + (u ? Math.max(0, y - u[0]) * u[1] : 0)]);
    }
    // shares that add up to one
    const share = (list) => {
        const near = Math.min(...list.map((q) => q[1])),
          e = list.map(([b, v]) => [b, Math.exp(-(((v - near) / 0.012) ** 1.4))]),
          t = e.reduce((s, q) => s + q[1], 0);
        return e.map(([b, v]) => [b, v / t]);
      },
      // hold: how far this place is tied to chest and waist alone, whatever the legs and the neck do
      h = hold ? hold(x, y, z) : 0,
      sum = new Map();
    for (const [b, v] of share(w)) sum.set(b, v * (1 - h));
    if (h > 0)
      for (const [b, v] of share(w.filter(([b]) => b === I.chest || b === I.waist))) sum.set(b, sum.get(b) + v * h);
    const o = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4),
      t = o.reduce((s, q) => s + q[1], 0);
    return o.map(([b, v]) => [b, v / t]);
  };
}
/** a round thing with few corners. pole: which way its top looks. cap: only the part above this height of it, -1..1 */
function round(at, r, { n = 14, m = 9, pole = [0, 0, 1], cap = -1 } = {}) {
  const o = { P: [], N: [], F: [] },
    l = Math.hypot(...pole),
    w = pole.map((v) => v / l),
    h = Math.hypot(w[0], w[2]) || 1,
    u = [w[2] / h, 0, -w[0] / h],
    v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  for (let j = 0; j <= m; j++) {
    const a = (j / m) * Math.acos(cap),
      c = Math.cos(a),
      s = Math.sin(a);
    for (let i = 0; i <= n; i++) {
      const b = (i / n) * Math.PI * 2,
        k = [0, 1, 2].map((q) => w[q] * c + (u[q] * Math.cos(b) + v[q] * Math.sin(b)) * s),
        g = k.map((q, d) => q / r[d]),
        e = Math.hypot(...g);
      o.P.push(...k.map((q, d) => at[d] + q * r[d]));
      o.N.push(...g.map((q) => q / e));
      if (i < n && j < m) {
        const t = j * (n + 1) + i;
        o.F.push(t, t + n + 1, t + 1, t + 1, t + n + 1, t + n + 2);
      }
    }
  }
  return o;
}
/** the closed lid over an eye: from its edge, a little below the middle and a little lower on the outside, up over the eye and back into the
 * head. Its bone turns it about the line between its two ends. LID is in the file, for game/js/dogs/body.js */
const LID = { edge: -0.36, roll: 0.16, size: [1.2, 1.18, 1.24] };
function lid(at, r, s, out, from, to, m, k = () => 1) {
  const o = { P: [], N: [], F: [] },
    [c, d, e, f] = [Math.cos(out), Math.sin(out) * s, Math.cos(LID.roll), Math.sin(LID.roll) * s],
    u = [c * e, -f, -d * e],
    w = [c * f, e, -d * f],
    n = 16;
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI,
        b = from(a) + (to(a) - from(a)) * (j / m),
        q = [d, 0, c].map((v, l) => u[l] * Math.cos(a) + (v * Math.cos(b) + w[l] * Math.sin(b)) * Math.sin(a)),
        g = q.map((v, l) => v / r[l]),
        h = Math.hypot(...g);
      o.P.push(...q.map((v, l) => at[l] + v * r[l] * k(a)));
      o.N.push(...g.map((v) => v / h));
      if (i < n && j < m) {
        const t = j * (n + 1) + i;
        o.F.push(t, t + n + 1, t + 1, t + 1, t + n + 1, t + n + 2);
      }
    }
  return o;
}
/** one dog, whole: every corner with its colour and its bones */
export function make(d, quick) {
  const out = { P: [], N: [], AO: [], A: [], F: [], J: [], K: [] },
    w = weigh(d),
    put = (m, part, only, at) => {
      const o = out.P.length / 3,
        n = m.P.length / 3;
      for (let i = 0; i < n; i++) {
        const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]],
          q = w(...(at || p), only);
        out.P.push(...p);
        out.N.push(m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]);
        out.AO.push(m.AO ? m.AO[i] : 1);
        const c = typeof part === 'function' ? part(i) : part;
        out.A.push(typeof c === 'number' ? c : PARTS.indexOf(c));
        for (let k = 0; k < 4; k++) out.J.push(q[k]?.[0] || 0), out.K.push(q[k]?.[1] || 0);
      }
      for (const i of m.F) out.F.push(o + i);
    },
    ids = ['base', ...new Set(d.areas.map((a) => a.id))],
    go = (name, f, o) => sculpt(f, { ...o, name: d.id + name, cell: o.cell * (quick ? 1.6 : 1) }),
    // a bone pressed flat about its own middle
    press = (q) => {
      const f = bone(q.a, q.b, q.r[0], q.r[1]);
      return (x, y, z) => f(x, q.a[1] + (y - q.a[1]) / q.flat, z) * q.flat;
    },
    around = (q, r) => [
      [-r, q.a[1] - r, q.a[2] - r],
      [r, q.a[1] + r, q.b[2] + r],
    ];
  const coat = go('', d.f, {
    box: d.box,
    cell: d.cell || 0.0042,
    tris: quick ? 5200 : d.tris || 7600,
    aoR: 0.05,
    ...(d.nf && { nf: d.nf, mixN: d.flat }),
    areas: d.areas.map((a) => ({ ...a, id: ids.indexOf(a.id) })),
    weight: d.care,
  });
  // the light falls on a paw as on the leg above it: a low sun would put the top of every paw in shade, and they would look like socks
  for (let i = 0; i < coat.P.length; i += 3) {
    const [x, y, z] = coat.P.slice(i, i + 3),
      t = Math.min(1, Math.max(0, (d.paws - y) / (d.paws * 0.3)));
    if (t <= 0) continue;
    const c = d.J[(z > -0.05 ? 'F' : 'H') + (x > 0 ? 'L' : 'R') + 'd'],
      l = Math.hypot(x - c[0], z - c[2]) || 1,
      n = [(x - c[0]) / l, 0, (z - c[2]) / l].map((v, k) => coat.N[i + k] * (1 - t) + v * t),
      m = Math.hypot(...n) || 1;
    n.forEach((v, k) => (coat.N[i + k] = v / m));
  }
  put(coat, (i) => {
    const id = ids[coat.A[i]];
    return d.fades?.[id] ? faded(id, d.fades[id](...coat.P.slice(i * 3, i * 3 + 3))) : id;
  });
  // the lower jaw is its own piece, dark inside
  const chin = press(d.jaw),
    top = d.jaw.a[1],
    jaw = go(' jaw', (x, y, z) => smax(chin(x, y, z), y - top - 0.006, 0.003), {
      box: around(d.jaw, 0.045),
      cell: 0.0018,
      tris: 420,
      areas: [{ id: 1, f: (x, y) => top + 0.0045 - y }],
    });
  put(jaw, (i) => (jaw.A[i] ? 'inside' : d.jaw.part), 'jaw');
  put(go(' tongue', press(d.tongue), { box: around(d.tongue, 0.03), cell: 0.0018, tris: 180 }), 'tongue', 'tongue');
  // the hair that stands off
  for (const l of d.locks?.() || []) put(l.mesh, l.part, l.only, l.at);
  // eyes and nose sit on the clay, wherever it is: in from outside until it is there, then a little deeper
  const rest = (at, way, deep) => {
    let s = 0.08;
    for (let i = 0, g = 1; i < 200 && g > 1e-4; i++) s -= (g = d.f(...at.map((v, k) => v + way[k] * s))) * 0.7;
    return at.map((v, k) => v + way[k] * (s - deep));
  };
  put(round(rest(d.nose.at, [0, 0.2, 0.98], 0.003), d.nose.r, { n: 18, m: 9 }), 'nose', 'head');
  if (d.nose.shine) {
    const [x, y, z] = rest(d.nose.at, [0, 0.2, 0.98], 0.003),
      [a, b, c] = d.nose.r;
    put(
      round([x - a * 0.12, y + b * 0.5, z + c * 0.78], [a * 0.36, b * 0.17, c * 0.12], { n: 12, m: 5 }),
      d.nose.shine,
      'head',
    );
  }
  const e = d.eye;
  for (const s of [1, -1]) {
    const way = [Math.sin(e.out) * s, 0.02, Math.cos(e.out)],
      at = rest([e.at[0] * s, e.at[1], e.at[2]], way, e.r[2] * (e.deep ?? 0.12)),
      shine = e.bare
        ? [at[0] + way[0] * e.r[2] * 1.12 - 0.0034, at[1] + e.r[1] * 0.12, at[2] + way[2] * e.r[2] * 1.12]
        : [at[0] + way[0] * e.r[2] * 0.94 - 0.0035, at[1] + e.r[1] * 0.28, at[2] + way[2] * e.r[2] * 0.94];
    const side = s > 0 ? 'L' : 'R',
      R = e.r.map((v, k) => v * LID.size[k]);
    out.eye = R;
    d.J['lid' + side] = d.J['fold' + side] = at;
    // shutting, the eye itself gets flat towards the edge of the lid
    d.J['eye' + side] = [at[0], at[1] + Math.sin(LID.edge) * R[1], at[2]];
    put(round(at, e.r, { n: 20, m: 10, pole: way }), 'eye', 'eye' + side);
    if (e.iris) {
      // a brown ring with the dark in the middle, each a little further out than the one before
      const out = (k) => at.map((v, q) => v + way[q] * e.r[2] * k);
      put(
        round(out(0.14), [e.r[0] * 0.9, e.r[1] * 0.9, e.r[2] * 0.92], { n: 20, m: 6, pole: way, cap: 0.3 }),
        'iris',
        'eye' + side,
      );
      put(
        round(out(0.3), [e.r[0] * 0.69, e.r[1] * 0.69, e.r[2] * 0.86], { n: 16, m: 5, pole: way, cap: 0.05 }),
        'eye',
        'eye' + side,
      );
    }
    put(
      round(shine, e.small ? [0.0021, 0.0023, 0.002] : [0.0032, 0.0036, 0.003], { n: 10, m: 5 }),
      'glint',
      'eye' + side,
    );
    // the lid as it is when she looks about: rolled up and back into the head. It sinks away as the eye closes
    const r = e.r.map((v) => v * (e.iris ? 1.3 : 1.25));
    if (!e.bare) put(round(at, r, { pole: [way[0], 0.5, -0.86], cap: e.iris ? 0.2 : 0.31 }), 'lid', 'fold' + side);
    // and the one that closes: in the colour and the light of the fur it lies in, with a dark edge
    const shut = lid(
        at,
        R,
        s,
        e.out,
        () => LID.edge,
        () => 2.35,
        9,
      ),
      fur = d.nf || d.f,
      h = 0.004;
    for (let i = 0; i < shut.P.length; i += 3) {
      const p = shut.P.slice(i, i + 3).map((v, k) => v + (at[k] - v) * 0.4),
        n = [0, 1, 2].map((k) => fur(...p.with(k, p[k] + h)) - fur(...p.with(k, p[k] - h))),
        l = Math.hypot(...n) || 1;
      n.forEach((v, k) => (shut.N[i + k] = v / l));
    }
    put(shut, (i) => (e.fur ? faded(e.fur, d.fades[e.fur](...shut.P.slice(i * 3, i * 3 + 3))) : 'base'), 'lid' + side);
    const thick = (a) => 0.02 + 0.13 * Math.sin(a) ** 0.6;
    put(
      lid(
        at,
        R,
        s,
        e.out,
        (a) => LID.edge - thick(a),
        (a) => LID.edge + thick(a),
        2,
        () => 1.02,
      ),
      'eye',
      'lid' + side,
    );
  }
  return { id: d.id, joints: d.J, lid: { r: out.eye, out: e.out, ...LID }, ...out };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    quick = args.includes('--quick'),
    names = args.filter((a) => a[0] !== '-');
  fs.mkdirSync(CACHE, { recursive: true });
  const heads = BONES.flatMap((b, i) => (/^(head|jaw|tongue|lid|fold|eye|ear)/.test(b) ? [i] : []));
  for (const dog of DOGS)
    if (!names.length || names.includes(dog.name)) {
      const m = { ...make(dog(), quick), heads };
      fs.writeFileSync(path.join(CACHE, m.id + '.json'), JSON.stringify(m));
    }
  if (!quick) {
    // numbers as bytes, squeezed: positions in steps of a tenth of a millimetre. Everything starts at a multiple of four
    const chunks = [],
      four = (n) => Buffer.alloc((4 - (n % 4)) % 4),
      step = (v) => Math.min(255, Math.round((v * 255) / 8) * 8);
    let at = 0;
    const put = (a) => {
        const b = Buffer.from(a.buffer),
          p = four(b.length),
          o = at;
        chunks.push(b, p);
        at += b.length + p.length;
        return [o, a.length];
      },
      dogs = DOGS.map((d) => {
        const m = JSON.parse(fs.readFileSync(path.join(CACHE, d.name + '.json')));
        return {
          id: m.id,
          joints: m.joints,
          lid: m.lid,
          P: put(Int16Array.from(m.P, (v) => Math.round(v * 1e4))),
          F: put(Uint16Array.from(m.F)),
          N: put(Int8Array.from(m.N, (v) => Math.round(v * 127))),
          AO: put(Uint8Array.from(m.AO, step)),
          A: put(Uint8Array.from(m.A)),
          J: put(Uint8Array.from(m.J)),
          K: put(Uint8Array.from(m.K, (v) => Math.round(v * 255))),
        };
      }),
      h = Buffer.from(JSON.stringify({ bones: BONES, parts: PARTS, ramps: RAMPS, dogs })),
      l = Buffer.alloc(4);
    l.writeUInt32LE(h.length);
    const z = zlib.deflateRawSync(Buffer.concat([l, h, four(4 + h.length), ...chunks]), { level: 9 });
    fs.writeFileSync(path.join(root, 'game/data/dogs.bin'), z);
    console.log(`dogs.bin ${(z.length / 1024).toFixed(0)} KB`);
  }
}
