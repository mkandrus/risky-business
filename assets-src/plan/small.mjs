// The small Valparaíso we painted first. Its pieces are the look of the big one: assets-src/bigtown.mjs takes them from here by name.
// Writes nothing by itself.
// x east, z south (the sea), y up. `at` is the middle of a piece's front at its foot; rot 0 faces south, 90 east, -90 west, 180 north.
import fs from 'node:fs';
import { dice, tone } from '../../game/js/map/shape.js';
const HERE = (p) => new URL(p, import.meta.url);
const items = [], add = (kind, id, at, o = {}) => (items.push({ id, kind, at: at.map((v) => +v.toFixed(3)), ...o }), items.at(-1));
const CREAM = '#fff1d6', IRON = '#27466b', PINK = '#e8447a', RED = '#e2402f', GOLD = '#ffc24a', TEAL = '#1f8a86', SEA = '#35b0a2', BLUE = '#2c62b4', PLUM = '#7c3a5e', SAND = '#dcc09a', STONE = '#cdb394';

// ---------- floors ----------
add('floor', 'square', [0, 0, 7], { size: [18.6, 0.5, 12.6], surf: 'ground', color: '#d9b8a2', style: 'slab', tile: 6.3, worn: [[-3.6, -4.4, 4.2, 2.7, -0.06], [4.4, -8.2, 3.7, 3.0, 0.07]], sides: 'r' });
add('floor', 'cobbles', [0, 0, -5.6], { size: [18.6, 0.5, 1.45], surf: 'ground', color: '#b39c86', style: 'cobble', tile: 0.72, sides: '' });
add('mosaic', 'sun', [1.6, 0, -1.2]);
add('luche', 'hopscotch', [-6, 0, 2.6]);
add('floor', 'road', [-12.55, -0.15, 46], { size: [6.1, 0.4, 92], surf: 'road', color: '#75665f', style: 'plain', tile: 3.05, repairs: 14, keep: [[-3.4, 0.6]], sides: '' });
add('floor', 'pave west', [-16.625, 0, 46], { size: [2.05, 0.5, 92], surf: 'ground', color: '#bca68c', style: 'slab', tile: 2.05, sides: '' });
add('kerb', 'kerb square', [-9.43, 0, 7], { size: [0.28, 0.16, 14], color: '#d9c6ae', paint: GOLD, from: 6, to: 9, surf: 'ground' });
add('kerb', 'kerb west', [-15.62, 0, 46], { size: [0.26, 0.16, 92], color: '#d9c6ae', paint: GOLD, from: 24, to: 34, surf: 'ground', rot: 0 });
add('paint', 'crossing', [-12.55, -0.15, -1.4], { size: [5.6, 0, 2.5], n: 7 });
for (const [i, z] of [[1, 24], [2, -26]]) add('paint', 'line ' + i, [-12.55, -0.15, z + 18], { size: [0.16, 0, 36], n: 14, along: 1 });

// ---------- the north row ----------
add('house', 'yellow', [-6.25, 0, -7], { size: [6.1, 7.2, 6.4], surf: 'yellow', parts: 1, seed: 3, clad: 'corr', color: '#f7b733', trim: CREAM, sash: '#c4532f', base: '#c4532f', baseH: 0.55, roof: 'flat', roofColor: '#c0604e', deck: 'tin', walls: [0.35, 0.3, 0.3, 0.3], bare: 'r',
  front: [[0.55, 0, 2.3, 2.45, 'roll', { col: TEAL }], [3.75, 0.12, 0.98, 2.2, 'door', { col: '#d8362c', surf: 'door', style: 'panel' }], [5.0, 1.0, 0.62, 1.15, 'win', { bars: 1, curtain: 2 }],
    [0.7, 3.9, 1, 1.55, 'win', { shut: TEAL, curtain: 1 }], [2.5, 3.9, 1, 1.55, 'win', { shut: TEAL, cat: 2, curtain: 9 }], [4.3, 3.9, 1, 1.55, 'win', { shut: TEAL, box: PINK, curtain: 0 }]],
  lines: [[3.1, { c: CREAM }]], cornice: { up: 0.36 }, awnings: [{ x: 0.35, y: 2.98, w: 2.7, deep: 1.15, drop: 0.5, surf: 'awning' }], left: [[1.2, 3.9, 0.9, 1.4], [4, 3.9, 0.9, 1.4], [2.4, 1, 0.9, 1.3, 'win', { bars: 1 }]] });
add('house', 'mural house', [-0.3, 0, -7], { size: [5.8, 8.6, 3.4], surf: 'mural', parts: 1, seed: 7, clad: 'plaster', color: '#f6dcc0', trim: '#c23a4e', sash: CREAM, roof: 'flat', roofColor: '#b05a63', deck: 'tile', walls: [0.45, 0.25, 0, 0.25],
  front: [[0.6, 5.55, 1.05, 1.6, 'win', { style: 'arch', curtain: 1 }], [2.4, 5.55, 1.05, 1.6, 'win', { style: 'arch', cat: 1, curtain: 9 }], [4.2, 5.55, 1.05, 1.6, 'win', { style: 'arch', curtain: 2, box: '#ffc24a' }]],
  back: [[2.3, 6.75, 0.95, 1.7, 'door', { col: TEAL, fan: 0, step: 0, drop: 0.1 }]], lines: [[5.06, { c: '#c23a4e' }]], cornice: { up: 0.46, k: 1.2 }, bare: 'r', left: [[1.2, 7.5, 0.6, 0.6, 'win', { style: 'bare' }]] });
add('mural', 'mural', [-3.2, 0, -7], { size: [5.8, 4.94, 0], pic: 'mural', surf: 'mural' });
add('house', 'mural back', [-0.3, 0, -10.4], { size: [5.8, 6.6, 3], corner: '', surf: 'mural', aim: 0, seed: 8, clad: 'plaster', color: '#efcdb4', trim: '#c23a4e', roof: 'flat', roofColor: '#c98a6a', deck: 'tile', walls: [0, 0.32, 0.32, 0.32], bare: 'flr', backWins: [[4.1, 2, 0.9, 1.3]] });
// the two walls of the painted stairs: the cat's tail comes round the corner, and across from it a very big ball bounces down
add('mural', 'tail wall', [2.6, 0, -7], { rot: 90, size: [6.4, 6.6, 0], pic: 'v_cola', surf: 'mural' });
add('mural', 'ball wall', [5, 0, -13.4], { rot: -90, size: [6.4, 6.3, 0], pic: 'v_bote', surf: 'blue' });
add('steps', 'painted stairs', [3.8, 0, -7], { size: [2.4, 3.4, 6.4], fill: 4, n: 20, surf: 'stairs', color: '#dcc7a8', split: 3, lean: 2, band: 2, cols: ['#f2552c', '#ffc24a', '#35b0a2', '#3f6fc4', '#e8447a', '#fff1d6'], rails: [[1.06, 0.92, '#ffc24a']] });
add('house', 'blue', [7.7, 0, -7], { size: [5.4, 6.3, 6.4], surf: 'blue', parts: 1, seed: 11, clad: 'corr', color: '#2f6fc9', trim: CREAM, sash: '#ffd56b', base: '#1f4a8f', baseH: 0.5, roof: 'flat', roofColor: '#4a6f9c', deck: 'tin', walls: [0.3, 0.2, 0.2, 0.3], bare: 'lr',
  front: [[0.45, 0.12, 0.98, 2.2, 'door', { col: GOLD, style: 'plank' }], [1.95, 0.95, 1.15, 1.5, 'win', { shut: '', curtain: 1 }], [0.5, 3.5, 1, 1.5, 'win', { shut: CREAM, curtain: 2 }], [2.2, 3.5, 1, 1.5, 'win', { shut: CREAM, curtain: 0 }]],
  lines: [[2.95, {}]], cornice: { up: 0.3 }, back: [[2.2, 3.52, 0.95, 2.0, 'door', { col: PINK, fan: 0, drop: 0.1 }], [0.7, 4.3, 0.9, 1.2]] });
add('house', 'ochre', [9, 0, -4], { foot: 0.2, rot: -90, size: [6, 7.4, 2.5], surf: 'ochre', parts: 1, seed: 13, clad: 'boards', color: '#dd8530', trim: CREAM, base: '#8f3b3f', baseH: 0.62, roof: 'flat', roofColor: '#a8503f', deck: 'tin', walls: [0.35, 0.3, 0.3, 0.3],
  front: [[0.7, 1, 1.2, 1.4, 'win', { style: 'hood', curtain: 1, lit: 1 }], [3.9, 0.12, 1, 2.2, 'door', { col: '#2f6f5a', style: 'glazed' }], [0.8, 3.9, 1, 1.6, 'win', { style: 'peak', curtain: 2 }], [2.6, 3.72, 1, 1.9, 'win', { style: 'peak', curtain: 9 }], [4.4, 3.9, 1, 1.6, 'win', { style: 'peak', curtain: 0 }]],
  right: [[0.8, 3.9, 0.9, 1.5], [0.8, 1, 0.9, 1.3]], lines: [[3.02, {}]], cornice: { up: 0.38 }, balconies: [{ x: 1.7, y: 3.6, w: 2.8, deep: 0.85, c: IRON }] });

// ---------- the pasaje: a lane above the square, and the chapel ----------
add('floor', 'pasaje', [1.15, 3.4, -13.4], { size: [20.9, 3.6, 4.1], surf: 'ground', color: '#c6ac8e', style: 'slab', tile: 2.05, sides: 'fr' });
add('wall', 'pasaje street wall', [-9.3, -0.15, -15.2], { rot: -90, size: [3.6, 3.54, 0.5], color: STONE, fill: 0.6, top: 0, surf: 'misc' });
add('bellgate', 'bell gate', [3.8, 3.4, -13.5], { size: [3.3, 5.1, 0.72] });
add('chapel', 'chapel', [3.8, 3.4, -17], { size: [5.4, 8, 7], color: '#fff1d6', trim: '#e9a13c', roofColor: BLUE, surf: 'misc' });
add('house', 'N1', [-6.6, 3.4, -17], { size: [5.4, 4.8, 6], foot: 3.6, seed: 21, clad: 'corr', color: '#35a08f', trim: CREAM, base: '#1f5f6a', roof: 'gable', rise: 1.7, roofColor: '#c0503f', front: [[0.6, 0.12, 0.95, 2.1, 'door', { col: PINK }], [2.2, 1, 1, 1.35, 'win', { shut: CREAM }], [4, 1, 0.9, 1.35]], left: [[1, 1.1, 1, 1.4], [3.4, 1.1, 1, 1.4], [1, -2.3, 1, 1.3]] });
add('house', 'N2', [-1.4, 3.4, -17.2], { size: [5, 6.4, 6], foot: 1, seed: 22, clad: 'plaster', color: '#e9788c', trim: CREAM, base: '#8f3f6a', roof: 'hip', rise: 1.6, roofColor: '#6a5a86', front: [[0.55, 1, 0.95, 1.35], [2.05, 0.12, 0.95, 2.1, 'door', { col: BLUE }], [3.5, 1, 0.95, 1.35, 'win', { box: GOLD }], [0.55, 3.7, 0.95, 1.35], [2.05, 3.55, 0.95, 1.7], [3.5, 3.7, 0.95, 1.35]], lines: [[3.0, {}]], balconies: [{ x: 1.6, y: 3.45, w: 1.85, deep: 0.7 }] });
add('house', 'N3', [9.1, 3.4, -17], { size: [5, 5.6, 6], foot: 1, seed: 23, clad: 'boards', color: '#f3c24f', trim: CREAM, base: '#c4532f', roof: 'peak', rise: 1.6, roofColor: '#3f6f7c', front: [[0.6, 1, 0.95, 1.35, 'win', { shut: TEAL }], [2.4, 0.12, 0.95, 2.1, 'door', { col: RED }], [3.75, 1, 0.8, 1.35], [0.9, 3.5, 0.95, 1.35], [3.1, 3.5, 0.95, 1.35]] });
add('crate', 'pasaje crate 1', [7.0, 3.4, -13.9], { size: [1.1, 0.95, 0.8], color: '#c4703e', shut: 1 });
add('crate', 'pasaje crate 2', [8.0, 3.4, -13.85], { size: [0.85, 1.55, 0.8], color: '#a9854e', shut: 1 });
add('pot', 'pasaje pot 1', [0.7, 3.4, -16.7], { size: [0.5, 1.0, 0.5], bloom: PINK, color: TEAL });
add('pot', 'pasaje pot 2', [6.9, 3.4, -16.7], { size: [0.5, 1.2, 0.5], bloom: GOLD, color: '#d9603c' });
add('bench', 'pasaje bench', [-1.4, 3.4, -13.75], { rot: 180, surf: 'misc', color: '#3f6fc4' });
add('lamp', 'pasaje lamp', [5.8, 3.4, -16.4], { aim: 0, rot: 90, scale: 0.86, one: 1 });
add('plank', 'pasaje planter', [10.9, 3.4, -13.8], { size: [1.2, 0.6, 0.5], color: '#2c6fb0', surf: 'plant' });
add('wash', 'pasaje washing', [-4.4, 6.3, -13.45], { from: [0, 0, 0], to: [-0.6, 0.6, -3.5], load: 'shirt,towel,pants', seed: 2 });

// ---------- footbridge and the stairs down on the far side ----------
add('bridge', 'bridge', [-12.85, 3.4, -14.5], { size: [7.1, 0.34, 1.9], color: '#e2402f' });
add('floor', 'bridge head', [-17, 3.4, -14.5], { size: [1.2, 3.55, 3.4], surf: 'ground', color: '#c9a07c', style: 'slab', side: STONE });
add('steps', 'west steps', [-17.0, 0, -8.1], { size: [1.14, 3.4, 6.4], fill: 4, n: 20, surf: 'stairs', color: '#dcc7a8', cols: ['#e8447a', '#fff1d6'], sides: 'r', wallDown: 3.6, wallUp: 0.5, wallColor: '#e9788c', wallT: 0.2 });

// ---------- things in the square ----------
add('box', 'ledge', [-0.8, 0, 2.6], { size: [4.4, 0.44, 0.62], surf: 'ledge', color: '#e8d2b4', cap: '#f6e4c4', bands: [['#35b0a2', 0.2, 0.1]] });
add('court', 'court', [-0.3, 0, -4.6], { size: [9.4, 0, 6.4] });
add('manhole', 'manhole', [5.7, 0, 2.6], {});
add('drumcup', 'trash', [1.33, 0, -6.02], { size: [0.54, 0.8, 0.54], color: '#ffcf3a', band: '#1d2358', surf: 'trash' });
add('lamp', 'lamp west', [-9, 0, 0.6], { rot: 90 });
add('lamp', 'lamp south', [-1.2, 0, 6.5], { rot: 90 });
add('lamp', 'lamp quay', [-3.4, -10.2, 34.5], { aim: 0,});
add('lamp', 'lamp street', [-9, -0.15, 18], { aim: 0, rot: 90 });
add('lamp', 'lamp landing', [5.8, -5.1, 18.2], { aim: 0, rot: 90 });
add('lamp', 'lamp street north', [-16, 0, -20], { aim: 0, rot: 0 });
for (const [id, x, y, z, o] of [['pole a', -9, 0, -5, { can: 1, bill: PINK }], ['pole b', -9, 0, 6.4, { bill: GOLD }], ['pole c', 8.72, 0, 6.4, {}], ['pole d', -16, 0, 12.7, { bill: SEA }], ['pole e', -16, 0, -13, { bill: '#fff1d6' }], ['pole f', -9.02, -0.15, -20, {}], ['pole g', -16, 0, 27, {}], ['pole h', -9.6, -0.15, 33, { can: 1 }], ['pole i', -16, 0, -33, {}]]) add('pole', id, [x, y, z], { ...o, surf: 'pole', rot: id === 'pole c' ? 0 : 90 });
add('barrier', 'barrier 1', [-8.62, 0, -3.6], { rot: 90 });
add('tree', 'street tree', [-16.75, 0, 5.4], { size: [4.4, 6.6, 4.4], seed: 3, surf: 'misc', aim: 0 });
add('palm', 'palm', [-7.9, 0, 4.3], { size: [1.3, 4.6, 1.3], seed: 4 });
add('bench', 'bench', [-5.6, 0, 5.6], { rot: 180 });
add('chair', 'chair 1', [-3.9, 0, -6.15], { rot: 18, color: '#fff1d6' });
add('chair', 'chair 2', [-5.0, 0, -5.9], { rot: -24, color: '#e8447a' });
add('box', 'table', [-4.45, 0, -6.25], { size: [0.42, 0.56, 0.42], color: '#c4703e', cap: '#35b0a2', surf: 'crate', aim: 0 });
add('crate', 'crate 1', [-8.55, 0, -6.4], { n: 2, rot: 6, cols: ['#d8432f', '#35b0a2'], full: '#ffc24a' });
add('crate', 'crate 2', [-7.88, 0, -6.45], { rot: -8, full: '#8fbf3f' });
add('pot', 'plant 1', [8.45, 0, -6.3], { size: [0.5, 1.05, 0.5], bloom: PINK });
add('pot', 'plant 2', [8.5, 0, -2], { size: [0.5, 0.95, 0.5], bloom: '#fff1d6', color: BLUE });
add('pot', 'plant 3', [2.25, 0, -6.6], { size: [0.4, 0.8, 0.4], agave: 1, color: '#ffc24a' });
add('boombox', 'boombox', [0.9, 0.44, 2.55], { rot: 12 });
add('ac', 'ac', [8.43, 3.07, -7], {});
add('meter', 'power box', [4.94, 1.35, -6.99], { size: [0.4, 0.5, 0.2] });
add('pipe', 'pipe yellow', [-3.28, 0, -7], { size: [0.1, 6.9, 0.1], color: '#c4532f', hopper: 1 });
add('pipe', 'pipe ochre', [9, 0, -1.15], { rot: -90, size: [0.1, 7, 0.1], color: '#8f3b3f', hopper: 1 });
add('sign', 'sign yellow', [-7.85, 2.86, -6.97], { size: [2.3, 0.0001, 0.02], pic: 'none' });
items.pop();
add('sign', 'sign bolas', [9, 3.32, -4.4], { rot: -90, size: [1.7, 0.42, 0.07], pic: 's_bolas', color: PINK, surf: 'ochre' });

// ---------- the east edge: a low wall, a garden, two ship's things to throw at ----------
add('box', 'east wall', [9.16, 0, 3], { size: [0.34, 0.7, 8], color: '#e8d2b4', cap: '#c23a4e', lip: 0.03, surf: 'misc' });
add('cat', 'cat', [9.12, 0.7, -0.72], { rot: -78, size: [0.3, 0.42, 0.3] });
add('cowl', 'ventilator', [8.2, 0, 1.0], { rot: -90 });
add('propeller', 'propeller', [8.42, 0, 3.9], { rot: -90, size: [1.9, 2.05, 0.6] });
for (const [i, z, y, d] of [[1, 3, -0.45, 4], [2, 7, -1.7, 4], [3, 11.5, -3.2, 4.5], [4, 16.6, -4.9, 5.1], [5, 22.4, -7.4, 5.8], [6, 28.3, -9.6, 5.9]]) add('box', 'garden ' + i, [10.39, y - 4, z - d / 2], { size: [2.42, 4, d], color: '#7a6a4a', mat: 'ground', cap: '#5f7040', surf: 'misc', skip: 'y' });
const blob = (n, x, y, z, w, d, r, seed, o = {}) => { const R = dice(seed); return Array.from({ length: n }, () => [+(x + R.in(-w, w)).toFixed(2), +(y + R.in(-0.1, 0.35)).toFixed(2), +(z + R.in(-d, d)).toFixed(2), +(r * R.in(0.7, 1.15)).toFixed(2), R() < 0.5 ? 1 : 0]); };
const DARK = '#3a4a2c', MOSS = '#7d7a34', bush = (id, x, y, z, w, h, d, seed, o = {}) => add('tree', id, [x, y, z], { style: 'bush', size: [w, h, d], color: DARK, color2: MOSS, seed, aim: 0, surf: 'misc', ...o });
bush('hedge 1', 10.4, -0.45, 0.9, 1.6, 0.8, 3.4, 5, { color2: PINK, share: 0.22 });
bush('hedge 2', 10.4, -1.7, 5.1, 1.6, 0.9, 3.4, 6);
bush('hedge 3', 10.4, -3.2, 9.3, 1.6, 0.8, 3.6, 7, { color2: '#c63f6a', share: 0.2 });
bush('hedge 4', 10.4, -4.9, 14, 1.6, 0.9, 4.2, 8);
bush('hedge 5', 10.4, -7.4, 19.5, 1.6, 0.9, 4.6, 9, { color2: PINK, share: 0.2 });
bush('hedge 6', 10.4, -9.6, 25.4, 1.7, 0.9, 4.6, 10);
bush('hedge bank', 11.0, 2.5, -10.2, 1.2, 0.8, 5, 12, { color2: PINK, share: 0.2 });
add('tree', 'cypress 2', [10.35, -1.8, 5.4], { style: 'cypress', size: [1.6, 5.6, 1.6], aim: 0, surf: 'misc' });
add('tree', 'cypress 3', [10.5, -4.9, 13], { style: 'cypress', size: [1.7, 5.2, 1.7], aim: 0, surf: 'misc' });
add('box', 'bank', [11.02, -3, -12.1], { size: [1.3, 5.6, 10], color: '#6a5a44', mat: 'ground', cap: '#3d4a32', surf: 'misc', aim: 0, skip: 'y' });
add('wall', 'garden wall', [9.31, -4.6, 3], { rot: 90, size: [8.2, 4.6, 0.3], color: '#e0b98c', fill: 0.35, top: 0, surf: 'misc' });
add('kerb', 'kerb north', [-9.41, 0, -7], { size: [0.34, 0.16, 38.95], color: '#d9c6ae', surf: 'ground' });
add('box', 'yard east', [18.8, -12.4, 21.2], { size: [15.4, 2.2, 14], color: '#8f7a72', mat: 'ground', surf: 'misc', aim: 0, skip: 'y' });
add('box', 'corner fill', [10.42, -5, -1.05], { size: [2.5, 4.9, 0.6], color: '#6a5a44', surf: 'misc', aim: 0 });
add('box', 'lane fill', [11.56, -5, -4], { size: [0.24, 7.4, 6.5], color: '#6a5a44', surf: 'misc', aim: 0 });
add('box', 'back lot', [2, -3, -24.7], { size: [21.6, 5.5, 4.4], color: '#5a4c44', cap: '#363d26', mat: 'ground', surf: 'misc', aim: 0 });
add('box', 'gutter', [1.4, -5.7, 13.65], { size: [4.2, 0.55, 0.8], color: '#a8605a', surf: 'misc', aim: 0, skip: 'y' });

// ---------- the south edge: railing, viewpoint, snack stand, slide ----------
add('rail', 'railing', [0, 0, 6.92], { size: [2, 1.02, 0], path: [[-9.15, 0, 0], [-0.62, 0, 0]], color: '#1f8a86', top: '#ffd56b' });
add('box', 'railing foot', [-4.95, -0.1, 6.95], { size: [8.7, 0.16, 0.24], color: '#d3b795', surf: 'ground' });
add('floor', 'deck', [2.7, 0, 13.4], { size: [6.6, 0.3, 6.4], surf: 'ground', color: '#c08a5e', style: 'plank', sides: 'flr', side: '#7a4c46' });
add('box', 'under deck', [2.7, -5.2, 9.885], { size: [6.44, 5.02, 5.87], color: '#c9694e', skip: 'yYZ', surf: 'misc' });
add('wall', 'deck wall', [2.7, -5.2, 13.3], { size: [6.44, 5.02, 0.5], color: '#d9966a', arches: 2, archH: 3.4, archY: 0.1, cols: ['#5a2f5e', '#5a2f5e'], top: 0, surf: 'misc' });
add('mural', 'cerros', [-0.53, -2.2, 7.6], { rot: -90, size: [5.2, 1.7, 0], pic: 's_cerros', surf: 'misc' });
add('wall', 'square south wall', [-4.9, -5.2, 7], { size: [8.8, 5.2, 0.5], color: '#e0b98c', fill: 0.35, top: 0 });
add('rail', 'deck rail', [0, 0, 0], { size: [2, 1.02, 0], path: [[-0.52, 0, 7.6], [-0.52, 0, 13.32], [5.92, 0, 13.32], [5.92, 0, 7.4]], color: '#1f8a86', top: '#ffd56b' });
add('kiosk', 'kiosk', [1.05, 0, 11], { rot: 90, menu: 1 });
add('slide', 'slide', [5.25, 0, 9.3], { rot: 180 });
add('sheets', 'washing', [-0.32, 0, 8.35], { rot: 90, size: [2.2, 2, 0.1] });
add('scope', 'telescope', [2.35, 0, 12.95]);
add('shipbell', "ship's bell", [3.7, 0, 13.02], { size: [1.1, 2.25, 0.2] });
add('drumcup', 'barrel', [5.5, 0, 8.2], { size: [0.6, 0.86, 0.6], surf: 'barrel' });
add('bigball', 'giant ball', [0.2, 3.5, 11]);
add('buoy', 'lifebuoy', [5.92, 0.55, 10.6], { rot: -90, size: [0.62, 0.62, 0.1] });
add('bunting', 'flags 2', [0, 0, 0], { from: [-9, 5.4, 6.4], to: [-3.2, 6.6, -6.9], sag: 1.1, n: 17 });

// ---------- sixty steps to the sea ----------
add('steps', 'sea steps 1', [7.6, -5.1, 16.6], { size: [2.6, 5.1, 9.6], n: 30, surf: 'steps', color: '#d6b998', cols: ['#2c6fb0', '#2c6fb0', '#35b0a2', '#35b0a2', '#8fe3cf', '#fff1d6'], sides: 'lr', wallColor: '#e8c9a0', wallUp: 0.5, wallDown: 3.2, wallT: 0.32, rails: [[0, 0.9, '#ffc24a']] });
add('floor', 'landing', [6.29, -5.1, 18.6], { size: [5.78, 3.6, 5.32], surf: 'ground', color: '#d9bd97', style: 'slab', tile: 2.6, sides: 'flr', side: STONE });
add('wall', 'fish wall', [8.97, -5.1, 17.6], { rot: -90, size: [2.0, 2.95, 0.35], color: '#e8c9a0', fill: 0, cap: '#c23a4e', surf: 'fish', capSurf: 'misc', back: 1 });
add('mural', 'fish', [8.967, -4.95, 16.62], { rot: -90, size: [1.96, 2.6, 0], pic: 'v_pez', surf: 'fish' });
add('gas', 'gas landing', [5.1, -5.1, 14.95], { n: 4 });
add('bench', 'landing seat', [4, -5.1, 17.2], { rot: 90, surf: 'seat', color: '#3f6fc4', size: [1.7, 0.86, 0.55] });
add('boat', 'boat landing', [4.9, -5.1, 15.95], { rot: 90, flip: 1, size: [1.35, 0.62, 2.9], lift: 0.42, color: '#ffc24a', band: '#e2402f', low: '#35b0a2' });
add('steps', 'sea steps 2', [7.6, -10.2, 28.2], { size: [2.6, 5.1, 9.6], n: 30, surf: 'steps', color: '#d6b998', cols: ['#e2402f', '#e2402f', '#ff7a59', '#ff7a59', '#ffc24a', '#fff1d6'], sides: 'lr', wallColor: '#e8c9a0', wallUp: 0.5, wallDown: 3.2, wallT: 0.32, rails: [[0, 0.9, '#ffc24a']] });
add('pot', 'landing pot', [8.4, -5.1, 18.2], { size: [0.5, 0.9, 0.5], agave: 1 });

// ---------- the roofs below ----------
const low = (id, x, y, z, w, d, h, color, roofColor, deck, front, o = {}) => add('house', id, [x, y - h, z], { size: [w, h, d], surf: 'roofs', aim: 0, clad: 'plaster', color, trim: CREAM, roof: 'flat', roofColor, deck, walls: [0.22, 0.12, 0, 0.12], foot: 1.5, front, seed: Math.abs(x * 7 + z), ...o });
low('roof A', -4.95, -2.6, 14, 8.7, 7, 2.5, '#8a4a40', '#6f4048', 'tin', [[0.7, 0, 3, 2.05, 'roll', { col: '#3a4a5e' }], [5.6, 0.05, 1, 1.95, 'door', { col: '#2a3a52', fan: 0, step: 0 }]], { clad: 'corr', trim: '#a8655a', pitch: 0.24 });
low('roof B', -2.95, -5.1, 20, 12.7, 6, 2.6, '#bf9c78', '#5f5560', 'tin', [[1, 0.05, 1, 1.95, 'door', { col: '#7a3a34', fan: 0, step: 0 }], [3.4, 0.9, 4.4, 1, 'win', { style: 'bare', curtain: 9 }], [9.4, 0, 2.6, 2.05, 'roll', { col: '#4a5f64' }]], { trim: '#d2b592', base: '#6d4a4a', baseH: 0.5 });
low('roof B3', 4.84, -5.7, 20, 2.88, 1.6, 2, '#6f4a48', '#5f4048', 'tin', [], { walls: [0, 0, 0, 0] });
low('roof C', -1.65, -7.7, 28.3, 15.3, 8.3, 2.5, '#33505a', '#54424e', 'tin', [[1, 0, 3.4, 2.1, 'roll', { col: '#a8503a' }], [5.6, 0, 3.4, 2.1, 'roll', { col: '#8a4436' }], [10.4, 0.05, 1, 1.95, 'door', { col: '#d0a864', fan: 0, step: 0 }], [12.4, 1, 2, 0.8, 'win', { style: 'bare', curtain: 9 }]], { clad: 'corr', trim: '#4a6a72', pitch: 0.26 });
add('wash', 'roof washing A', [0, 0, 0], { from: [-8.9, -0.9, 8.4], to: [-1.1, -0.8, 12.6], load: 'sheet,shirt,sheet,pants,towel,shirt', sag: 0.25, seed: 1 });
for (const [x, z] of [[-8.9, 8.4], [-1.1, 12.6]]) add('box', 'line post ' + x, [x, -2.6, z], { size: [0.08, 1.8, 0.08], color: '#8f6350', surf: 'misc', mat: 'prop', aim: 0 });
for (const [i, y, z, d] of [[1, -2.6, 14, 7], [2, -5.1, 20, 6], [3, -7.7, 28.3, 8.3]]) add('box', 'roof gutter ' + i, [-9.2, y - 5, z - d / 2], { size: [0.42, 5.07, d - 0.04], color: '#8f5f5a', surf: 'misc', aim: 0 });
add('tank', 'roof tank B', [-7.8, -5.1, 16], { size: [1.3, 2.1, 1.3], color: '#35b0a2' });
add('tank', 'roof tank C', [2.9, -7.7, 22.2], { size: [1.1, 1.8, 1.1], color: '#e8447a', leg: 0.5 });
add('house', 'roof hut A', [-4.4, -2.6, 9.3], { rot: 90, size: [1.3, 1.75, 1.5], surf: 'roofs', aim: 0, seed: 65, clad: 'boards', color: '#c98a5a', trim: CREAM, roof: 'shed', rise: 0.45, roofColor: '#8f4f4a', over: 0.12, front: [[0.25, 0.05, 0.8, 1.6, 'door', { col: TEAL, fan: 0, step: 0, style: 'plank' }]] });
add('house', 'roof hut B', [-2.4, -5.1, 17.4], { rot: 0, size: [1.3, 1.75, 1.5], surf: 'roofs', aim: 0, seed: 66, clad: 'boards', color: '#3f6f78', trim: CREAM, roof: 'shed', rise: 0.45, roofColor: '#8a4c40', over: 0.12, front: [[0.25, 0.05, 0.8, 1.6, 'door', { col: GOLD, fan: 0, step: 0, style: 'plank' }]] });
add('house', 'roof hut C', [-4.1, -7.7, 25], { rot: -90, size: [1.3, 1.75, 1.5], surf: 'roofs', aim: 0, seed: 67, clad: 'boards', color: '#b0504a', trim: CREAM, roof: 'shed', rise: 0.45, roofColor: '#38456a', over: 0.12, front: [[0.25, 0.05, 0.8, 1.6, 'door', { col: CREAM, fan: 0, step: 0, style: 'plank' }]] });
add('pot', 'roof pot 1', [-8.7, -2.6, 13.3], { size: [0.5, 0.95, 0.5], bloom: GOLD, aim: 0, surf: 'misc' });
add('pot', 'roof pot 2', [1.3, -5.1, 14.5], { size: [0.6, 1.1, 0.6], agave: 1, aim: 0, surf: 'misc', color: BLUE });
add('chair', 'roof chair', [-0.6, -5.1, 18.8], { rot: -20, color: '#ffc24a', aim: 0, surf: 'misc' });
add('antenna', 'antenna 1', [-8.6, -5.1, 19.2], { size: [0.9, 2, 0.4] });
add('antenna', 'antenna 2', [-3.4, -7.7, 21], { size: [0.9, 1.7, 0.4] });

// ---------- the quay ----------
add('floor', 'quay', [8.35, -10.2, 36], { size: [35.3, 4, 7.8], surf: 'quay', color: '#c6b194', style: 'slab', tile: 3.9, sides: 'flrb', side: '#8a7a86' });
add('box', 'quay edge', [8.35, -10.24, 35.86], { size: [35.3, 0.18, 0.3], color: '#ffc24a', surf: 'quay' });
add('wall', 'quay back wall', [16, -10.2, 28.3], { size: [18, 2.2, 0.5], color: STONE, fill: 0.7, surf: 'misc' });
items.pop();
add('wall', 'street sea wall', [-9.3, -12.6, 26.5], { rot: 90, size: [39, 12.44, 0.6], color: '#d9b48c', arches: 7, archH: 6.2, archY: 2.4, doors: 1, earth: 5, cols: ['#2f5f5a', '#34487a', '#7a3a50', '#94503a'], top: 0, surf: 'misc' });
add('wall', 'tunnel sea wall', [-9.25, -12.6, 52.3], { rot: 90, size: [12.7, 12.5, 0.6], color: '#d9b48c', fill: 0.4, earth: 5, top: 0, surf: 'misc', aim: 0 });
add('wall', 'street parapet', [-9.3, -0.16, 26.5], { rot: 90, size: [39, 0.98, 0.34], color: '#e8d2b4', fill: 0, cap: '#1f8a86', back: 1, surf: 'misc' });
add('house', 'caleta', [-6.5, -10.2, 31.4], { size: [4.2, 2.9, 2.6], surf: 'misc', seed: 31, clad: 'boards', color: '#2c6fb0', trim: CREAM, roof: 'shed', rise: 0.7, roofColor: '#e2602f', front: [[0.4, 0, 1.7, 2.0, 'roll', { col: '#8fd0ee' }], [2.7, 0.9, 1.1, 1, 'win', {}]], right: [[0.8, 0.9, 0.9, 1]] });
add('sign', 'sign caleta', [-6.5, -7.98, 31.44], { size: [3.7, 0.46, 0.06], pic: 'v_caleta', surf: 'misc' });
for (const [i, x] of [[1, -4], [2, 1], [3, 6], [4, 11], [5, 16], [6, 21]]) add('bollard', 'bollard ' + i, [x, -10.2, 35.3], {});
add('crate', 'quay crates 1', [-2.4, -10.2, 31.0], { n: 3, cols: ['#35b0a2', '#e2402f', '#3f6fc4'], size: [0.8, 0.45, 0.55] });
add('crate', 'quay crates 2', [-1.5, -10.2, 31.2], { n: 2, cols: ['#ffc24a', '#35b0a2'], size: [0.8, 0.45, 0.55], full: '#8fd0ee' });
add('crate', 'quay crates 3', [18.6, -10.2, 33.9], { n: 2, cols: ['#e2402f', '#3f6fc4'], size: [0.8, 0.45, 0.55] });
add('gas', 'quay gas', [-1.9, -10.2, 28.8], { n: 3 });
add('drumcup', 'quay drum', [10.2, -10.2, 31.6], { size: [0.6, 0.86, 0.6], color: '#e2602f', surf: 'misc', aim: 0 });
add('bush', 'nets', [3.4, -10.2, 31.4], { blobs: [[0, 0.15, 0, 0.5, 1], [0.6, 0.12, 0.2, 0.42, 1], [0.2, 0.42, 0.1, 0.36, 1]], color: '#f2752c', surf: 'misc' });
add('boat', 'boat quay', [12.4, -10.2, 32.6], { rot: 74, flip: 0, engine: 0, size: [1.7, 0.75, 4.4], color: '#8fe3cf', band: '#3f4bd1', low: '#e2402f', inside: '#ffd56b' });
add('container', 'container 1', [21.5, -10.2, 31.2], { rot: 90, color: '#d8432f', pic: 's_naviera' });
add('container', 'container 2', [21.2, -7.6, 31.3], { rot: 93, color: '#2c6fb0', pic: 's_naviera' });
add('container', 'container 3', [17.2, -10.2, 30.4], { rot: 90, size: [2.44, 2.6, 2.99], color: '#ffc24a' });
add('boat', 'luck boat 1', [3.4, -11.95, 40], { rot: 100, net: 1, size: [1.8, 0.95, 4.8] });
add('boat', 'luck boat 2', [-6, -11.95, 41], { rot: 74, color: '#e8447a', band: '#fff1d6', low: '#3f4bd1', size: [1.8, 0.95, 4.6] });
add('boat', 'boat 3', [13, -11.95, 41.5], { rot: 128, color: '#fff1d6', band: '#35b0a2', low: '#e2402f', size: [1.7, 0.9, 4.4] });
add('boat', 'boat 4', [20.5, -11.95, 47], { rot: 60, color: '#3f6fc4', band: '#ffc24a', low: '#e2402f', size: [2.4, 1.2, 6.6] });

// ---------- the funicular and the houses beside it ----------
add('track', 'track', [13.4, -10.2, 30], { size: [3.6, 19.33, 58] });
add('house', 'station low', [13.4, -10.19, 33.2], { rot: 0, size: [4.4, 3.8, 3.1], surf: 'misc', seed: 41, clad: 'boards', color: '#f2552c', trim: CREAM, roof: 'peak', rise: 1.3, roofColor: '#27466b', front: [[1.2, 0, 2, 2.4, 'arch', { col: '#5a2747', deep: 0.6 }]], left: [[1, 1, 1, 1.4]], right: [[1, 1, 1, 1.4]], bare: 'b' });
add('sign', 'sign station', [13.4, -7.35, 33.24], { size: [3.6, 0.6, 0.07], pic: 's_ascensor', surf: 'misc' });
add('house', 'station top', [13.4, 8.6, -27], { size: [6.4, 5, 5], foot: 6, surf: 'city', seed: 42, clad: 'boards', color: '#f2552c', trim: CREAM, roof: 'hip', rise: 1.8, roofColor: '#27466b', front: [[2.2, 0, 2, 2.8, 'arch', { col: '#5a2747', deep: 0.8 }], [0.5, 1, 1, 1.5], [4.9, 1, 1, 1.5]] });
const EAST = [[-20.5, 5.2, 6.6, 7.2, '#c9566a', 'corr', 'gable', '#5a5a86', TEAL], [-13.4, 3.2, 7, 7.6, '#e9a13c', 'boards', 'flat', '#a8503f', BLUE], [-6.2, 1, 7.2, 6.6, '#3f8f86', 'plaster', 'shed', '#c0604e', GOLD], [0.8, -1.3, 6.6, 8.2, '#e98a6a', 'corr', 'peak', '#4a5f8f', CREAM], [7.4, -3.6, 6.4, 7.4, '#4f63b8', 'boards', 'flat', '#8f4f6a', PINK], [14, -5.8, 6.6, 7.8, '#f3c95f', 'corr', 'hip', '#b0503f', TEAL], [20.8, -8.1, 6.8, 7, '#d95f86', 'plaster', 'gable', '#3f6f7c', BLUE]];
EAST.forEach(([z, y, w, h, color, clad, roof, roofColor, shut], i) => {
  const oct = i === 2;
  add('house', 'east ' + (i + 1), [16, y, z], { rot: -90, size: [w, h, 6.4], foot: 5, surf: 'city', aim: 0, seed: 50 + i, clad, color, trim: CREAM, roof, roofColor, base: ['', '#7c3a5e', '', '#a83f4e', '', '#c4532f', ''][i], cornice: roof === 'flat' ? { up: 0.42 } : undefined,
    front: oct ? [[0.7, 4.6, 0.95, 1.3], [3, 4.6, 0.95, 1.3], [5.4, 4.6, 0.95, 1.3]] : [[0.7, 0.1, 0.95, 2.2, 'door', { col: shut }], [2.5, 1, 1, 1.4, 'win', { shut: i % 2 ? shut : '' }], [4.7, 1, 1, 1.4, 'win', { box: i % 3 ? '' : GOLD }]],
    wins: oct ? [] : [[4, 3, 1, 1.45, { edge: 0.7, shut: i % 2 ? '' : shut, curtain: i % 4 }]], balconies: i % 3 === 0 ? [{ x: 0.4, y: 3.75, w: w - 0.9, deep: 0.8 }] : [], leftWins: [[h - 2.4, 2, 0.9, 1.3]], rightWins: [[h - 2.4, 2, 0.9, 1.3]] });
});
// the ground in the gaps between them. A ball that rolled in there used to fall out under the town
for (let i = 0; i < 6; i++) { const [a, b] = [EAST[i], EAST[i + 1]], z0 = a[0] + a[2] / 2, z1 = b[0] - b[2] / 2, y = b[1] + 0.9; add('box', 'east gap ' + (i + 1), [19.2, y - 9, (z0 + z1) / 2], { size: [6.36, 9, Math.max(0.1, z1 - z0) + 0.5], color: '#4a4034', mat: 'ground', surf: 'misc', aim: 0, skip: 'y' }); }
add('mural', 'octopus', [15.99, 1.15, -9.2], { rot: -90, size: [6.0, 3.3, 0], pic: 'v_pulpo', surf: 'city' });
for (let i = 0; i < 7; i++) add('box', 'path ' + i, [15.6, EAST[i][1] - 4, EAST[i][0]], { size: [0.8, 4, EAST[i][2] + 0.4], color: '#cdb394', cap: '#dcc7a8', surf: 'misc', skip: 'y', mat: 'ground' });

// ---------- across the street ----------
const W = (id, z0, z1, h, color, o) => add('house', id, [-17.6, -0.15, (z0 + z1) / 2], { rot: 90, size: [z0 - z1, h, 6.4], foot: 0.5, surf: 'across', trim: CREAM, seed: Math.abs(z0) + 60, ...o, color });
W('across panaderia', 5.2, -2.2, 6.9, '#f08a3c', { parts: 1, clad: 'plaster', base: '#a83f4e', baseH: 0.5, roof: 'flat', roofColor: '#a8503f', bare: 'lr', cornice: { up: 0.42 }, front2: [{ k: 'curve', h: 1.5, c: '#f08a3c', round: 1 }], lines: [[3.75, {}]],
  front: [[0.5, 0.15, 3.05, 2.55, 'roll', { col: '#5a6fc0', surf: 'shutter' }], [4.2, 0.15, 2.6, 2.55, 'roll', { col: '#d8432f' }], [0.8, 4.3, 1.05, 1.6, 'win', { style: 'arch', curtain: 1 }], [3.15, 4.15, 1.05, 1.75, 'win', { style: 'arch', curtain: 2 }], [5.5, 4.3, 1.05, 1.6, 'win', { style: 'arch', box: GOLD }]] });
W('across rebote', -2.2, -9.8, 5.9, '#3aa07f', { parts: 1, clad: 'plaster', roof: 'flat', roofColor: '#3f6f7c', bare: 'lr', cornice: { up: 0.4 }, lines: [[3.7, {}]], front: [[5.35, 0.15, 1.0, 2.2, 'door', { col: '#d8432f' }], [0.9, 4.1, 1, 1.35, 'win', { shut: CREAM }], [3.2, 4.1, 1, 1.35, 'win', { shut: CREAM, cat: 2, curtain: 9 }], [5.5, 4.1, 1, 1.35, 'win', { shut: CREAM }]] });
W('across brick', -9.8, -17.8, 8.6, '#c9566a', { parts: 1, clad: 'corr', base: '#5a3f6a', baseH: 0.6, roof: 'gable', rise: 1.6, roofColor: '#4a5f8f', bare: 'lr', lines: [[3.6, {}]], front: [[0.6, 4.3, 1.05, 1.6, 'win', { shut: GOLD }], [3.4, 4.3, 1.05, 1.6, 'win', { shut: GOLD }], [6.1, 4.3, 1.05, 1.6, 'win', { shut: GOLD }], [0.6, 6.7, 1.05, 1.4], [3.4, 6.7, 1.05, 1.4], [6.1, 6.7, 1.05, 1.4]] });
W('across bar', -17.8, -26.8, 6.4, '#4f63b8', { parts: 1, clad: 'boards', roof: 'flat', roofColor: '#5a5a86', bare: 'lr', cornice: { up: 0.4 }, base: '#2f3f7a', front: [[0.7, 0.15, 1, 2.3, 'door', { col: RED }], [2.4, 0.9, 2, 1.6, 'shop', {}], [5.6, 0.15, 2.4, 2.4, 'roll', { col: GOLD }]], wins: [[3.9, 4, 1, 1.5, { shut: '#ffd56b' }]] });
W('across hostal', -26.8, -36, 9.4, '#f3d9b0', { parts: 1, clad: 'plaster', base: '#1f8a86', roof: 'hip', rise: 1.8, roofColor: '#b0503f', bare: 'lr', front: [[1, 0.15, 1.1, 2.3, 'door', { col: TEAL }]], wins: [[1.1, 1, 1, 1.4], [3.9, 4, 1, 1.6, { shut: TEAL }], [6.8, 4, 1, 1.5, { shut: TEAL }]], balconies: [{ x: 1.5, y: 3.8, w: 6, deep: 0.85 }] });
W('across end N', -36, -46, 7, '#a8566f', { clad: 'corr', roof: 'shed', rise: 1, roofColor: '#4a5f7c', bare: 'lr', wins: [[1, 4, 1, 1.4], [4.2, 4, 1, 1.5]] });
W('across pelu', 12.6, 5.2, 8.8, '#7cc4b4', { parts: 1, clad: 'boards', base: '#c4532f', roof: 'peak', rise: 1.7, roofColor: '#8f4b55', bare: 'lr', lines: [[3.4, {}]], front: [[0.6, 0.15, 1, 2.3, 'door', { col: PINK }], [2.3, 0.85, 2.1, 1.65, 'shop', { goods: ['#e8447a', '#8fe3cf', '#ffd56b', '#fff1d6'] }], [5.3, 0.9, 1, 1.6]], wins: [[3.9, 3, 1.05, 1.6, { shut: '#c4532f' }], [6.4, 3, 1.05, 1.2]] });
W('across almacen', 21, 12.6, 10.4, '#e7b84a', { parts: 1, clad: 'plaster', base: '#1f5f6a', roof: 'flat', roofColor: '#8f5f5a', bare: 'lr', cornice: { up: 0.42 }, front: [[0.6, 0.15, 2.4, 2.5, 'roll', { col: SEA }], [3.5, 0.15, 1.05, 2.3, 'door', { col: '#1f5f6a' }], [5.2, 0.85, 2.3, 1.7, 'shop', {}]], wins: [[4, 3, 1.05, 1.5, { shut: '#1f5f6a' }]] });
W('across violet', 30, 21, 11.6, '#8a6fc0', { parts: 1, clad: 'corr', roof: 'gable', rise: 1.6, roofColor: '#c0503f', bare: 'lr', base: '#4a3f7a', front: [[1, 0.15, 1.05, 2.3, 'door', { col: GOLD }], [3.2, 1, 1.05, 1.5], [6.2, 1, 1.05, 1.5]], wins: [[4, 3, 1.05, 1.6, { shut: CREAM }], [6.7, 3, 1.05, 1.4, { shut: CREAM }]] });
W('across coral', 38, 30, 6.6, '#ef7d62', { parts: 1, clad: 'boards', roof: 'flat', roofColor: '#a8503f', bare: 'lr', cornice: { up: 0.42 }, front: [[0.7, 0.15, 2.4, 2.5, 'roll', { col: BLUE }], [4.3, 0.15, 1.05, 2.3, 'door', { col: BLUE }]], wins: [[3.9, 3, 1.05, 1.6, { box: '#fff1d6' }]] });
W('across end S', 46, 38, 7.6, '#4a9c8c', { clad: 'corr', roof: 'shed', rise: 1, roofColor: '#8f4b55', bare: 'lr', wins: [[1, 3, 1.05, 1.5], [4.2, 3, 1.05, 1.5]] });
add('mural', 'tag', [-17.68, 0.55, 4.45], { rot: 90, size: [2.7, 1.7, 0], pic: 'tagA', surf: 'shutter' });
add('mural', 'rebote', [-17.6, 0.35, -2.3], { rot: 90, size: [5.0, 2.3, 0], pic: 'throwup', surf: 'across' });
add('mural', 'whales', [-17.6, 0.3, -10.1], { rot: 90, size: [7.4, 2.9, 0], pic: 's_ballenas', surf: 'across' });
for (const [id, z, y, w, h, pic, c] of [['pan', 1.5, 3.24, 3.4, 0.7, 'v_pan', GOLD], ['relojes', -6.0, 3.2, 4.2, 0.62, 'v_relojes', CREAM], ['bar', -21.4, 3.0, 2.2, 0.8, 's_bar', '#1e1b45'], ['pelu', 9.1, 3.05, 2.8, 0.6, 's_pelu', CREAM], ['almacen', 16.6, 3.1, 4.6, 0.66, 's_mercado', SEA], ['hostal', -31.6, 3.2, 2, 0.9, 's_hostal', BLUE]]) add('sign', 'sign ' + id, [-17.6, y, z], { rot: 90, size: [w, h, 0.08], pic, color: c, surf: 'across' });
add('car', 'coupe', [-14.72, -0.15, -6.6], { size: [1.68, 1.32, 4.1], color: '#f2553a' });
add('car', 'second car', [-14.72, -0.15, 14.6], { rot: 180, size: [1.68, 1.32, 4.1], color: '#3b4a6e', stripe: '#c9b48a' });
add('car', 'third car', [-14.72, -0.15, 24.6], { size: [1.68, 1.32, 4.1], color: '#a9935f' });
for (const [id, x, z, y] of [['c1', -16.9, 11.2, 0], ['c2', -16.9, -19.4, 0], ['c3', -16.95, 22, 0]]) add('plank', 'street planter ' + id, [x, y, z], { rot: 90, size: [1.7, 0.6, 0.5], color: id === 'c2' ? BLUE : '#c4532f', surf: 'plant', aim: 0, bloom: id === 'c1' ? PINK : GOLD });
add('bench', 'street bench', [-17.1, 0, 18.6], { rot: 90, surf: 'misc', color: '#35b0a2' });
// ---------- what closes the street ----------
// Everything here stands wall to wall, and each piece is as high as a fence: PLACES.walk ends just behind it. The bus lane has its gate (life.js)
add('pipes', 'pipes', [-16.52, 0, -31.2], { size: [2, 1.9, 2.6] });
add('digger', 'digger', [-14.0, -0.15, -31.6], {});
add('worksign', 'works sign', [-15.0, -0.15, -26.6], { rot: 14 });
add('barrier', 'works barrier 1', [-13.1, -0.15, -26.3], { rot: -6, size: [1.6, 1.05, 0.55], stripe: '#f2552c' });
for (const [i, x, z] of [[1, -12.62, -27.4], [2, -12.6, -29.5]]) add('cone', 'cone ' + i, [x, -0.15, z], {});
add('lorry', 'lorry', [-15.05, -0.15, 36.05], { rot: 90, size: [2.05, 2.95, 5] });
add('stall', 'fruit stall', [-16.9, 0, 31.2], { rot: 90 });
add('crate', 'fruit crates 1', [-16.75, 0, 33.9], { rot: 84, n: 3, cols: ['#ffc24a', '#e8447a', '#35b0a2'], size: [0.8, 0.45, 0.55] });
add('crate', 'fruit crates 2', [-15.95, 0, 34.45], { rot: 100, n: 1, cols: ['#e2602f'], size: [0.8, 0.45, 0.55], full: '#ffd23f' });
for (const [i, z] of [[1, -32.3], [2, 37.1]]) add('box', 'gate post ' + i, [-12.62, 1.05, z], { size: [0.16, 2.4, 0.16], color: '#27466b', surf: 'gate', aim: 0, loose: true });

// ---------- the street north of the square, and both tunnels ----------
[[-20.6, -28.6, 7.6, '#e2a03c', 'boards', 'flat', '#8f4f6a'], [-28.6, -37, 6.4, '#c9606f', 'plaster', 'gable', '#4a5f8f'], [-37, -46, 8, '#5f9fae', 'corr', 'shed', '#a8503f']].forEach(([a, b, h, color, clad, roof, roofColor], i) => add('house', 'north ' + (i + 1), [-9.3, -0.15, (a + b) / 2], { rot: -90, size: [a - b, h, 6], foot: 0.5, surf: 'city', aim: 0, seed: 80 + i, clad, color, trim: CREAM, roof, roofColor, base: '#5a3f6a', bare: 'lr', cornice: roof === 'flat' ? { up: 0.4 } : undefined, front: [[0.8, 0.15, 1.05, 2.3, 'door', { col: [TEAL, GOLD, RED][i] }], [3, 1, 1.05, 1.5], [5.6, 1, 1.05, 1.5]], wins: [[4, 3, 1.05, 1.6, { shut: i ? '' : TEAL }]] }));
add('house', 'north 0', [-9.3, -0.15, -18.8], { rot: -90, size: [3.54, 3.5, 3], surf: 'city', aim: 0, seed: 84, clad: 'plaster', color: '#8f7fc0', trim: CREAM, roof: 'flat', roofColor: '#8f5f5a', bare: 'lrb', front: [[1.2, 0.15, 1.1, 2.3, 'door', { col: PINK }]] });
add('tunnel', 'tunnel north', [-12.55, -0.15, -46], { size: [8.4, 7.4, 12], hole: [6.1, 5.2], off: -0.9, pic: 'v_tunel', color: '#c9a98c' });
add('tunnel', 'tunnel south', [-12.55, -0.15, 46], { rot: 180, size: [8.4, 7.4, 12], hole: [6.1, 5.2], off: 0.9, pic: 'v_tunel', color: '#c9a98c' });
// a little smaller than the tunnel all round: its front used to lie in the same plane as the wall over the arch, and the two flickered through each other
for (const [i, z] of [[1, -52.1], [2, 52.1]]) add('box', 'tunnel hill ' + i, [-13.45, 5.6, z], { size: [8.3, 1.75, 11.6], color: '#5a4c44', cap: '#3d4a32', surf: 'city', mat: 'ground', aim: 0, skip: 'y' });

// ---------- wires ----------
const top = (x, z, y = 0, dy = 0.75) => [x, y + 7.8 - dy, z], cable = (id, a, b, sag, o = {}) => add('cable', 'wire ' + id, [0, 0, 0], { from: a, to: b, sag, ...o });
cable('a', top(-9, 6.4), top(-9, -5), 0.35, { n: 1 });
cable('b', top(-9, -5), top(-9.02, -20, -0.15), 0.5, { n: 1 });
cable('c', top(-16, 12.7), top(-16, -13), 0.8, { n: 2, gap: 0.8, across: 1 });
cable('i', top(-9, 6.4), top(-9.6, 33, -0.15), 0.9, { n: 1 });
cable('t1', [-11.3, 5.5, 46], [-11.3, 5.5, -46], 0.0, { n: 2, across: 1, r: 0.022, gap: 0.6 });

// The painter's second look. The mural, the stairs and the machine are the loud ones; everything round them is quieter, and
// no two neighbours have the same rhythm of trim and shutters.
const CALM = {
  yellow: { clad: 'plaster', color: '#d99f45', trim: '#edc988', sash: '#8f3f3b', base: '#8f4b3c', roofColor: '#8a4c48' }, 'mural house': { color: '#e6c6a4' }, 'mural back': { color: '#c9a184' },
  blue: { clad: 'plaster', color: '#2d5288', trim: '#9fb4cf', sash: '#e8c987', base: '#22365f' }, ochre: { color: '#b9713a', trim: '#dfa468', base: '#6f3440' }, chapel: { color: '#f0dcc0' },
  N1: { color: '#3f7a72', trim: '#6fa398' }, N2: { color: '#b56a72', trim: '#d9a094' }, N3: { color: '#c79a52', trim: '#e2c48c' },
  'across panaderia': { color: '#c0683f', trim: '#e6b98c' }, 'across rebote': { color: '#2f5f56', trim: '#4f8074' }, 'across brick': { color: '#7f4052', trim: '#a8606a' }, 'across bar': { color: '#38416e', trim: '#5a6694' },
  'across hostal': { color: '#cbb189', trim: '#e6d2ae' }, 'across end N': { color: '#6a4256', trim: '#8f6070' }, 'across pelu': { color: '#6f958a', trim: '#a5bfac' }, 'across almacen': { color: '#b98d46', trim: '#e0bc7c' },
  'across violet': { color: '#5f5284', trim: '#8274a4' }, 'across coral': { color: '#b0604e', trim: '#d08a70' }, 'across end S': { color: '#3f6a66', trim: '#5c8880' },
  'east 1': { color: '#8f4656', trim: '#b06a72' }, 'east 2': { color: '#b88448', trim: '#dcb27a' }, 'east 3': { color: '#33645f', trim: '#4f8078' }, 'east 4': { color: '#b9715a', trim: '#e0a488' }, 'east 5': { color: '#3b4a82', trim: '#5f70a4' }, 'east 6': { color: '#bd9c55', trim: '#e2c88c' }, 'east 7': { color: '#8a4f66', trim: '#ae7484' },
  'north 1': { color: '#a87c42', trim: '#cfa668' }, 'north 2': { color: '#8a4a56', trim: '#b0707a' }, 'north 3': { color: '#466f78', trim: '#6a929a' }, 'north 0': { color: '#6a5f8a', trim: '#8f84ac' },
  caleta: { color: '#2c4560', trim: '#5f7c90', roofColor: '#8a4c40' }, 'container 2': { color: '#34557c' }, 'container 3': { color: '#c69d50' }, 'sea steps 2': { cols: ['#d8563c', '#d8563c', '#e58a5e', '#e58a5e', '#edc98c', '#fff1d6'] },
}, NOSHUT = ['yellow', 'blue', 'across rebote', 'across pelu', 'across violet', 'east 2', 'east 4', 'N3', 'across hostal', 'east 6'];
const BARE = ['yellow', 'across brick', 'across bar', 'across violet', 'across end N', 'across end S', 'across coral', 'east 1', 'east 3', 'east 5', 'east 7', 'N1', 'N2', 'north 1', 'north 3', 'mural back', 'station low', 'ochre'];
// neighbours: every second house stands 8 mm further back, or the boards on their corners lie in one plane and flicker
const BACK = { 'across hostal': 0, 'across brick': 0, 'across panaderia': 0, 'across almacen': 0, 'across coral': 0, yellow: 2, 'north 2': 1 };
for (const it of items) {
  if (it.id in BACK) it.at = BACK[it.id] === 2 ? [it.at[0], it.at[1], it.at[2] - 0.008] : [it.at[0] + (BACK[it.id] ? 0.008 : -0.008), it.at[1], it.at[2]];
  if (it.id in CALM) Object.assign(it, CALM[it.id]);
  // half the houses have no frames round their windows: just a hole in a plain wall, and a sill
  if (BARE.includes(it.id)) for (const w of [...(it.front || []), ...(it.wins || []), ...(it.left || []), ...(it.right || []), ...(it.leftWins || []), ...(it.rightWins || [])]) { const o = w.find((q) => q && typeof q === 'object'), k = w.find((q) => typeof q === 'string'); if (k && k !== 'win') continue; if (o) o.style ||= 'bare', delete o.shut; else k ? w.push({ style: 'bare' }) : w.length > 4 ? w.push({ style: 'bare' }) : w.push(...(it.wins?.includes(w) || it.leftWins?.includes(w) || it.rightWins?.includes(w) ? [{ style: 'bare' }] : ['win', { style: 'bare' }])); }
  // the row across the street stands with its back to the sun: lighter walls, and somebody is home here and there
  if (it.id.startsWith('across ') && it.kind === 'house') {
    it.color = tone(it.color, 0.3), it.trim = tone(it.trim, 0.25);
    [...(it.front || []), ...(it.wins || [])].filter((w) => w[4] === undefined || w[4] === 'win' || typeof w[4] === 'object').forEach((w, i) => { if ((i * 5 + it.at[2] * 3 | 0) % 3 === 0) { const o = w.find((q) => q && typeof q === 'object'); if (o) o.lit = 1; else w.length > 4 ? w.push({ lit: 1 }) : w.push('win', { lit: 1 }); } });
  }
  if (NOSHUT.includes(it.id)) for (const w of [...(it.front || []), ...(it.wins || [])]) for (const o of w) if (o && typeof o === 'object') delete o.shut;
}

// ---------- the hills and the town on them ----------
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
/** where the shore is, going south, for every x */
const shore = (x) => (x < -9 ? 60 + ((-9 - x) / 62) ** 2 * 60 : x > 24 ? 37 + ((x - 24) / 70) ** 2 * 74 : 36);
const folds = (x, z) => { const a = Math.atan2(x, -z); return Math.sin(a * 7.3 + 0.6) * 0.5 + Math.sin(a * 13.1 + 2) * 0.24 + Math.sin(x * 0.05 + z * 0.04) * 0.2; };
function ground(x, z) {
  // cut away under everything that is built by hand
  if ((x > -21 && x < -7 /* the hill's own corners are 6 m apart: at -8 it still stood in the road */ && z > -59 /* and in the tunnel */ && z < 59) || (x > -9.5 && x < 20.5 && z > -21 && z < 40) || (x > 9 && x < 27 && z > 24 && z < 40)) return -14;
  const inland = shore(x) - z;
  if (inland < -4) return -14;
  const west = x < -9 ? 3.5 + Math.max(0, -22 - x) * 0.52 : 0, north = z < -20 ? 5 + (-22 - z) * 0.5 : 0, slope = -10.5 + (30 - z) / 3, east = x > 12 ? slope + Math.max(0, x - 21) * 0.5 : 0;
  let h = Math.max(x < -9 ? west : -99, z < -20 && x < 24 ? Math.max(north, x > 8 ? slope : -99) : -99, x > 12 ? east : -99);
  const d = Math.hypot(x, z);
  h += folds(x, z) * Math.min(14, d * 0.1) * smooth(26, 80, d);
  h = Math.min(h, 24 + 26 * smooth(50, 170, d) + folds(z, x) * 6);
  const cliff = smooth(-4, 13, inland + folds(x * 3, z * 2) * 3);
  return -14 + (h + 14) * cliff;
}
const S = 6, X0 = -194, Z0 = -188, NX = 66, NZ = 54, y = [];
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) y.push(Math.round(ground(X0 + i * S, Z0 + j * S) * 10));
add('hill', 'hills', [X0, 0, Z0], { zone: 'far', surf: 'city', size: [(NX - 1) * S, 0, (NZ - 1) * S], n: [NX, NZ], y, cut: -135 });
const at = (x, z) => { const u = (x - X0) / S, v = (z - Z0) / S, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, h = (a, b) => y[Math.min(NZ - 1, Math.max(0, b)) * NX + Math.min(NX - 1, Math.max(0, a))] / 10; return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
{
  const R = dice(77), list = [], trees = [], taken = [], WALLS = ['#d9785a', '#e2ae5c', '#d8c68e', '#d27f9c', '#a56c9c', '#5fa39a', '#7eaad2', '#7486cf', '#9a88cc', '#ecd8bc', '#c96a5e', '#92c2b4', '#e6ad8e', '#bcae92'], ROOFS = ['#7a4038', '#8a4c40', '#543848', '#38456a', '#434f60', '#5f4744', '#2f505a'];
  const free = (x, z, r) => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > (r + q) * 0.86);
  for (let r = 34, k = 0; r < 176; r += 7.2 + r * 0.045, k++)
    for (let a = -2.62 + (k % 2) * 0.03; a < 2.2; ) {
      const w = R.in(4.6, 8.4) * (1 + r / 500), x = Math.sin(a) * r * 1.06, z = -Math.cos(a) * r;
      a += (w + (R() < 0.13 ? R.in(4, 9) : R.in(0.1, 0.9))) / r;
      const inHand = (x > -25.5 && x < -8 && z > -60 && z < 60) || (x > -12 && x < 24.4 && z > -26.5 && z < 60) || (x > 9 && x < 18 && z > -34 && z < 0) || Math.abs(x) > 186 || z > 104;
      const g = at(x, z);
      if (inHand || g < -7 || !free(x, z, w / 2)) continue;
      const steep = Math.abs(at(x, z + 4) - at(x, z - 4)) + Math.abs(at(x + 4, z) - at(x - 4, z));
      if (steep > 13) continue;
      if (R() < 0.19) { for (let q = 0; q < 2; q++) trees.push([x + R.in(-2, 2), 0, z + R.in(-2, 2), R.in(2.2, 3.8), R.of(['r', 'p', 'c', 'm', 'p', 'c']), Math.round(R() * 99)]); taken.push([x, z, 2]); continue; }
      const F = R() < 0.28 ? 1 : R() < 0.75 ? 2 : 3, h = F * 2.6 + R.in(0.3, 0.9), d = R.in(4.6, 6.4), turn = (Math.atan2(-x, -z + 20) * 180) / Math.PI + R.in(-9, 9);
      list.push([x, g, z, turn, w, h, d, R.of(['gable', 'gable', 'peak', 'peak', 'hip', 'shed', 'flat', 'flat']), R.of(WALLS), R.of(ROOFS), Math.round(R() * 999)]);
      taken.push([x, z, w / 2]);
    }
  for (let i = 0; i < 900; i++) {
    const a = R.in(-2.75, 2.35), r = 30 + R() ** 0.8 * 150, x = Math.sin(a) * r * 1.06, z = -Math.cos(a) * r, g = at(x, z);
    if ((x > -25 && x < -8 && z > -60 && z < 60) || (x > -12 && x < 23.5 && z > -25 && z < 60) || g < -9 || !free(x, z, 1.4) || Math.abs(x) > 188) continue;
    trees.push([x, 0, z, R.in(1.3, 3), r < 60 && R() < 0.25 ? 'f' : R.of(['b', 'b', 'b', 'r', 'p', 'c', 'm']), i]);
    taken.push([x, z, 0.8]);
  }
  // the open slope over the harbour: thickets, thinning out towards the top
  for (let i = 0; i < 260; i++) {
    const x = 25.5 + R() ** 1.3 * 60, z = -20 + R() * 85, g = at(x, z);
    if (g < -9.5 || !free(x, z, 1.1)) continue;
    trees.push([x, 0, z, R.in(1.5, 3.2), R.of(['b', 'b', 'b', 'r', 'r', 'c', 'p']), i + 3000]);
    taken.push([x, z, 0.7]);
  }
  const round = (l) => l.map((q) => q.map((v) => (typeof v === 'number' ? +v.toFixed(1) : v)));
  // cut into sectors, so the camera draws only the side it looks at
  const sector = (x, z) => (Math.hypot(x, z) < 62 ? 'near ' : 'far ') + (x < -Math.abs(z) * 0.9 ? 'west' : x > Math.abs(z) * 0.9 ? 'east' : z < 0 ? 'north' : x < 0 ? 'southwest' : 'southeast');
  for (const [kind, l] of [['town', list], ['trees', trees.filter((q) => q[2] < Z0 + (NZ - 1) * S - 5 /* the hill ends there: past it they hung in the air */).map(([x, , z, ...o]) => [x, at(x, z), z, ...o])]]) {
    const G = {};
    for (const q of l) (G[sector(q[0], q[2])] ||= []).push(q);
    for (const [k, q] of Object.entries(G)) add(kind, `${kind} ${k}`, [0, 0, 0], { zone: 'far', surf: 'city', list: round(q) });
  }
  console.log(list.length, 'houses,', trees.length, 'trees');
}
// ---------- big dark trees, where the eye needs a rest ----------
for (const [i, x, z, w, h, style] of [[1, -4.6, -25.5, 8, 14, 'round'], [11, -6.6, -24.8, 2.6, 15, 'cypress'], [12, 4.4, -27.4, 7.4, 14.5, 'round'], [2, 0.8, -27.5, 6, 13.5, 'pine'], [3, 6.9, -27, 2.6, 14, 'cypress'], [4, 8.7, -26, 2.4, 11.5, 'cypress'], [5, -5.6, -28.4, 4.6, 11, 'round'], [6, -23.4, -8, 2.4, 13.5, 'cypress'], [7, -25.6, 2, 6, 13.5, 'round'], [8, -25.5, 16, 6, 12, 'pine'], [9, 27, -15, 4.6, 11, 'round'], [10, 24.6, 3, 5.4, 11.5, 'pine']]) add('tree', 'hill tree ' + i, [x, Math.max(1.5, at(x, z)) - 0.6, z], { size: [w, h, w], style, seed: i * 5, surf: 'city', aim: 0 });
for (const [i, z] of [[1, -48.5], [2, 48.5]]) for (const k of [0, 1, 2, 3]) add('tree', `tunnel tree ${i}${k}`, [-16.2 + k * 2.1, 7.2, z + (i === 1 ? -1 : 1) * (k % 2) * 2.6], { size: [3.8, 3.4 + (k % 3), 3.8], style: k === 1 ? 'pine' : 'round', seed: k + i * 9, surf: 'city', aim: 0 });

// ---------- the sea and what is out there ----------
add('sea', 'sea', [0, -11.9, 34], { zone: 'far', size: [1100, 0, 620], sun: [-0.6, 0.62] });
add('foam', 'foam', [0, -11.9, 0], { zone: 'far', path: [[-9.2, 45.5], [-9.2, 36.1], [26, 36.1], [30, 38]] });
add('ship', 'ship 1', [-120, -12.4, 250], { zone: 'far', rot: 12, size: [11, 24, 92], color: '#d8432f' });
add('ship', 'ship 2', [95, -12.4, 190], { zone: 'far', rot: 190, size: [11, 20, 66], color: '#2c6fb0', style: 'ferry' });
add('ship', 'ship 3', [30, -12.4, 390], { zone: 'far', rot: 170, size: [13, 26, 110], color: '#2f7f6a' });
for (const [i, x, z, r] of [[1, 118, 96, -40], [2, 136, 108, -40], [3, 152, 122, -40]]) add('crane', 'crane ' + i, [x, -10, z], { zone: 'far', rot: r });
add('lighthouse', 'lighthouse', [-86, at(-86, 100) - 1, 100], { zone: 'far', size: [6, 21, 6] });

const old = JSON.parse(fs.readFileSync(HERE('../../game/data/valparaiso.json'), 'utf8')), surf = {};
for (const [k, v] of Object.entries(old.surf)) surf[k] = v;
Object.assign(surf, { cowl: { label: "the ship's ventilator", mat: 'metal', call: true, risk: 3 }, propeller: { label: "the ship's propeller", mat: 'bell', call: true, risk: 2 }, boat: { label: 'a fishing boat', mat: 'wood', call: true, risk: 3 },
  digger: { label: 'the digger', mat: 'metal', call: true, risk: 2 }, 'digger.bucket': { label: "the digger's bucket", mat: 'metal', call: true, risk: 3 }, sand: { label: 'the sand', mat: 'cloth', call: true, risk: 2 }, pipes: { label: 'the big pipes', mat: 'plastic', call: true, risk: 2 },
  lorry: { label: 'the fruit lorry', mat: 'tin', call: true, risk: 2 }, stall: { label: 'the fruit stall', mat: 'wood', call: true, risk: 1 }, 'stall.roof': { label: 'the roof of the fruit stall', mat: 'cloth', call: true, risk: 2 }, 'stall.roof.edge': { label: 'the edge of the roof of the fruit stall', call: true }, 'stall.fruit': { label: 'the fruit', mat: 'plastic', call: true, risk: 2 } });
for (const [k, t] of [['yellow', 'the yellow house'], ['mural', 'the house with the mural'], ['blue', 'the blue house'], ['ochre', 'the ochre house'], ['across', 'a house across the street']]) surf[k + '.roof'] ||= { label: 'the roof of ' + t, call: false };
export const small = { id: 'valparaiso', name: 'Valparaíso', sky: 'gold', light: { sun: [-45, 26], haze: 0.7 }, spawn: { at: [1.55, 0, 0.7], yaw: Math.PI - 0.35 }, bounds: { x: [-17.2, 25.6], z: [-32, 36.8], sea: -11.9 }, bell: [3.8, 8.18, -13.62], coins: [[-6.2, 7.22, -9], [-0.3, 8.62, -8.4], [7.7, 6.32, -10], [10.2, 7.42, -4], [-12.85, 3.45, -14.5], [1.05, 2.56, 10.4], [-7, -2.59, 12], [-1, -5.09, 17], [4, -7.68, 27], [-0.3, 6.62, -12]], cats: [
  { at: [-9.3, 0.82, 27.5], yaw: -1.75, col: ['#ff9a45', '#fff1d6', '#c8452f'], collar: '#3f4bd1' } /* on the wall by the sea, with an eye on the fruit */,
  { at: [-14.6, 1.17, 15.0], yaw: 2.3, col: ['#9aa3c4', '#eef0fa', '#4e5580'], loaf: 1 } /* on a car that is still warm */,
  { at: [-3.3, -10.2, 32.7], yaw: 1.9, col: ['#40395f', '#fff6ea'], blaze: 1, socks: '#fff6ea', eye: '#9be36a' } /* waiting for the fish */,
  { at: [-13.1, 0.9, -26.3], yaw: 0.15, col: ['#fff1d6', '#fff8ea', '#ff9a45'], ear: '#ff9a45', tip: '#ff9a45', helmet: '#ffd84a' } /* on the barrier, in charge of the digger behind it */,
], gulls: [[-4, -9.6, 35.3], [11, -9.6, 35.3], [21, -9.6, 35.3], [-15.8, 2.9, 36.1]], flock: { n: 6, at: [12, 6, 66], r: 15 }, shade: [[-19, -11, -35], [17, 12.5, 39]], surf, items };
