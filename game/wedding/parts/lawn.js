// The upper lawn: eating, sitting and lying about. Five big tables with every chair another, small mosaic tables with pictures on top, five islands of
// kantha quilts and cushions, the low table with the checked cloth, two benches under the banner, the fire corner's dressing (the sofas themselves are
// from tools/wedding/build.mjs), the drinks table at the fence and the photo line. FREE.lawn stays empty, and so does the way in at z 10.8.
import { bouquet, clothTable, cushion, flower, hang, patch, piece, signs as painter, sin, cos } from '../kit/index.js';
import { chair, string } from '../kit/index.js';
import { PRINTS_DRAWN } from './lawn-prints.js';
const { PI } = Math; // tables, chairs and what is on them are as large as the house
const name = (label, mat, risk) => ({ label, mat, call: true, risk });
export const surf = {
  lawnred: name('the red gingham table', 'wood', 1),
  lawnteal: name('the table with the pink runner', 'wood', 1),
  lawnsari: name('the patchwork table', 'wood', 2),
  lawnstripe: name('the sari stripe table', 'wood', 2),
  lawnplaid: name('the far gingham table', 'wood', 2),
  lawnwicker: name('a wicker chair', 'wood', 2),
  lawnfold: name('a folding chair', 'wood', 2),
  lawnredchair: name('a red chair', 'wood', 3),
  lawnbluechair: name('the blue chair', 'wood', 4),
  lawnstool: name('the yellow stool', 'metal', 4),
  lawnstar: name('the star table', 'marble', 3),
  lawnrings: name('the ring table', 'marble', 3),
  lawnlizard: name('the lizard table', 'marble', 4),
  lawnfish: name('the fish table', 'marble', 4),
  lawnsun: name('the sun table', 'marble', 3),
  qcrimson: name('the crimson quilt', 'cloth', 0),
  qcoral: name('the coral quilt', 'cloth', 0),
  qpaisley: name('the paisley quilt', 'cloth', 0),
  qgreen: name('the green quilt', 'cloth', 0),
  qberry: name('the strawberry quilt', 'cloth', 1),
  qpatch: name('the patchwork quilt', 'cloth', 0),
  qpink: name('the pink block print quilt', 'cloth', 1),
  qstripe: name('the striped sari quilt', 'cloth', 0),
  lawntray: name('a tray of bottles', 'wood', 4),
  lawnlow: name('the blue checked table', 'wood', 3),
  lawnbench: name('a slatted bench', 'wood', 2),
  lawncube: name('the wicker cube', 'wood', 3),
  lawnplate: name('a paper plate', 'cloth', 3),
  lawncup: name('a paper cup', 'plastic', 4),
  lawngoblet: name('a goblet', 'plastic', 5),
  lawnnapkin: name('a napkin', 'cloth', 2),
  lawncardigan: name('a cardigan', 'cloth', 2),
  lawnhat: name('the straw hat', 'wood', 4),
  lawnbag: name('the handbag', 'cloth', 4),
  lawnbasket: name('the basket', 'wood', 4),
  lawnsandal: name('a sandal', 'plastic', 4),
  lawndrinks: name('the drinks table', 'marble', 2),
  lawnjarm: name('the McKane Juice jar', 'glass', 5),
  lawnjarj: name('the Joice Juice jar', 'glass', 5),
  lawnjuice: name('the juice', 'powder', 5),
  lawncards: name('the juice cards', 'wood', 5),
  lawnphotos: name('the photo line', 'cloth', 4),
  lawnflame: name('the little fire', 'glass', 5),
  lawnwhitepot: name('the white flower pot', 'glass', 3),
};
// ---------- pictures
const oval = (x, c, a, b, r, q = r, t = 0) => ((x.fillStyle = c), x.beginPath(), x.ellipse(a, b, r, q, t, 0, 7), x.fill()); // prettier-ignore
/** a round mosaic of rings of little stones, or a square one with an animal in it */
function mosaic(kind) {
  return (x, W) => {
    x.save();
    x.scale(W / 100, W / 100);
    const stones = (r, n, c, size) => { for (let i = 0; i < n; i++) oval(x, c, 50 + cos((i / n) * 2 * PI) * r, 50 + sin((i / n) * 2 * PI) * r, size, size * 0.8, (i / n) * 2 * PI); }; // prettier-ignore
    const star = (n, a, b, c) => {
      x.fillStyle = c;
      x.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const r = i % 2 ? b : a;
        x.lineTo(50 + sin((i / n) * PI) * r, 50 - cos((i / n) * PI) * r);
      }
      x.fill();
    };
    if (kind === 'star' || kind === 'rings' || kind === 'sun') {
      const [back, a, b] = { star: ['#f3ead6', '#2a5aa8', '#c8372f'], rings: ['#2a5aa8', '#e6a92c', '#f7f1e2'], sun: ['#2f8f96', '#f0b02a', '#c8372f'] }[kind]; // prettier-ignore
      oval(x, '#4a4650', 50, 50, 50);
      oval(x, back, 50, 50, 47);
      stones(42, 30, a, 4);
      stones(34, 24, b, 3.6);
      if (kind === 'rings')
        for (const [r, c] of [[27, '#c8372f'], [18, '#f7f1e2'], [9, '#e6a92c']]) oval(x, c, 50, 50, r); // prettier-ignore
      else {
        star(kind === 'sun' ? 12 : 8, 30, 13, a);
        star(kind === 'sun' ? 12 : 8, 20, 9, b);
        oval(x, '#f7f1e2', 50, 50, 6);
      }
    } else {
      x.fillStyle = '#2a4a8a';
      x.fillRect(0, 0, 100, 100);
      x.fillStyle = '#efe6d0';
      x.fillRect(8, 8, 84, 84);
      for (let i = 0; i < 12; i++) for (const [a, b] of [[i, 0], [i, 11], [0, i], [11, i]]) oval(x, (a + b) % 2 ? '#c8372f' : '#e6a92c', 4 + a * 8.4, 4 + b * 8.4, 3); // prettier-ignore
      x.strokeStyle = '#fff6';
      x.lineWidth = 0.7;
      for (let i = 1; i < 12; i++) (x.beginPath(), x.moveTo(8 + i * 7, 8), x.lineTo(8 + i * 7, 92), x.moveTo(8, 8 + i * 7), x.lineTo(92, 8 + i * 7), x.stroke()); // prettier-ignore
      if (kind === 'lizard') {
        x.strokeStyle = '#2f8a4a';
        x.lineCap = 'round';
        const line = (w, P) => { x.lineWidth = w; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }; // prettier-ignore
        line(13, [
          [46, 34],
          [52, 58],
        ]);
        line(7, [
          [52, 58],
          [56, 70],
          [66, 76],
          [74, 70],
          [72, 62],
        ]);
        for (const P of [[[47, 40], [32, 36], [28, 26]], [[50, 39], [64, 34], [70, 24]], [[50, 55], [36, 60], [30, 72]], [[53, 55], [68, 54], [76, 46]]]) line(4.5, P); // prettier-ignore
        oval(x, '#2f8a4a', 43, 26, 9, 11, -0.4);
        oval(x, '#ffd23c', 38, 23, 2.6);
        oval(x, '#ffd23c', 47, 21, 2.6);
        for (let i = 0; i < 5; i++) oval(x, '#8fd05a', 46 + i * 1.7, 34 + i * 6, 2.6);
      } else {
        oval(x, '#e86a2a', 47, 50, 24, 15);
        x.fillStyle = '#c8372f';
        x.beginPath();
        x.moveTo(68, 50);
        x.lineTo(85, 33);
        x.lineTo(80, 50);
        x.lineTo(85, 67);
        x.fill();
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) oval(x, '#ffc04a', 42 + i * 9, 43 + j * 7, 3.4);
        oval(x, '#fff', 31, 46, 4.6);
        oval(x, '#222', 30, 46, 2.2);
        for (const [a, b, r] of [
          [20, 30, 3],
          [25, 21, 4],
          [70, 80, 3],
        ])
          oval(x, '#4aa0c8', a, b, r);
      }
    }
    x.restore();
  };
}
/** one Talavera tile */
function talavera(x, W) {
  x.save();
  x.scale(W / 100, W / 100);
  x.fillStyle = '#f2c32a';
  x.fillRect(0, 0, 100, 100);
  for (const [a, b] of [[0, 0], [100, 0], [0, 100], [100, 100]]) (oval(x, '#c8372f', a, b, 38), oval(x, '#2a4a9a', a, b, 17)); // prettier-ignore
  for (let i = 0; i < 8; i++) oval(x, i % 2 ? '#c8372f' : '#2a7a5a', 50 + cos((i * PI) / 4) * 23, 50 + sin((i * PI) / 4) * 23, 14, 7, (i * PI) / 4); // prettier-ignore
  oval(x, '#f8f1dc', 50, 50, 18);
  oval(x, '#2a4a9a', 50, 50, 11);
  oval(x, '#f2c32a', 50, 50, 4);
  x.strokeStyle = '#efe8d6';
  x.lineWidth = 3;
  x.strokeRect(0, 0, 100, 100);
  x.restore();
}
/** a hand-written card */
const juiceCard = (title, c, lines) => (x, W, H) => {
  x.fillStyle = '#fffdf6';
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const face = (s, b = '') => (x.font = `${b} ${s}px "Bradley Hand","Segoe Print","Comic Sans MS",cursive`);
  x.fillStyle = c;
  face(H * 0.25, 'bold');
  x.fillText(title, W / 2, H * 0.2, W * 0.92);
  x.fillStyle = '#3a3550';
  face(H * 0.14);
  lines.forEach((l, i) => x.fillText(l, W / 2, H * (0.44 + i * 0.165), W * 0.92));
};
const PW = 0.3,
  PH = 0.35;
export const signs = {
  ...Object.fromEntries(['star', 'rings', 'sun', 'lizard', 'fish'].map((k) => ['lawn:' + k, { w: 0.6, h: 0.6, k: 250, draw: mosaic(k) }])), // prettier-ignore
  'lawn:talavera': { w: 0.13, h: 0.13, k: 700, draw: talavera },
  'lawn:mckane': { w: 0.36, h: 0.23, k: 800, draw: juiceCard('McKane Juice', '#14908c', ['garden nasturtium syrup,', 'blood orange ginger beer,', 'limeade with pulp']) }, // prettier-ignore
  'lawn:joice': { w: 0.36, h: 0.23, k: 800, draw: juiceCard('Joice Juice', '#d92f7c', ['cranberry juice, grapefruit', 'sparkling soda, limeade', 'without pulp, mint']) }, // prettier-ignore
  ...Object.fromEntries(PRINTS_DRAWN.map((draw, i) => ['lawn:print' + i, { w: PW, h: PH, k: 280, draw }])),
};
const sign = painter(signs);
/** a picture lying flat, facing up, its top towards -z */
const lying = (out, id, x, y, z, w, d = w) => {
  const P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => out.P(x + a, y, z + b)); // prettier-ignore
  (out.soft ||= []).push({ P, sign: id, uv: [0, 1], amp: 0, ph: 0, n: [1, 1] });
};
// ---------- things on tables
const solidCyl = (out, x, y, z, r, h, s) => out.hard({ t: 'cyl', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s, d: 1 }); // prettier-ignore
function goblet(out, x, y, z, c = '#dceff2') {
  out.lathe([x, y, z], [[0, 0], [0.055, 0.004], [0.01, 0.016], [0.01, 0.1], [0.045, 0.13], [0.058, 0.22]], { m: 'pane', c, s: null, seg: 7 }); // prettier-ignore
  solidCyl(out, x, y, z, 0.055, 0.22, 'lawngoblet');
}
function paperCup(out, x, y, z, c = '#e8622f') {
  out.lathe([x, y, z], [[0, 0], [0.042, 0], [0.058, 0.14], [0.052, 0.14], [0, 0.11]], { m: 'wall', c, s: null, seg: 8 }); // prettier-ignore
  solidCyl(out, x, y, z, 0.055, 0.14, 'lawncup');
}
function plate(out, x, y, z, seed) {
  out.lathe([x, y, z], [[0, 0.004], [0.11, 0.004], [0.15, 0.022], [0, 0.012]], { m: 'wall', c: '#fbf8f0', s: null, seg: 10 }); // prettier-ignore
  const food = ['#c8372f', '#e6a92c', '#6f9a3a', '#e9d9a8', '#8a5236', '#e88a9a'];
  for (let i = 0; i < 3; i++) {
    const a = seed * 1.7 + i * 2.2;
    out.lathe([x + sin(a) * 0.055, y + 0.012, z + cos(a) * 0.055], [[0.035, 0], [0.026, 0.022], [0, 0.028]], { m: 'wall', c: food[(seed + i * 2) % 6], s: null, seg: 5 }); // prettier-ignore
  }
  out.hardBox([x, y + 0.02, z], [0.27, 0.04, 0.27], { s: 'lawnplate', d: 1 });
}
function napkin(out, x, y, z, turn, c) {
  out.box([x, y + 0.008, z], [0.15, 0.014, 0.15], { m: 'wall', c, s: 'lawnnapkin', yaw: turn, d: 1 });
}
/** a cloth thrown across a table, hanging down both long sides */
function thrown(out, at, wide, d, h, pattern, skew = 0.12, tint) {
  const y = h + 0.012,
    hem = h - 0.34,
    a = at - wide / 2,
    b = at + wide / 2,
    z = d / 2 + 0.05;
  const rows = [[[a - skew, hem, -z - 0.02], [b - skew, hem, -z - 0.02]], [[a - skew / 2, y, -z + 0.02], [b - skew / 2, y, -z + 0.02]], [[a + skew / 2, y, z - 0.02], [b + skew / 2, y, z - 0.02]], [[a + skew, hem + 0.05, z + 0.02], [b + skew, hem + 0.05, z + 0.02]]]; // prettier-ignore
  const uv = [0, 0.34, 0.34 + d, 0.68 + d].map((v) => [[0, v], [wide, v]]); // prettier-ignore
  patch(out, rows, uv, pattern, { s: null, tint });
}
/** the runner with the scalloped blue edge: pink, and little blue half rounds along both sides */
function scalloped(out, W, h, wide) {
  const y = h + 0.008,
    flat = (x0, x1, z0, z1, Y, c) => out.poly([[x0, Y, z1], [x1, Y, z1], [x1, Y, z0], [x0, Y, z0]], { m: 'mark', c, s: null }); // prettier-ignore
  flat(-W / 2, W / 2, -wide / 2, wide / 2, y, '#f6a9bd');
  for (const q of [-1, 1]) {
    for (let x = -W / 2 + 0.065; x < W / 2; x += 0.13) {
      const P = [0, 1, 2, 3, 4].map((i) => [x - q * cos((i / 4) * PI) * 0.065, y + 0.002, q * (wide / 2 + sin((i / 4) * PI) * 0.045)]); // prettier-ignore
      out.poly(P, { m: 'mark', c: '#3f7fc4', s: null });
    }
    // the end that hangs
    const x = q * (W / 2 + 0.05);
    out.poly([[x, y, q * (wide / 2)], [x, y, -q * (wide / 2)], [x + q * 0.035, h - 0.34, -q * (wide / 2)], [x + q * 0.035, h - 0.34, q * (wide / 2)]], { m: 'mark', c: '#f6a9bd', s: null }); // prettier-ignore
  }
}
// ---------- chairs
const CHAIR = {
  w: ['wicker', 'lawnwicker', { c: '#8a6a50', seat: '#a88a68' }],
  w2: ['wicker', 'lawnwicker', { c: '#66503f', seat: '#8a7058' }],
  f: ['folding', 'lawnfold', {}],
  r: ['wood', 'lawnredchair', { c: '#e2452f' }],
  b: ['wood', 'lawnbluechair', { c: '#2f62b8' }],
  y: ['stool', 'lawnstool', {}],
};
function sitter(out, k, x, z, turn, y = 0) {
  const [kind, s, o] = CHAIR[k];
  out.in(x, y, z, turn, (q) => {
    chair(q, kind, { ...o, s });
    if (kind !== 'wicker') return;
    // the weave: pale strands round the back
    for (const [h, rr] of [
      [0.7, 0.296],
      [0.82, 0.31],
    ])
      for (let i = 0; i < 5; i++) {
        const [a, b] = [i, i + 1].map((k) => -1.7 + (3.4 * k) / 5),
          at = (t) => [sin(t) * rr, h, -cos(t) * (rr + 0.012)];
        q.rod(at(a), at(b), 0.009, { m: 'thin', c: '#c2a682', s: null, seg: 3, open: 1 });
      }
  });
}
/** over the back of a chair that stands at x, z */
function cardigan(out, x, z, turn, c) {
  out.in(x, 0, z, turn, (q) => {
    const rows = [[0.8, -0.18, 0.2], [1.17, -0.27, 0.23], [1.18, -0.34, 0.23], [0.62, -0.39, 0.26]].map(([y, Z, w]) => [[-w, y, Z], [0, y + 0.012, Z], [w, y - 0.01, Z]]); // prettier-ignore
    patch(q, rows, rows.map((r, j) => r.map((p) => [p[0], j * 0.3])), 'plain', { tint: c, s: 'lawncardigan' }); // prettier-ignore
    for (const a of [-1, 1]) q.rod([a * 0.23, 1.14, -0.34], [a * 0.3, 0.66, -0.34], 0.035, { m: 'wall', c, s: 'lawncardigan', d: 1, seg: 5 }); // prettier-ignore
  });
}
function hat(out, x, y, z, s = 'lawnhat') {
  out.lathe([x, y, z], [[0.27, 0], [0.26, 0.018], [0.14, 0.02], [0.13, 0.12], [0.09, 0.15], [0, 0.155]], { m: 'wall', c: '#e3c67e', s, seg: 12 }); // prettier-ignore
  out.lathe(
    [x, y + 0.035, z],
    [
      [0.14, 0],
      [0.138, 0.035],
    ],
    { m: 'wall', c: '#a8323a', s: null, seg: 12 },
  );
}
function handbag(out, x, y, z, turn, c = '#9a4a2e') {
  out.in(x, y, z, turn, (q) => {
    q.box([0, 0.12, 0], [0.34, 0.24, 0.16], { m: 'wall', c, s: 'lawnbag', d: 1 });
    q.box([0, 0.2, 0.085], [0.34, 0.09, 0.02], { m: 'wall', c: '#7a3822', s: null });
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i, i + 1].map((k) => [-cos((k / 6) * PI) * 0.12, 0.24 + sin((k / 6) * PI) * 0.14, 0]);
      q.rod(a, b, 0.012, { m: 'wall', c: '#7a3822', s: 'lawnbag', d: 1, seg: 4 });
    }
  });
}
function sandals(out, x, z, turn, c) {
  out.in(x, 0, z, turn, (q) => {
    for (const a of [-1, 1]) {
      const yaw = a * 0.18;
      q.box([a * 0.09, 0.022, a * 0.05], [0.12, 0.04, 0.3], { m: 'wall', c: '#8a5a38', s: 'lawnsandal', yaw, d: 1 }); // prettier-ignore
      q.box([a * 0.09, 0.075, a * 0.05 + 0.04], [0.125, 0.018, 0.035], { m: 'wall', c, s: 'lawnsandal', yaw, d: 1 }); // prettier-ignore
    }
  });
}
// ---------- the big tables
/** chairs round a table: [kind, x, z, turn]. dress draws what else is on it */
const table = (id, at, rot, s, seed, spec, chairs, extra) =>
  piece('lawn ' + id, [at[0], 0, at[1]], rot, (out) => {
    const [w, d] = [2.6, 1.1],
      h = 0.99;
    clothTable(out, [w, d, h], spec.cloth, { drop: spec.drop || 0.46, runner: spec.runner, seed, s });
    for (const t of spec.thrown || []) thrown(out, t[0], t[1], d, h, t[2], t[3], t[4]);
    if (spec.scallop) scalloped(out, w, h, 0.4);
    const y = h + 0.016;
    for (const [x, z, k] of [[-0.75, 0.02, 0], [0.62, -0.05, 1], ...(seed % 2 ? [[0.05, 0.08, 2]] : [])]) bouquet(out, [x, y, z], { seed: seed * 7 + k, h: 0.3 + 0.03 * k }); // prettier-ignore
    [-0.85, 0, 0.85].forEach((x, i) =>
      [-1, 1].forEach((q) => {
        const n = seed * 3 + i * 2 + (q > 0 ? 1 : 0),
          px = x + 0.08 * sin(n * 2.1),
          pz = q * 0.34;
        if (n % 5 !== 4) plate(out, px, y, pz, n);
        if (n % 3 === 0) goblet(out, px + 0.24, y, q * 0.26);
        else paperCup(out, px + 0.23, y, q * 0.3, ['#e8622f', '#f2c32a', '#fbf8f0', '#3f8a5c'][n % 4]);
        if (n % 2) napkin(out, px - 0.24, y, q * 0.33, n * 0.7, ['#fbf8f0', '#f08fb0', '#f2c32a'][n % 3]);
      }),
    );
    for (const c of chairs) sitter(out, ...c);
    extra?.(out, y);
  });
const up = 0,
  dn = PI,
  lt = PI / 2,
  rt = -PI / 2;
const tables = [
  // red gingham, cobalt runner
  table('table red', [21.3, 16.9], 7, 'lawnred', 1, { cloth: 'gingham red', runner: ['plain', 0.4, '#2747a8'] },
    [['w', -0.85, -0.9, up + 0.1], ['f', 0.02, -0.88, up - 0.15], ['w', 0.9, -1.02, up + 0.4], ['f', -0.8, 0.9, dn], ['r', 0.15, 1.0, dn + 0.35], ['w', 0.95, 0.88, dn - 0.1], ['w2', -1.68, 0.05, lt - 0.1]],
    (out) => { cardigan(out, -0.8, 0.9, dn, '#3f8a5c'); handbag(out, 1.5, 0, 0.75, 0.5); }), // prettier-ignore
  // teal gingham, pink runner with a scalloped blue edge: wicker all round
  table('table teal', [31.9, 8.0], -9, 'lawnteal', 2, { cloth: 'gingham teal', scallop: 1 },
    [['w', -0.75, -0.92, up - 0.12], ['w', 0.6, -0.9, up + 0.2], ['w2', -0.9, 0.92, dn + 0.15], ['w', 0.2, 1.05, dn - 0.3], ['w', 1.68, -0.05, rt + 0.15], ['w', -1.7, 0.1, lt], ['b', 1.15, 1.0, dn + 0.7]],
    (out) => { hat(out, -1.02, 1.0, 0.1); sandals(out, 0.95, 1.5, 0.7, '#2f62b8'); }), // prettier-ignore
  // red gingham with old saris thrown over it
  table('table sari', [26.4, 17.6], -5, 'lawnsari', 3, { cloth: 'gingham red', runner: ['plain', 0.36, '#2747a8'], thrown: [[-0.6, 0.85, 'patchwork', 0.2], [0.75, 0.6, 'paisley', -0.14]] },
    [['f', -0.8, -0.9, up], ['f', 0.05, -0.9, up + 0.08], ['f', 0.85, -0.98, up - 0.25], ['w', -0.85, 0.92, dn - 0.2], ['f', 0.3, 0.9, dn + 0.1], ['r', 1.7, 0.1, rt - 0.3]],
    (out) => { cardigan(out, 0.05, -0.9, up + 0.08, '#c8372f'); handbag(out, 0.3, 0.62, 0.9, 0.2, '#2a4a7a'); }), // prettier-ignore
  // the red and cream sari, teal one across
  table('table stripe', [37.0, 9.2], 80, 'lawnstripe', 4, { cloth: 'sari stripe', runner: ['plain', 0.34, '#2747a8'], thrown: [[0.35, 0.7, 'green quilt', 0.16]] },
    [['r', -0.75, -0.9, up + 0.2], ['w', 0.25, -0.95, up - 0.1], ['f', 0.95, -0.9, up], ['w2', -0.55, 0.92, dn + 0.05], ['f', 0.65, 1.05, dn - 0.5], ['w', -1.7, -0.1, lt + 0.25], ['r', 1.68, 0.1, rt]],
    (out) => cardigan(out, -0.75, -0.9, up + 0.2, '#f2c32a')), // prettier-ignore
  table('table plaid', [33.2, 12.2], 3, 'lawnplaid', 5, { cloth: 'gingham teal', runner: ['plain', 0.4, '#2747a8'], thrown: [[-0.35, 0.9, 'coral', -0.18]] },
    [['f', -0.85, -0.9, up - 0.1], ['w', 0.05, -1.05, up + 0.5], ['f', 0.9, -0.9, up], ['w', -0.7, 0.9, dn], ['b', 0.45, 0.92, dn - 0.15], ['f', -1.68, 0.0, lt], ['w2', 1.7, 0.15, rt + 0.2]],
    (out) => { hat(out, 0.9, 0.62, -0.9); sandals(out, -1.55, 1.05, -0.4, '#c8372f'); }), // prettier-ignore
];
// ---------- small mosaic tables on curled iron legs
function iron(out, h, r, s) {
  const o = { m: 'metal', c: '#3a3540', s, d: 1, seg: 4 };
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * 2 * PI,
      at = (q, y) => [sin(a) * q, y, cos(a) * q],
      P = [at(r * 0.95, 0), at(r * 0.62, 0.05), at(r * 0.22, h * 0.34), at(r * 0.18, h * 0.55), at(r * 0.6, h - 0.04)]; // prettier-ignore
    for (let i = 1; i < P.length; i++) out.rod(P[i - 1], P[i], 0.016, o);
    const curl = [P[0], at(r * 1.12, 0.05), at(r * 1.04, 0.13), at(r * 0.9, 0.1)];
    for (let i = 1; i < 4; i++) out.rod(curl[i - 1], curl[i], 0.012, o);
  }
}
const small = (id, at, rot, s, pic, square, extra) =>
  piece('lawn ' + id, [at[0], 0, at[1]], rot, (out) => {
    const h = 0.74,
      r = square ? 0.3 : 0.34;
    if (square) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) out.rod([a * 0.27, 0, b * 0.27], [a * 0.22, h - 0.04, b * 0.22], 0.018, { m: 'metal', c: '#3a3540', s, d: 1, seg: 4 }); // prettier-ignore
      for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) out.rod([a[0] * 0.235, 0.52, a[1] * 0.235], [b[0] * 0.235, 0.52, b[1] * 0.235], 0.011, { m: 'metal', c: '#3a3540', s, d: 1, seg: 4 }); // prettier-ignore
      out.box([0, h - 0.025, 0], [r * 2, 0.05, r * 2], { m: 'wall', c: '#4a4650', s });
    } else {
      iron(out, h, r, s);
      out.lathe([0, h - 0.045, 0], [[0, 0], [r, 0], [r, 0.045], [0, 0.045]], { m: 'wall', c: '#4a4650', s, seg: 16 }); // prettier-ignore
    }
    lying(out, 'lawn:' + pic, 0, h + 0.004, 0, r * (square ? 1.94 : 1.98));
    extra?.(out, h + 0.006);
  });
const smalls = [
  small('star', [21.7, 7.9], 15, 'lawnstar', 'star', 0, (o, y) => (bouquet(o, [0.08, y, -0.05], { seed: 41, h: 0.26 }), paperCup(o, -0.17, y, 0.1))), // prettier-ignore
  small('lizard', [29.6, 14.4], -22, 'lawnlizard', 'lizard', 1, (o, y) => goblet(o, 0.19, y, -0.18)),
  small('rings', [27.6, 1.1], 0, 'lawnrings', 'rings', 0, (o, y) => (bouquet(o, [-0.06, y, 0.04], { seed: 43, h: 0.24 }), plate(o, 0.14, y, -0.08, 8))), // prettier-ignore
  small('fish', [39.4, 13.7], 34, 'lawnfish', 'fish', 1, (o, y) => paperCup(o, 0.16, y, 0.17, '#f2c32a')),
  small('sun', [34.5, 3.6], 0, 'lawnsun', 'sun', 0, (o, y) => (goblet(o, 0.1, y, 0.12), goblet(o, -0.13, y, -0.02), bouquet(o, [0.02, y, -0.16], { seed: 47 }))), // prettier-ignore
];
// ---------- quilts and cushions
/** a quilt of w by d, its edge wavy, with a border of another cloth */
function quilt(out, w, d, pattern, border, y, seed, s, tint) {
  const n = 6,
    m = 5,
    at = (i, j) => {
      const u = i / n,
        v = j / m,
        rim = !i || !j || i === n || j === m;
      return [(u - 0.5) * w + sin(v * 9 + seed) * 0.05 + (i === 0 || i === n ? sin(j * 4.1 + seed) * 0.045 : 0), y + (rim ? 0 : 0.01 + 0.008 * sin(i * 2.3 + seed) * cos(j * 1.9)), (v - 0.5) * d + sin(u * 8 + seed * 2) * 0.05 + (j === 0 || j === m ? sin(i * 3.7 + seed) * 0.045 : 0)]; // prettier-ignore
    },
    g = [...Array(m + 1).keys()].map((j) => [...Array(n + 1).keys()].map((i) => at(i, j)));
  patch(out, g, g.map((r, j) => r.map((_, i) => [(i / n) * w, (j / m) * d])), pattern, { s, tint }); // prettier-ignore
  const [pat, col] = border,
    mix = (a, b, t) => a.map((v, e) => v + (b[e] - v) * t + (e === 1 ? 0.006 : 0));
  for (const [edge, inner] of [
    [g[0], g[1]],
    [g[m], g[m - 1]],
    [g.map((r) => r[0]), g.map((r) => r[1])],
    [g.map((r) => r[n]), g.map((r) => r[n - 1])],
  ]) {
    // prettier-ignore
    const rows = [edge.map((p, i) => mix(p, inner[i], 0)), edge.map((p, i) => mix(p, inner[i], 0.34))];
    patch(
      out,
      rows,
      rows.map((r, j) => r.map((_, i) => [i * 0.42, j * 0.16])),
      pat,
      { s: null, tint: col },
    );
  }
}
const pillow = (out, x, z, yaw, [pat, tint], y = 0.03) => cushion(out, [x, y, z], [0.62, 0.19, 0.46], pat, { yaw, tint }); // prettier-ignore
const NAVY = ['plain', '#2b3a63'],
  STRIPE = ['stripes', '#fbf6ea'],
  GREEN = ['lattice', '#ffffff'],
  YELLOW = ['zigzag', '#f4c93a'],
  FLOWER = ['block pink', '#ffffff'],
  SPRIG = ['sprig', '#9fd4cf'];
/** the eight cloths of the quilts, each with the border it has: [pattern, border, the colour of the border] */
const KANTHA = {
  crimson: ['crimson', 'stripes', '#d9b27a'],
  coral: ['coral', 'dots', '#f3e6c4'],
  paisley: ['paisley', 'plain', '#c8558a'],
  green: ['green quilt', 'dots', '#e8a63a'],
  berry: ['strawberry', 'stripes', '#8fb0e8'],
  patch: ['patchwork', 'plain', '#2f7f8a'],
  pink: ['block pink', 'zigzag', '#f2c32a'],
  stripe: ['sari stripe', 'plain', '#3a4a94'],
};
/** an island of quilts: [cloth, x, z, turn, w, d] each, lying over one another, and cushions [x, z, yaw, which]. All flat: nobody stumbles */
const island = (id, sheets, pillows) =>
  piece('lawn ' + id, [0, 0, 0], 0, (out) => {
    sheets.forEach(([k, x, z, turn, w, d], i) => {
      const [pat, edge, c] = KANTHA[k];
      out.in(x, 0, z, turn, (q) => quilt(q, w, d, pat, [edge, c], 0.012 + i * 0.02, i * 3 + x, 'q' + k));
    });
    pillows.forEach(([x, z, yaw, c], i) => pillow(out, x, z, yaw, c, 0.055 + (i % 2) * 0.006));
  });
const quilts = [
  // under the arbour's side of the lawn
  island('quilts arbour',
    [['paisley', 24.0, 2.4, 0.3, 2.5, 1.95], ['green', 25.8, 1.2, -0.2, 2.4, 1.85], ['berry', 25.8, 3.6, 0.12, 2.5, 1.75], ['pink', 23.9, 4.4, -0.4, 2.0, 1.6]],
    [[23.4, 1.9, 0.4, NAVY], [24.6, 2.9, -0.5, YELLOW], [25.4, 0.8, 0.9, STRIPE], [26.3, 1.5, 0.1, FLOWER], [26.4, 3.7, -0.3, GREEN], [23.3, 4.7, 0.6, NAVY], [24.4, 4.2, -0.2, STRIPE]]), // prettier-ignore
  // facing the banner
  island('quilts banner',
    [['crimson', 21.6, 7.2, 1.62, 2.4, 1.8], ['coral', 23.2, 8.6, 1.45, 2.2, 1.7], ['pink', 21.8, 9.8, 1.75, 2.1, 1.6], ['patch', 23.6, 6.6, 1.3, 2.2, 1.7]],
    [[22.6, 6.6, 1.4, GREEN], [22.7, 7.7, 1.7, STRIPE], [23.7, 9.1, 1.3, NAVY], [22.6, 10.0, 1.9, SPRIG], [21.3, 6.4, 0.2, YELLOW], [23.5, 6.0, 1.1, FLOWER], [24.0, 7.1, 1.5, NAVY]]), // prettier-ignore
  // by the fire corner
  island('quilts fire',
    [['patch', 25.5, 13.2, 0.1, 2.4, 1.85], ['crimson', 27.5, 13.7, -0.25, 2.2, 1.75], ['berry', 29.4, 12.9, 0.3, 2.2, 1.7], ['coral', 24.0, 12.3, 0.45, 2.1, 1.65], ['paisley', 26.4, 15.1, 0.15, 2.0, 1.5]],
    [[24.8, 12.9, 0.3, STRIPE], [25.9, 13.8, -0.5, NAVY], [27.2, 14.2, 0.9, GREEN], [28.3, 13.4, 0.2, YELLOW], [29.9, 12.4, -0.7, NAVY], [30.1, 13.4, 0.5, FLOWER], [23.5, 12.0, 0.8, GREEN], [24.3, 12.7, -0.2, NAVY], [26.2, 15.3, 0.3, SPRIG]]), // prettier-ignore
  // under the old leaning tree, by the rock
  island('quilts locust',
    [['stripe', 36.0, 14.2, 1.5, 2.3, 1.8], ['paisley', 37.9, 14.9, 0.2, 2.4, 1.8], ['coral', 39.0, 13.0, -0.35, 2.1, 1.7]],
    [[35.6, 13.5, 1.4, GREEN], [36.2, 15.0, 1.8, NAVY], [38.4, 15.4, 0.3, STRIPE], [38.4, 12.5, -0.4, SPRIG], [38.9, 14.6, 0.8, NAVY]]), // prettier-ignore
  // by the drinks
  island('quilts drinks',
    [['green', 31.0, 4.0, -0.2, 2.3, 1.7], ['pink', 32.9, 4.6, 0.18, 2.2, 1.6]],
    [[30.4, 3.6, -0.3, STRIPE], [31.6, 4.4, 0.6, NAVY], [33.3, 5.0, 0.2, GREEN], [33.4, 4.1, -0.8, YELLOW]]), // prettier-ignore
];
/** a tray set down on a quilt, with bottles of flowers and cups */
const trays = piece('lawn trays', [0, 0, 0], 0, (out) => {
  [
    [24.6, 1.6, 0.3],
    [22.3, 8.5, 1.4],
    [26.6, 13.3, -0.2],
    [37.2, 14.4, 0.5],
    [32.0, 4.0, -0.1],
  ].forEach(([x, z, turn], i) =>
    out.in(x, 0.055, z, turn, (q) => {
      const W = { m: 'wall', c: i % 2 ? '#7a4a2c' : '#a5753f', s: 'lawntray', d: 1 };
      q.box([0, 0.015, 0], [0.56, 0.03, 0.38], W);
      for (const a of [-1, 1]) (q.box([0, 0.05, a * 0.18], [0.56, 0.05, 0.02], W), q.box([a * 0.27, 0.05, 0], [0.02, 0.05, 0.34], W)); // prettier-ignore
      bouquet(q, [-0.14, 0.03, 0.02], { seed: 70 + i, h: 0.3 });
      bouquet(q, [0.04, 0.03, -0.07], { seed: 80 + i, h: 0.22 });
      paperCup(q, 0.18, 0.03, 0.06, ['#e8622f', '#f2c32a', '#3f8a5c'][i % 3]);
      if (i % 2) goblet(q, 0.13, 0.03, -0.08);
    }),
  );
});
/** the low table under blue and white checks, its cloth on the grass, three bottles of flowers on it, and the yellow stool near it */
const low = piece('lawn low table', [27.6, 0, 12.55], 14, (out) => {
  clothTable(out, [1.15, 0.8, 0.56], 'check blue', { drop: 0.54, seed: 9, s: 'lawnlow' });
  // the hem that lies on the grass
  const P = [[-0.75, 0.56], [-0.2, 0.66], [0.3, 0.52], [0.76, 0.6], [0.74, -0.1], [0.82, -0.55], [0.1, -0.52], [-0.5, -0.62], [-0.72, -0.5], [-0.66, 0.05], [-0.75, 0.56]]; // prettier-ignore
  const rows = [P.map(([x, z]) => [x * 0.82, 0.035, z * 0.8]), P.map(([x, z]) => [x, 0.008, z])];
  patch(
    out,
    rows,
    rows.map((r) => r.map((p) => [p[0], p[2]])),
    'check blue',
    { s: null },
  );
  [[-0.14, 0.06, 0.34], [0.07, -0.05, 0.42], [0.2, 0.09, 0.27]].forEach(([x, z, h], i) => bouquet(out, [x, 0.566, z], { seed: 51 + i, h })); // prettier-ignore
});
const stool = piece('lawn stool', [29.55, 0, 12.3], 24, (out) => sitter(out, 'y', 0, 0, 0));
/** chairs somebody carried off */
const loose = piece('lawn loose chairs', [0, 0, 0], 0, (out) => {
  sitter(out, 'w', 39.6, 4.9, -2.3);
  hat(out, 39.6, 0.62, 4.9);
  sitter(out, 'r', 39.5, 11.7, -1.9);
  cardigan(out, 39.5, 11.7, -1.9, '#3a4a94');
  sitter(out, 'w2', 21.3, 13.2, 1.2);
  sandals(out, 24.6, 17.3, 1.1, '#e0568a');
  handbag(out, 22.6, 0.06, 13.0, -0.6);
});
/** things to land in, lying on the grass: a hat upside down and an empty basket */
const cup = (out, x, y, z, r, h, s) => out.hard({ t: 'cup', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s });
const landing = piece('lawn landing', [0, 0, 0], 0, (out) => {
  // the hat, brim up
  out.lathe([23.9, 0.005, 14.6], [[0, 0], [0.16, 0.01], [0.175, 0.15], [0.16, 0.15], [0.14, 0.03], [0, 0.03]], { m: 'wall', c: '#e3c67e', s: null, seg: 12 }); // prettier-ignore
  out.lathe([23.9, 0.005, 14.6], [[0.175, 0.15], [0.33, 0.165]], { m: 'wall', c: '#d9b96c', s: 'lawnhat', seg: 12, two: 1 }); // prettier-ignore
  out.lathe(
    [23.9, 0.005, 14.6],
    [
      [0.33, 0.158],
      [0.175, 0.143],
    ],
    { m: 'wall', c: '#c9a95c', s: null, seg: 12 },
  );
  out.lathe(
    [23.9, 0.045, 14.6],
    [
      [0.168, 0],
      [0.171, 0.04],
    ],
    { m: 'wall', c: '#a8323a', s: null, seg: 12 },
  );
  cup(out, 23.9, 0.02, 14.6, 0.17, 0.14, 'lawnhat');
  // the basket by the low table
  out.lathe([26.4, 0, 12.15], [[0, 0.02], [0.22, 0.02], [0.27, 0.3], [0.245, 0.3], [0.2, 0.05], [0, 0.05]], { m: 'wall', c: '#b58a52', s: null, seg: 12 }); // prettier-ignore
  for (const [y, r] of [[0.11, 0.238], [0.2, 0.255], [0.3, 0.262]]) out.lathe([26.4, y, 12.15], [[r, 0], [r + 0.012, 0.015], [r, 0.03]], { m: 'wall', c: '#946a3a', s: null, seg: 12 }); // prettier-ignore
  for (let i = 0; i < 8; i++) {
    const [a, b] = [i, i + 1].map((k) => [26.4 - cos((k / 8) * PI) * 0.26, 0.31 + sin((k / 8) * PI) * 0.26, 12.15]);
    out.rod(a, b, 0.018, { m: 'wall', c: '#946a3a', s: 'lawnbasket', d: 1, seg: 5 });
  }
  cup(out, 26.4, 0.02, 12.15, 0.25, 0.28, 'lawnbasket');
});
// ---------- benches under the banner
const bench = (id, z) =>
  piece('lawn ' + id, [19.5, 0, z], 90, (out) => {
    const s = 'lawnbench',
      W = { m: 'wall', c: '#6f5a4c', s, d: 1 },
      L = 1.6;
    for (const a of [-1, 1]) {
      out.box([a * (L / 2 - 0.05), 0.29, 0.22], [0.07, 0.58, 0.07], W);
      out.box([a * (L / 2 - 0.05), 0.55, -0.25], [0.07, 1.1, 0.07], W);
      out.box([a * (L / 2 - 0.05), 0.78, -0.02], [0.09, 0.05, 0.56], W);
      out.box([a * (L / 2 - 0.05), 0.66, 0.2], [0.05, 0.22, 0.05], W);
    }
    for (const q of [-0.19, -0.06, 0.07, 0.2]) out.box([0, 0.55, q], [L, 0.035, 0.11], W);
    for (const y of [0.86, 0.99, 1.1]) out.box([0, y, -0.27], [L - 0.08, 0.085, 0.03], W);
    for (const a of [-1, 1]) {
      cushion(out, [a * 0.36, 0.57, 0.01], [0.68, 0.14, 0.46], 'plain', { tint: '#2b3a63' });
    }
  });
const benches = [
  bench('bench golden', 8.65),
  bench('bench dark', 12.45),
  piece('lawn cube', [19.45, 0, 9.77], 8, (out) => {
    out.box([0, 0.28, 0], [0.52, 0.56, 0.52], { m: 'wall', c: '#4a3a34', s: 'lawncube' });
    for (let i = 0; i < 6; i++) {
      const y = 0.06 + i * 0.09;
      for (const q of [-1, 1]) (out.box([0, y, q * 0.262], [0.5, 0.035, 0.006], { m: 'mark', c: '#6a564a', s: null }), out.box([q * 0.262, y, 0], [0.006, 0.035, 0.5], { m: 'mark', c: '#6a564a', s: null })); // prettier-ignore
    }
    bouquet(out, [-0.08, 0.565, 0.05], { seed: 61, h: 0.3 });
    goblet(out, 0.15, 0.565, -0.1);
  }),
];
// ---------- the fire corner: the sofas stand there already
// it stands right by the jumping rock (tools/wedding/build.mjs carries the sofas and the table there)
const FIRE = [32.6, 18.5];
const fire = piece('lawn fire corner', [0, 0, 0], 0, (out) => {
  const [x, z] = FIRE,
    bar = { m: 'mark', c: '#a89a86', s: null };
  // the X on the four sides of the table
  for (const q of [-1, 1])
    for (const r of [-1, 1]) {
      out.box([x, 0.33, z + q * 0.556], [1.06, 0.045, 0.006], { ...bar, roll: r * 0.55 });
      out.box([x + q * 0.556, 0.33, z], [0.006, 0.045, 1.06], { ...bar, pitch: r * 0.55 });
    }
  // a little fire in its bowl of blue stones
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      r = 0.08 + (i % 4) * 0.07;
    out.lathe([x + sin(a) * r, 0.74, z + cos(a) * r], [[0.045, 0], [0.035, 0.025], [0, 0.035]], { m: 'wall', c: i % 3 ? '#3a6a9a' : '#6fa8c8', s: null, seg: 5 }); // prettier-ignore
  }
  for (const [a, b, r, h, c] of [[0, 0, 0.09, 0.26, '#ff8a2a'], [0.09, 0.05, 0.055, 0.17, '#ffb03a'], [-0.1, -0.03, 0.05, 0.14, '#ffb03a'], [0.01, 0.01, 0.045, 0.16, '#ffe27a']]) // prettier-ignore
    out.lathe([x + a, 0.755, z + b], [[r * 0.5, 0], [r, h * 0.28], [r * 0.45, h * 0.68], [0, h]], { m: 'glow', c, s: null, seg: 7 }); // prettier-ignore
  solidCyl(out, x, 0.74, z, 0.17, 0.2, 'lawnflame');
  // patterned and sand cushions on the sofas
  const on = (px, pz, yaw, pat, tint, y = 0.38) =>
    cushion(out, [x + px - 27.88, y, z + pz - 18.9], [0.5, 0.17, 0.44], pat, { yaw, tint });
  on(27.45, 16.25, 0.15, 'block pink', '#bfe4ff');
  on(29.3, 16.22, -0.25, 'plain', '#e6cf9e');
  on(28.75, 16.18, 0.3, 'paisley');
  on(30.45, 18.0, 1.3, 'sprig', '#8fc8d8');
  on(30.45, 19.0, 1.8, 'plain', '#e6cf9e');
  on(25.75, 17.6, 0.9, 'stripes', '#e8d8b0');
  on(25.75, 20.0, 1.57, 'zigzag', '#d9c08a');
  // the white pot of flowers
  const [a, b] = [x + 2.3, z - 2.45];
  out.lathe([a, 0, b], [[0, 0], [0.17, 0], [0.27, 0.16], [0.24, 0.34], [0.2, 0.36], [0, 0.33]], { m: 'wall', c: '#f4f1ea', s: 'lawnwhitepot', seg: 12 }); // prettier-ignore
  for (let i = 0; i < 16; i++) {
    const t = i * 2.4,
      r = 0.24 * Math.sqrt(i / 16),
      p = [a + sin(t) * r, 0.62 - r * 0.55 + (i % 3) * 0.04, b + cos(t) * r];
    out.rod([a, 0.3, b], p, 0.008, { m: 'thin', c: '#4f8040', s: null, seg: 3, open: 1 });
    flower(out, i % 3 ? 'star' : 'rosehead', p, { color: ['#fbf4ea', '#e8609a', '#f4b41e'][i % 3], k: 0.7 });
  }
  solidCyl(out, a, 0.36, b, 0.24, 0.3, 'lawnwhitepot');
});
// ---------- the drinks
const jar = (out, x, y, z, s, juice, mint) => {
  // the walnut foot
  out.lathe([x, y, z], [[0, 0], [0.215, 0], [0.215, 0.2], [0, 0.2]], { m: 'wall', c: '#6a3f26', s: 'lawndrinks', seg: 16 }); // prettier-ignore
  for (let i = 0; i < 10; i++) out.box([x + sin(i * 0.63) * 0.217, y + 0.1, z + cos(i * 0.63) * 0.217], [0.03, 0.19, 0.004], { m: 'mark', c: i % 2 ? '#8a5836' : '#4a2a18', s: null, yaw: i * 0.63 }); // prettier-ignore
  const base = y + 0.2;
  // the juice: solid, and whatever lands in it stays a while
  out.lathe(
    [x, base, z],
    [
      [0, 0],
      [0.178, 0],
      [0.18, 0.4],
      [0, 0.4],
    ],
    { m: 'wall', c: juice, s: null, seg: 14 },
  );
  solidCyl(out, x, base, z, 0.175, 0.4, 'lawnjuice');
  // the glass above it, open
  out.lathe([x, base + 0.4, z], [[0.185, 0], [0.19, 0.12], [0.168, 0.16], [0.175, 0.19]], { m: 'pane', c: '#e4f2f4', s: null, seg: 14, two: 1 }); // prettier-ignore
  out.lathe([x, base + 0.585, z], [[0.168, 0], [0.19, 0], [0.19, 0.016], [0.168, 0.016]], { m: 'wall', c: '#c9a06a', s: null, seg: 14 }); // prettier-ignore
  cup(out, x, base + 0.4, z, 0.175, 0.2, s);
  if (mint) for (let i = 0; i < 7; i++) out.lathe([x + sin(i * 2.4) * 0.11, base + 0.4, z + cos(i * 2.4) * 0.11], [[0.035, 0], [0, 0.012]], { m: 'leaf', c: '#4f9a45', s: null, seg: 5 }); // prettier-ignore
  else for (let i = 0; i < 9; i++) out.box([x + sin(i * 2.4) * 0.1, base + 0.405, z + cos(i * 2.4) * 0.1], [0.045, 0.02, 0.045], { m: 'pane', c: '#f8ddd0', s: null, yaw: i }); // prettier-ignore
  // the tap
  out.rod([x, base + 0.07, z + 0.17], [x, base + 0.07, z + 0.25], 0.022, { m: 'metal', c: '#c8ccd4', s, d: 1 });
  out.rod([x, base + 0.07, z + 0.25], [x, base + 0.015, z + 0.265], 0.018, { m: 'metal', c: '#c8ccd4', s, d: 1 });
  out.rod([x - 0.01, base + 0.105, z + 0.25], [x + 0.11, base + 0.12, z + 0.25], 0.014, { m: 'metal', c: '#c8ccd4', s, d: 1 }); // prettier-ignore
};
const drinks = piece('lawn drinks', [36.6, 0, 4.55], -30.6, (out) => {
  const [W, D, H] = [1.82, 0.86, 0.98],
    s = 'lawndrinks',
    I = { m: 'metal', c: '#2e2a30', s, d: 1, seg: 5 };
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) out.rod([a * (W / 2 - 0.02), 0, b * (D / 2)], [a * (W / 2 - 0.2), H - 0.05, b * (D / 2 - 0.1)], 0.022, I); // prettier-ignore
    out.rod([a * (W / 2 - 0.09), 0.34, -D / 2 + 0.03], [a * (W / 2 - 0.09), 0.34, D / 2 - 0.03], 0.014, I);
  }
  out.rod([-W / 2 + 0.09, 0.34, 0], [W / 2 - 0.09, 0.34, 0], 0.014, I);
  out.box([0, H - 0.035, 0], [W + 0.03, 0.07, D + 0.03], { m: 'metal', c: '#2e2a30', s });
  out.box([0, H + 0.003, 0], [W, 0.006, D], { m: 'wall', c: '#1c3386', s: null });
  const t = 0.13,
    Y = H + 0.012;
  for (let x = -W / 2 + t; x < W / 2 - t / 2; x += t) out.box([x, H + 0.007, 0], [0.008, 0.002, D], { m: 'mark', c: '#c8ccd8', s: null }); // prettier-ignore
  for (let z = -D / 2 + t; z < D / 2 - t / 2; z += t) out.box([0, H + 0.008, z], [W, 0.002, 0.008], { m: 'mark', c: '#c8ccd8', s: null }); // prettier-ignore
  for (let i = 0; i < 14; i++) for (const q of [-1, 1]) lying(out, 'lawn:talavera', -W / 2 + t * (i + 0.5), Y, q * (D / 2 - t / 2), t); // prettier-ignore
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) lying(out, 'lawn:talavera', q * (W / 2 - t / 2), Y, -D / 2 + t * (i + 1.5) + 0.02, t); // prettier-ignore
  const y = H + 0.014;
  jar(out, -0.27, y, -0.08, 'lawnjarm', '#f08a4a', 0);
  jar(out, 0.27, y, -0.08, 'lawnjarj', '#d81e3c', 1);
  // the two cards on their heart-shaped holders
  for (const [x, pic] of [
    [-0.25, 'mckane'],
    [0.25, 'joice'],
  ]) {
    out.box([x, y + 0.03, 0.31], [0.07, 0.06, 0.07], { m: 'pane', c: '#e0eef0', s: 'lawncards', d: 1 });
    out.rod([x, y + 0.05, 0.31], [x, y + 0.21, 0.31], 0.006, {
      m: 'metal',
      c: '#b8bcc4',
      s: 'lawncards',
      d: 1,
      seg: 4,
    });
    out.in(x, y + 0.3, 0.31, 0, (q) => {
      sign(q, 'lawn:' + pic, 0, 0, 0.012, 0.32);
      q.box([0, 0, 0], [0.32, 0.205, 0.014], { m: 'wall', c: '#f6f1e4', s: 'lawncards', d: 1 });
    });
  }
  // a crowd of goblets, and one row of them along the front to knock at
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) if ((i * 3 + j + q) % 7) goblet(out, q * (0.55 + i * 0.13 + (j % 2) * 0.03), y, -0.28 + j * 0.15); // prettier-ignore
  [[-0.07, '#2a5ac8'], [0.02, '#d8352f'], [0.1, '#2a2530']].forEach(([x, c], i) => out.rod([x, y + 0.014, 0.27 + i * 0.02], [x + 0.05, y + 0.014, 0.4 - i * 0.02], 0.014, { m: 'wall', c, s: 'lawncards', d: 1, seg: 5 })); // prettier-ignore
});
// ---------- the photo line, on the far fence
const fenceZ = (x) => -5 + ((x - 26.5) * 9.1) / 15.4;
const photos = piece('lawn photos', [31, 0, fenceZ(31)], -30.6, (out) => {
  const half = 3.45,
    s = 'lawnphotos';
  [1.98, 1.57, 1.16].forEach((h, j) => {
    const a = [-half, h + 0.09 - j * 0.02, 0.15],
      b = [half, h + 0.05 + j * 0.02, 0.15],
      at = hang(a, b, 0.11);
    string(out, at, 14, 0.008, '#c9b48a', s);
    for (const e of [a, b]) out.box([e[0], e[1], 0.09], [0.04, 0.04, 0.14], { m: 'wall', c: '#5a4638', s, d: 1 });
    for (let i = 0; i < 15; i++) {
      const t = (i + 0.5 + 0.12 * sin(i * 3 + j)) / 15,
        [x, y, z] = at(t),
        roll = 0.09 * sin(i * 2.3 + j * 4),
        n = j * 15 + i;
      sign(out, 'lawn:print' + (n % PRINTS_DRAWN.length), x, y - PH / 2 + 0.015, z + 0.012 + (i % 2) * 0.004, PW, { roll }); // prettier-ignore
      out.hardBox([x, y - PH / 2 + 0.015, z], [PW, PH, 0.016], { s, d: 1, roll });
      out.box([x, y + 0.012, z + 0.022], [0.028, 0.075, 0.016], { m: 'wall', c: '#d8b57a', s, roll, d: 1 });
    }
  });
});
export const items = [
  ...tables,
  ...smalls,
  ...quilts,
  trays,
  low,
  stool,
  loose,
  landing,
  ...benches,
  fire,
  drinks,
  photos,
];
