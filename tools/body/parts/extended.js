// Extended family wardrobe pieces: sleeveless tank top, knee-length shorts and skirt, open sandals,
// sporty sunglasses with filled lenses, necktie (solid or floral), chest badge, short pixie hair, and sideburns.
import { box, cord, egg, frame, loft, mirror, shell, smax, smin, smooth, union } from '../sdf.js';
import { ARM } from '../../../game/js/anim/skeleton.js';
import { flesh } from './skin.js';
import { bare, headLight } from './head.js';
import { clear } from './make.js';
import { neckHole, neckline, trunk } from './tops.js';
import { trousers } from './bottoms.js';
import { cut } from './hair.js';
import { duoTops } from './duo.js';

const oxfordSolid = duoTops.find((q) => q.name === 'oxford').solid;

// ---- tank: fitted sleeveless scoop-neck tank top (Amy, Ivy)
const tankTrunk = trunk([
    [0.76, 0.088, 0.104, 0.132, 2.5],
    [0.86, 0.084, 0.095, 0.125, 2.5],
    [0.95, 0.078, 0.082, 0.108, 2.5, 0.002],
    [1.04, 0.085, 0.08, 0.112, 2.5, 0.002],
    [1.14, 0.086, 0.084, 0.116, 2.4, -0.002],
    [1.2, 0.077, 0.08, 0.108, 2.3, -0.006],
    [1.24, 0.064, 0.071, 0.095, 2.2, -0.011],
    [1.275, 0.053, 0.058, 0.082, 2.1, -0.015],
    [1.31, 0.036, 0.042, 0.068, 2.0, -0.018],
  ]),
  tankBase = clear(
    tankTrunk,
    (x, y, z) => (Math.abs(x) > 0.13 ? 1 : smax(flesh(x, y, z), neckHole(x, z), 0.004)),
    0.0065,
  ),
  // scoop neck in front, gentle curve in back
  scoopCut = (x, y, z) => {
    const front = z > -0.012,
      rx = front ? 0.062 : 0.056,
      yc = front ? 1.275 : 1.285,
      ry = front ? 0.105 : 0.055;
    return 1 - Math.hypot(x / rx, (y - yc) / ry);
  },
  // smooth armhole cuts so shoulders/arms stay bare while straps sit cleanly over the collarbone
  armCut = (x, y, z) => {
    const ax = Math.abs(x),
      edge = 0.092 + 0.045 * smooth(1.24, 1.1, y) + 0.012 * smooth(0.02, -0.04, z);
    return ax - edge - 0.06 * smooth(1.1, 1.04, y);
  },
  tankHem = (x, y) => 0.862 - y,
  tankShell = shell(tankBase, 0.0075, [{ f: tankHem, deep: 0.028 }]),
  tankF = (x, y, z) => {
    if (Math.abs(x) > 0.165) return 0.05;
    let d = smax(tankShell(x, y, z), y - 1.298, 0.004);
    d = smax(d, scoopCut(x, y, z) * 0.055, 0.005);
    d = smax(d, armCut(x, y, z), 0.006);
    if (y > 1.22) d = smax(d, neckHole(x, z), 0.003);
    return d;
  },
  tankTrim = (x, y, z) =>
    Math.min(
      Math.abs(scoopCut(x, y, z) * 0.055) - 0.007,
      Math.abs(armCut(x, y, z)) - 0.0065,
    );

export const extendedTops = [
  {
    name: 'tank',
    f: tankF,
    solid: tankBase,
    nf: tankBase,
    mixN: (x, y, z) => (tankBase(x, y, z) < -0.003 ? 0 : 0.85),
    box: [
      [-0.17, 0.79, -0.14],
      [0.17, 1.32, 0.14],
    ],
    cell: 0.0042,
    tris: 2400,
    weight: (x, y, z) => (Math.abs(scoopCut(x, y, z)) < 0.14 || Math.abs(armCut(x, y, z)) < 0.01 ? 6 : 1),
    bind: { kind: 'cloth', hem: 0.2 },
    cover: (x, y, z, b) =>
      b.slot === 'skin' &&
      Math.abs(x) < 0.135 &&
      y > 0.85 &&
      y < 1.26 &&
      scoopCut(x, y, z) < -0.06 &&
      armCut(x, y, z) < -0.01 &&
      tankBase(x, y, z) < -0.005,
    areas: [{ id: 'trim', f: tankTrim }],
  },
];

// ---- shorts: knee-length relaxed athletic/casual shorts (Sam)
const shortsHem = (x, y) => 0.455 - y,
  shortsG = trousers({
    deep: 0.014,
    rows: [
      [0.94, 0.088, 0.098, 0.075, 0.072],
      [0.84, 0.096, 0.106, 0.088, 0.074],
      [0.7, 0.098, 0.104, 0.098, 0.074],
      [0.56, 0.096, 0.102, 0.1, 0.074],
      [0.43, 0.098, 0.104, 0.102, 0.076],
      [0.0, 0.098, 0.104, 0.102, 0.076],
    ],
    hem: shortsHem,
    rolls: [],
  });

// ---- kneeskirt: clean A-line skirt ending at the knee (Amy)
const ksRows = [
    [0.47, 0.19, 0.195, 0.232, 2.3],
    [0.64, 0.172, 0.178, 0.214, 2.3],
    [0.8, 0.145, 0.15, 0.185, 2.3],
    [0.91, 0.114, 0.118, 0.148, 2.3],
    [0.965, 0.098, 0.104, 0.132, 2.3],
  ],
  ksLoft = loft({
    a: [0, 0.47, 0],
    b: [0, 0.965, 0],
    rows: ksRows.map(([y, a, b, s, q = 2.3]) => [(y - 0.47) / (0.965 - 0.47), a, b, s, s, q, 0]),
    ends: [0.004, 0.006],
  }),
  ksF = (x, y, z) => ksLoft(x, y, z) - 0.004 * smooth(0.85, 0.47, y) * Math.cos(Math.atan2(x, z) * 7 + 0.4);

export const extendedBottoms = [
  {
    name: 'shorts',
    f: shortsG.f,
    solid: shortsG.solid,
    brush: shortsG.brush,
    nf: shortsG.plain,
    mixN: (x, y, z) => (shortsG.solid(x, y, z) < -0.004 || y < 0.48 ? 0 : 0.8),
    box: [
      [-0.25, 0.43, -0.18],
      [0.25, 0.98, 0.18],
    ],
    cell: 0.0048,
    tris: 2100,
    weight: (x, y) => (y < 0.47 ? 10 : 1),
    bind: { kind: 'cloth', cuff: 0.05 },
    cover: (x, y, z, b) =>
      b.slot === 'skin' && Math.abs(x) < 0.24 && y > 0.49 && y < 0.93 && shortsG.solid(x, y, z) < -0.0055,
    areas: [
      {
        id: 'seam',
        f: (x, y, z) => Math.max(Math.abs(z + 0.004) - 0.0045, 0.14 - Math.abs(x), y - 0.9, 0.47 - y),
      },
    ],
  },
  {
    name: 'kneeskirt',
    f: ksF,
    box: [
      [-0.27, 0.45, -0.24],
      [0.27, 0.985, 0.24],
    ],
    cell: 0.0062,
    tris: 1600,
    weld: 0.0012,
    weight: (x, y) => (y < 0.485 ? 8 : 4),
    aoR: 0.04,
    cover: (x, y, z, b) => b.slot === 'skin' && y > 0.5 && y < 0.94 && Math.abs(x) < 0.26,
    bind: { kind: 'cloth', skirt: 1, hem: 0.35, hemTop: 0.82, hemLow: 0.47 },
    areas: [{ id: 'seam', f: (x, y) => Math.abs(y - 0.485) - 0.005 }],
  },
];

// ---- sandal: open flat/platform sandal with bare foot visible on top (Kat, Amy)
const S0 = -0.095,
  S1 = 0.215,
  su = (z) => (z - S0) / (S1 - S0),
  sandalSlab = loft({
    a: [0.085, 0, S0],
    b: [0.092, 0, S1],
    front: [0, 1, 0],
    rows: [
      [-0.095, 0.5, 0.5, 0.032, 0.03, 4],
      [-0.06, 0.5, 0.5, 0.04, 0.036, 4],
      [0.0, 0.5, 0.5, 0.04, 0.034, 4],
      [0.06, 0.5, 0.5, 0.046, 0.039, 4],
      [0.125, 0.5, 0.5, 0.052, 0.047, 4],
      [0.175, 0.5, 0.5, 0.048, 0.044, 4],
      [0.215, 0.5, 0.5, 0.032, 0.031, 4],
    ].map(([z, ...r]) => [su(z), ...r]),
    ends: [0.02, 0.035],
  }),
  sandalSole = (x, y, z) => smax(smax(sandalSlab(x, 0, z), y - 0.022, 0.003), -y, 0.003),
  // forefoot strap across the ball of the foot, plus an instep strap
  foreStrap = (x, y, z) =>
    smax(
      smax(flesh(x, y, z) - 0.0065, -flesh(x, y, z) + 0.0005, 0.001),
      Math.max(Math.abs(z - 0.09) - 0.02, 0.018 - y, y - 0.062),
      0.003,
    ),
  instepStrap = (x, y, z) =>
    smax(
      smax(flesh(x, y, z) - 0.006, -flesh(x, y, z) + 0.0005, 0.001),
      Math.max(Math.abs(z - 0.005) - 0.015, 0.022 - y, y - 0.092),
      0.003,
    ),
  sandalF = (x, y, z) => smin(sandalSole(x, y, z), Math.min(foreStrap(x, y, z), instepStrap(x, y, z)), 0.002);

export const extendedShoes = [
  {
    name: 'sandal',
    cover: (x, y) => y < 0.014,
    f: mirror(sandalF),
    box: [
      [-0.17, -0.01, -0.12],
      [0.17, 0.11, 0.23],
    ],
    cell: 0.0032,
    tris: 1500,
    bind: { kind: 'cloth', foot: 0.12 },
    aoR: 0.02,
    areas: [
      { id: 'sole', f: mirror((x, y, z) => Math.max(sandalSole(x, y, z) - 0.001, y - 0.015)) },
      { id: 'strap', f: mirror((x, y, z) => Math.min(foreStrap(x, y, z), instepStrap(x, y, z)) - 0.0015) },
    ],
  },
];

// ---- glasses-sunnies: sporty rectangular sunglasses with filled tinted/mirrored lenses (Scott)
const EX = 0.0405,
  SY = 1.4665,
  SW = 0.0365,
  SH = 0.0225,
  scurve = (x) => 0.1185 - 2.5 * x * x,
  sring = (x, Y) => {
    const v = (Y - SY) / SH,
      u = (x - EX) / (SW * (1 + 0.07 * v)),
      k = Math.pow(Math.pow(Math.abs(u), 4.5) + Math.pow(Math.abs(v), 4.5), 1 / 4.5);
    return (k - 1) * Math.min(SW, SH);
  },
  srim = (x, Y, z) => {
    const d = sring(x, Y),
      t = 0.0029 + 0.0016 * Math.max(0, (Y - SY) / SH);
    return Math.max(Math.hypot(d, (z - scurve(x)) * 0.85) - t, -0.02);
  },
  slens = (x, Y, z) => smax(sring(x, Y) - 0.001, Math.abs(z - scurve(x) + 0.0005) - 0.0022, 0.0012),
  sex = EX + SW,
  shy = SY + SH * 0.42,
  sarm = union(
    0.003,
    cord(
      [
        [sex, shy, scurve(sex), 0.0035],
        [0.099, shy + 0.001, scurve(sex) - 0.012, 0.0032],
        [0.1065, shy - 0.004, -0.004, 0.0029],
      ],
      0,
      8,
    ),
  ),
  snose = cord(
    [
      [0, SY + SH * 0.36, scurve(0) + 0.0018, 0.0028],
      [EX - SW, SY + SH * 0.28, scurve(EX - SW), 0.0029],
    ],
    0,
    6,
  ),
  sunniesF = mirror((x, Y, z) =>
    Math.min(slens(x, Y, z), smin(smin(srim(x, Y, z), sarm(x, Y, z), 0.002), snose(x, Y, z), 0.002)),
  );

// ---- beard-sideburns: prominent curved sideburns running from temple/cap down in front of the ears onto the cheek (Luke)
const sideburnZone = (x, y, z) => {
  const X = Math.abs(x),
    // starts neat at the temple and curves smoothly forward onto the lower cheek
    fwd = 0.048 + 0.024 * smooth(1.47, 1.405, y),
    back = 0.004 + 0.012 * smooth(1.42, 1.385, y);
  return Math.max(
    0.056 - X, // leaves front cheeks, mouth, and chin clean
    X - 0.114,
    y - 1.525, // connects seamlessly up under the cap/hairline
    1.385 - y,
    back - z,
    z - fwd,
  );
};

export const extendedFace = [
  {
    name: 'glasses-sunnies',
    f: sunniesF,
    box: [
      [-0.118, 1.42, -0.02],
      [0.118, 1.52, 0.132],
    ],
    cell: 0.0019,
    tris: 1900,
    aoMin: 1,
    bind: { kind: 'head' },
    areas: [
      {
        id: 'glint',
        f: mirror((x, y, z) => {
          const u = (x - EX) / SW,
            v = (y - SY) / SH;
          return Math.max(slens(x, y, z) - 0.001, Math.abs(u - v * 0.65 - 0.25) - 0.22, 0.08 - z);
        }),
      },
      { id: 'lens', f: mirror((x, y, z) => slens(x, y, z) - 0.0005) },
    ],
  },
  {
    name: 'beard-sideburns',
    f: (x, y, z) => {
      const s = bare(x, y, z);
      return smax(smax(s - 0.0052, sideburnZone(x, y, z), 0.0045), -s - 0.004, 0.001);
    },
    box: [
      [-0.12, 1.365, -0.01],
      [0.12, 1.535, 0.095],
    ],
    cell: 0.0022,
    tris: 750,
    aoMin: 0.7,
    nf: headLight,
    mixN: () => 0.6,
    bind: { kind: 'head' },
  },
];

// ---- tie & badge: crisp necktie (Harry floral tie, Robert solid navy tie) + small black chest badge (Harry)
const shirtFrontZ = (x, y) => {
    // trace the outer surface of oxford.solid so tie & badge sit cleanly outside button-down and inner suit shirts
    let z = 0.24;
    for (let k = 0; k < 55; k++) {
      const d = oxfordSolid(x, y, z);
      if (d < 2e-4) break;
      z -= d * 0.7;
    }
    return z + 0.004;
  },
  tieHalfW = (y) => {
    if (y > 1.21) return 0.015 + 0.008 * smooth(1.21, 1.242, y); // knot
    if (y < 0.945) return Math.max(0.003, 0.03 * ((y - 0.905) / 0.04)); // pointed tip
    return 0.014 + 0.016 * smooth(1.21, 0.945, y); // blade widens cleanly down chest
  },
  tieF = (x, y, z) => {
    if (y < 0.89 || y > 1.26 || Math.abs(x) > 0.05) return 0.05;
    const w = tieHalfW(y),
      zf = shirtFrontZ(0, y),
      // deep enough on the back (-0.014) to sit flush against both oxford and thinner chore-in without floating
      zFront = zf + (y > 1.208 ? 0.009 : 0.006),
      zBack = zf - 0.015;
    return smax(
      Math.max(Math.abs(x) - w, y - 1.248, 0.905 - y),
      Math.max(z - zFront, zBack - z),
      0.0022,
    );
  },
  // scattered floral dots along the tie (colored pink/white for Harry, set to main color for Robert's solid tie)
  tieFlowers = [
    [-0.005, 1.185],
    [0.007, 1.155],
    [-0.008, 1.125],
    [0.009, 1.095],
    [-0.006, 1.06],
    [0.01, 1.03],
    [-0.012, 0.995],
    [0.006, 0.965],
    [-0.004, 0.935],
  ],
  tiePetals = [
    [0.006, 1.195],
    [-0.006, 1.16],
    [0.005, 1.118],
    [-0.01, 1.08],
    [0.008, 1.05],
    [-0.009, 1.018],
    [0.012, 0.985],
    [-0.007, 0.955],
  ],
  dotsAt = (pts, r) => (x, y) => {
    let m = 1;
    for (const [px, py] of pts) m = Math.min(m, Math.hypot(x - px, y - py) - r);
    return m;
  },
  badgePos = [0.072, 1.125, shirtFrontZ(0.072, 1.125) + 0.002],
  badgeAx = frame([0.24, 0.06, 0.97], [0, 1, -0.06]),
  badgeF = box(badgePos, [0.029, 0.012, 0.0055], 0.0012, badgeAx);

export const extendedExtras = [
  {
    name: 'tie',
    f: tieF,
    box: [
      [-0.048, 0.895, 0.04],
      [0.048, 1.26, 0.18],
    ],
    cell: 0.0024,
    tris: 850,
    aoMin: 0.85,
    bind: { kind: 'cloth', hem: 0.12 },
    areas: [
      { id: 'knot', f: (x, y) => 1.208 - y },
      { id: 'flower', f: dotsAt(tieFlowers, 0.0075) },
      { id: 'petal', f: dotsAt(tiePetals, 0.0052) },
    ],
  },
  {
    name: 'badge',
    f: badgeF,
    box: [
      [0.028, 1.1, 0.07],
      [0.12, 1.155, 0.17],
    ],
    cell: 0.002,
    tris: 160,
    aoMin: 0.9,
    bind: { kind: 'cloth' },
    areas: [
      {
        id: 'text',
        f: (x, y) =>
          Math.max(
            Math.abs(x - badgePos[0]) - 0.018,
            Math.min(Math.abs(y - (badgePos[1] + 0.0035)) - 0.0016, Math.abs(y - (badgePos[1] - 0.003)) - 0.0014),
          ),
      },
    ],
  },
];

// ---- pixie: short platinum-blonde pixie cut with side-swept feathery bangs and tapered nape (Kat)
const pixie = cut('pixie', {
  nape: true,
  edge: [
    [-180, 1.385],
    [-155, 1.385],
    [-130, 1.405],
    [-112, 1.448],
    [-98, 1.472],
    [-86, 1.468],
    [-76, 1.442],
    [-64, 1.456],
    [-48, 1.498],
    [-32, 1.505],
    [-16, 1.512],
    [0, 1.518],
    [18, 1.535],
    [34, 1.522],
    [50, 1.498],
    [64, 1.458],
    [76, 1.442],
    [86, 1.468],
    [98, 1.472],
    [112, 1.448],
    [130, 1.405],
    [155, 1.385],
    [180, 1.385],
  ],
  lift: (e, y) => 0.006 + 0.014 * smooth(0, 0.03, e) + 0.02 * smooth(1.52, 1.61, y),
  join: 0.0038,
  lock: { ridge: 0.16, n: 14 },
  locks: [
    // sweeping side-parted bangs across the forehead from left (+x) to right (-x)
    [
      [34, 68, 0.022, 0.02, 0.012],
      [12, 50, 0.034, 0.028, 0.015],
      [-14, 34, 0.034, 0.026, 0.013],
      [-38, 16, 0.028, 0.002, 0.003],
    ],
    [
      [26, 72, 0.022, 0.02, 0.012],
      [-2, 54, 0.036, 0.028, 0.015],
      [-28, 36, 0.034, 0.024, 0.013],
      [-52, 14, 0.026, 0.002, 0.003],
    ],
    [
      [10, 74, 0.02, 0.018, 0.011],
      [-22, 54, 0.034, 0.026, 0.014],
      [-46, 30, 0.03, 0.022, 0.012],
      [-62, 4, 0.024, 0.002, 0.003],
    ],
    // softer shorter sweep on the parted left side
    [
      [42, 64, 0.02, 0.018, 0.011],
      [54, 40, 0.03, 0.024, 0.013],
      [62, 16, 0.026, 0.018, 0.01],
      [66, -2, 0.02, 0.002, 0.003],
    ],
    // wispy tapered sides tucking around ears
    ...[1, -1].map((s) => [
      [s * 72, 46, 0.016, 0.018, 0.01],
      [s * 80, 22, 0.022, 0.018, 0.01],
      [s * 82, 2, 0.018, 0.012, 0.008],
      [s * 80, -10, 0.014, 0.002, 0.003],
    ]),
    // neat rounded back tapering into nape
    ...[1, -1].map((s) => [
      [s * 114, 46, 0.018, 0.022, 0.012],
      [s * 124, 18, 0.028, 0.026, 0.013],
      [s * 134, -6, 0.022, 0.016, 0.01],
      [s * 138, -22, 0.016, 0.002, 0.003],
    ]),
    ...[0.038, -0.038].map((x) => [
      [x, 1.53, -0.126, 0.032, 0.012, 1],
      [x * 1.02, 1.46, -0.128, 0.032, 0.014, 1],
      [x * 0.85, 1.4, -0.106, 0.022, 0.01, 1],
      [x * 0.9, 1.365, -0.092, 0.002, 0.003, 1],
    ]),
  ],
  top: [
    [
      [155, 66, 0.02, 0.024, 0.013],
      [96, 80, 0.036, 0.036, 0.018],
      [36, 70, 0.04, 0.034, 0.016],
      [8, 52, 0.03, 0.003, 0.004],
    ],
    [
      [-155, 66, 0.02, 0.024, 0.013],
      [-92, 78, 0.038, 0.036, 0.018],
      [-28, 66, 0.04, 0.034, 0.016],
      [-18, 44, 0.028, 0.003, 0.004],
    ],
  ],
  shine: [
    [0, 0.2, 0.65, 0.35],
    [1, 0.2, 0.65, 0.35],
  ],
});

// ---- shortcrop: neat modern short crop with tapered sides, clean nape, and slightly brushed-up top (Jon)
const shortcrop = cut('shortcrop', {
  nape: false,
  edge: [
    [-180, 1.415],
    [-150, 1.42],
    [-125, 1.445],
    [-108, 1.485],
    [-92, 1.5],
    [-76, 1.472],
    [-64, 1.488],
    [-52, 1.525],
    [-34, 1.545],
    [-16, 1.552],
    [0, 1.555],
    [16, 1.552],
    [34, 1.545],
    [52, 1.525],
    [64, 1.488],
    [76, 1.472],
    [92, 1.5],
    [108, 1.485],
    [125, 1.445],
    [150, 1.42],
    [180, 1.415],
  ],
  lift: (e, y) => 0.005 + 0.009 * smooth(0, 0.03, e) + 0.018 * smooth(1.54, 1.62, y),
  join: 0.004,
  lock: { ridge: 0.14, n: 12 },
  locks: [
    // subtle brushed-up front quiff swept gently from left to right
    [
      [26, 62, 0.02, 0.016, 0.011],
      [6, 56, 0.028, 0.022, 0.014],
      [-18, 52, 0.026, 0.018, 0.012],
      [-36, 46, 0.02, 0.002, 0.003],
    ],
    [
      [16, 68, 0.02, 0.018, 0.011],
      [-8, 62, 0.028, 0.022, 0.013],
      [-30, 56, 0.024, 0.016, 0.011],
      [-46, 44, 0.018, 0.002, 0.003],
    ],
    [
      [34, 58, 0.018, 0.016, 0.01],
      [44, 46, 0.022, 0.016, 0.01],
      [54, 34, 0.018, 0.002, 0.003],
    ],
  ],
  top: [
    [
      [145, 68, 0.018, 0.02, 0.012],
      [84, 80, 0.03, 0.03, 0.016],
      [22, 70, 0.032, 0.026, 0.015],
      [-8, 54, 0.024, 0.003, 0.004],
    ],
    [
      [-145, 68, 0.018, 0.02, 0.012],
      [-84, 78, 0.03, 0.03, 0.016],
      [-26, 66, 0.03, 0.024, 0.014],
      [-34, 48, 0.022, 0.003, 0.004],
    ],
  ],
  shine: [
    [0, 0.25, 0.65, 0.3],
    [1, 0.25, 0.65, 0.3],
  ],
});

// ---- backflow: wavy hair pushed behind the ears and flowing out the back of a cap, leaving ears & sideburns clear (Luke)
const backflow = cut('backflow', {
  nape: true,
  edge: [
    [-180, 1.365],
    [-150, 1.37],
    [-125, 1.395],
    [-108, 1.445],
    [-95, 1.495],
    [-76, 1.505],
    [-58, 1.525],
    [-34, 1.54],
    [0, 1.545],
    [34, 1.54],
    [58, 1.525],
    [76, 1.505],
    [95, 1.495],
    [108, 1.445],
    [125, 1.395],
    [150, 1.37],
    [180, 1.365],
  ],
  lift: (e, y) => 0.006 + 0.012 * smooth(0, 0.03, e) + 0.012 * smooth(1.52, 1.6, y),
  join: 0.004,
  lock: { ridge: 0.16, n: 14 },
  locks: [
    // wavy locks strictly BEHIND the ears, flaring out cleanly from under a cap
    ...[1, -1].map((s) => [
      [s * 108, 34, 0.018, 0.022, 0.012],
      [s * 114, 10, 0.03, 0.028, 0.015],
      [s * 122, -16, 0.034, 0.026, 0.014],
      [s * 128, -36, 0.03, 0.003, 0.004],
    ]),
    ...[1, -1].map((s) => [
      [s * 126, 36, 0.02, 0.024, 0.013],
      [s * 134, 8, 0.034, 0.032, 0.016],
      [s * 142, -18, 0.038, 0.03, 0.015],
      [s * 148, -40, 0.032, 0.003, 0.004],
    ]),
    // full wavy curls sticking out the back and flaring slightly behind the neck
    ...[0.085, 0.042, 0, -0.042, -0.085].map((x, idx) => [
      [x, 1.515, -0.122, 0.032, 0.014, 1],
      [x * 1.15, 1.445, -0.145 - (idx % 2) * 0.008, 0.036, 0.018, 1],
      [x * 1.24, 1.38, -0.158 + (idx % 2) * 0.01, 0.034, 0.016, 1],
      [x * 1.18, 1.328, -0.146, 0.004, 0.005, 1],
    ]),
  ],
  top: [
    [
      [150, 62, 0.018, 0.02, 0.012],
      [90, 74, 0.028, 0.028, 0.014],
      [25, 64, 0.028, 0.024, 0.013],
      [0, 48, 0.02, 0.003, 0.004],
    ],
    [
      [-150, 62, 0.018, 0.02, 0.012],
      [-90, 74, 0.028, 0.028, 0.014],
      [-25, 64, 0.028, 0.024, 0.013],
      [0, 48, 0.02, 0.003, 0.004],
    ],
  ],
  shine: [
    [0, 0.2, 0.65, 0.35],
    [1, 0.2, 0.65, 0.35],
  ],
});

export const extendedHair = [pixie, shortcrop, backflow];
void ARM;
void neckline;
