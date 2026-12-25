// Shoes, one shape mirrored for both feet. Fat and simple: a big round toe, a thick sole, a tongue like a pillow.
import { cord, egg, loft, mirror, smax, smin, smooth, union } from '../sdf.js';
const Z0 = -0.105,
  Z1 = 0.24,
  u = (z) => (z - Z0) / (Z1 - Z0),
  A = { a: [0.086, 0, Z0], b: [0.0945, 0, Z1], front: [0, 1, 0] };
/** rows: [z, up, down, out, in, square] around a line at height y */
const alongFoot = (y, rows, ends = [0.012, 0.012]) =>
  loft({ ...A, a: [0.086, y, Z0], b: [0.0945, y, Z1], rows: rows.map(([z, ...r]) => [u(z), ...r]), ends });
const slab = loft({
    ...A,
    rows: [
      [-0.105, 0.03, 0.028],
      [-0.08, 0.042, 0.038],
      [-0.03, 0.044, 0.038],
      [0.02, 0.046, 0.037],
      [0.07, 0.055, 0.044],
      [0.12, 0.06, 0.051],
      [0.165, 0.065, 0.058],
      [0.205, 0.058, 0.053],
      [0.24, 0.042, 0.041],
    ].map(([z, a, b]) => [u(z), 0.5, 0.5, a + 0.002, b + 0.002, 5]),
    ends: [0.03, 0.05],
  }),
  soleTop = (z) => 0.05 + 0.008 * smooth(0, -0.09, z) + 0.01 * smooth(0.13, 0.21, z),
  sole = (x, y, z) => smax(smax(slab(x, 0, z), y - soleTop(z), 0.005), 0.012 * smooth(0.16, 0.23, z) - y, 0.006),
  upper = alongFoot(0.03, [
    [-0.105, 0.062, 0.02, 0.028, 0.026, 2.2],
    [-0.085, 0.092, 0.02, 0.0415, 0.0375, 2.2],
    [-0.03, 0.098, 0.02, 0.0445, 0.039, 2.3],
    [0.02, 0.102, 0.02, 0.0475, 0.039, 2.3],
    [0.07, 0.09, 0.02, 0.0555, 0.0445, 2.4],
    [0.12, 0.078, 0.02, 0.0605, 0.0515, 2.5],
    [0.165, 0.07, 0.02, 0.0605, 0.053, 2.6],
    [0.2, 0.058, 0.02, 0.0505, 0.046, 2.5],
    [0.226, 0.03, 0.02, 0.032, 0.031, 2.4],
    [0.24, 0.012, 0.012, 0.016, 0.016, 2.2],
  ]),
  tongue = loft({
    a: [0.09, 0.098, 0.085],
    b: [0.087, 0.185, 0.036],
    front: [0, 0.7, 0.7],
    rows: [
      [0, 0.014, 0.012, 0.027, 0.027, 3],
      [0.6, 0.0165, 0.014, 0.033, 0.033, 3],
      [1, 0.015, 0.014, 0.036, 0.036, 3],
    ],
    ends: [0.008, 0.01],
  }),
  mouth = egg([0.085, 0.14, -0.034], [0.032, 0.034, 0.05]),
  sock = loft({
    a: [0.084, 0.06, -0.016],
    b: [0.0835, 0.19, -0.014],
    rows: [
      [0, 0.036, 0.04, 0.033, 0.032],
      [1, 0.033, 0.0385, 0.032, 0.032],
    ],
    ends: [0.01, 0.006],
  }),
  form = (x, y, z) => smin(smax(smax(upper(x, y, z), 0.02 - y, 0.003), -mouth(x, y, z), 0.008), tongue(x, y, z), 0.004),
  topAt = (x, z) => {
    let y = 0.2;
    for (let i = 0; i < 60; i++) {
      const d = form(x, y, z);
      if (d < 1e-4) break;
      y -= d * 0.7;
    }
    return y;
  },
  laces = union(
    0,
    ...[0.112, 0.09, 0.068].map((z, i) => {
      const k = 0.03 - i * 0.0015,
        c = 0.0895;
      return cord(
        [-1, -0.5, 0, 0.5, 1].map((s) => [c + s * k, topAt(c + s * k * 0.9, z) + 0.001, z - 0.003 * s * s, 0.0068]),
        0,
        6,
      );
    }),
  ),
  fat = (x, y, z) => {
    let d = Math.min(form(x, y, z), sock(x, y, z));
    d = smin(d, sole(x, y, z), 0.002);
    return smin(d, laces(x, y, z), 0.0015);
  };
// ---- runner: a long low upper on a thick rocking sole that flares out behind the heel
const rslab = loft({
    ...A,
    rows: [
      [-0.118, 0.026, 0.025],
      [-0.095, 0.042, 0.039],
      [-0.04, 0.041, 0.036],
      [0.01, 0.04, 0.033],
      [0.06, 0.049, 0.04],
      [0.115, 0.056, 0.048],
      [0.165, 0.058, 0.053],
      [0.205, 0.05, 0.047],
      [0.24, 0.032, 0.033],
    ].map(([z, a, b]) => [u(z), 0.5, 0.5, a + 0.002, b + 0.002, 4]),
    ends: [0.03, 0.05],
  }),
  rTop = (z) => 0.046 + 0.024 * smooth(0.03, -0.09, z) + 0.008 * smooth(0.15, 0.21, z),
  rsole = (x, y, z) =>
    smax(
      smax(rslab(x, 0, z), y - rTop(z), 0.006),
      0.02 * smooth(0.13, 0.235, z) + 0.012 * smooth(-0.07, -0.118, z) - y,
      0.007,
    ),
  rupper = alongFoot(0.03, [
    [-0.108, 0.056, 0.02, 0.024, 0.022, 2.2],
    [-0.09, 0.094, 0.02, 0.038, 0.034, 2.2],
    [-0.03, 0.1, 0.02, 0.0435, 0.038, 2.3],
    [0.02, 0.098, 0.02, 0.0445, 0.037, 2.3],
    [0.07, 0.083, 0.02, 0.0505, 0.041, 2.3],
    [0.12, 0.064, 0.02, 0.0545, 0.0465, 2.3],
    [0.165, 0.052, 0.02, 0.0535, 0.0475, 2.4],
    [0.2, 0.042, 0.02, 0.044, 0.0405, 2.4],
    [0.226, 0.026, 0.02, 0.028, 0.027, 2.3],
    [0.238, 0.012, 0.012, 0.014, 0.014, 2.2],
  ]),
  rtongue = loft({
    a: [0.09, 0.09, 0.09],
    b: [0.087, 0.176, 0.04],
    front: [0, 0.7, 0.7],
    rows: [
      [0, 0.01, 0.01, 0.022, 0.022, 3],
      [0.6, 0.012, 0.012, 0.028, 0.028, 3],
      [1, 0.011, 0.012, 0.03, 0.03, 3],
    ],
    ends: [0.008, 0.008],
  }),
  tab = egg([0.0855, 0.128, -0.094], [0.013, 0.024, 0.009]),
  rform = (x, y, z) =>
    smin(
      smin(smax(smax(rupper(x, y, z), 0.02 - y, 0.003), -mouth(x, y, z), 0.008), rtongue(x, y, z), 0.004),
      tab(x, y, z),
      0.006,
    ),
  rAt = (x, z) => {
    let y = 0.2;
    for (let i = 0; i < 60; i++) {
      const d = rform(x, y, z);
      if (d < 1e-4) break;
      y -= d * 0.7;
    }
    return y;
  },
  rlaces = union(
    0,
    ...[0.122, 0.104, 0.086, 0.068].map((z, i) => {
      const k = 0.024 - i * 0.001,
        c = 0.0895;
      return cord(
        [-1, -0.5, 0, 0.5, 1].map((s) => [c + s * k, rAt(c + s * k * 0.9, z) + 0.0005, z - 0.003 * s * s, 0.005]),
        0,
        6,
      );
    }),
  ),
  // long enough to be seen under short trousers, with a fat rolled top
  rsock = loft({
    a: [0.084, 0.06, -0.016],
    b: [0.0815, 0.335, -0.008],
    rows: [
      [0, 0.036, 0.04, 0.033, 0.032],
      [0.45, 0.034, 0.04, 0.0325, 0.032],
      [0.8, 0.04, 0.053, 0.041, 0.038],
      [1, 0.045, 0.062, 0.046, 0.043],
    ],
    ends: [0.01, 0.006],
  }),
  runner = (x, y, z) => {
    let d = Math.min(rform(x, y, z), rsock(x, y, z));
    d = smin(d, rsole(x, y, z), 0.002);
    return smin(d, rlaces(x, y, z), 0.0012);
  };
// ---- boot: eight holes, a round toe, a sole like a tractor's with a real heel
const bTop = (z) => 0.05 + 0.006 * smooth(0, -0.09, z) + 0.004 * smooth(0.13, 0.21, z),
  bsole = (x, y, z) => {
    const arch = 0.017 * smooth(-0.042, -0.028, z) * smooth(0.035, 0.0, z),
      lug = 0.007 * smooth(0.35, 0.6, Math.sin(z * 210)) * smooth(0.012, 0.008, y);
    return smax(smax(rslab(x, 0, z) + lug, y - bTop(z), 0.004), arch + 0.014 * smooth(0.15, 0.235, z) - y, 0.004);
  },
  bupper = alongFoot(0.03, [
    [-0.108, 0.056, 0.02, 0.026, 0.024, 2.2],
    [-0.09, 0.094, 0.02, 0.04, 0.036, 2.2],
    [-0.03, 0.1, 0.02, 0.0435, 0.038, 2.3],
    [0.02, 0.1, 0.02, 0.0445, 0.0375, 2.3],
    [0.07, 0.085, 0.02, 0.0505, 0.0415, 2.3],
    [0.12, 0.069, 0.02, 0.0545, 0.047, 2.3],
    [0.165, 0.063, 0.02, 0.054, 0.0485, 2.3],
    [0.2, 0.053, 0.02, 0.0455, 0.0425, 2.2],
    [0.226, 0.031, 0.02, 0.029, 0.028, 2.2],
    [0.238, 0.012, 0.012, 0.014, 0.014, 2.2],
  ]),
  shaft = loft({
    a: [0.0845, 0.07, -0.022],
    b: [0.0835, 0.232, -0.018],
    rows: [
      [0, 0.06, 0.05, 0.043, 0.04],
      [0.5, 0.049, 0.045, 0.0405, 0.039],
      [1, 0.0465, 0.046, 0.041, 0.04],
    ],
    ends: [0.01, 0.008],
  }),
  bform = (x, y, z) => smin(smax(bupper(x, y, z), 0.02 - y, 0.003), shaft(x, y, z), 0.02),
  bAt = (x, y) => {
    let z = 0.2;
    for (let i = 0; i < 60; i++) {
      const d = bform(x, y, z);
      if (d < 1e-4) break;
      z -= d * 0.7;
    }
    return z;
  },
  blaces = union(
    0,
    ...[0.108, 0.124, 0.141, 0.158, 0.175].map((y, i) => {
      const k = 0.0195 - i * 0.0008,
        c = 0.0868 - i * 0.0006;
      return cord(
        [-1, -0.5, 0, 0.5, 1].map((s) => [c + s * k, y - 0.002 * s * s, bAt(c + s * k, y) + 0.001, 0.0046]),
        0,
        6,
      );
    }),
  ),
  boot = (x, y, z) => smin(smin(bform(x, y, z), bsole(x, y, z), 0.0015), blaces(x, y, z), 0.001);
// ---- moc: a soft low shoe with a raised seam round the toe and a saddle across the foot, on a flat pale sole
const mTop = (z) => 0.036 + 0.004 * smooth(0, -0.09, z),
  msole = (x, y, z) => smax(smax(rslab(x, 0, z), y - mTop(z), 0.004), 0.01 * smooth(0.17, 0.235, z) - y, 0.005),
  mupper = alongFoot(0.024, [
    [-0.108, 0.05, 0.02, 0.026, 0.024, 2.2],
    [-0.09, 0.077, 0.02, 0.039, 0.035, 2.2],
    [-0.03, 0.078, 0.02, 0.0435, 0.038, 2.4],
    [0.02, 0.08, 0.02, 0.0445, 0.037, 2.4],
    [0.07, 0.076, 0.02, 0.0505, 0.041, 2.4],
    [0.12, 0.064, 0.02, 0.0545, 0.047, 2.7],
    [0.165, 0.055, 0.02, 0.0535, 0.0485, 3],
    [0.2, 0.047, 0.02, 0.0455, 0.0425, 2.8],
    [0.226, 0.031, 0.02, 0.03, 0.029, 2.4],
    [0.238, 0.012, 0.012, 0.014, 0.014, 2.2],
  ]),
  mmouth = egg([0.085, 0.122, -0.024], [0.032, 0.036, 0.058]),
  mform = (x, y, z) => smax(smax(mupper(x, y, z), 0.02 - y, 0.003), -mmouth(x, y, z), 0.006),
  // the plate on top of the toes. negative inside
  apron = (x, y, z) => {
    const c = 0.0905,
      e = Math.hypot((x - c) / 0.036, Math.max(0, z - 0.155) / 0.052) - 1;
    return Math.max(e * 0.034, 0.05 - z, 0.052 - y);
  },
  saddle = (x, y, z) => Math.max(Math.abs(z - 0.083 - 0.12 * Math.max(0, 0.08 - y)) - 0.0165, 0.04 - y),
  moc = (x, y, z) => {
    let d = mform(x, y, z);
    if (z > 0.04) d -= 0.0035 * smooth(0.004, 0, Math.abs(apron(x, y, z))) * smooth(0.098, 0.106, z);
    d -= 0.0038 * smooth(0.0015, -0.0015, saddle(x, y, z));
    return smin(Math.min(d, sock(x, y, z)), msole(x, y, z), 0.0018);
  };
// ---- bootie: a soft round sock of a shoe, for feet that have not walked much
const pod = union(
    0.03,
    egg([0.092, 0.05, 0.052], [0.062, 0.055, 0.092]),
    egg([0.086, 0.056, -0.034], [0.055, 0.066, 0.064]),
  ),
  ankle = loft({
    a: [0.086, 0.05, -0.02],
    b: [0.084, 0.17, -0.014],
    rows: [
      [0, 0.055, 0.056, 0.05, 0.048],
      [0.5, 0.052, 0.054, 0.049, 0.046],
      [1, 0.056, 0.058, 0.053, 0.049],
    ],
    ends: [0.01, 0.008],
  }),
  roll = (x, y, z) => Math.hypot(Math.hypot((x - 0.084) / 1.02, z + 0.015) - 0.05, y - 0.143) - 0.0155,
  sole2 = (x, y, z) => smax(pod(x, y, z) - 0.007, y - 0.024, 0.006),
  bootie = (x, y, z) =>
    smax(smin(smin(pod(x, y, z), ankle(x, y, z), 0.02), Math.min(roll(x, y, z), sole2(x, y, z)), 0.002), -y, 0.006);
export const shoes = [
  {
    name: 'bootie',
    cover: (x, y) => y < 0.13,
    f: mirror(bootie),
    box: [
      [-0.18, -0.012, -0.13],
      [0.18, 0.19, 0.18],
    ],
    cell: 0.004,
    tris: 1500,
    bind: { kind: 'cloth', foot: 0.13 },
    aoR: 0.03,
    areas: [
      { id: 'sole', f: mirror((x, y, z) => Math.max(sole2(x, y, z) - 0.0012, y - 0.026)) },
      { id: 'cuff', f: mirror((x, y, z) => roll(x, y, z) - 0.0012) },
    ],
  },
  {
    name: 'moc',
    cover: (x, y) => y < 0.13,
    f: mirror(moc),
    box: [
      [-0.18, -0.012, -0.13],
      [0.18, 0.215, 0.255],
    ],
    cell: 0.0033,
    tris: 2000,
    bind: { kind: 'cloth', foot: 0.15 },
    aoR: 0.03,
    areas: [
      { id: 'saddle', f: mirror((x, y, z) => Math.max(saddle(x, y, z), msole(x, y, z) < 0.001 ? 1 : -1)) },
      { id: 'apron', f: mirror((x, y, z) => Math.max(apron(x, y, z), 0.1 - z)) },
      { id: 'sole', f: mirror((x, y, z) => msole(x, y, z) - 0.0011) },
      { id: 'sock', f: mirror((x, y, z) => Math.max(sock(x, y, z) - 0.0012, 0.06 - y)) },
    ],
  },
  {
    name: 'fat',
    cover: (x, y) => y < 0.15,
    f: mirror(fat),
    box: [
      [-0.18, -0.012, -0.13],
      [0.18, 0.215, 0.255],
    ],
    cell: 0.0033,
    tris: 2000,
    bind: { kind: 'cloth', foot: 0.15 },
    aoR: 0.03,
    areas: [
      { id: 'toe', f: mirror((x, y, z) => smax(0.142 + 7 * (x - 0.091) ** 2 - z, 0.03 - y, 0)) },
      { id: 'heel', f: mirror((x, y, z) => Math.max(z + 0.07 - 0.25 * (y - 0.05), 0.03 - y)) },
      {
        // one wave down each side
        id: 'side',
        fine: 0.024,
        f: mirror((x, y, z) =>
          Math.max(
            Math.abs(y - 0.077 - 0.012 * Math.sin(z * 62 + 1) + z * 0.05) - 0.0105 * smooth(0.075, 0.03, z),
            -0.066 - z,
            z - 0.072,
            0.016 - Math.abs(x - 0.09),
          ),
        ),
      },
      { id: 'tongue', f: mirror((x, y, z) => Math.max(tongue(x, y, z) - 0.0012, 0.085 - y)) },
      { id: 'sole', f: mirror((x, y, z) => sole(x, y, z) - 0.0011) },
      {
        id: 'line',
        cuts: [(x, y) => y - 0.029, (x, y) => y - 0.0375],
        f: mirror((x, y, z) => Math.max(sole(x, y, z) - 0.002, Math.abs(y - 0.03325) - 0.00425)),
      },
      { id: 'lace', f: mirror((x, y, z) => laces(x, y, z) - 0.001) },
      { id: 'sock', f: mirror((x, y, z) => Math.max(sock(x, y, z) - 0.0012, 0.08 - y)) },
    ],
  },
  {
    name: 'boot',
    cover: (x, y) => y < 0.2,
    f: mirror(boot),
    box: [
      [-0.18, -0.012, -0.14],
      [0.18, 0.25, 0.255],
    ],
    cell: 0.0033,
    tris: 2100,
    bind: { kind: 'cloth', foot: 0.15 },
    aoR: 0.03,
    areas: [
      { id: 'toe', f: mirror((x, y, z) => smax(0.152 + 5 * (x - 0.091) ** 2 - z, 0.03 - y, 0)) },
      { id: 'sole', f: mirror((x, y, z) => bsole(x, y, z) - 0.0011) },
      {
        // the stitching all round
        id: 'line',
        cuts: [(x, y) => y - 0.0435, (x, y) => y - 0.0485],
        f: mirror((x, y, z) => Math.max(bsole(x, y, z) - 0.002, Math.abs(y - 0.046) - 0.0025)),
      },
      { id: 'tab', f: mirror((x, y, z) => Math.max(Math.abs(x - 0.084) - 0.008, z + 0.03, 0.17 - y)) },
      { id: 'lace', f: mirror((x, y, z) => blaces(x, y, z) - 0.001) },
    ],
  },
  {
    name: 'runner',
    cover: (x, y) => y < 0.3,
    f: mirror(runner),
    box: [
      [-0.18, -0.012, -0.14],
      [0.18, 0.35, 0.255],
    ],
    cell: 0.0033,
    tris: 2300,
    bind: { kind: 'cloth', foot: 0.15 },
    aoR: 0.03,
    areas: [
      { id: 'toe', f: mirror((x, y, z) => smax(0.15 + 6 * (x - 0.091) ** 2 - z, 0.03 - y, 0)) },
      { id: 'heel', f: mirror((x, y, z) => Math.max(z + 0.058 - 0.35 * (y - 0.05), 0.03 - y)) },
      {
        // one long stroke that starts at the heel, dips and runs up to the laces
        id: 'side',
        f: mirror((x, y, z) => {
          const k = smooth(-0.06, 0.085, z);
          return Math.max(
            Math.abs(y - 0.082 + 0.02 * Math.sin(k * Math.PI) - 0.012 * k) - 0.0125 * (1 - 0.55 * k),
            -0.06 - z,
            z - 0.085,
            0.016 - Math.abs(x - 0.09),
          );
        }),
      },
      { id: 'tongue', f: mirror((x, y, z) => Math.max(rtongue(x, y, z) - 0.0012, 0.085 - y)) },
      { id: 'sole', f: mirror((x, y, z) => rsole(x, y, z) - 0.0011) },
      {
        id: 'gum',
        f: mirror((x, y, z) => Math.max(rsole(x, y, z) - 0.002, y - 0.022 - 0.014 * smooth(0.13, 0.235, z))),
      },
      { id: 'lace', f: mirror((x, y, z) => rlaces(x, y, z) - 0.001) },
      { id: 'sock', f: mirror((x, y, z) => Math.max(rsock(x, y, z) - 0.0012, 0.08 - y)) },
    ],
  },
];
