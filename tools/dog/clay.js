// The two dogs, in the clay of our people (tools/body/sdf.js): big flat colours with sharp borders, no fur. Their build, their joints and
// where which colour is come from the originals (original.js, field.js), so they are the breeds they are: Ichi a three-coloured
// Pembroke corgi, Luna a small white poodle kind. Only the surface and the paint are ours.
import { ball, blade, bell, bone, both, box, cut, egg, mirror, smax, smin, smooth, union } from '../body/sdf.js';
import { field, kinds } from './field.js';
import { comb, curl, dice, hit, lock, onto, round, spread, wool } from './hair.js';
import { JOINTS, original } from './original.js';
/** corners of the original that belong to some of its bones (and pass a test) */
const some = (o, bones, test = () => true) => {
  const P = [],
    N = [];
  for (let i = 0; i < o.nv; i++)
    if (bones.test(o.B[i]) && test(i)) P.push(...o.P.slice(i * 3, i * 3 + 3)), N.push(...o.N.slice(i * 3, i * 3 + 3));
  return { P, N };
};
/** a flat shape drawn on the side or the front: (u, v) => distance, negative inside. bent: through round corners instead of straight lines */
function drawn(pts, bent = 0) {
  const P = [],
    n = pts.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => pts[(i + k + n) % n]);
    for (let t = 0; t < (bent || 1); t++) {
      const u = t / (bent || 1);
      P.push(
        [0, 1].map(
          (k) =>
            b[k] +
            0.5 *
              u *
              (c[k] - a[k] + u * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + u * (3 * (b[k] - c[k]) + d[k] - a[k]))),
        ),
      );
    }
  }
  return (u, v) => {
    let d = 9,
      odd = 1;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, ay] = P[i],
        ex = P[j][0] - ax,
        ey = P[j][1] - ay,
        wx = u - ax,
        wy = v - ay,
        t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      if (ay > v !== P[j][1] > v && wx < (ex * wy) / ey) odd = -odd;
    }
    return Math.sqrt(d) * odd;
  };
}
const four = ['FL', 'FR', 'HL', 'HR'],
  // left and right the same: the original is a little crooked in the ears
  even = (J) => {
    const o = structuredClone(J);
    for (const k in J) if (/^([FH]|ear|lid|eye|brow)L/.test(k)) o[k.replace('L', 'R')] = [-J[k][0], J[k][1], J[k][2]];
    return o;
  };
// ------------------------------------------------------------------------------------------------------------------------ Ichi
const ichi = () => {
  const o = original('ichi', 0.6),
    J = even(JOINTS.ichi);
  // the tips where they are on the average of both sides
  J.earL2 = [0.068, 0.464, 0.224];
  J.earR2 = [-0.068, 0.464, 0.224];
  const colour = (i) => o.C.slice(i * 3, i * 3 + 3),
    red = (i) => {
      const [r, g] = colour(i);
      return r - g > 0.18 && g < 0.3;
    },
    B = [
      [-0.16, -0.02, -0.4],
      [0.16, 0.48, 0.42],
    ],
    shape = some(o, /^(?!ear|jaw|tongue)/, (i) => !red(i)),
    soft = field(shape, B, 5),
    sharp = field(shape, B, 2),
    // what the light sees: calmer still, so the edge of the shade is one clean line
    calm = field(shape, B, 14),
    // smooth on the body, truer in the face, a little slimmer at the throat
    coat = (x, y, z) => {
      const t = smooth(0.2, 0.28, z) * smooth(0.27, 0.32, y),
        d = t <= 0 ? soft(x, y, z) : t >= 1 ? sharp(x, y, z) : soft(x, y, z) * (1 - t) + sharp(x, y, z) * t;
      return (
        (z < -0.2 ? d + (calm(x, y, z) - d) * smooth(-0.2, -0.29, z) * smooth(0.13, 0.17, y) : d) +
        0.008 * bell(y - 0.295, 0.035) * smooth(0.1, 0.17, z)
      );
    },
    muzzle = union(
      0.02,
      bone([0, 0.352, 0.285], [0, 0.3465, 0.348], 0.036, 0.0245),
      mirror(bone([0.015, 0.342, 0.3], [0.011, 0.338, 0.346], 0.024, 0.0175)),
      bone([0, 0.322, 0.24], [0, 0.321, 0.29], 0.03, 0.022),
    ),
    // the ruff: two pointed tufts in front, and one at the end of each cheek
    ruff = union(
      0.006,
      bone([0, 0.305, 0.205], [0, 0.247, 0.262], 0.036, 0.003),
      mirror(bone([0.045, 0.285, 0.19], [0.05, 0.226, 0.246], 0.034, 0.003)),
      mirror(egg([0.057, 0.347, 0.222], [0.036, 0.04, 0.044])),
      mirror(bone([0.064, 0.35, 0.2], [0.094, 0.305, 0.18], 0.036, 0.004)),
      mirror(bone([0.062, 0.335, 0.22], [0.084, 0.29, 0.212], 0.03, 0.004)),
    ),
    // ears: broad upright triangles with a round tip, widest where they grow out of the skull, tilted out 20 degrees and turned to the front
    up = [0.342, 0.94, 0],
    front = [0.31, -0.113, 0.944],
    side = [0.887, -0.323, -0.33],
    sail = drawn(
      [
        [-0.038, -0.022],
        [-0.037, 0.012],
        [-0.033, 0.045],
        [-0.023, 0.076],
        [-0.004, 0.093],
        [0.017, 0.087],
        [0.031, 0.062],
        [0.038, 0.026],
        [0.039, -0.008],
        [0.032, -0.03],
      ],
      4,
    ),
    // a place seen from the ear: across it, up along it, out of it. It is a little cupped
    seen = (x, y, z) => {
      const p = [Math.abs(x) - 0.052, y - 0.421, z - 0.224],
        [a, b, c] = [side, up, front].map((v) => v[0] * p[0] + v[1] * p[1] + v[2] * p[2]);
      return [a, b, c - a * a * 5];
    },
    ear = (x, y, z) => {
      if (y < 0.36) return y > 0.34 ? 0.02 : 0.36 - y;
      const [a, b, c] = seen(x, y, z),
        d = sail(a, b),
        t = 0.0065 + 0.008 * smooth(0.035, -0.01, b),
        slab = Math.hypot(Math.max(0, d + t), Math.max(0, Math.abs(c))) - t,
        // the hollow
        pit = Math.hypot(Math.max(0, d + 0.014), c - 0.0085) - 0.0065;
      return smax(slab, -Math.max(pit, 0.012 - b), 0.004);
    },
    inner = (x, y, z) => {
      if (y < 0.4) return 1;
      const [a, b, c] = seen(x, y, z);
      return Math.max(sail(a, b) + 0.0085, 0.006 + a * a * 6 - b, -0.001 - c);
    },
    // the harness: a strap round the belly, one from the shoulders round the front of the chest, one between the legs, a pad on the back
    belly = (x, y, z) => Math.abs(z + 0.019 - (y - 0.2) * 0.13) - 0.0125,
    chest = (x, y, z) => Math.max(Math.abs((z - 0.059) * 0.533 + (y - 0.288) * 0.846) - 0.0125, 0.045 - z, y - 0.31),
    under = (x, y, z) => Math.max(Math.abs(x) - 0.0125, -0.02 - z, y - 0.2, 0.02 - z + (y - 0.1) * 0.3),
    pad = box([0, 0.3, 0.024], [0.046, 0.08, 0.06], 0.02),
    padF = (x, y, z) => Math.max(pad(x, y, z), 0.24 - y),
    straps = (x, y, z) => Math.min(belly(x, y, z), chest(x, y, z), under(x, y, z)),
    skin = union(0.014, coat, muzzle, ear, ruff),
    lit = union(0.02, calm, muzzle, ear),
    rump = egg([0, 0.22, -0.2], [0.1, 0.115, 0.145]),
    f = (x, y, z) => {
      const s = smax(skin(x, y, z), -0.001 - y, 0.004); // the soles are flat
      if (z > 0.29 || z < -0.08) return s;
      return Math.min(s, smax(s - 0.006, straps(x, y, z), 0.003), smax(s - 0.014, padF(x, y, z), 0.01));
    },
    // where the original is white: chest, belly, legs
    [white] = kinds(
      o,
      (i) => {
        if (i >= o.nv || /^(ear|jaw|tongue)/.test(o.B[i]) || red(i)) return -1;
        const [r, g, b] = colour(i);
        return r - b < 0.21 && (r + g + b) / 3 > 0.6 ? 0 : 1;
      },
      2,
      B,
      6,
    ),
    // the rest as a painter puts it down, seen from the side [z, y]. The mask: down the cheek in a curve and round into the neck
    mask = drawn(
      [
        [0.366, 0.4],
        [0.364, 0.379],
        [0.346, 0.363],
        [0.317, 0.348],
        [0.29, 0.334],
        [0.262, 0.323],
        [0.232, 0.317],
        [0.2, 0.312],
        [0.172, 0.309],
        [0.168, 0.324],
        [0.146, 0.334],
        [0.122, 0.36],
        [0.104, 0.4],
        [0.13, 0.56],
        [0.3, 0.56],
      ],
      5,
    ),
    // the lower edge of the cheek: the caramel ends in ragged tufts
    tufts = drawn([
      [0.288, 0.345],
      [0.27, 0.315],
      [0.262, 0.322],
      [0.246, 0.3],
      [0.24, 0.316],
      [0.218, 0.293],
      [0.214, 0.312],
      [0.188, 0.29],
      [0.187, 0.313],
      [0.158, 0.302],
      [0.165, 0.325],
      [0.134, 0.322],
      [0.146, 0.345],
      [0.16, 0.38],
      [0.28, 0.38],
    ]),
    brown = (z, y) => Math.min(mask(z, y), tufts(z, y)),
    // a narrow stripe from between the ears down the forehead, that only widens on the muzzle
    blaze = (x, z) => Math.abs(x) - (0.0082 * smooth(0.195, 0.3, z) + 0.022 * smooth(0.334, 0.366, z)),
    // the saddle ends in a few large strokes, lying the way the coat does
    saddle = drawn([
      [0.07, 0.4],
      [0.056, 0.31],
      [0.092, 0.262],
      [0.128, 0.238],
      [0.112, 0.21],
      [0.066, 0.186],
      [0.078, 0.216],
      [0.034, 0.19],
      [-0.022, 0.176],
      [-0.004, 0.209],
      [-0.055, 0.184],
      [-0.118, 0.168],
      [-0.096, 0.204],
      [-0.15, 0.181],
      [-0.214, 0.17],
      [-0.192, 0.207],
      [-0.24, 0.192],
      [-0.296, 0.192],
      [-0.272, 0.227],
      [-0.33, 0.243],
      [-0.302, 0.268],
      [-0.335, 0.294],
      [-0.3, 0.32],
      [-0.28, 0.4],
    ]),
    // the white ruff goes all round the neck like a scarf, and its ragged ends lie over the dark shoulder
    scarf = drawn([
      [0.2, 0.19],
      [0.16, 0.196],
      [0.122, 0.196],
      [0.134, 0.222],
      [0.082, 0.216],
      [0.102, 0.244],
      [0.05, 0.24],
      [0.073, 0.268],
      [0.026, 0.27],
      [0.052, 0.295],
      [0.012, 0.312],
      [0.045, 0.33],
      [0.05, 0.4],
      [0.21, 0.4],
    ]),
    // strokes as a brush puts them down, thick at the start: [z, y, z, y, how thick]
    strokes = (list) => {
      const L = list.map(([a, b, c, d, r]) => bone([a, b, 0], [c, d, 0], r, r * 0.2));
      return (z, y) => Math.min(...L.map((f) => f(z, y, 0)));
    },
    // a few brown flecks where the black ends, and darker streaks down the haunches
    flecks = strokes([
      [0.02, 0.232, -0.016, 0.216, 0.0055],
      [-0.075, 0.226, -0.108, 0.207, 0.0055],
      [-0.12, 0.244, -0.15, 0.23, 0.0045],
      [-0.165, 0.224, -0.2, 0.21, 0.006],
      [-0.225, 0.24, -0.25, 0.222, 0.005],
      [-0.262, 0.262, -0.285, 0.244, 0.0045],
    ]),
    streaks = strokes([
      [-0.165, 0.152, -0.192, 0.128, 0.004],
      [-0.218, 0.166, -0.243, 0.136, 0.0045],
      [-0.262, 0.17, -0.276, 0.145, 0.004],
    ]),
    // brown down to the heel: only the feet are in white socks
    haunch = (x, y, z) =>
      Math.max(z + 0.125 + (y - 0.15) * 0.4, 0.088 + 0.006 * Math.sin(z * 260) - y, y - 0.24, 0.05 - Math.abs(x)),
    // a black patch at the root of the ear and from it a hair-thin line to the eye. No brows: they made her look worried
    line = bone([0.285, 0.3865, 0], [0.222, 0.4065, 0], 0.0001, 0.0016),
    smudge = mirror((x, y, z) =>
      x < 0.01 ? 1 : Math.min(x < 0.03 ? 1 : line(z, y, 0) + 0.0052 * smooth(0.226, 0.25, z)),
    ),
    // the ears get darker toward their edge
    rim = (x, y, z) => {
      const [a, b] = seen(x, y, z);
      return Math.max(-sail(a, b) / 0.017, smooth(0.03, 0.004, b));
    },
    // the corner of the mouth, dark
    lips = drawn(
      [
        [0.37, 0.3225],
        [0.32, 0.3235],
        [0.304, 0.327],
        [0.289, 0.3315],
        [0.277, 0.3295],
        [0.276, 0.322],
        [0.288, 0.315],
        [0.31, 0.3175],
        [0.37, 0.3195],
      ],
      4,
    ),
    paint = (x, y, z) =>
      z > 0.1 && y > 0.286 ? Math.max(-brown(z, y), 0.1 - z) : z > 0.17 && y > 0.25 ? -0.01 : white(x, y, z);
  return {
    id: 'ichi',
    J,
    f,
    // the rump is lit as one round thing, without the dent of the tail
    nf: (x, y, z) => {
      const t = smooth(-0.21, -0.29, z) * smooth(0.1, 0.15, y),
        d = lit(x, y, z);
      return t > 0 ? d + (rump(x, y, z) - d) * t : d;
    },
    fades: {
      ear: rim,
      tear: (x, y, z) => (smudge(x, y, z) + 0.0012) / 0.0077,
    },
    paws: 0.08,
    // the harness sits on chest and waist, and so does the coat of the shoulder: only the leg below it swings
    hold: (x, y, z) =>
      Math.max(
        1 - smooth(0.004, 0.024, Math.min(straps(x, y, z), padF(x, y, z))),
        smooth(0.105, 0.165, y) * smooth(-0.13, -0.07, z) * smooth(0.17, 0.12, z),
      ),
    flat: (x, y) => (y > 0.41 ? 0 : 0.92),
    care: (x, y, z) => (y > 0.3 && z > 0.08 ? 3 : z > -0.05 && z < 0.24 && y > 0.1 ? 2.2 : 1),
    box: [
      [-0.16, -0.012, -0.385],
      [0.16, 0.54, 0.41],
    ],
    eye: { at: [0.036, 0.386, 0.3], r: [0.0182, 0.0152, 0.0124], out: 0.42, iris: 1, small: 1, bare: 1 },
    nose: { at: [0, 0.3535, 0.376], r: [0.0175, 0.013, 0.0125] },
    jaw: { a: [0, 0.318, 0.265], b: [0, 0.318, 0.338], r: [0.026, 0.017], flat: 0.6, part: 'one' },
    tongue: { a: [0, 0.324, 0.272], b: [0, 0.322, 0.33], r: [0.0135, 0.0125], flat: 0.4 },
    areas: [
      {
        id: 'ear',
        f: (x, y, z) => (y < 0.41 ? 1 : Math.max(ear(x, y, z) - 0.004, 0.004 - seen(x, y, z)[1])),
      },
      { id: 'tear', fine: 0.0035, f: (x, y, z) => (z < 0.2 || z > 0.334 ? 1 : smudge(x, y, z) - 0.0065) },
      { id: 'two', fine: 0.012, f: (x, y, z) => saddle(z, y) },
      { id: 'one', fine: 0.012, f: paint },
      { id: 'base', fine: 0.012, f: (x, y, z) => (z > -0.08 ? 1 : Math.max(haunch(x, y, z), -saddle(z, y))) },
      { id: 'curl', fine: 0.008, f: (x, y, z) => Math.max(Math.min(flecks(z, y), streaks(z, y)), 0.05 - Math.abs(x)) },
      {
        id: 'one',
        fine: 0.012,
        f: (x, y, z) => (z < 0 || y < 0.18 ? 1 : Math.max(scarf(z, y), z > 0.1 && y > 0.286 ? -brown(z, y) : -1)),
      },
      { id: 'one', fine: 0.01, f: (x, y, z) => Math.max(blaze(x, z), 0.19 - z, 0.345 - y) },
      { id: 'one', f: (x, y) => y - 0.05 },
      { id: 'inside', fine: 0.006, f: (x, y, z) => (z < 0.25 || y > 0.35 ? 1 : lips(z, y)) },
      { id: 'inner', fine: 0.012, f: (x, y, z) => inner(x, y, z) },
      { id: 'strap', fine: 0.011, f: (x, y, z) => (z > 0.29 || y > 0.35 ? 1 : straps(x, y, z) - 0.0032) },
      { id: 'strap', fine: 0.011, f: padF },
      { id: 'patch', fine: 0.01, f: (x, y, z) => padF(x, y, z) + 0.0085 },
    ],
  };
};
// ------------------------------------------------------------------------------------------------------------------------ Luna
// Luna's hair, lock by lock: the colour, and the clay. It is cream, and stained where she cries, eats and drinks: every lock one small step
const locks = (head) => {
  const L = [],
    r = dice(11),
    C = [0, 0.545, 0.2],
    pole = [0, 0.92, -0.392],
    put = (kind, q, soak = 0) => L.push({ kind, soak, f: lock(head, { from: [0, 0.52, 0.2], ...q }) }),
    front = (x, y) => hit(head, [x, y, 0.2], [0, 0, 1], 0.25);
  for (const s of [1, -1]) {
    // the ears: heavy waves down each, ending one after the other. The front ones stay cream for longest
    for (const [z, y, len, wide, soak, w, over] of [
      [0.178, 0.55, 0.215, 0.019, 0.12, 0.1, 0.002],
      [0.182, 0.565, 0.25, 0.021, 0.04, 0.6, 0.007],
      [0.202, 0.57, 0.265, 0.022, -0.05, 0.05, 0.003],
      [0.222, 0.567, 0.252, 0.021, -0.16, 0.55, 0.008],
      [0.24, 0.555, 0.215, 0.018, -0.12, 0.05, 0.002],
      [0.174, 0.45, 0.115, 0.018, 0.1, 0.4, 0.009],
      [0.196, 0.44, 0.125, 0.019, 0.02, 0.9, 0.011],
      [0.22, 0.435, 0.11, 0.018, -0.06, 0.4, 0.01],
    ]) {
      const at = hit(head, [0, y, z], [s, 0.1, 0], 0.25);
      if (Math.abs(at[0]) < 0.09) continue; // past the edge of the ear, on the neck
      put(
        'ear',
        {
          at,
          way: [s * 0.2, -1, 0],
          len: len * r(0.97, 1.03),
          wide,
          over,
          lift: 0.004,
          wave: [0.7, 1.5, w + (s > 0 ? 0 : 0.12)],
          hook: r(0.4, 0.9) * (r() < 0.5 ? 1 : -1),
          fall: 1,
          end: 0.6,
          from: [0, 0.5, 0.2],
        },
        soak,
      );
    }
    // the cheeks, back into the ears
    put('base', {
      at: front(0.09 * s, 0.545),
      way: [0.5 * s, -1, -0.5],
      len: 0.1,
      wide: 0.02,
      over: 0.004,
      wave: [0.5, 1, 0.1],
      hook: s,
      free: 0.8,
    });
    put('base', {
      at: front(0.098 * s, 0.515),
      way: [0.3 * s, -1, -0.5],
      len: 0.085,
      wide: 0.018,
      over: 0.002,
      wave: [0.5, 1, 0.5],
      hook: -s,
      free: 0.8,
    });
    // the moustache: a fan out to the sides and a little up, a few large ones, the stain fading out from the nose
    for (const [x, y, wx, wy, len, wide, w, hook, over] of [
      [0.058, 0.462, 1, -0.65, 0.062, 0.017, 0.6, 1.1, 0.003],
      [0.062, 0.484, 1, -0.1, 0.07, 0.019, 0.55, 1.3, 0.006],
      [0.022, 0.457, 1, -0.75, 0.064, 0.015, 0.6, 1, 0.006],
      [0.025, 0.472, 1, -0.3, 0.086, 0.018, 0.55, 1.1, 0.01],
      [0.026, 0.489, 1, 0.1, 0.084, 0.017, 0.6, 1.1, 0.013],
      [0.018, 0.502, 1, 0.3, 0.05, 0.013, 0.55, 0.9, 0.011],
      [0.007, 0.509, 0.35, 1, 0.034, 0.012, 0.6, 0.7, 0.007],
    ])
      put(
        'mouth',
        {
          at: front(x * s, y),
          way: [wx * s, wy + r(-0.06, 0.06), -0.35],
          len: len * r(0.95, 1.05),
          wide,
          over,
          lift: 0.007,
          wave: [r(0.4, 0.5) * -s, 1.05, w],
          hook: hook * s,
          from: [0, 0.478, 0.27],
        },
        r(-0.14, 0.14),
      );
    // the chin: short and pale
    put(
      'mouth',
      {
        at: front(0.022 * s, 0.446),
        way: [0.35 * s, -1, 0],
        len: 0.032,
        wide: 0.014,
        over: 0.002,
        lift: 0.004,
        wave: [0.3, 0.8, 0],
        hook: s,
        from: [0, 0.478, 0.27],
      },
      -0.1,
    );
  }
  put(
    'mouth',
    {
      at: front(0.002, 0.447),
      way: [-0.1, -1, 0],
      len: 0.032,
      wide: 0.014,
      over: 0.005,
      lift: 0.004,
      wave: [0.3, 0.8, 0],
      hook: 0.8,
      from: [0, 0.478, 0.27],
    },
    -0.25,
  );
  // the mop: large waves out from the crown, over each other like tiles, every one with a mind of its own
  for (const [down, n, len, wide, over] of [
    [1.5, 9, 0.11, 0.025, 0.001],
    [1.0, 7, 0.118, 0.027, 0.006],
    [0.5, 5, 0.105, 0.019, 0.007],
  ])
    for (let i = 0; i < n; i++) {
      const v = round(pole, down + r(-0.1, 0.1), ((i + r(-0.2, 0.2)) / n) * 6.283),
        p = hit(head, C, v),
        face = p[2] > 0.25 && Math.abs(p[0]) < 0.088;
      if (p[1] < (face ? 0.595 : 0.53)) continue;
      put(['base', 'light', 'base', down < 0.6 ? 'light' : 'curl', 'light'][(i * 3 + Math.round(over * 300)) % 5], {
        at: p,
        way: comb(v, pole, r(-0.9, 0.9)),
        len: len * r(0.9, 1.1) * (face ? 0.65 : 1),
        wide: wide * r(0.9, 1.1) * (face ? 0.8 : 1),
        over: over + r(0, 0.004),
        lift: face ? 0.006 : down < 0.6 ? 0.004 : r(0.008, 0.02),
        wave: [r(0.5, 0.7), r(0.8, 1.1), r()],
        hook: (r() < 0.5 ? -1 : 1) * r(0.9, 2),
        end: 0.42,
      });
    }
  // the brow: from the middle out and down, into both eyes and over one of them halfway. The inner corners stay open: that is her worried look
  for (const [x, y, wx, len, wide, part, hook, over] of [
    [0.03, 0.588, 0.8, 0.064, 0.016, 'light', 0.6, 0.008],
    [0.055, 0.59, 0.5, 0.06, 0.016, 'base', 0.8, 0.004],
    [-0.022, 0.59, -0.7, 0.074, 0.018, 'light', -0.4, 0.01],
    [-0.058, 0.588, -0.4, 0.06, 0.016, 'base', -0.8, 0.004],
  ])
    put(part, { at: front(x, y), way: [wx, -1, 0.1], len, wide, over, lift: 0.006, wave: [0.35, 0.9, 0.1], hook });
  // curls that break the outline, all round the top: they stand up and roll over
  for (const [x, y, z, wx, wy, wz, len, wide, hook, part] of [
    [0.03, 0.638, 0.21, 1, 0.5, 0.2, 0.075, 0.012, 1.5, 'light'],
    [-0.012, 0.642, 0.2, -1, 0.5, 0.3, 0.08, 0.0125, -1.4, 'base'],
    [-0.05, 0.63, 0.215, -1, 0.7, 0.2, 0.075, 0.012, 1.3, 'light'],
    [0.068, 0.622, 0.2, 1, 0.8, 0, 0.075, 0.012, -1.2, 'base'],
    [-0.084, 0.606, 0.2, -1, 0.7, 0.1, 0.075, 0.012, -1.5, 'base'],
    [0.096, 0.592, 0.205, 1, 0.6, 0, 0.075, 0.012, 1.5, 'light'],
    [0.112, 0.565, 0.2, 1, 0.3, 0, 0.065, 0.012, -1.2, 'curl'],
    [-0.112, 0.565, 0.2, -1, 0.3, 0, 0.07, 0.012, 1.4, 'curl'],
    [0.01, 0.64, 0.16, 0.2, 0.5, -1, 0.08, 0.013, -1.5, 'light'],
    [0.05, 0.62, 0.13, 0.5, 0.4, -1, 0.08, 0.013, 1.4, 'curl'],
    [-0.055, 0.62, 0.13, -0.5, 0.4, -1, 0.08, 0.013, -1.4, 'light'],
    [0.03, 0.628, 0.27, 0.5, 0.5, 1, 0.055, 0.0115, 1.3, 'base'],
    [-0.03, 0.628, 0.27, -0.6, 0.4, 1, 0.055, 0.0115, -1.4, 'light'],
  ])
    put(part, {
      at: onto(head, [x, y, z]),
      way: [wx, wy, wz],
      len: len * 1.12,
      wide: wide * 1.1,
      over: 0.004,
      lift: 0.06,
      wave: [0.8, 1, 0.1],
      hook: hook * 1.3,
      free: 0.5,
      end: 0.45,
    });
  return L;
};
// Her body is clipped short: tight little curls that lie down and back, close together on legs, chest and haunches, few on the back
const curls = (skin, form) => {
  const r = dice(23);
  return spread(
    skin,
    [
      [-0.13, 0.02, -0.3],
      [0.13, 0.46, 0.21],
    ],
    (x, y, z) => {
      if (y < 0.012 || (z > 0.1 && y > 0.41) || Math.hypot(x, y - 0.41, z + 0.23) < 0.035) return 0;
      // not where a leg meets the belly: there is no room when she walks
      const n = [x, y, z].map((v, k, p) => (skin(...p.with(k, v + 0.002)) - skin(...p.with(k, v - 0.002))) / 0.004);
      if (skin(x + n[0] * 0.04, y + n[1] * 0.04, z + n[2] * 0.04) < 0.032) return 0;
      return y < 0.2 ? 0.026 : 0.031 + 0.022 * smooth(0.36, 0.42, y) - 0.004 * smooth(0.08, 0.15, z);
    },
    r,
  ).map(([x, y, z], i) => {
    const s = x < 0 ? -1 : 1,
      small = y < 0.2 ? 0.86 : 1;
    return {
      part: i % 4 ? 'base' : 'light',
      at: [x, y, z],
      mesh: curl(skin, {
        at: [x, y, z],
        way: y < 0.2 ? [r(-0.5, 0.5), -1, r(-0.5, 0.5)] : [s * 0.3, -0.8, -0.7 + r(-0.4, 0.4)],
        len: r(0.036, 0.046) * small,
        wide: r(0.0085, 0.0105) * small,
        hook: (r() < 0.5 ? -1 : 1) * r(2.4, 3.6),
        form,
      }),
    };
  });
};
// Her tail: up and over the back, and at its end a loose feather of long thin strands that fall to all sides, like a palm
const feather = (core, J) => {
  const r = dice(8),
    L = [];
  for (const [t, turn, up, len, wide, w] of [
    [0.2, 2.7, 0.1, 0.09, 0.014, 0],
    [0.25, -2.3, 0.2, 0.09, 0.014, 0.5],
    [0.42, 1.9, 0.3, 0.11, 0.0145, 0.3],
    [0.45, -1.7, 0.4, 0.115, 0.0145, 0.8],
    [0.55, 3.1, 0.3, 0.13, 0.015, 0.1],
    [0.68, 2.3, 0.6, 0.145, 0.0145, 0.6],
    [0.72, -2.4, 0.6, 0.145, 0.0145, 0],
    [0.8, 2.1, 0.8, 0.14, 0.014, 0.4],
    [0.82, -2, 0.8, 0.135, 0.014, 0.9],
    [0.9, 1.9, 1.2, 0.11, 0.013, 0.2],
    [0.95, -1.9, 1.4, 0.11, 0.013, 0.7],
    [0.98, 2.9, 1.8, 0.17, 0.014, 0.3],
    [1, 2.2, 2, 0.165, 0.013, 0.5],
    [1, -2.4, 2, 0.17, 0.013, 0.1],
  ]) {
    const a = J.tail2,
      b = J.tail4,
      at = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
    L.push({
      kind: 'ear',
      soak: r(-0.16, 0.16),
      f: lock(core, {
        at,
        way: [Math.sin(turn), up, Math.cos(turn)],
        len: len * r(0.94, 1.06),
        wide,
        thick: wide * 0.7,
        over: 0,
        lift: 0.004,
        wave: [0.7, 1.5, w],
        hook: r(1, 1.8) * (r() < 0.5 ? 1 : -1),
        fall: 3.3,
        free: 0.12,
        loose: true,
        end: 0.55,
        from: [at[0], at[1] - 0.05, at[2]],
      }),
    });
  }
  return L;
};
const luna = () => {
  const o = original('luna', 0.5),
    J = even(JOINTS.luna),
    B = [
      [-0.16, -0.02, -0.36],
      [0.16, 0.66, 0.4],
    ],
    own = some(o, /^(?!ear|jaw|tongue|lid|head|tail)/),
    // sturdy, and every leg one even column down to a broad paw
    trunk = union(
      0.03,
      field(own, B, 6),
      mirror(bone([0.06, 0.25, -0.15], [0.06, 0.13, -0.212], 0.05, 0.038)),
      mirror(bone([0.06, 0.13, -0.212], [0.059, 0.034, -0.203], 0.038, 0.037)),
      mirror(bone([0.06, 0.2, 0.088], [0.059, 0.034, 0.11], 0.04, 0.037)),
      mirror(egg([0.059, 0.026, 0.128], [0.036, 0.028, 0.044])),
      mirror(egg([0.059, 0.026, -0.188], [0.036, 0.028, 0.044])),
    ),
    tail = union(
      0.02,
      bone([0, 0.41, -0.215], J.tail2, 0.026, 0.015),
      bone(J.tail2, J.tail3, 0.015, 0.012),
      bone(J.tail3, J.tail4, 0.012, 0.008),
    ),
    fleece = wool(feather(tail, J), 0.007),
    // the head: one wide mop. Skull, cheeks, ears and beard run into each other, and only the nose stands clear
    skull = union(
      0.035,
      egg([0, 0.556, 0.207], [0.108, 0.088, 0.1]),
      mirror(egg([0.068, 0.486, 0.234], [0.056, 0.06, 0.06])),
      bone([0, 0.4, 0.12], [0, 0.5, 0.18], 0.078, 0.07),
    ),
    ear = mirror(
      blade(
        [
          [0.076, 0.59, 0.2, 0.03, 0.02],
          [0.11, 0.545, 0.2, 0.038, 0.022],
          [0.127, 0.48, 0.202, 0.042, 0.023],
          [0.134, 0.41, 0.202, 0.046, 0.022],
          [0.134, 0.382, 0.202, 0.034, 0.016],
        ],
        { out: [1, 0, 0.5], n: 14, ridge: 0 },
      ),
    ),
    snout = union(
      0.022,
      bone([0, 0.506, 0.262], [0, 0.492, 0.33], 0.041, 0.031),
      mirror(egg([0.05, 0.476, 0.3], [0.052, 0.036, 0.044])),
      egg([0, 0.452, 0.298], [0.038, 0.027, 0.042]),
    ),
    // the eyes lie deep, under the brow
    pits = mirror(egg([0.044, 0.532, 0.318], [0.02, 0.017, 0.022])),
    head = union(0.022, skull, ear, snout),
    hair = wool(locks(head), 0.006),
    bare = cut(0.014, head, pits),
    mop = (x, y, z) => smin(bare(x, y, z), hair.all(x, y, z), 0.005),
    f = (x, y, z) => {
      let t = trunk(x, y, z);
      if (z > 0.02) t = smax(smax(t, y - 0.46, 0.02), z - 0.2, 0.02);
      if (z < 0) t = smin(z < -0.1 ? smin(t, tail(x, y, z), 0.02) : t, fleece.all(x, y, z), 0.004);
      if (z > 0) t = Math.min(smin(t, mop(x, y, z), 0.008), neck(x, y, z));
      return smax(t, -0.001 - y, 0.004);
    },
    // how far from where the stain is strongest: on the bridge of the nose, at the end of the ears, in the corner of the eye
    fades = {
      mouth: (x, y, z) =>
        Math.hypot(x / 0.098, (y - 0.505) / (y > 0.505 ? 0.045 : 0.105)) - hair.soaked('mouth')(x, y, z),
      // the tail is stained as well, and the haunches a little
      ear: (x, y, z) =>
        z < -0.1
          ? Math.min(
              Math.hypot(x * 0.8, y - 0.55, z + 0.25) / 0.16 - 0.02 - fleece.soaked('ear')(x, y, z),
              0.5 + Math.hypot(Math.abs(x) - 0.08, (y - 0.32) * 0.8, z + 0.25) / 0.2,
            )
          : 1.05 - (0.57 - y + (0.205 - z) * 1.1) / 0.23 - hair.soaked('ear')(x, y, z),
      tear: (x, y, z) => (Math.min(track(x, y, z), stain(x, y, z)) + 0.008) / 0.016,
    },
    // what the light sees: the round forms, so light and shade run over the whole head and not from lock to lock
    calm = (x, y, z) => {
      const t = trunk(x, y, z);
      return z > 0
        ? smin(z > 0.02 ? smax(smax(t, y - 0.46, 0.02), z - 0.2, 0.02) : t, head(x, y, z), 0.02)
        : z < -0.1
          ? smin(t, tail(x, y, z), 0.02)
          : t;
    },
    neck = (x, y, z, more = 0) => {
      const a = y - 0.4654,
        b = z - 0.1658,
        v = b * 0.823 - a * 0.568;
      return smax(Math.abs(a * 0.823 + b * 0.568) - 0.006 - more, Math.hypot(x, v * (v > 0 ? 0.84 : 1)) - 0.095, 0.004);
    },
    // the stain: a soft dark patch at the eye that runs down its inner corner into the fold beside the muzzle
    stain = (x, y, z, more = 0) =>
      bone([0.043, 0.534, 0], [0.036, 0.522, 0], 0.0125 + more, 0.011 + more)(Math.abs(x), y, 0),
    track = (x, y, z, more = 0) =>
      bone([0.037, 0.521, 0], [0.066, 0.49, 0], 0.009 + more, 0.009 + more)(Math.abs(x), y, 0),
    ripple = (x, y) => 0.005 * Math.sin(y * 210 + Math.abs(x) * 90),
    // a short line that starts under the nose and hangs a little at its ends
    mouth = (x, y) => Math.max(Math.abs(y - 0.4595 + x * x * 3) - 0.0024 * (1 - (x / 0.03) ** 2), Math.abs(x) - 0.021);
  // the ears turn where they grow, and halfway down
  for (const s of [1, -1]) {
    J[s > 0 ? 'earL' : 'earR'] = [0.098 * s, 0.56, 0.2];
    J[s > 0 ? 'earL2' : 'earR2'] = [0.126 * s, 0.475, 0.2];
  }
  return {
    id: 'luna',
    J,
    f,
    fades,
    locks: () => curls(trunk, calm),
    nf: calm,
    cell: 0.0034,
    tris: 15000,
    paws: 0.095,
    flat: (x, y, z) => (z > 0.05 && y > 0.4 ? 0.35 : 0.6),
    care: (x, y, z) => (y > 0.33 && z > 0.05 ? 3 : 1),
    box: [
      [-0.18, -0.014, -0.42],
      [0.18, 0.67, 0.4],
    ],
    eye: { at: [0.043, 0.5365, 0.3], r: [0.0095, 0.0098, 0.0082], out: 0.4, deep: 0.3, small: 1, fur: 'tear' },
    nose: { at: [0, 0.495, 0.364], r: [0.023, 0.0175, 0.015], shine: 'shine' },
    jaw: { a: [0, 0.446, 0.262], b: [0, 0.446, 0.314], r: [0.032, 0.024], flat: 0.7, part: 'curl' },
    tongue: { a: [0, 0.459, 0.262], b: [0, 0.457, 0.31], r: [0.0125, 0.0115], flat: 0.4 },
    areas: [
      {
        id: 'ear',
        f: (x, y, z) => (z > -0.1 ? 1 : Math.min(fades.ear(x, y, z) - 1, y > 0.42 ? tail(x, y, z) - 0.03 : 1)),
      },
      { id: 'ear', f: (x, y, z) => Math.max(ear(x, y, z) - 0.003, 0.1 - Math.abs(x), y - 0.55) },
      { id: 'mouth', f: (x, y, z) => Math.max(snout(x, y, z) - 0.006 + ripple(x, y), 0.262 - z, y - 0.533) },
      { id: 'tear', fine: 0.006, f: (x, y, z) => (z < 0.22 ? 1 : Math.min(track(x, y, z), stain(x, y, z)) - 0.007) },
      ...['light', 'curl', 'ear', 'mouth'].map((id) => ({ id, f: hair.of(id) })),
      { id: 'deep', fine: 0.006, f: (x, y, z) => (z < 0.3 ? 1 : mouth(x, y)) },
      { id: 'collar', fine: 0.009, f: (x, y, z) => neck(x, y, z, 0.002) - 0.001 },
    ],
  };
};
export const DOGS = [ichi, luna];
export const BONES = [
  ...'root hips waist chest neck head jaw tongue tail tail2 tail3 tail4 lidL lidR foldL foldR eyeL eyeR earL earL2 earR earR2'.split(
    ' ',
  ),
  ...four.flatMap((n) => [...'abcd'].map((k) => n + k)),
];
