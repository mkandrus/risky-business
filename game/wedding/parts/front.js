// The front garden: vibrantly green and full of different bushes and flowers, low in front and high behind, no two the same next to each other
// (BEDS.porch, .birch and .door), pots on every step, a vine, a hanging basket and a climbing rose on the porch, and the signs of the party: an
// arrow round the back, sari flags, ribbon, bikes, a garland on the van and a tub of cold drinks behind it, and the gnomes' own little party.
// It rises to the porch: ground(x, z) knows. The porch floor is at 1.46
import {
  BED,
  BEDS,
  blooms,
  cos,
  sin,
  drift,
  flower,
  ground,
  piece,
  pennants,
  shrub,
  signs,
  tone,
} from '../kit/index.js';
import { word, PIC, SERIF } from '../../js/rip/cities/kit/signs.js';
const { PI } = Math;

const own = {
  round: {
    w: 1.3,
    h: 0.44,
    k: 190,
    draw(x, W, H) {
      word(x, 'Tandrus Day', W * 0.5, H * 0.3, H * 0.46, '#a8264a', { face: SERIF, weight: 700, max: W * 0.86 });
      word(x, 'round the back', W * 0.5, H * 0.74, H * 0.34, '#1f5f6a', { max: W * 0.82 });
      for (const [q, c] of [
        [0.05, '#e8609a'],
        [0.95, '#f0a11f'],
      ])
        PIC.flower(x, W * q, H * 0.72, H * 0.4, c);
    },
  },
};
const sign = signs(own);
export { own as signs };

const named = (label, mat, risk = 1) => ({ label, mat, call: true, risk });
export const surf = {
  arrowsign: named('the arrow sign', 'wood', 3),
  bluehydrangea: named('the blue hydrangea', 'cloth', 3),
  boxwood: named('a boxwood ball', 'grass', 2),
  porchvine: named('the vine on the porch', 'cloth', 3),
  climbrose: named('the climbing rose', 'cloth', 4),
  hanging: named('the hanging basket', 'wood', 4),
  frontpot: named('a porch pot', 'stone', 3),
  ribbon: named('the bunch of ribbons', 'cloth', 4),
  bike: named('a bike', 'metal', 3),
  garland: named('the paper garland', 'cloth', 3),
  drinktub: named('the tub of cold drinks', 'metal', 3),
  drink: named('a bottle of lemonade', 'glass', 4),
  wateringcan: named('the big watering can', 'metal', 4),
  gnometable: named('the gnomes’ table', 'wood', 4),
  gnomecake: named('the gnomes’ cake', 'cloth', 5),
  teapot: named('the gnomes’ teapot', 'glass', 5),
};

/** ground level of a flower bed */
const low = (x, z) => ground(x, z) + BED;
const bush = (id, draw, s = 'leaves') => piece('front ' + id, [0, 0, 0], 0, draw, { surf: s, cell: 'front ' + id });
/** n plants of one kind in a short band */
const band = (out, kind, path, w, n, o = {}) => drift(out, kind, { path, w }, n, o);

// ---------------------------------------------------------------- the bed before the porch, x -8 .. -1.2
const hydrangea = bush(
  'hydrangea',
  (out) => {
    const [x, z] = [-6.35, -12.3],
      y = low(x, z);
    shrub(out, [x, y, z], [1.7, 1.25, 1.4], '#5d9248', { seed: 4 });
    blooms(out, 'mophead', [x, y, z], [1.8, 1.3, 1.5], 24, { seed: 4, colors: ['#5f86ee', '#7aa2f4', '#8f8fe8'] });
  },
  'bluehydrangea',
);
const porchBack = bush('porch back', (out) => {
  // on the shrubs that already stand along the porch, each its own flower
  blooms(out, 'star', [-5.2, low(-5.2, -11.3), -11.3], [1.25, 1.55, 1.15], 46, {
    seed: 2,
    colors: ['#fffdf6', '#fdf2f6'],
    k: 1.1,
  }); // spirea
  blooms(out, 'mophead', [-3.6, low(-3.6, -11.2), -11.2], [1.15, 1.35, 1.05], 14, {
    seed: 7,
    colors: ['#f28ab4', '#f6a8c8'],
  });
  blooms(out, 'hibiscus', [-2.2, low(-2.2, -11.2), -11.2], [1.25, 1.65, 1.15], 18, {
    seed: 8,
    colors: ['#b7a0ee', '#fdfaf6'],
    k: 0.9,
  });
  blooms(out, 'rosehead', [-7.1, low(-7.1, -11.1), -11.1], [1.55, 2.15, 1.4], 26, {
    seed: 9,
    colors: ['#f6b98a', '#f5d873'],
    k: 0.8,
  });
});
const porchMid = bush('porch middle', (out) => {
  band(
    out,
    'daylily',
    [
      [-5.55, -12.75],
      [-4.75, -12.65],
    ],
    0.6,
    5,
    { seed: 3, colors: ['#f08a2a', '#f4a22a', '#e8681f'] },
  );
  band(
    out,
    'coneflower',
    [
      [-4.3, -12.3],
      [-3.8, -12.55],
    ],
    0.55,
    7,
    { seed: 5 },
  );
  band(
    out,
    'hosta',
    [
      [-2.9, -12.25],
      [-2.1, -12.1],
    ],
    0.6,
    4,
    { seed: 2 },
  );
  band(
    out,
    'fern',
    [
      [-7.55, -12.0],
      [-7.45, -13.0],
    ],
    0.55,
    4,
    { seed: 6 },
  );
  band(
    out,
    'salvia',
    [
      [-1.75, -11.85],
      [-1.45, -11.35],
    ],
    0.45,
    9,
    { seed: 4 },
  );
  band(
    out,
    'fern',
    [
      [-6.4, -11.45],
      [-5.9, -11.4],
    ],
    0.4,
    5,
    { seed: 9 },
  );
});
const porchFront = bush('porch edge', (out) => {
  band(
    out,
    'grass',
    [
      [-7.55, -14.35],
      [-7.2, -14.1],
    ],
    0.45,
    8,
    { seed: 2 },
  );
  band(
    out,
    'lavender',
    [
      [-5.3, -13.85],
      [-4.3, -13.45],
    ],
    0.42,
    5,
    { seed: 3, k: 0.7, colors: ['#6f86e0', '#8a92e8'] },
  ); // catmint
  band(
    out,
    'geranium',
    [
      [-3.9, -13.25],
      [-3.2, -13.0],
    ],
    0.45,
    8,
    { seed: 4 },
  );
  band(
    out,
    'cushion',
    [
      [-2.85, -12.85],
      [-2.2, -12.6],
    ],
    0.45,
    9,
    { seed: 5 },
  );
  band(
    out,
    'daisy',
    [
      [-1.95, -12.4],
      [-1.55, -12.15],
    ],
    0.4,
    8,
    { seed: 6 },
  );
  band(
    out,
    'cover',
    [
      [-4.6, -12.95],
      [-3.9, -12.75],
    ],
    0.45,
    9,
    { seed: 7 },
  );
});
/** clipped balls: dark, with small leaves all over */
const box = (out, x, z, r, seed, base = low(x, z)) => {
  out.ball([x, base + r * 0.86, z], r, { m: 'wall', c: '#3f7038', s: 'boxwood', seg: 12, rings: 8 });
  blooms(out, 'cover', [x, base + r * 0.86 - r, z], [r * 2.04, r * 2.04, r * 2.04], Math.round(r * 105), {
    seed,
    k: 0.62,
  });
};
const boxwoods = bush('boxwood', (out) => {
  box(out, -3.55, -12.45, 0.38, 3);
  box(out, -1.65, -12.9, 0.27, 4);
  box(out, -1.2, -16.9, 0.3, 6);
  box(out, 3.25, -17.6, 0.38, 7);
}, 'boxwood'); // prettier-ignore

// ---------------------------------------------------------------- round the birch by the path
const birch = bush('birch bed', (out) => {
  band(
    out,
    'hosta',
    [
      [0.2, -17.05],
      [0.55, -16.5],
      [1.4, -16.35],
    ],
    0.55,
    5,
    { seed: 8, colors: ['#e8e0f4'] },
  );
  band(
    out,
    'fern',
    [
      [2.1, -16.7],
      [2.6, -17.2],
    ],
    0.55,
    5,
    { seed: 3 },
  );
  band(
    out,
    'geranium',
    [
      [-0.75, -17.5],
      [-0.3, -16.75],
    ],
    0.45,
    8,
    { seed: 9, colors: ['#f0608a', '#fff0ee'] },
  );
  band(
    out,
    'daisy',
    [
      [1.9, -18.1],
      [2.5, -17.95],
    ],
    0.5,
    9,
    { seed: 4 },
  );
  band(
    out,
    'aster',
    [
      [-0.4, -18.05],
      [0.6, -18.15],
    ],
    0.5,
    6,
    { seed: 5 },
  );
  band(
    out,
    'cushion',
    [
      [0.1, -16.05],
      [1.9, -15.95],
    ],
    0.3,
    9,
    { seed: 6 },
  );
  band(
    out,
    'grass',
    [
      [1.9, -16.35],
      [2.9, -16.6],
    ],
    0.35,
    6,
    { seed: 7 },
  );
});

// ---------------------------------------------------------------- under the window by the door: high at the wall, low in front
const pinkHydrangea = bush('pink hydrangea', (out) => {
  const [x, z] = [3.25, -9.15],
    y = low(x, z);
  shrub(out, [x, y, z], [1.5, 1.4, 1.2], '#8cc460', { seed: 14 });
  blooms(out, 'mophead', [x, y, z], [1.6, 1.45, 1.3], 20, { seed: 12, colors: ['#ee7fb0', '#f4a0c4', '#dc8fd8'] });
  const [a, b] = [4.75, -8.85];
  shrub(out, [a, low(a, b), b], [1.1, 1.75, 1.0], '#b2d268', { color2: '#cfe08c', share: 0.35, seed: 15 });
  blooms(out, 'star', [a, low(a, b), b], [1.15, 1.8, 1.05], 30, { seed: 13, colors: ['#ffc8dc', '#f7a8c4'] });
});
const door = bush('door bed', (out) => {
  for (const [kind, path, w, n, o] of [
    [
      'salvia',
      [
        [4.1, -8.6],
        [4.05, -9.1],
      ],
      0.35,
      9,
      { seed: 2 },
    ],
    [
      'coneflower',
      [
        [3.95, -9.75],
        [4.6, -9.65],
      ],
      0.5,
      8,
      { seed: 8, colors: ['#e58ab0', '#d8689c'] },
    ],
    [
      'daylily',
      [
        [2.75, -9.95],
        [3.5, -10.15],
      ],
      0.5,
      6,
      { seed: 9, colors: ['#f6c23a', '#f08a2a'] },
    ],
    [
      'hosta',
      [
        [5.05, -9.4],
        [5.0, -9.8],
      ],
      0.4,
      6,
      { seed: 10 },
    ],
    [
      'fern',
      [
        [2.65, -8.6],
        [2.65, -9.3],
      ],
      0.4,
      6,
      { seed: 11 },
    ],
    [
      'geranium',
      [
        [3.6, -10.55],
        [4.2, -10.35],
      ],
      0.35,
      10,
      { seed: 13, colors: ['#e0342c'] },
    ],
    [
      'aster',
      [
        [4.45, -10.15],
        [4.9, -10.0],
      ],
      0.35,
      8,
      { seed: 14 },
    ],
    [
      'grass',
      [
        [2.65, -10.55],
        [2.8, -10.6],
      ],
      0.3,
      8,
      { seed: 15 },
    ],
    [
      'lavender',
      [
        [3.05, -10.75],
        [3.3, -10.75],
      ],
      0.25,
      9,
      { seed: 12, k: 0.7, colors: ['#6f86e0'] },
    ],
    [
      'cushion',
      [
        [4.45, -10.5],
        [5.1, -9.95],
      ],
      0.2,
      14,
      { seed: 16 },
    ],
  ])
    band(out, kind, path, w, n, o);
  // the big blue pot at the foot of the steps
  const [x, y, z] = [2.67, 1.2, -12.15];
  for (let i = 0; i < 5; i++) flower(out, 'geranium', [x + sin(i * 1.257) * 0.28, y, z + cos(i * 1.257) * 0.28], { k: 1.3, color: i % 2 ? '#e0342c' : '#f0608a', yaw: i }); // prettier-ignore
  flower(out, 'daylily', [x, y, z], { k: 0.9, color: '#f6c23a' });
  for (let i = 0; i < 6; i++) flower(out, 'cushion', [x + sin(i * 1.05 + 0.5) * 0.46, y - 0.02, z + cos(i * 1.05 + 0.5) * 0.46], { k: 0.8, color: '#fff2f6', yaw: i }); // prettier-ignore
});
/** low green all over the beds, so that hardly any bare earth shows */
const cover = bush('ground cover', (out) => {
  drift(out, 'cover', BEDS.porch, 3.2, { seed: 21 });
  drift(out, 'cover', BEDS.door, 4, { seed: 22, k: 1.1 });
  drift(out, 'cover', BEDS.birch, 3.5, { seed: 23 });
  drift(out, 'cover', BEDS.shady, 4, { seed: 24 });
  drift(out, 'cover', BEDS.row, 3.5, { seed: 25 });
});

// ---------------------------------------------------------------- pots, the porch
function pot(out, x, y, z, r, c, kind, seed, o = {}) {
  const h = r * 1.5;
  out.lathe([x, y, z], [[0, 0], [r * 0.66, 0], [r, h * 0.88], [r * 1.1, h * 0.88], [r * 1.1, h], [r * 0.92, h], [r * 0.85, h * 0.9], [0, h * 0.9]], { m: 'wall', c, s: 'frontpot', seg: 11 }); // prettier-ignore
  if (kind === 'box') return box(out, x, z, r * 1.05, seed, y + h * 0.8);
  const one = kind === 'fern' || kind === 'grass' || kind === 'geranium' || kind === 'nasturtium';
  if (one) return flower(out, kind, [x, y + h * 0.88, z], { k: (r / 0.17) * (o.k || 0.7), color: o.color, yaw: seed });
  for (let i = 0; i < 3; i++) flower(out, kind, [x + sin(i * 2.1 + seed) * r * 0.45, y + h * 0.82, z + cos(i * 2.1 + seed) * r * 0.45], { k: o.k || 0.5, color: o.color, yaw: i * 2 + seed }); // prettier-ignore
}
const steps = bush('steps', (out) => {
  // exact tread tops, z centers, and left/right x margins of the four concrete front steps so no pot sits buried inside a step
  const L = [
    [1.21, -10.22, -0.42, 1.22],
    [1.01, -10.75, -0.45, 1.25],
    [0.81, -11.4, -0.52, 1.32],
    [0.62, -12.1, -0.7, 1.5],
  ];
  const left = [['geranium', '#c9704a'], ['daisy', '#3f62a8', '#f6c23a'], ['fern', '#d9d0c2'], ['cushion', '#c9704a', '#e06fae']],
    right = [['aster', '#e9e0cf'], ['geranium', '#2f8f8a', '#f0608a'], ['box', '#c9704a'], ['grass', '#3f62a8']]; // prettier-ignore
  L.forEach(([y, z, lx, rx], i) => {
    const [a, b, c] = left[i],
      [d, e, f] = right[i];
    pot(out, lx, y, z, 0.13, b, a, i + 1, { color: c });
    pot(out, rx, y, z, 0.13, e, d, i + 5, { color: f });
  });
  // on the porch, either side of the door, and at the foot of the steps
  pot(out, -1.55, 1.46, -7.5, 0.26, '#3f62a8', 'geranium', 3, { color: '#e0342c', k: 0.75 });
  pot(out, 1.35, 1.46, -7.55, 0.22, '#c9704a', 'fern', 4, { k: 0.75 });
  pot(out, -1.45, ground(-1.45, -12.95), -12.95, 0.24, '#c9704a', 'geranium', 6, { color: '#f0608a', k: 0.75 });
  pot(out, 2.1, ground(2.1, -12.85), -12.85, 0.27, '#2f8f8a', 'daylily', 8, { k: 0.45 });
}, 'frontpot'); // prettier-ignore

const vine = bush(
  'vine',
  (out) => {
    // a stem up the far post and along the beam over the porch, with leaves in bunches
    const P = [[-6.33, 1.5, -9.92], [-6.3, 3.0, -9.95], [-6.34, 4.6, -9.93], [-6.1, 5.28, -9.98], [-4.8, 5.36, -10.0], [-3.6, 5.24, -10.0], [-2.3, 5.38, -10.0], [-0.9, 5.26, -10.0], [0.3, 5.36, -10.0]]; // prettier-ignore
    for (let i = 0; i + 1 < P.length; i++) out.rod(P[i], P[i + 1], 0.02, { m: 'wall', c: '#6f5a40', s: 'porchvine', seg: 5, open: 1 }); // prettier-ignore
    // small leaves all along it, thicker here and there, and tendrils that hang
    const leaf = (x, y, z, l, a, c) => {
      const [u, v] = [cos(a) * l, sin(a) * l];
      out.poly([[x, y, z], [x + u * 0.5 - v * 0.34, y + v * 0.5 + u * 0.34, z - 0.02], [x + u, y + v, z], [x + u * 0.5 + v * 0.34, y + v * 0.5 - u * 0.34, z - 0.02]], { m: 'wall', c, s: null, two: 1 }); // prettier-ignore
    };
    const G = ['#5f9a44', '#7fb055', '#4f8a3e', '#98bf5c'];
    for (let i = 0; i + 1 < P.length; i++) {
      const [p, q] = [P[i], P[i + 1]];
      for (let k = 0; k < 34; k++) {
        const t = (k + 0.5) / 34,
          h = (k * 0.618 + i * 0.37) % 1,
          x = p[0] + (q[0] - p[0]) * t,
          y = p[1] + (q[1] - p[1]) * t;
        leaf(x + 0.13 * sin(k * 2.3 + i), y + 0.14 * cos(k * 1.7) - 0.05, p[2] - 0.05 - 0.09 * h, 0.13 + 0.07 * h, k * 2.4 + i, G[(k + i) % 4]); // prettier-ignore
      }
      out.hard({ t: 'ball', c: out.P((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2] - 0.05), r: 0.17, h: [0.17, 0.17, 0.17] }, { s: 'porchvine', d: 1 }); // prettier-ignore
      if (i > 2) {
        const [x, l] = [p[0] + 0.3, 0.25 + 0.14 * ((i * 3) % 4)];
        out.rod([x, p[1], p[2] - 0.08], [x + 0.04, p[1] - l, p[2] - 0.1], 0.007, { m: 'thin', c: '#5f8a44', s: null, seg: 3, open: 1 }); // prettier-ignore
        for (let k = 1; k <= 5; k++) leaf(x + 0.008 * k, p[1] - (l * k) / 5, p[2] - 0.1, 0.09, k % 2 ? -0.5 : 3.6, G[k % 4]); // prettier-ignore
      }
    }
    blooms(out, 'star', [-3.6, 5.02, -10.05], [3.6, 0.45, 0.4], 22, {
      seed: 3,
      colors: ['#b99af0', '#d0b8f8'],
      k: 1.3,
    });
  },
  'porchvine',
);
const rose = bush(
  'climbing rose',
  (out) => {
    const at = (t) => [1.7 + sin(t * 13) * 0.21, 0.7 + t * 3.6, -9.82 + cos(t * 13) * 0.21];
    for (let i = 0; i < 22; i++) out.rod(at(i / 22), at((i + 1) / 22), 0.016, { m: 'wall', c: '#6a7a44', s: 'climbrose', seg: 5, open: 1 }); // prettier-ignore
    for (let i = 0; i < 34; i++) {
      const [x, y, z] = at((i + 0.5) / 34);
      flower(out, 'cover', [x, y - 0.05, z], { k: 0.8, yaw: i });
      if (i % 2) flower(out, 'rosehead', [x + sin(i) * 0.08, y + 0.03, z - 0.1 - 0.04 * (i % 3)], { color: ['#f2a0b0', '#e8607a', '#fbd0d8'][i % 3], k: 1.05 }); // prettier-ignore
    }
    out.hard({ t: 'cyl', c: out.P(1.7, 2.5, -9.82), r: 0.25, h: 1.8 }, { s: 'climbrose', d: 1 });
  },
  'climbrose',
);
const basket = bush(
  'basket',
  (out) => {
    const [x, y, z] = [-2.25, 3.55, -10.02];
    for (let i = 0; i < 3; i++) out.rod([x + sin(i * 2.09) * 0.25, y + 0.26, z + cos(i * 2.09) * 0.25], [x, 5.3, z], 0.007, { m: 'thin', c: '#d9cbb0', s: 'hanging', seg: 4, open: 1 }); // prettier-ignore
    out.lathe([x, y, z], [[0, 0], [0.18, 0.02], [0.28, 0.2], [0.3, 0.27], [0, 0.27]], { m: 'wall', c: '#a9804f', s: 'hanging', seg: 12 }); // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9,
        r = i ? 0.17 : 0;
      flower(out, i % 2 ? 'geranium' : 'cushion', [x + sin(a) * r, y + 0.2, z + cos(a) * r], { color: ['#e0342c', '#f0608a', '#fff0ee'][i % 3], k: 0.7, yaw: a }); // prettier-ignore
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7,
        p = (t) => [
          x + sin(a) * (0.27 + t * 0.07),
          y + 0.2 - t * (0.35 + 0.1 * (i % 3)),
          z + cos(a) * (0.27 + t * 0.07),
        ];
      out.rod(p(0), p(1), 0.008, { m: 'thin', c: '#5f8a44', s: null, seg: 3, open: 1 });
      for (const t of [0.35, 0.65, 1])
        out.ball(p(t), 0.035, { m: 'wall', c: '#74a64a', s: 'hanging', seg: 5, rings: 3 });
    }
  },
  'hanging',
);
/** sari flags from post to post */
const flags = piece('front flags', [0, 0, 0], 0, (out) => {
  [[-6.2, -3.6], [-3.6, -0.9], [-0.9, 1.7]].forEach(([a, b], i) => pennants(out, [a + 0.08, 4.85, -10.06], [b - 0.08, 4.85, -10.06], 0.32, i + 11, { w: 0.19, h: 0.3 })); // prettier-ignore
});
/** a bow and its tails on the post at the foot of each rail */
const ribbons = piece('front ribbons', [0, 0, 0], 0, (out) => {
  for (const [x, k] of [
    [-0.8, 0],
    [1.6, 2],
  ]) {
    const C5 = ['#e8447a', '#f4a11f', '#2fa6a8', '#7a4aa8', '#f4efe2'],
      y = 1.86,
      z = -12.52;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI,
        c = C5[(i + k) % 5];
      out.poly([[x, y, z], [x + sin(a) * 0.2, y + 0.05 + 0.04 * (i % 2), z + cos(a) * 0.2], [x + sin(a + 0.5) * 0.17, y - 0.03, z + cos(a + 0.5) * 0.17]], { m: 'wall', c, s: null, two: 1 }); // prettier-ignore
      const l = 0.38 + 0.09 * (i % 3),
        r = [sin(a) * 0.09, cos(a) * 0.09];
      out.poly([[x + r[0] - 0.02, y, z + r[1]], [x + r[0] + 0.02, y, z + r[1]], [x + r[0] * 1.7 + 0.025, y - l, z + r[1] * 1.7], [x + r[0] * 1.7 - 0.025, y - l, z + r[1] * 1.7]], { m: 'wall', c: C5[(i + k + 2) % 5], s: null, two: 1 }); // prettier-ignore
    }
    out.ball([x, y + 0.02, z], 0.05, { m: 'wall', c: '#e8c56a', s: null, seg: 7, rings: 5 });
    // only for the ball: nobody climbs up on a bow
    for (const [h, r] of [
      [0.02, 0.17],
      [-0.26, 0.13],
    ])
      out.hard({ t: 'ball', c: out.P(x, y + h, z), r, h: [r, r, r], airy: 1 }, { s: 'ribbon' });
  }
});

// ---------------------------------------------------------------- the party
/** the hand-painted arrow by the path: it points the way round the back. Turned to whoever comes from the street */
const arrow = piece('front arrow sign', [-8.35, 0, -17.75], 180, (out) => {
  const y = ground(-8.35, -17.75);
  out.box([0, y + 0.7, 0.03], [0.1, 1.4, 0.08], { m: 'wall', c: '#9a7a58', s: 'arrowsign' });
  // the board points to the left of whoever reads it, which is +x of the place
  out.prism([[-0.98, y + 1.32], [-0.68, y + 1.02], [-0.68, y + 1.09], [0.72, y + 1.09], [0.72, y + 1.57], [-0.68, y + 1.57], [-0.68, y + 1.64]], 0.07, 0.12, { m: 'wall', c: '#f3e6c4', s: 'arrowsign', tri: [[0, 1, 2], [0, 2, 5], [0, 5, 6], [2, 3, 4], [2, 4, 5]] }); // prettier-ignore
  sign(out, 'round', 0.03, y + 1.33, 0.127, 1.28, { s: 'arrowsign' });
  for (const [c, dx] of [['#e8447a', -0.05], ['#2fa6a8', 0.06]]) out.poly([[0.02, y + 1.02, 0.13], [dx - 0.04, y + 0.62, 0.15], [dx + 0.04, y + 0.64, 0.15]], { m: 'wall', c, s: 'ribbon', two: 1 }); // prettier-ignore
  flower(out, 'daisy', [-0.18, y, 0.05], { k: 0.8 });
  flower(out, 'geranium', [0.22, y, 0.08], { k: 0.8 });
});
function bikeAt(out, k, c, lean) {
  // in its own plane: x along the bike, y up. It leans by `lean` towards +z
  const P = (x, y, d = 0) => [x * k, y * k, (lean * y + d) * k],
    rod = (a, b, r, col = c) => out.rod(a, b, r * k, { m: 'metal', c: col, s: 'bike', seg: 6, open: 1 });
  for (const x of [-0.55, 0.55]) {
    const q = (i, r) => P(x + cos((i / 16) * 2 * PI) * r, 0.36 + sin((i / 16) * 2 * PI) * r);
    for (let i = 0; i < 16; i++) rod(q(i, 0.33), q(i + 1, 0.33), 0.028, '#3a343c'), rod(q(i, 0.29), q(i + 1, 0.29), 0.012, '#c9c9d0'); // prettier-ignore
    for (let i = 0; i < 8; i++) out.rod(P(x, 0.36), q(i * 2, 0.29), 0.004, { m: 'thin', c: '#c9c9d0', s: null, seg: 3, open: 1 }); // prettier-ignore
  }
  const [back, front, crank, seat, head] = [P(-0.55, 0.36), P(0.55, 0.36), P(-0.07, 0.33), P(-0.2, 0.8), P(0.38, 0.79)];
  for (const [a, b] of [[back, crank], [back, seat], [crank, seat], [crank, head], [seat, head], [front, head]]) rod(a, b, 0.022); // prettier-ignore
  rod(seat, P(-0.23, 0.9), 0.015, '#c9c9d0');
  out.box(P(-0.24, 0.92), [0.25 * k, 0.055 * k, 0.11 * k], { m: 'wall', c: '#5a3a30', s: 'bike' });
  rod(head, P(0.34, 0.99), 0.015, '#c9c9d0');
  rod(P(0.34, 0.99, -0.22), P(0.34, 0.99, 0.22), 0.017, '#3a343c');
  rod(P(-0.07, 0.33, -0.14), P(-0.07, 0.33, 0.14), 0.02, '#3a343c');
}
/** two bikes leaning on the end of the porch, and the big watering can */
const bikes = piece('front bikes', [0, 0, 0], 0, (out) => {
  out.in(-6.98, ground(-7, -8.3), -8.35, PI / 2, (q) => bikeAt(q, 1, '#2f9a9a', 0.22));
  out.in(-7.5, ground(-7.5, -9.0), -9.05, PI / 2 + 0.1, (q) => bikeAt(q, 0.72, '#e0453a', 0.3));
});
const can = piece('front watering can', [-5.0, 0, -14.5], 30, (out) => {
  const y = ground(-5.0, -14.5),
    c = '#f2c21e';
  out.lathe([0, y, 0], [[0, 0.02], [0.2, 0], [0.22, 0.36], [0.19, 0.36], [0.17, 0.05], [0, 0.05]], { m: 'metal', c, s: null, seg: 14 }); // prettier-ignore
  out.hard({ t: 'cup', c: out.P(0, y + 0.19, 0), r: 0.195, h: 0.17 }, { s: 'wateringcan' });
  out.rod([0.18, y + 0.08, 0], [0.48, y + 0.4, 0], 0.035, { m: 'metal', c, s: 'wateringcan', seg: 7 });
  out.rod([0.46, y + 0.38, 0], [0.52, y + 0.44, 0], 0.07, { m: 'metal', c: tone(c, -0.15), s: 'wateringcan', seg: 8 });
  for (let i = 0; i < 6; i++) { const p = (k) => [-0.2 - sin((k / 6) * PI) * 0.15, y + 0.06 + (k / 6) * 0.3, 0]; out.rod(p(i), p(i + 1), 0.022, { m: 'metal', c, s: 'wateringcan', seg: 6, open: 1 }); } // prettier-ignore
});
/** along the side of the van that faces the drive: paper flowers on a string. Behind it a tin tub of drinks on ice */
const van = piece('front garland', [0, 0, 0], 0, (out) => {
  const C6 = ['#e8447a', '#f4a11f', '#2fa6a8', '#f4efe2', '#7a4aa8', '#e0453a'],
    at = (t) => [-18.3, 1.72 - 0.34 * Math.abs(sin(t * 3 * PI)), -18.3 + t * 4.4];
  for (let i = 0; i < 33; i++) out.rod(at(i / 33), at((i + 1) / 33), 0.012, { m: 'thin', c: '#6a8a44', s: 'garland', seg: 4, open: 1 }); // prettier-ignore
  for (let i = 0; i <= 33; i++) {
    const [x, y, z] = at(i / 33),
      c = C6[i % 6];
    out.ball([x + 0.02, y, z], 0.085, { m: 'wall', c, s: 'garland', seg: 7, rings: 4 });
    out.ball([x + 0.1, y, z], 0.03, { m: 'wall', c: '#ffe27a', s: null, seg: 5, rings: 3 });
    if (i % 3 === 1) out.poly([[x + 0.03, y - 0.05, z - 0.04], [x + 0.03, y - 0.05, z + 0.04], [x + 0.06, y - 0.42, z + 0.01]], { m: 'wall', c: C6[(i + 2) % 6], s: 'garland', two: 1 }); // prettier-ignore
  }
});
const tub = piece('front drinks tub', [-19.55, 0, -12.2], 0, (out) => {
  const y = ground(-19.55, -12.2);
  for (const q of [-1, 1]) for (const e of [-1, 1]) out.rod([q * 0.25, y, e * 0.2], [q * 0.3, y + 0.22, e * 0.25], 0.03, { m: 'wall', c: '#8f6c4a', s: 'drinktub', seg: 5 }); // prettier-ignore
  out.lathe([0, y + 0.2, 0], [[0, 0.02], [0.34, 0], [0.45, 0.34], [0.48, 0.35], [0.43, 0.36], [0.32, 0.05], [0, 0.06]], { m: 'metal', c: '#b9c4cc', s: null, seg: 18 }); // prettier-ignore
  out.hard({ t: 'cup', c: out.P(0, y + 0.39, 0), r: 0.44, h: 0.16 }, { s: 'drinktub' });
  for (let i = 0; i < 11; i++) out.box([sin(i * 2.4) * 0.27 * (i / 11 + 0.2), y + 0.34 + 0.012 * (i % 3), cos(i * 2.4) * 0.27 * (i / 11 + 0.2)], [0.09, 0.07, 0.09], { m: 'pane', c: '#dff2fa', s: 'drinktub', yaw: i }); // prettier-ignore
  for (const [a, r, c] of [
    [0.3, 0.24, '#f4d03a'],
    [1.9, 0.27, '#f2849a'],
    [3.4, 0.2, '#f4d03a'],
    [4.8, 0.26, '#a8d060'],
  ]) {
    const [x, z] = [sin(a) * r, cos(a) * r];
    out.lathe([x, y + 0.3, z], [[0, 0], [0.055, 0.01], [0.055, 0.18], [0.024, 0.25], [0.024, 0.31], [0, 0.315]], { m: 'pane', c, s: 'drink', seg: 8 }); // prettier-ignore
  }
});
/** the gnomes of the house have a party of their own on the path's edge */
const gnomes = piece('front gnome party', [0, 0, 0], 0, (out) => {
  const [x, z] = [-6.25, -15.05],
    y = ground(x, z);
  out.lathe(
    [x, y, z],
    [
      [0.11, 0],
      [0.08, 0.24],
      [0.1, 0.28],
    ],
    { m: 'wall', c: '#e9dcc0', s: 'gnometable', seg: 9 },
  );
  out.lathe([x, y + 0.28, z], [[0.36, 0], [0.36, 0.045], [0, 0.047]], { m: 'wall', c: '#c99a62', s: 'gnometable', seg: 16 }); // prettier-ignore
  out.lathe([x - 0.08, y + 0.33, z], [[0.12, 0], [0.12, 0.09], [0, 0.092]], { m: 'wall', c: '#fdf6ea', s: 'gnomecake', seg: 12 }); // prettier-ignore
  out.lathe(
    [x - 0.08, y + 0.36, z],
    [
      [0.124, 0],
      [0.124, 0.022],
    ],
    { m: 'wall', c: '#d8362a', s: null, seg: 12 },
  );
  out.ball([x - 0.08, y + 0.45, z], 0.03, { m: 'wall', c: '#d8362a', s: 'gnomecake', seg: 6, rings: 4 });
  out.ball([x + 0.17, y + 0.4, z + 0.03], 0.075, { m: 'wall', c: '#7fb0d8', s: 'teapot', seg: 9, rings: 6 });
  out.rod([x + 0.22, y + 0.39, z + 0.03], [x + 0.32, y + 0.45, z + 0.03], 0.016, { m: 'wall', c: '#7fb0d8', s: 'teapot', seg: 5 }); // prettier-ignore
  for (const [a, c] of [[0.6, '#f2a0b0'], [3.7, '#f8e6a0'], [5.0, '#cdeac0']]) out.lathe([x + sin(a) * 0.24, y + 0.33, z + cos(a) * 0.24], [[0.025, 0], [0.042, 0.07]], { m: 'wall', c, s: 'teapot', seg: 8 }); // prettier-ignore
  // their own little flags, on two twigs behind them
  const a = [-7.35, ground(-7.35, -14.25) + 1.5, -14.25],
    b = [-5.25, ground(-5.25, -14.05) + 1.5, -14.05];
  for (const p of [a, b]) out.rod([p[0], p[1] - 1.55, p[2]], [p[0], p[1] + 0.04, p[2]], 0.022, { m: 'wall', c: '#8a6a48', s: 'gnometable', seg: 6 }); // prettier-ignore
  pennants(out, a, b, 0.16, 5, { w: 0.09, h: 0.14, gap: 0.02 });
});

export const items = [hydrangea, porchBack, porchMid, porchFront, boxwoods, birch, pinkHydrangea, door, cover, steps, vine, rose, basket, flags, ribbons, arrow, bikes, can, van, tub, gnomes]; // prettier-ignore
