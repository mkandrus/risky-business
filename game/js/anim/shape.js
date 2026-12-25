// The stand-in body: a clean mannequin made of a few tapered shapes on the shared skeleton. Plain numbers, no three.js, so it can be
// drawn in the game (mannequin.js) and also on contact sheets made in node (tools/anim/).
import { BONES, INDEX } from './skeleton.js';
const S2 = Math.SQRT1_2,
  R = Object.fromEntries(BONES.map((b) => [b.name, b.at])),
  // the mannequin was drawn on a body with its joints at these heights. On any other body it is stretched between them
  DRAWN = [
    [0, 0],
    [0.078, R.footL[1]],
    [0.478, R.shinL[1]],
    [0.89, R.thighL[1]],
    [1.02, R.spine[1]],
    [1.155, R.chest[1]],
    [1.36, R.uparmL[1]],
    [1.398, R.neck[1]],
    [1.472, R.head[1]],
  ],
  HEAD = (R.hairF[1] - R.head[1]) / 0.183,
  WIDE = R.uparmL[0] / 0.15,
  ofHead = /^(head|hair)/,
  ofArm = /^(clav|uparm|forearm|hand|thumb|index|fing|sleeve)/;
const fitY = (y) => {
  let i = 1;
  while (i < DRAWN.length - 1 && y > DRAWN[i][0]) i++;
  const [a, A] = DRAWN[i - 1],
    [b, B] = DRAWN[i];
  return y > b ? B + (y - b) : A + ((y - a) / (b - a)) * (B - A);
};
/** ring of the drawn mannequin -> ring on this body */
const fit = (g) => {
  const [c, a, b, B] = g,
    last = B[B.length - 1];
  if (ofArm.test(last) || ofArm.test(B[0])) return g;
  const o = [...g];
  if (ofHead.test(B[0]) || ofHead.test(last)) {
    const y = R.head[1] + (c[1] - 1.472) * HEAD;
    o[0] = [c[0] * HEAD, c[1] < 1.472 ? Math.max(y, fitY(c[1]) - 0.01) : y, R.head[2] + (c[2] - 0.004) * HEAD];
    o[1] = a * HEAD;
    o[2] = b * HEAD;
  } else {
    o[0] = [c[0], fitY(c[1]), c[2]];
    if (c[1] > 1.1 && c[1] < 1.39) o[1] = a * (1 + (WIDE - 1) * Math.min(1, (c[1] - 1.1) / 0.15));
  }
  return o;
};

/** colours by part name, for one look */
export const COLORS = {
  you: {
    skin: '#e9a27c',
    top: '#f2552c',
    legs: '#3b3f86',
    shoe: '#fff1d6',
    sole: '#4a2747',
    hair: '#2a1b3a',
    eye: '#1e1b45',
    tail: '#ffd56b',
    blush: '#ee7f6a',
  },
  juno: {
    skin: '#f2b48f',
    top: '#b9a5e8',
    legs: '#4a2747',
    shoe: '#8fe3cf',
    sole: '#fff1d6',
    hair: '#e8447a',
    eye: '#1e1b45',
    tail: '#e8447a',
    blush: '#f08a78',
  },
  teo: {
    skin: '#b9744f',
    top: '#ffd56b',
    legs: '#6b6428',
    shoe: '#f2552c',
    sole: '#fff1d6',
    hair: '#231733',
    eye: '#1e1b45',
    tail: '#8fd0ee',
    blush: '#c9644a',
  },
  guard: {
    skin: '#e3a585',
    top: '#3f4bd1',
    legs: '#1e1b45',
    shoe: '#1e1b45',
    sole: '#120f2c',
    hair: '#5a3a3f',
    eye: '#1e1b45',
    tail: '#3f4bd1',
    blush: '#e58570',
  },
};
/** { pos, nor, idx, part (name per vertex), bone (2 per vertex), wt (2 per vertex) } */
export function mannequin(o = {}) {
  const pos = [],
    idx = [],
    part = [],
    bone = [],
    wt = [];
  const vert = (p, name, b, w) => {
    pos.push(p[0], p[1], p[2]);
    part.push(name);
    const i = INDEX[b[0]],
      j = b[1] === undefined ? i : INDEX[b[1]];
    bone.push(i, j);
    wt.push(1 - w, w);
    return part.length - 1;
  };
  /**
   * rings: [centre, half width, half depth, bones, weight of the second bone, squareness]. u, v: the two directions of the ring
   */
  const loft = (name, drawn, u, v, n = 12, cap = 3) => {
    const rings = drawn.map(fit),
      at = [],
      from = idx.length;
    for (const [c, a, b, B, w = 0, sq = 0, low] of rings) {
      const r = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        let x = Math.cos(t),
          y = Math.sin(t);
        if (sq) {
          const k = 1 / Math.pow(Math.pow(Math.abs(x), 2 + sq) + Math.pow(Math.abs(y), 2 + sq), 1 / (2 + sq));
          x *= k;
          y *= k;
        }
        const p = [0, 1, 2].map((j) => c[j] + u[j] * x * a + v[j] * y * b);
        if (low !== undefined) p[1] = Math.max(p[1], low);
        r.push(vert(p, name, B, w));
      }
      at.push(r);
    }
    for (let k = 0; k + 1 < at.length; k++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          [a, b] = [at[k], at[k + 1]];
        idx.push(a[i], b[i], b[j], a[i], b[j], a[j]);
      }
    const lid = (r, ring, flip) => {
      const c = vert(ring[0], name, ring[3], ring[4] || 0);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        flip ? idx.push(c, r[i], r[j]) : idx.push(c, r[j], r[i]);
      }
    };
    if (cap & 1) lid(at[0], rings[0], true);
    if (cap & 2) lid(at[at.length - 1], rings[rings.length - 1], false);
    // outside is outside, whichever way round the rings were drawn
    let vol = 0;
    const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]].map((x, j) => x - rings[0][0][j]);
    for (let i = from; i < idx.length; i += 3) {
      const [a, b, c] = [P(idx[i]), P(idx[i + 1]), P(idx[i + 2])];
      vol +=
        a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    }
    if (vol < 0) for (let i = from; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  };
  const X = [1, 0, 0],
    Z = [0, 0, 1],
    Y = [0, 1, 0];
  // ---- trunk ----
  loft(
    'legs',
    [
      [[0, 0.99, 0], 0.128, 0.1, ['hips']],
      [[0, 0.93, 0], 0.15, 0.112, ['hips'], 0, 0.4],
      [[0, 0.865, -0.004], 0.152, 0.116, ['hips'], 0, 0.5],
      [[0, 0.815, -0.004], 0.115, 0.09, ['hips'], 0, 0.5],
    ],
    X,
    [0, 0, -1],
    16,
  );
  loft(
    'top',
    [
      [[0, 0.835, 0], 0.202, 0.158, ['hips'], 0, 0.5],
      [[0, 0.96, 0], 0.178, 0.138, ['hips', 'spine'], 0.35, 0.4],
      [[0, 1.08, 0], 0.158, 0.12, ['spine', 'chest'], 0.25, 0.3],
      [[0, 1.2, 0], 0.158, 0.116, ['chest'], 0, 0.3],
      [[0, 1.3, -0.004], 0.168, 0.11, ['chest'], 0, 0.3],
      [[0, 1.365, -0.01], 0.145, 0.085, ['chest'], 0, 0.2],
      [[0, 1.405, -0.012], 0.075, 0.062, ['chest', 'neck'], 0.3],
    ],
    X,
    [0, 0, -1],
    18,
  );
  loft(
    'skin',
    [
      [[0, 1.38, -0.012], 0.054, 0.054, ['chest', 'neck'], 0.5],
      [[0, 1.43, -0.008], 0.046, 0.05, ['neck']],
      [[0, 1.485, 0], 0.046, 0.052, ['neck', 'head'], 0.7],
    ],
    X,
    [0, 0, -1],
    12,
  );
  // ---- head: a rounded wedge, chin forward ----
  loft(
    'skin',
    [
      [[0, 1.432, 0.05], 0.026, 0.026, ['head'], 0, 0.3],
      [[0, 1.45, 0.035], 0.052, 0.055, ['head'], 0, 0.3],
      [[0, 1.49, 0.018], 0.073, 0.082, ['head'], 0, 0.3],
      [[0, 1.55, 0.008], 0.083, 0.096, ['head'], 0, 0.2],
      [[0, 1.605, 0.0], 0.083, 0.096, ['head']],
      [[0, 1.65, -0.006], 0.066, 0.078, ['head']],
      [[0, 1.675, -0.01], 0.034, 0.04, ['head']],
    ],
    X,
    [0, 0, -1],
    16,
  );
  loft(
    'blush',
    [
      [[0, 1.55, 0.098], 0.009, 0.006, ['head']],
      [[0, 1.515, 0.112], 0.014, 0.013, ['head']],
      [[0, 1.503, 0.1], 0.012, 0.01, ['head']],
    ],
    X,
    [0, 0, -1],
    6,
  );
  for (const s of [1, -1]) {
    loft(
      'eye',
      [
        [[s * 0.036, 1.532, 0.092], 0.011, 0.008, ['head']],
        [[s * 0.036, 1.552, 0.096], 0.0135, 0.008, ['head']],
        [[s * 0.036, 1.572, 0.093], 0.011, 0.007, ['head']],
      ],
      X,
      [0, 0, -1],
      8,
    );
    loft(
      'skin',
      [
        [[s * 0.078, 1.525, -0.004], 0.008, 0.012, ['head']],
        [[s * 0.09, 1.55, -0.008], 0.011, 0.02, ['head']],
        [[s * 0.088, 1.575, -0.01], 0.008, 0.012, ['head']],
      ],
      X,
      [0, 0, -1],
      6,
    );
  }
  // hair: a cap with a fringe that moves, and a tail
  loft(
    'hair',
    [
      [[0, 1.5, -0.062], 0.066, 0.042, ['head', 'hairB'], 0.5, 0.2],
      [[0, 1.56, -0.034], 0.094, 0.078, ['head', 'hairB'], 0.2, 0.2],
      [[0, 1.612, -0.012], 0.096, 0.1, ['head'], 0, 0.2],
      [[0, 1.655, -0.006], 0.082, 0.09, ['head']],
      [[0, 1.688, -0.012], 0.05, 0.055, ['head']],
    ],
    X,
    [0, 0, -1],
    16,
  );
  loft(
    'hair',
    [
      [[0.012, 1.668, 0.03], 0.062, 0.03, ['head', 'hairF'], 0.3],
      [[0.016, 1.645, 0.084], 0.066, 0.024, ['hairF']],
      [[0.03, 1.605, 0.106], 0.04, 0.01, ['hairF']],
    ],
    X,
    [0, 0, -1],
    8,
  );
  loft(
    'tail',
    [
      [[0, 1.425, -0.055], 0.05, 0.022, ['neck']],
      [[0, 1.4, -0.088], 0.046, 0.018, ['neck', 'tail1'], 0.6],
      [[0, 1.34, -0.108], 0.036, 0.014, ['tail1']],
      [[0, 1.27, -0.124], 0.042, 0.013, ['tail1', 'tail2'], 0.7],
      [[0, 1.17, -0.138], 0.03, 0.01, ['tail2']],
    ],
    X,
    [0, 0.2, -1],
    8,
  );
  // ---- limbs ----
  for (const [n, s] of [
    ['L', 1],
    ['R', -1],
  ]) {
    const u = [S2 * s, S2, 0], // square to the arm, in the plane of the body
      sh = R['uparm' + n],
      el = R['forearm' + n],
      ha = R['hand' + n],
      mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
      on = (t) => mix(el, ha, t),
      up = (t) => mix(sh, el, t);
    loft(
      'skin',
      [
        [up(0.3), 0.04, 0.043, ['uparm' + n]],
        [up(0.7), 0.037, 0.039, ['uparm' + n]],
        [up(0.93), 0.032, 0.034, ['uparm' + n, 'forearm' + n], 0.25],
        [on(0.05), 0.031, 0.033, ['uparm' + n, 'forearm' + n], 0.75],
        [on(0.28), 0.034, 0.035, ['forearm' + n]],
        [on(0.7), 0.026, 0.028, ['forearm' + n]],
        [on(0.98), 0.019, 0.024, ['forearm' + n, 'hand' + n], 0.4],
      ],
      u,
      [0, 0, -s],
      10,
    );
    loft(
      'top',
      [
        [up(-0.22), 0.036, 0.046, ['clav' + n]],
        [up(-0.02), 0.062, 0.066, ['clav' + n, 'uparm' + n], 0.6],
        [up(0.28), 0.066, 0.07, ['uparm' + n]],
        [up(0.62), 0.09, 0.09, ['uparm' + n, 'sleeve' + n], 0.7],
        [up(0.9), 0.098, 0.096, ['sleeve' + n]],
      ],
      u,
      [0, 0, -s],
      12,
    );
    // hand: palm, three fingers as one, index, thumb
    const f = [S2 * s, -S2, 0],
      w = [-S2 * s, -S2, 0],
      off = (d, z = 0, k = 0) => ha.map((v, i) => v + f[i] * d + (i === 2 ? z : 0) + w[i] * k),
      H = 'hand' + n;
    loft(
      'skin',
      [
        [off(-0.004), 0.017, 0.022, [H]],
        [off(0.03, 0.002), 0.017, 0.031, [H], 0, 0.6],
        [off(0.07, 0.003), 0.015, 0.037, [H], 0, 0.8],
        [off(0.095, 0.004), 0.012, 0.035, [H], 0, 0.8],
      ],
      u,
      [0, 0, -s],
      10,
    );
    loft(
      'skin',
      [
        [off(0.086, -0.012), 0.0115, 0.0235, [H, 'fing1' + n], 0.6, 1],
        [off(0.11, -0.013), 0.011, 0.0235, ['fing1' + n], 0, 1],
        [off(0.128, -0.013), 0.0105, 0.0225, ['fing1' + n, 'fing2' + n], 0.6, 1],
        [off(0.152, -0.013), 0.0095, 0.021, ['fing2' + n], 0, 1],
        [off(0.173, -0.012), 0.006, 0.014, ['fing2' + n], 0, 1],
      ],
      u,
      [0, 0, -s],
      8,
    );
    loft(
      'skin',
      [
        [off(0.086, 0.026), 0.0115, 0.011, [H, 'index1' + n], 0.6],
        [off(0.11, 0.027), 0.011, 0.0105, ['index1' + n]],
        [off(0.128, 0.028), 0.0102, 0.0098, ['index1' + n, 'index2' + n], 0.6],
        [off(0.15, 0.028), 0.0092, 0.009, ['index2' + n]],
        [off(0.166, 0.028), 0.005, 0.005, ['index2' + n]],
      ],
      u,
      [0, 0, -s],
      8,
    );
    const t1 = R['thumb1' + n],
      t2 = R['thumb2' + n],
      tip = mix(t1, t2, 1.75);
    loft(
      'skin',
      [
        [mix(ha, t1, 0.35), 0.013, 0.013, [H]],
        [t1, 0.0145, 0.0135, [H, 'thumb1' + n], 0.6],
        [mix(t1, t2, 0.7), 0.012, 0.0115, ['thumb1' + n]],
        [t2, 0.0118, 0.011, ['thumb1' + n, 'thumb2' + n], 0.6],
        [tip, 0.007, 0.007, ['thumb2' + n]],
      ],
      u,
      [S2 * s * 0.5, -S2 * 0.5, -s * 0.8],
      8,
    );
    // ---- legs: trousers cut straight, loose at the bottom ----
    const T = 'thigh' + n,
      K = 'shin' + n,
      F = 'foot' + n;
    loft(
      'legs',
      [
        [[s * 0.078, 0.905, 0], 0.074, 0.1, ['hips', T], 0.45],
        [[s * 0.084, 0.83, 0], 0.083, 0.098, ['hips', T], 0.8, 0.2],
        [[s * 0.094, 0.7, 0.003], 0.09, 0.098, [T], 0, 0.2],
        [[s * 0.1, 0.55, 0.007], 0.087, 0.092, [T]],
        [[s * 0.102, 0.49, 0.007], 0.087, 0.092, [T, K], 0.35],
        [[s * 0.104, 0.44, 0.005], 0.088, 0.093, [T, K], 0.8],
        [[s * 0.108, 0.32, 0.0], 0.094, 0.1, [K, 'cuff' + n], 0.25],
        [[s * 0.111, 0.22, 0.004], 0.1, 0.108, [K, 'cuff' + n], 0.65],
        [[s * 0.112, 0.085, 0.01], 0.106, 0.12, ['cuff' + n]],
      ],
      X,
      [0, 0, -1],
      14,
    );
    loft(
      'skin',
      [
        [[s * 0.092, 0.2, -0.012], 0.034, 0.042, [K]],
        [[s * 0.092, 0.09, -0.016], 0.03, 0.036, [K, F], 0.6],
        [[s * 0.092, 0.05, -0.014], 0.032, 0.04, [F]],
      ],
      X,
      [0, 0, -1],
      10,
    );
    const shoe = (name, k) =>
      loft(
        name,
        [
          [[s * 0.092, 0.03, -0.09], 0.02 * k, 0.022, [F], 0, 0.6, 0],
          [[s * 0.092, 0.043, -0.072], 0.036 * k, 0.044, [F], 0, 0.6, 0],
          [[s * 0.093, 0.052, -0.025], 0.04 * k, 0.056, [F], 0, 0.6, 0],
          [[s * 0.095, 0.04, 0.04], 0.043 * k, 0.046, [F], 0, 0.6, 0],
          [[s * 0.097, 0.03, 0.098], 0.047 * k, 0.034, [F, 'toe' + n], 0.4, 0.6, 0],
          [[s * 0.095, 0.026, 0.15], 0.042 * k, 0.028, ['toe' + n], 0, 0.6, 0],
          [[s * 0.092, 0.02, 0.184], 0.022 * k, 0.018, ['toe' + n], 0, 0.6, 0],
        ],
        X,
        Y,
        12,
      );
    shoe('shoe', 1);
  }
  if (o.hat)
    loft(
      'top',
      [
        [[0, 1.63, 0.02], 0.115, 0.14, ['head']],
        [[0, 1.642, 0.0], 0.1, 0.108, ['head']],
        [[0, 1.71, -0.01], 0.1, 0.108, ['head']],
        [[0, 1.725, -0.01], 0.06, 0.07, ['head']],
      ],
      X,
      [0, 0, -1],
      16,
    );
  return { pos: Float32Array.from(pos), nor: normals(pos, idx), idx, part, bone, wt };
}
export function normals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3],
      ux = pos[b] - pos[a],
      uy = pos[b + 1] - pos[a + 1],
      uz = pos[b + 2] - pos[a + 2],
      vx = pos[c] - pos[a],
      vy = pos[c + 1] - pos[a + 1],
      vz = pos[c + 2] - pos[a + 2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      n[k] += x;
      n[k + 1] += y;
      n[k + 2] += z;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l;
    n[i + 1] /= l;
    n[i + 2] /= l;
  }
  return n;
}
