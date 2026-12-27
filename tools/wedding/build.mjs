// The house of the wedding: the snow house without its winter. Takes snowhouse.json, leaves out everything that is snow, bare or for Christmas, and
// writes game/wedding/wedding.json: house, porch, steps, pergola, fences, neighbours, cars. The ground, the trees and all of the party are code
// (game/wedding/). Never edit the JSON by hand:
//   node tools/wedding/build.mjs && node assets-src/holds.mjs wedding
import fs from 'node:fs';
import { Place, rgb } from '../snowhouse/kit.mjs';
import { K, open, pieces } from '../snowhouse/mesh.mjs';
import { Physics } from '../../game/js/physics.js';
const FROM = new URL('../../game/snowhouse/snowhouse.json', import.meta.url),
  TO = new URL('../../game/wedding/wedding.json', import.meta.url),
  d = JSON.parse(fs.readFileSync(FROM)),
  { min, max, abs, hypot } = Math;
/** names of what goes: winter, everything that grows (it comes back in leaf), and furniture the party has its own of */
const WINTER = new Set(
    'bank slush snowman sled truckbed wreath cane mint tree birch spruce bush holly hedge hoopla shade lantern'.split(
      ' ',
    ),
  ),
  PARTY = new Set('sofa fire table chair cooler bartable stool umbrella'.split(' ')),
  inn = (p, [x0, x1, z0, z1]) => p[0] > x0 && p[0] < x1 && p[2] > z0 && p[2] < z1;
/** s: the name of a thing, p: its middle in the measure of the old file */
function goes(s, p) {
  if (WINTER.has(s)) return true;
  if (PARTY.has(s)) return p[0] > 5 && p[1] < 3; // the porch keeps its table and chairs, the lower yard its ping-pong
  if (s === 'bench') return p[0] > 12;
  if (s === 'sign') return p[2] < -9; // red, white and green flags
  if (s === 'misc')
    return (
      inn(p, [-1.1, 0.3, -5.8, -5.1]) || // a tree nailed together from slats
      inn(p, [4.2, 13, -7.8, -6.9]) || // the trunks of the firs along the north fence, including the two at the gate
      inn(p, [30.2, 31.1, 6.5, 12.2]) || // the trunks of the firs along the east stone wall
      inn(p, [-3.6, -2.1, -13.7, -12.2]) || // front-yard birch/tree core
      (p[1] < 2.0 && inn(p, [7.0, 12.0, 4.4, 8.6])) // leftover patio seating slats in front of the DJ
    );
  if (s === 'rocks') return inn(p, [28.6, 29.4, 15, 15.8]); // a black stone in front of the big rock
  if (s === 'lamp') return inn(p, [1.6, 1.9, -9.4, -9]); // it stood in the big pot by the steps: that has flowers in it now
  if (s === 'bath') return true; // the garden has its own, with two bowls and water: parts/garden/roses.js
  if (s === 'planter')
    return (
      inn(p, [0.7, 1.75, -10.4, -8.9]) || // presents, and a pot with a snowman in it
      inn(p, [-13.0, -11.6, -3.0, -1.6]) || // ghost planter on the west side path
      (p[1] > 0.7 && inn(p, [1.7, 2.3, -9.4, -8.6])) // bare winter stalk rod in front pot
    );
  return false;
}
// ---------- the fire corner is carried to the lawn first
const P = new Place(d);
{
  const set = P.take([7.25, 11.72, -0.05, 1.05, 4.55, 8.42], { cards: false, mat: (k, c) => k !== 'snow' && c.join() !== '42,37,32', solid: (c) => /^(sofa|fire)$/.test(c.s) }); // prettier-ignore
  P.fire = set;
}
// ---------- the arbour: only its timber. The bare vine goes. And the swings with the play tower and the slide
{
  const box = [12.9, 16.3, -0.1, 3.4, -6.2, -3.0],
    timber = /^(181,167,146|156,144,126|109,94,82|120,103,90|98,85,74|87,75,66)$/,
    vine = /^(149,121,106|167,136,119|142,118,105|161,134,119)$/;
  P.arbour = P.take(box, { cards: false, mat: (k, c) => k === 'wood' && timber.test(c.join()), solid: (c) => c.s === 'pergola' && c.t === 'box' }); // prettier-ignore
  P.take(box, { cards: false, mat: (k, c) => k === 'matte' && vine.test(c.join()), solid: (c) => c.s === 'pergola' });
  P.play = P.take([-5.1, 0.6, -1.85, 2.1, 10, 14.5], { cards: false, mat: (k, c) => k !== 'snow' && !/^1[1-5]\d,1[2-5]\d,1[3-5]\d$/.test(c.join()), solid: (c) => /^(swing|slide)$/.test(c.s) }); // prettier-ignore
}
const before = { ...d, col: P.col, more: P.more },
  phys = new Physics(before, {});
// ---------- what is drawn, asked piece by piece which solid it belongs to
const mid = (T, V) => [0, 1, 2].map((k) => T.reduce((s, i) => s + V[i][k], 0) / 3),
  gone = [], // triangles of snow that lay on things: their shapes go too
  roofs = [];
const near = (p) => {
  const h = phys.near(p[0] * K, p[1] * K, p[2] * K, 0, null, true);
  return h.d < 0.2 ? h.s : null;
};
/** something other than snow is drawn just below this spot */
const under = (() => {
  const L = [];
  for (const [k, g] of Object.entries(P.g))
    if (!/snow|glass|leaf/.test(k)) for (const t of g.T) L.push(t.map((i) => g.V[i]));
  return ([x, y, z]) =>
    L.some(([a, b, c]) => {
      if (max(a[0], b[0], c[0]) < x || min(a[0], b[0], c[0]) > x || max(a[2], b[2], c[2]) < z || min(a[2], b[2], c[2]) > z) return false; // prettier-ignore
      const q = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (abs(q) < 1e-9) return false;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / q,
        v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / q,
        h = u * a[1] + v * b[1] + (1 - u - v) * c[1];
      return u >= 0 && v >= 0 && u + v <= 1 && h < y && h > y - 0.35;
    });
})();
/** the wooden fences were new and yellow. That summer they were old: silver grey, posts and rails darker, each stretch a little different */
const OLD = {
  seen: 0,
  dye(g, q, i) {
    const flat = q.t.length <= 2,
      tall = q.hi[1] - q.lo[1] > 1.6,
      wide = max(q.hi[0] - q.lo[0], q.hi[2] - q.lo[2]) > 0.5,
      base = flat ? '#69666a' : tall && wide ? ['#bcc3cf', '#adb4c0', '#c6ccd6', '#b3b9c4'][i % 4] : tall ? '#98a0ac' : '#a4abb6', // prettier-ignore
      c = rgb(base);
    for (const t of q.t) for (const j of g.T[t]) g.V[j].splice(6, 3, ...c);
    this.seen++;
  },
};
/** the stone steps to the lower yard are plain pale concrete, like the patio. The hips of last year's roses are gone */
const STEP = /^(160,163,164|146,150,154|169,170,168|104,109,116)$/,
  HIP = /^(180,70,58|143,138,92)$/,
  stairs = (k, q) => k === 'matte' && STEP.test(q.col.join()) && q.lo[0] > 0 && q.hi[0] < 2.8 && q.lo[2] > 9.3 && q.hi[2] < 10.8; // prettier-ignore
const count = {};
for (const [k, g] of Object.entries(P.g)) {
  const out = new Set(),
    white = /(^|:)snow$/.test(k);
  for (const q of pieces(g)) {
    if (white) {
      // the roof of a house next door is only its snow: that becomes the roof
      const c = q.t.map((i) => mid(g.T[i], g.V)),
        roof = q.lo[1] > 2.2 && q.t.length <= 24 && q.hi[0] - q.lo[0] > 3.4 && !c.some(under);
      if (roof) roofs.push([k, q.t.map((i) => g.T[i].map((j) => g.V[j]))]);
      else gone.push(...c.map((p) => p.map((v) => v * K)));
      q.t.forEach((i) => out.add(i));
      continue;
    }
    const n = min(7, q.t.length),
      votes = {};
    for (let i = 0; i < n; i++) {
      const s = near(mid(g.T[q.t[Math.floor(((i + 0.5) / n) * q.t.length)]], g.V));
      if (s) votes[s] = (votes[s] || 0) + 1;
    }
    const s = Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0],
      p = [0, 1, 2].map((i) => (q.lo[i] + q.hi[i]) / 2);
    const twig = s === 'planter' && k === 'matte' && q.col.join() === '143,138,92'; // bare stalks in the pots
    if (s === 'boards' && /(^|:)wood$/.test(k)) OLD.dye(g, q, OLD.seen);
    if (stairs(k, q)) for (const t of q.t) for (const j of g.T[t]) g.V[j].splice(6, 3, 212, 198, 182);
    if (k === 'matte' && HIP.test(q.col.join()) && q.t.length === 8 && inn(p, [3.9, 6, 8.9, 12.4]))
      q.t.forEach((i) => out.add(i));
    // icicles along the eaves
    if (k.endsWith('plastic') && q.t.length === 3 && q.col.join() === '223,234,245') q.t.forEach((i) => out.add(i));
    const core = q.col.join() === '34,48,29'; // the dark insides of firs
    if (
      k === 'own:bark' ||
      k === 'leaf' ||
      twig ||
      core ||
      (k === 'glow' && inn(p, [1.6, 1.9, -9.4, -9])) ||
      (!s && q.lo[1] > 10.8 && !k.startsWith('far:')) ||
      (s && goes(s, p))
    )
      q.t.forEach((i) => out.add(i)), (count[s] = (count[s] || 0) + 1);
  }
  g.T = g.T.filter((t, i) => !out.has(i));
}
P.dye('matte', '#4d4f54', '#83776c'); // our own roof was only ever seen under snow
// concrete that was blue beside the snow is a warm pale grey in August
for (const v of P.g.conc.V) if (v[8] >= v[6] - 2) v.splice(6, 3, ...[1.07, 1.0, 0.92].map((k, i) => Math.min(255, Math.round(((v[6] + v[7] + v[8]) / 3) * k)))); // prettier-ignore
// roofs in quiet greys and browns, each house its own
const TONES = ['#8b8077', '#7f7a80', '#94836f', '#77797f', '#8a7468'];
roofs.forEach(([k, T], i) => {
  const g = (P.g[k.replace('snow', 'matte')] ||= { V: [], T: [], uv1: false, rest: {} }),
    c = rgb(TONES[(i * 3 + Math.round(abs(T[0][0][0]))) % 5]);
  for (const t of T) g.T.push(t.map((v) => g.V.push([...v.slice(0, 6), ...c, ...v.slice(9)]) - 1));
});
delete P.g.snow;
delete P.g['far:snow'];
// ---------- what is solid
const key = (p) => p.map((v) => Math.round(v / 0.03)).join(),
  spots = new Map();
for (const p of gone) (spots.get(key(p)) || spots.set(key(p), []).get(key(p))).push(p);
const snowy = (p) => {
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) {
    const l = spots.get([p[0] / 0.03, p[1] / 0.03, p[2] / 0.03].map((v, i) => Math.round(v) + [a, b, c][i]).join()); // prettier-ignore
    if (l?.some((q) => hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.012)) return true;
  } // prettier-ignore
  return false;
};
const melt = (c) => {
  if (c.s === 'ground') return c.t === 'mesh' ? null : c; // uneven ground was snow. game/wedding/base/ground.js brings its own
  const V = c.t === 'mesh' && Array.from({ length: c.v.length / 3 }, (_, i) => c.v.slice(i * 3, i * 3 + 3)),
    p = c.c.map((v) => v / K);
  if (c.t !== 'mesh') return goes(c.s, p) ? null : c;
  const I = [];
  for (let i = 0; i < c.i.length; i += 3) {
    const t = c.i.slice(i, i + 3),
      m = mid(t, V);
    if (snowy(m) || goes(c.s, m.map((v) => v / K))) continue; // prettier-ignore
    I.push(...t);
  }
  if (!I.length) return null;
  if (I.length === c.i.length) return c;
  const at = new Map(),
    v = [],
    i = I.map((j) => (at.has(j) || at.set(j, v.push(...V[j]) / 3 - 1), at.get(j))),
    lo = [0, 1, 2].map((k) => v.reduce((m, q, e) => (e % 3 === k ? min(m, q) : m), 1e9)),
    hi = [0, 1, 2].map((k) => v.reduce((m, q, e) => (e % 3 === k ? max(m, q) : m), -1e9));
  return { ...c, v, i, c: lo.map((q, k) => (q + hi[k]) / 2), h: lo.map((q, k) => (hi[k] - q) / 2) };
};
P.col = P.col.map(melt).filter(Boolean);
P.more = P.more.map(melt).filter(Boolean);
P.put(P.fire, [16.32, 0, 6.7]); // right beside the big rock, with 0.65 m between them to climb it
P.put(P.arbour, [-1.859, 0, -1.548]); // its middle at (17.2, -8.3): ARBOUR in game/wedding/plan.js
P.put(P.play, [-5 / K, 0, 0]); // 5 metres away from the stairs
// ---------- the file
const out = P.file();
for (const m of Object.values(out.mesh)) delete m.uv1; // the picture of baked light had snow in it
for (const k of ['cards', 'lm', 'snow', 'sunColor', 'sunPower']) delete out[k];
out.name = 'wedding';
const used = new Set([...out.col, ...out.more].flatMap((c) => [c.s, c.p]));
for (const k of Object.keys(out.surf)) if (!used.has(k)) delete out.surf[k];
Object.assign(out.surf, {
  ground: { label: 'the ground', mat: 'grass', call: true, risk: 0 },
  roof: { ...out.surf.roof, mat: 'tiles' },
  hill: { ...out.surf.hill, label: 'the grassy ramp', mat: 'grass' },
  well: { ...out.surf.well, mat: 'rough' },
});
const s = JSON.stringify(out);
fs.writeFileSync(TO, s);
const all = Object.values(out.mesh).reduce((n, m) => n + open(m).T.length, 0);
console.log(`wedding.json: ${(s.length / 1e6).toFixed(1)} MB, ${all} triangles, ${out.col.length} + ${out.more.length} solids; ${roofs.length} roofs, ${OLD.seen} pieces of fence; gone:`, count); // prettier-ignore
