// Contact sheets of the mannequin without a browser: a tiny triangle painter that writes PNGs. For judging motion quickly.
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { mannequin, normals, COLORS } from '../../game/js/anim/shape.js';
import { BODY, NB } from '../../game/js/anim/rig.js';
import { qrot, v3 } from '../../game/js/anim/math.js';
const crc = (() => {
  const t = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  return (b) => {
    let c = 0xffffffff;
    for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
})();
export function png(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (t, d) => {
      const o = Buffer.alloc(12 + d.length);
      o.writeUInt32BE(d.length, 0);
      o.write(t, 4);
      d.copy(o, 8);
      o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length);
      return o;
    },
    head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', head),
      chunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const SHADE = [0.62, 0.5, 0.72]; // shadows go plum, not grey
export class Sheet {
  constructor(cols, rows, w = 200, h = 270, bg = [58, 62, 52]) {
    Object.assign(this, { cols, rows, w, h, W: cols * w, H: rows * h, bg });
    this.px = Buffer.alloc(this.W * this.H * 3);
    this.z = new Float32Array(this.W * this.H).fill(1e9);
    for (let i = 0; i < this.px.length; i++) this.px[i] = bg[i % 3];
  }
  /** choose a cell and a camera. at: what it looks at, ang: from which side (0 is from the front of world +z), size: metres tall */
  cell(i, at, ang, size = 2.1, pitch = 0.08) {
    this.cx = (i % this.cols) * this.w;
    this.cy = Math.floor(i / this.cols) * this.h;
    this.at = at;
    this.k = this.h / size;
    const s = Math.sin(ang),
      c = Math.cos(ang),
      sp = Math.sin(pitch),
      cp = Math.cos(pitch);
    // right, up, towards the viewer
    this.r = [c, 0, -s];
    this.f = [s * cp, sp, c * cp];
    this.u = [-s * sp, cp, -c * sp];
    // borders
    for (let y = 0; y < this.h; y++) this.dot(0, y, [40, 42, 36]);
    for (let x = 0; x < this.w; x++) this.dot(x, 0, [40, 42, 36]);
  }
  dot(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = ((this.cy + y) * this.W + this.cx + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }
  to(p) {
    const x = p[0] - this.at[0],
      y = p[1] - this.at[1],
      z = p[2] - this.at[2];
    return [
      this.w / 2 + (x * this.r[0] + y * this.r[1] + z * this.r[2]) * this.k,
      this.h / 2 - (x * this.u[0] + y * this.u[1] + z * this.u[2]) * this.k,
      -(x * this.f[0] + y * this.f[1] + z * this.f[2]),
    ];
  }
  tri(a, b, c, col) {
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
      x1 = Math.min(this.w - 1, Math.ceil(Math.max(a[0], b[0], c[0]))),
      y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
      y1 = Math.min(this.h - 1, Math.ceil(Math.max(a[1], b[1], c[1]))),
      D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(D) < 1e-9) return;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((b[1] - c[1]) * (x + 0.5 - c[0]) + (c[0] - b[0]) * (y + 0.5 - c[1])) / D,
          v = ((c[1] - a[1]) * (x + 0.5 - c[0]) + (a[0] - c[0]) * (y + 0.5 - c[1])) / D,
          w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const z = u * a[2] + v * b[2] + w * c[2],
          i = (this.cy + y) * this.W + this.cx + x;
        if (z >= this.z[i]) continue;
        this.z[i] = z;
        this.px[i * 3] = col[0];
        this.px[i * 3 + 1] = col[1];
        this.px[i * 3 + 2] = col[2];
      }
  }
  line(p, q, col, over) {
    const a = this.to(p),
      b = this.to(q),
      n = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))) + 1;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = Math.round(a[0] + (b[0] - a[0]) * t),
        y = Math.round(a[1] + (b[1] - a[1]) * t),
        z = a[2] + (b[2] - a[2]) * t;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
      const j = (this.cy + y) * this.W + this.cx + x;
      if (!over && z >= this.z[j]) continue;
      this.dot(x, y, col);
    }
  }
  ball(p, r, col) {
    const a = this.to(p),
      R = r * this.k;
    for (let y = -Math.ceil(R); y <= R; y++)
      for (let x = -Math.ceil(R); x <= R; x++) {
        if (x * x + y * y > R * R) continue;
        const X = Math.round(a[0] + x),
          Y = Math.round(a[1] + y);
        if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
        const j = (this.cy + Y) * this.W + this.cx + X,
          z = a[2] - Math.sqrt(Math.max(0, R * R - x * x - y * y)) / this.k;
        if (z >= this.z[j]) continue;
        this.z[j] = z;
        this.dot(X, Y, x + y < 0 ? col : col.map((v) => v * 0.72));
      }
  }
  box(lo, hi, col) {
    const P = (i) => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]],
      F = [
        [0, 1, 3, 2, 0.8],
        [4, 5, 7, 6, 0.9],
        [0, 1, 5, 4, 0.6],
        [2, 3, 7, 6, 1.1],
        [0, 2, 6, 4, 0.7],
        [1, 3, 7, 5, 0.75],
      ];
    for (const [a, b, c, d, k] of F) {
      const C = col.map((v) => Math.min(255, v * k)),
        [A, B, D, E] = [a, b, c, d].map((i) => this.to(P(i)));
      this.tri(A, B, D, C);
      this.tri(A, D, E, C);
    }
  }
  floor(y = 0, step = 0.5, n = 6) {
    const cx = Math.round(this.at[0] / step) * step,
      cz = Math.round(this.at[2] / step) * step;
    for (let i = -n; i <= n; i++) {
      this.line([cx + i * step, y, cz - n * step], [cx + i * step, y, cz + n * step], [88, 92, 76]);
      this.line([cx - n * step, y, cz + i * step], [cx + n * step, y, cz + i * step], [88, 92, 76]);
    }
  }
  text(s, x = 5, y = 5, c = [230, 225, 200], k = 2) {
    for (const ch of String(s).toUpperCase()) {
      const g = FONT[ch];
      if (g)
        for (let i = 0; i < 15; i++)
          if (g[i] === '#')
            for (let q = 0; q < k * k; q++)
              this.dot(x + (i % 3) * k + (q % k), y + Math.floor(i / 3) * k + Math.floor(q / k), c);
      x += 4 * k;
    }
  }
  /** body: { shape, col } from bodyOf(). rig: an animator's rig. root: [x, y, z, face] */
  person(body, rig, root) {
    const { pos, idx, bone, wt, part } = body.shape,
      n = pos.length / 3,
      P = (body.P ||= new Float32Array(pos.length)),
      s = Math.sin(root[3]),
      c = Math.cos(root[3]),
      a = v3(),
      o = v3();
    for (let i = 0; i < n; i++) {
      let x = 0,
        y = 0,
        z = 0;
      for (let k = 0; k < 2; k++) {
        const b = bone[i * 2 + k],
          w = wt[i * 2 + k];
        if (!w) continue;
        for (let j = 0; j < 3; j++) a[j] = pos[i * 3 + j] - BODY.rest[b][j];
        qrot(o, rig.wq[b], a);
        x += (o[0] + rig.wp[b][0]) * w;
        y += (o[1] + rig.wp[b][1]) * w;
        z += (o[2] + rig.wp[b][2]) * w;
      }
      P[i * 3] = root[0] + x * c + z * s;
      P[i * 3 + 1] = root[1] + y;
      P[i * 3 + 2] = root[2] - x * s + z * c;
    }
    const N = normals(P, idx),
      L = [0.45 * this.r[0] + 0.5 * this.f[0], 0.7, 0.45 * this.r[2] + 0.5 * this.f[2]],
      T = Array.from({ length: n }, (_, i) => this.to([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]));
    for (let i = 0; i < idx.length; i += 3) {
      const q = [idx[i], idx[i + 1], idx[i + 2]],
        l = q.reduce((v, j) => v + N[j * 3] * L[0] + N[j * 3 + 1] * L[1] + N[j * 3 + 2] * L[2], 0) / 3,
        name = part[q[0]];
      let col = body.col[name];
      if (body.side && bone[q[0] * 2] in body.side)
        col = col.map((v, j) => v * 0.55 + body.side[bone[q[0] * 2]][j] * 0.45);
      this.tri(T[q[0]], T[q[1]], T[q[2]], l > 0.28 ? col : col.map((v, j) => v * SHADE[j]));
    }
  }
  save(f) {
    png(f, this.W, this.H, this.px);
    console.log('saved ' + f);
  }
}
import { BONES } from '../../game/js/anim/skeleton.js';
/** tint: colour the left limbs cool and the right limbs warm, so that crossing limbs can be told apart */
export const bodyOf = (id = 'you', tint = true) => ({
  shape: mannequin({ hat: id === 'guard' }),
  col: Object.fromEntries(Object.entries(COLORS[id]).map(([k, v]) => [k, rgb(v)])),
  side: tint
    ? Object.fromEntries(
        BONES.map((b, i) => [i, b.name])
          .filter(([, n]) => /[a-z\d][LR]$/.test(n) && !/hem|hair/.test(n))
          .map(([i, n]) => [i, n.endsWith('L') ? [90, 170, 235] : [250, 190, 70]]),
      )
    : null,
});
const FONT = Object.fromEntries(
  `0####.##.##.####|1.#.##..#..#.###|2###..#####..###|3###..####..####|4#.##.####..#..#|5####..###..####|6####..####.####|7###..#..#..#..#|8####.#####.####|9####.####..####|-......###......|.............#..|A.#.#.#####.##.#|B##.#.###.#.###.|C.###..#..#...##|D##.#.##.##.###.|E####..##.#..###|F####..##.#..#..|G.###..#.##.#.##|H#.##.#####.##.#|I###.#..#..#.###|J..#..#..##.#.#.|K#.##.###.#.##.#|L#..#..#..#..###|M#.#######.##.#|N##.#.##.##.##.#|O.#.#.##.##.#.#.|P##.#.###.#..#..|Q.#.#.##.##.#.##|R##.#.###.#.##.#|S.###...#...###.|T###.#..#..#..#.|U#.##.##.##.####|V#.##.##.##.#.#.|W#.##.##.#######|X#.##.#.#.#.##.#|Y#.##.#.#..#..#.|Z###..#.#.#..###|/..#..#.#.#..#..|%#.#..#.#.#..#.#`
    .split('|')
    .filter(Boolean)
    .map((s) => [s[0], s.slice(1)]),
);
void NB;
