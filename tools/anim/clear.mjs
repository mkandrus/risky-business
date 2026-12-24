// Do arms, hands and the ball keep out of the head and the chest? For one person: the shapes come from their real meshes, with hair and
// hat, and Stage moves them. No pictures. The test is assets-src/clear.test.mjs
//
// Head: from a point in the middle, how far out the mesh goes in each direction (above the chin only: long hair may be brushed aside).
// Chest: from the line up its middle, how far out it goes at each height and angle. Arms: thick lines, as thick as sleeve or skin is.
import { BONES, INDEX } from '../../game/js/anim/skeleton.js';
import { Stage, BTN, BALL, world } from './stage.mjs';
import { cast, suitOf, meshes } from './real.mjs';
import { MOVE } from '../../game/js/sim/state.js';
import { WAYS, HABITS, EMOTES } from '../../game/js/anim/poses.js';
const { hypot, atan2, acos, min, max, floor, PI } = Math;
const back = (q, v) => {
    // v turned by the inverse of q
    const [x, y, z, w] = [-q[0], -q[1], -q[2], q[3]],
      a = 2 * (y * v[2] - z * v[1]),
      b = 2 * (z * v[0] - x * v[2]),
      c = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
  },
  local = (r, i, p) => back(r.wq[i], [p[0] - r.wp[i][0], p[1] - r.wp[i][1], p[2] - r.wp[i][2]]),
  mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** a table over two angles, or a height and an angle: the largest value in each field, holes filled from beside */
class Map2 {
  constructor(n, m) {
    Object.assign(this, { n, m, v: new Float64Array(n * m) });
  }
  put(i, j, v) {
    const k = max(0, min(this.n - 1, floor(i))) * this.m + (((floor(j) % this.m) + this.m) % this.m);
    if (v > this.v[k]) this.v[k] = v;
  }
  fill() {
    for (let go = 0; go < 3; go++) {
      const o = this.v.slice();
      for (let i = 0; i < this.n; i++)
        for (let j = 0; j < this.m; j++)
          if (!o[i * this.m + j]) {
            const l = [-1, 1].map((d) => o[i * this.m + ((j + d + this.m) % this.m)]).filter(Boolean);
            if (l.length) this.v[i * this.m + j] = l.reduce((a, b) => a + b) / l.length;
          }
    }
  }
  at(i, j) {
    i = max(0, min(this.n - 1.001, i - 0.5));
    j = (((j - 0.5) % this.m) + this.m) % this.m;
    const a = floor(i),
      b = floor(j),
      u = i - a,
      w = j - b,
      g = (x, y) => this.v[x * this.m + (y % this.m)];
    return (g(a, b) * (1 - w) + g(a, b + 1) * w) * (1 - u) + (g(a + 1, b) * (1 - w) + g(a + 1, b + 1) * w) * u;
  }
}
const isArm = /^(uparm|sleeve|forearm|hand|thumb|index|fing)/,
  isHead = /^(head|hair)/;
let floor_ = null; // one for everybody: it takes longer to make than a throw takes to play
/** which bone a corner belongs to most, helpers counted as nothing in particular */
const owner = (m, i) => {
  let b = -1,
    w = 0;
  for (let z = 0; z < 4; z++) if (m.K[i * 4 + z] > w) (w = m.K[i * 4 + z]), (b = m.J[i * 4 + z]);
  return BONES[b]?.name || '';
};
export async function person(id) {
  await cast([id]);
  const who = (await import(`../../game/js/cast/${id}.js`)).default,
    suit = suitOf(id),
    tall = who.look.body?.height || who.look.height,
    stage = (o = {}) =>
      new Stage({
        phys: (floor_ ||= world()),
        who: id,
        moves: WAYS[id] || who.moves,
        ...suit,
        tall,
        left: who.hand === 'left' ? 1 : 0,
        r: +process.env.BALL || 0, // BALL=0.057: another size of ball
        ...o,
      }),
    s = stage();
  s.run(1, {});
  const r = s.an.rig,
    size = suit.size,
    all = meshes(id, r, [0, 0, 0, 0], {}).filter((m) => m.kind !== 'face'),
    head = new Map2(30, 60),
    chest = new Map2(16, 36),
    thick = {},
    H = INDEX.head,
    B = INDEX.chest;
  // the head: its skin, its hair and what is worn on it
  let lo = [9, 9, 9],
    hi = [-9, -9, -9];
  const each = (test, f) => {
    for (const m of all) {
      const own = (m.own ||= Array.from({ length: m.P.length / 3 }, (_, i) => owner(m, i))),
        at = (i) => [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]];
      for (let t = 0; t < m.F.length; t += 3) {
        const [a, b, c] = [m.F[t], m.F[t + 1], m.F[t + 2]];
        if (test(own[a], m) && test(own[b], m) && test(own[c], m)) f(at(a), at(b), at(c), own[a], m);
      }
    }
  };
  const spread = (a, b, c, f) => {
    const n = max(1, Math.ceil(max(dist(a, b), dist(b, c), dist(a, c)) / 0.008));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) f(mix(mix(a, b, i / n), c, i === n ? 0 : j / n));
  };
  each(
    (n, m) => n === 'head' && m.kind === 'skin',
    (...q) => {
      for (const p of q.slice(0, 3)) {
        const l = local(r, H, p);
        for (let k = 0; k < 3; k++) (lo[k] = min(lo[k], l[k])), (hi[k] = max(hi[k], l[k]));
      }
    },
  );
  // the skin of the head ends in the neck: the chin is where the face begins to be wide
  const mid = [0, lo[1] + (hi[1] - lo[1]) * 0.56, (lo[2] + hi[2]) / 2 - 0.01],
    chin = lo[1] + (hi[1] - lo[1]) * 0.16;
  // skin first, then hair and hat on top of it, but only so far: under the peak of a cap, or between locks that stick out, is air
  const layer = (kind, more) => {
    const o = new Map2(30, 60);
    each(
      (n, m) => isHead.test(n) && m.kind === kind,
      (a, b, c) =>
        spread(a, b, c, (p) => {
          const l = local(r, H, p);
          if (l[1] < chin) return;
          const v = [l[0] - mid[0], l[1] - mid[1], l[2] - mid[2]],
            d = hypot(...v);
          o.put((acos(v[1] / d) / PI) * 30, (atan2(v[0], v[2]) / PI / 2 + 0.5) * 60, d);
        }),
    );
    if (kind === 'skin') o.fill();
    o.v.forEach((v, k) => (head.v[k] = max(head.v[k], more ? min(v, skin.v[k] + more / size) : v)));
    return o;
  };
  const skin = layer('skin', 0);
  layer('hair', 0.05);
  layer('cloth', 0.03);
  head.fill();
  const y0 = -0.1,
    y1 = local(r, B, r.wp[INDEX.uparmL])[1] - 0.02;
  each(
    (n) => /^(chest|spine)/.test(n),
    (a, b, c) =>
      spread(a, b, c, (p) => {
        const l = local(r, B, p);
        if (l[1] < y0 || l[1] > y1) return;
        chest.put(((l[1] - y0) / (y1 - y0)) * 16, (atan2(l[0], l[2]) / PI / 2 + 0.5) * 36, hypot(l[0], l[2]));
      }),
  );
  chest.fill();
  // arms: how far skin and cloth are from the line of the bone, two thirds of the way out
  for (const n of ['uparm', 'forearm', 'hand']) {
    const l = [],
      A = INDEX[n + 'L'],
      E = INDEX[{ uparm: 'forearm', forearm: 'hand', hand: 'fing1' }[n] + 'L'],
      d = r.wp[E].map((v, k) => v - r.wp[A][k]),
      len = hypot(...d);
    for (const m of all)
      m.own?.forEach((o, i) => {
        if (o !== n + 'L') return;
        const v = [0, 1, 2].map((k) => m.P[i * 3 + k] - r.wp[A][k]),
          u = v.reduce((q, x, k) => q + (x * d[k]) / len, 0);
        if (u > len * 0.3 && u < len) l.push(Math.sqrt(max(0, hypot(...v) ** 2 - u * u)));
      });
    l.sort((a, b) => a - b);
    thick[n] = l[floor(l.length * 0.6)] || 0.03;
  }
  thick.hand = min(thick.hand, 0.018); // flat: this is its half thickness, not its half width
  const headIn = (g, p, t) => {
      const l = local(g, H, p),
        v = [l[0] - mid[0], l[1] - mid[1], l[2] - mid[2]],
        d = hypot(...v) || 1e-6;
      if (l[1] < chin - t) return 0;
      return head.at((acos(v[1] / d) / PI) * 30, (atan2(v[0], v[2]) / PI / 2 + 0.5) * 60) - d + t;
    },
    chestIn = (g, p, t) => {
      const l = local(g, B, p);
      if (l[1] < y0 || l[1] > y1) return 0;
      return chest.at(((l[1] - y0) / (y1 - y0)) * 16, (atan2(l[0], l[2]) / PI / 2 + 0.5) * 36) - hypot(l[0], l[2]) + t;
    };
  /** how deep each part is in the head and the chest right now, in cm: { 'head forearmR': 3.1, ... }. Only what is inside */
  const look = (s, out = {}) => {
    const g = s.an.rig,
      put = (k, v) => v > 0 && (out[k] = max(out[k] || 0, v * size * 100)),
      W = (n) => g.wp[INDEX[n]];
    for (const S of 'LR') {
      const [a, b, c, f, e] = ['uparm', 'forearm', 'hand', 'fing1', 'fing2'].map((n) => W(n + S)),
        tip = mix(f, e, 2);
      for (const [n, A, E, t, from] of [
        ['uparm', a, b, thick.uparm, 0.35],
        ['forearm', b, c, thick.forearm, 0],
        ['hand', c, f, thick.hand, 0.2],
        ['hand', f, tip, 0.01, 0.2],
      ])
        for (let i = 0; i <= 5; i++) {
          const u = from + ((1 - from) * i) / 5,
            p = mix(A, E, u);
          put(`head ${n}${S}`, headIn(g, p, t));
          if (n !== 'uparm' || u > 0.6) put(`chest ${n}${S}`, chestIn(g, p, t));
        }
    }
    const b = s.b,
      R = b.r / size;
    let at = null;
    if (s.ctx.hold) at = s.an.toBody([0, 0, 0], ...s.an.ball);
    else if (b.mode === BALL.FLY && b.tt < 0.1)
      at = s.an.toBody([0, 0, 0], (s.view.bx / size) * s.an.fit.m, s.view.by / size, s.view.bz / size);
    if (at) put('head ball', headIn(g, at, R)), put('chest ball', chestIn(g, at, R));
    return out;
  };
  /** one arm and a ball (at, with this radius) in it: how deep in head and chest, cm. For looking for poses */
  const lookArm = (g, S, at, R) => {
    const [a, b, c, f, e] = ['uparm', 'forearm', 'hand', 'fing1', 'fing2'].map((n) => g.wp[INDEX[n + S]]),
      o = { head: max(0, headIn(g, at, R)), chest: max(0, chestIn(g, at, R)) };
    for (const [A, E, t, from] of [
      [a, b, thick.uparm, 0.35],
      [b, c, thick.forearm, 0],
      [c, mix(f, e, 2), thick.hand, 0.2],
    ])
      for (let i = 0; i <= 5; i++) {
        const u = from + ((1 - from) * i) / 5,
          p = mix(A, E, u);
        o.head = max(o.head, headIn(g, p, t));
        if (t !== thick.uparm || u > 0.6) o.chest = max(o.chest, chestIn(g, p, t));
      }
    return { head: o.head * size * 100, chest: o.chest * size * 100 };
  };
  /** is a ball here (metres, standing at 0, 0) outside the head and the chest? A ball that comes in through them is not the arms' fault */
  const free = (at) => {
    const p = [(at[0] / size) * s.an.fit.m, at[1] / size, at[2] / size];
    return max(headIn(r, p, 0.09 / size), chestIn(r, p, 0.09 / size)) <= 0;
  };
  return { id, who, size, tall, stage, look, lookArm, thick, head, chest, mid, chin, free };
}
/** everything they do. each: (name, stage, seconds, input, set-up) */
export function* doings(P) {
  const { stage, who, tall } = P,
    make = (o, n) => {
      seed(SEED); // a new person rolls dice too: when to scratch, how to stand
      const s = stage(o);
      s.an.t = 3 + (n || 0) * 7;
      return s;
    };
  yield ['idle', make({ ball: false }), 40, () => ({})];
  yield ['idle with ball', make(), 40, () => ({})];
  for (const [n, i] of [
    ['walk', { mz: 0.35 }],
    ['run', { mz: 1 }],
    ['sprint', { mz: 1, b: BTN.SPRINT }],
    ['back', { mz: -1 }],
    ['sideways', { mx: 1 }],
  ])
    for (const ball of [true, false])
      yield [n + (ball ? ' with ball' : ''), make({ ball }), 3.2, (t) => (t > 0.4 && t < 2.5 ? i : {})];
  for (const [n, b, sig, move, after = 0.3] of [
    ['throw', 0, null],
    ['lob', BTN.LOB, null],
    ['behind the back', BTN.BACK, null],
    ['signature', 0, who.sig],
    ['throw running', 0, null, { mz: 1 }],
    ['throw sideways', 0, null, { mx: 1 }],
    // the key for it let go together with the button: then the simulation makes it a usual throw after all
    ['lob after all not', BTN.LOB, null, null, 0],
    ['back after all not', BTN.BACK, null, null, 0],
  ])
    for (const held of after === 0 ? [0.2, 0.7, 1.3] : [0.05, 0.2, 0.35, 0.5, 0.7, 0.95, 1.3]) {
      const s = make({}, held * 10);
      yield [
        n,
        s,
        held + 3,
        (t) => ({ ...move, b: t > 0.6 && t < 0.6 + held ? BTN.THROW | b : t > 0.6 && t < 0.6 + held + after ? b : 0 }),
        () => sig && s.an.ready(sig),
      ];
    }
  for (const n of ['pump', 'big', 'bail', 'clap'])
    yield ['emote ' + n, make({ ball: n === 'pump' }), 3, () => ({}), null, [0.5, n]];
  // a ball that arrives at a place near the body. Moved by hand, so that every place gets its turn
  for (const h of [0.35, 0.65, 0.85, 1, 1.15, 1.35])
    for (const dx of [-0.35, 0, 0.35])
      for (const dz of [0.3, 0, -0.2])
        if (P.free([dx * tall, h * tall, dz * tall]))
          yield ['catch', make({}), 2.6, () => ({}), null, null, [dx * tall, h * tall, dz * tall]];
  // hanging from an edge, then along it to either side
  const s = make({ ball: false });
  s.path = (t) => ({ mode: MOVE.HANG, wx: 0, wz: -1, yaw: 0, vx: t < 2 ? 0 : t < 3.5 ? 0.9 : -0.9 });
  s.ctx.edge = { x: 0, y: 1.56, z: 0.34, nx: 0, nz: -1 };
  yield ['hang', s, 5, () => ({})];
  yield ['jump', make(), 2, (t) => ({ mz: 1, b: t > 0.8 && t < 0.9 ? BTN.JUMP : 0 })];
  yield ['slide', make(), 2.4, (t) => ({ mz: 1, b: t > 0.9 && t < 1.6 ? BTN.SLIDE : 0 })];
}
/** every way to stand about with every habit, and every gesture out of it, with a ball in the hand and without: the game leaves it to chance */
export function* standing(P) {
  for (const ball of [true, false])
    for (const i of [0, 1, 2]) {
      const on = (s) => ((s.an.idle = { i, t: 999, side: 1 }), (s.an.nextHabit = 999));
      for (const name in HABITS) {
        const s = P.stage({ ball });
        if (name === 'scratch' && s.an.stubby) continue; // arms too short for it, and they never do
        let n = 0;
        yield [
          'habit ' + name,
          s,
          4.4,
          () => (n++ ? n === 72 && (s.an.habit = { name, t: 0 }) : on(s), {}),
          null,
          null,
          null,
        ];
      }
      for (const e in EMOTES) {
        const s = P.stage({ ball });
        let n = 0;
        yield ['gesture ' + e, s, 3.6, () => (n++ || on(s), {}), null, [1.2, e], null];
      }
    }
}
/** the same every time: idling is left to chance, a test must not be. SEED=8: other dice */
const SEED = +process.env.SEED || 7;
const seed = (n) => {
  Math.random = () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** play one of them, looking at every tick. each: (depths, stage, time) */
export function play([name, s, secs, input, setup, emote, ball], look, each) {
  seed(SEED);
  let said = false,
    got = false;
  const from = ball && [ball[0] * 2.5, 2.2, ball[2] + 7],
    T = 0.7;
  for (let i = 0; i < secs * 60; i++) {
    if (i === 12) setup?.();
    if (emote && !said && s.t > emote[0]) (said = true), s.an.emote(emote[1], 1.6);
    if (ball && s.t > 0.4 && !got) {
      const u = min(1, (s.t - 0.4) / T),
        b = s.b,
        v = [0, 1, 2].map((k) => (ball[k] - from[k]) / T);
      v[1] += (4 * 1.2 * (1 - 2 * u)) / T;
      Object.assign(b, { mode: BALL.FLY, tt: 0.3 + u, n: 1, vx: v[0], vy: v[1], vz: v[2] });
      [b.x, b.y, b.z] = [0, 1, 2].map((k) => from[k] + (ball[k] - from[k]) * u + (k === 1 ? 4.8 * u * (1 - u) : 0));
      if (u >= 1) {
        got = true;
        b.mode = BALL.HAND;
        s.an.caught(...v, ...ball, 0.7);
      }
    }
    s.step(1 / 60, input(s.t));
    if (i > 14 && (i % 2 || /throw|lob|sig|back|catch/.test(name))) each(look(s), s, s.t, name);
  }
}
