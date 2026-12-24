// Hats. Hair marks its own crown ('crown'), which the game leaves out when a hat is worn.
import { box, egg, bump, frame, loft, pleat, smax, smin, smooth } from '../sdf.js';
const Z = -0.016,
  Y0 = 1.46,
  Y1 = 1.76;
/** rows: [y, front, back, side, square, shift] round the head */
const dome = (rows) =>
  loft({
    a: [0, Y0, Z],
    b: [0, Y1, Z],
    rows: rows.map(([y, f, b, s, n = 2, sh = 0]) => [(y - Y0) / (Y1 - Y0), f, b, s, s, n, sh]),
    ends: [null, null],
  });
// ---- fisherman beanie: short, sitting high and tipped back, a fat double cuff, the top pinched to one side
const crown = dome([
    [1.46, 0.122, 0.121, 0.117],
    [1.54, 0.124, 0.123, 0.119],
    [1.59, 0.12, 0.124, 0.1175],
    [1.63, 0.106, 0.118, 0.106, 2, -0.003],
    [1.66, 0.086, 0.104, 0.088, 2, -0.007],
    [1.69, 0.056, 0.078, 0.06, 2, -0.012],
    [1.76, 0.02, 0.03, 0.02, 2, -0.015],
  ]),
  low = (l) =>
    pleat(
      l.map(([x, y, z, w, h]) => [x, y - 0.01, z, w, h]),
      [0, -1, l[1][2] > 0 ? 0.3 : -0.3],
    ),
  dent = [
    low([
      [-0.095, 1.64, -0.01, 0.02, 0],
      [-0.045, 1.68, 0.03, 0.036, 0.011],
      [0.02, 1.685, 0.045, 0.036, 0.01],
      [0.08, 1.645, 0.03, 0.02, 0],
    ]),
    low([
      [0.09, 1.65, -0.03, 0.02, 0],
      [0.05, 1.68, -0.09, 0.034, 0.012],
      [-0.03, 1.67, -0.12, 0.034, 0.012],
      [-0.09, 1.64, -0.07, 0.02, 0],
    ]),
  ],
  crownB = bump(crown, (x, y, z) => dent[0](x, y, z) + dent[1](x, y, z)),
  EDGE = 1.518,
  tip = (y, z) => y - EDGE - 0.17 * (z - Z), // height above the cuff's lower edge
  cuffForm = dome([
    [1.46, 0.13, 0.13, 0.126],
    [1.54, 0.1315, 0.131, 0.1275],
    [1.6, 0.127, 0.132, 0.1245],
    [1.68, 0.11, 0.126, 0.11],
    [1.76, 0.1, 0.116, 0.1],
  ]),
  ribs = (x, z) => 0.0011 * Math.cos(Math.atan2(x, z - Z) * 30),
  cuff = (x, y, z) => smax(cuffForm(x, y, z) - 0.0035 - ribs(x, z), Math.abs(tip(y, z) - 0.032) - 0.032, 0.009),
  body = (x, y, z) => smax(smax(crownB(x, y, z), 0.012 - tip(y, z), 0.004), y - 1.686 + 0.12 * x, 0.022),
  hole = (x, y, z) => smax(crown(x, y, z) + 0.006, tip(y, z) - 0.03, 0.006),
  /** the point of the cuff at angle a (from the front, to their left), v above its edge */
  onCuff = (a, v) => {
    let q = 0.2;
    const at = () => {
      const z = Z + Math.cos(a) * q;
      return [Math.sin(a) * q, EDGE + 0.17 * (z - Z) + v, z];
    };
    for (let n = 0; n < 40; n++) {
      const d = cuffForm(...at()) - 0.0035;
      if (d < 1e-4) break;
      q -= d * 0.8;
    }
    return at();
  },
  TAG = 0.5,
  tag = box(
    onCuff(TAG, 0.033),
    [0.0165, 0.0115, 0.0026],
    0.001,
    frame([Math.sin(TAG), 0.05, Math.cos(TAG)], [0, 1, -0.1]),
  ),
  fisher = (x, y, z) => Math.min(smax(smin(body(x, y, z), cuff(x, y, z), 0.0015), -hole(x, y, z), 0.003), tag(x, y, z));
// ---- cap: six soft panels, a curved brim, worn forward and a little up so the face stays in the light
const capForm = dome([
    [1.46, 0.122, 0.121, 0.1165],
    [1.53, 0.1235, 0.122, 0.118],
    [1.57, 0.119, 0.121, 0.1155],
    [1.602, 0.107, 0.114, 0.106],
    [1.63, 0.087, 0.099, 0.089, 2, -0.004],
    [1.65, 0.062, 0.076, 0.066, 2, -0.008],
    [1.664, 0.034, 0.045, 0.036, 2, -0.01],
    [1.76, 0.01, 0.01, 0.01, 2, -0.012],
  ]),
  capTip = (y, z) => y - 1.5215 - 0.13 * (z - Z),
  capTop = egg([0, 1.6645, -0.024], [0.0095, 0.0055, 0.0095]),
  // the brim: a plate that falls away at both sides
  brimAt = (x, z) => 1.5385 + 0.06 * (z - 0.1) - 3.6 * x * x - 1.1 * Math.max(0, z - 0.1) ** 2,
  brimPlan = (x, z) => {
    const u = x / 0.094,
      v = (z - 0.066) / 0.118;
    return (Math.pow(Math.pow(Math.abs(u), 2.5) + Math.pow(Math.abs(v), 2.5), 0.4) - 1) * 0.09;
  },
  brim = (x, y, z) => smax(Math.abs(y - brimAt(x, z)) * 0.8 - 0.0046, Math.max(brimPlan(x, z), 0.05 - z), 0.004),
  capBody = (x, y, z) =>
    smax(
      smax(smax(capForm(x, y, z), -capTip(y, z), 0.004), y - 1.6655, 0.008),
      -smax(capForm(x, y, z) + 0.006, capTip(y, z) - 0.03, 0.006),
      0.002,
    ),
  cap = (x, y, z) =>
    Math.min(smin(capBody(x, y, z), smax(brim(x, y, z), -capForm(x, y, z) - 0.005, 0.001), 0.003), capTop(x, y, z)),
  onCap = (a, y) => {
    let q = 0.2;
    for (let n = 0; n < 40; n++) {
      const d = capForm(Math.sin(a) * q, y, Z + Math.cos(a) * q);
      if (d < 1e-4) break;
      q -= d * 0.8;
    }
    return [Math.sin(a) * q, y, Z + Math.cos(a) * q];
  },
  LOGO = [0, 1.586],
  logo = (x, y, z) => Math.max(Math.hypot(x - LOGO[0], y - LOGO[1]) - 0.0235, 0.03 - z),
  capPiece = (name, flip) => {
    const s = flip ? -1 : 1,
      // turned round: the same cap, seen from the other side
      t = (g) => (flip ? (x, y, z) => g(-x, y, 2 * Z - z) : g);
    return {
      name,
      f: t(cap),
      box: flip
        ? [
            [-0.135, 1.48, -0.24],
            [0.135, 1.7, 0.13],
          ]
        : [
            [-0.135, 1.48, -0.16],
            [0.135, 1.7, 0.205],
          ],
      cell: 0.0029,
      tris: 2700,
      weight: t((x, y, z) => (brim(x, y, z) < 0.004 ? 5 : 1)),
      // hair above the edge is pressed to the head
      meta: { press: { y: 1.533, z: Z, r: [0.1155, 0.13, 0.1205], tilt: flip ? -0.13 : 0.13, ease: 0.016 } },
      bind: { kind: 'head' },
      nf: t(egg([0, 1.55, Z], [0.125, 0.125, 0.128])),
      mixN: t((x, y, z) => (brim(x, y, z) < 0.002 && capForm(x, y, z) > 0.003 ? 0 : 0.97)),
      aoMin: 0.62,
      areas: [
        { id: 'logo', f: t(logo) },
        { id: 'brim', f: t((x, y, z) => Math.max(brim(x, y, z) - 0.001, 0.0015 - capForm(x, y, z))) },
        { id: 'button', f: t((x, y, z) => capTop(x, y, z) - 0.0008) },
        { id: 'seam', f: () => 1 },
      ],
      strips: [
        // two waves roll across the ball
        ...[0.0085, -0.0065].map((h) => ({
          S: Array.from({ length: 11 }, (_, k) => {
            const x = (k / 10 - 0.5) * 2 * Math.sqrt(0.0235 ** 2 - h * h) * 0.98,
              y = LOGO[1] + h + 0.0036 * Math.sin(x * 165 + 0.5),
              p = onCap(Math.atan2(x, 0.12), y);
            return flip ? [-p[0], p[1], 2 * Z - p[2]] : p;
          }),
          up: [0, 1, 0],
          w: 0.0058,
          id: 'wave',
        })),
        ...[0.9, 2.1, 3.14, 4.18, 5.38].map((a) => ({
          S: [1.532, 1.56, 1.59, 1.62, 1.645, 1.668].map((y) => {
            const p = onCap(a, y);
            return flip ? [-p[0], p[1], 2 * Z - p[2]] : p;
          }),
          up: [s * Math.cos(a), 0, -s * Math.sin(a)],
          w: 0.0022,
          id: 'seam',
        })),
      ],
    };
  };
export const hats = [
  capPiece('cap'),
  capPiece('capback', true),
  {
    name: 'fisher',
    f: fisher,
    box: [
      [-0.145, 1.45, -0.17],
      [0.145, 1.74, 0.14],
    ],
    cell: 0.0031,
    tris: 2200,
    bind: { kind: 'head' },
    dear: [tag],
    nf: egg([0, 1.56, Z], [0.125, 0.125, 0.128]),
    aoMin: 0.62, // the fold of the cuff must not break into dark dashes
    mixN: (x, y, z) => (tag(x, y, z) < 0.001 ? 0 : 0.97),
    areas: [
      { id: 'cuff', f: (x, y, z) => cuff(x, y, z) - 0.0012 },
      { id: 'tag', f: (x, y, z) => tag(x, y, z) - 0.0008 },
      { id: 'rib', f: () => 1 },
    ],
    strips: Array.from({ length: 34 }, (_, i) => {
      const a = ((i + 0.5) / 34) * Math.PI * 2;
      if (Math.abs(a - TAG) < 0.15) return null;
      return {
        S: [0, 1, 2, 3, 4].map((k) => onCuff(a, 0.005 + (k / 4) * 0.05)),
        up: [Math.cos(a), 0, -Math.sin(a)],
        w: 0.0032,
        id: 'rib',
      };
    }).filter(Boolean),
  },
];
