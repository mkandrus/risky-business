// Trees and shrubs in leaf. The leaves are the game's painted ones (js/paint/foliage.js); the trunk and the shape of the crown are made here, so
// that a crown can start high enough to throw under it.
//   tree(out, [x, y, z], { h, w, clear, color, color2, share, bark, r, n, lean, stems, flat, seed, s })
//     h: how high, w: how wide, clear: height under the lowest leaves, n: clumps, lean: [x, z] how far the top stands off, stems: more than one trunk,
//     flat: 1 for layers instead of a round crown, column: 1 for a Lombardy poplar, s: name of its trunk
//   shrub(out, [x, y, z], [w, h, d], colour, { color2, share, seed, dab })
//   conifer(out, [x, y, z], [w, h], { color, seed })
import { dice } from '../../js/map/shape.js';
import { sin, cos } from '../../js/sim/dmath.js';
const { max, min } = Math;
export function tree(out, [x, y, z], o = {}) {
  const {
      h = 9,
      w = 6,
      clear = 3,
      n = 6,
      seed = 1,
      stems = 1,
      flat = 0,
      column = 0,
      bark = '#8a7866',
      color = '#5f8f3e',
      s = 'tree',
    } = o,
    [lx, lz] = o.lean || [0, 0],
    r = dice(seed * 17 + 3),
    r0 = o.r || max(0.09, h * 0.021),
    wood = (a, b, p, q, d = 1) => out.rod(a, b, p, { r2: q, m: 'wall', c: bark, s, d, seg: 8, open: 1 }), // prettier-ignore
    top = clear + (h - clear) * (column ? 0.86 : 0.5),
    ends = [];
  for (let i = 0; i < stems; i++) {
    const a = i * 2.4 + seed,
      e = stems > 1 ? 0.24 * w : 0,
      foot = [x + sin(a) * 0.16 * (stems > 1), y - 0.12, z + cos(a) * 0.16 * (stems > 1)],
      end = [x + lx + sin(a) * e, y + top, z + lz + cos(a) * e],
      at = (t, k) => foot.map((v, j) => v + (end[j] - v) * t + (j === 1 ? 0 : (r() - 0.5) * k)),
      mid = at(0.36, r0),
      up = at(0.7, r0 * 1.6),
      q = r0 / (stems > 1 ? 1.6 : 1);
    if (!column && stems === 1) for (let k = 0; k < 4; k++) wood([x + sin(k * 1.6 + seed) * q * 2, y - 0.1, z + cos(k * 1.6 + seed) * q * 2], [x, y + q * 2.6, z], q * 0.55, q * 0.8); // prettier-ignore
    wood(foot, mid, q * 1.15, q * 0.86, 0);
    wood(mid, up, q * 0.86, q * 0.66);
    wood(up, end, q * 0.66, q * 0.3);
    ends.push([mid, up, end]);
  }
  const H = h - clear;
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5,
      a = i * 2.39996 + seed,
      [mid, up, end] = ends[i % stems];
    let c, size;
    if (column) {
      const e = w * (0.72 + 0.28 * sin(0.5 + t * 2.5)) * (t > 0.8 ? 0.72 : 1);
      size = [e, (H / n) * 1.7, e];
      c = [x + lx * t + (r() - 0.5) * 0.25, y + clear + (H - size[1]) * t, z + lz * t + (r() - 0.5) * 0.25];
    } else {
      const q = (flat ? 0.36 : 0.34) * w * (t > 0.88 ? 0.2 : sin(0.62 + t * 1.95)),
        e = w * (flat ? 0.46 : 0.42) * (0.86 + r() * 0.3) * (t > 0.88 ? 0.95 : 1);
      size = [e, flat ? H * 0.24 : min(e * 0.8, H * 0.5), e];
      c = [x + lx + sin(a) * q, y + clear + (H - size[1]) * t, z + lz + cos(a) * q];
      const from = t < 0.35 ? up.map((v, k) => (v + mid[k]) / 2) : up;
      if (t < 0.85) wood(from, [c[0], c[1] + size[1] * 0.45, c[2]], r0 * 0.36, r0 * 0.12);
      else if (end) wood(up, [c[0], c[1] + size[1] * 0.4, c[2]], r0 * 0.4, r0 * 0.12);
    }
    out.plant({ kind: 'bush', at: c, size, color, color2: o.color2, share: o.share ?? 0.3, seed: seed * 20 + i, dab: o.dab || 0.26 + 0.032 * w, thick: 0.75, far: 1 }); // prettier-ignore
  }
}
export const shrub = (out, at, size, color, o = {}) => out.plant({ kind: 'bush', at, size, color, far: 1, ...o });
export const conifer = (out, at, [w, h], o = {}) => out.plant({ kind: 'pine', at, size: [w, h, w], color: '#2f5f45', far: 1, ...o }); // prettier-ignore
/** a ring of bark mulch at the foot of a tree */
export const foot = (out, x, y, z, r = 1) =>
  out.lathe([x, y, z], [[r, 0], [r * 0.86, 0.05], [0, 0.06]], { m: 'ground', c: '#5d4234', s: 'bed', d: 1, seg: 16 }); // prettier-ignore
