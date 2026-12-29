// How the planned score of the challenge games pays, against the one in the game, and three simulated players. docs/plans/challenges.md. node assets-src/score-lab.mjs <place> [x z]
import { town, readPlace } from './mapfile.mjs';
const { sturdiness, solve, simulate, FLOOR, Judge, meet } = await import('../game/js/shots.js');
const { ROSTER } = await import('../game/js/adventure/roster.js');
const { Danger, Spot, imagine } = await import('../game/js/danger.js');
const { sin, cos, hash } = await import('../game/js/sim/dmath.js');
const { parent } = await import('../game/js/parts.js');
const id = process.argv[2],
  real = id === 'wedding' ? 'snowhouse' : id;
let ch = ROSTER[real].challengers.find((c) => c.mode === 'jam');
if (id === 'wedding') ch = { ...ch, ...ch.wedding };
const { phys, cf } = await town(id),
  P0 = await readPlace(id),
  P = P0.place || P0,
  ball = { r: 0.033, e: 0.88, ex: 0.6 };
const a = process.argv[4] ? [+process.argv[3], 0, +process.argv[4]] : ch.at,
  x = a[0],
  z = a[2],
  y = phys.ground(x, a[1] + 1.5, z),
  who = { x, y, z };
globalThis.game = { me: { a: { pos: who } } };
let s = 11;
const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
// ---- the line: called things in order, extras counted
class Line extends Judge {
  constructor(hits, exact) {
    super({ hits, sac: false }, true);
    this.exact = exact;
    this.extra = 0;
    this.home = false;
  }
  feed(e) {
    const r = super.feed(e);
    if (r === 'extra' || r === 'near') {
      if (this.ready && FLOOR(e.s) && !this.home && !this.exact) this.home = true;
      else this.extra++;
      if (this.exact) this.fail ||= 'extra';
    }
    return r;
  }
}
// ---- the reference hand: 3 sizes, 8 fixed wobbles each
const SIZES = [0.5, 1, 2],
  SP = 0.04,
  ANG = (2 * Math.PI) / 180;
const off = (b, r1, r2, r3, k) => {
  const h = Math.sqrt(b.vx * b.vx + b.vz * b.vz) || 1e-6,
    f = 1 + r1 * SP * k,
    A = r2 * ANG * k,
    B = r3 * ANG * k,
    c = cos(A),
    q = sin(A);
  const nh = h * cos(B) - b.vy * sin(B),
    nv = b.vy * cos(B) + h * sin(B),
    dx = b.vx / h,
    dz = b.vz / h;
  return { ...b, vx: (dx * c - dz * q) * nh * f, vz: (dx * q + dz * c) * nh * f, vy: nv * f };
};
const MEET = { speed: 3.8, react: 0.4, T: 3.6 };
let sims = 0;
const catchIt = (b0, w, j) => {
  const b = { ...b0 },
    t0 = b.t;
  let got = null;
  simulate(
    phys,
    b,
    3.6,
    (e) => {
      j.feed(e);
      if (j.fail) return false;
    },
    (q, i) => {
      if (i % 2) return;
      const t = q.t - t0;
      if (t < 0.25 || !j.ready) return;
      const h = q.y - w.y;
      if (h < 0.35 || h > 1.95) return;
      if (Math.hypot(q.x - w.x, q.z - w.z) < 0.55 + 3.8 * Math.max(0, t - 0.4)) {
        got = { t, extra: j.extra };
        return false;
      }
    },
  );
  return got;
};
const good = (b, hits, exact) => {
  sims++;
  return catchIt(b, b.w, new Line(hits, exact));
};
const TAB = [];
for (let i = 0; i < 8; i++) TAB.push([hash(i, 1, 9) * 2 - 1, hash(i, 2, 9) * 2 - 1, hash(i, 3, 9) * 2 - 1]);
export const hard = (b, hits, exact = false) => {
  let n = 0;
  for (const k of SIZES) for (const t of TAB) if (good(off(b, ...t, k), hits, exact)) n++;
  return 100 * (1 - n / 24);
};
const look = (hits) => {
  let low = false,
    n = 0,
    r = 1;
  for (const h of hits) {
    const was = low;
    low = FLOOR(parent(h));
    if (low && was) continue;
    n++;
    r += 0.6 + (phys.surf[h]?.risk ?? 1);
  }
  return r + Math.max(0, n - 1) * 1.2;
};
const LOOK = 15;
const base = (D, hits) => Math.round(D + Math.min(LOOK, look(hits)));
// ---- pool
const spotsAt = [who];
for (const r of [5, 8])
  for (let i = 0; i < 6 && spotsAt.length < 4; i++) {
    const A = i * 1.05 + r,
      X = x + Math.sin(A) * r,
      Z = z + Math.cos(A) * r,
      Y = phys.ground(X, y + 1.5, Z);
    if (Math.abs(Y - y) < 1 && spotsAt.every((q) => Math.hypot(q.x - X, q.z - Z) > 4))
      spotsAt.push({ x: X, y: Y, z: Z });
  }
let out = [],
  home = 0;
spotsAt.forEach((w, i) => {
  let o = [];
  globalThis.game.me.a.pos = w;
  for (const q of solve(phys, P, {}, w, { x: w.x, y: w.y + 1.5, z: w.z }, ball, {
    rnd,
    tries: i ? 500 : 900,
    enough: i ? 25 : 60,
    parts: 0.3,
  }))
    o = q;
  o.forEach((q) => {
    q.b.w = w;
    q.at = i;
  });
  out.push(...o);
});
globalThis.game.me.a.pos = who;
const L = out.map((q) => {
  const hits = q.call.hits,
    D = hard(q.b, hits),
    X = hard(q.b, hits, true);
  let f = 0;
  const N = 24;
  for (let i = 0; i < N; i++) if (!good(off(q.b, rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, 1), hits)) f++;
  return { q, k: hits.join('>'), hits, D, X, st: q.r, fail: f / N, t: q.got.t, far: q.got.t };
});
const cor = (f, g) => {
  const n = L.length,
    mf = L.reduce((a, q) => a + f(q), 0) / n,
    mg = L.reduce((a, q) => a + g(q), 0) / n;
  let c = 0,
    u = 0,
    v = 0;
  for (const q of L) {
    c += (f(q) - mf) * (g(q) - mg);
    u += (f(q) - mf) ** 2;
    v += (g(q) - mg) ** 2;
  }
  return c / Math.sqrt(u * v);
};
console.log(
  '=====',
  id,
  'spot',
  a.join(','),
  'throws',
  L.length,
  '| corr with failure: style',
  cor(
    (q) => q.st,
    (q) => q.fail,
  ).toFixed(2),
  'new base',
  cor(
    (q) => base(q.D, q.hits),
    (q) => q.fail,
  ).toFixed(2),
);
const qs = [...L].sort((a, b) => a.D - b.D);
{
  const f = (q) => (q.w8 ??= 1 - sturdiness(phys, q.q, q.q.b.w, 16));
  console.log(
    ' with the wobble shots.js already has: style',
    cor((q) => q.st, f).toFixed(2),
    'new',
    cor((q) => base(q.D, q.hits), f).toFixed(2),
    '| base of throws that work 85%+ (that wobble):',
    (() => {
      const l = L.filter((q) => f(q) <= 0.15);
      return (l.reduce((a, q) => a + base(q.D, q.hits), 0) / l.length).toFixed(0);
    })(),
    'under 40%:',
    (() => {
      const l = L.filter((q) => f(q) > 0.6);
      return (l.reduce((a, q) => a + base(q.D, q.hits), 0) / l.length).toFixed(0);
    })(),
  );
}
console.log(
  'hard quartiles',
  [0.1, 0.25, 0.5, 0.75, 0.9].map((p) => qs[Math.floor(p * qs.length)].D.toFixed(0)).join(' '),
);
const by = new Map();
for (const q of L) {
  const o = by.get(q.k) || { k: q.k, n: 0, st: q.st, D: 0, X: 0, fail: 0, t: 0, far: 0, b: 0 };
  o.n++;
  for (const f of ['D', 'X', 'fail', 't', 'far']) o[f] += q[f];
  o.b += base(q.D, q.hits);
  by.set(q.k, o);
}
const G = [...by.values()].map((o) => {
  for (const f of ['D', 'X', 'fail', 't', 'far', 'b']) o[f] /= o.n;
  return o;
});
const show = (o) =>
  console.log(
    '  ',
    o.k.padEnd(44),
    'n',
    o.n,
    'style',
    o.st.toFixed(1),
    '| works',
    (100 * (1 - o.fail)).toFixed(0) + '%',
    '| hard',
    o.D.toFixed(0),
    'exact',
    o.X.toFixed(0),
    '| base',
    o.b.toFixed(0),
    '| flight',
    o.t.toFixed(1) + 's',
  );
const NAMED =
  {
    wedding: ['laptop>djtable', 'mixer>speaker', 'house', 'pergola', 'house>pergola>house', 'wire', 'cups>longtable'],
    perugia: ['balcony>awning>corner>awning', 'awning.edge>pale>ground', 'pale>corner>steps', 'pale'],
    malibu: ['tower>towerramp>tower>towerramp', 'tower>ramp>tower>ramp', 'towerramp', 'drum>quay'],
    snowhouse: ['house', 'house>ground', 'bin.lid', 'lamp', 'cane>ground'],
  }[id] || [];
console.log(' the lines from the brief: old style | new base (steadiest throw found, mean of all found)');
for (const k of NAMED) {
  const hits = k.split('>'),
    call = { hits, back: false, spin: false, air: false, jump: false, into: null, sac: false };
  if (hits.some((h) => !phys.surf[h])) {
    console.log('  ', k, 'no such thing');
    continue;
  }
  let o = [];
  for (const q of solve(phys, P, {}, who, { x, y: y + 1.5, z }, ball, { rnd, tries: 2500, enough: 25, call })) o = q;
  o = o
    .map((q) => {
      q.b.w = who;
      return { D: hard(q.b, hits), t: q.got.t, r: q.r };
    })
    .sort((a, b) => a.D - b.D);
  if (!o.length) {
    console.log('  ', k, 'none found');
    continue;
  }
  const m = o.reduce((a, q) => a + q.D, 0) / o.length;
  console.log(
    '  ',
    k.padEnd(34),
    'n',
    String(o.length).padStart(2),
    'style',
    o[0].r,
    '| hard',
    o[0].D.toFixed(0),
    m.toFixed(0),
    '| base',
    base(o[0].D, hits),
    base(m, hits),
    '| flight',
    o[0].t.toFixed(1),
  );
}
console.log(' high style, nearly always works');
G.filter((o) => o.fail <= 0.15)
  .sort((a, b) => b.st - a.st)
  .slice(0, 5)
  .forEach(show);
console.log(' hardest');
G.filter((o) => o.fail >= 0.6)
  .sort((a, b) => b.fail - a.fail || a.st - b.st)
  .slice(0, 6)
  .forEach(show);
// ---- risk: you miss the first chance to catch it and run after it. Lost: gone before you get there
{
  const { pinched } = await import('../game/js/tires.js'),
    { swallowed } = await import('../game/js/holes.js');
  const chase = (b0, w, run) => {
    const b = { ...b0, wet: false },
      t0 = b.t;
    let last = null,
      why = null,
      first = null,
      res = null,
      still = 0,
      n = 0;
    simulate(
      phys,
      b,
      8,
      (e) => {
        last = e.s;
        if (cf.ride?.crushed && pinched(e, b)) why = 'wheels';
        if (cf.holes && !e.m && swallowed(cf.holes, { ...b, vy: -e.v })?.kind === 'gutter') why = 'gutter';
        if (why) return false;
      },
      (q) => {
        const r = cf.ride?.[last];
        if (r && Math.abs(q[r[2]]) > r[3] && (!r[4] || r[4](q))) {
          why = last;
          return false;
        }
        if (Math.abs(q.x) > cf.bounds[0] || Math.abs(q.z) > cf.bounds[1] || q.y < -30) {
          why = 'over';
          return false;
        }
        if (n++ % 3) return;
        const tt = q.t - t0,
          d = Math.hypot(q.x - w.x, q.z - w.z);
        if (first === null) {
          const h = q.y - w.y;
          if (tt > 0.25 && h > 0.2 && h < 1.95 && d < 0.55 + 4.8 * Math.max(0, tt - 0.3)) first = tt;
          if (tt > 2.5) first = tt;
          if (first === null) return;
        }
        if (!run) return;
        const g = phys.ground(q.x, q.y + 0.3, q.z);
        if (q.y - g > 1.9) return;
        const far = d + 2 * Math.abs(q.y - w.y);
        if (far > 40) return;
        if (tt > first + 0.6 && far < 1.2 + 5.5 * (tt - 0.5)) return false;
      },
    );
    return b.wet ? 'water' : why;
  };
  const spot = new Spot(phys, cf).finish(who, ball),
    W = ['Safe', 'A bit risky', 'Risky', 'Very risky', 'Risky business'],
    step = (d) => (d < 1.5 ? 0 : d < 3 ? 1 : d < 5 ? 2 : d < 7 ? 3 : 4),
    nw = (p) => (p < 0.05 ? 0 : p < 0.15 ? 1 : p < 0.35 ? 2 : p < 0.6 ? 3 : 4);
  const A = [0, 0, 0, 0, 0],
    B = [0, 0, 0, 0, 0],
    B2 = [0, 0, 0, 0, 0],
    C = [0, 0, 0, 0, 0],
    why = {};
  let zero = 0,
    zs = 0;
  const l = L.filter((q) => q.q.at === 0);
  for (const q of l) {
    const D = new Danger(phys, cf, q.q.b, spot, 0);
    D.finish();
    let a = 0,
      c = 0;
    for (const k of [1, 2])
      for (let i = 0; i < 16; i++) {
        const o = off(q.q.b, hash(i, 1, 9) * 2 - 1, hash(i, 2, 9) * 2 - 1, hash(i, 3, 9) * 2 - 1, k);
        if (chase(o, who, false)) a++;
        const y1 = chase(o, who, true);
        if (y1) {
          c++;
          why[y1] = (why[y1] || 0) + 1;
        }
      }
    A[step(D.value)]++;
    B2[nw(a / 32)]++;
    B[nw(c / 32)]++;
    if (!a && !D.list.some((o) => o.lost)) {
      zero++;
      zs += D.value;
      C[step(D.value)]++;
    }
  }
  console.log(
    ' risk (Safe, A bit, Risky, Very, Business)  now',
    A.join(' '),
    '| nobody runs',
    B2.join(' '),
    '| you run',
    B.join(' '),
    JSON.stringify(why),
    '| never lost',
    zero,
    'of',
    l.length,
    'now',
    C.join(' '),
    'mean',
    (zs / (zero || 1)).toFixed(1),
  );
}
// ---- three players
const PL = {
  beginner: { k: 2, hands: 0.75, wait: 5, look: 1 },
  regular: { k: 1, hands: 0.9, wait: 3.6, look: 5 },
  expert: { k: 0.5, hands: 0.97, wait: 2.6, look: 25 },
};
const DEC = [1, 0.5, 0.25, 0],
  V = 4;
const keyOf = (hits, called) => [
  ...new Set(hits.filter((h) => !FLOOR(parent(h))).map((h) => (called ? h : parent(h)))),
];
const lineOf = (b0) => {
  const hits = [];
  let g = 0,
    dead = false;
  const j = { feed() {} };
  const b = { ...b0 };
  let got = null;
  simulate(
    phys,
    b,
    3.6,
    (e) => {
      if (e.v < 0.5) return;
      if (FLOOR(e.s)) {
        if (++g > 1) {
          dead = true;
          return false;
        }
      } else g = 0;
      if (e.v >= 2 && phys.surf[e.s]?.call && !phys.surf[e.s].shy && !FLOOR(e.s) && hits.at(-1) !== e.s) hits.push(e.s);
    },
    (q, i) => {
      if (i % 2 || !hits.length) return;
      const t = q.t - b0.t,
        h = q.y - b0.w.y;
      if (t < 0.25 || h < 0.35 || h > 1.95) return;
      if (Math.hypot(q.x - b0.w.x, q.z - b0.w.z) < 0.55 + 3.8 * Math.max(0, t - 0.4)) {
        got = t;
        return false;
      }
    },
  );
  sims++;
  return got && !dead ? { hits: hits.slice(0, 5), t: got } : null;
};
const pool = L.filter((q, i) => i % 2 === 0).slice(0, 66),
  res = {};
for (const [n, p] of Object.entries(PL))
  for (const q of pool) {
    const o = [];
    for (let i = 0; i < V; i++) {
      const b = off(q.q.b, rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, p.k),
        r = { un: null, ro: null, ex: null };
      const u = lineOf(b);
      if (u) r.un = { hits: u.hits, D: hard(b, u.hits), t: u.t };
      if (n !== 'beginner') {
        const j = new Line(q.hits, false),
          m = catchIt(b, b.w, j);
        if (m) {
          r.ro = { D: hard(b, q.hits), extra: m.extra, t: m.t };
          if (true) {
            const mm = good(b, q.hits, true);
            if (mm) r.ex = { D: hard(b, q.hits, true), t: mm.t };
          }
        }
      }
      o.push(r);
    }
    (q.o ||= {})[n] = o;
  }
const L0 = pool.filter((q) => q.q.at === 0),
  E = (l, f) => l.reduce((a, q) => a + f(q), 0) / l.length;
const FL = 100; // cap for uncalled
const pts = {
  un: (r) => (r.un ? Math.round(0.5 * base(r.un.D, r.un.hits)) : 0),
  ro: (r, q) =>
    Math.max(pts.un(r), r.ro ? Math.round(Math.max(0.75, 1.5 - 0.25 * r.ro.extra) * base(r.ro.D, q.hits)) : 0),
  ex: (r, q) => (r.ex ? 2 * base(r.ex.D, q.hits) : 0),
};
function play(n, mode) {
  const p = PL[n],
    pl = mode === 'box' ? L0 : pool;
  const used = new Map();
  let left = mode === 'jam' ? 60 : 1e9,
    throws = mode === 'box' ? 8 : mode === 'best' ? 5 : 99,
    sum = 0,
    top = 0,
    k = 0,
    made = 0,
    last = false;
  const fr = (ks) =>
    mode === 'best' || !ks.length ? 1 : ks.reduce((a, h) => a + DEC[Math.min(3, used.get(h) || 0)], 0) / ks.length;
  while (throws-- > 0) {
    let best = null,
      bw = 'un',
      bv = -1;
    for (let i = 0; i < p.look; i++) {
      const q = pl[Math.floor(rnd() * pl.length)];
      for (const w of n === 'beginner' ? ['un'] : n === 'regular' ? ['ro'] : ['ro', 'ex']) {
        const v =
          (mode === 'best'
            ? Math.max(
                0,
                E(q.o[n], (r) => Math.max(0, pts[w](r, q) - top)),
              )
            : E(q.o[n], (r) => pts[w](r, q))) * fr(keyOf(q.hits, true));
        if (v > bv) (bv = v), (best = q), (bw = w);
      }
    }
    const r = best.o[n][Math.floor(rnd() * V)],
      hit = r[bw] || (bw === 'ro' ? r.un : null),
      t = (hit?.t ?? 1.6) + p.wait;
    if (left <= 0) last = true;
    k++;
    let g = 0;
    if (hit && rnd() < p.hands) {
      const ks = keyOf(hit.hits || best.hits, !hit.hits);
      g = Math.max(5, Math.round(pts[bw](r, best) * fr(ks)));
      if (last) g *= 2;
      made++;
      ks.forEach((h) => used.set(h, (used.get(h) || 0) + 1));
    }
    sum += g;
    top = Math.max(top, g);
    if (last) break;
    left -= t;
  }
  return { s: mode === 'best' ? top : sum, k, made };
}
function old(n) {
  const p = PL[n],
    used = new Map();
  let left = 60,
    streak = 0,
    sum = 0;
  const D = [1, 0.65, 0.4, 0.2],
    call = n === 'beginner' ? 1 : 1.5;
  const v0 = (q) => (q.st + (q.p0 || 1.2) * 0.5) * 10 * call * D[Math.min(3, used.get(q.k) || 0)];
  while (left > 0) {
    let best = null,
      bv = -1;
    for (let i = 0; i < p.look; i++) {
      const q = pool[Math.floor(rnd() * pool.length)],
        v = (E(q.o[n], (r) => (r[n === 'beginner' ? 'un' : 'ro'] ? 1 : 0)) * v0(q)) / (q.t + p.wait);
      if (v > bv) (bv = v), (best = q);
    }
    const r = best.o[n][Math.floor(rnd() * V)],
      h = n === 'beginner' ? r.un : r.ro;
    left -= (h?.t ?? 1.6) + p.wait;
    if (h && rnd() < p.hands) {
      streak++;
      sum += v0(best) * (1 + 0.25 * Math.min(streak - 1, 8)) * (rnd() < 0.4 ? 1.2 : 1) * (rnd() < 0.25 ? 1.25 : 1);
      used.set(best.k, (used.get(best.k) || 0) + 1);
    } else streak = 0;
  }
  return sum * 1.1;
}
for (const n of Object.keys(PL)) {
  const S = Array.from({ length: 400 }, () => old(n)).sort((a, b) => a - b);
  console.log('  OLD jam', n.padEnd(9), 'half', S[200].toFixed(0), '80%', S[320].toFixed(0), 'target', ch.target);
}
const pc = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(q * (l.length - 1))];
for (const mode of ['jam', 'best', 'box'])
  for (const n of Object.keys(PL)) {
    const R = Array.from({ length: 400 }, () => play(n, mode)),
      S = R.map((r) => r.s);
    console.log(
      ' ',
      mode,
      n.padEnd(9),
      'throws',
      E(R, (r) => r.k).toFixed(1),
      'made',
      E(R, (r) => r.made).toFixed(1),
      '| 20%',
      pc(S, 0.2),
      'half',
      pc(S, 0.5),
      '80%',
      pc(S, 0.8),
    );
  }
// does a scrappy edge throw pay more than a clean one of the same line?
{
  let d = [],
    c = [];
  for (const q of pool)
    for (const r of q.o.regular)
      if (r.ro) {
        d.push(r.ro.D - q.D);
        c.push(Math.abs(r.ro.D - q.D));
      }
  console.log(
    ' same line, thrown a little differently: hard changes by',
    E(d, (v) => v).toFixed(0),
    'on average, typically',
    pc(c, 0.5).toFixed(0),
    'and at worst 1 in 10',
    pc(c, 0.9).toFixed(0),
  );
}
console.log(
  ' sims',
  sims,
  'sec',
  (performance.now() / 1000).toFixed(1),
  'ms each',
  (performance.now() / sims).toFixed(2),
);
