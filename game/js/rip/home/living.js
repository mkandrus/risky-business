// The living room: the bowl stands in its middle, so everything keeps 3.2 m away from there.
import { over, SPOTS } from './plan.js';
import { TURN, carved } from './shell.js';
import { season, B, Q, hard, WOOD, sofa, pew, table, roundTable, chest, glassCase, small, books, framed, wreath, garland, candle, potted, lantern, rug, spot, cushion, rbox, pic, tone, dice } from './kit.js'; // prettier-ignore
const { PI, atan2, sin, cos } = Math;
const GOLD = '#c99a4a',
  RED = '#c8402f',
  STONE = ['#8f9d8c', '#7f8f82', '#a3aa92', '#74867d', '#98a08a', '#86937f'];
/** a big dark screen on the wall. Nothing on it but the light of the windows */
function screen(o, { w = 2.1, h = 1.2 } = {}) {
  B(o, [-w / 2, -h / 2, 0.02], [w / 2, h / 2, 0.07], '#2b2f3d');
  const X = w / 2 - 0.025, Y = h / 2 - 0.025, z = 0.077; // prettier-ignore
  o.poly([[-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z]], { ...Q, m: 'thin', c: '#3a4152' }); // prettier-ignore
  o.poly([[-X * 0.1, -Y, z + 0.006], [X * 0.35, -Y, z + 0.006], [X * 0.95, Y, z + 0.006], [X * 0.5, Y, z + 0.006]], { ...Q, m: 'thin', c: '#465069' }); // prettier-ignore
  hard(o, [-w / 2, -h / 2, 0], [w / 2, h / 2, 0.07]);
}
/** red-brown wood, green stone, a real fire. The hearth is a hollow */
function fireplace(o) {
  const w = 2.02, d = 0.36, h = 1.36, ow = 0.98, oh = 0.72, c = '#9c5540', s = ow / 2 + 0.24, e = dice(6); // prettier-ignore
  for (const k of [-1, 1]) {
    const [a, b] = k > 0 ? [s, w / 2] : [-w / 2, -s];
    B(o, [a, 0, 0], [b, h - 0.2, d], c);
    B(o, [a - 0.02, 0, 0], [b + 0.02, 0.14, d + 0.02], tone(c, -0.12));
    B(o, [a + 0.06, 0.24, d], [b - 0.06, h - 0.42, d + 0.012], tone(c, 0.1), { skip: 'z' });
  }
  B(o, [-w / 2 - 0.02, h - 0.34, 0], [w / 2 + 0.02, h - 0.1, d + 0.03], tone(c, 0.04));
  B(o, [-w / 2 - 0.07, h - 0.1, 0], [w / 2 + 0.07, h - 0.05, d + 0.08], tone(c, -0.08));
  B(o, [-w / 2 - 0.12, h - 0.05, 0], [w / 2 + 0.12, h, d + 0.13], tone(c, 0.14));
  // tiles of stone round the hollow
  const z = d - 0.06,
    tile = (x0, y0, x1, y1) => B(o, [x0 + 0.004, y0 + 0.004, z - 0.012], [x1 - 0.004, y1 - 0.004, z], e.of(STONE), { skip: 'z' }); // prettier-ignore
  B(o, [-s, oh, 0], [s, h - 0.34, z - 0.008], '#5f6a63', { skip: 'y' });
  for (const k of [-1, 1]) {
    const [a, b] = k > 0 ? [ow / 2, s] : [-s, -ow / 2];
    B(o, [a, 0, 0], [b, oh, z - 0.008], '#5f6a63', { skip: k > 0 ? 'x' : 'X' });
    for (let i = 0; i < 3; i++) tile(a, (oh * i) / 3, b, (oh * (i + 1)) / 3);
  }
  const n = 6,
    top = h - 0.34;
  for (let i = 0; i < n; i++) tile(-s + (s * 2 * i) / n, oh, -s + (s * 2 * (i + 1)) / n, oh + (top - oh) * 0.62);
  for (let i = 0; i < 14; i++) tile(-s + (s * 2 * i) / 14, oh + (top - oh) * 0.62, -s + (s * 2 * (i + 1)) / 14, top);
  // the hollow
  const W = ow / 2, dark = '#4a3436', in3 = (q, c) => o.poly(q, { ...Q, m: 'thin', c }); // prettier-ignore
  in3([[-W, 0.05, 0.03], [W, 0.05, 0.03], [W, oh, 0.03], [-W, oh, 0.03]], '#6b3f36'); // prettier-ignore
  in3([[-W, 0.05, z], [-W, 0.05, 0.03], [-W, oh, 0.03], [-W, oh, z]], dark); // prettier-ignore
  in3([[W, 0.05, 0.03], [W, 0.05, z], [W, oh, z], [W, oh, 0.03]], dark); // prettier-ignore
  in3([[-W, oh, 0.03], [W, oh, 0.03], [W, oh, z], [-W, oh, z]], '#35282e'); // prettier-ignore
  B(o, [-W, 0, 0.03], [W, 0.05, z], '#5c4540');
  for (let i = 0; i < 4; i++)
    B(o, [-W, oh - 0.045 - i * 0.032, z - 0.03], [W, oh - 0.028 - i * 0.032, z - 0.012], '#38323c');
  if (!season.summer) burn(o, d);
  B(o, [-w / 2 + 0.05, 0, d], [w / 2 - 0.05, 0.02, d + 0.1], tone(c, -0.1));
  hard(o, [-w / 2, 0, 0], [w / 2, h, d + 0.05]);
}
/** logs, flames, and their light on the stone before them */
function burn(o, d) {
  for (const [x, y, zz, a] of [[-0.14, 0.09, 0.18, 0.12], [0.16, 0.09, 0.16, -0.1], [0.02, 0.15, 0.15, 0.25]]) o.in(x, y, zz, 0, (q) => q.rod([-0.22, -a * 0.12, 0], [0.22, a * 0.12, 0], 0.042, { ...Q, c: '#7a4a36', seg: 8 })); // prettier-ignore
  for (let i = 0; i < 9; i++) (o.flames ||= []).push([...o.P(-0.3 + i * 0.075, 0.1 + (i % 3) * 0.03, 0.15 + (i % 2) * 0.05), i % 2 ? 0.2 : i % 4 ? 0.28 : 0.34]); // prettier-ignore
  o.poly([[-0.62, 0.021, d + 0.12], [-0.75, 0.021, d + 0.75], [0.75, 0.021, d + 0.75], [0.62, 0.021, d + 0.12]], { m: 'beam', s: null, c: '#7a3f20' }); // prettier-ignore
}
function mantel(o) {
  framed(o, 'nest', 0, 0.5, 0.92, 0.62, { c: '#5d6472', mat: 0.04, part: [0, 0.24, 1, 0.8] });
  const z = 0.24;
  garland(o, [[-1.06, 0.02, z], [-0.4, 0.02, z + 0.08], [0.4, 0.02, z + 0.08], [1.06, 0.02, z]], { lie: 1, seed: 5 }); // prettier-ignore
  garland(o, [[1.02, 0.02, z + 0.12], [1.14, -0.28, z + 0.12]], { seed: 8, lights: 0 }); // prettier-ignore
  garland(o, [[-1.02, 0.02, z + 0.12], [-1.14, -0.28, z + 0.12]], { seed: 9, lights: 0 }); // prettier-ignore
  candle(o, -0.86, 0, z, { stick: 0.3, h: 0.13, wood: '#a2513c' });
  candle(o, -0.64, 0, z, { stick: 0.14, h: 0.12, wood: '#5d8a76' });
  candle(o, 0.66, 0, z, { stick: 0.2, h: 0.12, wood: '#5d8a76' });
  candle(o, 0.84, 0, z, { stick: 0.38, h: 0.11, wood: '#a2513c' });
  lantern(o, 1.03, 0, z - 0.08, { k: 1.1 });
  small(o, -0.44, 0, z + 0.03, 'top', dice(3), 1.3);
  small(o, 0.46, 0, z + 0.03, 'top', dice(5), 1.1);
}
/** nine black frames on a rail, a wreath and a red candle at each end */
function gallery(o) {
  const names = ['cat', 'top1', 'peaks', 'boat', 'house', 'gull', 'top3', 'crab', 'moon'],
    black = WOOD.black,
    x0 = -1.12,
    x1 = 1.12;
  o.rod([x0, 2.52, 0.06], [x1, 2.52, 0.06], 0.013, { ...Q, c: black, seg: 6 });
  for (const x of [x0, 0, x1]) {
    o.rod([x, 2.52, 0], [x, 2.52, 0.06], 0.012, { ...Q, c: black, seg: 6 });
    o.ball([x, 2.52, 0.065], 0.026, { ...Q, c: black, seg: 8, rings: 5 });
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.52;
    for (const s of [-0.1, 0.1]) o.rod([x + s, 0.88, 0.012], [x + s, 2.52, 0.03], 0.005, { ...Q, c: black, seg: 4 });
    for (let j = 0; j < 3; j++) {
      const wide = j === 1 && i === 1;
      framed(o, names[j * 3 + i], x, 2.18 - j * 0.5, wide ? 0.44 : 0.38, 0.45, { c: black, t: 0.05, mat: 0.035, z: 0.02, inner: j % 2 ? '#fffaf0' : '#e2bd77' }); // prettier-ignore
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 0.99;
    o.rod([x, 1.78, 0.04], [x, 2.52, 0.06], 0.004, { ...Q, c: black, seg: 4 });
    o.drum([x, 1.68, 0.06], 0.034, 0.1, { ...Q, c: RED, seg: 12 });
    wreath(o, x, 1.5, 0.02, 0.15, { bow: '#f3ead6', seed: 4 + s });
  }
}
/** a basket with rolls of cloth in it */
function basket(o, { r = 0.27, h = 0.24 } = {}) {
  const c = '#cf9a52';
  o.lathe([0, 0, 0], [[0, 0.01], [r * 0.72, 0.01], [r * 0.9, h * 0.5], [r, h], [r * 0.93, h], [r * 0.82, h * 0.55], [0, h * 0.5]], { m: 'soft', s: null, c, seg: 20 }); // prettier-ignore
  for (const [k, y] of [[0.86, 0.33], [0.94, 0.62], [1.0, 0.95]]) o.lathe([0, 0, 0], [[r * k, h * y - 0.022], [r * k + 0.012, h * y], [r * k, h * y + 0.022]], { m: 'soft', s: null, c: tone(c, 0.12), seg: 20 }); // prettier-ignore
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI, b = ((i + 1) / 8) * PI; // prettier-ignore
    o.rod([cos(a) * r, h + sin(a) * 0.3, 0], [cos(b) * r, h + sin(b) * 0.3, 0], 0.016, { m: 'soft', s: null, c: tone(c, -0.06), seg: 6 }); // prettier-ignore
  }
  ['#5f8a90', '#e2b45c', '#3f5f78', '#c9604c', '#9ab8a0', '#7a6a96'].forEach((k, i) => {
    const a = i * 1.05;
    o.rod([cos(a) * 0.08, 0.1, sin(a) * 0.08], [cos(a) * 0.17, h + 0.13 + (i % 3) * 0.03, sin(a) * 0.17], 0.04, { m: 'soft', s: null, c: k, seg: 10, cap: tone(k, 0.25) }); // prettier-ignore
  });
  o.hard({ t: 'cyl', c: o.P(0, h / 2, 0), r, h: h / 2 }, o.o({ s: 'soft' }));
}
/** a round bed for a dog */
export function dogBed(o, { r = 0.42, c = '#8a93a8', pad = '#efe2c6' } = {}) {
  o.lathe([0, 0, 0], [[0, 0.07], [r * 0.66, 0.07], [r * 0.74, 0.15], [r * 0.88, 0.18], [r, 0.12], [r, 0.03], [r * 0.95, 0]].reverse(), { m: 'soft', s: null, c, seg: 26 }); // prettier-ignore
  o.lathe([0, 0, 0], [[0, 0.1], [r * 0.5, 0.095], [r * 0.7, 0.07]].reverse(), { m: 'soft', s: null, c: pad, seg: 22 }); // prettier-ignore
}
/** boards for the wall behind a window: a green garland along its upper edge */
const swag = (o, w) => garland(o, [[-w / 2 - 0.08, -0.12, 0.05], [-w / 2, 0.02, 0.06], [0, -0.07, 0.06], [w / 2, 0.02, 0.06], [w / 2 + 0.08, -0.12, 0.05]], { seed: 7, k: 0.85 }); // prettier-ignore
export function living(put, r) {
  const { z0, z1, x0, x1 } = TURN,
    [X0, X1] = r.x,
    [Z0, Z1] = r.z;
  // ---- the wall with the fire
  put(screen, [-1.05, 1.62, Z0], z0);
  put((o) => {
    chest(o, { w: 2.0, d: 0.44, h: 0.72, c: WOOD.black, rows: [[2, 4, 'door'], [1, 3]], knob: '#8f8b96' }); // prettier-ignore
    rbox(o, [0, 0.768, 0.24], [2.1, 0.022, 0.5], 0.008, { c: RED, s: null });
    for (const [x, k, s] of [[-0.8, 'top', 2], [-0.52, 'bowl', 7], [0.82, 'top', 9]]) small(o, x, 0.78, 0.25, k, dice(s), 1.25); // prettier-ignore
    garland(o, [[-0.35, 0.79, 0.3], [0.65, 0.79, 0.3]], { lie: 1, k: 0.7, seed: 6 }); // prettier-ignore
  }, [-1.05, 0, Z0], z0); // prettier-ignore
  put(fireplace, [1.42, 0, Z0], z0);
  put(mantel, [1.42, 1.36, Z0], z0);
  put((o) => glassCase(o, { w: 0.8, d: 0.4, h: 1.72 }), [-4.16, 0, Z0], z0);
  put((o) => {
    potted(o, -0.2, 0, 0.2, { r: 0.07, h: 0.1, c: '#f3ead6', l: 0.24, n: 14 });
    candle(o, 0.12, 0, 0.2, { h: 0.1 });
    framed(o, 'wood', 0, 0.5, 0.56, 0.5, { mat: 0.05, part: [0, 0.2, 1, 0.92] });
  }, [-4.16, 1.79, Z0], z0); // prettier-ignore
  // a black bench under the left window
  put((o) => {
    table(o, { w: 0.86, d: 0.42, h: 0.42, c: WOOD.black, leg: 0.06, shelf: 0.12 });
    books(o, -0.3, 0.05, 0.155, -0.1, 4, 0.2);
    cushion(o, -0.2, 0.42, -0.02, '#fff', { pic: 'check', k: 0.38 });
    cushion(o, 0.19, 0.42, 0.0, '#fff', { pic: 'tartan', k: 0.36, yaw: -0.15 });
  }, [-3.1, 0, Z0 + 0.28], z0); // prettier-ignore
  put((o) => swag(o, 0.95), [-3.1, 2.42, Z0], z0);
  put((o) => swag(o, 1.05), [3.55, 2.42, Z0], z0);
  put((o) => {
    roundTable(o, { r: 0.5, h: 0.72 });
    potted(o, 0.08, 0.72, -0.12, { r: 0.1, h: 0.14, c: RED, l: 0.2, n: 12, flower: '#d8433c' });
    small(o, -0.24, 0.72, 0.12, 'bowl', dice(2), 1.4);
  }, [3.72, 0, -3.45]); // prettier-ignore
  // ---- the long wall with the carved panel
  put((o) => pew(o, { w: 3.5 }), [X0, 0, -0.55], x0);
  put((o) => sofa(o, { w: 3.3, n: 3, pillows: [[-1.3, '#eec25a', 0.35], [-1.0, 'tartan', 0.1, 0.68], [1.02, '#3c3a45', -0.1], [1.28, 'tartan2', -0.4]] }), [X0 + 0.14, 0, -0.55], x0); // prettier-ignore
  put((o) => {
    carved(o, 2.2, 0.95, 0.03, '#a8653c', { cols: 4 });
    wreath(o, 0.1, 0.5, 0.03, 0.31, { bow: RED });
  }, [X0 + 0.03, 1.4, 0.55], x0); // prettier-ignore
  put((o) => {
    framed(o, 'top2', 0, 2.14, 0.46, 0.54, { c: GOLD, t: 0.05, mat: 0.07 });
    framed(o, 'frog', 0, 1.5, 0.44, 0.5, { c: GOLD, t: 0.05, mat: 0.07 });
  }, [X0, 0, -1.05], x0); // prettier-ignore
  put((o) => framed(o, 'sea', 0, 1.8, 0.5, 0.62, { mat: 0.06 }), [X0, 0, -2.0], x0);
  put((o) => swag(o, 1.05), [X0, 2.42, 2.75], x0);
  // ---- the grey-green wall
  put(gallery, [-0.45, 0, Z1], z1);
  put((o) => sofa(o, { w: 2.6, n: 2, pillows: [[-0.98, 'tartan', 0.35], [-0.72, '#cfe0cf', 0.1, 0.72], [0.74, 'tartan2', -0.1], [1.0, '#eec25a', -0.4]] }), [-0.45, 0, Z1], z1); // prettier-ignore
  put((o) => {
    chest(o, { w: 0.86, d: 0.5, h: 1.8, c: WOOD.black, rows: [[1.2, 2, 'door'], [0.25, 1], [2, 2, 'door']], crown: 1, knob: '#9a96a2' }); // prettier-ignore
    lantern(o, -0.26, 1.94, 0.24, { k: 1.4 });
    small(o, 0.02, 1.94, 0.26, 'jar', dice(6), 1.8);
    small(o, 0.26, 1.94, 0.26, 'top', dice(8), 1.7);
    framed(o, 'bridge', 0.06, 2.52, 0.52, 0.6, { mat: 0.05 });
  }, [-4.14, 0, Z1], z1); // prettier-ignore
  // ---- the side to the garden
  put((o) => sofa(o, { w: 2.9, n: 3, chaise: 1, c: '#a2978f', blanket: [-0.35, '#5f8a9c'], pillows: [[-1.12, '#eec25a', 0.35], [0.45, 'tartan2', 0.05], [1.12, '#eec25a', -0.3]] }), [X1, 0, 0.35], x1); // prettier-ignore
  put((o) => {
    for (const [i, k] of ['peaks', 'hills', 'boat'].entries()) framed(o, k, (i - 1) * 0.78, 1.72, 0.62, 0.78, { c: WOOD.honey, t: 0.045, mat: 0.07 }); // prettier-ignore
  }, [X1, 0, 0.75], x1); // prettier-ignore
  put(basket, [4.15, 0, 2.55]);
  // ---- on the floor
  put((o) => rug(o, 'rings', 5.2, 3.3, { y: 0.006 }), [0, 0, -1.35]);
  put((o) => rug(o, 'town', 4.7, 4.0, { y: 0.014 }), [0, 0, 0.35]);
  put((o) => {
    table(o, { w: 0.78, d: 0.78, h: 0.42, c: WOOD.brown, leg: 0.09 });
    small(o, -0.16, 0.42, 0.12, 'bowl', dice(7), 1.6);
    B(o, [0.02, 0.42, -0.24], [0.28, 0.54, -0.06], WOOD.honey);
    B(o, [0.0, 0.54, -0.26], [0.3, 0.56, -0.04], tone(WOOD.honey, 0.12));
    o.in(0.08, 0.425, 0.18, 0.3, (q) => {
      // one book, open
      for (const s of [-1, 1]) q.poly([[0, 0.006, 0.09], [s * 0.13, 0.016, 0.09], [s * 0.13, 0.016, -0.09], [0, 0.006, -0.09]], { ...Q, m: 'thin', c: s > 0 ? '#fff6e2' : '#f6e8cc', two: 1 }); // prettier-ignore
    });
  }, [-2.95, 0, -2.92], 8); // prettier-ignore
  put(dogBed, [SPOTS.dog[0], 0, SPOTS.dog[1]]);
  // while there is a battle: a plain pale round cloth over the little town. The bowl and the rippers are the clearest thing in the room
  put((o) => {
    const ring = (a, b, c, y) => {
      for (let i = 0; i < 48; i++) {
        const [u, v] = [(i / 48) * PI * 2, ((i + 1) / 48) * PI * 2];
        o.poly([[cos(u) * a, y, sin(u) * a], [cos(v) * a, y, sin(v) * a], [cos(v) * b, y, sin(v) * b], [cos(u) * b, y, sin(u) * b]], { m: 'veil', s: null, c }); // prettier-ignore
      }
    };
    ring(0.2, 2.62, '#d9d3c4', 0);
    ring(2.62, 2.72, '#a9b3a4', 0);
  }, [0, 0.02, 0], 0, { live: 'calm' }); // prettier-ignore
  // ---- round lamps in the wooden ceiling
  const a = atan2(3.2, 4.6);
  put((o) => {
    for (const s of [-1, 1]) for (const z of [-2.7, 0.1, 2.9]) spot(o, s * 2.75, over(r, s * 2.75, 0) - 0.004, z, [-s * sin(a), -cos(a), 0]); // prettier-ignore
  }, [0, 0, 0]); // prettier-ignore
}
