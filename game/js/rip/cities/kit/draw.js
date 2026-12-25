// Pencil and brush: the small shapes everything else in a city is made of. Pure, runs in node.
// Every function takes `out` first: the clay of game/js/map/shape.js (box, span, poly, lathe, rod, leaves, in, with ...). Read its head once.
// Three rules. Colours are flat: two to four planes for a thing. Whatever lies on a wall is `mark` (throws no shadow, never flickers).
// Things in lamplight are `lit`: colours chosen by hand that no shadow touches.
//
// Lists that ride along on `out` and are drawn by layer.js, each as one draw for the whole city:
//   out.soft   cloth and lettering      out.lamps   lanterns      out.pools   lamplight on a floor or wall
//   out.steam  [x, y, z, size, height]  out.holds   edges for hands
import { tone, mix, dice } from '../../../map/shape.js';
import { arc } from '../../../map/houses.js';
const { PI, max, min, round, sin, cos, floor } = Math;
/** the colours of the whole game. A city brings its own for walls and ground */
export const HUE = { red: '#f2552c', red2: '#d13048', coral: '#ff7a59', pink: '#e8447a', butter: '#ffd56b', cream: '#fff1d6', lilac: '#b9a5e8', cobalt: '#3f4bd1', navy: '#1e1b45', plum: '#4a2747', sky: '#8fd0ee', mint: '#8fe3cf', leaf: '#6f8f45', leaf2: '#86a44e', iron: '#3a3560', earth: '#5a3040' }; // prettier-ignore
/** a plain board or beam from corner to corner. Only drawn */
export const beam = (out, a, b, c, o) => out.span(a, b, { m: 'wall', c, s: null, ...o });
/** a flat shape on a front, facing +z. pts: [x, y] turning left */
export const flat = (out, pts, z, c, o) => out.poly(pts.map(([x, y]) => [x, y, z]), { m: 'mark', c, s: null, ...o }); // prettier-ignore
/** a flat shape on the ground. pts: [x, z], either way round. y: 3 mm for the first layer, more for the next */
export const floorOn = (out, pts, c, y = 0.003, o) => {
  const a = pts.reduce((q, [x, z], i) => q + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * z, 0);
  out.poly(
    (a > 0 ? [...pts].reverse() : pts).map(([x, z]) => [x, y, z]),
    { m: 'ground', c, s: null, ...o },
  );
};
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
export const disc = (x, y, r, n = 14, ry = r) => arc(x, y, r, 0, PI * 2, n, ry).slice(0, -1);
/** a calm uneven patch of ground */
export const blob = (out, x, z, a, b, c, y = 0.003, seed = 1) =>
  floorOn(out, Array.from({ length: 16 }, (_, i) => {
    const t = (i / 16) * 2 * PI, l = 1 + 0.13 * sin(2 * t + seed) + 0.08 * sin(3 * t - seed * 2);
    return [x + cos(t) * a * l, z + sin(t) * b * l];
  }), c, y); // prettier-ignore
/** a flat ring of the ground from r0 to r1, or a part of it. a0, a1: from +x towards +z, radians. n: into how many flags, gap: the joint */
export const ring = (out, x, z, r0, r1, c, y = 0.003, { a0 = 0, a1 = PI * 2, n = 48, gap = 0, cs, o } = {}) => {
  for (let i = 0; i < n; i++) {
    const g = gap / 2,
      a = a0 + ((a1 - a0) * i) / n,
      b = a0 + ((a1 - a0) * (i + 1)) / n,
      p = (t, r, k) => [x + cos(t + (k * g) / r) * r, z + sin(t + (k * g) / r) * r];
    floorOn(
      out,
      r0 > 0
        ? [p(a, r0 + g, 1), p(a, r1 - g, 1), p(b, r1 - g, -1), p(b, r0 + g, -1)]
        : [[x, z], p(a, r1 - g, 1), p(b, r1 - g, -1)],
      cs ? cs(i) : c,
      y,
      o,
    );
  }
};
// ---------- things in lamplight ----------
const LIT = { m: 'glow', s: null };
export const lit = {
  /** x, z: its middle. y: its foot */
  box(out, [x, y, z], [w, h, d], c, o = {}) {
    const a = [x - w / 2, y, z - d / 2],
      b = [x + w / 2, y + h, z + d / 2],
      q = (p, k) => out.poly(p, { ...LIT, c: tone(c, k) });
    q([[a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]], 0); // prettier-ignore
    q([[a[0], b[1], b[2]], [b[0], b[1], b[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]]], 0.3); // prettier-ignore
    if (o.flat) return;
    q([[a[0], a[1], a[2]], [a[0], a[1], b[2]], [a[0], b[1], b[2]], [a[0], b[1], a[2]]], -0.16); // prettier-ignore
    q([[b[0], a[1], b[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]]], -0.22); // prettier-ignore
  },
  flat: (out, pts, z, c) => out.poly(pts.map(([x, y]) => [x, y, z]), { ...LIT, c }), // prettier-ignore
  /** something round, seen from the street */
  ball(out, x, y, z, r, c, ry = r) {
    lit.flat(out, disc(x, y, r, 12, ry), z, c);
    lit.flat(out, disc(x - r * 0.25, y + ry * 0.3, r * 0.5, 8, ry * 0.45), z + 0.003, tone(c, 0.4));
  },
  jar(out, x, y, z, r, h, c, c2, lid = HUE.red) {
    lit.flat(out, [[x - r, y], [x + r, y], [x + r, y + h * 0.7], [x + r * 0.7, y + h * 0.84], [x - r * 0.7, y + h * 0.84], [x - r, y + h * 0.7]], z, '#ffe9c0'); // prettier-ignore
    lit.flat(out, rect(x - r * 0.86, y + 0.012, x + r * 0.86, y + h * 0.58), z + 0.003, c);
    for (let i = 0; i < 5; i++) lit.flat(out, disc(x + r * (((i * 0.45) % 1.3) - 0.62), y + h * (0.12 + ((i * 0.31) % 0.42)), r * 0.24, 7), z + 0.005, i % 2 ? c2 : tone(c, 0.35)); // prettier-ignore
    lit.flat(out, rect(x - r * 0.8, y + h * 0.84, x + r * 0.8, y + h), z + 0.004, lid);
  },
  bottle(out, x, y, z, h, c, label = HUE.cream) {
    const r = h * 0.15;
    lit.flat(out, [[x - r, y], [x + r, y], [x + r, y + h * 0.58], [x + r * 0.36, y + h * 0.76], [x + r * 0.36, y + h], [x - r * 0.36, y + h], [x - r * 0.36, y + h * 0.76], [x - r, y + h * 0.58]], z, c); // prettier-ignore
    lit.flat(out, rect(x - r, y + h * 0.18, x + r, y + h * 0.44), z + 0.003, label);
  },
  /** books side by side from x0 to x1 */
  books(out, x0, x1, y, z, h, seed = 1, cols = TOYS) {
    const r = dice(seed + x0 * 3 + y * 7);
    for (let x = x0, i = 0; x < x1 - 0.03; i++) {
      const w = min(x1 - x, 0.035 + r() * 0.045),
        k = h * (0.72 + r() * 0.26),
        c = cols[floor(r() * cols.length)];
      lit.box(out, [x + w / 2, y, z], [w - 0.004, k, 0.12], c, { flat: 1 });
      if (i % 3) lit.flat(out, rect(x + 0.006, y + k * 0.7, x + w - 0.01, y + k * 0.78), z + 0.062, tone(c, 0.5));
      x += w;
    }
  },
};
export const TOYS = [HUE.red, HUE.butter, HUE.mint, HUE.pink, '#4d5ae0', HUE.cream, HUE.lilac, '#ff8f5e', HUE.sky];
/** a small top on its point, flat as in a picture */
export const topPic = (out, x, y, z, r, c, c2) => {
  lit.flat(out, [[x - r * 0.18, y + r * 0.45], [x, y], [x + r * 0.18, y + r * 0.45]], z, HUE.navy); // prettier-ignore
  lit.flat(out, disc(x, y + r * 0.72, r, 14, r * 0.42), z + 0.002, tone(c, -0.2));
  lit.flat(out, disc(x, y + r * 0.86, r, 14, r * 0.38), z + 0.004, c);
  lit.flat(out, disc(x, y + r * 0.94, r * 0.5, 12, r * 0.18), z + 0.006, c2);
  lit.flat(out, rect(x - r * 0.09, y + r * 0.95, x + r * 0.09, y + r * 1.4), z + 0.008, c2);
};
/** the inside of an open shop: walls, ceiling and floor of a box behind the front line, in lamplight. x0..x1, h high, d deep */
export const inside = (out, x0, x1, h, d, c, o = {}) => {
  const q = (p, k, col = c) => out.poly(p, { ...LIT, c: tone(col, k) }),
    z = -d + 0.012,
    f = 0.004;
  q([[x0, 0, z], [x1, 0, z], [x1, h, z], [x0, h, z]], 0.12); // prettier-ignore
  q([[x0 + f, 0, 0], [x0 + f, 0, z], [x0 + f, h, z], [x0 + f, h, 0]], -0.06); // prettier-ignore
  q([[x1 - f, 0, z], [x1 - f, 0, 0], [x1 - f, h, 0], [x1 - f, h, z]], -0.12); // prettier-ignore
  q([[x0, h - f, z], [x1, h - f, z], [x1, h - f, 0], [x0, h - f, 0]], -0.18); // prettier-ignore
  q([[x0, f, 0], [x1, f, 0], [x1, f, z], [x0, f, z]], -0.1, o.floor || c); // prettier-ignore
};
/** a board in lamplight, y: its upper side */
export const shelf = (out, x0, x1, y, z, d = 0.2, c = '#b5663a') => lit.box(out, [(x0 + x1) / 2, y - 0.035, z + d / 2], [x1 - x0, 0.035, d], c); // prettier-ignore
/** a counter one can lean on: solid */
export const counter = (out, x0, x1, z0, z1, h, c, top = HUE.cream) => {
  out.span([x0, 0, z0], [x1, h - 0.05, z1], { m: 'wall', c, s: 'wood', skip: 'y' });
  out.span([x0 - 0.04, h - 0.05, z0 - 0.02], [x1 + 0.04, h, z1 + 0.06], { m: 'wall', c: top, s: 'wood', d: 1 });
};
/** a crowd of goods on a shelf, in lamplight. what: letters by turns: b box, j jar, t top, o ball, v bottle, s stack of thin boxes, k books, _ a gap */
export function goods(out, x0, x1, y, z, what, o = {}) {
  const r = dice(o.seed || x0 * 3 + y * 7 + 2),
    cols = o.cols || TOYS,
    k = o.k || 1,
    W = { b: 0.18, j: 0.19, t: 0.2, o: 0.17, v: 0.1, s: 0.24, k: 0.4, _: 0.12 };
  for (let x = x0, i = 0; ; i++) {
    const q = what[i % what.length],
      w = (W[q] || 0.18) * k * (q === 'b' ? 0.8 + r() * 0.5 : 1),
      m = x + w / 2,
      c = cols[(i * 4 + floor(r() * 3)) % cols.length],
      c2 = cols[(i * 4 + 3) % cols.length];
    if (x + w > x1) break;
    if (q === 'b') {
      const h = (0.16 + r() * 0.12) * k;
      lit.box(out, [m, y, z], [w, h, 0.09], c);
      lit.flat(out, rect(x, y + h * 0.18, x + w, y + h * 0.36), z + 0.048, c2);
      lit.flat(out, disc(m, y + h * 0.66, w * 0.24, 9), z + 0.049, HUE.cream);
    } else if (q === 'j') lit.jar(out, m, y, z + 0.03, w * 0.46, 0.25 * k, c, c2);
    else if (q === 't') topPic(out, m, y, z + 0.03, w * 0.44, c, c2);
    else if (q === 'o') lit.ball(out, m, y + w * 0.46, z + 0.03, w * 0.46, c);
    else if (q === 'v') lit.bottle(out, m, y, z + 0.03, 0.3 * k, c, c2);
    else if (q === 'k') lit.books(out, x, x + w, y, z, 0.26 * k, i + 1, cols);
    else if (q === 's') for (let j = 0; j < 4; j++) lit.box(out, [m + (j % 2) * 0.012, y + j * 0.05 * k, z], [w * 0.94, 0.046 * k, 0.1], cols[(i + j * 2) % cols.length]); // prettier-ignore
    x += w + 0.025 * k;
  }
}
// ---------- cloth, light, edges ----------
/** cloth that moves in the wind, from its top edge down. P: top left, top right, bottom right, bottom left. o: amp, ph, n: [across, down] */
export const cloth = (out, P, c, o = {}) =>
  (out.soft ||= []).push({ P: P.map((p) => out.P(...p)), c, amp: 0.05, ph: P[0][0] * 1.7, n: [2, 3], ...o });
/** a string of washing between two points. what: letters: t towel, s shirt, h sheet, k small things */
export function washing(
  out,
  [x0, y0, z0],
  [x1, y1, z1],
  what,
  cols = [HUE.cream, HUE.sky, HUE.butter, HUE.coral, HUE.mint],
) {
  // prettier-ignore
  const W = { t: 0.42, s: 0.56, h: 0.95, k: 0.3 },
    L = [...what],
    long = Math.hypot(x1 - x0, z1 - z0),
    gap = (long - L.reduce((a, k) => a + W[k], 0)) / (L.length + 1),
    at = (s, d = 0) => {
      const t = s / long;
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 0.1 * 4 * t * (1 - t) - d, z0 + (z1 - z0) * t];
    };
  let s = gap;
  for (let i = 0; i < 8; i++) out.rod(at((long * i) / 8), at((long * (i + 1)) / 8), 0.008, { m: 'thin', c: '#8a7f9a', s: null, seg: 4, open: 1 }); // prettier-ignore
  L.forEach((k, i) => {
    const w = W[k],
      h = { t: 0.62, s: 0.62, h: 1.0, k: 0.26 }[k],
      c = cols[i % cols.length];
    cloth(out, [at(s), at(s + w), at(s + w, h), at(s, h)], c, { n: [4, 4], amp: 0.09, ph: i * 1.3 });
    if (k === 's') for (const [a, b] of [[-0.14, 0], [w, w + 0.14]]) cloth(out, [at(s + a, 0.02), at(s + b, 0.02), at(s + b, 0.22), at(s + a, 0.22)], c, { n: [1, 2], amp: 0.08, ph: i * 1.3 }); // prettier-ignore
    if (k === 't') cloth(out, [at(s, h * 0.72), at(s + w, h * 0.72), at(s + w, h * 0.84), at(s, h * 0.84)].map(([x, y, z]) => [x, y, z + 0.012]), tone(c, -0.25), { n: [4, 1], amp: 0.07, ph: i * 1.3 }); // prettier-ignore
    s += w + gap;
  });
}
/** a paper or cloth lantern that hangs from x, y, z. o: c, k: size, w: fatter */
export const lantern = (out, x, y, z, o = {}) =>
  (out.lamps ||= []).push({ at: out.P(x, y, z), c: o.c || HUE.red, k: o.k || 1, w: o.w || 1, yaw: out.f.a });
/** lamplight or a patch of sun lying on the ground; wall: 1 on the front behind a lamp. a: how strong */
export function pool(out, x, y, z, rx, rz, o = {}) {
  const P = Array.from({ length: 20 }, (_, i) => {
    const t = (i / 20) * PI * 2;
    return o.wall ? out.P(x + cos(t) * rx, y + sin(t) * rz, z) : out.P(x + cos(t) * rx, y, z - sin(t) * rz);
  });
  (out.pools ||= []).push({ P, c: o.c || '#ffb45e', a: o.a ?? 0.3 });
}
export const steam = (out, x, y, z, k = 0.3, h = 1.2) => (out.steam ||= []).push([...out.P(x, y, z), k, h]);
/** an edge hands can hold: from (x0, y, z) to (x1, y, z), hanging in front of it (+z). It needs 1.6 m of free air under it */
export const holdOn = (out, x0, x1, y, z) => {
  const n = out.N(0, 0, 1);
  (out.holds ||= []).push([...out.P(max(x0, x1), y, z), ...out.P(min(x0, x1), y, z), n[0], n[2], 0]);
};
/** a wire or a string that hangs down by sag. Gives at(t) with t 0..1, for whatever hangs on it. In the piece's own space */
export function cable(out, a, b, sag = 0.4, o = {}) {
  const n = o.n || 8,
    at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) out.rod(at(i / n), at((i + 1) / n), o.r || 0.012, { m: 'thin', c: o.c || HUE.iron, s: null, seg: 4, open: 1 }); // prettier-ignore
  return at;
}
/**
 * Lettering of a city: const sign = signer(SIGNS), with SIGNS from the city's own signs.js. Then
 * sign(out, name, x, y, z, w, { board: colour, t, edge, roll, s }) on a front, its middle at x, y, w metres wide. Gives its height
 */
export const signer =
  (SIGNS) =>
  (out, name, x, y, z, w, o = {}) => {
    const S = SIGNS[name];
    if (!S) throw new Error('no such sign: ' + name);
    const h = (w * S.h) / S.w,
    a = o.roll || 0,
    q = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)],
    R = [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([u, v]) => q(u, v)); // prettier-ignore
    if (o.board) {
      const t = o.t || 0.05,
        e = o.edge ?? 0.05;
      out.box([x, y, z + t / 2], [w + e * 2, h + e * 2, t], { m: 'wall', c: o.board, roll: a, s: o.s || null, d: 1 });
      z += t + 0.006;
    }
    (out.soft ||= []).push({ P: R.map(([u, v]) => out.P(u, v, z)), sign: name, uv: [0, 1], amp: 0, ph: 0, n: [1, 1] });
    return h;
  };
export { tone, mix, dice, arc };
