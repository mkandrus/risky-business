// The land round Valparaíso, as in the small town, cut away under the bigger one: the hills, the houses and trees on them, the sea, the ships.
import { dice } from '../../game/js/map/shape.js';
const { abs } = Math;
export function landscape(add) {
  // ---------- the hills and the town on them ----------
  const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  /** where the shore is, going south, for every x */
  const shore = (x) => (x < -9 ? 60 + ((-9 - x) / 62) ** 2 * 60 : x > 24 ? 37 + ((x - 24) / 70) ** 2 * 74 : 36);
  const folds = (x, z) => { const a = Math.atan2(x, -z); return Math.sin(a * 7.3 + 0.6) * 0.5 + Math.sin(a * 13.1 + 2) * 0.24 + Math.sin(x * 0.05 + z * 0.04) * 0.2; };
  function ground(x, z, behind = 0) {
    // cut away under everything that is built by hand
    // the hill's own corners are 6 m apart
    if ((x > -30.5 && x < -7 && z > -40 && z < 59) || (x > -21 && x < -7 && abs(z) < 59) || (x > -9.5 && x < 33 && z > (behind || -27) && z < 40)) return -14;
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
  // the ground goes on behind the last houses in the north and ends under them, so that a ball thrown over them lands. The houses and trees on the hill are placed by the old corners, or all of them would move
  const lies = y.map((v, k) => { const x = X0 + (k % NX) * S, z = Z0 + Math.floor(k / NX) * S; return x < -7 || x > 33 || v > -140 ? v : z === -26 ? Math.round(ground(x, z, -25) * 10) : z === -20 ? 10 : x === 28 && z === 28 ? -60 : x === 28 && z === 34 ? -95 : v; }); // the last two: beside the containers one looked into nothing
  add('hill', 'hills', [X0, 0, Z0], { zone: 'far', surf: 'city', size: [(NX - 1) * S, 0, (NZ - 1) * S], n: [NX, NZ], y: lies, cut: -135 });
  const at = (x, z) => { const u = (x - X0) / S, v = (z - Z0) / S, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, h = (a, b) => y[Math.min(NZ - 1, Math.max(0, b)) * NX + Math.min(NX - 1, Math.max(0, a))] / 10; return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
  {
    const R = dice(77), list = [], trees = [], taken = [], WALLS = ['#d9785a', '#e2ae5c', '#d8c68e', '#d27f9c', '#a56c9c', '#5fa39a', '#7eaad2', '#7486cf', '#9a88cc', '#ecd8bc', '#c96a5e', '#92c2b4', '#e6ad8e', '#bcae92'], ROOFS = ['#7a4038', '#8a4c40', '#543848', '#38456a', '#434f60', '#5f4744', '#2f505a'];
    const free = (x, z, r) => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > (r + q) * 0.86);
    for (let r = 34, k = 0; r < 176; r += 7.2 + r * 0.045, k++)
      for (let a = -2.62 + (k % 2) * 0.03; a < 2.2; ) {
        const w = R.in(4.6, 8.4) * (1 + r / 500), x = Math.sin(a) * r * 1.06, z = -Math.cos(a) * r;
        a += (w + (R() < 0.13 ? R.in(4, 9) : R.in(0.1, 0.9))) / r;
        const inHand = (x > -35 && x < -8 && z > -60 && z < 60) || (x > -12 && x < 37 && z > -29 && z < 60) || (x > -12 && x < 11 && z > -48 && z < 0) || (x > 9 && x < 18 && z > -34 && z < 0) || Math.abs(x) > 186 || z > 104;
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
      if ((x > -33 && x < -8 && z > -60 && z < 60) || (x > -12 && x < 35 && z > -26 && z < 60) || (x > -12 && x < 9 && z > -46 && z < 0) || g < -9 || !free(x, z, 1.4) || Math.abs(x) > 188) continue;
      trees.push([x, 0, z, R.in(1.3, 3), r < 60 && R() < 0.25 ? 'f' : R.of(['b', 'b', 'b', 'r', 'p', 'c', 'm']), i]);
      taken.push([x, z, 0.8]);
    }
    // the open slope over the harbour: thickets, thinning out towards the top
    for (let i = 0; i < 260; i++) {
      const x = 35 + R() ** 1.3 * 55, z = -20 + R() * 85, g = at(x, z);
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
  for (const [i, x, z, w, h, style] of [[1, -1.4, -28, 4.4, 16, 'round'], [2, 9.6, -27.2, 3.6, 17, 'pine'], [3, 11.0, -25.2, 2.4, 15, 'cypress'], [4, -34.5, -8, 6, 14, 'round'], [5, -34, 4, 2.6, 15, 'cypress'], [6, -35, 16, 6, 14, 'pine'], [7, 36, -10, 6, 12, 'round'], [8, 35.4, 1, 2.4, 13, 'cypress'], [9, 36.5, 10, 5.6, 12, 'pine']]) add('tree', 'hill tree ' + i, [x, Math.max(1.5, at(x, z)) - 0.6, z], { size: [w, h, w], style, seed: i * 5, surf: 'city', aim: 0 });
  for (const [i, z] of [[1, -48.5], [2, 48.5]]) for (const k of [0, 1, 2, 3]) add('tree', `tunnel tree ${i}${k}`, [-16.2 + k * 2.1, 7.2, z + (i === 1 ? -1 : 1) * (k % 2) * 2.6], { far: 1, dab: 1.1, size: [3.8, 3.4 + (k % 3), 3.8], style: k === 1 ? 'pine' : 'round', seed: k + i * 9, surf: 'city', aim: 0 });

  // ---------- the sea and what is out there ----------
  add('sea', 'sea', [0, -11.9, 34], { zone: 'far', size: [1100, 0, 620], sun: [-0.6, 0.62] });
  add('foam', 'foam', [0, -11.9, 0], { zone: 'far', path: [[-9.2, 45.5], [-9.2, 36.5], [25.1, 36.5], [30, 38]] });
  add('ship', 'ship 1', [-120, -12.4, 250], { zone: 'far', rot: 12, size: [11, 24, 92], color: '#d8432f' });
  add('ship', 'ship 2', [95, -12.4, 190], { zone: 'far', rot: 190, size: [11, 20, 66], color: '#2c6fb0', style: 'ferry' });
  add('ship', 'ship 3', [30, -12.4, 390], { zone: 'far', rot: 170, size: [13, 26, 110], color: '#2f7f6a' });
  for (const [i, x, z, r] of [[1, 118, 96, -40], [2, 136, 108, -40], [3, 152, 122, -40]]) add('crane', 'crane ' + i, [x, -10, z], { zone: 'far', rot: r });
  add('lighthouse', 'lighthouse', [-86, at(-86, 100) - 1, 100], { zone: 'far', size: [6, 21, 6] });
}
