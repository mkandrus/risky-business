// Is the painted map whole? Eyes: from every place a player can stand, no look may end in nothing or on the back of something.
// Balls: thousands thrown everywhere, none may leave through a wall or a floor. Walkers: hundreds with random feet, none may fall out or get stuck.
//   node assets-src/map.test.mjs [valparaiso] [-v]
//   SEED=2      other dice. Every part, and in it every ball, group of walkers and place to look from, has dice of its own: a change in one part
//               cannot change what another one tries, and anything that goes wrong can be played again by its number:
//   ONLY=balls SEED=2 ONE=4711      only that ball (or group of walkers), with its whole way printed
import { Physics, newBall, DT } from '../game/js/physics.js';
import { Sim } from '../game/js/sim/sim.js';
import { BTN, pack } from '../game/js/sim/input.js';
import { MOVE } from '../game/js/sim/state.js';
import { PLACES } from '../game/js/places.js';
import { solve } from '../game/js/shots.js';
import { FAIR, inView, openness, rating, shortlist, twist, whole } from '../game/js/dares.js';
import { handHigh } from '../game/js/sim/throw.js';
import { readPlace } from './mapfile.mjs';
import { nameless } from '../game/js/map/names.js';
const loud = process.argv.includes('-v'), name = process.argv[2] && process.argv[2][0] !== '-' ? process.argv[2] : 'valparaiso', only = process.env.ONLY;
let bad = 0, seed = 11;
const SEED = +process.env.SEED || 1, ONE = process.env.ONE ? +process.env.ONE : null;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** take up the dice of one part, and of one thing in it */
const deal = (part, i = 0) => { seed = 2166136261; for (const c of `${part} ${SEED} ${i}`) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619); rnd(); };
const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n, x); };
const place = await readPlace(name), cf = PLACES[name], walls = new Physics(place, cf) /* without anything that moves */, ph = new Physics(place, cf), poses = place.life(ph);
/* everywhere feet can get to from the spawn: walk, climb up to 3.1 m (a jump and then a mantle), drop any height, jump a gap of up to 3.4 m */
let been = null;
function reach() {
  if (been) return been;
  const G = 0.75, seen = new Map(), key = (i, j, y) => `${i},${j},${Math.round(y / 0.6)}`, out = [], open = [], free = (x, y, z) => ph.near(x, y + 0.75, z, 0, 'crew').d > 0.22 && ph.near(x, y + 1.3, z, 0, 'crew').d > 0.2;
  const put = (i, j, y) => { const x = i * G, z = j * G, q = { x, y, z }; cf.walk?.(q); if (Math.abs(q.x - x) + Math.abs(q.z - z) > 0.01 || y < cf.seaY + 0.15 || !free(x, y, z)) return; for (const d of [-0.3, 0, 0.3]) if (seen.has(key(i, j, y + d))) return; seen.set(key(i, j, y), 1); open.push([i, j, y]); out.push([x, y, z]); };
  const [sx, , sz] = cf.respawn; put(Math.round(sx / G), Math.round(sz / G), ph.ground(sx, 1.5, sz, 0, 'crew'));
  while (open.length) { const [i, j, y] = open.pop(), x = i * G, z = j * G; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const far of [1, 2, 4]) for (const up of far === 1 ? [0.45, 2.3, 3.1] : [0.8]) {
    /* over the top at that height, and nothing in the way of the body up there */
    const h = up > 1 ? up + 0.75 : 1.1, L = far * G; if (up > 1 && ph.ray(x, y + 0.7, z, 0, 1, 0, up + 0.9, 0, 0.05, 'crew') < up + 0.6) continue; if (ph.ray(x, y + h, z, di, 0, dj, L, 0, 0.12, 'crew') < L - 0.01) continue; const g = ph.ground(x + di * L, y + h, z + dj * L, 0, 'crew'); if (g - y <= up + 0.05) put(i + di * far, j + dj * far, g); } }
  return (been = out);
}
const round = (l, k = 1) => l.map((v) => v.toFixed(k)).join(', ');
const group = (L, q = 3) => { const G = new Map(); for (const b of L) { const k = b.what + ' ' + b.p.map((v) => Math.round(v / q) * q).join(); (G.get(k) || G.set(k, { ...b, n: 0 }).get(k)).n++; } return [...G.values()].sort((a, b) => b.n - a.n).slice(0, 30); };
// ---- every triangle that is drawn, in a grid ----
const tris = [], own = [];
for (const o of place.outs) for (const [k, g] of Object.entries(o.geo)) { if (/mark|pic/.test(k)) continue; for (let i = 0; i < g.i.length; i += 3) { const a = g.i[i] * 3, b = g.i[i + 1] * 3, c = g.i[i + 2] * 3, P = g.p; tris.push(P[a], P[a + 1], P[a + 2], P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2], P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]); own.push(o.item.id + ' (' + k + ')'); } }
const T = new Float64Array(tris), N = own.length;
/* two grids, a fine one for the town and a coarse one for the hills and the sea */
class Grid { constructor(s, lo, hi, take) { this.s = s; this.lo = lo; this.n = lo.map((v, i) => Math.ceil((hi[i] - v) / s)); this.c = new Map(); for (let t = 0; t < N; t++) { const q = t * 9, B = [0, 1, 2].map((k) => { const a = T[q + k], b = a + T[q + 3 + k], c = a + T[q + 6 + k]; return [Math.min(a, b, c), Math.max(a, b, c)]; }); const big = Math.max(...B.map(([a, b]) => b - a)); if (!take(big)) continue; const r = B.map(([a, b], k) => [Math.max(0, Math.floor((a - lo[k]) / s - 1e-6)), Math.min(this.n[k] - 1, Math.floor((b - lo[k]) / s + 1e-6))]); for (let x = r[0][0]; x <= r[0][1]; x++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let z = r[2][0]; z <= r[2][1]; z++) { const k = (x * 512 + y) * 512 + z; (this.c.get(k) || this.c.set(k, []).get(k)).push(t); } } }
  ray(o, d, best) {
    const { s, lo, n } = this, g = [0, 0, 0], st = [0, 0, 0], tm = [0, 0, 0], td = [0, 0, 0];
    for (let i = 0; i < 3; i++) { g[i] = Math.floor((o[i] - lo[i]) / s); st[i] = d[i] > 0 ? 1 : -1; const v = Math.abs(d[i]) < 1e-9 ? 1e-9 * st[i] : d[i]; tm[i] = (lo[i] + (g[i] + (v > 0 ? 1 : 0)) * s - o[i]) / v; td[i] = s / Math.abs(v); }
    for (let k = 0; k < 900; k++) {
      const x = g[0], y = g[1], z = g[2]; if ((x < 0 && st[0] < 0) || (y < 0 && st[1] < 0) || (z < 0 && st[2] < 0) || (x >= n[0] && st[0] > 0) || (y >= n[1] && st[1] > 0) || (z >= n[2] && st[2] > 0)) break;
      if (x >= 0 && y >= 0 && z >= 0 && x < n[0] && y < n[1] && z < n[2]) { const l = this.c.get((x * 512 + y) * 512 + z); if (l) for (let i = 0; i < l.length; i++) cross(o, d, l[i], best); }
      const a = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2; if (best.t < tm[a]) break; g[a] += st[a]; tm[a] += td[a];
    }
    return best;
  }
}
/* nearest front and nearest back */
function cross(o, d, t, best) { const q = t * 9, ax = T[q + 3], ay = T[q + 4], az = T[q + 5], bx = T[q + 6], by = T[q + 7], bz = T[q + 8], px = d[1] * bz - d[2] * by, py = d[2] * bx - d[0] * bz, pz = d[0] * by - d[1] * bx, det = ax * px + ay * py + az * pz; if (Math.abs(det) < 1e-12) return; const f = 1 / det, sx = o[0] - T[q], sy = o[1] - T[q + 1], sz = o[2] - T[q + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < -1e-5 || u > 1 + 1e-5) return; const rx = sy * az - sz * ay, ry = sz * ax - sx * az, rz = sx * ay - sy * ax, v = (d[0] * rx + d[1] * ry + d[2] * rz) * f; if (v < -1e-5 || u + v > 1 + 1e-5) return; const l = (bx * rx + by * ry + bz * rz) * f; if (l < 1e-4) return; if (det > 0) { if (l < best.front) best.front = l; } else if (l < best.back) (best.back = l), (best.who = t); if (l < best.t) best.t = l; }
let grids;
/** the same for a back: does it still show from a millimetre and a half away? */
const slit = (o, d) => [[0.0015, 0, 0], [-0.0015, 0, 0], [0, 0.0015, 0], [0, -0.0015, 0], [0, 0, 0.0015], [0, 0, -0.0015]].filter((q) => { const b = see(o.map((v, i) => v + q[i]), d); return b.back < b.front - 0.03; }).length >= 2;
/** the first thing in this direction */
function see(o, d) {
  grids ||= [new Grid(1.5, [-30, -13, -48], [30, 24, 50], (s) => s < 14), new Grid(6, [-200, -30, -200], [200, 90, 130], (s) => s < 14), new Grid(12, [-560, -30, -200], [560, 90, 680], (s) => s >= 14)];
  const b = { t: 1e9, front: 1e9, back: 1e9, who: -1 };
  for (const g of grids) g.ray(o, d, b);
  return b;
}
/** a real gap, or only the hair where two pieces touch? Look again from a millimetre and a half to every side */
const gap = (o, d) => [[0.0015, 0, 0], [-0.0015, 0, 0], [0, 0.0015, 0], [0, -0.0015, 0], [0, 0, 0.0015], [0, 0, -0.0015]].filter((q) => see(o.map((v, i) => v + q[i]), d).t > 1e8).length >= 2;
if (!only || only.includes('eyes')) {
  const t0 = performance.now(), eyes = [], holes = [], backs = []; let rays = 0;
  const tr = performance.now(), R = reach(), few = +process.env.EYES || 700; if (loud) console.log('     finding', R.length, 'places to stand took', ((performance.now() - tr) / 1000).toFixed(1), 's'); deal('eyes'); for (const [x, y, z] of R) if (rnd() < few / R.length && ph.near(x, y + 1.6, z).d > 0.12) eyes.push([x, y + 1.6, z]);
  const H = 24; for (const [ei, e] of eyes.entries()) for (const el of [-0.95, -0.5, -0.22, -0.07, 0.05, 0.2]) for (let i = (deal('look ' + el, ei), 0); i < H; i++) { const a = ((i + rnd()) / H) * Math.PI * 2, d = [Math.sin(a) * Math.cos(el), Math.sin(el), -Math.cos(a) * Math.cos(el)]; rays++; const b = see(e, d); if (b.t > 1e8) { if (el < 0 && gap(e, d)) holes.push({ what: 'sees nothing', p: e, d }); } else if (b.back < b.front - 0.03 /* the far side of the same thin sheet: a back is not drawn, and what shows through it is its own front */ && b.back < 60 && !/cloth|leaf/.test(own[b.who]) /* cloth has two sides, whose folds do not quite agree, and leaves are full of holes */ && slit(e, d)) backs.push({ what: 'back of ' + own[b.who], p: e.map((v, k) => v + d[k] * b.back), e, d, who: b.who }); }
  const rate = (l) => ((l.length / rays) * 100).toFixed(3) + '%';
  ok('nobody looks into nothing', holes.length === 0, `${holes.length} of ${rays} looks from ${eyes.length} places (${rate(holes)}), ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  ok('nobody sees the back of anything', backs.length < rays * 0.0002 /* a door step or a boat seen from below: a few looks in ten thousand */, `${backs.length} (${rate(backs)})`);
  if (loud) for (const L of [holes, backs]) for (const g of group(L)) console.log('    ', String(g.n).padStart(4), g.what, ' at', round(g.p), (g.d ? ' looking ' + round(g.d, 2) : '') + (g.e ? ' from ' + round(g.e) : ''));
}
if (!only || only.includes('balls')) {
  // hard throws from everywhere, at every angle. A ball that ends inside the ground or under it has leaked
  const M = +process.env.BALLS || 6000, lost = [], stuck = []; let hits = 0;
  for (let i = ONE ?? 0; i < (ONE === null ? M : ONE + 1); i++) {
    deal('ball', i); const R = reach(), q = R[Math.floor(rnd() * R.length)], x = q[0], y = q[1] + 1.35, z = q[2], a = rnd() * 6.283, e = (rnd() - 0.4) * 2.4, v = 6 + rnd() * 16, b = newBall({ x, y, z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: Math.sin(a) * Math.cos(e) * v }), from = [x, y, z], way = []; let last = from;
    for (let t = 0; t < 5; t += DT) { ph.step(b, DT, (h) => { hits++; last = [b.x, b.y, b.z, h.s]; way.push(last); }); if (ONE !== null && Math.round(t / DT) % 5 === 0) way.push([b.x, b.y, b.z, '']); if (b.y < -12.3 && b.z < 36 && b.x > -9 && b.x < 25) { lost.push({ what: 'under the town', p: last.slice(0, 3), s: last[3] + ' ball ' + i, d: from }); if (ONE !== null) console.log(way.map((q) => round(q.slice(0, 3), 3) + ' ' + q[3]).join('\n')); break; } if (b.y < -13 || Math.abs(b.x) > 30 || Math.abs(b.z) > 46) break; }
    const d = ph.near(b.x, b.y, b.z, b.t).d; if (d < -0.02 && b.y > -12 && walls.near(b.x, b.y, b.z, 0).d < -0.02 /* not the funicular, driving over a ball on its rails */) stuck.push({ what: 'inside something', p: [b.x, b.y, b.z], s: 'ball ' + i, d: from });
  }
  ok('no ball leaks out of the world', lost.length === 0, `${lost.length} of ${M}, ${hits} bounces`); ok('no ball ends inside a wall', stuck.length <= M / 2000, String(stuck.length));
  if (loud) for (const g of group([...lost, ...stuck])) console.log('    ', g.n, g.what, round(g.p), g.s || '', ' from', round(g.d), process.env.TRAIL && g.trail ? g.trail.slice(-14).map((q) => round(q)).join(' > ') : '');
}
if (!only || only.includes('flood')) {
  // the same question without luck: fill the air from the sky down, through every gap a ball fits in. It must never get under the town or under the street
  const S = +process.env.CELL || 0.2, t0 = performance.now(), lo = [-19, -13.8, -16], hi = [25, 16, 40] /* behind the last houses there is nothing: a ball that flies over them is gone */, n = lo.map((v, i) => Math.round((hi[i] - v) / S)), N = n[0] * n[1] * n[2], R = 0.05, still = walls;
  const seen = new Uint8Array(N), from = new Int32Array(N).fill(-1), Q = new Int32Array(N), D = [1, -1, n[0], -n[0], n[0] * n[1], -n[0] * n[1]], ways = []; let a = 0, b = 0, under = 0;
  const pos = (k) => [lo[0] + ((k % n[0]) + 0.5) * S, lo[1] + ((Math.floor(k / n[0]) % n[1]) + 0.5) * S, lo[2] + (Math.floor(k / n[0] / n[1]) + 0.5) * S], room = (x, y, z) => still.near(x, y, z, 0, null, true).d >= R;
  const put = (k, f) => { if (seen[k]) return; const q = pos(k); seen[k] = 1; if ((q[1] < cf.seaY && q[2] > 35.8) /* the sea has it */ || !room(...q)) return; from[k] = f; Q[b++] = k; };
  for (let x = 0; x < n[0]; x++) for (let z = 0; z < n[2]; z++) put(x + n[0] * (n[1] - 1 + n[1] * z), -1);
  while (a < b) {
    const k = Q[a++], q = pos(k), xi = k % n[0], yi = Math.floor(k / n[0]) % n[1];
    if ((q[1] < -12.3 && q[2] < 35.5 && q[0] > -9 && q[0] < 25) || (q[0] < -10.2 && q[0] > -17 && q[1] < -1 && q[2] > -33 && q[2] < 40)) { if (!(under++ % 2000)) ways.push(k); continue; }
    for (let i = 0; i < 6; i++) { const m = k + D[i]; if ((i === 0 && xi === n[0] - 1) || (i === 1 && !xi) || (i === 2 && yi === n[1] - 1) || (i === 3 && !yi) || m < 0 || m >= N || seen[m]) continue; const e = pos(m); if (room((q[0] + e[0]) / 2, (q[1] + e[1]) / 2, (q[2] + e[2]) / 2)) put(m, k); }
  }
  ok('no gap a ball could fall through', !under, `${b} cells of air, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  if (loud) for (let k of ways.slice(0, 8)) { const way = []; for (; k >= 0; k = from[k]) way.push(k); console.log('     way in:', way.filter((_, i) => i % 7 === 0).slice(0, 26).map((k) => round(pos(k))).join(' < ')); }
}
if (!only || only.includes('feet')) {
  const alone = ph.movers.length, M = +process.env.WALKERS || 400, SEC = 14, fell = [], stuck = [], moves = [], feetAt = []; let roofs = 0, far = 0;
  for (let k = ONE ?? 0; k < (ONE === null ? M : ONE + 4); k += 4) {
    deal('walkers', k); ph.movers.length = alone; // the last four are gone. They used to stay behind, in the way of the next ones and of the dares
    const s = new Sim(ph, { t0: rnd() * 40, clamp: cf.walk, respawn: cf.respawn, floorY: -40 }), H = []; for (let i = 0; i < 4; i++) { const R = reach(), [x, y, z] = R[Math.floor(rnd() * R.length)]; s.join(i, x, y, z, i); H[i] = { yaw: rnd() * 6, from: [x, y, z], last: [x, z], still: 0 }; }
    for (let t = 0; t < SEC * 60; t++) { const I = H.map((h, i) => { if (t % 50 === 0) h.yaw += (rnd() - 0.5) * 3; /* every second one is a show-off: sprints, holds the jump, slides */ if (i % 2) { if (rnd() < 0.05) h.jump = 14; h.b = BTN.SPRINT | (h.jump-- > 0 ? BTN.JUMP : 0) | (t % 240 > 215 ? BTN.SLIDE : 0); const m = s.players[i].mode; if (m !== h.mode) { h.mode = m; if (m === MOVE.VAULT || m === MOVE.MANTLE || m === MOVE.WALLRUN) { const q = s.players[i]; moves.push({ what: ['', '', '', 'wall run', 'vault', 'mantle'][m], p: [q.x, q.y, q.z] }); } } if (m === MOVE.GROUND && t % 6 === 0) { const q = s.players[i]; feetAt.push([q.x, q.y, q.z]); } } else h.b = rnd() < 0.05 ? BTN.JUMP : 0; return pack({ b: h.b, mx: 0, mz: 1, yaw: h.yaw, pitch: 0 }); }); s.step(I); for (let i = 0; i < 4; i++) { const p = s.players[i], h = H[i]; if (h.out) continue; if (t % 8 === 0) (h.trail ||= []).push([p.x, p.y, p.z, p.mode]); if (p.y < -11.4 && p.z < 35.4) (h.out = 1), fell.push({ /* was there a floor under them on the way down? */ what: h.trail.slice(-16).some((q) => { const g = ph.ground(q[0], q[1] + 0.2, q[2], 0, 'crew'); return g > -11.3 && g > p.y + 0.5; }) ? 'went through a floor' : 'fell out', p: [p.x, p.y, p.z], s: 'walkers ' + k + ' number ' + i, d: h.from, trail: h.trail }); if (p.y > 5) roofs++; if (t % 60 === 59) { const m = Math.hypot(p.x - h.last[0], p.z - h.last[1]); h.still = m < 0.12 ? h.still + 1 : 0; h.last = [p.x, p.z]; if (h.still) h.yaw += 1.8 + rnd() * 2.6; /* pushing at a wall: turn round, as anybody would */ if (h.still > 5) (h.out = 1), stuck.push({ what: 'stuck', p: [p.x, p.y, p.z], s: 'walkers ' + k + ' number ' + i, d: h.from }); } } }
    far++;
  }
  ph.movers.length = alone;
  const thru = fell.filter((f) => f.what !== 'fell out').length; ok('nobody falls out of the world', fell.length === thru, `${fell.length - thru} of ${M}`); ok('nobody goes through a floor (sim/mover.js)', !thru, `${thru} of ${M}`); ok('nobody gets stuck', stuck.length <= M / 100, `${stuck.length} of ${M}`);
  const R = reach(), wild = feetAt.filter((p) => !R.some((q) => Math.abs(q[0] - p[0]) < 1.6 && Math.abs(q[2] - p[2]) < 1.6 && Math.abs(q[1] - p[1]) < 0.9)), say = (w) => { const L = moves.filter((m) => m.what === w); return `${L.length} ${w}s in ${group(L, 3).length < 30 ? group(L, 3).length : new Set(L.map((m) => m.p.map((v) => Math.round(v / 3)).join())).size} places`; };
  // the show-offs stand on rails and sills the eyes test does not know: look round from there too
  const perch = [...new Map(wild.map((p) => [p.map((v) => Math.round(v)).join(), p])).values()], dark = []; let looks = 0;
  for (const [pi, p] of perch.entries()) for (const el of [-0.95, -0.5, -0.22, -0.07]) for (let i = (deal('perch ' + el, pi), 0); i < 24; i++) { const a = ((i + rnd()) / 24) * 6.283, d = [Math.sin(a) * Math.cos(el), Math.sin(el), -Math.cos(a) * Math.cos(el)], e = [p[0], p[1] + 1.55, p[2]]; looks++; if (see(e, d).t > 1e8 && gap(e, d)) dark.push({ what: 'sees nothing', p: e, d }); }
  ok('nothing missing from the places only show-offs reach', dark.length === 0, `${dark.length} of ${looks} looks from ${perch.length} places`); if (loud) for (const g of group(dark)) console.log('    ', g.n, g.what, round(g.p), ' looking', round(g.d, 2)); console.log('     parkour:', ['vault', 'mantle', 'wall run'].map(say).join(', '));
  if (process.env.LINES) for (const w of ['vault', 'mantle', 'wall run']) for (const g of group(moves.filter((m) => m.what === w), 3).slice(0, 12)) console.log('    ', g.n, w, round(g.p));
  if (loud) for (const g of group([...fell, ...stuck])) console.log('    ', g.n, g.what, round(g.p), g.s || '', ' from', round(g.d), process.env.TRAIL && g.trail ? g.trail.slice(-14).map((q) => round(q)).join(' > ') : '');
}
if (!only || only.includes('size')) {
  const { assemble, shadeFor } = await import('../game/js/map/core.js'), ms = []; for (let i = 0; i < 4; i++) { const t = performance.now(), { outs } = assemble(place.doc); shadeFor(place.doc).fill(outs); ms.push(performance.now() - t); } let q = 0; const c = performance.now(); for (let i = 0; i < 1e8; i++) q += i % 7; const k = (performance.now() - c) / 1e8; void q;
  const n = place.outs.reduce((a, o) => a + Object.values(o.geo).reduce((x, g) => x + g.i.length / 3, 0), 0), batches = new Set(place.outs.flatMap((o) => Object.keys(o.geo).filter((e) => !e.endsWith('pic')))).size + place.dyn.length;
  ok('small enough', n < 400000 && batches < 150, `${n} triangles, ${batches} draw calls at most`); console.log(`     shapes, colliders and shade in ${Math.min(...ms).toFixed(0)} ms (this machine right now: ${(k * 1e6).toFixed(2)} ns for one step of an empty sum)`);
}
if (!only || only.includes('reach')) { const R = reach(), band = {}; for (const q of R) { const k = Math.round(q[1] / 2) * 2; band[k] = (band[k] || 0) + 1; } console.log('     places to stand:', R.length, ' by height:', Object.entries(band).sort((a, b) => a[0] - b[0]).map(([k, n]) => `${k} m ${n}`).join('  ')); }
if (!only || only.includes('dares')) {
  // every dare a run can ask for has a throw that works, from the spot it is given. The same sums as the game (dares.js), over and over
  const t0 = performance.now(), ball = { r: 0.045, e: 0.88, ex: 0.6 }, o = { phys: ph, place, ball, t: 0, strict: true }, tall = 1.74, R = reach(), [hx, , hz] = cf.respawn;
  const home = { x: hx, y: ph.ground(hx, 1.5, hz, 0, 'crew'), z: hz, tall };
  /** what Loop.dareStep does, up to the dare: three goes from here */
  const ask = (p, n, seen) => { for (let go = 0; go < 3; go++) { const found = whole(solve(ph, place, {}, p, { x: p.x, y: p.y + handHigh(tall), z: p.z }, ball, { tries: 1100, enough: 90, parts: n < 2 ? 0 : 0.35, rnd })); const L = shortlist(found, n, go ? [] : seen).map((q) => whole(rating(o, q, p, n, undefined, rnd))).filter((r) => r.s > -4).sort((a, b) => b.s - a.s); if (L[0]) return { c: twist(o, L[0], p, n, rnd), hit: L[0].hit, go }; } return null; };
  const spots = cf.spots.map(([x, z]) => ({ x, y: ph.ground(x, 1.5, z, 0, 'crew'), z, tall })), most = +process.env.SPOTS || 12; deal('dare spots'); for (let i = 0; i < most; i++) { const [x, y, z] = R[Math.floor(rnd() * R.length)]; spots.push({ x, y, z, tall }); }
  let asked = 0, away = 0, court = 0; const badOnes = [], lost = [], kinds = new Map();
  for (const [i, p] of spots.entries()) for (const n of [0, 3, 6]) {
    deal('dare ' + n, i); asked++; const d = ask(p, n, []); if (!d) { away++; if (i < cf.spots.length) court++; lost.push(p); continue; }
    const w = d.c.hits.join('>') + (d.c.back ? ' back' : d.c.air ? ' air' : d.c.jump ? ' jump' : d.c.spin ? ' spin' : ''); kinds.set(w, (kinds.get(w) || 0) + 1);
    if (whole(openness(o, d.c, p, d.hit)) < FAIR) badOnes.push(w + ' from ' + round([p.x, p.y, p.z]));
  }
  ok('every dare in a run has a throw that works', !badOnes.length, `${asked} dares from ${spots.length} spots, ${kinds.size} kinds, ${((performance.now() - t0) / 1000).toFixed(1)} s${badOnes.length ? ': ' + badOnes.slice(0, 5).join(' | ') : ''}`);
  ok('there is always one on the square', !court, `${court} of ${cf.spots.length * 3} times none. Anywhere in town: ${away} of ${asked}, and then it is given from the square`);
  let none = 0; for (let i = 0; i < 12; i++) for (const n of [0, 3, 6]) { deal('dare home ' + n, i); if (!ask(home, n, [])) none++; } ok('and always one from the place you start', !none, `${none} of 36 times none`);
  // the town's own list: each can be done from somewhere
  const no = []; for (const [id, what, c] of cf.dares) { if (c.hits.some((h) => ph.movers.some((m) => m.id === h) || !ph.surf[h])) { if (loud) console.log('     ' + id + ' moves: not in here'); continue; } const call = { hits: [], back: false, spin: false, air: false, jump: false, into: null, sac: false, ...c }; let best = 0, at = null; const goal = ph.cols.find((k) => k.s === (c.into || c.hits.at(-1))), near = goal ? R.filter((q) => { const l = Math.hypot(q[0] - goal.x, q[2] - goal.z); return l > 2.2 && l < 7 && Math.abs(q[1] - goal.y) < 4; }) : [], more = Array.from({ length: Math.min(16, near.length) }, (_, n, l = near.length) => near[Math.floor((n * l) / Math.min(16, l))]).map(([x, y, z]) => ({ x, y, z, tall })); /* first the square; what cannot be done from there, from close by */ for (const [i, p] of [...spots.slice(0, cf.spots.length), home, ...more].entries()) { if (i > cf.spots.length && best >= 0.05) break; deal('town dare ' + id, i); for (const q of whole(solve(ph, place, {}, p, { x: p.x, y: p.y + handHigh(tall), z: p.z }, ball, { call, tries: 900, enough: 4, rnd }))) { const hit = inView(ph, p, q.b), v = hit ? whole(openness(o, call, p, hit)) : 0; if (v > best) (best = v), (at = p); } } if (best < 0.05) no.push(id + ' ' + what); if (loud) console.log('     ' + id.padEnd(4), what.padEnd(44), 'green', best.toFixed(2), at ? 'from ' + round([at.x, at.y, at.z]) : ''); }
  ok("the town's own dares can be done", !no.length, no.length ? 'not: ' + no.join(' | ') : `${cf.dares.length}`);
  if (loud) { console.log('     none from:', lost.slice(0, 30).map((p) => round([p.x, p.y, p.z])).join(' | ')); console.log('     ', [...kinds].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, n]) => k + ' ' + n).join(', ')); }
}
if (!only || only.includes('names')) {
  // every shape a ball can hit has a surface with a name, a material and a yes or no to calling it, in every town. What moves in the other
  // three towns is made in the browser: tools/scenes/surfaces.mjs asks the same there
  for (const n of ['valparaiso', 'bangkok', 'perugia', 'chapel']) {
    const p = n === name ? place : await readPlace(n), w = n === name ? ph : new Physics(p, PLACES[n]), all = nameless(p, w), no = all.filter((t) => n === name || !/a part of/.test(t)); // a part without a name is called by the name of the whole
    if (all.length > no.length) console.log('     to name when ' + n + ' is next built in Blender:', all.filter((t) => !no.includes(t)).join(' | '));
    ok(`every shape in ${n} has a name`, !no.length, no.length ? no.join(' | ') : `${Object.keys(w.surf).length} names`);
  }
}
if (poses?.bus && (!only || only.includes('bus'))) {
  // the 802 has its lane to itself: nothing that stands still is in its way, from one tunnel to the other (it goes in 5 m deep before it is taken away)
  const hit = []; for (let t = 0; t < 12; t += 1 / 30) { const b = poses.bus(t); if (!b || Math.abs(b.z) > 50) continue; for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) for (const y of [0.4, 1, 1.8, 2.8]) { const h = walls.near(b.x + x, b.y + y, b.z, 0); if (h.d < 0.02) hit.push({ what: String(h.s), p: [b.x + x, b.y + y, b.z] }); } }
  ok('the bus lane is free', !hit.length, group(hit).slice(0, 6).map((g) => `${g.what} at ${round(g.p)}`).join(' | '));
}
if (place.doc.cats && (!only || only.includes('life'))) {
  // cats are solid; a gull has room to stand; the funicular waits for people, carries whoever is on its roof, and is the same for everybody
  const { Sim } = await import('../game/js/sim/sim.js'), { fast } = await import('../game/js/net/snap.js'), { SIZE } = await import('../game/js/sim/state.js'), { pack } = await import('../game/js/sim/input.js');
  const L = place.doc.live;
  const cats = L.cats.map(([x, y, z], i) => ({ y: y - place.doc.cats[i].at[1], hit: ph.ray(x, y + 1.5, z, 0, -1, 0, 1.6, 0, 0.06, 'ball') })), over = (i) => (place.doc.cats[i].loaf ? 0.34 : 0.54);
  ok('cats sit on something, and a ball lands on them', cats.every((c, i) => Math.abs(c.y) < 0.12 && Math.abs(1.5 - over(i) - 0.06 - c.hit) < 0.03), cats.map((c) => `${c.y.toFixed(2)}/${c.hit.toFixed(2)}`).join(' '));
  const g = place.doc.gulls.map((q, i) => L.gulls[i][1] - q[1]); ok('gulls stand on their posts', g.every((d) => Math.abs(d) < 0.12), g.map((d) => d.toFixed(2)).join(' '));
  const fresh = () => { const w = new Physics(place, cf), P = place.life(w), s = new Sim(w, { t0: 4, clamp: cf.walk, respawn: cf.respawn, floorY: cf.seaY - 2 }); return { w, P, s }; }, still = [pack({})].concat(Array(7).fill(pack({}))), carOf = (o) => o.P.ascensor(o.s.t);
  // in the way: half way up the rails. The car comes, stops short of them, and goes on when they are gone
  { const o = fresh(), z = 6, c0 = o.P.ascensor(4), y = o.w.ground(c0.x, 12, z, 4, 'crew'); o.s.join(0, c0.x, y, z); let close = 99, stop = 0, hurt = 0; const p = o.s.players[0], at = { x: p.x, z: p.z };
    for (let i = 0; i < 60 * 40; i++) { o.s.step(still); const c = carOf(o); close = Math.min(close, Math.abs(c.z - p.z) - 1.45); if (o.P.rope.go === 0) stop++; hurt = Math.max(hurt, Math.hypot(p.x - at.x, p.z - at.z)); }
    const c = carOf(o), was = c.z; ok('the funicular waits for you', close > 0.5 && stop > 600 && hurt < 0.3, `${close.toFixed(2)} m away, stood ${(stop / 60).toFixed(0)} s, you moved ${hurt.toFixed(2)} m`);
    p.x = -5; p.z = 2; p.y = o.w.ground(-5, 4, 2, 4, 'crew'); for (let i = 0; i < 60 * 8; i++) o.s.step(still); ok('and goes on', o.P.rope.go === 1 && Math.abs(carOf(o).z - was) > 3, `${(carOf(o).z - was).toFixed(1)} m further`); }
  // on the roof, wherever on it, up to the top, while it stands there, and half way down again
  for (const [n, dz, tall] of [['in the middle', 0, 1.74], ['right in front', -1.35, 1.98], ['right at the back', 1.35, 1.05]]) {
    const o = fresh(); for (let i = 0; i < 60 * 60 && !(carOf(o).z < 12 && carOf(o).z > 0); i++) o.s.step(still); /* clear of the roof over the stop */ const c = carOf(o), z = c.z + dz, y = o.w.ground(c.x, c.y + 8, z, o.s.t, 'crew'); o.s.join(0, c.x, y, z); const p = o.s.players[0]; p.tall = tall; let off = 0, wait = 0, top = -99, stood = 0, low = 99; const on = y - c.y;
    for (let i = 0; i < 60 * 40 && !(stood > 60 && carOf(o).z > 0); i++) { o.s.step(still); const d = carOf(o); top = Math.max(top, d.y); if (!d.vz && d.y > 0) stood++; off = Math.max(off, Math.hypot(p.x - d.x, p.z - d.z - dz)); low = Math.min(low, p.y - d.y - on); if (o.P.rope.go < 1) wait++; }
    ok(`on its roof you ride along, ${n}`, off < 0.6 && low > -0.3 && !wait && top > 4.7 && stood > 240, `${off.toFixed(2)} m from your place, up to ${top.toFixed(1)} m, it stood there ${(stood / 60).toFixed(1)} s, waited ${wait}`); }
  // two computers, one of which goes back and plays again all the time, with somebody who steps on and off the rails
  { const a = fresh(), b = fresh(), F = fast(b.s), old = new Float64Array(SIZE), x = carOf(a).x; let no = 0, less = 0; for (const o of [a, b]) o.s.join(0, x, o.w.ground(x, 12, 6, 4, 'crew'), 6);
    const say = (i) => { const l = still.slice(); l[0] = pack({ mx: i > 900 ? 1 : 0 }); return l; };
    for (let i = 0; i < 60 * 45; i += 10) { F.save(old); for (let k = 0; k < 10; k++) b.s.step(say(i + k + (k > 4 ? 990 : 0))); F.load(old); for (let k = 0; k < 10; k++) { b.s.step(say(i + k)); a.s.step(say(i + k)); } if (a.s.hash() !== b.s.hash()) no++; if (a.P.rope.go < 1) less++; }
    ok('it is the same on two computers', !no && less > 5, `${no} different, slowed down in ${less} of 270 looks, ${a.P.rope.late.toFixed(1)} s late`); }
  // the 802 in the same way. It comes from +z, its nose is 4.28 m before its middle
  const busOf = (o) => o.P.bus(o.s.t), nose = (o, p) => (busOf(o) ? busOf(o).z - 4.28 - p.z : 99), street = (o, x, z) => o.w.ground(x, 1.5, z, 0, 'crew'), side = { x: -5, z: 2 };
  { const o = fresh(); o.s.join(0, -11, street(o, -11, 4), 4); const p = o.s.players[0], at = { x: p.x, z: p.z }; let close = 99, stop = 0, hurt = 0; for (let i = 0; i < 60 * 12; i++) { o.s.step(still); close = Math.min(close, nose(o, p)); if (o.P.lane.go === 0) stop++; hurt = Math.max(hurt, Math.hypot(p.x - at.x, p.z - at.z)); }
    ok('the 802 waits for you', close > 1.5 && close < 4 && stop > 300 && hurt < 0.05, `${close.toFixed(2)} m from its bumper, stood ${(stop / 60).toFixed(0)} s, you moved ${hurt.toFixed(2)} m`);
    p.x = side.x; p.z = side.z; p.y = street(o, side.x, side.z); const was = busOf(o).z; for (let i = 0; i < 60 * 4; i++) o.s.step(still); ok('and goes on', o.P.lane.go === 1 && !o.P.lane.held && was - busOf(o).z > 15, `${(was - busOf(o).z).toFixed(1)} m further in 4 s`); }
  { // whoever steps out right in front of it is not driven over: it stands within a step
    const sad = []; for (const far of [4, 3, 2, 1.2, 0.6]) { const o = fresh(); o.s.join(0, side.x, street(o, side.x, side.z), side.z); const p = o.s.players[0]; for (let i = 0; i < 3600 && !(busOf(o) && busOf(o).z < 12 && busOf(o).z > 5); i++) o.s.step(still); p.x = -11; p.z = busOf(o).z - 4.28 - far; p.y = street(o, -11, p.z); let inside = 0; for (let i = 0; i < 120; i++) { o.s.step(still); inside = Math.max(inside, -nose(o, p)); } if (inside > 0 || o.P.lane.go) sad.push(`${far} m: ${inside.toFixed(2)} m inside`); }
    ok('and never drives over anybody', !sad.length, sad.join(' | ')); }
  { // on the pavement beside it, behind it and on its roof nobody stops it
    const o = fresh(); o.s.join(0, -9.2, street(o, -9.2, 4), 4); o.s.join(1, -13.2, street(o, -13.2, -6), -6); o.s.join(2, side.x, 0, side.z); let wait = 0, off = 0; for (let i = 0; i < 3600 && !(busOf(o) && busOf(o).z < 20 && busOf(o).z > 14); i++) o.s.step(still); const r = o.s.players[2], b = busOf(o); r.x = b.x; r.z = b.z - 3; r.y = o.w.ground(r.x, 3.3, r.z, o.s.t, 'crew');
    for (let i = 0; i < 60 * 3; i++) { o.s.step(still); if (o.P.lane.go < 1) wait++; off = Math.max(off, Math.abs(r.z - busOf(o).z + 3)); } ok('nobody on the pavement or on its roof stops it', !wait && off < 0.4, `slowed down in ${wait} of 180, the one on the roof ${off.toFixed(2)} m from their place`); }
  { const a = fresh(), b = fresh(), F = fast(b.s), old = new Float64Array(SIZE); let no = 0, less = 0; for (const o of [a, b]) o.s.join(0, -11, street(o, -11, 4), 4);
    const say = (i) => { const l = still.slice(); l[0] = pack({ mx: i % 900 > 700 ? 1 : i % 900 > 500 ? -1 : 0 }); return l; };
    for (let i = 0; i < 60 * 45; i += 10) { F.save(old); for (let k = 0; k < 10; k++) b.s.step(say(i + k + (k > 4 ? 590 : 0))); F.load(old); for (let k = 0; k < 10; k++) { b.s.step(say(i + k)); a.s.step(say(i + k)); } if (a.s.hash() !== b.s.hash()) no++; if (a.P.lane.go < 1) less++; }
    ok('the 802 is the same on two computers', !no && less > 5, `${no} different, slowed down in ${less} of 270 looks, ${a.P.lane.late.toFixed(1)} s late`); }
}
if (!only || only.includes('coins')) {
  // every coin on a roof can be had: there is a place to stand within reach of it
  const R = reach(), no = (place.doc.coins || []).filter(([x, y, z]) => !R.some((q) => Math.hypot(q[0] - x, q[2] - z) < 1 && Math.abs(q[1] - y) < 0.5));
  ok('every coin can be reached', no.length === 0, `${(place.doc.coins || []).length} coins${no.length ? ', not: ' + no.map((q) => round(q)).join(' | ') : ''}`);
}
void poses;
if (bad) { console.log('FAILED'); process.exit(1); }
console.log('THE MAP IS WHOLE');
