// Extended family wardrobe pieces: sleeveless tank top, knee-length shorts and skirt, open sandals,
// sporty sunglasses with filled lenses, necktie (solid or floral), chest badge, short pixie hair, and sideburns.
import { box, cord, egg, frame, loft, mirror, shell, smax, smin, smooth, union } from '../sdf.js';
import { ARM } from '../../../game/js/anim/skeleton.js';
import { flesh } from './skin.js';
import { bare } from './head.js';
import { clear } from './make.js';
import { neckHole, neckline, trunk } from './tops.js';
import { trousers } from './bottoms.js';
import { cut, lock } from './hair.js';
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
  tankTrim = (x, y, z) => Math.min(Math.abs(scoopCut(x, y, z) * 0.055) - 0.007, Math.abs(armCut(x, y, z)) - 0.0065);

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

// ---- beard-sideburns: short and narrow, from the hair under the band down the front of the ear (Luke). It is lit like the hair, so that the
// two are one
const sideburnZone = (x, y, z) => {
  const k = smooth(1.5, 1.432, y),
    mid = 0.022 + 0.004 * k,
    half = 0.0155 - 0.006 * k;
  // the lower end runs down a little towards the ear
  return Math.max(0.056 - Math.abs(x), Math.abs(z - mid) - half, y - 1.522, 1.43 + 0.5 * (z - 0.02) - y);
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
      return smax(smax(s - 0.0048, sideburnZone(x, y, z), 0.004), -s - 0.004, 0.001);
    },
    box: [
      [-0.12, 1.42, -0.01],
      [0.12, 1.535, 0.06],
    ],
    cell: 0.002,
    tris: 400,
    aoMin: 0.94,
    nf: egg([0, 1.47, -0.01], [0.125, 0.15, 0.14]),
    mixN: () => 0.5,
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
    return smax(Math.max(Math.abs(x) - w, y - 1.248, 0.905 - y), Math.max(z - zFront, zBack - z), 0.0022);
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

// ---- pixie: a cropped platinum pixie (Kat). Flat and close at the sides and the nape; on the crown separate pointed strands, and a long
// fringe swept from the parting on their left over to the right, every strand ending in a point with forehead between them
const wisp = (lon, lat, end, w = 0.012) => [
    [lon, lat, 0.005, w * 0.8, 0.006],
    [lon + (end[0] - lon) * 0.5, lat + (end[1] - lat) * 0.5, 0.009, w, 0.007],
    [end[0], end[1], end[2] ?? 0.01, 0.001, 0.002],
  ],
  pixieLocks = [
    // the fringe, the shortest strand first
    [
      [34, 60, 0.012, 0.012, 0.008],
      [19, 45, 0.021, 0.016, 0.009],
      [1, 33, 0.021, 0.012, 0.008],
      [-18, 17, 0.022, 0.001, 0.002],
    ],
    [
      [31, 66, 0.013, 0.015, 0.009],
      [6, 50, 0.025, 0.022, 0.011],
      [-22, 31, 0.025, 0.017, 0.01],
      [-42, 2, 0.023, 0.001, 0.002],
    ],
    [
      [26, 72, 0.013, 0.016, 0.009],
      [-8, 57, 0.028, 0.024, 0.012],
      [-38, 35, 0.027, 0.019, 0.011],
      [-58, -6, 0.022, 0.001, 0.002],
    ],
    [
      [8, 77, 0.013, 0.015, 0.009],
      [-32, 58, 0.025, 0.021, 0.011],
      [-59, 32, 0.022, 0.017, 0.0095],
      [-70, -3, 0.016, 0.001, 0.002],
    ],
    // the short side of the parting
    [
      [40, 64, 0.012, 0.015, 0.009],
      [50, 47, 0.02, 0.021, 0.0105],
      [60, 28, 0.018, 0.015, 0.009],
      [62, 6, 0.016, 0.001, 0.002],
    ],
    // from the crown down over each side: long flat pieces, their points at different heights
    ...[1, -1].flatMap((s) => [
      [
        [s * 74, 62, 0.01, 0.015, 0.008],
        [s * 78, 44, 0.014, 0.02, 0.009],
        [s * 84, 26, 0.012, 0.013, 0.008],
        [s * 86, 8 + s * 3, 0.013, 0.001, 0.002],
      ],
      [
        [s * 100, 60, 0.01, 0.015, 0.008],
        [s * 106, 42, 0.015, 0.021, 0.0095],
        [s * 114, 24, 0.013, 0.014, 0.008],
        [s * 120, 7 - s * 3, 0.016, 0.001, 0.002],
      ],
      [
        [s * 138, 58, 0.01, 0.016, 0.008],
        [s * 142, 38, 0.017, 0.022, 0.01],
        [s * 150, 18, 0.015, 0.015, 0.009],
        [s * 154, -1 + s * 3, 0.018, 0.001, 0.002],
      ],
    ]),
    [
      [178, 54, 0.01, 0.016, 0.008],
      [180, 34, 0.018, 0.022, 0.01],
      [178, 14, 0.015, 0.015, 0.009],
      [175, -7, 0.018, 0.001, 0.002],
    ],
    // in front of each ear, over it and behind it, all lying flat
    ...[1, -1].flatMap((s) => [
      wisp(s * 72, 30, [s * 75, -10, 0.007]),
      wisp(s * 88, 34, [s * 100, 6, 0.012], 0.015),
      wisp(s * 112, 26, [s * 120, -10, 0.011], 0.017),
      wisp(s * 134, 14, [s * 139, -26, 0.01], 0.017),
    ]),
    // the nape
    ...[0.032, -0.03].map((x) => [
      [x, 1.5, -0.13, 0.018, 0.005, 1],
      [x * 0.95, 1.43, -0.113, 0.019, 0.007, 1],
      [x * 0.75, 1.372, -0.072, 0.001, 0.002, 1],
    ]),
  ],
  pixieTop = [
    // the crown: strands that part from each other and lift off at the tips
    [
      [178, 64, 0.01, 0.014, 0.009],
      [120, 84, 0.022, 0.022, 0.012],
      [44, 74, 0.032, 0.017, 0.01],
      [32, 58, 0.047, 0.001, 0.002],
    ],
    [
      [-150, 70, 0.01, 0.014, 0.009],
      [-60, 84, 0.024, 0.022, 0.012],
      [-16, 70, 0.036, 0.017, 0.01],
      [-22, 54, 0.05, 0.001, 0.002],
    ],
    [
      [-140, 58, 0.01, 0.014, 0.009],
      [-92, 68, 0.021, 0.021, 0.011],
      [-60, 58, 0.03, 0.016, 0.01],
      [-58, 42, 0.043, 0.001, 0.002],
    ],
    [
      [140, 60, 0.01, 0.014, 0.009],
      [92, 66, 0.019, 0.02, 0.011],
      [66, 56, 0.026, 0.015, 0.01],
      [66, 40, 0.037, 0.001, 0.002],
    ],
    [
      [90, 82, 0.01, 0.014, 0.009],
      [150, 66, 0.022, 0.021, 0.011],
      [158, 46, 0.026, 0.016, 0.01],
      [156, 27, 0.034, 0.001, 0.002],
    ],
    [
      [-60, 86, 0.01, 0.014, 0.009],
      [-168, 68, 0.024, 0.021, 0.011],
      [-170, 46, 0.026, 0.017, 0.01],
      [-168, 24, 0.034, 0.001, 0.002],
    ],
    [
      [-96, 74, 0.01, 0.014, 0.009],
      [-124, 58, 0.021, 0.02, 0.011],
      [-130, 38, 0.022, 0.015, 0.009],
      [-128, 20, 0.031, 0.001, 0.002],
    ],
    [
      [96, 70, 0.01, 0.014, 0.009],
      [118, 54, 0.019, 0.019, 0.01],
      [122, 36, 0.02, 0.014, 0.009],
      [120, 19, 0.029, 0.001, 0.002],
    ],
  ],
  pixieHair = union(
    0,
    ...pixieLocks.slice(0, 12).map((p) => lock(p, { ridge: 0.3, n: 14 })),
    ...pixieTop.map((p) => lock(p, { ridge: 0.3, n: 14 })),
  ),
  pixie = cut('pixie', {
    nape: true,
    edge: [
      [-180, 1.392],
      [-155, 1.392],
      [-130, 1.415],
      [-112, 1.452],
      [-98, 1.476],
      [-86, 1.472],
      [-77, 1.455],
      [-66, 1.468],
      [-54, 1.512],
      [-40, 1.542],
      [-16, 1.556],
      [10, 1.562],
      [30, 1.56],
      [46, 1.542],
      [56, 1.51],
      [66, 1.468],
      [77, 1.455],
      [86, 1.472],
      [98, 1.476],
      [112, 1.452],
      [130, 1.415],
      [155, 1.392],
      [180, 1.392],
    ],
    lift: (e, y) => 0.0045 + 0.004 * smooth(0, 0.03, e) + 0.007 * smooth(1.53, 1.6, y),
    join: 0.0015,
    melt: 0.0015,
    lock: { ridge: 0.3, n: 14 },
    tris: 3400,
    flat: 0.4,
    locks: pixieLocks,
    top: pixieTop,
    shine: [
      [1, 0.2, 0.7, 0.3],
      [2, 0.2, 0.7, 0.3],
    ],
  });
// between the strands on the crown the darker roots show. A hat hides them with the rest of the crown
pixie.areas.push({ id: 'crownroot', f: (x, y, z) => Math.max(0.0018 - pixieHair(x, y, z), 1.592 - y) });

// ---- shortcrop: short back and sides, close to the skin, the top left a little longer: flat, square at the corners and
// brushed up at the front (Jon). The temples and the hair over the ears are the area 'root', for a touch of grey
const cropTop = (x, y, z) => {
    // round from above, square from the front
    const r = Math.hypot(x / 0.1055, (z + 0.014) / 0.1175);
    return ((r ** 4 + Math.abs((y - 1.53) / 0.099) ** 4) ** 0.25 - 1) * 0.09;
  },
  // where the short sides run into the top, without a step
  cropLine = (z) => 1.55 - 0.2 * Math.max(0, -0.02 - z),
  shortcrop = cut('shortcrop', {
    nape: false,
    edge: [
      [-180, 1.412],
      [-150, 1.418],
      [-125, 1.442],
      [-108, 1.472],
      [-94, 1.482],
      [-84, 1.474],
      [-77, 1.45],
      [-70, 1.45],
      [-62, 1.488],
      [-55, 1.528],
      [-47, 1.556],
      [-38, 1.567],
      [-20, 1.561],
      [0, 1.558],
      [20, 1.561],
      [38, 1.567],
      [47, 1.556],
      [55, 1.528],
      [62, 1.488],
      [70, 1.45],
      [77, 1.45],
      [84, 1.474],
      [94, 1.482],
      [108, 1.472],
      [125, 1.442],
      [150, 1.418],
      [180, 1.412],
    ],
    lift: (e, y, x, z) => 0.0035 + 0.005 * smooth(-0.01, 0.035, y - cropLine(z)),
    bell: (x, y, z) => cropTop(x, y, z) + 0.012 * smooth(0.04, 0, y - cropLine(z)),
    join: 0.003,
    melt: 0.008,
    lock: { ridge: 0.16, n: 12 },
    locks: [],
    top: [
      // the front, brushed up and over to one side
      [
        [30, 45, 0.004, 0.017, 0.009],
        [24, 53, 0.022, 0.022, 0.011],
        [16, 62, 0.027, 0.018, 0.01],
        [4, 73, 0.016, 0.002, 0.003],
      ],
      [
        [6, 44, 0.004, 0.017, 0.009],
        [0, 53, 0.024, 0.022, 0.011],
        [-12, 63, 0.024, 0.018, 0.01],
        [-30, 73, 0.016, 0.002, 0.003],
      ],
      [
        [-20, 45, 0.004, 0.016, 0.009],
        [-25, 53, 0.02, 0.02, 0.011],
        [-38, 61, 0.026, 0.016, 0.01],
        [-58, 68, 0.02, 0.002, 0.003],
      ],
    ],
  });
shortcrop.areas.unshift({
  id: 'root',
  f: (x, y, z) => Math.max(y - 1.542 - 0.25 * z + 1.3 * Math.max(0, -0.012 - z), z - 0.075, -0.062 - z),
});

// ---- backflow: made to be worn under a cap (Luke). It lies flat where the band sits, comes out from under it all the way round, runs behind
// the ear and falls in soft waves to the nape
const wave = (lon, out, [dl, low, flick], w = 0.024) => {
    // the band sits lower at the back
    const b = lon > 120 ? 4 : 0;
    return [
      [lon, 22 - b, -0.005, w * 0.8, 0.005],
      [lon + 2, 8 - b, 0.0005 - b * 0.0005, w, 0.007],
      [lon + 5, -8 - b, 0.0145 + out, w * 1.1, 0.012],
      [lon + 7, -25 - b, 0.012 + out, w, 0.0125],
      [lon + 8 + dl * 0.4, low + 9, flick * 0.62, w * 0.72, 0.011],
      [lon + 10 + dl, low, flick, 0.003, 0.004],
    ];
  },
  backflow = cut('backflow', {
    nape: true,
    edge: [
      [-180, 1.362],
      [-150, 1.366],
      [-125, 1.392],
      [-111, 1.436],
      [-100, 1.468],
      [-90, 1.474],
      [-82, 1.466],
      [-74, 1.468],
      [-66, 1.492],
      [-56, 1.516],
      [-40, 1.54],
      [0, 1.548],
      [40, 1.54],
      [56, 1.516],
      [66, 1.492],
      [74, 1.468],
      [82, 1.466],
      [90, 1.474],
      [100, 1.468],
      [111, 1.436],
      [125, 1.392],
      [150, 1.366],
      [180, 1.362],
    ],
    lift: (e, y) => 0.0045 - 0.0025 * smooth(1.5, 1.514, y) + 0.014 * smooth(1.565, 1.61, y),
    join: 0.004,
    lock: { ridge: 0.16, n: 14 },
    locks: [
      ...[1, -1].flatMap((s) =>
        [
          wave(108, 0, [-5, -44, 0.04], 0.02),
          wave(127, 0.003, [-7, -54, 0.062], 0.025),
          wave(149, 0.004, [6, -51, 0.067], 0.028),
        ].map((L) => L.map(([a, ...r]) => [s * a, ...r])),
      ),
      wave(172, 0.004, [-8, -55, 0.075], 0.03),
    ],
    top: [
      [
        [150, 62, 0.012, 0.02, 0.01],
        [90, 74, 0.022, 0.028, 0.013],
        [25, 64, 0.024, 0.024, 0.012],
        [0, 48, 0.018, 0.003, 0.004],
      ],
      [
        [-150, 62, 0.012, 0.02, 0.01],
        [-90, 74, 0.022, 0.028, 0.013],
        [-25, 64, 0.024, 0.024, 0.012],
        [0, 48, 0.018, 0.003, 0.004],
      ],
    ],
    shine: [
      [1, 0.3, 0.75, 0.3],
      [4, 0.3, 0.75, 0.3],
    ],
  });

export const extendedHair = [pixie, shortcrop, backflow];
void ARM;
void neckline;
