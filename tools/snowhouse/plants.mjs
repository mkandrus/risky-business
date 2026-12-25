// What grows round the snow house: the leaning fir, bare shrubs that stand up from the ground, evergreen bushes, vines. Drawn as few clear shapes.
import { add, dice, dim, lerp, sub, unit } from './kit.mjs';
import { SNOW } from './parts.mjs';
const { PI, cos, sin, min, max, abs } = Math;
const FIRS = ['#1f4d3d', '#28603f', '#326f45', '#3d7d4a'];

/** one drooping bough: out from the trunk, up a little and then down, with round fingers on both sides */
function bough(P, o, a, R, wide, col, mass, surf = null) {
  const V = [], M = [], I = [], X = [-sin(a), 0, cos(a)], Y = [cos(a), 0, sin(a)], n = 5; // prettier-ignore
  const mid = (s) => add(add(o, Y, R * s), [0, 1, 0], R * (0.16 * s - 0.5 * s * s)),
    put = (p) => (M.push(unit(add(mass, [0, 0.25, 0]))), V.push(p) - 1);
  for (const side of [-1, 1]) {
    let last = null;
    for (let i = 0; i <= n * 3; i++) {
      const s = 0.1 + 0.9 * (i / (n * 3)),
        u = (i % 3) / 3,
        w = wide * R * sin(PI * min(1, s * 0.86 + 0.13)) * (i % 3 === 0 ? 0.6 : 0.8 + 0.2 * sin(PI * u)),
        c = put(mid(s)),
        e = put(add(add(mid(min(1.03, s + 0.05)), X, side * w), [0, 1, 0], -w * 0.42));
      if (last) I.push([last[0], last[1], e], [last[0], e, c]);
      last = [c, e];
    }
  }
  P.shape('linen', col, V, M, I.map((t) => (dotUp(V, t) < 0 ? [t[0], t[2], t[1]] : t)), surf); // prettier-ignore
}
const dotUp = (V, [a, b, c]) => {
  const p = sub(V[b], V[a]), q = sub(V[c], V[a]); // prettier-ignore
  return p[2] * q[0] - p[0] * q[2];
};
/** a fir with a bare, leaning foot. L: points of its trunk from the ground to the tip; low: where the boughs begin; R: how wide it is there */
export function fir(P, L, { low = 1.7, R = 1.8, seed = 5, r0 = 0.15, surf = 'spruce', rows = 13, snow = 5 } = {}) {
  const r = dice(seed * 331 + 7), top = L.at(-1), y0 = L[0][1]; // prettier-ignore
  const at = (y) => {
    let i = 1;
    while (i < L.length - 1 && L[i][1] < y) i++;
    return lerp(L[i - 1], L[i], (y - L[i - 1][1]) / (L[i][1] - L[i - 1][1]));
  };
  for (let i = 1; i < L.length; i++) {
    const w = (q) => max(0.02, r0 * (1 - (q[1] - y0) / (top[1] - y0)));
    P.rod('matte', L[i - 1][1] < y0 + low - 0.6 ? '#8a7f72' : FIRS[0], L[i - 1], L[i], w(L[i - 1]), { r2: w(L[i]), n: 8, surf, aim: i === 1, ends: 0 });
  }
  const wide = (y) => R * max(0, 1 - (y - y0 - low) / (top[1] - y0 - low)) ** 0.82 + 0.1;
  for (let k = 0; k < rows; k++) {
    const y = y0 + low + (top[1] - y0 - low - 0.12) * (k / (rows - 1)) ** 0.94, w = wide(y), n = max(4, Math.round(3.5 + w * 3.4)); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = ((i + (k % 2) * 0.5 + (r() - 0.5) * 0.3) / n) * 2 * PI, l = w * (0.86 + r() * 0.24); // prettier-ignore
      bough(P, add(at(y), [0, (r() - 0.5) * 0.12, 0]), a, l, 0.42, FIRS[min(3, Math.floor(r() * 2.6 + (k / rows) * 1.6))], unit([cos(a), 0.5, sin(a)]), surf); // prettier-ignore
      if (snow && r() < snow / 60) P.lump('snow', SNOW, add(at(y), [cos(a) * l * 0.62, -0.06 * l, sin(a) * l * 0.62]), [0.3, 0.09, 0.24], { rough: 0.15, seed: i + k * 9, n: 8, m: 4 }); // prettier-ignore
    }
  }
}

/** a shrub without leaves: n stems that fork, all round strokes. tip: colour of the thin ends. Solid as its stems; firm: down to which fork (0 = every twig) */
export function bare(P, [x, y, z], { h = 1.6, wide = 0.7, n = 7, seed = 3, col = '#a09482', tip, r0 = 0.022, forks = 3, firm = forks, surf = 'bush', snow = 0, lean = [0, 0] } = {}) { // prettier-ignore
  const r = dice(seed * 733 + 5);
  const grow = (a, d, l, w, k) => {
    const m = add(a, d, l * 0.55), b = add(m, unit(add(d, [(r() - 0.5) * 0.5, 0.18, (r() - 0.5) * 0.5])), l * 0.45); // prettier-ignore
    const c = k === forks || !tip ? col : k === 0 ? tip : dim(tip, 0.88);
    P.rod('matte', c, a, m, w, { r2: w * 0.8, n: 4 + (k === forks), ends: 0, surf: k >= firm ? surf : null });
    P.rod('matte', c, m, b, w * 0.8, { r2: w * 0.55, n: 4, ends: 0, surf: k >= firm && firm < forks ? surf : null });
    if (!k) return;
    for (let i = 0; i < 2 + (r() < 0.4); i++) grow(i ? b : lerp(m, b, 0.6), unit(add(d, [(r() - 0.5) * 1.25, 0.12 + r() * 0.2, (r() - 0.5) * 1.25])), l * (0.6 + r() * 0.2), w * 0.58, k - 1); // prettier-ignore
    if (snow && k === forks && r() < snow) P.lump('snow', SNOW, add(b, [0, w, 0]), [0.12, 0.05, 0.1], { n: 6, m: 3 });
  };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI + r(), s = 0.25 + r() * 0.75; // prettier-ignore
    grow([x + cos(a) * 0.07 * wide, y - 0.06, z + sin(a) * 0.07 * wide], unit([cos(a) * wide * s * 0.75 + lean[0], 1, sin(a) * wide * s * 0.75 + lean[1]]), h * 0.42 * (0.8 + r() * 0.4), r0 * (0.8 + r() * 0.4), forks); // prettier-ignore
  }
}
/** a bush that kept its leaves: one or more soft lumps with blunt leaves standing out of the outline */
export function leafy(P, [x, y, z], [w, h, d], seed, { cols = ['#6f8168', '#7f9075', '#90a083'], leaf = 0.09, snow = 0.4, surf = 'bush', spiky = 0 } = {}) { // prettier-ignore
  const r = dice(seed * 577 + 11), V = [], M = [], I = [], C = []; // prettier-ignore
  P.lump('matte', dim(cols[0], 0.72), [x, y + h * 0.46, z], [w * 0.84, h * 0.92, d * 0.84], { surf, rough: 0.12, seed, n: 9, m: 5 });
  const N = Math.round((w * h + h * d + w * d) * (150 * (0.09 / leaf) ** 1.4));
  for (let i = 0; i < N; i++) {
    const a = r() * 2 * PI, e = r() * 1.25 - 0.12, q = [cos(a) * cos(e), sin(e), sin(a) * cos(e)]; // prettier-ignore
    const c = [x + q[0] * w * 0.45, y + h * 0.46 + q[1] * h * 0.48, z + q[2] * d * 0.45];
    if (c[1] < y) continue;
    const dir = unit([q[0] + (r() - 0.5) * 0.9, q[1] * 0.6 + 0.5 + spiky + (r() - 0.5) * 0.5, q[2] + (r() - 0.5) * 0.9]), s = unit([-dir[2], (r() - 0.5) * 0.6, dir[0]]), l = leaf * (0.8 + r() * 0.7) * (1 + spiky), k = V.length, col = snow && q[1] > 0.45 && r() < snow ? '#eef3fb' : cols[Math.floor(r() * cols.length)]; // prettier-ignore
    for (const [p, t] of [[0, -0.3], [0.3 / (1 + spiky), 0.3], [0, 1], [-0.3 / (1 + spiky), 0.3]]) V.push(add(add(c, s, p * l), dir, t * l)), M.push(unit(add(q, dir, 0.25))), C.push(col); // prettier-ignore
    I.push([k, k + 1, k + 2], [k, k + 2, k + 3]);
  }
  P.shape('linen', cols[0], V, M, I, surf, { cols: C });
}
/** old wood that climbs: along points, winding round them, with short bare ends hanging off */
export function vine(P, L, { r0 = 0.022, wind = 0.09, turns = 2.2, seed = 4, col = '#7a6656', ends = 6, surf = 'trellis' } = {}) {
  const r = dice(seed * 391 + 3), Q = [], ph = r() * 6; // prettier-ignore
  L.slice(1).forEach((b, i) => {
    const n = max(3, Math.round(Math.hypot(...sub(b, L[i])) / 0.16));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const p = lerp(L[i], b, k / n), t = Q.length * 0.36 * turns + ph, up = abs(b[1] - L[i][1]) > 0.4 * Math.hypot(...sub(b, L[i])); // prettier-ignore
      Q.push(up ? add(p, [cos(t) * wind, 0, sin(t) * wind]) : add(p, [cos(t) * wind * 0.4, 0.04 + abs(sin(t)) * wind * 0.8, sin(t) * wind]));
    }
  });
  for (let i = 1; i < Q.length; i++) P.rod('matte', col, Q[i - 1], Q[i], r0 * (1 - (0.55 * i) / Q.length), { r2: r0 * (1 - (0.55 * (i + 1)) / Q.length), n: 5, ends: 0, surf }); // prettier-ignore
  for (let i = 0; i < ends; i++) {
    let p = Q[Math.floor((0.25 + 0.72 * r()) * (Q.length - 1))], d = unit([r() - 0.5, r() * 0.5 - 0.25, r() - 0.5]); // prettier-ignore
    for (let k = 0; k < 3; k++) {
      const q = add(p, d, 0.13 + r() * 0.12);
      P.rod('matte', dim(col, 1.12), p, q, 0.009 - k * 0.002, { n: 4, ends: 0 });
      (p = q), (d = unit(add(d, [(r() - 0.5) * 0.8, -0.28, (r() - 0.5) * 0.8])));
    }
  }
}
