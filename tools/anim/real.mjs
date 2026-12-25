// The real body (tools/body, game/data/body/people.bin) in a film strip, moved by the animator, without a browser.
import { Sheet, hex } from '../body/raster.js';
import { Person, fromPack } from '../body/view.js';
import { skin } from '../body/pose.js';
import { BONES, INDEX } from '../../game/js/anim/skeleton.js';
import { build, HELPERS, share } from '../../game/js/body/rig.js';
import { LOOKS, sizeOf } from '../../game/js/body/wardrobe.js';
import { Sheet as Small } from './soft.mjs';
let S = null;
const people = {};
export const person = (id) => (people[id] ||= new Person((S ||= fromPack()), LOOKS[id] || LOOKS.you));
/** learn the looks of p01 to p12, where this branch has them */
/** what the animator has to know about somebody's body: the same as the game gives it */
export const suitOf = (id) => {
  const look = person(id).a.look;
  return { size: sizeOf(look), head: look.head, rest: build(look)?.rest };
};
export const cast = async (ids) => {
  for (const id of ids)
    try {
      LOOKS[id] = (await import(`../../game/js/cast/${id}.js`)).default.look;
    } catch {
      console.log('no look for', id);
    }
};
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055),
  mul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
/** where every joint of the sculpted body is, from the animator's skeleton, standing in the world */
function joints(rig, [x, y, z, face], look) {
  const R = [0, Math.sin(face / 2), 0, Math.cos(face / 2)],
    s = Math.sin(face),
    c = Math.cos(face),
    out = (p) => [x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c],
    own = build(look)?.rest || BONES.map((b) => b.at),
    J = BONES.map((b, i) => ({ q: mul(R, rig.wq[i]), p: out(rig.wp[i]), o: own[i] })),
    big = look.head ?? 1;
  // a child's larger head grows from the neck, and what is on it with it
  if (big !== 1)
    BONES.forEach((b, i) => {
      if (b.name !== 'head' && J[INDEX[b.parent]]?.s === undefined) return;
      J[i].s = big;
      if (b.name !== 'head') J[i].p = J[i].p.map((v, k) => J[INDEX.head].p[k] + (v - J[INDEX.head].p[k]) * big);
    });
  rig.turned ||= HELPERS.map(() => ({}));
  HELPERS.forEach((h, n) => {
    const i = INDEX[h.child];
    J.push({ q: mul(J[INDEX[h.parent]].q, share([], rig.lq[i], h, rig.turned[n])), p: J[i].p, o: own[i] });
  });
  return J;
}
/** the meshes of one person, now. face: { mood, amount, gaze: [x, y], blink } */
export function meshes(id, rig, root, face = {}) {
  const w = person(id),
    look = w.a.look,
    J = joints(rig, root, look),
    drop = build(look)?.drop || 0,
    out = [];
  for (const k of ['skin', 'cloth', 'hair']) {
    const m = w.a[k];
    if (m)
      out.push({
        ...skin(m, J),
        C: (m.srgb ||= Float32Array.from(m.C, gam)),
        kind: k,
        tex: k === 'cloth' ? w.tex : null,
      });
  }
  const f = w.face;
  f.set(face.mood || 'neutral', face.amount ?? 1);
  f.look(...(face.gaze || [0, 0]));
  f.blink(face.blink || 0);
  f.update();
  const n = f.P.length / 3,
    j = new Uint8Array(n * 4),
    k = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) (j[i * 4] = INDEX.head), (k[i * 4] = 1);
  out.push({
    ...skin({ P: drop ? f.P.map((v, i) => (i % 3 === 1 ? v - drop : v)) : f.P, N: f.N, J: j, K: k, F: f.F }, J),
    C: Float32Array.from(f.C, gam),
    late: 1,
    both: 1,
    kind: 'face',
  });
  return out;
}
export function ball(at, r) {
  const m = { P: [], N: [], C: [], F: [], kind: 'ball', both: 1 },
    n = 16;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) {
      const u = (i / n) * Math.PI,
        v = (j / n) * Math.PI * 2,
        k = [Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v)];
      m.P.push(...k.map((e, h) => at[h] + e * r));
      m.N.push(...k);
      m.C.push(...(Math.sin(k[1] * 7) > 0 ? [0.95, 0.33, 0.17] : [1, 0.76, 0.24]));
      if (i < n && j < n) {
        const o = i * (n + 1) + j;
        m.F.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1);
      }
    }
  return m;
}
const quad = (m, a, b, c, d, n, col) => {
  const o = m.P.length / 3;
  for (const p of [a, b, c, d]) m.P.push(...p), m.N.push(...n), m.C.push(...col);
  m.F.push(o, o + 1, o + 2, o, o + 2, o + 3);
};
/** a paved floor round (x, z), and boxes [x0, y0, z0, x1, y1, z1] */
export function place(x, z, boxes = [], R = 1.9) {
  const m = { P: [], N: [], C: [], F: [], kind: 'floor', both: 1 },
    t = 0.5;
  for (let i = Math.floor((x - R) / t); i < (x + R) / t; i++)
    for (let j = Math.floor((z - R) / t); j < (z + R) / t; j++)
      if (Math.hypot((i + 0.5) * t - x, (j + 0.5) * t - z) < R)
        quad(
          m,
          [i * t, 0, j * t],
          [i * t, 0, j * t + t],
          [i * t + t, 0, j * t + t],
          [i * t + t, 0, j * t],
          [0, 1, 0],
          (i + j) & 1 ? [0.62, 0.58, 0.52] : [0.57, 0.53, 0.48],
        );
  for (const [x0, y0, z0, x1, y1, z1] of boxes) {
    const c = [0.55, 0.5, 0.66];
    quad(m, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], c);
    quad(m, [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1], c);
    quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c);
    quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], c);
    quad(m, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], c);
  }
  return m;
}
/** the same calls as the strip in soft.mjs, drawn with the real body */
export class Film {
  constructor(cols, rows, w, h) {
    this.s = new Sheet(cols * w, rows * h, '#7f8a86');
    Object.assign(this, { cols, w, h, note: new Small(cols, rows, w, h) });
  }
  cell(i, meshes, at, yaw, size, pitch = 0.1, label) {
    const X = (i % this.cols) * this.w,
      Y = Math.floor(i / this.cols) * this.h,
      dist = 6;
    this.s.draw([X, Y, this.w, this.h], meshes, {
      at,
      yaw,
      pitch,
      dist,
      fov: (2 * Math.atan(size / 2 / dist) * 180) / Math.PI,
      mid: [at[0], 0.85 + at[1] - 0.95, at[2]],
      ext: 1.7,
    });
    if (label === undefined) return;
    // letters come from the small sheet
    const n = this.note;
    n.cell(i, [0, 0, 0], 0);
    n.text(label);
    for (let y = 2; y < 14; y++)
      for (let x = 2; x < this.w - 2; x++) {
        const k = ((Y + y) * n.W + X + x) * 3;
        if (n.px[k] > 150) for (let c = 0; c < 3; c++) this.s.px[k + c] = 255;
      }
  }
  save(f) {
    this.s.save(f);
    console.log('saved ' + f);
  }
}
void hex;
