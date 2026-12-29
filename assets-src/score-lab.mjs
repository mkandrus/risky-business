// What the games for points pay, tried out by three simulated players with the game's own score (game/js/score.js): where the chalk box goes in
// a town and what the medals should cost. docs/plans/challenges.md, section 6
//   node assets-src/score-lab.mjs <place>        one line of JSON at the end is what belongs in game/js/adventure/medals.js
import { town, readPlace } from './mapfile.mjs';
const { solve, simulate, FLOOR, Judge } = await import('../game/js/shots.js');
const { Hard, Wear, base, times, targetsOf, wobbled, PAY } = await import('../game/js/score.js');
const { Danger, dangerStep } = await import('../game/js/danger.js');
const { ROSTER } = await import('../game/js/adventure/roster.js');
const { hypot } = Math;
const id = process.argv[2],
  real = id === 'wedding' ? 'snowhouse' : id;
let ch = ROSTER[real].challengers.find((c) => c.mode === 'jam');
if (id === 'wedding') ch = { ...ch, ...ch.wedding };
const { phys, cf } = await town(id),
  P0 = await readPlace(id),
  P = P0.place || P0,
  ball = { r: 0.033, e: 0.88, ex: 0.6 };
let seed = 11;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const no = { back: false, spin: false, air: false, jump: false, into: null, sac: false };

// ---- where: flat, open to the sky, room to stand, near the host
const tall = (x, y, z) => phys.near(x, y + 0.85, z, 0, 'crew').d > 0.3 && phys.near(x, y + 1.5, z, 0, 'crew').d > 0.25;
function open(x, y0, z, half = 1.25) {
  const y = phys.ground(x, y0 + 1.2, z, 0, 'crew');
  let bad = 0;
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const X = x + (i * half) / 2,
        Z = z + (j * half) / 2,
        h = phys.ground(X, y + 1.9, Z, 0, 'crew'),
        q = { x: X, y: h, z: Z };
      // people are kept out of some places by the town itself, not by anything solid
      cf.walk?.(q);
      if (Math.abs(h - y) < 0.1 && tall(X, h, Z) && hypot(q.x - X, q.z - Z) < 0.05) continue;
      if (!i && !j) return null;
      bad++;
    }
  if (bad > 3) return null; // something small in a corner is all right
  const r = cf.play;
  if (r && (x < r[0] || x > r[1] || z < r[2] || z > r[3])) return null;
  return { y, bad };
}
const [hx, hy, hz] = ch.at,
  near = [...cf.spots]
    .map(([x, z, f = 0]) => ({ x, z, y: phys.ground(x, f + 1.5, z) }))
    .sort((a, b) => hypot(a.x - hx, a.z - hz) - hypot(b.x - hx, b.z - hz));
const cand = [];
for (const c of [{ x: hx, y: hy, z: hz }, ...near.slice(0, 5)])
  for (const r of [0, 1.2, 2.4, 3.6, 5, 6.5])
    for (let i = 0; i < (r ? 8 : 1); i++) {
      const x = c.x + Math.sin(i * 0.785 + r) * r,
        z = c.z + Math.cos(i * 0.785 + r) * r;
      globalThis.game = { me: { a: { pos: { x, y: c.y, z } } } };
      const o = open(x, c.y, z);
      if (o && hypot(x - hx, z - hz) > 1.8 && cand.every((q) => hypot(q.x - x, q.z - z) > 1))
        cand.push({ x, y: o.y, z, bad: o.bad, d: hypot(x - hx, z - hz) });
    }
const look = (w, tries, enough) => {
  globalThis.game.me.a.pos = w;
  let o = [];
  for (const q of solve(phys, P, {}, w, { x: w.x, y: w.y + 1.5, z: w.z }, ball, { rnd, tries, enough, parts: 0.3 })) o = q; // prettier-ignore
  return o;
};
for (const c of cand.sort((a, b) => a.bad - b.bad || a.d - b.d).slice(0, 14)) {
  const l = look(c, 220, 45);
  c.n = new Set(l.flatMap((q) => targetsOf(q.call, false))).size;
  c.lost = l.slice(0, 12).filter((q) => dangerStep(new Danger(phys, cf, q.b, 12).finish()) > 1).length / 12;
  c.ok = 1;
}
const worthy = (c) => c.n - c.lost * 6 - c.d * 0.15 - c.bad * 3;
const boxes = cand.filter((c) => c.ok).sort((a, b) => worthy(b) - worthy(a));
const box = boxes[0];
console.log(`===== ${id}: ${cand.length} places for a box. Chosen`, box && [box.x, box.y, box.z].map((v) => +v.toFixed(2)), 'blocked', box?.bad, 'targets', box?.n, 'risky', box?.lost.toFixed(2)); // prettier-ignore

// ---- throws from four places: the box and three others
const from = [box || near[0], ...near.filter((q) => !box || hypot(q.x - box.x, q.z - box.z) > 3)].slice(0, 4);
const pool = from.flatMap((w, at) =>
  look(w, at ? 420 : 700, at ? 18 : 36).map((q) => ({ b: q.b, w, at, call: { ...no, hits: q.call.hits }, t: q.got.t })),
);
/** throw it: what it hits, whether the line is made, when it can be caught */
function fly(b0, w, call) {
  const b = { ...b0 },
    j = new Judge(call || { ...no, hits: [] }, true),
    hits = [];
  let t = 0;
  simulate(
    phys,
    b,
    3.6,
    (e) => {
      j.feed(e);
      if (j.fail) return false;
      if (e.v > 0.8 && phys.surf[e.s]?.call && !phys.surf[e.s].shy && hits.at(-1) !== e.s) hits.push(e.s);
    },
    (q, i) => {
      if (i % 2 || !(call ? j.ready : hits.some((h) => !FLOOR(h)))) return;
      const at = q.t - b0.t,
        h = q.y - w.y;
      if (at < 0.25 || h < 0.35 || h > 1.95) return;
      if (hypot(q.x - w.x, q.z - w.z) < 0.55 + 3.8 * Math.max(0, at - 0.4)) return !(t = at);
    },
  );
  return t ? { t, hits: hits.slice(0, 5), extra: j.extra } : null;
}
const PL = {
  beginner: { k: 2, hands: 0.75, wait: 5, look: 1, skill: 2 },
  regular: { k: 1, hands: 0.9, wait: 3.6, look: 5, skill: 6 },
  expert: { k: 0.5, hands: 0.97, wait: 2.6, look: 25, skill: 12 },
};
const V = 4,
  pay = (hard, call, how, extra) => base(hard, call, phys.surf) * times(how, extra);
for (const [n, p] of Object.entries(PL))
  for (const q of pool)
    (q.o ||= {})[n] = Array.from({ length: V }, () => {
      const b = wobbled(
          q.b,
          [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1].map((v) => v * p.k),
        ),
        r = {},
        hard = (c) => new Hard(phys, P, b, q.w, c).finish(),
        u = fly(b, q.w, null);
      if (u) {
        const c = { ...no, hits: u.hits };
        r.none = { t: u.t, v: pay(hard(c), c, 'none', 0), ids: targetsOf(c, false) };
      }
      if (n === 'beginner') return r;
      const m = fly(b, q.w, q.call);
      if (m) r.normal = { t: m.t, v: pay(hard(q.call), q.call, 'normal', m.extra), ids: targetsOf(q.call, true) };
      if (r.none && !(r.normal?.v > r.none.v)) r.normal = r.none;
      const x = { ...q.call, exact: true },
        e = n === 'expert' && fly(b, q.w, x);
      if (e) r.exact = { t: e.t, v: pay(hard(x), x, 'exact', 0), ids: targetsOf(x, true) };
      return r;
    });
const mean = (l, f) => l.reduce((a, q) => a + f(q), 0) / l.length;
function play(n, kind) {
  const p = PL[n],
    pl = kind === 'box' ? pool.filter((q) => !q.at) : pool,
    wear = kind === 'best' ? null : new Wear(),
    how = n === 'beginner' ? ['none'] : n === 'regular' ? ['normal'] : ['normal', 'exact'];
  let left = 60,
    throws = { jam: 99, best: 5, box: 8 }[kind],
    sum = 0,
    top = 0;
  while (throws-- > 0) {
    let best = null;
    for (let i = 0; i < p.look; i++) {
      const q = pl[Math.floor(rnd() * pl.length)];
      for (const w of how) {
        const f = wear ? wear.of(targetsOf(q.call, w !== 'none')) : 1,
          v = mean(q.o[n], (r) => (kind === 'best' ? Math.max(0, (r[w]?.v || 0) - top) : (r[w]?.v || 0) * f));
        if (!best || v > best.v) best = { q, w, v };
      }
    }
    const last = kind === 'jam' && left <= 0,
      hit = best.q.o[n][Math.floor(rnd() * V)][best.w];
    left -= (hit?.t ?? 1.6) + p.wait;
    if (hit && rnd() < p.hands) {
      const g = Math.round((hit.v + p.skill) * (wear ? wear.of(hit.ids) : 1)) * (last ? 2 : 1);
      wear?.use(hit.ids);
      sum += g;
      top = Math.max(top, g);
    }
    if (last) break;
  }
  return kind === 'best' ? top : sum;
}
const out = {};
for (const kind of ['jam', 'best', 'box']) {
  const at = {};
  for (const n of Object.keys(PL)) {
    const s = Array.from({ length: 400 }, () => play(n, kind)).sort((a, b) => a - b);
    at[n] = [0.2, 0.5, 0.8].map((v) => Math.round(s[Math.floor(v * 399)]));
  }
  const r = (v) => Math.max(10, Math.round(v / 10) * 10),
    b = r(at.beginner[1]), // every second try of somebody who has never played
    s = Math.max(b + 20, r(at.regular[1])),
    g = Math.max(s + 20, r((at.regular[2] + at.expert[0]) / 2));
  out[kind] = [b, s, g, Math.max(g + 20, r(at.expert[1]))];
  console.log(' ', kind.padEnd(5), JSON.stringify(at), 'medals', out[kind].join(' '));
}
console.log(JSON.stringify({ id, jam: out.jam, best: out.best, box: box && { at: [box.x, box.y, box.z].map((v) => +v.toFixed(2)), medals: out.box }, sec: Math.round(performance.now() / 1000) })); // prettier-ignore
