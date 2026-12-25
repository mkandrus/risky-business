// The full-size Valparaíso: their plan, our look. Writes game/data/maps/valparaiso.json, the document the game reads.
//   python assets-src/plan/record.py && node assets-src/bigtown.mjs
// 1. record.py wrote down every call of valparaiso.py with its numbers. TAKE turns them into kit pieces, one rule per kind of call
// 2. what the small town already had at the same spot (plan/small.mjs) is taken from there by name
// 3. fit.mjs lays our drawing over their collision shapes. Theirs stay; see the head of that file for the few that do not
// x east, z south (the sea), y up. `at` is the middle of a piece's front at its foot; rot 0 faces south, 90 east, -90 west, 180 north
import fs from 'node:fs';
import { small } from './plan/small.mjs';
import { landscape } from './plan/land.mjs';
import { make } from '../game/js/map/core.js';
import { fit } from './fit.mjs';
const HERE = (p) => new URL(p, import.meta.url),
  read = (p) => JSON.parse(fs.readFileSync(HERE(p), 'utf8')),
  { calls } = read('plan/valparaiso.calls.json'),
  theirs = read('../game/data/valparaiso.json');
const CREAM = '#fff1d6', IRON = '#27466b', PINK = '#e8447a', RED = '#e2402f', GOLD = '#ffc24a', TEAL = '#1f8a86', SEA = '#35b0a2', BLUE = '#2c62b4', STONE = '#cdb394', WOOD = '#8f6350';
const { PI, hypot, abs, round, atan2 } = Math,
  r2 = (v) => +v.toFixed(3),
  deg = (a) => r2((a * 180) / PI);
const items = [],
  S = Object.fromEntries(small.items.map((i) => [i.id, i])),
  add = (kind, id, at, o = {}) => (items.push({ id, kind, at: at.map(r2), ...o }), items.at(-1)),
  /** pieces of the small town, as they were or with a few numbers changed */
  take = (id, o = {}) => (items.push({ ...structuredClone(S[id]), ...o }), items.at(-1));

// ---------- colours: their tins to ours ----------
const TINS = { '#e4572e': RED, '#f2b134': GOLD, '#2a9d8f': SEA, '#355c7d': IRON, '#e07a9a': PINK, '#f4e9d0': CREAM, '#efe7d6': CREAM, '#f1ead8': CREAM, '#7fc3c8': '#8fd0ee', '#bfe0dc': '#cfe6e0', '#2a6f97': BLUE, '#c5473c': '#d8432f', '#8a7a68': WOOD, '#8f8578': '#7a5a4c', '#b98a5c': '#c4703e', '#7d7468': '#7a5a4c', '#d8d2c6': '#e8d2b4', '#d2ccc0': '#dcc7a8', '#c9c4ba': '#dcc7a8', '#cfc9bd': '#d6b998', '#d8cfc0': STONE, '#e8dcc6': '#e8d2b4', '#e6dccb': '#d9c0a0', '#d8cdb8': '#c9a98c', '#e4ddcd': '#ead3b0', '#bdb6a8': '#c6ac8e', '#d6d0c4': '#c6b194', '#c9c2b4': '#cdb394', '#2f4858': IRON, '#35636b': TEAL, '#55606a': '#4a5272', '#55504a': '#4a3b52', '#3a3f44': '#2f3150', '#2b2e33': '#2f3150', '#26323c': '#17163a', '#2b2723': '#2f2440', '#1b1a1e': '#1e1b45', '#4a423a': '#38264f', '#3a3430': '#2f2440', '#0a0b0e': '#231a3c', '#0b0c10': '#231a3c', '#9aa1a4': '#9fb4cf', '#c9b27a': '#ffd56b', '#b8b2a5': '#d9b8a2' },
  tin = (c, tex) => (tex === 'brick' || c === '#ffffff' ? (tex === 'brick' ? '#a8503f' : tex === 'cobble' ? '#c6b194' : '#e8d2b4') : TINS[c] || c),
  MAT = { conc: 'wall', rubble: 'wall', ashlar: 'wall', plaster: 'wall', damaged: 'wall', brick: 'wall', block: 'wall', corr: 'wall', roof: 'metal', wcorr: 'metal', floor: 'ground', pave: 'ground', cobble: 'ground', scrub: 'ground', asphalt: 'ground', glow: 'glow', glass: 'glass', metal: 'metal', chrome: 'metal', leaf: 'thin' };

// ---------- houses ----------
const CLAD = { corr: 'corr', wcorr: 'corr', plaster: 'plaster', damaged: 'plaster', brick: 'boards' },
  KINDS = { shutter: 'roll', open: 'win', win: 'win', door: 'door' },
  SIDES = { s: [0, 'e', 'n', 'w'], e: [90, 'n', 'w', 's'], n: [180, 'w', 's', 'e'], w: [-90, 's', 'e', 'n'] };
let dice = 7;
const roll = (n) => ((dice = (dice * 16807) % 2147483647), dice % n);
/** their openings [u, v, w, h, kind, {col, surf}] to ours, with somebody living behind them */
const openings = (L, v0 = 0, look = {}) =>
  (L || []).map(([u, v, w, h, k, o = {}]) => {
    const kind = KINDS[k] || 'win',
      q = {};
    if (o?.surf) q.surf = o.surf;
    if (kind === 'win') {
      q.curtain = [0, 1, 1, 2, 2, 9][roll(6)];
      if (roll(7) === 0) q.lit = 1;
      if (look.shut && v + v0 > 2.4) q.shut = look.shut;
      if (look.box && roll(4) === 0) q.box = look.box;
      if (look.win) q.style = look.win;
    } else {
      q.col = look.doors ? look.doors[roll(look.doors.length)] : [TEAL, '#d8362c', GOLD, BLUE, '#5a6fc0'][roll(5)];
      if (kind === 'door') (q.fan = 0), (q.style = ['panel', 'plank', 'glazed'][roll(3)]);
    }
    return [r2(u), r2(v + v0), w, h, kind, q];
  });
/** a house from its box and what is in each side. front: the side that looks at the players */
function house(id, [x0, x1, z0, z1], y, h, walls, front, o) {
  const [rot, R, B, L] = SIDES[front],
    X = (x0 + x1) / 2,
    Z = (z0 + z1) / 2,
    at = { s: [X, y, z1], n: [X, y, z0], e: [x1, y, Z], w: [x0, y, Z] }[front],
    ew = front === 'e' || front === 'w',
    size = ew ? [z1 - z0, h, x1 - x0] : [x1 - x0, h, z1 - z0],
    bare = [[R, 'r'], [B, 'b'], [L, 'l']].filter(([k]) => !walls[k]).map(([, c]) => c).join(''),
    side = (k) => openings(walls[k]?.op, walls[k]?.v0, { ...o, box: '' });
  return add('house', id, at, { rot, size: size.map(r2), seed: 11 + items.length, trim: CREAM, ...o, bare, front: openings(walls[front]?.op, walls[front]?.v0, o), right: side(R), back: side(B), left: side(L), shut: undefined, box: undefined, doors: undefined, win: undefined });
}
const flat = { roof: 'flat', walls: [0.46, 0.46, 0.46, 0.46], lipT: 0.17, deck: 'tile' };
/** clad and colours of every house, in the order of the script. The mural, the stairs and the machine are the loud ones: the rest stays quieter */
const LOOK = {
  46: [['north west', 's', { color: '#d4745a', trim: '#fbd8c4', base: '', doors: [TEAL], roofColor: '#6f4048' }]],
  47: [['north far 1', 'w', { color: '#7fbcb2', trim: '#d8ece0', roofColor: '#4a5f7c' }], ['north far 2', 'w', { color: '#eab0a0', trim: '#fbe2d0', roofColor: '#4a5f8f' }]],
  49: [['north blue', 's', { color: '#5a7db4', trim: '#d4e2f2', clad: 'corr', roofColor: '#8a4c40', box: GOLD }]],
  50: [['north gold', 's', { color: '#c79a52', trim: '#ecd3a0', clad: 'plaster', roofColor: '#8a4c48', shut: TEAL }]],
  51: [['chapel roof', 's', { color: '#f0dcc0', trim: '#e9a13c', roofColor: BLUE }], ['north rose', 's', { color: '#b56a72', trim: '#d9a094', clad: 'boards', roofColor: '#5a5a86' }]],
  163: [['across panaderia', { color: '#dc7f4c', trim: '#fbdcb0', base: '#b8503f', roofColor: '#8fb4bc', win: 'arch', front2: 1 }]],
  165: [['across rebote', { color: '#3f8f88', trim: '#a8d8c8', clad: 'plaster', roofColor: '#d99a72', shut: '' }]],
  166: [['across brick', { color: '#f0b4a4', trim: '#ffe4d0', base: '#c4603f', roofColor: '#7f9cc4', shut: GOLD }], ['across hostal', { color: '#f8ecac', trim: '#fff1d6', base: TEAL, roofColor: '#cf7a62', box: PINK, win: 'arch' }], ['across long', { color: '#5fb0a8', trim: '#d8efe2', base: '#2f7f86', roofColor: '#b0a4bc', shut: '#ffd56b' }]],
  167: [['across pelu', { color: '#a6dcc0', trim: '#f0fbe8', clad: 'boards', base: '#e0784a', roofColor: '#d9a07a' }], ['across violet', { color: '#fdf4c0', trim: '#f08a5c', base: '#ef9f6a', roofColor: '#6fa8a0', shut: '#3fa39a' }], ['across almacen', { color: '#f8df6c', trim: '#fff0c8', base: '#2f8a86', roofColor: '#cf8a7a' }], ['across coral', { color: '#f4bcae', trim: '#ffeadc', clad: 'boards', roofColor: '#86a8c4', box: CREAM }], ['across end S', { color: '#62b4aa', trim: '#d6efe2', roofColor: '#d9b07a' }]],
  171: [['uphill 1', 'e', { color: '#e0a552', trim: '#fbe2b0', roofColor: '#5f5560' }], ['uphill 2', 'e', { color: '#4a948c', trim: '#bfe0d4', roofColor: '#8a4c40' }], ['uphill 3', 'e', { color: '#cf7064', trim: '#fbd0bc', roofColor: '#434f60' }], ['uphill 4', 'e', { color: '#f2dfb4', trim: '#fff1d6', roofColor: '#8a4c40', shut: TEAL }], ['uphill 5', 'e', { color: '#7fb0c4', trim: '#dcf0f0', roofColor: '#543848' }], ['uphill 6', 'e', { color: '#e8a8a0', trim: '#fde4d8', roofColor: '#8a4c40' }], ['uphill 7', 'e', { color: '#9cba80', trim: '#e6f2cc', roofColor: '#a8503f' }]],
  185: [['port red', 'w', { color: '#cf5440', trim: '#fbcdb0', roofColor: '#6f4048' }]],
  186: [['port gold', 'w', { color: '#f0ca78', trim: '#fff0cc', clad: 'plaster', roofColor: '#8f5f5a', shut: '' }]],
  273: [['hill 1', 'w', { color: '#df8a72', trim: '#fbdcc0', roofColor: '#5a5a86', shut: TEAL }], ['hill 2', 'w', { color: '#84a9cc', trim: '#dcebf2', roofColor: '#a8503f' }], ['hill 3', 'w', { color: '#f2dfb4', trim: '#fff1d6', roofColor: '#c0604e' }], ['hill 4', 'w', { color: '#e6ab48', trim: '#fff0c8', roofColor: '#4a5f8f', box: PINK }], ['hill 5', 'w', { color: '#4f9f94', trim: '#cfeade', roofColor: '#8f4f6a', shut: CREAM }], ['hill 6', 'w', { color: '#cf5242', trim: '#fbcdb0', clad: 'boards', roofColor: '#38456a' }], ['hill 7', 'w', { color: '#eccb84', trim: '#fff1d6', roofColor: '#b0503f' }]],
  294: [['lane 1', 'w', { color: '#6fa9b4', trim: '#d6ecea', roofColor: '#5f5560' }], ['lane 2', 'w', { color: '#e08f72', trim: '#fbdcc4', roofColor: '#8a4c40' }], ['lane 3', 'w', { color: '#a2d6bc', trim: '#f0fbe8', roofColor: '#434f60' }], ['lane 4', 'w', { color: '#efc05c', trim: '#fff1cc', roofColor: '#5f5560' }], ['lane 5', 'w', { color: '#e8aebc', trim: '#fdebe4', roofColor: '#8a4c40' }], ['lane 6', 'w', { color: '#f2dfb4', trim: '#fff1d6', roofColor: '#543848' }], ['lane 7', 'w', { color: '#5f86c0', trim: '#d4e2f2', roofColor: '#7a4038' }]],
  295: [['lane end', 's', { color: '#4f9f94', trim: '#d6efe2', roofColor: '#7a4038' }]],
  365: [['over tunnel', {}]],
  475: [['caleta 1', { color: '#d9bd7c', trim: '#f0dcc0', base: '#c4532f', roofColor: '#8a4c40' }]],
  476: [['caleta 2', { color: '#6fa0a8', trim: '#cfe6e0', base: '#2c4560', roofColor: '#8a4c40' }]],
};
const turnOf = { 0: 's', 90: 'e', '-90': 'w', 180: 'n' },
  count = {},
  lookOf = (c) => LOOK[c.line]?.[(count[c.line] = (count[c.line] ?? -1) + 1)] || LOOK[c.line]?.[0];

// ---------- one rule per kind of call ----------
const raws = {},
  raw = (c, ...shape) => (raws[c.line] ||= []).push(shape),
  nr = {},
  name = (n) => n + ' ' + (nr[n] = (nr[n] || 0) + 1),
  bloomOf = (f) => ({ '#d6417f': PINK, '#ff86b8': '#ff9ab8', '#c2378f': '#c63f8a', '#f2b134': GOLD, '#e4572e': RED })[Array.isArray(f) ? f[1] : f];
const TAKE = {
  whole(c) {
    const [x0, x1, z0, z1, y, h, tex] = c.a,
      [id, front, o] = lookOf(c),
      W = {};
    for (const [at, , , yaw, op] of c.walls || []) W[turnOf[round(deg(yaw)) + 0]] = { op, v0: r2(at[1] - y) };
    const k = c.k,
      alongX = k.roof === 'x',
      fs = front === 's' || front === 'n';
    house(id, [x0, x1, z0, z1], y, h, W, front, { surf: k.surf || 'misc', aim: k.surf === 'hill' || k.surf === 'port' ? 1 : 0, clad: CLAD[tex], foot: k.foot || 0, ...(k.roof === 'flat' ? flat : { roof: alongX === fs ? 'gable' : 'peak', rise: k.rise || 1.2, over: 0.3, ends: 0.12 }), ...o });
  },
  facade(c) {
    const [tex, , o, w, h, yaw, op, depth, surf] = c.a,
      rot = round(deg(yaw)) + 0,
      look = lookOf(c),
      [id, q] = look,
      across = c.by === 'across',
      d = across ? 8 : depth,
      at = [o[0] + (Math.cos(yaw) * w) / 2, o[1], o[2] - (Math.sin(yaw) * w) / 2];
    // every second house stands 8 mm further back, or the boards on their corners lie in one plane and flicker
    if (across && count[c.line] % 2) at[0] -= 0.008;
    add('house', id === 'over tunnel' ? name(id) : id, at, { rot, size: [w, h, d], seed: 60 + items.length, surf: surf || 'city', aim: surf ? 1 : 0, parts: surf === 'across' ? 1 : undefined, clad: CLAD[tex], trim: CREAM, roof: 'flat', deck: 'seam', walls: [0.05, 0, 0, 0], foot: across ? 0.5 : 0, cornice: h > 3 ? { up: 0.06, k: 0.85 } : undefined, ...q, ...(id === 'over tunnel' && { color: ['#5f9fae', '#c79a52', '#b0604e'][nr[id] % 3] }), front2: undefined, front: openings(op, 0, q), bare: across ? 'lrb' : 'b', shut: undefined, box: undefined, doors: undefined, win: undefined });
  },
  stairs(c) {
    const [, , x0, x1, z0, y0, n, rise, run, dir, surf] = c.a,
      R = (c.k.risers || ['#cdb394']).map((q) => tin(q)),
      H = abs(rise) * n,
      D = run * n,
      up = rise > 0,
      foot = up ? z0 : z0 + dir * D; // where one starts to climb
    add('steps', name(surf), [(x0 + x1) / 2, up ? y0 : y0 - H, foot], { rot: (up ? dir : -dir) < 0 ? 0 : 180, size: [x1 - x0, r2(H), r2(D)], n, surf, color: '#dcc7a8', cols: up ? R : [...R].reverse() });
  },
  terrace(c) {
    const [x0, x1, z0, z1, y0, y1, surf] = c.a;
    add('bed', name('bed'), [(x0 + x1) / 2, y1, z1], { size: [r2(x1 - x0), r2(y1 - y0), r2(z1 - z0)], surf, color: ['#c2a583', '#b99a7c', '#cbb08c'][nr.bed % 3], aim: 0 });
  },
  bush(c) {
    const [x, y, z, r] = c.a,
      f = bloomOf(c.k.flowers);
    add('tree', name('bush'), [x, y - 0.04, z], { style: 'bush', size: [r2(r * 2.3), r2(r * 1.5), r2(r * 2.3)], color: '#5c7a40', color2: f || '#7d7a34', share: f ? 0.22 : undefined, seed: items.length, aim: 0, surf: 'plant' });
  },
  agave(c) {
    const [x, y, z, r] = c.a;
    add('agave', name('agave'), [x, y, z], { size: [r2(r * 2), r2(r * 1.2), r2(r * 2)], aim: 0, surf: 'plant' });
  },
  pot(c) {
    const [at, k] = c.a;
    add('pot', name('pot'), at, { size: [r2(0.4 * k), r2(0.72 * k), r2(0.4 * k)], bloom: bloomOf(c.k.flowers) || [PINK, GOLD, CREAM][items.length % 3], color: ['#d9603c', BLUE, GOLD, TEAL][items.length % 4], aim: 0 });
  },
  crate(c) {
    const [at, yaw = 0] = c.a;
    add('crate', name('crate'), at, { rot: deg(yaw), color: ['#c98a52', SEA, RED, '#3f6fc4'][items.length % 4] });
  },
  gas(c) {
    const [at, n, yaw = 0] = c.a;
    add('gas', name('gas'), at, { n, rot: deg(yaw) });
  },
  rail(c) {
    const [path, h, surf] = c.a;
    add('rail', name('railing'), [0, 0, 0], { size: [2, h, 0], path, surf, color: c.k.tint === '#c5473c' ? RED : TEAL, top: '#ffd56b' });
  },
  bunting(c) {
    const [from, to, sag, n] = c.a;
    if (to[0] === 8.7 && from[0] === -9) return; // two strings over the square are enough
    add('bunting', name('flags'), [0, 0, 0], { from, to, sag, n: round(n * 0.8) });
  },
  linen(c) {
    const [from, to, L] = c.a,
      W = { shirt: 'shirt', trousers: 'pants', towel: 'towel', sheet: 'sheet', socks: 'towel' };
    add('wash', name('washing'), [0, 0, 0], { from, to, sag: c.k.sag ?? 0.08, load: L.map((q) => W[q[0]]).join(','), seed: items.length, surf: 'sheet' });
  },
  sheets(c) {
    const [a, b, h = 2] = c.a,
      l = hypot(b[0] - a[0], b[2] - a[2]);
    add('sheets', name('sheets'), [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], { rot: deg(atan2(a[2] - b[2], b[0] - a[0])), size: [r2(l), h, 0.1], ...(items.length % 2 && { cols: [CREAM, '#3f6fc4', CREAM, GOLD] }) });
  },
  dish(c) {
    const [x, y, z, yaw] = c.a;
    add('dish', name('dish'), [x, y, z], { rot: deg(yaw), surf: c.k.surf || 'misc', aim: 0 });
  },
  cable(c) {
    const [from, to, sag] = c.a;
    add('cable', name('line'), [0, 0, 0], { from, to, sag, n: 1 });
  },
  put(c) {
    const [n, at, yaw] = c.a;
    if (n.startsWith('plastic_monobloc')) add('chair', name('chair'), at, { rot: deg(yaw), color: [CREAM, PINK, GOLD][items.length % 3] });
    else if (n === 'plastic_crate_02') add('crate', name('crate'), at, { rot: deg(yaw), color: SEA });
    else left.push(c);
  },
  prop(c) {
    const [n, at, yaw = 0, k = 1] = c.a;
    if (n === 'lamp') add('lamp', name('lamp'), at, { rot: deg(yaw), scale: k / 1.25, surf: 'lamp' });
    else if (n === 'bench') add('bench', name('bench'), at, { rot: deg(yaw), surf: c.k.surf || 'bench', color: ['#3f6fc4', SEA][items.length % 2] });
    else if (n === 'stool') add('stool', name('stool'), at, { rot: deg(yaw), color: [GOLD, RED, SEA][items.length % 3], surf: 'misc', aim: 0 });
    else if (n === 'boat') add('boat', name('boat'), [at[0], -11.95, at[2]], { rot: deg(yaw), size: [1.8, 0.95, 4.6] });
    else if (n === 'crate') add('crate', name('crate'), at, { rot: deg(yaw) });
    else left.push(c);
  },
  sphere: (c) => raw(c, 'ball', tin(c.a[2]?.[0] || c.a[2]), MAT[c.k.tex] || 'prop', c.a[0], c.a[1], c.a[2]?.length > 1 ? c.a[2].map((q) => tin(q)) : 0),
  box: (c) => raw(c, 'box', tin(c.a[1], c.a[0]), MAT[c.a[0]] || 'prop', c.a[2], c.a[3], c.a[4] || 0, c.k.pitch || 0),
  poly: (c) => raw(c, 'poly', tin(c.a[1], c.a[0]), MAT[c.a[0]] || 'prop', c.a[2]),
  rod: (c) => raw(c, 'rod', tin(c.a[1]), MAT[c.a[0]] || 'prop', c.a[2], c.a[3], c.a[4]),
  cyl: (c) => raw(c, 'cyl', tin(c.a[1]), MAT[c.a[0]] || 'prop', c.a[2], c.a[3], c.a[4], c.k.r2 ?? c.a[3]),
  tube: (c) => raw(c, 'tube', tin(c.a[1]), MAT[c.a[0]] || 'prop', c.a[2], Array.isArray(c.a[3]) ? c.a[3][4] : c.a[3]),
  pipe: (c) => raw(c, 'tube', tin(c.a[1]), 'metal', c.a[2], c.a[3]),
  lathe: (c) => raw(c, 'lathe', tin(c.a[1]), 'prop', c.a[2], c.a[3]),
  egg: (c) => raw(c, 'egg', tin(c.a[1]), 'prop', c.a[2], c.a[3], c.a[4] || 0),
  slab: (c) => {
    const [, t, q, th = 0.07] = c.a,
      low = q.map((p) => [p[0], p[1] - th, p[2]]);
    raw(c, 'poly', tin(t), 'metal', q);
    raw(c, 'poly', WOOD, 'prop', low);
    q.forEach((p, i) => raw(c, 'poly', CREAM, 'prop', [p, q[(i + 1) % 4], low[(i + 1) % 4], low[i]]));
  },
};
const left = [];
// ---------- calls that other pieces below draw: by line of the script ----------
const DONE = new Set([385, 386, 392, 402, 409, 483, 501, 513, 515, 516, 517, 518, 533, 537 /* harbour.js */, 401, 26, 28, 29, 31, 32, 34, 35, 38, 39, 42, 43, 44, 45, 48, 52, 54, 55, 56, 58, 59, 60, 63, 64, 65, 66, 67, 68, 71, 72, 73, 75, 76, 77, 79, 81, 82, 83, 84, 88, 91, 92, 98, 99, 100, 101, 102, 103, 111, 112, 113, 114, 124, 125, 126, 128, 130, 132, 135, 140, 142, 143, 145, 149, 164, 197, 199, 200, 201, 202, 203, 208, 209, 211, 212, 215, 216, 218, 220, 222, 223, 229, 245, 248, 250, 251, 255, 257, 365.5, 367, 368, 369, 370, 371, 372, 373, 379, 381, 382, 405, 409, 411, 413, 414, 415, 416, 418, 419, 421, 422, 428, 430, 433, 434, 435, 438, 440, 441, 442 /* windows where our two stair pictures are now */, 443, 445, 466.5, 473]);
const small2 = { tank: 0, antenna: 0, tunnel: 0 };
for (const c of calls) {
  if (c.kind === 'solid' || c.kind === 'solidcyl' || DONE.has(c.line)) continue;
  if (c.by === 'antenna') {
    if (c.kind === 'rod' && small2.antenna++ % 7 === 0) add('antenna', name('antenna'), c.a[2], { size: [1, r2(c.a[3][1] - c.a[2][1]), 0.5], surf: 'roofs', aim: 0 });
    continue;
  }
  if (c.by === 'tank') {
    if (c.kind === 'cyl' && small2.tank++ % 2 === 0) add('tank', name('tank'), [c.a[2][0], c.a[2][1] - 0.98, c.a[2][2]], { size: [1.12, 1.75, 1.12], leg: 0.42, color: [SEA, PINK, '#3f6fc4', GOLD][small2.tank % 4], surf: 'tank' });
    continue;
  }
  if (c.by === 'tunnel' && c.kind !== 'facade') continue;
  if (c.kind.startsWith('dyn:')) continue; // the pictures, further down
  if (TAKE[c.kind]) TAKE[c.kind](c);
  else left.push(c);
}
for (const [line, list] of Object.entries(raws)) {
  // in lots of a few metres, so each belongs to one room
  const lots = {};
  for (const [n, s] of list.entries()) {
    if (+line === 533 && s[0] === 'tube' && n % 4) continue; // every fourth loop of the nets, until they are drawn as nets
    if (+line === 190) s[3] = [s[3][0] - 0.02, s[3][1], s[3][2]]; // the blue foot of the laundry, a finger in front of the wall
    const p = [];
    (function pts(o) { if (Array.isArray(o)) typeof o[0] === 'number' && o.length === 3 ? p.push(o) : o.forEach(pts); })(s.slice(3));
    (lots[roomOf(p[0]) + '|' + Math.floor((p[0][0] + 21) / 24) + ',' + Math.floor((p[0][2] + 47) / 26)] ||= []).push(s);
  }
  for (const [k, l] of Object.entries(lots)) { const [r, cell] = k.split('|'); add('raw', `line ${line} ${r} ${cell}`, [0, 0, 0], { list: l, room: r, cell }); }
}
function roomOf([x, y, z]) {
  if (x > 21.8 && z < 28.3) return 'lane';
  if (x > 10.3 && z < 30) return 'rails';
  if (x < -17.7 && y > 4) return 'uphill';
  if (x < -9.2) return 'street';
  if (z < 7.3 || (z < 13.6 && y > -0.4)) return 'square';
  if ((x > 6 && z < 28.35) || (x > 3.3 && z > 14 && z < 18.7 && y > -5.4 && y < -1)) return 'steps';
  if (z < 28.35) return 'roofs';
  return 'quay';
}

// ---------- the square ----------
for (const id of ['square', 'cobbles', 'sun', 'hopscotch', 'road', 'pave west', 'kerb square', 'kerb west', 'crossing', 'line 1', 'line 2', 'mural', 'tail wall', 'ball wall', 'ledge', 'court', 'manhole', 'trash', 'palm', 'bench', 'chair 1', 'chair 2', 'crate 1', 'crate 2', 'plant 1', 'plant 2', 'boombox', 'power box', 'cat', 'kiosk', 'slide', 'washing', 'telescope', "ship's bell", 'barrel', 'giant ball', 'deck', 'barrier 1', 'fish', 'gas landing', 'boat landing', 'track', 'octopus', 'kerb north', 'sign bolas'].filter((i) => S[i])) take(id);
add('floor', 'manhole', [0, 0, 0]) && items.pop();
add('chair', 'chair 3', [-6.35, 0, -6.1], { rot: 20, color: GOLD });
take('ac', { at: [8.0, 2.95, -7] });
{
  // the four houses round the square, as deep as theirs
  const y = take('yellow'), m = take('mural house'), b = take('blue'), o = take('ochre'), side = calls.find((c) => c.line === 45);
  Object.assign(y, { size: [6.1, 7.2, 9], walls: [0.06, 0, 0, 0], cornice: { up: 0.09 }, back: [], right: [], left: openings(side.a[6]) });
  Object.assign(m, { roofColor: '#d99a80', size: [5.8, 8.6, 9], walls: [0.05, 0, 0, 0], cornice: { up: 0.05, k: 1.1 }, back: [], left: [], bare: 'lb', right: [[0.61, 5.93, 0.98, 1.45, 'win', { style: 'arch', curtain: 1 }], [3.11, 5.93, 0.98, 1.45, 'win', { style: 'arch', curtain: 2 }], [6.11, 6.23, 0.98, 1.45, 'win', { style: 'arch', curtain: 0 }]] });
  Object.assign(b, { at: [7.79, 0, -7], size: [5.58, 6.3, 9], walls: [0.08, 0, 0, 0], cornice: { up: 0.08 }, back: [], left: [], bare: 'lb', right: [[0.75, 3.6, 1, 1.5, 'win', { curtain: 1 }], [2.85, 3.6, 1, 1.5, 'win', { curtain: 2 }]] });
  Object.assign(o, { size: [6, 7.4, 2.35], walls: [0.03, 0, 0, 0], cornice: { up: 0.06, k: 0.9 }, right: [], bare: 'r', back: [[0.7, 4.3, 1, 1.5, 'win', { curtain: 1 }], [2.5, 4.3, 1, 1.5, 'win', { curtain: 2 }], [4.3, 4.3, 1, 1.5, 'win', { curtain: 0 }]] });
  for (const q of [y, m, b, o]) delete q.patch;
}
take('painted stairs', { rails: [[-1.08, 0.95, GOLD], [1.08, 0.95, GOLD]] });
add('floor', 'stair top', [3.8, 3.4, -13.4], { size: [2.4, 0.5, 3.6], surf: 'ground', color: '#c6ac8e', style: 'slab', tile: 1.2, sides: '' });
add('capilla', 'chapel', [3.8, 3.4, -17]);
for (const q of [-1, 1]) add('pot', 'chapel pot ' + (q + 2), [3.8 + q * 0.92, 3.4, -16.35], { size: [0.38, 0.68, 0.38], bloom: PINK, color: BLUE, aim: 0 });
take('pipe yellow');
add('pipe', 'pipe blue', [5.08, 0, -7], { size: [0.1, 6.1, 0.1], color: '#22365f', hopper: 1 });
add('mesh', 'fence', [9.1, 0, 3], { rot: -90, size: [8, 3, 0.2], surf: 'fence', bed: 0.7, bloom: [
  // green, low where the octopus looks over it (x -4 is by the ochre house)
  [-3.45, 0, 0.95, 0.42, 0], [-2.5, 0, 0.6, 0.26, 0], [-1.5, 0, 1.3, 0.36, 0], [0.35, 0, 0.5, 0.3, 0], [1.25, 0, 0.8, 1.05, 0], [1.95, 0, 1.2, 0.6, 0], [3.4, 0, 0.9, 0.38, 0],
  // and flowers in bunches
  [-3.6, 0.28, 0.42, 0.26, PINK], [-3.15, 0.14, 0.3, 0.2, PINK], [-1.75, 0.2, 0.4, 0.24, '#ff9ab8'], [-1.2, 0.08, 0.3, 0.2, PINK], [1.1, 0.8, 0.46, 0.3, PINK], [1.42, 0.5, 0.36, 0.24, PINK], [1.05, 0.34, 0.28, 0.2, '#ff9ab8'], [2.25, 0.34, 0.42, 0.24, '#ff9ab8'], [3.55, 0.2, 0.38, 0.24, PINK],
] });
// it stood in the middle of the railing, between you and the harbour
items.find((q) => q.id === 'lamp 2').at = [-6.9, 0, 6.5];
add('rail', 'railing', [0, 0, 6.92], { size: [2, 1.02, 0], path: [[-9.15, 0, 0], [1.0, 0, 0]], color: TEAL, top: '#ffd56b' });
add('rail', 'railing 2', [0, 0, 0], { size: [2, 1.02, 0], path: [[6.2, 0, 6.92], [6.2, 0, 5.9]], color: TEAL, top: '#ffd56b' });
add('rail', 'deck rail', [0, 0, 0], { size: [2, 1.02, 0], path: [[-0.55, 0, 6.98], [-0.55, 0, 13.34], [5.95, 0, 13.34], [5.95, 0, 6.98]], color: TEAL, top: '#ffd56b' });
add('wall', 'square south wall', [-1.55, -10.6, 7], { size: [15.5, 10.58, 0.5], color: '#e0b98c', arches: 6, archH: 4.4, archY: 5.4, cols: ['#2f5f5a', '#a86a3a', '#8a4436', '#5a4a70'], top: 0, surf: 'misc' });
add('mural', 'moon', [-9.0, 9.95, -16], { size: [5.5, 2.25, 0], pic: 'v_luna', surf: 'misc' });

// ---------- the street ----------
items.find((q) => q.id === 'port gold').front.push([1.4, 10.58, 2.8, 0.92, 'gap']); // the mouth of the laundry chute
for (const [i, a, b] of [[1, 7, 21.4], [2, 36.2, 46]]) {
  add('wall', 'street sea wall ' + i, [-9.3, -12.6, (a + b) / 2], { rot: 90, size: [r2(b - a), 12.44, 0.6], color: '#d9b48c', arches: i === 1 ? 4 : 0, archH: 6.2, archY: 2.4, fill: 0.4, doors: 1, cols: ['#2f5f5a', '#34487a', '#7a3a50', '#94503a'], top: 0, surf: 'misc' });
  add('wall', 'street parapet ' + i, [-9.15, -0.14, (a + b) / 2], { rot: 90, size: [r2(b - a), 0.875, 0.3], color: '#e8d2b4', fill: 0, cap: TEAL, lip: 0.03, back: 1, surf: 'misc' });
}
add('mural', 'tag', [-17.6, 0.55, 4.45], { rot: 90, size: [2.7, 1.7, 0], pic: 'tagA', surf: 'shutter', deep: -0.08 });
items.at(-1).at[0] = -17.68;
add('mural', 'rebote', [-17.6, 0.5, -2.35], { rot: 90, size: [4.2, 2.0, 0], pic: 'throwup', surf: 'across' });
for (const [id, z, pic, c] of [['pan', 2.3, 'v_pan', GOLD], ['relojes', -4.3, 'v_relojes', CREAM]]) add('sign', 'sign ' + id, [-17.6, 2.98, z], { rot: 90, size: [2.6, 0.62, 0.05], pic, color: c, surf: 'across' });
for (const [i, z, w, cols] of [[1, 20.4, 3.0, [SEA, CREAM]], [2, 28.6, 2.6, [GOLD, CREAM]], [3, 11.8, 2.4, [RED, CREAM]]]) {
  const h = items.find((q) => q.kind === 'house' && q.id.startsWith('across') && abs(q.at[2] - z) < q.size[0] / 2 && q.at[2] - q.size[0] / 2 < z - 0.2),
    left0 = h.at[2] + h.size[0] / 2;
  (h.awnings ||= []).push({ x: r2(left0 - z + 0.2), y: 3.05, w, deep: 1.0, drop: 0.55, cols, surf: 'toldo' });
  void i;
}
take('coupe', { at: [-15.05, -0.15, -12.6] });
for (const [i, x, z, y, o] of [[1, -9, -5, 0, { can: 1, bill: PINK }], [2, -9, 6.4, 0, { bill: GOLD }], [3, 8.7, 6.4, 0, { rot: 0 }], [4, -16, 9, 0, { can: 1, bill: SEA }], [5, -16, -13, 0, { bill: CREAM }], [6, -9, -20, 0, {}]]) add('pole', 'pole ' + i, [x, y, z], { rot: 90, surf: 'pole', ...o });
{
  const top = (x, z, dy = 0.75) => [x, 7.8 - dy, z], wire = (id, a, b, sag, o = {}) => add('cable', 'wire ' + id, [0, 0, 0], { from: a, to: b, sag, ...o });
  wire('a', top(-9, 6.4), top(-9, -5), 0.35, { n: 1 });
  wire('b', top(-9, -5), top(-9, -20), 0.5, { n: 1 });
  wire('c', top(-16, 9), top(-16, -13), 0.6, { n: 2, gap: 0.8, across: 1 });
  wire('d', top(-9, 6.4), top(8.7, 6.4), 0.6, { n: 1 });
  wire('t', [-11, 5.05, 43.4], [-11, 5.05, -43.4], 0, { n: 2, across: 1, r: 0.022, gap: 0.6 });
}
for (const [i, z, rot, off] of [[1, -43.6, 0, 0.25], [2, 43.6, 180, -0.25]]) add('tunnel', 'tunnel ' + i, [-12.5, -0.15, z], { rot, size: [10.2, 7.4, 6], hole: [6.3, 5.4], off: -off, pic: 'v_tunel', color: '#c9a98c' });
add('box', 'stop pole', [-9.12, 0, 1.75], { size: [0.07, 2.5, 0.07], color: IRON, surf: 'parada', mat: 'prop' }) && items.pop();
add('sign', 'stop sign', [-9.095, 1.98, 1.75], { rot: 90, size: [0.6, 0.6, 0.02], pic: 'v_parada', color: IRON, surf: 'parada' });
add('sign', 'stop sign 2', [-9.145, 1.98, 1.75], { rot: -90, size: [0.6, 0.6, 0.02], pic: 'v_parada', color: IRON, surf: 'parada' });
// what closes it at both ends: the works in the north, the fruit lorry in the south. The gate over the bus lane stands beside them (life.js)
take('digger', { at: [-14.0, -0.15, -20.6] });
take('pipes', { at: [-16.52, 0, -17.9] });
take('works sign', { at: [-15.2, -0.15, -16.2] });
take('works barrier 1', { at: [-13.3, -0.15, -16.4] });
take('cone 1', { at: [-12.62, -0.15, -16.3] });
take('cone 2', { at: [-12.6, -0.15, -17.7] });
take('lorry', { at: [-15.05, -0.15, 37.2] });
take('fruit stall', { at: [-16.9, 0, 32.2] });
take('fruit crates 1', { at: [-16.75, 0, 34.7] });
take('fruit crates 2', { at: [-15.95, 0, 35.2] });
for (const [i, z] of [[1, -17.2], [2, 36.2]]) add('box', 'gate post ' + i, [-12.62, 1.05, z], { size: [0.16, 2.4, 0.16], color: IRON, surf: 'gate', aim: 0, loose: true });

// ---------- the long steps, the landing ----------
const sides = { sides: 'lr', wallColor: '#e8c9a0', wallUp: 0.41, wallDown: 3.0, wallT: 0.24 };
take('sea steps 1', sides);
take('sea steps 2', sides);
add('floor', 'landing', [6.125, -5.1, 18.64], { size: [5.55, 0.5, 4.08], surf: 'steps', color: '#d9bd97', style: 'slab', tile: 1.85, sides: 'fblru', side: STONE });
add('wall', 'fish wall', [8.96, -7.2, 17.6], { rot: -90, size: [2.1, 5.06, 0.28], color: '#e8c9a0', fill: 0, cap: '#c23a4e', surf: 'fish', back: 1 });
add('box', 'sun wall', [4.72, -5.3, 14.1], { size: [2.74, 2.7, 1.04], color: '#c98a4a', cap: '#e8d2b4', surf: 'misc' });
add('mural', 'sun wall picture', [3.55, -4.95, 14.62], { size: [2.35, 2.15, 0], pic: 'v_sol', surf: 'misc' });

// ---------- the roofs below ----------
const LOW = [[-9.3, -3.8, 6.9, 13.6, -2.2, -3.6, '#33505a', '#c9574a'], [-3.8, 1.4, 6.9, 13.6, -1.7, -3.3, '#a87c42', '#4a7f8c'], [1.4, 6.07, 6.9, 13.6, -2.5, -3.7, '#b9a082', '#d98a4a'], [-9.3, -2.6, 13.6, 21.4, -4.9, -6.2, '#8a4a40', '#5a6aa0'], [-2.6, 3.35, 13.6, 21.4, -4.9, -6.3, '#5f7f62', '#d0705a'], [3.35, 6.07, 18.58, 21.4, -6.0, -6.5, '#5f7f62', '#d0705a'], [-4.6, 0.6, 21.4, 28.2, -6.7, -7.5, '#c79a52', '#4f8f86'], [0.6, 6.07, 21.4, 28.2, -6.6, -7.5, '#466f9c', '#b84c5c']],
  BASE = -10.6,
  roofy = (x, z) => { const [, , z0, z1, y0, y1] = LOW.find((q) => q[0] <= x && x <= q[1] && q[2] <= z && z <= q[3]); return y0 + ((y1 - y0) * (z - z0)) / (z1 - z0); };
LOW.forEach(([x0, x1, z0, z1, y0, y1, color, roofColor], i) => {
  const w = x1 - x0, h = y1 - BASE, n = i < 3 ? Math.max(1, Math.floor((i === 2 ? 1.9 : w) / 1.7)) : 0, W = i === 2 ? 1.9 : w;
  add('house', 'low ' + (i + 1), [(x0 + x1) / 2, BASE, z1], { size: [r2(w), r2(h), r2(z1 - z0)], surf: 'roofs', aim: 0, seed: 80 + i, clad: 'plaster', color, trim: CREAM, corner: '', bare: 'lrb', roof: 'shed', rise: r2(y0 - y1), over: 0.1, ends: 0, seams: 1.32, roofColor, front: Array.from({ length: n }, (_, k) => [r2(((k + 0.5) * W) / n - 0.46), r2(h - 1.02), 0.92, 0.6, 'win', { style: 'bare', curtain: [1, 2, 0][k % 3], lit: (i + k) % 4 === 1 ? 1 : 0 }]) });
});
add('box', 'low house side', [4.71, -10.6, 16.08], { size: [2.72, 5.0, 5.04], color: '#5f7f62', surf: 'roofs', skip: 'yY' });
for (const [i, x, z] of [[1, -6, 9], [2, -1.5, 17]]) add('tank', 'roof tank ' + i, [x, roofy(x, z) - 0.15, z], { size: [1.1, 1.65, 1.1], leg: 0.52, color: i === 1 ? SEA : PINK, surf: 'roofs' });

// ---------- the quay ----------
add('floor', 'quay', [8, -10.2, 36.45], { size: [34.0, 2.5, 8.45], surf: 'quay', color: '#c6b194', style: 'slab', tile: 3.4, sides: 'flrb', side: '#8a7a86' });
add('floor', 'quay back', [20.5, -10.2, 28.0], { size: [11, 0.8, 1.35], surf: 'quay', color: '#c6b194', style: 'slab', tile: 2.2, sides: 'lrb', side: '#8a7a86' });
[-4.3, -1.6, 1.4, 4.4, 7.7, 11.3, 14.2, 17.2, 20.2, 22.9].forEach((x, i) => add('bollard', 'bollard ' + (i + 1), [x, -10.2, 36.05], { size: [0.4, 0.82, 0.4] }));
add('buoy', 'lifebuoy', [5.6, -9.35, 28.45], { size: [0.7, 0.7, 0.12] });

// ---------- the lower street: things to throw at ----------
Object.assign(items.find((q) => q.id === 'road'), { at: [-12.5, -0.15, 46], size: [6.2, 0.4, 92], color: '#beae98', repairs: 0 });
Object.assign(items.find((q) => q.id === 'pave west'), { color: '#dccbaa' });
add('patches', 'road patches', [-12.5, -0.147, 0], { list: [
  [[[-2.9, 6.2], [0.6, 5.7], [0.9, 10.4], [-2.7, 11.2]], '#ab9788'], [[[0.4, 14.4], [2.9, 14.0], [2.9, 21.6], [0.2, 20.9]], '#cdb9a7'], [[[-2.9, 26.8], [-0.4, 26.3], [0.0, 32.4], [-2.8, 33.0]], '#ab9788'],
  [[[-2.9, -10.6], [-0.2, -10.2], [-0.5, -4.6], [-2.8, -4.9]], '#cdb9a7'], [[[0.5, -15.8], [2.9, -15.4], [2.9, -8.4], [0.8, -8.8]], '#ab9788'],
] });
add('skid', 'skid 1', [-11.9, -0.145, 14.6], { size: [1.35, 0, 8], bend: -0.9, color: '#a18d80' });
add('skid', 'skid 2', [-13.3, -0.145, -7.2], { size: [1.35, 0, 6], bend: 0.7, color: '#a18d80' });
add('manhole', 'street manhole', [-13.4, -0.146, 17.6], { size: [0.95, 0, 0.95], color: '#7a6a70' });
add('hoop', 'street hoop', [-17.6, 2.55, 15.6], { rot: 90 });
add('stonegull', 'concrete gull', [-9.3, 0.735, 11.6], { rot: -90, size: [0.42, 0.72, 0.7] });
add('drumcup', 'washtub', [-16.5, 0, 19.6], { size: [0.8, 0.86, 0.8], color: '#8fb4d8', band: CREAM, surf: 'washtub', seg: 20 });
add('filling', 'suds', [-16.5, 0.03, 19.6], { size: [0.74, 0.34, 0.74], of: 'suds', color: '#eaf4ff', surf: 'suds' });
for (const [i, z, r] of [[1, 27.05, 0.17], [2, 27.6, 0.23], [3, 28.15, 0.19]]) add('pan', 'pan ' + i, [-17.335, 2.62, z], { rot: 90, size: [r * 2, 0.34 + r * 2, 0.06], color: [PINK, SEA, GOLD][i - 1] });
add('sign', 'laundry sign', [-9.31, 2.75, 31.0], { rot: -90, size: [3.0, 0.56, 0.05], pic: 'v_lavanderia', color: TEAL, surf: 'port' });

// ---------- the quay: things to throw at ----------
add('drumcup', 'fish tub', [-2.0, -10.2, 31.4], { size: [1.04, 0.84, 1.04], color: '#2c7fc4', band: CREAM, surf: 'fishtub', seg: 22 });
add('filling', 'ice', [-2.0, -10.16, 31.4], { size: [0.98, 0.3, 0.98], surf: 'ice' });
add('shipbell', 'harbour bell', [1.4, -10.2, 34.9], { rot: 180, size: [1.1, 2.25, 0.2], surf: 'harbell' });
add('hull', 'upturned boat', [4.6, -10.2, 33.3], { rot: 7, size: [4.4, 1.32, 1.7] });
add('netheap', 'nets 1', [18.6, -10.2, 33.8], { color: SEA });
add('netheap', 'nets 2', [-0.6, -10.2, 29.5], { color: '#e8b04a' });
add('fishline', 'drying fish', [18.5, -8.33, 35.2], { size: [3.55, 0.75, 0.2] });
add('container', 'red container', [23.7, -10.195, 34.0], { color: '#d1452f', surf: 'tin' });
add('container', 'blue container', [23.7, -7.635, 34.4], { color: '#2c6fb8', surf: 'tin2' });
add('mural', 'crab', [22.462, -10.0, 31.6], { rot: -90, size: [4.0, 2.1, 0], pic: 'v_cangrejo', surf: 'tin' });
add('mural', 'fish poster', [3.3, -9.45, 28.39], { size: [0.88, 1.14, 0], pic: 'v_pescado', surf: 'puerto' });
add('sign', 'quay name', [-0.65, -7.93, 28.39], { size: [2.2, 0.32, 0.03], pic: 'v_caleta', color: CREAM, surf: 'puerto' });
// the foot of the headland behind the harbour: a stone bastion with trees on it
add('bed', 'bastion', [-6.1, -2.9, 46.1], { rot: 180, size: [6.9, 9.7, 6.5], color: '#c9a98c', surf: 'misc' });
for (const [i, x, z, w, h, style] of [[1, -7.6, 49.6, 3.2, 5.4, 'pine'], [2, -4.6, 48.8, 2.6, 3.6, 'round'], [3, -3.6, 51, 1.6, 5.2, 'cypress']]) add('tree', 'bastion tree ' + i, [x, -2.95, z], { size: [w, h, w], style, seed: i * 11, surf: 'plant', aim: 0, dab: 0.8 });
add('mural', 'hummingbird', [-3.5, -9.6, 46.07], { rot: 180, size: [5.6, 5.8, 0], pic: 'v_colibri', surf: 'misc' });

// ---------- pictures on the houses by the rails ----------
items.find((q) => q.id === 'octopus').at = [15.99, 1.75, -3.85];
Object.assign(items.find((q) => q.id === 'octopus'), { at: [15.99, 1.62, -2.12], size: [2.45, 3.3, 0], pic: 'v_pulpo2', surf: 'hill' });
for (const [i, h] of [['hill 4', { x: 2.0, y: 0.96, w: 2.6 }], ['hill 5', { x: 1.9, y: 0.96, w: 2.6 }]]) items.find((q) => q.id === i).balconies = [{ ...h, deep: 0.82, h: 0.9, c: IRON }];

add('wallbell', 'goat bell', [22.0, -3.25, 15.2], { rot: 90, size: [0.42, 0.62, 0.62], surf: 'lanebell' });

// ---------- the back lane ----------
for (const [i, c] of calls.filter((q) => q.kind === 'ivy').entries()) {
  const [, a, b, top, drop] = c.a, f = c.k.flowers;
  const over = b > 0.9 && a < 7; // not over the whale
  add('ivy', 'ivy ' + (i + 1), [24.99, r2(top), r2((a + b) / 2)], { rot: -90, size: [r2(b - a), over ? 0.7 : r2(drop * 0.8), 0.2], seed: i + 2, bloom: f ? bloomOf([0, f[0]]) || PINK : 0 });
}
// the long wall has a painted foot that climbs with the steps, a colour for every house
{
  const H = [[-20.5, -13, 5.4], [-13, -6.2, 3.4], [-6.2, 0.6, 1], [0.6, 7.2, -1.3], [7.2, 13.8, -3.7], [13.8, 20.6, -6], [20.6, 26.8, -8.2]],
    C = ['#4f9f94', '#e8b45a', '#cf7064', 0, '#e8a03c', '#5f86c0', '#d9705a'], x = 24.991, up = 1.25;
  H.forEach(([z0, z1, y], i) => {
    if (!C[i]) return;
    const yn = i < 6 ? H[i + 1][2] : -10.2, L = round((y - yn) / 0.17) * 0.29, a = z1 - L, end = i < 6 ? z1 : 31.3, list = [];
    const band = (h0, h1, c) => {
      list.push(['poly', c, 'mark', [[x, y + h0, z0 + 0.02], [x, y + h0, a], [x, y + h1, a], [x, y + h1, z0 + 0.02]]]);
      list.push(['poly', c, 'mark', [[x, y + h0, a], [x, yn + h0, z1], [x, yn + h1, z1], [x, y + h1, a]]]);
      if (end > z1) list.push(['poly', c, 'mark', [[x, yn + h0, z1], [x, yn + h0, end], [x, yn + h1, end], [x, yn + h1, z1]]]);
    };
    band(-0.2, up, C[i]);
    band(up, up + 0.1, CREAM);
    add('raw', 'lane foot ' + (i + 1), [0, 0, 0], { list, room: 'lane', cell: '1,' + Math.floor((z0 + 47) / 26) });
  });
}
add('mural', 'whale', [24.984, -0.75, 1.0], { rot: -90, size: [5.9, 3.6, 0], pic: 'v_ballena', surf: 'whale' });
for (const [id, y, z, w, h, pic, x] of [['cats', 2.75, -9.9, 3.8, 2.1, 'v_gatos'], ['lane fish', 0.35, -3.0, 1.7, 2.25, 'v_pez'], ['sardines', -7.75, 22.75, 5.4, 1.75, 'v_sardinas'], ['stair picture', -5.6, 16.6, 3.6, 2.0, 'v_escala'], ['cable cars', -7.65, 20.8, 5.8, 1.95, 'v_carros', 15.99]]) add('mural', id, [x || 24.984, y, z], { rot: -90, size: [w, h, 0], pic, surf: x ? 'hill' : 'garden' });
for (const [i, y, z, q] of [[1, 7.1, -17.6, 1.7]]) add('mural', 'kite ' + i, [24.984, y, z], { rot: -90, size: [q, q, 0], pic: 'v_volantin', surf: 'garden' });
// the two tall ends of the western street show a whole blind wall over the roofs: a picture on each
add('mural', 'roof boat', [-24.3, 7.7, -17.79], { size: [5.4, 4.2, 0], pic: 'v_bote', surf: 'across' });
add('mural', 'roof bird', [-18.6, 7.7, 36.39], { rot: 180, size: [5.4, 4.0, 0], pic: 'v_colibri', surf: 'across' });
add('mural', 'lane hills', [24.984, -2.34, 9.95], { rot: -90, size: [3.8, 1.25, 0], pic: 's_cerros', surf: 'garden' });
add('tyres', 'tyres', [24.35, -3.7, 7.55]);
add('drumcup', 'bucket', [9.5, -10.2, 41.9], { size: [0.34, 0.36, 0.34], color: SEA, surf: 'misc', seg: 14 });
(items.find((q) => q.id === 'caleta 1').awnings ||= []).push({ x: 0.35, y: 2.5, w: 2.2, deep: 0.9, drop: 0.35, cols: [SEA, CREAM], surf: 'puerto' });

// what one could look in under from below: the deck, the foot of the square beside the rails, the flank of the south tunnel
items.find((q) => q.id === 'deck').sides = 'flru';
add('raw', 'square foot', [0, 0, 0], { room: 'rails', cell: '1,1', list: [['poly', '#e0b98c', 'wall', [[9.0, -9, 6.98], [9.0, -9, -7], [9.0, -0.02, -7], [9.0, -0.02, 6.98]]]] });
add('box', 'tunnel flank', [-8.34, -3.0, 46.61], { size: [1.92, 10.2, 5.98], color: '#c9a98c', surf: 'misc' });
// slots a ball could fall through for good, theirs too: closed out of sight
add('box', 'cork 1', [9.2, -1.7, 3.2], { size: [0.5, 0.3, 8], color: '#c2a583', surf: 'misc' });
add('box', 'cork 2', [11.5, 0.9, -5.6], { size: [0.34, 0.3, 3.4], color: '#c2a583', surf: 'misc' });
add('box', 'cork 3', [11.5, 0, -3.98], { size: [0.34, 0.3, 6.06], color: '#c2a583', surf: 'misc' });
add('box', 'cork 4', [7.64, -11, 6.715], { size: [2.7, 10.5, 0.53], color: '#e0b98c', surf: 'misc' });
add('box', 'cork 5', [9.1, -1.7, -1], { size: [0.4, 1.25, 0.6], color: '#c2a583', surf: 'misc' });
/** a coin on every roof one can climb, and at the far ends of the lane and the jetty */
const COINS = [[9.0, 7.91, -14.25], [9.0, 7.48, -6.75], [-0.75, -1.95, 8.25], [-8.25, -1.95, 11.25], [5.25, -2.59, 14.25], [-1.5, -4.09, 17.25], [5.25, -5.41, 24.0], [-8.25, -5.56, 18.0], [23.4, 5.42, -16.2], [9.5, -10.18, 41.3]];

// the cats and the waiting gull keep their things: the sea wall, a car's roof, the quay, the barrier of the works, the lorry
const cats = structuredClone(small.cats);
cats[0].at = [-9.2, 0.74, 17.8];
cats[1].at = [-14.93, 1.17, -12.9];
cats[3].at = [-12.78, 0.9, -16.34];
const gulls = small.gulls.map(([x, y, z]) => (z > 36 ? [x, 2.8, 37.25] : [x < 0 ? -4.3 : x < 15 ? 11.3 : 20.2, -9.38, 36.05]));
// no two pieces with one name: what the camera looks through goes by name
{
  // the small town's chairs and theirs are the same chairs: two in one spot is a jumble of legs
  for (let i = items.length - 1; i > 0; i--) if (items[i].kind === 'chair' && items.slice(0, i).some((q) => q.kind === 'chair' && Math.hypot(...q.at.map((v, k) => v - items[i].at[k])) < 0.3)) items.splice(i, 1);
  const seen = {};
  for (const it of items) if ((seen[it.id] = (seen[it.id] || 0) + 1) > 1) it.id += ' b' + seen[it.id];
}

landscape(add, { small });
for (const it of items) for (const k in it) if (it[k] === undefined) delete it[k];
// ---------- their shapes and our drawing, laid over each other ----------
const outs = items.map(make),
  F = fit(items, outs, theirs);
const surf = { ...theirs.surf };
for (const [k, v] of Object.entries(small.surf)) surf[k] ||= v;
// the sun stands over the end of the street and higher than in the small town, so that it reaches the road; the shade is lighter, so that every wall keeps its own colour
const doc = { ...small, light: { sun: [-24, 44], haze: 0.7, depth: 0.62, hue: 0.52 }, bell: [3.8, 9.66, -16.9], bellIs: { size: [0.86, 0.86, 0.86] }, bounds: { x: [-31, 33], z: [-17, 42], sea: -11.9 }, coins: COINS, cats, gulls, shade: [[-32, -12, -46], [34, 17, 46]], ends: { gate: -17.2, gate2: 36.2, gate3: [11.86, 5.42, -16.92] }, surf, solid: F.solid, items };
// every shape has a name, and everything a dare asks for is there. The bells of the church, the buses and the cars are made while you play
{
  const { PLACES } = await import('../game/js/places.js'),
    have = new Set([...F.solid.col, ...F.solid.more].flatMap((c) => [c.s, c.p])),
    want = PLACES.valparaiso.dares.flatMap(([id, , c]) => [...c.hits, c.into].filter(Boolean).map((s) => [id, s])),
    gone = want.filter(([, s]) => !have.has(s) && !/^(bus|bell|mural\.eye)$/.test(s)),
    bare = [...F.solid.col, ...F.solid.more].filter((c) => !c.s);
  if (gone.length || bare.length) throw new Error('not written. Dares without a target: ' + gone.join(' ') + '; shapes without a name: ' + bare.length);
}
fs.mkdirSync(HERE('../game/data/maps/'), { recursive: true });
fs.writeFileSync(HERE('../game/data/maps/valparaiso.json'), JSON.stringify(doc).replace(/\{"id"/g, '\n{"id"'));
const T = {};
for (const [i, o] of outs.entries()) for (const g of Object.values(o.geo)) T[items[i].kind] = (T[items[i].kind] || 0) + g.i.length / 3;
console.log(items.length, 'items,', round(Object.values(T).reduce((a, b) => a + b)), 'triangles;', Object.values(raws).flat().length, 'plain shapes;', left.length, 'calls nobody took:', [...new Set(left.map((c) => c.line + ':' + c.kind + (typeof c.a[0] === 'string' ? ' ' + c.a[0] : '')))].join(', '));
console.log(Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => k + ' ' + round(v)).join(', '));
if (process.env.LEFT) for (const c of left) console.log(c.line, c.kind, JSON.stringify(c.a).slice(0, 150), JSON.stringify(c.k).slice(0, 80));
console.log(F.report);
