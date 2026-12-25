// What stands about in the café quarter: flower stand, toy stand, sweet potato cart, the small bus, tables, books, the fence of plants at the
// ends of the streets. Pure, runs in node. 0, 0, 0 is the middle of a thing on the ground, +z where you stand to look at it.
import { HUE, beam, flat, floorOn, rect, disc, lit, cloth, holdOn, steam, tone, arc, pool, dice, topPic } from '../kit/draw.js'; // prettier-ignore
import { table, chair, bush, pot, bunch, crate, easel, planter, bicycle, flower, stool, parasol } from '../kit/things.js'; // prettier-ignore
import { C } from './look.js';
import { G, TABLES } from './plan.js';
import { sign } from './signs.js';
const { PI, cos, sin, round } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** the roof of a stand: a flat board to climb on, cloth hanging in front. w wide, d deep, y its upper side */
const roof = (out, w, d, y, cols, wood) => {
  out.box([0, y - 0.05, 0], [w + 0.2, 0.1, d + 0.2], { m: 'wall', c: wood, cap: tone(wood, 0.25), s: 'deck' });
  const n = round((w + 0.2) / 0.3),
    p = (w + 0.2) / n;
  for (let i = 0; i < n; i++) {
    const a = -(w + 0.2) / 2 + i * p;
    cloth(out, [[a, y - 0.02, d / 2 + 0.115], [a + p, y - 0.02, d / 2 + 0.115], [a + p, y - 0.24, d / 2 + 0.13], [a, y - 0.24, d / 2 + 0.13]], cols[i % 2], { amp: 0.03, n: [1, 2], ph: i * 0.6 }); // prettier-ignore
  }
  holdOn(out, -w / 2, w / 2, y, d / 2 + 0.12);
};
/** steps of buckets under a roof one can stand on */
export function flores(out) {
  const [w, h, d] = G.flores.size;
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) out.box([x, h / 2 - 0.03, z], [0.07, h - 0.06, 0.07], { m: 'wall', c: C.green2, s: 'wood', d: 1 }); // prettier-ignore
  roof(out, w, d, h, [HUE.cream, HUE.pink], C.green2);
  // the back wall and three steps
  beam(out, [-w / 2, 0.3, -d / 2 + 0.02], [w / 2, h - 0.1, -d / 2 + 0.06], tone(C.green2, -0.15));
  const K = [
    [0.12, 0.42, [[HUE.red, 'daisy'], ['#ffffff', 'big'], ['#ff9f3e', 'big'], [HUE.pink, 'daisy'], ['#ffd56b', 'big'], ['#c9a0f0', 'daisy']]],
    [0.5, 0.05, [['#ff9f3e', 'ball'], [HUE.pink, 'big'], ['#8f86e8', 'ball'], ['#ffffff', 'daisy'], [HUE.red, 'big'], ['#ffd56b', 'daisy']]],
    [0.88, -0.32, [['#ffb0c8', 'spike'], ['#ffffff', 'spike'], [HUE.red, 'spike'], ['#c9a0f0', 'spike'], ['#ffd56b', 'spike'], [HUE.pink, 'spike']]],
  ]; // prettier-ignore
  for (const [y, z, L] of K) {
    out.box([0, y / 2, z], [w - 0.16, y, 0.38], { m: 'wall', c: '#a8663e', cap: '#c98a4c', s: null });
    L.forEach(([c, k], i) => bunch(out, -w / 2 + 0.3 + i * 0.4, y, z, c, { kind: k, n: 13, h: 0.24, r: 0.125, up: k === 'spike' ? 0.32 : 0.22, k: { big: 0.85, ball: 0.85, spike: 0.8 }[k] || 1.15, pot: ['#5f86b8', '#8fb0c8', '#4a6f9f'][(i + round(y * 3)) % 3] })); // prettier-ignore
  }
  out.hardBox([0, 0.5, 0], [w - 0.1, 1.0, d - 0.1], { s: 'wood' });
  sign(out, 'flores', 0, h + 0.27, d / 2 - 0.05, 1.7, { board: C.green2, t: 0.04, edge: 0.04 });
  crate(out, -0.85, 0.15, 0.75, 0.45, 0.6, { y: h, c: '#b9703f' });
  // more of them on the ground, and a tall crate to step on
  bunch(out, -w / 2 - 0.42, 0, 0.2, '#ff9f3e', { kind: 'big', h: 0.34, r: 0.16, n: 14, k: 0.95 });
  bunch(out, -w / 2 - 0.35, 0, -0.25, '#ffffff', { kind: 'spike', h: 0.4, r: 0.15, n: 9, up: 0.4 });
  crate(out, w / 2 + 0.68, 0.2, 0.8, 0.75, 0.75, { c: '#c98a4c' });
}
/** wooden tops, as they are sold here on every market: turned from one piece, painted in rings, with their cord */
export const trompo = (out, x, y, z, r, cs, o = {}) => {
  const k = r;
  out.lathe([x, y, z], [[0.02 * k, 0, '#c9cfe0'], [0.05 * k, 0.28 * k, '#c9cfe0'], [0.2 * k, 0.32 * k, cs[0]], [0.72 * k, 0.95 * k, cs[0]], [0.72 * k, 0.95 * k, cs[1]], [0.96 * k, 1.28 * k, cs[1]], [0.96 * k, 1.28 * k, cs[2]], [1.0 * k, 1.5 * k, cs[2]], [0.84 * k, 1.78 * k, cs[0]], [0.3 * k, 1.95 * k, cs[1]], [0.26 * k, 2.2 * k, '#d9a05e'], [0, 2.24 * k, '#d9a05e']], { m: 'wall', c: cs[0], s: null, seg: o.seg || 9 }); // prettier-ignore
};
const PAINT = [[HUE.red, HUE.butter, '#2f8583'], ['#3f6fc0', HUE.cream, HUE.pink], [HUE.pink, HUE.butter, '#4a9a6a'], ['#4a9a6a', HUE.red, HUE.cream], [HUE.butter, '#3f6fc0', HUE.red]]; // prettier-ignore
export { PAINT };
export function juguetes(out) {
  const [w, h, d] = G.juguetes.size,
    c = '#c2446e';
  // a kiosk of wood: a counter in front, shelves behind
  out.box([0, 0.46, 0.28], [w, 0.92, 0.5], { m: 'wall', c, s: 'wood' });
  out.box([0, 0.94, 0.28], [w + 0.1, 0.05, 0.6], { m: 'wall', c: HUE.cream, s: 'wood', d: 1 });
  for (let i = 0; i < 5; i++) flat(out, disc(-0.92 + i * 0.46, 0.46, 0.15, 14), 0.532, i % 2 ? HUE.butter : '#8fe3cf'), flat(out, disc(-0.92 + i * 0.46, 0.46, 0.08, 10), 0.536, c); // prettier-ignore
  out.box([0, h / 2 - 0.05, -d / 2 + 0.03], [w - 0.03, h - 0.1, 0.06], { m: 'wall', c: tone(c, -0.1), s: 'wood' });
  for (const s of [-1, 1]) out.box([s * (w / 2 - 0.03), h / 2, -0.12], [0.06, h - 0.1, 0.8], { m: 'wall', c, s: 'wood' }); // prettier-ignore
  lit.flat(out, rect(-w / 2 + 0.06, 0.9, w / 2 - 0.06, h - 0.1), -d / 2 + 0.066, '#ffcf8a');
  for (const y of [1.28, 1.68]) out.box([0, y - 0.02, -d / 2 + 0.16], [w - 0.12, 0.035, 0.2], { m: 'glow', c: '#c97f4c', s: null }); // prettier-ignore
  for (let i = 0; i < 6; i++) topPic(out, -0.92 + i * 0.37, 1.28, -d / 2 + 0.2, 0.13, PAINT[i % 5][0], PAINT[i % 5][1]);
  // a small bus, a truck, balls in cups, a doll of cloth: what children here play with
  [HUE.red, '#3f6fc0', '#4a9a6a'].forEach((k, i) => {
    const x = -0.85 + i * 0.42;
    lit.box(out, [x, 1.74, -d / 2 + 0.17], [0.32, 0.15, 0.1], k);
    lit.flat(out, rect(x - 0.13, 1.81, x + 0.1, 1.87), -d / 2 + 0.223, '#d8f0ee');
    for (const q of [-0.09, 0.09]) lit.flat(out, disc(x + q, 1.73, 0.036, 9), -d / 2 + 0.225, HUE.navy);
  });
  for (let i = 0; i < 4; i++) {
    const x = 0.36 + i * 0.2;
    lit.flat(out, rect(x - 0.022, 1.68, x + 0.022, 1.8), -d / 2 + 0.2, '#d9a05e');
    lit.ball(out, x, 1.86, -d / 2 + 0.2, 0.062, PAINT[i][0]);
  }
  // rows of tops on the counter
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) if (!(j === 1 && i > 3)) trompo(out, -0.98 + i * 0.28 + j * 0.13, 0.985, 0.42 - j * 0.24, 0.075, PAINT[(i * 2 + j) % 5]); // prettier-ignore
  out.box([0.86, 0.975, 0.26], [0.5, 0.02, 0.46], W('#8fe3cf'));
  sign(out, 'trompos', -0.72, 0.62, 0.545, 0.72);
  roof(out, w, d, h, [HUE.cream, '#ff9f3e'], c);
  sign(out, 'juguetes', 0, h + 0.27, d / 2 - 0.05, 1.8, { board: c, t: 0.04, edge: 0.04 });
  // pinwheels
  for (const [x, a, k] of [
    [-1.05, 0.2, HUE.red],
    [1.08, -0.15, '#3f6fc0'],
  ]) {
    out.rod([x, 0.95, 0.5], [x + a * 0.3, 1.5, 0.52], 0.01, W('#d9a05e'));
    for (let i = 0; i < 4; i++) out.in(x + a * 0.3, 1.5, 0.535, 0, (o) => { const t = (i * PI) / 2 + 0.3; flat(o, [[0, 0], [cos(t) * 0.16, sin(t) * 0.16], [cos(t + 0.75) * 0.12, sin(t + 0.75) * 0.12]], 0, i % 2 ? HUE.butter : k, { two: 1 }); }); // prettier-ignore
  }
  pool(out, 0, 0.035, 0.9, 1.4, 0.6, { a: 0.2, c: '#ffd08a' });
}
/** the sweet potato cart: a steel drum with a wood fire in it on two wheels, a drawer of hot sweet potatoes, the whistle on its chimney */
export function camotes(out) {
  const S = '#8fa0b8',
    S2 = '#6f7f9f';
  // the drum lies along x
  const n = 14;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI],
      q = (x, t, r = 0.33) => [x, 0.82 + sin(t) * r, cos(t) * r];
    out.poly([q(-0.55, b), q(-0.55, a), q(0.55, a), q(0.55, b)], W(i % 7 === 2 ? tone(S, 0.35) : i > 7 ? S2 : S));
    for (const x of [-0.3, 0.3]) out.poly([q(x - 0.03, b, 0.337), q(x - 0.03, a, 0.337), q(x + 0.03, a, 0.337), q(x + 0.03, b, 0.337)], W(tone(S2, -0.2))); // prettier-ignore
  }
  out.in(0.55, 0.82, 0, PI / 2, (o) => {
    flat(o, disc(0, 0, 0.33, 16), 0, S);
    flat(o, disc(0, -0.05, 0.17, 12), 0.006, '#4a3a4f');
    lit.flat(o, disc(0, -0.07, 0.135, 10, 0.09), 0.01, '#ff8f3e');
    lit.flat(o, disc(0, -0.09, 0.07, 8, 0.05), 0.013, '#ffe08a');
  });
  out.in(-0.55, 0.82, 0, -PI / 2, (o) => flat(o, disc(0, 0, 0.33, 16), 0, S2));
  // the drawer, pulled out towards you: camotes and plantains, in the warm
  out.box([-0.08, 0.86, 0.44], [0.72, 0.1, 0.34], W(S2));
  for (let i = 0; i < 5; i++)
    out.in(-0.34 + i * 0.13, 0.94, 0.44, 0.15 * ((i % 3) - 1), (o) => {
      const c = ['#c2566a', '#d9723f', '#b34a5f'][i % 3];
      for (const [z, r] of [[-0.08, 0.036], [0, 0.056], [0.08, 0.044]]) o.ball([0, 0, z], r, W(c, { seg: 8, rings: 5 })); // prettier-ignore
    });
  // a tin of condensed milk, a stack of paper plates: on the board at the end
  out.box([0.0, 1.17, -0.02], [0.9, 0.03, 0.3], W('#b9703f'));
  out.lathe(
    [-0.28, 1.185, 0],
    [
      [0.05, 0],
      [0.05, 0.05, HUE.cream],
      [0.05, 0.1, '#3f6fc0'],
      [0, 0.1],
    ],
    W('#3f6fc0', { seg: 10 }),
  );
  out.lathe(
    [-0.1, 1.185, 0.02],
    [
      [0.07, 0],
      [0.1, 0.09],
      [0, 0.09],
    ],
    W(HUE.cream, { seg: 12 }),
  );
  // chimney with the whistle: a thin pipe beside it, a cord down
  out.lathe(
    [0.36, 1.1, -0.05],
    [
      [0.07, 0],
      [0.06, 0.75],
      [0.095, 0.76],
      [0.02, 0.88],
      [0, 0.88],
    ],
    W(S2, { seg: 10 }),
  );
  out.lathe([0.2, 1.1, -0.05], [[0.025, 0], [0.025, 0.42], [0.045, 0.43], [0.045, 0.6], [0, 0.62]], { m: 'metal', c: '#e2b04a', s: null, seg: 8 }); // prettier-ignore
  out.rod([0.2, 1.5, 0], [0.12, 1.12, 0.2], 0.008, { m: 'thin', c: HUE.red, s: null });
  // frame, wheels, handles
  for (const z of [-0.36, 0.36]) {
    out.rod([-1.0, 0.86, z * 0.8], [0.62, 0.5, z * 0.8], 0.022, W('#b5483f'));
    out.rod([-0.42, 0.55, z * 0.8], [-0.46, 0, z * 0.8], 0.02, W('#b5483f'));
    out.in(0.25, 0.3, z, z < 0 ? PI : 0, (o) => {
      for (let i = 0; i < 16; i++) { const [a, b] = [(i / 16) * 2 * PI, ((i + 1) / 16) * 2 * PI]; o.rod([cos(a) * 0.28, sin(a) * 0.28, 0], [cos(b) * 0.28, sin(b) * 0.28, 0], 0.022, W(HUE.navy, { seg: 5 })); if (i % 3 === 0) o.rod([0, 0, 0], [cos(a) * 0.28, sin(a) * 0.28, 0], 0.01, W('#b5483f', { seg: 4 })); } // prettier-ignore
      o.ball([0, 0, 0.02], 0.045, W(HUE.butter, { seg: 8, rings: 5 }));
    });
  }
  sign(out, 'camotes', -0.05, 0.62, 0.36, 0.86, { board: '#b5483f', t: 0.02, edge: 0.02 });
  out.hardBox([0, 0.59, 0], [1.1, 1.18, 0.66], { s: 'metal' });
  out.hardBox([-0.08, 0.46, 0.45], [0.72, 0.92, 0.34], { s: 'metal' });
  out.hard({ t: 'cyl', c: out.P(0.36, 1.5, -0.05), r: 0.09, h: 0.45 }, { s: 'metal' });
  steam(out, 0.36, 2.0, -0.05, 0.26, 1.7);
  steam(out, -0.1, 1.0, 0.44, 0.12, 0.6);
}
/** one of the small green and white buses. It waits at the end of the street, and with it you travel on */
export function bus(out) {
  const L = 6.4,
    D = 2.0,
    H = 2.55,
    c = '#4a9a6a',
    k = '#f3ead8',
    // the outline from the side: x along the bus, its nose at -x (left as you look at its doors)
    N = [[-L / 2, 0.42], [L / 2, 0.42], [L / 2, 2.3], [L / 2 - 0.18, H], [-L / 2 + 0.75, H], [-L / 2 + 0.32, 1.45], [-L / 2 + 0.02, 1.25]], // prettier-ignore
    z = D / 2;
  const side = (o, back) => {
    const M = back ? (p) => p.map(([x, y]) => [-x, y]).reverse() : (p) => p;
    o.poly(M(N).map(([x, y]) => [x, y, 0]), W(k)); // prettier-ignore
    flat(
      o,
      M([
        [-L / 2 + 0.005, 0.44],
        [L / 2 - 0.005, 0.44],
        [L / 2 - 0.005, 1.12],
        [-L / 2 + 0.01, 1.12],
      ]),
      0.008,
      c,
    );
    flat(
      o,
      M([
        [-L / 2 + 0.01, 1.12],
        [L / 2 - 0.005, 1.12],
        [L / 2 - 0.005, 1.2],
        [-L / 2 + 0.02, 1.2],
      ]),
      0.01,
      tone(c, -0.3),
    );
    // windows
    for (let i = 0; i < 4; i++) flat(o, M(rect(-0.6 + i * 0.92, 1.42, 0.2 + i * 0.92, 2.2)), 0.01, '#5a86a0'), flat(o, M([[-0.55 + i * 0.92, 1.72], [-0.1 + i * 0.92, 2.17], [-0.35 + i * 0.92, 2.17], [-0.55 + i * 0.92, 1.97]]), 0.014, '#b6dfe4'); // prettier-ignore
    flat(
      o,
      M([
        [-2.62, 1.42],
        [-1.95, 1.42],
        [-1.95, 2.2],
        [-2.3, 2.2],
      ]),
      0.01,
      '#5a86a0',
    );
    // wheels and their arches
    for (const x of [-2.1, 1.75]) {
      flat(o, M(arc(x, 0.42, 0.5, 0, PI, 12)), 0.012, '#3a3560');
      o.in(M([[x, 0]])[0][0], 0.38, 0.02, 0, (q) => {
        flat(q, disc(0, 0, 0.38, 18), 0, '#2f2b52');
        flat(q, disc(0, 0, 0.22, 14), 0.006, '#d5dbe8');
        flat(q, disc(0, 0, 0.09, 10), 0.01, c);
      });
    }
  };
  out.in(0, 0, z, 0, (o) => {
    side(o, 0);
    // the door, folded open: warm inside
    lit.flat(o, rect(-1.86, 0.45, -0.86, 2.25), 0.016, '#ffdf9f');
    lit.flat(o, rect(-1.86, 0.45, -0.86, 0.75), 0.023, '#b9785a');
    lit.flat(
      o,
      [
        [-1.6, 0.95],
        [-1.1, 0.95],
        [-1.1, 1.65],
        [-1.6, 1.65],
      ],
      0.03,
      HUE.red,
    );
    lit.flat(o, rect(-1.62, 0.85, -1.08, 1.05), 0.037, tone(HUE.red, -0.25));
    for (const x of [-1.88, -0.84]) beam(o, [x - 0.04, 0.45, 0], [x + 0.04, 2.28, 0.05], '#3a3560');
    o.box([-1.36, 0.3, 0.12], [1.0, 0.08, 0.3], W('#7f8fae'));
  });
  out.in(0, 0, -z, PI, (o) => side(o, 1));
  // round it: roof, nose, tail
  for (let i = 1; i < N.length; i++) {
    const [a, b] = [N[i], N[(i + 1) % N.length]],
      glassy = i === 4;
    out.poly([[a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]], W(glassy ? k : i === 1 || i === 6 ? c : tone(k, 0.1), glassy ? { s: 'metal' } : {})); // prettier-ignore
  }
  // the windscreen lies in the slope of its nose
  const w = (t, u) => [-L / 2 + 0.75 - 0.43 * t - 0.012, H - 1.1 * t, u];
  out.poly([w(0.12, z - 0.1), w(0.12, -z + 0.1), w(0.95, -z + 0.1), w(0.95, z - 0.1)], {
    m: 'mark',
    c: '#5a86a0',
    s: null,
  });
  out.in(-L / 2, 0, 0, -PI / 2, (o) => {
    for (const x of [-0.68, 0.68]) flat(o, disc(x, 0.92, 0.16, 14), 0.02, HUE.cream), flat(o, disc(x, 0.92, 0.11, 12), 0.026, '#fff6c8'); // prettier-ignore
    beam(o, [-0.95, 0.42, 0], [0.95, 0.6, 0.12], '#d5dbe8');
  });
  out.in(0, 0, z - 0.5, 0, (o) => {
    o.box([-0.2, H + 0.24, 0.2], [1.7, 0.4, 0.1], W(HUE.navy));
    sign(o, 'centro', -0.2, H + 0.25, 0.255, 1.55);
  });
  out.hardBox([0.375, H / 2, 0], [L - 0.75, H, D], { s: 'metal' });
  out.hardBox([-L / 2 + 0.385, 0.72, 0], [0.77, 1.44, D], { s: 'metal' });
  pool(out, -1.36, 0.035, z + 0.5, 0.8, 0.45, { a: 0.35, c: '#ffd890' });
}
/** the tables of the café, with what people left on them */
export function tables(out) {
  TABLES.forEach(([x, z], i) => {
    table(out, x, z, { r: 0.36, c: [HUE.cream, '#8fc7b8', HUE.cream, '#f3b0a0'][i], foot: C.iron });
    chair(out, x, z - 0.72, 0, { c: ['#b5504a', C.green2][i % 2] });
    chair(out, x, z + 0.72, PI, { c: ['#b5504a', C.green2][i % 2] });
    const y = 0.735;
    // coffee from the pot in a cup of clay, a concha on a plate
    for (const [a, b, c] of [[-0.13, -0.1, '#a8573c'], [0.12, 0.13, '#3f6fc0']]) out.lathe([x + a, y, z + b], [[0.03, 0], [0.045, 0.03], [0.042, 0.075, tone(c, 0.3)], [0.03, 0.07, '#5e2f3a'], [0, 0.068]], W(c, { seg: 10 })); // prettier-ignore
    out.lathe(
      [x + 0.14, y, z - 0.12],
      [
        [0.06, 0],
        [0.1, 0.014],
        [0, 0.014],
      ],
      W('#ffffff', { seg: 12 }),
    );
    out.ball(
      [x + 0.14, y + 0.03, z - 0.12],
      0.06,
      W(['#f58fae', '#fff1d6', '#8a4f3a', '#ffd56b'][i], { seg: 10, rings: 6 }),
    );
    if (i % 2) flower(out, x - 0.12, y + 0.05, z + 0.12, 0.16, HUE.pink, 'big', { lean: 0.1 }), out.lathe([x - 0.12, y, z + 0.12], [[0.03, 0], [0.035, 0.06], [0.015, 0.1], [0, 0.1]], W(HUE.butter, { seg: 8 })); // prettier-ignore
  });
  // two parasols where the awning does not reach
  parasol(out, TABLES[1][0] - 0.05, TABLES[1][1] + 1.2, { r: 1.15, h: 2.2, cols: [HUE.cream, '#e8705c'] });
  for (const [z, b] of [
    [-4.55, HUE.red],
    [4.62, HUE.pink],
  ]) {
    // prettier-ignore
    const y = pot(out, 10.12, z, { square: [0.9, 0.36], h: 0.45, c: C.green2 });
    for (let i = 0; i < 3; i++)
      bush(out, 9.82 + i * 0.3, y + 0.14, z, 0.22, { hard: 1, bloom: b, c: i % 2 ? C.leaf : C.leaf2 });
  }
}
/** what stands along the fronts */
export function pavement(out) {
  const [bx, , bz] = G.at('libros', -1.7, 0.85),
    a = (G.libros.rot * PI) / 180;
  // a cart of old books, two trays of them, backs up
  out.in(bx, 0, bz, a, (o) => {
    o.box([0, 0.62, 0], [1.7, 0.16, 0.62], { m: 'wall', c: '#b5504a', s: null });
    o.box([0, 0.72, 0], [1.6, 0.05, 0.54], W('#7a3a3f'));
    const r = dice(5);
    for (const z of [-0.14, 0.14]) for (let x = -0.76; x < 0.74; ) { const w = 0.035 + r() * 0.04, h = 0.17 + r() * 0.08; o.box([x + w / 2, 0.72 + h / 2, z], [w - 0.005, h, 0.2], W(r.of([HUE.red, '#2f8583', HUE.butter, '#4a5ab0', HUE.cream, HUE.pink, '#8a5a9a', '#e8905a']))); x += w; } // prettier-ignore
    for (const x of [-0.6, 0.6]) for (const z of [-0.33, 0.33]) o.in(x, 0.24, z, z < 0 ? PI : 0, (q) => (flat(q, disc(0, 0, 0.23, 16), 0, HUE.navy), flat(q, disc(0, 0, 0.17, 14), 0.004, '#c97f4c'), flat(q, disc(0, 0, 0.05, 8), 0.008, HUE.butter))); // prettier-ignore
    beam(o, [-0.7, 0.24, -0.25], [0.7, 0.56, 0.25], '#8a3f40');
    o.hardBox([0, 0.45, 0], [1.7, 0.9, 0.62], { s: 'wood' });
    sign(o, 'libros', 0, 0.42, 0.262, 0.85);
  });
  const stand = (id, r, o, f) => { const [x, , z] = G.at(id, r, o); f(x, z, (G[id].rot * PI) / 180); }; // prettier-ignore
  stand('libros', 3.2, 0.32, (x, z) =>
    bush(out, x, pot(out, x, z, { r: 0.24, h: 0.5, c: '#3f6fc0' }) + 0.3, z, 0.36, { c: C.leaf, tufts: 9, hard: 1 }),
  );
  // the café writes on a board what there is today
  stand('cafe', -2.15, 2.2, (x, z, y) => easel(out, x, z, y + 0.3, 0.62, 0.98, '#7a4336', (q, at) => sign(q, 'cafemenu', 0, 0.53, at(0.12), 0.54))); // prettier-ignore
  // notes on the walls: a contest of tops in the park, somebody teaches the guitar, a cat is looking for a home
  const wall = (id, r, f) => out.in(...G.at(id, r, 0.02), (G[id].rot * PI) / 180, f);
  wall('oeste', 1.93, (o) => sign(o, 'torneo', 0, 1.75, 0, 0.5));
  wall('ne', -1.0, (o) => (sign(o, 'gatito', -0.18, 1.7, 0, 0.3, { roll: 0.05 }), sign(o, 'guitarra', 0.2, 1.62, 0.002, 0.36, { roll: -0.04 }))); // prettier-ignore
  wall('nw', -0.4, (o) => sign(o, 'torneo', 0, 1.7, 0, 0.5, { roll: 0.02 }));
  stand('pan', -2.35, 0.36, (x, z) =>
    bush(out, x, pot(out, x, z, { r: 0.2, h: 0.4 }) + 0.2, z, 0.27, { bloom: HUE.pink, hard: 1 }),
  );
  stand('pelo', -0.6, 0.4, (x, z) => planter(out, x, z, 1.2, 'geranium'));
  stand('tortillas', 2.0, 0.35, (x, z) =>
    bush(out, x, pot(out, x, z, { r: 0.22, h: 0.42, c: '#3f6fc0' }) + 0.24, z, 0.28, { c: C.leaf2, hard: 1 }),
  );
  stand('azul', 0.25, 0.3, (x, z) => planter(out, x, z, 1.1, 'geranium'));
  stand('azul', -2.1, 0.3, (x, z) =>
    bush(out, x, pot(out, x, z, { r: 0.24, h: 0.45, c: '#3f6fc0' }) + 0.28, z, 0.32, {
      c: C.leaf,
      bloom: '#ffffff',
      hard: 1,
    }),
  );
  // three stools and crates of fruit before the juice
  for (const r of [-1.1, 1.1]) stand('jugos', r, 0.45, (x, z) => stool(out, x, z, r < 0 ? '#2f8583' : '#e8705c', 0.6));
  stand('jugos', 1.62, 0.55, (x, z, y) =>
    crate(out, x, z, 0.5, 0.34, 0.4, { yaw: y, fill: ['#ff9f2e', '#ffb04a'], r: 0.075 }),
  );
  bicycle(out, ...((p) => [p[0], p[2]])(G.at('azul', 1.15, 0.45)), { yaw: (G.azul.rot * PI) / 180, c: '#2f8583' });
  bicycle(out, 5.95, -15.9, { yaw: PI / 2, c: HUE.pink });
  // where the bus stops
  out.rod([3.15, 0, 18.1], [3.15, 2.3, 18.1], 0.03, { m: 'wall', c: C.iron, s: 'metal' });
  out.in(3.15, 0, 18.1, PI, (o) => sign(o, 'parada', 0, 2.15, 0.03, 0.46, { board: '#26548f', t: 0.02, edge: 0.01 }));
}
/** the hopscotch on the street, in chalk: here it is called avioncito, the little plane */
export function avioncito(out) {
  const N = [[0, 0], [0, 1], [0, 2], [-0.5, 3], [0.5, 3], [0, 4], [-0.5, 5], [0.5, 5]], // prettier-ignore
    k = 0.46,
    F = (pts, c) => floorOn(out, pts, c, 0.016);
  N.forEach(([x, y], i) => {
    const [a, b] = [x * k, -y * k],
      e = k / 2 - 0.02,
      c = ['#ffffff', '#ffd9e6', '#fff0b0', '#c8f0e6'][i % 4];
    for (const [u, v, w, h] of [[0, -e, e, 0.016], [0, e, e, 0.016], [-e, 0, 0.016, e], [e, 0, 0.016, e]]) F(rect(a + u - w, b + v - h, a + u + w, b + v + h), c); // prettier-ignore
    // its number, as strokes on a clock face of seven
    const S = { a: [0, -0.1, 1], b: [0.055, -0.05, 0], c: [0.055, 0.05, 0], d: [0, 0.1, 1], e: [-0.055, 0.05, 0], f: [-0.055, -0.05, 0], g: [0, 0, 1] }; // prettier-ignore
    for (const s of ['bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg'][i]) { const [u, v, f] = S[s]; F(rect(a + u - (f ? 0.06 : 0.012), b + v - (f ? 0.012 : 0.055), a + u + (f ? 0.06 : 0.012), b + v + (f ? 0.012 : 0.055)), c); } // prettier-ignore
  });
  const y = -6 * k + 0.05;
  for (let i = 0; i < 10; i++) { const [a, b] = [PI + (i / 10) * PI, PI + ((i + 1) / 10) * PI], r = 0.4; F([[cos(a) * r, y + sin(a) * r], [cos(b) * r, y + sin(b) * r], [cos(b) * (r - 0.03), y + sin(b) * (r - 0.03)], [cos(a) * (r - 0.03), y + sin(a) * (r - 0.03)]], '#ffffff'); } // prettier-ignore
}
/** the bar that keeps cars out of the small street. x to the right, its hinge at x = 0. Children go under it, or over it */
export function barrera(out) {
  const L = 2.15,
    y = 1.09;
  out.box([0, 0.58, 0], [0.16, 1.04, 0.16], { m: 'wall', c: '#f0b23e', cap: HUE.cream, s: 'metal' });
  out.box([0, 0.03, 0], [0.34, 0.06, 0.34], W(C.stone2));
  out.box([0.26, y, 0], [0.24, 0.24, 0.2], W(C.iron));
  const n = 7;
  for (let i = 0; i < n; i++) out.box([-((i + 0.5) * L) / n, y, 0], [L / n, 0.1, 0.07], W(i % 2 ? HUE.cream : HUE.red)); // prettier-ignore
  out.hardBox([-L / 2 + 0.1, y, 0], [L + 0.3, 0.12, 0.09], { s: 'metal' });
  // the fork it lies in
  out.box([-L + 0.06, 0.5, 0], [0.06, 1.0, 0.06], { m: 'wall', c: '#f0b23e', s: 'metal' });
  for (const s of [-1, 1]) out.box([-L + 0.06, 1.06, s * 0.055], [0.06, 0.16, 0.03], W('#f0b23e'));
  flat(out, disc(-L / 2, y, 0.15, 14), 0.045, HUE.cream);
  flat(out, disc(-L / 2, y, 0.125, 14), 0.049, HUE.red);
  flat(out, rect(-L / 2 - 0.08, y - 0.025, -L / 2 + 0.08, y + 0.025), 0.053, HUE.cream);
}
/** crates: steps to the roof of the toy stand and of the bus */
export function crates(out) {
  // crates beside the toy stand: the step to its roof
  crate(out, -3.92, 16.45, 1.2, 0.75, 1.25, { c: '#c98a4c' });
  // what came with the bus this morning, and what goes back with it: large crates at both its ends, like steps to its roof
  crate(out, -3.75, 19.45, 1.85, 1.15, 1.5, { c: '#c98a4c' });
  crate(out, -4.05, 19.55, 0.9, 0.34, 0.9, { y: 1.15, c: '#b9703f', fill: ['#ff9f2e', '#ffb04a'], r: 0.08 });
  crate(out, 4.17, 19.45, 1.05, 0.95, 1.4, { c: '#b9703f' });
}
