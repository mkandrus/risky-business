// Miniature fairy-garden pot scenes on the backdoor entrance steps: six potted worlds with tiny towers, cottages,
// tractors, woodland spirits, toadstools, and paths. Every visual detail is non-solid (s: null) with one airy
// cylinder collider per pot so balls bounce off every miniature roof and turret without snagging players.
import { cos, piece, sin, tone } from '../../kit/index.js';

const PI = Math.PI,
  TAU = PI * 2;

export const surf = {
  towerpot: { label: 'the thatched tower pot', mat: 'stone', call: true, risk: 4 },
  villagepot: { label: 'the treehouse village pot', mat: 'stone', call: true, risk: 4 },
  greenhousepot: { label: 'the miniature greenhouse pot', mat: 'glass', call: true, risk: 4 },
  castlepot: { label: 'the fairy castle pot', mat: 'stone', call: true, risk: 4 },
  stumppot: { label: 'the stump cottage pot', mat: 'stone', call: true, risk: 4 },
  bootpot: { label: 'the boot cottage pot', mat: 'stone', call: true, risk: 4 },
};

// ---------- shared low-poly miniature helpers (always drawn inside out.with({ s: null })) ----------

/** dark potting soil disc filling the pot interior at local y = 0 */
const soil = (out, r, c = '#463223') =>
  out.lathe(
    [0, 0, 0],
    [
      [r, -0.01],
      [r, 0.006],
      [0, 0.006],
    ],
    { m: 'wall', c, seg: 10 },
  );

/** flat 5-sided ground stone or pebble sitting on the soil (3 tris) */
const flatStone = (out, x, z, rx, rz, c, yaw = 0, y = 0.0085, m = 'wall') => {
  const pts = [],
    c0 = cos(yaw),
    s0 = sin(yaw);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU,
      lx = sin(a) * rx,
      lz = cos(a) * rz;
    pts.push([x + lx * c0 + lz * s0, y, z - lx * s0 + lz * c0]);
  }
  out.poly(pts, { m, c });
};

/** chunky raised river pebble or stepping stone (10 tris) */
const pebble = (out, x, z, w, d, h, c, yaw = 0, m = 'prop') =>
  out.box([x, 0.004 + h / 2, z], [w, h, d], { m, c, yaw, skip: 'y' });

/** arched doorway mark on a +z wall face (3 tris) */
const archMark = (out, x, y0, z, w, h, c) =>
  out.poly(
    [
      [x - w / 2, y0, z],
      [x + w / 2, y0, z],
      [x + w / 2, y0 + h * 0.68, z],
      [x, y0 + h, z],
      [x - w / 2, y0 + h * 0.68, z],
    ],
    { m: 'mark', c },
  );

/** rectangular window mark on a +z wall face (2 tris) */
const winMark = (out, x, y, z, w, h, c) =>
  out.poly(
    [
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
    ],
    { m: 'mark', c },
  );

/** pitched gable roof prism centered on x,z with base at y (8 tris) */
const gable = (out, [x, y, z], w, h, d, c, o = {}) =>
  out.in(x, y, z, o.yaw || 0, (q) =>
    q.prism(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [0, h],
      ],
      -d / 2,
      d / 2,
      { m: 'wall', c, ...o },
    ),
  );

/** simple miniature cottage with gable roof and arched door */
const cottage = (out, at, yaw, [w, h, d], wall, roof, door, o = {}) =>
  out.in(at[0], at[1], at[2], yaw, (q) => {
    q.box([0, h / 2, 0], [w, h, d], { m: 'wall', c: wall, skip: 'y' });
    gable(q, [0, h - 0.003, 0], w * 1.18, o.rh || h * 0.68, d * 1.16, roof, { m: o.roofM || 'leaf' });
    archMark(q, 0, 0.004, d / 2 + 0.002, w * 0.3, h * 0.56, door);
    if (o.win) winMark(q, w * 0.28, h * 0.54, d / 2 + 0.002, w * 0.18, h * 0.24, o.win);
  });

/** glossy red-and-white polka-dot toadstool (~32 tris) */
const toadstool = (out, [x, y, z], h = 0.075, r = 0.032, lean = 0.006, yaw = 0) =>
  out.in(x, y, z, yaw, (q) => {
    q.rod([0, 0, 0], [lean, h * 0.72, 0], r * 0.32, { r2: r * 0.24, m: 'wall', c: '#f2ead8', seg: 4, open: 1 });
    q.lathe(
      [lean, h * 0.66, 0],
      [
        [r, 0],
        [r * 0.78, r * 0.48],
        [0, r * 0.74],
      ],
      { m: 'prop', c: '#d82a24', seg: 6 },
    );
    // four tiny white cap dots
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4,
        rr = r * 0.62,
        px = lean + sin(a) * rr,
        pz = cos(a) * rr,
        py = h * 0.66 + r * 0.44,
        s = r * 0.17;
      q.poly(
        [
          [px - s, py, pz + s * 0.5],
          [px + s, py, pz + s * 0.5],
          [px, py + s * 0.7, pz - s * 0.5],
        ],
        { m: 'mark', c: '#faf6ee', two: 1 },
      );
    }
  });

/** tiny plump gray/white woodland-spirit figurine (~39 tris) */
const spirit = (out, [x, y, z], h = 0.056, yaw = 0, c = '#9aa0a8') =>
  out.in(x, y, z, yaw, (q) => {
    q.lathe(
      [0, 0, 0],
      [
        [h * 0.34, 0],
        [h * 0.42, h * 0.42],
        [h * 0.26, h * 0.88],
        [0, h],
      ],
      { m: 'prop', c, seg: 5 },
    );
    for (const k of [-1, 1])
      q.rod([k * h * 0.14, h * 0.86, 0], [k * h * 0.19, h * 1.16, 0], h * 0.07, {
        r2: 0.001,
        m: 'prop',
        c,
        seg: 3,
        open: 1,
      });
    // pale cream belly patch facing +z
    const bz = h * 0.39;
    q.poly(
      [
        [-h * 0.18, h * 0.16, bz],
        [h * 0.18, h * 0.16, bz],
        [h * 0.14, h * 0.58, bz * 0.96],
        [-h * 0.14, h * 0.58, bz * 0.96],
      ],
      { m: 'mark', c: '#ede6d6' },
    );
  });

/** tiny hooded cloaked figure or raincoat child (~33 tris) */
const cloaked = (out, [x, y, z], h = 0.05, yaw = 0, coat = '#2f3242', hood = '#262938') =>
  out.in(x, y, z, yaw, (q) => {
    q.lathe(
      [0, 0, 0],
      [
        [h * 0.3, 0],
        [h * 0.2, h * 0.68],
        [0, h * 0.78],
      ],
      { m: 'prop', c: coat, seg: 5 },
    );
    q.ball([0, h * 0.84, 0], h * 0.18, { m: 'prop', c: hood, seg: 4, rings: 3 });
    winMark(q, 0, h * 0.82, h * 0.17, h * 0.12, h * 0.12, '#f0d0aa');
  });

/** chunky vintage miniature tractor with black tires and silver exhaust (~100 tris) */
const tractor = (out, [x, y, z], yaw = 0, red = '#b82522', k = 1) =>
  out.in(x, y, z, yaw, (q) => {
    q.box([0, 0.036 * k, 0.014 * k], [0.038 * k, 0.03 * k, 0.066 * k], { m: 'prop', c: red, skip: 'y' });
    q.box([0, 0.038 * k, -0.025 * k], [0.064 * k, 0.026 * k, 0.03 * k], {
      m: 'prop',
      c: tone(red, -0.1),
      skip: 'y',
    });
    q.box([0, 0.058 * k, -0.034 * k], [0.026 * k, 0.02 * k, 0.008 * k], { m: 'wall', c: '#353136', skip: 'y' });
    // rear & front wheels (open inward face, 15 tris each)
    for (const s of [-1, 1]) {
      q.lathe(
        [s * 0.035 * k, 0.025 * k, -0.023 * k],
        [
          [0.025 * k, -0.009 * k],
          [0.025 * k, 0.009 * k],
          [0, 0.009 * k],
        ],
        { m: 'wall', c: '#262428', seg: 5, tilt: [0, 0, (-s * PI) / 2] },
      );
      q.lathe(
        [s * 0.025 * k, 0.015 * k, 0.033 * k],
        [
          [0.015 * k, -0.007 * k],
          [0.015 * k, 0.007 * k],
          [0, 0.007 * k],
        ],
        { m: 'wall', c: '#262428', seg: 5, tilt: [0, 0, (-s * PI) / 2] },
      );
    }
    q.rod([0.017 * k, 0.048 * k, 0.024 * k], [0.019 * k, 0.082 * k, 0.026 * k], 0.0038 * k, {
      m: 'metal',
      c: '#d0d5dd',
      seg: 4,
      open: 1,
    });
    winMark(q, 0, 0.035 * k, 0.048 * k, 0.024 * k, 0.02 * k, '#353238');
  });

/** low-poly green succulent rosette (24 tris) */
const succulent = (out, [x, y, z], r = 0.042, c = '#669b58') =>
  out.in(x, y, z, 0, (q) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU,
        sa = sin(a),
        ca = cos(a),
        px = -ca * r * 0.28,
        pz = sa * r * 0.28,
        tipH = r * (i % 2 ? 0.56 : 0.42);
      q.poly(
        [
          [0, 0.008, 0],
          [sa * r * 0.52 + px, 0.014 + tipH * 0.4, ca * r * 0.52 + pz],
          [sa * r, 0.008 + tipH, ca * r],
          [sa * r * 0.52 - px, 0.014 + tipH * 0.4, ca * r * 0.52 - pz],
        ],
        { m: 'leaf', c: i % 2 ? c : tone(c, 0.14), two: 1 },
      );
    }
  });

/** tiny green ball topiary on a stem (24 tris) */
const topiary = (out, [x, y, z], h = 0.075, r = 0.022, c = '#548d40') => {
  out.rod([x, y, z], [x, y + h - r * 0.6, z], 0.004, { m: 'wall', c: '#6e4d34', seg: 4, open: 1 });
  out.ball([x, y + h, z], r, { m: 'leaf', c, seg: 4, rings: 3 });
};

/** one airy cylinder collider for a pot scene */
const potHit = (out, rimR, h, s) => out.hard({ t: 'cyl', c: out.P(0, h / 2, 0), r: rimR * 0.85, h: h / 2, airy: 1 }, { s }); // prettier-ignore

// ---------- 1. Cobalt-Blue Upper-Step Pot: Thatched Tower & Blue-Roof Treehouse ----------
const towerPot = piece(
  'garden pot tower',
  [3.51, 1.15, 10.29],
  25,
  (out) => {
    potHit(out, 0.42, 0.34, 'towerpot');
    out.with({ s: null }, (o) => {
      soil(o, 0.39, '#463223');
      // winding central creek of cream/white/gray pebbles
      const creek = [
        [0.01, -0.24, 0.032, 0.022, '#e6e0d2', 0.2],
        [-0.02, -0.16, 0.036, 0.026, '#d0cbc0', -0.3],
        [-0.03, -0.07, 0.034, 0.024, '#f0ece2', 0.4],
        [0.01, 0.01, 0.038, 0.025, '#beb9ae', -0.2],
        [0.04, 0.1, 0.034, 0.026, '#e8e2d4', 0.5],
        [0.02, 0.19, 0.038, 0.024, '#d4cfc4', -0.4],
        [-0.01, 0.27, 0.034, 0.026, '#f2eee4', 0.1],
      ];
      for (const [x, z, rx, rz, c, a] of creek) flatStone(o, x, z, rx, rz, c, a);
      pebble(o, 0.04, 0.05, 0.038, 0.028, 0.014, '#dcd6c8', 0.3);
      pebble(o, -0.04, 0.22, 0.034, 0.026, 0.012, '#c8c3b8', -0.5);

      // back-left: cream-plaster twin-turret fairy tower with golden-brown conical thatched roofs
      o.in(-0.16, 0, -0.14, 0.35, (q) => {
        q.lathe(
          [0, 0, 0],
          [
            [0.074, 0],
            [0.068, 0.2],
            [0, 0.2],
          ],
          { m: 'wall', c: '#efe4ce', seg: 7 },
        );
        q.lathe(
          [0, 0.195, 0],
          [
            [0.094, 0],
            [0.06, 0.07],
            [0, 0.14],
          ],
          { m: 'wall', c: '#b88642', seg: 7 },
        );
        // shorter attached turret
        q.lathe(
          [-0.08, 0, 0.032],
          [
            [0.048, 0],
            [0.044, 0.14],
            [0, 0.14],
          ],
          { m: 'wall', c: '#e5d8bf', seg: 6 },
        );
        q.lathe(
          [-0.08, 0.135, 0.032],
          [
            [0.064, 0],
            [0, 0.095],
          ],
          { m: 'wall', c: '#a67636', seg: 6 },
        );
        // turquoise door & windows + tiny dark cloaked figure in doorway
        archMark(q, 0, 0.006, 0.073, 0.036, 0.062, '#34a8a8');
        winMark(q, 0.022, 0.125, 0.07, 0.02, 0.026, '#38b2b2');
        winMark(q, -0.08, 0.088, 0.078, 0.018, 0.022, '#38b2b2');
        cloaked(q, [0.004, 0.004, 0.084], 0.05, 0.1, '#2d3040', '#242636');
      });

      // back-right: elevated treehouse on sculpted trunk with sky-blue shingled gable roof & moss
      o.in(0.17, 0, -0.12, -0.4, (q) => {
        q.lathe(
          [0, 0, 0],
          [
            [0.056, 0],
            [0.036, 0.07],
            [0.046, 0.135],
            [0, 0.135],
          ],
          { m: 'wall', c: '#6e4c34', seg: 6 },
        );
        q.box([0, 0.18, 0], [0.115, 0.09, 0.095], { m: 'wall', c: '#cfa97a', skip: 'y' });
        gable(q, [0, 0.222, 0], 0.145, 0.082, 0.118, '#4aa8e0', { m: 'prop' });
        // moss patches on blue roof slope
        q.poly(
          [
            [0.018, 0.285, 0.04],
            [0.066, 0.232, 0.042],
            [0.062, 0.232, -0.025],
            [0.016, 0.285, -0.02],
          ],
          { m: 'leaf', c: '#5d9440' },
        );
        archMark(q, 0, 0.14, 0.049, 0.028, 0.046, '#7a4f30');
        winMark(q, -0.036, 0.19, 0.049, 0.02, 0.022, '#f0d472');
        // tiny rope ladder on trunk front
        for (const k of [-1, 1])
          q.rod([k * 0.014, 0.006, 0.048], [k * 0.014, 0.14, 0.048], 0.003, {
            m: 'wall',
            c: '#8a623c',
            seg: 3,
            open: 1,
          });
      });

      // front-right: leafy A-frame lean-to tent + two succulent rosettes
      o.in(0.18, 0, 0.13, -0.55, (q) => {
        gable(q, [0, 0.004, 0], 0.11, 0.092, 0.105, '#548c40', { m: 'leaf' });
        archMark(q, 0, 0.006, 0.054, 0.046, 0.056, '#2b2420');
        q.rod([0, 0.096, -0.06], [0, 0.096, 0.06], 0.005, { m: 'wall', c: '#6e4e34', seg: 4, open: 1 });
      });
      succulent(o, [0.27, 0, 0.04], 0.048, '#669e58');
      succulent(o, [0.13, 0, 0.26], 0.042, '#5a9464');

      // center-left: pale-stone birdbath with blue water & sky-blue bird, glass orb on stump, woodland spirit
      o.in(-0.16, 0, 0.13, 0.3, (q) => {
        q.lathe(
          [0, 0, 0],
          [
            [0.036, 0],
            [0.016, 0.02],
            [0.014, 0.078],
            [0.052, 0.096],
            [0.052, 0.105],
            [0, 0.102],
          ],
          { m: 'wall', c: '#dfd7c8', seg: 7 },
        );
        q.lathe(
          [0, 0.104, 0],
          [
            [0.044, 0],
            [0, 0],
          ],
          { m: 'water', c: '#48b2e6', seg: 7 },
        );
        // tiny sky-blue bird perched on rim
        q.ball([0.042, 0.116, 0.012], 0.014, { m: 'prop', c: '#52b8f0', seg: 4, rings: 3 });
        q.rod([0.052, 0.118, 0.018], [0.066, 0.116, 0.024], 0.004, {
          r2: 0.001,
          m: 'wall',
          c: '#e6a836',
          seg: 3,
          open: 1,
        });
      });
      // iridescent green/amber glass orb on a tiny stump post
      o.lathe(
        [-0.08, 0, 0.21],
        [
          [0.018, 0],
          [0.013, 0.058],
          [0, 0.058],
        ],
        { m: 'wall', c: '#6c4d34', seg: 5 },
      );
      o.ball([-0.08, 0.078, 0.21], 0.024, { m: 'metal', c: '#74c472', seg: 6, rings: 4 });
      spirit(o, [-0.24, 0, 0.04], 0.064, 0.55, '#9ea4ac');
    });
  },
  { surf: 'towerpot' },
);

// ---------- 2. Wide Matte Off-White Middle-Step Bowl: Enchanted Treehouse Village & Red Dragon ----------
const villagePot = piece(
  'garden pot village',
  [5.33, 0.67, 10.66],
  35,
  (out) => {
    potHit(out, 0.4, 0.34, 'villagepot');
    out.with({ s: null }, (o) => {
      soil(o, 0.37, '#453428');
      // ring of pale rim pebbles
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.25;
        flatStone(o, sin(a) * 0.33, cos(a) * 0.33, 0.028, 0.02, i % 2 ? '#e2dcd0' : '#d2ccc0', a);
      }
      // curved slate stepping-stone path front-right
      for (const [x, z, a] of [
        [0.02, 0.27, 0.1],
        [0.06, 0.19, -0.2],
        [0.09, 0.1, -0.35],
        [0.06, 0.01, 0.2],
      ])
        flatStone(o, x, z, 0.036, 0.024, '#7a808a', a, 0.009);

      // back-center: tall gnarled tan-brown treehouse tower with curved mossy peaked roof
      o.in(-0.02, 0, -0.17, 0.08, (q) => {
        q.lathe(
          [0, 0, 0],
          [
            [0.074, 0],
            [0.058, 0.09],
            [0.066, 0.205],
            [0, 0.205],
          ],
          { m: 'wall', c: '#8f6b4a', seg: 7 },
        );
        q.lathe(
          [0, 0.2, 0],
          [
            [0.094, 0],
            [0.056, 0.07],
            [0, 0.135],
          ],
          { m: 'leaf', c: '#58863c', seg: 7 },
        );
        archMark(q, 0, 0.006, 0.072, 0.036, 0.058, '#b84232');
        winMark(q, -0.026, 0.125, 0.066, 0.02, 0.024, '#b84232');
        winMark(q, 0.028, 0.145, 0.066, 0.02, 0.024, '#b84232');
        cloaked(q, [0, 0.004, 0.08], 0.048, 0.05, '#2c2f3e', '#232634');
      });

      // front-left: mossy green-roofed cottage, curved gray stairs, swirled orange-brown mushroom spire behind it
      cottage(o, [-0.19, 0, 0.08], 0.55, [0.098, 0.082, 0.082], '#e4d6be', '#5e9240', '#b83a2c', {
        win: '#f0cf6a',
      });
      for (let i = 0; i < 3; i++)
        o.box([-0.145 + i * 0.022, 0.012 + (2 - i) * 0.011, 0.155 + i * 0.016], [0.032, 0.012, 0.022], {
          m: 'wall',
          c: '#969aa0',
          yaw: 0.4 - i * 0.18,
          skip: 'y',
        });
      // swirled orange-brown mushroom spire behind cottage
      o.in(-0.22, 0, -0.06, 0.2, (q) => {
        q.lathe(
          [0, 0, 0],
          [
            [0.022, 0],
            [0.018, 0.075],
            [0, 0.075],
          ],
          { m: 'wall', c: '#eadbc2', seg: 5 },
        );
        q.lathe(
          [0, 0.068, 0],
          [
            [0.05, 0],
            [0.048, 0.026],
            [0.026, 0.072],
            [0, 0.112],
          ],
          { m: 'prop', c: '#c86a2a', seg: 6 },
        );
      });

      // front-right: round leafy-green-roofed hut with purple-blue door + 2 tiny green ball topiaries
      o.in(0.18, 0, 0.11, -0.55, (q) => {
        q.lathe(
          [0, 0, 0],
          [
            [0.056, 0],
            [0.054, 0.072],
            [0, 0.072],
          ],
          { m: 'wall', c: '#ece1cc', seg: 7 },
        );
        q.lathe(
          [0, 0.07, 0],
          [
            [0.074, 0],
            [0, 0.066],
          ],
          { m: 'leaf', c: '#528a40', seg: 7 },
        );
        archMark(q, 0, 0.005, 0.056, 0.028, 0.044, '#5a5ca8');
        topiary(q, [-0.066, 0, 0.042], 0.068, 0.02, '#568e42');
        topiary(q, [0.066, 0, 0.042], 0.068, 0.02, '#568e42');
      });

      // front-center: miniature rustic twig arbor with pitched green-leaf canopy
      o.in(0.03, 0, 0.21, -0.15, (q) => {
        for (const [x, z] of [
          [-0.044, -0.026],
          [0.044, -0.026],
          [-0.044, 0.026],
          [0.044, 0.026],
        ])
          q.rod([x, 0, z], [x, 0.095, z], 0.005, { m: 'wall', c: '#68482e', seg: 3, open: 1 });
        for (const s of [-1, 1])
          q.poly(
            [
              [0, 0.125, -0.038],
              [0, 0.125, 0.038],
              [s * 0.058, 0.092, 0.038],
              [s * 0.058, 0.092, -0.038],
            ],
            { m: 'leaf', c: '#5c9442', two: 1 },
          );
      });

      // back-right: seated brick-red miniature dragon overlooking tiny red wagon
      o.in(0.18, 0, -0.1, -0.7, (q) => {
        // chunky seated dragon body
        q.lathe(
          [0, 0, 0],
          [
            [0.036, 0],
            [0.044, 0.032],
            [0.028, 0.072],
            [0, 0.084],
          ],
          { m: 'prop', c: '#b8382c', seg: 6 },
        );
        // arched neck & snout head
        q.rod([0, 0.07, 0.006], [0, 0.112, 0.026], 0.016, { r2: 0.013, m: 'prop', c: '#c44032', seg: 4, open: 1 });
        q.box([0, 0.112, 0.04], [0.024, 0.02, 0.032], { m: 'prop', c: '#c44032', skip: 'y' });
        // triangular wings
        for (const s of [-1, 1])
          q.poly(
            [
              [s * 0.02, 0.068, -0.01],
              [s * 0.072, 0.098, -0.042],
              [s * 0.054, 0.038, -0.028],
            ],
            { m: 'prop', c: '#9e2a22', two: 1 },
          );
        // curled tail
        q.rod([0, 0.016, -0.026], [0.042, 0.018, -0.062], 0.011, {
          r2: 0.004,
          m: 'prop',
          c: '#a83026',
          seg: 4,
          open: 1,
        });
      });
      // tiny red wagon
      o.in(0.08, 0, 0.01, 0.4, (q) => {
        q.box([0, 0.022, 0], [0.038, 0.018, 0.054], { m: 'prop', c: '#c8342a', skip: 'y' });
        for (const z of [-0.018, 0.018])
          q.rod([-0.024, 0.01, z], [0.024, 0.01, z], 0.009, { m: 'wall', c: '#2c282c', seg: 4, open: 1 });
        q.rod([0, 0.024, 0.027], [0, 0.038, 0.054], 0.003, { m: 'wall', c: '#484448', seg: 3, open: 1 });
      });
      // woodland spirits & spotted toadstool
      spirit(o, [-0.07, 0, 0.08], 0.054, 0.35, '#989ea6');
      spirit(o, [-0.1, 0, -0.04], 0.042, 0.25, '#bcc0c6');
      toadstool(o, [0.23, 0, 0.01], 0.068, 0.03, 0.005, -0.5);
    });
  },
  { surf: 'villagepot' },
);

// ---------- 3. Matte Cream/Beige Middle-Step Pot: Mini Farmstead, Frosted Greenhouse & Red Tractor ----------
// Note: wedding.json has a wooden mini-trellis arch with legs near local (-0.22, -0.11) and (+0.29, +0.13);
// everything below sits neatly inside r <= 0.24 and clear of both uprights, framed beneath the arch.
const greenhousePot = piece(
  'garden pot greenhouse',
  [5.91, 0.67, 11.29],
  25,
  (out) => {
    potHit(out, 0.27, 0.2, 'greenhousepot');
    out.with({ s: null }, (o) => {
      soil(o, 0.24, '#463324');
      // glossy black river pebbles in front + golden straw patch on left
      for (const [x, z, w, d, a] of [
        [-0.07, 0.15, 0.034, 0.024, 0.2],
        [-0.01, 0.18, 0.036, 0.026, -0.3],
        [0.06, 0.17, 0.034, 0.024, 0.4],
        [0.12, 0.12, 0.032, 0.022, -0.2],
      ])
        pebble(o, x, z, w, d, 0.011, '#23252a', a);
      flatStone(o, -0.11, 0.05, 0.072, 0.058, '#d8b252', 0.3, 0.008);

      // right side: milky-white translucent frosted-glass gabled greenhouse with crisp white mullions
      o.in(0.1, 0, -0.02, -0.35, (q) => {
        const w = 0.108,
          h = 0.088,
          d = 0.132,
          rh = 0.05;
        q.box([0, h / 2, 0], [w, h, d], { m: 'pane', c: '#eef4f6', skip: 'y' });
        gable(q, [0, h, 0], w, rh, d, '#eef4f6', { m: 'pane' });
        // white frame corner posts, eaves, and ridge mullion
        const wf = { m: 'wall', c: '#f7f5ef', seg: 3, open: 1 };
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) q.rod([sx * (w / 2), 0, sz * (d / 2)], [sx * (w / 2), h, sz * (d / 2)], 0.004, wf);
          q.rod([sx * (w / 2), h, -d / 2], [sx * (w / 2), h, d / 2], 0.004, wf);
          q.rod([sx * (w / 2), h, d / 2], [0, h + rh, d / 2], 0.004, wf);
        }
        q.rod([0, h + rh, -d / 2], [0, h + rh, d / 2], 0.0045, wf);
        // tiny green seedling tray inside
        q.box([0, 0.022, 0], [0.056, 0.028, 0.072], { m: 'leaf', c: '#5b9642', skip: 'y' });
      });

      // left side: elevated rustic wooden chicken coop on stilts + white hen on roof + 3 yellow chicks
      o.in(-0.105, 0, 0.04, 0.45, (q) => {
        for (const sx of [-1, 1])
          for (const sz of [-1, 1])
            q.rod([sx * 0.032, 0, sz * 0.026], [sx * 0.032, 0.044, sz * 0.026], 0.004, {
              m: 'wall',
              c: '#6b4a30',
              seg: 3,
              open: 1,
            });
        q.box([0, 0.072, 0], [0.08, 0.058, 0.068], { m: 'wall', c: '#9e724a', skip: 'y' });
        gable(q, [0, 0.1, 0], 0.094, 0.042, 0.08, '#785236', { m: 'wall' });
        winMark(q, 0, 0.068, 0.036, 0.024, 0.026, '#34241a');
        // tiny white ceramic hen with red comb perched on roof ridge
        q.ball([0, 0.148, 0.004], 0.015, { m: 'prop', c: '#f7f4ec', seg: 4, rings: 3 });
        q.ball([0, 0.162, 0.016], 0.009, { m: 'prop', c: '#f7f4ec', seg: 4, rings: 3 });
        q.poly(
          [
            [-0.003, 0.169, 0.012],
            [0.003, 0.169, 0.012],
            [0, 0.178, 0.018],
          ],
          { m: 'prop', c: '#d82824', two: 1 },
        );
      });
      // 3 tiny bright yellow chicks on the gravel
      for (const [x, z] of [
        [-0.055, 0.115],
        [-0.02, 0.135],
        [-0.085, 0.13],
      ])
        o.ball([x, 0.016, z], 0.01, { m: 'prop', c: '#f6d02e', seg: 4, rings: 3 });

      // back-center: vintage crimson-red miniature tractor + woodland-spirit driver
      tractor(o, [-0.015, 0, -0.105], 0.25, '#c62824', 0.85);
      spirit(o, [-0.019, 0.044, -0.12], 0.042, 0.25, '#9ea4ac');
      // front: tiny blue-raincoat child figurine
      cloaked(o, [0.045, 0, 0.135], 0.052, -0.2, '#3a78c2', '#4a8ad4');
    });
  },
  { surf: 'greenhousepot' },
);

// ---------- 4. Wide Light-Gray Middle-Step Bowl: Stone Fairy Castle & Geode Grotto ----------
const castlePot = piece(
  'garden pot castle',
  [6.37, 0.69, 10.77],
  40,
  (out) => {
    potHit(out, 0.35, 0.32, 'castlepot');
    out.with({ s: null }, (o) => {
      soil(o, 0.32, '#443326');
      // glossy black river pebbles
      for (const [x, z, a] of [
        [0.14, 0.18, 0.3],
        [0.2, 0.12, -0.2],
        [-0.06, 0.25, 0.4],
      ])
        pebble(o, x, z, 0.036, 0.026, 0.012, '#24262b', a);
      // wavy pink-and-cream banded agate slab path front-center
      flatStone(o, 0.01, 0.19, 0.068, 0.048, '#d47c90', 0.15, 0.0085, 'prop');
      flatStone(o, 0.012, 0.192, 0.048, 0.032, '#f2e6d8', 0.18, 0.0105, 'prop');
      flatStone(o, 0.014, 0.194, 0.028, 0.018, '#e29eae', 0.2, 0.0125, 'prop');
      // milky crystal quartz chunks front-left
      for (const [x, z, h, r, tilt] of [
        [-0.14, 0.18, 0.048, 0.016, 0.2],
        [-0.115, 0.165, 0.036, 0.013, -0.25],
        [-0.155, 0.155, 0.032, 0.012, 0.35],
      ])
        o.lathe(
          [x, 0.004, z],
          [
            [r, 0],
            [r * 0.85, h * 0.72],
            [0, h],
          ],
          { m: 'prop', c: '#eceff4', seg: 5, tilt: [0, 0, tilt] },
        );

      // center: multi-turret cobblestone fairy castle with dark-gray shingled cones & turquoise door/windows
      o.in(0.0, 0, -0.04, 0.06, (q) => {
        q.box([0, 0.062, 0], [0.135, 0.124, 0.105], { m: 'wall', c: '#b8ac9a', skip: 'y' });
        // tall central turret
        q.lathe(
          [0, 0, -0.008],
          [
            [0.056, 0],
            [0.052, 0.205],
            [0, 0.205],
          ],
          { m: 'wall', c: '#c4b8a6', seg: 7 },
        );
        q.lathe(
          [0, 0.2, -0.008],
          [
            [0.072, 0],
            [0, 0.112],
          ],
          { m: 'wall', c: '#4c525c', seg: 7 },
        );
        // shorter side turret
        q.lathe(
          [-0.076, 0, 0.016],
          [
            [0.042, 0],
            [0.038, 0.148],
            [0, 0.148],
          ],
          { m: 'wall', c: '#aba090', seg: 6 },
        );
        q.lathe(
          [-0.076, 0.145, 0.016],
          [
            [0.054, 0],
            [0, 0.082],
          ],
          { m: 'wall', c: '#444954', seg: 6 },
        );
        // small right bastion
        q.lathe(
          [0.074, 0, 0.014],
          [
            [0.034, 0],
            [0.032, 0.112],
            [0, 0.112],
          ],
          { m: 'wall', c: '#b4a896', seg: 5 },
        );
        q.lathe(
          [0.074, 0.11, 0.014],
          [
            [0.044, 0],
            [0, 0.058],
          ],
          { m: 'wall', c: '#4c525c', seg: 5 },
        );
        // bright turquoise arched door & windows
        archMark(q, 0, 0.006, 0.055, 0.038, 0.062, '#30b2b0');
        winMark(q, 0, 0.148, 0.054, 0.02, 0.028, '#34bab8');
        winMark(q, -0.076, 0.095, 0.056, 0.018, 0.024, '#34bab8');
        winMark(q, 0.074, 0.076, 0.048, 0.016, 0.022, '#34bab8');
      });

      // back-left: hollow pale-gray geode cave arch with woodland spirit peeking out
      o.in(-0.18, 0, -0.1, 0.55, (q) => {
        q.box([-0.042, 0.045, 0], [0.026, 0.09, 0.062], { m: 'wall', c: '#c8c4be', skip: 'y' });
        q.box([0.042, 0.045, 0], [0.026, 0.09, 0.062], { m: 'wall', c: '#c8c4be', skip: 'y' });
        q.box([0, 0.092, 0], [0.105, 0.034, 0.066], { m: 'wall', c: '#d4d0ca', skip: 'y' });
        q.box([0, 0.044, -0.026], [0.072, 0.082, 0.014], { m: 'prop', c: '#6e627e', skip: 'y' });
        spirit(q, [0, 0.004, 0.008], 0.052, 0.05, '#9ea4ac');
      });

      // back-right: small mossy-roofed stone cottage + tall red-and-white spotted toadstool
      cottage(o, [0.17, 0, -0.1], -0.5, [0.082, 0.068, 0.072], '#c0b8aa', '#588e3e', '#5a4a3a');
      toadstool(o, [0.21, 0, 0.03], 0.105, 0.04, 0.007, -0.4);

      // front-left: curved weathered wooden picket fence + 2 purple carnivorous-plant accents + raincoat child
      for (let i = 0; i < 5; i++) {
        const a = 0.55 + i * 0.22,
          fx = -0.14 - cos(a) * 0.1,
          fz = 0.04 + sin(a) * 0.12;
        o.box([fx, 0.028, fz], [0.012, 0.05, 0.006], { m: 'wall', c: '#8e7a62', yaw: a, skip: 'y' });
      }
      // two tiny purple pitcher-plant accents
      for (const [x, z, yaw] of [
        [-0.22, 0.03, 0.4],
        [-0.09, 0.22, -0.3],
      ])
        o.lathe(
          [x, 0.004, z],
          [
            [0.007, 0],
            [0.017, 0.04],
            [0.013, 0.054],
            [0, 0.058],
          ],
          { m: 'prop', c: '#82347c', seg: 5, tilt: [yaw, 0.18, 0] },
        );
      // tiny blue-raincoat figure by the castle gate
      cloaked(o, [0.065, 0, 0.085], 0.054, -0.25, '#3a78c2', '#4a8ad4');
    });
  },
  { surf: 'castlepot' },
);

// ---------- 5. Dark Navy-Blue Middle-Step Pot: Tree-Stump Cottage & Woodland Spirits ----------
const stumpPot = piece(
  'garden pot stump',
  [4.73, 0.77, 10.88],
  30,
  (out) => {
    potHit(out, 0.19, 0.22, 'stumppot');
    out.with({ s: null }, (o) => {
      soil(o, 0.16, '#453224');
      // small pale pebbles
      for (const [x, z, a] of [
        [-0.02, 0.115, 0.2],
        [0.04, 0.125, -0.3],
        [0.09, 0.095, 0.4],
        [-0.08, 0.105, -0.1],
      ])
        flatStone(o, x, z, 0.022, 0.016, '#dfd8ca', a);

      // center-right: sculpted brown tree-stump fairy cottage with conical layered leafy roof
      o.in(0.035, 0, -0.01, -0.25, (q) => {
        q.lathe(
          [0, 0, 0],
          [
            [0.074, 0],
            [0.06, 0.03],
            [0.056, 0.105],
            [0.062, 0.118],
            [0, 0.118],
          ],
          { m: 'wall', c: '#7a5436', seg: 7 },
        );
        // layered conical green leafy roof
        q.lathe(
          [0, 0.112, 0],
          [
            [0.084, 0],
            [0.05, 0.048],
            [0, 0.072],
          ],
          { m: 'leaf', c: '#4d823a', seg: 7 },
        );
        q.lathe(
          [0, 0.145, 0],
          [
            [0.062, 0],
            [0, 0.065],
          ],
          { m: 'leaf', c: '#629c46', seg: 7 },
        );
        archMark(q, 0, 0.006, 0.061, 0.03, 0.05, '#a86e3c');
        winMark(q, 0.034, 0.072, 0.052, 0.018, 0.02, '#f2cf66');
      });

      // back-right: glossy red-and-white spotted toadstool + tiny red-hatted garden gnome beside doorway
      toadstool(o, [0.1, 0, -0.08], 0.082, 0.032, 0.005, -0.4);
      o.lathe(
        [0.095, 0, 0.06],
        [
          [0.015, 0, '#3b5c98'],
          [0.016, 0.026, '#f2eee4'],
          [0.013, 0.038, '#d62e26'],
          [0.017, 0.041, '#d62e26'],
          [0, 0.072],
        ],
        { m: 'prop', c: '#d62e26', seg: 5 },
      );

      // left side: row of 3 tiny plump gray/white woodland-spirit figurines lined up
      spirit(o, [-0.082, 0, -0.045], 0.06, 0.45, '#8f959d');
      spirit(o, [-0.092, 0, 0.025], 0.048, 0.3, '#adb3ba');
      spirit(o, [-0.068, 0, 0.085], 0.036, 0.2, '#eceae2');
    });
  },
  { surf: 'stumppot' },
);

// ---------- 6. Wide Cobalt-Blue Lower-Step Bowl: Boot Cottage & Homestead ----------
const bootPot = piece(
  'garden pot boot',
  [6.16, 0.45, 12.64],
  35,
  (out) => {
    potHit(out, 0.33, 0.28, 'bootpot');
    out.with({ s: null }, (o) => {
      soil(o, 0.3, '#463223');
      // winding glossy black river-pebble path from front center to the boot door
      for (const [x, z, a] of [
        [-0.01, 0.24, 0.2],
        [0.02, 0.18, -0.25],
        [0.05, 0.12, 0.3],
        [0.06, 0.05, -0.15],
        [0.05, -0.01, 0.1],
      ])
        flatStone(o, x, z, 0.03, 0.022, '#24262c', a, 0.009, 'prop');

      // back-right: whimsical brown lace-up work-boot fairy house (toe pointing left)
      o.in(0.08, 0, -0.09, -0.2, (q) => {
        // boot shaft
        q.lathe(
          [0, 0, 0],
          [
            [0.06, 0],
            [0.056, 0.132],
            [0, 0.132],
          ],
          { m: 'wall', c: '#7c4f30', seg: 6 },
        );
        // sole + vamp + rounded toe pointing left (-x)
        q.box([-0.038, 0.012, 0], [0.15, 0.022, 0.088], { m: 'wall', c: '#3e2a1e', skip: 'y' });
        q.box([-0.072, 0.044, 0], [0.09, 0.05, 0.078], { m: 'wall', c: '#8c5a38', skip: 'y' });
        q.ball([-0.112, 0.038, 0], 0.036, { m: 'wall', c: '#8c5a38', seg: 4, rings: 3 });
        // white criss-cross laces along top of toe
        for (let i = 0; i < 3; i++) {
          const lx = -0.044 - i * 0.02;
          q.poly(
            [
              [lx - 0.005, 0.071, -0.022],
              [lx + 0.005, 0.071, -0.022],
              [lx + 0.005, 0.071, 0.022],
              [lx - 0.005, 0.071, 0.022],
            ],
            { m: 'mark', c: '#f4efe4' },
          );
        }
        // arched purple-blue door + yellow window
        archMark(q, 0.004, 0.008, 0.06, 0.034, 0.056, '#5c5aa8');
        winMark(q, -0.068, 0.046, 0.041, 0.022, 0.022, '#f0cc68');
        // mossy green shingled gable roof rising from boot cuff
        gable(q, [0, 0.128, 0], 0.142, 0.08, 0.126, '#588e3e', { m: 'leaf' });
        // tall dark-gray stovepipe chimney
        q.rod([0.042, 0.16, -0.018], [0.046, 0.258, -0.018], 0.01, {
          m: 'metal',
          c: '#484d56',
          seg: 5,
          open: 1,
        });
        q.lathe(
          [0.046, 0.254, -0.018],
          [
            [0.018, 0],
            [0, 0.012],
          ],
          { m: 'metal', c: '#3d424b', seg: 5 },
        );
      });

      // front-center: wooden bench with miniature seated couple + bright red watering can beside them
      o.in(-0.04, 0, 0.14, 0.2, (q) => {
        q.box([0, 0.026, 0], [0.078, 0.01, 0.03], { m: 'wall', c: '#8c623d', skip: 'y' });
        q.box([0, 0.048, -0.013], [0.078, 0.03, 0.008], { m: 'wall', c: '#7d5634', skip: 'y' });
        for (const s of [-1, 1])
          q.rod([s * 0.032, 0, 0], [s * 0.032, 0.026, 0], 0.006, { m: 'wall', c: '#6e4a2c', seg: 3, open: 1 });
        // miniature seated couple
        for (const [sx, coat] of [
          [-0.018, '#c8624c'],
          [0.018, '#5a8868'],
        ]) {
          q.lathe(
            [sx, 0.03, 0.002],
            [
              [0.012, 0],
              [0.01, 0.028],
              [0, 0.03],
            ],
            { m: 'prop', c: coat, seg: 4 },
          );
          q.ball([sx, 0.068, 0.002], 0.011, { m: 'prop', c: '#f0cfa8', seg: 4, rings: 2 });
        }
      });
      // bright red miniature watering can on the ground beside bench
      o.in(0.055, 0, 0.175, -0.6, (q) => {
        q.lathe(
          [0, 0, 0],
          [
            [0.018, 0],
            [0.016, 0.032],
            [0, 0.032],
          ],
          { m: 'prop', c: '#d82b24', seg: 5 },
        );
        q.rod([0.014, 0.01, 0], [0.042, 0.032, 0], 0.004, { r2: 0.006, m: 'prop', c: '#d82b24', seg: 4, open: 1 });
        q.rod([-0.016, 0.008, 0], [-0.024, 0.032, 0], 0.003, { m: 'prop', c: '#c4241e', seg: 3, open: 1 });
      });

      // left (art corner): wooden easel with framed pine-tree painting + wood-slice stool & cream-clothed table
      o.in(-0.18, 0, 0.02, 0.65, (q) => {
        for (const [bx, bz] of [
          [-0.022, 0.018],
          [0.022, 0.018],
          [0, -0.026],
        ])
          q.rod([bx, 0, bz], [0, 0.092, 0], 0.0035, { m: 'wall', c: '#865e3a', seg: 3, open: 1 });
        q.box([0, 0.06, 0.012], [0.052, 0.044, 0.008], { m: 'wall', c: '#a4784c', skip: 'y' });
        winMark(q, 0, 0.06, 0.017, 0.044, 0.036, '#d4e8f4');
        // tiny green pine tree painted on the canvas
        q.poly(
          [
            [-0.012, 0.046, 0.018],
            [0.012, 0.046, 0.018],
            [0, 0.072, 0.018],
          ],
          { m: 'mark', c: '#38743a' },
        );
      });
      o.lathe(
        [-0.14, 0, 0.11],
        [
          [0.018, 0],
          [0.018, 0.028],
          [0, 0.028],
        ],
        { m: 'wall', c: '#9a6e46', seg: 5 },
      );
      o.lathe(
        [-0.21, 0, -0.07],
        [
          [0.034, 0],
          [0.03, 0.042],
          [0, 0.042],
        ],
        { m: 'wall', c: '#f2eadc', seg: 5 },
      );

      // right (homestead corner): dark-red tractor + chopping stump with embedded silver axe & firewood stack
      tractor(o, [0.18, 0, 0.06], -0.7, '#8e1f22', 0.8);
      o.in(0.14, 0, 0.16, 0.2, (q) => {
        q.lathe(
          [0, 0, 0],
          [
            [0.024, 0],
            [0.022, 0.032],
            [0, 0.032],
          ],
          { m: 'wall', c: '#7a5436', seg: 5 },
        );
        // embedded silver axe
        q.box([0, 0.04, 0], [0.018, 0.018, 0.005], { m: 'metal', c: '#d0d6de', skip: 'y' });
        q.rod([0, 0.046, 0], [0.026, 0.072, 0], 0.003, { m: 'wall', c: '#966c44', seg: 3, open: 1 });
        // tiny firewood stack
        for (const [lx, ly] of [
          [-0.038, 0.01],
          [-0.024, 0.01],
          [-0.031, 0.022],
        ])
          q.rod([lx, ly, -0.02], [lx, ly, 0.02], 0.006, { m: 'wall', c: '#744e32', seg: 3, open: 1 });
      });

      // framing accents: 3 curved red-and-white polka-dot toadstools + 2 woodland spirits
      toadstool(o, [-0.14, 0, -0.17], 0.078, 0.03, 0.007, 0.4);
      toadstool(o, [0.22, 0, -0.06], 0.07, 0.028, 0.006, -0.5);
      toadstool(o, [-0.11, 0, 0.19], 0.058, 0.025, 0.005, 0.2);
      spirit(o, [-0.09, 0, -0.02], 0.05, 0.35, '#9ea4ac');
      spirit(o, [0.095, 0, 0.02], 0.042, -0.3, '#b8bec6');
    });
  },
  { surf: 'bootpot' },
);

export const items = [towerPot, villagePot, greenhousePot, castlePot, stumpPot, bootPot];
