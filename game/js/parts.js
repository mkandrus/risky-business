// Parts: the exact bit of a thing you can call. "The bulb" belongs to "the lamp post", so its name is 'lamp.bulb'. The part before the dot is the
// surface, and names can go deeper: 'mural.eye.pupil' is in 'mural.eye' is in 'mural'. A hit on a part also counts for everything it belongs to.
// Two kinds:
//   shapes    a collider carries p: 'lamp.bulb'. The Blender scripts do that: give any builder call surf='lamp.bulb', name it with P.tag().
//   pictures  an area of something painted, listed in PICTURES below. The painter (world.js, art.js) reads the same numbers.
// Nothing here draws or needs a browser, so the tests use it too.
import * as exact from './sim/dmath.js'; // the same to the last bit in every browser
export const parent = (id) => id.split('.')[0];
/** nobody gets a ball back from these */
const NEVER = new Set(['valley', 'gap']);
/** everything a town has can be called, also what its document says nothing about. Far houses and nameless bits: the player may, nobody
 *  proposes them (shy). assets-src/call.test.mjs checks it. Called by Physics */
export function offer(surf) {
  for (const [k, q] of Object.entries(surf))
    if (q.call === false && q.label && !k.includes('.') && !NEVER.has(k)) surf[k] = { ...q, call: true, shy: true };
}
/** is `got` the thing that was called, or a part of it? */
export const covers = (want, got) => !!got && (got === want || got.startsWith(want + '.'));
/** does this bounce count for what was called? */
export const counts = (want, e) => covers(want, e.s) || covers(want, e.p);
/** 'mural.eye.pupil' -> itself, 'mural.eye', 'mural' */
export const chain = (id) => {
  const a = id.split('.');
  return a.map((_, i) => a.slice(0, a.length - i).join('.'));
};
/** like tennis: if any of the ball covers the line it is in. A ball is about 13 cm across, so this much past the paint still counts, in metres */
export const LINE = 0.05;

// ---- pictures ----
// x and widths are fractions of the picture's width, y is a fraction of its height from the top. Radii and half sizes are fractions of the WIDTH,
// like the painters use.  o: oval [x, y, rx, ry]   r: box [x, y, half width, half height]   p: corners [[x, y], ...]   c: thick line [x0, y0, x1, y1, r]
// The first that fits wins, so put small things first. call: false is never offered; it only lets a miss be named ("The cheek.").
const E = [-1, 1].map((s) => 0.31 + s * 0.083);
export const CAT = {
  eyes: E.map((x) => [x, 0.43, 0.056, 0.052]),
  pupils: E.map((x) => [x + 0.016, 0.416, 0.027, 0.027]),
  nose: [
    [0.284, 0.527],
    [0.336, 0.527],
    [0.31, 0.567],
  ],
  ball: [0.85, 0.275, 0.072, 0.072],
};
/** the eye of the fish on the sea steps in Valparaíso: x, y, radius */
export const PEZ = [0.285, 0.445, 0.085];
/** the eye of the whale in the back lane in Valparaíso */
export const WHALE = [0.235, 0.53, 0.034];
export const BOWL = [0.5, 0.62, 0.3];
export const STICKS = [
  [0.6, 0.6, 0.86, 0.47],
  [0.66, 0.61, 0.92, 0.49],
];
/** the three neon balls, from the sign's height over its width in pixels */
export const BOUNCES = [0, 1, 2].map((i) => [0.7 + i * 0.1, 0.62 - Math.abs(exact.sin(i * 1.4 + 0.5)) * 0.3]);
/** Bangkok's catfish */
export const FISH = {
  mouth: [0.79, 0.545, 0.04, 0.09],
  eye: [0.68, 0.38, 0.044, 0.044],
  whiskers: [
    [0.8, 0.4, 0.95, 0.24],
    [0.8, 0.69, 0.96, 0.8],
    [0.72, 0.72, 0.8, 0.95],
  ],
};
/** the eye of Bangkok's giant gecko: x, y, radius */
export const TOKAY = [0.3, 0.33, 0.055];
const half = Array.from({ length: 13 }, (_, i) => (i / 12) * Math.PI);
/* the two hands on the ceiling: a finger from w * .14 to w * .062 either side of the middle of the fifth scene */
const VW = 0.52,
  VH = 0.8 / 9,
  finger = (s) => ({
    c: [0.5 + s * VW * 0.14, 0.5, 0.5 + s * VW * 0.062, 0.5 + (s < 0 ? 0.02 : -0.01) * VH, VH * 0.05],
  });
export const PICTURES = {
  mural: {
    s: 'mural',
    parts: [
      { id: 'eye.pupil', label: "the pupil of the cat's eye", at: CAT.pupils.map((o) => ({ o })) },
      { id: 'eye', label: "the cat's eye", at: CAT.eyes.map((o) => ({ o })) },
      { id: 'nose', label: "the cat's nose", at: [{ p: CAT.nose }] },
      { id: 'ball', label: 'the painted ball', at: [{ o: CAT.ball }] },
      {
        id: 'ear',
        label: "the cat's ear",
        at: [
          {
            p: [
              [0.13, 0.13],
              [0.235, 0.29],
              [0.112, 0.3],
            ],
          },
          {
            p: [
              [0.49, 0.13],
              [0.385, 0.29],
              [0.507, 0.3],
            ],
          },
        ],
      },
      { id: 'brow', label: 'the forehead', call: false, at: [{ r: [0.31, 0.325, 0.12, 0.05] }] },
      { id: 'cheek', label: 'the cheek', call: false, at: [{ r: [0.31, 0.47, 0.2, 0.082] }] },
      { id: 'chin', label: 'the chin', call: false, at: [{ r: [0.31, 0.61, 0.11, 0.042] }] },
      { id: 'belly', label: 'the belly', call: false, at: [{ r: [0.33, 0.83, 0.28, 0.146] }] },
      { id: 'town', label: 'the painted houses', call: false, at: [{ r: [0.5, 0.8, 0.5, 0.17] }] },
      { id: 'sky', label: 'the painted sky', call: false, at: [{ r: [0.5, 0.3, 0.5, 0.26] }] },
    ],
  },
  v_pez: {
    s: 'fish',
    parts: [{ id: 'eye', label: "the fish's eye", at: [{ o: [PEZ[0], PEZ[1], PEZ[2], PEZ[2]] }] }],
  },
  v_ballena: {
    s: 'whale',
    parts: [{ id: 'eye', label: "the whale's eye", at: [{ o: [WHALE[0], WHALE[1], WHALE[2], WHALE[2]] }] }],
  },
  throwup: { s: 'across', parts: [{ id: 'o', label: 'the O in REBOTE', at: [{ o: [0.575, 0.525, 0.103, 0.103] }] }] },
  deng: {
    s: 'shutter',
    parts: [
      {
        id: 'bang',
        label: 'an exclamation mark on the big shutter',
        at: [{ r: [0.4525, 0.4655, 0.034, 0.075] }, { r: [0.872, 0.417, 0.034, 0.075] }],
      },
    ],
  },
  catfish: {
    s: 'catfish',
    parts: [
      { id: 'eye', label: "the catfish's eye", at: [{ o: FISH.eye }] },
      { id: 'mouth', label: "the catfish's mouth", at: [{ o: FISH.mouth }] },
      { id: 'whisker', label: 'a whisker of the catfish', at: FISH.whiskers.map((q) => ({ c: [...q, 0.014] })) },
    ],
  },
  tokay: {
    s: 'tokay',
    parts: [{ id: 'eye', label: "the giant gecko's eye", at: [{ o: [TOKAY[0], TOKAY[1], TOKAY[2], TOKAY[2]] }] }],
  },
  n_noodle: {
    s: 'sign',
    parts: [
      {
        id: 'sticks',
        label: 'the neon chopsticks',
        at: STICKS.map((q) => ({ c: [...q, 0.03] })),
      },
      {
        id: 'bowl',
        label: 'the neon noodle bowl',
        at: [{ arc: [...BOWL, half] }],
      },
      { id: 'yum', label: 'the word อร่อย ("delicious")', at: [{ r: [0.5, 0.8485, 0.33, 0.12] }] },
    ],
  },
  n_hotel: {
    s: 'hsign',
    parts: [...'HOTEL'].map((c, i) => ({
      id: c.toLowerCase(),
      label: `the ${c} in HOTEL`,
      at: [{ r: [0.5, 0.402 + i * 0.122, [0.235, 0.248, 0.24, 0.222, 0.206][i], 0.207] }],
    })),
  },
  n_24: {
    s: 'neon',
    parts: [{ id: '24', label: 'the 24 on the open-all-night sign', at: [{ r: [0.438, 0.474, 0.128, 0.08] }] }],
  },
  n_ball: {
    s: 'neon',
    parts: [{ id: 'ball', label: 'a neon ball', at: BOUNCES.map((q) => ({ o: [...q, 0.0486, 0.0486] })) }],
  },
  judgment: {
    s: 'wall',
    parts: [{ id: 'boss', label: 'the big fellow in the middle of the painting', at: [{ r: [0.5, 0.38, 0.05, 0.1] }] }],
  },
  entry: {
    s: 'wall',
    parts: [{ id: 'machine', label: 'the painted ball machine over the door', at: [{ o: [0.5, 0.47, 0.068, 0.068] }] }],
  },
  tapestry0: { s: 'tapestry', parts: [{ id: 'ball', label: 'the woven ball', at: [{ o: [0.5, 0.4, 0.15, 0.15] }] }] },
  tapestry1: { s: 'tapestry', parts: [{ id: 'ball', label: 'the woven ball', at: [{ o: [0.5, 0.4, 0.15, 0.15] }] }] },
  /* the chapel's ceiling: one long picture, bent over the room */
  vault: {
    s: 'vault',
    parts: [
      { id: 'ball', label: 'the painted ball on the ceiling', at: [{ o: [0.5, 0.5, VH * 0.062 * 2, VH * 0.062 * 2] }] },
      { id: 'finger', label: 'a painted finger on the ceiling', at: [finger(-1), finger(1)] },
    ],
  },
};
/** canvas size for a neon sign of w x h metres */
export const neonSize = (w, h) => {
  const k = 420 / Math.min(w, h);
  return [Math.min(1600, w * k), Math.min(1600, h * k)];
};

/** corners of a shape in metres, on a picture w x h whose pixels are `ar` times as tall as wide would suggest. y goes up from the bottom */
function corners(q, w, h, px) {
  const f = ((px[0] / px[1]) * h) / w /* how much taller than wide a painted square comes out */,
    M = (x, y, dx = 0, dy = 0) => [(x + dx) * w, (1 - y) * h - dy * w * f],
    ring = (n, g) => Array.from({ length: n }, (_, i) => g((i / n) * Math.PI * 2));
  if (q.p) return q.p.map(([x, y]) => M(x, y));
  if (q.r) {
    const [x, y, a, b] = q.r;
    return [M(x, y, -a, -b), M(x, y, a, -b), M(x, y, a, b), M(x, y, -a, b)];
  }
  if (q.o) return ring(28, (a) => M(q.o[0], q.o[1], exact.cos(a) * q.o[2], exact.sin(a) * q.o[3]));
  if (q.arc) return q.arc[3].map((a) => M(q.arc[0], q.arc[1], exact.cos(a) * q.arc[2], exact.sin(a) * q.arc[2]));
  const [x0, y0, x1, y1, r] = q.c,
    a = M(x0, y0),
    b = M(x1, y1),
    t = exact.atan2(b[1] - a[1], b[0] - a[0]);
  return [a, b].flatMap((e, k) =>
    Array.from({ length: 9 }, (_, i) => {
      const u = t + (k ? -1 : 1) * Math.PI * 0.5 + (i / 8) * Math.PI;
      return [e[0] + exact.cos(u) * r * w, e[1] + exact.sin(u) * r * w];
    }),
  );
}
/** how far a point is from a shape: 0 or less inside */
export function away(P, x, y) {
  let d = 1e9,
    inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[j],
      [bx, by] = P[i],
      ex = bx - ax,
      ey = by - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
    d = Math.min(d, exact.hypot(x - ax - ex * t, y - ay - ey * t));
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? -d : d;
}
/** a flat picture on a wall: metres on the picture <-> the street */
function flat(d) {
  const n = [exact.sin(d.yaw || 0), 0, exact.cos(d.yaw || 0)],
    r = [n[2], 0, -n[0]],
    o = d.o,
    e = d.d || 0;
  return {
    into: (x, y, z) => {
      const a = x - o[0],
        c = z - o[2];
      return Math.abs(a * n[0] + c * n[2] - e) < 0.06 ? [a * r[0] + c * r[2], y - o[1]] : null;
    },
    out: (u, v, k = 0) => [o[0] + r[0] * u + n[0] * (e + k), o[1] + v, o[2] + r[2] * u + n[2] * (e + k)],
    n: () => n,
  };
}
/** the chapel's vault, sized as in assets-src/chapel.py */
const VAULT = { r: 6.7, z0: -20, len: 38, y: 9.5, up: 3.3 };
const bent = {
  w: Math.PI * VAULT.r,
  h: VAULT.len,
  into: (x, y, z) => [exact.acos(Math.max(-1, Math.min(1, -x / VAULT.r))) * VAULT.r, z - VAULT.z0],
  out: (u, v, k = 0) => {
    const a = u / VAULT.r;
    return [-VAULT.r * exact.cos(a), VAULT.y + VAULT.up * exact.sin(a) - k - 0.02, VAULT.z0 + v];
  },
  n: () => [0, -1, 0],
};
function hang(phys, name, w, h, px, at) {
  const P = PICTURES[name],
    list = (phys.pics[P.s] ||= []);
  for (const q of P.parts) {
    const id = `${P.s}.${q.id}`;
    phys.surf[id] = { label: q.label, call: q.call !== false };
    for (const s of q.at) {
      const pts = corners(s, w, h, px),
        X = pts.map((p) => p[0]),
        Y = pts.map((p) => p[1]),
        lo = [Math.min(...X), Math.min(...Y)],
        hi = [Math.max(...X), Math.max(...Y)];
      list.push({ id, pts, lo, hi, call: q.call !== false, ...at });
    }
  }
}
/** find every picture in a town and give its parts names. Called by Physics */
export function hangPictures(phys, place) {
  phys.pics = {};
  for (const d of place.dyn || [])
    if (PICTURES[d.name] && (phys.surf[PICTURES[d.name].s] || d.kind === 'neon'))
      hang(phys, d.name, d.w, d.h, d.kind === 'neon' ? neonSize(d.w, d.h) : [d.w, d.h], flat(d));
  if (place.name === 'chapel') hang(phys, 'vault', bent.w, bent.h, [1536, 3072], bent);
}
/** a neon sign that hangs in front of the wall is solid by itself. Gives back its collider */
export function hangSign(phys, place, d) {
  const y = d.yaw || 0,
    n = [exact.sin(y), 0, exact.cos(y)],
    q = [d.o[0] + (n[2] * d.w) / 2 + n[0] * 0.012, d.o[1] + d.h / 2, d.o[2] - (n[0] * d.w) / 2 + n[2] * 0.012];
  if (phys.near(...q).d <= 0.035) return;
  phys.surf.neon ||= { label: 'the neon sign', mat: 'glass', call: true, risk: 3 };
  const c = {
    t: 'box',
    s: 'neon',
    c: [q[0] - n[0] * 0.012, q[1], q[2] - n[2] * 0.012],
    h: [d.w / 2, d.h / 2, 0.012],
    r: [y, 0, 0],
  };
  phys.add(c);
  place.col.push(c);
  size(phys, place);
}
/** the named bit of surface `s` at a point: the painted thing there, or else the part the collider belongs to */
export function partAt(phys, s, p, x, y, z) {
  const L = phys.pics?.[s];
  if (L)
    for (const q of L) {
      const m = q.into(x, y, z);
      if (!m) continue;
      const k = q.call ? LINE : 0;
      if (m[0] < q.lo[0] - k || m[0] > q.hi[0] + k || m[1] < q.lo[1] - k || m[1] > q.hi[1] + k) continue;
      if (away(q.pts, m[0], m[1]) <= k) return q.id;
    }
  return p || null;
}
/** every place a part can be hit, as boxes: {c, h, r, pic?, col?, mover?}. Works for whole surfaces too */
export function spots(phys, place, id, t = 0) {
  const out = [],
    deep = id.includes('.'),
    has = (q) => (deep ? covers(id, q.p) : q.s === id);
  for (const q of place.col)
    if (has(q))
      out.push({
        col: q,
        c: q.c,
        h: q.t === 'box' || Array.isArray(q.h) ? q.h : [q.r, q.h, q.r],
        r: q.t === 'box' ? q.r : null,
      });
  if (!out.length)
    for (const q of place.more || [])
      if (has(q) && q.h?.length) out.push({ col: q, c: q.c, h: q.h, r: q.t === 'box' ? q.r : null });
  if (deep) {
    for (const q of phys.pics?.[parent(id)] || [])
      if (covers(id, q.id)) {
        const u = (q.lo[0] + q.hi[0]) / 2,
          v = (q.lo[1] + q.hi[1]) / 2,
          n = q.n(),
          up = Math.abs(n[1]) > 0.5,
          w = [(q.hi[0] - q.lo[0]) / 2, (q.hi[1] - q.lo[1]) / 2];
        out.push({
          pic: q,
          c: q.out(u, v),
          h: up ? [w[0], 0.005, w[1]] : [w[0], w[1], 0.005],
          r: [up ? 0 : exact.atan2(n[0], n[2]), 0, 0],
        });
      }
    for (const m of phys.movers)
      for (const q of m.col)
        if (has(q)) {
          const p = m.pose(t);
          if (!p) continue;
          const c = exact.cos(p.yaw),
            s = exact.sin(p.yaw);
          out.push({
            col: q,
            mover: m,
            c: [p.x + q.c[0] * c + q.c[2] * s, p.y + q.c[1], p.z - q.c[0] * s + q.c[2] * c],
            h: Array.isArray(q.h) ? q.h : [q.r, q.h, q.r],
            r: [p.yaw, 0, 0],
          });
        }
    /* the eye itself, not the pupil inside it, unless only the smaller thing is there */
    const own = out.filter((q) => (q.pic ? q.pic.id : q.col.p) === id);
    if (own.length) return own;
  }
  return out;
}
/** smaller is riskier: fills in risk and material for every part that does not have its own */
export function size(phys, place) {
  for (const [id, f] of Object.entries(phys.surf)) {
    if (!id.includes('.') || f.risk !== undefined) continue;
    const up = phys.surf[parent(id)];
    if (!up || f.call === false) continue;
    const S = spots(phys, place, id);
    if (!S.length) continue;
    let big = 0;
    for (const q of S) {
      const d = [...q.h].map((v) => v * 2 + LINE * 2).sort((a, b) => b - a);
      big = Math.max(big, Math.sqrt(d[1] * Math.min(d[0], d[1] * 4)));
    }
    /* a door is about 1.5 m, the cat's eye 70 cm, a bulb 35 cm. Ten sills are easier to hit than one */
    const k = 1.5 * exact.log2(1.7 / big) - 0.35 * exact.log2(S.length);
    f.size = big;
    f.risk = up.risk + Math.max(0.5, Math.min(3.5, Math.round(k * 2) / 2));
  }
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** a word to shout: 'a window sill on the blue house' -> 'Window sill' */
export const shout = (label) => cap(label.replace(/^(the|an?) /, '').replace(/ (on|of|across|above|under) .*/, ''));
/** what a ball touched, as short as people say it. Takes the smallest thing with a name */
export const nameAt = (phys, e) =>
  e.p && phys.surf[e.p] ? phys.surf[e.p].label : phys.surf[e.s]?.label || 'something';
/** how far off a bounce was from the part that was called, in metres */
export function missBy(phys, place, id, e) {
  let d = 1e9;
  for (const q of spots(phys, place, id, e.t)) {
    if (q.pic) {
      const m = q.pic.into(e.x, e.y, e.z);
      if (m) d = Math.min(d, away(q.pic.pts, m[0], m[1]));
      continue;
    }
    const y = q.r ? q.r[0] : 0,
      a = e.x - q.c[0],
      b = e.y - q.c[1],
      c = e.z - q.c[2],
      u = a * exact.cos(y) - c * exact.sin(y),
      v = a * exact.sin(y) + c * exact.cos(y);
    d = Math.min(
      d,
      exact.hypot(
        Math.max(0, Math.abs(u) - q.h[0]),
        Math.max(0, Math.abs(b) - q.h[1]),
        Math.max(0, Math.abs(v) - q.h[2]),
      ),
    );
  }
  return Math.max(0, d);
}
/** "The cheek. You called the cat's eye. 12 cm off" */
export function nearMiss(phys, place, id, e) {
  const d = missBy(phys, place, id, e),
    far = d < 1 ? `${Math.max(1, Math.round(d * 100))} cm off` : d < 30 ? `${d.toFixed(1)} m off` : '';
  return `${cap(nameAt(phys, e))}. You called ${phys.surf[id].label}${far ? `. ${far}` : ''}`;
}
