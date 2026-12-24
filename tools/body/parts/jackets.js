// Jackets worn open: each one is made together with the shirt that shows in it, so the two always fit.
import { blade, cord, egg, loft, mirror, shell, smax, smin, smooth, union } from '../sdf.js';
import { ARM } from '../../../game/js/anim/skeleton.js';
import { flesh } from './skin.js';
import { clear, panel } from './make.js';
import {
  armhole,
  armS,
  camp,
  frontAt,
  gape,
  HOOD,
  leafy,
  make,
  neckHole,
  neckline,
  onSleeve,
  onto,
  sleeve,
  trunk,
  ty,
} from './tops.js';
/** the tape down each front edge: on the outside only. open: the gap, w: how wide */
const tape = (g, open, w, top) => (x, y, z) =>
  Math.max(open(x, y, z) - w, 0.03 - z, y - top, -0.005 - g.solid(x, y, z));
const S = (s) => s / ARM.wrist;
/** what shows in the opening: a shirt without sleeves. vee: how low the neck stands open. leaf: a collar with points. more: a hood */
function innerTop({ rows, hem = 0.856, vee, leaf, more, add }) {
  const T = trunk(rows),
    solid = clear(T, (x, y, z) => smax(flesh(x, y, z), neckHole(x, z), 0.004), 0.005),
    edge = (x, y, z) => hem + 0.005 * Math.cos(Math.atan2(x, z) * 2 + 0.4) - y,
    f = shell(solid, 0.009, [{ f: edge, deep: 0.05 }]),
    ring = neckline(solid, leaf ? 0.0078 : 0.0068),
    points = leaf && leafy(solid),
    // the points lie in front; behind, the jacket's own collar covers it
    collar = leaf ? (x, y, z) => smin(smax(points(x, y, z), 0.026 - z, 0.004), ring(x, y, z), 0.003) : ring,
    // positive outside the open neck
    V = (x, y, z) => (vee ? Math.max(Math.abs(x) - Math.min((y - vee) * 0.62, 0.027), 0.01 - z) : 1),
    band = (x, y, z) => smax(collar(x, y, z), -V(x, y, z), 0.0015);
  return {
    solid,
    band,
    V,
    f: (x, y, z) => {
      if (Math.abs(x) > 0.2) return 0.05;
      let d = smax(f(x, y, z), y - 1.35, 0.004);
      if (y > 1.21) d = smax(d, Math.min(neckHole(x, z), y - 1.23), 0.003);
      d = smin(smax(d, -V(x, y, z), 0.002), band(x, y, z), 0.002);
      if (more) d = smin(d, more(x, y, z), 0.006);
      return add ? Math.min(d, add(x, y, z)) : d;
    },
  };
}
const TEE = [
    [0.76, 0.122, 0.131, 0.173, 2.8],
    [0.9, 0.112, 0.117, 0.162, 2.8],
    [1.0, 0.103, 0.102, 0.15, 2.8],
    [1.1, 0.097, 0.093, 0.138, 2.8],
    [1.16, 0.091, 0.089, 0.129, 2.6],
    [1.2, 0.081, 0.084, 0.119, 2.4, -0.004],
    [1.232, 0.066, 0.074, 0.1, 2.2, -0.01],
    [1.26, 0.056, 0.061, 0.076, 2.1, -0.015],
    [1.284, 0.049, 0.05, 0.057, 2, -0.018],
    [1.32, 0.018, 0.02, 0.02, 2, -0.018],
  ],
  buttons = (on, ys, x = 0.002, r = 0.0068) => union(0, ...ys.map((y) => egg(onto(on, x, y, 0.0006), [r, r, 0.0042])));
/**
 * One jacket is up to four pieces, so every edge is a real edge and needs no fine mesh anywhere else:
 * the jacket, `name-in` the shirt (only what can be seen of it), `name-co` the collar, `name-bits` buttons and pockets
 */
function outfit(name, g, inner, open, o) {
  const bind = { kind: 'cloth', hem: 0.28, sleeve: 0.25 },
    lined = (x, y, z) => z > 0.02 && open(x, y, z) < 0.004,
    out = [
      {
        name,
        f: g.f,
        brush: g.brush.map((l) => ({
          ...l,
          on: (x, y, z) => l.on?.(x, y, z) !== false && (z < 0 || open(x, y, z) > 0.012),
        })),
        solid: g.solid,
        collar: g.collar,
        // the skin in an open neck stays
        cover: (x, y, z, b) => g.cover(x, y, z, b) && !(b.slot === 'skin' && y > 1.05 && inner.V(x, y, z) < 0.016),
        nf: g.plain,
        mixN: (x, y, z) => (lined(x, y, z) || armS(x, y) > o.end || g.solid(x, y, z) < -0.004 ? 0 : 0.8),
        box: [
          [-0.5, 0.79, -0.22],
          [0.5, 1.36, 0.21],
        ],
        cell: 0.0046,
        tris: o.tris || 3800,
        weight: (x, y) => (y > 1.2 && Math.abs(x) < 0.09 ? 3 : 1),
        bind,
        strips: o.strips,
        areas: [
          ...(o.areas || []),
          // inside the front edge: the wrong side of the cloth
          {
            id: 'lining',
            cuts: [{ f: (x, y, z) => g.solid(x, y, z) + 0.0065, on: lined }],
            f: (x, y, z) => (lined(x, y, z) ? g.solid(x, y, z) + 0.0065 : 1),
          },
        ],
        ...(o.print && { print: o.print }),
      },
      {
        name: name + '-in',
        f: inner.f,
        nf: inner.solid,
        mixN: (x, y, z) =>
          inner.band(x, y, z) < 0.003 || inner.solid(x, y, z) < -0.003 || o.loose?.(x, y, z) ? 0 : 0.7,
        box: [
          [-0.2, 0.79, -0.21],
          [0.2, 1.38, 0.18],
        ],
        cell: 0.0036,
        tris: o.innerTris || 2700,
        weight: (x, y, z) => (y > 1.13 && z > 0 && Math.abs(x) < 0.075 ? 5 : y > 1.22 ? 2 : 1),
        hide: (x, y, z) =>
          y > (o.tuck ?? 0.915) &&
          !(z > 0 && open(x, y, z) < (y > 1.17 ? 0.03 : 0.014)) &&
          !(y > 1.22 && Math.hypot(x, z + 0.0165) < 0.079) &&
          !o.loose?.(x, y, z),
        bind,
        areas: o.inner,
        ...(o.print && { print: o.print }),
      },
      {
        name: name + '-co',
        f: g.collar,
        nf: g.plain,
        mixN: () => 0.35,
        box: [
          [-0.14, 0.99, -0.16],
          [0.14, 1.36, 0.17],
        ],
        cell: 0.0029,
        tris: 1500,
        bind,
        areas: [{ id: o.collarAs || 'lapel', f: () => -1 }, ...(o.collarAreas || [])],
      },
    ];
  if (o.bits)
    out.push({
      name: name + '-bits',
      f: o.bits.f,
      nf: g.plain,
      mixN: () => 0.5,
      box: [
        [-0.16, 0.85, 0.05],
        [0.16, 1.24, 0.2],
      ],
      cell: 0.0024,
      tris: o.bits.tris,
      bind,
      areas: o.bits.areas,
    });
  return out;
}
const tuckedInk = [
    [
      [S(0.21), 130, 0.02, 0.013],
      [S(0.235), 80, 0.03, 0.013],
      [S(0.225), 30, 0.02, 0],
    ],
    [
      [S(0.34), 150, 0.02, 0],
      [S(0.365), 95, 0.034, 0.014],
      [S(0.355), 35, 0.02, 0],
    ],
  ],
  sideFold = (h = 0.012) => [
    {
      p: [
        [ty(1.15), -72, 0.02, 0.003],
        [ty(1.03), -66, 0.045, h],
        [ty(0.92), -60, 0.05, h],
      ],
      lean: [1, 0, 0],
    },
    {
      p: [
        [ty(1.08), 150, 0.02, 0.003],
        [ty(1.0), 158, 0.045, h],
        [ty(0.9), 165, 0.05, h],
      ],
      lean: [1, 0, 0],
    },
  ],
  bodyInk = [
    {
      p: [
        [ty(1.13), -76, 0.02, 0.013],
        [ty(1.08), -64, 0.036, 0.012],
        [ty(1.055), -50, 0.03, 0],
      ],
    },
    {
      p: [
        [ty(1.13), 76, 0.02, 0.013],
        [ty(1.075), 64, 0.036, 0.012],
        [ty(1.06), 52, 0.03, 0],
      ],
    },
    {
      p: [
        [ty(1.05), 150, 0.03, 0.002],
        [ty(0.98), 160, 0.05, 0.011],
        [ty(0.92), 164, 0.055, 0.014],
      ],
      lean: [1, 0, 0],
    },
  ];
// ---- chore: a square work jacket with three big pockets and turned-back cuffs, over a checked shirt left hanging out
const CGAP = gape(0.045, 0.07),
  checked = innerTop({ rows: TEE, hem: 0.836, vee: 1.2, leaf: true }),
  chore = make({
    apart: true,
    trunk: trunk([
      [0.76, 0.136, 0.146, 0.19, 2.9],
      [0.9, 0.13, 0.137, 0.182, 2.9],
      [1.0, 0.123, 0.124, 0.173, 2.9],
      [1.1, 0.116, 0.112, 0.16, 2.8],
      [1.16, 0.108, 0.106, 0.149, 2.6],
      [1.2, 0.096, 0.1, 0.137, 2.4, -0.004],
      [1.232, 0.079, 0.087, 0.114, 2.2, -0.01],
      [1.26, 0.064, 0.069, 0.084, 2.1, -0.015],
      [1.284, 0.054, 0.056, 0.063, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.04, 0.04, 0.026, 0.04],
        [0, 0.049, 0.05, 0.038, 0.051],
        [0.08, 0.057, 0.059, 0.044, 0.061],
        [0.2, 0.057, 0.059, 0.045, 0.062],
        [0.32, 0.056, 0.058, 0.0435, 0.06],
        [0.362, 0.055, 0.057, 0.043, 0.059],
        [0.368, 0.061, 0.063, 0.048, 0.065],
        [0.43, 0.062, 0.064, 0.049, 0.066],
        [0.475, 0.062, 0.064, 0.049, 0.066],
      ],
      [0.02, null],
    ),
    hem: 0.872,
    end: 0.428,
    wave: (a) => 0.004 * Math.cos(a * 2 + 0.4),
    open: CGAP,
    inner: checked,
    collar: camp(CGAP, {
      off: 0.0045,
      r: 0.08,
      up: 0.013,
      w: 0.0245,
      notch: [0.07, 1.199],
      tip: [0.096, 1.152],
      lapel: 0.02,
    }),
    tf: sideFold(0.01),
    ink: bodyInk,
    inkArm: [tuckedInk[0]],
  }),
  slot = (x0, y0, w, h) => (x, y, z) => {
    const a = Math.abs(x - x0),
      c = 0.3 * (w - a);
    return Math.max(a - w, y - y0 - h, y0 - h - y - Math.min(0, c - 0.012), 0.02 - z);
  },
  patches = union(
    0,
    slot(0.112, 0.968, 0.037, 0.043),
    slot(-0.108, 0.968, 0.037, 0.043),
    slot(0.098, 1.098, 0.026, 0.03),
  ),
  choreButtons = buttons(chore.solid, [1.12, 1.055, 0.99, 0.925], 0.086, 0.0088),
  shirtButtons = buttons(checked.solid, [1.184, 1.125, 1.066, 1.007, 0.948, 0.889]),
  CHECK = [-0.13, 0.13, 0.83, 1.27];
// ---- shell: a rain jacket with a tall collar that falls open, over a heavy hoodie whose hood lies outside
const SGAP = gape(0.04, 0.06),
  pullover = innerTop({
    rows: [
      [0.76, 0.124, 0.133, 0.175, 2.8],
      [0.855, 0.123, 0.13, 0.173, 2.8],
      [0.88, 0.122, 0.126, 0.171, 2.8],
      [1.0, 0.112, 0.109, 0.157, 2.8],
      [1.1, 0.103, 0.098, 0.144, 2.8],
      [1.16, 0.096, 0.094, 0.134, 2.6],
      [1.2, 0.086, 0.088, 0.123, 2.4, -0.004],
      [1.232, 0.07, 0.078, 0.104, 2.2, -0.01],
      [1.26, 0.058, 0.063, 0.078, 2.1, -0.015],
      [1.284, 0.05, 0.051, 0.058, 2, -0.018],
      [1.32, 0.018, 0.02, 0.02, 2, -0.018],
    ],
    hem: 0.832,
    more: HOOD,
  }),
  cords = mirror(
    cord(
      [
        [...onto(pullover.solid, 0.024, 1.19, 0.004), 0.0036],
        [...onto(pullover.solid, 0.027, 1.15, 0.0035), 0.0036],
        [...onto(pullover.solid, 0.026, 1.1, 0.0035), 0.0036],
        [...onto(pullover.solid, 0.028, 1.075, 0.0035), 0.0052],
        [...onto(pullover.solid, 0.028, 1.06, 0.0035), 0.0052],
      ],
      0,
      8,
    ),
  ),
  funnel = (on) => {
    const wing = mirror(
      blade(
        [
          [0.108, 1.243, -0.04, 0.008, 0.0045, 1],
          [0.112, 1.262, -0.008, 0.026, 0.006, 1],
          [0.103, 1.262, 0.03, 0.036, 0.0062, 1],
          [0.086, 1.241, 0.064, 0.038, 0.0062, 1],
          [...onto(on, 0.069, 1.196, 0.009), 0.03, 0.006],
          [...onto(on, 0.058, 1.15, 0.004), 0.014, 0.005],
          [...onto(on, 0.053, 1.115, 0.002), 0.002, 0.003],
        ],
        { from: [0, 1.22, -0.03], n: 34, ridge: 0 },
      ),
    );
    return wing;
  },
  shellJ = make({
    apart: true,
    trunk: trunk([
      [0.76, 0.138, 0.148, 0.192, 2.9],
      [0.9, 0.135, 0.143, 0.188, 2.9],
      [1.0, 0.13, 0.131, 0.18, 2.9],
      [1.1, 0.122, 0.118, 0.167, 2.8],
      [1.16, 0.113, 0.111, 0.153, 2.6],
      [1.2, 0.101, 0.104, 0.141, 2.4, -0.004],
      [1.232, 0.083, 0.091, 0.118, 2.2, -0.01],
      [1.26, 0.067, 0.072, 0.087, 2.1, -0.015],
      [1.284, 0.056, 0.058, 0.065, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.042, 0.042, 0.028, 0.042],
        [0, 0.051, 0.052, 0.04, 0.053],
        [0.08, 0.061, 0.063, 0.047, 0.065],
        [0.18, 0.063, 0.065, 0.05, 0.068],
        [0.28, 0.06, 0.062, 0.048, 0.064],
        [0.37, 0.057, 0.059, 0.044, 0.061],
        [0.42, 0.05, 0.052, 0.039, 0.053],
        [0.446, 0.042, 0.043, 0.033, 0.043],
        [0.475, 0.041, 0.042, 0.032, 0.042],
      ],
      [0.02, null],
    ),
    hem: 0.876,
    end: 0.456,
    open: SGAP,
    inner: pullover,
    collar: funnel,
    tf: sideFold(0.013),
    ink: bodyInk,
    inkArm: tuckedInk,
  }),
  // a slanted pocket each side, drawn by its bright zip, and the band of tape down the front edge
  slash = [1, -1].map((k) => ({
    S: Array.from({ length: 9 }, (_, i) => {
      const y = 1.03 - i * 0.0112;
      return onto(shellJ.solid, k * (0.106 + (1.03 - y) * 0.2), y, 0.001);
    }),
    up: [1, 0, 0],
    w: 0.0085,
    id: 'zip',
  }));
// ---- windbreaker: light, blown up a little, elastic at the wrist and the hip, over a polo shirt
const WGAP = gape(0.04, 0.066),
  WEND = 0.424,
  polo = innerTop({ rows: TEE, hem: 0.846, vee: 1.165, leaf: true }),
  wind = make({
    apart: true,
    trunk: trunk([
      [0.76, 0.122, 0.131, 0.172, 2.8],
      [0.885, 0.122, 0.131, 0.172, 2.8],
      [0.915, 0.145, 0.153, 0.2, 2.8],
      [0.98, 0.143, 0.147, 0.196, 2.8],
      [1.08, 0.128, 0.126, 0.175, 2.8],
      [1.16, 0.112, 0.11, 0.152, 2.6],
      [1.2, 0.099, 0.102, 0.139, 2.4, -0.004],
      [1.232, 0.081, 0.089, 0.116, 2.2, -0.01],
      [1.26, 0.066, 0.071, 0.086, 2.1, -0.015],
      [1.284, 0.056, 0.058, 0.065, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.041, 0.041, 0.027, 0.041],
        [0, 0.05, 0.051, 0.039, 0.052],
        [0.09, 0.063, 0.065, 0.048, 0.067],
        [0.2, 0.066, 0.068, 0.0515, 0.071],
        [0.31, 0.064, 0.066, 0.05, 0.069],
        [0.39, 0.06, 0.062, 0.046, 0.065],
        [0.415, 0.05, 0.051, 0.038, 0.052],
        [0.428, 0.037, 0.0375, 0.03, 0.034],
        [0.475, 0.0355, 0.036, 0.0285, 0.0315],
      ],
      [0.02, null],
    ),
    hem: 0.862,
    end: 0.462,
    open: WGAP,
    inner: polo,
    collar: camp(WGAP, {
      off: 0.0045,
      r: 0.081,
      up: 0.014,
      w: 0.0265,
      notch: [0.07, 1.205],
      tip: [0.083, 1.168],
      lapel: 0.016,
    }),
    tf: sideFold(0.013),
    ink: bodyInk,
    inkArm: tuckedInk,
  }),
  poloButtons = buttons(polo.solid, [1.14, 1.105]),
  // the bright band: a wide V over the chest that carries on round the sleeve
  sash = (x, y) => (onSleeve(x, y) ? armS(x, y) - 0.115 : 1.062 + Math.abs(x) * 0.32 - y),
  half = 0.0155;
// ---- bomber: short, full and shiny, ribbed at the neck, the wrist and the hip, over a white shirt with a small print
const BGAP = gape(0.047, 0.066),
  blouse = innerTop({ rows: TEE, hem: 0.838, vee: 1.142, leaf: true }),
  RIB = 0.41,
  neckRib = (on) => {
    const b = neckline(on, 0.0125, { rx: 0.073, rz: 0.066, drop: 0.03, lift: 0.004 });
    return (x, y, z) => smax(b(x, y, z), -BGAP(x, y, z), 0.003);
  },
  puff = (inner, collar) =>
    make({
      apart: true,
      trunk: trunk([
        [0.76, 0.124, 0.133, 0.173, 2.8],
        [0.902, 0.124, 0.133, 0.173, 2.8],
        [0.934, 0.147, 0.154, 0.19, 2.7],
        [0.99, 0.149, 0.153, 0.194, 2.7],
        [1.08, 0.134, 0.132, 0.182, 2.7],
        [1.16, 0.114, 0.113, 0.155, 2.6],
        [1.2, 0.1, 0.104, 0.141, 2.4, -0.004],
        [1.232, 0.082, 0.09, 0.117, 2.2, -0.01],
        [1.26, 0.066, 0.071, 0.086, 2.1, -0.015],
        [1.284, 0.056, 0.058, 0.065, 2, -0.018],
        [1.32, 0.02, 0.022, 0.022, 2, -0.018],
      ]),
      sleeve: sleeve(
        [
          [-0.05, 0.041, 0.041, 0.027, 0.041],
          [0, 0.051, 0.052, 0.04, 0.053],
          [0.09, 0.066, 0.068, 0.0505, 0.07],
          [0.2, 0.069, 0.071, 0.0545, 0.074],
          [0.3, 0.069, 0.071, 0.054, 0.074],
          [0.375, 0.064, 0.066, 0.049, 0.069],
          [0.402, 0.051, 0.052, 0.039, 0.053],
          [0.416, 0.037, 0.0375, 0.03, 0.034],
          [0.475, 0.0355, 0.036, 0.0285, 0.0315],
        ],
        [0.02, null],
      ),
      hem: 0.868,
      end: 0.46,
      open: BGAP,
      inner,
      collar,
      tf: sideFold(0.014),
      ink: bodyInk,
      inkArm: tuckedInk,
    }),
  bomber = puff(blouse, neckRib),
  // satin: long flat lights that run with the cloth
  sheen = (x, y, z) => {
    if (z < 0) return 1;
    if (onSleeve(x, y)) {
      const s = armS(x, y);
      return Math.max(
        Math.abs(z - 0.036 - 0.006 * Math.sin(s * 22)) - 0.0075 * smooth(0.05, 0.12, s) * smooth(0.37, 0.27, s),
        0.05 - s,
      );
    }
    const c = 0.128 + 0.012 * Math.sin((y - 0.93) * 20);
    return Math.max(
      Math.abs(Math.abs(x) - c) - 0.0085 * smooth(0.925, 0.97, y) * smooth(1.13, 1.05, y),
      0.93 - y,
      y - 1.13,
    );
  },
  PRINTED = [-0.13, 0.13, 0.83, 1.27];
// ---- stadium: a team jacket in satin. Dark shoulders and sleeves on a bright body, striped ribs, snaps, a horse on the back
const whiteTee = innerTop({ rows: TEE, hem: 0.85 }),
  stadium = puff(whiteTee, (on) => {
    const b = neckline(on, 0.0145, { rx: 0.075, rz: 0.068, drop: 0.03, lift: 0.006 });
    return (x, y, z) => smax(b(x, y, z), -BGAP(x, y, z), 0.003);
  }),
  YOKE = 1.128,
  PIPE = 0.0115,
  /** only the outside of the cloth gets stripes: nobody sees the inside */
  outside = (x, y, z) => stadium.solid(x, y, z) > -0.005,
  /** how far below the dark part, on the bright body */
  below = (x, y) => Math.min(-armhole(x, y), YOKE - y),
  HORSEB = [-0.108, 0.108, 0.919, 1.113],
  HORSEF = [0.084, 0.146, 0.988, 1.053],
  snaps = buttons(stadium.solid, [1.15, 1.09, 1.03, 0.97, 0.91], 0.076, 0.0075),
  welts = [1, -1].map((k) => ({
    S: Array.from({ length: 7 }, (_, i) => {
      const y = 0.976 - i * 0.0085;
      return onto(stadium.solid, k * (0.106 + (0.976 - y) * 0.45), y, 0.001);
    }),
    up: [1, 0, 0],
    w: 0.009,
    id: 'line',
  })),
  /** stripes round the ribs: from the middle of the rib outward */
  ribAt = (x, y) => (onSleeve(x, y) ? armS(x, y) - 0.437 : y - 0.891),
  ribCuts = (half) => [
    { f: armhole, on: (x, y, z) => outside(x, y, z) && y < 0.93 },
    ...[1, -1].map((k) => ({ f: (x, y) => ribAt(x, y) + k * half, on: outside })),
  ];
/** a patch sewn on: thin, a step above the cloth */
const patch = (shape, on) => (x, y, z) =>
  z < 0.03 ? 0.05 : smax(shape(x, y, z), Math.abs(on(x, y, z) - 0.0012) - 0.0026, 0.0022);
// ---- racer: a track jacket cut off at the waist, two stripes down each sleeve, over a tee with a small ball on it
const RGAP = gape(0.045, 0.062),
  RHEM = 0.914,
  sunny = innerTop({ rows: TEE, hem: 0.858 }),
  racer = make({
    apart: true,
    trunk: trunk([
      [0.76, 0.122, 0.13, 0.17, 2.8],
      [0.945, 0.122, 0.13, 0.17, 2.8],
      [0.972, 0.137, 0.144, 0.184, 2.8],
      [1.03, 0.135, 0.137, 0.182, 2.8],
      [1.1, 0.124, 0.122, 0.17, 2.8],
      [1.16, 0.111, 0.109, 0.151, 2.6],
      [1.2, 0.098, 0.101, 0.138, 2.4, -0.004],
      [1.232, 0.08, 0.088, 0.115, 2.2, -0.01],
      [1.26, 0.065, 0.07, 0.085, 2.1, -0.015],
      [1.284, 0.055, 0.057, 0.064, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.04, 0.04, 0.026, 0.04],
        [0, 0.049, 0.05, 0.038, 0.051],
        [0.09, 0.06, 0.062, 0.046, 0.064],
        [0.2, 0.062, 0.064, 0.0485, 0.067],
        [0.31, 0.06, 0.062, 0.047, 0.065],
        [0.385, 0.057, 0.059, 0.044, 0.062],
        [0.412, 0.049, 0.05, 0.038, 0.051],
        [0.428, 0.0395, 0.04, 0.0335, 0.036],
        [0.475, 0.0365, 0.037, 0.031, 0.033],
      ],
      [0.02, null],
    ),
    hem: RHEM,
    end: 0.462,
    open: RGAP,
    inner: sunny,
    collar: (on) => {
      const b = neckline(on, 0.0145, { rx: 0.074, rz: 0.067, drop: 0.03, lift: 0.009 });
      return (x, y, z) => smax(b(x, y, z), -RGAP(x, y, z), 0.003);
    },
    tf: sideFold(0.011),
    ink: bodyInk.slice(0, 2),
    inkArm: tuckedInk,
  }),
  // across the sleeve, seen from the outside and a little from the front
  rail = (x, y, z) => {
    const n = (Math.abs(x) - ARM.x + (y - ARM.y)) * Math.SQRT1_2;
    return [(z + 0.004) * 0.82 - n * 0.57, (z + 0.004) * 0.57 + n * 0.82];
  },
  onRail = (x, y, z) => onSleeve(x, y) && rail(x, y, z)[1] > 0.012 && racer.solid(x, y, z) > -0.005,
  SMALL = [-0.05, 0.05, 1.03, 1.13];
// ---- romper: one piece from the collar to the ankle, short sleeves, a round belly. Drawn on the long body, worn on the short one
const plump = loft({
    a: [0.076, 0.94, 0],
    b: [0.088, 0.0, -0.01],
    rows: [
      [0, 0.09, 0.1, 0.08, 0.07, 2.2],
      [0.2, 0.108, 0.115, 0.088, 0.073, 2.2],
      [0.45, 0.106, 0.112, 0.096, 0.076, 2.2],
      [0.7, 0.098, 0.104, 0.092, 0.075, 2.2],
      [0.8, 0.086, 0.092, 0.082, 0.068, 2.2],
      [0.855, 0.06, 0.066, 0.055, 0.052, 2.2],
      [1, 0.058, 0.064, 0.053, 0.05, 2.2],
    ],
    ends: [0.03, null],
  }),
  belly = trunk([
    [0.76, 0.12, 0.13, 0.138, 2.3],
    [0.86, 0.147, 0.142, 0.156, 2.3],
    [0.95, 0.156, 0.138, 0.157, 2.3],
    [1.04, 0.142, 0.124, 0.149, 2.3],
    [1.12, 0.118, 0.106, 0.142, 2.4],
    [1.17, 0.102, 0.097, 0.137, 2.5],
    [1.2, 0.09, 0.092, 0.127, 2.4, -0.004],
    [1.232, 0.073, 0.081, 0.107, 2.2, -0.01],
    [1.26, 0.061, 0.066, 0.081, 2.1, -0.015],
    [1.284, 0.052, 0.054, 0.061, 2, -0.018],
    [1.32, 0.02, 0.022, 0.022, 2, -0.018],
  ]),
  romper = make({
    trunk: (x, y, z) => (y > 1.02 ? belly(x, y, z) : smin(belly(x, y, z), plump(Math.abs(x), y, z), 0.05)),
    sleeve: sleeve([
      [-0.05, 0.036, 0.036, 0.022, 0.036],
      [0, 0.045, 0.046, 0.034, 0.047],
      [0.07, 0.056, 0.058, 0.042, 0.06],
      [0.14, 0.061, 0.063, 0.046, 0.066],
      [0.22, 0.063, 0.065, 0.047, 0.068],
    ]),
    hem: 0.105,
    end: 0.196,
    collar: leafy,
    ink: [
      {
        p: [
          [ty(1.14), -74, 0.02, 0.012],
          [ty(1.09), -62, 0.034, 0.011],
          [ty(1.07), -50, 0.03, 0],
        ],
      },
      {
        p: [
          [ty(1.14), 74, 0.02, 0.012],
          [ty(1.08), 62, 0.034, 0.011],
          [ty(1.065), 52, 0.03, 0],
        ],
      },
    ],
  }),
  ROMPER = [-0.3, 0.3, 0.085, 1.305],
  heart = patch(slot(0.078, 1.088, 0.03, 0.033), romper.solid),
  flap = patch((x, y, z) => Math.max(Math.abs(x) - 0.0155, 1.106 - y, y - 1.225, 0.02 - z), romper.solid),
  studs = buttons(romper.solid, [1.18, 1.13], 0, 0.0092);
const PAIR = [-0.062, 0.062, 1.02, 1.12];
const chorePatch = patch(patches, chore.solid);
export const jackets = [
  ...outfit('chore', chore, checked, CGAP, {
    end: 0.364,
    areas: [{ id: 'cuff', f: (x, y) => (onSleeve(x, y) ? 0.365 - armS(x, y) : 1) }],
    inner: [
      { id: 'tee', f: () => -1 },
      { id: 'front', f: panel(CHECK) },
      { id: 'collar', f: (x, y, z) => checked.band(x, y, z) - 0.0012 },
    ],
    bits: {
      f: (x, y, z) => Math.min(chorePatch(x, y, z), choreButtons(x, y, z), shirtButtons(x, y, z)),
      tris: 1900,
      areas: [
        { id: 'pocket', f: () => -1 },
        { id: 'button', f: (x, y, z) => Math.min(choreButtons(x, y, z), shirtButtons(x, y, z)) - 0.0006 },
      ],
    },
    print: { front: CHECK },
  }),
  ...outfit('shell', shellJ, pullover, SGAP, {
    end: 0.45,
    strips: slash,
    innerTris: 3200,
    loose: (x, y, z) => HOOD(x, y, z) < 0.006,
    areas: [{ id: 'zip', f: tape(shellJ, SGAP, 0.0085, 1.2) }],
    inner: [
      { id: 'tee', f: () => -1 },
      { id: 'rib', f: (x, y) => y - 0.868 },
    ],
    bits: { f: cords, tris: 500, areas: [{ id: 'string', f: () => -1 }] },
  }),
  ...outfit('wind', wind, polo, WGAP, {
    end: 0.42,
    tris: 3300,
    areas: [
      {
        id: 'band',
        cuts: [
          { f: armhole, on: () => true },
          ...[1, -1].flatMap((k) => [
            { f: (x, y) => armS(x, y) - 0.115 + k * half, on: onSleeve },
            { f: (x, y) => 1.062 + Math.abs(x) * 0.32 - y + k * half, on: (x, y) => !onSleeve(x, y) },
          ]),
        ],
        f: (x, y) => Math.abs(sash(x, y)) - half,
      },
      { id: 'rib', f: (x, y) => (onSleeve(x, y) ? WEND - armS(x, y) : y - 0.896) },
      { id: 'zip', f: tape(wind, WGAP, 0.007, 1.2) },
    ],
    inner: [
      { id: 'tee', f: () => -1 },
      { id: 'collar', f: (x, y, z) => polo.band(x, y, z) - 0.0012 },
      { id: 'collar', f: (x, y, z) => Math.max(Math.abs(x) - 0.0125, 1.088 - y, 0.03 - z) },
    ],
    bits: { f: poloButtons, tris: 300, areas: [{ id: 'button', f: () => -1 }] },
  }),
  // the same cut in blocks: the shoulders one colour, a band round the arm, light below
  ...outfit('block', wind, whiteTee, WGAP, {
    end: 0.42,
    tris: 3300,
    innerTris: 2200,
    areas: [
      {
        id: 'low',
        cuts: [
          { f: armhole, on: () => true },
          { f: (x, y) => armS(x, y) - 0.178, on: onSleeve },
          { f: (x, y) => y - 1.0, on: (x, y) => !onSleeve(x, y) },
        ],
        f: (x, y) => (onSleeve(x, y) ? 0.178 - armS(x, y) : y - 1.0),
      },
      {
        id: 'band',
        cuts: [{ f: (x, y) => armS(x, y) - 0.146, on: onSleeve }],
        f: (x, y) => (onSleeve(x, y) ? Math.abs(armS(x, y) - 0.162) - 0.016 : 1),
      },
      { id: 'rib', f: (x, y) => (onSleeve(x, y) ? WEND - armS(x, y) : y - 0.896) },
      { id: 'zip', f: tape(wind, WGAP, 0.009, 1.2) },
    ],
    inner: [
      { id: 'tee', f: () => -1 },
      { id: 'front', f: panel(PAIR) },
      { id: 'collar', f: (x, y, z) => whiteTee.band(x, y, z) - 0.0012 },
    ],
    print: { front: PAIR },
  }),
  ...outfit('bomber', bomber, blouse, BGAP, {
    end: 0.405,
    collarAs: 'rib',
    areas: [
      { id: 'sheen', f: sheen },
      { id: 'rib', f: (x, y) => (onSleeve(x, y) ? RIB - armS(x, y) : y - 0.914) },
      {
        id: 'line',
        cuts: [
          { f: armhole, on: () => true },
          ...[1, -1].flatMap((k) => [
            { f: (x, y) => armS(x, y) - 0.437 + k * 0.0055, on: onSleeve },
            { f: (x, y) => y - 0.891 + k * 0.0055, on: (x, y) => !onSleeve(x, y) },
          ]),
        ],
        f: (x, y) => (onSleeve(x, y) ? Math.abs(armS(x, y) - 0.437) : Math.abs(y - 0.891)) - 0.0055,
      },
      { id: 'zip', f: tape(bomber, BGAP, 0.006, 1.19) },
    ],
    inner: [
      { id: 'tee', f: () => -1 },
      { id: 'front', f: (x, y, z) => Math.max(panel(PRINTED)(x, y, z), 0.005 - blouse.V(x, y, z)) },
      { id: 'collar', f: (x, y, z) => blouse.band(x, y, z) - 0.0012 },
    ],
    print: { front: PRINTED },
  }),
  ...outfit('stadium', stadium, whiteTee, BGAP, {
    end: 0.405,
    tris: 2000,
    innerTris: 2000,
    collarAs: 'rib',
    collarAreas: [{ id: 'line', f: (x, y, z) => Math.abs(stadium.solid(x, y, z) - 0.0125) - 0.0026 }],
    strips: welts,
    areas: [
      { id: 'sheen', f: (x, y, z) => (onSleeve(x, y) ? 1 : Math.max(sheen(x, y, z), y - 1.1)) },
      {
        id: 'line',
        cuts: [{ f: (x, y) => y - YOKE + PIPE, on: (x, y, z) => !onSleeve(x, y) && outside(x, y, z) }],
        f: (x, y) => (onSleeve(x, y) ? 1 : YOKE - PIPE - y),
      },
      {
        id: 'yoke',
        cuts: [
          { f: armhole, on: outside },
          { f: (x, y) => y - YOKE, on: (x, y, z) => !onSleeve(x, y) && outside(x, y, z) },
        ],
        f: (x, y, z) => (outside(x, y, z) ? below(x, y) : -1),
      },
      { id: 'gleam', f: (x, y, z) => (onSleeve(x, y) ? sheen(x, y, z) : 1) },
      { id: 'rib', f: (x, y) => (onSleeve(x, y) ? RIB - armS(x, y) : y - 0.914) },
      { id: 'line', cuts: ribCuts(0.014), f: (x, y, z) => (outside(x, y, z) ? Math.abs(ribAt(x, y)) - 0.014 : 1) },
      { id: 'band', cuts: ribCuts(0.008), f: (x, y, z) => (outside(x, y, z) ? Math.abs(ribAt(x, y)) - 0.008 : 1) },
      { id: 'front', f: panel(HORSEF) },
      { id: 'back', f: panel(HORSEB, true) },
    ],
    inner: [
      { id: 'tee', f: () => -1 },
      { id: 'collar', f: (x, y, z) => whiteTee.band(x, y, z) - 0.0012 },
    ],
    bits: { f: snaps, tris: 400, areas: [{ id: 'snap', f: () => -1 }] },
    print: { front: HORSEF, back: HORSEB },
  }),
  ...outfit('racer', racer, sunny, RGAP, {
    end: 0.42,
    tris: 3000,
    innerTris: 2200,
    tuck: 0.962,
    collarAreas: [{ id: 'line', f: (x, y, z) => Math.abs(racer.solid(x, y, z) - 0.0155) - 0.0024 }],
    areas: [
      {
        id: 'stripe',
        cuts: [-0.0255, -0.0085, 0.0085, 0.0255].map((v) => ({ f: (x, y, z) => rail(x, y, z)[0] - v, on: onRail })),
        f: (x, y, z) => (onRail(x, y, z) ? Math.abs(Math.abs(rail(x, y, z)[0]) - 0.017) - 0.0085 : 1),
      },
      { id: 'rib', f: (x, y) => (onSleeve(x, y) ? 0.42 - armS(x, y) : y - 0.953) },
      { id: 'zip', f: tape(racer, RGAP, 0.0065, 1.2) },
    ],
    inner: [
      { id: 'tee', f: () => -1 },
      { id: 'front', f: panel(SMALL) },
      { id: 'collar', f: (x, y, z) => sunny.band(x, y, z) - 0.0012 },
    ],
    print: { front: SMALL },
  }),
  {
    name: 'romper',
    f: romper.f,
    brush: romper.brush,
    solid: romper.solid,
    collar: romper.collar,
    cover: romper.cover,
    nf: romper.plain,
    mixN: (x, y, z) =>
      romper.solid(x, y, z) < -0.004 || romper.collar(x, y, z) < 0.002 || (onSleeve(x, y) && armS(x, y) > 0.19)
        ? 0
        : 0.85,
    box: [
      [-0.42, 0.08, -0.21],
      [0.42, 1.37, 0.21],
    ],
    cell: 0.005,
    tris: 4200,
    weight: (x, y) => (y > 1.17 && Math.abs(x) < 0.09 ? 4 : 1),
    bind: { kind: 'cloth', sleeve: 0.2 },
    areas: [
      ...['front', 'back'].map((id, i) => ({
        id,
        cuts: [{ f: (x, y, z) => z, on: () => true }],
        f: (x, y, z) => (i ? z : -z),
      })),
      { id: 'cuff', f: (x, y) => (onSleeve(x, y) && y > 0.8 ? 0.178 - armS(x, y) : y - 0.15) },
      { id: 'trim', f: (x, y, z) => romper.collar(x, y, z) - 0.0012 },
    ],
    print: { front: ROMPER, back: ROMPER },
  },
  {
    name: 'romper-bits',
    f: (x, y, z) => Math.min(heart(x, y, z), flap(x, y, z), studs(x, y, z)),
    nf: romper.plain,
    mixN: () => 0.5,
    box: [
      [-0.05, 1.03, 0.05],
      [0.13, 1.25, 0.2],
    ],
    cell: 0.0024,
    tris: 900,
    bind: { kind: 'cloth' },
    areas: [
      { id: 'pocket', f: () => -1 },
      { id: 'button', f: (x, y, z) => studs(x, y, z) - 0.0006 },
    ],
  },
];
