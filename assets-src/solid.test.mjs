// Is everything you can see solid, and is everything solid something you can see?
//   node assets-src/solid.test.mjs [town] [-v]      -v lists what is wrong, in groups
// Points are spread over the visible triangles a throw could reach, and measured against the real colliders; then the other way round.
import fs from 'node:fs'; import { Physics, newBall, DT } from '../game/js/physics.js'; import { PLACES } from '../game/js/places.js'; import { readPlace } from './mapfile.mjs';
const args = process.argv.slice(2), loud = args.includes('-v'), only = args.filter(a => a[0] !== '-' && !a.endsWith('.json')), TOP = 14, GAP = .04, AIR = .06;
const LIMIT = { wedding: [.2, 2], snowhouse: [.2, 2] /* 2: in the maps of Lil Rippers shop windows, doors and sofas are plain boxes, 10 to 20 cm before what you see */, valparaiso: [.1, .5], bangkok: [.1, .5], chapel: [.1, .2], perugia: [.2, .5], perugia_blocks: [.2, .5], house: [.2, .5], summerhouse: [.2, .5], alley: [.2, 2], mexico: [.2, 2], orem: [.2, 2], malibu: [.2, 2], anatolia: [.2, 2] }; /* per cent of the area allowed to be wrong: [not solid, invisible]. A second look of a place has its own file */
/* invisible on purpose. railing: a net between bars, so balls do not all slip through. window: the glass of the chapel */
const NET = { railing: 1, window: 1, fence: 1, bowl: 1, bigtop: 1 /* drawn by life.js of his maps, which needs a page */ },
  UNSEEN = { malibu: { ground: 1 }, anatolia: { valley: 1 } }; /* the beach is drawn by a shader of its own, sea.js. The valley: a slab far below that ends a fall */
const read = p => JSON.parse(fs.readFileSync(new URL(p, import.meta.url))), raw = (b, T) => { const u = Uint8Array.from(Buffer.from(b, 'base64')); return new T(u.buffer); };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a);
/** the visible triangles of a mesh, as [a, b, c] */
export function triangles(m) { if (m.tri) return m.tri; const q = raw(m.p, Uint16Array), I = raw(m.i, m.wide ? Uint32Array : Uint16Array), pv = m.pivot || [0, 0, 0], P = i => [0, 1, 2].map(k => q[i * 3 + k] / 65535 * m.ext[k] + m.min[k] + pv[k]), out = []; for (let i = 0; i < I.length; i += 3) out.push([P(I[i]), P(I[i + 1]), P(I[i + 2])]); return out; }
/** points spread evenly over triangles, each standing for the same area */
function sprinkle(T, n, inside) { const cum = [], S = []; let A = 0; for (const t of T) cum.push(A += len(cross(sub(t[1], t[0]), sub(t[2], t[0]))) / 2); for (let i = 0, k = 0; i < n; i++) { const w = (i + rnd()) / n * A; while (cum[k] < w && k < T.length - 1) k++; let a = Math.sqrt(rnd()), b = rnd(); const [p, q, r] = T[k], x = [0, 1, 2].map(j => p[j] * (1 - a) + q[j] * a * (1 - b) + r[j] * a * b); if (inside(x)) S.push({ p: x, k }); } return { S, each: A / n }; }
/** a collider's own surface as triangles */
export function skin(k) {
  if (k.t === 'tri') { const a = [k.x + k.ax, k.y + k.ay, k.z + k.az]; return [[a, a.map((v, i) => v + k.e[i]), a.map((v, i) => v + k.f[i])]]; }
  const quad = (a, b, c, d) => [[a, b, c], [a, c, d]], out = [];
  if (k.t === 'box') { const r = k.r || [1, 0, 0, 0, 1, 0, 0, 0, 1], W = (x, y, z) => { x *= k.hx; y *= k.hy; z *= k.hz; return [k.x + r[0] * x + r[3] * y + r[6] * z, k.y + r[1] * x + r[4] * y + r[7] * z, k.z + r[2] * x + r[5] * y + r[8] * z]; }; for (const s of [-1, 1]) out.push(...quad(W(s, -1, -1), W(s, 1, -1), W(s, 1, 1), W(s, -1, 1)), ...quad(W(-1, s, -1), W(1, s, -1), W(1, s, 1), W(-1, s, 1)), ...quad(W(-1, -1, s), W(1, -1, s), W(1, 1, s), W(-1, 1, s))); return out; }
  const n = 16; if (k.t === 'ball') { const f = (i, j) => [k.x + k.rad * Math.sin(j / 8 * Math.PI) * Math.cos(i / n * 6.2832), k.y + k.rad * Math.cos(j / 8 * Math.PI), k.z + k.rad * Math.sin(j / 8 * Math.PI) * Math.sin(i / n * 6.2832)]; for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) out.push(...quad(f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1))); return out; }
  const u = k.t === 'rod' ? [k.ux, k.uy, k.uz] : [0, 1, 0], l = k.t === 'rod' ? k.l : k.hy; let v = cross(u, Math.abs(u[0]) < .8 ? [1, 0, 0] : [0, 1, 0]); v = v.map(q => q / len(v)); const w = cross(u, v), at = (i, s, r = k.rad) => [0, 1, 2].map(j => [k.x, k.y, k.z][j] + u[j] * l * s + r * (v[j] * Math.cos(i / n * 6.2832) + w[j] * Math.sin(i / n * 6.2832)));
  for (let i = 0; i < n; i++) { out.push(...quad(at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1)), [at(i, -1), at(i + 1, -1), at(0, -1, 0)]); if (k.t !== 'cup') out.push([at(i, 1), at(i + 1, 1), at(0, 1, 0)]); } return out;
}
/** group bad points so that a person can read them */
function clusters(bad, each) { const G = new Map(); for (const b of bad) { const key = b.what + ' ' + b.p.map(v => Math.round(v / 3) * 3).join(','); const g = G.get(key) || { what: b.what, n: 0, lo: [99, 99, 99], hi: [-99, -99, -99], d: 0 }; g.n++; g.d += b.d; b.p.forEach((v, i) => { g.lo[i] = Math.min(g.lo[i], v); g.hi[i] = Math.max(g.hi[i], v); }); G.set(key, g); } return [...G.values()].sort((a, b) => b.n - a.n).slice(0, +process.env.TOPN || 25).map(g => `    ${(g.n * each).toFixed(2)} m2  ${g.what}  x ${g.lo[0].toFixed(1)}..${g.hi[0].toFixed(1)}  y ${g.lo[1].toFixed(1)}..${g.hi[1].toFixed(1)}  z ${g.lo[2].toFixed(1)}..${g.hi[2].toFixed(1)}  about ${(g.d / g.n * 100).toFixed(0)} cm`); }
const wrap = tris => { const v = [], i = []; for (const t of tris) for (const p of t) { i.push(v.length / 3); v.push(...p); } return { t: 'mesh', s: 'seen', v, i }; };
export function audit(name, place, P = Physics, N = 90000) {
  const cf = PLACES[name.split('_')[0]], ph = new P(place, cf), [bx, bz] = cf.bounds, low = Math.max(place.seaY ?? cf.seaY, name === 'chapel' ? -1 : -99), reach = p => Math.abs(p[0]) < bx && Math.abs(p[2]) < bz && p[1] < TOP && p[1] > low, T = [], K = [];
  for (const [k, m] of Object.entries(place.mesh)) for (const t of triangles(m)) if ([0, 1, 2].every(i => { const o = i === 1 ? [low, TOP] : i ? [-bz, bz] : [-bx, bx]; return Math.max(t[0][i], t[1][i], t[2][i]) > o[0] && Math.min(t[0][i], t[1][i], t[2][i]) < o[1]; })) { T.push(t); K.push(k); }
  const f = sprinkle(T, N, reach), miss = []; /* big walls would drown the small things, so every material also gets its own sprinkle */
  const test = (p, k) => { const h = ph.near(...p); return h.d > GAP ? { p, d: Math.min(h.d, 9), what: k } : null; };
  for (const s of f.S) { const b = test(s.p, K[s.k]); if (b) miss.push(b); }
  const each = f.each, small = {}; for (const k of new Set(K)) { const s = sprinkle(T.filter((t, i) => K[i] === k), 2500, reach), bad = s.S.map(q => test(q.p, k)).filter(b => b); if (s.S.length) small[k] = { part: bad.length / s.S.length, bad, each: s.each }; }
  const C = [], O = []; for (const k of ph.cols) if (!NET[k.s] && !UNSEEN[name]?.[k.s]) for (const t of skin(k)) { C.push(t); O.push(k); }
  const g = sprinkle(C, N * .6, reach), seen = new Physics({ surf: {}, col: [wrap(T)] }), ghost = []; let open = 0; const eyes = [], E = cf.playAt ? 1.5 : 4; /* a town of rooms: look only from inside them, not from the empty ground between the outer walls */ for (let x = cf.play[0] + 1; x < cf.play[1]; x += E) for (let z = cf.play[2] + 1; z < cf.play[3]; z += E) for (const y of cf.eyes || cf.playAt ? cf.eyes || [-2.4, 1.5, 5, 8.9] : [1.5, 5, 9]) if ((!cf.playAt || cf.playAt({ x, y, z })) && ph.near(x, y, z).d > .3) eyes.push([x, y, z]);
  for (const s of g.S) {
    if (ph.near(...s.p).d < -.004) continue; open++; const d = seen.near(...s.p, 0, null, true).d; if (d <= AIR) continue; /* only if the ball could get there: someone in the play area can see the spot */
    const t = C[s.k], n = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = len(n) || 1; let q = null; for (const e of [1, -1]) { const o = s.p.map((v, i) => v + n[i] / l * .05 * e); if (ph.near(...o).d > .04) { q = o; break; } } if (!q) continue;
    if (eyes.some(e => { const v = sub(e, q), L = len(v); let a = 0; for (let i = 0; i < 400 && a < L; i++) { const m = ph.near(q[0] + v[0] / L * a, q[1] + v[1] / L * a, q[2] + v[2] / L * a).d; if (m < .03) return false; /* a ball needs room */ a += Math.max(.02, Math.min(m - .02, 1.2)); } return a >= L; })) ghost.push({ p: s.p, d, what: O[s.k].s + ' ' + O[s.k].t });
  }
  return { miss, ghost, each, geach: g.each, notSolid: miss.length / f.S.length * 100, invisible: ghost.length / Math.max(1, open) * 100, small, ph, area: f.S.length * each };
}
/** how long 200 throws from the middle of town take */
export function speed(name, ph) { name = name.split('_')[0]; const [x, , z] = PLACES[name].respawn, T = []; for (let r = 0; r < 5; r++) { const t0 = performance.now(); for (let i = 0; i < 200; i++) { const a = i * 2.39996, b = newBall({ x: (x + PLACES[name].spots[0][0]) / 2, y: 1.5, z: (z + PLACES[name].spots[0][1]) / 2, vx: Math.cos(a) * 8, vz: Math.sin(a) * 8, vy: 2 + i % 7 }); for (let t = 0; t < 3; t += DT) ph.step(b, DT); } T.push(performance.now() - t0); } return Math.min(...T); }
if (process.argv[1]?.endsWith('solid.test.mjs')) {
  let ok = true; const from = args.find(a => a.endsWith('.json')), P = process.env.PHYSICS ? (await import(process.env.PHYSICS)).Physics : Physics;
  for (const name of only.length ? only : Object.keys(LIMIT)) {
    const place = from ? JSON.parse(fs.readFileSync(from)) : await readPlace(name), a = audit(name, place, P), [m, g] = LIMIT[name], good = a.notSolid <= m && a.invisible <= g; ok &&= good;
    console.log(`${name}: ${a.notSolid.toFixed(2)}% of ${a.area.toFixed(0)} m2 not solid, ${a.invisible.toFixed(2)}% invisible walls, ${a.ph.cols.length} shapes, 200 throws in ${speed(name, a.ph).toFixed(0)} ms ${good ? '' : '  <-- TOO MUCH'}`);
    const part = Object.entries(a.small).filter(([k, s]) => s.part > .02).sort((x, y) => y[1].part - x[1].part); if (part.length) console.log('  materials with holes: ' + part.map(([k, s]) => `${k.split('/').pop()} ${(s.part * 100).toFixed(0)}%`).join(', '));
    if (loud) { console.log('  not solid:'); for (const l of clusters(a.miss, a.each)) console.log(l); console.log('  small things:'); for (const [k, s] of part) for (const l of clusters(s.bad, s.each).slice(0, 5)) console.log(l); console.log('  invisible walls:'); for (const l of clusters(a.ghost, a.geach)) console.log(l); }
  }
  /* things that move or are made while the game runs: their solid shapes live with the models */
  if (!only.length) { const D = read('../game/data/props.json'), out = []; for (const id of ['bus', 'funicular', 'tuktuk', 'longtail', 'dispenser', 'bell']) { const a = D.find(q => q.name === id); if (!a.solid) { out.push(id + ' has none'); ok = false; continue; } const T = Object.entries(a.parts).filter(([k]) => k !== 'wheel').flatMap(([, m]) => triangles(m)), ph = new Physics({ surf: {}, col: a.solid }), s = sprinkle(T, 4000, () => true).S, bad = s.filter(q => ph.near(...q.p).d > GAP).length / s.length * 100; if (bad > 1) ok = false; out.push(`${id} ${bad.toFixed(1)}%`); } console.log('moving and made things, not solid: ' + out.join(', ')); }
  if (!ok) { console.log('FAILED'); process.exit(1); } console.log('ALL SOLID');
}
