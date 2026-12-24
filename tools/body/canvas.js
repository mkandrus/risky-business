// Draws shirt prints in plain node, the way body.js does with a canvas in the game.
import { drawPrint, SIZE } from '../../game/js/body/prints.js';
import { hex } from './raster.js';
export function artOf(a) {
  const [w, h] = SIZE,
    px = new Float32Array(w * h * 4).fill(255),
    fill = (color, pts, x0, x1) => {
      const c = hex(color).map((v) => v * 255),
        ys = pts.map((p) => p[1]),
        lo = Math.max(0, Math.floor(Math.min(...ys))),
        hi = Math.min(h - 1, Math.ceil(Math.max(...ys))),
        cov = new Float32Array(w),
        SS = 4;
      for (let y = lo; y <= hi; y++) {
        cov.fill(0);
        for (let s = 0; s < SS; s++) {
          const q = y + (s + 0.5) / SS,
            X = [];
          for (let i = 0; i < pts.length; i++) {
            const [ax, ay] = pts[i],
              [bx, by] = pts[(i + 1) % pts.length];
            if (ay <= q !== by <= q) X.push([ax + ((bx - ax) * (q - ay)) / (by - ay), by > ay ? 1 : -1]);
          }
          X.sort((m, n) => m[0] - n[0]);
          let wn = 0;
          for (let i = 0; i < X.length - 1; i++) {
            wn += X[i][1];
            if (!wn) continue;
            const a0 = Math.max(x0, X[i][0]),
              b0 = Math.min(x1, X[i + 1][0]);
            for (let x = Math.floor(a0); x < b0; x++) cov[x] += Math.max(0, Math.min(x + 1, b0) - Math.max(x, a0)) / SS;
          }
        }
        for (let x = 0; x < w; x++)
          if (cov[x])
            for (let k = 0; k < 3; k++)
              px[(y * w + x) * 4 + k] += (c[k] - px[(y * w + x) * 4 + k]) * Math.min(1, cov[x]);
      }
    };
  const { top, look } = a.print,
    piece = a.boxes;
  const any = drawPrint(top, look.top, piece, (side, hw, hh, base) => {
    const cx = (side === 'back' ? 0.75 : 0.25) * w,
      sx = ((0.24 * w) / hw) * (side === 'back' ? -1 : 1),
      sy = (0.48 * h) / hh,
      x0 = side === 'back' ? w / 2 : 6,
      x1 = side === 'back' ? w : w / 2,
      at = ([x, y]) => [cx + x * sx * (side === 'back' ? -1 : 1), h / 2 - y * sy];
    fill(
      base,
      [
        [x0, 0],
        [x1, 0],
        [x1, h],
        [x0, h],
      ],
      x0,
      x1,
    );
    return {
      poly: (c, p) => fill(c, p.map(at), x0, x1),
      disc: (c, x, y, rx, ry = rx, t = 0) =>
        fill(
          c,
          Array.from({ length: 40 }, (_, i) => {
            const q = (i / 40) * Math.PI * 2,
              u = Math.cos(q) * rx,
              v = Math.sin(q) * ry;
            return at([x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]);
          }),
          x0,
          x1,
        ),
    };
  });
  return any ? { w, h, px } : null;
}
