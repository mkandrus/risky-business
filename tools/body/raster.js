// A small software camera, so pictures of the characters need no browser. Two-value light with a real cast shadow, which is close
// to what the game's paint() does, and PNG out.
import zlib from 'node:zlib';
import fs from 'node:fs';
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
  gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export function png(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const T = new Int32Array(256).map((_, n) => {
      for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
      return n;
    }),
    crc = (b) => {
      let c = -1;
      for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8);
      return (c ^ -1) >>> 0;
    },
    part = (t, d) => {
      const b = Buffer.alloc(d.length + 12);
      b.writeUInt32BE(d.length);
      b.write(t, 4, 'latin1');
      d.copy(b, 8);
      b.writeUInt32BE(crc(b.subarray(4, d.length + 8)), d.length + 8);
      return b;
    },
    H = Buffer.alloc(13);
  H.writeUInt32BE(w);
  H.writeUInt32BE(h, 4);
  H[8] = 8;
  H[9] = 2;
  fs.writeFileSync(
    file,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      part('IHDR', H),
      part('IDAT', zlib.deflateSync(raw, { level: 6 })),
      part('IEND', Buffer.alloc(0)),
    ]),
  );
}
/** a PNG as { w, h, px: rgb }: 8 bit, not interlaced, which is all the reference pictures are */
export function readPng(file) {
  const b = fs.readFileSync(file),
    w = b.readUInt32BE(16),
    h = b.readUInt32BE(20),
    c = { 0: 1, 2: 3, 4: 2, 6: 4 }[b[25]],
    dat = [];
  if (b[24] !== 8 || !c || b[28]) throw new Error('unusual PNG ' + file);
  for (let i = 8; i < b.length; ) {
    const l = b.readUInt32BE(i);
    if (b.toString('latin1', i + 4, i + 8) === 'IDAT') dat.push(b.subarray(i + 8, i + 8 + l));
    i += l + 12;
  }
  const r = zlib.inflateSync(Buffer.concat(dat)),
    n = w * c,
    o = new Uint8Array(n * h),
    px = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const t = r[y * (n + 1)];
    for (let x = 0; x < n; x++) {
      const A = x >= c ? o[y * n + x - c] : 0,
        B = y ? o[(y - 1) * n + x] : 0,
        C = x >= c && y ? o[(y - 1) * n + x - c] : 0,
        p = A + B - C,
        pa = Math.abs(p - A),
        pb = Math.abs(p - B),
        pc = Math.abs(p - C);
      o[y * n + x] =
        r[y * (n + 1) + 1 + x] +
        (t === 1
          ? A
          : t === 2
            ? B
            : t === 3
              ? (A + B) >> 1
              : t === 4
                ? pa <= pb && pa <= pc
                  ? A
                  : pb <= pc
                    ? B
                    : C
                : 0);
    }
  }
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) px[i * 3 + k] = o[i * c + (c < 3 ? 0 : k)];
  return { w, h, px };
}
export class Sheet {
  constructor(w, h, bg = '#6d6a45') {
    this.w = w;
    this.h = h;
    this.px = new Uint8Array(w * h * 3);
    const c = hex(bg).map((v) => v * 255);
    for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) this.px[i * 3 + k] = c[k];
  }
  save(f) {
    png(f, this.w, this.h, this.px);
  }
  /** a flat shape: corners in pixels of the sheet */
  poly(P, color) {
    const c = hex(color).map((v) => v * 255);
    for (let y = 0; y < this.h; y++) {
      const X = [];
      P.forEach(([x0, y0], i) => {
        const [x1, y1] = P[(i + 1) % P.length];
        if (y0 <= y !== y1 <= y) X.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0));
      });
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2)
        for (let x = Math.max(0, X[i] | 0); x < Math.min(this.w, X[i + 1]); x++)
          for (let k = 0; k < 3; k++) this.px[(y * this.w + x) * 3 + k] = c[k];
    }
  }
  /** a line through points, in pixels of the sheet */
  line(P, color, w = 3) {
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b] = [P[i], P[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        u = ((b[1] - a[1]) / l) * w * 0.5,
        v = ((b[0] - a[0]) / l) * w * 0.5;
      this.poly(
        [
          [a[0] - u - v, a[1] + v - u],
          [b[0] - u + v, b[1] + v + u],
          [b[0] + u + v, b[1] - v + u],
          [a[0] + u - v, a[1] - v - u],
        ],
        color,
      );
    }
  }
  /** lay a picture in a cell, cut to crop [x, y, w, h] of it and scaled to fit */
  paste([X, Y, W, H], pic, [cx, cy, cw, ch] = [0, 0, pic.w, pic.h]) {
    const k = Math.max(cw / W, ch / H),
      ox = (W - cw / k) / 2,
      oy = (H - ch / k) / 2,
      at = (x, y, c) => pic.px[(Math.min(pic.h - 1, y) * pic.w + Math.min(pic.w - 1, x)) * 3 + c];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const u = cx + (x - ox) * k,
          v = cy + (y - oy) * k;
        if (u < cx || v < cy || u >= cx + cw || v >= cy + ch) continue;
        const i = u | 0,
          j = v | 0,
          a = u - i,
          b = v - j;
        for (let c = 0; c < 3; c++)
          this.px[((Y + y) * this.w + X + x) * 3 + c] =
            (at(i, j, c) * (1 - a) + at(i + 1, j, c) * a) * (1 - b) +
            (at(i, j + 1, c) * (1 - a) + at(i + 1, j + 1, c) * a) * b;
      }
  }
  /**
   * draw meshes [{ P, N, C (srgb per corner), F, UV?, tex?, late }] into a cell.
   * cam: { at: [x,y,z] looked at, yaw, pitch, dist, fov }. late meshes (faces) paint in order without hiding each other
   */
  draw([X, Y, W, H], meshes, cam, { sun = [0.55, 0.75, 0.5], ss = 2, flat = false, shade } = {}) {
    const w = W * ss,
      h = H * ss,
      Z = new Float32Array(w * h).fill(1e9),
      buf = new Float32Array(w * h * 3),
      on = new Uint8Array(w * h),
      cy = Math.cos(cam.yaw || 0),
      sy = Math.sin(cam.yaw || 0),
      cp = Math.cos(cam.pitch || 0),
      sp = Math.sin(cam.pitch || 0),
      fw = [-sy * cp, -sp, -cy * cp],
      rt = [cy, 0, -sy],
      upv = [-sy * sp, cp, -cy * sp],
      dist = cam.dist ?? 4,
      eye = cam.at.map((v, i) => v - fw[i] * dist),
      f = h / 2 / Math.tan(((cam.fov ?? 24) * Math.PI) / 360);
    const sl = Math.hypot(...sun),
      s = sun.map((v) => v / sl),
      // sunlight's own picture of the scene, for cast shadows
      SM = 1400,
      sh = new Float32Array(SM * SM).fill(-1e9),
      a1 = Math.hypot(s[0], s[2]),
      r1 = [s[2] / a1, 0, -s[0] / a1],
      u1 = [s[1] * r1[2] - s[2] * r1[1], s[2] * r1[0] - s[0] * r1[2], s[0] * r1[1] - s[1] * r1[0]],
      ext = cam.ext ?? 1.15,
      mid = cam.mid ?? [0, 0.85, 0],
      toS = (x, y, z) => {
        x -= mid[0];
        y -= mid[1];
        z -= mid[2];
        return [
          ((x * r1[0] + z * r1[2]) / ext / 2 + 0.5) * SM,
          ((x * u1[0] + y * u1[1] + z * u1[2]) / ext / 2 + 0.5) * SM,
          x * s[0] + y * s[1] + z * s[2],
        ];
      };
    for (const m of meshes) {
      if (m.late) continue;
      const q = new Float32Array(m.P.length);
      for (let i = 0; i < q.length; i += 3) {
        const v = toS(m.P[i], m.P[i + 1], m.P[i + 2]);
        q[i] = v[0];
        q[i + 1] = v[1];
        q[i + 2] = v[2];
      }
      for (let t = 0; t < m.F.length; t += 3)
        tri(q, m.F[t] * 3, m.F[t + 1] * 3, m.F[t + 2] * 3, SM, SM, (k, a, b, c, d) => {
          if (d > sh[k]) sh[k] = d;
        });
    }
    function tri(q, a, b, c, w, h, fn) {
      const x0 = q[a],
        y0 = q[a + 1],
        x1 = q[b],
        y1 = q[b + 1],
        x2 = q[c],
        y2 = q[c + 1],
        A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(A) < 1e-9) return;
      const lx = Math.max(0, Math.floor(Math.min(x0, x1, x2))),
        hx = Math.min(w - 1, Math.ceil(Math.max(x0, x1, x2))),
        ly = Math.max(0, Math.floor(Math.min(y0, y1, y2))),
        hy = Math.min(h - 1, Math.ceil(Math.max(y0, y1, y2)));
      for (let y = ly; y <= hy; y++)
        for (let x = lx; x <= hx; x++) {
          const px = x + 0.5,
            py = y + 0.5,
            wb = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / A,
            wc = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / A,
            wa = 1 - wb - wc;
          if (wa < -1e-6 || wb < -1e-6 || wc < -1e-6) continue;
          fn(y * w + x, wa, wb, wc, wa * q[a + 2] + wb * q[b + 2] + wc * q[c + 2]);
        }
    }
    for (const m of [...meshes].sort((a, b) => (a.late || 0) - (b.late || 0))) {
      const q = new Float32Array(m.P.length);
      for (let i = 0; i < q.length; i += 3) {
        const x = m.P[i] - eye[0],
          y = m.P[i + 1] - eye[1],
          z = m.P[i + 2] - eye[2],
          d = x * fw[0] + y * fw[1] + z * fw[2];
        q[i] = w / 2 + ((x * rt[0] + z * rt[2]) * f) / d;
        q[i + 1] = h / 2 - ((x * upv[0] + y * upv[1] + z * upv[2]) * f) / d;
        q[i + 2] = d;
      }
      const c3 = m.C.length / (m.P.length / 3);
      for (let t = 0; t < m.F.length; t += 3) {
        const a = m.F[t],
          b = m.F[t + 1],
          c = m.F[t + 2],
          ar =
            (q[b * 3] - q[a * 3]) * (q[c * 3 + 1] - q[a * 3 + 1]) -
            (q[c * 3] - q[a * 3]) * (q[b * 3 + 1] - q[a * 3 + 1]);
        if (ar >= 0 && !m.both) continue; // facing away
        tri(q, a * 3, b * 3, c * 3, w, h, (k, wa, wb, wc, d) => {
          if (m.late ? d > Z[k] + 0.0009 : d >= Z[k]) return;
          if (!m.late) Z[k] = d;
          on[k] = 1;
          let r = wa * m.C[a * c3] + wb * m.C[b * c3] + wc * m.C[c * c3],
            g = wa * m.C[a * c3 + 1] + wb * m.C[b * c3 + 1] + wc * m.C[c * c3 + 1],
            l = wa * m.C[a * c3 + 2] + wb * m.C[b * c3 + 2] + wc * m.C[c * c3 + 2];
          if (m.tex && m.UV) {
            const u = wa * m.UV[a * 2] + wb * m.UV[b * 2] + wc * m.UV[c * 2],
              v = wa * m.UV[a * 2 + 1] + wb * m.UV[b * 2 + 1] + wc * m.UV[c * 2 + 1],
              i =
                (Math.min(m.tex.h - 1, Math.max(0, (v * m.tex.h) | 0)) * m.tex.w +
                  Math.min(m.tex.w - 1, Math.max(0, (u * m.tex.w) | 0))) *
                4;
            r *= m.tex.px[i] / 255;
            g *= m.tex.px[i + 1] / 255;
            l *= m.tex.px[i + 2] / 255;
          }
          let nx = wa * m.N[a * 3] + wb * m.N[b * 3] + wc * m.N[c * 3],
            ny = wa * m.N[a * 3 + 1] + wb * m.N[b * 3 + 1] + wc * m.N[c * 3 + 1],
            nz = wa * m.N[a * 3 + 2] + wb * m.N[b * 3 + 2] + wc * m.N[c * 3 + 2];
          const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          let L = (nx * s[0] + ny * s[1] + nz * s[2]) / nl;
          const px = wa * m.P[a * 3] + wb * m.P[b * 3] + wc * m.P[c * 3],
            py = wa * m.P[a * 3 + 1] + wb * m.P[b * 3 + 1] + wc * m.P[c * 3 + 1],
            pz = wa * m.P[a * 3 + 2] + wb * m.P[b * 3 + 2] + wc * m.P[c * 3 + 2];
          const o = 0.006,
            S = toS(px + (nx / nl) * o, py + (ny / nl) * o, pz + (nz / nl) * o);
          let lit = 0;
          for (let i = -1; i <= 1; i++)
            for (let j = -1; j <= 1; j++) {
              const X2 = (S[0] + i) | 0,
                Y2 = (S[1] + j) | 0;
              if (
                X2 < 0 ||
                Y2 < 0 ||
                X2 >= SM ||
                Y2 >= SM ||
                S[2] > sh[Y2 * SM + X2] - (m.kind === 'face' || m.kind === 'skin' ? 0.08 : 0.004)
              )
                lit++;
            }
          lit = process.env.NOSHADOW ? 1 : lit / 9;
          const ao = m.AO ? wa * m.AO[a] + wb * m.AO[b] + wc * m.AO[c] : 1;
          let k1 =
            Math.min(1, Math.max(0, (L - 0.12 - (1 - ao) * 0.35) / 0.035)) *
            Math.min(1, Math.max(0, (lit - 0.35) / 0.3));
          if (flat) k1 = 1;
          const col = (shade || paint)([r, g, l], k1, ao, ny / nl, m.kind);
          buf[k * 3] = col[0];
          buf[k * 3 + 1] = col[1];
          buf[k * 3 + 2] = col[2];
        });
      }
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let r = 0,
          g = 0,
          b = 0,
          n = 0;
        for (let j = 0; j < ss; j++)
          for (let i = 0; i < ss; i++) {
            const k = (y * ss + j) * w + x * ss + i;
            if (!on[k]) continue;
            n++;
            r += buf[k * 3];
            g += buf[k * 3 + 1];
            b += buf[k * 3 + 2];
          }
        if (!n) continue;
        const o = ((Y + y) * this.w + X + x) * 3,
          e = 1 - n / ss / ss;
        this.px[o] = gam(Math.min(1, r / ss / ss + lin(this.px[o] / 255) * e)) * 255;
        this.px[o + 1] = gam(Math.min(1, g / ss / ss + lin(this.px[o + 1] / 255) * e)) * 255;
        this.px[o + 2] = gam(Math.min(1, b / ss / ss + lin(this.px[o + 2] / 255) * e)) * 255;
      }
  }
}
/** the look: lit side warm and clean; shadow side turns its hue instead of going grey */
export function paint(c, k, ao, up, kind) {
  const l = c.map(lin),
    Y = 0.3 * l[0] + 0.55 * l[1] + 0.15 * l[2],
    // skin goes to hot pink, the rest drifts to plum and violet
    green = l[1] > l[0] * 1.15 && l[1] > l[2] * 1.15,
    t = kind === 'skin' || kind === 'face' ? [0.93, 0.36, 0.62] : green ? [0.2, 0.42, 0.85] : [0.5, 0.36, 0.58],
    s = l.map(
      (v, i) =>
        (v * 0.9 + Y * 0.1) * t[i] * (0.72 + 0.28 * ao) +
        (kind === 'skin' ? [0.01, 0.0, 0.012] : [0.008, 0.004, 0.022])[i],
    ),
    li = l.map((v, i) => v * [1.06, 1.0, 0.92][i] * (0.86 + 0.14 * ao));
  return li.map((v, i) => s[i] + (v - s[i]) * k);
}
