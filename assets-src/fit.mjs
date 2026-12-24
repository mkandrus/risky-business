// Lays what our kit draws over the collision shapes of the big Valparaíso.
//   Theirs stay, all of them, except: small ones where nothing is drawn any more (a sill, a moulding, a bush: ours stand 5 cm further left),
//   and the shapes of a toy we drew again, which brings its own (SWAP).
//   Ours are added only where we draw something that none of theirs covers.
// A surface counts as covered when a shape lies within NEAR of it.
import { lumpMesh, limbsOf } from '../game/js/map/plants.js';
const { abs, min, max, hypot, sqrt, floor, ceil, sin, cos, PI, round } = Math;
export const NEAR = 0.03;
const CELL = 0.5;
/** pieces whose shape belongs to what is drawn: a bench is hit as it looks */
export const SWAP = new Set('ac agave tyres antenna barrier bench bigball boat bollard boombox buoy car cat chair cone crate digger dish drumcup gas kiosk lamp lorry meter palm pipe pipes plank pole pot scope sheets wallbell shipbell hoop stonegull hull netheap fishline filling pan drumcup slide stall stool tank tree bush wash worksign bunting cable'.split(' '));
const turn = ([y, x, z]) => { const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z); return [c * e + d * f * b, a * f, d * -e + c * f * b, d * e * b - c * f, a * e, f * d + c * b * e, a * d, -b, a * c]; };
const key = (x, y, z) => (floor(x / CELL) + 200) * 1e6 + (floor(y / CELL) + 200) * 1e3 + floor(z / CELL) + 200;
function pointTri(p, a, b, c) {
  // nearest point of a triangle: Ericson
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const at = (v, w) => hypot(ap[0] - ab[0] * v - ac[0] * w, ap[1] - ab[1] * v - ac[1] * w, ap[2] - ab[2] * v - ac[2] * w);
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const bp = [p[0] - b[0], p[1] - b[1], p[2] - b[2]], d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const cp = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return at(1 - w, w); }
  const k = 1 / (va + vb + vc || 1e-12);
  return at(vb * k, vc * k);
}
/** how far a point is outside a shape. Below zero: inside */
export function dist(c, p) {
  if (c.t === 'box') {
    const m = (c.m ||= turn(c.r || [0, 0, 0])), d = [p[0] - c.c[0], p[1] - c.c[1], p[2] - c.c[2]], q = [0, 3, 6].map((i, k) => abs(d[0] * m[i] + d[1] * m[i + 1] + d[2] * m[i + 2]) - c.h[k]);
    return hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(q[0], q[1], q[2]), 0);
  }
  if (c.t === 'ball') return hypot(p[0] - c.c[0], p[1] - c.c[1], p[2] - c.c[2]) - c.r;
  if (c.t === 'cyl' || c.t === 'cup') {
    const q = hypot(p[0] - c.c[0], p[2] - c.c[2]) - c.r, y = abs(p[1] - c.c[1]) - c.h, d = hypot(max(q, 0), max(y, 0)) + min(max(q, y), 0);
    return c.t === 'cup' ? min(abs(d), abs(hypot(q, max(y, 0)))) : d;
  }
  if (c.t === 'rod') {
    const [a, b] = [c.a, c.b], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = u[0] ** 2 + u[1] ** 2 + u[2] ** 2 || 1e-9, t = max(0, min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1] + (p[2] - a[2]) * u[2]) / l));
    return hypot(p[0] - a[0] - u[0] * t, p[1] - a[1] - u[1] * t, p[2] - a[2] - u[2] * t) - c.r;
  }
  let best = 9;
  const P = (i) => [c.v[i * 3], c.v[i * 3 + 1], c.v[i * 3 + 2]];
  for (let i = 0; i < c.i.length; i += 3) { const e = pointTri(p, P(c.i[i]), P(c.i[i + 1]), P(c.i[i + 2])); if (e < best) best = e; } // a corner with no area gives NaN: passed over
  return best;
}
export function boundsOf(c) {
  if (c.t === 'box') { const m = (c.m ||= turn(c.r || [0, 0, 0])), e = [0, 1, 2].map((k) => abs(m[k]) * c.h[0] + abs(m[3 + k]) * c.h[1] + abs(m[6 + k]) * c.h[2]); return [c.c.map((v, i) => v - e[i]), c.c.map((v, i) => v + e[i])]; }
  if (c.t === 'cyl' || c.t === 'cup') return [[c.c[0] - c.r, c.c[1] - c.h, c.c[2] - c.r], [c.c[0] + c.r, c.c[1] + c.h, c.c[2] + c.r]];
  if (c.t === 'ball') return [c.c.map((v) => v - c.r), c.c.map((v) => v + c.r)];
  if (c.t === 'rod') return [c.a.map((v, i) => min(v, c.b[i]) - c.r), c.a.map((v, i) => max(v, c.b[i]) + c.r)];
  return [0, 1, 2].map((k) => { let lo = 1e9, hi = -1e9; for (let i = k; i < c.v.length; i += 3) (lo = min(lo, c.v[i])), (hi = max(hi, c.v[i])); return [lo, hi]; }).reduce((a, [l, h]) => (a[0].push(l), a[1].push(h), a), [[], []]);
}
/** points all over a shape, about `step` apart, each a little outside it, and how much surface one stands for */
function skinOf(c, step = 0.28) {
  const out = [], e = 0.008;
  if (c.t === 'box') {
    const m = (c.m ||= turn(c.r || [0, 0, 0]));
    for (let k = 0; k < 3; k++) {
      const [a, b] = [(k + 1) % 3, (k + 2) % 3], na = min(60, max(1, round((c.h[a] * 2) / step))), nb = min(60, max(1, round((c.h[b] * 2) / step)));
      for (const s of [-1, 1]) for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) {
        const q = [0, 0, 0]; q[k] = s * (c.h[k] + e); q[a] = c.h[a] * (((i + 0.5) / na) * 2 - 1); q[b] = c.h[b] * (((j + 0.5) / nb) * 2 - 1);
        out.push([c.c[0] + m[0] * q[0] + m[3] * q[1] + m[6] * q[2], c.c[1] + m[1] * q[0] + m[4] * q[1] + m[7] * q[2], c.c[2] + m[2] * q[0] + m[5] * q[1] + m[8] * q[2], (c.h[a] * c.h[b] * 4) / na / nb]);
      }
    }
  } else if (c.t === 'cyl' || c.t === 'cup' || c.t === 'ball') {
    const h = c.t === 'ball' ? c.r * 0.7 : c.h, n = max(6, round((c.r * 6.3) / step)), m = max(1, round((h * 2) / step));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const y = h * (((j + 0.5) / m) * 2 - 1), r = (c.t === 'ball' ? sqrt(max(0, c.r ** 2 - y * y)) : c.r) + e; out.push([c.c[0] + r * sin((i / n) * 6.283), c.c[1] + y, c.c[2] + r * cos((i / n) * 6.283), (c.r * 6.283 * h * 2) / n / m]); }
    if (c.t === 'cyl') for (const s of [-1, 1]) for (let i = 0; i < 6; i++) out.push([c.c[0] + c.r * 0.6 * sin(i), c.c[1] + s * (c.h + e), c.c[2] + c.r * 0.6 * cos(i), (PI * c.r * c.r) / 6]);
  } else if (c.t === 'rod') {
    const u = [0, 1, 2].map((k) => c.b[k] - c.a[k]), l = hypot(...u), n = max(1, round(l / step)), v = abs(u[1]) > l * 0.8 ? [1, 0, 0] : [0, 1, 0], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], wl = hypot(...w) || 1, x = w.map((q) => q / wl), y = [0, 1, 2].map((k) => (u[(k + 1) % 3] * x[(k + 2) % 3] - u[(k + 2) % 3] * x[(k + 1) % 3]) / (l || 1));
    for (let i = 0; i < n; i++) for (let a = 0; a < 4; a++) out.push([...[0, 1, 2].map((k) => c.a[k] + (u[k] * (i + 0.5)) / n + (x[k] * cos(a * 1.5708) + y[k] * sin(a * 1.5708)) * (c.r + e)), (6.283 * c.r * l) / n / 4]);
  } else {
    const P = (i) => [c.v[i * 3], c.v[i * 3 + 1], c.v[i * 3 + 2]];
    for (let i = 0; i < c.i.length; i += 3) for (const q of onTri(P(c.i[i]), P(c.i[i + 1]), P(c.i[i + 2]), step)) out.push(q);
  }
  return out;
}
export function onTri(a, b, c, step) {
  const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]), A = hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  if (A < 1e-6) return [];
  const n = min(90, max(1, ceil(max(hypot(...u), hypot(...v), hypot(...[0, 1, 2].map((k) => u[k] - v[k]))) / step))), out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { const s = (i + 1 / 3) / n, t = (j + 1 / 3) / n; out.push([...[0, 1, 2].map((k) => a[k] + u[k] * s + v[k] * t), A / ((n * (n + 1)) / 2)]); }
  return out;
}
/** things looked up by place */
export class Grid {
  constructor() { this.m = new Map(); }
  put(o, lo, hi, test) {
    for (let x = floor((lo[0] - NEAR) / CELL); x <= floor((hi[0] + NEAR) / CELL); x++) for (let y = floor((lo[1] - NEAR) / CELL); y <= floor((hi[1] + NEAR) / CELL); y++) for (let z = floor((lo[2] - NEAR) / CELL); z <= floor((hi[2] + NEAR) / CELL); z++) {
      if (test && !test((x + 0.5) * CELL, (y + 0.5) * CELL, (z + 0.5) * CELL)) continue;
      const k = key((x + 0.5) * CELL, (y + 0.5) * CELL, (z + 0.5) * CELL), l = this.m.get(k);
      l ? l.push(o) : this.m.set(k, [o]);
    }
  }
  at(p) { return this.m.get(key(p[0], p[1], p[2])) || []; }
}
const BIG = [-32, 34, -13, 20, -46, 46],
  inTown = (p) => p[0] > BIG[0] && p[0] < BIG[1] && p[1] > BIG[2] && p[1] < BIG[3] && p[2] > BIG[4] && p[2] < BIG[5];
/** every drawn triangle near enough to touch: [a, b, c, item number] */
export function drawn(outs) {
  const T = [];
  outs.forEach((o, n) => {
    if (o.zone === 'far') return;
    for (const [k, g] of Object.entries(o.geo)) {
      if (/pic|mark/.test(k)) continue;
      const P = (i) => [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]];
      for (let i = 0; i < g.i.length; i += 3) T.push([P(g.i[i]), P(g.i[i + 1]), P(g.i[i + 2]), n]);
    }
    for (const q of o.plants) for (const l of limbsOf(q).lumps) { const { v, i } = lumpMesh(l, q.far); for (let k = 0; k < i.length; k += 3) T.push([v[i[k]], v[i[k + 1]], v[i[k + 2]], n]); }
  });
  return T;
}
export const gridOf = (shapes) => { const G = new Grid(); for (const c of shapes) G.put(c, ...boundsOf(c), c.t === 'mesh' || c.r?.some?.((v) => v) ? (x, y, z) => dist(c, [x, y, z]) < CELL : null); return G; };
export const gridOfTris = (T) => { const G = new Grid(); for (const t of T) { const lo = [0, 1, 2].map((k) => min(t[0][k], t[1][k], t[2][k])), hi = [0, 1, 2].map((k) => max(t[0][k], t[1][k], t[2][k])); G.put(t, lo, hi, (x, y, z) => pointTri([x, y, z], t[0], t[1], t[2]) < CELL); } return G; };
/** how much of a shape a ball could reach, and how much of that is drawn, in square metres */
export function seen(c, shapes, tris, step) {
  let all = 0, ok = 0, bare = null;
  for (const q of skinOf(c, step)) {
    if (shapes.at(q).some((o) => o !== c && o.t !== 'mesh' && o.t !== 'cup' && dist(o, q) < -0.002)) continue;
    all += q[3];
    if (tris.at(q).some((t) => pointTri(q, t[0], t[1], t[2]) < NEAR + 0.008)) ok += q[3];
    else bare ||= q;
  }
  return { all, ok, bare };
}
/** their loose triangles come in lots of 400 from all over the town: cut into pieces that hang together */
function apart(c) {
  if (c.t !== 'mesh') return [c];
  const at = new Map(), up = [], id = [], root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < c.v.length / 3; i++) { const k = [0, 1, 2].map((e) => round(c.v[i * 3 + e] * 200)).join(); if (!at.has(k)) at.set(k, i), (up[i] = i); id[i] = at.get(k); }
  for (let i = 0; i < c.i.length; i += 3) (up[root(id[c.i[i + 1]])] = root(id[c.i[i]])), (up[root(id[c.i[i + 2]])] = root(id[c.i[i]]));
  const L = new Map();
  for (let i = 0; i < c.i.length; i += 3) { const r = root(id[c.i[i]]); (L.get(r) || L.set(r, []).get(r)).push(...c.i.slice(i, i + 3)); }
  return L.size < 2 ? [c] : [...L.values()].map((ix) => mesh({ ...c }, ix.map((i) => c.v.slice(i * 3, i * 3 + 3))));
}
/** a mesh from corners, three to a triangle */
function mesh(c, P) {
  const at = new Map();
  (c.v = []), (c.i = []);
  for (const p of P) { const k = p.map((v) => round(v * 1000)).join(); if (!at.has(k)) at.set(k, c.v.length / 3), c.v.push(...p); c.i.push(at.get(k)); }
  const [lo, hi] = boundsOf(c);
  (c.c = lo.map((v, i) => (v + hi[i]) / 2)), (c.h = lo.map((v, i) => (hi[i] - v) / 2));
  return c;
}
/** and put together again with their neighbours */
function together(L) {
  const lots = new Map(), out = [];
  for (const c of L) {
    if (c.t !== 'mesh' || c.i.length > 150) { out.push(c); continue; }
    const k = [c.s, c.p, c.aim, ...c.c.map((v) => floor(v / 3))].join();
    (lots.get(k) || lots.set(k, []).get(k)).push(c);
  }
  for (const l of lots.values()) for (let n = 0; n < l.length; n += 24) { const q = l.slice(n, n + 24); out.push(q.length < 2 ? q[0] : mesh({ ...q[0] }, q.flatMap((c) => c.i.map((i) => c.v.slice(i * 3, i * 3 + 3))))); }
  return out;
}
export function fit(items, outs, theirs) {
  const t0 = Date.now(), tick = (w) => console.error(w, ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  const T = drawn(outs), tris = gridOfTris(T), said = [], drops = {}, swaps = {}, count = (o, k, n = 1) => (o[k] = (o[k] || 0) + n);
  tick(T.length + ' triangles laid out');
  // the toys first: theirs go, ours come
  const boxes = [];
  outs.forEach((o, i) => {
    if (!SWAP.has(items[i].kind) || o.zone === 'far') return;
    const own = [...o.col, ...o.more], S = new Set(own.map((c) => c.s));
    if (!own.length) return;
    const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
    for (const c of own) { const [a, b] = boundsOf(c); for (let k = 0; k < 3; k++) (lo[k] = min(lo[k], a[k])), (hi[k] = max(hi[k], b[k])); }
    boxes.push({ lo, hi, S, kind: items[i].kind });
  });
  let A = [...theirs.col.map((c) => ({ ...c, aim: 1 })), ...theirs.more.map((c) => ({ ...c }))].flatMap(apart).filter((c) => {
    if (c.s === 'city' || !inTown(c.c)) return count(drops, 'outside the town'), false;
    const b = boxes.find((b) => b.S.has(c.s) && [0, 1, 2].every((k) => c.c[k] > b.lo[k] - 0.12 && c.c[k] < b.hi[k] + 0.12));
    if (b) return count(swaps, b.kind), false;
    return true;
  });
  A.sort((a, b) => (a.t === 'mesh') - (b.t === 'mesh')); // the quick ones first
  let G = gridOf(A);
  tick(A.length + ' shapes laid out');
  const holes = {};
  A = A.filter((c) => {
    const { all, ok, bare } = seen(c, G, tris);
    if (all < 1e-4 || ok / all >= 0.5) return true;
    const [lo, hi] = boundsOf(c), e = [0, 1, 2].map((k) => hi[k] - lo[k]).sort((a, b) => a - b), thin = c.t === 'box' ? min(...c.h) * 2 : e[0];
    if (c.t !== 'box' ? e[2] < 2.4 || thin < 0.36 : thin < 0.36 || e[2] < 1.3) return count(drops, c.s), false;
    (holes[c.s] ||= []).push(`${c.t} ${lo.map((v) => +v.toFixed(2))} .. ${hi.map((v) => +v.toFixed(2))} bare ${(all - ok).toFixed(1)} m2 of ${all.toFixed(1)} at ${bare.slice(0, 3).map((v) => +v.toFixed(2))}`);
    return true;
  });
  G = gridOf(A);
  tick('theirs looked at');
  // ours, where theirs leave something bare
  const need = new Set(), miss = {};
  outs.forEach((o, i) => { if (SWAP.has(items[i].kind) && o.zone !== 'far') for (const c of [...o.col, ...o.more]) need.add(c); });
  const own = outs.map((o) => (o.zone === 'far' ? null : gridOf([...o.col, ...o.more])));
  for (const [a, b, c, n] of T) {
    if (SWAP.has(items[n].kind)) continue;
    for (const q of onTri(a, b, c, 0.3)) {
      if (!inTown(q) || G.at(q).some((s) => dist(s, q) < NEAR)) continue;
      let hit = 0;
      for (const s of own[n].at(q)) if (abs(dist(s, q)) < 0.06) need.add(s), (hit = 1);
      if (!hit) { const m = (miss[items[n].id] ||= { m2: 0, at: q }); m.m2 += q[3]; }
    }
  }
  tick('ours looked at');
  const col = [], more = [], neat = (c) => { const q = {}; for (const k of ['t', 's', 'p', 'c', 'h', 'r', 'a', 'b', 'v', 'i', 'of', 'loose']) if (c[k] !== undefined && c[k] !== null) q[k] = k === 'i' ? c[k] : Array.isArray(c[k]) ? c[k].map((v) => +v.toFixed(k === 'r' ? 5 : 3)) : typeof c[k] === 'number' ? +c[k].toFixed(3) : c[k]; return q; };
  for (const c of together(A)) (c.aim ? col : more).push(neat(c));
  let ours = 0;
  outs.forEach((o) => { if (o.zone === 'far') return; for (const c of o.col) if (need.has(c)) col.push(neat(c)), ours++; for (const c of o.more) if (need.has(c)) more.push(neat(c)), ours++; });
  col.sort((a, b) => (b.t === 'cup') - (a.t === 'cup'));
  const line = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ');
  said.push(`theirs kept ${A.length}, ours added ${ours}, together ${col.length} + ${more.length}`);
  said.push('toys that bring their own shape: ' + line(swaps));
  said.push('their small shapes with nothing drawn there any more: ' + line(drops));
  said.push('BIG shapes nobody can see: ' + Object.entries(holes).map(([k, v]) => `\n  ${k} (${v.length}): ` + v.slice(0, 6).join('\n    ')).join(''));
  said.push('drawn, but a ball goes through: ' + Object.entries(miss).sort((a, b) => b[1].m2 - a[1].m2).slice(0, 40).map(([k, v]) => `\n  ${k} ${v.m2.toFixed(2)} m2, first at ${v.at.slice(0, 3).map((q) => +q.toFixed(2))}`).join(''));
  return { solid: { col, more }, report: said.join('\n'), holes, miss };
}
