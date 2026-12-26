// The joiner and the upholsterer: soft and round shapes, and furniture made of them. Pure: runs in node.
// Every piece stands at 0 with its back towards -z and its front towards +z, in metres.
import { tone, mix, dice, lin } from '../../map/shape.js';
import { pic, place } from './sheet.js';
const { PI, sin, cos, abs, max, min, round, hypot, sign, sqrt } = Math;
const Q = { m: 'wall', s: null };
/** Risky Business has this house in two seasons. summer: no fires, no lights or red bows in the green, linen instead of tartan (bounce/house-summer.js) */
export const season = { summer: false };
const PLAIN = { tartan: '#efe3cb', tartan2: '#a9bfa0' };
/** columns of Ry*Rx*Rz, as shape.js turns a box */
const turn = ([y, x, z]) => {
  const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z); // prettier-ignore
  return [c * e + d * f * b, a * f, d * -e + c * f * b, d * e * b - c * f, a * e, f * d + c * b * e, a * d, -b, a * c];
};
/**
 * A box with round edges. r: how round. puff: 0..1 how much its broad sides bulge, as a cushion does. o: yaw, pitch, roll, skip, seg.
 * It is solid as a plain box, unless s is null
 */
export function rbox(out, c, size, r, o = {}) {
  if (season.summer && PLAIN[o.pic]) o = { ...o, c: PLAIN[o.pic], pic: undefined };
  const q = out.o({ m: 'soft', ...o }),
    h = size.map((v) => v / 2),
    R = min(r, ...h),
    n = o.seg || 2,
    T = turn([o.yaw || 0, o.pitch || 0, o.roll || 0]),
    g = out.mesh(o.pic ? { m: 'pic' } : q),
    tex = o.pic && place(o.pic),
    col = o.pic ? [1, 1, 1] : lin(q.c),
    puff = (o.puff || 0) * min(...size),
    thin = h.indexOf(min(...h)),
    line = (H) => {
      // along one edge: the round part, a middle for the bulge, the round part
      const l = [];
      for (let i = 0; i <= n; i++) l.push(-H + R * (1 - cos((i / n) * PI * 0.5)) * 1);
      if (puff) l.push(-H * 0.4, H * 0.4);
      for (let i = n; i >= 0; i--) l.push(H - R * (1 - cos((i / n) * PI * 0.5)));
      return l;
    };
  for (let ax = 0; ax < 3; ax++)
    for (const s of [-1, 1]) {
      if (o.skip?.includes(['xX', 'yY', 'zZ'][ax][s > 0 ? 1 : 0])) continue;
      const u = (ax + 1) % 3,
        v = (ax + 2) % 3,
        U = line(h[u]),
        V = line(h[v]),
        first = g.p.length / 3;
      for (const b of V)
        for (const a of U) {
          const p = [0, 0, 0];
          p[ax] = s * h[ax];
          p[u] = a;
          p[v] = b;
          const inner = p.map((w, i) => max(-h[i] + R, min(h[i] - R, w))),
            d = p.map((w, i) => w - inner[i]),
            l = hypot(...d) || 1,
            N = d.map((w) => w / l),
            P = inner.map((w, i) => w + N[i] * R);
          if (puff) {
            const [i, j] = [0, 1, 2].filter((k) => k !== thin),
              e = max(0, 1 - (P[i] / h[i]) ** 2) * max(0, 1 - (P[j] / h[j]) ** 2);
            P[thin] += sign(N[thin] || 0) * abs(N[thin]) * e * puff;
            N[i] += (P[i] / h[i]) * 0.5 * abs(N[thin]) * (o.puff || 0) * 1.6;
            N[j] += (P[j] / h[j]) * 0.5 * abs(N[thin]) * (o.puff || 0) * 1.6;
            const m = hypot(...N);
            for (let k = 0; k < 3; k++) N[k] /= m;
          }
          const w = (e) => [T[0] * e[0] + T[3] * e[1] + T[6] * e[2], T[1] * e[0] + T[4] * e[1] + T[7] * e[2], T[2] * e[0] + T[5] * e[1] + T[8] * e[2]], // prettier-ignore
            W = w(P);
          if (tex) (g.uv ||= []).push(...tex(0.5 + P[0] / size[0], 0.5 - P[1] / size[1]));
          out.vert(g, out.P(c[0] + W[0], c[1] + W[1], c[2] + W[2]), out.N(...w(N)), col);
        }
      const W = U.length;
      for (let j = 0; j < V.length - 1; j++)
        for (let i = 0; i < W - 1; i++) {
          const a = first + j * W + i;
          if (s > 0) g.i.push(a, a + 1, a + W + 1, a, a + W + 1, a + W);
          else g.i.push(a, a + W + 1, a + 1, a, a + W, a + W + 1);
        }
    }
  out.hardBox(c, size, q);
  return out;
}
/** white slats before a window, let down from y1 to y0. Facing +z */
export function blinds(o, x0, x1, y0, y1, z, c = '#fff6e6') {
  const n = max(2, round((y1 - y0) / 0.055));
  for (let i = 0; i < n; i++) {
    const y = y0 + ((y1 - y0) * (i + 0.5)) / n;
    o.poly([[x0, y - 0.016, z + 0.012], [x1, y - 0.016, z + 0.012], [x1, y + 0.02, z - 0.01], [x0, y + 0.02, z - 0.01]], { ...Q, c, two: 1 }); // prettier-ignore
  }
  o.span([x0, y1 - 0.03, z - 0.03], [x1, y1 + 0.02, z + 0.03], { ...Q, c });
}
/** a curtain that moves in the draught: one of draw.js's cloths, gathered in folds. side: which edge it is tied to, -1 or 1 */
export function curtain(o, x0, x1, y0, y1, z, c, { folds = 5, amp = 0.03, thin = 0 } = {}) {
  (o.soft ||= []).push({ P: [o.P(x0, y1, z), o.P(x1, y1, z), o.P(x1, y0, z), o.P(x0, y0, z)], c, amp, ph: x0 * 3, folds, thin, n: [folds * 4, 5] }); // prettier-ignore
}
/** a plain board or beam from corner to corner, drawn only */
export const B = (o, a, b, c, q) => o.span(a, b, { ...Q, c, ...q });
/** solid, not drawn */
export const hard = (o, a, b, s = 'wood', q) => o.hardBox(a.map((v, i) => (v + b[i]) / 2), a.map((v, i) => b[i] - v), { s, ...q }); // prettier-ignore
/** how high something tall is for whoever climbs: up to the ceiling, nobody fits in between */
export const tall = (h) => (h > 1.5 ? 3.2 : h);
export const WOOD = {
  honey: '#d29a5c',
  brown: '#8d5638',
  red: '#97503a',
  pale: '#e8c48f',
  black: '#463c48',
  dark: '#6b4438',
  white: '#fff6e6',
};
export const GREENS = ['#54764a', '#6b8b52', '#46684c', '#7c9a5c'];
const EUCALYPTUS = ['#86a58c', '#9db89a', '#6f9480', '#b3c6a4'];
const BLACK = WOOD.black;
// ---------- soft things
/** a loose cushion that leans back. pic: a pattern from the sheet instead of a colour */
export const cushion = (o, x, y, z, c, { yaw = 0, k = 0.44, lean = 0.32, roll = 0, pic: p } = {}) =>
  rbox(o, [x, y + k * 0.47, z], [k, k, k * 0.36], 0.07, { c, s: null, yaw, pitch: -lean, roll, puff: 0.5, pic: p }); // prettier-ignore
/** o: w how wide, n seats, c colour, chaise: -1 | 1 a long seat at that end, pillows: [[x, colour or picture, yaw], ..] */
export function sofa(
  o,
  { w = 2.5, d = 0.96, n = 2, c = '#8b8888', chaise = 0, pillows = [], long = 1.6, blanket } = {},
) {
  const S = (p, q, r, e) => rbox(o, p, q, r, { c, s: null, ...e }),
    a = 0.2,
    cw = (w - a * 2) / n,
    lo = tone(c, -0.08),
    hi = tone(c, 0.15);
  S([0, 0.24, d / 2], [w - 0.06, 0.32, d - 0.05], 0.04, { c: lo });
  S([0, 0.5, 0.13], [w - 0.02, 0.68, 0.24], 0.08);
  for (const s of [-1, 1]) S([s * (w / 2 - a / 2), 0.36, d / 2], [a, 0.54, d], 0.07);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + a + cw * (i + 0.5),
      l = chaise && i === (chaise < 0 ? 0 : n - 1);
    S([x, 0.46, l ? 0.24 + (long - 0.24) / 2 : 0.6], [cw - 0.012, 0.17, l ? long - 0.24 : 0.74], 0.06, {
      c: hi,
      puff: 0.12,
    });
    S([x, 0.73, 0.33], [cw - 0.02, 0.44, 0.2], 0.08, { pitch: -0.17, puff: 0.28 });
    if (l) {
      S([x, 0.22, (d + long) / 2 - 0.05], [cw - 0.02, 0.3, long - d + 0.08], 0.05, { c: lo });
      hard(o, [x - cw / 2, 0, d], [x + cw / 2, 0.5, long], 'soft');
    }
  }
  if (blanket) {
    // over the back, down in front and behind
    const x = blanket[0], bw = 0.95; // prettier-ignore
    S([x, 0.86, 0.17], [bw, 0.05, 0.34], 0.025, { c: blanket[1] });
    S([x, 0.68, 0.45], [bw, 0.42, 0.045], 0.02, { c: blanket[1], pitch: -0.17 });
    S([x + 0.03, 0.62, 0.0], [bw - 0.06, 0.5, 0.03], 0.012, { c: tone(blanket[1], -0.1) });
  }
  for (const [x, q, yaw = 0, z = 0.6] of pillows) cushion(o, x, 0.53, z, q[0] === '#' ? q : '#ffffff', { yaw, pic: q[0] === '#' ? null : q }); // prettier-ignore
  hard(o, [-w / 2, 0, 0.02], [w / 2, 0.52, d], 'soft');
  hard(o, [-w / 2, 0.5, 0.02], [w / 2, 0.86, 0.3], 'soft');
}
/** the high back of a church bench, behind a sofa */
export function pew(o, { w = 3 } = {}) {
  B(o, [-w / 2, 0, 0.02], [w / 2, 0.98, 0.07], WOOD.honey);
  B(o, [-w / 2 - 0.02, 0.98, 0], [w / 2 + 0.02, 1.04, 0.11], tone(WOOD.honey, 0.12));
  for (const s of [-1, 1]) B(o, [s * (w / 2) - 0.03, 0, 0], [s * (w / 2) + 0.03, 1.08, 0.16], tone(WOOD.honey, -0.12));
  hard(o, [-w / 2, 0, 0], [w / 2, 1.04, 0.1]);
}
// ---------- tables, chests
export function table(o, { w = 1, d = 1, h = 0.44, c = WOOD.brown, leg = 0.08, shelf = 0, t = 0.05 } = {}) {
  B(o, [-w / 2, h - t, -d / 2], [w / 2, h, d / 2], c);
  B(o, [-w / 2 + 0.06, h - t - 0.09, -d / 2 + 0.06], [w / 2 - 0.06, h - t, d / 2 - 0.06], tone(c, -0.12));
  for (const x of [-1, 1]) for (const z of [-1, 1]) B(o, [x * (w / 2 - 0.05) - leg / 2, 0, z * (d / 2 - 0.05) - leg / 2], [x * (w / 2 - 0.05) + leg / 2, h - t, z * (d / 2 - 0.05) + leg / 2], tone(c, -0.05)); // prettier-ignore
  if (shelf) B(o, [-w / 2 + 0.08, shelf, -d / 2 + 0.08], [w / 2 - 0.08, shelf + 0.03, d / 2 - 0.08], tone(c, -0.08));
  hard(o, [-w / 2, 0, -d / 2], [w / 2, h, d / 2]);
}
export function roundTable(o, { r = 0.55, h = 0.74, c = WOOD.honey } = {}) {
  o.lathe(
    [0, 0, 0],
    [
      [0, h],
      [r, h],
      [r, h - 0.02],
      [r - 0.03, h - 0.05],
      [0, h - 0.05],
    ].reverse(),
    { ...Q, c, seg: 28 },
  );
  o.lathe([0, 0, 0], [[0.05, 0.12], [0.09, 0.2], [0.06, 0.34], [0.085, 0.5], [0.06, h - 0.05]], { ...Q, c: tone(c, -0.1), seg: 12 }); // prettier-ignore
  for (let i = 0; i < 4; i++) o.in(0, 0, 0, (i / 4) * PI * 2 + 0.6, (q) => q.box([0, 0.08, 0.2], [0.06, 0.07, 0.42], { ...Q, c: tone(c, -0.14), pitch: 0.22 })); // prettier-ignore
  o.hard({ t: 'cyl', c: o.P(0, h / 2, 0), r: r * 0.92, h: h / 2 }, o.o({ s: 'wood' }));
}
/** a chest or cupboard. rows: heights of drawers (a number) or doors ('d') from the bottom, each [height, how many beside each other] */
export function chest(
  o,
  {
    w = 1,
    d = 0.45,
    h = 0.8,
    c = WOOD.honey,
    rows = [[1, 2]],
    knob = '#e0b85a',
    top = 0.03,
    foot = 0.06,
    crown = 0,
    inset = 0.05,
  } = {},
) {
  // prettier-ignore
  B(o, [-w / 2, foot, 0], [w / 2, h, d], c);
  B(o, [-w / 2 + 0.03, 0, 0.03], [w / 2 - 0.03, foot, d - 0.03], tone(c, -0.3));
  if (top !== null) B(o, [-w / 2 - top, h, 0], [w / 2 + top, h + 0.035, d + top], tone(c, 0.1)); // null: something else lies on it
  if (crown) {
    B(o, [-w / 2 - 0.04, h + 0.035, 0], [w / 2 + 0.04, h + 0.1, d + 0.04], c);
    B(o, [-w / 2 - 0.08, h + 0.1, 0], [w / 2 + 0.08, h + 0.14, d + 0.08], tone(c, 0.12));
  }
  const all = rows.reduce((a, q) => a + q[0], 0),
    H = h - foot - 0.06;
  let y = foot + 0.03;
  for (const [k, n, kind = 'drawer'] of rows) {
    const e = (H * k) / all,
      W = (w - 0.06) / n;
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + 0.03 + W * i + 0.012,
        x1 = x0 + W - 0.024;
      B(o, [x0, y + 0.012, d], [x1, y + e - 0.012, d + 0.016], tone(c, 0.05), { skip: 'z' });
      if (kind === 'door' && e > 0.3) B(o, [x0 + inset, y + 0.012 + inset, d + 0.016], [x1 - inset, y + e - 0.012 - inset, d + 0.022], tone(c, -0.1), { skip: 'z' }); // prettier-ignore
      const kx = kind === 'door' ? (n === 1 || i % 2 ? x0 + 0.045 : x1 - 0.045) : (x0 + x1) / 2;
      o.ball([kx, y + e * (kind === 'door' ? 0.55 : 0.5), d + 0.035], 0.017, { m: 'prop', s: null, c: knob, seg: 7, rings: 4 }); // prettier-ignore
    }
    y += e;
  }
  hard(o, [-w / 2, 0, 0], [w / 2, tall(h + (crown ? 0.14 : 0.03)), d]);
}
/** a cabinet with glass in front and small treasures behind it */
export function glassCase(o, { w = 0.9, d = 0.4, h = 1.75, c = WOOD.red, shelves = 4, seed = 4 } = {}) {
  const t = 0.045,
    e = dice(seed);
  B(o, [-w / 2, 0, 0], [w / 2, 0.16, d], c);
  B(o, [-w / 2 + 0.01, 0.16, 0], [w / 2 - 0.01, h, 0.02], tone(c, 0.25));
  for (const x of [-1, 1]) for (const z of [0, 1]) B(o, [x * (w / 2) - (x > 0 ? t : 0), 0.16, z * (d - t)], [x * (w / 2) + (x > 0 ? 0 : t), h, z * (d - t) + t], c); // prettier-ignore
  B(o, [-t / 2, 0.16, d - t], [t / 2, h, d], c);
  B(o, [-w / 2 - 0.03, h, 0], [w / 2 + 0.03, h + 0.06, d + 0.03], tone(c, 0.08));
  for (let i = 0; i < shelves; i++) {
    const y = 0.17 + ((h - 0.2) * i) / shelves;
    B(o, [-w / 2 + t, y - 0.012, 0.02], [w / 2 - t, y, d - t], '#e9dcc4');
    for (let k = 0; k < 3; k++) small(o, -w / 2 + 0.17 + ((w - 0.34) * k) / 2, y, d * 0.45, e.of(['top', 'jar', 'bowl', 'ball', 'top']), e); // prettier-ignore
  }
  for (const s of [-1, 1]) o.poly([[s > 0 ? t / 2 : -w / 2 + t, 0.16, d - 0.01], [s > 0 ? w / 2 - t : -t / 2, 0.16, d - 0.01], [s > 0 ? w / 2 - t : -t / 2, h, d - 0.01], [s > 0 ? t / 2 : -w / 2 + t, h, d - 0.01]], { m: 'pane', s: null, c: '#dff2f4' }); // prettier-ignore
  hard(o, [-w / 2, 0, 0], [w / 2, tall(h + 0.06), d]);
}
const TOYS = ['#d9573a', '#f2c14e', '#6fae9a', '#4c68b0', '#e79aa0', '#8a6fb0'];
/** a small thing for a shelf */
export function small(o, x, y, z, what, e = dice(x * 9 + y * 5 + 3), k = 1) {
  const c = e.of(TOYS),
    c2 = e.of(TOYS),
    p = { m: 'prop', s: null, seg: 12 };
  if (what === 'top') {
    const r = 0.055 * k;
    o.lathe([x, y, z], [[0, 0], [r * 0.25, r * 0.35], [r, r * 0.9], [r * 0.95, r * 1.25], [r * 0.3, r * 1.45], [r * 0.16, r * 2.1], [0, r * 2.15]], { ...p, c }); // prettier-ignore
    o.lathe(
      [x, y, z],
      [
        [r * 1.01, r * 0.92],
        [r * 0.97, r * 1.2],
      ],
      { ...p, c: c2 },
    );
  } else if (what === 'jar') {
    const r = 0.042 * k;
    o.lathe([x, y, z], [[0, 0], [r, 0], [r * 1.05, r * 2], [r * 0.7, r * 2.5], [r * 0.7, r * 2.7], [0, r * 2.7]], { ...p, c }); // prettier-ignore
  } else if (what === 'bowl') {
    const r = 0.06 * k;
    o.lathe([x, y, z], [[0, 0], [r * 0.5, 0], [r, r * 0.8], [r * 0.9, r * 0.8], [r * 0.4, r * 0.15], [0, r * 0.12]], { ...p, c }); // prettier-ignore
  } else o.ball([x, y + 0.04 * k, z], 0.04 * k, { ...p, seg: 10, rings: 6, c });
}
/** books standing in a row, some lying */
export function books(o, x0, x1, y, z, seed = 1, h = 0.23) {
  const e = dice(seed * 7 + 2),
    cols = ['#a94a3c', '#e2b45c', '#4f7d74', '#38466f', '#f0ddb8', '#c77a4a', '#7c5a86', '#6d8a5a'];
  let x = x0;
  while (x < x1 - 0.03) {
    const w = min(e.in(0.028, 0.055), x1 - x),
      H = h * e.in(0.74, 1);
    B(o, [x, y, z], [x + w - 0.002, y + H, z + 0.15], e.of(cols), { skip: 'yz' });
    if (e() < 0.35)
      B(o, [x, y + H * 0.7, z + 0.15], [x + w - 0.002, y + H * 0.8, z + 0.152], '#f6e3b8', { skip: 'yzXx' });
    x += w;
    if (e() < 0.12) x += 0.07;
  }
}
/** open shelves. fill(o, i, y, x0, x1, z) puts things on board i */
export function shelves(
  o,
  { w = 1, d = 0.3, h = 2, n = 5, c = WOOD.brown, back = tone(c, -0.18), t = 0.03, foot = 0.08, fill } = {},
) {
  B(o, [-w / 2 + 0.01, 0, 0], [w / 2 - 0.01, h, 0.015], back);
  for (const s of [-1, 1]) B(o, [s > 0 ? w / 2 - t : -w / 2, 0, 0], [s > 0 ? w / 2 : -w / 2 + t, h, d], c);
  B(o, [-w / 2 - 0.02, h, 0], [w / 2 + 0.02, h + 0.04, d + 0.02], tone(c, 0.08));
  B(o, [-w / 2 + t, 0, 0], [w / 2 - t, foot, d - 0.02], tone(c, -0.1));
  for (let i = 0; i < n; i++) {
    const y = foot + ((h - foot) * i) / n;
    B(o, [-w / 2 + t, y, 0.01], [w / 2 - t, y + 0.022, d - 0.005], tone(c, 0.05));
    fill?.(o, i, y + 0.022, -w / 2 + t + 0.01, w / 2 - t - 0.01, 0.04);
  }
  hard(o, [-w / 2, 0, 0], [w / 2, tall(h + 0.04), d]);
}
// ---------- on the walls
/** a picture in a frame, its middle at x, y, lying on the wall (z). mat: how broad the pale border is */
export function framed(
  o,
  name,
  x,
  y,
  w,
  h,
  { c = BLACK, t = 0.035, mat = 0.05, z = 0, d = 0.03, inner = '#fbf0dc', part } = {},
) {
  const X = w / 2, Y = h / 2; // prettier-ignore
  B(o, [x - X, y - Y, z], [x + X, y - Y + t, z + d], c, { skip: 'z' });
  B(o, [x - X, y + Y - t, z], [x + X, y + Y, z + d], tone(c, 0.05), { skip: 'z' });
  for (const s of [-1, 1])
    B(o, [s > 0 ? x + X - t : x - X, y - Y + t, z], [s > 0 ? x + X : x - X + t, y + Y - t, z + d], c, { skip: 'z' });
  const q = (e, f) => [[x - X + e, y - Y + e, f], [x + X - e, y - Y + e, f], [x + X - e, y + Y - e, f], [x - X + e, y + Y - e, f]]; // prettier-ignore
  if (mat) o.poly(q(t, z + 0.008), { ...Q, c: inner });
  pic(o, name, q(t + mat, z + 0.015), { part });
}
const blade = (o, x, y, z, a, l, w, c, lift = 0.02) => {
  // one pointed leaf, lying on the wall and lifting its tip
  const s = sin(a), k = cos(a); // prettier-ignore
  o.poly([[x, y, z], [x + k * l * 0.45 + s * w, y + s * l * 0.45 - k * w, z + lift], [x + k * l, y + s * l, z + lift * 0.7], [x + k * l * 0.45 - s * w, y + s * l * 0.45 + k * w, z + lift]], { m: 'thin', s: null, c }); // prettier-ignore
};
/** a green wreath on a wall. bow: its colour, or 0 */
export function wreath(o, x, y, z, r, { bow = '#c8402f', seed = 2, square = 0 } = {}) {
  if (season.summer) bow = 0;
  const e = dice(seed),
    n = round(16 + r * 110);
  for (let ring = 0; ring < 3; ring++)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + ring * 0.2,
        q = square ? 1 / max(abs(cos(a)), abs(sin(a))) : 1,
        R = r * (0.7 + ring * 0.1) * q;
      blade(o, x + cos(a) * R, y + sin(a) * R, z + ring * 0.012, a + 1.1 + e.in(-0.7, 0.7) - (ring === 0 ? 1.9 : 0), r * e.in(0.34, 0.5), max(r * 0.075, 0.016), e.of(season.summer ? EUCALYPTUS : GREENS), 0.03); // prettier-ignore
    }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2 + 0.4;
    o.ball([x + cos(a) * r * 0.82, y + sin(a) * r * 0.82, z + 0.05], r * 0.045, { m: 'prop', s: null, c: season.summer ? ['#fff1d6', '#f2b33d', '#e8809c'][i % 3] : '#d23f34', seg: 6, rings: 4 }); // prettier-ignore
  }
  if (!bow) return;
  const by = y - r * 0.82;
  for (const s of [-1, 1]) {
    o.poly([[x, by, z + 0.06], [x + s * r * 0.34, by + r * 0.2, z + 0.075], [x + s * r * 0.34, by - r * 0.14, z + 0.075]], { m: 'thin', s: null, c: bow, two: 1 }); // prettier-ignore
    o.poly([[x, by, z + 0.055], [x + s * r * 0.08, by - r * 0.6, z + 0.06], [x + s * r * 0.26, by - r * 0.55, z + 0.06]], { m: 'thin', s: null, c: tone(bow, -0.15), two: 1 }); // prettier-ignore
  }
  o.ball([x, by, z + 0.07], r * 0.07, { m: 'prop', s: null, c: tone(bow, 0.1), seg: 7, rings: 4 });
}
/** leaves and small lights along a line of points [x, y, z]. lie: it lies on something, else it hangs flat before a wall */
export function garland(o, P, { seed = 3, lights = 1, k = 1, lie = 0 } = {}) {
  if (season.summer) lights = 0;
  const e = dice(seed);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = round(L * 34); // prettier-ignore
    for (let j = 0; j < n; j++) {
      const t = (j + e()) / n,
        p = a.map((v, q) => v + (b[q] - v) * t),
        w = Math.atan2(b[1] - a[1], b[0] - a[0]) + (e() < 0.5 ? 1 : -1) * e.in(0.3, 1.5) + (lie && e() < 0.3 ? PI : 0);
      blade(o, p[0], p[1] + (lie ? 0.03 : 0), p[2] + e.in(0, 0.05), lie ? abs(w % PI) * 0.8 + 0.2 : w, 0.1 * k * e.in(0.8, 1.3), (season.summer ? 0.026 : 0.018) * k, e.of(season.summer ? EUCALYPTUS : GREENS), 0.025); // prettier-ignore
    }
    if (lights)
      for (let j = 0; j < L * 6; j++) {
        const t = (j + 0.5) / (L * 6),
          p = a.map((v, q) => v + (b[q] - v) * t);
        o.ball([p[0], p[1] + e.in(-0.03, 0.05), p[2] + 0.075], 0.012, {
          m: 'glow',
          s: null,
          c: '#ffe9a6',
          seg: 6,
          rings: 4,
        });
      }
  }
}
export function candle(o, x, y, z, { h = 0.12, r = 0.032, c = '#fff1d6', stick = 0, wood = WOOD.brown } = {}) {
  if (stick) {
    o.lathe([x, y, z], [[0, 0], [0.05, 0], [0.045, 0.02], [0.018, 0.05], [0.026, stick * 0.4], [0.016, stick * 0.6], [0.022, stick * 0.85], [0.045, stick], [0, stick]], { ...Q, c: wood, seg: 10 }); // prettier-ignore
    y += stick;
  }
  o.drum([x, y, z], r, h, { ...Q, c, seg: 10 });
  (o.flames ||= []).push([...o.P(x, y + h, z), 0.05]);
}
export const potted = (
  o,
  x,
  y,
  z,
  { r = 0.09, h = 0.13, c = '#c86a4a', green = GREENS, n = 16, l = 0.26, seed = 1, flower } = {},
) => {
  // blades that stand up out of a pot and bend outwards
  const e = dice(seed * 5 + 1);
  o.lathe([x, y, z], [[0, 0], [r * 0.72, 0], [r, h], [r * 0.9, h], [r * 0.85, h * 0.85], [0, h * 0.85]], { m: 'soft', s: null, c, seg: 14 }); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + e() * 0.4, u = e.in(0.35, 1), L = l * e.in(0.75, 1.15), w = L * 0.13, R = L * 0.75 * u, H = L * (1.15 - u * 0.6); // prettier-ignore
    const s = sin(a), k = cos(a), P = (f, g, q) => [x + k * f - s * q, y + h * 0.85 + g, z + s * f + k * q]; // prettier-ignore
    const c1 = e.of(green);
    o.poly([P(0, 0, 0), P(R * 0.45, H * 0.8, -w), P(R, H, 0), P(R * 0.45, H * 0.8, w)], { m: 'thin', s: null, c: c1, two: 1, back: tone(c1, -0.12) }); // prettier-ignore
  }
  if (flower)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26, f = r * (i ? 0.9 : 0), Y = y + h + l * (0.7 - (i ? 0.12 : 0)); // prettier-ignore
      for (let j = 0; j < 6; j++) {
        const b = (j / 6) * PI * 2 + i, F = 0.055; // prettier-ignore
        o.poly([[x + cos(a) * f, Y, z + sin(a) * f], [x + cos(a) * f + cos(b + 0.4) * F * 0.7, Y + 0.012, z + sin(a) * f + sin(b + 0.4) * F * 0.7], [x + cos(a) * f + cos(b) * F * 1.5, Y - 0.004, z + sin(a) * f + sin(b) * F * 1.5], [x + cos(a) * f + cos(b - 0.4) * F * 0.7, Y + 0.012, z + sin(a) * f + sin(b - 0.4) * F * 0.7]], { m: 'thin', s: null, c: tone(flower, (j % 2) * 0.12), two: 1 }); // prettier-ignore
      }
    }
};
/** a lantern to stand somewhere, with a light in it */
export function lantern(o, x, y, z, { k = 1, c = BLACK, lit = 1 } = {}) {
  const w = 0.075 * k, h = 0.2 * k; // prettier-ignore
  B(o, [x - w, y, z - w], [x + w, y + 0.02 * k, z + w], c);
  for (const s of [-1, 1]) for (const q of [-1, 1]) B(o, [x + s * w - 0.007, y, z + q * w - 0.007], [x + s * w + 0.007, y + h, z + q * w + 0.007], c); // prettier-ignore
  o.lathe([x, y + h, z], [[w * 1.5, 0], [w * 0.5, 0.06 * k], [w * 0.4, 0.1 * k], [0, 0.11 * k]], { ...Q, c, seg: 4, turn: PI / 4, flat: 1 }); // prettier-ignore
  if (lit) o.drum([x, y + 0.02 * k, z], w * 0.45, h * 0.6, { m: 'glow', s: null, c: '#ffdc8c', seg: 8 });
}
/** a rug. The picture lies the way you see it looking towards -z */
export function rug(o, name, w, d, { y = 0.008, part } = {}) {
  pic(o, name, [[-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2]], { part }); // prettier-ignore
}
/** a lamp in the ceiling: a white ring with light in it. n: which way the ceiling looks */
export function spot(o, x, y, z, [nx, ny, nz] = [0, -1, 0], r = 0.085) {
  const l = hypot(ny, nx) || 1,
    u = [ny / l, -nx / l, 0],
    v = [ny * u[2] - nz * u[1], nz * u[0] - nx * u[2], nx * u[1] - ny * u[0]],
    ring = (R, e) => Array.from({ length: 16 }, (_, i) => [0, 1, 2].map((k) => [x, y, z][k] + [nx, ny, nz][k] * e + (u[k] * cos((i / 16) * PI * 2) + v[k] * sin((i / 16) * PI * 2)) * R)); // prettier-ignore
  o.poly(ring(r * 1.35, 0.008), { ...Q, m: 'thin', c: WOOD.white, two: 1 });
  o.poly(ring(r, 0.014), { m: 'glow', s: null, c: '#ffeec0', two: 1 });
}
export { tone, mix, dice, pic, Q, PI, sqrt };
