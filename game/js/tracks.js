// What people, cars and thaw have done to the snow on the ground: footprints and tyre tracks pressed into it, heaps, bare ground.
// A place draws them once, when it loads (dress() of a place in ../local/index.js). Heights and a mask go in; out come clear shapes with one
// hard edge, which paint/snow.js lights with the sun of the moment. Everything is a little bigger and tidier than life, so that it reads as a drawing.
import * as THREE from 'three';
import { SNOW } from './paint/snow.js';
import { plant } from './paint/foliage.js';
let tufts = [];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  BOLD = 1.22; // how much bigger than life a print is drawn
export class Tracks {
  /** rect [x0, x1, z0, z1] in metres, px dots a metre. ground was the colour of the bare ground: here that is T.snow.bare */
  constructor(rect, px, ground = [0.2, 0.195, 0.185], seed = 41, size = 1) {
    Object.assign(this, {
      rect: rect.map((v) => v * size),
      ground,
      px,
      foot: 1 / size,
    }); /* size: how much bigger the place is than the numbers it is drawn with */
    let s = seed;
    this.r = () => ((s = (s * 16807) % 2147483647), s / 2147483647);
    const [x0, x1, z0, z1] = rect,
      ctx = (fill) => {
        const c = document.createElement('canvas');
        c.width = Math.round((x1 - x0) * px);
        c.height = Math.round((z1 - z0) * px);
        const x = c.getContext('2d', { willReadFrequently: true });
        x.fillStyle = fill;
        x.fillRect(0, 0, c.width, c.height);
        x.scale(px, px);
        x.translate(-x0, -z0);
        return x;
      };
    this.h = ctx('#a0a0a0'); /* height: 160 is untouched snow. Below 110 is pressed in, above 200 is heaped up */
    this.b = ctx('#000'); /* bare ground */
    this.wet = ctx('#000'); /* what wheels leave on bare ground: a plain dark streak */
    this.tab = Array.from({ length: 4096 }, this.r);
    this.trod = new Map();
  }
  n(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      f = x - i,
      h = y - j,
      u = f * f * (3 - 2 * f),
      v = h * h * (3 - 2 * h),
      q = (a, b) => this.tab[((a & 63) << 6) | (b & 63)];
    return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v;
  }
  /** ground where the snow has melted or been swept off, stretched along the direction a. how: 1 is about half of it */
  bare(cx, cz, rx, rz, how = 1, a = 0, streak = 2.2) {
    const { b, px } = this,
      R = Math.max(rx, rz) * 1.3,
      k = Math.min(px, 40),
      n = Math.ceil(R * 2 * k),
      c = document.createElement('canvas');
    c.width = c.height = n;
    const q = c.getContext('2d'),
      im = q.createImageData(n, n),
      D = im.data,
      ca = Math.cos(a),
      sa = Math.sin(a),
      so = cx * 3.7 + cz;
    for (let j = 0, i4 = 0; j < n; j++)
      for (let i = 0; i < n; i++, i4 += 4) {
        const wx = i / k - R,
          wz = j / k - R,
          u = wx * ca + wz * sa,
          v = -wx * sa + wz * ca,
          e = Math.hypot(u / rx, v / rz);
        if (e > 1.3) continue;
        // two waves only, both long: bays and tongues, no crumbs
        const g =
          (1 - e) * 1.5 +
          (this.n(u * 1.1 + so, v * 1.2 + 9) - 0.5) * 1.7 +
          (this.n(u * 1.6 + 20, v * 2.2 + so) - 0.5) * streak * 0.3 +
          (how - 1) * 0.6;
        D[i4] = D[i4 + 1] = D[i4 + 2] = 255;
        D[i4 + 3] = 255 * clamp(0.36 + g * 0.8);
      }
    q.putImageData(im, 0, 0);
    // a few tufts of grass come through, near the rim
    const area = rx * rz,
      want = Math.min(5, Math.round(1.5 + area));
    for (let t = 0, got = 0; t < 60 && got < want; t++) {
      const i = (this.r() * n) | 0,
        j = (this.r() * n) | 0,
        m = D[(j * n + i) * 4 + 3];
      if (m < 150 || m > 215) continue;
      got++;
      tufts.push([(cx - R + i / k) / this.foot, (cz - R + j / k) / this.foot]);
    }
    b.globalAlpha = 1;
    b.globalCompositeOperation = 'lighten';
    b.drawImage(c, cx - R, cz - R, R * 2, R * 2);
    b.globalCompositeOperation = 'source-over';
  }
  /** a way trodden down to the ground along points [x, z], about w wide: one long shape with a soft wandering outline.
   *  on = 0 lays snow back over it */
  strip(pts, w, on = 1) {
    const { b } = this;
    b.globalAlpha = 1;
    b.fillStyle = on ? '#fff' : '#000';
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]],
        n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.06);
      for (let k = 0; k <= n; k++) {
        const x = p[0] + ((q[0] - p[0]) * k) / n,
          z = p[1] + ((q[1] - p[1]) * k) / n;
        b.beginPath();
        b.arc(x, z, (w / 2) * (1 + 0.16 * Math.sin(x * 2.7 + z * 1.9) + 0.1 * Math.sin(x * 5.1 - z * 3)), 0, 7);
        b.fill();
      }
    }
  }
  /** a pair of wheel tracks along points [x, z] */
  tyre(pts, deep = 1, bare = 0) {
    const { h, b } = this,
      cr = (a, b_, c, d, t) =>
        0.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t ** 3),
      P = [];
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < 24; k++) {
        const q = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
        P.push([cr(...q.map((v) => v[0]), k / 24), cr(...q.map((v) => v[1]), k / 24)]);
      }
    for (const off of [-0.78, 0.78]) {
      const S = P.map((p, i) => {
          const a = P[Math.max(0, i - 1)],
            c = P[Math.min(P.length - 1, i + 1)],
            l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
          return [p[0] - ((c[1] - a[1]) / l) * off, p[1] + ((c[0] - a[0]) / l) * off];
        }),
        line = (x, w, col, al, dash = []) => {
          x.lineWidth = w;
          x.strokeStyle = col;
          x.globalAlpha = al;
          x.setLineDash(dash);
          x.beginPath();
          S.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
          x.stroke();
          x.setLineDash([]);
        };
      line(this.wet, 0.34, '#fff', 1);
      if (deep > 0.25) {
        line(h, 0.27, '#282828', 1); /* one clean ribbon */
        if (deep > 0.55) line(h, 0.13, '#a0a0a0', 1, [0.07, 0.17]); /* and the blocks of the tread, big enough to see */
      }
      if (bare) line(b, 0.2, '#fff', Math.min(1, bare * 1.4));
    }
    h.globalAlpha = b.globalAlpha = 1;
  }
  /** one shoe: sole and heel. Never on top of another one: a hundred prints in one spot are a mess, not a shape */
  print(x, z, t, size) {
    const q = 0.34 * size,
      i = Math.round(x / q),
      j = Math.round(z / q);
    for (let a = -1; a < 2; a++)
      for (let c = -1; c < 2; c++) {
        const o = this.trod.get(i + a + ',' + (j + c));
        if (o && Math.hypot(o[0] - x, o[1] - z) < q * 0.92) return false;
      }
    this.trod.set(i + ',' + j, [x, z]);
    const { h } = this,
      k = size * BOLD,
      dot = (f, a, b) => {
        h.beginPath();
        h.ellipse(x + Math.cos(t) * f * k, z + Math.sin(t) * f * k, a * k, b * k, t, 0, 7);
        h.fill();
      };
    h.globalAlpha = 1;
    h.fillStyle = '#282828';
    dot(0.055, 0.092, 0.054);
    dot(-0.098, 0.05, 0.043);
    return true;
  }
  /** somebody walked from a to b */
  feet(a, b_, wild = 0.08, deep = 1, size = this.foot) {
    const { r } = this,
      l = Math.hypot(b_[0] - a[0], b_[1] - a[1]),
      n = Math.max(1, Math.round(l / (0.42 * size))),
      an = Math.atan2(b_[1] - a[1], b_[0] - a[0]);
    if (deep < 0.2) return;
    for (let i = 0; i < n; i++) {
      const s = (i % 2 ? 0.12 : -0.12) * size,
        t = an + (r() - 0.5) * 0.3 + (i % 2 ? 0.12 : -0.12),
        x = a[0] + ((b_[0] - a[0]) * i) / n - Math.sin(an) * s + (r() - 0.5) * wild * 0.6,
        z = a[1] + ((b_[1] - a[1]) * i) / n + Math.cos(an) * s + (r() - 0.5) * wild * 0.6;
      this.print(x, z, t, size);
    }
  }
  /** trodden all over: n footprints anywhere in a circle */
  trample(cx, cz, R, n, deep = 0.7) {
    for (let i = 0; i < n; i++) {
      const a = this.r() * 6.283,
        q = Math.sqrt(this.r()) * R,
        t = this.r() * 6.283,
        x = cx + Math.cos(a) * q,
        z = cz + Math.sin(a) * q;
      this.feet([x, z], [x + Math.cos(t) * 0.8, z + Math.sin(t) * 0.8], 0.1, deep);
    }
  }
  /** a line of kicked-up snow, or a hollow if the height is below 0 */
  ridge(pts, w, up) {
    const { h } = this;
    h.lineCap = h.lineJoin = 'round';
    h.strokeStyle = up > 0 ? '#fff' : '#282828';
    h.lineWidth = w * 0.7;
    h.globalAlpha = 1;
    h.beginPath();
    pts.forEach((p, i) => (i ? h.lineTo(...p) : h.moveTo(...p)));
    if (Math.abs(up) > 0.12) h.stroke();
  }
  /** hand it to the snow. slot 0 or 1 */
  done(slot = 0) {
    const c = this.h.canvas,
      W = c.width,
      H = c.height,
      A = this.h.getImageData(0, 0, W, H).data,
      B = this.b.getImageData(0, 0, W, H).data,
      D = this.wet.getImageData(0, 0, W, H).data,
      o = new Uint8Array(W * H * 4);
    for (let k = 0; k < W * H * 4; k += 4) {
      o[k] = clamp((160 - A[k]) / 100) * 255; /* pressed in: half way at 110 */
      o[k + 1] = clamp((A[k] - 160) / 80) * 255; /* heaped up: half way at 200 */
      o[k + 2] = D[k];
      o[k + 3] = B[k];
    }
    const t = new THREE.DataTexture(o, W, H);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    SNOW['uTr' + slot].value?.dispose();
    SNOW['uTr' + slot].value = t;
    SNOW['uTa' + slot].value.set(
      this.rect[0],
      this.rect[2],
      1 / (this.rect[1] - this.rect[0]),
      1 / (this.rect[3] - this.rect[2]),
    );
  }
}
/** the grass on the bare ground of the place that was just drawn. on: what it stands on, paved: [x0, z0, x1, z1] where nothing grows */
export function sprout(scene, on, paved = []) {
  const ray = new THREE.Raycaster(),
    floor = on.children.filter((o) => o.name === 'snow'),
    beds = [];
  for (const [i, [x, z]] of tufts.entries()) {
    if (paved.some((p) => x > p[0] - 5 && x < p[2] + 5 && z > p[1] - 5 && z < p[3] + 5)) continue;
    ray.set(new THREE.Vector3(x, 40, z), new THREE.Vector3(0, -1, 0));
    // the ground is the lowest snow there: roofs and cars are above it
    const y = Math.min(...ray.intersectObjects(floor, false).map((h) => h.point.y));
    if (y < 1e6) beds.push({ kind: 'grass', at: [x, y - 0.02, z], size: [0.3, 0.34, 0.24], n: 5, color: '#c9a45c', color2: '#8f9a4a', share: 0.35, seed: i + 5 }); // prettier-ignore
  }
  tufts = [];
  if (beds.length) scene.add(plant(beds, { chunk: 60 }));
}
/** frost that glitters in the air: not in this picture. Kept so that a place may still ask for it */
export function glitter(scene) {
  const o = new THREE.Group();
  scene.add(o);
  return o;
}
