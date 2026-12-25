// The café quarter as plain data: all its pieces, and the numbers a place needs. Pure, runs in node: tests/city-mexico.test.mjs walks through it.
import { piece } from '../kit/build.js';
import { farHouses, hills } from '../kit/ground.js';
import { HUE, dice, mix, tone } from '../kit/draw.js';
import { C, SKY } from './look.js';
import * as P from './plan.js';
import { HOUSES, deco } from './houses.js';
import { park, bed, streets, TREES, FALLS } from './park.js';
import { FOLK } from './people.js';
import * as S from './stands.js';
import { LANE, lane } from './lane.js';
import { patio, fila, roofs } from './patio.js';
const { round, PI, sin, cos } = Math,
  { G } = P,
  at = (id, draw, o) => piece(id, G[id].at, G[id].rot, (out) => draw(out, G[id].size), o),
  all = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, o);
/** the city behind the square: more strong colours, water tanks on the roofs, trees between them */
const beyond = (out) => {
  const K = [C.pink, C.aqua, C.yellow, C.terra, C.cream, C.blue, C.green, C.brick, C.ochre],
    H = [
      // [x, z, w, d, h, rot]
      [-13.6, -22.5, 5, 6, 7.6, 90], [13.8, -23.5, 5, 6, 8.6, 90], [-10.5, -28.5, 7, 7, 6.2, 90], [10.6, -29.5, 7, 7, 6.6, 90], [0, -33, 9, 6, 10.5, 0], [-8, -38, 8, 6, 9, 0], [9, -39, 8, 6, 12, 0],
      [-19, -12.5, 8, 7, 8.4, 45], [19.5, -13, 8, 7, 8.2, 45], [-19, -20.5, 8, 7, 10.5, 45], [21, -22, 8, 7, 11, 45],
      [21, 4, 8, 8, 5.6, 0], [22, -6, 8, 8, 6.4, 0], [30, 9, 8, 8, 7, 0], [31, -3, 8, 8, 7.4, 0],
      [16.5, 14, 7, 7, 5.6, 45], [9.6, 23.5, 7, 9, 7.4, 90], [-9.6, 24, 7, 9, 8.4, 90], [-15.5, 14.5, 8, 7, 9, 45], [0.5, 36, 10, 6, 8.8, 0], [9.6, 32, 7, 8, 9.4, 90], [-9.8, 32.5, 7, 8, 7, 90],
      [-29, 1, 7, 9, 7.6, 0], [-29.5, -9.5, 8, 8, 9.4, 0], [-29, 11, 8, 8, 9, 0], [-20, 9.5, 8, 7, 6.4, 0],
    ]; // prettier-ignore
  farHouses(out, H.map(([x, z, w, d, h, r], i) => [x, z, w, d, h, r, tone(K[(i * 4) % 9], 0.06), { trim: i % 3 ? C.stone : HUE.cream }])); // prettier-ignore
  // and on it goes, row behind row, down to the hills: from the roofs one sees over the first houses
  const far = dice(12);
  for (const [R, n, k] of [[49, 24, 0.12], [63, 30, 0.24], [80, 36, 0.36], [101, 42, 0.48]]) // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = ((i + far() * 0.5) / n) * 2 * PI,
        q = R + (far() - 0.5) * 8,
        [w, d, h] = [8 + far() * 5, 7 + far() * 4, 4.4 + far() * 3 + R * 0.012],
        c = mix(tone(K[(i * 4 + R) % 9], 0.1), '#93b0c4', k);
      out.in(cos(a) * q, 0, sin(a) * q, PI / 2 - a + (far() - 0.5) * 0.5, (o) => {
        o.box([0, h / 2, 0], [w, h, d], { m: 'wall', c, cap: mix(C.stone, '#93b0c4', k), s: null, skip: 'y' });
        if (i % 3 === 0) o.box([w * 0.2, h + 0.6, 0], [1.4, 1.2, 1.2], { m: 'wall', c: mix(C.stone2, '#93b0c4', k), s: null }); // prettier-ignore
      });
      if (i % 4 === 0) out.plant({ kind: 'bush', at: [cos(a + 0.09) * (q - 5), 3.4, sin(a + 0.09) * (q - 5)], size: [6, 5, 6], color: mix(i % 8 ? '#7fa04e' : C.jaca, '#93b0c4', k), color2: mix(i % 8 ? '#a6bf5e' : C.jaca2, '#93b0c4', k), share: 0.5, seed: i + R, dab: 0.9, far: 1 }); // prettier-ignore
    }
  const r = dice(4);
  H.forEach(([x, z, , , h], i) => {
    if (i % 2) return;
    const u = x + (r() - 0.5) * 3,
      v = z + (r() - 0.5) * 3;
    out.box([u, h + 0.5, v], [1.0, 0.8, 1.0], { m: 'wall', c: C.stone2, s: null });
    out.lathe([u, h + 0.9, v], [[0.55, 0], [0.55, 0.9], [0.25, 1.15], [0, 1.2]], { m: 'wall', c: i % 4 ? '#6f7fa8' : '#e0cfc0', s: null, seg: 12 }); // prettier-ignore
  });
  // treetops over the roofs
  for (const [x, z, y, R, c] of [[-15, -17, 9, 3, 0], [15.5, -18, 9, 3, 1], [17.5, 10, 7, 2.8, 1], [17, -9, 7, 2.6, 0], [-26, 6, 8.4, 3, 1], [-25, -6, 8, 2.8, 0], [-15, 10, 8, 2.4, 1], [6.8, 28, 6, 3, 0], [-6.8, 29, 6.4, 3, 1], [-5, -26, 6.4, 3, 1], [5.4, -27, 6.6, 3, 0]]) // prettier-ignore
    out.plant({ kind: 'bush', at: [x, y - R * 0.6, z], size: [R * 2, R * 1.3, R * 2], color: ['#7fa04e', C.jaca][c], color2: ['#a6bf5e', C.jaca2][c], share: 0.5, seed: round(x * 3 + 90), dab: 0.7, far: 1 }); // prettier-ignore
};
/** two mountains one can see on a clear morning after rain: one like a cone, one like somebody asleep. Snow on both */
const volcanoes = (out) => {
  const M = (a, R, w, pts, c, c2, snow) => {
    // a: where on the horizon, from +x towards +z. pts: [along, height, snow from]
    const p = (u, y, r = R) => [Math.cos(a) * r - Math.sin(a) * u * w, y, Math.sin(a) * r + Math.cos(a) * u * w],
      F = (q, k, r) => out.poly(q.map(([u, y]) => p(u, y, r)), { m: 'glow', c: k, s: null, two: 1 }); // prettier-ignore
    for (let i = 0; i < pts.length - 1; i++) {
      const [A, B] = [pts[i], pts[i + 1]];
      F(
        [
          [A[0], -8],
          [B[0], -8],
          [B[0], B[1]],
          [A[0], A[1]],
        ],
        i < pts.length / 2 ? c : c2,
      );
      if (snow[i]) F([[A[0], A[1] - snow[i][0]], [B[0], B[1] - snow[i][1]], [B[0], B[1]], [A[0], A[1]]], i < pts.length / 2 ? '#ffffff' : '#dfe6f6', R - 1); // prettier-ignore
    }
  };
  M(0.03, 170, 1, [[-62, 4], [-34, 17], [-16, 32], [-7, 42], [6, 42.5], [17, 30], [36, 15], [66, 4]], '#8fa9d6', '#7f97c8', [0, [0, 5], [7, 11], [13, 9], [10, 0]]); // prettier-ignore
  M(-0.52, 176, 1, [[-70, 4], [-46, 20], [-37, 27], [-29, 24], [-16, 33], [-4, 35], [8, 29], [22, 31], [34, 22], [52, 13], [72, 4]], '#9fb6de', '#8ea6d3', [0, [0, 6], [6, 5], [4, 9], [9, 11], [10, 7], [7, 8], [8, 0]]); // prettier-ignore
};
export const CITY = {
  id: 'mexico',
  sky: SKY,
  arena: 'hill',
  bowl: P.BOWL_AT,
  room: P.ROOM,
  box: P.BOX,
  edge: P.EDGE,
  spawn: P.SPAWN,
  doors: P.DOORS,
  seats: P.SEATS,
  folk: FOLK,
  stands: P.STANDS,
  paths: P.PATHS,
  stand: P.STAND,
  hide: P.HIDE,
  heroAt: P.HERO_AT,
  falls: FALLS,
  items: [
    all('streets', streets),
    all('park', park),
    ...[0, 1, 2, 3].map((k) => all('bed ' + k, (out) => bed(out, k))),
    ...Object.entries(HOUSES).map(([id, f]) => at(id, f)),
    at('deco', deco),
    ...Object.entries(LANE).map(([id, f]) => at(id, f)),
    all('lane', lane),
    at('flores', S.flores),
    at('juguetes', S.juguetes),
    at('camotes', S.camotes),
    at('bus', S.bus),
    all('tables', S.tables),
    all('pavement', S.pavement),
    piece('avioncito', [1.6, 0, 13.0], 0, S.avioncito),
    all('crates', S.crates),
    piece('barrera', [6.0, 0, -10.55], 0, S.barrera),
    all('patio', patio),
    at('fila', fila),
    all('roofs', roofs),
    ...TREES,
    all('beyond', beyond, { cell: 'far' }),
    all('far away', (out) => (volcanoes(out), hills(out, [[150, 13, '#a3b9dc', 2], [120, 8, '#93b0c4', 5]])), { cell: 'far' }), // prettier-ignore
  ],
};
