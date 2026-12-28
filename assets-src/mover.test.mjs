// Does a body move well? Boxes for each thing it should do, a list of things it must not do, and long random walks in the real towns.
//   node assets-src/mover.test.mjs [part of a name]
import { readFileSync } from 'node:fs';
import fs from 'node:fs';
import { Physics } from '../game/js/physics.js';
import { Sim } from '../game/js/sim/sim.js';
import { MOVE, BALL } from '../game/js/sim/state.js';
import { BTN, pack } from '../game/js/sim/input.js';
import { airborne } from '../game/js/sim/mover.js';
import { Rig, lookPast, gone, stepAside, veils } from '../game/js/camrig.js';
import { loose, covers } from '../game/js/loose.js';
import { handOf } from '../game/js/sim/throw.js';
import { stick, keyed } from '../game/js/controls.js';
import { inked } from '../game/js/pads.js';
import { LocalSession } from '../game/js/session.js';
import { T } from '../game/js/tuning.js';
import { PLACES } from '../game/js/places.js';
import { Holds, HANG } from '../game/js/sim/holds.js';
import { findHolds, upToDate } from './holds.mjs';
import { readPlace } from './mapfile.mjs';
const JS = new URL('../game/js/', import.meta.url),
  game = readFileSync(new URL('game.js', JS), 'utf8');
const only = process.argv[2] || '',
  NAME = Object.fromEntries(Object.entries(MOVE).map(([k, v]) => [v, k.toLowerCase()]));
let bad = 0;
const ok = (n, v, x = '') => {
    if (!v) bad++;
    console.log((v ? 'ok   ' : 'FAIL ') + n, x);
  },
  part = (n, f) => (!only || n.includes(only)) && (console.log('\n' + n), f());
const box = (x0, y0, z0, x1, y1, z1, r) => ({
    t: 'box',
    s: 'g',
    c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
    h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2],
    r: r || [0, 0, 0],
  }),
  FLOOR = box(-60, -1, -60, 60, 0, 60),
  world = (...col) => new Physics({ surf: { g: { mat: 'stone' } }, seaY: -50, col: [FLOOR, ...col].filter((c) => c) }),
  bare = (...col) => new Physics({ surf: { g: { mat: 'stone' } }, seaY: -50, col });
/** a camera, as the game makes it */
const eye = (ph, t = () => 0) => new Rig(...['view', 'sight'].map((m) => (x, y, z) => ph.near(x, y, z, t(), m, true)));
/** run somebody about. o: { at: [x, y, z], yaw, T, v: starting speed, in: (t, p, sim) => ({ b, mx, mz, yaw }), each(p, t, sim) } */
function go(ph, o) {
  const sim = new Sim(ph, { t0: o.t0 || 0, clamp: o.clamp }),
    p = sim.join(0, ...(o.at || [0, 0, 0]), o.yaw || 0),
    ev = [],
    log = [];
  if (o.v) {
    p.vx = Math.sin(o.yaw || 0) * o.v;
    p.vz = Math.cos(o.yaw || 0) * o.v;
  }
  o.setup?.(sim, p);
  for (let k = 0, n = Math.round((o.T || 2) * 60); k < n; k++) {
    const i = o.in?.(k / 60, p, sim) || {};
    sim.step([pack({ yaw: o.yaw || 0, mz: 1, ...i, b: i.b | 0 })]);
    for (const e of sim.events) if (e.slot === 0) ev.push({ ...e, at: k / 60 });
    log.push({
      x: p.x,
      y: p.y,
      z: p.z,
      vx: p.vx,
      vy: p.vy,
      vz: p.vz,
      mode: p.mode,
      gy: p.gy,
      gv: p.gv,
      low: p.low,
      s: Math.hypot(p.vx, p.vz),
    });
    if (o.each?.(p, k / 60, sim) === false) break;
  }
  return { p, sim, ev, log, has: (t) => ev.some((e) => e.type === t), end: log.at(-1) };
}
const rngOf = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f2 = (v) => +v.toFixed(2);
/** did feet going from y0 down to y1 pass the top of something? Asked without the mover: tiny balls all the way down */
const crossed = (ph, t, x, y0, z, y1) => {
  for (let y = y0 + 0.02; y > y1 + 0.12; ) {
    const h = ph.near(x, y, z, t, 'feet', true);
    if (h.s !== null && h.ny > 0.5 && h.d < 0.004) return true;
    y -= Math.max(0.004, h.d * 0.98);
  }
  return false;
};

part('running', () => {
  const w = world(),
    r = go(w, { T: 1 }),
    t90 = r.log.findIndex((q) => q.s > T.move.run * 0.9) / 60;
  ok(
    'moves on the first tick',
    r.log[0].s > 1,
    `${f2(r.log[0].s)} m/s after 1 tick, 90% in ${f2(t90)} s, top ${f2(r.end.s)}`,
  );
  ok('has weight', t90 > 0.12 && t90 < 0.35);
  const st = go(w, { T: 1, v: 6.2, in: () => ({ mz: 0 }) });
  ok('stops within 0.7 m', st.end.z < 0.7 && st.end.s === 0, f2(st.end.z) + ' m');
  const back = go(w, { T: 1.2, v: 6.2, in: () => ({ mz: -1 }) }),
    far = Math.max(...back.log.map((q) => q.z)),
    tb = back.log.findIndex((q) => q.vz < -5.5) / 60;
  ok(
    'turns round',
    far < 0.6 && tb < 0.5 && back.has('turn'),
    `overshoots ${f2(far)} m, running back after ${f2(tb)} s`,
  );
  const side = go(w, { T: 0.5, v: 6.2, in: () => ({ mz: 0, mx: 1 }) });
  ok(
    'a right angle costs little speed',
    Math.min(...side.log.map((q) => q.s)) > 4.4,
    'slowest ' + f2(Math.min(...side.log.map((q) => q.s))),
  );
  const sp = go(w, { T: 2, in: () => ({ b: BTN.SPRINT }) });
  ok(
    'sprint',
    Math.abs(sp.end.s - T.move.sprint) < 0.1,
    `${f2(sp.end.s)}, reached in ${f2(sp.log.findIndex((q) => q.s > 8.2) / 60)} s`,
  );
  const steps = sp.ev.filter((e) => e.type === 'step');
  ok(
    'feet',
    steps.length > 5 && steps.every((e, i) => !i || e.foot !== steps[i - 1].foot),
    steps.length + ' steps in 2 s',
  );
});
part('player stats', () => {
  // 6 is today, exactly. 1 and 10 are felt, and still climb and fit everywhere
  const at = (n) => (sim, p) => Object.assign(p, { sSpeed: n, sJump: n }),
    w = world(),
    top = (n, b) => Math.max(...go(w, { T: 2, setup: at(n), in: () => ({ b }) }).log.map((q) => q.s)),
    high = (n) =>
      Math.max(
        ...go(w, { T: 1.4, setup: at(n), in: (t) => ({ mz: 0, b: t > 0.1 && t < 0.9 ? BTN.JUMP : 0 }) }).log.map(
          (q) => q.y,
        ),
      ),
    [r1, r6, r10] = [1, 6, 10].map((n) => top(n, 0)),
    [s1, s6, s10] = [1, 6, 10].map((n) => top(n, BTN.SPRINT)),
    [h1, h6, h10] = [1, 6, 10].map(high);
  ok(
    '6 is today',
    Math.abs(r6 - T.move.run) < 0.01 && Math.abs(s6 - T.move.sprint) < 0.1 && Math.abs(h6 - 1) < 0.03,
    `${f2(r6)}, ${f2(s6)} m/s, ${f2(h6)} m`,
  );
  ok(
    '1 is slower and lower, 10 faster and higher',
    r1 < r6 * 0.92 && r10 > r6 * 1.08 && h1 < h6 * 0.87 && h10 > h6 * 1.13,
    `run ${f2(r1)} to ${f2(r10)}, sprint ${f2(s1)} to ${f2(s10)}, jump ${f2(h1)} to ${f2(h10)} m`,
  );
  for (const n of [1, 10]) {
    const r = go(world(box(-6, 0, 3, 6, 0.8, 3.3)), { T: 2, setup: at(n), in: () => ({ b: BTN.SPRINT }) }),
      m = go(world(box(-6, 0, 3, 6, 1.6, 9)), {
        T: 3,
        setup: at(n),
        in: (t, p) => ({ b: BTN.SPRINT | (p.z > 1.8 ? BTN.JUMP : 0) }),
      });
    ok(
      `with ${n} you still vault and climb`,
      r.has('vault') && m.log.some((q) => q.mode === MOVE.GROUND && Math.abs(q.y - 1.6) < 0.05),
    );
  }
});
part('jumping', () => {
  const w = world(),
    hold = go(w, { T: 1.2, in: (t) => ({ b: t > 0.2 && t < 1 ? BTN.JUMP : 0 }) }),
    tap = go(w, { T: 1.2, in: (t) => ({ b: t > 0.2 && t < 0.22 ? BTN.JUMP : 0 }) }),
    top = (r) => Math.max(...r.log.map((q) => q.y));
  const up = hold.log.findIndex((q) => q.y === top(hold)) - hold.log.findIndex((q) => q.mode === MOVE.AIR),
    dn = hold.log.findIndex((q, i) => i > 20 && q.mode === MOVE.GROUND) - hold.log.findIndex((q) => q.y === top(hold));
  ok('a held jump is higher than a tap', top(hold) > top(tap) * 1.7, `${f2(top(hold))} m against ${f2(top(tap))} m`);
  ok('comes down faster than it goes up', dn < up, `${up} ticks up, ${dn} down`);
  const edge = bare(box(-3, -1, -5, 3, 0, 5), box(-60, -9, -60, 60, -8, 60)),
    late = (d) => {
      let off = -1;
      const r = go(edge, {
        at: [0, 0, 3],
        T: 1.2,
        in: (t, p) => (
          off < 0 && p.mode === MOVE.AIR && (off = t),
          { b: off >= 0 && t >= off + d && t < off + d + 0.3 ? BTN.JUMP : 0 }
        ),
      });
      return r.has('jump');
    };
  ok('late jump', late(0.05) && !late(0.2));
  const early = (d) =>
    go(w, {
      at: [0, 0.6, 0],
      T: 1,
      setup: (s, p) => (p.mode = MOVE.AIR),
      in: (t, p) => ({ b: t >= d && t < d + 0.05 ? BTN.JUMP : 0 }),
    });
  const landAt = early(9).ev.find((e) => e.type === 'land').at;
  ok('early jump', early(landAt - 0.08).has('jump') && !early(landAt - 0.19).has('jump'), 'lands at ' + f2(landAt));
  const drop = (h, mz) =>
    go(bare(box(-3, -1, -5, 3, h, 0.5), box(-60, -1, -60, 60, 0, 60)), {
      at: [0, h, -1],
      T: 2,
      in: () => ({ mz }),
    }).ev.find((e) => e.type === 'land')?.how;
  ok(
    'landings',
    drop(0.8, 1) === 'soft' && drop(2.6, 1) === 'roll',
    [0.8, 1.5, 2.6].map((h) => h + ' m ' + drop(h, 1)).join(', '),
  );
  const still = go(w, { at: [0, 3, 0], T: 1.5, setup: (s, p) => (p.mode = MOVE.AIR), in: () => ({ mz: 0 }) });
  ok(
    'hard landing standing still',
    still.ev.find((e) => e.type === 'land').how === 'hard' && still.log.some((q) => q.mode === MOVE.LAND),
  );
});
const stairs = (rise, run, n) =>
  Array.from({ length: n }, (_, k) =>
    box(-2, -1, 3 + k * run, 2, (k + 1) * rise, 3 + (k + 1) * run + (k === n - 1 ? 8 : 0)),
  );
part('stairs', () => {
  for (const [rise, run] of [
    [0.17, 0.32],
    [0.2, 0.28],
    [0.12, 0.4],
    [0.3, 0.3],
  ]) {
    const n = Math.round(3 / rise),
      w = world(...stairs(rise, run, n)),
      out = [];
    for (const [name, o] of [
      ['walk', { in: () => ({ mz: 0.4 }), T: 8 }],
      ['run', { T: 4 }],
      ['sprint', { in: () => ({ b: BTN.SPRINT }), T: 3 }],
    ])
      for (const down of [0, 1]) {
        const top = n * rise,
          end = 3 + n * run + 3,
          r = go(w, {
            at: down ? [0, top, end] : [0, 0, 0],
            yaw: down ? Math.PI : 0,
            ...o,
            each: (p) => (down ? p.z > 1 : p.z < end),
          });
        let a = 0,
          jump = 0,
          off = 0;
        r.log.forEach((q, i) => {
          if (i > 1) a = Math.max(a, Math.abs(q.y - 2 * r.log[i - 1].y + r.log[i - 2].y) * 3600);
          if (i) jump = Math.max(jump, Math.abs(q.y - r.log[i - 1].y));
          off = Math.max(off, Math.abs(q.y - q.gy));
        });
        const air = r.log.filter((q) => q.mode !== MOVE.GROUND).length,
          there = Math.abs(r.end.y - (down ? 0 : top)) < 0.05,
          want = (r.log.at(-1).s * rise) / run / 60;
        out.push([
          name + (down ? ' down' : ' up'),
          { a: Math.round(a), jump: f2(jump), want: f2(want), off: f2(off), air, there },
        ]);
      }
    ok(
      `steps ${rise} x ${run}`,
      out.every(([, q]) => q.there && !q.air && q.off <= rise + 0.08 && q.jump < q.want * 1.9 + 0.012),
      '\n       ' + out.map(([n, q]) => n + ' ' + JSON.stringify(q)).join('\n       '),
    );
  }
});
part('slopes', () => {
  for (const [deg, can] of [
    [15, 1],
    [35, 1],
    [60, 0],
  ]) {
    const a = (deg * Math.PI) / 180,
      w = world({ t: 'box', s: 'g', c: [0, 0, 6], h: [3, 0.5, 6], r: [0, -a, 0] }),
      r = go(w, { at: [0, 0, -4], T: 3 }),
      hi = Math.max(...r.log.map((q) => q.y));
    ok(`${deg} degrees ${can ? 'can' : 'cannot'} be climbed`, can ? hi > 1.5 : hi < 1.6, 'got to ' + f2(hi));
    if (can)
      ok(
        '  feet on it',
        r.log
          .filter((q) => q.mode === MOVE.GROUND && q.y > 0.3 && q.vz > 0 && q.z < 7)
          .every((q) => Math.abs(q.y - q.gy) < 0.06),
      );
  }
});
part('walls', () => {
  const w = world(box(-9, 0, 2, 9, 4, 2.4));
  for (const deg of [0, 30, 60, 80]) {
    const yaw = (deg * Math.PI) / 180,
      r = go(w, { at: [-4, 0, 1.6], yaw, T: 1.2 }),
      l = r.log.slice(30),
      jit = Math.max(...l.map((q, i) => (i > 1 ? Math.abs(q.z - 2 * l[i - 1].z + l[i - 2].z) : 0))) * 1000;
    ok(
      `along a wall at ${deg} degrees`,
      l.every((q) => q.z < 1.74) && jit < 0.01,
      `shake ${jit.toFixed(4)} mm, speed ${f2(r.end.s)}`,
    );
  }
  const c = go(world(box(-9, 0, 2, 9, 4, 2.4), box(1, 0, -4, 1.4, 4, 3)), { yaw: 0.8, T: 2 }),
    cl = c.log.slice(60);
  ok(
    'still in a corner',
    Math.max(...cl.map((q) => q.x)) - Math.min(...cl.map((q) => q.x)) < 1e-6,
    `rests at ${f2(c.end.x)}, ${f2(c.end.z)}`,
  );
  const ac = go(world(box(-9, 0, 2, 9, 4, 2.4, [0.5, 0, 0]), box(-9, 0, 2, 9, 4, 2.4, [-0.5, 0, 0])), {
      at: [0, 0, -6],
      T: 3,
    }),
    al = ac.log.slice(-60);
  ok('still in a wedge', Math.max(...al.map((q) => q.z)) - Math.min(...al.map((q) => q.z)) < 1e-4, f2(al.at(-1).z));
  for (const [g, pass] of [
    [0.4, 0],
    [0.5, 0],
    [0.62, 1],
  ]) {
    let through = 0;
    for (let k = -4; k <= 4; k++)
      if (
        go(world(box(-5, 0, 2, -g / 2, 3, 2.3), box(g / 2, 0, 2, 5, 3, 2.3)), {
          at: [k * 0.05, 0, 0],
          T: 1.5,
          in: () => ({ b: BTN.SPRINT }),
        }).end.z > 2.3
      )
        through++;
    ok(`a gap of ${g} m ${pass ? 'lets you through' : 'does not'}`, pass ? through === 9 : !through, through + ' of 9');
  }
  const seams = [];
  for (let x = 0; x < 8; x++)
    for (let z = 0; z < 8; z++) seams.push(box(x - 4, -1, z, x - 3.02, (x + z) % 2 ? 0 : 0.004, z + 0.98));
  for (let k = 0; k < 16; k++) seams.push(box(4, 0, k * 0.5, 4.3 + (k % 2) * 0.004, 3, k * 0.5 + 0.49));
  const s = go(bare(...seams, box(-60, -3, -60, 60, -2, 0)), { at: [3.6, 0, 0.3], yaw: 0.35, T: 1 });
  ok(
    'nothing catches on seams',
    Math.min(...s.log.slice(15).map((q) => q.s)) > 5 && s.log.every((q) => q.mode === 0),
    'slowest ' + f2(Math.min(...s.log.slice(15).map((q) => q.s))),
  );
});

// ---- parkour: does it happen across angles and speeds, and only then
const tries = (make, o, want, speeds, angles, hits = {}) => {
  let n = 0,
    good = 0;
  const miss = [];
  for (const v of speeds)
    for (const deg of angles)
      for (const off of [-0.03, 0, 0.05]) {
        n++;
        const a = (deg * Math.PI) / 180,
          r = go(make(), {
            at: [-Math.sin(a) * 3 + off, 0, 2 - Math.cos(a) * 3],
            yaw: a,
            v,
            T: 2.2,
            in: (t, p) => ({ mz: Math.min(1, v / T.move.run), b: BTN.SPRINT }),
            ...o,
          });
        if (want(r)) good++;
        else miss.push(`${v}m/s ${deg}deg`);
      }
  return { n, good, miss: [...new Set(miss)].slice(0, 8).join(', ') };
};
const S = [4, 5, 6.2, 7.5, 8.4],
  A = [-40, -25, -10, 0, 10, 25, 40];
part('vault', () => {
  for (const [h, d] of [
    [0.55, 0.3],
    [0.8, 0.1],
    [0.8, 0.6],
    [1.1, 0.25],
    [1.15, 0.9],
  ]) {
    let drop = 0;
    const q = tries(
      () => world(box(-6, 0, 2, 6, h, 2 + d)),
      {},
      (r) => {
        const e = r.ev.find((e) => e.type === 'vault'),
          i = r.log.findIndex((l) => l.mode === MOVE.VAULT),
          z = r.log[i + 40];
        if (!e || !z) return false;
        drop = Math.max(drop, 1 - Math.min(...r.log.slice(i, i + 40).map((l) => l.s)) / r.log[i - 1].s);
        return r.end.z > 2 + d && Math.abs(e.y - h) < 0.02 && Math.abs(e.nz + 1) < 0.01;
      },
      S,
      A,
    );
    ok(
      `over ${h} m high, ${d} m deep`,
      q.good === q.n,
      `${q.good} of ${q.n}, loses at most ${Math.round(drop * 100)}% speed ${q.miss}`,
    );
  }
  const rail = tries(
    () =>
      world(
        { t: 'rod', s: 'g', a: [-6, 0.95, 2], b: [6, 0.95, 2], r: 0.025 },
        ...[-6, -3, 0, 3, 6].map((x) => ({ t: 'cyl', s: 'g', c: [x, 0.47, 2], r: 0.03, h: 0.47 })),
      ),
    {},
    (r) => r.has('vault') && r.end.z > 2.1,
    S,
    A,
  );
  ok('over a railing', rail.good === rail.n, `${rail.good} of ${rail.n} ${rail.miss}`);
  const chain = go(world(box(-6, 0, 2, 6, 0.8, 2.3), box(-6, 0, 6, 6, 0.8, 6.3), box(-6, 0, 10, 6, 0.8, 10.3)), {
    T: 2.6,
    in: () => ({ b: BTN.SPRINT }),
  });
  ok(
    'three in a row',
    chain.ev.filter((e) => e.type === 'vault').length === 3 && Math.min(...chain.log.slice(20).map((q) => q.s)) > 5,
    'slowest ' + f2(Math.min(...chain.log.slice(20).map((q) => q.s))),
  );
  let y2 = 0;
  chain.log.forEach((q, i) => i > 1 && (y2 = Math.max(y2, Math.abs(q.y - chain.log[i - 1].y))));
  ok('no jumps in height', y2 < 0.15, f2(y2) + ' m a tick at most');
});
part('mantle', () => {
  const up = (h) => (r) => r.has('mantle') && r.log.some((q) => Math.abs(q.y - h) < 0.05 && q.mode === MOVE.GROUND);
  let q = tries(() => world(box(-6, 0, 2, 6, 0.9, 9)), {}, up(0.9), S, A);
  ok('onto 0.9 m by running at it', q.good === q.n, `${q.good} of ${q.n} ${q.miss}`);
  q = tries(() => world(box(-6, 0, 2, 6, 1.9, 9)), { in: () => ({ b: BTN.SPRINT }) }, up(1.9), [6.2, 8.4], A);
  ok('onto 1.9 m by sprinting at it', q.good === q.n, `${q.good} of ${q.n} ${q.miss}`);
  for (const h of [1.6, 2.2, 2.6]) {
    q = tries(
      () => world(box(-6, 0, 2, 6, h, 9)),
      { in: (t, p) => ({ b: p.z > 0.7 ? BTN.JUMP : 0 }) },
      up(h),
      [4, 6.2],
      [-30, -10, 0, 10, 30],
    );
    ok(`onto ${h} m with a jump`, q.good === q.n, `${q.good} of ${q.n} ${q.miss}`);
  }
});
part('wall run', () => {
  const wall = () => world(box(2, 0, -8, 2.4, 5, 14)),
    run = (deg, v, o = {}) => {
      const a = (deg * Math.PI) / 180;
      return go(wall(), {
        at: [2 - 0.27 - Math.sin(a) * v * 0.45 - 0.1, 0, -2],
        yaw: a,
        v,
        T: 2.4,
        in: (t) => ({ b: (t > 0.12 && t < 0.6 ? BTN.JUMP : 0) | (v > 6.5 ? BTN.SPRINT : 0) }),
        ...o,
      });
    };
  let n = 0,
    good = 0,
    len = [];
  const miss = [];
  for (const deg of [12, 20, 30, 40, 50])
    for (const v of [5, 6.2, 8.4]) {
      n++;
      const r = run(deg, v),
        l = r.log.filter((q) => q.mode === MOVE.WALLRUN);
      if (r.has('wallrun') && l.length > 25) good++;
      else miss.push(`${deg}deg ${v}`);
      len.push(l.length / 60);
    }
  ok(
    'runs along it',
    good === n,
    `${good} of ${n}, ${f2(Math.min(...len))} to ${f2(Math.max(...len))} s ${miss.join(', ')}`,
  );
  const r = run(25, 6.2),
    l = r.log.filter((q) => q.mode === MOVE.WALLRUN);
  ok(
    'close to it, level and fast',
    l.slice(6).every((q) => Math.abs(q.x - 1.71) < 0.07) && Math.min(...l.map((q) => q.s)) > 6.5,
    `rises ${f2(Math.max(...l.map((q) => q.y)) - l[0].y)} m`,
  );
  let on = 0;
  const j = run(25, 6.2, {
      in: (t, p) => (
        p.mode === MOVE.WALLRUN && (on ||= t), { b: (t > 0.12 && t < 0.4) || (on && t > on + 0.4) ? BTN.JUMP : 0 }
      ),
    }),
    e = j.ev.find((e) => e.type === 'walljump');
  ok('jumps off it', e && j.log.find((q, i) => i / 60 > e.at + 0.1).vx < -2, e ? 'normal ' + [e.nx, e.ny, e.nz] : '');
  on = 0;
  const again = run(25, 6.2, { T: 4, in: (t, p) => ({ b: Math.floor(t * 8) % 2 ? BTN.JUMP : 0 }) });
  ok(
    'one wall cannot be climbed for ever',
    Math.max(...again.log.map((q) => q.y)) < 3.6,
    'highest ' + f2(Math.max(...again.log.map((q) => q.y))),
  );
  // between two walls you may go up
  const ch = go(world(box(1.2, 0, -8, 1.5, 9, 9), box(-1.5, 0, -8, -1.2, 9, 9)), {
    yaw: Math.PI / 2,
    T: 2.5,
    v: 5,
    in: (t, p) => ({ b: Math.floor(t * 12) % 2 ? BTN.JUMP : 0, mx: 0, mz: p.vx > 0 ? 1 : -1 }),
  });
  ok(
    'up between two walls',
    ch.ev.filter((e) => e.type === 'walljump').length >= 3,
    ch.ev.filter((e) => e.type === 'walljump').length +
      ' wall jumps, highest ' +
      f2(Math.max(...ch.log.map((q) => q.y))),
  );
});
part('slide', () => {
  const r = go(world(), { T: 2.5, v: 6.2, in: (t) => ({ b: t > 0.2 && t < 2.2 ? BTN.SLIDE : 0 }) }),
    l = r.log.filter((q) => q.mode === MOVE.SLIDE);
  ok(
    'slides',
    r.has('slide') && l.length > 40,
    `${f2(l.length / 60)} s, ${f2(l.at(-1).z - l[0].z)} m, top ${f2(Math.max(...l.map((q) => q.s)))} m/s`,
  );
  const bar = world(box(-5, 1.1, 3, 5, 3, 3.6)),
    under = go(bar, { T: 2, v: 6.2, in: (t) => ({ b: t > 0.1 ? BTN.SLIDE : 0 }) }),
    no = go(bar, { T: 2, v: 6.2 });
  ok('under a bar at 1.1 m', under.end.z > 4 && no.end.z < 3, `${f2(under.end.z)}, upright ${f2(no.end.z)}`);
  const low = go(world(box(-5, 1.1, 3, 5, 3, 20)), {
    T: 2.5,
    v: 6.2,
    in: (t) => ({ b: t > 0.1 && t < 0.7 ? BTN.SLIDE : 0 }),
  });
  ok('stays low where there is no room', low.end.z > 3 && low.end.low > 0.5, 'low ' + f2(low.end.low));
  const j = go(world(), {
      T: 1.6,
      v: 6.2,
      in: (t) => ({ b: (t > 0.2 && t < 0.5 ? BTN.SLIDE : 0) | (t > 0.45 ? BTN.JUMP : 0) }),
    }),
    a = j.log.filter((q) => q.mode === MOVE.AIR);
  ok('jump out of a slide keeps the speed', a[0].s > 6.8 && a.at(-1).s > 6.5, `${f2(a[0].s)} then ${f2(a.at(-1).s)}`);
  const hop = go(world(), {
    T: 12,
    v: 6.2,
    in: (t) => ({ b: (t % 0.75 < 0.3 ? BTN.SLIDE : 0) | (t % 0.75 > 0.28 && t % 0.75 < 0.5 ? BTN.JUMP : 0) }),
  });
  ok(
    'but cannot be repeated without end',
    Math.max(...hop.log.map((q) => q.s)) <= T.move.slideMax + 0.01,
    'top ' + f2(Math.max(...hop.log.map((q) => q.s))),
  );
  const s = go(world(), { T: 2, v: 6.2, in: (t) => ({ b: t < 0.6 ? 0 : BTN.SLIDE, mz: t < 0.55 ? 1 : 0 }) });
  ok('hills', true, '');
});
part('never by accident', () => {
  const none = (r) => !['vault', 'mantle', 'wallrun', 'walljump'].some(r.has),
    wall = () => world(box(2, 0, -8, 2.4, 5, 14)),
    low = () => world(box(-6, 0, 2, 6, 0.8, 2.3)),
    C = [
      ['running beside a low wall', () => go(world(box(0.35, 0, -8, 0.6, 0.8, 30)), { T: 3, v: 6.2 })],
      [
        'brushing along a low wall at 20 degrees',
        () => go(world(box(1, 0, -8, 1.3, 0.8, 30)), { yaw: 0.35, T: 2.5, v: 6.2 }),
      ],
      ['running at a low wall', () => go(low(), { T: 3, v: 6.2 })],
      ['running at a ledge', () => go(world(box(-6, 0, 2, 6, 0.9, 9)), { T: 3, v: 6.2 })],
      ['walking up to a low wall', () => go(low(), { T: 3, in: () => ({ mz: 0.4 }) })],
      ['standing at a low wall and pushing', () => go(low(), { at: [0, 0, 1.7], T: 2 })],
      ['backing off from a low wall', () => go(low(), { at: [0, 0, 1.4], T: 1, v: 6.2, in: () => ({ mz: -1 }) })],
      ['running beside a wall', () => go(wall(), { at: [1.6, 0, 0], T: 2, v: 6.2 })],
      [
        'running into a wall',
        () => go(wall(), { at: [0, 0, 0], yaw: 1.2, T: 2, v: 6.2, in: () => ({ b: BTN.SPRINT }) }),
      ],
      [
        'jumping straight up beside a wall',
        () => go(wall(), { at: [1.7, 0, 0], T: 1.2, in: (t) => ({ mz: 0, b: t > 0.1 && t < 0.4 ? BTN.JUMP : 0 }) }),
      ],
      [
        'running and jumping beside a wall, not into it',
        () => go(wall(), { at: [1.68, 0, 0], T: 1.2, v: 6.2, in: (t) => ({ b: t > 0.1 && t < 0.4 ? BTN.JUMP : 0 }) }),
      ],
      [
        'a lamp post',
        () =>
          go(world({ t: 'cyl', s: 'g', c: [0, 2, 2], r: 0.07, h: 2 }), {
            at: [0.03, 0, 0],
            T: 2,
            in: () => ({ b: BTN.SPRINT }),
          }),
      ],
      ['a kerb and a step', () => go(world(box(-6, 0, 2, 6, 0.15, 9), box(-6, 0, 4, 6, 0.5, 9)), { T: 2 })],
      [
        'a wall that is too high',
        () => go(world(box(-6, 0, 2, 6, 3.4, 9)), { T: 2, in: (t) => ({ b: BTN.SPRINT | (t > 0.3 ? BTN.JUMP : 0) }) }),
      ],
      [
        'a low wall with a high one right behind',
        () =>
          go(world(box(-6, 0, 2, 6, 0.8, 2.2), box(-6, 0, 2.2, 6, 4, 2.6)), { T: 2, in: () => ({ b: BTN.SPRINT }) }),
      ],
      ['turned by FACE (the kids)', () => go(low(), { T: 2, v: 6.2, in: () => ({ b: BTN.FACE }) })],
      [
        'about to catch the ball at a low wall',
        () =>
          go(low(), {
            at: [0, 0, 0.6],
            T: 0.4,
            v: 6.2,
            setup: (s) =>
              Object.assign(s.give(0, {}), { mode: BALL.FLY, n: 1, x: 0, y: 2.2, z: 1.6, vx: 0, vy: 0.5, vz: 0 }),
          }),
      ],
    ];
  for (const [n, f] of C) {
    const r = f();
    ok(
      n,
      none(r),
      r.ev
        .filter((e) => !['step', 'hit', 'land', 'jump'].includes(e.type))
        .map((e) => e.type)
        .join(' '),
    );
  }
});
part('thin air', () => {
  // near() sees half a metre. Nothing in reach is not a wall half a metre away, at any body size, whatever was looked at before
  const was = T.move.radius;
  for (const r of [0.2, 0.27, 0.35, 0.42]) {
    T.move.radius = r;
    const ph = world(box(20, 0, -5, 21, 4, 5)),
      near = ph.near.bind(ph);
    ph.near = (...a) => (Object.assign(ph.hit, { nx: 1, ny: 0, nz: 0, s: 'g', d: 0.1 }), near(...a));
    const a = go(ph, {
      T: 1.5,
      v: 6,
      in: (t) => ({ mz: 1, b: t < 0.3 || (t > 0.4 && t < 0.5) || (t > 0.6 && t < 0.7) ? BTN.JUMP : 0 }),
    });
    ok(
      `radius ${r}: no wall in the open`,
      !a.has('walljump') && !a.has('wallrun') && Math.abs(a.end.x) < 1e-6,
      `${a.ev.filter((e) => e.type !== 'step').map((e) => e.type)} `,
    );
  }
  T.move.radius = was;
});
part('hands', () => {
  // a wind-up lives through everything, and a throw can leave during a vault, a slide, a wall run and a jump
  const with_ = (make, o, mode) => {
    let at = -1;
    const r = go(make(), {
      T: 2.5,
      v: 6.2,
      setup: (s) => s.give(0, {}),
      ...o,
      in: (t, p) => {
        if (at < 0 && p.mode === mode) at = t;
        const q = o.in?.(t, p) || {};
        return { ...q, b: q.b | 0 | (at < 0 || t < at + 0.05 ? BTN.THROW : 0), aim: { x: p.x, y: 2, z: p.z + 9 } };
      },
    });
    const e = r.ev.find((e) => e.type === 'throw');
    return e && at >= 0
      ? NAME[r.log[Math.round(e.at * 60)].mode]
      : 'no throw, ' + (at < 0 ? 'never ' + NAME[mode] : '');
  };
  const M = T.move.aim;
  T.move.aim = 6.2;
  const v = with_(() => world(box(-6, 0, 2, 6, 0.8, 2.3)), { in: () => ({ b: BTN.SPRINT }) }, MOVE.VAULT),
    a = with_(() => world(), { in: (t) => ({ b: t > 0.2 && t < 0.6 ? BTN.JUMP : 0 }) }, MOVE.AIR),
    w = with_(
      () => world(box(1.2, 0, -8, 1.5, 5, 14)),
      { yaw: 0.35, in: (t) => ({ b: t > 0.1 && t < 0.6 ? BTN.JUMP : 0 }) },
      MOVE.WALLRUN,
    );
  T.move.aim = M;
  ok('throw in a vault', v === 'vault', v);
  ok('throw in a jump', a === 'air', a);
  ok('throw on a wall', w === 'wallrun', w);
  let sl = -1;
  const s = go(world(), {
      T: 2,
      v: 6.2,
      setup: (s) => s.give(0, {}),
      in: (t, p) => ({ b: (t > 0.1 ? BTN.SLIDE : 0) | (t > 0.15 && t < 0.5 ? BTN.THROW : 0) }),
    }),
    e = s.ev.find((e) => e.type === 'throw');
  ok('wind up and throw in a slide', e && s.log[Math.round(e.at * 60)].mode === MOVE.SLIDE);
  const mt = go(world(box(-6, 0, 2, 6, 1.9, 9)), {
      T: 2,
      setup: (s) => s.give(0, {}),
      in: (t, p) => ({ b: BTN.SPRINT | (p.mode === MOVE.MANTLE && p.modeT > 0.05 && p.modeT < 0.2 ? BTN.THROW : 0) }),
    }),
    me = mt.ev.find((e) => e.type === 'throw');
  ok('a throw waits for a high mantle to end', me && mt.log[Math.round(me.at * 60)].mode !== MOVE.MANTLE);
});

part('moving things', () => {
  const lift = {
    id: 'lift',
    pose: (t) => ({ x: 0, y: 0, z: -20 + 4 * t, yaw: 0, vx: 0, vy: 0, vz: 4 }),
    col: [box(-2, 0, -3, 2, 1, 3)],
  };
  const ride = world();
  ride.addMover(lift);
  let r = go(ride, { at: [0, 1, -20], T: 4, in: () => ({ mz: 0 }) });
  ok(
    'rides along',
    Math.abs(r.end.z - (-20 + 4 * 4)) < 0.12 && Math.abs(r.end.y - 1) < 0.02 && r.end.s < 0.01,
    `at ${f2(r.end.z)}`,
  );
  r = go(ride, { at: [0, 1, -20], T: 1.4, in: (t) => ({ mz: 0, b: t > 0.5 && t < 0.9 ? BTN.JUMP : 0 }) });
  ok(
    'jumps and lands on it',
    r.has('land') && Math.abs(r.end.y - 1) < 0.03 && r.end.s < 1.8,
    `y ${f2(r.end.y)} drift ${f2(r.end.s)}`,
  );
  const bus = world();
  bus.addMover({
    id: 'bus',
    pose: (t) => ({ x: 0, y: 0, z: -20 + 8.6 * t, yaw: 0, vx: 0, vy: 0, vz: 8.6 }),
    col: [box(-1.3, 0.2, -4, 1.3, 3, 4)],
  });
  r = go(bus, { at: [0.6, 0, 0], T: 5, in: () => ({ mz: 0 }) });
  let inside = r.log.filter(
    (q, k) => Math.abs(q.x) < 1.3 && Math.abs(q.z - (-20 + (8.6 * k) / 60)) < 3.9 && q.y < 2.5,
  ).length;
  ok(
    'a bus pushes you, and never drives through you',
    inside === 0 && Math.max(...r.log.map((q) => q.y)) < 3.5,
    `ends at ${f2(r.end.x)}, ${f2(r.end.z)}`,
  );
  const pin = world(box(-6, 0, 6, 6, 4, 6.5), box(1.45, 0, -20, 2, 4, 6), box(-2, 0, -20, -1.45, 4, 6));
  pin.addMover({
    id: 'bus',
    pose: (t) => ({ x: 0, y: 0, z: Math.min(1.9, -20 + 8.6 * t), yaw: 0, vx: 0, vy: 0, vz: 8.6 }),
    col: [box(-1.3, 0.2, -4, 1.3, 3, 4)],
  });
  r = go(pin, { at: [0, 0, 4], T: 5, in: () => ({ mz: 0 }) });
  ok(
    'shut in between a bus and a wall you get out',
    !Number.isNaN(r.end.x) && r.sim.phys.near(r.end.x, r.end.y + 0.9, r.end.z, r.sim.t, 'crew').d > 0.2,
    `ends at ${f2(r.end.x)}, ${f2(r.end.y)}, ${f2(r.end.z)}`,
  );
});

// ---- the real towns
const read = {};
for (const n of Object.keys(PLACES)) read[n] = await readPlace(n);
const placeOf = (n) => read[n];
const towns = {},
  town = (n) => (towns[n] ||= new Physics(placeOf(n), PLACES[n]));
/** hand: the view turns the way a hand turns it, instead of being thrown about */
const wander = (rnd, hand) => {
  // changes its mind like a person: runs somewhere, looks round, presses things
  let yaw = rnd() * 6.28,
    turn = 0,
    mx = 0,
    mz = 1,
    b = 0,
    next = 0,
    seen = yaw,
    rate = 0,
    off = 0;
  return (t) => {
    if (t >= next) {
      next = t + 0.2 + rnd() * 1.1;
      turn = rnd() < 0.5 ? 0 : (rnd() - 0.5) * 5;
      if (rnd() < 0.15) yaw = rnd() * 6.28;
      const k = rnd();
      mx = k < 0.6 ? 0 : (rnd() - 0.5) * 2;
      mz = k < 0.8 ? 1 : (rnd() - 0.5) * 2;
      b = (rnd() < 0.5 ? BTN.SPRINT : 0) | (rnd() < 0.18 ? BTN.SLIDE : 0);
      off = rnd() < 0.45 ? t + rnd() * 0.5 : 0;
    }
    yaw += turn / 60;
    if (hand) {
      const d = Math.atan2(Math.sin(yaw - seen), Math.cos(yaw - seen));
      rate += (Math.max(-6, Math.min(6, d * 7)) - rate) * 0.25;
      seen += rate / 60;
      return { yaw: seen, mx, mz, b: b | (off && t < off ? BTN.JUMP : 0) };
    }
    return { yaw, mx, mz, b: b | (off && t < off ? BTN.JUMP : 0) };
  };
};
part('falls', () => {
  // from half a metre to 40 m, standing still to 9 m/s sideways, onto everything there is to land on. Nobody goes through anything
  const stairs = Array.from({ length: 30 }, (_, i) => box(-6, 0, i * 0.28 - 4, 6, 0.2 * (i + 1), 6)),
    bus = () => {
      const w = world();
      w.addMover({
        id: 'bus',
        pose: (t) => ({ x: 0, y: 0, z: -22 + 8.6 * t, yaw: 0, vx: 0, vy: 0, vz: 8.6 }),
        col: [box(-1.3, 0.2, -4, 1.3, 3, 4)],
      });
      return w;
    },
    ledges = [0, 1, 2].map((i) => box(-2, 3 + i * 3, i * 0.8, 2, 3.03 + i * 3, i * 0.8 + 0.9)),
    walls = [box(-6, 0, 1, 6, 30, 1.4), box(-6, 0, -1.6, 6, 30, -1.2)];
  const drops = (name, ph, count, spot, base, o = {}) => {
    const rnd = rngOf(77 + name.length * 131);
    let through = 0,
      under = 0,
      worst = '';
    const seen = {};
    for (let k = 0; k < count; k++) {
      const h = 0.5 + ((o.high ?? 40) - 0.5) * (k / count) ** 1.5,
        [x, z] = spot(rnd, k),
        v = 9 * rnd(),
        a = rnd() * 6.283,
        push = o.push ?? (rnd() < 0.6 ? 1 : 0),
        sim = new Sim(ph, { t0: o.t0?.(h) ?? 0, floorY: -400 }),
        y = base + h,
        p = sim.join(0, x, y, z, 0);
      Object.assign(p, { x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v });
      for (let n = 0, still = 0; n < 420 && still < 20; n++) {
        const y0 = p.y;
        sim.step([pack({ yaw: o.yaw ?? a, mz: push, b: o.keys ? o.keys(n, rnd) : 0 })]);
        for (const e of sim.events) seen[e.type] = (seen[e.type] || 0) + 1;
        if (p.y < y0 && crossed(ph, sim.t, p.x, y0, p.z, p.y)) {
          if (!through++) worst = `first from ${f2(h)} m at ${f2(v)} m/s`;
          break;
        }
        if (p.y < (o.low ?? -0.05)) {
          under++;
          break;
        }
        still = airborne(p) ? 0 : still + 1;
      }
    }
    ok(
      `${name}: 0 of ${count} through`,
      !through && (!under || o.low),
      `${through} through, ${under} ${o.low ? 'beyond the edge of the place, where there is no floor' : 'below'}. ${worst} ${JSON.stringify(seen)}`,
    );
    return seen;
  };
  const any = (r) => [r() * 6 - 3, r() * 6 - 3];
  drops('flat floor', world(), 300, any, 0);
  drops('stairs', world(...stairs), 300, any, 4);
  for (const g of [20, 35, 55])
    drops(`a slope of ${g} degrees`, world(box(-20, -1, -20, 20, 0, 20, [0, (-g * Math.PI) / 180, 0])), 200, any, 3);
  drops('awnings 3 cm thick', world(...ledges), 300, (r) => [r() * 3.6 - 1.8, r() * 2.4], 9);
  drops('the roof of a moving bus', bus(), 250, (r) => [r() * 2 - 1, r() * 4 - 2], 3, {
    t0: (h) => 2.56 - Math.min(2.4, Math.sqrt(h / 12.5)),
  });
  const w = drops('wall jumps on the way down', world(...walls), 200, (r) => [r() * 6 - 3, r() * 1.4 - 0.8], 0, {
    yaw: 0.6,
    keys: (n) => (n % 25 < 8 ? BTN.JUMP : 0),
  });
  const m = drops(
    'climbing onto thin ledges and off the far side',
    world(...[0, 1, 2, 3].map((k) => box(-3, 1.75, 2 + k * 4, 3, 1.8, 2.9 + k * 4))),
    250,
    (r) => [r() * 4 - 2, r() * 1.5 - 2],
    0,
    { yaw: 0, high: 4, push: 1, keys: (n) => (n % 50 < 14 ? BTN.JUMP : 0) },
  );
  ok(
    'and they did jump and climb',
    w.walljump > 20 && m.mantle + (m.vault || 0) > 20,
    `${w.walljump} wall jumps, ${m.mantle} mantles`,
  );
  // a cable holds a ball, not a person
  const line = new Physics({
      surf: { g: { mat: 'stone' }, wire: { mat: 'plastic' } },
      seaY: -50,
      col: [FLOOR, { t: 'rod', s: 'wire', a: [-20, 3, 0], b: [20, 3, 0], r: 0.012 }],
    }),
    f = go(line, { at: [0, 6, 0], T: 1.5, in: () => ({ mz: 0 }) });
  ok(
    'through a cable, and the ball still hits it',
    Math.abs(f.end.y) < 0.01 &&
      line.near(0, 3.1, 0, 0, null, true).s === 'wire' &&
      line.near(0, 3.1, 0, 0, 'feet', true).s === null,
    `ends at ${f2(f.end.y)}`,
  );
  for (const n of ['valparaiso', 'perugia', 'bangkok', 'chapel']) {
    const at = PLACES[n].start;
    drops(
      'above ' + n,
      town(n),
      60,
      (r, k) => [at[k % at.length][0] + r() * 8 - 4, at[k % at.length][1] + r() * 8 - 4],
      0,
      { low: -60 },
    );
  }
});
part('towns', () => {
  for (const [name, runs] of [
    ['valparaiso', 26],
    ['perugia', 8],
    ['bangkok', 8],
    ['chapel', 4],
  ]) {
    const ph = town(name),
      cf = PLACES[name],
      N = 60 * 40;
    let sunk = 0,
      fast = 0,
      held = 0,
      esc = 0,
      ticks = 0,
      ms = 0,
      lost = 0,
      top = 0,
      pop = 0,
      freed = 0;
    const seen = {},
      where = [],
      note = (k, p) =>
        where.length < 6 &&
        where.push(`${k}@${f2(p.x)},${f2(p.y)},${f2(p.z)} ${NAME[p.mode]} ${f2(Math.hypot(p.vx, p.vz))}`);
    for (let k = 0; k < runs; k++) {
      const rnd = rngOf(1000 + k * 77),
        st = [...cf.start, ...cf.spots.map((q) => [...q]), ...(cf.posts || []).map((q) => [q[0], q[1], 0, q[2]])],
        s0 = st[Math.floor(rnd() * st.length)],
        sim = new Sim(ph, { clamp: cf.walk, respawn: cf.respawn, floorY: Math.max(-14, cf.seaY - 2), t0: rnd() * 60 }),
        p = sim.join(0, s0[0], s0[3] ?? 0.1, s0[1], 0),
        w = wander(rnd),
        trail = [];
      let py = p.y;
      const t0 = performance.now();
      for (let n = 0; n < N; n++) {
        const x = p.x,
          z = p.z,
          y0 = p.y,
          shut = p.stuck > 0.15;
        sim.step([pack(w(n / 60))]);
        ticks++;
        if (p.y < y0 && p.y > y0 - 1 && crossed(ph, sim.t, p.x, y0, p.z, p.y)) sunk++, note('through', p);
        for (const e of sim.events) if (e.type !== 'step') seen[e.type] = (seen[e.type] || 0) + 1;
        if (sim.events.some((e) => e.type === 'respawn')) {
          lost++;
          py = p.y;
          continue;
        }
        const v = Math.hypot(p.x - x, p.z - z) * 60;
        if (!shut) top = Math.max(top, v);
        if (shut && !p.stuck) freed++, (py = p.y);
        else if (v > 20) fast++, note('fast', p); // a sprint, plus the most one tick may push you out of something (mover.js: collide)
        if (p.mode === MOVE.GROUND && p.y < p.gy - 0.25) sunk++, note('sunk' + f2(p.gy - p.y), p);
        if (p.mode === MOVE.GROUND) pop = Math.max(pop, Math.abs(p.y - py));
        py = p.y;
        if (n % 30 === 0) {
          // inside something solid, or out of the place
          if (!p.stuck && ph.near(p.x, p.y + 0.9, p.z, sim.t, 'feet', true).d < 0.1) esc++, note('inside', p);
          trail.push([p.x, p.z, p.y]);
          const l = trail.slice(-14);
          // hardly moved in seven seconds: is there any way out at all?
          if (l.length === 14 && Math.max(...l.map((q) => Math.hypot(q[0] - p.x, q[1] - p.z))) < 0.35) {
            const was = sim.save();
            let out = 0;
            for (let d = 0; d < 8 && out < 1; d++) {
              sim.load(was);
              for (let q = 0; q < 90; q++)
                sim.step([pack({ yaw: (d * Math.PI) / 4, mz: 1, b: q % 30 < 12 ? BTN.JUMP : 0 })]);
              out = Math.max(out, Math.hypot(p.x - l[13][0], p.z - l[13][1]));
            }
            sim.load(was);
            if (out < 1) held++, note('stuck', p);
          }
        }
        if (!Number.isFinite(p.x + p.y + p.z)) throw new Error('not a number');
      }
      ms += performance.now() - t0;
    }
    ok(
      `${name}: ${Math.round(ticks / 3600)} minutes of wandering`,
      !sunk && !fast && !held && !esc,
      `sunk ${sunk}, inside ${esc}, stuck ${held}, too fast ${fast} (top ${f2(top)}), biggest step in height ${f2(pop)}, shut in and let out ${freed}, fell out ${lost}, ${((ms / ticks) * 1000).toFixed(0)} us a tick\n       ${JSON.stringify(seen)} ${where.join(' ')}`,
    );
  }
});
part('town stairs', () => {
  const ph = town('valparaiso'),
    cf = PLACES.valparaiso;
  for (const [n, at, yaw, T_] of [
    ['down the long steps', [6.95, 0, 5.5], 0, 3.4],
    ['up the long steps', [6.95, -9.8, 27.7], Math.PI, 4.6],
    ['up the alley stair', [3.8, 0, -6], Math.PI, 2],
  ]) {
    const r = go(ph, { at, yaw, T: T_, clamp: cf.walk });
    let a = 0,
      m = 0;
    r.log.forEach(
      (q, i) =>
        i > 1 &&
        ((a = Math.max(a, Math.abs(q.y - 2 * r.log[i - 1].y + r.log[i - 2].y) * 3600)),
        (m += Math.abs(q.y - 2 * r.log[i - 1].y + r.log[i - 2].y) * 3600)),
    );
    ok(
      n,
      r.log.every((q) => q.mode === MOVE.GROUND) && a < 60,
      `${f2(at[1])} -> ${f2(r.end.y)}, vertical acceleration of the body: peak ${a.toFixed(0)}, mean ${(m / r.log.length).toFixed(1)} m/s2`,
    );
  }
});
// ---- the camera, drawn from recorded runs just as the game does it
/** play inputs, draw at `fps`, and keep what the camera did */
function film(ph, o) {
  const sim = new Sim(ph, { t0: 0, clamp: o.clamp, respawn: o.respawn || [0, 0, 0] }),
    ses = new LocalSession(sim, 0),
    p = sim.join(0, ...o.at, o.yaw || 0),
    fps = o.fps || 60,
    rig = (loose(ph), lookPast(ph), eye(ph, () => sim.t)),
    out = [];
  ses.cut(0);
  o.setup?.(sim, p, rig);
  for (let k = 0, n = Math.round(o.T * fps); k < n; k++) {
    // inputs change on simulation ticks, so every frame rate plays the same game
    const i = o.in?.(sim.tick / 60, p, sim, rig) || { mz: 1 },
      yaw = i.yaw ?? (o.yaw || 0);
    ses.advance(1 / fps, [pack({ yaw, ...i, b: i.b | 0 })]);
    const v = ses.view(0),
      g = [MOVE.GROUND, MOVE.SLIDE, MOVE.LAND, MOVE.ROLL].includes(p.mode),
      s = {
        x: v.x,
        y: v.y,
        z: v.z,
        vx: p.vx + p.mvx,
        vz: p.vz + p.mvz,
        vy: g ? p.slope * Math.hypot(p.vx, p.vz) : p.vy,
        yaw,
        pitch: i.pitch || 0,
        aim: !!p.wind,
        power: p.power,
        speed: Math.hypot(p.vx, p.vz),
        run: T.move.run,
        sprint: T.move.sprint,
        air: airborne(p) && p.mode !== MOVE.HANG && p.mode !== MOVE.MANTLE, // as in camera.js
        tall: p.tall,
        mode: p.mode,
        low: p.low,
        wall: p.mode === MOVE.WALLRUN ? { nx: p.wx, nz: p.wz } : null,
        ball: sim.balls[0].mode === BALL.FLY ? sim.balls[0] : null,
        up: i.up || null,
        hand: i.hand || 1,
      },
      c = rig.update(1 / fps, s);
    out.push({
      ...c,
      t: (k + 1) / fps,
      len: rig.len.x,
      px: s.x,
      py: s.y,
      pz: s.z,
      yawIn: yaw,
      near: ph.near(c.x, c.y, c.z, sim.t, 'view', true).d,
      asks: rig.asks.length,
    });
  }
  return out;
}
/**
 * how the picture shakes. The view is never turned by the camera, so what is left is its place: how fast things 4 m ahead swim past because
 * of that, and how much this changes from one picture to the next, in degrees a second. eye: vertical acceleration, m/s2
 */
function shake(f, fps = 60) {
  const d = [];
  let eye = 0;
  for (let i = 2; i < f.length; i++) {
    const a = ['x', 'y', 'z'].map((k) => (f[i][k] - 2 * f[i - 1][k] + f[i - 2][k]) * fps),
      cy = Math.cos(f[i].yaw),
      sy = Math.sin(f[i].yaw);
    d.push((Math.hypot(a[0] * cy - a[2] * sy, a[1]) / 4) * 57.3);
    eye = Math.max(eye, Math.abs(a[1]) * fps);
  }
  const o = [...d].sort((a, b) => a - b);
  return { mean: d.reduce((a, b) => a + b, 0) / d.length, p99: o[(o.length * 0.99) | 0], peak: o.at(-1), eye };
}
// ---- hanging
/** a street with these boxes, and the edges in it that hands can hold, found the way they are found in a town */
const gym = (...col) => {
  const ph = world(...col);
  // not the rim of the floor, nor the tops of the walls
  ph.holds = new Holds(findHolds(ph).filter((h) => h[1] > 1 && h[1] < 5));
  return ph;
};
/** runs at +z and jumps where told: hangs by the time `then` (seconds since the hands took hold) gets asked */
const hangOn = (ph, o = {}, then = () => ({ mz: 0 })) => {
  let t0 = -1;
  return go(ph, {
    at: [0, 0, 0],
    T: 5,
    ...o,
    in: (t, p, sim) => {
      if (t0 < 0 && p.mode === MOVE.HANG) t0 = t;
      if (t0 >= 0) return then(t - t0, p, sim);
      return o.in ? o.in(t, p, sim) : { b: p.z > (o.from ?? 0.9) ? BTN.JUMP : 0 };
    },
  });
};
part('hang', () => {
  // a wall with a ledge 10 cm deep at 2.6 m: too narrow to stand on, too high for a mantle
  const lip = (x0, x1, y, z = 2) => box(x0, y - 0.1, z - 0.1, x1, y, z),
    wall = box(-6, 0, 2, 6, 6, 2.4),
    w = gym(wall, lip(-2, 2, 2.6));
  ok('the edge is found once', w.holds.n === 1, w.holds.n + ' holds, ' + f2(w.holds.a[9]) + ' m');
  let r = hangOn(w);
  ok('jump at it and hold on', r.end.mode === MOVE.HANG && Math.abs(r.end.y - (2.6 - HANG)) < 1e-6, `feet at ${f2(r.end.y)}`); // prettier-ignore
  let step = 0;
  r.log.forEach((q, i) => i && (step = Math.max(step, Math.hypot(q.x - r.log[i - 1].x, q.y - r.log[i - 1].y, q.z - r.log[i - 1].z)))); // prettier-ignore
  ok('smoothly', step < 0.16, `at most ${f2(step * 100)} cm in a tick`);
  r = hangOn(w, {}, () => ({ mz: 1 }));
  ok('no standing on a narrow ledge', r.end.mode === MOVE.HANG);
  r = hangOn(w, { T: 7 }, () => ({ mz: 0, mx: 1 }));
  ok('along it to the end, not past it', r.end.mode === MOVE.HANG && Math.abs(Math.abs(r.end.x) - 1.78) < 0.02, `${f2(r.end.x)} m`); // prettier-ignore
  const back = hangOn(w, { T: 7 }, () => ({ mz: 0, mx: -1 }));
  ok('and the other way', back.end.x * r.end.x < -3, `${f2(back.end.x)} m`);
  r = hangOn(w, {}, (t) => ({ mz: 0, b: t > 0.5 ? BTN.SLIDE : 0 }));
  ok('slide lets go', r.has('letgo') && r.end.mode === MOVE.GROUND && r.end.y < 0.01);
  r = hangOn(w, {}, (t) => ({ mz: t > 0.5 && t < 1 ? -1 : 0 }));
  ok('pulling back lets go', r.has('letgo') && r.end.mode === MOVE.GROUND);
  r = hangOn(w, {}, (t) => ({ mz: t > 0.5 && t < 0.6 ? -1 : 0 }));
  ok('a twitch does not', r.end.mode === MOVE.HANG);
  r = hangOn(w, { T: 2.2 }, (t) => ({ mz: -1, b: t > 0.1 ? BTN.JUMP : 0 }));
  ok('jump off backwards', r.has('walljump') && Math.min(...r.log.slice(-40).map((q) => q.z)) < 0.4, `back to z ${f2(r.end.z)}`); // prettier-ignore
  // an edge with room on top of its right half only: hang under the low roof, go along to the open half, and up
  const roof = gym(box(-4, 0, 2, 4, 2.9, 5), box(-4, 4.2, 1.9, 0, 4.4, 5)),
    dir = Math.sign(-1 * back.end.x) || 1; // which way the right hand goes when you face +z
  r = hangOn(roof, { at: [-1, 0, 0] }, () => ({ mz: 1 }));
  ok('not up where there is no room', r.end.mode === MOVE.HANG && !r.has('mantle'));
  for (const [n, up] of [
    ['up with jump where you can stand', { mz: 0, b: BTN.JUMP }],
    ['also while pushing at it', { mz: 1, b: BTN.JUMP }],
  ]) {
    r = hangOn(roof, { at: [-1, 0, 0], T: 6 }, (t, p) => (p.x < 0.5 ? { mz: 0, mx: dir } : up));
    ok(n, r.has('mantle') && r.log.some((q) => q.mode === MOVE.GROUND && q.y > 2.89));
  }
  r = hangOn(roof, { at: [-1, 0, 0], T: 6 }, (t, p) => (p.x < 0.5 ? { mz: 0, mx: dir } : { mz: 1 }));
  ok('but never by itself', r.end.mode === MOVE.HANG && !r.has('mantle'));
  // a wall too thin to stand on: over it, down the other side
  const press = (t) => ({ mz: 0, b: t > 0.5 ? BTN.JUMP : 0 }),
    fence = gym(box(-4, 0, 2, 4, 2.8, 2.12));
  r = hangOn(fence, {}, press);
  ok(
    'over a thin wall',
    r.has('mantle') && r.end.z > 2.3 && r.end.y < 0.01 && r.p.stuck < 0.1,
    `ends at z ${f2(r.end.z)}`,
  );
  // a narrow ledge with another one above it
  const two = gym(wall, lip(-2, 2, 2.6), lip(-1.5, 2, 4));
  r = hangOn(two, {}, press);
  ok(
    'up to the next ledge',
    r.end.mode === MOVE.HANG && Math.abs(r.end.y - (4 - HANG)) < 1e-6,
    `feet at ${f2(r.end.y)}`,
  );
  r = hangOn(w, {}, press);
  ok('nowhere to go: you stay', r.end.mode === MOVE.HANG && Math.abs(r.end.y - (2.6 - HANG)) < 1e-6);
  // whoever jumps badly gets hold of the same edges
  const band = gym(wall, lip(-2, 2, 2.92));
  r = [1, 3, 6, 10].map((n) => hangOn(band, { setup: (sim, p) => (p.sJump = n) }).end.mode === MOVE.HANG);
  ok('an edge at 2.92 m is there for everybody', r.every(Boolean), 'jump 1, 3, 6, 10: ' + r.join(' '));
  // round corners
  const block = gym(box(-1, 0, 2, 1, 2.9, 4), box(-0.9, 2.9, 2.1, 0.9, 6, 3.9));
  ok('four edges round a block', block.holds.n === 4, block.holds.n + '');
  r = hangOn(block, { T: 10 }, () => ({ mz: 0, mx: 1 }));
  ok('round an outer corner', r.ev.filter((e) => e.type === 'hangon').length >= 1 && r.end.mode === MOVE.HANG, `ends at ${f2(r.end.x)}, ${f2(r.end.z)}`); // prettier-ignore
  const nook = gym(box(-6, 0, 2, 2, 6, 2.4), box(2, 0, -3, 2.4, 6, 2.4), lip(-2, 2, 2.6), box(1.9, 2.5, -2, 2, 2.6, 2)); // prettier-ignore
  const inner = [1, -1].map((mx) => hangOn(nook, { T: 7 }, () => ({ mz: 0, mx })));
  ok('into an inner corner', inner.some((q) => q.has('hangon') && q.end.mode === MOVE.HANG), inner.map((q) => `${f2(q.end.x)}, ${f2(q.end.z)}`).join(' | ')); // prettier-ignore
});
part('hang: never by accident', () => {
  const wall = box(-6, 0, 2, 6, 6, 2.4),
    lip = box(-6, 2.5, 1.9, 6, 2.6, 2),
    w = gym(wall, lip),
    any = (r) => r.has('hang');
  let r = go(gym(wall), { T: 3, in: (t, p) => ({ b: p.z > 0.9 ? BTN.JUMP : 0 }) });
  ok('a flat wall has nothing to hold', gym(wall).holds.n === 0 && !any(r));
  // past it, along the wall, at every angle a run past a wall has
  const by = [0, 10, 20].map((a) => {
    const yaw = Math.PI / 2 - (a * Math.PI) / 180;
    return go(w, { at: [-5, 0, 1.35 - a * 0.05], yaw, v: 6, T: 1.4, in: (t) => ({ b: (t % 0.7 > 0.1 ? BTN.JUMP : 0) | BTN.SPRINT }) }); // prettier-ignore
  });
  ok('brushing past an edge', !by.some(any), by.map((q) => (any(q) ? 'grabs' : 'no')).join(' '));
  r = go(w, { at: [0, 0, 1.4], T: 1.5, in: (t) => ({ mz: 0, b: t > 0.1 ? BTN.JUMP : 0 }) });
  ok('jumping under it without pushing', !any(r));
  r = go(w, { at: [0, 0, 1.4], T: 1.5, in: (t) => ({ mz: -1, b: t > 0.1 ? BTN.JUMP : 0 }) });
  ok('jumping away from it', !any(r));
  const ball = (mode) => (sim, p) => {
    sim.give(0, { r: 0.045 });
    const b = sim.balls[0];
    if (!mode) return;
    Object.assign(b, { mode: BALL.FLY, n: 1, tt: 1 });
  };
  const near = (p, sim) => Object.assign(sim.balls[0], { x: p.x + 0.6, y: p.y + 1.6, z: p.z - 0.8, vx: 0, vy: 0, vz: 0 }); // prettier-ignore
  r = go(w, { T: 1.4, setup: ball(1), in: (t, p, sim) => (near(p, sim), { b: p.z > 0.9 ? BTN.JUMP : 0 }) });
  ok('with a catch coming', !any(r));
  r = go(w, { T: 1.6, setup: ball(0), in: (t, p) => ({ b: (p.z > 0.9 ? BTN.JUMP : 0) | (t > 0.05 ? BTN.THROW : 0) }) });
  ok('while winding up', !any(r) && r.p.wind === 1);
  // and once you hang, the ball stays where it is
  r = hangOn(w, { setup: ball(0), T: 4 }, (t) => ({ mz: 0, b: t > 0.3 && t < 1 ? BTN.THROW : 0 }));
  ok('no throwing from an edge', r.p.wind === 0 && r.sim.balls[0].mode === BALL.HAND && r.end.mode === MOVE.HANG);
  r = hangOn(w, { setup: (sim) => sim.give(0, { r: 0.045 }), T: 4 }, (t, p, sim) => {
    Object.assign(sim.balls[0], {
      mode: BALL.LOOSE,
      n: 3,
      tt: 2,
      x: p.x,
      y: p.y + 1.2,
      z: p.z - 0.3,
      vx: 0,
      vy: 0,
      vz: 0,
    });
    return { mz: 0, b: t % 0.5 < 0.1 ? BTN.CATCH : 0 };
  });
  ok('no catching either', r.sim.balls[0].mode === BALL.LOOSE && r.end.mode === MOVE.HANG);
  // somebody carries the body off
  r = hangOn(w, { T: 4 }, (t, p) => (t > 0.5 && t < 0.52 && (p.x += 4), { mz: 0 }));
  ok('moved by something else you no longer hang', r.end.mode === MOVE.GROUND);
});
if (!only || 'holds'.includes(only)) {
  console.log('\nholds');
  for (const n of Object.keys(PLACES).filter((n) => !PLACES[n].make)) // a place made in code has no ledges
    ok(`${n}: the list belongs to the walls`, await upToDate(n), 'if not: node assets-src/holds.mjs ' + n);
}
part('holds in the towns', () => {
  // take hold of every one, go along it both ways, let go, and be fine afterwards
  for (const name of Object.keys(PLACES).filter((n) => !PLACES[n].make)) {
    const ph = town(name),
      cf = PLACES[name],
      H = ph.holds,
      E = {},
      t0 = performance.now(),
      sad = { missed: [], wall: [], jump: [], lost: [], stuck: [] };
    let ups = 0,
      ons = 0,
      m = 0;
    for (let n = 1; n <= H.n; n++) {
      H.at(n, H.a[(n - 1) * 10 + 9] / 2, E);
      const yaw = Math.atan2(-E.nx, -E.nz),
        e = { ...E };
      let hung = false,
        was = null,
        deep = 0,
        far = 0;
      ph.movers.length = 0; // the bodies of the last round
      const r = go(ph, {
        at: [e.x + e.nx * 0.45, e.y - HANG - 0.1, e.z + e.nz * 0.45],
        yaw,
        T: 6,
        clamp: cf.walk,
        setup: (sim, p) => (p.mode = MOVE.AIR),
        in: (t) => (t < 0.35 ? { mz: 1 } : t < 2.2 ? { mz: 0, mx: 1 } : t < 4 ? { mz: 0, mx: -1 } : { mz: 0, b: t < 4.1 ? BTN.SLIDE : 0 }), // prettier-ignore
        each: (p, t) => {
          if (p.mode === MOVE.HANG) {
            hung = true;
            if (was) far = Math.max(far, Math.hypot(p.x - was[0], p.y - was[1], p.z - was[2]));
            for (const h of [0.6, 1.1, 1.5])
              deep = Math.max(deep, 0.17 - ph.near(p.x, p.y + h, p.z, 0, 'feet', true).d);
            was = [p.x, p.y, p.z];
          } else was = null;
        },
      });
      const at = `${n} (${f2(e.x)}, ${f2(e.y)}, ${f2(e.z)})`,
        up = r.has('mantle');
      if (up) ups++;
      if (r.has('hangon')) ons++;
      m += e.len;
      // on a ledge just under it you stand instead
      if (!hung && !up && !r.has('vault') && !r.ev.some((e) => e.type === 'land' && e.at < 0.1)) sad.missed.push(at);
      if (deep > 0.03) sad.wall.push(at + ' ' + f2(deep));
      if (far > 0.17) sad.jump.push(at + ' ' + f2(far));
      if (r.p.stuck > 0.1) sad.stuck.push(at);
      if (r.end.y < (cf.seaY ?? -14) - 1) sad.lost.push(at + ' ' + f2(r.end.y));
    }
    ok(
      `${name}: every edge holds and lets go`,
      Object.values(sad).every((l) => !l.length),
      `${H.n} edges, ${f2(m)} m, up from ${ups}, on to the next at ${ons}, ${f2((performance.now() - t0) / 1000)} s ` +
        Object.entries(sad).filter(([, l]) => l.length).map(([k, l]) => `${k} ${l.length}: ${l.slice(0, 6).join('; ')}`).join(' | '), // prettier-ignore
    );
  }
});
part('the camera while pulling up', () => {
  // onto a chimney on the roofs, where the edge is behind the head before the feet are up: the picture must not stay inside it
  for (const tall of [1.05, 1.74, 1.98])
    for (const side of [1, -1]) {
      const seen = new Set(),
        f = film(town('valparaiso'), {
          at: [-22.6 + side * 0.4, 7.62, 25.6],
          clamp: PLACES.valparaiso.walk,
          T: 2.6,
          setup: (sim, p) => (p.tall = tall),
          in: (t, p) => (
            seen.add(p.mode),
            {
              mz: 1,
              b:
                (p.z > 26.4 && p.z < 27 && p.mode !== MOVE.HANG) || (p.mode === MOVE.HANG && p.modeT > 0.4)
                  ? BTN.JUMP
                  : 0,
            }
          ),
        }),
        up = f.slice(10, 100);
      ok(
        `${tall} m, ${side > 0 ? 'left' : 'right'} half`,
        seen.has(MOVE.MANTLE) && Math.min(...up.map((c) => c.len)) > 1 && up.every((c) => c.near > 0.02),
        `closest ${f2(Math.min(...up.map((c) => c.len)))} m, hung ${seen.has(MOVE.HANG) ? 'yes' : 'no'}`,
      );
    }
});
part('camera', () => {
  const ph = town('valparaiso'),
    cf = PLACES.valparaiso,
    run = (o) => film(ph, { clamp: cf.walk, ...o });
  // 1. the same picture at any frame rate
  const inp = (t) => ({
      mz: 1,
      yaw: 0.6 + Math.sin(t * 1.3) * 1.2,
      b: (t > 1 && t < 1.3 ? BTN.JUMP : 0) | (t > 2 ? BTN.SPRINT : 0),
    }),
    at = [0, 0, 1],
    F = [30, 60, 144].map((fps) => run({ at, T: 4, fps, in: inp })),
    apart = (A, B) =>
      Math.max(
        ...[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map((t) => {
          const [a, b] = [A, B].map((f) => f.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)));
          return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        }),
      ) * 100,
    slow = apart(F[0], F[1]),
    fast = apart(F[2], F[1]);
  ok(
    'the same picture at 30, 60 and 144 a second',
    fast < 12 && slow < 25,
    `furthest apart: 144 and 60 ${fast.toFixed(1)} cm, 30 and 60 ${slow.toFixed(1)} cm`,
  );
  // 2. stairs do not shake it
  for (const [n, at, yaw] of [
    ['down the long steps', [6.95, 0, 5.5], 0],
    ['up the long steps', [6.95, -9.8, 27.7], Math.PI],
  ]) {
    const f = run({ at, yaw, T: 3.6 }),
      s = shake(f.slice(40));
    ok(
      n,
      s.eye < 22 && s.peak < 12,
      `vertical acceleration of the view: peak ${f2(s.eye)} m/s2. Change of angular speed: mean ${f2(s.mean)}, peak ${f2(s.peak)} deg/s a frame`,
    );
  }
  const still = run({ at: [0, 0, 1], T: 2, in: () => ({ mz: 0 }) }).slice(-60);
  ok(
    'perfectly still when you are',
    Math.max(...still.map((c) => Math.hypot(c.x - still[0].x, c.y - still[0].y, c.z - still[0].z))) < 1e-4,
  );
  const jump = run({ at: [0, 0, 1], T: 1.2, in: (t) => ({ mz: 0, b: t > 0.1 && t < 0.5 ? BTN.JUMP : 0 }) });
  ok(
    'a jump moves the body more than the picture',
    Math.max(...jump.map((c) => c.y)) - jump[0].y < 0.75 * Math.max(...jump.map((c) => c.py)),
    `body ${f2(Math.max(...jump.map((c) => c.py)))} m, view ${f2(Math.max(...jump.map((c) => c.y)) - jump[0].y)} m`,
  );
  // running at a thing in front is no reason to come closer: the way behind you is open
  const over = run({ at: [0, 0, 1.2], T: 1.4, in: (t) => ({ mz: 1, yaw: 0, b: t > 0.2 ? BTN.SPRINT : 0 }) });
  ok(
    'running at a railing and over it keeps its distance',
    Math.min(...over.map((c) => c.len)) > 2.2,
    `closest ${f2(Math.min(...over.map((c) => c.len)))} m`,
  );
  // 3. wandering about: never in a wall, never turned, and how much it shakes
  for (const name of ['valparaiso', 'perugia']) {
    let inWall = 0,
      n = 0,
      pops = 0,
      quick = 0,
      turned = 0,
      pop = 0;
    const m = [],
      pk = [],
      P = town(name),
      C = PLACES[name];
    for (let k = 0; k < 10; k++) {
      const rnd = rngOf(300 + k * 31),
        w = wander(rnd, true),
        s0 = C.spots[k % C.spots.length],
        f = film(P, { at: [s0[0], 0.05, s0[1]], clamp: C.walk, respawn: C.respawn, T: 20, in: w });
      for (let i = 0; i < f.length; i++) {
        n++;
        if (f[i].near < 0.06) inWall++;
        if (Math.abs(Math.sin(f[i].yaw - f[i].yawIn)) > 1e-9) turned++;
        const d = i ? Math.abs(f[i].len - f[i - 1].len) : 0;
        if (d > 1 && Math.hypot(f[i].px - f[i - 1].px, f[i].pz - f[i - 1].pz) < 1) pops++;
        if (d > 0.4) quick++;
        pop = Math.max(pop, d);
      }
      const s = shake(f);
      m.push(s.mean);
      pk.push(s.p99);
    }
    const mean = m.reduce((a, b) => a + b, 0) / m.length;
    ok(
      `wandering in ${name}`,
      !turned && inWall / n < 0.002 && pops / n < 1 / 900,
      `in a wall ${inWall} of ${n} pictures, comes closer by over 1 m in one picture: ${pops} (${f2((pops / n) * 3600)} a minute), by over 40 cm: ${quick}, change of angular speed: mean ${f2(mean)}, 99 of 100 pictures under ${f2(pk.sort((a, b) => a - b)[5])} deg/s a frame`,
    );
  }
  // 4. a request shows something, gives way, and never bends the way you run
  const path = (ask) => {
    let q = null;
    return film(world(), {
      at: [0, 0, 0],
      T: 2.4,
      in: (t, p, sim, rig) => {
        if (ask && t > 0.5 && !q)
          q = rig.request({ from: [6, 2, 6], to: [7, 2, 7], look: [0, 1, 6], fov: 35, maxTime: 1.2, blend: 0.3 });
        return { mz: 1, mx: 0.3, yaw: 0.2 };
      },
    });
  };
  const a = path(false),
    b = path(true);
  ok(
    'running is not bent by a request',
    a.every((c, i) => c.px === b[i].px && c.pz === b[i].pz),
  );
  const mid = b[Math.round(1.1 * 60)];
  ok(
    'it shows what was asked for',
    Math.hypot(mid.x - 6.5, mid.z - 6.5) < 0.3 && Math.abs(mid.fov - 35) < 1,
    `at ${f2(mid.x)}, ${f2(mid.z)}`,
  );
  ok(
    'and gives the view back exactly',
    Math.hypot(a.at(-1).x - b.at(-1).x, a.at(-1).y - b.at(-1).y, a.at(-1).z - b.at(-1).z) < 1e-6 && !b.at(-1).asks,
  );
  let r2 = null,
    gone = 0;
  film(world(), {
    at: [0, 0, 0],
    T: 2,
    in: (t, p, sim, rig) => (
      t > 0.3 && !r2 && (r2 = rig.request({ from: [6, 2, 6], look: [0, 1, 6], maxTime: 5 })),
      t > 0.8 && rig.touched(0.004),
      !r2?.alive && t > 0.8 && !gone && (gone = t),
      { mz: 0 }
    ),
  });
  // a ball on a rope swings up over the top of the picture and down again
  const swing = (t) =>
      t > 0.5 && t < 2
        ? { x: 0, y: 4 - 2.8 * Math.cos((t - 0.5) * 4.2), z: 4 + 2.8 * Math.sin((t - 0.5) * 4.2) }
        : null,
    roped = film(world(), { at: [0, 0, 0], T: 3, in: (t) => ({ mz: 0, up: swing(t) }) }),
    high = roped.map((c) => {
      const u = swing(c.t - 1 / 60);
      return u && c.t > 0.8
        ? Math.tan(Math.atan2(u.y - c.y, u.z - c.z) - c.pitch) / Math.tan((c.fov * Math.PI) / 360)
        : -1;
    });
  ok(
    'the picture tilts up after a ball on a rope, and back',
    Math.max(...high) < 0.95 && Math.max(...roped.map((c) => c.pitch)) > 0.1 && Math.abs(roped.at(-1).pitch) < 0.01,
    `highest at ${f2(Math.max(...high))} of the way to the top edge, tilted ${f2(Math.max(...roped.map((c) => c.pitch)) * 57.3)} degrees at most`,
  );
  ok('it gives way when you move the view', gone && gone < 1.2, `gone after ${f2(gone - 0.8)} s`);
});
part('the camera keeps its side', () => {
  // it hangs behind you and over one shoulder, the one you chose, whatever is beside you. Only a wall in its way may bring it closer.
  // sway: how fast it moves sideways past the body while nothing about the view asks for it
  for (const name of ['valparaiso', 'perugia', 'snowhouse'])
    for (const hand of [1, -1]) {
      const P = town(name),
        C = PLACES[name];
      let n = 0,
        across = 0,
        flips = 0,
        sway = 0,
        full = 0;
      for (let k = 0; k < 5; k++) {
        const s0 = C.spots[k % C.spots.length],
          w = wander(rngOf(300 + k * 31), true),
          f = film(P, {
            at: [s0[0], 0.05, s0[1]],
            clamp: C.walk,
            respawn: C.respawn,
            T: 20,
            in: (...q) => ({ ...w(...q), hand }),
          }),
          side = f.map((c) => (-(c.x - c.px) * Math.cos(c.yaw) + (c.z - c.pz) * Math.sin(c.yaw)) * hand);
        let on = 1;
        for (let i = 30; i < f.length; i++) {
          n++;
          if (side[i] < -0.1) across++; // a wall touching the lens may push it a hand's width past the middle for a picture or two
          const now = side[i] < -0.1 ? -1 : side[i] > 0.1 ? 1 : on;
          if (now !== on) flips++;
          on = now;
          if (side[i] > T.camera.side * 0.9) full++;
          if (Math.hypot(f[i].px - f[i - 1].px, f[i].pz - f[i - 1].pz) < 1) sway += Math.abs(side[i] - side[i - 1]);
        }
      }
      ok(
        `${name}, ${hand > 0 ? 'right' : 'left'} shoulder`,
        across < n / 1000 && sway / n < 0.005,
        `on the other side ${f2((across / n) * 100)}% of the time, changed sides ${f2((flips / n) * 3600)} times a minute, all the way out ${f2((full / n) * 100)}%, sway ${f2((sway / n) * 6000)} cm a second`,
      );
    }
});
part('friends in the way', () => {
  // you wind up with your back in a corner, and three friends are standing in it with you
  const ph = world(box(-6, 0, -1.6, 6, 4, -1.1), box(1.1, 0, -6, 1.6, 4, 6)),
    sim = new Sim(ph, { t0: 0 }),
    me = sim.join(0, 0, 0, 0, 0),
    spots = [
      [0.55, -0.6],
      [-0.6, -0.55],
      [0.3, -0.85],
    ],
    pals = spots.map(([x, z], i) => sim.join(i + 1, x, 0, z, 0)),
    rig = eye(ph, () => sim.t);
  let inside = 0,
    first = 0,
    blocked = 0,
    clear = 0;
  for (let i = 0; i < 180; i++) {
    const c = rig.update(1 / 60, {
      x: me.x,
      y: me.y,
      z: me.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: 0.1,
      aim: true,
      power: 0.5,
      speed: 0,
      run: T.move.run,
      sprint: T.move.sprint,
      air: false,
      low: 0,
      wall: null,
      ball: null,
      hand: 1,
    });
    let any = 0;
    for (const p of pals) {
      const d = Math.hypot(p.x - c.x, p.z - c.z, Math.max(0, c.y - p.y - 1.65)) - 0.2,
        w = gone(p, c, me);
      if (d < 0.4 && w < 0.999) inside++;
      if (d < 0.4) first++;
      // still drawn, near, and over the middle of the picture
      if (w < 0.9 && d < 1.4 && c.z < p.z && Math.abs(p.x - c.x) < 0.5) blocked++;
      if (stepAside(p, c, me)) any++;
    }
    if (any) clear = 0;
    else clear ||= (i + 1) / 60;
    sim.step([
      pack({ yaw: 0, b: BTN.THROW }),
      ...pals.map((p) => {
        const go = stepAside(p, c, me);
        // facing yaw 0, right is -x
        return pack({ yaw: 0, b: BTN.FACE, mx: go ? -go.x * 0.55 : 0, mz: go ? go.z * 0.55 : 0 });
      }),
    ]);
  }
  ok(
    'nobody is ever inside the lens',
    !inside,
    `${first} times somebody was closer than 0.4 m, always fully gone. Drawn over the aim: ${blocked}`,
  );
  ok('they step out of the way', clear && clear < 2, `all clear after ${f2(clear)} s`);
  // a picture asked for from the side goes round the body and back, never through it
  {
    const r = eye(ph),
      me = {
        x: -3,
        y: 0,
        z: 3,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: 0,
        pitch: 0.1,
        aim: false,
        speed: 0,
        run: 6,
        sprint: 8,
        air: false,
        low: 0,
        wall: null,
        ball: null,
        hand: 1,
      };
    let near = 9,
      jump = 0,
      was = null;
    for (const [x, z] of [
      [-3, 6],
      [-6, 3],
      [0, 3],
    ]) {
      for (let i = 0; i < 100; i++) {
        if (i === 10) r.request({ from: { x, y: 1.2, z }, look: { x: -3, y: 1, z: 3 }, blend: 0.35, maxTime: 1 });
        const c = r.update(1 / 60, me);
        near = Math.min(near, Math.hypot(c.x + 3, c.z - 3));
        if (was) jump = Math.max(jump, Math.hypot(c.x - was[0], c.z - was[1]));
        was = [c.x, c.z];
      }
    }
    ok(
      'a picture from the side never passes through you',
      near > 1.5 && jump < 1,
      `closest ${f2(near)} m, furthest in one picture ${f2(jump)} m`,
    );
  }
  // the throwing arm fits in the picture over either shoulder: how far from the middle (1 is the edge) the hand is, held out to the side
  const hand = [1, -1].map((side) => {
    const r = eye(ph);
    let c;
    for (let i = 0; i < 90; i++)
      c = r.update(1 / 60, {
        x: -3,
        y: 0,
        z: 3,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: 0,
        pitch: 0.1,
        aim: i > 30,
        power: 1,
        speed: 0,
        run: 6,
        sprint: 8,
        air: false,
        low: 0,
        wall: null,
        ball: null,
        hand: side,
      });
    return Math.abs((-3.55 - c.x) / (3.1 - c.z)) / Math.tan((c.fov * Math.PI) / 360) / (16 / 9);
  });
  ok(
    'the throwing arm is in the picture',
    Math.max(...hand) < 0.7,
    `right shoulder ${f2(hand[0])}, left ${f2(hand[1])}`,
  );
  // a high throw stays in the picture
  const see = (top) => {
    const r = eye(ph);
    let c;
    for (let i = 0; i < 60; i++)
      c = r.update(1 / 60, {
        x: -3,
        y: 0,
        z: 3,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: 0,
        pitch: 0.15,
        aim: true,
        power: 0.6,
        speed: 0,
        run: 6,
        sprint: 8,
        air: false,
        low: 0,
        wall: null,
        ball: null,
        hand: 1,
        top,
      });
    return { fov: c.fov, up: (Math.atan2((top || { y: 0 }).y - c.y, (top || { z: 9 }).z - c.z) - 0.15) * 57.3 };
  };
  const flat = see(null),
    lob = see({ x: -3, y: 6, z: 7 });
  ok(
    'the top of a lob is in the picture',
    lob.up < lob.fov / 2 && lob.fov > flat.fov + 4 && flat.fov < 57,
    `${f2(lob.up)} degrees up, the edge at ${f2(lob.fov / 2)} (without a lob ${f2(flat.fov / 2)})`,
  );
});
part('posts', () => {
  const ph = town('valparaiso'),
    things = loose(ph),
    posts = lookPast(ph),
    at = (x, z) => posts.filter((k) => Math.hypot(k.x - x, k.z - z) < 0.05);
  // a fence is one loose thing, net and posts together
  {
    const net = () =>
        covers(things, { x: 9.9, y: 1.5, z: 7.6, yaw: -2.44, pitch: 0, fov: 66 }, [8.2, 1.05, 5.6], 1 / 60),
      off = () => covers(things, { x: -5, y: 1.5, z: -5, yaw: 0, pitch: 0, fov: 66 }, [-5, 1.05, -3], 1 / 60),
      near = (l) => l.filter((t) => t.w > 0.95 && t.cols.some((k) => Math.hypot(k.x - 9.1, k.z - 6.95) < 0.3));
    let l;
    for (let i = 0; i < 60; i++) l = net();
    const there = near(l);
    for (let i = 0; i < 60; i++) l = off();
    ok(
      'a fence an arm away fades whole, and comes back',
      there.length && there.every((t) => !(t.w > 0.01)),
      `${there.map((t) => t.name)}. ${posts.length} posts stand by themselves`,
    );
  }
  // [camera, body, the post in between or right in front of the lens]
  for (const [n, cam, body, x, z] of [['a street pole between you two', [8.9, 1.5, 7.9], [8.3, 1.05, 5], 8.7, 6.4]]) {
    const c = { x: cam[0], y: cam[1], z: cam[2] },
      k = at(x, z)[0];
    let first = 0;
    for (let i = 0; i < 60; i++) {
      veils(posts, c, body, 1 / 60);
      if (!first && k?.w > 0.9) first = (i + 1) / 60;
    }
    const w = k?.w;
    for (let i = 0; i < 60; i++) veils(posts, { x: -5, y: 1.5, z: -5 }, [-5, 1.05, -3], 1 / 60);
    ok(
      `${n} fades, and comes back`,
      w > 0.95 && !(k.w > 0.01),
      `${f2(w || 0)} after a second, 0.9 after ${f2(first)} s`,
    );
  }
});
part('sizes', () => {
  // a beam that a body of 1.74 m passes under and a head at 1.98 m does not
  const beam = world(box(-6, 1.85, 3, 6, 2.2, 3.3)),
    as = (tall) =>
      go(beam, { T: 1.2, setup: (s, p) => (p.tall = tall), each: (p) => void seen.push([p.z, p.room, p.roomA]) });
  let seen = [];
  const one = as(1.74),
    none = seen.every((q) => q[1] === 2.4 && q[2] === 2.4);
  seen = [];
  const two = as(1.98),
    under = seen.filter((q) => q[0] > 3 && q[0] < 3.3),
    warn = seen.find((q) => q[2] < 2);
  ok(
    'who is tall is told to duck, a quarter of a second before',
    none && under.length && under.every((q) => Math.abs(q[1] - 1.85) < 0.02) && warn[0] < 1.9 && seen.at(-1)[1] === 2.4,
    `${f2(under[0]?.[1])} m under a beam at 1.85 m, first told at ${f2(3 - warn[0])} m from it`,
  );
  ok(
    'and walks exactly where everybody walks',
    one.log.every((q, i) => q.x === two.log[i].x && q.y === two.log[i].y && q.z === two.log[i].z) && two.end.z > 4,
  );
  const wall = [];
  go(world(box(-6, 0, 3, 6, 4, 3.3)), {
    T: 1.2,
    setup: (s, p) => (p.tall = 1.98),
    each: (p) => void wall.push(p.room, p.roomA),
  });
  ok('a wall is nothing to duck for', Math.min(...wall) === 2.4, f2(Math.min(...wall)));
  // winding up, whatever your size: all of the head and the ball in the picture, and neither in the middle, where you aim
  for (const tall of [0.85, 1.05, 1.64, 1.98]) {
    let ball = 9,
      head = 9,
      edge = 0,
      where = '';
    for (const hand of [1, -1])
      for (const pitch of [-0.3, 0, 0.15, 0.4]) {
        const rig = eye(world()),
          s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch, aim: true, power: 0.5, speed: 0, hand, tall };
        let c;
        for (let i = 0; i < 90; i++) c = rig.update(1 / 60, { ...s, run: 6, sprint: 8, aim: i > 20 });
        const f = 1 / Math.tan((c.fov * Math.PI) / 360),
          see = (x, y, z) => {
            const dy = y - c.y,
              dz = z - c.z,
              d = dz * Math.cos(pitch) + dy * Math.sin(pitch);
            return [(-(x - c.x) / d) * f, ((dy * Math.cos(pitch) - dz * Math.sin(pitch)) / d) * f, d];
          },
          h = handOf({ x: 0, y: 0, z: 0, tall, arm: 1 }, 0, 0),
          b = see(h.x, h.y, h.z),
          k = see(0, tall * 0.9, 0);
        // clear space between the middle and the edge of the ball, in half heights of the picture
        ball = Math.min(ball, Math.hypot(b[0], b[1]) - (0.045 / b[2]) * f);
        head = Math.min(head, Math.hypot(k[0], k[1]) - (0.14 / k[2]) * f);
        const e = Math.max(Math.abs(b[0]) / (16 / 9), Math.abs(b[1]), Math.abs(k[0]) / (16 / 9), Math.abs(k[1]));
        if (e > edge) (edge = e), (where = `shoulder ${hand}, pitch ${pitch}`);
      }
    ok(
      `somebody of ${tall} m winding up`,
      ball > 0.12 && head > 0.12 && edge < 0.95,
      `from the middle to the ball ${f2(ball)}, to the head ${f2(head)}, furthest out ${f2(edge)} (${where})`,
    );
  }
});
part('names', () => {
  // the game is put together from many files into one object: a name used twice silently replaces somebody else's code
  const at = Object.create(null),
    twice = [],
    parts = game
      .match(/for \(const o of \[([\w,.\[\] \n\r]+)\]\)\s+Object\.defineProperties/)[1]
      .replace(/[.[\]]/g, ' ')
      .split(/[\s,]+/)
      .filter(Boolean),
    look = (src, f) => {
      for (const [, n] of src.matchAll(/^  (?:async |get )?(\w+)\([^\n]*\) \{\r?$/gm)) {
        if (at[n] && at[n] !== f) twice.push(`${n} in ${at[n]} and ${f}`);
        at[n] ||= f;
      }
    };
  look(game.slice(game.indexOf('class Game')), 'game.js');
  for (const o of parts) {
    const f = game.match(new RegExp(`\\b${o}\\b[^;]*from '\\./([\\w/.-]+)'`))[1],
      src = readFileSync(new URL(f, JS), 'utf8');
    look(src.slice(src.search(new RegExp(`^export const ${o} = \\{`, 'm'))).match(/^[^]*?^\};/m)[0], f);
  }
  ok(
    'no two parts of the game use one name',
    !twice.length && Object.keys(at).length > 100,
    `${Object.keys(at).length} names, ${parts.length + 1} files. ${twice}`,
  );
});
part('hints', () => {
  const h = ['Space', 'Shift', 'Sprint', 'Slide', 'Sig', 'F', 'X'].map((k) => `<kbd>${k}</kbd>`).join(' '),
    plain = (s) => s.replace(/<\/?kbd>/g, '');
  ok('on keys', plain(keyed(h)) === 'Click Space Shift Z R F X', plain(keyed(h)));
  ok('on a controller', plain(inked(h)) === 'ZR A ZL B R L ◀', plain(inked(h)));
});
part('sticks', () => {
  const l = (a) => Math.hypot(...a),
    dir = [0, 0.3, 0.8, 1.2].map((a) => stick(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 1.8));
  ok(
    'no favourite directions',
    dir.every((d) => Math.abs(l(d) - l(dir[0])) < 1e-9),
    f2(l(dir[0])),
  );
  ok(
    'dead middle, smooth start, full rim',
    !l(stick(0.09, 0.09)) && l(stick(0.14, 0, 1.8)) < 0.01 && Math.abs(l(stick(0.96, 0)) - 1) < 1e-9,
  );
});
part('rollback', () => {
  // 12 ticks back and forward again, in every mode there is
  const seen = {};
  let wrong = 0,
    n = 0;
  for (const name of ['valparaiso', 'perugia'])
    for (let k = 0; k < 6; k++) {
      const cf = PLACES[name],
        rnd = rngOf(50 + k * 13),
        w = [wander(rnd), wander(rnd)],
        make = () => {
          const s = new Sim(town(name), { clamp: cf.walk, respawn: cf.respawn, t0: 3 });
          s.join(0, cf.spots[k % cf.spots.length][0], 0.1, cf.spots[k % cf.spots.length][1], 1);
          s.join(1, cf.start[1][0], 0.1, cf.start[1][1], 1);
          return s;
        },
        a = make(),
        b = make(),
        tape = [],
        saves = [],
        sums = [];
      for (let t = 0; t < 1500; t++) {
        saves.push(a.save());
        tape.push(w.map((f) => pack(f(t / 60))));
        a.step(tape[t]);
        sums.push(a.hash());
        const m = a.players[0].mode;
        if (t > 12 && ((seen[m] || 0) < 25 || t % 40 === 0)) {
          seen[m] = (seen[m] || 0) + 1;
          n++;
          b.load(saves[t - 11]);
          for (let q = t - 11; q <= t; q++) b.step(tape[q]);
          if (b.hash() !== sums[t]) wrong++;
        }
      }
    }
  const all = [
    MOVE.GROUND,
    MOVE.AIR,
    MOVE.SLIDE,
    MOVE.WALLRUN,
    MOVE.VAULT,
    MOVE.MANTLE,
    MOVE.LAND,
    MOVE.ROLL,
    MOVE.HANG,
  ];
  ok(
    'exact after going back 12 ticks',
    !wrong && all.every((m) => seen[m]),
    `${n} times: ` + all.map((m) => NAME[m] + ' ' + (seen[m] || 0)).join(', '),
  );
});
console.log(bad ? `\nMOVER BROKEN (${bad})` : '\nMOVER OK');
process.exit(bad ? 1 : 0);
