// Films and measures how people move. In the console: const m = await import('/moves-check.js'); await m.boot(); await m.strips('before'); m.measure()
// Pictures go to previews/review/. The same scripts every time, so before and after can be compared.
const G = () => window.game;
let V;
export async function boot(place = 'valparaiso') {
  const b = await import('/review-boot.js');
  const r = await b.go(place, []);
  G().noReplay = 1;
  G().tut = 0;
  V = G().you.a.pos.constructor;
  return r.load;
}
const kid = (id) => G()[id || 'you'];
export function quiet(at = [0, -3], yaw = 0) {
  const g = G();
  g.keys = {};
  if (g.you.pk) g.releaseParkour(g.you);
  if (g.ui.open) g.ui.sheet('');
  g.luckStep = () => {};
  g.cancel();
  g.fx.stop = 0;
  for (const k of g.kids) {
    k.pend = k.goal = k.plan = k.gift = null;
    k.tossT = 99;
    k.jv = 0;
    Object.assign(k.a, { em: null, cheer: 0, sad: 0, reach: null });
    if (k.st !== 'hand' && k.data) Object.assign(k, { st: 'hand', sim: null }), (k.a.hold = 1), (k.ball.visible = true);
  }
  g.call = g.you.call = null;
  if (g.scout) g.scout = null;
  g.you.a.pos.set(at[0], at[2] ?? 0, at[1]);
  g.yaw = yaw;
  g.you.a.yaw = g.you.a.face = yaw;
  for (const [k, x] of [
    [g.juno, -3.5],
    [g.teo, 3.5],
  ]) {
    k.a.pos.set(at[0] + x, at[2] ?? 0, at[1] + 4);
    k.home = { x: at[0] + x, z: at[1] + 4 };
    k.a.vel.set(0, 0, 0);
  }
  step(1.2);
}
export const step = (s, f) => {
  for (let i = 0, n = Math.round(s * 60); i < n; i++) {
    f?.(i);
    G().frame(1 / 60);
  }
};
const go = (id, from, to) => {
  const k = kid(id);
  k.a.pos.set(...from);
  k.home = { x: to[0], z: to[1] };
};
const W = { KeyW: 1 };
/** the longest open stretch in Valparaiso, so nobody trips on a kerb while being filmed */
export const LANE = [-9, -0.5];
/** a fake ball coming at the player: where it should be when it arrives, and the speed it has there */
const incoming =
  (at, v, T = 0.55) =>
  () => {
    const g = G(),
      k = g.you,
      a = k.a,
      s = { ...k.spec(), t: g.phys.now, wx: 0, wy: 0, wz: 0, skip: 'you' };
    const c = Math.cos(a.yaw),
      n = Math.sin(a.yaw),
      X = a.pos.x + at[0] * c + at[2] * n,
      Z = a.pos.z - at[0] * n + at[2] * c,
      vx = v[0] * c + v[2] * n,
      vz = -v[0] * n + v[2] * c;
    Object.assign(s, {
      x: X - vx * T,
      y: a.pos.y + at[1] - v[1] * T - 4.9 * T * T,
      z: Z - vz * T,
      vx,
      vz,
      vy: v[1] + 9.81 * T,
    });
    k.sim = s;
    g.release(k, false);
    k.sim.x = s.x;
    k.ball.position.set(s.x, s.y, s.z);
    k.offT = 0;
    k.judge.events.push({ s: 'ground', v: 3, x: 0, y: 0, z: 0, n: [0, 1, 0] });
    k.tt = 1;
  };
const tapWhenNear = () => {
  const g = G(),
    k = g.you;
  if (k.st === 'fly' && k.tt > 1.2 && g.catchDist(k) < 0.5) g.press({ code: 'Act' });
};
const wind = (t) => () => {
  quiet([0, -3], Math.PI);
  G().press({ code: 'Act' });
  step(t);
};
/** every scene: what to set up, what happens each frame, how many frames apart the pictures are */
export const SCENES = {
  run: {
    kid: 'you',
    cam: 'side',
    dt: 2,
    n: 16,
    set: () => (quiet(LANE, Math.PI / 2), step(0.6, () => (G().keys = W))),
    each: () => (G().keys = W),
  },
  runBack: {
    kid: 'you',
    cam: 'game',
    dt: 2,
    n: 16,
    set: () => (quiet(LANE, Math.PI / 2), step(0.6, () => (G().keys = W))),
    each: () => (G().keys = W),
  },
  start: { kid: 'you', cam: 'side', dt: 3, n: 16, set: () => quiet(LANE, Math.PI / 2), each: () => (G().keys = W) },
  stop: {
    kid: 'you',
    cam: 'side',
    dt: 3,
    n: 16,
    set: () => (quiet(LANE, Math.PI / 2), step(0.8, () => (G().keys = W))),
    each: () => (G().keys = {}),
  },
  reverse: {
    kid: 'you',
    cam: 'side',
    dt: 3,
    n: 16,
    fixed: 1,
    set: () => (quiet(LANE, Math.PI / 2), step(0.8, () => (G().keys = W))),
    each: () => (G().keys = { KeyS: 1 }),
  },
  walkTeo: { kid: 'teo', cam: 'side', dt: 5, n: 16, set: () => (quiet(), go('teo', [-7, 0, 1], [6, 1]), step(1)) },
  walkJuno: { kid: 'juno', cam: 'side', dt: 5, n: 16, set: () => (quiet(), go('juno', [-7, 0, 1], [6, 1]), step(1)) },
  aimStrafe: {
    kid: 'you',
    cam: 'game',
    dt: 5,
    n: 16,
    set: () => (wind(0.5)(), step(0.4, () => (G().keys = { KeyD: 1 }))),
    each: () => (G().keys = { KeyD: 1 }),
  },
  aimBack: {
    kid: 'you',
    cam: 'side',
    dt: 5,
    n: 16,
    set: () => (wind(0.5)(), step(0.4, () => (G().keys = { KeyS: 1 }))),
    each: () => (G().keys = { KeyS: 1 }),
  },
  idleYou: { kid: 'you', cam: 'front', dt: 40, n: 16, set: () => quiet() },
  idleJuno: { kid: 'juno', cam: 'front', dt: 40, n: 16, set: () => quiet() },
  idleTeo: { kid: 'teo', cam: 'front', dt: 40, n: 16, set: () => quiet() },
  windup: {
    kid: 'you',
    cam: 'front',
    dt: 4,
    n: 16,
    set: () => quiet([0, -3], Math.PI),
    each: (i) => i === 0 && G().press({ code: 'Act' }),
  },
  throwFront: {
    kid: 'you',
    cam: 'front',
    dt: 2,
    n: 16,
    set: wind(0.7),
    each: (i) => i === 2 && G().unpress({ code: 'Act' }),
  },
  throwSide: {
    kid: 'you',
    cam: 'left',
    dt: 2,
    n: 16,
    set: wind(0.7),
    each: (i) => i === 2 && G().unpress({ code: 'Act' }),
  },
  throwGame: {
    kid: 'you',
    cam: 'game',
    dt: 2,
    n: 16,
    set: wind(0.7),
    each: (i) => i === 2 && G().unpress({ code: 'Act' }),
  },
  throwLate: {
    kid: 'you',
    cam: 'front',
    dt: 3,
    n: 16,
    set: () => (wind(0.7)(), G().unpress({ code: 'Act' }), step(0.45)),
  },
  throwOver: {
    kid: 'you',
    cam: 'side',
    dt: 2,
    n: 16,
    set: () => (
      quiet([0, -3], Math.PI), G().press({ code: 'Act' }), (G().back = true), step(0.7, () => (G().back = true))
    ),
    each: (i) => i === 2 && G().unpress({ code: 'Act' }),
  },
  catchChest: {
    kid: 'you',
    cam: 'side',
    dt: 3,
    n: 16,
    set: () => (quiet(), incoming([-0.05, 1.3, 0.4], [0, -1, -6])()),
    each: tapWhenNear,
  },
  catchHigh: {
    kid: 'you',
    cam: 'side',
    dt: 3,
    n: 16,
    set: () => (quiet(), incoming([-0.15, 1.95, 0.25], [0, -1, -5])()),
    each: tapWhenNear,
  },
  catchLow: {
    kid: 'you',
    cam: 'side',
    dt: 3,
    n: 16,
    set: () => (quiet(), incoming([-0.1, 0.6, 0.45], [0, -2, -4])()),
    each: tapWhenNear,
  },
  catchSide: {
    kid: 'you',
    cam: 'front',
    dt: 3,
    n: 16,
    set: () => (quiet(), incoming([0.55, 1.2, 0.2], [1, -1, -5])()),
    each: tapWhenNear,
  },
  chaseSide: {
    kid: 'you',
    cam: 'game',
    dt: 3,
    n: 16,
    set: () => (quiet([-3, -3], 0), incoming([3.6, 1.2, 0.8], [1.5, -1, -2], 1.0)()),
    each: () => (G().keys = { KeyA: 1 }),
  },
  jumpStand: {
    kid: 'you',
    cam: 'side',
    dt: 3,
    n: 16,
    set: () => quiet(LANE, Math.PI / 2),
    each: (i) => i === 2 && G().press({ code: 'ShiftLeft' }),
  },
  jumpRun: {
    kid: 'you',
    cam: 'side',
    dt: 3,
    n: 16,
    set: () => (quiet(LANE, Math.PI / 2), step(0.8, () => (G().keys = W))),
    each: (i) => ((G().keys = W), i === 2 && G().press({ code: 'ShiftLeft' })),
  },
  cheerYou: { kid: 'you', cam: 'front', dt: 6, n: 16, set: () => (quiet(), G().you.a.emote('pump', 1.4)) },
  cheerBig: { kid: 'you', cam: 'front', dt: 6, n: 16, set: () => (quiet(), G().you.a.emote('big', 1.7)) },
  cheerJuno: { kid: 'juno', cam: 'front', dt: 6, n: 16, set: () => (quiet(), G().juno.a.emote('big', 1.7)) },
  cheerTeo: { kid: 'teo', cam: 'front', dt: 6, n: 16, set: () => (quiet(), G().teo.a.emote('big', 1.7)) },
  clapJuno: { kid: 'juno', cam: 'front', dt: 6, n: 16, set: () => (quiet(), G().juno.a.emote('clap', 1.5)) },
  loseYou: { kid: 'you', cam: 'front', dt: 8, n: 16, set: () => (quiet(), G().you.a.emote('bail', 1.4)) },
  loseTeo: { kid: 'teo', cam: 'front', dt: 8, n: 16, set: () => (quiet(), G().teo.a.emote('bail', 1.4)) },
  loseJuno: { kid: 'juno', cam: 'front', dt: 8, n: 16, set: () => (quiet(), G().juno.a.emote('bail', 1.4)) },
  watchTeo: {
    kid: 'teo',
    cam: 'front',
    dt: 7,
    n: 16,
    set: () => (wind(0.7)(), G().you.a.pos.set(1.5, 0, -1), step(0.3)),
    each: (i) => i === 2 && G().unpress({ code: 'Act' }),
  },
  wall: {
    kid: 'you',
    cam: 'game',
    dt: 5,
    n: 16,
    set: () => (quiet(WALL.at, WALL.yaw), step(0.5, () => (G().keys = W))),
    each: () => (G().keys = W),
  },
};
/** a ball lying on the ground, picked up standing, on the run, and by Teo */
const lying = (who, dx, dz) => () => {
  quiet();
  const g = G(),
    k = g[who],
    p = k.a.pos,
    s = {
      ...k.spec(),
      t: g.phys.now,
      wx: 0,
      wy: 0,
      wz: 0,
      skip: who,
      x: p.x + dx,
      y: 0.04,
      z: p.z + dz,
      vx: 0,
      vy: 0,
      vz: 0,
    };
  k.sim = s;
  g.release(k, false);
  Object.assign(k, { st: 'loose', sim: s, goal: k.human ? null : 'fetch' });
  k.ball.position.set(s.x, s.y, s.z);
};
Object.assign(SCENES, {
  pickUp: { kid: 'you', cam: 'side', dt: 3, n: 16, set: lying('you', 0.1, 0.7) },
  pickRun: {
    kid: 'you',
    cam: 'side',
    dt: 3,
    n: 16,
    set: lying('you', 0.1, 3),
    each: (i) => (G().keys = i < 34 ? W : {}),
  },
  pickTeo: { kid: 'teo', cam: 'side', dt: 4, n: 16, set: lying('teo', -1.3, 0) },
});
/** Perugia's long stair: boot('perugia') first */
const stair =
  (z, yaw, y, t = 0.5) =>
  () => {
    quiet([0, z, y], yaw);
    step(t, () => (G().keys = W));
  };
Object.assign(SCENES, {
  stairDown: { kid: 'you', cam: 'side', dt: 3, n: 16, set: stair(4, 0, 0, 0.9), each: () => (G().keys = W) },
  stairUp: { kid: 'you', cam: 'side', dt: 3, n: 16, set: stair(18.5, Math.PI, -3.5, 0.5), each: () => (G().keys = W) },
  stairStand: { kid: 'you', cam: 'side', dt: 20, n: 16, set: stair(12, 0, -1.8, 0) },
  stairAim: {
    kid: 'you',
    cam: 'side',
    dt: 6,
    n: 16,
    set: () => (stair(10, 0, -1.2, 0)(), G().press({ code: 'Act' }), step(0.5)),
    each: () => (G().keys = W),
  },
});
// open ground for the long runs: no kerbs in the way
export const WALL = { at: [0, -7], yaw: Math.PI };
const ANG = { front: 0.5, side: Math.PI / 2, left: -Math.PI / 2, back: Math.PI - 0.5, game: Math.PI + 0.22 };
function shot(x, X, Y, w, h, a, cam, dist, yaw, fov = 40) {
  const g = G(),
    R = g.R,
    an = ANG[cam] + yaw,
    ball = g.kids.find((k) => k.a === a)?.ball;
  const keep = [R.cam.position.clone(), R.cam.quaternion.clone(), R.lens.fov, R.lens.fish];
  R.cam.position.set(a.pos.x + Math.sin(an) * dist, a.pos.y + 1.15, a.pos.z + Math.cos(an) * dist);
  R.cam.lookAt(new V(a.pos.x, a.pos.y + 0.95, a.pos.z));
  R.setLens(fov, 0);
  const others = g.kids.filter((k) => k.a !== a).flatMap((k) => [k.a.root, k.ball]),
    vis = others.map((o) => o.visible);
  others.forEach((o) => (o.visible = false));
  ball?.visible && ball.frame(0, R.cam, R.H);
  R.sun.target.position.copy(a.pos);
  R.sun.target.updateMatrixWorld();
  R.render(0, ball || g.focusBall);
  const s = R.r.domElement,
    sw = (s.height * w) / h;
  x.drawImage(s, (s.width - sw) / 2, 0, sw, s.height, X, Y, w - 2, h - 2);
  others.forEach((o, i) => (o.visible = vis[i]));
  R.cam.position.copy(keep[0]);
  R.cam.quaternion.copy(keep[1]);
  R.setLens(keep[2], keep[3]);
}
/** one strip per scene, stacked in a sheet of at most `per` rows */
export async function strips(name, list = Object.keys(SCENES), { w = 150, h = 210, dist = 3 } = {}) {
  const rows = list.map((n) => [n, SCENES[n]]),
    c = document.createElement('canvas'),
    cols = Math.max(...rows.map((r) => r[1].n));
  c.width = cols * w;
  c.height = rows.length * h;
  const x = c.getContext('2d');
  rows.forEach(([n, s], j) => {
    s.set();
    const a = kid(s.kid).a,
      yaw = a.face;
    let f = 0;
    for (let i = 0; i < s.n; i++) {
      if (i)
        for (let q = 0; q < s.dt; q++) {
          s.each?.(f++);
          G().frame(1 / 60);
        }
      shot(x, i * w, j * h, w, h, a, s.cam, s.dist || dist, s.fixed ? yaw : a.face);
    }
    x.fillStyle = '#000b';
    x.fillRect(0, j * h, 150, 16);
    x.fillStyle = '#ffd23f';
    x.font = '700 12px sans-serif';
    x.fillText(`${n} ${((s.dt / 60) * 1000) | 0}ms`, 4, j * h + 12);
    G().keys = {};
  });
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
  await fetch('/shot/' + name, { method: 'POST', body: b });
  return name;
}
/** plays a scene for `sec` seconds and watches every joint */
export function watch(n, sec = 3) {
  const s = SCENES[n];
  s.set();
  const a = kid(s.kid).a,
    B = a.B,
    F = [],
    prev = {},
    worst = { deg: 0 },
    slides = [],
    st = { L: null, R: null };
  let ms = 0,
    still = 0,
    run = 0,
    longest = 0,
    p0 = null;
  const up = a.update.bind(a),
    of = a.outfit?.update;
  if (a.outfit) a.outfit.update = () => {};
  a.update = (...q) => {
    const t = performance.now();
    up(...q);
    ms += performance.now() - t;
  };
  const N = Math.round(sec * 60);
  for (let i = 0; i < N; i++) {
    s.each?.(i);
    G().frame(1 / 60);
    const p = {};
    for (const b of ['handL', 'handR', 'footL', 'footR', 'toeL', 'toeR', 'head', 'hips'])
      p[b] = B[b].getWorldPosition(new V());
    for (const b in B) {
      const q = B[b].quaternion;
      if (prev[b]) {
        const d = (prev[b].angleTo(q) * 180) / Math.PI;
        if (d > worst.deg) Object.assign(worst, { deg: +d.toFixed(1), b, i });
        prev[b].copy(q);
      } else prev[b] = q.clone();
    }
    for (const k of ['L', 'R']) {
      const t = p['toe' + k],
        /* planted = the code itself says this foot stands still. Then measure whether it really does */
        f = a.mover ? a.mover.foot[k].st : a.foot[k].st,
        lo = f === 'plant' || f === 1 || (f === 2 && a.foot[k].sw >= 1);
      if (lo) {
        st[k] ||= { d: 0, n: 0, p: t };
        st[k].d += Math.hypot(t.x - st[k].p.x, t.z - st[k].p.z);
        st[k].p = t;
        st[k].n++;
      }
      if ((!lo || i === N - 1) && st[k]) {
        if (st[k].n > 3) slides.push(+(st[k].d * 100).toFixed(1));
        st[k] = null;
      }
    }
    if (p0) {
      const mv = Math.max(...['handL', 'handR', 'head'].map((b) => p[b].distanceTo(p0[b])));
      if (mv < 0.0005) still++, (longest = Math.max(longest, ++run));
      else run = 0;
    }
    p0 = p;
    const c = Math.cos(a.face),
      q = Math.sin(a.face),
      z = (v) => (v.x - a.pos.x) * q + (v.z - a.pos.z) * c;
    F.push(['handL', 'footL', 'handR', 'footR'].map((b) => z(p[b])).concat(p.hips.y));
  }
  delete a.update;
  if (a.outfit) a.outfit.update = of;
  G().keys = {};
  const cor = (i, j) => {
    const m = (k) => F.reduce((u, f) => u + f[k], 0) / F.length,
      A = m(i),
      C = m(j);
    let x = 0,
      y = 0,
      w = 0;
    for (const f of F) (x += (f[i] - A) * (f[j] - C)), (y += (f[i] - A) ** 2), (w += (f[j] - C) ** 2);
    return +(x / Math.sqrt(y * w || 1)).toFixed(2);
  };
  slides.sort((x, y) => x - y);
  return {
    n,
    slideMedian: slides[slides.length >> 1],
    slideMax: slides.at(-1),
    jump: `${worst.deg} ${worst.b}@${worst.i}`,
    sameSide: cor(0, 1),
    opposite: cor(0, 3),
    frozen: Math.round((still / N) * 100) + '%',
    longestStill: +(longest / 60).toFixed(2),
    ms: +(ms / N).toFixed(3),
  };
}
/** every joint that turns more than `deg` in one frame, and what was going on at the time */
export function pops(n, sec = 1.5, deg = 32) {
  const s = SCENES[n],
    out = [];
  s.set();
  const a = kid(s.kid).a,
    M = a.mover,
    was = {};
  for (let i = 0; i < sec * 60; i++) {
    s.each?.(i);
    G().frame(1 / 60);
    for (const b in a.B) {
      const q = a.B[b].quaternion;
      if (was[b]) {
        const d = (was[b].angleTo(q) * 180) / Math.PI;
        if (d > deg)
          out.push(
            `${i} ${b} ${d | 0} ${a.pk ? 'PK' + a.pk.mode : ''} y${a.pos.y.toFixed(2)} ph${M.phase.toFixed(2)} sp${a.speed.toFixed(1)} ${M.moving ? M.sect : '-'} g${(M.gait || 0).toFixed(2)} ${M.shot ? M.shot.kind + ':' + M.shot.name + '@' + M.shot.f.toFixed(1) : ''} air${(M.airT || 0).toFixed(2)} rw${M.reachW.toFixed(2)} grab${a.grab.toFixed(2)} ${M.foot.L.st}/${M.foot.R.st}`,
          );
      }
      was[b] = q.clone();
    }
  }
  G().keys = {};
  return out;
}
/** runs at a wall and over the low wall, climbing whatever comes, and lists every joint that jumps */
export function climbPops(deg = 32) {
  const a = G().you.a,
    was = {},
    modes = new Set(),
    out = [];
  const go = (n, keys) => {
    for (let i = 0; i < n; i++) {
      G().keys = keys;
      G().frame(1 / 60);
      if (a.pk) modes.add(a.pk.mode);
      for (const b in a.B) {
        const q = a.B[b].quaternion,
          d = was[b] ? (was[b].angleTo(q) * 180) / Math.PI : 0;
        if (d > deg) out.push(`${i} ${b} ${d | 0} ${a.pk?.mode || '-'} y${a.pos.y.toFixed(1)}`);
        was[b] = q.clone();
      }
    }
  };
  const jump = () => G().press({ code: 'ShiftLeft' }),
    up = { KeyW: 1, ShiftLeft: 1 };
  quiet([0, -4], Math.PI);
  go(25, W), jump(), go(60, up), jump(), go(60, up), go(60, {});
  quiet([0, -2], 0);
  go(30, W), jump(), go(60, up), jump(), go(80, up), jump(), go(80, up);
  G().keys = {};
  return { modes: [...modes].join(), n: out.length, out };
}
// ---------- catches: how far is the hand when the ball stops flying? ----------
const palm = (a, s) => {
  const K = a.pal[s];
  return a.B['hand' + s].localToWorld(new V().copy(K.F).multiplyScalar(0.088).addScaledVector(K.N, 0.046));
};
const seeded = (n) => () => ((n = (n * 16807) % 2147483647), n / 2147483647);
/** the ball that comes on try i: standing or running, pressed early, on time or late. The same every time */
export function setCatch(i) {
  const r = seeded(i * 7919 + 13),
    run = i % 2,
    when = ['early', 'time', 'late'][(i >> 1) % 3];
  for (let q = 0; q < 5; q++) r();
  const at = [(r() - 0.5) * 1.3, 0.5 + r() * 1.7, 0.1 + r() * 0.45],
    v = [(r() - 0.5) * 4, -3 + r() * 3.5, -2.5 - r() * 5];
  quiet(run ? LANE : [0, -3], run ? Math.PI / 2 : 0);
  G().you.a.mover.last = null;
  if (run) {
    step(0.6, () => (G().keys = W));
    v[2] += 4;
    at[2] += 0.2;
  }
  const T = 0.7,
    a = G().you.a,
    c = Math.cos(a.yaw),
    n = Math.sin(a.yaw),
    p = [a.vel.x, a.vel.z];
  incoming(at, v, T)();
  /* a ball for a runner is aimed at where the runner will be */
  G().you.sim.x += p[0] * T;
  G().you.sim.z += p[1] * T;
  return { run, when, at, v, c, n };
}
/** press like a person would: d is the game's own distance */
const presser = (when) => {
  let was = 9,
    done = 0;
  return () => {
    const g = G(),
      k = g.you;
    if (done || k.st !== 'fly') return 0;
    const d = g.catchDist(k),
      go =
        when === 'early'
          ? d < 1.35
          : when === 'time'
            ? d < 0.55 || (d < 1.3 && d > was)
            : d > was + 0.004 && d > 0.6 && d < 1.6;
    was = Math.min(was, d);
    if (go) (done = 1), g.press({ code: 'Act' });
    return done;
  };
};
/** plays n catches. For each: palm to ball on the frame the ball leaves its own path, how long after the press, and the fastest jump of ball and body */
export function catches(from = 0, n = 12) {
  const g = G(),
    k = g.you,
    a = k.a,
    out = [],
    keep = g.catchChance;
  g.catchChance = (d) => (d <= 1.65 ? 1 : 0);
  for (let i = from; i < from + n; i++) {
    const o = setCatch(i),
      press = presser(o.when),
      R = { i, when: o.when, run: o.run };
    let sh = null,
      acc = 0,
      t = 0,
      real = 0,
      b0 = null,
      pre = null,
      jump = 0,
      hip0 = null,
      took0 = null;
    for (let f = 0; f < 110; f++) {
      g.keys = o.run ? W : {};
      const was = k.st;
      let s0 = k.sim && { ...k.sim };
      const tk = a.mover.took;
      if (!sh && press() && k.st === 'hand') {
        sh = s0;
        took0 = tk;
        acc = k.acc || 0;
        R.plan =
          a.meet &&
          `${a.meet.hand}${a.meet.two ? 2 : ''} ${a.mover.meetAt().map((q) => q.toFixed(2))} room${a.meet.room.toFixed(1)}`;
        R.d = +g.catchDist({ a, sim: s0 }).toFixed(2);
      }
      const t0 = g.phys.now;
      g.frame(1 / 60);
      const dt = g.phys.now - t0,
        b = k.ball.position.clone();
      if (sh && R.gap === undefined) {
        t += dt;
        real += 1 / 60;
        pre = new V(sh.x, sh.y, sh.z);
        acc += dt;
        while (acc >= 1 / 240) (acc -= 1 / 240), g.phys.step(sh, 1 / 240, () => {});
        const now = new V(sh.x, sh.y, sh.z);
        /* the shadow ball and the drawn one may be a few milliseconds apart along the same line */
        const w = now.clone().sub(pre),
          e = w.clone().normalize().multiplyScalar(0.05),
          A = pre.clone().sub(e),
          D = now.clone().add(e).sub(A),
          z = Math.max(0, Math.min(1, b.clone().sub(A).dot(D) / (D.lengthSq() || 1)));
        A.addScaledVector(D, z);
        if (a.mover.took === took0) R.bend = Math.max(R.bend || 0, +(b.distanceTo(A) * 100).toFixed(1));
        else {
          const u = now.clone().sub(pre).add(e),
            near = (p) => {
              const q = Math.max(0, Math.min(1, p.clone().sub(pre).dot(u) / (u.lengthSq() || 1)));
              return p.distanceTo(pre.clone().addScaledVector(u, q));
            };
          Object.assign(R, {
            gap: +(Math.min(near(palm(a, 'L')), near(palm(a, 'R'))) * 100).toFixed(1),
            ms: Math.round(t * 1000),
            real: Math.round(real * 1000),
            y: +(b.y - a.pos.y).toFixed(2),
          });
        }
      }
      const hip = a.B.hips.getWorldPosition(new V());
      if (R.gap !== undefined && b0) jump = Math.max(jump, b.distanceTo(b0) * 100);
      if (sh && hip0 && dt > 0.004) R.hip = Math.max(R.hip || 0, +(hip.distanceTo(hip0) / dt).toFixed(1));
      hip0 = hip;
      b0 = b;
      if (was === 'hand' && R.gap !== undefined && t > 9) break;
      if (R.gap !== undefined && (R.n = (R.n || 0) + 1) > 24) break;
    }
    R.ballMax = +jump.toFixed(1);
    g.keys = {};
    out.push(R);
  }
  g.catchChance = keep;
  return out;
}
export const catchSum = (L) => {
  const q = L.filter((r) => r.gap !== undefined),
    s = q.map((r) => r.gap).sort((x, y) => x - y),
    at = (u) => s[Math.min(s.length - 1, Math.floor(s.length * u))];
  return {
    n: q.length,
    missed: L.length - q.length,
    under6: Math.round((s.filter((x) => x < 6).length / s.length) * 100) + '%',
    median: at(0.5),
    p95: at(0.95),
    worst: s.at(-1),
    bend: Math.max(...q.map((r) => r.bend || 0)),
    wait: Math.round(q.reduce((u, r) => u + r.ms, 0) / q.length),
    waitMax: Math.max(...q.map((r) => r.ms)),
  };
};
/** strips of chosen catches, a red line under the frame where the hand has the ball */
export async function catchStrips(name, list, { w = 150, h = 210, cam = 'side', dist = 3.4, dt = 3, n = 12 } = {}) {
  const g = G(),
    k = g.you,
    keep = g.catchChance,
    c = document.createElement('canvas');
  c.width = n * w;
  c.height = list.length * h;
  const x = c.getContext('2d');
  g.catchChance = (d) => (d <= 1.65 ? 1 : 0);
  for (const [j, i] of list.entries()) {
    const o = setCatch(i),
      press = presser(o.when);
    let hit = 0;
    const F = () => ((g.keys = o.run ? W : {}), press() && !hit && k.st === 'hand' && (hit = 1), g.frame(1 / 60));
    for (let q = 0; q < 200 && g.catchDist(k) > 2.1; q++) F();
    for (let q = 0; q < n; q++) {
      const b = hit;
      if (q) for (let f = 0; f < dt; f++) F();
      shot(x, q * w, j * h, w, h, k.a, cam, dist, k.a.face);
      if (hit && !b) (x.fillStyle = '#f33'), x.fillRect(q * w, (j + 1) * h - 6, w - 2, 5);
    }
    x.fillStyle = '#ffd23f';
    x.font = '700 12px sans-serif';
    x.fillText(`${i} ${o.when}${o.run ? ' run' : ''}`, 4, j * h + 12);
    g.keys = {};
  }
  g.catchChance = keep;
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
  await fetch('/shot/' + name, { method: 'POST', body: b });
  return name;
}
/** one catch, frame by frame, as numbers */
export function traceCatch(i, n = 40, near = 1.7) {
  const g = G(),
    k = g.you,
    a = k.a,
    M = a.mover,
    keep = g.catchChance,
    out = [];
  g.catchChance = (d) => (d <= 1.65 ? 1 : 0);
  const o = setCatch(i),
    press = presser(o.when);
  for (let f = 0; f < 200 && out.length < n; f++) {
    g.keys = o.run ? W : {};
    const p = press();
    g.frame(1 / 60);
    if (g.catchDist({ a, sim: k.ball.position }) < near || p) {
      const s = a.meet || M.soon;
      out.push(
        `${f}${p ? '*' : ''} d${k.sim ? g.catchDist(k).toFixed(2) : '-'} ${k.st} rw${M.reachW.toFixed(2)} L${palm(a, 'L').distanceTo(k.ball.position).toFixed(2)} R${palm(a, 'R').distanceTo(k.ball.position).toFixed(2)} slide ${M.slide.map((q) => q.toFixed(2))} ${s ? `${a.meet ? 'MEET' : 'soon'} ${s.hand} left${s.left.toFixed(3)} flat${s.flat.toFixed(2)} at ${M.meetAt().map((q) => q.toFixed(2))}` : ''}`,
      );
    }
  }
  g.keys = {};
  g.catchChance = keep;
  return out;
}
/** the same in the background, for more catches than one script may take: read window.catchOut when window.catchDone */
export async function catchJob(from = 0, n = 78) {
  const out = (window.catchOut = []);
  window.catchDone = false;
  for (let i = from; i < from + n; i++) {
    out.push(...catches(i, 1));
    await new Promise((r) => setTimeout(r));
  }
  window.catchDone = true;
  const by = (f) => catchSum(out.filter(f));
  window.catchAll = {
    all: catchSum(out),
    early: by((r) => r.when === 'early'),
    time: by((r) => r.when === 'time'),
    late: by((r) => r.when === 'late'),
    standing: by((r) => !r.run),
    running: by((r) => r.run),
  };
}
/** how a run is made up: steps a second, share of time with a foot down, length of a step, how much hips go up and down */
export function gait(id = 'you', sec = 1.2) {
  const g = G(),
    k = kid(id),
    a = k.a;
  quiet(LANE, Math.PI / 2);
  step(0.7, () => (g.keys = W));
  let down = 0,
    low = 0,
    lands = 0,
    lo = 9,
    hi = 0,
    d = 0;
  const was = { L: 0, R: 0 },
    p0 = a.pos.clone(),
    N = Math.round(sec * 60);
  for (let i = 0; i < N; i++) {
    g.keys = W;
    p0.copy(a.pos);
    a.mover.drop > 0.01 && low++;
    g.frame(1 / 60);
    d += Math.min(0.2, a.pos.distanceTo(p0));
    const F = a.mover.foot,
      o = ['L', 'R'].map((s) => F[s].st === 'plant');
    down += o[0] || o[1];
    ['L', 'R'].forEach((s, j) => (o[j] && !was[s] && lands++, (was[s] = o[j])));
    const h = a.B.hips.position.y;
    (lo = Math.min(lo, h)), (hi = Math.max(hi, h));
  }
  g.keys = {};
  return {
    speed: +(d / sec).toFixed(1),
    steps: +(lands / sec).toFixed(2),
    down: +(down / N).toFixed(2),
    step: +(d / lands).toFixed(2),
    bob: +(hi - lo).toFixed(3),
    sunk: +(low / N).toFixed(2),
  };
}
// ---------- climbing: looks for places to hang, climb and run up, and films each ----------
export function spots(box = [-14, 14, -9, 8]) {
  const g = G(),
    out = { hang: [], climb: [], wall: [] };
  for (let x = box[0]; x <= box[1]; x += 0.7)
    for (let z = box[2]; z <= box[3]; z += 0.7)
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const y = g.phys.ground(x, 1.5, z, g.phys.now, 'crew'),
          w = g.findWall(x, y, z, dx, dz, 0.78, 0.4, 1.4);
        if (!w || y < -1 || y > 1) continue;
        if (g.isSlowClimbable(w.s, w.p)) out.climb.push([x, y, z, dx, dz, w.s, w.p]);
        else out.wall.push([x, y, z, dx, dz, w.s]);
        for (const up of [1, 1.6, 2.2]) {
          const H = g.findHandhold(x, y + up, z, dx, dz, y + up + 1.2, y + up + 2.1, 0.88);
          if (H && H.topY - y > 2) {
            out.hang.push([x, y + up, z, dx, dz, H]);
            break;
          }
        }
      }
  return out;
}
/** put the player on one of them. keys: what is held */
export function onto(kind, s) {
  const g = G(),
    k = g.you;
  if (k.pk) g.releaseParkour(k);
  quiet([s[0], s[2], s[1]], Math.atan2(s[3], s[4]));
  k.a.pos.set(s[0], s[1], s[2]);
  k.a.vel.set(0, 0, 0);
  k.grip = 1;
  if (kind === 'hang') return g.startHang(k, s[5]);
  const w = g.findWall(s[0], s[1], s[2], s[3], s[4], 0.78, 0.4, 1.4);
  return kind === 'climb' ? g.startSlowClimb(k, w) : g.startWallRun(k, w, 6.2);
}
export async function climbStrips(name, rows, { w = 150, h = 210, dist = 3, n = 14 } = {}) {
  const g = G(),
    c = document.createElement('canvas'),
    x = c.getContext('2d'),
    log = [];
  c.width = n * w;
  c.height = rows.length * h;
  for (const [j, [kind, s, keys, cam, dt, pre]] of rows.entries()) {
    onto(kind, s);
    for (let q = 0; q < (pre || 0); q++) (g.keys = keys), g.frame(1 / 60);
    for (let q = 0; q < n; q++) {
      if (q) for (let f = 0; f < dt; f++) (g.keys = keys), g.frame(1 / 60);
      shot(x, q * w, j * h, w, h, g.you.a, cam, dist, g.you.a.face);
    }
    x.fillStyle = '#ffd23f';
    x.font = '700 12px sans-serif';
    x.fillText(`${kind} ${Object.keys(keys)} ${((dt / 60) * 1000) | 0}ms`, 4, j * h + 12);
    log.push(g.you.pk?.mode || 'off');
    g.keys = {};
    if (g.you.pk) g.releaseParkour(g.you);
  }
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
  await fetch('/shot/' + name, { method: 'POST', body: b });
  return log;
}

/** hand and foot heights while climbing up, to see who moves when */
export function climbLog(s, n = 60) {
  const a = G().you.a,
    o = [];
  onto('climb', s);
  for (let i = 0; i < n; i++) {
    G().keys = W;
    G().frame(1 / 60);
    if (!a.pk?.holds) break;
    if (i % 3 === 0) o.push(['LH', 'RH', 'LF', 'RF'].map((q) => (a.pk.holds[q].p.y - a.pos.y).toFixed(2)).join(' '));
  }
  G().keys = {};
  return o;
}
/** share of frames in which nothing moves by half a millimetre, and the longest such pause */
export function stillness(sec = 6, id = 'you') {
  const a = kid(id).a,
    N = sec * 60;
  let p0,
    still = 0,
    run = 0,
    most = 0;
  for (let i = 0; i < N; i++) {
    G().frame(1 / 60);
    const p = ['handL', 'handR', 'head', 'hips', 'footL', 'footR'].map((b) => a.B[b].getWorldPosition(new V()));
    if (p0 && Math.max(...p.map((q, j) => q.distanceTo(p0[j]))) < 0.0005) still++, (most = Math.max(most, ++run));
    else run = 0;
    p0 = p;
  }
  return { still: Math.round((still / N) * 100) + '%', longest: +(most / 60).toFixed(2) };
}
/** films whatever fn does, through the player's own camera, a picture every `every` frames */
export async function tape(
  name,
  fn,
  { every = 6, cols = 14, w = 170, h = 150, skip = 0, max = 112, crop = 0.55 } = {},
) {
  const g = G(),
    c = document.createElement('canvas'),
    x = c.getContext('2d'),
    f0 = g.frame;
  let n = 0,
    k = 0;
  c.width = cols * w;
  c.height = Math.ceil(max / cols) * h;
  g.frame = function (dt) {
    f0.call(g, dt);
    if (n++ < skip || n % every || k >= max) return;
    g.R.render(0, g.focusBall);
    const s = g.R.r.domElement,
      p = g.you.a.pos.clone();
    p.y += 1;
    p.project(g.R.cam);
    const sh = s.height * crop,
      sw = (sh * w) / h,
      X = Math.max(0, Math.min(s.width - sw, (p.x * 0.5 + 0.5) * s.width - sw / 2)),
      Y = Math.max(0, Math.min(s.height - sh, (0.5 - p.y * 0.5) * s.height - sh * 0.5));
    x.drawImage(s, X, Y, sw, sh, (k % cols) * w, Math.floor(k / cols) * h, w - 1, h - 1);
    k++;
  };
  let r;
  try {
    r = await fn();
  } finally {
    delete g.frame;
  }
  const b = await new Promise((q) => c.toBlob(q, 'image/jpeg', 0.85));
  await fetch('/shot/' + name, { method: 'POST', body: b });
  return [r, n, k];
}
