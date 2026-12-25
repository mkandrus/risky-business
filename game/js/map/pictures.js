// The painted things of Valparaíso: murals, signs, sprayed names, and the sky. Flat shapes and few colours, like a sign painter with four tins.
// The parts a player can call (the cat's eye, the O in REBOTE, the fish's eye) take their places from parts.js, so what you see is what counts.
import { D } from '../detail.js';
import { CAT, PEZ, WHALE } from '../parts.js';
import { dice, tone } from './shape.js';
const TAU = Math.PI * 2,
  { sin, cos, min, max } = Math;
/** a painter for one picture: x in fractions of its width, y in fractions of its height, radii in fractions of the width */
function tins(x, W, H) {
  const F = '"Dela Gothic One", "Zen Kaku Gothic New", sans-serif',
    B = {
      x,
      W,
      H,
      all: (c) => ((x.fillStyle = c), x.fillRect(0, 0, W, H)),
      box: (a, b, w, h, c) => ((x.fillStyle = c), x.fillRect(a * W, b * H, w * W, h * H)),
      poly(P, c) {
        x.fillStyle = c;
        x.beginPath();
        P.forEach(([a, b], i) => (i ? x.lineTo(a * W, b * H) : x.moveTo(a * W, b * H)));
        x.closePath();
        x.fill();
      },
      /** through points with soft corners */
      blob(P, c) {
        const n = P.length,
          m = (i, j) => [((P[i % n][0] + P[j % n][0]) / 2) * W, ((P[i % n][1] + P[j % n][1]) / 2) * H];
        x.fillStyle = c;
        x.beginPath();
        x.moveTo(...m(0, 1));
        for (let i = 1; i <= n; i++) x.quadraticCurveTo(P[i % n][0] * W, P[i % n][1] * H, ...m(i, i + 1));
        x.closePath();
        x.fill();
      },
      oval(a, b, r, q, c, t = 0) {
        x.fillStyle = c;
        x.beginPath();
        x.ellipse(a * W, b * H, r * W, (q ?? r) * W, t, 0, TAU);
        x.fill();
      },
      line(P, w, c, close) {
        x.strokeStyle = c;
        x.lineWidth = w * W;
        x.lineCap = x.lineJoin = 'round';
        x.beginPath();
        P.forEach(([a, b], i) => (i ? x.lineTo(a * W, b * H) : x.moveTo(a * W, b * H)));
        if (close) x.closePath();
        x.stroke();
      },
      clip(f, g) {
        x.save();
        x.beginPath();
        f(x);
        x.clip();
        g();
        x.restore();
      },
      text(t, a, b, px, c, o = {}) {
        x.save();
        x.translate(a * W, b * H);
        x.rotate(o.rot || 0);
        let s = px * H;
        x.font = `${s}px ${F}`;
        if (o.fit) {
          s *= min(1, (o.fit * W) / x.measureText(t).width);
          x.font = `${s}px ${F}`;
        }
        x.textAlign = o.align || 'center';
        x.textBaseline = 'middle';
        x.lineJoin = 'round';
        if (o.edge) (x.strokeStyle = o.edge), (x.lineWidth = s * (o.fat || 0.2)), x.strokeText(t, 0, 0);
        x.fillStyle = c;
        x.fillText(t, 0, 0);
        x.restore();
      },
      /** where the brush ran dry: slivers of the wall show through at the edges */
      dry(seed, c, n = 26) {
        const r = dice(seed);
        for (let i = 0; i < n; i++) {
          const v = r() < 0.5,
            a = r(),
            l = r.in(0.02, 0.09),
            w = r.in(0.002, 0.007),
            e = r() < 0.5 ? 0 : 1;
          if (v)
            B.poly(
              [
                [a, e],
                [a + w, e],
                [a + w * 1.4, e + (e ? -l : l)],
                [a + w * 0.4, e + (e ? -l : l) * 0.8],
              ],
              c,
            );
          else
            B.poly(
              [
                [e, a],
                [e, a + w],
                [e + (e ? -l : l), a + w * 0.8],
              ],
              c,
            );
        }
      },
    };
  return B;
}
const houses = (B, y, h, seed, C, n = 9, win = '#2b2f5c') => {
  const r = dice(seed);
  for (let i = 0; i < n; i++) {
    const w = 1 / n,
      a = i * w - 0.01,
      t = y + r.in(-0.3, 0.3) * h,
      c = C[i % C.length],
      e = w * 1.12;
    B.box(a, t, e, 1 - t, c);
    B.box(a + e * 0.66, t, e * 0.34, 1 - t, tone(c, -0.22));
    if (r() < 0.6)
      B.poly(
        [
          [a - 0.008, t],
          [a + e / 2, t - h * 0.42],
          [a + e + 0.008, t],
        ],
        tone(C[(i + 3) % C.length], -0.18),
      );
    else B.box(a - 0.006, t - h * 0.09, e + 0.012, h * 0.1, '#fff1d6');
    for (let k = 0; k < 3; k++)
      for (let q = 0; q < 2; q++)
        B.box(a + e * (0.14 + q * 0.4), t + h * (0.24 + k * 0.62), e * 0.2, h * 0.34, r() < 0.3 ? '#ffd56b' : win);
  }
};
const board =
  (t, back, ink, edge, o = {}) =>
  (B) => {
    B.all(back);
    if (edge) {
      const p = 0.07 * B.H,
        x = B.x;
      x.strokeStyle = edge;
      x.lineWidth = p;
      x.strokeRect(p, p, B.W - 2 * p, B.H - 2 * p);
    }
    if (o.under) B.text(t, 0.5 + 0.012 * (B.H / B.W), 0.57, o.px || 0.66, o.under, { fit: o.fit || 0.86 });
    B.text(t, 0.5, 0.53, o.px || 0.66, ink, { fit: o.fit || 0.86 });
  };
const CREAM_ = '#fff1d6';
export const ART = {
  /** the cat who owns the square, and the ball it is not giving back */
  mural(B) {
    const { x, W, H } = B,
      o1 = '#ff7a3c',
      o2 = '#d63a4c',
      cream = '#fff1d6',
      ink = '#2a1f4a';
    B.all('#1c7f8c');
    // sky in three flat bands, a big low sun, slabs of cloud
    B.poly(
      [
        [0, 0],
        [1, 0],
        [1, 0.2],
        [0.6, 0.26],
        [0, 0.17],
      ],
      '#23548c',
    );
    B.poly(
      [
        [0, 0.55],
        [0.5, 0.5],
        [1, 0.42],
        [1, 1],
        [0, 1],
      ],
      '#35a99c',
    );
    B.oval(0.85, 0.275, 0.158, null, '#ffc24a');
    B.oval(0.85, 0.275, 0.122, null, '#ffdf8c');
    for (const [a, b, s] of [
      [0.66, 0.13, 1],
      [0.985, 0.47, 1.1],
      [0.045, 0.36, 0.9],
    ])
      B.blob(
        [
          [a - 0.1 * s, b + 0.02],
          [a - 0.05 * s, b - 0.04 * s],
          [a + 0.02 * s, b - 0.05 * s],
          [a + 0.09 * s, b - 0.01],
          [a + 0.11 * s, b + 0.026],
          [a, b + 0.03],
        ],
        '#f7d9e0',
      );
    // the hill of houses behind the shoulder
    houses(B, 0.745, 0.13, 5, ['#e8447a', '#ffc24a', '#3f4bd1', '#f2552c', '#8fe3cf', '#b9a5e8'], 11);
    // body
    const body = [
      [0.075, 1.04],
      [0.085, 0.82],
      [0.15, 0.66],
      [0.25, 0.6],
      [0.38, 0.6],
      [0.5, 0.66],
      [0.6, 0.8],
      [0.64, 1.04],
    ];
    B.blob([...body, [0.4, 1.2], [0.1, 1.2]], o1);
    B.clip(
      (q) => {
        q.moveTo(0.37 * W, 0.6 * H);
        q.lineTo(0.75 * W, 0.55 * H);
        q.lineTo(0.75 * W, H);
        q.lineTo(0.43 * W, H);
      },
      () => B.blob([...body, [0.4, 1.2], [0.1, 1.2]], o2),
    );
    B.blob(
      [
        [0.2, 1.05],
        [0.21, 0.78],
        [0.29, 0.68],
        [0.38, 0.7],
        [0.43, 0.8],
        [0.44, 1.05],
        [0.3, 1.15],
      ],
      cream,
    );
    B.blob(
      [
        [0.36, 1.05],
        [0.37, 0.76],
        [0.42, 0.78],
        [0.45, 0.86],
        [0.445, 1.06],
      ],
      '#e9b9c2',
    );
    for (const [a, b, w, s] of [
      [0.1, 0.8, 0.075, 1],
      [0.09, 0.9, 0.08, 1],
      [0.57, 0.8, 0.09, -1],
      [0.6, 0.905, 0.1, -1],
    ])
      B.poly(
        [
          [a, b],
          [a + w * s, b + 0.012],
          [a + w * s * 0.96, b + 0.03],
          [a - 0.004 * s, b + 0.04],
        ],
        s > 0 ? o2 : ink,
      );
    // the arm that keeps the ball up on one finger
    B.blob(
      [
        [0.5, 0.86],
        [0.52, 0.74],
        [0.66, 0.66],
        [0.76, 0.56],
        [0.79, 0.42],
        [0.855, 0.4],
        [0.9, 0.44],
        [0.89, 0.56],
        [0.83, 0.7],
        [0.7, 0.86],
        [0.58, 0.95],
      ],
      o1,
    );
    B.blob(
      [
        [0.6, 0.93],
        [0.7, 0.8],
        [0.8, 0.68],
        [0.85, 0.54],
        [0.9, 0.46],
        [0.9, 0.56],
        [0.84, 0.72],
        [0.72, 0.87],
      ],
      o2,
    );
    for (const [a, b] of [
      [0.7, 0.745],
      [0.765, 0.655],
    ])
      B.poly(
        [
          [a - 0.03, b - 0.055],
          [a - 0.012, b - 0.066],
          [a + 0.052, b + 0.02],
          [a + 0.034, b + 0.045],
        ],
        ink,
      );
    B.blob(
      [
        [0.785, 0.46],
        [0.795, 0.39],
        [0.84, 0.365],
        [0.895, 0.385],
        [0.915, 0.45],
        [0.88, 0.5],
        [0.81, 0.5],
      ],
      cream,
    );
    B.poly(
      [
        [0.838, 0.41],
        [0.843, 0.35],
        [0.862, 0.35],
        [0.868, 0.41],
      ],
      cream,
    );
    // the ball: stripes that turn
    const [bx, by, br] = CAT.ball;
    B.oval(bx, by, br, null, '#e8447a');
    B.clip(
      (q) => q.arc(bx * W, by * H, br * W, 0, TAU),
      () => {
        B.poly(
          [
            [bx - 0.03, by - 0.12],
            [bx + 0.012, by - 0.12],
            [bx + 0.036, by + 0.12],
            [bx - 0.016, by + 0.12],
          ],
          cream,
        );
        B.poly(
          [
            [bx + 0.034, by - 0.12],
            [bx + 0.09, by - 0.12],
            [bx + 0.09, by + 0.12],
            [bx + 0.058, by + 0.12],
          ],
          '#3f4bd1',
        );
        B.oval(bx - 0.034, by - 0.042, 0.017, 0.012, '#ffffff', -0.6);
      },
    );
    // head
    const ear = (s) => {
      const q = (a, b) => [0.31 + (a - 0.31) * s, b];
      B.poly([q(0.13, 0.13), q(0.235, 0.29), q(0.112, 0.36)], s > 0 ? o1 : o2);
      B.poly([q(0.143, 0.185), q(0.2, 0.285), q(0.133, 0.315)], s > 0 ? '#ffb3a8' : '#8f2a55');
    };
    ear(1), ear(-1);
    const head = [
      [0.1, 0.44],
      [0.11, 0.33],
      [0.19, 0.265],
      [0.31, 0.25],
      [0.43, 0.265],
      [0.51, 0.33],
      [0.52, 0.44],
      [0.48, 0.58],
      [0.38, 0.655],
      [0.24, 0.655],
      [0.14, 0.58],
    ];
    B.blob(head, o1);
    B.clip(
      (q) => {
        q.moveTo(0.4 * W, 0.2 * H);
        q.lineTo(0.44 * W, 0.36 * H);
        q.lineTo(0.415 * W, 0.52 * H);
        q.lineTo(0.35 * W, 0.7 * H);
        q.lineTo(0.7 * W, 0.7 * H);
        q.lineTo(0.7 * W, 0.2 * H);
      },
      () => B.blob(head, o2),
    );
    for (const [a, w] of [
      [0.31, 0.017],
      [0.262, 0.013],
      [0.358, 0.013],
    ])
      B.poly(
        [
          [a - w, 0.262],
          [a + w, 0.262],
          [a + w * 0.25, a === 0.31 ? 0.375 : 0.345],
          [a - w * 0.25, a === 0.31 ? 0.375 : 0.345],
        ],
        ink,
      );
    for (const s of [-1, 1])
      for (const b of [0.485, 0.54])
        B.poly(
          [
            [0.31 + s * 0.2, b - 0.013],
            [0.31 + s * 0.146, b + 0.004],
            [0.31 + s * 0.194, b + 0.02],
          ],
          s < 0 ? o2 : ink,
        );
    B.blob(
      [
        [0.21, 0.55],
        [0.25, 0.51],
        [0.31, 0.52],
        [0.37, 0.51],
        [0.41, 0.55],
        [0.385, 0.615],
        [0.31, 0.64],
        [0.235, 0.615],
      ],
      cream,
    );
    // eyes: half shut, because it has already won
    CAT.eyes.forEach(([a, b, rx, ry], i) => {
      B.oval(a, b, rx + 0.009, ry + 0.009, ink);
      B.oval(a, b, rx, ry, '#ffe98a');
      const [p, q, r] = CAT.pupils[i];
      B.oval(p, q, r * 0.86, r, ink);
      B.oval(p - 0.009, q - 0.013, r * 0.3, r * 0.3, '#ffffff');
      B.clip(
        (g) => g.ellipse(a * W, b * H, (rx + 0.01) * W, (ry + 0.01) * W, 0, 0, TAU),
        () => {
          B.poly(
            [
              [a - 0.08, b - 0.09],
              [a + 0.08, b - 0.09],
              [a + 0.08, b - (i ? 0.046 : 0.03)],
              [a - 0.08, b - (i ? 0.03 : 0.046)],
            ],
            i ? o2 : o1,
          );
          B.line(
            [
              [a - 0.07, b - (i ? 0.03 : 0.046)],
              [a + 0.07, b - (i ? 0.046 : 0.03)],
            ],
            0.011,
            ink,
          );
        },
      );
    });
    B.blob(
      [...CAT.nose.map(([a, b]) => [a, b]), ...[]].flatMap(([a, b]) => [
        [a, b],
        [a, b],
      ]),
      '#e8447a',
    );
    B.line(
      [
        [0.31, 0.566],
        [0.31, 0.585],
        [0.285, 0.602],
        [0.262, 0.594],
      ],
      0.007,
      ink,
    );
    B.line(
      [
        [0.31, 0.585],
        [0.338, 0.604],
        [0.372, 0.588],
      ],
      0.007,
      ink,
    );
    for (const s of [-1, 1])
      for (const [a, b] of [
        [0.53, -0.012],
        [0.563, 0.012],
      ])
        B.line(
          [
            [0.31 + s * 0.1, a],
            [0.31 + s * 0.25, a + b],
          ],
          0.0045,
          cream,
        );
    // collar with a bell the shape of a ball machine coin
    B.blob(
      [
        [0.17, 0.645],
        [0.24, 0.672],
        [0.31, 0.68],
        [0.38, 0.672],
        [0.45, 0.645],
        [0.45, 0.68],
        [0.31, 0.716],
        [0.17, 0.68],
      ],
      '#3f4bd1',
    );
    B.oval(0.31, 0.72, 0.028, null, '#ffd56b');
    B.oval(0.303, 0.714, 0.009, null, '#ffffff');
    B.text('25¢', 0.31, 0.722, 0.022, '#a8432f');
    B.text('QUILTRO', 0.935, 0.955, 0.034, cream, { align: 'right', rot: 0 });
  },
  /** the wall up the painted stairs: the cat of the square goes on round the corner, and this is its tail */
  v_cola(B) {
    // the middle of the tail, in metres on a wall of 6.4 by 6.6: up beside the steps, then over in a curl
    const P = [
        [-0.8, 1.7],
        [0.6, 2.1],
        [1.7, 3.5],
        [2.9, 4.75],
        [4.15, 5.45],
        [5.3, 5.1],
        [5.62, 4.05],
        [4.95, 3.15],
        [3.95, 3.1],
      ],
      S = [];
    for (let i = 0; i < P.length - 1; i++)
      for (let k = 0; k < 14; k++) {
        const t = k / 14,
          [a, b, c, d] = [P[max(0, i - 1)], P[i], P[i + 1], P[min(P.length - 1, i + 2)]];
        S.push(
          [0, 1].map(
            (j) =>
              0.5 *
              (2 * b[j] +
                (c[j] - a[j]) * t +
                (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
                (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t),
          ),
        );
      }
    S.push(P.at(-1));
    const n = S.length,
      fat = (i) => 0.6 - 0.12 * (i / n),
      side = (i, q) => {
        const a = S[max(0, i - 1)],
          b = S[min(n - 1, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [(S[i][0] - ((b[1] - a[1]) / l) * q) / 6.4, 1 - (S[i][1] + ((b[0] - a[0]) / l) * q) / 6.6];
      },
      /** a band along the tail from one edge to the other: -1 is its lower edge, 1 its upper one */
      band = (i0, i1, q0, q1, c, q2 = q1) => {
        const L = [],
          R = [];
        for (let i = i0; i <= i1; i++)
          L.push(side(i, fat(i) * q0)), R.unshift(side(i, fat(i) * (q1 + (q2 - q1) * ((i - i0) / (i1 - i0)))));
        B.poly([...L, ...R], c);
      },
      tip = n - 27,
      end = S.at(-1);
    B.all('#1c7f8c');
    B.poly(
      [
        [0, 0],
        [1, 0],
        [1, 0.1],
        [0.55, 0.2],
        [0, 0.2],
      ],
      '#23548c',
    );
    B.poly(
      [
        [0, 0.6],
        [0.4, 0.5],
        [1, 0.22],
        [1, 1],
        [0, 1],
      ],
      '#35a99c',
    );
    const round = (r, c) => B.oval(end[0] / 6.4, 1 - end[1] / 6.6, r / 6.4, null, c);
    round(fat(n - 1), '#fff1d6');
    band(0, tip, -1, 1, '#ff7a3c');
    band(0, tip, -1, -0.3, '#d63a4c');
    band(tip, n - 1, -1, 1, '#fff1d6');
    band(tip, n - 1, -1, -0.3, '#e9b9c2', -1); // the shade runs out towards the tip
    // six broad stripes, as on its back
    for (let k = 0; k < 6; k++) {
      const i = 13 + k * 11;
      const c = side(i, fat(i) * 0.1);
      B.poly([side(i, fat(i)), side(i + 5, fat(i + 5)), c], '#2a1f4a');
    }
  },
  /** the wall across from it: one very big ball on its way down to the square */
  v_bote(B) {
    const at = (a, b) => [a / 6.4, 1 - b / 6.3],
      R = 1.42,
      M = [3.35, 4.1],
      hop = (a, b, y0, y1, h, w, c) => {
        const L = [],
          Q = [];
        for (let k = 0; k <= 24; k++) {
          const t = k / 24,
            y = y0 + (y1 - y0) * t + h * 4 * t * (1 - t);
          L.push(at(a + (b - a) * t, y + w * (0.35 + 0.65 * t)));
          Q.unshift(at(a + (b - a) * t, y - w * (0.35 + 0.65 * t)));
        }
        B.poly([...L, ...Q], c);
      };
    B.all('#2f6fc9');
    B.poly([at(0, 3.4), at(0, 4.5), at(6.4, 1.3), at(6.4, 0), at(0, 0)], '#e8447a');
    // where it has been
    hop(-0.6, 1.5, 4.3, 3.55, 1.5, 0.2, '#ffc24a');
    hop(1.5, 3.35, 3.55, 4.1, 0.75, 0.42, '#ffc24a');
    // the ball: four stripes that lean the way it turns
    const turn = 0.5;
    for (const [a, b, c] of [
      [-1, -0.42, '#e2402f'],
      [-0.42, 0.22, '#fff1d6'],
      [0.22, 0.62, '#ffc24a'],
      [0.62, 1, '#35b0a2'],
    ]) {
      const L = [],
        u = Math.acos(a),
        v = Math.acos(b);
      for (let k = 0; k <= 16; k++) L.push(u + ((v - u) * k) / 16);
      B.poly(
        [...L, ...L.map((t) => -t).reverse()].map((t) =>
          at(M[0] + Math.cos(t + turn) * R, M[1] + Math.sin(t + turn) * R),
        ),
        c,
      );
    }
    B.oval(...at(M[0] - 0.6, M[1] + 0.72), 0.052, 0.03, '#ffffff', -0.6);
  },
  v_pez(B) {
    B.all('#186a86');
    for (let i = 0; i < 9; i++)
      B.blob(
        [
          [-0.1, 0.07 + i * 0.12],
          [0.2, 0.04 + i * 0.12],
          [0.45, 0.09 + i * 0.12],
          [0.75, 0.05 + i * 0.12],
          [1.1, 0.08 + i * 0.12],
          [1.1, 0.095 + i * 0.12],
          [0.5, 0.115 + i * 0.12],
          [-0.1, 0.095 + i * 0.12],
        ],
        i % 2 ? '#2b8c9c' : '#1f7a92',
      );
    const b = [
      [0.02, 0.47],
      [0.13, 0.33],
      [0.34, 0.27],
      [0.58, 0.31],
      [0.78, 0.44],
      [0.8, 0.5],
      [0.6, 0.63],
      [0.36, 0.66],
      [0.14, 0.6],
    ];
    B.poly(
      [
        [0.72, 0.47],
        [0.99, 0.27],
        [0.93, 0.47],
        [0.985, 0.68],
      ],
      '#e8447a',
    );
    B.poly(
      [
        [0.72, 0.47],
        [0.93, 0.47],
        [0.985, 0.68],
      ],
      '#a82a6c',
    );
    B.poly(
      [
        [0.33, 0.31],
        [0.55, 0.16],
        [0.66, 0.36],
      ],
      '#e8447a',
    );
    B.poly(
      [
        [0.38, 0.62],
        [0.52, 0.77],
        [0.6, 0.6],
      ],
      '#a82a6c',
    );
    B.blob(b, '#ffc24a');
    B.clip(
      (q) => {
        q.moveTo(0, 0.52 * B.H);
        q.quadraticCurveTo(0.4 * B.W, 0.62 * B.H, 0.9 * B.W, 0.48 * B.H);
        q.lineTo(B.W, B.H);
        q.lineTo(0, B.H);
      },
      () => B.blob(b, '#f2752c'),
    );
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 4 - (r % 2); i++)
        B.oval(0.5 + r * 0.07, 0.385 + i * 0.05 + (r % 2) * 0.025, 0.026, null, r % 2 ? '#f2552c' : '#ffe08a');
    B.poly(
      [
        [0.41, 0.42],
        [0.55, 0.47],
        [0.41, 0.54],
      ],
      '#e8447a',
    );
    const [x, y, r] = PEZ;
    B.oval(x, y, r + 0.02, null, '#1e1b45');
    B.oval(x, y, r, null, '#fff1d6');
    B.oval(x + 0.012, y + 0.004, r * 0.55, null, '#1e1b45');
    B.oval(x - 0.012, y - 0.014, r * 0.2, null, '#ffffff');
    B.line(
      [
        [0.035, 0.52],
        [0.1, 0.535],
        [0.15, 0.51],
      ],
      0.02,
      '#1e1b45',
    );
    for (const [a, c, q] of [
      [0.09, 0.2, 0.035],
      [0.17, 0.13, 0.024],
      [0.07, 0.09, 0.018],
    ])
      B.line(
        Array.from({ length: 13 }, (_, i) => [a + cos((i / 12) * TAU) * q, c + (sin((i / 12) * TAU) * q * B.W) / B.H]),
        0.012,
        '#bfeee8',
      );
    B.text('60 GRADAS', 0.5, 0.845, 0.075, '#fff1d6', { fit: 0.84 });
    B.text('NO MIRES ABAJO', 0.5, 0.915, 0.045, '#8fe3cf', { fit: 0.84 });
    B.dry(9, '#cdb79c', 22);
  },
  /** the octopus who has eight balls and will not share */
  v_pulpo(B) {
    B.all('#ffc24a');
    B.poly(
      [
        [0, 0.62],
        [0.35, 0.56],
        [0.7, 0.62],
        [1, 0.55],
        [1, 1],
        [0, 1],
      ],
      '#f2752c',
    );
    B.oval(0.5, 0.42, 0.3, null, '#ffe08a');
    const C = '#7a3fa8',
      D = '#4d2a86',
      L = [
        [0.13, 0.36, 0],
        [0.24, 0.17, 1],
        [0.76, 0.17, 2],
        [0.88, 0.36, 3],
        [0.09, 0.74, 4],
        [0.29, 0.86, 5],
        [0.71, 0.86, 6],
        [0.92, 0.74, 7],
      ],
      K = ['#e8447a', '#35b0a2', '#f2552c', '#3f4bd1', '#fff1d6', '#e8447a', '#8fe3cf', '#f2552c'];
    for (const [a, b, i] of L) {
      const s = a < 0.5 ? -1 : 1,
        P = [],
        y0 = 0.56 + (i % 4 > 1 ? 0.02 : 0.05);
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        P.push([
          0.5 + s * 0.08 + (a - 0.5 - s * 0.08) * t ** 0.9,
          y0 + (b + 0.06 - y0) * t ** (b < 0.5 ? 2 : 1.1) + sin(t * 3.4) * (b < 0.5 ? 0.2 : 0.06),
        ]);
      }
      for (let k = 0; k < 16; k++) B.line([P[k], P[k + 1]], 0.062 * (1 - k / 22), i % 2 ? D : C);
      for (let k = 2; k < 15; k += 2) B.oval(P[k][0], P[k][1] + 0.012, 0.011 * (1 - k / 26), null, '#e9a5d0');
      B.oval(a, b, 0.047, null, K[i]);
      B.clip(
        (q) => q.arc(a * B.W, b * B.H, 0.047 * B.W, 0, TAU),
        () =>
          B.poly(
            [
              [a - 0.012, b - 0.1],
              [a + 0.016, b - 0.1],
              [a + 0.028, b + 0.1],
              [a - 0.002, b + 0.1],
            ],
            i === 4 ? '#f2552c' : '#fff1d6',
          ),
      );
      B.oval(a - 0.017, b - 0.026, 0.009, null, '#ffffff');
    }
    B.blob(
      [
        [0.38, 0.62],
        [0.34, 0.4],
        [0.38, 0.2],
        [0.5, 0.13],
        [0.62, 0.2],
        [0.66, 0.4],
        [0.62, 0.62],
        [0.5, 0.68],
      ],
      C,
    );
    B.blob(
      [
        [0.53, 0.66],
        [0.6, 0.46],
        [0.57, 0.25],
        [0.55, 0.16],
        [0.63, 0.22],
        [0.665, 0.42],
        [0.62, 0.62],
      ],
      D,
    );
    for (const s of [-1, 1]) {
      B.oval(0.5 + s * 0.062, 0.45, 0.043, 0.047, '#1e1b45');
      B.oval(0.5 + s * 0.062, 0.45, 0.036, 0.04, '#fff1d6');
      B.oval(0.5 + s * 0.052, 0.46, 0.02, 0.016, '#1e1b45');
    }
    B.poly(
      [
        [0.385, 0.35],
        [0.48, 0.41],
        [0.478, 0.375],
        [0.39, 0.32],
      ],
      '#1e1b45',
    );
    B.poly(
      [
        [0.615, 0.35],
        [0.52, 0.41],
        [0.522, 0.375],
        [0.61, 0.32],
      ],
      '#1e1b45',
    );
    B.line(
      [
        [0.465, 0.585],
        [0.5, 0.57],
        [0.535, 0.585],
      ],
      0.009,
      '#1e1b45',
    );
    B.oval(0.415, 0.24, 0.016, 0.026, '#c08be0', 0.5);
    B.text('SON MÍAS', 0.5, 0.925, 0.1, '#fff1d6', { edge: '#4a2747', fat: 0.22 });
    B.dry(11, '#d9c3a2', 30);
  },
  throwup(B) {
    const { x, W, H } = B,
      F = (px) => `${px}px "Dela Gothic One", sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    // measure, so that all six letters fit whatever font turned up
    x.font = F(100);
    const word = [...'REBOTE'],
      adv = word.map((c) => (c === 'O' ? 92 : x.measureText(c).width) * 0.98),
      sum = adv.reduce((a, b) => a + b, 0),
      px = min((W * 0.88 * 100) / sum, H * 0.5),
      R = px * 0.5;
    let u = W / 2 - (sum * px) / 200;
    const at = adv.map((a) => ((u += (a * px) / 100), u - (a * px) / 200)),
      up = (i) => (0.52 + sin(i * 2.1) * 0.035) * H,
      each = (f) =>
        word.forEach((c, i) => {
          if (c === 'O') return;
          x.save();
          x.translate(at[i], up(i));
          x.rotate(sin(i * 1.7) * 0.09);
          x.scale(1, 1.42);
          f(c);
          x.restore();
        }),
      ox = at[3],
      oy = H * 0.52,
      ring = (r, c) => {
        x.beginPath();
        x.arc(ox, oy, r, 0, TAU);
        x.fillStyle = c;
        x.fill();
      };
    x.font = F(px);
    each((c) => ((x.strokeStyle = '#8fe3cf'), (x.lineWidth = px * 0.36), x.strokeText(c, 0, 0)));
    ring(R * 1.36, '#8fe3cf');
    each((c) => ((x.strokeStyle = '#1e1b45'), (x.lineWidth = px * 0.2), x.strokeText(c, px * 0.02, px * 0.03)));
    ring(R * 1.2, '#1e1b45');
    each((c) => ((x.fillStyle = '#e8447a'), x.fillText(c, 0, 0)));
    each((c) => {
      x.save();
      x.beginPath();
      x.rect(-px, -px, px * 2, px * 1.02);
      x.clip();
      x.fillStyle = '#ffc24a';
      x.fillText(c, 0, 0);
      x.restore();
    });
    // the O is a ball
    ring(R, '#f2552c');
    x.save();
    x.beginPath();
    x.arc(ox, oy, R, 0, TAU);
    x.clip();
    x.fillStyle = '#fff1d6';
    x.fillRect(ox - R * 0.45, oy - R, R * 0.55, R * 2);
    x.fillStyle = '#3f4bd1';
    x.fillRect(ox + R * 0.42, oy - R, R, R * 2);
    x.restore();
    x.fillStyle = '#ffffff';
    x.beginPath();
    x.ellipse(ox - R * 0.5, oy - R * 0.5, R * 0.17, R * 0.1, -0.6, 0, TAU);
    x.fill();
  },
  tagA(B) {
    B.text('ピョン', 0.5, 0.5, 0.62, '#fff1d6', { edge: '#1e1b45', fat: 0.3, rot: -0.07, fit: 0.8 });
    for (let i = 0; i < 3; i++)
      B.line(
        [
          [0.74 + i * 0.07, 0.9],
          [0.77 + i * 0.07, 0.78 - i * 0.03],
          [0.8 + i * 0.07, 0.9],
        ],
        0.018,
        '#ffc24a',
      );
  },
  v_empanadas: board('EMPANADAS ROSA', '#fff1d6', '#e2402f', '#1f8a86'),
  v_caleta: board('CALETA EL REBOTE', '#fff1d6', '#27466b'),
  v_tunel: board('TÚNEL DEL GATO', '#27466b', '#fff1d6', '#ffc24a'),
  v_pan: board('PANADERÍA', '#ffc24a', '#a8322f', null, { under: '#fff1d6' }),
  v_relojes: board('SE ARREGLAN PELOTAS', '#fff1d6', '#27466b', '#e8447a'),
  s_802: (B) => {
    B.all('#1e1b45');
    B.text('802', 0.19, 0.54, 0.78, '#ffc24a', { fit: 0.28 });
    B.text('CERRO REBOTE', 0.67, 0.54, 0.46, '#ffdf9a', { fit: 0.56 });
  },
  s_ascensor: (B) => {
    B.all('#fff1d6');
    B.text('ASCENSOR EL GATO', 0.5, 0.54, 0.5, '#e2402f', { fit: 0.9 });
  },
  s_helice: (B) => {
    B.all('#27466b');
    B.text('B/T', 0.5, 0.22, 0.2, '#ffc24a');
    B.text('LA PORFIADA', 0.5, 0.5, 0.24, '#fff1d6', { fit: 0.86 });
    B.text('1931 — 1974', 0.5, 0.8, 0.15, '#8fe3cf', { fit: 0.8 });
  },
  s_bolas: board('BOLAS 25¢', '#e8447a', '#fff1d6', '#ffc24a'),
  s_mercado: board('ALMACÉN DOÑA INÉS', '#35b0a2', '#fff1d6', null, { under: '#1f5f6a' }),
  s_bar: (B) => {
    B.all('#1e1b45');
    B.text('BAR', 0.5, 0.36, 0.42, '#ffc24a');
    B.text('LA RESACA', 0.5, 0.74, 0.26, '#ff7a59', { fit: 0.86 });
  },
  s_hostal: (B) => {
    B.all('#3f6fc4');
    B.text('HOSTAL', 0.5, 0.33, 0.34, '#fff1d6', { fit: 0.86 });
    B.text('vista al mar', 0.5, 0.72, 0.24, '#ffd56b', { fit: 0.8 });
  },
  v_solobus: board('SOLO BUS 802', '#27466b', '#fff1d6'),
  /** the side of the fruit lorry: one slice of melon as long as the lorry, three lemons */
  v_frutas(B) {
    const k = B.W / B.H,
      half = (r, c) => {
        const P = [];
        for (let i = 0; i <= 28; i++) {
          const a = -0.16 + (i / 28) * Math.PI;
          P.push([0.3 + cos(a) * r, 0.27 + sin(a) * r * k]);
        }
        B.poly(P, c);
      };
    B.all('#fff1d6');
    B.poly(
      [
        [0, 0.72],
        [1, 0.4],
        [1, 1],
        [0, 1],
      ],
      '#ffc24a',
    );
    half(0.285, '#1f6f4a');
    half(0.255, '#bfe8a0');
    half(0.235, '#e8344e');
    for (const [a, r] of [
      [0.35, 0.165],
      [0.95, 0.175],
      [1.55, 0.165],
      [2.15, 0.175],
      [0.75, 0.09],
      [1.75, 0.09],
    ])
      B.oval(0.3 + cos(a) * r, 0.27 + sin(a) * r * k, 0.011, 0.02, '#2a1f4a', a + 1.57);
    B.text('FRUTAS', 0.785, 0.3, 0.5, '#e8344e', { fit: 0.38 });
    for (const [a, b, t] of [
      [0.8, 0.72, -0.3],
      [0.92, 0.82, 0.5],
    ]) {
      B.oval(a, b, 0.075, 0.055, '#ffe14a', t);
      B.oval(a - 0.02, b - 0.03, 0.03, 0.014, '#fff6b8', t);
    }
  },
  /** a cat digs. The sign is a square on its corner; outside of it nothing is painted */
  v_obras(B) {
    const D = (r, c) =>
      B.poly(
        [
          [0.5, 0.5 - r],
          [0.5 + r, 0.5],
          [0.5, 0.5 + r],
          [0.5 - r, 0.5],
        ],
        c,
      );
    D(0.49, '#2a1f4a');
    D(0.45, '#ffc24a');
    const k = '#2a1f4a';
    // the heap, the spade, the cat
    B.blob(
      [
        [0.5, 0.72],
        [0.57, 0.6],
        [0.66, 0.57],
        [0.72, 0.64],
        [0.74, 0.72],
        [0.62, 0.74],
      ],
      k,
    );
    B.line(
      [
        [0.35, 0.4],
        [0.58, 0.63],
      ],
      0.028,
      k,
    );
    B.line(
      [
        [0.35, 0.72],
        [0.37, 0.58],
        [0.42, 0.45],
      ],
      0.085,
      k,
    );
    B.line(
      [
        [0.35, 0.58],
        [0.46, 0.63],
        [0.45, 0.72],
      ],
      0.05,
      k,
    );
    B.line(
      [
        [0.34, 0.6],
        [0.24, 0.6],
        [0.21, 0.5],
      ],
      0.03,
      k,
    );
    B.oval(0.47, 0.34, 0.075, null, k);
    for (const e of [-1, 1])
      B.poly(
        [
          [0.47 + e * 0.075, 0.33],
          [0.47 + e * 0.062, 0.215],
          [0.47 + e * 0.012, 0.28],
        ],
        k,
      );
  },
  s_naviera: (B) => {
    B.text('REBOTE', 0.5, 0.5, 0.72, '#fff1d6', { fit: 0.94 });
  },
  s_pelu: board('PELUQUERÍA', '#fff1d6', '#e8447a', '#3f6fc4'),
  s_correa: (B) => {
    B.oval(0.5, 0.5, 0.46, null, '#fff1d6');
    B.oval(0.5, 0.5, 0.4, null, '#e2402f');
    B.text('NO', 0.5, 0.36, 0.26, '#fff1d6');
    B.text('REBOTAR', 0.5, 0.63, 0.17, '#fff1d6', { fit: 0.72 });
  },
  /** two whales pass, on the wall by the west steps */
  s_ballenas(B) {
    B.all('#2c4f9e');
    B.poly(
      [
        [0, 0],
        [1, 0],
        [1, 0.3],
        [0.5, 0.22],
        [0, 0.34],
      ],
      '#3f77b4',
    );
    B.oval(0.83, 0.2, 0.07, null, '#ffd56b');
    const w = (a, b, s, c, d) => {
      const q = (u, v) => [a + u * s, b + v * Math.abs(s)];
      B.blob(
        [
          q(-0.5, 0.05),
          q(-0.35, -0.22),
          q(0, -0.3),
          q(0.3, -0.18),
          q(0.52, 0.02),
          q(0.62, -0.16),
          q(0.5, 0.16),
          q(0.2, 0.26),
          q(-0.2, 0.3),
          q(-0.46, 0.22),
        ],
        c,
      );
      B.blob(
        [q(-0.48, 0.12), q(-0.2, 0.12), q(0.1, 0.14), q(0.3, 0.12), q(0.1, 0.26), q(-0.2, 0.3), q(-0.44, 0.22)],
        d,
      );
      B.poly([q(0.5, 0.0), q(0.6, -0.34), q(0.66, -0.12), q(0.84, -0.22), q(0.6, 0.08)], c);
      B.oval(...q(-0.34, 0.02), 0.012, null, '#1e1b45');
      B.poly([q(-0.08, 0.16), q(0.1, 0.46), q(0.12, 0.18)], c);
    };
    w(0.36, 0.62, 0.36, '#1e1b45', '#8fd0ee');
    w(0.72, 0.8, 0.2, '#e8447a', '#ffd0dc');
    B.dry(21, '#cdb79c', 24);
  },
  /** hills and wires, on the wall of the landing */
  s_cerros(B) {
    B.all('#ff9a62');
    B.oval(0.7, 0.36, 0.13, null, '#ffe08a');
    B.poly(
      [
        [0, 0.5],
        [0.25, 0.32],
        [0.55, 0.55],
        [0.8, 0.4],
        [1, 0.52],
        [1, 1],
        [0, 1],
      ],
      '#c93f6a',
    );
    houses(B, 0.68, 0.16, 8, ['#35b0a2', '#ffc24a', '#3f4bd1', '#fff1d6', '#e8447a'], 12);
    B.text('ACÁ SE SUBE', 0.5, 0.16, 0.16, '#fff1d6', { fit: 0.8, edge: '#4a2747', fat: 0.2 });
    B.dry(14, '#cdb79c', 20);
  },
  v_volantin(B) {
    const q = 0.24,
      T = [0.5, 0.33];
    [
      ['#f2552c', 0, -1, 1, 0],
      ['#fff1d6', 1, 0, 0, 1],
      ['#3f4bd1', 0, 1, -1, 0],
      ['#ffc24a', -1, 0, 0, -1],
    ].forEach(([c, a, b, d, e]) => B.poly([T, [T[0] + a * q, T[1] + b * q], [T[0] + d * q, T[1] + e * q]], c));
    B.line(
      Array.from({ length: 22 }, (_, i) => [0.5 + sin(i * 0.7) * 0.05, 0.57 + i * 0.018]),
      0.014,
      '#fff1d6',
    );
    for (const i of [5, 11, 17])
      B.poly(
        [
          [0.42 + sin(i * 0.7) * 0.05, 0.56 + i * 0.018],
          [0.58 + sin(i * 0.7) * 0.05, 0.59 + i * 0.018],
          [0.42 + sin(i * 0.7) * 0.05, 0.6 + i * 0.018],
          [0.58 + sin(i * 0.7) * 0.05, 0.55 + i * 0.018],
        ],
        '#e8447a',
      );
  },
  v_menu(B) {
    B.all('#27345c');
    B.x.strokeStyle = '#c4703e';
    B.x.lineWidth = B.W * 0.07;
    B.x.strokeRect(0, 0, B.W, B.H);
    B.text('HOY HAY', 0.5, 0.11, 0.085, '#ffc24a', { fit: 0.76 });
    [
      ['pino', '25'],
      ['queso', '25'],
      ['marisco', '50'],
      ['pelota', 'no'],
    ].forEach(([a, b], i) => {
      B.text(a, 0.12, 0.215 + i * 0.075, 0.05, i === 3 ? '#ff8fb0' : '#fff1d6', { align: 'left' });
      B.text(b, 0.88, 0.215 + i * 0.075, 0.05, i === 3 ? '#ff8fb0' : '#fff1d6', { align: 'right' });
    });
    const A = Array.from({ length: 13 }, (_, i) => [
      0.5 + cos(Math.PI + (i / 12) * Math.PI) * 0.34,
      0.86 + (sin(Math.PI + (i / 12) * Math.PI) * 0.4 * B.W) / B.H,
    ]);
    for (const [a, b] of A) B.oval(a, b, 0.052, null, '#d9853c');
    B.poly(A, '#f2b45a');
    B.poly([[0.5, 0.86], [0.84, 0.86], ...A.slice(7, 12).reverse()], '#d9853c');
    for (const s of [-1, 1]) B.oval(0.5 + s * 0.1, 0.77, 0.026, null, '#4a2747');
    B.line(
      [
        [0.43, 0.805],
        [0.5, 0.82],
        [0.57, 0.805],
      ],
      0.018,
      '#4a2747',
    );
  },
  // ---- for the full-size town ----
  /** the octopus again, for a narrow wall: the words stand under it */
  v_pulpo2(B) {
    B.all('#ffc24a');
    B.poly(
      [
        [0, 0.7],
        [0.4, 0.66],
        [0.7, 0.71],
        [1, 0.67],
        [1, 1],
        [0, 1],
      ],
      '#f2752c',
    );
    B.oval(0.5, 0.38, 0.43, null, '#ffe08a');
    const C = '#7a3fa8',
      K = ['#e8447a', '#35b0a2', '#f2552c', '#3f4bd1', '#35b0a2', '#e8447a'];
    [
      [0.13, 0.2],
      [0.87, 0.2],
      [0.1, 0.47],
      [0.9, 0.47],
      [0.25, 0.68],
      [0.75, 0.68],
    ].forEach(([a, b], i) => {
      const s = a < 0.5 ? -1 : 1,
        P = Array.from({ length: 13 }, (_, k) => {
          const t = k / 12;
          return [0.5 + s * 0.1 + (a - 0.5 - s * 0.1) * t ** 0.9, 0.5 + (b - 0.5) * t ** 1.6 + sin(t * 3.14) * 0.07];
        });
      P.slice(1).forEach((q, k) => B.line([P[k], q], 0.1 * (1 - k / 20), i % 2 ? '#5d318f' : C));
      B.oval(a, b, 0.085, null, CREAM_);
      B.oval(a, b, 0.07, null, K[i]);
      B.box(a - 0.016, b - (0.07 * B.W) / B.H, 0.032, (0.14 * B.W) / B.H, CREAM_);
    });
    B.oval(0.5, 0.36, 0.23, 0.27, C);
    B.oval(0.42, 0.24, 0.05, 0.03, '#a46fd0', -0.5);
    for (const s of [-1, 1]) {
      B.oval(0.5 + s * 0.095, 0.4, 0.075, null, CREAM_);
      B.oval(0.5 + s * 0.08, 0.41, 0.036, null, '#1e1b45');
      B.line(
        [
          [0.5 + s * 0.035, 0.375],
          [0.5 + s * 0.18, 0.335],
        ],
        0.032,
        '#3f1f70',
      );
    }
    B.line(
      [
        [0.45, 0.485],
        [0.5, 0.475],
        [0.55, 0.485],
      ],
      0.02,
      '#1e1b45',
    );
    B.text('SON', 0.5, 0.795, 0.12, CREAM_, { edge: '#1e1b45', fat: 0.22, fit: 0.6 });
    B.text('MÍAS', 0.5, 0.91, 0.12, CREAM_, { edge: '#1e1b45', fat: 0.22, fit: 0.8 });
  },
  /** the bus stop */
  v_parada(B) {
    B.all('#2c62b4');
    B.box(0.16, 0.14, 0.68, 0.46, CREAM_);
    B.box(0.23, 0.22, 0.54, 0.19, '#1e1b45');
    B.box(0.485, 0.22, 0.03, 0.19, CREAM_);
    for (const x of [0.3, 0.7]) B.oval(x, 0.6, 0.075, null, '#1e1b45'), B.oval(x, 0.6, 0.03, null, CREAM_);
    B.text('802', 0.5, 0.82, 0.24, '#ffc24a', { fit: 0.7 });
  },
  v_lavanderia: board('LAVANDERÍA', CREAM_, '#1f8a86'),
  v_ascensor: board('ASCENSOR EL GATO', '#27466b', CREAM_, '#ffc24a'),
  /** the poster of the fish shop */
  v_pescado(B) {
    B.all('#27466b');
    B.oval(0.5, 0.45, 0.42, null, '#ffc24a');
    const f = (y, c, d) => {
      B.blob(
        [
          [0.1, y],
          [0.3, y - 0.11],
          [0.62, y - 0.1],
          [0.78, y],
          [0.62, y + 0.1],
          [0.3, y + 0.11],
        ],
        c,
      );
      B.poly(
        [
          [0.68, y],
          [0.94, y - 0.1],
          [0.88, y],
          [0.94, y + 0.1],
        ],
        d,
      );
      B.oval(0.24, y - 0.02, 0.04, null, CREAM_);
      B.oval(0.235, y - 0.02, 0.019, null, '#1e1b45');
    };
    f(0.32, '#e2402f', '#a8322f');
    f(0.57, '#35b0a2', '#1f7f7c');
    B.text('FRESCO', 0.5, 0.11, 0.1, CREAM_, { fit: 0.8 });
    B.text('CASI', 0.5, 0.86, 0.13, '#ff8fb0', { fit: 0.8 });
  },
  /** a crab with a ball it will not hand back, on a container */
  v_cangrejo(B) {
    B.oval(0.5, 0.56, 0.36, 0.2, '#ffc24a');
    const C = '#f2662e',
      D = '#b8322f',
      k = B.W / B.H;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        B.line(
          [
            [0.5 + s * 0.12, 0.62 + i * 0.05],
            [0.5 + s * (0.25 + i * 0.01), 0.55 + i * 0.13],
            [0.5 + s * (0.31 - i * 0.02), 0.72 + i * 0.09],
          ],
          0.022,
          D,
        );
      B.line(
        [
          [0.5 + s * 0.14, 0.55],
          [0.5 + s * 0.29, 0.5],
          [0.5 + s * 0.31, 0.33],
        ],
        0.034,
        C,
      );
      B.oval(0.5 + s * 0.32, 0.25, 0.066, null, C);
      B.poly(
        [
          [0.5 + s * 0.32, 0.27],
          [0.5 + s * 0.29, 0.02],
          [0.5 + s * 0.36, 0.04],
        ],
        s < 0 ? '#ffc24a' : CREAM_,
      );
    }
    B.oval(0.5, 0.6, 0.17, 0.115, C);
    B.oval(0.5, 0.66, 0.12, 0.045, '#ff9a5c');
    for (const s of [-1, 1]) {
      B.line(
        [
          [0.5 + s * 0.05, 0.42],
          [0.5 + s * 0.06, 0.26],
        ],
        0.016,
        C,
      );
      B.oval(0.5 + s * 0.06, 0.24, 0.036, null, CREAM_);
      B.oval(0.5 + s * 0.052, 0.255, 0.017, null, '#1e1b45');
    }
    B.line(
      [
        [0.45, 0.6],
        [0.5, 0.63],
        [0.55, 0.6],
      ],
      0.012,
      '#1e1b45',
    );
    B.oval(0.82, 0.16, 0.05, null, '#35b0a2');
    B.box(0.81, 0.16 - 0.05 * k, 0.02, 0.1 * k, CREAM_);
  },
  /** a paper sun on the landing */
  v_sol(B) {
    B.all('#2c62b4');
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12,
        P = (r, t) => [0.5 + r * cos(t), 0.5 + (r * sin(t) * B.W) / B.H];
      B.poly([P(0.27, a - 0.2), P(0.46, a), P(0.27, a + 0.2)], i % 2 ? '#f2752c' : '#ffc24a');
    }
    B.oval(0.5, 0.5, 0.28, null, '#ffc24a');
    for (const s of [-1, 1]) {
      B.line(
        [
          [0.5 + s * 0.05, 0.46],
          [0.5 + s * 0.1, 0.445],
          [0.5 + s * 0.15, 0.46],
        ],
        0.018,
        '#1e1b45',
      );
      B.oval(0.5 + s * 0.17, 0.55, 0.04, null, '#f2752c');
    }
    B.line(
      [
        [0.42, 0.59],
        [0.5, 0.63],
        [0.58, 0.59],
      ],
      0.02,
      '#1e1b45',
    );
  },
  /** the moon over the houses in the north */
  v_luna(B) {
    B.all('#1e2a5c');
    B.oval(0.74, 0.5, 0.15, null, '#ffe08a');
    B.oval(0.79, 0.44, 0.125, null, '#1e2a5c');
    for (const [a, b, r] of [
      [0.12, 0.3, 0.012],
      [0.3, 0.62, 0.016],
      [0.45, 0.24, 0.01],
      [0.56, 0.7, 0.012],
      [0.93, 0.2, 0.01],
    ])
      B.oval(a, b, r, null, CREAM_);
    B.poly(
      [
        [0, 1],
        [0, 0.8],
        [0.25, 0.7],
        [0.5, 0.82],
        [0.8, 0.74],
        [1, 0.84],
        [1, 1],
      ],
      '#35478c',
    );
  },
  /** the hummingbird over the water, on the sea wall of the headland */
  v_colibri(B) {
    B.all('#f2b45a');
    B.oval(0.62, 0.3, 0.24, null, '#ffd98a');
    B.poly(
      [
        [0, 0.84],
        [0.4, 0.78],
        [0.7, 0.86],
        [1, 0.8],
        [1, 1],
        [0, 1],
      ],
      '#1f8a86',
    );
    // a red flower, and the beak in it
    for (let i = 0; i < 6; i++)
      B.oval(0.16 + 0.09 * cos(i * 1.047), 0.4 + 0.085 * sin(i * 1.047), 0.065, null, i % 2 ? '#e2402f' : '#e8447a');
    B.oval(0.16, 0.4, 0.05, null, '#ffc24a');
    B.line(
      [
        [0.16, 0.76],
        [0.17, 0.62],
        [0.16, 0.5],
      ],
      0.022,
      '#2f7f4f',
    );
    B.poly(
      [
        [0.5, 0.4],
        [0.46, 0.05],
        [0.63, 0.0],
        [0.72, 0.36],
      ],
      '#2c62b4',
    );
    B.poly(
      [
        [0.52, 0.4],
        [0.72, 0.06],
        [0.88, 0.1],
        [0.74, 0.44],
      ],
      '#35b0a2',
    );
    B.blob(
      [
        [0.38, 0.36],
        [0.52, 0.32],
        [0.74, 0.44],
        [0.8, 0.6],
        [0.66, 0.62],
        [0.48, 0.52],
      ],
      '#1f7f7c',
    );
    B.poly(
      [
        [0.7, 0.54],
        [0.98, 0.7],
        [0.88, 0.74],
        [0.94, 0.86],
        [0.8, 0.78],
        [0.78, 0.88],
        [0.64, 0.6],
      ],
      '#7a3fa8',
    );
    B.oval(0.4, 0.4, 0.095, null, '#35b0a2');
    B.poly(
      [
        [0.36, 0.45],
        [0.5, 0.47],
        [0.47, 0.55],
        [0.4, 0.52],
      ],
      '#e8447a',
    );
    B.poly(
      [
        [0.33, 0.38],
        [0.33, 0.42],
        [0.15, 0.405],
      ],
      '#1e1b45',
    );
    B.oval(0.385, 0.385, 0.026, null, CREAM_);
    B.oval(0.38, 0.387, 0.013, null, '#1e1b45');
  },
  /** the whale of the back lane. Its eye comes from parts.js: a player can call it */
  v_ballena(B) {
    B.all('#8fdccf');
    B.oval(0.84, 0.2, 0.09, null, '#fff1d6');
    const wave = (y, c, k, n = 6) => B.blob([[-0.1, 1.2], [-0.1, y], ...Array.from({ length: n * 2 }, (_, i) => [(i + 0.5) / (n * 2), y + (i % 2 ? 0.05 : -0.05) * k]), [1.1, y], [1.1, 1.2]], c); // prettier-ignore
    wave(0.52, '#35b0a2', 1);
    wave(0.7, '#1f8a9c', 0.8, 5);
    // the body, one big shape, and the tail out of the water
    B.blob([[0.08, 0.66], [0.09, 0.42], [0.24, 0.31], [0.46, 0.31], [0.63, 0.45], [0.76, 0.5], [0.82, 0.38], [0.84, 0.26], [0.93, 0.26], [0.93, 0.5], [0.84, 0.72], [0.62, 0.86], [0.3, 0.9], [0.12, 0.84]], '#27466b'); // prettier-ignore
    B.blob([[0.86, 0.34], [0.77, 0.27], [0.7, 0.1], [0.82, 0.14], [0.88, 0.24], [0.94, 0.12], [1.02, 0.12], [0.97, 0.28]], '#27466b'); // prettier-ignore
    B.blob(
      [
        [0.09, 0.66],
        [0.2, 0.71],
        [0.38, 0.67],
        [0.54, 0.74],
        [0.5, 0.86],
        [0.3, 0.92],
        [0.14, 0.85],
      ],
      '#fff1d6',
    );
    for (const [a, b, c] of [[0.17, 0.4, 0.75], [0.17, 0.44, 0.805], [0.2, 0.42, 0.86]]) B.line([[a, c], [(a + b) / 2, c + 0.015], [b, c - 0.005]], 0.008, '#e0b98a'); // prettier-ignore
    B.blob(
      [
        [0.44, 0.66],
        [0.56, 0.66],
        [0.64, 0.86],
        [0.56, 0.92],
        [0.46, 0.8],
      ],
      '#1e2f55',
    );
    B.oval(0.3, 0.63, 0.034, 0.02, '#e8447a');
    // a spout, and a ball dancing on it
    B.line(
      [
        [0.33, 0.33],
        [0.33, 0.2],
      ],
      0.026,
      '#fff1d6',
    );
    B.line(
      [
        [0.33, 0.2],
        [0.29, 0.17],
        [0.265, 0.21],
      ],
      0.02,
      '#fff1d6',
    );
    B.line(
      [
        [0.33, 0.2],
        [0.37, 0.17],
        [0.395, 0.21],
      ],
      0.02,
      '#fff1d6',
    );
    B.oval(0.33, 0.105, 0.05, null, '#e2402f');
    B.clip((x) => x.ellipse(0.33 * B.W, 0.105 * B.H, 0.05 * B.W, 0.05 * B.W, 0, 0, TAU), () => B.box(0.315, 0, 0.03, 0.3, '#fff1d6')); // prettier-ignore
    const [a, b, r] = WHALE;
    B.oval(a, b, r, null, '#fff8e6');
    B.oval(a - 0.005, b, r * 0.6, null, '#1e1b45');
    B.oval(a - 0.014, b - 0.02, r * 0.2, null, '#ffffff');
    wave(0.93, '#186a86', 0.6, 5);
  },
  /** three cats on a wall at night, from behind: tails, and one that looks round */
  v_gatos(B) {
    B.all('#e8447a');
    B.oval(0.74, 0.36, 0.2, null, '#ffc24a');
    B.box(0, 0.8, 1, 0.2, '#fff1d6');
    B.box(0, 0.8, 1, 0.045, '#1f8a86');
    for (const [x, c, k, look] of [
      [0.2, '#27466b', 1, 0],
      [0.47, '#f07a2c', 1.12, 1],
      [0.76, '#27466b', 0.92, 0],
    ]) {
      const P = (l) => l.map(([a, b]) => [x + a * k, 0.81 + b * k]);
      B.blob(P([[-0.1, 0.01], [-0.095, -0.2], [-0.045, -0.36], [0.045, -0.36], [0.095, -0.2], [0.1, 0.01]]), c); // prettier-ignore
      B.oval(x, 0.81 - 0.42 * k, 0.062 * k, 0.055 * k, c);
      for (const s of [-1, 1])
        B.poly(
          P([
            [s * 0.06, -0.42],
            [s * 0.052, -0.6],
            [s * 0.012, -0.5],
          ]),
          c,
        );
      B.line(
        P([
          [0.06, -0.02],
          [0.13, 0.03],
          [0.12, 0.13],
          [0.07, 0.14],
        ]),
        0.026 * k,
        c,
      );
      if (look) {
        for (const s of [-1, 1]) B.oval(x + s * 0.026 * k, 0.81 - 0.43 * k, 0.013, 0.016, '#fff1d6'), B.oval(x + s * 0.026 * k, 0.81 - 0.43 * k, 0.006, 0.011, '#1e1b45'); // prettier-ignore
        B.poly(
          P([
            [-0.012, -0.385],
            [0.012, -0.385],
            [0, -0.365],
          ]),
          '#e2402f',
        );
        for (const y of [-0.12, -0.2])
          B.line(
            P([
              [-0.03, y],
              [0, y - 0.015],
              [0.03, y],
            ]),
            0.014,
            '#c04a1c',
          );
      }
    }
  },
  /** sardines, all one way, and one that is not */
  v_sardinas(B) {
    B.all('#ffc24a');
    B.box(0, 0.86, 1, 0.14, '#e2402f');
    B.box(0, 0, 1, 0.09, '#e2402f');
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        const odd = j === 1 && i === 2,
          x = 0.13 + i * 0.245 + (j % 2 ? 0.02 : -0.02),
          y = 0.25 + j * 0.23,
          s = odd ? -1 : 1,
          c = odd ? '#e8447a' : ['#27466b', '#1f8a86', '#2c62b4'][(i + j) % 3],
          P = (l) => l.map(([a, b]) => [x + a * s, y + b]);
        B.blob(P([[-0.095, 0.005], [-0.05, -0.085], [0.03, -0.07], [0.08, -0.01], [0.03, 0.075], [-0.05, 0.09]]), c); // prettier-ignore
        B.poly(
          P([
            [0.055, 0],
            [0.105, -0.085],
            [0.092, 0],
            [0.105, 0.085],
          ]),
          c,
        );
        B.blob(
          P([
            [-0.075, 0.03],
            [-0.03, 0.02],
            [0.03, 0.03],
            [0.02, 0.06],
            [-0.045, 0.075],
          ]),
          '#fff1d6',
        );
        B.oval(x - 0.058 * s, y - 0.02, 0.0085, null, '#fff1d6');
        B.oval(x - 0.059 * s, y - 0.02, 0.0045, null, '#1e1b45');
      }
  },
  /** the two cable cars of the hill, passing each other */
  v_carros(B) {
    B.all('#8fd0ee');
    B.oval(0.16, 0.3, 0.075, null, '#fff1d6');
    B.poly(
      [
        [0, 0.98],
        [0.2, 0.72],
        [0.62, 0.42],
        [1, 0.16],
        [1, 1],
        [0, 1],
      ],
      '#35b0a2',
    );
    B.poly(
      [
        [0, 1],
        [0.3, 0.8],
        [1, 0.42],
        [1, 1],
      ],
      '#1f8a86',
    );
    B.line(
      [
        [-0.02, 1.02],
        [1.02, 0.3],
      ],
      0.012,
      '#27466b',
    );
    for (const [x, y, c, d] of [
      [0.34, 0.5, '#e2402f', '#fff1d6'],
      [0.72, 0.24, '#ffc24a', '#fff1d6'],
    ]) {
      B.poly(
        [
          [x - 0.11, y + 0.25],
          [x + 0.11, y + 0.25],
          [x + 0.11, y + 0.13],
          [x - 0.11, y + 0.3],
        ],
        '#27466b',
      );
      B.box(x - 0.115, y - 0.17, 0.23, 0.36, c);
      B.box(x - 0.115, y - 0.17, 0.23, 0.06, d);
      B.box(x - 0.13, y - 0.22, 0.26, 0.065, '#27466b');
      for (const q of [0, 1, 2]) B.box(x - 0.095 + q * 0.068, y - 0.07, 0.054, 0.13, '#27466b');
      B.oval(x - 0.0, y - 0.0, 0.016, 0.016, '#f07a2c');
    }
  },
  /** a stair that climbs to the sun, one colour a step */
  v_escala(B) {
    B.all('#ff9a5a');
    B.oval(0.8, 0.26, 0.13, null, '#fff1d6');
    const C = ['#27466b', '#2c62b4', '#1f8a86', '#35b0a2', '#ffc24a', '#e2402f', '#e8447a'];
    for (let i = 0; i < 7; i++) B.box(i / 7, 0.9 - i * 0.085, 1, 1, C[i]);
    B.oval(0.215, 0.72, 0.04, null, '#e2402f');
    B.box(0.2, 0.65, 0.03, 0.14, '#fff1d6');
  },
};
/** a canvas with a picture on it, w x h metres */
export function drawn(name, w, h) {
  const k = min(name === 'mural' ? 260 : 220, 1500 / max(w, h)) * D.pictures,
    c = document.createElement('canvas');
  c.width = Math.round(max(w * k, (w > 1.2 ? 256 : 128) * D.pictures));
  c.height = Math.round((c.width * h) / w);
  const x = c.getContext('2d');
  ART[name]?.(tins(x, c.width, c.height));
  return c;
}
