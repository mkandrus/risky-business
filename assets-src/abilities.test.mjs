// Special balls, catching and stats: exact, honest, and you can feel the difference.   node assets-src/abilities.test.mjs [-v]
import fs from 'node:fs';
import { Physics } from '../game/js/physics.js';
import { readPlace } from './mapfile.mjs'; // the town people play in
import { Sim } from '../game/js/sim/sim.js';
import { BTN, pack, AIM } from '../game/js/sim/input.js';
import { ABILITIES, abilityIndex } from '../game/js/sim/abilities.js';
import { preview } from '../game/js/sim/preview.js';
import { handOf, launchFrom, throwAt, stepBall, fit, catchDist } from '../game/js/sim/throw.js';
import { BALL, BF } from '../game/js/sim/state.js';
import { T } from '../game/js/tuning.js';
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
const cm = (v) => (v * 100).toFixed(3) + ' cm',
  dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
let seed = 21;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  mix = (a, b) => a + rnd() * (b - a);
const place = await readPlace('valparaiso'),
  town = new Physics(place, {}),
  IDS = ABILITIES.map((a) => a.id),
  PRESS = ['feather', 'slam', 'hop', 'sticky'];
const make = (ph, n = 1, spec = () => ({}), at = (i) => [i * 1.5, 0, 1]) => {
  ph.movers.length = 0;
  const s = new Sim(ph, { t0: 5 });
  for (let i = 0; i < n; i++) {
    s.join(i, ...at(i), Math.PI);
    s.give(i, spec(i));
  }
  return s;
};
ok('the eight abilities are here', 'none boomerang sticky feather comet slam hop magnet mirror'.split(' ').every((id, i) => (i ? abilityIndex(id) > 0 : true) && IDS.includes(id)), IDS.join(' '));

// ---- the preview is the truth, for every ability, pressed at any moment ----
for (const id of IDS) {
  let worst = 0,
    hits = 0,
    fired = 0,
    n = 0;
  for (let k = 0; k < 40; k++) {
    const s = make(town, 1, () => ({ kind: abilityIndex(id), lvl: rnd(), curve: 1.6 }), () => [mix(-2, 3), 0, mix(-2, 2)]),
      aim = { x: mix(-6, 9), y: mix(0.4, 5), z: -7 },
      yaw = Math.atan2(aim.x - s.players[0].x, aim.z - s.players[0].z),
      wind = 20 + ((rnd() * 45) | 0),
      lob = rnd() < 0.3 ? BTN.LOB : 0,
      from = 8 + ((rnd() * 50) | 0),
      to = from + (id === 'feather' ? 50 : 2),
      pressed = (i) => PRESS.includes(id) && i >= from && i < to;
    let g = null,
      i = -1;
    for (let t = 0; t < 30 + wind + 170; t++) {
      const b = t < 20 ? 0 : t < 20 + wind ? BTN.THROW | lob : i >= 0 && pressed(i) ? BTN.ABILITY : 0;
      const { aimx: x, aimy: y, aimz: z } = s.players[0],
        at = { x, y, z }; // where they pointed. The throw then moves it to where the ball touches that spot
      s.step([pack({ b, yaw, aim })]);
      if (s.events.some((e) => e.type === 'throw')) {
        // what the preview says, from what the simulation used
        const p = s.players[0];
        g = preview(town, { ball: s.balls[0], hand: handOf(p, p.look), aim: at, power: p.power, lob: p.lob, t: s.t0 + (s.tick - 1) / 60, bounces: 99, time: 2.5, p, press: pressed });
        i = 0;
      }
      if (i < 0) continue;
      i++;
      fired += s.events.filter((e) => e.type === 'ability').length;
      hits += s.events.filter((e) => e.type === 'hit').length;
      const q = g.points[i],
        b0 = s.balls[0];
      if (!q || b0.mode !== BALL.FLY) break;
      worst = Math.max(worst, dist(q, [b0.x, b0.y, b0.z]));
      if (process.argv.includes('-v') && worst > 1e-3 && !process.env.SEEN) (process.env.SEEN = 1), console.log(k, i, q, [b0.x, b0.y, b0.z, b0.vx, b0.vy, b0.vz], g.b.lvl, s.events, s.players[0].arm, s.players[0].aimx, g.aim);
      n++;
    }
  }
  ok(('preview = reality: ' + id).padEnd(30), worst < 1e-4 && hits > 40 && (id === 'none' || fired > 4), `at most ${cm(worst)} apart in ${n} ticks, ${hits} bounces, ability fired ${fired} times`);
}

// ---- going back in time with all of them in the air ----
{
  // Every ROUND ticks each of the eight gets a ball with their own ability, in flight towards the wall in front of them, so all eight
  // are tested whatever the rest of the tape does. In between, everybody plays at random with random balls.
  const ROUND = 150,
    scene = (s) => {
      for (const p of s.players) {
        s.join(p.slot, -3.4 + p.slot * 0.9, 0, -2.6, Math.PI); // all in front of the flat part of the wall
        const b = s.give(p.slot, { kind: p.slot + 1, lvl: 1 });
        launchFrom(b, handOf(p), { x: p.x, y: 2.4, z: -7 }, 0.6, 0, s.t);
      }
    },
    turn = (s, i) => {
      if (s.tick % ROUND === 0) scene(s);
      s.step(i);
      for (const b of s.balls) if (s.players[b.slot].on && (b.wet || b.tt > 2.2)) s.give(b.slot, { kind: 1 + ((b.slot + ((s.tick / 97) | 0) * 3) % 8), lvl: (s.tick % 11) / 10 });
    },
    N = 900,
    start = () => make(new Physics(place, {}), 8, (i) => ({ kind: i + 1, lvl: i / 7 })),
    tape = Array.from({ length: N }, (_, t) =>
      Array.from({ length: 8 }, (_, i) =>
        pack({
          b: ((t + i * 13) % 110 < 38 ? BTN.THROW : 0) | (rnd() < 0.15 ? BTN.ABILITY : 0) | ((t + i * 5) % 70 < 25 ? BTN.ABILITY : 0) | (rnd() < 0.05 ? BTN.CATCH : 0) | (rnd() < 0.02 ? BTN.JUMP : 0),
          // the magnet only works for somebody who stands still
          mx: i + 1 === abilityIndex('magnet') && t % ROUND < 90 ? 0 : Math.sin(t / 40 + i),
          mz: i + 1 === abilityIndex('magnet') && t % ROUND < 90 ? 0 : Math.cos(t / 55 + i),
          yaw: t / 60 + i,
          aim: { x: 6 * Math.sin(t / 70 + i), y: 2, z: -7 },
        }),
      ),
    ),
    a = start(),
    sum = [],
    saves = [],
    seen = {};
  const cost = [];
  for (let t = 0; t < N; t++) {
    saves.push(a.save());
    const t0 = performance.now();
    turn(a, tape[t]);
    cost.push(performance.now() - t0);
    for (const e of a.events)
      if (e.type === 'ability' && e.slot + 1 === e.kind && t % ROUND < 90) (seen[e.id] ||= new Set()).add((t / ROUND) | 0);
    sum.push(a.hash());
  }
  const b = start();
  let wrong = 0,
    n = 0;
  for (let t = 12; t < N; t += 5) {
    b.load(saves[t - 12]);
    for (let k = t - 12; k <= t; k++) turn(b, tape[k]);
    n++;
    if (b.hash() !== sum[t]) wrong++;
  }
  ok('12 ticks back and on again, 8 players', !wrong, `${wrong} wrong of ${n}`);
  const rounds = N / ROUND,
    made = IDS.slice(1).map((id) => [id, seen[id]?.size || 0]);
  ok('all eight abilities worked in every round of it', made.every((m) => m[1] === rounds), `of ${rounds}: ` + made.map((m) => m.join(' ')).join(', '));
  // other programs can only make this look slower, so the fastest tenth is nearest the truth
  const quick = (l) => l.sort((x, y) => x - y)[(l.length / 10) | 0],
    show = [];
  for (let i = 0; i < 150; i++) {
    const t0 = performance.now();
    preview(a.phys, { ball: { ...BF, kind: 1 + (i % 8), lvl: 1 }, hand: { x: 0, y: 1.62, z: 0 }, aim: { x: 2, y: 2, z: -7 }, power: 0.6, t: 5, bounces: 5, time: 3 });
    show.push(performance.now() - t0);
  }
  const ms = quick(cost),
    pv = quick(show);
  ok('cheap', ms < 1.2 && pv < 1.5, `${ms.toFixed(3)} ms a tick with 8 players and their balls; ${pv.toFixed(3)} ms for a 3 second preview`);
  ok('every number stays a number', a.save().every((v) => Number.isFinite(v)));
}

// ---- what each one does, in an empty yard with a wall ----
const box = (s, c, h) => ({ t: 'box', s, c, h, r: [0, 0, 0] }),
  yard = (o = {}) => new Physics({ surf: { ground: { mat: 'stone' }, wall: { mat: 'plaster' }, side: { mat: 'plaster' } }, seaY: -90, col: [box('ground', [0, -1, 0], [40, 1, 40]), box('wall', [0, 6, -8], [40, 7, 1]), ...(o.side ? [box('side', [8, 6, 0], [1, 7, 40])] : [])] });
const Y = yard(),
  say = [],
  /** throw one ball with its thrower standing at the middle. press(i, b) */
  go = (o) => {
    const b = throwAt(o.ph || Y, { ...o.spec }, { x: 0, y: 1.62, z: -0.4 }, o.aim || { x: 1, y: 2.2, z: -7 }, o.power ?? 0.6, o.lob || 0, 0),
      ev = [],
      sim = { emit: (p, type, e) => ev.push({ type, ...e }) },
      p = o.p === undefined ? { slot: 0, x: 0, y: 0, z: 0, yaw: Math.PI, vx: 0, vy: 0, vz: 0 } : o.p,
      out = { b, ev, hits: [], path: [], top: 0 };
    let was = 0;
    for (let i = 0; i < (o.ticks || 150); i++) {
      b.held = o.press?.(i, b) ? 1 : 0;
      if (b.held && !was) ABILITIES[b.kind].use?.(b, sim, p);
      was = b.held;
      stepBall(o.ph || Y, b, 1 / 60, (e) => out.hits.push({ ...e, tt: b.tt }), sim, p);
      out.path.push([b.x, b.y, b.z, Math.hypot(b.vx, b.vy, b.vz)]);
    }
    return out;
  },
  kind = (id, lvl) => ({ kind: abilityIndex(id), lvl });
{
  const plain = go({ spec: {} }),
    side = yard({ side: 1 }),
    R = {};
  for (const l of [0, 1]) {
    // boomerang: off the side wall, which sends a plain ball away
    const o = { ph: side, aim: { x: 7, y: 2.4, z: -4 }, power: 0.75, ticks: 130 },
      from = (r) => Math.min(...r.path.slice(40).map((q) => Math.hypot(q[0], q[2] + 0.4)));
    R['boom' + l] = [from(go({ ...o, spec: {} })), from(go({ ...o, spec: kind('boomerang', l) }))];
    const st = go({ spec: kind('sticky', l) }),
      g = st.ev.find((e) => e.what === 'grab'),
      early = go({ spec: kind('sticky', l), press: (i, b) => b.charge === 1 && b.a3 < 0.35 });
    R['stick' + l] = [st.path.filter((q) => q[3] === 0).length / 60, early.path.filter((q) => q[3] === 0).length / 60, !!g];
    const air = (r) => r.hits.find((e) => e.s === 'ground')?.tt ?? 9;
    R['float' + l] = [air(plain), air(go({ spec: kind('feather', l), press: (i, b) => b.vy < 0 }))];
    const co = go({ spec: kind('comet', l), ticks: 200 });
    R['comet' + l] = co.ev.filter((e) => e.what === 'boost').length + ' boosts, ' + co.hits.slice(0, 4).map((h) => Math.hypot(...h.i).toFixed(1)).join(' > ') + ' m/s';
    const sl = go({ spec: kind('slam', l), power: 0.45, lob: 1, press: (i) => i === 45 }),
      imp = sl.ev.find((e) => e.what === 'impact'),
      hung = sl.ev.find((e) => e.what === 'hang');
    R['slam' + l] = [imp && Math.hypot(imp.x - hung.x, imp.z - hung.z), sl.hits[0].v];
    const hop = (at) => {
      let t = 0;
      const r = go({ spec: kind('hop', l), aim: { x: 1, y: 0.1, z: -4 }, lob: 1, power: 0.5, press: (i, b) => at(b) && (t ||= i, true), ticks: 200 });
      return Math.max(...r.path.slice(t || Math.ceil(r.hits[0].tt * 60) + 1).map((q) => q[1]));
    };
    R['hop' + l] = [hop(() => false), hop((b) => b.vy < -1 && b.vy > -2), hop((b) => b.vy < 0 && b.y < 0.7 && !b.n)];
    const near = (r) => Math.min(...r.path.slice(60).map((q) => Math.hypot(q[0], q[1] - 1.18, q[2]))),
      m = { aim: { x: 0.6, y: 2.6, z: -7 }, power: 0.85, ticks: 140 };
    R['mag' + l] = [near(go({ ...m, spec: {} })), near(go({ ...m, spec: kind('magnet', l) })), near(go({ ...m, spec: kind('magnet', l), p: { slot: 0, x: 0, y: 0, z: 0, yaw: 0, vx: 6, vy: 0, vz: 0 } }))];
    const mi = go({ spec: kind('mirror', l), ticks: 200 });
    R['mirror' + l] = mi.hits.slice(0, 3).map((h, i) => { const out = mi.path[Math.ceil(h.tt * 60)] || [0, 0, 0, 0]; return out[3] / Math.hypot(...h.i); });
  }
  const f = (l) => l.map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join(', ');
  console.log('\n             level 0 | level 1');
  ok('boomerang comes back to where it was thrown', R.boom1[1] < R.boom1[0] - 0.7 && R.boom1[1] < 0.9, `nearest to the spot, plain then boomerang: ${f(R.boom0)} | ${f(R.boom1)} m`);
  ok('sticky waits, and lets go when told', R.stick0[0] < R.stick1[0] && R.stick1[1] < R.stick1[0] && R.stick1[2], `still for: ${f(R.stick0.slice(0, 2))} | ${f(R.stick1.slice(0, 2))} s (left alone, pressed)`);
  ok('feather stays up longer', R.float0[1] > R.float0[0] + 0.15 && R.float1[1] > R.float0[1] + 0.2, `reaches the ground after: ${f(R.float0)} | ${f(R.float1)} s (plain, held)`);
  ok('comet gains, three times', R.comet0.startsWith('3') && R.comet1.startsWith('3'), `${R.comet0} | ${R.comet1}`);
  ok('slam goes straight down', R.slam1[0] < 0.01 && R.slam1[1] > R.slam0[1] && R.slam0[1] > 12, `sideways ${f([R.slam0[0]])} | ${f([R.slam1[0]])} m, hits at ${f([R.slam0[1]])} | ${f([R.slam1[1]])} m/s`);
  ok('hop: later is higher', R.hop0[2] > R.hop0[0] + 0.3 && R.hop1[2] > R.hop1[1] + 0.5 && R.hop1[2] > R.hop0[2], `top afterwards (no press, early, late): ${f(R.hop0)} | ${f(R.hop1)} m`);
  ok('magnet bends to you only if you stand still', R.mag1[1] < R.mag1[0] - 0.2 && R.mag1[1] < R.mag0[1] + 0.01 && R.mag1[2] > R.mag1[1] + 0.1, `passes at (plain, magnet, magnet while running): ${f(R.mag0)} | ${f(R.mag1)} m`);
  ok('mirror: two perfect, then it cracks', Math.abs(R.mirror1[0] - 1) < 0.03 && Math.abs(R.mirror1[1] - 1) < 0.05 && R.mirror1[2] < 0.75, `speed kept at each bounce: ${f(R.mirror0)} | ${f(R.mirror1)}`);
  // no ability closes your hands for you
  let caught = 0;
  for (const id of IDS)
    for (let k = 0; k < 10; k++) {
      const s = make(Y, 1, () => ({ kind: abilityIndex(id), lvl: 1 }), () => [0, 0, 0]);
      for (let t = 0; t < 150; t++) {
        s.step([pack({ b: t < 25 + k * 3 ? BTN.THROW : t % 9 < 4 ? BTN.ABILITY : 0, yaw: Math.PI, aim: { x: 0.3, y: 2.2, z: -7 } })]);
        caught += s.events.filter((e) => e.type === 'catch' && !e.loose).length;
      }
    }
  ok('no ability catches for you', caught === 0, caught + ' catches without pressing');
}

// ---- catching ----
{
  const s = make(Y, 1, () => ({}), () => [0, 0, 0]);
  s.step([]);
  const from = s.save(),
    /** a ball flies past the hands, `side` metres off, at v m/s. Press `at` ticks before (-) or after (+) it is nearest */
    pass = (v, side, at) => {
      s.load(from);
      const p = s.players[0],
        b = s.balls[0],
        near = 40;
      p.yaw = Math.PI;
      Object.assign(b, { mode: BALL.FLY, n: 1, tt: 1, grav: 0, drag: 0, x: side + v * (-near / 60), y: 1.18, z: -0.28, vx: v, vy: 0, vz: 0 });
      let r = 'nothing';
      for (let t = 0; t < 70 && r === 'nothing'; t++) {
        p.yaw = Math.PI;
        b.vy = 0;
        b.y = 1.18 + side;
        b.x = v * ((t - near) / 60);
        s.step([pack({ b: t === near + at ? BTN.CATCH : 0, yaw: Math.PI })]);
        const e = s.events.find((e) => ['catch', 'fumble', 'whiff'].includes(e.type));
        if (e) r = e.type === 'catch' ? `${e.grade} ${e.q.toFixed(2)}` : e.type === 'whiff' ? 'whiff ' + e.why : e.type;
      }
      return r;
    };
  const at = [-16, -12, -8, -5, -2, 0, 2, 5, 8, 12];
  console.log('\npress, in ticks before or after the ball is nearest:');
  console.log('                        ' + at.map((a) => String(a).padStart(13)).join(''));
  const G = {};
  for (const [n, v, side] of [
    ['6 m/s, at the hands', 6, 0],
    ['6 m/s, 60 cm off', 6, 0.6],
    ['12 m/s, at the hands', 12, 0],
    ['12 m/s, 1.2 m off', 12, 1.2],
    ['12 m/s, 2.5 m off', 12, 2.5],
  ])
    console.log('  ' + n.padEnd(22) + (G[n] = at.map((a) => pass(v, side, a))).map((q) => q.padStart(13)).join(''));
  const a = G['6 m/s, at the hands'];
  ok('pressing as it arrives is perfect, early is a snatch, far off is a miss', a[5].startsWith('perfect') && a[2].startsWith('snatched') && G['12 m/s, at the hands'][0] === 'whiff early' && G['12 m/s, at the hands'][9] === 'whiff late');
  ok('the same press gives the same catch', [0, 1, 2].every(() => pass(7.3, 0.31, -3) === pass(7.3, 0.31, -3)));
  let w = [];
  for (const v of [4, 8, 14]) {
    let n = 0;
    for (let k = -30; k < 30; k++) if (/perfect|clean|snatched/.test(pass(v, 0.2, k))) n++;
    w.push(`${v} m/s ${((n / 60) * 1000).toFixed(0)} ms`);
  }
  console.log('  window to catch it at all, passing 20 cm from the hands: ' + w.join(', '));
}

// ---- stats you can feel ----
{
  const mid = { r: 0.045, e: 0.88, ex: 0.6, curve: 1, grav: 1, drag: 1 },
    run = (o) => {
      const r = go({ spec: { ...mid, ...o }, aim: { x: 2, y: 2.4, z: -7 }, power: 0.62, ticks: 260 }),
        wall = r.hits.findIndex((h) => h.s === 'wall'),
        f = r.hits.slice(wall + 1).filter((h) => h.s === 'ground'),
        tick = Math.ceil((f[0]?.tt ?? 0) * 60),
        top = Math.max(0, ...r.path.slice(tick, Math.ceil((f[1]?.tt ?? 4) * 60)).map((q) => q[1]));
      return { land: f[0], next: f[1], top, t: f[0]?.tt };
    },
    show = (r) => `lands ${r.land.x.toFixed(2)}, ${r.land.z.toFixed(2)} after ${r.t.toFixed(2)} s, bounces ${r.top.toFixed(2)} m high, then lands ${r.next.x.toFixed(2)}, ${r.next.z.toFixed(2)}`;
  console.log('\none throw at a wall 7 m away, with one number changed:');
  console.log('  ordinary       ' + show(run({})));
  const F = T.fit;
  for (const [k, lo, hi] of [
    ['grav', F.gravMin, F.gravMax],
    ['drag', 0, F.dragMax],
    ['curve', 0, F.curveMax],
    ['e', 0.78, 0.95],
    ['ex', 0.1, F.exMax],
    ['r', F.rMin, F.rMax],
    ['lop', 0, F.lopMax],
  ]) {
    const a = run({ [k]: lo }),
      b = run({ [k]: hi }),
      d = Math.max(Math.hypot(a.land.x - b.land.x, a.land.z - b.land.z), Math.hypot(a.next.x - b.next.x, a.next.z - b.next.z), Math.abs(a.top - b.top));
    console.log(`  ${k.padEnd(5)} ${String(lo).padEnd(5)}    ${show(a)}\n  ${k.padEnd(5)} ${String(hi).padEnd(5)}    ${show(b)}`);
    ok(`${k} makes a difference you can see`, d > (k === 'r' ? 0.1 : 0.35), `${(d * 100).toFixed(0)} cm`);
  }
  const wild = fit({ r: 9, e: 7, ex: -3, lop: 4, curve: 99, grav: 0, drag: NaN, kind: 77, lvl: 5 });
  ok('silly numbers are kept in bounds', wild.r <= F.rMax && wild.e <= F.eMax && wild.ex === 0 && wild.grav === F.gravMin && wild.drag === 1 && wild.kind === 0 && wild.lvl === 1, JSON.stringify(wild));
  // every ball there is keeps the size its card says: once the smallest came out twice as big
  const { BALLS, TRAITS, specOf } = await import('../game/js/balls/catalogue.js'),
    { BALL_R } = await import('../game/js/sim/state.js'),
    cards = [...TRAITS.map((t) => t.r), ...BALLS.map((q) => specOf({ kind: q.id, trait: 'own' }).r)];
  ok('every ball has the size its card says', cards.length > 60 && cards.every((r) => fit({ r }).r === r), `${cards.length} balls, ${Math.min(...cards) * 200} to ${Math.max(...cards) * 200} cm across`);
  ok('a ball that says nothing has the usual size', fit({}).r === BALL_R);
}

// ---- your arm does not put the ball in a wall ----
{
  const s = make(Y, 1, () => ({}), () => [0, 0, -6.72]); // nose to the wall at z = -7
  let behind = 0,
    n = 0;
  for (let k = 0; k < 20; k++) {
    s.give(0, {});
    for (let t = 0; t < 70; t++) {
      s.step([pack({ b: t < 20 + k ? BTN.THROW : 0, yaw: Math.PI + (k - 10) * 0.12, aim: { x: 0, y: 2.5, z: -7 } })]);
      const b = s.balls[0];
      if (b.mode === BALL.FLY) {
        n++;
        if (b.z < -7 + b.r - 0.003) behind++;
      }
    }
  }
  ok('standing right against a wall, the throw stays on your side', !behind && n > 200, `${behind} of ${n} ticks inside it`);
}
console.log(bad ? `${bad} WRONG` : 'ABILITIES OK');
process.exit(bad ? 1 : 0);
