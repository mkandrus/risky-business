// Tops. Each is a solid outer form with very few folds, hollowed at its openings. Big flat areas: that is the look.
import { ball, blade, bump, cord, egg, loft, mirror, shell, smax, smin, smooth, union } from '../sdf.js';
import { ARM } from '../../../game/js/anim/skeleton.js';
import { along, flesh, SH, WR } from './skin.js';
import { around, clear, folds, panel } from './make.js';
const R2 = Math.SQRT1_2,
  Y0 = 0.76,
  Y1 = 1.32,
  ty = (y) => (y - Y0) / (Y1 - Y0);
const body = { a: [0, Y0, 0], b: [0, Y1, 0] },
  arm = { a: SH, b: WR };
/** rows: [y, front, back, side, square, shift] */
const trunk = (rows) =>
  loft({
    ...body,
    rows: rows.map(([y, f, b, s, n = 2.6, sh = 0]) => [ty(y), f, b, s, s, n, sh]),
    ends: [0.004, 0.01],
  });
/** rows: [s, thumb side, little side, back, under] with s in metres down the arm */
const sleeve = (rows, ends = [0.02, 0.004]) =>
  loft({ ...arm, rows: rows.map(([s, ...r]) => [s / ARM.wrist, ...r]), ends });
export const armS = (x, y) => (Math.abs(x) - ARM.x) * R2 - (y - ARM.y) * R2;
const inArm = (x, y) => Math.abs(x) - ARM.x + (y - ARM.y) > -0.17;
/** positive where the neck comes out */
const neckHole = (x, z) => 0.055 - Math.hypot(x, (z + 0.017) * (z > -0.017 ? 0.84 : 1.02));
/** torso + sleeves + folds -> garment. open: where a front hangs open (negative there), inner: the garment that shows in it,
 * more: something set on top, a hood or a collar, apart: the inner garment and the collar are pieces of their own. o: { trunk, sleeve, blend, tf, sf, ink, inkArm, hem, wave, end, under, underEnd, collar } */
function make(o) {
  const T = o.trunk,
    A = mirror(o.sleeve),
    raw0 = (x, y, z) => smin(T(x, y, z), A(x, y, z), o.blend ?? 0.026),
    raw = o.more ? (x, y, z) => smin(raw0(x, y, z), o.more(x, y, z), o.moreK ?? 0.02) : raw0,
    base = clear(
      raw,
      (x, y, z) =>
        armS(x, y) > o.end + 0.03 && y > 0.7 && Math.abs(x) > 0.18 ? 1 : smax(flesh(x, y, z), neckHole(x, z), 0.004),
      0.007,
    ),
    tw0 = around(body, base),
    tw = (t, d) => tw0(t, -d), // so that + is their left here too
    aw = around(arm, base, 0.16),
    tf = folds(tw, o.tf || []),
    sfL = folds(aw, o.sf || []),
    // a wrist hangs as low as the hem of a cropped jacket: the hem must not cut it
    wrist = (x, y) => Math.abs(x) > 0.27 && y > 0.75,
    hem = (x, y, z) => (wrist(x, y) ? -1 : o.hem + (o.wave ? o.wave(Math.atan2(x, z)) : 0) - y),
    solid = bump(base, (x, y, z) => tf(x, y, z) + sfL(Math.abs(x), y, z)),
    f = shell(solid, 0.009, [
      { f: hem, deep: o.deep ?? 0.045 },
      { f: (x, y) => (inArm(x, y) ? armS(x, y) - o.end : -1), deep: o.deep ?? 0.04 },
    ]),
    collar = o.collar?.(solid),
    top = (x, y, z) => {
      let d = smax(f(x, y, z), y - 1.35, 0.004);
      if (o.open) d = smax(d, -o.open(x, y, z), 0.004);
      if (o.inner && !o.apart) d = Math.min(d, o.inner.f(x, y, z));
      if (y > 1.21) d = smax(d, Math.min(neckHole(x, z), y - 1.23), 0.003);
      if (collar && !o.apart) d = smin(d, collar(x, y, z), 0.002);
      return o.under ? Math.min(d, o.under(x, y, z)) : d;
    },
    flipX = ({ S, lean }) => ({ S: S.map(([x, ...q]) => [-x, ...q]), lean: [-lean[0], lean[1], lean[2]] }),
    armInk = folds(o.underSolid ? around(arm, o.underSolid, 0.12) : aw, o.inkArm || []).lines;
  return {
    collar,
    solid,
    plain: base,
    /** negative where the garment underneath is what you see: whichever surface is nearer */
    inside:
      o.inner &&
      ((x, y, z) => {
        const d = smax(f(x, y, z), -o.open(x, y, z), 0.004);
        // where the two touch it is the one below
        return o.inner.f(x, y, z) - Math.abs(collar ? Math.min(d, collar(x, y, z)) : d) - 0.002;
      }),
    f: top,
    brush: [
      ...folds(tw, o.ink || []).lines.map((l) => ({ ...l, on: (x, y) => y > o.hem + 0.002 })),
      ...armInk,
      ...armInk.map(flipX),
    ],
    cover: (x, y, z, b) =>
      ((wrist(x, y) || y > o.hem + (b.slot === 'bottom' ? 0.018 : 0.035)) &&
        (y < 1.235 || neckHole(x, z) < -0.004) &&
        along(x, y) < o.end - 0.03 &&
        (o.inner && z > 0 && Math.abs(x) < 0.12 ? o.inner.solid : solid)(x, y, z) <
          (b.slot === 'skin' ? -0.0065 : -0.008)) ||
      (!!o.under && b.slot === 'skin' && along(x, y) > 0.1 && along(x, y) < o.underEnd - 0.025),
  };
}
/** a band lying where the neck leaves the cloth. drop: how far the front falls */
const neckline = (on, r, { rx = 0.06, rz = 0.056, z = -0.0165, drop = 0.016, lift = 0.003 } = {}) => {
  const p = [];
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2,
      c = Math.cos(a),
      x = Math.sin(a) * rx,
      q = z + c * (rz + (c > 0 ? drop * c * 0.5 : 0));
    let y = 1.4;
    for (let k = 0; k < 60; k++) {
      const d = on(x, y, q);
      if (d < 2e-4) break;
      y -= d * 0.6;
    }
    p.push([x, Math.min(y, 1.287) + lift - (c > 0 ? drop * c * c * 0.2 : 0), q, r]);
  }
  return cord(p, 0);
};
// ---- the shop's tee: a stiff white box hung on narrow shoulders, over a grey long sleeve that bunches at the wrist
const underForm = mirror(
    sleeve(
      [
        [0.06, 0.036, 0.036, 0.029, 0.034],
        [0.2, 0.0365, 0.0365, 0.03, 0.0345],
        [ARM.elbow, 0.036, 0.0365, 0.035, 0.034],
        [0.3, 0.0375, 0.038, 0.032, 0.037],
        [0.37, 0.036, 0.0365, 0.0285, 0.0375],
        [0.408, 0.0385, 0.039, 0.031, 0.037],
        [0.425, 0.033, 0.033, 0.027, 0.0305],
        [0.436, 0.0295, 0.03, 0.0245, 0.0265],
        [0.475, 0.0305, 0.031, 0.0245, 0.0265],
      ],
      [0.01, null],
    ),
  ),
  UE = 0.462,
  inside = mirror(
    sleeve(
      [
        [0.4, 0.0245, 0.0245, 0.0185, 0.0205],
        [0.5, 0.026, 0.0265, 0.02, 0.022],
      ],
      [0.002, null],
    ),
  ),
  under = (x, y, z) => {
    if (!inArm(x, y) || armS(x, y) < 0.03) return 0.05;
    const s = armS(x, y);
    return smax(smax(underForm(x, y, z), s - UE, 0.004), -smax(inside(x, y, z), 0.435 - s, 0.004), 0.002);
  };
const tee = make({
  trunk: trunk([
    [0.76, 0.13, 0.14, 0.186, 2.8],
    [0.9, 0.121, 0.125, 0.173, 2.8],
    [1.0, 0.113, 0.111, 0.161, 2.8],
    [1.1, 0.106, 0.101, 0.148, 2.8],
    [1.16, 0.1, 0.097, 0.139, 2.6],
    [1.2, 0.089, 0.092, 0.129, 2.4, -0.004],
    [1.232, 0.073, 0.081, 0.108, 2.2, -0.01],
    [1.26, 0.061, 0.066, 0.081, 2.1, -0.015],
    [1.284, 0.052, 0.054, 0.061, 2, -0.018],
    [1.32, 0.02, 0.022, 0.022, 2, -0.018],
  ]),
  sleeve: sleeve([
    [-0.05, 0.036, 0.036, 0.022, 0.036],
    [0, 0.045, 0.046, 0.034, 0.047],
    [0.07, 0.058, 0.06, 0.043, 0.063],
    [0.15, 0.0665, 0.069, 0.048, 0.077],
    [0.235, 0.076, 0.079, 0.052, 0.09],
  ]),
  hem: 0.895,
  end: 0.222,
  wave: (a) => 0.005 * Math.cos(a * 2 + 0.4) + 0.004 * Math.sin(a * 3 + 1),
  under,
  underSolid: underForm,
  underEnd: UE,
  collar: (on) => neckline(on, 0.008),
  tf: [
    // two drapes hung from the shoulders, one behind over the hip
    {
      p: [
        [ty(1.19), -56, 0.02, 0.003],
        [ty(1.09), -44, 0.045, 0.014],
        [ty(0.98), -30, 0.055, 0.017],
        [ty(0.86), -20, 0.055, 0.017],
      ],
      lean: [1, 0, 0],
    },
    {
      p: [
        [ty(1.17), 62, 0.02, 0.003],
        [ty(1.05), 56, 0.045, 0.013],
        [ty(0.93), 46, 0.055, 0.016],
        [ty(0.84), 42, 0.055, 0.016],
      ],
      lean: [-1, 0, 0],
    },
    {
      p: [
        [ty(1.13), 128, 0.02, 0.003],
        [ty(1.0), 138, 0.045, 0.013],
        [ty(0.86), 146, 0.055, 0.017],
      ],
      lean: [1, 0, 0],
    },
  ],
  ink: [
    {
      p: [
        [ty(1.11), -42, 0.03, 0.002],
        [ty(1.0), -29, 0.05, 0.012],
        [ty(0.89), -18, 0.055, 0.018],
      ],
      lean: [1, 0, 0],
    },
    {
      p: [
        [ty(1.04), 53, 0.03, 0.002],
        [ty(0.96), 45, 0.045, 0.011],
        [ty(0.89), 41, 0.05, 0.015],
      ],
      lean: [-1, 0, 0],
    },
    {
      p: [
        [ty(1.15), -72, 0.02, 0.013],
        [ty(1.1), -56, 0.036, 0.011],
        [ty(1.075), -38, 0.03, 0],
      ],
    },
    {
      p: [
        [ty(1.03), 140, 0.03, 0.002],
        [ty(0.96), 150, 0.05, 0.011],
        [ty(0.9), 154, 0.055, 0.016],
      ],
      lean: [1, 0, 0],
    },
  ],
  inkArm: [
    {
      p: [
        [0.29 / ARM.wrist, 110, 0.02, 0.013],
        [0.262 / ARM.wrist, 70, 0.026, 0.011],
        [0.25 / ARM.wrist, 30, 0.02, 0],
      ],
      lean: [1, -1, 0],
    },
  ],
});
const front = [-0.092, 0.108, 0.945, 1.16],
  back = [-0.125, 0.125, 0.91, 1.194];
/** a flat stripe pattern: negative inside every second band. w: how tall one band is */
const bands = (v, from, w) => Math.abs(((((v - from) % (2 * w)) + 2 * w) % (2 * w)) - w) - w / 2;
// ---- the pullover's drawing, and how wide one stripe of the knit is
const PFRONT = [-0.11, 0.11, 0.9, 1.2],
  WIDE = 0.048,
  pouch = (x, y, z) => Math.max(Math.abs(x) - 0.112 + 0.5 * Math.max(0, y - 0.925), 0.905 - y, y - 0.972, 0.02 - z);
// ---- hoodie: heavy, zipped open over a long white tee. The hood lies on the back like a cushion
const inTee = (() => {
  const T = trunk([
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
    ]),
    solid = clear(T, (x, y, z) => smax(flesh(x, y, z), neckHole(x, z), 0.004), 0.005),
    hem = (x, y, z) => 0.856 + 0.005 * Math.cos(Math.atan2(x, z) * 2 + 0.4) - y,
    f = shell(solid, 0.009, [{ f: hem, deep: 0.05 }]),
    band = neckline(solid, 0.0068);
  return {
    solid,
    band,
    f: (x, y, z) => {
      if (Math.abs(x) > 0.2) return 0.05;
      let d = smax(f(x, y, z), y - 1.35, 0.004);
      if (y > 1.21) d = smax(d, Math.min(neckHole(x, z), y - 1.23), 0.003);
      return smin(d, band(x, y, z), 0.002);
    },
  };
})();
const OPEN = (x, y, z) => smax(Math.abs(x - 0.003) - 0.026 - 0.032 * smooth(1.22, 0.88, y), 0.01 - z, 0.004),
  HOOD = (() => {
    const heap = smooth0(
        egg([0, 1.222, -0.082], [0.088, 0.056, 0.04]),
        egg([0, 1.17, -0.098], [0.066, 0.07, 0.024]),
        0.04,
      ),
      // the edge of the hood runs round the neck and down to the zip
      rim = mirror(
        cord(
          [
            [0, 1.27, -0.08, 0.023],
            [0.04, 1.273, -0.072, 0.023],
            [0.067, 1.271, -0.045, 0.0225],
            [0.077, 1.262, -0.014, 0.0225],
            [0.067, 1.246, 0.02, 0.019],
            [0.049, 1.225, 0.044, 0.0165],
            [0.034, 1.2, 0.06, 0.012],
          ],
          0.004,
          14,
        ),
      ),
      mouth = egg([0, 1.32, -0.035], [0.056, 0.062, 0.05]);
    return (x, y, z) =>
      Math.abs(x) > 0.14 || y < 1.1 ? 0.05 : smax(smin(heap(x, y, z), rim(x, y, z), 0.016), -mouth(x, y, z), 0.01);
  })(),
  CUFF = 0.424;
function smooth0(a, b, k) {
  return (x, y, z) => smin(a(x, y, z), b(x, y, z), k);
}
const HOODIE = {
  trunk: trunk([
    [0.76, 0.128, 0.137, 0.178, 2.8],
    [0.892, 0.127, 0.135, 0.177, 2.8],
    [0.92, 0.139, 0.146, 0.192, 2.8],
    [0.98, 0.133, 0.137, 0.184, 2.8],
    [1.1, 0.118, 0.115, 0.161, 2.8],
    [1.16, 0.109, 0.107, 0.148, 2.6],
    [1.2, 0.097, 0.1, 0.136, 2.4, -0.004],
    [1.232, 0.08, 0.088, 0.114, 2.2, -0.01],
    [1.26, 0.066, 0.071, 0.086, 2.1, -0.015],
    [1.284, 0.056, 0.058, 0.065, 2, -0.018],
    [1.32, 0.02, 0.022, 0.022, 2, -0.018],
  ]),
  sleeve: sleeve(
    [
      [-0.05, 0.04, 0.04, 0.026, 0.04],
      [0, 0.049, 0.05, 0.038, 0.051],
      [0.08, 0.058, 0.06, 0.045, 0.061],
      [0.17, 0.059, 0.061, 0.0465, 0.063],
      [0.25, 0.057, 0.059, 0.049, 0.06],
      [0.33, 0.056, 0.058, 0.045, 0.06],
      [0.39, 0.057, 0.059, 0.044, 0.061],
      [0.412, 0.05, 0.051, 0.038, 0.052],
      [0.426, 0.037, 0.0375, 0.03, 0.034],
      [0.475, 0.0355, 0.036, 0.0285, 0.0315],
    ],
    [0.02, null],
  ),
  hem: 0.872,
  end: 0.464,
  more: HOOD,
  moreK: 0.014,
  open: OPEN,
  inner: inTee,
  sf: [
    [
      [0.3 / ARM.wrist, 150, 0.03, 0],
      [0.34 / ARM.wrist, 90, 0.04, 0.007],
      [0.33 / ARM.wrist, 20, 0.03, 0],
    ],
    [
      [0.37 / ARM.wrist, 200, 0.03, 0],
      [0.385 / ARM.wrist, 120, 0.034, 0.007],
      [0.4 / ARM.wrist, 40, 0.03, 0],
    ],
  ],
  tf: [
    {
      p: [
        [ty(1.15), -70, 0.02, 0.003],
        [ty(1.03), -62, 0.045, 0.012],
        [ty(0.93), -56, 0.05, 0.012],
      ],
      lean: [1, 0, 0],
    },
    {
      p: [
        [ty(1.08), 150, 0.02, 0.003],
        [ty(1.0), 158, 0.045, 0.011],
        [ty(0.92), 165, 0.05, 0.012],
      ],
      lean: [1, 0, 0],
    },
  ],
  ink: [
    {
      p: [
        [ty(1.13), -74, 0.02, 0.013],
        [ty(1.08), -60, 0.036, 0.012],
        [ty(1.055), -44, 0.03, 0],
      ],
    },
    {
      p: [
        [ty(1.13), 74, 0.02, 0.013],
        [ty(1.075), 60, 0.036, 0.012],
        [ty(1.06), 46, 0.03, 0],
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
  ],
  inkArm: [
    [
      [0.21 / ARM.wrist, 130, 0.02, 0.013],
      [0.235 / ARM.wrist, 80, 0.03, 0.013],
      [0.225 / ARM.wrist, 30, 0.02, 0],
    ],
    [
      [0.34 / ARM.wrist, 150, 0.02, 0],
      [0.365 / ARM.wrist, 95, 0.034, 0.014],
      [0.355 / ARM.wrist, 35, 0.02, 0],
    ],
  ],
};
const hoodie = make(HOODIE),
  // the same, pulled on over the head: no zip, nothing open, a shade longer
  pullover = make({ ...HOODIE, open: undefined, inner: undefined, hem: 0.862 });
const strings = mirror(
    union(
      0,
      cord(
        [
          [0.047, 1.2, 0.0905, 0.0036],
          [0.05, 1.15, 0.1105, 0.0036],
          [0.0535, 1.1, 0.122, 0.0036],
          [0.055, 1.078, 0.1255, 0.0036],
        ],
        0,
        10,
      ),
      cord(
        [
          [0.055, 1.079, 0.1255, 0.0052],
          [0.0555, 1.062, 0.1275, 0.0052],
        ],
        0,
      ),
    ),
  ),
  // the big pocket on each side of the zip, cut on a slant
  pocket = (x, y, z) =>
    Math.max(0.055 - Math.abs(x), Math.abs(x) - 0.142 + 0.55 * Math.max(0, y - 0.955), 0.905 - y, y - 1.02, 0.02 - z),
  zipAt = (x, y, z) => Math.max(Math.abs(OPEN(x, y, z)) - 0.0052, 0.03 - z, y - 1.2, 0.878 - y),
  onHoodie = (x, y, z) => hoodie.solid(x, y, z) > -0.014 && OPEN(x, y, z) > -0.002;
// ---- rugby shirt: fat hoops, a white collar worn open, cut wide and short
const leafy = (on) => {
  const ring = (a, r, up) => {
      const q = (a * Math.PI) / 180,
        x = Math.sin(q) * r,
        z = -0.0165 + Math.cos(q) * r * (Math.cos(q) > 0 ? 1.08 : 0.96);
      let y = 1.4;
      for (let k = 0; k < 60; k++) {
        const d = on(x, y, z);
        if (d < 2e-4) break;
        y -= d * 0.6;
      }
      return [x, Math.min(y, 1.283) + up, z];
    },
    side = [178, 140, 100, 62, 36].map((a, i) => [
      ...ring(a, 0.0665, 0.0085),
      [0.0205, 0.0205, 0.0205, 0.0215, 0.021][i],
      0.0048,
    ]),
    drop = (x, y) => {
      let z = 0.2;
      for (let k = 0; k < 60; k++) {
        const d = on(x, y, z);
        if (d < 2e-4) break;
        z -= d * 0.7;
      }
      return z + 0.0055;
    };
  side.push([0.034, 1.216, drop(0.034, 1.216), 0.0165, 0.0046], [0.041, 1.176, drop(0.041, 1.176), 0.0015, 0.003]);
  const leaf = mirror(blade(side, { from: [0, 1.19, -0.02], n: 34, ridge: 0 })),
    stand = neckline(on, 0.0075, { rx: 0.0585, rz: 0.0535, drop: 0.02, lift: 0.006 });
  return (x, y, z) => smin(leaf(x, y, z), stand(x, y, z), 0.003);
};
const rugby = make({
  trunk: trunk([
    [0.76, 0.132, 0.142, 0.188, 2.8],
    [0.9, 0.124, 0.13, 0.178, 2.8],
    [1.0, 0.116, 0.115, 0.166, 2.8],
    [1.1, 0.108, 0.103, 0.151, 2.8],
    [1.16, 0.101, 0.098, 0.141, 2.6],
    [1.2, 0.09, 0.093, 0.131, 2.4, -0.004],
    [1.232, 0.074, 0.082, 0.109, 2.2, -0.01],
    [1.26, 0.061, 0.066, 0.081, 2.1, -0.015],
    [1.284, 0.052, 0.054, 0.061, 2, -0.018],
    [1.32, 0.02, 0.022, 0.022, 2, -0.018],
  ]),
  sleeve: sleeve(
    [
      [-0.05, 0.037, 0.037, 0.023, 0.037],
      [0, 0.046, 0.047, 0.035, 0.048],
      [0.08, 0.054, 0.056, 0.0415, 0.058],
      [0.17, 0.054, 0.056, 0.042, 0.059],
      [0.25, 0.0515, 0.053, 0.0445, 0.055],
      [0.33, 0.05, 0.0515, 0.0395, 0.053],
      [0.385, 0.051, 0.0525, 0.0385, 0.054],
      [0.41, 0.044, 0.045, 0.034, 0.045],
      [0.424, 0.0345, 0.035, 0.0275, 0.0315],
      [0.475, 0.034, 0.0345, 0.0265, 0.03],
    ],
    [0.02, null],
  ),
  hem: 0.882,
  end: 0.46,
  wave: (a) => 0.005 * Math.cos(a * 2 + 0.4) + 0.004 * Math.sin(a * 3 + 1),
  collar: leafy,
  tf: [
    {
      p: [
        [ty(1.17), -60, 0.02, 0.003],
        [ty(1.05), -50, 0.045, 0.013],
        [ty(0.93), -40, 0.055, 0.016],
        [ty(0.84), -36, 0.055, 0.016],
      ],
      lean: [1, 0, 0],
    },
    {
      p: [
        [ty(1.12), 54, 0.02, 0.003],
        [ty(1.0), 42, 0.045, 0.013],
        [ty(0.86), 34, 0.055, 0.016],
      ],
      lean: [-1, 0, 0],
    },
  ],
  ink: [
    {
      p: [
        [ty(1.14), 74, 0.02, 0.013],
        [ty(1.09), 58, 0.036, 0.012],
        [ty(1.07), 42, 0.03, 0],
      ],
    },
    {
      p: [
        [ty(1.02), -52, 0.03, 0.002],
        [ty(0.95), -43, 0.045, 0.012],
        [ty(0.885), -39, 0.05, 0.015],
      ],
      lean: [1, 0, 0],
    },
    {
      p: [
        [ty(1.03), 145, 0.03, 0.002],
        [ty(0.96), 153, 0.05, 0.011],
        [ty(0.895), 156, 0.055, 0.016],
      ],
      lean: [1, 0, 0],
    },
  ],
  inkArm: [
    [
      [0.21 / ARM.wrist, 130, 0.02, 0.013],
      [0.235 / ARM.wrist, 80, 0.028, 0.012],
      [0.225 / ARM.wrist, 30, 0.02, 0],
    ],
    [
      [0.35 / ARM.wrist, 150, 0.02, 0],
      [0.372 / ARM.wrist, 95, 0.03, 0.013],
      [0.365 / ARM.wrist, 35, 0.02, 0],
    ],
  ],
});
/** the armhole: positive on the sleeve's side. From the shoulder down to the armpit, then on between the arm and the side */
const armhole = (x, y) => Math.abs(x) - (y > 1.1 ? 0.14 + (1.24 - y) * 0.2 : 0.168 + (1.1 - y) * 0.42),
  onSleeve = (x, y) => armhole(x, y) > 0,
  onTrunk = (x, y) => !onSleeve(x, y),
  /** slices for hoops: along the seam, then across the sleeve and across the body, each on its own side */
  hoopCuts = (arms, body) => [
    { f: armhole, on: () => true },
    ...arms.map((v) => ({ f: (x, y) => armS(x, y) - v, on: onSleeve })),
    ...body.map((v) => ({ f: (x, y) => y - v, on: onTrunk })),
  ],
  hoops = (x, y) => (onSleeve(x, y) ? bands(armS(x, y), 0.044, 0.066) : bands(y, 0.862, 0.066)),
  placket = (x, y, z) => Math.max(Math.abs(x) - 0.0165, 1.118 - y, 0.02 - z),
  dots = (list, r) => union(0, ...list.map((q) => ball(q, r)));
const frontAt = (on, x, y) => {
  let z = 0.2;
  for (let k = 0; k < 60; k++) {
    const d = on(x, y, z);
    if (d < 2e-4) break;
    z -= d * 0.7;
  }
  return [x, y, z];
};
/** the front opening of a shirt or jacket worn open: half as wide as `top` at the neck and `low` at the hem */
const gape =
  (top, low, x0 = 0.003) =>
  (x, y, z) =>
    smax(Math.abs(x - x0) - top - (low - top) * smooth(1.22, 0.88, y), 0.01 - z, 0.004);
/** drops a point onto the front of a form */
const onto = (on, x, y, up = 0.0055) => {
  const q = frontAt(on, x, y);
  return [x, y, q[2] + up];
};
/** a flat open collar with lapels, lying wide on the chest. open: the gap it must not bridge. lapel: how much further out they lie */
const camp =
  (
    open,
    {
      r = 0.0665,
      up = 0.0085,
      w = 0.0225,
      tip = [0.079, 1.163],
      notch = [0.055, 1.207],
      low = 1.075,
      lapel: far = 0,
      off = 0,
    } = {},
  ) =>
  (on) => {
    const side = [178, 140, 100, 66].map((a) => {
        const q = (a * Math.PI) / 180,
          x = Math.sin(q) * r,
          z = -0.0165 + Math.cos(q) * r * (Math.cos(q) > 0 ? 1.08 : 0.96);
        let y = 1.4;
        for (let k = 0; k < 60; k++) {
          const d = on(x, y, z);
          if (d < 2e-4) break;
          y -= d * 0.6;
        }
        return [x, Math.min(y, 1.283) + up, z, w, 0.0048];
      }),
      leaf = mirror(
        blade(
          [
            ...side,
            [...onto(on, ...notch, 0.0055 + off), w * 0.95, 0.0046],
            [...onto(on, (notch[0] + tip[0]) / 2, (notch[1] + tip[1]) / 2, 0.0055 + off), w * 0.72, 0.0044],
            [...onto(on, ...tip, 0.0055 + off), 0.0015, 0.003],
          ],
          { from: [0, 1.19, -0.02], n: 34, ridge: 0 },
        ),
      ),
      lapel = mirror(
        blade(
          [
            [...onto(on, 0.043 + far, 1.214, 0.004 + off), 0.012, 0.004],
            [...onto(on, 0.052 + far, 1.178, 0.0045 + off), 0.0215, 0.0042],
            [...onto(on, 0.049 + far, 1.135, 0.0045 + off), 0.0165, 0.0042],
            [...onto(on, 0.044 + far, low, 0.003 + off), 0.0015, 0.003],
          ],
          { from: [0, 1.14, -0.05], n: 18, ridge: 0 },
        ),
      );
    return (x, y, z) => Math.min(leaf(x, y, z), smax(lapel(x, y, z), -open(x, y, z) - 0.004, 0.002));
  };
// ---- bowling shirt: short, square, open over a white tee, a pale stripe down each side of the front
const BGAP = gape(0.026, 0.052),
  bowl = make({
    trunk: trunk([
      [0.76, 0.138, 0.147, 0.196, 2.8],
      [0.9, 0.129, 0.134, 0.184, 2.8],
      [1.0, 0.12, 0.119, 0.171, 2.8],
      [1.1, 0.112, 0.107, 0.156, 2.8],
      [1.16, 0.104, 0.101, 0.145, 2.6],
      [1.2, 0.092, 0.095, 0.133, 2.4, -0.004],
      [1.232, 0.075, 0.083, 0.11, 2.2, -0.01],
      [1.26, 0.062, 0.067, 0.082, 2.1, -0.015],
      [1.284, 0.053, 0.055, 0.062, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve([
      [-0.05, 0.037, 0.037, 0.023, 0.037],
      [0, 0.047, 0.048, 0.036, 0.049],
      [0.07, 0.061, 0.063, 0.045, 0.067],
      [0.15, 0.071, 0.074, 0.05, 0.083],
      [0.25, 0.082, 0.085, 0.055, 0.099],
    ]),
    hem: 0.884,
    end: 0.238,
    wave: (a) => 0.004 * Math.cos(a * 2 + 0.4) + 0.003 * Math.sin(a * 3 + 1),
    open: BGAP,
    inner: inTee,
    collar: camp(BGAP),
    tf: [
      {
        p: [
          [ty(1.16), -66, 0.02, 0.003],
          [ty(1.04), -58, 0.045, 0.013],
          [ty(0.92), -52, 0.055, 0.016],
          [ty(0.84), -50, 0.055, 0.016],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.12), 146, 0.02, 0.003],
          [ty(1.0), 154, 0.045, 0.013],
          [ty(0.86), 160, 0.055, 0.016],
        ],
        lean: [1, 0, 0],
      },
    ],
    ink: [
      {
        p: [
          [ty(1.04), -62, 0.03, 0.002],
          [ty(0.96), -55, 0.045, 0.012],
          [ty(0.885), -52, 0.05, 0.016],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.13), 78, 0.02, 0.013],
          [ty(1.08), 64, 0.036, 0.012],
          [ty(1.06), 50, 0.03, 0],
        ],
      },
      {
        p: [
          [ty(1.02), 146, 0.03, 0.002],
          [ty(0.95), 155, 0.05, 0.011],
          [ty(0.89), 158, 0.055, 0.016],
        ],
        lean: [1, 0, 0],
      },
    ],
  }),
  BOWLBACK = [-0.12, 0.12, 0.9, 1.1],
  onBowl = (x, y, z) => bowl.inside(x, y, z) > 0;
// ---- jumper: a big soft knit with dropped shoulders, fine hoops, thick ribs at the neck, the wrist and the hip
const KNIT = 0.042,
  JCUFF = 0.42,
  JUMPER = {
    trunk: trunk([
      [0.76, 0.12, 0.13, 0.17, 2.8],
      [0.878, 0.12, 0.13, 0.17, 2.8],
      [0.9, 0.135, 0.143, 0.19, 2.8],
      [0.96, 0.134, 0.139, 0.188, 2.8],
      [1.05, 0.125, 0.123, 0.174, 2.8],
      [1.12, 0.116, 0.111, 0.16, 2.7],
      [1.17, 0.106, 0.103, 0.146, 2.6],
      [1.205, 0.093, 0.096, 0.132, 2.4, -0.004],
      [1.235, 0.076, 0.084, 0.109, 2.2, -0.01],
      [1.262, 0.062, 0.068, 0.081, 2.1, -0.015],
      [1.284, 0.053, 0.056, 0.062, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.038, 0.038, 0.024, 0.038],
        [0, 0.049, 0.05, 0.037, 0.051],
        [0.08, 0.06, 0.062, 0.0455, 0.065],
        [0.18, 0.063, 0.065, 0.048, 0.07],
        [0.27, 0.062, 0.064, 0.05, 0.069],
        [0.34, 0.063, 0.065, 0.046, 0.069],
        [0.395, 0.06, 0.062, 0.044, 0.065],
        [0.415, 0.047, 0.048, 0.036, 0.048],
        [0.428, 0.036, 0.0365, 0.029, 0.033],
        [0.48, 0.0345, 0.035, 0.0275, 0.031],
      ],
      [0.02, null],
    ),
    hem: 0.862,
    end: 0.47,
    collar: (on) => neckline(on, 0.0112, { rx: 0.0615, rz: 0.057, drop: 0.012, lift: 0.004 }),
    tf: [
      {
        p: [
          [ty(1.15), -58, 0.02, 0.003],
          [ty(1.03), -46, 0.05, 0.013],
          [ty(0.93), -34, 0.05, 0.01],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.1), 58, 0.02, 0.003],
          [ty(1.0), 46, 0.05, 0.013],
          [ty(0.92), 38, 0.05, 0.01],
        ],
        lean: [-1, 0, 0],
      },
    ],
    ink: [
      {
        p: [
          [ty(1.13), -76, 0.02, 0.013],
          [ty(1.08), -60, 0.036, 0.012],
          [ty(1.06), -44, 0.03, 0],
        ],
      },
    ],
    inkArm: [
      [
        [0.21 / ARM.wrist, 130, 0.02, 0.013],
        [0.235 / ARM.wrist, 80, 0.03, 0.012],
        [0.225 / ARM.wrist, 30, 0.02, 0],
      ],
    ],
  },
  jumper = make(JUMPER),
  // the same knit, longer, for stripes twice as soft
  knit = make({ ...JUMPER, hem: 0.838 });
// ---- football jersey of the nineties: loose and light, short wide sleeves, a fold-over collar, a zigzag right round the body
const jersey = make({
    trunk: trunk([
      [0.76, 0.134, 0.144, 0.192, 2.8],
      [0.9, 0.125, 0.131, 0.18, 2.8],
      [1.0, 0.116, 0.115, 0.167, 2.8],
      [1.1, 0.108, 0.103, 0.152, 2.8],
      [1.16, 0.101, 0.098, 0.141, 2.6],
      [1.2, 0.09, 0.093, 0.13, 2.4, -0.004],
      [1.232, 0.074, 0.082, 0.109, 2.2, -0.01],
      [1.26, 0.061, 0.066, 0.081, 2.1, -0.015],
      [1.284, 0.052, 0.054, 0.061, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve([
      [-0.05, 0.037, 0.037, 0.023, 0.037],
      [0, 0.046, 0.047, 0.035, 0.048],
      [0.07, 0.057, 0.059, 0.043, 0.062],
      [0.15, 0.065, 0.068, 0.047, 0.075],
      [0.25, 0.074, 0.077, 0.052, 0.087],
    ]),
    hem: 0.872,
    end: 0.232,
    wave: (a) => 0.005 * Math.cos(a * 2 + 0.4) + 0.004 * Math.sin(a * 3 + 1),
    collar: leafy,
    tf: [
      {
        p: [
          [ty(1.17), -60, 0.02, 0.003],
          [ty(1.05), -50, 0.045, 0.012],
          [ty(0.93), -40, 0.055, 0.016],
          [ty(0.84), -36, 0.055, 0.016],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.12), 54, 0.02, 0.003],
          [ty(1.0), 42, 0.045, 0.012],
          [ty(0.86), 34, 0.055, 0.016],
        ],
        lean: [-1, 0, 0],
      },
    ],
    ink: [
      {
        p: [
          [ty(1.14), 74, 0.02, 0.013],
          [ty(1.09), 58, 0.036, 0.012],
          [ty(1.07), 42, 0.03, 0],
        ],
      },
      {
        p: [
          [ty(1.0), -52, 0.03, 0.002],
          [ty(0.94), -43, 0.045, 0.012],
          [ty(0.875), -39, 0.05, 0.015],
        ],
        lean: [1, 0, 0],
      },
    ],
  }),
  // the whole of the body, front and back, so the pattern meets itself at the sides
  JERSEY = [-0.21, 0.21, 0.855, 1.275],
  onBody = (back) => (x, y, z) => Math.max(back ? z : -z, armhole(x, y));
// ---- a plain tee over bare arms, close enough to be somebody's own size
const shortTee = make({
    trunk: trunk([
      [0.76, 0.122, 0.134, 0.158, 2.7],
      [0.9, 0.113, 0.12, 0.15, 2.7],
      [1.0, 0.105, 0.104, 0.142, 2.7],
      [1.1, 0.099, 0.096, 0.14, 2.7],
      [1.16, 0.094, 0.092, 0.132, 2.5],
      [1.2, 0.084, 0.088, 0.123, 2.4, -0.004],
      [1.232, 0.07, 0.078, 0.104, 2.2, -0.01],
      [1.26, 0.059, 0.064, 0.079, 2.1, -0.015],
      [1.284, 0.051, 0.053, 0.06, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve([
      [-0.05, 0.036, 0.036, 0.022, 0.036],
      [0, 0.044, 0.045, 0.033, 0.046],
      [0.07, 0.054, 0.056, 0.04, 0.058],
      [0.14, 0.06, 0.062, 0.043, 0.067],
      [0.19, 0.064, 0.066, 0.045, 0.073],
    ]),
    hem: 0.805,
    end: 0.172,
    wave: (a) => 0.004 * Math.cos(a * 2 + 0.4) + 0.003 * Math.sin(a * 3 + 1),
    collar: (on) => neckline(on, 0.0085),
    tf: [
      {
        p: [
          [ty(1.12), 60, 0.02, 0.003],
          [ty(1.0), 52, 0.045, 0.011],
          [ty(0.87), 44, 0.05, 0.014],
        ],
        lean: [-1, 0, 0],
      },
      {
        p: [
          [ty(1.08), 140, 0.02, 0.003],
          [ty(0.98), 148, 0.045, 0.011],
          [ty(0.86), 154, 0.05, 0.014],
        ],
        lean: [1, 0, 0],
      },
    ],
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
          [ty(0.98), 66, 0.03, 0.002],
          [ty(0.89), 60, 0.045, 0.01],
          [ty(0.81), 57, 0.05, 0.014],
        ],
        lean: [-1, 0, 0],
      },
    ],
  }),
  KFRONT = [-0.122, 0.122, 0.875, 1.125];
// ---- tie-dye: a big tee twisted from the middle of the chest, so the colours run out in three slow arms, over the sleeves
const swirl = (x, y) => {
    const u = x - 0.012,
      v = y - 1.09,
      r = Math.hypot(u, v),
      a = Math.atan2(u, v);
    return [r, a, 0.16 * Math.sin(a * 5 + r * 30) + 0.1 * Math.sin(a * 9 - r * 22)];
  },
  /** arms of the twist: how wide 0..1, turned by s, from how far out */
  ray = (wide, s, r0) => (x, y) => {
    const [r, a, j] = swirl(x, y);
    return Math.max((-Math.sin(3 * a + 15 * r + s + j * 2) + 1 - 2 * wide) * (0.012 + r * 0.16), (r0 - r) * 0.5);
  },
  dyeTee = make({
    trunk: trunk([
      [0.76, 0.137, 0.147, 0.194, 2.8],
      [0.9, 0.127, 0.132, 0.181, 2.8],
      [1.0, 0.118, 0.117, 0.168, 2.8],
      [1.1, 0.11, 0.106, 0.154, 2.8],
      [1.16, 0.103, 0.1, 0.144, 2.6],
      [1.2, 0.091, 0.094, 0.132, 2.4, -0.004],
      [1.232, 0.074, 0.082, 0.109, 2.2, -0.01],
      [1.26, 0.061, 0.066, 0.081, 2.1, -0.015],
      [1.284, 0.052, 0.054, 0.061, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve([
      [-0.05, 0.037, 0.037, 0.023, 0.037],
      [0, 0.046, 0.047, 0.035, 0.048],
      [0.07, 0.06, 0.062, 0.0445, 0.066],
      [0.15, 0.069, 0.072, 0.049, 0.081],
      [0.27, 0.081, 0.084, 0.055, 0.098],
    ]),
    hem: 0.852,
    end: 0.258,
    wave: (a) => 0.005 * Math.cos(a * 2 + 0.4) + 0.004 * Math.sin(a * 3 + 1),
    collar: (on) => neckline(on, 0.0092),
    tf: [
      {
        p: [
          [ty(1.18), -58, 0.02, 0.003],
          [ty(1.05), -47, 0.045, 0.013],
          [ty(0.92), -36, 0.055, 0.016],
          [ty(0.82), -30, 0.055, 0.016],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.12), 60, 0.02, 0.003],
          [ty(1.0), 52, 0.045, 0.013],
          [ty(0.84), 44, 0.055, 0.016],
        ],
        lean: [-1, 0, 0],
      },
    ],
    ink: [
      {
        p: [
          [ty(1.02), -45, 0.03, 0.002],
          [ty(0.94), -36, 0.05, 0.012],
          [ty(0.86), -31, 0.05, 0.016],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.14), 76, 0.02, 0.013],
          [ty(1.09), 62, 0.036, 0.012],
          [ty(1.07), 46, 0.03, 0],
        ],
      },
    ],
  });
export {
  armhole,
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
  onTrunk,
  sleeve,
  trunk,
  ty,
};
// ---- the cat sweatshirt: heavy fleece, two sizes too big, a ribbed hem at the hip, a band round each upper arm
const CATS = [-0.1, 0.1, 1.018, 1.198],
  CHEM = 0.8,
  sweat = make({
    trunk: trunk([
      [0.76, 0.117, 0.127, 0.17, 2.8],
      [0.832, 0.119, 0.129, 0.173, 2.8],
      [0.852, 0.138, 0.147, 0.193, 2.8],
      [0.95, 0.136, 0.142, 0.19, 2.8],
      [1.05, 0.126, 0.124, 0.175, 2.8],
      [1.12, 0.117, 0.112, 0.161, 2.7],
      [1.17, 0.107, 0.104, 0.147, 2.6],
      [1.205, 0.094, 0.097, 0.133, 2.4, -0.004],
      [1.235, 0.077, 0.085, 0.11, 2.2, -0.01],
      [1.262, 0.062, 0.068, 0.081, 2.1, -0.015],
      [1.284, 0.053, 0.056, 0.062, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.038, 0.038, 0.024, 0.038],
        [0, 0.05, 0.051, 0.038, 0.052],
        [0.08, 0.062, 0.064, 0.047, 0.067],
        [0.18, 0.065, 0.067, 0.05, 0.072],
        [0.27, 0.064, 0.066, 0.051, 0.071],
        [0.34, 0.066, 0.068, 0.048, 0.072],
        [0.395, 0.063, 0.065, 0.046, 0.068],
        [0.415, 0.047, 0.048, 0.036, 0.048],
        [0.428, 0.037, 0.0375, 0.03, 0.034],
        [0.48, 0.0355, 0.036, 0.0285, 0.032],
      ],
      [0.02, null],
    ),
    hem: CHEM,
    end: 0.47,
    collar: (on) => neckline(on, 0.0118, { rx: 0.0615, rz: 0.057, drop: 0.012, lift: 0.004 }),
    tf: [
      {
        p: [
          [ty(1.02), -60, 0.02, 0.003],
          [ty(0.95), -48, 0.05, 0.013],
          [ty(0.87), -36, 0.05, 0.01],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.04), 60, 0.02, 0.003],
          [ty(0.95), 48, 0.05, 0.013],
          [ty(0.87), 40, 0.05, 0.01],
        ],
        lean: [-1, 0, 0],
      },
    ],
    ink: [
      {
        p: [
          [ty(1.13), -76, 0.02, 0.013],
          [ty(1.08), -60, 0.036, 0.012],
          [ty(1.06), -44, 0.03, 0],
        ],
      },
    ],
    inkArm: [
      [
        [0.29 / ARM.wrist, 130, 0.02, 0.013],
        [0.315 / ARM.wrist, 80, 0.03, 0.012],
        [0.305 / ARM.wrist, 30, 0.02, 0],
      ],
    ],
  });
export const tops = [
  {
    name: 'sweat',
    f: sweat.f,
    brush: sweat.brush,
    solid: sweat.solid,
    collar: sweat.collar,
    cover: sweat.cover,
    nf: sweat.plain,
    mixN: (x, y, z) =>
      sweat.solid(x, y, z) < -0.004 || sweat.collar(x, y, z) < 0.002 || armS(x, y) > 0.415 ? 0 : 0.85,
    box: [
      [-0.5, 0.76, -0.21],
      [0.5, 1.37, 0.21],
    ],
    cell: 0.0046,
    tris: 3000,
    weight: (x, y) => (y > 1.2 && Math.abs(x) < 0.09 ? 4 : 1),
    bind: { kind: 'cloth', hem: 0.15, sleeve: 0.2 },
    areas: [
      { id: 'front', f: panel(CATS) },
      {
        id: 'band',
        cuts: [0.115, 0.19].map((v) => ({ f: (x, y) => armS(x, y) - v, on: onSleeve })),
        f: (x, y) => (onSleeve(x, y) ? Math.abs(armS(x, y) - 0.1525) - 0.0375 : 1),
      },
      {
        id: 'rib',
        cuts: [
          { f: (x, y) => y - 0.838, on: onTrunk },
          { f: (x, y) => JCUFF - armS(x, y), on: onSleeve },
        ],
        f: (x, y) => (onSleeve(x, y) ? JCUFF - armS(x, y) : y - 0.838),
      },
      { id: 'trim', f: (x, y, z) => sweat.collar(x, y, z) - 0.0012 },
    ],
    print: { front: CATS },
  },
  {
    name: 'short',
    f: shortTee.f,
    brush: shortTee.brush,
    solid: shortTee.solid,
    collar: shortTee.collar,
    cover: shortTee.cover,
    nf: shortTee.plain,
    mixN: (x, y, z) =>
      shortTee.solid(x, y, z) < -0.004 || shortTee.collar(x, y, z) < 0.002 || (onSleeve(x, y) && armS(x, y) > 0.177)
        ? 0
        : 0.85,
    box: [
      [-0.42, 0.76, -0.2],
      [0.42, 1.37, 0.2],
    ],
    cell: 0.0045,
    tris: 3000,
    weight: (x, y) => (y > 1.21 && Math.abs(x) < 0.085 ? 4 : 1),
    bind: { kind: 'cloth', hem: 0.3, sleeve: 0.4 },
    areas: [
      { id: 'front', f: panel(KFRONT) },
      { id: 'trim', f: (x, y, z) => shortTee.collar(x, y, z) - 0.0012 },
    ],
    print: { front: KFRONT },
  },
  {
    name: 'dye',
    f: dyeTee.f,
    brush: dyeTee.brush,
    solid: dyeTee.solid,
    collar: dyeTee.collar,
    cover: dyeTee.cover,
    nf: dyeTee.plain,
    mixN: (x, y, z) =>
      dyeTee.solid(x, y, z) < -0.004 || dyeTee.collar(x, y, z) < 0.002 || (onSleeve(x, y) && armS(x, y) > 0.263)
        ? 0
        : 0.85,
    box: [
      [-0.5, 0.8, -0.21],
      [0.5, 1.37, 0.21],
    ],
    cell: 0.0046,
    tris: 3400,
    weight: (x, y) => (y > 1.21 && Math.abs(x) < 0.085 ? 4 : 1),
    bind: { kind: 'cloth', hem: 0.35, sleeve: 0.45 },
    areas: [
      { id: 'dark', f: ray(0.34, 0, 0.05) },
      { id: 'light', f: ray(0.24, 2.5, 0.03) },
      { id: 'heart', fine: 0.01, f: (x, y) => swirl(x, y)[0] - 0.024 },
      { id: 'trim', f: (x, y, z) => dyeTee.collar(x, y, z) - 0.0012 },
    ],
  },
  {
    name: 'tee',
    f: tee.f,
    brush: tee.brush,
    solid: tee.solid,
    collar: tee.collar,
    // light falls on the plain shape, so the edge of the shadow is smooth
    nf: tee.plain,
    mixN: (x, y, z) =>
      tee.solid(x, y, z) < -0.004 || tee.collar(x, y, z) < 0.002 || (inArm(x, y) && armS(x, y) > 0.228) ? 0 : 0.85,
    cover: tee.cover,
    box: [
      [-0.5, 0.84, -0.2],
      [0.5, 1.37, 0.2],
    ],
    cell: 0.0045,
    tris: 4000,
    weight: (x, y) => (y > 1.21 && Math.abs(x) < 0.085 ? 4 : 1),
    bind: { kind: 'cloth', hem: 0.3, sleeve: 0.45 },
    areas: [
      { id: 'front', f: panel(front) },
      { id: 'back', f: panel(back, true) },
      { id: 'trim', f: (x, y, z) => tee.collar(x, y, z) - 0.0012 },
      {
        id: 'under',
        f: (x, y, z) => {
          const s = armS(x, y);
          return !inArm(x, y) ? 1 : s > 0.232 ? -1 : s > 0.15 ? under(x, y, z) - 0.002 : 1;
        },
      },
      // the long sleeve can be striped
      {
        id: 'stripe',
        cuts: Array.from({ length: 12 }, (_, i) => (x, y) => (inArm(x, y) ? armS(x, y) : 0) - 0.23325 - i * 0.0185),
        f: (x, y, z) => {
          const s = armS(x, y);
          return !inArm(x, y) || s < 0.23325 || under(x, y, z) > 0.002 ? 1 : bands(s, 0.224, 0.0185);
        },
      },
    ],
    print: { front, back },
  },
  {
    name: 'hoodie',
    f: (x, y, z) => Math.min(hoodie.f(x, y, z), y > 1.03 && z > 0.05 ? strings(x, y, z) : 1),
    brush: hoodie.brush.map((l) => ({
      ...l,
      on: (x, y, z) => l.on?.(x, y, z) !== false && (z < 0 || OPEN(x, y, z) > 0.012),
    })),
    solid: hoodie.solid,
    cover: hoodie.cover,
    nf: (x, y, z) => (z > 0.02 && OPEN(x, y, z) < 0 ? inTee.solid(x, y, z) : hoodie.plain(x, y, z)),
    mixN: (x, y, z) =>
      !onHoodie(x, y, z) || HOOD(x, y, z) < 0.004 || armS(x, y) > CUFF || strings(x, y, z) < 0.002 ? 0 : 0.8,
    box: [
      [-0.5, 0.82, -0.22],
      [0.5, 1.37, 0.2],
    ],
    cell: 0.0046,
    tris: 4300,
    weight: (x, y, z) => (y > 1.2 && Math.abs(x) < 0.09 ? 3 : strings(x, y, z) < 0.003 && z > 0.05 ? 3 : 1),
    bind: { kind: 'cloth', hem: 0.25, sleeve: 0.2 },
    areas: [
      { id: 'pocket', f: pocket },
      { id: 'rib', f: (x, y) => (onSleeve(x, y) ? CUFF - armS(x, y) : y - 0.899) },
      { id: 'zip', f: zipAt },
      { id: 'tee', f: (x, y, z) => (onHoodie(x, y, z) && !(y < 0.871) ? 1 : -1) * 0.01 },
      { id: 'collar', f: (x, y, z) => inTee.band(x, y, z) - 0.0012 },
      { id: 'string', f: (x, y, z) => Math.max(strings(x, y, z) - 0.001, 0.05 - z) },
      { id: 'back', f: panel([-0.115, 0.115, 0.935, 1.13], true) },
    ],
    print: { back: [-0.115, 0.115, 0.935, 1.13] },
  },
  {
    name: 'bowl',
    f: bowl.f,
    brush: bowl.brush.map((l) => ({
      ...l,
      on: (x, y, z) => l.on?.(x, y, z) !== false && (z < 0 || BGAP(x, y, z) > 0.012),
    })),
    solid: bowl.solid,
    collar: bowl.collar,
    cover: bowl.cover,
    nf: (x, y, z) => (z > 0.02 && BGAP(x, y, z) < 0 ? inTee.solid(x, y, z) : bowl.plain(x, y, z)),
    mixN: (x, y, z) =>
      !onBowl(x, y, z) || bowl.collar(x, y, z) < 0.002 || (inArm(x, y) && armS(x, y) > 0.243) ? 0 : 0.82,
    box: [
      [-0.5, 0.82, -0.2],
      [0.5, 1.37, 0.2],
    ],
    cell: 0.0045,
    tris: 4200,
    weight: (x, y) => (y > 1.17 && Math.abs(x) < 0.095 ? 4 : 1),
    bind: { kind: 'cloth', hem: 0.35, sleeve: 0.45 },
    areas: [
      {
        id: 'panel',
        // the stripes begin at the yoke, below the shoulder
        cuts: [
          { f: (x, y) => y - 1.085, on: (x, y, z) => z > 0 && onTrunk(x, y) },
          ...[0.083, 0.113].map((v) => ({
            f: (x) => Math.abs(x) - v,
            on: (x, y, z) => z > 0 && y < 1.085 && onTrunk(x, y),
          })),
        ],
        f: (x, y, z) => (onSleeve(x, y) || z < 0 || y > 1.085 ? 1 : Math.abs(Math.abs(x) - 0.098) - 0.015),
      },
      { id: 'cuff', f: (x, y) => (inArm(x, y) ? 0.213 - armS(x, y) : 1) },
      { id: 'tee', f: bowl.inside },
      { id: 'collar', f: (x, y, z) => inTee.band(x, y, z) - 0.0012 },
      { id: 'lapel', f: (x, y, z) => bowl.collar(x, y, z) - 0.0012 },
      { id: 'back', f: panel(BOWLBACK, true) },
    ],
    print: { back: BOWLBACK },
  },
  {
    name: 'jumper',
    f: jumper.f,
    brush: jumper.brush,
    solid: jumper.solid,
    collar: jumper.collar,
    cover: jumper.cover,
    nf: jumper.plain,
    mixN: (x, y, z) =>
      jumper.solid(x, y, z) < -0.004 || jumper.collar(x, y, z) < 0.002 || armS(x, y) > 0.415 ? 0 : 0.85,
    box: [
      [-0.5, 0.82, -0.21],
      [0.5, 1.37, 0.21],
    ],
    cell: 0.0046,
    tris: 2400,
    weight: (x, y) => (y > 1.2 && Math.abs(x) < 0.09 ? 4 : 1),
    bind: { kind: 'cloth', hem: 0.15, sleeve: 0.2 },
    areas: [
      {
        id: 'stripe',
        cuts: hoopCuts(
          Array.from({ length: 10 }, (_, i) => 0.035 + i * KNIT),
          Array.from({ length: 8 }, (_, i) => 0.942 + i * KNIT),
        ),
        f: (x, y) => (onSleeve(x, y) ? bands(armS(x, y), 0.056, KNIT) : bands(y, 0.921, KNIT)),
      },
      { id: 'rib', f: (x, y) => (onSleeve(x, y) ? JCUFF - armS(x, y) : y - 0.899) },
      { id: 'trim', f: (x, y, z) => jumper.collar(x, y, z) - 0.0012 },
    ],
  },
  {
    name: 'pullover',
    f: (x, y, z) => Math.min(pullover.f(x, y, z), y > 1.06 && z > 0.05 ? strings(x, y, z) : 1),
    brush: pullover.brush,
    solid: pullover.solid,
    cover: pullover.cover,
    nf: pullover.plain,
    mixN: (x, y, z) =>
      pullover.solid(x, y, z) < -0.004 || HOOD(x, y, z) < 0.004 || armS(x, y) > CUFF || strings(x, y, z) < 0.002
        ? 0
        : 0.8,
    box: [
      [-0.5, 0.82, -0.22],
      [0.5, 1.37, 0.2],
    ],
    cell: 0.0046,
    tris: 4300,
    weight: (x, y, z) => (y > 1.2 && Math.abs(x) < 0.09 ? 3 : strings(x, y, z) < 0.003 && z > 0.05 ? 3 : 1),
    bind: { kind: 'cloth', hem: 0.25, sleeve: 0.2 },
    areas: [
      // one pocket across the belly, its sides cut on a slant
      { id: 'pocket', f: pouch },
      { id: 'rib', f: (x, y) => (onSleeve(x, y) ? CUFF - armS(x, y) : y - 0.889) },
      { id: 'collar', f: (x, y, z) => (y > 1.17 ? HOOD(x, y, z) - 0.0016 : 1) },
      { id: 'front', f: panel(PFRONT) },
      // the parts of that panel that keep their own colour when nothing is printed on it
      { id: 'belly', f: (x, y, z) => Math.max(panel(PFRONT)(x, y, z), pouch(x, y, z)) },
      { id: 'string', f: (x, y, z) => Math.max(strings(x, y, z) - 0.001, 0.05 - z) },
      { id: 'back', f: panel([-0.115, 0.115, 0.935, 1.13], true) },
    ],
    print: { front: PFRONT, belly: PFRONT, string: PFRONT, back: [-0.115, 0.115, 0.935, 1.13] },
  },
  {
    name: 'knit',
    f: knit.f,
    brush: knit.brush,
    solid: knit.solid,
    collar: knit.collar,
    cover: knit.cover,
    nf: knit.plain,
    mixN: (x, y, z) => (knit.solid(x, y, z) < -0.004 || knit.collar(x, y, z) < 0.002 || armS(x, y) > 0.415 ? 0 : 0.85),
    box: [
      [-0.5, 0.8, -0.21],
      [0.5, 1.37, 0.21],
    ],
    cell: 0.0046,
    tris: 2800,
    weight: (x, y) => (y > 1.2 && Math.abs(x) < 0.09 ? 4 : 1),
    bind: { kind: 'cloth', hem: 0.15, sleeve: 0.2 },
    areas: [
      // wide stripes, each with a band of the colour between round it
      ...[
        ['soft', 0.008],
        ['stripe', -0.01],
      ].map(([id, more]) => {
        const at = (from) => Array.from({ length: 6 }, (_, i) => [from + 2 * i * WIDE + WIDE / 2 - more, from + 2 * i * WIDE + (3 * WIDE) / 2 + more]).flat(); // prettier-ignore
        return {
          id,
          cuts: hoopCuts(
            at(0.01).filter((v) => v < 0.42),
            at(0.875).filter((v) => v < 1.29),
          ),
          f: (x, y) => (onSleeve(x, y) ? bands(armS(x, y), 0.01, WIDE) : bands(y, 0.875, WIDE)) - more,
        };
      }),
      { id: 'rib', f: (x, y) => (onSleeve(x, y) ? JCUFF - armS(x, y) : y - 0.868) },
      { id: 'trim', f: (x, y, z) => knit.collar(x, y, z) - 0.0012 },
    ],
  },
  {
    name: 'rugby',
    f: rugby.f,
    brush: rugby.brush,
    solid: rugby.solid,
    collar: rugby.collar,
    cover: rugby.cover,
    nf: rugby.plain,
    mixN: (x, y, z) => (rugby.solid(x, y, z) < -0.004 || rugby.collar(x, y, z) < 0.002 || armS(x, y) > 0.41 ? 0 : 0.85),
    box: [
      [-0.5, 0.83, -0.2],
      [0.5, 1.37, 0.2],
    ],
    cell: 0.0045,
    tris: 2500,
    weight: (x, y) => (y > 1.17 && Math.abs(x) < 0.09 ? 4 : 1),
    bind: { kind: 'cloth', hem: 0.3, sleeve: 0.2 },
    areas: [
      {
        id: 'stripe',
        cuts: hoopCuts([0.077, 0.143, 0.209, 0.275, 0.341, 0.407], [0.895, 0.961, 1.027, 1.093, 1.159, 1.225]),
        f: hoops,
      },
      { id: 'cuff', f: (x, y) => (onSleeve(x, y) ? 0.417 - armS(x, y) : 1) },
      { id: 'placket', f: placket },
      { id: 'trim', f: (x, y, z) => rugby.collar(x, y, z) - 0.0012 },
      {
        id: 'button',
        fine: 0.004,
        f: dots(
          [1.135, 1.166].map((y) => frontAt(rugby.solid, 0, y)),
          0.0052,
        ),
      },
    ],
  },
  {
    name: 'jersey',
    f: jersey.f,
    brush: jersey.brush,
    solid: jersey.solid,
    collar: jersey.collar,
    cover: jersey.cover,
    nf: jersey.plain,
    mixN: (x, y, z) =>
      jersey.solid(x, y, z) < -0.004 || jersey.collar(x, y, z) < 0.002 || (onSleeve(x, y) && armS(x, y) > 0.225)
        ? 0
        : 0.85,
    box: [
      [-0.5, 0.82, -0.21],
      [0.5, 1.37, 0.21],
    ],
    cell: 0.0045,
    tris: 3400,
    weight: (x, y) => (y > 1.17 && Math.abs(x) < 0.09 ? 4 : 1),
    bind: { kind: 'cloth', hem: 0.35, sleeve: 0.45 },
    areas: [
      ...['front', 'back'].map((id, i) => ({
        id,
        cuts: [
          { f: armhole, on: () => true },
          { f: (x, y, z) => z, on: (x, y) => !onSleeve(x, y) },
        ],
        f: onBody(!!i),
      })),
      {
        id: 'cuff',
        cuts: [{ f: (x, y) => armS(x, y) - 0.209, on: onSleeve }],
        f: (x, y) => (onSleeve(x, y) ? 0.209 - armS(x, y) : 1),
      },
      { id: 'trim', f: (x, y, z) => jersey.collar(x, y, z) - 0.0012 },
    ],
    print: { front: JERSEY, back: JERSEY },
  },
];
