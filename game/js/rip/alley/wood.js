// The carpenter's shelf: beams, lattice, sliding doors, curtains, lit things behind glass. What fronts.js and things.js are made of. Pure.
//
// Three lists that the kit does not know ride along on `out`; alley.js draws them:
//   out.soft    cloth and lettering: { P: [top left, top right, bottom right, bottom left], c | sign, amp, ph, n: [across, down] }
//   out.lamps   paper lanterns that swing: { at: where they hang, c, k: size, w }
//   out.pools   warm light on a floor or a wall: { P: corners, c, a }
import { tone, dice } from '../../map/shape.js';
import { arc } from '../../map/houses.js';
import { C } from './look.js';
import { SIGNS } from './signs.js';
const { PI, max, min, round, abs, sin, cos } = Math;
/** a plain board or beam: no shine on it. Where it lies on a wall (z 0) or stands on the ground (y 0) nobody sees that side: not drawn */
export const beam = (out, a, b, c, o) =>
  out.span(a, b, {
    m: 'wall',
    c,
    s: null,
    ...o,
    skip: (o?.skip || '') + (a[2] === 0 ? 'z' : '') + (a[1] === 0 ? 'y' : ''),
  });
/** a flat shape on a front, facing +z. pts: [x, y] */
export const flat = (out, pts, z, c, o) => out.poly(pts.map(([x, y]) => [x, y, z]), { m: 'mark', c, s: null, ...o }); // prettier-ignore
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
export const disc = (x, y, r, n = 14, ry = r) => arc(x, y, r, 0, PI * 2, n, ry).slice(0, -1);
// ---------- things in lamplight: flat colours, chosen by hand, that no shadow touches ----------
const LIT = { m: 'glow', s: null };
export const lit = {
  box(out, [x, y, z], [w, h, d], c, o = {}) {
    const a = [x - w / 2, y, z - d / 2],
      b = [x + w / 2, y + h, z + d / 2],
      q = (p, k) => out.poly(p, { ...LIT, c: tone(c, k) });
    q([[a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]], 0); // prettier-ignore
    q([[a[0], b[1], b[2]], [b[0], b[1], b[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]]], 0.3); // prettier-ignore
    if (!o.flat) {
      q([[a[0], a[1], a[2]], [a[0], a[1], b[2]], [a[0], b[1], b[2]], [a[0], b[1], a[2]]], -0.16); // prettier-ignore
      q([[b[0], a[1], b[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]]], -0.22); // prettier-ignore
    }
  },
  /** a flat shape in lamplight */
  flat: (out, pts, z, c) => out.poly(pts.map(([x, y]) => [x, y, z]), { ...LIT, c }), // prettier-ignore
  /** something round: a disc with a lighter patch, always seen from the street */
  ball(out, x, y, z, r, c, ry = r) {
    lit.flat(out, disc(x, y, r, 12, ry), z, c);
    lit.flat(out, disc(x - r * 0.25, y + ry * 0.3, r * 0.5, 8, ry * 0.45), z + 0.006, tone(c, 0.4));
  },
  jar(out, x, y, z, r, h, c, c2) {
    lit.flat(out, [[x - r, y], [x + r, y], [x + r, y + h * 0.7], [x + r * 0.7, y + h * 0.84], [x - r * 0.7, y + h * 0.84], [x - r, y + h * 0.7]], z, '#ffe9c0'); // prettier-ignore
    lit.flat(out, rect(x - r * 0.86, y + 0.012, x + r * 0.86, y + h * 0.58), z + 0.006, c);
    for (let i = 0; i < 5; i++) lit.flat(out, disc(x + r * (((i * 0.45) % 1.3) - 0.62), y + h * (0.12 + ((i * 0.31) % 0.42)), r * 0.24, 7), z + 0.012, i % 2 ? c2 : tone(c, 0.35)); // prettier-ignore
    lit.flat(out, rect(x - r * 0.8, y + h * 0.84, x + r * 0.8, y + h), z + 0.006, C.red);
  },
};
const TOYS = [C.red, C.butter, C.mint, C.pink, '#4d5ae0', C.cream, C.lilac, '#ff8f5e', '#8fd0ee'];
/** a small top, standing on its point, flat as in a picture */
export const topPic = (out, x, y, z, r, c, c2) => {
  lit.flat(out, [[x - r * 0.18, y + r * 0.45], [x, y], [x + r * 0.18, y + r * 0.45]], z, C.navy); // prettier-ignore
  lit.flat(out, disc(x, y + r * 0.72, r, 14, r * 0.42), z + 0.006, tone(c, -0.2));
  lit.flat(out, disc(x, y + r * 0.86, r, 14, r * 0.38), z + 0.012, c);
  lit.flat(out, disc(x, y + r * 0.94, r * 0.5, 12, r * 0.18), z + 0.018, c2);
  lit.flat(out, rect(x - r * 0.09, y + r * 0.95, x + r * 0.09, y + r * 1.4), z + 0.024, c2);
};
/** a shelf with a crowd of goods on it, in lamplight. what: letters: b box, j jar, t top, o ball, c capsule, s stack of thin boxes */
export function goods(out, x0, x1, y, z, what, o = {}) {
  const r = dice(o.seed || x0 * 3 + y * 7 + 2),
    cols = o.cols || TOYS,
    k = o.k || 1;
  let x = x0,
    i = 0;
  while (x < x1 - 0.07 * k) {
    const q = what[i % what.length],
      c = cols[(i * 4 + floorOf(r() * 3)) % cols.length],
      c2 = cols[(i * 4 + 3) % cols.length];
    let w = 0.16 * k;
    if (q === 'b') {
      w = (0.13 + r() * 0.1) * k;
      const h = (0.16 + r() * 0.12) * k;
      if (x + w > x1) break;
      lit.box(out, [x + w / 2, y, z], [w, h, 0.09], c);
      lit.flat(out, rect(x, y + h * 0.18, x + w, y + h * 0.36), z + 0.052, c2);
      lit.flat(out, disc(x + w / 2, y + h * 0.66, w * 0.24, 9), z + 0.052, C.cream);
    } else if (q === 'j') {
      w = 0.19 * k;
      if (x + w > x1) break;
      lit.jar(out, x + w / 2, y, z + 0.03, w * 0.46, 0.25 * k, c, c2);
    } else if (q === 't') {
      w = 0.2 * k;
      if (x + w > x1) break;
      topPic(out, x + w / 2, y, z + 0.03, w * 0.44, c, c2);
    } else if (q === 'o') {
      w = 0.17 * k;
      if (x + w > x1) break;
      lit.ball(out, x + w / 2, y + w * 0.46, z + 0.03, w * 0.46, c);
    } else if (q === 'c') {
      w = 0.12 * k;
      if (x + w > x1) break;
      lit.flat(out, disc(x + w / 2, y + w / 2, w * 0.48, 10), z + 0.03, C.cream);
      lit.flat(out, arc(x + w / 2, y + w / 2, w * 0.48, 0, PI, 6), z + 0.036, c);
    } else {
      w = 0.24 * k;
      if (x + w > x1) break;
      for (let j = 0; j < 4; j++) lit.box(out, [x + w / 2 + (j % 2) * 0.012, y + j * 0.05 * k, z], [w * 0.94, 0.046 * k, 0.1], cols[(i + j * 2) % cols.length]); // prettier-ignore
    }
    x += w + 0.025 * k;
    i++;
  }
}
const floorOf = Math.floor;
// ---------- joinery ----------
/** a frame round an opening, standing out from the wall */
export function frame(out, x0, y0, x1, y1, z, t, c, o = {}) {
  const d = o.d || 0.06;
  beam(out, [x0 - t, y1, z], [x1 + t, y1 + t, z + d + 0.01], c);
  if (!o.open) beam(out, [x0 - t, y0 - t, z], [x1 + t, y0, z + d + 0.03], tone(c, 0.08));
  beam(out, [x0 - t, y0, z], [x0, y1, z + d], c);
  beam(out, [x1, y0, z], [x1 + t, y1, z + d], c);
}
/** upright bars, broad enough to stay calm from far away. pitch, bar: metres */
export function lattice(out, x0, y0, x1, y1, z, c, o = {}) {
  const p = o.pitch || 0.15,
    b = o.bar || 0.055,
    n = max(1, round((x1 - x0) / p));
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
    out.span([x - b / 2, y0, z], [x + b / 2, y1, z + 0.035], { m: 'wall', c, s: null, skip: 'zYy' });
  }
  for (const k of o.rails || [0.5]) beam(out, [x0, y0 + (y1 - y0) * k - 0.025, z - 0.01], [x1, y0 + (y1 - y0) * k + 0.025, z + 0.028], c, { skip: 'z' }); // prettier-ignore
}
/** paper and lamplight behind a wooden grid. o: nx, ny panes; c wood; glow; two: a second tone low down, as if somebody were in there */
export function shoji(out, x0, y0, x1, y1, z, o = {}) {
  const g = o.glow || '#ffdb93',
    w = x1 - x0,
    h = y1 - y0,
    nx = o.nx ?? max(2, round(w / 0.32)),
    ny = o.ny ?? max(2, round(h / 0.36)),
    c = o.c || C.beam,
    t = o.t || 0.026;
  lit.flat(out, rect(x0, y0, x1, y1), z, g);
  lit.flat(out, [[x0, y0], [x1, y0], [x1, y0 + h * 0.3], [x0 + w * 0.4, y0 + h * 0.42], [x0, y0 + h * 0.36]], z + 0.006, tone(mixRed(g), 0)); // prettier-ignore
  for (let i = 1; i < nx; i++) beam(out, [x0 + (w * i) / nx - t / 2, y0, z], [x0 + (w * i) / nx + t / 2, y1, z + 0.02], c, { skip: 'zYy' }); // prettier-ignore
  for (let i = 1; i < ny; i++) beam(out, [x0, y0 + (h * i) / ny - t / 2, z], [x1, y0 + (h * i) / ny + t / 2, z + 0.02], c, { skip: 'zXx' }); // prettier-ignore
}
const mixRed = (g) => tone(g, -0.14);
/** sliding doors: leaves side by side, every other one a little behind. o: n leaves, c wood, low: height of the board below, glow, nx ny */
export function doors(out, x0, x1, h, z, o = {}) {
  const n = o.n || 2,
    c = o.c || C.wood,
    w = (x1 - x0) / n,
    t = o.t || 0.07,
    low = o.low ?? 0.5;
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i - (i ? 0.02 : 0),
      b = x0 + w * (i + 1) + (i < n - 1 ? 0.02 : 0),
      e = z + (i % 2 ? 0 : 0.035);
    shoji(out, a + t, low + t, b - t, h - t, e + 0.004, { nx: o.nx ?? 2, ny: o.ny ?? 3, c, glow: o.glow });
    beam(out, [a, 0.03, e], [a + t, h, e + 0.045], c, { skip: 'zy' });
    beam(out, [b - t, 0.03, e], [b, h, e + 0.045], c, { skip: 'zy' });
    beam(out, [a, h - t, e], [b, h, e + 0.045], c, { skip: 'z' });
    beam(out, [a + t / 2, 0.035, e], [b - t / 2, low, e + 0.028], tone(c, o.panel ?? 0.1), { skip: 'zXx' });
    beam(out, [a, low, e], [b, low + t, e + 0.045], c, { skip: 'z' });
    // the hollow you put your fingers in
    flat(out, disc(i % 2 ? a + t / 2 : b - t / 2, 1.0, 0.022, 8, 0.05), e + 0.049, C.navy);
  }
  beam(out, [x0 - 0.05, 0, z], [x1 + 0.05, 0.05, z + 0.14], C.stone2, { m: 'ground' });
  beam(out, [x0 - 0.05, h, z], [x1 + 0.05, h + 0.09, z + 0.1], tone(c, -0.12));
}
/** a hanging curtain in panels, with a rod. y: the rod. sign: a name in SIGNS, painted over all the panels */
export function noren(out, x0, x1, y, h, z, o = {}) {
  const n = o.n || max(2, round((x1 - x0) / 0.45)),
    w = (x1 - x0) / n,
    c = o.c || C.indigo;
  out.rod([x0 - 0.08, y + 0.02, z], [x1 + 0.08, y + 0.02, z], 0.017, { m: 'wall', c: C.pale, s: null, seg: 6 });
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i + 0.006,
      b = x0 + w * (i + 1) - 0.006;
    (out.soft ||= []).push({
      P: [out.P(a, y, z), out.P(b, y, z), out.P(b, y - h, z + 0.02), out.P(a, y - h, z + 0.02)],
      c, sign: o.sign, uv: [(a - x0) / (x1 - x0), (b - x0) / (x1 - x0)], amp: o.amp ?? 0.05, ph: i * 0.55 + (o.ph || x0), n: [3, 4],
    }); // prettier-ignore
  }
}
/** any other cloth: from the corners of its top edge down. P in the piece's own space */
export const cloth = (out, P, c, o = {}) =>
  (out.soft ||= []).push({ P: P.map((p) => out.P(...p)), c, amp: 0.05, ph: P[0][0] * 1.7, n: [2, 3], ...o });
/** lettering on a board or a wall, facing +z, its middle at x, y. w: its width; the height comes from the drawing */
export function sign(out, name, x, y, z, w, o = {}) {
  const S = SIGNS[name],
    h = (w * S.h) / S.w,
    a = o.roll || 0,
    q = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)],
    R = [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([u, v]) => q(u, v)); // prettier-ignore
  if (o.board !== undefined) {
    const t = o.t || 0.05,
      e = o.edge ?? 0.05;
    out.box([x, y, z + t / 2], [w + e * 2, h + e * 2, t], { m: 'wall', c: o.board, roll: a, s: o.s || null, d: 1 });
    z += t + 0.006;
  }
  (out.soft ||= []).push({ P: R.map(([u, v]) => out.P(u, v, z)), sign: name, uv: [0, 1], amp: 0, ph: 0, n: [1, 1] });
  return h;
}
export const lantern = (out, x, y, z, o = {}) =>
  (out.lamps ||= []).push({
    at: out.P(x, y, z),
    c: o.c || C.red,
    k: o.k || 1,
    w: o.w || 1,
    yaw: out.f.a,
    sign: o.sign,
  });
/** lamplight lying on the ground, or (wall) on the front behind a lamp */
export function pool(out, x, y, z, rx, rz, o = {}) {
  const P = Array.from({ length: 20 }, (_, i) => {
    const t = (i / 20) * PI * 2;
    // on the floor a little higher: the paving stones stand 1.5 cm out of the ground
    return o.wall ? out.P(x + cos(t) * rx, y + sin(t) * rz, z) : out.P(x + cos(t) * rx, y + 0.012, z - sin(t) * rz);
  });
  (out.pools ||= []).push({ P, c: o.c || '#ffb45e', a: o.a ?? 0.3 });
}
/** a lamp of milk glass on an arm */
export function globe(out, x, y, z, r = 0.11) {
  out.rod([x, y + r + 0.06, z - 0.18], [x, y + r + 0.06, z], 0.014, { m: 'wall', c: C.navy, s: null });
  out.lathe([x, y, z], [[0.03, r + 0.07, C.navy], [0.06, r * 0.92]].reverse(), { m: 'wall', c: C.navy, s: null, seg: 8 }); // prettier-ignore
  out.ball([x, y, z], r, { m: 'glow', c: '#fff0bf', s: null, seg: 14, rings: 9 });
}
/** a bamboo blind, let down k of the way */
export function blind(out, x0, x1, y, h, z, c = '#c79a55') {
  const n = max(3, round(h / 0.13));
  for (let i = 0; i < n; i++)
    out.poly([[x0, y - (h * (i + 1)) / n, z], [x1, y - (h * (i + 1)) / n, z], [x1, y - (h * i) / n, z], [x0, y - (h * i) / n, z]], { m: 'wall', c: i % 2 ? c : tone(c, 0.1), s: null }); // prettier-ignore
  out.rod([x0, y - h - 0.02, z + 0.02], [x1, y - h - 0.02, z + 0.02], 0.022, { m: 'wall', c: tone(c, -0.2), s: null });
}
/** boards side by side over a wall. up: standing, else lying */
export function boards(out, x0, y0, x1, y1, z, c, o = {}) {
  const L = o.up ? x1 - x0 : y1 - y0,
    n = max(1, round(L / (o.w || 0.3)));
  for (let i = 0; i < n; i++) {
    const a = (L * i) / n,
      b = (L * (i + 1)) / n,
      k = [0, 0.05, -0.04, 0.02][(i * 7) % 4],
      e = o.up ? 0 : 0.018;
    if (o.up) flat(out, rect(x0 + a, y0, x0 + b, y1), z, tone(c, k), { m: 'wall' });
    else
      out.poly([[x0, y0 + a, z + e], [x1, y0 + a, z + e], [x1, y0 + b, z], [x0, y0 + b, z]], { m: 'wall', c: tone(c, k), s: null }); // prettier-ignore
    if (!o.up) out.poly([[x0, y0 + a, z], [x1, y0 + a, z], [x1, y0 + a, z + e], [x0, y0 + a, z + e]], { m: 'wall', c: tone(c, -0.3), s: null }); // prettier-ignore
  }
  if (o.up && o.strips !== 0)
    for (let i = 0; i <= n; i++) beam(out, [x0 + (L * i) / n - 0.018, y0, z], [x0 + (L * i) / n + 0.018, y1, z + 0.022], tone(c, -0.14), { skip: 'zYy' }); // prettier-ignore
}
export { TOYS, tone, dice, arc, abs, min };
