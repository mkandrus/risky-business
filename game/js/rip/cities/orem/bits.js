// What makes the corners worth a look: the footbridge, lamp posts, the board with the plan, wet boots by the door, the old basin with its coins,
// the machines of the arcade, the trail of sugar. Pure, runs in node.
import { HUE, tone, dice, beam, flat, rect, disc, lit, floorOn, ring, pool, holdOn } from '../kit/draw.js';
import { C } from './look.js';
import { face, bells } from './hall.js';
import { sign } from './signs.js';
import { H, SUGAR } from './plan.js';
const { PI, cos, sin, min, max, abs } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** a small bridge high up in the west hall, from one ledge to the other. It runs along z, 0, 0, 0 on the floor below its middle */
export const DECK2 = { y: 3.42, w: 1.0 };
export function footbridge(out) {
  const { y, w } = DECK2,
    l = H.w,
    low = (z) => y - 0.2 - 0.34 * (z / l) ** 2,
    n = 8;
  out.span([-w, y - 0.12, -l], [w, y, l], { m: 'ground', c: C.plaster2, s: 'deck', skip: 'zZxX' });
  // its belly is an arch
  for (let i = 0; i < n; i++) {
    const [a, b] = [-l + (i * 2 * l) / n, -l + ((i + 1) * 2 * l) / n];
    face(out, [[-w, low(a), a], [w, low(a), a], [w, low(b), b], [-w, low(b), b]], [0, -9, 0], tone(C.plaster2, -0.1)); // prettier-ignore
    for (const s of [-1, 1]) face(out, [[s * w, low(a), a], [s * w, low(b), b], [s * w, y, b], [s * w, y, a]], [s * 9, y, 0], C.plaster); // prettier-ignore
  }
  for (const s of [-1, 1]) {
    // the rail ends before the walls: there one steps on from the ledge
    const x = s * (w - 0.06),
      z = l - 0.75;
    for (const v of [0.86, 0.1]) out.rod([x, y + v, -z], [x, y + v, z], 0.03, W(C.plate, { seg: 5 }));
    for (let i = 0; i <= 16; i++) out.rod([x, y, -z + (i * z) / 8], [x, y + 0.86, -z + (i * z) / 8], i % 8 ? 0.012 : 0.035, { m: i % 8 ? 'thin' : 'wall', c: C.plate, s: null, seg: 4, open: 1 }); // prettier-ignore
    out.hardBox([x, y + 0.43, 0], [0.06, 0.9, z * 2], { s: 'metal' });
  }
}
/** a lamp of twisted dark metal: three stems wind round each other, each carries a glass */
export function lampPost(out) {
  const at = (k, t) => [cos(k * 2.1 + t * 4.2) * (0.13 - t * 0.02), t, sin(k * 2.1 + t * 4.2) * (0.13 - t * 0.02)];
  out.lathe(
    [0, 0, 0],
    [
      [0.3, 0],
      [0.28, 0.08],
      [0.17, 0.14],
      [0, 0.14],
    ],
    W(C.plate, { seg: 12 }),
  );
  for (let k = 0; k < 3; k++) {
    const h = 2.35 + k * 0.26;
    for (let i = 0; i < 9; i++) out.rod(at(k, 0.1 + (i * h) / 9), at(k, 0.1 + ((i + 1) * h) / 9), 0.035, W(tone(C.plate, k * 0.08), { seg: 5, open: 1 })); // prettier-ignore
    const p = at(k, 0.1 + h),
      [x, y, z] = [cos(k * 2.1 + 1) * 0.24, 0.2 + h, sin(k * 2.1 + 1) * 0.24];
    out.rod(p, [x, y, z], 0.03, W(C.plate, { seg: 5 }));
    out.lathe(
      [x, y, z],
      [
        [0.05, 0],
        [0.1, 0.04],
        [0.085, 0.4],
        [0, 0.4],
      ],
      { m: 'glow', c: '#ffeec2', s: null, seg: 8 },
    );
  }
  out.hard({ t: 'cyl', c: out.P(0, 1.3, 0), r: 0.17, h: 1.3 }, { s: 'metal' });
}
/** the plan of the mall in a frame of timber with a little roof of slats */
export function board(out) {
  for (const s of [-1, 1]) out.span([s * 0.78 - 0.09, 0, -0.1], [s * 0.78 + 0.09, 2.5, 0.12], W(C.timber2));
  out.span([-0.7, 0.55, -0.05], [0.7, 2.32, 0.05], W(C.plate, { skip: 'xX' }));
  sign(out, 'plan', 0, 1.5, 0.058, 1.28);
  out.span([-0.7, 0.2, -0.05], [0.7, 0.55, 0.06], W('#2f7560'));
  // firs and a mountain, cut out of tin
  for (let i = 0; i < 7; i++) { const x = -0.6 + i * 0.2; flat(out, [[x - 0.09, 0.23], [x + 0.09, 0.23], [x, 0.36 + (i % 3) * 0.06]], 0.07, C.butter); } // prettier-ignore
  for (const z of [-0.16, 0.18]) out.span([-1.05, 2.42, z - 0.05], [1.05, 2.54, z + 0.05], W(C.timber));
  for (let i = 0; i < 7; i++) out.span([-0.92 + i * 0.29, 2.54, -0.32], [-0.82 + i * 0.29, 2.62, 0.36], W(tone(C.timber, i % 2 ? 0.1 : 0))); // prettier-ignore
  out.hardBox([0, 1.25, 0], [1.75, 2.5, 0.22], { s: 'wood' });
}
/** a pair of winter boots, wet */
const boots = (out, x, z, a, c, k = 1) =>
  out.in(x, 0, z, a, (q) => {
    for (const s of [-1, 1]) {
      const u = s * 0.075 * k;
      q.span([u - 0.05 * k, 0, -0.07 * k], [u + 0.05 * k, 0.24 * k, 0.05 * k], W(c));
      q.span([u - 0.05 * k, 0, 0.05 * k], [u + 0.05 * k, 0.1 * k, 0.17 * k], W(tone(c, -0.1)));
      q.span([u - 0.055 * k, 0.22 * k, -0.075 * k], [u + 0.055 * k, 0.28 * k, 0.055 * k], W(C.cream));
    }
  });
/** a coat on a hook, seen from the front: two halves, a collar, sleeves */
export const coat = (out, x, y, z, c, k = 1) => {
  const p = (P, d, col) => face(out, P.map(([u, v]) => [x + u * k, y + v * k, z + d]), [x, y, z + 9], col, { two: 1 }); // prettier-ignore
  p(
    [
      [-0.2, -0.95],
      [0, -0.98],
      [0, 0],
      [-0.1, 0],
      [-0.17, -0.14],
    ],
    0.05,
    c,
  );
  p(
    [
      [0, -0.98],
      [0.2, -0.95],
      [0.17, -0.14],
      [0.1, 0],
      [0, 0],
    ],
    0.055,
    tone(c, -0.12),
  );
  for (const s of [-1, 1]) p([[s * 0.16, -0.12], [s * 0.27, -0.7], [s * 0.18, -0.74], [s * 0.12, -0.3]], 0.03, tone(c, s > 0 ? -0.22 : 0.1)); // prettier-ignore
  p(
    [
      [-0.1, 0.02],
      [0.1, 0.02],
      [0.06, -0.12],
      [-0.06, -0.12],
    ],
    0.065,
    tone(c, 0.35),
  );
};
/** the west side of the doors: coats on hooks, a shelf of hats, boots underneath. 0, 0, 0 the middle of the wall, +z the hall, 2.6 wide */
export function hooks(out) {
  beam(out, [-1.2, 1.62, 0], [1.2, 1.76, 0.05], C.timber, { skip: 'z' });
  out.span([-1.2, 2.02, 0], [1.2, 2.07, 0.3], W(C.timber));
  const K = ['#2f74b5', '#e8447a', '#ffb347', '#2f8f73', '#8a5fa6'];
  for (let i = 0; i < 5; i++) {
    const x = -0.98 + i * 0.49;
    out.rod([x, 1.7, 0.04], [x, 1.72, 0.13], 0.016, W(C.plate, { seg: 5 }));
    if (i !== 3) coat(out, x, 1.68, 0.05 + (i % 2) * 0.012, K[i], i === 2 ? 0.7 : 1);
  }
  // a scarf nobody has come back for
  face(
    out,
    [
      [0.44, 1.7, 0.1],
      [0.54, 1.7, 0.1],
      [0.56, 0.95, 0.1],
      [0.46, 0.95, 0.1],
    ],
    [0.5, 1, 9],
    HUE.red,
    { two: 1 },
  );
  for (const y of [1.02, 1.14, 1.5]) face(out, [[0.45, y, 0.106], [0.555, y, 0.106], [0.555, y + 0.05, 0.106], [0.45, y + 0.05, 0.106]], [0.5, 1, 9], C.cream, { two: 1 }); // prettier-ignore
  for (const [i, x] of [-0.85, -0.35, 0.3, 0.8].entries()) {
    out.lathe([x, 2.07, 0.15], [[0.12, 0], [0.12, 0.06, C.cream], [0.12, 0.06], [0.09, 0.15], [0, 0.18]], W(K[(i * 2 + 1) % 5], { seg: 10 })); // prettier-ignore
    out.ball([x, 2.27, 0.15], 0.04, W(C.cream, { seg: 7, rings: 5 }));
  }
  floorOn(out, rect(-1.2, 0.02, 1.2, 0.5), '#8f86b8', 0.012);
  for (const [i, x] of [-0.95, -0.5, 0.0, 0.5, 0.95].entries()) boots(out, x, 0.24, (i % 2) * 0.4 - 0.15, ['#8a4f3e', HUE.red, '#3f6cc8', '#c98a4a', '#5a4a78'][i], i % 2 ? 0.75 : 1); // prettier-ignore
  for (const [x, z, a] of [[-0.2, 0.62, 0.22], [0.55, 0.7, 0.16], [-0.9, 0.66, 0.14]]) floorOn(out, disc(x, z, a, 10, a * 0.6), '#cfe3ee', 0.014); // prettier-ignore
}
/** the east side: sledges against the wall, a notice board, strollers to borrow. +z the hall, 2 wide */
export function sledges(out) {
  for (const [i, x] of [-0.8, -0.38].entries()) {
    const c = [HUE.red, '#2f74b5'][i];
    out.in(x, 0, 0.02, 0, (q) => {
      const P = (v) => [v * 0.02, v * 1.22, 0.36 - v * 0.28];
      for (const s of [-1, 1]) {
        const a = P(0.02),
          b = P(0.86),
          e = P(1);
        q.rod([s * 0.15, a[1], a[2]], [s * 0.15, b[1], b[2]], 0.02, W(C.timber2, { seg: 5 }));
        q.rod([s * 0.15, b[1], b[2]], [s * 0.15, e[1], e[2] + 0.1], 0.02, W(C.timber2, { seg: 5 }));
      }
      for (let j = 0; j < 3; j++) { const [, y0, z0] = P(0.1), [, y1, z1] = P(0.84), u = -0.12 + j * 0.12; face(q, [[u - 0.05, y0, z0 + 0.04], [u + 0.05, y0, z0 + 0.04], [u + 0.05, y1, z1 + 0.04], [u - 0.05, y1, z1 + 0.04]], [u, 9, 9], j === 1 ? tone(c, 0.2) : c, { two: 1 }); } // prettier-ignore
    });
  }
  out.hardBox([-0.6, 0.6, 0.18], [0.85, 1.2, 0.34], { s: 'wood' });
  // the board: a lost mitten, a lesson, a dog, somebody sells skis
  beam(out, [-0.15, 1.05, 0], [0.95, 1.95, 0.05], C.timber2, { skip: 'z' });
  sign(out, 'notes', 0.4, 1.5, 0.056, 1.0);
}
/** the basin that is left of the old fountain: coins in it, and over it a photograph from the old days. Against a wall, +z the room */
export function coins(out) {
  const n = 9,
    P = (i, r, y) => [cos((i / n) * PI) * r, y, sin((i / n) * PI) * r * 0.8];
  for (let i = 0; i < n; i++) {
    const m = [P(i + 0.5, 1, 0)[0] * 9, 0.3, P(i + 0.5, 1, 0)[2] * 9];
    face(
      out,
      [P(i, 1.2, 0), P(i + 1, 1.2, 0), P(i + 1, 1.12, 0.46), P(i, 1.12, 0.46)],
      m,
      i % 2 ? '#8f7f96' : '#a08fa6',
    ); // the dark cobbles // prettier-ignore
    face(out, [P(i, 1.2, 0.46), P(i + 1, 1.2, 0.46), P(i + 1, 1.2, 0.54), P(i, 1.2, 0.54)], m, C.plaster2);
    face(out, [P(i, 1.2, 0.54), P(i + 1, 1.2, 0.54), P(i + 1, 0.94, 0.54), P(i, 0.94, 0.54)], [0, 99, 0], C.plaster);
    face(out, [[0, 0.4, 0], P(i, 0.96, 0.4), P(i + 1, 0.96, 0.4)], [0, 99, 0], '#5fb8cc');
  }
  const r = dice(8);
  for (let i = 0; i < 44; i++) {
    const a = r() * PI,
      q = Math.sqrt(r()) * 0.84;
    floorOn(out, disc(cos(a) * q, sin(a) * q * 0.78 + 0.03, 0.032, 6), ['#ffd56b', '#e8a060', '#f1ecfb'][i % 3], 0.41 + (i % 2) * 0.004); // prettier-ignore
  }
  out.hard({ t: 'cyl', c: out.P(0, 0.27, 0.1), r: 0.98, h: 0.27 }, { s: 'stone' });
  sign(out, 'coins', 0, 2.72, 0.02, 2.0, { board: C.plate, t: 0.04, edge: 0.06 });
  beam(out, [-0.86, 1.28, 0], [0.86, 2.34, 0.05], C.timber2, { skip: 'z' });
  sign(out, 'photo', 0, 1.81, 0.056, 1.56);
}
/** a machine of the arcade: +z its front. i picks its colours; the picture on its screen lives in life.js */
export function machine(out, i = 0) {
  const c = ['#e8447a', '#2f9d8f', '#ffb347', '#3f6cc8', '#f2552c', '#8a5fd0'][i % 6],
    d = tone(c, -0.2),
    P = [[-0.42, 0.02], [0.36, 0.02], [0.36, 0.78], [0.44, 0.92], [0.12, 1.02], [0.02, 1.5], [0.3, 1.62], [0.3, 1.86], [-0.42, 1.86]]; // prettier-ignore
  // its two cheeks: cut into three flat pieces that are not hollow
  for (const s of [-1, 1]) for (const f of [[0, 1, 2, 3, 4, 8], [4, 5, 8], [5, 6, 7, 8]]) face(out, f.map((k) => [s * 0.36, P[k][1], P[k][0]]), [s * 9, 1, 0], s > 0 ? c : d, { m: 'glow' }); // prettier-ignore
  const q = (a, b, col, m = 'glow') => face(out, [[-0.36, P[a][1], P[a][0]], [0.36, P[a][1], P[a][0]], [0.36, P[b][1], P[b][0]], [-0.36, P[b][1], P[b][0]]], [0, 1.2, 9], col, { m }); // prettier-ignore
  q(1, 2, '#2f2560'), q(2, 3, d), q(4, 5, '#241b52'), q(6, 7, tone(c, 0.45));
  face(out, [[-0.36, P[3][1], P[3][0]], [0.36, P[3][1], P[3][0]], [0.36, P[4][1], P[4][0]], [-0.36, P[4][1], P[4][0]]], [0, 9, 1], tone(c, 0.2), { m: 'glow' }); // prettier-ignore
  face(out, [[-0.36, 1.5, 0.02], [0.36, 1.5, 0.02], [0.36, 1.62, 0.3], [-0.36, 1.62, 0.3]], [0, -9, 1], '#241b52', { m: 'glow' }); // prettier-ignore
  // a stick, buttons, a slot for the coin, stars along the top
  out.rod([-0.18, 0.96, 0.3], [-0.18, 1.08, 0.31], 0.012, { m: 'thin', c: '#f1ecfb', s: null, seg: 5 });
  out.ball([-0.18, 1.1, 0.31], 0.035, { m: 'glow', c: HUE.red, s: null, seg: 7, rings: 5 });
  for (const [x, k] of [[0.04, C.butter], [0.14, '#8fe3cf'], [0.24, '#ff9fb4']]) out.lathe([x, 0.96, 0.3], [[0.035, 0], [0.03, 0.02], [0, 0.022]], { m: 'glow', c: k, s: null, seg: 7 }); // prettier-ignore
  for (const x of [-0.12, 0.12]) out.box([x, 0.55, 0.365], [0.12, 0.16, 0.01], { m: 'glow', c: '#ffcf5a', s: null });
  for (let k = 0; k < 5; k++) lit.flat(out, disc(-0.26 + k * 0.13, 1.74, 0.035, 5), 0.306, k % 2 ? '#ffffff' : d);
  out.hardBox([0, 0.93, 0], [0.72, 1.86, 0.84], { s: 'wood' });
}
/** spilled sugar: a pinch every few steps, and it leads somewhere */
export function sugar(out) {
  const r = dice(21);
  for (const [x, z] of SUGAR)
    for (let i = 0; i < 7; i++) {
      const a = r() * 6.28,
        q = r() * 0.2,
        s = r.in(0.018, 0.04);
      floorOn(out, disc(x + cos(a) * q, z + sin(a) * q, s, 5), i % 3 ? '#ffffff' : ['#ffb4c8', '#ffe08a', '#a8e8dc'][i % 9 % 3], 0.021 + (i % 3) * 0.002); // prettier-ignore
    }
}
/** one of the tables: dark wood, a tray, chairs as people left them, a coat over a back */
export function meal(out, i, third = 0) {
  const r = dice(i + 60),
    wood = '#c7a581',
    leg = '#4a3f70';
  out.lathe([0, 0, 0], [[0.24, 0], [0.22, 0.04], [0.045, 0.07], [0.04, 0.68], [0.46, 0.7, wood], [0.46, 0.75, wood], [0, 0.75, tone(wood, 0.15)]], W(leg, { seg: 14 })); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(0, 0.375, 0), r: 0.44, h: 0.375 }, { s: 'wood' });
  for (const s of [-1, 1]) {
    // left and right are for people who sit: those stay in place
    out.in(s * 0.74, 0, 0, (-s * PI) / 2, (q) =>
      chair(q, wood, i % 3 === (s > 0 ? 1 : 0) ? ['#e8447a', '#2f74b5', '#5f9a6a'][i % 3] : null),
    );
  }
  // a third one, pushed back anyhow
  if (third) { const a = r.in(-0.5, 0.5); out.in(sin(a) * 0.95, 0, third * 0.95, (third > 0 ? PI : 0) + a * 1.6 + 0.3, (q) => chair(q, wood)); } // prettier-ignore
  if (i % 3 !== 2) {
    const a = r.in(-0.4, 0.4);
    out.in(0.02, 0.75, -0.02, a, (q) => {
      q.span([-0.22, 0.005, -0.15], [0.22, 0.025, 0.15], W(['#e8765a', '#2f8f88', '#ffb347'][i % 3]));
      q.lathe(
        [0.12, 0.025, -0.05],
        [
          [0.035, 0],
          [0.05, 0.13, '#ffffff'],
          [0, 0.13, '#8a4f5e'],
        ],
        W(HUE.red, { seg: 9 }),
      );
      q.lathe(
        [-0.09, 0.025, 0.02],
        [
          [0.09, 0],
          [0.1, 0.015],
          [0.03, 0.02],
          [0, 0.02],
        ],
        W('#fff8ea', { seg: 10 }),
      );
      for (let k = 0; k < 4; k++) q.box([-0.12 + k * 0.022, 0.055, 0.02 + (k % 2) * 0.02], [0.015, 0.02, 0.1], { m: 'thin', c: '#ffc24a', s: null, yaw: k * 0.5 }); // prettier-ignore
    });
  }
}
/** a lamp of enamel on a long wire over the tables. top: where the roof is */
export function pendant(out, c, top) {
  out.rod([0, 2.95, 0], [0, top, 0], 0.012, { m: 'thin', c: C.plate, s: null, seg: 3, open: 1 });
  out.lathe(
    [0, 2.6, 0],
    [
      [0.34, 0],
      [0.3, 0.1],
      [0.12, 0.24],
      [0.05, 0.36],
      [0, 0.36],
    ],
    W(c, { seg: 14 }),
  );
  out.lathe(
    [0, 2.6, 0],
    [
      [0.33, 0.004],
      [0, 0.02],
    ],
    { m: 'glow', c: '#fff3cf', s: null, seg: 14 },
  );
  face(
    out,
    disc(0, 0, 0.33, 14).map(([x, z]) => [x, 2.602, z]),
    [0, -9, 0],
    '#fff0c0',
    { m: 'glow' },
  );
}
/** what each counter hangs over the hall instead of a name: fries, a bowl, a cup, a slice. Cut out of board, painted on both sides */
export const HANG = {
  fries: (F) => {
    for (const [i, x] of [-0.32, -0.2, -0.08, 0.05, 0.17, 0.3].entries()) F([[x - 0.05, 0.05], [x + 0.05, 0.05], [x + 0.06 + (i - 2.5) * 0.02, 0.5 + ((i * 3) % 4) * 0.07], [x - 0.04 + (i - 2.5) * 0.02, 0.5 + ((i * 3) % 4) * 0.07]], i % 2 ? '#ffd052' : '#ffb93a', i % 2); // prettier-ignore
    F([[-0.3, -0.5], [0.3, -0.5], [0.42, 0.2], [-0.42, 0.2]], '#d8483f', 2), F(disc(0, -0.14, 0.17, 14), '#fff1d6', 3), F(disc(0, -0.14, 0.09, 12), '#e8765a', 4); // prettier-ignore
  },
  bowl: (F) => {
    for (const x of [0.12, 0.24])
      F(
        [
          [x - 0.02, 0],
          [x + 0.03, 0],
          [x + 0.36, 0.62],
          [x + 0.31, 0.62],
        ],
        '#a9653f',
        0,
      );
    for (const [i, x] of [-0.3, -0.12, 0.06, 0.24].entries())
      F(disc(x, 0.05, 0.15, 10), i % 2 ? '#ffe08a' : '#ffcf5a', i % 2 ? 1.5 : 0.8);
    F([[-0.55, 0.06], [-0.42, -0.26], [-0.2, -0.42], [0.2, -0.42], [0.42, -0.26], [0.55, 0.06]], '#2f8f88', 2), F(rect(-0.5, -0.12, 0.5, -0.03).map(([x, y]) => [x * (y < -0.1 ? 0.97 : 1), y]), '#fff1d6', 3); // prettier-ignore
  },
  cup: (F) => {
    F([[0.06, 0.3], [0.13, 0.3], [0.27, 0.72], [0.2, 0.72]], '#fff1d6', 0), F([[-0.24, -0.5], [0.24, -0.5], [0.34, 0.26], [-0.34, 0.26]], '#ff9fb4', 1); // prettier-ignore
    F([[-0.4, 0.24], [0.4, 0.24], [0.4, 0.33], [-0.4, 0.33]], '#fff1d6', 2), F([[-0.27, -0.26], [0.27, -0.26], [0.3, 0.02], [-0.3, 0.02]], '#e8447a', 2); // prettier-ignore
    for (const [x, y] of [
      [-0.12, -0.12],
      [0.12, -0.14],
      [0, -0.06],
    ])
      F(disc(x, y, 0.045, 8), '#fff1d6', 3);
  },
  slice: (F) => {
    F([[0, -0.58], [0.44, 0.3], [-0.44, 0.3]], '#ffcf5a', 1), F([[-0.5, 0.28], [0.5, 0.28], [0.47, 0.44], [0.26, 0.5], [-0.26, 0.5], [-0.47, 0.44]], '#d9924a', 2); // prettier-ignore
    for (const [x, y, k] of [
      [-0.18, 0.12, 0.09],
      [0.16, 0.06, 0.1],
      [0, -0.2, 0.08],
    ])
      F(disc(x, y, k, 11), '#d8483f', 2);
    for (const [x, y] of [[0.02, 0.16], [-0.06, -0.04]]) F([[x - 0.07, y], [x, y - 0.03], [x + 0.07, y + 0.01], [x, y + 0.05]], '#4f9a62', 3); // prettier-ignore
  },
};
export function hang(out, kind, top) {
  for (const s of [-1, 1]) {
    out.rod([s * 0.2, 0.3, 0], [s * 0.2, top, 0], 0.012, { m: 'thin', c: C.plate, s: null, seg: 3, open: 1 });
    HANG[kind]((pts, c, k) => face(out, pts.map(([x, y]) => [x * 1.25, y * 1.25, s * (0.035 + k * 0.012)]), [0, 0, s * 9], c)); // prettier-ignore
  }
}
const chair = (q, c, over) => {
  const d = tone(c, -0.14);
  q.span([-0.2, 0.41, -0.18], [0.2, 0.45, 0.2], W(tone(c, 0.1)));
  for (const x of [-0.18, 0.18]) for (const z of [-0.17, 0.17]) q.span([x - 0.02, 0, z - 0.02], [x + 0.02, z < 0 ? 0.88 : 0.41, z + 0.02], W(d, { skip: 'yY' })); // prettier-ignore
  for (const y of [0.58, 0.76]) q.span([-0.2, y, -0.2], [0.2, y + 0.1, -0.16], W(c));
  q.hardBox([0, 0.22, 0], [0.4, 0.44, 0.4], { s: 'wood', d: 1 });
  if (!over) return;
  // the coat: over the back, its sleeves hang
  for (const s of [-1, 1]) face(q, [[-0.23, 0.36, -0.18 + s * 0.05], [0.23, 0.36, -0.18 + s * 0.05], [0.2, 0.92, -0.18], [-0.2, 0.92, -0.18]], [0, 0.6, s * 9], s > 0 ? over : tone(over, -0.15), { two: 1 }); // prettier-ignore
  for (const s of [-1, 1]) face(q, [[s * 0.21, 0.86, -0.17], [s * 0.3, 0.42, -0.2], [s * 0.23, 0.4, -0.2], [s * 0.15, 0.8, -0.17]], [s, 0.6, -9], tone(over, -0.25), { two: 1 }); // prettier-ignore
};
export { bells, ring, pool, holdOn, min, max, abs };
