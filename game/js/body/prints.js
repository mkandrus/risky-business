// Drawings for shirts and jackets, as flat shapes. Units are metres on the cloth, middle of the panel at 0,0, y up.
// Each gets a pen: poly(colour, [[x, y]...]), disc(colour, x, y, rx, ry = rx, turn = 0), and the panel's half width and height.
import { lift } from '../anim/skeleton.js';
import { build } from './rig.js';
// Letters are solid blocks cut from card, on a grid 10 high. on: shapes to fill, off: holes, w: width
const G = {
  R: {
    w: 10,
    on: [[0, 0, 0, 10, 7.6, 10, 9.6, 8.4, 9.6, 5.6, 8.3, 4.4, 10.1, 0, 6.6, 0, 5.2, 3.7, 3.2, 3.7, 3.2, 0]],
    off: [[3.2, 6.1, 3.2, 7.6, 6.3, 7.6, 6.3, 6.1]],
  },
  I: { w: 3.3, on: [[0, 0, 0, 10, 3.3, 10, 3.3, 0]] },
  S: {
    w: 9.4,
    on: [
      [
        0, 0, 0, 2.6, 6.2, 2.6, 6.2, 3.7, 1.6, 3.7, 0, 5.2, 0, 8.5, 1.6, 10, 9.2, 10, 9.2, 7.4, 3.2, 7.4, 3.2, 6.3, 7.8,
        6.3, 9.4, 4.8, 9.4, 1.5, 7.8, 0,
      ],
    ],
  },
  K: {
    w: 10.2,
    on: [[0, 0, 0, 10, 3.2, 10, 3.2, 6.4, 6.2, 10, 10.2, 10, 6.2, 5.4, 10.3, 0, 6.4, 0, 3.9, 3.6, 3.2, 2.8, 3.2, 0]],
  },
  Y: { w: 10, on: [[-0.3, 10, 3.3, 10, 5, 6.7, 6.7, 10, 10.3, 10, 6.6, 3.9, 6.6, 0, 3.4, 0, 3.4, 3.9]] },
  B: {
    w: 9.7,
    on: [[0, 0, 0, 10, 7.6, 10, 9.2, 8.6, 9.2, 6.2, 8.2, 5.1, 9.7, 4, 9.7, 1.5, 8, 0]],
    off: [
      [3.2, 6.2, 3.2, 7.6, 6, 7.6, 6, 6.2],
      [3.2, 2.4, 3.2, 3.9, 6.4, 3.9, 6.4, 2.4],
    ],
  },
  U: { w: 9.5, on: [[0, 10, 3.2, 10, 3.2, 2.7, 6.3, 2.7, 6.3, 10, 9.5, 10, 9.5, 1.6, 7.9, 0, 1.6, 0, 0, 1.6]] },
  N: { w: 9.6, on: [[0, 0, 0, 10, 3.3, 10, 6.4, 5.1, 6.4, 10, 9.6, 10, 9.6, 0, 6.3, 0, 3.2, 4.9, 3.2, 0]] },
  O: {
    w: 9.5,
    on: [[0, 1.6, 0, 8.4, 1.6, 10, 7.9, 10, 9.5, 8.4, 9.5, 1.6, 7.9, 0, 1.6, 0]],
    off: [[3.2, 2.6, 3.2, 7.4, 6.3, 7.4, 6.3, 2.6]],
  },
  C: {
    w: 9.2,
    on: [[0, 1.6, 0, 8.4, 1.6, 10, 9.2, 10, 9.2, 7.4, 3.2, 7.4, 3.2, 2.6, 9.2, 2.6, 9.2, 0, 1.6, 0]],
  },
  L: { w: 8.2, on: [[0, 0, 0, 10, 3.2, 10, 3.2, 2.6, 8.2, 2.6, 8.2, 0]] },
  E: {
    w: 8.8,
    on: [
      [0, 0, 0, 10, 8.6, 10, 8.6, 7.5, 3.2, 7.5, 3.2, 6.2, 7.8, 6.2, 7.8, 3.9, 3.2, 3.9, 3.2, 2.5, 8.8, 2.5, 8.8, 0],
    ],
  },
};
/** a word centred on x, y. h: height, stretch: how wide the letters run, arch: how far the middle rises, paper: colour of the holes */
function word(p, color, text, x, y, h, { stretch = 1.1, gap = 1.1, arch = 0, paper = '#fff4e0' } = {}) {
  const k = h / 10,
    total = [...text].reduce((a, c) => a + G[c].w, 0) + gap * (text.length - 1),
    // each corner climbs on its own, so the word bends like a printed arch
    at = (X, Y) => {
      const u = X / total - 0.5;
      return [x + u * total * k * stretch, y + (Y - 5) * k + arch * (1 - 4 * u * u)];
    };
  let o = 0;
  for (const c of text) {
    const { w, on, off = [] } = G[c],
      draw = (q, col) => {
        const v = [];
        for (let i = 0; i < q.length; i += 2) v.push(at(o + q[i], q[i + 1]));
        p.poly(col, v);
      };
    on.forEach((q) => draw(q, color));
    off.forEach((q) => draw(q, paper));
    o += w + gap;
  }
}
// brush strokes for the small line of Japanese: ボールいのち, "ball is life"
const KANA = [
  [
    [1, 7.4, 9, 7.4],
    [5, 9.6, 5, 0.6, 4, 1.2],
    [2.8, 5.4, 1.2, 2.4],
    [7.2, 5.4, 8.8, 2.4],
    [8, 10.2, 8.6, 9],
    [9.6, 10.4, 10.2, 9.2],
  ],
  [[1, 5, 9, 5]],
  [
    [3, 8.6, 3, 5, 1, 1],
    [6, 9, 6, 1.2, 9.2, 4],
  ],
  [
    [1.5, 8.6, 1.5, 3.4, 3, 1.6, 3.9, 3.2],
    [7.4, 8, 8.8, 3.8],
  ],
  [[5.2, 8.2, 3.9, 3.4, 2.3, 2, 1.1, 4, 2, 7, 5.2, 8.7, 8.4, 7, 8.7, 3.8, 5.9, 1.2]],
  [
    [1.4, 7.4, 8.8, 7.8],
    [4.6, 9.7, 2.8, 4, 6, 5.1, 8.5, 3.6, 7.1, 1.6, 3.6, 1],
  ],
];
function kana(p, color, x, y, h, fat = 1.5) {
  const k = h / 10,
    n = KANA.length;
  KANA.forEach((g, i) => {
    const o = x + (i - n / 2) * 11.6 * k;
    for (const s of g) {
      const pts = [];
      for (let q = 0; q < s.length; q += 2) pts.push([o + s[q] * k, y + (s[q + 1] - 5) * k]);
      stroke(p, color, pts, fat * k);
    }
  });
}
function stroke(p, color, pts, w) {
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    p.disc(color, x, y, w / 2);
    if (!i) continue;
    const [a, b] = pts[i - 1],
      l = Math.hypot(x - a, y - b) || 1,
      u = ((y - b) / l) * w * 0.5,
      v = ((x - a) / l) * w * 0.5;
    p.poly(color, [
      [a - u, b + v],
      [x - u, y + v],
      [x + u, y - v],
      [a + u, b - v],
    ]);
  }
}
/** the ball: a disc with rolling waves across it */
function wave(p, x, y, r, a, b) {
  p.disc(a, x, y, r);
  const swell = (u) => 0.17 * Math.sin(u * 4.2 + 0.5) - 0.16 * u;
  for (const [hi, lo] of [
    [0.66, 0.36],
    [0.12, -0.2],
    [-0.44, -0.72],
  ]) {
    const o = [];
    for (const [k, dir] of [
      [hi, 1],
      [lo, -1],
    ])
      for (let i = 0; i <= 22; i++) {
        const u = dir * ((i / 22) * 2 - 1) * 0.995,
          q = Math.sqrt(1 - u * u);
        o.push([x + u * r, y + r * Math.max(-q, Math.min(q, k + swell(u)))]);
      }
    p.poly(b, o);
  }
}
/** a smooth closed line through a few points. A third number makes a point a corner */
function round(q, n = 7) {
  const o = [],
    at = (i) => q[(i + q.length) % q.length];
  for (let i = 0; i < q.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      o.push(
        [0, 1].map((e) => {
          const m0 = b[2] ? c[e] - b[e] : (c[e] - a[e]) / 2,
            m1 = c[2] ? c[e] - b[e] : (d[e] - b[e]) / 2;
          return (
            (2 * t ** 3 - 3 * t * t + 1) * b[e] +
            (t ** 3 - 2 * t * t + t) * m0 +
            (3 * t * t - 2 * t ** 3) * c[e] +
            (t ** 3 - t * t) * m1
          );
        }),
      );
    }
  }
  return o;
}
/** a big zigzag over the whole panel, the same on the front and the back */
function zigzag(p, color, h, wide = 0.14, up = 0.056, tall = 0.052) {
  for (let y = -h - up; y < h; y += tall * 2) {
    const top = [],
      low = [];
    for (let x = -2; x <= 2; x += 0.5) {
      const v = y + (Number.isInteger(x) ? 0 : up);
      top.push([x * wide, v + tall]);
      low.unshift([x * wide, v]);
    }
    p.poly(color, [...top, ...low]);
  }
}
/** one anchor, s tall, turned by `turn`. put: where a point of the drawing goes on the panel */
function anchor(p, color, X, Y, s, turn, put = (q) => q) {
  const [c, n] = [Math.cos(turn), Math.sin(turn)],
    at = (q) => q.map(([x, y]) => put([X + (x * c - y * n) * s, Y + (x * n + y * c) * s])),
    pen = {
      poly: (k, q) => p.poly(k, at(q)),
      disc: (k, x, y, r) => pen.poly(k, Array.from({ length: 14 }, (_, i) => [x + Math.cos((i / 7) * Math.PI) * r, y + Math.sin((i / 7) * Math.PI) * r])), // prettier-ignore
    },
    ring = (x, y, r, a, b, w) => {
      const o = [];
      for (const [q, from, to] of [[r + w, a, b], [r - w, b, a]]) // prettier-ignore
        for (let i = 0; i <= 14; i++) {
          const t = from + ((to - from) * i) / 14;
          o.push([x + Math.cos(t) * q, y + Math.sin(t) * q]);
        }
      pen.poly(color, o);
    };
  ring(0, 0.36, 0.095, 0, Math.PI * 2, 0.045);
  pen.poly(color, [[-0.055, 0.28], [0.055, 0.28], [0.055, -0.42], [-0.055, -0.42]]); // prettier-ignore
  pen.poly(color, [[-0.2, 0.2], [0.2, 0.2], [0.2, 0.105], [-0.2, 0.105]]); // prettier-ignore
  ring(0, -0.08, 0.34, Math.PI * 1.06, Math.PI * 1.94, 0.06);
  for (const k of [1, -1]) pen.poly(color, [[k * 0.47, -0.2], [k * 0.2, -0.17], [k * 0.36, 0.05]]); // prettier-ignore
}
/** the shop's own horse: it laughs, and its mane is five bouncy balls. s: how tall. c: coat, line, ball, wave */
function horse(p, X, Y, s, c) {
  const at = (q) => q.map(([x, y]) => [X + x * s, Y + y * s]),
    shape = (q) => at(round(q)),
    edge = (v, w) => stroke(p, c[1], [...v, v[0]], w * s),
    head = shape([
      [0.1, 0.33],
      [-0.03, 0.3],
      [-0.16, 0.14],
      [-0.31, -0.03],
      [-0.43, -0.12],
      [-0.47, -0.22],
      [-0.41, -0.29, 1],
      [-0.2, -0.2, 1],
      [-0.33, -0.34],
      [-0.27, -0.41],
      [-0.14, -0.35],
      [0.0, -0.25],
      [0.05, -0.33],
      [0.02, -0.5, 1],
      [0.36, -0.5, 1],
      [0.36, -0.1],
      [0.26, 0.2],
    ]),
    ears = [
      [[0.0, 0.29, 1], [-0.03, 0.42], [0.03, 0.52, 1], [0.11, 0.42], [0.12, 0.3, 1]], // prettier-ignore
      [[0.12, 0.3, 1], [0.13, 0.42], [0.21, 0.49, 1], [0.25, 0.38], [0.22, 0.26, 1]], // prettier-ignore
    ].map(shape),
    mane = [[0.24, 0.27, 0.105], [0.345, 0.11, 0.115], [0.385, -0.08, 0.115], [0.39, -0.27, 0.105], [0.385, -0.43, 0.085]]; // prettier-ignore
  for (const v of [head, ...ears]) edge(v, 0.075);
  for (const [x, y, r] of mane) p.disc(c[1], X + x * s, Y + y * s, (r + 0.0375) * s);
  for (const e of ears) p.poly(c[0], e);
  p.poly(c[0], head);
  for (const [x, y, r] of [...mane].reverse()) {
    p.disc(c[1], X + x * s, Y + y * s, (r + 0.028) * s);
    wave(p, X + x * s, Y + y * s, r * s, c[2], c[3]);
  }
  // the open mouth, with teeth
  p.poly(c[1], at([[-0.415, -0.285], [-0.17, -0.165], [-0.2, -0.24], [-0.33, -0.35]])); // prettier-ignore
  p.poly(c[0], at([[-0.39, -0.283], [-0.23, -0.205], [-0.245, -0.245], [-0.375, -0.31]])); // prettier-ignore
  stroke(p, c[1], at([[-0.31, -0.235], [-0.325, -0.29]]), 0.014 * s); // prettier-ignore
  p.disc(c[1], X - 0.39 * s, Y - 0.17 * s, 0.026 * s, 0.018 * s, 0.6);
  // the eye, the brow over it, the cheek
  p.disc(c[1], X - 0.055 * s, Y + 0.1 * s, 0.046 * s, 0.062 * s);
  p.disc(c[0], X - 0.07 * s, Y + 0.125 * s, 0.017 * s);
  stroke(p, c[1], at([[-0.13, 0.2], [-0.06, 0.225], [0.01, 0.195]]), 0.032 * s); // prettier-ignore
  stroke(p, c[1], at([[0.09, 0.03], [0.118, -0.03], [0.12, -0.1], [0.09, -0.17]]), 0.026 * s); // prettier-ignore
}
export const PRINTS = {
  none: { name: 'Plain' },
  // a word arched over half a ball coming up. inks: letters, ball, wave
  arch: {
    name: 'Bounce',
    front(p, c, w, h, o) {
      const paper = o.colors?.main || '#fff4e0';
      word(p, c[0], 'BOUNCE', -0.004, 0.026, 0.0335, { stretch: 0.92, arch: 0.021, paper });
      wave(p, -0.004, -0.024, 0.027, c[1], c[2]);
    },
    back(p, c, w, h, o) {
      const paper = o.colors?.main || '#fff4e0';
      word(p, c[0], 'BOUNCE', 0, 0.066, 0.042, { stretch: 0.84, arch: 0.026, paper });
      wave(p, 0, -0.012, 0.052, c[1], c[2]);
      kana(p, c[0], 0, -0.088, 0.019);
    },
  },
  // one big ball like a sun, and the small line under it. inks: ball, wave, letters
  sun: {
    name: 'Sun ball',
    front(p, c) {
      wave(p, -0.004, 0.006, 0.05, c[0], c[1]);
      kana(p, c[2], -0.004, -0.066, 0.0135);
    },
    back(p, c, w, h, o) {
      const paper = o.colors?.main || '#fff4e0';
      // low, so long hair does not hide it
      word(p, c[2], 'BOUNCE', 0, -0.074, 0.036, { stretch: 1.08, paper });
      kana(p, c[0], 0, -0.115, 0.017);
    },
  },
  // a big two-tone check. inks: ground, band, where two bands cross
  check: {
    name: 'Check',
    front(p, c, w, h) {
      const s = 0.0135,
        box = (q, x0, x1, y0, y1) => p.poly(q, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); // prettier-ignore
      box(c[0], -w, w, -h, h);
      const cols = [],
        rows = [];
      for (let x = -w + s; x < w; x += s * 2) cols.push(x);
      for (let y = -h; y < h; y += s * 2) rows.push(y);
      for (const x of cols) box(c[1], x, Math.min(w, x + s), -h, h);
      for (const y of rows) box(c[1], -w, w, y, Math.min(h, y + s));
      for (const x of cols) for (const y of rows) box(c[2], x, Math.min(w, x + s), y, Math.min(h, y + s));
    },
  },
  // little flowers of four dots, scattered in rows. inks: dots, every third flower, ground
  posy: {
    name: 'Small flowers',
    front(p, c, w, h) {
      p.poly(c[2] || '#fffaf2', [[-w, -h], [w, -h], [w, h], [-w, h]]); // prettier-ignore
      let n = 0;
      for (let j = 0, y = -h + 0.008; y < h - 0.006; y += 0.0165, j++)
        for (let x = -w + (j % 2 ? 0.006 : 0.0165); x < w - 0.004; x += 0.021, n++)
          for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) // prettier-ignore
            p.disc(c[n % 3 ? 0 : 1], x + dx * 0.0028, y + dy * 0.0028, 0.0018);
    },
  },
  // a building crane that lifts a rainbow into place, the sun looking on. inks: crane, sun, clouds
  crane: {
    name: 'Crane',
    front(pen, c) {
      const K = 1.32,
        p = {
          poly: (q, v) => pen.poly(q, v.map((e) => e.map((n) => n * K))), // prettier-ignore
          disc: (q, x, y, r) => pen.disc(q, x * K, y * K, r * K),
        };
      const X = -0.012,
        Y = -0.062,
        arc = (color, r, w) => {
          const v = [];
          for (let i = 0; i <= 24; i++)
            v.push([X + Math.cos((i / 24) * Math.PI) * r, Y + Math.sin((i / 24) * Math.PI) * r]);
          for (let i = 24; i >= 0; i--)
            v.push([X + Math.cos((i / 24) * Math.PI) * (r - w), Y + Math.sin((i / 24) * Math.PI) * (r - w)]);
          p.poly(color, v);
        };
      ['#f3a0c8', '#ff8a3c', '#ffe07a', '#3fae7c', '#3a7fe0', '#b48ae6'].forEach((q, i) =>
        arc(q, 0.063 - i * 0.0062, 0.0064),
      );
      const hook = [X + 0.003, Y + 0.066],
        top = [X + 0.006, 0.082],
        elbow = [0.074, 0.048],
        foot = [0.068, -0.078];
      stroke(p, c[0], [hook, top], 0.0055);
      stroke(p, c[0], [top, elbow], 0.009);
      stroke(p, c[0], [elbow, foot], 0.0125);
      for (const [x, y] of [hook, top, elbow]) p.disc(c[2], x, y, 0.0078), p.disc(c[0], x, y, 0.0042);
      p.disc(c[1], -0.062, 0.03, 0.0125);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2,
          l = i % 2 ? 0.0235 : 0.027;
        stroke(p, c[1], [[-0.062 + Math.cos(a) * 0.0165, 0.03 + Math.sin(a) * 0.0165], [-0.062 + Math.cos(a) * l, 0.03 + Math.sin(a) * l]], 0.0024); // prettier-ignore
      }
      for (const [x, s] of [[X - 0.05, 1], [X + 0.05, -1]]) // prettier-ignore
        for (const [dx, dy, r] of [[-0.013, -0.004, 0.0125], [0.002, 0.004, 0.0165], [0.016, -0.005, 0.011]]) // prettier-ignore
          p.disc(c[2], x + dx * s, Y + dy, r);
    },
  },
  // low on the back: a ball at full speed, its trail behind it, a word leaning after it. inks: letters, ball, wave
  roller: {
    name: 'Roller',
    front() {},
    back(p, c, w, h, o) {
      const paper = o.colors?.main || '#7a4fc0';
      for (const [y, x0, x1, r] of [
        [0.056, -0.1, 0.02, 0.006],
        [0.034, -0.075, 0.02, 0.006],
        [0.012, -0.108, 0.02, 0.006],
      ])
        stroke(p, c[2], [[x0, y], [x1, y]], r * 1.5); // prettier-ignore
      wave(p, 0.05, 0.034, 0.045, c[1], c[2]);
      word(p, c[0], 'ROLLER', 0, -0.05, 0.036, { stretch: 1.0, paper });
    },
  },
  // the team horse: small on the heart, big on the back. inks: coat, line, ball, wave
  horse: {
    name: 'Horse',
    front: (p, c, w, h) => horse(p, 0, 0, h * 1.86, c),
    back: (p, c, w, h) => horse(p, 0, 0, h * 1.86, c),
  },
  // somebody blue with six arms sits before a burning sky. inks: night, red, orange, yellow, blue, line, bone
  seer: {
    name: 'Seer',
    front(p, c) {
      const both = (q, v) => [1, -1].forEach((s) => p.poly(q, v.map(([x, y]) => [x * s, y]))), // prettier-ignore
        limb = (q, w, v) => [1, -1].forEach((s) => stroke(p, q, v.map(([x, y]) => [x * s, y]), w)); // prettier-ignore
      p.poly(c[0], [[-0.1, 0.105], [-0.03, 0.112], [0.04, 0.106], [0.102, 0.11], [0.098, 0.03], [0.104, -0.06], [0.096, -0.108], [0.02, -0.112], [-0.05, -0.106], [-0.103, -0.11], [-0.098, -0.03], [-0.105, 0.04]]); // prettier-ignore
      p.disc(c[1], 0, 0.012, 0.088, 0.078);
      p.disc(c[2], 0, 0.004, 0.071, 0.063);
      p.disc(c[3], 0, 0.0, 0.05, 0.046);
      // hills in front of the sun
      p.poly(c[0], [[-0.1, -0.03], [-0.06, -0.022], [-0.03, -0.042], [0.03, -0.042], [0.062, -0.024], [0.1, -0.034], [0.096, -0.108], [-0.1, -0.108]]); // prettier-ignore
      // an open eye over it all
      p.disc(c[6], 0, 0.099, 0.017, 0.0075);
      p.disc(c[5], 0, 0.099, 0.006, 0.0062);
      for (const [q, w] of [
        [c[5], 0.0158],
        [c[4], 0.0112],
      ]) {
        limb(q, w, [[0.012, 0.018], [0.036, 0.026], [0.05, 0.056]]); // prettier-ignore
        limb(q, w, [[0.012, 0.01], [0.046, 0.0], [0.072, 0.02]]); // prettier-ignore
        limb(q, w, [[0.012, 0.002], [0.036, -0.022], [0.056, -0.04]]); // prettier-ignore
      }
      // long hair, the face, a crown
      p.poly(c[5], [[-0.024, 0.06], [0.024, 0.06], [0.034, 0.01], [0.022, -0.012], [-0.022, -0.012], [-0.034, 0.01]]); // prettier-ignore
      p.disc(c[5], 0, 0.052, 0.0245, 0.026);
      p.disc(c[4], 0, 0.044, 0.0142, 0.0178);
      p.poly(c[3], [[-0.018, 0.058], [-0.022, 0.078], [-0.009, 0.068], [0, 0.086], [0.009, 0.068], [0.022, 0.078], [0.018, 0.058]]); // prettier-ignore
      for (const s of [1, -1]) p.disc(c[5], s * 0.006, 0.043, 0.0024, 0.0017);
      p.poly(c[1], [[-0.0155, 0.022], [0.0155, 0.022], [0.02, -0.036], [-0.02, -0.036]]); // prettier-ignore
      stroke(p, c[3], [[-0.011, 0.02], [0, 0.002], [0.011, 0.02]], 0.0036); // prettier-ignore
      // sitting with the legs crossed
      p.disc(c[5], 0, -0.05, 0.067, 0.0205);
      both(c[4], [[0, -0.038], [0.034, -0.036], [0.062, -0.05], [0.05, -0.0615], [0.012, -0.06], [0, -0.053]]); // prettier-ignore
      stroke(p, c[1], [[-0.024, -0.041], [0, -0.05], [0.024, -0.041]], 0.0062); // prettier-ignore
      // a skull underneath, small flames beside it
      p.disc(c[6], 0, -0.083, 0.0145, 0.0125);
      p.poly(c[6], [[-0.008, -0.09], [0.008, -0.09], [0.0065, -0.1015], [-0.0065, -0.1015]]); // prettier-ignore
      for (const s of [1, -1]) {
        p.disc(c[5], s * 0.0055, -0.084, 0.0038, 0.0042);
        for (const [x, q, h] of [[0.036, c[2], 0.022], [0.056, c[1], 0.016], [0.075, c[2], 0.02]]) // prettier-ignore
          p.poly(q, [[s * (x - 0.009), -0.1], [s * x, -0.1 + h], [s * (x + 0.009), -0.1]]); // prettier-ignore
      }
    },
  },
  // a long blue beast that bows, on an orange square, under a scrawl. inks: square, beast, its lines, scrawl
  beast: {
    name: 'Beast',
    front(q0, c) {
      // a fifth bigger than it is drawn here
      const K = 1.2,
        big = ([x, y]) => [x * K, y * K],
        p = {
          poly: (q, v) => q0.poly(q, v.map(big)),
          disc: (q, x, y, a, h = a) => q0.disc(q, x * K, y * K, a * K, h * K),
        };
      const line = (w, q, v) => stroke(p, q, v, w);
      p.poly(c[0], [[-0.083, 0.038], [0.0, 0.041], [0.084, 0.037], [0.082, -0.03], [0.085, -0.093], [-0.01, -0.096], [-0.085, -0.092], [-0.082, -0.02]]); // prettier-ignore
      // the tail curls round behind and under
      line(0.0095, c[1], [[0.05, -0.004], [0.068, -0.012], [0.074, -0.034], [0.066, -0.056], [0.048, -0.066], [0.032, -0.064]]); // prettier-ignore
      // the back rises to a high round rump
      p.disc(c[1], 0.036, -0.004, 0.031, 0.03);
      p.poly(c[1], [[-0.046, -0.012], [-0.024, -0.012], [0.004, 0.012], [0.03, 0.026], [0.05, 0.0], [0.034, -0.032], [0.006, -0.026], [-0.014, -0.05], [-0.042, -0.05]]); // prettier-ignore
      p.disc(c[1], -0.032, -0.034, 0.021, 0.026);
      // a long neck, a long head looking down, one ear
      line(0.021, c[1], [[-0.032, -0.022], [-0.036, 0.004], [-0.038, 0.017]]); // prettier-ignore
      p.poly(c[1], [[-0.028, 0.027], [-0.044, 0.026], [-0.058, 0.008], [-0.076, -0.014], [-0.073, -0.022], [-0.062, -0.018], [-0.044, -0.004], [-0.028, 0.004]]); // prettier-ignore
      p.poly(c[1], [[-0.041, 0.022], [-0.031, 0.035], [-0.024, 0.031], [-0.027, 0.014]]); // prettier-ignore
      // legs: two in front, two behind, with big feet
      line(0.0125, c[1], [[-0.04, -0.044], [-0.043, -0.062], [-0.039, -0.079], [-0.055, -0.083]]); // prettier-ignore
      line(0.0125, c[1], [[-0.022, -0.046], [-0.017, -0.064], [-0.013, -0.079], [-0.028, -0.084]]); // prettier-ignore
      line(0.015, c[1], [[0.03, -0.022], [0.016, -0.046], [0.03, -0.064], [0.019, -0.081], [0.004, -0.083]]); // prettier-ignore
      line(0.0135, c[1], [[0.046, -0.018], [0.04, -0.046], [0.054, -0.066], [0.05, -0.081], [0.037, -0.084]]); // prettier-ignore
      // drawn into it with a thin light line
      line(0.0022, c[2], [[-0.046, -0.03], [-0.034, -0.046], [-0.018, -0.044], [-0.012, -0.03]]); // prettier-ignore
      line(0.0022, c[2], [[0.012, -0.018], [0.018, 0.004], [0.036, 0.013], [0.054, 0.002]]); // prettier-ignore
      line(0.0022, c[2], [[-0.071, -0.0165], [-0.058, -0.008], [-0.05, 0.0]]); // prettier-ignore
      p.disc(c[2], -0.048, 0.0135, 0.0033, 0.0024);
      // BOING, by hand
      const Y = 0.049, H = 0.026; // prettier-ignore
      for (const [x, ...v] of [
        [-0.074, [0, 0, 0.002, 1], [0.002, 1, 0.016, 0.86, 0.004, 0.55], [0.004, 0.55, 0.02, 0.3, 0, 0]],
        [-0.043, [0.009, 1, 0, 0.6, 0.004, 0.08, 0.015, 0.02, 0.021, 0.45, 0.017, 0.92, 0.007, 1.02]],
        [-0.012, [0.004, 1.02, 0.005, -0.02]],
        [0.006, [0, 0, 0.002, 1, 0.018, 0.05, 0.02, 1.05]],
        [0.04, [0.022, 0.85, 0.01, 1.02, 0, 0.55, 0.005, 0.05, 0.02, 0.06, 0.022, 0.45, 0.012, 0.44]],
      ])
        for (const s of v) {
          const q = [];
          for (let i = 0; i < s.length; i += 2) q.push([x + s[i], Y + s[i + 1] * H]);
          line(0.0042, c[3], q);
        }
    },
  },
  // two small pictures side by side, a paddle boat and a tram. inks: left, right, drawing, tee
  pair: {
    name: 'Boat and tram',
    front(p, c, w, h) {
      p.poly(c[3], [[-w, -h], [w, -h], [w, h], [-w, h]]); // prettier-ignore
      const box = (q, a, b, w, h) => p.poly(q, [[a, b], [a + w, b], [a + w, b + h], [a, b + h]]); // prettier-ignore
      box(c[0], -0.056, -0.024, 0.053, 0.05);
      box(c[1], 0.003, -0.024, 0.053, 0.05);
      // the boat: hull, two decks, a funnel and its smoke
      p.poly(c[2], [[-0.052, -0.006], [-0.008, -0.006], [-0.012, -0.016], [-0.047, -0.016]]); // prettier-ignore
      box(c[2], -0.044, -0.003, 0.028, 0.006);
      box(c[2], -0.04, 0.005, 0.018, 0.005);
      box(c[2], -0.036, 0.011, 0.004, 0.007);
      stroke(p, c[2], [[-0.033, 0.0205], [-0.025, 0.019], [-0.018, 0.0215]], 0.0034); // prettier-ignore
      // the tram: a roof, windows, wheels
      box(c[2], 0.009, -0.011, 0.041, 0.022);
      box(c[2], 0.013, 0.012, 0.033, 0.0045);
      for (const x of [0.0125, 0.022, 0.0315, 0.041]) box(c[1], x, -0.001, 0.006, 0.008);
      for (const x of [0.018, 0.041]) p.disc(c[2], x, -0.014, 0.0042);
    },
  },
  // a cat's face, pleased with itself. inks: face, line, eyes
  cat: {
    name: 'Cat',
    front(p, c) {
      const face = (q, g) => {
        for (const s of [1, -1])
          p.poly(q, [
            [s * (0.069 + g), 0.004],
            [s * (0.0615 + g), 0.066 + g * 1.7],
            [s * (0.02 - g), 0.034 + g],
            [s * 0.012, -0.01],
          ]);
        p.disc(q, 0, -0.008, 0.073 + g, 0.053 + g);
      };
      face(c[1], 0.0026);
      face(c[0], 0);
      for (const s of [1, -1]) {
        p.disc(c[1], s * 0.0345, 0.0035, 0.0225, 0.0165, s * 0.18);
        p.disc(c[2], s * 0.0345, 0.0035, 0.0203, 0.0143, s * 0.18);
        p.disc(c[1], s * 0.0345, 0.0035, 0.0052, 0.0128);
        for (const [x, y] of [
          [0.044, -0.024],
          [0.052, -0.019],
          [0.05, -0.029],
        ])
          p.disc(c[1], s * x, y, 0.0014);
        stroke(p, c[1], [[0, -0.0215], [s * 0.004, -0.03], [s * 0.0095, -0.0305], [s * 0.014, -0.0225]], 0.0026); // prettier-ignore
      }
    },
  },
  // football: a zigzag tone on tone, a round badge, a number on the back. inks: zigzag, number, edge, ball, wave
  striker: {
    name: 'Number nine',
    front(p, c, w, h) {
      zigzag(p, c[0], h);
      const [x, y] = [0.078, -0.036];
      p.disc(c[2], x, y, 0.0235);
      p.disc(c[1], x, y, 0.0205);
      wave(p, x, y, 0.0165, c[3], c[4]);
    },
    back(p, c, w, h, o) {
      zigzag(p, c[0], h);
      const k = 0.0138,
        at = (q) => q.map(([x, y]) => [(x - 4.6) * k, -0.104 + (y - 5) * k]),
        nine = at([[1.9, 10], [7.3, 10], [9.2, 8.1], [9.2, 1.9], [7.3, 0], [1.2, 0], [0, 1.2], [0, 2.7], [5.9, 2.7], [5.9, 3.8], [1.9, 3.8], [0, 5.7], [0, 8.1]]), // prettier-ignore
        hole = at([[3.3, 6.3], [3.3, 7.5], [5.9, 7.5], [5.9, 6.3]]); // prettier-ignore
      stroke(p, c[2], [...nine, nine[0]], 0.013);
      p.poly(c[1], nine);
      stroke(p, c[2], [...hole, hole[0]], 0.005);
      p.poly(o.colors?.main || c[4], hole);
    },
  },
  // a small ball on the chest and the line under it. inks: ball, wave, ground
  pocketball: {
    name: 'Small ball',
    front(p, c, w, h) {
      p.poly(c[2], [[-w, -h], [w, -h], [w, h], [-w, h]]); // prettier-ignore
      wave(p, 0, 0.009, 0.0235, c[0], c[1]);
      kana(p, c[0], 0, -0.029, 0.0092, 1.7);
    },
  },
  // for a romper on a baby: big anchors all over, each drawn so that it is right on the short legs. inks: anchor
  anchors: {
    name: 'Anchors',
    front(p, c, w, h) {
      this.all(p, c, h, [[-0.128, 0.59], [0.005, 0.572], [0.128, 0.59], [-0.078, 0.49], [0.08, 0.485], [-0.128, 0.405], [0, 0.395], [0.128, 0.4], [-0.085, 0.31], [0.09, 0.305], [-0.13, 0.215], [0.125, 0.22]]); // prettier-ignore
    },
    back(p, c, w, h) {
      this.all(p, c, h, [[-0.08, 0.69], [0.08, 0.685], [-0.128, 0.6], [0, 0.595], [0.128, 0.6], [-0.078, 0.505], [0.08, 0.5], [-0.128, 0.41], [0, 0.405], [0.128, 0.41], [-0.085, 0.32], [0.09, 0.315], [-0.13, 0.22], [0.125, 0.225]]); // prettier-ignore
    },
    all(p, c, h, list) {
      const { high } = build({ limbs: 'baby' }),
        mid = 0.695,
        // from a height on the person back to the height it was drawn at
        put = ([x, y]) => {
          let [a, b] = [0, 1.4];
          for (let i = 0; i < 18; i++) {
            const m = (a + b) / 2;
            if (high(lift(m)) < y) a = m;
            else b = m;
          }
          return [x, a - mid];
        };
      list.forEach(([x, y], i) => anchor(p, c[0], x, y, 0.066, [0.3, -0.35, 0.15, -0.2, 0.4][i % 5], put));
      for (const k of [1, -1]) anchor(p, c[0], k * 0.19, 1.152 - mid, 0.056, k * 0.75);
    },
  },
  // only on the back, tone on tone
  tone: {
    name: 'Tone ball',
    front() {},
    back(p, c) {
      wave(p, 0, 0, 0.07, c[0], c[1]);
    },
  },
  // the shop's own shirt: small on the heart, everything on the back. inks: letters, ball, wave
  risky: {
    name: 'Risky Business',
    front(p, c, w, h, o) {
      const paper = o.colors?.main || '#fff4e0';
      word(p, c[1], 'RISKY', 0.059, 0.068, 0.0142, { stretch: 1.25, paper });
      word(p, c[1], 'BUSINESS', 0.059, 0.0495, 0.0108, { stretch: 1.0, paper });
      wave(p, 0.059, 0.0255, 0.0125, c[1], c[2]);
    },
    back(p, c, w, h, o) {
      const paper = o.colors?.main || '#fff4e0';
      word(p, c[0], 'RISKY', 0.033, 0.092, 0.031, { stretch: 1.1, paper });
      wave(p, 0, 0.006, 0.066, c[1], c[2]);
      word(p, c[0], 'BUSINESS', -0.024, -0.089, 0.0215, { stretch: 1.04, paper });
      kana(p, c[1], -0.024, -0.124, 0.017);
    },
  },
  // a tiny pickup truck and wavy script over the chest pocket (Luke). inks: truck, wheel, line
  truck: {
    name: 'Pocket truck',
    front(p, c) {
      const ox = 0.052,
        oy = 0.036;
      // truck cab and bed
      p.poly(c[0], [
        [ox - 0.028, oy - 0.008],
        [ox + 0.028, oy - 0.008],
        [ox + 0.028, oy + 0.005],
        [ox + 0.012, oy + 0.005],
        [ox + 0.006, oy + 0.017],
        [ox - 0.012, oy + 0.017],
        [ox - 0.016, oy + 0.004],
        [ox - 0.028, oy + 0.004],
      ]);
      // window + two wheels
      p.poly('#fffaf2', [
        [ox - 0.009, oy + 0.007],
        [ox + 0.004, oy + 0.007],
        [ox + 0.007, oy + 0.014],
        [ox - 0.009, oy + 0.014],
      ]);
      p.disc(c[1], ox - 0.016, oy - 0.01, 0.0065);
      p.disc(c[1], ox + 0.016, oy - 0.01, 0.0065);
      // two little script lines above
      stroke(p, c[2], [[ox - 0.022, oy + 0.028], [ox, oy + 0.03], [ox + 0.022, oy + 0.027]], 0.0042); // prettier-ignore
      stroke(p, c[2], [[ox - 0.025, oy + 0.02], [ox + 0.002, oy + 0.021], [ox + 0.024, oy + 0.019]], 0.0038); // prettier-ignore
    },
  },
  // mountain bike ring emblem on the chest (Sam). inks: ring, mountain, accent
  bike: {
    name: 'Mountain bike',
    front(p, c, w, h, o) {
      const paper = o.colors?.main || '#1d1c24';
      // outer purple ring
      p.disc(c[0], 0, 0.01, 0.064);
      p.disc(paper, 0, 0.01, 0.048);
      // mountain peaks in the middle
      p.poly(c[1], [
        [-0.034, -0.006],
        [-0.012, 0.032],
        [0.004, 0.008],
        [0.018, 0.026],
        [0.034, -0.006],
      ]);
      p.poly(paper, [
        [-0.022, -0.006],
        [-0.012, 0.014],
        [-0.002, -0.006],
      ]);
      // bike wheel & chainring bar below
      stroke(p, c[2], [[-0.028, -0.016], [0.028, -0.016]], 0.0045); // prettier-ignore
      p.disc(c[0], -0.018, -0.022, 0.009);
      p.disc(paper, -0.018, -0.022, 0.005);
      p.disc(c[0], 0.018, -0.022, 0.009);
      p.disc(paper, 0.018, -0.022, 0.005);
    },
  },
};
/**
 * A private print may be on this computer: game/art/ is not in git. It is tried once with a pen that draws nothing. Without the file, or if
 * anything is wrong with it, the piece that asks for it stays plain
 */
export const privatePrint = import('../../art/hoodie.js').then(
  (m) => {
    const p = m.default;
    if (!p?.front) return;
    p.front({ poly() {}, disc() {} }, [], 0.1, 0.1);
    PRINTS.private = p;
  },
  () => {},
);
export const SIZE = [1024, 512];
/**
 * Paint a person's drawing sheet. item: the wardrobe entry, use: what the look says about it, boxes: { front, back } in metres.
 * pen(half): returns a pen for the left (front) or right (back) half. Returns false when there is nothing to draw.
 */
export function drawPrint(item, use, boxes, pen) {
  const P = PRINTS[use.print ?? item.print ?? 'none'];
  if (!P?.front || !boxes) return false;
  const c = use.inks || item.inks || ['#f2552c', '#1e1b45', '#ffd56b'];
  for (const k of ['front', 'back']) {
    const b = boxes[k];
    if (!b) continue;
    const w = (b[1] - b[0]) / 2,
      h = (b[3] - b[2]) / 2,
      p = pen(k, w, h, use.colors?.main || item.colors.main);
    const s = 1;
    P[k]?.(
      s === 1
        ? p
        : {
            poly: (q, v) =>
              p.poly(
                q,
                v.map(([x, y]) => [x * s, y * s]),
              ),
            disc: (q, x, y, rx, ry = rx, t) => p.disc(q, x * s, y * s, rx * s, ry * s, t),
          },
      c,
      w / s,
      h / s,
      use,
    );
  }
  return true;
}
/** how a panel's metres map to the sheet, 0..1 */
export const uvOf = (back, u, v) => [(back ? 0.75 : 0.25) + (u - 0.5) * 0.48, 0.5 + (v - 0.5) * 0.96];
