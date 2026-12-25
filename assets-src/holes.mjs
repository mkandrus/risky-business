// Where can a player get to, by walking, jumping AND climbing, and is the town whole when seen from there?
//   node assets-src/holes.mjs <town> [-v]      -v lists everything instead of the worst twelve of each kind
//   TOWN_FILE=/path/town.json reads another build than game/data/<town>.json. QUICK=1 looks from fewer places
// 1. Explores with the game's own climb.js and the same body as Game.walk(): from every new place it tries running, jumping, vaulting, wall runs,
//    hanging, lunging and climbing poles in eight directions, until nothing new turns up.
// 2. From all of those places it looks round, from the eyes and from the camera behind, at the triangles that are really drawn.
// It counts:
//   FALLS     ways to drop out of the world
//   TRAPS     places you can get into but not out of again
//   STOPS     edges where the rules stop you and there is nothing to see
//   BACKS     surfaces seen from behind. They are drawn on one side only, so the player looks straight through them. Scanned props (crates,
//             chairs) have open insides and are not counted
//   GAPS      looking at or below the horizon and seeing nothing: sky, or sea under the town
//   SLOTS     a narrow opening between two pieces of the same kind of wall, at the same distance: walls that should meet and don't
//   OPEN      directions with nothing at all standing up from the horizon, where the town should be closed (see OPEN_SEA)
//   BLANK     big walls (3.6 x 3.6 m and more) with nothing on them, close enough to notice
//   BURIED    windows and shutters with a wall drawn in front of them: facade() needs 17 cm of nothing behind it
//   DULL      standing places with fewer than two things to throw at within 9 m
import { filesOf } from '../game/js/local.js';
import fs from 'node:fs';
import { town } from './parts.mjs';
import { triangles } from './solid.test.mjs';
const { Climb } = await import('../game/js/climb.js');
const { damp, angleDiff } = await import('../game/js/util.js');
const { Physics } = await import('../game/js/physics.js');
/** where open water or sky is right: compass from, to (0 = +z, 90 = +x), and where water may be seen */
const OPEN_SEA = { valparaiso: { sky: [-35, 62], water: (x, z) => z > 35 || (x > 26 && z > 24) } };
const args = process.argv.slice(2),
  loud = args.includes('-v'),
  name = args.find((a) => a[0] !== '-') || 'valparaiso',
  t = await town(name.split('_')[0]),
  { cf } = t;
if (process.env.TOWN_FILE || name.includes('_')) {
  t.place = JSON.parse(
    fs.readFileSync(process.env.TOWN_FILE || new URL(`../game/${filesOf(name)}${name}.json`, import.meta.url)),
  );
  t.phys = new Physics(t.place, cf);
}
const { phys, place } = t,
  sea = place.seaY ?? cf.seaY,
  RUN = 5.4,
  DT = 1 / 40,
  r1 = (v) => +v.toFixed(1);
phys.now = 0;

// ---------- 1. the body: Game.control and Game.walk, without the drawing ----------
class V3 {
  constructor(x = 0, y = 0, z = 0) {
    this.set(x, y, z);
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(v) {
    return this.set(v.x, v.y, v.z);
  }
  clone() {
    return new V3(this.x, this.y, this.z);
  }
  lerpVectors(a, b, k) {
    return this.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);
  }
  distanceTo(v) {
    return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z);
  }
}
const g = {
  phys,
  cf,
  place: { name: name.split('_')[0] },
  mode: 'play',
  ui: {},
  charge: -1,
  yaw: 0,
  keys: {},
  fx: { puff() {}, kick() {}, rumble() {} },
  cancel() {},
};
Object.defineProperties(g, Object.getOwnPropertyDescriptors(Climb));
g.updateParkourPrompt = () => {};
const stops = [],
  falls = [];
let from = null;
function step() {
  const k = g.me,
    a = k.a,
    p = a.pos;
  phys.now = 0;
  if (!k.pk) {
    const on = g.keys.KeyW ? RUN : 0,
      kk = p.y > (a.gy ?? 0) + 0.05 ? 3 : 13;
    a.vel.x = damp(a.vel.x, Math.sin(g.yaw) * on, kk, DT);
    a.vel.z = damp(a.vel.z, Math.cos(g.yaw) * on, kk, DT);
    a.speed = Math.hypot(a.vel.x, a.vel.z);
    if (on) a.yaw += angleDiff(a.yaw, g.yaw) * 0.4;
  }
  if (g.climbWalk(k, DT)) return true;
  p.x += a.vel.x * DT;
  p.z += a.vel.z * DT;
  for (let i = 0; i < 2; i++)
    for (const h of [0.62, 1.2]) {
      const n = phys.near(p.x, p.y + h, p.z, 0, 'you');
      if (n.d < 0.27 && Math.abs(n.ny) < 0.75) {
        const l = Math.hypot(n.nx, n.nz) || 1;
        p.x += (n.nx / l) * (0.27 - n.d);
        p.z += (n.nz / l) * (0.27 - n.d);
      }
    }
  const x = p.x,
    z = p.z;
  cf.walk(p);
  const off = Math.hypot(p.x - x, p.z - z);
  if (off > 3) {
    /* a town may put you back by itself when you fall. It is still a hole */
    falls.push([from.x, from.y, from.z, x, z, from]);
    return 'out';
  }
  if (off > 0.02 && p.y <= (a.gy ?? 0) + 0.1) {
    const dx = (x - p.x) / off,
      dz = (z - p.z) / off;
    if (![0.3, 0.62, 1.2].some((h) => phys.ray(p.x, p.y + h, p.z, dx, 0, dz, 0.85, 0, 0.09, 'crew') < 0.84))
      stops.push([p.x, p.y, p.z, (Math.atan2(dx, dz) * 180) / Math.PI]);
  }
  const gy = (a.gy = phys.ground(p.x, k.jv > 0 ? p.y + 0.14 : p.y + 0.42, p.z, 0, 'crew'));
  if (p.y > gy + 0.05 || k.jv > 0) {
    k.coyote = Math.max(0, (k.coyote || 0) - DT);
    k.jv -= 12.5 * DT;
    if (k.jv > 0) {
      const c = phys.near(p.x, p.y + 1.56 + k.jv * DT, p.z, 0, 'crew');
      if (c.d < 0.1 && c.ny < -0.45) k.jv = 0;
    }
    p.y += k.jv * DT;
    if (p.y <= gy && k.jv <= 0) {
      p.y = gy;
      k.jv = 0;
      k.grip = 1;
      return 'ground';
    }
    if (p.y < sea - 2 || p.y < -14) {
      if (!cf.swim?.(p)) falls.push([from.x, from.y, from.z, p.x, p.z, from]);
      return 'out';
    }
    return true;
  }
  p.y = damp(p.y, gy, 18, DT);
  k.jv = 0;
  k.grip = 1;
  k.coyote = 0.14;
  return 'ground';
}
const G = 0.75,
  key = (p, m) =>
    m
      ? `${Math.round(p.x)},${Math.round(p.y / 0.8)},${Math.round(p.z)}${m}`
      : `${Math.round(p.x / G)},${Math.round(p.y / 0.7)},${Math.round(p.z / G)}`,
  seen = new Map(),
  todo = [],
  links = new Map();
const copy = (pk) => {
  if (!pk) return null;
  const o = { ...pk };
  for (const k in o) if (o[k] instanceof V3) o[k] = o[k].clone();
  if (o.holds) o.holds = structuredClone(o.holds);
  return o;
};
function arrive(p, pk, grip) {
  const id = key(p, pk ? pk.mode[0] + Math.round(Math.atan2(pk.nx, pk.nz) / 1.5708) : '');
  if (from) {
    if (!links.has(id)) links.set(id, new Set());
    links.get(id).add(from.id);
  }
  if (seen.has(id)) return;
  const s = { id, x: p.x, y: p.y, z: p.z, pk: copy(pk), grip, by: from };
  seen.set(id, s);
  todo.push(s);
}
/** play from a place: heading, keys, and when to press Shift */
function play(s, yaw, keys, press, max, speed = RUN) {
  const pos = new V3(s.x, s.y, s.z),
    v = s.pk ? 0 : speed;
  g.me = {
    id: 'you',
    st: 'hand',
    jv: 0,
    grip: s.grip ?? 1,
    coyote: 0.14,
    runMom: v,
    pk: copy(s.pk),
    a: { pos, vel: new V3(Math.sin(yaw) * v, 0, Math.cos(yaw) * v), yaw, gy: s.y, speed: v },
  };
  const k = g.me;
  k.a.pk = k.pk;
  if (k.pk?.holds) g.initClimbHolds(k.pk, pos);
  g.yaw = yaw;
  g.keys = { ...keys };
  if (press) g.parkourPress();
  let left = false,
    was = k.pk?.mode;
  for (let i = 0; i < max / DT; i++) {
    const r = step();
    if (r === 'out') return;
    const m = k.pk?.mode;
    if (m && m !== was && (m === 'hang' || m === 'climb')) {
      arrive(pos, k.pk, k.grip);
      return;
    }
    if (m) left = true;
    was = m;
    if (r === 'ground') {
      arrive(pos, null, 1);
      if (left || (press && i > 3) || !press) {
        if (left || press || i > 9) return;
      }
    } else if (r === true) left = true;
  }
  if (k.pk && (k.pk.mode === 'hang' || k.pk.mode === 'climb')) arrive(pos, k.pk, k.grip);
}
const T0 = performance.now(),
  start = [cf.respawn, ...cf.spots.map(([x, z]) => [x, phys.ground(x, 1.5, z, 0, 'crew'), z])];
for (const [x, y, z] of start) arrive(new V3(x, phys.ground(x, y + 1, z, 0, 'crew'), z), null, 1);
const jumped = new Set();
let told = T0;
while (todo.length && seen.size < (+process.env.MOST || 60000)) {
  if (process.env.TELL && performance.now() - told > 5000) {
    told = performance.now();
    console.error(`${((told - T0) / 1000).toFixed(0)} s: ${seen.size} places, ${todo.length} to try`);
  }
  const s = (from = todo.pop());
  if (s.pk) {
    const into = Math.atan2(-s.pk.nx, -s.pk.nz),
      K = [{ KeyW: 1 }, { KeyW: 1, KeyA: 1 }, { KeyW: 1, KeyD: 1 }, { KeyA: 1 }, { KeyD: 1 }, { KeyS: 1 }];
    if (s.grip < 0.15) K.length = 0;
    for (const q of K) play(s, into, q, true, 2.5);
    for (const q of [{ KeyW: 1 }, { KeyA: 1 }, { KeyD: 1 }, { KeyS: 1 }]) play(s, into, q, false, 0.6);
    continue;
  }
  const c = `${Math.round(s.x)},${Math.round(s.y / 0.7)},${Math.round(s.z)}`,
    fresh = !jumped.has(c);
  jumped.add(c);
  for (let i = 0; i < 8; i++) {
    const yaw = (i * Math.PI) / 4,
      dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    play(s, yaw, { KeyW: 1 }, false, 4);
    /* a jump is worth trying where the floor ends, changes height, or something stands in the way */
    const g1 = phys.ground(s.x + dx * 1.1, s.y + 0.5, s.z + dz * 1.1, 0, 'crew');
    if (Math.abs(g1 - s.y) > 0.3 || (fresh && phys.ray(s.x, s.y + 0.7, s.z, dx, 0, dz, 1.4, 0, 0.1, 'crew') < 1.38)) {
      play(s, yaw, { KeyW: 1, ShiftLeft: 1 }, true, 4);
      if (fresh) play(s, yaw, { KeyW: 1 }, true, 4, 1);
    }
  }
}
from = null;
const S = [...seen.values()],
  floor = S.filter((s) => !s.pk);
/* home again? walk the links backwards from the middle of town */
const home = new Set([S[0].id]);
{
  const q = [S[0].id];
  while (q.length) for (const f of links.get(q.pop()) || []) if (!home.has(f)) home.add(f), q.push(f);
}
const traps = floor.filter((s) => !home.has(s.id));
const tWalk = performance.now() - T0;

// ---------- 2. what is drawn, in a tree that rays can search ----------
const BOTH = new Set(['leaf', 'chain', 'linen', 'banner']),
  T = [],
  M = [];
for (const [k, m] of Object.entries(place.mesh)) for (const q of triangles(m)) T.push(q), M.push(k);
const N = T.length,
  P = new Float32Array(N * 9),
  C = new Float32Array(N * 3),
  back = new Uint8Array(N);
/* the way a face looks is the way its corners turn: that is what the graphics card goes by */
for (let i = 0; i < N; i++) {
  T[i].forEach((p, j) => P.set(p, i * 9 + j * 3));
  for (let a = 0; a < 3; a++) C[i * 3 + a] = (T[i][0][a] + T[i][1][a] + T[i][2][a]) / 3;
  back[i] = BOTH.has(M[i].replace('far:', '')) ? 0 : 1;
}
const order = Uint32Array.from({ length: N }, (_, i) => i),
  nodes = [];
function build(a, b) {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9],
    cl = [1e9, 1e9, 1e9],
    ch = [-1e9, -1e9, -1e9];
  for (let i = a; i < b; i++) {
    const o = order[i];
    for (let j = 0; j < 9; j++) {
      const v = P[o * 9 + j],
        x = j % 3;
      if (v < lo[x]) lo[x] = v;
      if (v > hi[x]) hi[x] = v;
    }
    for (let x = 0; x < 3; x++) {
      const v = C[o * 3 + x];
      if (v < cl[x]) cl[x] = v;
      if (v > ch[x]) ch[x] = v;
    }
  }
  const n = { lo, hi, a, b, l: null, r: null };
  nodes.push(n);
  const x = [0, 1, 2].sort((p, q) => ch[q] - cl[q] - ch[p] + cl[p])[0];
  if (b - a > 6 && ch[x] > cl[x]) {
    order.subarray(a, b).sort((p, q) => C[p * 3 + x] - C[q * 3 + x]);
    const m = (a + b) >> 1;
    n.l = build(a, m);
    n.r = build(m, b);
  }
  return n;
}
const root = build(0, N),
  stack = [];
/** first triangle on a ray: distance, which one, and whether we see its back */
function cast(o, d, max = 1e9) {
  let best = max,
    id = -1,
    rear = false;
  const inv = d.map((v) => 1 / (v || 1e-12)),
    box = (n) => {
      let a = 0,
        b = best;
      for (let x = 0; x < 3; x++) {
        let p = (n.lo[x] - o[x]) * inv[x],
          q = (n.hi[x] - o[x]) * inv[x];
        if (p > q) [p, q] = [q, p];
        if (p > a) a = p;
        if (q < b) b = q;
        if (a > b) return -1;
      }
      return a;
    };
  stack.length = 0;
  if (box(root) >= 0) stack.push(root);
  while (stack.length) {
    const n = stack.pop();
    if (n.l) {
      const p = box(n.l),
        q = box(n.r);
      if (p >= 0 && (q < 0 || p <= q)) {
        if (q >= 0) stack.push(n.r);
        stack.push(n.l);
      } else if (q >= 0) {
        if (p >= 0) stack.push(n.l);
        stack.push(n.r);
      }
      continue;
    }
    for (let i = n.a; i < n.b; i++) {
      const k = order[i],
        j = k * 9,
        e1x = P[j + 3] - P[j],
        e1y = P[j + 4] - P[j + 1],
        e1z = P[j + 5] - P[j + 2],
        e2x = P[j + 6] - P[j],
        e2y = P[j + 7] - P[j + 1],
        e2z = P[j + 8] - P[j + 2],
        px = d[1] * e2z - d[2] * e2y,
        py = d[2] * e2x - d[0] * e2z,
        pz = d[0] * e2y - d[1] * e2x,
        det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-9) continue;
      const tx = o[0] - P[j],
        ty = o[1] - P[j + 1],
        tz = o[2] - P[j + 2],
        u = (tx * px + ty * py + tz * pz) / det;
      if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y,
        qy = tz * e1x - tx * e1z,
        qz = tx * e1y - ty * e1x,
        v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const l = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (l < 1e-4 || l > best + 2e-3) continue;
      /* some thin things are drawn twice, once for each side: then the side that looks at us is the one we see */
      if (l < best - 2e-3 || id < 0 || (rear && det > 0)) {
        best = l;
        id = k;
        rear = det < 0;
      }
    }
  }
  return id < 0 ? null : { d: best, id, back: rear && !!back[id] };
}

// ---------- 3. look round from everywhere ----------
const open = OPEN_SEA[name.split('_')[0]],
  free = (deg) => {
    if (!open) return false;
    const [a, b] = open.sky,
      q = ((((deg - a) % 360) + 360) % 360) + a;
    return q <= b;
  },
  at = [];
for (const s of floor.slice().sort((a, b) => phys.near(b.x, b.y + 1.2, b.z).d - phys.near(a.x, a.y + 1.2, a.z).d))
  if (!at.some((q) => Math.hypot(q.x - s.x, (q.y - s.y) * 1.6, q.z - s.z) < (process.env.QUICK ? 5 : 2.4))) at.push(s);
const cells = { BACKS: new Map(), GAPS: new Map(), SLOTS: new Map(), OPEN: new Map(), BLANK: new Map() },
  note = (kind, k, p, eye, deg, what) => {
    const m = cells[kind],
      c = m.get(k);
    if (c) c.n++;
    else m.set(k, { p, eye, deg, what, n: 1 });
  },
  PLAIN = new Set(['plaster', 'corr', 'wcorr', 'conc', 'damaged', 'block', 'brick', 'paint', 'matte', 'leaf', 'linen']),
  decals = place.dyn.filter((d) => d.kind === 'decal' || d.kind === 'neon'),
  tested = new Set();
function blank(o, d, h, eye, deg) {
  const j = h.id * 9,
    e = [0, 1, 2].map((x) => P[j + 3 + x] - P[j + x]),
    f = [0, 1, 2].map((x) => P[j + 6 + x] - P[j + x]);
  let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const l = Math.hypot(...n);
  n = n.map((v) => v / l);
  if (Math.abs(n[1]) > 0.3 || !PLAIN.has(M[h.id].replace('far:', ''))) return;
  if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] > 0) n = n.map((v) => -v);
  const p = o.map((v, i) => v + d[i] * h.d),
    k = p.map((v) => Math.round(v / 1.8)).join();
  if (tested.has(k)) return;
  tested.add(k);
  const u = [n[2], 0, -n[0]],
    ul = Math.hypot(...u);
  for (const a of [-1.8, -0.9, 0, 0.9, 1.8])
    for (const b of [-1.8, -0.9, 0, 0.9, 1.8]) {
      const q = p.map((v, i) => v + (u[i] / ul) * a + (i === 1 ? b : 0) + n[i] * 0.6),
        r = cast(
          q,
          n.map((v) => -v),
          0.9,
        );
      if (!r || M[r.id] !== M[h.id] || Math.abs(r.d - 0.6) > 0.02 + Math.abs(n[1]) * 2) return;
    }
  if (
    decals.some((q) => {
      const s = Math.sin(q.yaw || 0),
        c = Math.cos(q.yaw || 0),
        x = p[0] - q.o[0],
        z = p[2] - q.o[2],
        a = x * c - z * s;
      return Math.abs(x * s + z * c) < 0.3 && a > -1 && a < q.w + 1 && p[1] > q.o[1] - 1 && p[1] < q.o[1] + q.h + 1;
    })
  )
    return;
  note('BLANK', k, p, eye, deg, M[h.id]);
}
let rays = 0;
const WALLS = /plaster|stucco|brick|block|conc|vault|siding|rubble|mattone|ashlar|damaged/;
/** look round in steps of one degree: wall, a gap of less than 90 cm with something much further away in it, and the same wall again */
function slots(o) {
  for (const el of [3, 12, 24]) {
    const c = Math.cos((el * Math.PI) / 180),
      H = [];
    for (let deg = 0; deg < 360; deg++) {
      const y = (deg * Math.PI) / 180,
        d = [Math.sin(y) * c, Math.sin((el * Math.PI) / 180), Math.cos(y) * c],
        h = cast(o, d);
      rays++;
      H.push({
        d: h ? h.d : 1e3,
        m: h ? M[h.id].replace('far:', '') : 'sky',
        p: h && o.map((v, i) => v + d[i] * h.d),
        deg,
      });
    }
    for (let i = 0; i < 360; i++) {
      const a = H[i];
      const wide = (q, e) =>
        [1, 2, 3, 4].every((k) =>
          ((r) => r.m === q.m && Math.abs(r.d - q.d) < 1)(H[(i + e + 360 * 2 + (e ? k : -k)) % 360]),
        ); /* a wall, not a trunk */
      if (!a.p || a.d > 16 || !WALLS.test(a.m) || !wide(a, 0)) continue;
      for (let n = 2; n < 14; n++) {
        const b = H[(i + n) % 360];
        if (H.slice(i + 1, i + n).some((q) => q.d < a.d + 2.5)) break;
        if (!b.p || b.m !== a.m || Math.abs(b.d - a.d) > 1.6 || !wide(b, n)) continue;
        const w = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]);
        if (i + n < 360 && w < 0.9)
          note('SLOTS', a.p.map((v) => Math.round(v * 1.5)).join(), a.p, o, a.deg, `${a.m} ${(w * 100).toFixed(0)} cm`);
        break;
      }
    }
  }
}
for (const s of at) {
  const eyes = [[s.x, s.y + 1.5, s.z]];
  if (!process.env.QUICK)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4,
        l = Math.max(0, phys.ray(s.x, s.y + 1.4, s.z, Math.sin(a), 0.12, Math.cos(a), 2.75, 0, 0.2, 'view') - 0.16);
      if (l > 1) eyes.push([s.x + Math.sin(a) * l, s.y + 1.4 + 0.12 * l, s.z + Math.cos(a) * l]);
    }
  eyes.forEach((o, e) => {
    if (phys.near(...o, 0, 'view').d < 0.05) return;
    if (!e) slots(o);
    const A = e ? 10 : 5;
    for (let deg = 0; deg < 360; deg += A) {
      const y = (deg * Math.PI) / 180;
      let top = null,
        run = [];
      for (let el = 52; el >= -60; el -= A * 0.8) {
        const c = Math.cos((el * Math.PI) / 180),
          d = [Math.sin(y) * c, Math.sin((el * Math.PI) / 180), Math.cos(y) * c],
          h = cast(o, d);
        rays++;
        if (!h) {
          const l = d[1] < 0 ? (sea + 0.0 - o[1]) / d[1] : 1e9,
            wet = d[1] < 0 && l < 2500,
            x = o[0] + d[0] * l,
            z = o[2] + d[2] * l;
          if (wet && (open?.water(x, z) || !open) && l > 0 && cf.sea) continue;
          /* sky above the horizon is only wrong on the closed sides, and only just above it: under a deck or a wire you may look out */
          if (el < 0 || (el < 5 && open && !free(deg))) run.push([el, wet, x, z]);
          continue;
        }
        if (top === null) top = el;
        const p = [o[0] + d[0] * h.d, o[1] + d[1] * h.d, o[2] + d[2] * h.d];
        if (h.back && h.d < 90)
          M[h.id].startsWith('ph:') || note('BACKS', p.map((v) => Math.round(v)).join(), p, o, deg, M[h.id]);
        else if (h.d < 22 && el < 40) blank(o, d, h, o, deg);
      }
      for (const [el, wet, x, z] of run)
        note(
          'GAPS',
          [...o.map((v) => Math.round(v / 3)), Math.round(deg / 15)].join(),
          wet ? [x, sea, z] : o,
          o,
          deg,
          `${wet ? 'water' : 'sky'} at ${el.toFixed(0)} deg`,
        );
      if (!e && !free(deg) && (top === null || top < 4))
        note('OPEN', `${s.id},${deg}`, o, o, deg, `skyline at ${top?.toFixed(0) ?? 'nothing'}`);
    }
  });
}
/* windows that somebody walled up */
const buried = [];
for (let i = 0; i < N; i++) {
  if (M[i] !== 'glass' && M[i] !== 'shutter') continue;
  const j = i * 9,
    e = [0, 1, 2].map((x) => P[j + 3 + x] - P[j + x]),
    f = [0, 1, 2].map((x) => P[j + 6 + x] - P[j + x]),
    n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
    l = Math.hypot(...n);
  if (l < 0.3 || Math.abs(n[1]) > l * 0.3) continue;
  const p = [0, 1, 2].map((x) => C[i * 3 + x]),
    h = cast(p.map((v, x) => v + (n[x] / l) * 0.4), n.map((v) => -v / l), 0.37); // prettier-ignore
  if (h && ['plaster', 'corr', 'damaged', 'brick', 'rubble', 'conc'].includes(M[h.id]))
    buried.push({ p, what: M[h.id] });
}
/* things to throw at */
const dull = [];
for (const s of at) {
  const ids = new Set(),
    o = [s.x, s.y + 1.5, s.z];
  for (let a = 0; a < 40; a++)
    for (let e = -3; e < 8; e++) {
      const y = (a / 40) * 6.2832,
        q = (e / 9) * 1.2,
        d = [Math.sin(y) * Math.cos(q), Math.sin(q), Math.cos(y) * Math.cos(q)],
        l = phys.ray(...o, ...d, 9, 0, 0, 'crew');
      if (l >= 9) continue;
      const id = phys.near(o[0] + d[0] * l, o[1] + d[1] * l, o[2] + d[2] * l, 0, 'crew').s,
        f = phys.surf[id];
      if (f?.call && f.risk && !['road', 'wire', 'steps', 'stairs'].includes(id)) ids.add(id);
    }
  if (ids.size < 2) dull.push({ s, ids: [...ids] });
}

// ---------- 4. say so ----------
const clump = (L, gap) => {
    const out = [];
    for (const q of L) {
      const c = out.find((c) => c.some((r) => Math.hypot(r.p[0] - q.p[0], r.p[1] - q.p[1], r.p[2] - q.p[2]) < gap));
      c ? c.push(q) : out.push([q]);
    }
    return out.sort((a, b) => b.length - a.length);
  },
  span = (c) => [0, 1, 2].map((i) => { const v = c.map((q) => q.p[i]); return `${'xyz'[i]} ${r1(Math.min(...v))}..${r1(Math.max(...v))}`; }).join('  '), // prettier-ignore
  most = (L) => Object.entries(L.reduce((m, q) => ((m[q] = (m[q] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k).join(', '), // prettier-ignore
  show = (title, n, unit, L, f) => {
    console.log(`\n${title}: ${n} ${unit}`);
    for (const c of loud ? L : L.slice(0, 12)) console.log('   ' + f(c));
    if (!loud && L.length > 12) console.log(`   ... and ${L.length - 12} more places (-v)`);
  },
  see = (q) => `seen from ${q.eye.map(r1).join(', ')} looking ${q.deg}`;
const up = floor.filter((s) => s.y > 0.6).length;
console.log(
  `${name}: ${floor.length} places to stand (${up} above the square), ${S.length - floor.length} to hang or climb, highest ${r1(Math.max(...floor.map((s) => s.y)))}, lowest ${r1(Math.min(...floor.map((s) => s.y)))}. ${at.length} lookouts, ${rays} looks, ${N} triangles, ${((performance.now() - T0) / 1000).toFixed(0)} s (${(tWalk / 1000).toFixed(0)} s climbing)`,
);
const P3 = (L, k = 0) => L.map((q) => ({ p: q.slice(0, 3), q }));
const F = clump(P3(falls), 2.5);
/* how somebody got there, the last few steps */
const way = (s) => {
  const L = [];
  for (let q = s; q && L.length < 9; q = q.by)
    L.unshift(`${q.pk ? q.pk.mode + ' ' : ''}${[q.x, q.y, q.z].map(r1).join(',')}`);
  return L.join(' > ');
};
show(
  'FALLS out of the world',
  falls.length,
  'ways',
  F,
  (c) => `${c.length}x from ${span(c)}   for example ${way(c[0].q[5])}`,
);
const TR = clump(
  traps.map((s) => ({ p: [s.x, s.y, s.z] })),
  1.6,
);
show('TRAPS', traps.length, 'places with no way back', TR, (c) => `${c.length}  ${span(c)}`);
const seenStop = new Map(
  stops.map((q) => [
    q
      .slice(0, 3)
      .map((v) => Math.round(v / 0.5))
      .join(),
    q,
  ]),
);
show(
  'STOPS at nothing',
  (seenStop.size * 0.5).toFixed(0),
  'm',
  clump(P3([...seenStop.values()]), 1.6),
  (c) => `${(c.length * 0.5).toFixed(1)} m  ${span(c)}  heading ${Math.round(c[0].q[3])}`,
);
const kinds = [
  ['BACKS', 'BACKS seen through', 'm2', 2.5],
  ['GAPS', 'GAPS below the skyline', 'views', 4],
  ['SLOTS', 'SLOTS between walls that should meet', 'places', 1.5],
  ['OPEN', 'OPEN horizon where there should be town', 'views of 5 degrees', 6],
  ['BLANK', 'BLANK walls', 'patches of 1.8 m', 2.7],
];
for (const [k, title, unit, gap] of kinds) {
  const L = [...cells[k].values()];
  show(
    title,
    L.length,
    unit,
    clump(L, gap),
    (c) => `${c.length}  ${most(c.map((q) => q.what))}  ${span(c)}  ${see(c.sort((a, b) => b.n - a.n)[0])}`,
  );
}
show(
  'BURIED windows',
  buried.length,
  'halves',
  clump(buried, 1.2),
  (c) => `${c.length}  behind ${most(c.map((q) => q.what))}  ${span(c)}`,
);
show(
  'DULL standing places',
  `${dull.length} of ${at.length}`,
  'lookouts',
  clump(
    dull.map((q) => ({ p: [q.s.x, q.s.y, q.s.z], q })),
    5,
  ),
  (c) => `${c.length}  ${span(c)}  only: ${[...new Set(c.flatMap((q) => q.q.ids))].join(', ') || 'nothing'}`,
);
console.log(
  `\nSUM ${name}: falls ${falls.length}, traps ${traps.length}, stops ${(seenStop.size * 0.5).toFixed(0)} m, backs ${cells.BACKS.size} m2, gaps ${cells.GAPS.size}, slots ${cells.SLOTS.size}, open ${cells.OPEN.size}, blank ${cells.BLANK.size}, buried ${buried.length}, dull ${dull.length}/${at.length}`,
);
