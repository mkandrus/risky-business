// What makes one go on into the corners: the shed's inside and back wall, the look-out on the ledge, the foot of the trail, the cove, the roof of
// the hut, the dunes, the car park, and the dark trees behind the road that hold the picture together when you look back from the water.
import { HUE, tone, dice, beam, flat, rect, disc, floorOn, lit, inside, shelf, goods, blob } from '../kit/draw.js';
import { bench, crate, pot, bicycle } from '../kit/things.js';
import { C } from './look.js';
import { TOP, LEDGE, WALL, G } from './plan.js';
import { sandAt } from './ground.js';
import { sign } from './signs.js';
import { lamp, float, SEAGLASS, POST2 } from './hut.js';
const { PI, sin, cos, sqrt, max } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, seg: 4, open: 1, ...o });
/** something round that is not a ball: wide r, high 2 h, its middle at y */
const egg = (out, x, y, z, w, h, c, o = {}) => {
  const n = o.rings || 5;
  out.lathe([x, y, z], Array.from({ length: n + 1 }, (_, i) => { const a = (i / n - 0.5) * PI; return [max(0, cos(a)) * w, sin(a) * h]; }), { m: 'wall', c, s: null, seg: 7, ...o }); // prettier-ignore
};
/** three stands of old trees between the road and the hills: the only big dark shapes behind the beach */
export function grove(out) {
  const r = dice(64);
  for (const [cx, w, h, n] of [[-17, 9, 15, 8], [17, 7, 12.5, 7], [45, 10, 15, 8], [-48, 9, 13, 6]]) // prettier-ignore
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1,
        x = cx + u * w + r.in(-0.6, 0.6),
        z = 40 + r.in(-1.2, 2.2),
        k = h * (1 - 0.5 * u * u) * r.in(0.82, 1.08),
        c = r.of(['#2f5c5a', '#28504f', '#3b6a58']),
        s = r.in(2.3, 3.4);
      if (i % 2) out.rod([x, TOP - 1, z - 0.5], [x + r.in(-0.4, 0.4), k * 0.7, z - 0.3], 0.2, W('#c9b0a0', { seg: 5, r2: 0.12 }));
      egg(out, x, k * 0.62, z, s, k * 0.3, c, { m: 'leaf' });
      egg(out, x + r.in(-0.9, 0.9), k * 0.85, z - 0.3, s * 0.7, k * 0.16, tone(c, 0.14), { m: 'leaf', rings: 4 });
      egg(out, x + r.in(-0.8, 0.8), k * 0.33, z - 0.2, s * 1.05, k * 0.14, tone(c, -0.14), { m: 'leaf', rings: 4 });
    }
}
/** the inside of the boat shed, in lamplight: where Ada keeps what everybody else would throw away. Front +z, the door from x0 to x1 */
export function workshop(out, x0, x1, h) {
  out.in(0, 0, -0.19, 0, (q) => {
    const d = 2.9,
      z = -d + 0.03;
    inside(q, x0, x1, h, d, '#d08a5c', { floor: '#9a6a5c' });
    for (let i = 1; i < 9; i++) flat(q, rect(x0 + (i * (x1 - x0)) / 9 - 0.012, 0, x0 + (i * (x1 - x0)) / 9 + 0.012, h), z, '#b06f4a', { m: 'glow' }); // prettier-ignore
    shelf(q, x0 + 0.06, x1 - 0.06, 1.98, z, 0.26), goods(q, x0 + 0.1, x1 - 0.1, 1.98, z + 0.12, 'bvvojsbv', { seed: 4 });
    shelf(q, x0 + 0.06, 0.35, 1.52, z, 0.26), goods(q, x0 + 0.1, 0.32, 1.52, z + 0.12, 'jvbojb', { seed: 9 });
    // tools, each on its own nail with its outline behind it
    for (const [x, l, c] of [[0.52, 0.42, HUE.butter], [0.7, 0.34, HUE.red], [0.88, 0.46, C.teal], [1.06, 0.3, HUE.butter], [1.22, 0.4, HUE.red]]) lit.box(q, [x, 1.36, z + 0.03], [0.045, l, 0.02], '#8a5544'), lit.box(q, [x, 1.36 + l * 0.72, z + 0.03], [0.1, 0.09, 0.03], c); // prettier-ignore
    // the bench along the back wall, tins of paint, a pot of glue, a model boat that is nearly done
    lit.box(q, [-0.3, 0.86, z + 0.32], [1.95, 0.07, 0.6], '#e9b98a'), lit.box(q, [-1.2, 0.43, z + 0.32], [0.1, 0.86, 0.5], '#a5684c'), lit.box(q, [0.6, 0.43, z + 0.32], [0.1, 0.86, 0.5], '#a5684c'); // prettier-ignore
    goods(q, -1.15, -0.2, 0.93, z + 0.35, 'jjvj', { seed: 21 });
    lit.flat(q, [[-0.02, 0.97], [0.44, 0.97], [0.54, 1.08], [-0.1, 1.08]], z + 0.5, HUE.red), lit.flat(q, [[0.2, 1.1], [0.42, 1.12], [0.2, 1.46]], z + 0.5, HUE.cream), lit.flat(q, [[0.17, 1.12], [0.17, 1.4], [0.02, 1.12]], z + 0.5, HUE.butter); // prettier-ignore
    // life jackets on the left wall, paddles on the right
    [HUE.red, HUE.butter, '#ff8a3c', HUE.red].forEach((c, i) => { const w = -0.55 - i * 0.5; q.in(x0 + 0.03, 1.42, w, PI / 2, (p) => (lit.flat(p, [[-0.17, 0.2], [-0.2, -0.28], [0.2, -0.28], [0.17, 0.2], [0.07, 0.22], [0, 0.02], [-0.07, 0.22]], 0.02, c), lit.flat(p, rect(-0.19, -0.12, 0.19, -0.05), 0.026, HUE.cream))); }); // prettier-ignore
    for (let i = 0; i < 3; i++) { const w = -0.7 - i * 0.55, c = [C.teal, HUE.cream, HUE.red][i]; lit.box(q, [x1 - 0.05, 1.0, w], [0.04, 1.5, 0.05], '#e9c08a'), lit.box(q, [x1 - 0.05, 0.42, w], [0.03, 0.5, 0.19], c); } // prettier-ignore
    // a canoe on two trestles, half painted, and the drips under it
    for (const w of [-0.55, -1.55]) for (const s of [-1, 1]) q.rod([0.62 + s * 0.3, 0, w], [0.62 + s * 0.1, 0.62, w], 0.03, W(POST2, { seg: 4 }));
    for (let i = 0; i < 8; i++) {
      const at = (k) => { const t = (k / 8) * 2 - 1; return [0.27 * sqrt(Math.max(0.02, 1 - t * t * 0.96)), 0.62 + 0.13 * t * t, -1.05 + t * 1.15]; }, [a, b] = [at(i), at(i + 1)], c = i < 3 ? HUE.butter : C.teal; // prettier-ignore
      for (const s of [-1, 1]) q.poly([[0.62, a[1] - 0.02, a[2]], [0.62 + s * a[0], a[1] + 0.3, a[2]], [0.62 + s * b[0], b[1] + 0.3, b[2]], [0.62, b[1] - 0.02, b[2]]], { m: 'glow', c: tone(c, s < 0 ? 0 : -0.16), s: null, two: 1, back: tone(c, -0.42) }); // prettier-ignore
    }
    for (const [x, w, a, c] of [[0.4, -0.5, 0.07, HUE.butter], [0.75, -0.8, 0.05, HUE.butter], [0.55, -1.3, 0.09, C.teal]]) floorOn(q, disc(x, w, a, 8), c, 0.012);
    lamp(q, -0.35, h, 1.96, -1.15, HUE.butter, 1.1);
  });
}
/** the back of the shed looks at the sea: rings, oars, pots for crabs, a net full of floats */
export function shedBack(out) {
  const [x, , z] = G.at('shed', 0, -G.shed.size[2] - 0.0);
  out.in(x, 0, z, PI, (q) => {
    const a = G.shed.size[0] / 2;
    for (let i = 1; i < 12; i++) flat(q, rect(-a + (i * 2 * a) / 12 - 0.014, 0, -a + (i * 2 * a) / 12 + 0.014, 2.85), 0.006, '#5fa6bc');
    for (const [u, v, r, c] of [[-1.35, 1.75, 0.34, HUE.red], [-0.55, 1.95, 0.28, '#ffc93f']])
      for (let i = 0; i < 12; i++) {
        const [s, t] = [(i / 12) * 2 * PI, ((i + 1) / 12) * 2 * PI], p = (k, e) => [u + cos(e) * k, v + sin(e) * k, 0.1 - 0.05 * (k !== r * 0.8)]; // prettier-ignore
        for (const [m, n] of [[r * 0.6, r * 0.8], [r * 0.8, r]]) q.poly([p(n, s), p(n, t), p(m, t), p(m, s)], W(i % 3 ? c : C.white));
      }
    // two oars crossed over a name nobody can read any more
    for (const s of [-1, 1]) q.rod([1.0 - s * 0.62, 0.95, 0.07], [1.0 + s * 0.5, 2.35, 0.07], 0.028, W('#e2b483', { seg: 5 })), q.box([1.0 + s * 0.58, 2.46, 0.07], [0.17, 0.42, 0.035], W(s > 0 ? HUE.red : C.teal, { roll: -s * 0.68 })); // prettier-ignore
    // pots for crabs, one on the other
    for (const [u, v, w] of [[-1.3, 0, 0.45], [-0.62, 0, 0.5], [-0.96, 0.4, 0.46]]) {
      q.span([u - 0.3, v, w - 0.22], [u + 0.3, v + 0.38, w + 0.22], { m: 'wall', c: '#7a5a5c', s: 'wood' });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) flat(q, rect(u - 0.27 + i * 0.14, v + 0.05 + j * 0.16, u - 0.16 + i * 0.14, v + 0.17 + j * 0.16), w + 0.225, (i + j) % 2 ? '#463a56' : '#574662'); // prettier-ignore
      beam(q, [u - 0.31, v + 0.35, w - 0.23], [u + 0.31, v + 0.4, w + 0.23], '#e2b483');
    }
    crate(q, 0.45, 0.45, 0.5, 0.42, 0.42, { c: '#c98a4c' });
    for (let i = 0; i < 3; i++) float(q, 0.33 + i * 0.13, 0.5 + (i % 2) * 0.06, 0.45, 0.1, SEAGLASS[i]);
    for (let i = 0; i < 4; i++) q.lathe([1.3, 0.03 + i * 0.055, 0.5], [[0.2, 0], [0.27, 0.028], [0.2, 0.055]], W(tone('#e9c98a', (i % 2) * -0.14), { seg: 12 })); // prettier-ignore
  });
}
/** up on the ledge: a bench somebody carried up, a telescope for everybody, stones laid one on the other */
export const SCOPE = [-15.75, LEDGE, -7.2];
export function lookout(out) {
  const y = LEDGE;
  out.in(0, y, 0, 0, (q) => bench(q, -17.7, -6.9, PI / 2 + 1.0, { c: '#d98a5a', c2: POST2 }));
  // the leg of the telescope: what turns on it is in life.js
  const [x, , z] = SCOPE;
  out.lathe([x, y, z], [[0.2, 0], [0.17, 0.05], [0.06, 0.1], [0.045, 1.05], [0.09, 1.1], [0, 1.12]], { m: 'wall', c: C.teal, s: 'post', seg: 10 });
  const r = dice(8);
  let h = y;
  for (const s of [0.3, 0.24, 0.19, 0.13, 0.08]) egg(out, -19.4 + r.in(-0.03, 0.03), h + s * 0.42, -7.2, s, s * 0.5, tone(C.rock2, r.in(-0.15, 0.2)), { rings: 4 }), (h += s * 0.82); // prettier-ignore
  blob(out, -19.35, -7.15, 0.5, 0.35, tone(C.rock3, -0.05), y + 0.024);
  // a rug, a flask, half a sandwich: whoever was here is coming back
  out.in(-18.3, y + 0.03, 1.4, 0.4, (q) => {
    for (let i = 0; i < 6; i++) floorOn(q, rect(-0.75 + i * 0.25, -0.55, -0.5 + i * 0.25, 0.55), i % 2 ? HUE.cream : HUE.red, 0.01);
    q.lathe([0.35, 0.01, -0.2], [[0.06, 0], [0.06, 0.26], [0.045, 0.28], [0.045, 0.36], [0, 0.36]], W(C.teal, { seg: 9 })), q.lathe([0.12, 0.01, -0.3], [[0.045, 0], [0.05, 0.07], [0, 0.06, '#8a5a3c']], W(HUE.butter, { seg: 9 })); // prettier-ignore
    q.box([-0.3, 0.16, 0.15], [0.46, 0.3, 0.3], W('#c98a4c')), beam(q, [-0.55, 0.29, -0.02], [-0.05, 0.34, 0.32], '#e2b483');
    q.prism([[-0.1, 0], [0.1, 0], [0.1, 0.09]], 0.3, 0.36, W('#f0c070'));
  });
}
/** at the foot of the trail: which way, whose boots, something to sit on */
export function trailhead(out) {
  out.in(-15.7, 0, 11.6, PI - 0.55, (q) => {
    q.rod([0, -0.3, 0], [0, 1.85, 0], 0.06, { ...W(POST2, { seg: 7 }), s: 'post' });
    q.prism([[-0.55, 1.42], [0.48, 1.42], [0.66, 1.59], [0.48, 1.76], [-0.55, 1.76]], 0.05, 0.1, W(C.teal));
    sign(q, 'up', -0.04, 1.59, 0.104, 1.0);
    q.box([0.02, 1.16, 0.075], [0.72, 0.24, 0.04], W('#fbeed6', { roll: 0.06 })), sign(q, 'mind', 0.02, 1.16, 0.1, 0.66, { roll: 0.06 });
  });
  out.in(-13.3, 0, 12.2, PI + 0.1, (q) => {
    bench(q, 0, 0, 0, { c: '#e0a06a', c2: POST2, w: 1.7 });
    // a rucksack, a stick, boots with the socks in them
    q.box([-0.5, 0.68, 0], [0.36, 0.48, 0.24], W(HUE.butter)), q.box([-0.5, 0.58, 0.15], [0.26, 0.24, 0.08], W('#e8a02a')), q.rod([-0.68, 0.98, 0], [-0.32, 0.98, 0], 0.075, W(C.teal, { seg: 7 })); // prettier-ignore
    q.rod([0.62, 0, 0.3], [0.8, 1.35, -0.1], 0.02, W('#a5684c', { seg: 5 }));
    for (const s of [0, 0.2]) q.box([0.2 + s, 0.07, 0.42], [0.11, 0.1, 0.28], W('#a0563c')), q.box([0.2 + s, 0.17, 0.33], [0.13, 0.18, 0.13], W('#b5684a')), q.box([0.2 + s, 0.28, 0.34], [0.09, 0.06, 0.1], W(HUE.cream)); // prettier-ignore
  });
}
/** five arms, a little raised in the middle */
const star = (out, x, y, z, r, c, a = 0) => {
  const p = (i, k, h) => [x + cos((i / 10) * 2 * PI + a) * k, y + h, z + sin((i / 10) * 2 * PI + a) * k];
  for (let i = 0; i < 10; i++) out.poly([p(i + 1, i % 2 ? r : r * 0.42, 0.006), p(i, i % 2 ? r * 0.42 : r, 0.006), [x, y + r * 0.3, z]], W(tone(c, i % 2 ? 0 : 0.14))); // prettier-ignore
};
/** an anemone: a ring of soft fingers */
const anemone = (out, x, y, z, r, c) => {
  out.lathe([x, y, z], [[r * 0.6, 0], [r * 0.7, r * 0.3], [0, r * 0.36, tone(c, -0.4)]], W(tone(c, -0.2), { seg: 8 }));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; out.rod([x + cos(a) * r * 0.5, y + r * 0.25, z + sin(a) * r * 0.5], [x + cos(a) * r * 1.15, y + r * (0.7 + 0.2 * (i % 2)), z + sin(a) * r * 1.15], r * 0.15, W(i % 2 ? c : tone(c, 0.3), { seg: 4 })); } // prettier-ignore
};
/** behind the arch: a boat that has been here longer than anybody can say, and everything that lives between two tides */
export function pools(out) {
  const Y = 0.44;
  for (const [x, z, r, c, a] of [[-17.9, -15.2, 0.17, '#ff8a4c', 0.3], [-19.7, -14.2, 0.13, HUE.pink, 1], [-17.7, -13.4, 0.12, '#c94f7a', 2], [-18.4, -16.1, 0.15, HUE.butter, 0.8], [-20.3, -15.6, 0.14, '#ff8a4c', 1.4]]) star(out, x, Y, z, r, c, a); // prettier-ignore
  for (const [x, z, r, c] of [[-19.95, -14.8, 0.13, '#7fcf9a'], [-19.75, -15.35, 0.1, '#f0608f'], [-17.55, -14.35, 0.09, '#7fcf9a'], [-20.35, -13.85, 0.09, '#f0608f'], [-17.05, -14.2, 0.08, '#b58ae0']]) anemone(out, x, Y, z, r, c); // prettier-ignore
  // mussels in crowds along the foot of the rock
  const r = dice(12);
  for (const [cx, cz, w, n] of [[-17.6, -13.25, 0.2, 9], [-17.6, -15.65, 0.16, 9], [-15.3, -9.4, 0.4, 10]])
    for (let i = 0; i < n; i++) { const x = cx + r.in(-w, w), z = cz + r.in(-w, w); egg(out, x, (cz < -9.5 ? Y : 0.05) + 0.02, z, r.in(0.04, 0.07), 0.03, r.of(['#4a4f86', '#5f6aa0', '#3f4478']), { seg: 6, rings: 3 }); } // prettier-ignore
  // the old boat on its side, planks gone, painted once in red and once in white
  out.in(-19.3, 0.04, -9.7, 1.25, (q) => {
    const N = 7, p = (i, s, u) => { const t = (i / N) * 2 - 1, w = 0.62 * (1 - 0.92 * Math.abs(t) ** 2.4); return [t * 1.7, 0.05 + u * 0.52 + 0.2 * t * t * u, s * w * (0.4 + 0.6 * u)]; }; // prettier-ignore
    q.in(0, 0, 0, 0, (b) => {
      const lean = ([x, y, z]) => [x, y * 0.92 - z * 0.34 + 0.18, z * 0.94 + y * 0.34];
      for (const s of [-1, 1]) for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) {
        if (s < 0 && j === 1 && (i === 2 || i === 3)) continue;
        b.poly([p(i, s, j / 3), p(i + 1, s, j / 3), p(i + 1, s, (j + 1) / 3 - 0.03), p(i, s, (j + 1) / 3 - 0.03)].map(lean), W([C.teal2, '#e8d9c0', '#c9583f'][j], { two: 1, back: '#8a5f52' })); // prettier-ignore
      } // prettier-ignore
      for (const i of [2, 5]) b.poly([p(i, -1, 0.8), p(i, 1, 0.8), p(i + 0.6, 1, 0.8), p(i + 0.6, -1, 0.8)].map(lean), W('#c98a5c', { two: 1 }));
      for (let i = 0; i < N; i++) b.rod(lean(p(i, 1, 1)), lean(p(i + 1, 1, 1)), 0.03, W('#e9c9a0', { seg: 4 })), b.rod(lean(p(i, -1, 1)), lean(p(i + 1, -1, 1)), 0.03, W('#e9c9a0', { seg: 4 })); // prettier-ignore
    });
    // it lies on its side: the sand inside, the low rim, the high rim
    q.hardBox([0, 0.1, 0.15], [2.4, 0.2, 0.9], { s: 'boat' }), q.hardBox([0, 0.25, 0.7], [2.4, 0.5, 0.16], { s: 'boat' }), q.hardBox([0, 0.46, -0.36], [2.4, 0.92, 0.16], { s: 'boat' });
    // sand and long grass inside
    floorOn(q, disc(0, 0.12, 0.75, 9, 0.3), C.sand3, 0.2);
  });
  // a bottle with a letter in it, green, lying where the last wave left it
  out.in(-16.9, sandAt(-16.9, -10.0) + 0.05, -10.0, 0.7, (q) => (q.rod([-0.12, 0, 0], [0.1, 0.02, 0], 0.052, W('#3f9a78', { seg: 8 })), q.rod([0.1, 0.02, 0], [0.22, 0.05, 0], 0.022, W('#3f9a78', { seg: 6 })), q.rod([0.22, 0.05, 0], [0.26, 0.06, 0], 0.02, W('#c98a5c', { seg: 6 })), q.rod([-0.08, 0.035, 0.03], [0.05, 0.045, 0.03], 0.03, W('#fff1d6', { seg: 6 })))); // prettier-ignore
}
/** the roof of the hut: Bea's place between two lunches */
export function roofTop(out) {
  out.in(...G.at('hut', 0, 0), PI, (q) => {
    const at = (z) => 2.72 + 0.42 * (1 - Math.abs(z + 1.45) / 1.85);
    q.in(-0.6, at(-0.95), -0.95, 0, (p) => {
      p.box([0, 0.03, 0], [1.5, 0.05, 0.62], W(HUE.butter)), p.box([-0.5, 0.09, 0], [0.4, 0.1, 0.44], W(HUE.pink));
      for (const u of [-0.15, 0.25, 0.6]) p.box([u, 0.058, 0], [0.1, 0.012, 0.62], W(C.white));
    });
    for (const [x, c, l] of [[0.6, HUE.red, '#5f9a4c'], [0.95, C.teal, '#7fb45a']]) { pot(q, x, -0.72, { r: 0.13, h: 0.22, c, y: at(-0.72) }); for (let i = 0; i < 3; i++) q.ball([x + (i - 1) * 0.08, at(-0.72) + 0.3 + (i % 2) * 0.07, -0.72], 0.1, { m: 'leaf', c: l, s: null, seg: 6, rings: 4 }); } // prettier-ignore
    q.lathe([0.28, at(-0.9), -0.9], [[0.04, 0], [0.045, 0.1], [0, 0.09, '#8a5a3c']], W(C.white, { seg: 9 }));
  });
}
/** in the dunes: a rope round nothing much, until you look twice */
export const NEST = [18.1, -5.6];
export function nest(out) {
  const [x, z] = NEST, y = (a, b) => sandAt(a, b), P = Array.from({ length: 6 }, (_, i) => [x + cos(i * 1.047) * 0.85, z + sin(i * 1.047) * 0.85]); // prettier-ignore
  P.forEach(([a, b], i) => {
    const [c, d] = P[(i + 1) % 6];
    out.rod([a, y(a, b) - 0.1, b], [a, y(a, b) + 0.42, b], 0.022, W('#e2b483', { seg: 5 }));
    out.rod([a, y(a, b) + 0.38, b], [c, y(c, d) + 0.38, d], 0.009, T(HUE.red));
  });
  const g = y(x, z);
  out.lathe([x, g, z], [[0.26, 0], [0.22, 0.07], [0.14, 0.06], [0, 0.03, tone(C.sand3, -0.1)]], W(C.sand3, { seg: 10 }));
  for (let i = 0; i < 3; i++) out.ball([x + cos(i * 2.1) * 0.06, g + 0.075, z + sin(i * 2.1) * 0.06], 0.042, W('#f3e3cf', { seg: 7, rings: 5 }));
  out.in(x - 1.0, y(x - 1.0, z + 0.55), z + 0.55, -PI / 2 + 0.35, (q) => (q.rod([0, -0.1, -0.03], [0, 0.95, -0.03], 0.03, W('#c98a5c', { seg: 5 })), sign(q, 'nest', 0, 0.82, 0.0, 0.62, { board: C.white, t: 0.03, edge: 0.03 }))); // prettier-ignore
}
/** along the wall of the car park: two bicycles, bins that somebody has painted, a tap for sandy feet */
export function lot(out) {
  out.in(0, TOP, 0, 0, (q) => {
    bicycle(q, 9.4, WALL + 0.62, { yaw: PI / 2, c: C.teal, lean: 0.12 }), bicycle(q, 16.9, WALL + 0.62, { yaw: PI / 2, c: HUE.red, lean: 0.12 });
    [[4.7, C.teal], [4.05, HUE.pink]].forEach(([x, c], i) => {
      q.lathe([x, 0, WALL + 0.68], [[0.25, 0], [0.27, 0.8], [0.3, 0.82], [0.3, 0.88], [0.24, 0.88], [0.22, 0.6], [0, 0.6, '#4a3f5c']], { m: 'wall', c, s: 'metal', seg: 12 }); // prettier-ignore
      for (let k = 0; k < 7; k++) { const a = PI / 2 - 1.2 + k * 0.4 + PI, p = (e, h) => [x + cos(e) * 0.272, h, WALL + 0.68 - sin(e) * 0.272]; q.poly([p(a + 0.12, 0.3 + (k % 2) * 0.16), p(a - 0.12, 0.3 + (k % 2) * 0.16), p(a, 0.52 + (k % 2) * 0.16)], { m: 'mark', c: i ? HUE.butter : C.white, s: null, two: 1 }); } // prettier-ignore
    });
  });
  // the tap stands below, by the ramp: a pipe, a wooden grid, a puddle, whose sandals are these?
  out.in(15.3, 0, 12.4, PI, (q) => {
    q.rod([0, 0, 0], [0, 2.1, 0], 0.05, { ...W(C.blue3, { seg: 8 }), s: 'post' }), q.rod([0, 2.08, 0], [0, 2.02, 0.34], 0.035, W(C.blue3, { seg: 7 })), q.lathe([0, 1.9, 0.36], [[0.12, 0], [0.1, 0.05], [0.03, 0.12], [0, 0.12]], W('#e9e2ea', { seg: 10 })); // prettier-ignore
    q.box([0.0, 1.15, 0.07], [0.16, 0.05, 0.05], W(HUE.red));
    for (let i = 0; i < 6; i++) q.box([-0.42 + i * 0.168, 0.03, 0.42], [0.13, 0.05, 0.8], W(i % 2 ? C.deck : C.deck3));
    floorOn(q, disc(0.25, 1.05, 0.5, 11, 0.24), '#b9d6e2', 0.012), floorOn(q, disc(0.15, 1.02, 0.22, 9, 0.09), '#eefafa', 0.016);
  });
}
