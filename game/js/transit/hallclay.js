// What the baggage hall looks like, piece by piece round the solid shapes of hall.js: the room, the office behind its window, the gate, and the
// apron outside. Drawing only: nothing in here can be touched, so nothing in here may stand out more than a finger from what can.
import { KIT } from '../map/kit.js';
import { P, W, M, G, K, strip, onFloor, onWall, plant, suitcase, soft, tone, dice } from './clay.js';
const { PI, sin, cos, min, max } = Math,
  CREAM = '#fff1d6',
  INK = '#2b2547',
  STEEL = '#c3cad8',
  SUN = '#ffc93f',
  SEA = '#2f8f8f';
/** where the gate is in the left wall, and the window of the office in the right one */
export const GATE = { z: 4.9, half: 0.85, high: 2.4 },
  OFFICE = { z: -0.6, half: 1.7, low: 0.88, high: 2.7, deep: 2.1 };
/** where the balls you gave up lie, just behind the glass: across, up, along */
export const shelfAt = (X, i) => [X + 0.42 + (i % 2) * 0.24, OFFICE.low + 0.13 + (i % 2) * 0.05, OFFICE.z - 1.45 + (i * 2.9) / 11];
const disc = (q, x, y, z, r, c, o) => q.lathe([x, y, z], [[r, 0], [0, 0.004]], K(c, { tilt: [0, PI / 2, 0], seg: 20, ...o }));

/** the parts that let the light in: the lid with its lamps, and the window side */
function shell(out, { x: X, z: Z, top: H }) {
  /* a ceiling of deep square coffers, a lamp in every other one */
  const nx = 5,
    nz = 6,
    w = (2 * X) / nx,
    d = (2 * Z) / nz;
  for (let i = 0; i <= nx; i++) out.box([-X + i * w, H + 0.16, 0], [0.26, 0.32, 2 * Z], W('#f3e4cb'));
  for (let k = 0; k <= nz; k++) out.box([0, H + 0.165, -Z + k * d], [2 * X, 0.31, 0.26], W('#f3e4cb'));
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const x = -X + (i + 0.5) * w,
        z = -Z + (k + 0.5) * d;
      out.box([x, H + 0.34, z], [w, 0.04, d], W((i + k) % 2 ? '#ffdca6' : '#ffe9c4'));
      if (!((i + k) % 2)) {
        out.lathe([x, H + 0.1, z], [[0, 0], [0.42, 0.02], [0.5, 0.08], [0.5, 0.14], [0, 0.14]], G('#fff3d0', { seg: 24 }));
        out.lathe([x, H + 0.13, z], [[0.52, 0], [0.56, 0.05], [0.52, 0.1]], M('#e0a53a', { seg: 24 }));
      }
    }
  /* where it leaks. Nobody looks up */
  for (const [r, c] of [[0.42, '#e3c79a'], [0.3, '#d6b587'], [0.12, '#c4a075']]) out.lathe([4.35, H - 0.004, -4.3], [[0, 0], [r, 0]], K(c, { two: 1, seg: 18, tilt: [0, 0, 0] }));
  /* the window side: a low wall to lean on, tall panes, thin yellow frames */
  const A = GATE.z - GATE.half,
    B = GATE.z + GATE.half;
  for (const [a, b] of [[-Z, A], [B, Z]]) {
    out.box([-X - 0.1, 0.7, (a + b) / 2], [0.2, 1.4, b - a], W('#e8785a'));
    out.box([-X - 0.09, 1.39, (a + b) / 2], [0.26, 0.06, b - a], P(CREAM));
    out.box([-X + 0.006, 0.08, (a + b) / 2], [0.02, 0.16, b - a], P(INK));
  }
  for (const z of [-Z + 0.05, -4.3, -1.4, 1.5, A - 0.04, B + 0.04, Z - 0.05]) out.box([-X - 0.05, 3.2, z], [0.12, 3.62, 0.09], P(SUN));
  for (const y of [3.05, H - 0.03]) out.box([-X - 0.05, y, 0], [0.1, 0.07, 2 * Z], P(SUN));
  /* the yellow wall. Somebody painted a ball on it that takes the whole wall to arrive */
  out.box([0, H / 2, Z + 0.1], [2 * X, H, 0.2], W(SUN));
  out.in(0, 0, Z, PI, (q) => {
    q.picture('t_yellow', -X, 0.16, 0.006, 2 * X, 4.6);
    q.box([0, 0.08, 0.01], [2 * X, 0.16, 0.02], P(INK));
  });
}

function floor(out, X, Z) {
  out.box([0, -0.1, 0], [2 * X + 0.4, 0.2, 2 * Z + 0.4], { m: 'ground', c: '#d9c8b4', s: null });
  const r = dice(23);
  for (let i = 0; i < 11; i++) for (let k = 0; k < 13; k++) if ((i + k) % 2) strip(out, -X + i, -X + i + 1, -Z + k, -Z + k + 1, r() < 0.5 ? '#cbb8a6' : '#d2bfab', 0.002);
  /* chips of other floors */
  const C = ['#e8785a', '#2f8f8f', '#fff6e4', '#8d7aa8', '#ffc93f'];
  for (let i = 0; i < 300; i++) {
    const x = r.in(-X + 0.1, X - 0.1),
      z = r.in(-Z + 0.1, Z - 0.1),
      a = r.in(0, PI),
      s = r.in(0.014, 0.038);
    onFloor(out, [0, 1, 2, 3].map((q) => [x + cos(a - q * 1.57) * s * (q % 2 ? 1 : 1.6), z + sin(a - q * 1.57) * s]), r.of(C), 0.004);
  }
  /* the line you wait behind, and the way to gate 25 */
  strip(out, -3.4, 3.4, -3.67, -3.57, SUN, 0.006);
  for (const e of [-1, 1]) strip(out, e * 3.35 - 0.05, e * 3.35 + 0.05, -Z, -3.57, SUN, 0.006);
  const path = [[-1.2, -2.9], [-1.2, GATE.z]];
  strip(out, -1.26, -1.14, path[0][1], GATE.z + 0.06, '#3f4bd1', 0.006);
  strip(out, -X + 0.35, -1.14, GATE.z - 0.06, GATE.z + 0.06, '#3f4bd1', 0.0062);
  for (const z of [-1.6, 0.8, 3.0]) onFloor(out, [[-1.2, z + 0.34], [-0.98, z], [-1.42, z]], '#3f4bd1', 0.0064);
  for (const x of [-2.6, -4.2]) onFloor(out, [[x - 0.34, GATE.z], [x, GATE.z + 0.22], [x, GATE.z - 0.22]], '#3f4bd1', 0.0064);
}

/** glass double doors, and the arm of the building that reaches out to the plane */
function gate(out, X) {
  const { z, half, high } = GATE;
  out.in(-X, 0, z, PI / 2, (q) => {
    /* q: x along the wall, z into the hall. The arm goes to -z */
    for (const s of [-1, 1]) {
      q.box([s * (half + 0.02), high / 2, 0], [0.12, high + 0.1, 0.05], P(SUN));
      q.box([s * (half + 0.12), 1.6, -2.6], [0.1, 3.2, 5], W('#f7dcc0'));
      q.box([s * half * 0.5, high / 2, -0.012], [half - 0.03, high, 0.012], { m: 'pane', c: '#bfe3ea', s: null });
      q.box([s * 0.045, high / 2, 0], [0.05, high, 0.035], P(INK));
      q.box([s * 0.13, 1.1, 0.012], [0.035, 0.42, 0.02], M('#e0a53a'));
      q.box([s * half * 0.5, 1.45, 0.0], [half * 0.7, 0.09, 0.006], K(SUN));
    }
    q.box([0, high + 0.05, 0], [2 * half + 0.16, 0.12, 0.05], P(SUN));
    q.box([0, 2.95, -2.6], [2 * half + 0.3, 0.1, 5], W('#ffe9c4'));
    q.box([0, 0.0, -2.6], [2 * half + 0.2, 0.012, 5], P('#c2496a'));
    for (let i = 0; i < 6; i++) {
      const c = i % 2 ? '#e8785a' : '#ffb95e';
      for (const s of [-1, 1]) q.box([s * (half + 0.04), 1.45, -0.6 - i * 0.8], [0.07, 2.9, 0.16], P(c));
      q.box([0, 2.86, -0.6 - i * 0.8], [2 * half, 0.08, 0.16], P(c));
      q.box([0, 2.87, -0.2 - i * 0.8], [0.7, 0.04, 0.22], G('#fff3d0'));
    }
    /* the door of the plane, open, with a light on */
    q.box([0, 1.45, -5.1], [2 * half + 0.1, 2.9, 0.05], W('#ffffff'));
    q.with({ m: 'glow' }, () => {});
    q.prism([[-0.45, 0.02], [0.45, 0.02], [0.45, 1.7], [0.3, 2.0], [-0.3, 2.0], [-0.45, 1.7]], -5.07, -5.04, G('#ffd98a'));
    /* the sign that hangs over it. The town is written by hall.js, because it changes */
    q.box([0, 3.13, 0.0], [2.3, 1.06, 0.045], P(INK));
    q.picture('t_gate', -1.05, 3.14, 0.024, 2.1, 0.46);
  });
}

/** the room behind the glass, where things wait that nobody asked for. grey: how many balls of strangers */
function office(out, X, grey) {
  const { z, half, low, high, deep } = OFFICE,
    L = 2 * half,
    r = dice(41);
  out.in(X, 0, z, -PI / 2, (q) => {
    /* q: x along the wall (to the right when you look in), z out into the hall */
    q.box([0, 1.5, -deep], [L + 0.4, 3, 0.1], W('#7a5a8c'));
    for (const s of [-1, 1]) q.box([s * (half + 0.15), 1.5, -deep / 2], [0.1, 3, deep], W('#8d6aa0'));
    q.box([0, 3.0, -deep / 2], [L + 0.4, 0.1, deep], W('#5f4672'));
    q.box([0, 0, -deep / 2], [L + 0.4, 0.02, deep], P('#4a3860'));
    /* the front: panels below, a sill, a frame, one pane */
    q.box([0, low / 2, -0.03], [L + 0.2, low, 0.08], P('#b5642f'));
    for (let i = 0; i < 4; i++) q.box([-half + (i + 0.5) * (L / 4), low / 2, 0.012], [L / 4 - 0.14, low - 0.24, 0.014], P('#c97a3c'));
    q.box([0, low, -0.28], [L + 0.24, 0.05, 0.62], P('#e0a053'));
    for (const s of [-1, 1]) q.box([s * (half + 0.03), (low + high) / 2, 0], [0.12, high - low, 0.05], P('#b5642f'));
    q.box([0, high + 0.04, 0], [L + 0.18, 0.12, 0.05], P('#b5642f'));
    q.box([0, (low + high) / 2, -0.02], [L, high - low, 0.008], { m: 'pane', c: '#cfeaf0', s: null });
    q.box([0, high + 0.42, 0.0], [L + 0.1, 0.62, 0.045], P(INK));
    q.picture('t_unclaimed', -half + 0.02, high + 0.17, 0.024, L - 0.04, 0.5);
    /* shelves, and everything on them */
    for (const y of [0.55, 1.15, 1.75, 2.35]) q.box([0, y, -deep + 0.32], [L, 0.04, 0.56], P('#d18f48'));
    for (const x of [-half, -half / 3, half / 3, half]) q.box([x, 1.35, -deep + 0.32], [0.05, 2.5, 0.58], P('#a8602c'));
    q.lathe([0.55, 2.62, -1.0], [[0, 0], [0.26, -0.02], [0.08, 0.16], [0.02, 0.2], [0.02, 0.4]], P('#2f8f8f', { two: 1, seg: 18 }));
    q.ball([0.55, 2.62, -1.0], 0.08, G('#fff3d0'));
    const at = (x, y, fn) => q.in(x, y, -deep + 0.36, r.in(-0.2, 0.2), fn);
    at(-1.3, 1.17 + 0.25, (e) => suitcase(e, [0.27, 0.24, 0.14], 1));
    at(-0.72, 1.17 + 0.17, (e) => suitcase(e, [0.2, 0.16, 0.14], 4));
    at(1.25, 0.57 + 0.25, (e) => suitcase(e, [0.3, 0.24, 0.15], 3));
    at(0.1, 1.77 + 0.17, (e) => suitcase(e, [0.3, 0.16, 0.15], 0));
    at(-1.25, 0.57 + 0.18, (e) => suitcase(e, [0.3, 0.17, 0.16], 2));
    /* a bear, who has been here longest */
    at(1.2, 1.77, (e) => {
      const f = P('#c98a4c', { smooth: 1 });
      e.ball([0, 0.13, 0], 0.12, f);
      e.ball([0, 0.32, 0.01], 0.095, f);
      for (const s of [-1, 1]) e.ball([s * 0.075, 0.4, 0], 0.035, f), e.ball([s * 0.11, 0.05, 0.08], 0.05, f), e.ball([s * 0.12, 0.17, 0.05], 0.04, f), e.ball([s * 0.035, 0.34, 0.1], 0.011, P(INK));
      e.ball([0, 0.3, 0.09], 0.035, P('#f3d3a0'));
    });
    /* one skate, a trumpet of sorts, a globe */
    at(0.62, 1.17, (e) => {
      e.ball([0, 0.2, 0], 0.15, P('#3f8fc4', { smooth: 1 }));
      e.lathe([0, 0, 0], [[0.1, 0], [0.1, 0.02], [0.02, 0.05]], M('#e0a53a', { seg: 14 }));
      e.ball([0.05, 0.24, 0.1], 0.07, P('#8fbf4a', { smooth: 1 }));
    });
    /* the grey ones: other people's */
    const n = min(26, grey);
    for (let i = 0; i < n; i++) {
      const lay = [[-0.35, 0.57], [0.25, 1.17], [-0.55, 1.77], [-1.3, 2.37], [0.75, 2.37]][i % 5],
        k = Math.floor(i / 5);
      q.ball([lay[0] + (k % 3) * 0.155 + (k > 2 ? 0.075 : 0), lay[1] + 0.085 + (k > 2 ? 0.13 : 0), -deep + 0.44 + (k % 2) * 0.04], 0.078, P(['#a39fae', '#8f8a9c', '#b8b3bf'][i % 3], { smooth: 1, seg: 12 }));
    }
  });
}

function belt(out) {
  const z = -5;
  /* a steel island. Its rim is warm to the hand, like the bonnet of a car */
  out.box([0, 0.2, z], [6.24, 0.4, 2.34], M('#aab3c6'));
  out.box([0, 0.07, z], [6.26, 0.14, 2.36], P(INK));
  out.box([0, 0.33, z], [6.265, 0.06, 2.365], P(SUN));
  for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) out.box([i * 0.56, 0.23, z + s * 1.171], [0.02, 0.14, 0.01], M('#8b94aa'));
  out.box([0, 0.405, z], [6.2, 0.012, 2.3], P('#24213f'));
  /* the hump: they come out of one end and go in at the other, and nobody asks */
  out.in(0, 0, z, PI / 2, (q) => q.prism([[-0.27, 0.4], [0.27, 0.4], [0.2, 0.84], [-0.2, 0.84]], -2.08, 2.08, M(STEEL)));
  for (const s of [-1, 1]) {
    out.box([s * 2.085, 0.6, z], [0.02, 0.36, 0.4], P(INK));
    for (let i = 0; i < 5; i++) out.box([s * 2.098, 0.59, z - 0.16 + i * 0.08], [0.012, 0.34, 0.068], P(i % 2 ? '#ffb95e' : '#ff8f3c'));
  }
  for (const f of [0, PI]) out.in(0, 0, z, f, (q) => {
    for (const x of [-1.35, 0, 1.35]) q.in(x, 0.62, 0.238, 0, (e) => disc(e, 0, 0, 0.0, 0.15, SUN));
  });
}

function props(out, X, Z, H, city) {
  /* the back wall: tiles the colour of deep water */
  out.box([0, H / 2, -Z - 0.1], [2 * X, H, 0.2], W(SEA));
  const r = dice(5);
  for (let i = 0; i < 18; i++) for (let k = 0; k < 8; k++) if (r() < 0.4) out.box([-X + (i + 0.5) * 0.611, 0.35 + k * 0.6, -Z + 0.002], [0.585, 0.574, 0.012], W(r.of(['#37a09c', '#2a7f86', '#45aba3', '#e8785a', '#37a09c', '#2a7f86'])));
  out.box([0, 0.08, -Z + 0.01], [2 * X, 0.16, 0.03], P(INK));
  /* the right side, with the hole for the office in it */
  const a = OFFICE.z - OFFICE.half - 0.09,
    b = OFFICE.z + OFFICE.half + 0.09;
  for (const [p, q] of [[-Z, a], [b, Z]]) {
    out.box([X + 0.1, H / 2, (p + q) / 2], [0.2, H, q - p], W('#ffe0b0'));
    out.box([X - 0.004, 0.55, (p + q) / 2], [0.02, 1.1, q - p], W('#e8785a'));
    out.box([X - 0.01, 1.1, (p + q) / 2], [0.03, 0.06, q - p], P(CREAM));
    out.box([X - 0.012, 0.08, (p + q) / 2], [0.03, 0.16, q - p], P(INK));
  }
  out.box([X + 0.1, (H + OFFICE.high + 0.1) / 2, OFFICE.z], [0.2, H - OFFICE.high - 0.1, b - a], W('#ffe0b0'));
  const hang = (n, z, y, w, h) => onWall(out, [X, 0, z], -PI / 2, (q) => {
    q.box([0, y + h / 2, 0.008], [w + 0.1, h + 0.1, 0.03], P(INK));
    q.picture(n, -w / 2, y, 0.025, w, h);
  });
  hang('t_customs', -4.35, 2.05, 2.2, 0.8);
  hang({ valparaiso: 't_boat', bangkok: 't_ad2', perugia: 't_choc' }[city] || 't_ad2', 3.95, 1.6, city === 'bangkok' ? 2.5 : 1.7, city === 'bangkok' ? 0.75 : 1.25);
  /* the departures board: a frame, two arms, and flaps drawn by hall.js */
  out.box([0, 4.05, -Z + 0.09], [4.4, 1.9, 0.18], P(INK));
  out.box([0, 3.12, -Z + 0.1], [4.44, 0.05, 0.2], M('#e0a53a'));
  out.box([0, 4.93, -Z + 0.1], [4.44, 0.05, 0.2], M('#e0a53a'));
  onWall(out, [0, 0, -Z], 0, (q) => {
    q.picture('t_belt', -3.7, 3.55, 0.02, 1.0, 1.0);
    q.box([3.35, 4.05, 0.012], [1.0, 1.0, 0.02], P(SUN));
    /* a suitcase, as everybody everywhere draws it */
    q.box([3.35, 3.98, 0.026], [0.56, 0.4, 0.01], K(INK));
    q.box([3.35, 4.24, 0.026], [0.24, 0.05, 0.01], K(INK));
    for (const s of [-1, 1]) q.box([3.35 + s * 0.1, 4.21, 0.026], [0.04, 0.1, 0.01], K(INK)), q.box([3.35 + s * 0.17, 3.98, 0.033], [0.035, 0.4, 0.004], K(SUN));
  });
  /* the pillar */
  out.lathe([-3.75, 0, -2.5], [[0.36, 0], [0.36, 0.16], [0.345, 0.17], [0.345, H]], W('#fff1d6', { seg: 24 }));
  out.lathe([-3.75, 0, -2.5], [[0.363, 0], [0.363, 0.16], [0.346, 0.17]], P(INK, { seg: 24 }));
  for (const [y, h, c] of [[1.0, 0.5, '#e8785a'], [1.56, 0.08, SUN], [H - 0.4, 0.4, SEA]]) out.lathe([-3.75, y, -2.5], [[0.345, 0], [0.352, 0.01], [0.352, h - 0.01], [0.345, h]], P(c, { seg: 24 }));
  /* the counter with its bell */
  out.box([-4.95, 0.53, 2.3], [1.08, 1.06, 2.58], P('#b5642f'));
  out.box([-4.95, 1.065, 2.3], [1.14, 0.035, 2.64], P('#ffd98a'));
  out.box([-4.94, 0.07, 2.3], [1.1, 0.14, 2.6], P(INK));
  onWall(out, [-4.405, 0, 2.3], PI / 2, (q) => {
    q.box([0, 0.6, 0.004], [2.4, 0.56, 0.014], P(CREAM));
    q.picture('t_help', -1.15, 0.36, 0.014, 2.3, 0.48);
  });
  out.lathe([-4.75, 1.08, 1.75], [[0.15, 0], [0.15, 0.03], [0.13, 0.035]], P(INK, { seg: 20 }));
  out.lathe([-4.75, 1.115, 1.75], [[0.135, 0], [0.13, 0.05], [0.09, 0.11], [0.02, 0.135], [0, 0.135]], M('#ffc23c', { seg: 20, smooth: 1 }));
  out.lathe([-4.75, 1.25, 1.75], [[0.025, 0], [0.025, 0.02], [0, 0.03]], M('#e8dcc0', { seg: 10 }));
  /* trolleys, one inside the other, all facing the wall */
  for (const z of [3.3, 4.0, 4.7]) {
    const s = M('#d5dbe6');
    for (const e of [-1, 1]) {
      out.tube([[4.5 + e * 0.33, 0.24, z - 0.48], [4.5 + e * 0.33, 0.22, z + 0.4], [4.5 + e * 0.33, 0.98, z + 0.44]], 0.018, s);
      for (const d of [-0.36, 0.3]) out.lathe([4.5 + e * 0.3 - 0.02, 0.075, z + d], [[0, 0], [0.07, 0], [0.07, 0.04], [0, 0.04]], P(INK, { seg: 12, tilt: [PI / 2, PI / 2, 0] }));
    }
    for (let i = 0; i < 5; i++) out.box([4.5 - 0.26 + i * 0.13, 0.235, z - 0.04], [0.035, 0.02, 0.88], s);
    out.box([4.5, 0.24, z - 0.48], [0.68, 0.03, 0.03], s);
    for (let i = 0; i < 4; i++) out.box([4.5, 0.4 + i * 0.15, z + 0.44], [0.66, 0.02, 0.02], s);
    out.box([4.5, 0.62, z + 0.425], [0.44, 0.24, 0.014], P('#3f4bd1'));
    out.box([4.5, 1.0, z + 0.48], [0.82, 0.09, 0.09], P('#e2553a'));
  }
  /* the bucket under the leak */
  out.lathe([4.35, 0, -4.3], [[0.34, 0], [0.36, 0.02], [0.42, 0.88], [0.435, 0.9], [0.41, 0.9], [0.35, 0.3]], P('#3f8fc4', { two: 1, seg: 26 }));
  out.lathe([4.35, 0.24, -4.3], [[0, 0.02], [0.35, 0.02]], { m: 'water', c: '#8fd8e4', s: null, two: 1, seg: 20 });
  out.lathe([4.35, 0.6, -4.3], [[0.402, 0], [0.41, 0.01], [0.413, 0.07], [0.41, 0.08]], P(CREAM, { seg: 26 }));
  onWall(out, [0, 0, -Z], 0, (q) => q.box([4.35, 1.3, 0.014], [0.36, 0.26, 0.014], P(CREAM)));
}

/** out there: a plane that is always almost ready */
function apron(out, X) {
  const x0 = -X - 0.3;
  out.box([x0 - 40, -1.25, 0], [80, 0.1, 150], { m: 'ground', c: '#8f8aa3', s: null });
  strip(out, x0 - 9.2, x0 - 8.95, -60, 60, '#ffd56b', -1.17);
  for (let z = -56; z < 60; z += 7) strip(out, x0 - 26.4, x0 - 26, z, z + 3.6, '#fff1d6', -1.17);
  strip(out, x0 - 80, x0 - 34, -75, 75, '#a8b45e', -1.16);
  /* hills from three countries that never met */
  const hill = (x, z, w, h, c) => out.lathe([x, -1.3, z], [[w, 0], [w * 0.72, h * 0.45], [w * 0.36, h * 0.86], [0, h]], { m: 'leaf', c, s: null, seg: 18, smooth: 1 });
  hill(-74, -34, 24, 11, '#6f8fb0');
  hill(-70, 2, 20, 8, '#7fa08a');
  hill(-76, 34, 28, 14, '#8a83b8');
  hill(-62, 58, 18, 8, '#7fa08a');
  /* houses up a hill, a chedi, and a tower that leans on nobody */
  const r = dice(8);
  for (let i = 0; i < 26; i++) out.box([-58 + r.in(-4, 4), r.in(-0.4, 4), -32 + i * 0.95], [2, 2, 1.1], W(r.of(['#ee5a8b', '#ffc24a', '#1fae9d', '#e2553a', '#fff1d6', '#3f8fc4'])));
  out.lathe([-56, -1.2, 8], [[2.6, 0], [2.4, 1.2], [1.8, 1.6], [1.5, 3], [0.5, 4.4], [0.3, 6], [0, 9.6]], M('#ffc93f', { seg: 16 }));
  for (const [z, h] of [[17, 7], [20, 9.5], [23, 6]]) out.box([-56, h / 2 - 1.2, z], [2, h, 2], W('#d9b98c')), out.box([-56, h - 1, z], [2.4, 0.5, 2.4], W('#b98f60'));
  /* the control tower */
  out.lathe([-44, -1.2, -9], [[0.9, 0], [0.7, 8], [1.7, 9.4], [1.8, 11], [2, 11.1], [1.4, 11.7], [0, 11.9]], W('#fff1d6', { seg: 14 }));
  out.lathe([-44, 8.3, -9], [[1.74, 0], [1.83, 1.4]], { m: 'glass', c: '#3f6fa8', s: null, seg: 14 });
  /* the plane */
  const body = P('#fffaf0', { smooth: 1, seg: 26 }),
    T = [0, PI / 2, 0],
    px = x0 - 9.4,
    py = 1.55;
  out.lathe([px, py, -11], [[0, 0], [0.55, 0.25], [1.05, 0.95], [1.42, 2.2], [1.55, 3.8], [1.55, 12.4], [1.3, 15], [0.75, 17.6], [0.22, 19.4], [0, 19.5]], { ...body, tilt: T });
  out.lathe([px, py, -7.6], [[1.565, 0], [1.565, 9.2]], P('#ee5a8b', { seg: 26, tilt: T }));
  out.lathe([px, py, -7.0], [[1.572, 0], [1.572, 8]], P('#fffaf0', { seg: 26, tilt: T }));
  for (let i = 0; i < 13; i++) {
    const z = -8 + i * 0.76;
    if (Math.abs(z - 0.4) < 0.4) continue;
    soft(out, [px + 1.5, py + 0.42, z], [0.1, 0.44, 0.3], 0.13, P(i === 7 ? '#ffd98a' : INK), 'x');
  }
  out.box([px + 0.95, py + 0.62, -9.75], [0.75, 0.36, 0.5], P(INK, { roll: 0 }));
  /* wing, engine, tail with the ball on it */
  out.poly([[px + 1.2, 0.75, -3.6], [px + 1.2, 0.75, 0.6], [px + 5.4, 1.25, 2.6], [px + 5.4, 1.25, 1.2]], P('#dfe6f4', { two: 1 }));
  out.poly([[px - 1.2, 0.75, -3.6], [px - 9, 1.5, 2.6], [px - 9, 1.5, 4], [px - 1.2, 0.75, 0.6]], P('#dfe6f4', { two: 1 }));
  out.lathe([px + 2.9, 0.35, -3.4], [[0.3, 0], [0.55, 0.1], [0.62, 0.9], [0.5, 2.1], [0.3, 2.5]], P('#ee5a8b', { seg: 18, tilt: T, two: 1 }));
  out.lathe([px + 2.9, 0.35, -3.36], [[0, 0], [0.5, 0.02]], P(INK, { seg: 18, tilt: T, two: 1 }));
  out.in(px, 0, 0, PI / 2, (q) => q.prism([[-5.4, 2.5], [-8.3, 2.0], [-8.6, 5.9], [-7.5, 5.9]], -0.12, 0.12, P('#3f4bd1')));
  for (const s of [-1, 1]) out.lathe([px + s * 0.125, 4.2, 7.7], [[0.62, 0], [0, 0.004]], P(SUN, { tilt: [s * PI / 2, PI / 2, 0], seg: 20, two: 1 }));
  for (const [x, z] of [[px, -8], [px + 1.1, 0], [px - 1.1, 0]]) out.rod([x, 0.4, z], [x, -0.9, z], 0.07, M(STEEL)), out.ball([x, -0.9, z], 0.28, P(INK));
  /* a tug that brings two carts of bags, slowly, somewhere else */
  const tz = -3.4,
    tx = x0 - 4.6;
  out.box([tx, -0.6, tz], [1.1, 0.6, 1.9], P(SUN));
  out.box([tx, 0.0, tz + 0.4], [1.0, 0.9, 0.9], P('#e2553a'));
  out.box([tx, 0.12, tz + 0.4], [1.02, 0.5, 0.7], P(INK));
  for (const k of [1, 2]) {
    out.box([tx, -0.72, tz + 0.2 + k * 2.3], [1.1, 0.12, 1.8], M('#8b94aa'));
    for (let i = 0; i < 4; i++) out.in(tx + (i % 2 ? 0.26 : -0.24), -0.42 + (i > 1 ? 0.46 : 0), tz + 0.2 + k * 2.3 + (i % 2 ? 0.3 : -0.36), PI / 2, (q) => suitcase(q, [0.36, 0.22, 0.2], i + k * 2));
  }
  for (const [z, k] of [[tz - 0.6, 0], [tz + 0.6, 0], [tz + 1.8, 0], [tz + 3.2, 0], [tz + 4.1, 0], [tz + 5.5, 0]]) for (const s of [-1, 1]) out.lathe([tx + s * 0.5 - 0.06, -0.98, z], [[0, 0], [0.2, 0], [0.2, 0.12], [0, 0.12]], P(INK, { tilt: [PI / 2, PI / 2, 0], seg: 12 }));
  /* the wind, such as it is */
  out.rod([x0 - 14, -1.2, 14], [x0 - 14, 4.4, 14], 0.06, M(STEEL));
  for (let i = 0; i < 4; i++) out.lathe([x0 - 14, 4.3 - i * i * 0.06, 14.1 + i * 0.5], [[0.34 - i * 0.05, 0], [0.29 - i * 0.05, 0.5]], P(i % 2 ? '#fff1d6' : '#e2553a', { tilt: T, seg: 12, two: 1 }));
}

const D = { size: [1, 1, 1], room: { x: 5.5, z: 6.5, top: 5 } };
Object.assign(KIT, {
  t_hall: {
    label: 'The baggage hall',
    defaults: { ...D, grey: 0, to: 'bangkok' },
    options: {},
    build(it, out) {
      const { x: X, z: Z, top: H } = it.room;
      floor(out, X, Z);
      belt(out);
      props(out, X, Z, H, it.to);
      office(out, X, it.grey);
    },
  },
  t_lid: { label: 'Its ceiling and window side', defaults: { ...D, zone: 'far' }, options: {}, build: (it, out) => (shell(out, it.room), gate(out, it.room.x)) },
  t_apron: { label: 'The apron outside', defaults: { ...D, zone: 'far' }, options: {}, build: (it, out) => apron(out, it.room.x) },
  t_glass: {
    label: 'The long window',
    defaults: { ...D, zone: 'far' },
    options: {},
    build(it, out) {
      const { x: X, z: Z, top: H } = it.room;
      for (const [a, b] of [[-Z, GATE.z - GATE.half], [GATE.z + GATE.half, Z]]) out.box([-X - 0.06, (1.42 + H) / 2, (a + b) / 2], [0.01, H - 1.42, b - a], { m: 'pane', c: '#dff3f4', s: null });
    },
  },
});
