// The bowl for tops, as a thing for balls: they roll round in it and may stay. His was a plain drum, because nobody ever threw anything at it.
import { piece } from '../cities/kit/build.js';
import { shapeOf, R } from '../arena/shape.js';
const { sin, cos, PI } = Math,
  LIFT = 0.04,
  N = 20;
/** drawn by Life (arena/bowl.js); this is what a ball feels: the same heights, the rim, and the drum below */
export const bowlPiece = (at, arena = 'round') =>
  piece('public bowl', [at.x, at.y || 0, at.z], ((at.yaw || 0) * 180) / PI, (out) => {
    const S = shapeOf(arena),
      rings = [0, 0.2, 0.4, 0.58, 0.74, 0.86, 0.94, 1].map((k) => k * R * 0.998),
      v = [],
      ix = [],
      put = (r, y, i) => v.push([sin((i / N) * 2 * PI) * r, y, cos((i / N) * 2 * PI) * r]);
    for (const r of rings)
      for (let i = 0; i < N; i++) put(r, LIFT + S.y(sin((i / N) * 2 * PI) * r, cos((i / N) * 2 * PI) * r), i);
    for (let i = 0; i < N; i++) put(1.24, LIFT + S.top, i);
    for (let i = 0; i < N; i++) put(1.1, 0, i);
    for (let k = 0; k < rings.length + 1; k++)
      for (let i = 0; i < N; i++) {
        const a = k * N + i,
          b = k * N + ((i + 1) % N);
        if (k) ix.push(a, a + N, b);
        ix.push(b, a + N, b + N);
      }
    out.skin(v, ix, { s: 'bowl' });
  });
