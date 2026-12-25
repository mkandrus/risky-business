// Two outfits from one summer photograph: a dark polo tucked into belted grey jeans, and a long white blouse over narrow black trousers,
// with a shoulder bag. Large plain shapes and few folds: nearly everything here is black or white, so every edge has to be a real one.
import { blade, bone, bounded, box, cord, egg, frame, loft, mirror, norm, smax, smin, smooth, union } from '../sdf.js';
import { gradient } from '../mesh.js';
import { ARM } from '../../../game/js/anim/skeleton.js';
import { armS, frontAt, make, onSleeve, onto, onTrunk, sleeve, trunk, ty } from './tops.js';
import { plain, sail, trousers } from './bottoms.js';
import { flesh, SH, WR } from './skin.js';
import { around } from './make.js';
const DOWN = [0, -1, 0],
  /** an area whose border is cut into the cloth, so it is one clean line. on: where it can be at all */
  edged = (id, f, on = () => true) => ({ id, cuts: [{ f, on }], f: (x, y, z) => (on(x, y, z) ? f(x, y, z) : 1) }),
  frontal = (x, y, z) => z > 0 && onTrunk(x, y),
  /** an open neck, a V down to `low`: negative inside it. k: how fast it widens, w: half as wide as it gets */
  vee = (low, k, w) => (x, y, z) => Math.max(Math.abs(x) - Math.min((y - low) * k, w), 0.01 - z),
  /** signed distance to a line in the front view, positive on the right of a -> b */
  side = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      nx = (b[1] - a[1]) / l,
      ny = -(b[0] - a[0]) / l;
    return (x, y) => (x - a[0]) * nx + (y - a[1]) * ny;
  },
  ARMWAY = (s) => s / ARM.wrist;
/** a shirt with an open neck, as a piece. o: V, low(x, z): its hem, over: it hangs over the trousers, trim(x, y, z): how far it is raised */
const shirt = (name, g, o) => {
  const lit = o.lit || (() => 1);
  const f = (x, y, z) => smax(g.f(x, y, z) - (z > 0 ? o.trim(x, y, z) : 0), -o.V(x, y, z), 0.0018);
  return {
    name,
    f,
    brush: g.brush.map((l) => ({
      ...l,
      on: (x, y, z) => l.on?.(x, y, z) !== false && (z < 0 || Math.abs(x) > 0.03 || y < o.clean),
    })),
    solid: g.solid,
    cover: (x, y, z, b) =>
      b.slot === 'bottom'
        ? !!o.over && y > o.low(x, z) + 0.032
        : b.slot === 'skin' && onSleeve(x, y)
          ? armS(x, y) > 0.03 && armS(x, y) < o.end - 0.035
          : onTrunk(x, y) && y < 1.205 && y > o.low(x, z) + (o.over ? 0.045 : -0.02) && o.V(x, y, z) > 0.012,
    nf: g.plain,
    mixN: (x, y, z) => (g.solid(x, y, z) < -0.004 || o.V(x, y, z) < 0.003 ? 0 : 0.85),
    box: [
      [-0.5, o.from, -0.25],
      [0.5, 1.37, 0.27],
    ],
    cell: 0.005,
    tris: 3800,
    weld: 0.0012,
    weight: (x, y, z) =>
      (onSleeve(x, y) ? armS(x, y) > o.end - 0.014 : y < o.low(x, z) + 0.014) ||
      (z > 0 && Math.abs(o.V(x, y, z)) < 0.012)
        ? 12
        : (onSleeve(x, y) ? armS(x, y) > o.end - 0.05 : y < o.low(x, z) + 0.05)
          ? 5
          : y > 1.2 && Math.abs(x) < 0.09
            ? 4
            : Math.abs(lit(x, y, z)) < 0.006
              ? 3
              : 1,
    bind: o.bind,
    areas: o.areas,
    strips: o.strips,
  };
};
/** a small extra piece on a shirt: a collar, buttons */
const NECK = egg([0, 1.13, -0.014], [0.16, 0.16, 0.11]),
  collarPiece = (name, f, edge, id = 'collar') => ({
    name,
    f,
    box: [
      [-0.14, 1.12, -0.15],
      [0.14, 1.34, 0.16],
    ],
    cell: 0.003,
    tris: 1100,
    // shaded as one plain curve, or the shadow of the chin tears on its folds
    nf: NECK,
    mixN: () => 1,
    weight: (x, y, z) => (Math.abs(edge(x, y, z)) < 0.008 ? 8 : 1),
    bind: { kind: 'cloth' },
    areas: [{ id, f: () => -1 }],
  }),
  buttons = (name, on, at, r) => ({
    name,
    f: union(0, ...at.map(([x, y]) => egg(onto(on, x, y, 0.003), [r, r, r * 0.6]))),
    box: [
      [-0.03, at[at.length - 1][1] - 0.03, 0.02],
      [0.04, at[0][1] + 0.03, 0.2],
    ],
    cell: 0.0024,
    tris: 90 * at.length,
    bind: { kind: 'cloth' },
    areas: [{ id: 'button', f: () => -1 }],
  });
/** a line drawn on the front of a garment, through [x, y] */
const drawn = (on, pts, id, w = 0.0024, up = [1, 0, 0]) => {
  const S = [];
  pts.forEach(([x, y], i) => {
    const n = pts[i + 1];
    for (let k = 0; k < (n ? 5 : 1); k++)
      S.push(onto(on, x + ((n?.[0] - x || 0) * k) / 5, y + ((n?.[1] - y || 0) * k) / 5, 0));
  });
  return { S, up, w, id };
};
// ---- the polo: falls straight from broad shoulders, tucked in, a little full over the belt
const PV = vee(1.184, 0.55, 0.027),
  polo = make({
    deep: 0.012,
    trunk: trunk([
      [0.76, 0.08, 0.09, 0.12, 2.5],
      [0.935, 0.088, 0.096, 0.134, 2.5],
      [0.957, 0.101, 0.108, 0.149, 2.6],
      [0.98, 0.114, 0.116, 0.162, 2.7],
      [1.01, 0.114, 0.112, 0.162, 2.7],
      [1.1, 0.107, 0.102, 0.15, 2.7],
      [1.16, 0.1, 0.097, 0.14, 2.6],
      [1.2, 0.089, 0.092, 0.129, 2.4, -0.004],
      [1.232, 0.073, 0.081, 0.108, 2.2, -0.01],
      [1.26, 0.061, 0.066, 0.081, 2.1, -0.015],
      [1.284, 0.052, 0.054, 0.061, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.037, 0.037, 0.023, 0.037],
        [0, 0.046, 0.047, 0.035, 0.048],
        [0.09, 0.053, 0.055, 0.0405, 0.058],
        [0.2, 0.05, 0.052, 0.041, 0.054],
        [0.3, 0.0455, 0.0475, 0.037, 0.049],
        [0.392, 0.042, 0.043, 0.033, 0.044],
        [0.41, 0.0365, 0.037, 0.0285, 0.036],
        [0.47, 0.036, 0.0365, 0.028, 0.035],
      ],
      [0.02, 0.004],
    ),
    hem: 0.957,
    end: 0.452,
    tf: [
      // two pulls from the belt up into the chest, one behind
      {
        p: [
          [ty(1.12), -38, 0.02, 0.002],
          [ty(1.04), -32, 0.04, 0.009],
          [ty(0.97), -24, 0.045, 0.011],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.1), 58, 0.02, 0.002],
          [ty(1.03), 50, 0.04, 0.01],
          [ty(0.97), 40, 0.045, 0.011],
        ],
        lean: [-1, 0, 0],
      },
      {
        p: [
          [ty(1.11), 132, 0.02, 0.002],
          [ty(1.03), 142, 0.045, 0.01],
          [ty(0.97), 150, 0.05, 0.011],
        ],
        lean: [1, 0, 0],
      },
    ],
    ink: [
      {
        p: [
          [ty(1.07), -34, 0.02, 0.002],
          [ty(1.02), -29, 0.036, 0.011],
          [ty(0.968), -22, 0.042, 0.015],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.045), 51, 0.02, 0.002],
          [ty(1.005), 45, 0.034, 0.01],
          [ty(0.968), 39, 0.04, 0.014],
        ],
        lean: [-1, 0, 0],
      },
      {
        p: [
          [ty(1.15), -74, 0.02, 0.013],
          [ty(1.1), -58, 0.036, 0.011],
          [ty(1.075), -42, 0.03, 0],
        ],
      },
      {
        p: [
          [ty(1.05), 143, 0.03, 0.002],
          [ty(1.0), 149, 0.045, 0.011],
          [ty(0.968), 153, 0.05, 0.014],
        ],
        lean: [1, 0, 0],
      },
    ],
    inkArm: [
      [
        [ARMWAY(0.21), 130, 0.02, 0.013],
        [ARMWAY(0.235), 80, 0.03, 0.012],
        [ARMWAY(0.225), 30, 0.02, 0],
      ],
      [
        [ARMWAY(0.35), 150, 0.02, 0.01],
        [ARMWAY(0.366), 95, 0.026, 0.011],
        [ARMWAY(0.356), 45, 0.02, 0],
      ],
    ],
  }),
  // the strip with the buttons, down from the neck and round the opening
  strip = (x, y, z) => Math.max(Math.min(Math.abs(x) - 0.0145, PV(x, y, z) - 0.011), 1.092 - y, y - 1.25),
  // the collar: a leaf on either side with a point in front, a plain band behind
  TIP = [0.046, 1.168],
  leafOut = side(TIP, [0.058, 1.24]),
  leafLow = side([0.01, 1.203], TIP),
  polEdge = (x, y, z) => {
    const X = Math.abs(x),
      q = z + 0.014,
      back = Math.hypot(x, q) + Math.max(0, 1.27 - y) * 0.8 - 0.071,
      w = smooth(0.0, 0.04, z);
    return back * (1 - w) + smax(leafOut(X, y), leafLow(X, y), 0.002) * w;
  },
  polCollar = (x, y, z) =>
    smax(
      smax(
        smax(Math.abs(polo.solid(x, y, z) - 0.0062) - 0.0046, Math.max(polEdge(x, y, z), y - 1.302), 0.003),
        0.0445 - Math.hypot(x, (z + 0.017) * 0.92),
        0.002,
      ),
      -vee(1.187, 0.55, 0.026)(x, y, z),
      0.0015,
    );
/** one flat stroke of light on dark cloth, pointed at both ends, from a to b, w: half as wide in the middle. negative inside */
const stroke =
    ([ax, ay], [bx, by], w) =>
    (x, y) => {
      const ex = bx - ax,
        ey = by - ay,
        l = Math.hypot(ex, ey),
        t = ((x - ax) * ex + (y - ay) * ey) / (l * l);
      return (
        Math.abs(((x - ax) * ey - (y - ay) * ex) / l) -
        w * Math.sin(Math.PI * Math.max(0, Math.min(1, t))) +
        l * Math.max(0, -t, t - 1)
      );
    },
  chestLight = [stroke([0.094, 1.165], [0.052, 0.985], 0.0085), stroke([-0.106, 1.15], [-0.07, 1.0], 0.0065)],
  backLight = [stroke([0.105, 1.19], [0.082, 0.99], 0.009), stroke([-0.085, 1.17], [-0.105, 1.02], 0.007)],
  // down the outside of each arm, in two
  armLight = (x, y, z) => {
    const s = armS(x, y);
    return Math.min(
      stroke([0.03, 0.012], [0.225, 0.026], 0.0095)(s, z),
      stroke([0.255, 0.004], [0.385, 0.012], 0.0075)(s, z),
    );
  },
  outer = (x, y) => onSleeve(x, y) && Math.abs(x) - ARM.x + y - ARM.y > 0.012;
// ---- the blouse: long and loose, a shirt tail in front and behind, a soft slit at each side
const BV = vee(1.142, 0.62, 0.036),
  tail = (a) => {
    const q = Math.abs(Math.abs(a) - Math.PI / 2 - 0.06);
    return 0.036 * smooth(0.95, 0.1, q) + 0.036 * Math.max(0, 1 - q / 0.13);
  },
  BHEM = 0.752,
  low = (x, z) => BHEM + tail(Math.atan2(x, z)),
  longTrunk = (rows) =>
    loft({
      a: [0, 0.66, 0],
      b: [0, 1.32, 0],
      rows: rows.map(([y, f, b, s, n = 2.6, sh = 0]) => [(y - 0.66) / 0.66, f, b, s, s, n, sh]),
      ends: [0.004, 0.01],
    }),
  airy = make({
    deep: 0.014,
    trunk: longTrunk([
      [0.66, 0.156, 0.166, 0.194, 2.4],
      [0.78, 0.146, 0.157, 0.187, 2.4],
      [0.88, 0.134, 0.143, 0.176, 2.4],
      [0.98, 0.122, 0.122, 0.161, 2.5],
      [1.08, 0.112, 0.106, 0.148, 2.5],
      [1.16, 0.103, 0.099, 0.14, 2.5],
      [1.2, 0.091, 0.094, 0.13, 2.4, -0.004],
      [1.232, 0.074, 0.082, 0.109, 2.2, -0.01],
      [1.26, 0.061, 0.066, 0.081, 2.1, -0.015],
      [1.284, 0.052, 0.054, 0.061, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.037, 0.037, 0.024, 0.037],
        [0, 0.047, 0.048, 0.036, 0.05],
        [0.08, 0.057, 0.059, 0.043, 0.064],
        [0.18, 0.06, 0.063, 0.045, 0.071],
        [0.29, 0.059, 0.062, 0.044, 0.07],
        [0.338, 0.056, 0.059, 0.042, 0.064],
        [0.35, 0.049, 0.051, 0.037, 0.053],
        [0.4, 0.05, 0.052, 0.038, 0.054],
      ],
      [0.02, 0.004],
    ),
    hem: BHEM,
    end: 0.388,
    wave: tail,
    tf: [
      {
        p: [
          [ty(1.12), -44, 0.02, 0.003],
          [ty(1.0), -36, 0.045, 0.012],
          [ty(0.86), -29, 0.055, 0.016],
          [ty(0.74), -26, 0.055, 0.016],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.1), 50, 0.02, 0.003],
          [ty(0.98), 46, 0.045, 0.012],
          [ty(0.84), 40, 0.055, 0.016],
          [ty(0.74), 38, 0.055, 0.016],
        ],
        lean: [-1, 0, 0],
      },
      {
        p: [
          [ty(1.12), 140, 0.02, 0.003],
          [ty(0.98), 148, 0.05, 0.013],
          [ty(0.76), 154, 0.055, 0.017],
        ],
        lean: [1, 0, 0],
      },
    ],
    ink: [
      {
        p: [
          [ty(1.0), -35, 0.03, 0.002],
          [ty(0.88), -28, 0.045, 0.011],
          [ty(0.765), -25, 0.05, 0.016],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(0.94), 45, 0.03, 0.002],
          [ty(0.85), 40, 0.04, 0.01],
          [ty(0.77), 37, 0.046, 0.014],
        ],
        lean: [-1, 0, 0],
      },
      {
        p: [
          [ty(1.14), -74, 0.02, 0.013],
          [ty(1.09), -58, 0.036, 0.011],
          [ty(1.06), -42, 0.03, 0],
        ],
      },
      {
        p: [
          [ty(1.02), 148, 0.03, 0.002],
          [ty(0.9), 152, 0.05, 0.011],
          [ty(0.765), 155, 0.055, 0.016],
        ],
        lean: [1, 0, 0],
      },
    ],
    inkArm: [
      [
        [ARMWAY(0.2), 135, 0.02, 0.013],
        [ARMWAY(0.235), 85, 0.03, 0.012],
        [ARMWAY(0.222), 35, 0.02, 0],
      ],
    ],
  }),
  // the hem folded over round the opening
  lip = (x, y, z) => Math.max(BV(x, y, z) - 0.0085, 1.13 - y, y - 1.262),
  // a small collar that stands up round the neck and falls open in front
  STAND = loft({
    a: [0, 1.24, -0.017],
    b: [0, 1.32, -0.017],
    rows: [
      [0, 0.066, 0.058, 0.067, 0.067, 2],
      [0.4, 0.061, 0.0545, 0.061, 0.061, 2],
      [1, 0.066, 0.053, 0.06, 0.06, 2],
    ],
    ends: [null, null],
  }),
  standTop = (x, y, z) => y - 1.299 + 0.022 * smooth(0.0, 0.05, z),
  stand = (x, y, z) =>
    smax(
      smax(
        Math.abs(STAND(x, y, z)) - 0.0036,
        smax(standTop(x, y, z), 1.256 - 0.014 * smooth(0, 0.05, z) - y, 0.003),
        0.003,
      ),
      -Math.max(Math.abs(x) - 0.0335, 0.01 - z),
      0.003,
    );
// ---- the striped shirt: worn out over the trousers, open at the neck over a white tee, sleeves rolled to the elbow
const OV = vee(1.183, 0.8, 0.034),
  // only the neck itself is a hole; below it one looks at the tee
  OHOLE = (x, y, z) => Math.max(Math.abs(x) - 0.034, 1.229 + 6 * x * x - y, 0.01 - z),
  OHEM = 0.79,
  oxLow = (x, z) => OHEM + 0.8 * tail(Math.atan2(x, z)),
  oxford = make({
    deep: 0.013,
    trunk: longTrunk([
      [0.66, 0.138, 0.148, 0.178, 2.5],
      [0.8, 0.13, 0.141, 0.173, 2.5],
      [0.9, 0.124, 0.132, 0.168, 2.5],
      [0.99, 0.12, 0.119, 0.163, 2.6],
      [1.08, 0.112, 0.105, 0.152, 2.6],
      [1.16, 0.102, 0.098, 0.141, 2.6],
      [1.2, 0.09, 0.093, 0.13, 2.4, -0.004],
      [1.232, 0.073, 0.081, 0.108, 2.2, -0.01],
      [1.26, 0.061, 0.066, 0.081, 2.1, -0.015],
      [1.284, 0.052, 0.054, 0.061, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.037, 0.037, 0.023, 0.037],
        [0, 0.046, 0.047, 0.035, 0.048],
        [0.09, 0.053, 0.055, 0.041, 0.058],
        [0.17, 0.051, 0.053, 0.041, 0.056],
        [0.196, 0.049, 0.051, 0.04, 0.053],
        [0.204, 0.0545, 0.0565, 0.045, 0.058],
        [0.24, 0.0545, 0.0565, 0.045, 0.058],
        [0.3, 0.053, 0.055, 0.044, 0.056],
      ],
      [0.02, 0.004],
    ),
    hem: OHEM,
    end: 0.248,
    wave: (a) => 0.8 * tail(a),
    tf: [
      {
        p: [
          [ty(1.1), -40, 0.02, 0.002],
          [ty(0.99), -34, 0.04, 0.009],
          [ty(0.8), -28, 0.05, 0.012],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.1), 138, 0.02, 0.002],
          [ty(0.98), 146, 0.045, 0.01],
          [ty(0.8), 152, 0.05, 0.013],
        ],
        lean: [1, 0, 0],
      },
    ],
    ink: [
      {
        p: [
          [ty(0.96), -33, 0.02, 0.002],
          [ty(0.88), -29, 0.04, 0.01],
          [ty(0.805), -26, 0.046, 0.014],
        ],
        lean: [1, 0, 0],
      },
      {
        p: [
          [ty(1.14), -74, 0.02, 0.013],
          [ty(1.09), -58, 0.036, 0.011],
          [ty(1.06), -42, 0.03, 0],
        ],
      },
    ],
  }),
  oxStrip = (x, y, z) => Math.max(Math.abs(x) - 0.0155, y - 1.2, 0.01 - z),
  oxCollar = (x, y, z) =>
    smax(
      smax(
        smax(Math.abs(oxford.solid(x, y, z) - 0.0062) - 0.0046, Math.max(polEdge(x, y, z), y - 1.302), 0.003),
        0.0445 - Math.hypot(x, (z + 0.017) * 0.92),
        0.002,
      ),
      -vee(1.194, 0.62, 0.025)(x, y, z),
      0.0015,
    ),
  // stripes evenly spaced round the chest, straight down; and down the arms as far as the roll
  round0 = around({ a: [0, 0.76, 0], b: [0, 1.32, 0] }, (x, y, z) =>
    Math.abs(x) > 0.2 ? 0.05 : oxford.solid(x, y, z),
  ),
  armRound = around({ a: SH, b: WR }, oxford.solid, 0.12),
  spaced = (n) => {
    const P = Array.from({ length: 361 }, (_, i) => round0(ty(1.0), i)),
      L = [0];
    for (let i = 1; i < 361; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]));
    return Array.from({ length: n }, (_, k) => L.findIndex((l) => l >= ((k + 0.5) / n) * L[360]));
  },
  stripes = [
    ...spaced(38).map((a) => {
      const flank = Math.abs(Math.sin((a * Math.PI) / 180)) > 0.86,
        S = [];
      for (let y = 0.795; y <= (flank ? 1.07 : 1.225); y += 0.0215) S.push(round0(ty(y), a));
      return {
        S,
        up: a < 45 || a > 315 || (a > 135 && a < 225) ? [1, 0, 0] : [0, 0, 1],
        w: 0.0046,
        id: 'stripe',
        on: (x, y, z) =>
          onTrunk(x, y) && y > oxLow(x, z) + 0.006 && (z < 0 || (OV(x, y, z) > 0.004 && Math.abs(x) > 0.019)),
      };
    }),
    ...[0, 40, 80, 120, 160, 200, 320].flatMap((a) => {
      const S = [];
      for (let s = 0.045; s <= 0.196; s += 0.0215) S.push(armRound(ARMWAY(s), a));
      const c = Math.abs(Math.cos((a * Math.PI) / 180)) > 0.7;
      return [1, -1].map((k) => ({
        S: S.map(([x, y, z]) => [x * k, y, z]),
        up: c ? [k, 1, 0] : [0, 0, 1],
        w: 0.0046,
        id: 'stripe',
        on: (x, y) => onSleeve(x, y),
      }));
    }),
  ];
// ---- grey jeans, washed pale on the thighs, with a belt through their loops
const jean = trousers({
    deep: 0.012,
    rows: [
      [0.94, 0.078, 0.093, 0.066, 0.07],
      [0.85, 0.086, 0.103, 0.077, 0.073],
      [0.74, 0.087, 0.098, 0.083, 0.073],
      [0.6, 0.083, 0.09, 0.083, 0.07],
      [0.46, 0.079, 0.087, 0.08, 0.068],
      [0.3, 0.079, 0.089, 0.08, 0.068],
      [0.15, 0.081, 0.092, 0.082, 0.069],
      [0.0, 0.082, 0.093, 0.083, 0.07],
    ],
    hem: (x, y, z) => 0.05 + 0.036 * smooth(-0.03, 0.08, z) - y,
    rolls: [[0.15, 0.013, 0.07, -0.014, -15, 0.45]],
    rollsR: [[0.142, 0.013, 0.07, 0.014, 50, 0.45]],
    folds: [],
    ink: [
      {
        p: [
          [0.8, -28, 0.02, 0],
          [0.758, 5, 0.04, 0.013],
          [0.7, 40, 0.03, 0],
        ].map(([y, ...q]) => [(0.94 - y) / 0.94, ...q]),
        lean: DOWN,
      },
      {
        p: [
          [0.505, 125, 0.02, 0],
          [0.47, 165, 0.042, 0.014],
          [0.49, 205, 0.02, 0],
        ].map(([y, ...q]) => [(0.94 - y) / 0.94, ...q]),
        lean: DOWN,
      },
      {
        p: [
          [0.5, -35, 0.02, 0],
          [0.462, 10, 0.036, 0.011],
          [0.48, 52, 0.02, 0],
        ].map(([y, ...q]) => [(0.94 - y) / 0.94, ...q]),
        lean: DOWN,
      },
    ],
  }),
  BELT = 0.9435,
  beltF = (x, y, z) => smax(jean.solid(x, Math.min(y, 0.952), z) - 0.0068, Math.abs(y - BELT) - 0.0122, 0.002),
  zb = frontAt(jean.solid, 0.004, BELT)[2],
  buckle = box([0.004, BELT, zb + 0.0085], [0.0215, 0.0148, 0.0042], 0.0025),
  loops = (x, y, z) => {
    const X = Math.abs(x),
      at = z > 0 ? 0.074 : 0.062;
    return Math.abs(z) < 0.03
      ? 1
      : smax(
          smax(jean.solid(x, y, z) - 0.0098, Math.abs(X - at) - 0.0068, 0.0015),
          Math.abs(y - BELT) - 0.0165,
          0.0015,
        );
  },
  seat = (x, y, z) => {
    const u = Math.abs(x) - 0.083,
      v = y - 0.79 + u * 0.12;
    return Math.max(Math.abs(u) - 0.045, v - 0.05, -0.045 - v - 0.3 * (0.045 - Math.abs(u)), z + 0.03);
  },
  // one pale shape down the front of each thigh, narrow at the knee
  fade = (x, y, z) => {
    const X = Math.abs(x) - 0.098 - 0.012 * smooth(0.6, 0.8, y),
      h = (y - 0.43) / 0.37,
      // full under the pocket, drawn out to a long point at the knee
      w = h < 0 || h > 1 ? 0 : 0.036 * Math.sin(Math.PI * h ** 1.5) ** 0.8;
    return Math.max(Math.abs(X) - w, 0.43 - y, y - 0.8, 0.01 - z);
  },
  round = (g, pts, w, id, up = [0, 0, 1]) =>
    [1, -1].map((s) => {
      const S = [];
      pts.forEach(([y, d], i) => {
        const n = pts[i + 1];
        for (let k = 0; k < (n ? 5 : 1); k++)
          S.push(g.on(y + ((n?.[0] - y || 0) * k) / 5, d + ((n?.[1] - d || 0) * k) / 5, s));
      });
      return { S, up, w, id };
    });
// ---- narrow black trousers down to the ankle bone, pressed flat
const thin = trousers({
  deep: 0.012,
  rows: [
    [0.94, 0.074, 0.088, 0.064, 0.068],
    [0.85, 0.08, 0.097, 0.073, 0.072],
    [0.74, 0.079, 0.09, 0.0735, 0.071],
    [0.6, 0.0705, 0.076, 0.066, 0.062],
    [0.46, 0.0615, 0.067, 0.058, 0.055],
    [0.3, 0.056, 0.0685, 0.0555, 0.0515],
    [0.15, 0.051, 0.0605, 0.05, 0.047],
    [0.0, 0.05, 0.059, 0.049, 0.046],
  ],
  hem: (x, y) => 0.122 - y,
  rolls: [],
  folds: [],
  ink: [
    {
      p: [
        [0.8, -30, 0.02, 0],
        [0.755, 5, 0.04, 0.013],
        [0.7, 40, 0.03, 0],
      ].map(([y, ...q]) => [(0.94 - y) / 0.94, ...q]),
      lean: DOWN,
    },
    {
      p: [
        [0.505, 125, 0.02, 0],
        [0.47, 165, 0.04, 0.013],
        [0.49, 205, 0.02, 0],
      ].map(([y, ...q]) => [(0.94 - y) / 0.94, ...q]),
      lean: DOWN,
    },
    {
      p: [
        [0.485, -40, 0.02, 0],
        [0.452, 8, 0.032, 0.01],
        [0.47, 50, 0.02, 0],
      ].map(([y, ...q]) => [(0.94 - y) / 0.94, ...q]),
      lean: DOWN,
    },
  ],
});
const legs = (name, g, o) => ({
  name,
  f: o.f || g.f,
  brush: g.brush.map((l) => ({ ...l, on: (x, y, z) => l.on(x, y, z) && y < 0.92 })),
  solid: g.solid,
  cover: (x, y, z, b) =>
    g.cover(x, y, z, b) || (b.slot === 'skin' && Math.abs(x) < 0.28 && y > o.hem + 0.05 && y < 0.955),
  box: [
    [-0.27, 0, -0.2],
    [0.27, 0.99, 0.2],
  ],
  cell: 0.0046,
  tris: o.tris,
  nf: g.plain,
  mixN: (x, y, z) => (g.solid(x, y, z) < -0.004 || y < o.hem + 0.05 || y > 0.925 ? 0 : 0.78),
  weight: (x, y) => (y < o.hem + 0.012 ? 6 : y > 0.92 ? (o.top ?? 1) : 1),
  bind: { kind: 'cloth', cuff: o.cuff },
  areas: o.areas,
  strips: o.strips,
});
// ---- the bag: a broad strap over their left shoulder, straight down in front and behind, a rounded bag at the left hip, half behind it
const ring = around(
    { a: [0, 0.76, 0], b: [0, 1.32, 0] },
    (x, y, z) => (Math.abs(x) > 0.215 ? 0.05 : airy.solid(x, y, z)),
    0.26,
  ),
  AX = frame(norm([0.9, 0, -0.44]), [0, 1, 0]),
  C = [0.214, 0.795, -0.088],
  at = (a, b, c) => [0, 1, 2].map((i) => C[i] + AX[0][i] * a + AX[1][i] * b + AX[2][i] * c),
  lifted = (p, k = 0.007) => {
    const l = Math.hypot(p[0], p[2]) || 1;
    return [p[0] + (p[0] / l) * k, p[1], p[2] + (p[2] / l) * k];
  },
  over = (x, z) => {
    let y = 1.4;
    for (let i = 0; i < 60; i++) {
      const d = airy.solid(x, y, z);
      if (d < 1e-4) break;
      y -= d * 0.7;
    }
    return [x, y + 0.005, z];
  },
  // [height, degrees towards their left]
  trail = (list, n = 3) => {
    const out = [];
    list.forEach(([y, a], i) => {
      const m = list[i + 1];
      for (let k = 0; k < (m ? n : 1); k++)
        out.push(lifted(ring((y + ((m?.[0] - y || 0) * k) / n - 0.76) / 0.56, -(a + ((m?.[1] - a || 0) * k) / n))));
    });
    return out;
  },
  way = [
    at(0.044, 0.062, -0.004),
    ...trail([
      [0.9, 78],
      [0.96, 65],
      [1.03, 55],
      [1.1, 48],
      [1.16, 45],
      [1.2, 47],
    ]),
    over(0.084, 0.03),
    over(0.087, -0.01),
    over(0.084, -0.05),
    ...trail([
      [1.185, 132],
      [1.12, 131],
      [1.05, 127],
      [0.98, 122],
      [0.91, 116],
    ]),
    at(-0.044, 0.062, -0.004),
  ],
  // no kinks, and never inside the cloth
  smoothed = [0, 1, 2, 3].reduce(
    (l) =>
      l.map((p, i) => {
        if (!l[i - 1] || !l[i + 1]) return p;
        const q = p.map((v, k) => (l[i - 1][k] + 2 * v + l[i + 1][k]) / 4),
          n = gradient(airy.solid, ...q, 0.004),
          d = Math.max(0, 0.0065 - airy.solid(...q));
        return q.map((v, k) => v + n[k] * d);
      }),
    way,
  ),
  bandF = blade(
    smoothed.map((p) => [...p, 0.0205, 0.0052]),
    { from: [0.03, 1.02, -0.005], n: 72, ridge: 0 },
  ),
  bagBody = box(C, [0.064, 0.07, 0.027], 0.024, AX),
  bagPocket = box(at(0, -0.018, 0.022), [0.053, 0.042, 0.013], 0.012, AX),
  bagZip = box(at(0, 0.036, 0.0262), [0.047, 0.0032, 0.0022], 0.001, AX),
  bagHold = union(
    0,
    box(at(0.044, 0.066, -0.004), [0.02, 0.014, 0.0075], 0.004, AX),
    box(at(-0.044, 0.066, -0.004), [0.02, 0.014, 0.0075], 0.004, AX),
  ),
  bagF = (x, y, z) =>
    smin(smin(smin(bagBody(x, y, z), bagPocket(x, y, z), 0.0012), bagZip(x, y, z), 0.0005), bagHold(x, y, z), 0.002);
// ---- a round dark stone on a thin chain, on the skin
const chestAt = (x, y, up) => {
    let z = 0.2;
    for (let k = 0; k < 60; k++) {
      const d = flesh(x, y, z);
      if (d < 2e-4) break;
      z -= d * 0.7;
    }
    return [x, y, z + up];
  },
  chain = mirror(
    cord(
      [
        [0.05, 1.27],
        [0.042, 1.243],
        [0.029, 1.217],
        [0.014, 1.198],
        [0, 1.191],
      ].map(([x, y]) => [...chestAt(x, y, 0.0016), 0.0018]),
      0,
      8,
    ),
  ),
  stone = egg(chestAt(0, 1.18, 0.003), [0.0095, 0.0095, 0.005]);
void bone;
void bounded;
// ---- very wide washed jeans that somebody has sewn their treasures on: a heart, lace, strings of beads
const HEART = [-0.112, 0.742],
  // in front view, negative inside. r: how big
  heart = (x, y, r) => {
    const X = Math.abs(x - HEART[0]) / r,
      Y = (y - HEART[1]) / r,
      lobe = Math.hypot(X - 0.5, Y - 0.3) - 0.56,
      tip = Math.max((X + Y * -0.78 - 1.0) * 0.79, Y - 0.32, -Y - 1.25);
    return Math.min(lobe, Math.max(tip, -1.25 - Y, X - 1)) * r;
  },
  ringHeart = (x, y) => Math.max(heart(x, y, 0.047), -heart(x, y + 0.001, 0.026)),
  ahead = (z) => z > 0.01,
  /** points along a smooth line through pts, evenly spaced */
  string = (pts, gap) => {
    const P = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b, c, d] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
      for (let k = 0; k < 24; k++) {
        const t = k / 24,
          h = (n) =>
            0.5 *
            (2 * b[n] +
              (c[n] - a[n]) * t +
              (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
              (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
        P.push([h(0), h(1)]);
      }
    }
    const out = [];
    let run = gap;
    for (let i = 1; i < P.length; i++) {
      const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      run += l;
      if (run >= gap) out.push([...P[i], (P[i][0] - P[i - 1][0]) / l, (P[i][1] - P[i - 1][1]) / l]), (run = 0);
    }
    return out;
  },
  /** beads on a string: short flat pieces, the colours in turn */
  beads = (pts, ids, { gap = 0.0125, w = 0.0098, long = 0.0088 } = {}) =>
    string(pts, gap).map(([x, y, u, v], i) => ({
      S: [-0.5, 0, 0.5].map((k) => onto(sail.solid, x + u * long * k, y + v * long * k, 0)),
      up: [-v, u, 0],
      w,
      id: ids[i % ids.length],
    })),
  /** a crumpled ribbon of lace: broad pieces that change direction */
  lace = (pts, w) =>
    pts.slice(1).map(([x, y], i) => {
      const [a, b] = pts[i],
        l = Math.hypot(x - a, y - b);
      return {
        S: [-0.08, 0.25, 0.5, 0.75, 1.08].map((k) => onto(sail.solid, a + (x - a) * k, b + (y - b) * k, 0)),
        up: [-(y - b) / l, (x - a) / l, 0],
        w: w * (i % 2 ? 0.8 : 1),
        id: 'lace',
      };
    }),
  washed = (x, y, z) => {
    const h = (y - 0.36) / 0.42,
      w = h < 0 || h > 1 ? 0 : 0.034 * Math.sin(Math.PI * h) ** 0.7;
    return Math.max(Math.abs(Math.abs(x) - 0.108) - w, 0.36 - y, y - 0.78, 0.01 - z);
  };
// ---- navy work trousers with a cord: two big flat pockets sewn on in front, from the waist to the middle of the thigh
const flank = (x, y, z) => {
    const X = Math.abs(x);
    return Math.max(0.066 - X, y - 0.85, 0.6 - y, -(z - 0.012), X - 0.2);
  },
  pull = [1, -1].map((s) => ({
    S: [
      [0.003, 0.885],
      [0.008, 0.865],
      [0.013, 0.838],
      [0.011, 0.81],
    ].map(([x, y]) => onto(plain.solid, x * s, y - (s > 0 ? 0 : 0.012), 0.003)),
    up: [1, 0, 0],
    w: 0.0062,
    id: 'cord',
  }));
// ---- old canvas trousers: straight and roomy, a little narrower at the bottom, and they end above the ankle
const old = trousers({
    rows: [
      [0.94, 0.079, 0.096, 0.067, 0.07],
      [0.85, 0.088, 0.108, 0.082, 0.073],
      [0.74, 0.093, 0.106, 0.092, 0.074],
      [0.6, 0.092, 0.1, 0.094, 0.073],
      [0.46, 0.089, 0.097, 0.092, 0.071],
      [0.3, 0.085, 0.095, 0.087, 0.069],
      [0.16, 0.081, 0.092, 0.082, 0.067],
      [0.0, 0.08, 0.091, 0.081, 0.066],
    ],
    hem: (x, y, z) => 0.152 + 0.014 * smooth(-0.03, 0.08, z) - y,
    rolls: [[0.235, 0.012, 0.07, -0.014, -15, 0.4]],
    rollsR: [[0.225, 0.012, 0.07, 0.014, 40, 0.4]],
    folds: [],
    ink: [],
  }),
  // worn pale over the thighs and the knees
  worn = (x, y, z) => {
    const h = (y - 0.33) / 0.44,
      w = h < 0 || h > 1 ? 0 : 0.03 * Math.sin(Math.PI * h) ** 0.7;
    return Math.max(Math.abs(Math.abs(x) - 0.1) - w, 0.33 - y, y - 0.77, 0.01 - z);
  };
// ---- a plain close top with long sleeves and a round neck, down to the hip
const plainTop = make({
    deep: 0.012,
    trunk: trunk([
      [0.76, 0.092, 0.099, 0.143, 2.4],
      [0.9, 0.09, 0.1, 0.14, 2.4],
      [0.95, 0.086, 0.098, 0.132, 2.4],
      [1.01, 0.084, 0.094, 0.125, 2.4],
      [1.07, 0.09, 0.094, 0.129, 2.5],
      [1.13, 0.095, 0.094, 0.133, 2.6],
      [1.17, 0.093, 0.092, 0.132, 2.5],
      [1.2, 0.085, 0.088, 0.124, 2.4, -0.004],
      [1.232, 0.07, 0.078, 0.104, 2.2, -0.01],
      [1.26, 0.059, 0.064, 0.079, 2.1, -0.015],
      [1.284, 0.051, 0.053, 0.06, 2, -0.018],
      [1.32, 0.02, 0.022, 0.022, 2, -0.018],
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.036, 0.036, 0.023, 0.036],
        [0, 0.044, 0.045, 0.034, 0.046],
        [0.09, 0.047, 0.049, 0.037, 0.051],
        [0.2, 0.043, 0.045, 0.036, 0.046],
        [0.3, 0.039, 0.041, 0.033, 0.042],
        [0.4, 0.035, 0.036, 0.0285, 0.036],
        [0.47, 0.034, 0.035, 0.0275, 0.0345],
      ],
      [0.02, 0.004],
    ),
    hem: 0.9,
    end: 0.456,
    tf: [],
    ink: [
      {
        p: [
          [ty(1.15), -74, 0.02, 0.013],
          [ty(1.1), -58, 0.036, 0.011],
          [ty(1.075), -42, 0.03, 0],
        ],
      },
      {
        p: [
          [ty(1.0), 54, 0.02, 0.002],
          [ty(0.985), 40, 0.034, 0.009],
          [ty(0.99), 24, 0.03, 0],
        ],
      },
    ],
    inkArm: [
      [
        [ARMWAY(0.21), 130, 0.02, 0.012],
        [ARMWAY(0.235), 80, 0.03, 0.011],
        [ARMWAY(0.225), 30, 0.02, 0],
      ],
    ],
  }),
  // the round neck: all above a plane that drops toward the front
  crew = (x, y, z) => 1.262 - 0.34 * (z + 0.02) - y;
export const duoTops = [
  shirt('close', plainTop, {
    V: crew,
    from: 0.8,
    low: () => 0.9,
    over: 1,
    end: 0.456,
    clean: 1.06,
    lit: (x, y, z) =>
      onSleeve(x, y)
        ? outer(x, y)
          ? armLight(x, y, z)
          : 1
        : Math.min(...(z > 0 ? chestLight : backLight).map((f) => f(x, y))),
    trim: () => 0,
    bind: { kind: 'cloth', hem: 0.1, sleeve: 0.06 },
    areas: [
      // a dark band round their left wrist
      edged(
        'band',
        (x, y) => 0.424 - armS(x, y),
        (x, y) => onSleeve(x, y) && x > 0,
      ),
      edged(
        'trim',
        (x, y, z) => crew(x, y, z) - 0.0085,
        (x, y) => onTrunk(x, y) && y > 1.19,
      ),
      ...chestLight.map((f) => edged('sheen', f, (x, y, z) => z > 0.02 && f(x, y) < 0.02 && onTrunk(x, y))),
      ...backLight.map((f) => edged('sheen', f, (x, y, z) => z < -0.02 && f(x, y) < 0.02 && onTrunk(x, y))),
      edged('sheen', armLight, (x, y, z) => outer(x, y) && armLight(x, y, z) < 0.02),
    ],
  }),
  shirt('polo', polo, {
    V: PV,
    from: 0.84,
    low: () => 0.957,
    end: 0.452,
    clean: 1.06,
    lit: (x, y, z) =>
      onSleeve(x, y)
        ? outer(x, y)
          ? armLight(x, y, z)
          : 1
        : Math.min(...(z > 0 ? chestLight : backLight).map((f) => f(x, y))),
    trim: (x, y, z) => 0.0026 * smooth(0.0012, -0.0012, strip(x, y, z)),
    bind: { kind: 'cloth', hem: 0, sleeve: 0.12 },
    areas: [
      edged('placket', strip, (x, y, z) => frontal(x, y, z) && y > 1.07),
      edged(
        'cuff',
        (x, y) => 0.407 - armS(x, y),
        (x, y) => onSleeve(x, y),
      ),
      ...chestLight.map((f) => edged('sheen', f, (x, y, z) => z > 0.02 && f(x, y) < 0.02 && onTrunk(x, y))),
      ...backLight.map((f) => edged('sheen', f, (x, y, z) => z < -0.02 && f(x, y) < 0.02 && onTrunk(x, y))),
      edged('sheen', armLight, (x, y, z) => outer(x, y) && armLight(x, y, z) < 0.02),
    ],
  }),
  collarPiece('polo-co', polCollar, polEdge),
  buttons(
    'polo-bits',
    polo.solid,
    [
      [0, 1.168],
      [0, 1.122],
    ],
    0.0058,
  ),
  shirt('airy', airy, {
    V: BV,
    from: 0.7,
    low,
    over: 1,
    end: 0.388,
    clean: 0.96,
    trim: (x, y, z) => 0.0024 * smooth(0.0012, -0.0012, lip(x, y, z)),
    bind: { kind: 'cloth', hem: 0.34, hemLow: 0.76, sleeve: 0.4 },
    areas: [
      edged('trim', lip, (x, y, z) => frontal(x, y, z) && y > 1.1),
      edged(
        'cuff',
        (x, y) => 0.349 - armS(x, y),
        (x, y) => onSleeve(x, y),
      ),
      { id: 'seam', f: () => 1 },
    ],
    strips: [
      drawn(
        airy.solid,
        [
          [-0.019, 1.15],
          [-0.019, 0.985],
          [0.019, 0.985],
          [0.019, 1.15],
        ],
        'seam',
        0.0022,
      ),
    ],
  }),
  collarPiece('airy-co', stand, standTop),
  shirt('oxford', oxford, {
    V: OHOLE,
    from: 0.72,
    low: oxLow,
    over: 1,
    end: 0.248,
    clean: 0.9,
    trim: (x, y, z) =>
      0.0024 * smooth(0.0012, -0.0012, oxStrip(x, y, z)) * smooth(-0.001, 0.002, OV(x, y, z)) -
      0.004 * smooth(0.0012, -0.0012, OV(x, y, z)),
    bind: { kind: 'cloth', hem: 0.3, hemLow: 0.79, sleeve: 0.2 },
    areas: [
      edged('placket', oxStrip, (x, y, z) => frontal(x, y, z) && y < 1.215),
      edged('tee', OV, (x, y, z) => frontal(x, y, z) && y > 1.16),
      edged(
        'cuff',
        (x, y) => 0.2 - armS(x, y),
        (x, y) => onSleeve(x, y),
      ),
      { id: 'stripe', f: () => 1 },
    ],
    strips: stripes,
  }),
  collarPiece('oxford-co', oxCollar, polEdge),
  buttons(
    'oxford-bits',
    oxford.solid,
    [1.168, 1.108, 1.048, 0.988, 0.928, 0.868].map((y) => [0, y]),
    0.0052,
  ),
];
export const duoBottoms = [
  // the narrow ones with a glossy panel down the outside
  legs('panel', thin, {
    hem: 0.122,
    cuff: 0.04,
    tris: 3000,
    areas: [
      { id: 'side', f: () => 1 },
      { id: 'seam', f: () => 1 },
    ],
    strips: [
      ...round(
        thin,
        [
          [0.9, 88],
          [0.6, 88],
          [0.128, 88],
        ],
        0.03,
        'side',
      ),
      ...round(
        thin,
        [
          [0.9, 6],
          [0.82, 4],
          [0.77, 0],
        ],
        0.0028,
        'seam',
        [1, 0, 0],
      ),
    ],
  }),
  legs('canvas', old, {
    f: (x, y, z) => {
      const d = old.f(x, y, z);
      return z < -0.03 && y > 0.7 && y < 0.87 ? d - 0.0035 * smooth(0.002, -0.002, seat(x, y, z)) : d;
    },
    hem: 0.152,
    cuff: 0.1,
    tris: 3400,
    areas: [
      { id: 'pocket', f: seat },
      edged('fade', worn, (x, y, z) => z > 0.01 && y > 0.32 && y < 0.79),
      { id: 'seam', f: () => 1 },
    ],
    strips: [
      ...round(
        old,
        [
          [0.89, 92],
          [0.6, 92],
          [0.2, 92],
        ],
        0.0026,
        'seam',
      ),
      // the mouth of the front pocket
      ...round(
        old,
        [
          [0.892, 22],
          [0.868, 34],
          [0.835, 52],
          [0.818, 76],
        ],
        0.003,
        'seam',
        [0, 1, 0],
      ),
    ],
  }),
  legs('worker', plain, {
    f: (x, y, z) => {
      // slim where the shirt hangs over it
      const d = plain.f(x, y, z) + 0.013 * smooth(0.77, 0.85, y);
      return z > 0 && y > 0.58 && y < 0.92 ? d - 0.0028 * smooth(0.0015, -0.0015, flank(x, y, z)) : d;
    },
    hem: 0.078,
    cuff: 0.15,
    tris: 3800,
    areas: [
      { id: 'patch', f: flank },
      { id: 'seam', f: () => 1 },
      { id: 'cord', f: () => 1 },
    ],
    strips: [
      ...round(
        plain,
        [
          [0.89, 92],
          [0.6, 92],
          [0.14, 92],
        ],
        0.0026,
        'seam',
      ),
      ...pull,
    ],
  }),
  legs('charms', sail, {
    f: (x, y, z) => {
      const d = sail.f(x, y, z) + 0.014 * smooth(0.775, 0.85, y);
      return z < -0.03 && y > 0.7 && y < 0.87 ? d - 0.0035 * smooth(0.002, -0.002, seat(x, y, z)) : d;
    },
    hem: 0.03,
    cuff: 0.45,
    tris: 4200,
    areas: [
      { id: 'pocket', f: seat },
      edged('fade', washed, (x, y, z) => z > 0.01 && y > 0.35 && y < 0.8),
      {
        id: 'heart',
        cuts: [0.047, 0.026].map((r) => ({
          f: (x, y) => heart(x, y, r),
          on: (x, y, z) => ahead(z) && Math.hypot(x - HEART[0], y - HEART[1]) < 0.08,
        })),
        f: (x, y, z) => (ahead(z) && x < 0 ? ringHeart(x, y) : 1),
      },
      { id: 'seam', f: () => 1 },
      { id: 'lace', f: () => 1 },
      { id: 'bead', f: () => 1 },
      { id: 'pearl', f: () => 1 },
      { id: 'mint', f: () => 1 },
      { id: 'sun', f: () => 1 },
    ],
    strips: [
      ...round(
        sail,
        [
          [0.89, 92],
          [0.6, 92],
          [0.14, 92],
        ],
        0.0026,
        'seam',
      ),
      ...lace(
        [
          [-0.172, 0.745],
          [-0.186, 0.7],
          [-0.166, 0.655],
          [-0.19, 0.612],
          [-0.17, 0.575],
        ],
        0.021,
      ),
      ...lace(
        [
          [-0.105, 0.3],
          [-0.125, 0.262],
          [-0.108, 0.222],
        ],
        0.02,
      ),
      // from the hip across the thigh to below the knee
      ...beads(
        [
          [-0.05, 0.775],
          [-0.058, 0.69],
          [-0.085, 0.6],
          [-0.112, 0.52],
          [-0.15, 0.46],
          [-0.2, 0.43],
        ],
        ['pearl', 'bead', 'pearl', 'mint', 'pearl', 'sun'],
      ),
      ...beads(
        [
          [-0.21, 0.4],
          [-0.17, 0.365],
          [-0.125, 0.345],
          [-0.105, 0.315],
        ],
        ['pearl', 'pearl', 'bead'],
      ),
      // a loud loop out of the other pocket
      ...beads(
        [
          [0.118, 0.775],
          [0.108, 0.715],
          [0.122, 0.66],
          [0.152, 0.64],
          [0.178, 0.668],
          [0.182, 0.73],
        ],
        ['mint', 'sun', 'bead'],
        { gap: 0.0135, w: 0.0112, long: 0.0102 },
      ),
    ],
  }),
  legs('belted', jean, {
    f: (x, y, z) => {
      let d = jean.f(x, y, z);
      if (z < -0.03 && y > 0.7 && y < 0.87) d -= 0.0035 * smooth(0.002, -0.002, seat(x, y, z));
      if (y < 0.9) return d;
      d = smin(d, beltF(x, y, z), 0.001);
      return Math.min(d, loops(x, y, z), buckle(x, y, z));
    },
    hem: 0.05,
    cuff: 0.15,
    tris: 4400,
    top: 4,
    areas: [
      { id: 'buckle', f: (x, y, z) => buckle(x, y, z) - 0.0008 },
      { id: 'main', f: (x, y, z) => (y > 0.92 ? loops(x, y, z) - 0.0008 : 1) },
      { id: 'belt', f: (x, y, z) => (y > 0.92 ? beltF(x, y, z) - 0.0008 : 1) },
      { id: 'pocket', f: seat },
      edged('fade', fade, (x, y, z) => z > 0.01 && y > 0.42 && y < 0.82),
      { id: 'seam', f: () => 1 },
    ],
    strips: [
      ...round(
        jean,
        [
          [0.89, 92],
          [0.6, 92],
          [0.1, 92],
        ],
        0.0026,
        'seam',
      ),
      // the mouth of the front pocket
      ...round(
        jean,
        [
          [0.925, 30],
          [0.885, 36],
          [0.856, 50],
          [0.842, 72],
          [0.84, 90],
        ],
        0.0042,
        'seam',
        [0, 1, 0],
      ),
    ],
  }),
  legs('narrow', thin, {
    hem: 0.122,
    cuff: 0.04,
    tris: 3000,
    areas: [
      { id: 'seam', f: () => 1 },
      { id: 'crease', f: () => 1 },
    ],
    strips: [
      ...round(
        thin,
        [
          [0.89, 92],
          [0.6, 92],
          [0.17, 92],
        ],
        0.0024,
        'seam',
      ),
      // pressed down the front
      ...round(
        thin,
        [
          [0.72, 8],
          [0.45, 3],
          [0.15, 2],
        ],
        0.0032,
        'crease',
        [1, 0, 0],
      ),
    ],
  }),
];
export const duoExtras = [
  {
    name: 'bagstrap',
    f: bandF,
    box: [
      [0.02, 0.8, -0.2],
      [0.27, 1.36, 0.18],
    ],
    cell: 0.0032,
    tris: 1100,
    bind: { kind: 'cloth' },
    meta: { slack: 1 },
    areas: [{ id: 'strap', f: () => -1 }],
  },
  {
    name: 'hipbag',
    f: bagF,
    box: [
      [0.13, 0.7, -0.18],
      [0.29, 0.9, 0.02],
    ],
    cell: 0.0029,
    tris: 1000,
    bind: { kind: 'cloth', bag: -1 },
    areas: [
      { id: 'zip', f: (x, y, z) => bagZip(x, y, z) - 0.0008 },
      { id: 'pocket', f: (x, y, z) => bagPocket(x, y, z) - 0.0012 },
      { id: 'strap', f: (x, y, z) => bagHold(x, y, z) - 0.0012 },
    ],
  },
  {
    name: 'locket',
    f: (x, y, z) => Math.min(chain(x, y, z), stone(x, y, z)),
    box: [
      [-0.07, 1.14, 0],
      [0.07, 1.29, 0.13],
    ],
    cell: 0.0014,
    tris: 700,
    bind: { kind: 'skin' },
    areas: [{ id: 'stone', f: (x, y, z) => stone(x, y, z) - 0.0006 }],
  },
];
