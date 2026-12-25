// node tools/anim/sheets.mjs [name ...] [--out dir]      contact sheets of every motion, drawn in node
import path from 'node:path';
import { Stage, block, film as flat, filmReal, BTN, MOVE, TICK } from './stage.mjs';
import { STYLES, WAYS } from '../../game/js/anim/poses.js';
const film = process.env.REAL ? filmReal : flat; // REAL=1: the real body instead of the stand-in
const args = process.argv.slice(2),
  k = args.indexOf('--out'),
  out = k < 0 ? 'previews/motion' : args.splice(k, 2)[1],
  f = (n) => path.join(out, n + '.png');
const SIDEWAYS = -0.35, // stick to the player's left is towards -x of the camera
  SIDE = Math.PI / 2,
  Q = 0.6,
  BACK = Math.PI - 0.5;
const T = (await import('../../game/js/tuning.js')).T;
const S = {
  rest() {
    const s = new Stage();
    s.run(1.2, {});
    film(f('rest'), s, { n: 6, every: 0.6, angs: [0, SIDE, BACK], w: 220, h: 300 });
  },
};
const gait =
  (name, v, o = {}) =>
  () => {
    T.move.run = v;
    const s = new Stage({ ball: o.ball ?? false, who: o.who });
    s.run(1.5, { mz: 1 });
    const cyc = s.an.g.stride / v;
    film(f(name), s, {
      n: 12,
      every: cyc / 12,
      dt: cyc / 48,
      angs: [SIDE, 0, BACK],
      input: { mz: 1 },
      label: (q) => q.an.feet.phase.toFixed(2),
    });
    T.move.run = 6.2;
  };
S.walk = gait('walk', 1.4);
S.walkball = gait('walkball', 1.4, { ball: true });
S.fastwalk = gait('fastwalk', 2.2);
S.jog = gait('jog', 3.1);
S.run = gait('run', 6.2);
S.sprint = gait('sprint', 9.5);
const F = { mz: 1 };
S.start = () =>
  film(f('start'), new Stage({ ball: false }), {
    n: 12,
    every: 0.05,
    angs: [SIDE, 0.5],
    from: 0.8,
    w: 165,
    h: 220,
    input: (t) => (t > 0.85 ? F : {}),
  });
S.stop = () => {
  const s = new Stage({ ball: false });
  s.run(1.2, F);
  film(f('stop'), s, { n: 12, every: 0.06, angs: [SIDE, 0.5], w: 165, h: 220, input: (t) => (t < 1.25 ? F : {}) });
};
S.pivot = () => {
  const s = new Stage({ ball: false });
  s.run(1.2, F);
  film(f('pivot'), s, {
    n: 14,
    every: 0.05,
    angs: [SIDE, 0],
    world: true,
    w: 165,
    h: 220,
    input: (t) => ({ mz: t < 1.25 ? 1 : -1 }),
  });
};
S.turn = () => {
  const s = new Stage({ ball: false });
  s.run(1.2, F);
  film(f('turn'), s, {
    n: 12,
    every: 0.06,
    angs: [0, Math.PI],
    w: 165,
    h: 220,
    input: (t) => ({ mz: 1, yaw: Math.min(0, -(t - 1.2) * 3.6) }),
  });
};
S.spot = () => {
  const s = new Stage();
  s.run(1.2, { b: BTN.FACE });
  film(f('spot'), s, {
    n: 14,
    every: 0.06,
    angs: [0.4, SIDE],
    world: true,
    w: 150,
    h: 220,
    input: (t) => ({ b: BTN.FACE, yaw: t > 1.25 ? 2 : 0 }),
  });
};
S.strafe = () => {
  T.move.run = 2.6;
  for (const [n, mx, mz] of [
    ['strafe', 1, 0],
    ['back', 0, -1],
    ['diag', 0.7, 0.7],
  ]) {
    const s = new Stage({ ball: false });
    s.run(1.4, { b: BTN.FACE, mx, mz });
    film(f(n), s, { n: 12, every: 0.055, angs: [0, SIDE], w: 165, h: 220, input: { b: BTN.FACE, mx, mz } });
  }
  T.move.run = 6.2;
};
const thrower =
  (name, b, pow, o = {}) =>
  () => {
    const s = new Stage(),
      hold = Math.max(0.1, pow * 0.95) + 0.01,
      go = 1,
      B = BTN.THROW | b,
      inp = (t) => ({ ...(o.move || {}), b: t > go && t < go + hold ? B : b & ~BTN.THROW });
    s.run(go, inp);
    const sh = {
      angs: o.angs || [SIDE, 0, BACK],
      w: 165,
      h: 220,
      input: inp,
      label: (q) => (q.an.act ? q.an.act.kind[0] + q.an.act.t.toFixed(3) : 'x'),
    };
    film(f(name + '-wind'), s, { ...sh, n: 10, every: hold / 9 - 0.002 });
    const s2 = new Stage();
    s2.run(go + hold, inp);
    film(f(name), s2, { ...sh, n: 14, every: 1 / 60 });
    const s3 = new Stage();
    s3.run(go + hold + 0.08, inp);
    film(f(name + '-after'), s3, { ...sh, n: 12, every: 0.066 });
  };
S.throw1 = thrower('throw1', 0, 1);
S.throw0 = thrower('throw0', 0, 0.3);
S.lob = thrower('lob', BTN.LOB, 0.8);
S.back = thrower('back', BTN.BACK, 0.8);
S.throwrun = thrower('throwrun', 0, 0.7, { move: { mx: 0.6, mz: 0.8 } });
S.jump = () => {
  for (const [n, v] of [
    ['jumprun', 1],
    ['jumpstand', 0],
  ]) {
    const s = new Stage({ ball: false });
    const inp = (t) => ({ mz: v, b: t > 1.2 && t < 1.25 ? BTN.JUMP : 0 });
    s.run(1.2, inp);
    film(f(n), s, { n: 15, every: 0.066, angs: [SIDE, 0.5], w: 150, h: 230, size: 2.7, h2: 0, input: inp });
  }
  const s = new Stage({ ball: false, y: 9 });
  s.p.mode = 1;
  s.p.vy = 0;
  s.p.vz = 2;
  s.ses.cut(0);
  film(f('fall'), s, { n: 14, every: 0.11, angs: [SIDE, 0.5], w: 150, h: 220, input: {} });
};
const catcher = (n, px, py, pz, v, o = {}) => {
  if (o.who) n = o.who + '-' + n;
  // a ball that will be at (px, py, pz), in body space, at the moment of the press
  const s = new Stage({ who: o.who }),
    tt = 0.55,
    g = 9.81;
  s.run(1, {});
  Object.assign(s.b, {
    mode: 2,
    n: 1,
    tt: 1,
    held: 0,
    vx: v[0],
    vy: v[1] + g * tt,
    vz: v[2],
    x: px - v[0] * tt,
    y: py - v[1] * tt - 0.5 * g * tt * tt,
    z: pz - v[2] * tt,
  });
  s.ses.cut(0);
  s.freeLook = false;
  const t0 = s.t;
  film(f('catch-' + n), s, {
    n: 14,
    every: 0.085,
    angs: [o.a ?? 0.15, SIDE, BACK],
    w: Math.abs(px) > 0.5 ? 250 : 190,
    world: true,
    input: (t) => ({ b: BTN.FACE | (t - t0 > tt - 0.03 && t - t0 < tt + 0.05 ? BTN.CATCH : 0) }),
    label: (q) => (q.an.got ? 'g' + q.an.got.t.toFixed(2) : q.an.reachW.toFixed(1)),
  });
};
S.easy = () => {
  for (const who of process.env.WHO?.split(',') || ['you', 'juno', 'teo'])
    catcher('easy', -0.05, 1.22, 0.42, [0, 0, -7], { who });
};
S.stretch = () => {
  catcher('stretch-right', -0.82, 1.35, 0.3, [-1, 0, -9]);
  catcher('miss', -1.3, 1.35, 0.35, [-2, 0, -9]);
};
S.catch = () => {
  catcher('mid', 0, 1.25, 0.45, [0, 0, -9]);
  catcher('high', -0.1, 1.85, 0.3, [0, -1, -7]);
  catcher('low', 0.05, 0.5, 0.45, [0, -4, -6]);
  catcher('right', -0.55, 1.25, 0.3, [-1, 0, -9]);
  catcher('left', 0.55, 1.35, 0.3, [1, 0, -9]);
  catcher('behind', -0.2, 0.95, -0.28, [0, -1, -6], { a: BACK });
  catcher('fast', 0, 1.2, 0.5, [0, 0, -15]);
  // at the edge of what the rules catch
  catcher('stretch-right', -0.82, 1.35, 0.3, [-1, 0, -9]);
  catcher('stretch-left', 0.78, 0.75, 0.3, [1, -2, -8]);
  catcher('stretch-high', -0.12, 2.15, 0.35, [0, -2, -7]);
  catcher('stretch-far', -0.05, 1.0, 1.1, [0, -3, -4]);
  catcher('miss', -1.3, 1.35, 0.35, [-2, 0, -9]);
};
S.emotes = async () => {
  const { EMOTES, HABITS } = await import('../../game/js/anim/poses.js');
  for (const n of Object.keys(EMOTES)) {
    const s = new Stage({ ball: n !== 'clap' && n !== 'big' });
    s.run(1, {});
    s.an.emote(n, 1.5);
    film(f('em-' + n), s, { n: 14, every: 0.1, from: 0.05, angs: [0.45, SIDE], w: 150, h: 230, size: 2.5, input: {} });
  }
  for (const n of Object.keys(HABITS)) {
    const s = new Stage();
    s.run(1, {});
    s.an.habit = { name: n, t: 0 };
    film(f('hab-' + n), s, { n: 12, every: 0.15, angs: [0.45], w: 150, h: 220, input: {} });
  }
};
// ---- parkour: the simulation does it, on these boxes. Films from the moment the mode begins ----
const run = (name, mode, boxes, input, o = {}) => {
  const s = new Stage({ ball: false, boxes: boxes.map((b) => block(...b)), ...o.stage });
  let i = 0;
  while (s.p.mode !== mode && i++ < 400) s.step(1 / 60, input(s.t, s.p));
  if (s.p.mode !== mode) return console.log(name + ': never happened');
  const at = [s.an.x, 0, s.an.z];
  film(f(name), s, {
    n: 14,
    every: 0.05,
    angs: [SIDE, 0.6, BACK],
    w: 165,
    h: 230,
    size: 2.6,
    input: (t) => input(t, s.p),
    boxes,
    set: (sh) => {
      sh.floor(0);
      for (const b of boxes)
        sh.box([b[0], b[1], Math.max(b[2], at[2] - 6)], [b[3], b[4], Math.min(b[5], at[2] + 12)], [120, 110, 150]);
    },
    ...o,
  });
};
S.parkour = () => {
  const R = BTN.SPRINT,
    go = () => ({ mz: 1 });
  run('vault', MOVE.VAULT, [[-2, 0, 4, 2, 0.95, 4.35]], go);
  run('kong', MOVE.VAULT, [[-2, 0, 8, 2, 1.05, 8.5]], () => ({ mz: 1, b: R }));
  run('mantle-low', MOVE.MANTLE, [[-2, 0, 4, 2, 1.0, 9]], go);
  run('mantle', MOVE.MANTLE, [[-2, 0, 6, 2, 1.95, 12]], (t, p) => ({ mz: 1, b: R | (p.z > 4.3 ? BTN.JUMP : 0) }), {
    size: 3.4,
    h: 260,
  });
  run('slide', MOVE.SLIDE, [], (t) => ({ mz: 1, b: t > 0.9 && t < 1.5 ? BTN.SLIDE : 0 }), {
    every: 0.07,
    w: 190,
    h: 200,
  });
  run('roll', MOVE.ROLL, [[-2, 0, -2, 2, 3.4, 3]], go, { stage: { y: 3.4, ball: false } });
  run('land-hard', MOVE.LAND, [], () => ({}), { stage: { y: 3.4, ball: false }, every: 0.045 });
  for (const [n, d] of [
    ['wallR', -1],
    ['wallL', 1],
  ])
    run(
      n,
      MOVE.WALLRUN,
      [[Math.min(d * 0.7, d), 0, 2, Math.max(d * 0.7, d), 4.5, 20]],
      (t, p) => ({ mz: 1, mx: p.z > 1.5 ? d * SIDEWAYS : 0, b: R | (p.z > 2.6 ? BTN.JUMP : 0) }),
      { angs: [0, Math.PI, d * -SIDE] },
    );
};
/** over a railing with the smallest, the usual and the tallest body, in each of the three ways. The railing is drawn in the body's own measure */
S.vaults = () => {
  for (const size of process.env.SIZES?.split(',').map(Number) || [0.625, 1, 1.13])
    for (const [n, sprint, nth] of [
      ['one', 0, 0],
      ['two', 1, 1],
    ]) {
      const rail = [-2, 0, 6, 2, 1.05, 6.08],
        s = new Stage({ ball: false, size, boxes: [block(...rail)] });
      s.an.vaults = nth;
      while (s.p.mode !== MOVE.VAULT && s.t < 4) s.step(1 / 60, { mz: 1, b: sprint ? BTN.SPRINT : 0 });
      const boxes = [rail.map((v) => v / size)];
      film(f(`vault-${(size * 1.68).toFixed(2)}-${n}`), s, {
        n: 8,
        every: 0.05,
        angs: [SIDE, 0.5],
        w: 240,
        h: 300,
        size: 2.9,
        input: { mz: 1, b: sprint ? BTN.SPRINT : 0 },
        boxes,
        set: (sh) => {
          sh.floor(0);
          for (const b of boxes) sh.box(b.slice(0, 3), b.slice(3), [120, 110, 150]);
        },
      });
    }
};
S.idles = () => {
  for (const who of ['you', 'juno', 'teo', 'guard']) {
    const s = new Stage({ who, ball: who !== 'guard' });
    s.an.nextHabit = 99;
    s.run(0.5, {});
    film(f('idle-' + who), s, { n: 12, every: 1.1, angs: [0.4, SIDE], w: 150, h: 220, input: {}, tint: false });
  }
};
/** every way to move, side by side: three ways to stand, walking, jogging, running. Two pictures of six (REAL=1 only) */
S.ways = async () => {
  const { Film, meshes, ball, place } = await import('./real.mjs'),
    all = Object.keys(STYLES).filter((k) => k !== 'guard');
  for (let half = 0; half < 2; half++) {
    const list = all.slice(half * 6, half * 6 + 6),
      F = new Film(6, 6, 190, 270);
    list.forEach((moves, col) => {
      const s = new Stage({ moves, ball: true });
      const shoot = (row, ang) =>
        F.cell(
          col + row * 6,
          [
            place(s.an.x, s.an.z),
            ...meshes('you', s.an.rig, [s.an.x, s.an.y, s.an.z, s.an.face], s.look),
            ball([...s.an.ball], s.b.r),
          ],
          [s.an.x, s.an.y + 0.94, s.an.z],
          ang + s.an.face,
          2.2,
          undefined,
          row ? undefined : moves,
        );
      for (let i = 0; i < 3; i++) {
        s.an.nextHabit = 99;
        s.an.idle.i = i;
        s.an.idle.t = 99;
        s.run(1.4, {});
        shoot(i, 0.4);
      }
      s.run(1.52, { mz: 0.3 });
      shoot(3, SIDE);
      s.run(1.3, { mz: 0.62 });
      shoot(4, SIDE);
      s.run(1.3, { mz: 1 });
      shoot(5, 0.5);
    });
    F.save(f('ways-' + (half + 1)));
  }
};
/** the twelve ways to run, all at the same two moments of the stride, without names: can you tell who is who? Order: as in STYLES */
S.runs = async () => {
  const { Film, meshes, place } = await import('./real.mjs'),
    all = Object.keys(STYLES).filter((k) => k !== 'guard'),
    F = new Film(6, 6, 200, 250);
  all.forEach((moves, n) => {
    const s = new Stage({ moves, ball: false });
    s.run(1.6, { mz: 1 });
    [0.12, 0.36].forEach((at, i) => {
      const off = () => Math.abs(((s.an.feet.phase - at + 1.5) % 1) - 0.5);
      for (let k = 0; k < 90 && off() > 0.02; k++) s.step(TICK, { mz: 1 });
      const a = s.an,
        M = [place(a.x, a.z), ...meshes('you', a.rig, [a.x, a.y, a.z, a.face], s.look)],
        row = Math.floor(n / 6) * 3,
        col = n % 6;
      F.cell(col + (row + i) * 6, M, [a.x, a.y + 0.94, a.z], SIDE + a.face, 2.15);
      if (i) F.cell(col + (row + 2) * 6, M, [a.x, a.y + 0.94, a.z], 0.45 + a.face, 2.15);
    });
  });
  F.save(f('runs'));
};
/** a strip for each of the twelve signature throws: wind-up, release, a quarter of a second later, hold. Above from its best side, below from behind. ONLY=p01,p02 */
S.strips = async () => {
  const { Film, meshes, ball, place, cast } = await import('./real.mjs'),
    { PEOPLE } = await import('./people.mjs'),
    list = PEOPLE.filter((p) => !process.env.ONLY || process.env.ONLY.split(',').includes(p[0]));
  await cast(list.map((p) => p[0]));
  for (const [who, id, tall, ang, left, ang2 = ang] of list) {
    const size = tall / 1.68,
      s = new Stage({ size, left: left ? 1 : 0, moves: WAYS[who] }),
      F = new Film(4, 2, 260, 330),
      shoot = (c, label) => {
        const a = s.an,
          k = left ? -1 : 1,
          at = s.ctx.hold ? [...a.ball] : [(s.view.bx / size) * k, s.view.by / size, s.view.bz / size],
          M = [place(a.x, a.z), ...meshes(who, a.rig, [a.x, a.y, a.z, a.face], s.look)];
        if (s.ctx.hold || Math.hypot(at[0] - a.x, at[1] - 1, at[2] - a.z) < 1.6) M.push(ball(at, s.b.r / size));
        // the animator works right-handed; a left-hander is the mirror of that, as in the game
        if (left)
          for (const m of M) {
            for (const v of [m.P, m.N]) for (let i = 0; i < v.length; i += 3) v[i] *= -1;
            for (let i = 0; i < m.F.length; i += 3) [m.F[i], m.F[i + 1]] = [m.F[i + 1], m.F[i]];
          }
        [c ? ang2 : ang, Math.PI + 0.28].forEach((g, r) =>
          F.cell(
            c + r * 4,
            M,
            [a.x * k, a.y + 0.98, a.z],
            r ? g + a.face * k : (g + a.face) * k,
            2.45,
            undefined,
            r ? undefined : label,
          ),
        );
      };
    s.an.t = 3;
    s.an.ready(id);
    s.run(1, {});
    s.run(1.3, { b: BTN.THROW });
    shoot(0, `${who} ${id}`);
    while (s.ctx.hold && s.t < 4) {
      s.step(TICK, {});
      if (s.p.thr === 1) shoot(1, 'release');
    }
    s.run(0.25, {});
    shoot(2, 'after');
    s.run(s.an.act.sig.end - 0.45, {});
    shoot(3, 'hold');
    F.save(f('strip-' + who));
  }
};
const names = args.length ? args : Object.keys(S);
for (const n of names) await S[n]();
