// Houses: walls with real openings, tin that is really corrugated, windows, doors, balconies, cornices and roofs.
// A wall is described flat, as you look at it: x from its left end, y up, and z out of the wall towards you.
import { dice, tone, mix } from './shape.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI, min, max, abs, floor, round } = Math,
  { sin, cos, hypot } = exact;
const INK = '#17163a',
  RIB = [
    [0, 0],
    [0.36, 0],
    [0.5, 1],
    [0.86, 1],
  ];
/** upright bars closer together than a ball is thick: to the ball they are one thin wall, and that is the truth */
export function pickets(out, a, b, h, o = {}) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    l = hypot(dx, dz),
    yaw = exact.atan2(-dz, dx),
    n = max(1, round(l / (o.gap || 0.165))),
    c = o.c || '#2f5d66',
    low = o.low ?? 0.09,
    slope = exact.atan2(dy, l),
    len = hypot(l, dy),
    M = (t, y) => [a[0] + dx * t, a[1] + dy * t + y, a[2] + dz * t];
  for (let i = 0; i < n; i++)
    out.box(M((i + 0.5) / n, (low + h) / 2), [0.026, h - low, 0.022], { m: 'thin', c, yaw, s: null, skip: 'Yy' });
  out.box(M(0.5, low), [len, 0.035, 0.034], { m: 'thin', c, yaw, roll: slope, s: null });
  out.box(M(0.5, h), [len + 0.04, 0.055, 0.075], { m: 'thin', c: o.top || c, yaw, roll: slope, s: o.s, p: o.p });
  if (abs(dy) < 1e-4) out.hardBox(M(0.5, (low + h) / 2), [l, h - low, 0.03], { yaw, s: o.s });
  else out.skin([M(0, low), M(1, low), M(1, h), M(0, h)], [0, 1, 2, 0, 2, 3], { s: o.s });
  for (let i = 0, k = max(1, round(l / (o.post || 1.7))); i <= k; i++)
    if (!(o.open && (i === 0 || i === k)))
      out.box(M(i / k, (h + 0.04) / 2), [0.055, h + 0.04, 0.055], { m: 'thin', c: o.top || c, yaw, s: o.s, d: 1 });
}
/** a small round-ish shape made of straight bits, as [x, y] */
export const arc = (x, y, r, a0, a1, n, ry = r) =>
  Array.from({ length: n + 1 }, (_, i) => [
    x + r * cos(a0 + ((a1 - a0) * i) / n),
    y + ry * sin(a0 + ((a1 - a0) * i) / n),
  ]);

// ---- what goes into a hole in a wall ----
const REC = 0.11;
function reveal(out, x, y, w, h, r, c, s = null, f = 0) {
  const o = { c, s, d: 1, two: f > 0 ? 1 : 0, back: c },
    q = (a, b, e, g) => out.poly([a, b, e, g], o);
  // f: as far out as the boards or the tin round it, or you could look in behind them
  q([x, y, f], [x, y, -r], [x, y + h, -r], [x, y + h, f]);
  q([x + w, y, -r], [x + w, y, f], [x + w, y + h, f], [x + w, y + h, -r]);
  q([x, y + h, -r], [x + w, y + h, -r], [x + w, y + h, f], [x, y + h, f]);
  q([x, y, f], [x + w, y, f], [x + w, y, -r], [x, y, -r]);
}
/** how far boards and tin stand off the wall */
const skinOf = (H) => (!H.clad || H.clad === 'plaster' ? 0.004 : 0.028);
/** glass, painted: dark, a warm curtain, one slab of sky in it */
function glass(out, x, y, w, h, z, o, r) {
  const flat = (pts, c, k = 1) =>
    out.poly(
      pts.map(([a, b]) => [x + a * w, y + b * h, z + 0.004 * k]),
      { m: 'mark', c, s: null },
    );
  if (o.lit) {
    out.span([x, y, z - 0.12], [x + w, y + h, z], {
      m: 'glow',
      c: '#ffcf7a',
      p: o.p && o.p + '.window',
      d: 1,
      skip: 'XxYyz',
    });
    flat(
      [
        [0, 0],
        [1, 0],
        [1, 0.34],
        [0.62, 0.42],
        [0, 0.3],
      ],
      '#f2994a',
    );
  } else {
    out.span([x, y, z - 0.12], [x + w, y + h, z], {
      m: 'glass',
      c: o.glass || INK,
      p: o.p && o.p + '.window',
      d: 1,
      skip: 'XxYyz',
    });
    flat(
      [
        [0.0, 0.62],
        [0.55, 1],
        [0.0, 1],
      ],
      '#6f9cc4',
    );
  }
  const k = o.curtain ?? floor(r() * 5),
    c = o.lit ? '#fff0c4' : r.of(['#f0dcc0', '#e7c3b4', '#cfdcd8']);
  if (k === 0)
    flat(
      [
        [0, 0.5],
        [1, 0.5],
        [1, 1],
        [0, 1],
      ],
      c,
      2,
    );
  if (k === 1)
    flat(
      [
        [0, 0],
        [0.2, 0],
        [0.34, 1],
        [0, 1],
      ],
      c,
      2,
    ),
      flat(
        [
          [0.8, 0],
          [1, 0],
          [1, 1],
          [0.66, 1],
        ],
        c,
        2,
      );
  if (k === 2)
    flat(
      [
        [0, 0],
        [0.42, 0],
        [0.46, 1],
        [0, 1],
      ],
      c,
      2,
    );
  if (o.cat) {
    const q = o.cat === 1 ? '#1e1b45' : '#f2752c';
    flat(
      [
        [0.5, 0],
        [0.86, 0],
        [0.86, 0.2],
        [0.78, 0.36],
        [0.6, 0.36],
        [0.52, 0.2],
      ],
      q,
      3,
    );
    flat(
      [
        [0.57, 0.33],
        [0.81, 0.33],
        [0.83, 0.56],
        [0.75, 0.47],
        [0.64, 0.47],
        [0.56, 0.56],
      ],
      q,
      4,
    );
  }
}
const MAKE = {
  /** options: style plain | arch | bare, shut: colour of open shutters, box: colour of flowers, lit, cat, bars */
  win(out, [x, y, w, h], o, H, r) {
    const T = o.trim || H.trim,
      s = 0.1,
      z = -REC,
      sash = o.sash || H.sash || tone(T, 0.35),
      P = H.p;
    reveal(out, x, y, w, h, REC, tone(T, -0.25), null, skinOf(H));
    glass(out, x, y, w, h, z, { ...o, p: P }, r);
    const bar = (a, b, c, d) => out.span([a, b, z], [c, d, z + 0.036], { c: sash, s: null, skip: 'z' });
    bar(x, y, x + 0.055, y + h),
      bar(x + w - 0.055, y, x + w, y + h),
      bar(x, y, x + w, y + 0.06),
      bar(x, y + h - 0.055, x + w, y + h);
    // one bar and no more: tall windows are split down the middle, wide ones across
    if (w > h * 0.62 && !o.split) bar(x, y + h * 0.6 - 0.03, x + w, y + h * 0.6 + 0.03);
    else if (w > 0.6) bar(x + w / 2 - 0.03, y, x + w / 2 + 0.03, y + h);
    if (o.style === 'arch') {
      const R = w / 2,
        n = 6;
      for (const q of [-1, 1]) {
        const pts = [[x + R + q * R, y + h], ...arc(x + R, y + h - R, R, q > 0 ? 0 : PI, PI / 2, n)];
        out.prism(pts, -REC, 0.004, { c: H.color, s: null });
      }
      const A = arc(x + R, y + h - R, R + s / 2, 0, PI, 8);
      for (let i = 0; i < 8; i++)
        out.box(
          [(A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2, 0.025],
          [hypot(A[i][0] - A[i + 1][0], A[i][1] - A[i + 1][1]) + 0.02, s, 0.06],
          { c: T, roll: exact.atan2(A[i + 1][1] - A[i][1], A[i + 1][0] - A[i][0]), d: 1 },
        );
      for (const q of [x - s, x + w]) out.span([q, y, -0.01], [q + s, y + h - R, 0.055], { c: T, d: 1 });
    } else if (o.style !== 'bare') {
      for (const q of [x - s, x + w]) out.span([q, y, -0.06], [q + s, y + h, 0.055], { c: T, d: 1, skip: 'z' });
      const e = o.style === 'hood' ? 0.2 : 0.07;
      out.span([x - s - 0.03, y + h, -0.01], [x + w + s + 0.03, y + h + s + 0.02, e], { c: T, d: 1, skip: 'z' });
      if (o.style === 'peak')
        out.prism(
          [
            [x - s - 0.05, y + h + s + 0.02],
            [x + w + s + 0.05, y + h + s + 0.02],
            [x + w / 2, y + h + s + 0.34],
          ],
          -0.01,
          0.1,
          { c: T, d: 1 },
        );
    }
    const S = o.sill ?? 0.16;
    out.span([x - s - 0.04, y - 0.09, -0.01], [x + w + s + 0.04, y, S], {
      c: tone(T, 0.1),
      p: P && P + '.sill',
      d: 1,
      skip: 'z',
    });
    if (o.shut)
      for (const q of [0, 1]) {
        const a = q ? x + w + s * 0.6 : x - w / 2 - s * 0.6;
        out.span([a, y + 0.01, 0.01], [a + w / 2, y + h - 0.01, 0.065], { c: o.shut, d: 1 });
        for (const [k0, k1] of [
          [0.08, 0.46],
          [0.54, 0.92],
        ])
          out.poly(
            [
              [a + 0.07, y + h * k0, 0.069],
              [a + w / 2 - 0.07, y + h * k0, 0.069],
              [a + w / 2 - 0.07, y + h * k1, 0.069],
              [a + 0.07, y + h * k1, 0.069],
            ],
            { m: 'mark', c: tone(o.shut, -0.3), s: null },
          );
      }
    if (o.box) {
      out.span([x - 0.02, y - 0.02, S - 0.04], [x + w + 0.02, y + 0.17, S + 0.18], { c: '#a8432f', d: 1 });
      // one low green cushion with round heads of flowers on it
      const n = round(w / 0.3),
        top = tone(o.box, 0.22),
        low = tone(o.box, -0.22);
      for (let i = 0; i < n; i++) {
        const u = x + ((i + 0.5) * w) / n;
        out.leaves([u, y + 0.2, S + 0.08], 0.15, {
          c: '#4c6b3c',
          top: '#54733f',
          low: '#3a5236',
          tufts: 0,
          seg: 10,
          rings: 5,
          d: 1,
          seed: i + 3,
        });
        for (const [a, b, c, q] of [
          [-0.085, 0.13, 0.05, 0.075],
          [0.05, 0.16, 0.0, 0.085],
          [0.1, 0.09, 0.1, 0.062],
          [-0.02, 0.07, 0.135, 0.058],
        ])
          out.leaves([u + a, y + 0.2 + b, S + 0.08 + c], q, {
            c: o.box,
            top,
            low,
            tufts: 0,
            seg: 8,
            rings: 5,
            d: 1,
            seed: i + b,
          });
      }
    }
    if (o.bars)
      for (let i = 0, n = round(w / 0.16); i <= n; i++)
        out.span([x + (i * w) / n - 0.012, y, 0.02], [x + (i * w) / n + 0.012, y + h, 0.045], {
          m: 'prop',
          c: '#2a2f55',
          s: null,
        });
  },
  /** col, style: plank | panel | glazed, fan: a window over it, surf: its own surface name, step */
  door(out, [x, y, w, h], o, H, r) {
    const T = o.trim || H.trim,
      C = o.col || '#c5473c',
      z = -0.14,
      s = 0.13,
      top = o.fan === 0 ? h : h - 0.42,
      own = o.surf ? { s: o.surf } : { p: H.p && H.p + '.door', d: H.p ? 0 : 1 };
    reveal(out, x, y, w, h, -z, tone(T, -0.3), null, skinOf(H));
    out.span([x, y, z - 0.1], [x + w, y + top, z + 0.045], { c: C, ...own, skip: 'XxYyz' });
    const f = (x0, y0, x1, y1, c) =>
      out.poly(
        [
          [x + x0 * w, y + y0 * top, z + 0.05],
          [x + x1 * w, y + y0 * top, z + 0.05],
          [x + x1 * w, y + y1 * top, z + 0.05],
          [x + x0 * w, y + y1 * top, z + 0.05],
        ],
        { m: 'mark', c, s: null },
      );
    const D = tone(C, -0.28),
      L = tone(C, 0.22);
    if (o.style === 'plank') for (let i = 1; i < 5; i++) f(i / 5 - 0.012, 0.02, i / 5 + 0.012, 0.98, D);
    else {
      f(0.12, 0.08, 0.45, 0.4, D), f(0.55, 0.08, 0.88, 0.4, D);
      f(0.12, 0.47, 0.45, 0.93, o.style === 'glazed' ? INK : D),
        f(0.55, 0.47, 0.88, 0.93, o.style === 'glazed' ? INK : D);
      f(0.12, 0.4, 0.45, 0.42, L),
        f(0.55, 0.4, 0.88, 0.42, L),
        f(0.12, 0.93, 0.45, 0.95, L),
        f(0.55, 0.93, 0.88, 0.95, L);
    }
    out.ball([x + w * 0.88, y + top * 0.46, z + 0.075], 0.035, { m: 'metal', c: '#ffd56b', d: 1, seg: 8, rings: 5 });
    if (o.fan !== 0) {
      glass(out, x, y + top + 0.05, w, h - top - 0.05, z, { p: H.p, curtain: 9, lit: o.lit }, r);
      out.span([x, y + top, z - 0.1], [x + w, y + top + 0.06, -0.02], { c: T, d: 1, skip: 'z' });
    }
    for (const q of [x - s, x + w])
      out.span([q, y - (o.drop ?? y), -0.01], [q + s, y + h, 0.07], { c: T, d: 1, skip: 'z' });
    out.span([x - s - 0.05, y + h, -0.01], [x + w + s + 0.05, y + h + 0.17, 0.13], { c: T, d: 1, skip: 'z' });
    if (o.step !== 0)
      out.span([x - 0.14, y - (o.drop ?? y), 0.0], [x + w + 0.14, y, 0.36], {
        m: 'ground',
        c: '#d9cbb8',
        p: H.p && H.p + '.step',
        d: H.p ? 0 : 1,
        skip: 'zy',
      });
  },
  /** a rolled-down shop shutter. col, art: a picture sprayed on it */
  roll(out, [x, y, w, h], o, H) {
    const C = o.col || '#2f8f8b',
      z = -0.09,
      n = max(4, round(h / 0.17)),
      own = o.surf ? { s: o.surf } : { p: H.p && H.p + '.shutter' };
    reveal(out, x, y, w, h, -z + 0.03, tone(H.trim, -0.35), null, skinOf(H));
    for (let i = 0; i < n; i++) {
      const a = y + (h * i) / n,
        b = y + (h * (i + 0.72)) / n,
        e = y + (h * (i + 1)) / n;
      out.poly(
        [
          [x, a, z + 0.02],
          [x + w, a, z + 0.02],
          [x + w, b, z],
          [x, b, z],
        ],
        { m: 'metal', c: C, s: null },
      );
      out.poly(
        [
          [x, b, z],
          [x + w, b, z],
          [x + w, e, z + 0.02],
          [x, e, z + 0.02],
        ],
        { m: 'metal', c: tone(C, 0.25), s: null },
      );
    }
    out.hardBox([x + w / 2, y + h / 2, z - 0.09], [w, h, 0.2], own);
    out.span([x - 0.1, y + h - 0.02, -0.02], [x + w + 0.1, y + h + 0.24, 0.17], {
      c: tone(C, -0.2),
      ...own,
      d: 1,
      skip: 'z',
    });
    for (const q of [x - 0.09, x + w])
      out.span([q, y, -0.02], [q + 0.09, y + h, 0.05], { c: tone(C, -0.35), d: 1, skip: 'z' });
    if (o.art) out.picture(o.art, x + w * 0.04, y + 0.35, z + 0.026, w * 0.92, o.artH || 1.7);
  },
  /** a shop window: goods on two shelves. goods: list of colours */
  shop(out, [x, y, w, h], o, H, r) {
    const T = o.trim || H.trim;
    reveal(out, x, y, w, h, REC, tone(T, -0.3), null, skinOf(H));
    out.span([x, y, -0.24], [x + w, y + h, -REC], {
      m: 'glass',
      c: '#1c1838',
      p: H.p && H.p + '.window',
      d: 1,
      skip: 'XxYyz',
    });
    const q = (a, b, c, d, col, k = 1) =>
      out.poly(
        [
          [a, b],
          [c, b],
          [c, d],
          [a, d],
        ].map(([u, v]) => [u, v, -REC + 0.004 * k]),
        { m: 'mark', c: col, s: null },
      );
    for (const v of [0.12, 0.5]) {
      q(x, y + h * v - 0.05, x + w, y + h * v, '#a9714a');
      for (let u = x + 0.12; u < x + w - 0.2; ) {
        const a = r.in(0.12, 0.26),
          b = r.in(0.14, h * 0.27);
        q(
          u,
          y + h * v,
          u + a,
          y + h * v + b,
          r.of(o.goods || ['#f2b134', '#e4572e', '#fff1d6', '#2a9d8f', '#e07a9a']),
          2,
        );
        u += a + r.in(0.05, 0.16);
      }
    }
    q(x, y + h * 0.86, x + w, y + h, '#ffcf7a', 2);
    for (const e of [x - 0.1, x + w]) out.span([e, y, -0.01], [e + 0.1, y + h, 0.07], { c: T, d: 1, skip: 'z' });
    out.span([x - 0.1, y - 0.1, -0.01], [x + w + 0.1, y, 0.12], { c: T, d: 1, skip: 'z' });
    out.span([x - 0.13, y + h, -0.01], [x + w + 0.13, y + h + 0.13, 0.12], { c: T, d: 1, skip: 'z' });
  },
  /** nothing but the hole: what is behind it is drawn by somebody else */
  gap() {},
  /** a dark opening with something in the shade of it */
  arch(out, [x, y, w, h], o, H) {
    const D = o.deep || 0.5,
      c = o.col || tone(H.color, -0.55),
      R = min(w / 2, h);
    out.poly(
      [
        [x, y, -D],
        [x + w, y, -D],
        [x + w, y + h, -D],
        [x, y + h, -D],
      ],
      { c, d: 1 },
    );
    reveal(out, x, y, w, h, D, tone(H.color, -0.35), H.s);
    if (o.doors) {
      // a boat shed's doors: planks, a bar across, and a fanlight
      const f = (a, b, a1, b1, k) =>
        out.poly(
          [
            [x + a * w, y + b, 0.004 - D],
            [x + a1 * w, y + b, 0.004 - D],
            [x + a1 * w, y + b1, 0.004 - D],
            [x + a * w, y + b1, 0.004 - D],
          ],
          { m: 'mark', c: k, s: null },
        );
      const top = h - R;
      for (let i = 1; i < 10; i++)
        f(i / 10 - (i === 5 ? 0.008 : 0.003), 0, i / 10 + (i === 5 ? 0.008 : 0.003), top, tone(c, -0.4));
      for (const v of [0.12, 0.52, 0.9]) f(0, top * v, 1, top * v + 0.16, tone(c, 0.2));
      f(0, top - 0.02, 1, top + 0.14, tone(H.color, 0.2));
      f(0, top + 0.14, 1, h, '#2b2f5c');
      for (let i = 1; i < 6; i++) f(i / 6 - 0.006, top + 0.14, i / 6 + 0.006, h, tone(H.color, 0.1));
    }
    for (const q of [-1, 1]) {
      const pts = [[x + w / 2 + (q * w) / 2, y + h], ...arc(x + w / 2, y + h - R, w / 2, q > 0 ? 0 : PI, PI / 2, 6, R)];
      out.prism(pts, -0.2, 0.004, { c: H.color, d: 1 });
    }
  },
  /** nothing: a hole left open for another piece */
  hole() {},
};
/** a wall with openings. H: { w, h, top: { a, m, b }, clad, color, base, baseH, trim, open, p, foot, corner } */
export function wall(out, H, r) {
  const { w, h } = H,
    open = (H.open || []).map((q) => [q.slice(0, 4), q[4] || 'win', q[5] || {}]),
    foot = H.foot || 0,
    T = H.top,
    top = (u) =>
      !T
        ? h
        : T.m === undefined
          ? T.a + ((T.b - T.a) * u) / w
          : u < w / 2
            ? T.a + ((T.m - T.a) * u * 2) / w
            : T.b + ((T.m - T.b) * (w - u) * 2) / w,
    clad = H.clad || 'plaster',
    baseH = H.base ? (H.baseH ?? 0.7) : 0,
    deep = clad === 'corr' ? 0.026 : 0,
    pitch = w / round(w / (H.pitch || 0.3)),
    dAt = (u) => {
      if (!deep) return 0;
      const t = (((u / pitch) % 1) + 1) % 1,
        [a, b] = t < 0.36 ? [0, 0] : t < 0.5 ? [(t - 0.36) / 0.14, 0] : t < 0.86 ? [1, 0] : [1 - (t - 0.86) / 0.14, 0];
      return (a + b) * deep;
    },
    X = [0, w, ...open.flatMap(([q]) => [q[0], q[0] + q[2]])];
  if (T?.m !== undefined) X.push(w / 2);
  const cut = (list) =>
      [...new Set(list.map((v) => +v.toFixed(4)))].filter((v) => v >= -1e-6 && v <= w + 1e-6).sort((a, b) => a - b),
    gaps = (u, v0, v1) => {
      let L = [[v0, v1]];
      for (const [q] of open)
        if (u > q[0] && u < q[0] + q[2])
          L = L.flatMap(([a, b]) =>
            q[1] >= b || q[1] + q[3] <= a
              ? [[a, b]]
              : [
                  [a, q[1]],
                  [q[1] + q[3], b],
                ],
          ).filter(([a, b]) => b - a > 1e-3);
      return L;
    },
    solidX = cut(X);
  // what the ball touches: bands as wide as they can be between the openings, so a wall is a few big targets
  const bandY = [-foot, h, ...open.flatMap(([q]) => [q[1], q[1] + q[3]])]
      .map((v) => +v.toFixed(4))
      .filter((v, i, l) => v >= -foot - 1e-6 && v <= h + 1e-6 && l.indexOf(v) === i)
      .sort((x, y) => x - y),
    bands = [];
  for (let j = 0; j < bandY.length - 1; j++) {
    const m = (bandY[j] + bandY[j + 1]) / 2;
    if (bandY[j + 1] - bandY[j] < 1e-3) continue;
    let from = 0;
    const row = [];
    for (const [q] of open.filter(([q]) => m > q[1] && m < q[1] + q[3]).sort((x, y) => x[0][0] - y[0][0])) {
      if (q[0] - from > 1e-3) row.push([from, q[0]]);
      from = max(from, q[0] + q[2]);
    }
    if (w - from > 1e-3) row.push([from, w]);
    for (const [x0, x1] of row) {
      const on = bands.find((k) => k[3] === bandY[j] && abs(k[0] - x0) < 1e-3 && abs(k[1] - x1) < 1e-3);
      if (on) on[3] = bandY[j + 1];
      else bands.push([x0, x1, bandY[j], bandY[j + 1]]);
    }
  }
  for (const [x0, x1, v0, v1] of bands)
    out.hardBox([(x0 + x1) / 2, (v0 + v1) / 2, deep / 2 - 0.12], [x1 - x0, v1 - v0, 0.24], { s: H.s, d: H.far });
  if (T)
    for (let i = 0; i < solidX.length - 1; i++) {
      const a = solidX[i],
        b = solidX[i + 1],
        A = top(a + 1e-5),
        B = top(b - 1e-5);
      if (b - a > 1e-3 && max(A, B) > h + 1e-3)
        out.skin(
          [
            [a, h, deep / 2],
            [b, h, deep / 2],
            [b, B, deep / 2],
            [a, A, deep / 2],
          ],
          [0, 1, 2, 0, 2, 3],
          { s: H.s, d: 1 },
        );
    }
  // what you see
  const col = H.color,
    cap = tone(col, -0.12);
  if (clad === 'boards') {
    const n = round((h + foot) / 0.36),
      V = [
        H.base ? baseH : -foot,
        ...Array.from({ length: n + 1 }, (_, i) => -foot + ((h + foot) * i) / n),
        ...open.flatMap(([q]) => [q[1], q[1] + q[3]]),
      ]
        .filter((v) => v >= (H.base ? baseH : -foot) - 1e-6 && v <= h + 1e-6)
        .sort((a, b) => a - b),
      st = (h + foot) / n,
      d = (v, up) => {
        const t = ((v + foot) / st) % 1;
        return 0.026 * (1 - (up && t < 1e-3 ? 1 : t > 0.999 ? 0 : t));
      };
    for (let j = 0; j < V.length - 1; j++) {
      const a = V[j],
        b = V[j + 1];
      if (b - a < 1e-3) continue;
      for (let i = 0; i < solidX.length - 1; ) {
        const inside = (k) =>
          open.some(
            ([q]) =>
              (solidX[k] + solidX[k + 1]) / 2 > q[0] &&
              (solidX[k] + solidX[k + 1]) / 2 < q[0] + q[2] &&
              (a + b) / 2 > q[1] &&
              (a + b) / 2 < q[1] + q[3],
          );
        if (inside(i)) {
          i++;
          continue;
        }
        let k = i;
        while (k + 1 < solidX.length - 1 && !inside(k + 1)) k++;
        const x0 = solidX[i],
          x1 = solidX[k + 1],
          t = 0.026 * (1 - (((a + foot) / st) % 1 > 0.999 ? 0 : ((a + foot) / st) % 1)),
          e = d(b, true) * (abs(((b + foot) / st) % 1) < 1e-3 || ((b + foot) / st) % 1 > 0.999 ? 0 : 1);
        out.poly(
          [
            [x0, a, t],
            [x1, a, t],
            [x1, b, e],
            [x0, b, e],
          ],
          { c: col, s: null },
        );
        out.poly(
          [
            [x0, a, 0],
            [x1, a, 0],
            [x1, a, t],
            [x0, a, t],
          ],
          { c: cap, s: null },
        );
        // where the boards stop at an opening they stand proud of the wall: close the slit
        for (const [x, s] of [
          [x0, -1],
          [x1, 1],
        ])
          if (x > 1e-3 && x < w - 1e-3) {
            const p = [
              [x, a, 0],
              [x, a, t],
              [x, b, e],
              [x, b, 0],
            ].filter((q, i, l) => !i || abs(q[1] - l[i - 1][1]) + abs(q[2] - l[i - 1][2]) > 1e-4); // two corners in one place would turn it black
            if (p.length > 2) out.poly(s < 0 ? p : p.reverse(), { c: cap, s: null });
          }
        i = k + 1;
      }
    }
    if (T)
      out.poly(
        T.m === undefined
          ? [[0, h, 0], [w, h, 0], T.b > T.a ? [w, T.b, 0] : [0, T.a, 0]]
          : [
              [0, h, 0],
              [w, h, 0],
              [w / 2, T.m, 0],
            ],
        { c: col, s: null },
      );
  } else {
    const U =
        clad === 'corr'
          ? cut([...X, ...Array.from({ length: round(w / pitch) }, (_, i) => RIB.map(([t]) => (i + t) * pitch)).flat()])
          : solidX,
      split = clad === 'corr' ? [] : [0.5, h - 0.6];
    for (let i = 0; i < U.length - 1; i++) {
      const a = U[i],
        b = U[i + 1];
      if (b - a < 2e-3) continue;
      const da = dAt(a + 1e-5),
        db = dAt(b - 1e-5),
        A = top(a + 1e-5),
        B = top(b - 1e-5),
        lo = H.base ? baseH : -foot;
      for (const [v0, v1] of gaps((a + b) / 2, lo, h)) {
        const cuts = [v0, ...split.filter((v) => v > v0 + 0.05 && v < v1 - 0.05), v1];
        for (let k = 0; k < cuts.length - 1; k++)
          out.poly(
            [
              [a, cuts[k], da],
              [b, cuts[k], db],
              [b, cuts[k + 1], db],
              [a, cuts[k + 1], da],
            ],
            { c: col, s: null },
          );
      }
      if (T && max(A, B) > h + 1e-3)
        out.poly(
          [
            [a, h, da],
            [b, h, db],
            [b, B, db],
            [a, A, da],
          ],
          { c: col, s: null },
        );
    }
  }
  if (H.base) {
    // the painted foot of the wall, a little proud of the rest
    for (let i = 0; i < solidX.length - 1; i++) {
      const a = solidX[i],
        b = solidX[i + 1];
      for (const [v0, v1] of gaps((a + b) / 2, -foot, baseH))
        out.span([a, v0, -0.02], [b, v1, deep / 2 + 0.03], {
          c: H.base,
          s: null,
          skip: 'z' + (i ? 'x' : '') + (i < solidX.length - 2 ? 'X' : ''),
        });
    }
  }
  if (H.corner)
    for (const q of [0, w - 0.17]) {
      const e = T ? top(q + 0.085) : h;
      out.span([q - (H.far || q ? 0 : 0.056), -foot, -0.02], [q + 0.17 + (H.far || !q ? 0 : 0.056), e, 0.058], {
        c: H.corner,
        s: H.s,
        d: 1,
        skip: H.far ? 'z' : '', // these stick out past the end of the wall
      });
    }
  if (H.patch)
    // old paint showing where somebody ran out of the new colour
    for (const [x, y, a, b, c] of H.patch)
      out.poly(
        [
          [x, y],
          [x + a, y + 0.06],
          [x + a * 0.94, y + b],
          [x + 0.05, y + b * 0.93],
        ].map(([u, v]) => [u, v, deep + 0.005]),
        { m: 'mark', c: c || tone(col, 0.18), s: null },
      );
  for (const [q, k, o] of open) MAKE[k](out, q, o, H, r);
}
/** a moulding along the top of a wall, stepping out as it goes up. y: its top */
export function cornice(out, w, y, o = {}) {
  const c = o.c || '#fff1d6',
    k = o.k || 1,
    e = o.end ?? 0.1;
  out.span([-e * 0.3, y - 0.34 * k, -0.02], [w + e * 0.3, y - 0.2 * k, 0.1 * k], {
    c: tone(c, -0.12),
    d: 1,
    skip: 'z',
  });
  out.span([-e, y - 0.2 * k, -0.02], [w + e, y, 0.3 * k], { c, d: 1, cap: tone(c, 0.2) }); // from a roof you can see its back
  if (o.teeth)
    for (let i = 0, n = round(w / 1.1); i < n; i++)
      out.span([((i + 0.5) * w) / n - 0.07, y - 0.42 * k, 0], [((i + 0.5) * w) / n + 0.07, y - 0.2 * k, 0.22 * k], {
        c,
        s: null,
        skip: 'zY',
      });
}
export function balcony(
  out,
  { x, y, w, deep = 0.95, c = '#2a2f55', floor: F = '#d9cbb8', h = 1, roof, posts, s, p, solid },
) {
  out.span([x, y - 0.14, 0], [x + w, y, deep], { c: F, m: 'ground', s, p, cap: tone(F, 0.15), skip: 'z' });
  for (let i = 0, n = max(2, round(w / 1.4)); i < n; i++) {
    const u = x + 0.15 + ((w - 0.3) * i) / (n - 1);
    out.prism(
      [
        [0, 0],
        [deep * 0.8, 0],
        [deep * 0.75, -0.08],
        [0.1, -0.5],
        [0, -0.55],
      ],
      0,
      0.09,
      { c: tone(c, 0.05), s: null },
    );
    out.in(u, y - 0.14, 0, -PI / 2, (q) =>
      q.prism(
        [
          [0, -0.5],
          [0.09, -0.46],
          [deep * 0.8, -0.09],
          [deep * 0.8, 0],
          [0, 0],
        ],
        -0.045,
        0.045,
        { c: tone(c, 0.05), d: 1, s },
      ),
    );
  }
  const e = deep - 0.05,
    q = { c, s, post: 9 };
  if (solid) {
    out.span([x, y, e - 0.03], [x + w, y + h, e + 0.03], { c, s });
    for (const u of [x, x + w - 0.06]) out.span([u, y, 0], [u + 0.06, y + h, e], { c, s });
  } else {
    pickets(out, [x + 0.04, y, e], [x + w - 0.04, y, e], h, q);
    pickets(out, [x + 0.04, y, 0], [x + 0.04, y, e], h, { ...q, open: 1 });
    pickets(out, [x + w - 0.04, y, 0], [x + w - 0.04, y, e], h, { ...q, open: 1 });
  }
  if (posts)
    for (const u of [x + 0.05, x + w / 2, x + w - 0.05])
      out.span([u - 0.05, y + h, e - 0.05], [u + 0.05, y + posts, e + 0.05], { c, d: 1, s });
  if (roof)
    out.waves([x - 0.12, y + (posts || 2.4) + 0.02, e + 0.25], [w + 0.24, 0, 0], [0, 0.42, -e - 0.25], {
      m: 'metal',
      c: roof,
      two: 1,
      back: tone(roof, -0.4),
      s,
    });
}
/** a striped awning over a shop. y: where it meets the wall */
export function awning(out, { x, y, w, deep = 1.15, drop = 0.55, cols = ['#e2402f', '#fff1d6'], s, d }) {
  const n = round(w / 0.32),
    z1 = deep,
    y1 = y - drop,
    C = Array.from({ length: n }, (_, i) => cols[i % 2]);
  for (let i = 0; i < n; i++) {
    const a = x + (w * i) / n,
      b = x + (w * (i + 1)) / n,
      c = C[i];
    out.poly(
      [
        [a, y1, z1],
        [b, y1, z1],
        [b, y, 0],
        [a, y, 0],
      ],
      { m: 'cloth', c, s: null, two: 1, back: tone(c, -0.35) },
    );
    const f = [
      [a, y1, z1 + 0.002],
      [a, y1 - 0.17, z1 + 0.002],
      ...arc((a + b) / 2, y1 - 0.17, (b - a) / 2, PI, 2 * PI, 4)
        .slice(1, -1)
        .map(([u, v]) => [u, v + 0.05, z1 + 0.002]),
      [b, y1 - 0.17, z1 + 0.002],
      [b, y1, z1 + 0.002],
    ];
    out.poly(f, { m: 'cloth', c, s: null, two: 1, back: tone(c, -0.35) });
  }
  out.hardBox([x + w / 2, y - drop / 2 - 0.01, deep / 2], [w, 0.03, hypot(deep, drop)], {
    pitch: exact.atan2(drop, deep),
    s,
    d,
  });
  out.hardBox([x + w / 2, y1 - 0.1, z1], [w, 0.22, 0.02], { s, p: s && s + '.edge', d });
  for (const u of [x + 0.03, x + w - 0.03]) {
    out.poly(
      [
        [u, y1, z1],
        [u, y, 0],
        [u, y1, 0],
      ],
      { m: 'cloth', c: tone(cols[0], -0.15), two: 1, s, d: 1 },
    );
    out.rod([u, y1, 0.02], [u, y1, z1], 0.018, { m: 'metal', c: '#2a2f55', s, d: 1 });
  }
}
// ---- roofs ----
/** a tin sheet lying on a slope: a and b are the ends of its lower edge, up is the way to the top */
export function sheet(out, a, u, v, o = {}) {
  const c = o.c || '#8f4b45';
  out.waves(a, u, v, {
    m: 'metal',
    pitch: o.pitch || 0.36,
    deep: 0.035,
    c,
    s: o.s,
    p: o.p,
    two: 1,
    back: tone(c, -0.45),
    d: o.d,
  });
}
const ROOF = {
  /** a flat roof you can stand on, with a low wall round it. walls: heights front, right, back, left */
  flat(out, w, d, y, o) {
    const [f = 0.45, r = 0.3, b = 0.3, l = 0.3] = o.walls || [],
      t = o.lipT || 0.2,
      c = o.color || '#b8655a',
      P = o.p && o.p + '.roof',
      W = o.wall;
    out.span([-w / 2, y - 0.25, -d], [w / 2, y, 0], { c: tone(c, -0.3), s: null, skip: 'XxyZzY' });
    out.hardBox([0, y - 0.1, -d / 2], [w, 0.2 + 0.03, d], { s: o.s, p: P });
    const n = o.deck || 'tin',
      e = 0.02;
    if (n === 'tin')
      out.waves([-w / 2, y - 0.02, -e], [w, 0, 0], [0, 0, -d + e], { m: 'metal', pitch: 0.42, deep: 0.03, c, s: null });
    else if (n === 'seam') {
      // seen from up here ribs are a pattern of stripes: a calm sheet, and a few seams
      out.poly(
        [
          [-w / 2, y, 0],
          [w / 2, y, 0],
          [w / 2, y, -d],
          [-w / 2, y, -d],
        ],
        { m: 'ground', c, s: null },
      );
      for (let i = 1, N = round(w / 1.4); i < N; i++)
        out.span([-w / 2 + (w * i) / N - 0.035, y, -d + 0.02], [-w / 2 + (w * i) / N + 0.035, y + 0.03, -0.02], {
          m: 'ground',
          c: tone(c, 0.14),
          s: null,
          skip: 'z',
        });
    } else if (n === 'tile') {
      const S = 0.6,
        a = max(1, round(w / S)),
        q = max(1, round(d / S));
      for (let i = 0; i < a; i++)
        for (let j = 0; j < q; j++)
          out.poly(
            [
              [-w / 2 + (w * i) / a, y, (-d * j) / q],
              [-w / 2 + (w * (i + 1)) / a, y, (-d * j) / q],
              [-w / 2 + (w * (i + 1)) / a, y, (-d * (j + 1)) / q],
              [-w / 2 + (w * i) / a, y, (-d * (j + 1)) / q],
            ],
            { m: 'ground', c: (i + j) % 2 ? c : tone(c, 0.14), s: null },
          );
    } else
      out.poly(
        [
          [-w / 2, y, 0],
          [w / 2, y, 0],
          [w / 2, y, -d],
          [-w / 2, y, -d],
        ],
        { m: 'ground', c, s: null },
      );
    const k = { c: W, s: o.s, d: 1, cap: o.trim, skip: 'y' };
    // a thin edge round the deck: it closes the slit under the deck, and the tops of the ribs in a wall of tin
    const x = o.ribs ? 0.034 : 0.008,
      lip = (on, a, b) => {
        if (!on || o.ribs) out.span([a[0], y - 0.06, a[1]], [b[0], y + (on ? -0.004 : 0.014), b[1]], { c, s: null });
      };
    lip(f, [-w / 2 - x, -0.05], [w / 2 + x, x]);
    lip(b, [-w / 2 - x, -d - x], [w / 2 + x, -d + 0.05]);
    lip(l, [-w / 2 - x, -d], [-w / 2 + 0.05, 0]);
    lip(r, [w / 2 - 0.05, -d], [w / 2 + x, 0]);
    if (f) out.span([-w / 2, y - 0.02, -t], [w / 2, y + f, 0], k);
    if (b) out.span([-w / 2, y - 0.02, -d], [w / 2, y + b, -d + t], k);
    if (l) out.span([-w / 2, y - 0.02, -d + (b ? t : 0)], [-w / 2 + t, y + l, f ? -t : 0], k);
    if (r) out.span([w / 2 - t, y - 0.02, -d + (b ? t : 0)], [w / 2, y + r, f ? -t : 0], k);
  },
  /** the ridge runs along the street */
  gable(out, w, d, y, o) {
    const R = o.rise || 1.5,
      e = o.over ?? 0.35,
      g = o.ends ?? 0.2, // how far past the walls it reaches at the two ends
      c = o.color,
      k = R / (d / 2),
      P = { c, s: o.s, p: o.p && o.p + '.roof', d: 1 };
    sheet(out, [-w / 2 - g, y - e * k + 0.03, e], [w + g * 2, 0, 0], [0, R + e * k, -d / 2 - e], P);
    sheet(out, [w / 2 + g, y - e * k + 0.03, -d - e], [-w - g * 2, 0, 0], [0, R + e * k, d / 2 + e], P);
    out.box([0, y + R + 0.05, -d / 2], [w + g * 2 + 0.04, 0.07, 0.3], { m: 'metal', c: tone(c, 0.2), s: o.s, d: 1 });
    const a = exact.atan2(R, d / 2),
      L = hypot(d / 2 + e, R + e * k);
    for (const q of [-1, 1]) {
      out.box([q * (w / 2 + g), y + R / 2 - (e * k) / 2 - 0.02, -d / 4 + e / 2], [0.07, 0.2, L], {
        c: o.trim,
        pitch: a,
        s: o.s,
        d: 1,
      });
      out.box([q * (w / 2 + g), y + R / 2 - (e * k) / 2 - 0.02, (-d * 3) / 4 - e / 2], [0.07, 0.2, L], {
        c: o.trim,
        pitch: -a,
        s: o.s,
        d: 1,
      });
    }
    out.box([0, y - e * k - 0.02, e + 0.03], [w + g * 2, 0.13, 0.09], { c: o.trim, s: o.s, d: 1 });
    out.box([0, y - e * k - 0.02, -d - e - 0.03], [w + g * 2, 0.13, 0.09], { c: o.trim, s: o.s, d: 1 });
  },
  /** the ridge runs away from the street: a pointed front */
  peak(out, w, d, y, o) {
    out.in(0, 0, -d / 2, PI / 2, (q) =>
      q.in(0, 0, w / 2, 0, (z) => ROOF.gable(z, d, w, y, { ...o, over: o.over ?? 0.3 })),
    );
  },
  /** one slope, high at the back or (rise < 0) at the front */
  shed(out, w, d, y, o) {
    const R = o.rise ?? 0.9,
      e = o.over ?? 0.3,
      n = o.ends ?? 0.15,
      k = R / d,
      c = o.color;
    if (o.seams) {
      // seen from above, ribs flicker: a calm sheet with a few seams
      const y0 = y + (R < 0 ? -R : 0) - e * k + 0.05,
        P = (x, t, up = 0) => [x, y0 + (R + 2 * e * k) * t + up, e - (d + 2 * e) * t],
        W = w / 2 + n,
        N = round((W * 2) / o.seams);
      out.poly([P(-W, 0), P(W, 0), P(W, 1), P(-W, 1)], {
        m: 'metal',
        c,
        s: o.s,
        p: o.p && o.p + '.roof',
        two: 1,
        back: tone(c, -0.45),
        d: 1,
      });
      for (let i = 1; i < N; i++) {
        const x = -W + (i * W * 2) / N;
        out.poly([P(x - 0.025, 0, 0.006), P(x + 0.025, 0, 0.006), P(x + 0.025, 1, 0.006), P(x - 0.025, 1, 0.006)], {
          m: 'mark',
          c: tone(c, -0.22),
          s: null,
        });
      }
    } else
      sheet(
        out,
        [-w / 2 - n, y + (R < 0 ? -R : 0) - e * k + 0.04, e],
        [w + n * 2, 0, 0],
        [0, R + 2 * e * k, -d - 2 * e],
        { c, s: o.s, p: o.p && o.p + '.roof', d: 1 },
      );
    const a = exact.atan2(R, d),
      L = hypot(d + 2 * e, R + 2 * e * k),
      m = y + abs(R) / 2 - 0.03;
    // from the top of the wall up to the tin
    for (const [z, Y] of [
      [0, y + max(0, -R)],
      [-d, y + max(0, R)],
    ])
      out.poly(
        [
          [-w / 2, Y - 0.01, z],
          [w / 2, Y - 0.01, z],
          [w / 2, Y + 0.05, z],
          [-w / 2, Y + 0.05, z],
        ],
        { c: o.wall || c, s: null, two: 1 },
      );
    for (const q of [-1, 1])
      out.box([q * (w / 2 + n), m, -d / 2], [0.06, 0.17, L], { c: o.trim, pitch: a, s: o.s, d: 1 });
    out.box([0, y + (R < 0 ? -R : 0) - e * k - 0.02, e + 0.02], [w + n * 2, 0.13, 0.08], { c: o.trim, s: o.s, d: 1 });
    out.box([0, y + (R < 0 ? 0 : R) + e * k - 0.02, -d - e - 0.02], [w + n * 2, 0.13, 0.08], {
      c: o.trim,
      s: o.s,
      d: 1,
    });
  },
  /** four slopes, to a ridge or a point */
  hip(out, w, d, y, o) {
    const R = o.rise || 1.4,
      e = o.over ?? 0.35,
      c = o.color,
      m = min(w, d) / 2 + e,
      A = w / 2 + e,
      B = d / 2 + e,
      rx = max(0, A - m),
      rz = max(0, B - m),
      Y = y - 0.02,
      z = -d / 2,
      P = (x, h, q) => [x, Y + h, z + q],
      q = { m: 'metal', s: o.s, p: o.p && o.p + '.roof', d: 1 };
    out.poly([P(-A, 0, B), P(A, 0, B), P(rx, R, rz), ...(rx ? [P(-rx, R, rz)] : [])], { ...q, c });
    out.poly([P(A, 0, -B), P(-A, 0, -B), P(-rx, R, -rz), ...(rx ? [P(rx, R, -rz)] : [])], { ...q, c });
    out.poly([P(A, 0, B), P(A, 0, -B), P(rx, R, -rz), ...(rz ? [P(rx, R, rz)] : [])], { ...q, c: tone(c, -0.08) });
    out.poly([P(-A, 0, -B), P(-A, 0, B), P(-rx, R, rz), ...(rz ? [P(-rx, R, -rz)] : [])], { ...q, c: tone(c, 0.08) });
    out.poly([P(-A, 0, -B), P(A, 0, -B), P(A, 0, B), P(-A, 0, B)], { c: tone(c, -0.5), s: o.s, d: 1 });
    for (const [a, b] of [
      [
        [A, B],
        [rx, rz],
      ],
      [
        [-A, B],
        [-rx, rz],
      ],
      [
        [A, -B],
        [rx, -rz],
      ],
      [
        [-A, -B],
        [-rx, -rz],
      ],
    ])
      out.rod(P(a[0], 0.02, a[1]), P(b[0], R + 0.02, b[1]), 0.06, { m: 'metal', c: tone(c, 0.2), s: null, seg: 5 });
    for (const [a, b, l, h] of [
      [0, B, A * 2, 0],
      [0, -B, A * 2, 0],
      [A, 0, 0, B * 2],
      [-A, 0, 0, B * 2],
    ])
      out.box(P(a, -0.05, b), [l || 0.07, 0.13, h || 0.07], { c: o.trim, s: o.s, d: 1 });
  },
};
/** the shape of the wall tops under a roof, for front/back and for the sides */
const tops = (k, h, o) =>
  k === 'gable'
    ? [null, { a: h, m: h + (o.rise || 1.5), b: h }]
    : k === 'peak'
      ? [{ a: h, m: h + (o.rise || 1.5), b: h }, null]
      : null;
/** windows in a row: [y, how many, width, height, options] -> openings */
const row = (w, L) =>
  (L || []).flatMap(([y, n, a, b, o = {}]) => {
    const m = o.edge ?? 0.55,
      gap = n > 1 ? (w - 2 * m - n * a) / (n - 1) : 0;
    return Array.from({ length: n }, (_, i) => [
      n > 1 ? m + i * (a + gap) : (w - a) / 2,
      y,
      a,
      b,
      o.k || 'win',
      { ...o, ...(o.at?.[i] || {}) },
    ]);
  });
export const HOUSES = {
  house: {
    label: 'House',
    defaults: { size: [6, 6.5, 6.4], color: '#e8b13a', trim: '#fff1d6', clad: 'corr', roof: 'gable' },
    options: {
      color: ['#e8b13a', 'color', 'Walls'],
      trim: ['#fff1d6', 'color', 'Frames and mouldings'],
      base: ['', 'color', 'Painted foot of the wall'],
      roofColor: ['#8f4b45', 'color', 'Roof'],
      clad: ['corr', ['corr', 'boards', 'plaster'], 'Walls made of'],
      roof: ['gable', ['gable', 'peak', 'shed', 'hip', 'flat'], 'Roof'],
      rise: [1.5, -1.5, 4, 'Height of the roof'],
      foot: [0, 0, 8, 'How far the walls go down below the ground'],
    },
    build(it, out) {
      const [w, h, d] = it.size,
        r = dice((it.seed || 1) + it.at[0] * 3.3 + it.at[2]),
        s = it.surf || 'misc',
        p = it.parts ? s : null,
        k = it.roof || 'gable',
        rise = it.rise,
        tp = tops(k, h, { rise }) || [null, null],
        shed = k === 'shed' ? (rise ?? 0.9) : 0,
        H = {
          clad: it.clad || 'corr',
          color: it.color,
          trim: it.trim || '#fff1d6',
          sash: it.sash,
          base: it.base,
          baseH: it.baseH,
          foot: it.foot,
          corner: it.corner ?? it.trim ?? '#fff1d6',
          s,
          p,
          pitch: it.pitch,
        },
        fh = h + (shed < 0 ? -shed : 0),
        bh = h + (shed > 0 ? shed : 0),
        side = { ...H, clad: it.sideClad || H.clad, color: it.sideColor || H.color, p: null, pitch: it.pitch || 0.36 },
        bare = it.bare || '';
      out.with({ s, m: 'wall' }, () => {
        out.in(-w / 2, 0, 0, 0, (q) =>
          wall(q, { ...H, w, h: fh, top: tp[0], open: [...(it.front || []), ...row(w, it.wins)], patch: it.patch }, r),
        );
        out.in(w / 2, 0, -d, PI, (q) =>
          wall(
            q,
            {
              ...side,
              far: 1,
              w,
              h: bh,
              top: tp[0],
              open: bare.includes('b') ? [] : [...(it.back || []), ...row(w, it.backWins)],
              clad: bare.includes('b') ? 'plaster' : side.clad,
            },
            r,
          ),
        );
        const sh = min(fh, bh);
        out.in(w / 2, 0, 0, PI / 2, (q) =>
          wall(
            q,
            {
              ...side,
              far: 1,
              w: d,
              h: sh,
              top: tp[1] || (shed ? { a: fh, b: bh } : null),
              open: bare.includes('r') ? [] : [...(it.right || []), ...row(d, it.rightWins)],
              clad: bare.includes('r') ? 'plaster' : side.clad,
              corner: bare.includes('r') ? null : H.corner,
            },
            r,
          ),
        );
        out.in(-w / 2, 0, -d, -PI / 2, (q) =>
          wall(
            q,
            {
              ...side,
              far: 1,
              w: d,
              h: sh,
              top: tp[1] || (shed ? { a: bh, b: fh } : null),
              open: bare.includes('l') ? [] : [...(it.left || []), ...row(d, it.leftWins)],
              clad: bare.includes('l') ? 'plaster' : side.clad,
              corner: bare.includes('l') ? null : H.corner,
            },
            r,
          ),
        );
        // the house is full, not hollow: a ball that finds a crack finds a wall behind it
        const deep = [...(it.front || []), ...(it.left || []), ...(it.right || [])].some((q) => q[4] === 'arch')
          ? 0.9
          : 0.24;
        out.hardBox(
          [0, (Math.min(fh, bh) - (it.foot || 0)) / 2 - 0.05, -d / 2],
          [w - deep * 2, Math.min(fh, bh) + (it.foot || 0) - 0.12, d - deep * 2],
          { d: 1 },
        );
        ROOF[k](out, w, d, h, {
          rise,
          color: it.roofColor || '#8f4b45',
          trim: H.trim,
          ribs: H.clad === 'corr' || side.clad === 'corr',
          wall: it.color,
          s,
          p,
          walls: it.walls,
          deck: it.deck,
          lipT: it.lipT,
          ends: it.ends,
          seams: it.seams,
          over: it.over,
        });
        out.in(-w / 2, 0, 0, 0, (q) => {
          if (it.cornice) cornice(q, w, fh + (it.cornice.up || 0), { c: H.trim, ...it.cornice });
          for (const [y, o = {}] of it.lines || [])
            q.span([-0.04, y - 0.09, -0.01], [w + 0.04, y + 0.09, o.out || 0.1], { c: o.c || H.trim, d: 1, skip: 'z' });
          for (const b of it.balconies || []) balcony(q, { c: it.iron || '#2a2f55', ...b });
          for (const b of it.awnings || []) awning(q, { s: b.surf || s, d: b.surf ? 0 : 1, ...b });
          if (it.front2) it.front2.forEach((f) => gableFront(q, w, fh, f, H));
        });
      });
    },
  },
};
/** a stepped or curved false front that hides the roof, as on many shops */
function gableFront(q, w, h, f, H) {
  const c = f.c || H.color,
    t = f.h || 0.9,
    pts =
      f.k === 'curve'
        ? [
            [0, h - 0.05],
            [w, h - 0.05],
            [w, h + t * 0.35],
            [w * 0.8, h + t * 0.4],
            ...arc(w / 2, h + t * 0.4, w * 0.26, 0, PI, 8, t * 0.6),
            [w * 0.2, h + t * 0.4],
            [0, h + t * 0.35],
          ]
        : [
            [0, h - 0.05],
            [w, h - 0.05],
            [w, h + t * 0.5],
            [w * 0.72, h + t * 0.5],
            [w * 0.72, h + t],
            [w * 0.28, h + t],
            [w * 0.28, h + t * 0.5],
            [0, h + t * 0.5],
          ],
    n = pts.length,
    tri =
      f.k === 'curve'
        ? [
            [0, 1, 2],
            [0, 2, n - 1],
            [3, 4, n - 2],
            ...Array.from({ length: n - 7 }, (_, i) => [4, 5 + i, 6 + i]).filter((q) => q[2] < n - 1),
            [2, 3, n - 1],
            [3, n - 2, n - 1],
          ]
        : [
            [0, 1, 2],
            [0, 2, 7],
            [6, 3, 4],
            [6, 4, 5],
          ];
  q.prism(pts, -0.2, 0.05, { c, rim: H.trim, tri, d: 1 });
  if (f.round)
    q.in(w / 2, h + t * 0.42, 0.05, 0, (z) =>
      z.lathe(
        [0, 0, 0],
        [
          [0, 0],
          [0.34, 0],
          [0.34, 0.06],
          [0.26, 0.06],
          [0.24, 0.02],
          [0, 0.02],
        ],
        { c: H.trim, tilt: [0, PI / 2, 0], seg: 16, d: 1 },
      ),
    );
}
export { mix, tone, dice };
