// Player stats and signature throws: exact, honest, fair.   node assets-src/signature.test.mjs [part] [move,move]
// Parts: moves hard preview memory back stats hand, or nothing for all of them. Each part throws the same throws, whichever ran before it. Dares and balance between the players: players.test.mjs
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Physics } from '../game/js/physics.js';
import { readPlace } from './mapfile.mjs'; // the town people play in
import { Sim } from '../game/js/sim/sim.js';
import { BTN, pack } from '../game/js/sim/input.js';
import { SIGS, sigIndex, setPlayer } from '../game/js/sim/signature.js';
import { k as stat } from '../game/js/sim/stats.js';
import { preview } from '../game/js/sim/preview.js';
import { handOf, speedOf, catchDist, reachOf, leaveHand } from '../game/js/sim/throw.js';
import { BALL } from '../game/js/sim/state.js';
import { share } from '../game/js/sim/share.js';
import { T } from '../game/js/tuning.js';
let bad = 0;
const only = process.argv[2],
  only4 = process.argv[3]?.split(','), // the hard part takes minutes: some moves at a time
  part = (n, f) => {
    seed = 77;
    if (!only || only === n) f();
  },
  ok = (n, v, x = '') => {
    if (!v) bad++;
    console.log((v ? 'ok   ' : 'FAIL ') + n, x);
  };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  len = (b) => Math.hypot(b.vx, b.vy, b.vz);
let seed = 77;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  mix = (a, b) => a + rnd() * (b - a),
  g0 = {};
const place = await readPlace('valparaiso'),
  town = new Physics(place, {}),
  IDS = SIGS.slice(1).map((s) => s.id),
  box = (s, c, h) => ({ t: 'box', s, c, h, r: [0, 0, 0] }),
  Y = new Physics({
    surf: { ground: { mat: 'stone' }, wall: { mat: 'plaster' } },
    seaY: -90,
    col: [box('ground', [0, -1, 0], [40, 1, 40]), box('wall', [0, 6, -8], [40, 7, 1])],
  });
/** one player with a full meter, throwing once. press(i, b, p) says what they do in tick i after that: buttons, or { b, mx, mz, aim } */
function game(o) {
  const ph = o.ph || Y;
  ph.movers.length = 0;
  const s = new Sim(ph, { t0: 5 }),
    [x, y, z] = o.at || [0, 0, 0];
  s.join(0, x, y, z, Math.PI);
  setPlayer(s, 0, { sig: o.sig, stats: o.stats, height: o.height });
  s.give(0, o.ball || {});
  const p = s.players[0],
    b = s.balls[0],
    out = { s, p, b, ev: [], path: [], me: [] },
    aim = o.aim || { x: 1, y: 2.4, z: -7 },
    yaw = o.yaw ?? Math.atan2(aim.x - x, aim.z - z),
    tick = (q) => {
      s.step([pack({ yaw, aim, ...q })]);
      out.ev.push(...s.events.map((e) => ({ ...e })));
    };
  tick({});
  p.meter = 1;
  if (o.arm !== 0) tick({ b: BTN.SIG });
  for (let i = 0; i < (o.wind ?? 34); i++) tick({ b: BTN.THROW | (o.lob ? BTN.LOB : 0) });
  o.before?.(s);
  for (let i = 0; i < 20 && b.mode !== BALL.FLY; i++) tick({});
  for (let i = 0; i < (o.ticks ?? 150); i++) {
    out.path.push([b.x, b.y, b.z, len(b), b.r, b.mode]);
    out.me.push([p.x, p.y, p.z]);
    o.watch?.(i, b, p, s);
    const q = o.press?.(i, b, p) || 0;
    tick(typeof q === 'number' ? { b: q } : q);
  }
  out.types = out.ev.filter((e) => e.type.startsWith('sig')).map((e) => e.type + (e.why ? ':' + e.why : ''));
  out.find = (t) => out.ev.find((e) => e.type === t);
  return out;
}
/** press the button in tick n, or for a volley at the first chance after its first bounce */
const go1 = (id, n) => {
  let did = 0;
  return (i, b, p) =>
    !did && (id === 'volley' ? b.n > 0 && catchDist(p, b) < 1.1 : i === n) ? ((did = 1), BTN.SIG) : 0;
};
const once = (n) => (i) => (i === n ? BTN.SIG : 0);

part('moves', () => {
  console.log('\n-- readying and paying');
  {
    const g = game({ sig: 'steer', arm: 0 });
    ok('a full meter alone changes nothing', !g.types.length && g.p.meter === 1, g.types.join());
    const s = new Sim(Y, { t0: 5 });
    s.join(0, 0, 0, 0, Math.PI);
    setPlayer(s, 0, { sig: 'freeze' });
    s.give(0, {});
    const ev = [],
      go = (b) => (
        s.step([pack({ b, yaw: Math.PI, aim: { x: 0, y: 2, z: -7 } })]), ev.push(...s.events.map((e) => e.type))
      );
    [BTN.SIG, 0].forEach(go);
    ok('not without a full meter', !ev.length && !s.players[0].sigOn);
    s.players[0].meter = 1;
    [BTN.SIG, BTN.SIG, 0, BTN.SIG, 0, BTN.SIG].forEach(go);
    ok(
      'press readies, press again takes it back, holding does nothing',
      ev.join() === 'sigarm,sigoff,sigarm' && s.players[0].meter === 1,
      ev.join(),
    );
    for (const id of IDS) {
      const auto = SIGS[sigIndex(id)].auto,
        never = game({ sig: id, ticks: 500 });
      ok(
        `${id}: the button never pressed`,
        never.p.meter < 1 &&
          !never.p.sigOn &&
          !never.b.sig &&
          never.types.slice(0, 2).join() === 'sigarm,sigthrow' &&
          (auto ? never.types[2] === 'sig' && /^sigend/.test(never.types.at(-1)) : never.types.length === 2),
        never.types.join(' '),
      );
      for (const at of [1000, 12]) {
        // put the ball into their hands, before the move and in the middle of it
        const g = game({
            sig: id,
            ticks: 60,
            press: (i, b, p) =>
              i === at ? BTN.SIG : i === 20 ? (Object.assign(b, reachOf(p), { n: 1 }), BTN.CATCH) : 0,
          }),
          { b, p } = g;
        ok(
          `${id}: caught ${at > 99 ? 'before' : 'in the middle of'} it`,
          !!g.find('catch') && b.r === 0.045 && b.big === 1 && !b.sigR && !b.sig && !p.sigOn && b.mode === BALL.HAND,
          g.types.join(' '),
        );
      }
    }
  }
  {
    // somebody else catches it, in the middle of each move
    let bad = [],
      n = 0;
    for (const id of IDS) {
      Y.movers.length = 0;
      const s = new Sim(Y, { t0: 5 });
      s.also = share;
      s.join(0, 0, 0, 0, Math.PI);
      s.join(1, 3, 0, 0, Math.PI);
      setPlayer(s, 0, { sig: id });
      s.give(0, {});
      const [p, q] = s.players,
        [a, b] = s.balls;
      q.share = 1;
      p.meter = 1;
      const go = (n, x, y = 0) => {
        while (n--) s.step([pack({ b: x, yaw: Math.PI, aim: { x: 0, y: 3, z: -7 } }), pack({ b: y, yaw: Math.PI })]);
      };
      go(1, BTN.SIG);
      go(30, BTN.THROW);
      go(20, 0);
      go(1, BTN.SIG);
      const on = a.sig;
      if (!a.sig && !a.sigR) continue;
      Object.assign(a, reachOf(q));
      go(1, 0, BTN.CATCH);
      go(2, 0);
      if (b.mode !== BALL.HAND) continue;
      n++;
      if (b.sig || b.sigR || b.big !== 1 || b.r !== 0.045 || a.sig || a.mode !== BALL.NONE || p.sigOn)
        bad.push(id + on);
    }
    ok('caught by somebody else: it is an ordinary ball again', n > 8 && !bad.length, `${n} moves ${bad}`);
  }
  {
    const g = game({ sig: 'swap', arm: 0, ticks: 20, before: (s) => (s.players[0].catchBuf = 0.1) });
    ok('an old press does not catch the next ball', g.b.mode === BALL.FLY && !g.find('catch'));
  }
  console.log('\n-- the meter');
  {
    const s = new Sim(Y, { t0: 5 });
    s.join(0, 0, 0, 0, Math.PI);
    setPlayer(s, 0, { sig: 'swap' });
    s.give(0, {});
    let n = 0,
      ready = 0,
      throws = 0;
    for (let t = 0; t < 6000 && !ready; t++) {
      const b = s.balls[0];
      s.step([
        pack({
          b:
            b.mode === BALL.HAND
              ? t % 60 < 40
                ? BTN.THROW
                : 0
              : b.n && b.z > -1.4 && b.y < 2 && t % 14 === 0
                ? BTN.CATCH
                : 0,
          yaw: Math.PI,
          aim: { x: 0.2, y: 1.7, z: -7 },
        }),
      ]);
      for (const e of s.events) {
        if (e.type === 'throw') throws++;
        if (e.type === 'catch') n++;
        if (e.type === 'sigready') ready = 1;
      }
      if (b.mode === BALL.FLY && b.tt > 3) s.give(0, {});
    }
    ok('fills after a handful of catches off a wall', ready && n >= 3 && n <= 9, `${n} catches in ${throws} throws`);
  }

  console.log('\n-- steer');
  {
    const o = { sig: 'steer', wind: 34, ticks: 100 },
      q = game({ ...o, press: once(6) }).path[30],
      end = (mx, mz) => {
        const g = game({ ...o, press: (i) => ({ b: i === 6 ? BTN.SIG : 0, mx: i > 6 ? mx : 0, mz: i > 6 ? mz : 0 }) });
        return { g, at: g.path[30] };
      },
      [R, L, U, D] = [end(1, 0), end(-1, 0), end(0, 1), end(0, -1)];
    ok(
      'right goes right, left goes left',
      R.at[0] > q[0] + 0.5 && L.at[0] < q[0] - 0.5,
      `${(R.at[0] - q[0]).toFixed(2)} and ${(L.at[0] - q[0]).toFixed(2)} m after 0.4 s`,
    );
    ok(
      'up goes up, down goes down',
      U.at[1] > q[1] + 0.4 && D.at[1] < q[1] - 0.4,
      `${(U.at[1] - q[1]).toFixed(2)} and ${(D.at[1] - q[1]).toFixed(2)} m`,
    );
    ok(
      'your feet stay where they are',
      dist(R.g.me[7], R.g.me[90]) < 0.35,
      `${dist(R.g.me[7], R.g.me[90]).toFixed(2)} m`,
    );
    ok('no push, no change', dist(game({ ...o, arm: 0 }).path[30], q) < 1e-9);
    const e = R.g.ev.filter((e) => e.type === 'sig' || e.type === 'sigend');
    ok(
      'it lasts as long as it says',
      Math.abs((e[1].tick - e[0].tick) / 60 - T.sig.steerT) < 0.05,
      `${((e[1].tick - e[0].tick) / 60).toFixed(2)} s`,
    );
  }

  console.log('\n-- swap');
  {
    let done = 0,
      no = 0,
      gone = 0,
      inside = 0,
      stuck = 0;
    for (let k = 0; k < 250; k++) {
      const at = (rnd() * 110) | 0;
      let m = null;
      const g = game({
        ph: town,
        at: [mix(-3, 3), 0, mix(-3, 3)],
        sig: 'swap',
        aim: { x: mix(-9, 10), y: mix(0.2, 7), z: mix(-9, 9) },
        wind: 14 + ((rnd() * 50) | 0),
        ticks: 170,
        press: once(at),
        watch: (i, b, p) => i === at + 1 && (m = [p.x, p.y, p.z]),
      });
      if (!g.find('sig')) {
        if (g.find('signo')) no++;
        else gone++;
        continue;
      }
      done++;
      for (let h = 0.6; h < 1.5; h += 0.2) if (town.near(m[0], m[1] + h, m[2], 5, 'crew', true).d < 0.2) inside++;
      if (g.p.stuck > 0.2) stuck++;
    }
    ok(
      'you land in a free place',
      done > 150 && !inside && !stuck,
      `${done} swaps, ${no} refused for lack of room, ${gone} times the ball was not flying; inside something ${inside}, stuck ${stuck}`,
    );
    let to = 0;
    const g = game({
        sig: 'swap',
        aim: { x: 0.3, y: 3, z: -7 },
        wind: 48,
        ticks: 200,
        press: (i, b, p) =>
          !to && b.n && b.z > 1.2
            ? ((to = i), BTN.SIG)
            : to && i > to + 5 && Math.hypot(b.x - p.x, b.z - p.z) < 1.1 && i % 12 === 0
              ? BTN.CATCH
              : 0,
      }),
      after = g.path[to + 2];
    ok(
      'the ball that got past you comes back at you',
      g.me[to + 2][2] > 1 && after[2] < 0.6 && g.b.mode === BALL.HAND,
      `you are ${g.me[to + 2][2].toFixed(1)} m behind, the ball at ${after[2].toFixed(1)}; ${g.ev.filter((e) => /catch|whiff|fumble/.test(e.type)).map((e) => e.grade || e.type)}`,
    );
  }

  console.log('\n-- freeze');
  {
    const to = { x: 3, y: 1.4, z: -7 },
      g = game({ sig: 'freeze', ticks: 160, press: (i) => ({ b: i === 20 ? BTN.SIG : 0, aim: to }) }),
      still = g.path.filter((q, i) => i > 20 && q[3] === 0).length,
      n = g.ev.slice(g.ev.indexOf(g.find('sigend'))).find((q) => q.type === 'hit');
    ok('it hangs for a second', Math.abs(still - 60 * T.sig.freezeT) < 3, `${still} ticks`);
    ok(
      'then it hits the spot you point at',
      n && Math.hypot(n.e.x - to.x, n.e.y - to.y) < 0.02,
      n && `${(Math.hypot(n.e.x - to.x, n.e.y - to.y) * 100).toFixed(2)} cm off, at ${n.e.v.toFixed(1)} m/s`,
    );
    const early = game({
      sig: 'freeze',
      ticks: 100,
      press: (i) => ({ b: i === 20 || i === 35 ? BTN.SIG : 0, aim: to }),
    });
    ok(
      'a second press lets it go sooner',
      early.types.at(-1) === 'sigend:press' && early.path.filter((q, i) => i > 20 && q[3] === 0).length < 18,
    );
  }

  console.log('\n-- giant');
  {
    const g = game({ sig: 'giant', ticks: 260 }),
      big = Math.max(...g.path.map((q) => q[4])),
      hits = g.ev.filter((e) => e.type === 'hit' && e.e.v > 0.8),
      end = g.find('sigend');
    ok('three times the size', Math.abs(big / 0.045 - T.sig.giantBig) < 1e-6, `${(big * 100).toFixed(1)} cm radius`);
    ok(
      'for two bounces, then its own size again',
      end?.why === 'bounces' && hits.filter((h) => h.tick < end.tick - 5).length === 2 && g.b.r === 0.045,
      g.types.join(' '),
    );
    const a = game({ sig: 'giant', arm: 0 }),
      n = g.ev.find((e) => e.type === 'hit').tick - g.find('throw').tick - 3;
    ok(
      'it flies as it did before',
      dist(a.path[n], g.path[n]) < 1e-6,
      `${(dist(a.path[n], g.path[n]) * 100).toFixed(4)} cm apart just before the wall`,
    );
  }

  console.log('\n-- zip');
  {
    let done = 0,
      hit = 0,
      late = 0,
      inside = 0,
      stuck = 0,
      far = 0,
      time = 0;
    for (let k = 0; k < 160; k++) {
      const at = 12 + ((rnd() * 70) | 0),
        g = game({
          ph: town,
          at: [mix(-3, 3), 0, mix(-3, 3)],
          sig: 'zip',
          aim: { x: mix(-9, 10), y: mix(0.2, 7), z: mix(-9, 9) },
          wind: 14 + ((rnd() * 50) | 0),
          ticks: 200,
          press: once(at),
          watch(i, b, p, s) {
            if (b.sig)
              for (let h = 0.6; h < 1.5; h += 0.3)
                if (town.near(p.x, p.y + h, p.z, 5, 'crew', true).d < 0.12 && town.hit.s !== 'wire') inside++; // brushing a wire is allowed
            const e = s.events.find((e) => e.type === 'sigend');
            if (e?.why === 'done') far = Math.max(far, catchDist(p, b));
          },
        }),
        e = g.find('sigend'),
        s = g.find('sig');
      if (!e) continue;
      time = Math.max(time, (e.tick - s.tick) / 60);
      if (e.why === 'done') done++;
      else if (e.why === 'hit') hit++;
      else late++;
      if (g.p.stuck > 0.2) stuck++;
    }
    ok(
      'you get to the ball',
      done > 70 && !inside && !stuck && far < T.catch.reach * 0.8, // at your feet still counts, if you can pick it up
      `there ${done}, something in the way ${hit}, out of time ${late}; the ball then ${far.toFixed(2)} m from the hands at most; longest ${time.toFixed(2)} s; inside something ${inside}, stuck ${stuck}`,
    );
  }

  console.log('\n-- pinball');
  {
    const marks = [
      { x: -3, y: 2, z: -7 },
      { x: 2.5, y: 0, z: -3 },
      { x: 3, y: 3.5, z: -7 },
    ];
    let n = 0;
    const s = new Sim(Y, { t0: 5 }),
      ev = [],
      go = (b, aim = marks[2]) => (
        s.step([pack({ b, yaw: Math.PI, aim })]), ev.push(...s.events.map((e) => ({ ...e })))
      );
    s.join(0, 0, 0, 0, Math.PI);
    setPlayer(s, 0, { sig: 'pinball' });
    s.give(0, {});
    s.players[0].meter = 1;
    go(BTN.SIG);
    for (const m of [marks[2], ...marks]) {
      go(BTN.ABILITY, m);
      go(0, m);
    }
    // four marks: the fourth took the place of the first
    const got = [0, 1, 2].map((q) => ({
      x: s.balls[0]['k' + q * 3],
      y: s.balls[0]['k' + (q * 3 + 1)],
      z: s.balls[0]['k' + (q * 3 + 2)],
    }));
    for (let t = 0; t < 30; t++) go(BTN.THROW, { x: 0, y: 0.1, z: -4 });
    for (let t = 0; t < 300; t++) go(0, { x: 0, y: 0.1, z: -4 });
    const turns = ev.filter((e) => e.type === 'sigturn'),
      off = turns.map((q) => {
        const h = ev.slice(ev.indexOf(q) + 1).filter((e) => e.type === 'hit' && e.tick > q.tick + 3)[0];
        return h ? Math.hypot(h.e.x - q.x, h.e.y - q.y, h.e.z - q.z) : 9;
      });
    ok(
      'marks up to three',
      ev.filter((e) => e.type === 'sigmark').length === 4 &&
        s.balls[0].kn === 3 &&
        Math.abs(got[0].x - marks[2].x) < 0.01,
      ev
        .filter((e) => e.type === 'sigmark')
        .map((e) => e.n)
        .join(),
    );
    ok(
      'three bounces go to the marks',
      turns.length === 3 && off.every((d) => d < 0.2),
      off.map((d) => (d * 100).toFixed(0) + ' cm').join(', ') + ' off',
    );
    void n;
  }

  console.log('\n-- volley');
  {
    const to = { x: -3, y: 3, z: -7 },
      press = go1('volley'),
      g = game({
        sig: 'volley',
        aim: { x: 0, y: 1.7, z: -7 },
        wind: 40,
        ticks: 200,
        press: (i, b, p) => ({ b: press(i, b, p), aim: to }),
      }),
      h = g.ev.slice(g.ev.indexOf(g.find('sig'))).find((e) => e.type === 'hit');
    ok(
      'it goes where you aim',
      h && Math.hypot(h.e.x - to.x, h.e.y - to.y) < 0.03,
      h &&
        `${(Math.hypot(h.e.x - to.x, h.e.y - to.y) * 100).toFixed(1)} cm off, at ${h.e.v.toFixed(0)} m/s; ${g.types.join(' ')}`,
    );
    ok('not from far away', game({ sig: 'volley', press: once(14), ticks: 30 }).types.at(-1) === 'signo:far');
  }

  console.log('\n-- corner');
  {
    const way = (to) => {
        const v = [];
        const g = game({
          sig: 'corner',
          ticks: 40,
          aim: { x: 0, y: 3, z: -7 },
          press: (i) => ({ b: i === 8 ? BTN.SIG : 0, aim: to }),
          watch: (i, b) => (i === 8 || i === 9) && v.push([b.vx, b.vy, b.vz]),
        });
        return { g, v };
      },
      R = way({ x: 6, y: 1, z: -2 }),
      L = way({ x: -6, y: 1, z: -2 }),
      [a, z] = R.v,
      flat = (q) => Math.hypot(q[0], q[2]),
      cos = (a[0] * z[0] + a[2] * z[2]) / flat(a) / flat(z);
    ok(
      'a right angle, as fast as before',
      Math.abs(cos) < 0.02 && Math.abs(flat(z) - flat(a)) < 0.2 && R.g.types.at(-1) === 'sigend:done',
      `cos ${cos.toFixed(3)}, ${flat(a).toFixed(2)} then ${flat(z).toFixed(2)} m/s; ${R.g.types.join(' ')}`,
    );
    ok(
      'to the side you point at',
      R.v[1][0] > 1 && L.v[1][0] < -1,
      `${R.v[1][0].toFixed(1)} and ${L.v[1][0].toFixed(1)}`,
    );
    const up = game({ sig: 'corner', aim: { x: 0, y: 40, z: -0.5 }, ticks: 30, press: once(8) });
    ok('not straight up or down', up.types.at(-1) === 'signo:slow', up.types.join(' '));
  }

  console.log('\n-- echo');
  {
    // before any bounce: a floor, met from above
    const v = [],
      g = game({
        sig: 'echo',
        aim: { x: 0, y: 1.6, z: -7 },
        ticks: 60,
        press: once(12),
        watch: (i, b) => (i === 12 || i === 13) && v.push(b.vy),
      });
    ok(
      'before any bounce it comes off a floor that is not there',
      v[1] > 1 &&
        g.types.at(-1) === 'sigend:done' &&
        !g.ev.some((e) => e.type === 'hit' && e.tick < g.find('sig').tick),
      `${v[0].toFixed(1)} then ${v[1].toFixed(1)} m/s up`,
    );
    // after the wall: the wall again, met from the other side, so it goes back to it
    let at = 0;
    const w = [],
      h = game({
        sig: 'echo',
        ticks: 200,
        press: (i, b) => (!at && b.n === 1 && b.z > -6 ? ((at = i), BTN.SIG) : 0),
        watch: (i, b) => (w[i] = b.vz),
      }),
      walls = h.ev.filter((e) => e.type === 'hit' && e.e.s === 'wall').length;
    ok(
      'after a wall it goes back to the wall',
      w[at] > 0 && w[at + 1] < 0 && walls === 2,
      `${w[at]?.toFixed(1)} then ${w[at + 1]?.toFixed(1)} m/s, ${walls} hits on the wall`,
    );
  }

  console.log('\n-- roller');
  {
    const g = game({ sig: 'roller', aim: { x: 0.5, y: 0.6, z: -7 }, ticks: 260 }),
      on = g.path.filter((q) => Math.abs(q[2] + 7 - 0.045) < 0.002 || Math.abs(q[1] - 0.045) < 0.002).length,
      top = Math.max(...g.path.map((q) => q[1]));
    ok('up the wall it hit', top > 4 && on > 40, `${top.toFixed(1)} m high, ${on} ticks on it`);
    ok(
      'out of speed it drops, back towards you',
      g.types.at(-1) === 'sigend:slow' && Math.abs(g.path.at(-1)[2]) < 6.5,
      `${g.types.at(-1)}, then ${Math.abs(g.path.at(-1)[2]).toFixed(1)} m from you`,
    );
    const f = game({ sig: 'roller', aim: { x: 0, y: 0, z: -4 }, ticks: 260 });
    ok(
      'over the ground, then up the wall',
      Math.max(...f.path.map((q) => q[1])) > 2 && f.types.join().includes('sigend:slow'),
      `${Math.max(...f.path.map((q) => q[1])).toFixed(1)} m high`,
    );
  }

  console.log('\n-- bubble');
  {
    const long = game({ sig: 'bubble', press: once(15), ticks: 200 }),
      y0 = long.path[17][1],
      top = Math.max(...long.path.map((q) => q[1])),
      s = game({ sig: 'bubble', press: (i) => (i === 15 || i === 60 ? BTN.SIG : 0), ticks: 200 }),
      a = s.path[62],
      z = s.path.find((q, i) => i > 62 && q[1] < 0.2);
    ok(
      'straight up for two seconds',
      Math.abs(top - y0 - T.sig.bubbleT * T.sig.bubbleV) < 0.1 && long.types.at(-1) === 'sigend:time',
      `${(top - y0).toFixed(2)} m`,
    );
    ok('pop: straight down', z && Math.hypot(z[0] - a[0], z[2] - a[2]) < 1e-6 && s.types.at(-1) === 'sigend:press');
  }

  console.log('\n-- wall');
  {
    let n = 0,
      far = 0,
      sum = 0;
    for (let k = 0; k < 60; k++) {
      const to = { x: mix(-6, 6), y: mix(0.5, 4), z: mix(-6.9, 4) },
        at = 10 + ((rnd() * 14) | 0);
      let v = null;
      const g = game({
        sig: 'wall',
        aim: { x: mix(-2, 2), y: 3, z: -7 },
        ticks: 80,
        press: (i) => ({ b: i === at ? BTN.SIG : 0, aim: to }),
        watch: (i, b, p, s) =>
          s.events.some((e) => e.type === 'sigend' && e.why === 'bounces') && (v = [b.vx, b.vy, b.vz, b.x, b.y, b.z]),
      });
      if (!v) continue;
      n++;
      const l = Math.hypot(v[0], v[1], v[2]),
        d = [to.x - v[3], to.y - v[4], to.z - v[5]],
        c = Math.acos(Math.min(1, (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l / Math.hypot(...d))) * 57.3;
      sum += c;
      far = Math.max(far, c);
      void g;
    }
    ok(
      'it leaves towards where you aim',
      n > 40 && sum / n < 25,
      `${n} of 60 bounced off it; ${(sum / n).toFixed(0)} degrees off on average, ${far.toFixed(0)} at most`,
    );
  }

  console.log('\n-- portal');
  {
    let n = 0,
      off = 0,
      turn = 0,
      slow = 0,
      no = {},
      inside = 0,
      hits = 0,
      lost = 0,
      binned = 0;
    const bins = town.cols.filter((c) => c.t === 'cup');
    for (let k = 0; k < 220; k++) {
      const c = bins[k % bins.length],
        at = 8 + ((rnd() * 40) | 0),
        me = [mix(-3, 3), 0, mix(-3, 3)],
        yaw = mix(0, 6.283),
        up = mix(-0.8, 0.9),
        d = [Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up)],
        far = town.ray(me[0], 1.6, me[2], ...d, 60, 5),
        to =
          k % 11 === 10
            ? { x: c.x + mix(-0.2, 0.2), y: c.y + mix(-c.hy, c.hy), z: c.z + mix(-0.2, 0.2) } // straight into a bin
            : { x: me[0] + d[0] * far, y: 1.6 + d[1] * far, z: me[2] + d[2] * far }; // where a line of sight ends
      let was = 0,
        waits = 0;
      const g = game({
          ph: town,
          at: me,
          sig: 'portal',
          aim: { x: mix(-5, 8), y: mix(0.4, 5), z: -7 },
          ticks: 70,
          press: (i) => ({ b: i === at ? BTN.SIG : 0, aim: to }),
          watch(i, b) {
            if (i === at) was = len(b);
            if (i === at + 1) waits = b.sigR;
          },
        }),
        e = g.find('sig');
      if (!e) {
        const w = g.find('signo')?.why;
        no[w] = (no[w] || 0) + 1;
        if (w && !waits) lost++;
        continue;
      }
      n++;
      const h = town.near(e.tx, e.ty, e.tz, 5, 'crew', true);
      if (h.d < 0.045) inside++;
      off = Math.max(off, h.d - 0.045);
      turn = Math.max(turn, 1 - (h.nx * e.nx + h.ny * e.ny + h.nz * e.nz));
      slow = Math.max(slow, Math.abs(e.v - was));
      if (bins.some((c) => Math.hypot(e.tx - c.x, e.tz - c.z) < c.rad && Math.abs(e.ty - c.y) < c.hy)) binned++;
      // coming out is not a bounce off that spot. In a narrow gap it may well hit what is across from it at once
      const first = g.ev.find((q) => q.type === 'hit' && q.tick === e.tick)?.e.n;
      if (first && first[0] * e.nx + first[1] * e.ny + first[2] * e.nz > 0.9) hits++;
    }
    ok(
      'out at the spot, straight away from it, as fast as before',
      n > 60 && off < 0.03 && turn < 0.02 && slow < 0.01 && !inside && !hits && !binned,
      `${n} times; ${(off * 100).toFixed(1)} cm from the surface at most, inside something ${inside}, in a bin ${binned}, turned ${turn.toFixed(3)}, faster by ${slow.toFixed(3)}, counted as a hit ${hits}`,
    );
    ok('refused, it goes on waiting', !lost, JSON.stringify(no));
    const g = game({
        sig: 'portal',
        ticks: 40,
        press: (i) => ({ b: i === 12 ? BTN.SIG : 0, aim: { x: 0, y: 2, z: -7 } }),
      }),
      e = g.find('sig');
    ok(
      'coming out of the wall is not a hit on the wall',
      e && !g.ev.some((q) => q.type === 'hit' && q.e.s === 'wall'),
      `it comes back at ${e?.v.toFixed(1)} m/s`,
    );
  }

  console.log('\n-- anchor');
  {
    const o = { sig: 'anchor', aim: { x: 0, y: 3, z: -7 } },
      g = game({ ...o, ticks: 260, press: once(10) }),
      e = g.find('sig'),
      end = g.find('sigend'),
      on = g.path.slice(12, 52),
      l = on.map((q) => dist(q, [e.tx, e.ty, e.tz])),
      v = on.map((q) => q[3]);
    ok(
      'round the point above it, as fast as before',
      Math.max(...l) - Math.min(...l) < 1e-6 && Math.max(...v) - Math.min(...v) < 1e-6 && l[0] <= T.sig.ropeL + 1e-6,
      `${l[0].toFixed(2)} m of rope, ${v[0].toFixed(1)} m/s`,
    );
    ok(
      'two and a half seconds',
      end?.why === 'time' && Math.abs((end.tick - e.tick) / 60 - T.sig.ropeT) < 0.05,
      `${end?.why}, ${((end?.tick - e.tick) / 60).toFixed(2)} s`,
    );
    const s = game({ ...o, ticks: 100, press: (i) => (i === 10 || i === 26 ? BTN.SIG : 0) });
    ok(
      'press again: it flies on the way it was going',
      s.types.at(-1) === 'sigend:press' && Math.abs(s.path[27][3] - s.path[25][3]) < 0.4,
      s.types.at(-1),
    );
    const near = game({ ...o, ticks: 200, press: once(30) }),
      a = near.find('sig')?.tick,
      z = near.find('sigend')?.tick,
      hits = near.ev.filter((q) => q.type === 'hit' && q.tick > a && q.tick < z);
    ok(
      'it bounces off what it swings into',
      hits.length > 0,
      `${hits.length} bounces on the rope, ${near.types.at(-1)}`,
    );
  }

  console.log('\n-- rewind');
  {
    let n = 0,
      off = 0,
      home = 0,
      jump = 0;
    for (let k = 0; k < 60; k++) {
      const at = 20 + ((rnd() * 150) | 0),
        g = game({
          ph: town,
          ball: { kind: k % 9 },
          at: [mix(-2, 2), 0, mix(-1, 2)],
          sig: 'rewind',
          aim: { x: mix(-5, 8), y: mix(0.4, 5), z: -7 },
          ticks: 330,
          press: once(at),
        });
      if (!g.find('sig')) continue;
      n++;
      if (g.b.mode === BALL.HAND) home++;
      const back = g.path.slice(at + 2).filter((q) => q[5] === BALL.FLY),
        came = g.path.slice(0, at + 2);
      for (let i = 0; i < back.length; i++) {
        if (dist(back[i], g.me[at]) > 2.5) off = Math.max(off, Math.min(...came.map((c) => dist(c, back[i]))));
        if (i) jump = Math.max(jump, dist(back[i], back[i - 1]));
      }
    }
    ok(
      'back the way it came, into the hand',
      n > 50 && home === n && off < 0.6 && jump < 1.1,
      `${home} of ${n} came home; at most ${(off * 100).toFixed(0)} cm beside the way it came (two bounces out of it included), longest step ${(jump * 100).toFixed(0)} cm`,
    );
  }

  console.log('\n-- ghost');
  {
    const g = game({ sig: 'ghost', aim: { x: 0, y: 2, z: -7 }, wind: 40, ticks: 120 });
    ok(
      'through a wall two metres thick',
      Math.min(...g.path.map((q) => q[2])) < -9.1 && g.types.at(-1) === 'sigend:done',
      g.types.join(' '),
    );
    let on = 0,
      shut = 0;
    for (let k = 0; k < 150; k++) {
      const q = game({
        ph: town,
        at: [mix(-2, 2), 0, mix(-1, 2)],
        sig: 'ghost',
        aim: { x: mix(-9, 9), y: mix(0.4, 7), z: mix(-9, 9) },
        wind: 20 + ((rnd() * 45) | 0),
        ticks: 200,
      });
      if (!q.find('sigturn')) continue;
      on++;
      const { b } = q;
      if (town.ray(b.x, b.y, b.z, 0, -1, 0, 30, 5) >= 30 && b.y > town.seaY) shut++;
    }
    ok(
      'in town it stays in town',
      on > 10 && shut < 9,
      `went through something ${on} of 150 times, ${shut} of them flew off the edge of town`,
    );
  }
});

part('hard', () => {
  console.log('\n-- against a bus, the sea and people, everywhere in town');
  const bus = {
      id: 'bus',
      pose: (t) => ({ x: Math.sin(t * 1.3) * 5, y: 1, z: -3.4, yaw: 0, vx: Math.cos(t * 1.3) * 6.5, vy: 0, vz: 0 }),
      col: [box('bus', [0, 0, 0], [1.4, 1, 0.7])],
    },
    raft = new Physics({ surf: { ground: { mat: 'stone' } }, seaY: -1, col: [box('ground', [0, -1, 0], [2, 1, 2])] });
  for (const id of only4 || IDS) {
    let deep = 0,
      nan = 0,
      on = 0,
      wet = 0,
      met = 0,
      hung = 0,
      person = 0,
      fast = 0;
    for (const [ph, mover, n] of [
      [town, null, 110],
      [Y, bus, 70],
      [raft, null, 25],
    ])
      for (let k = 0; k < n; k++) {
        ph.movers.length = 0;
        if (mover) ph.addMover(mover);
        const s = new Sim(ph, { t0: 5 + k });
        s.join(0, mix(-1.5, 1.5), 0, mix(-1, 1.5), Math.PI);
        setPlayer(s, 0, { sig: id, stats: { arm: 1 + rnd() * 9, spin: 1 + rnd() * 9 } });
        s.give(0, { kind: k % 9, lvl: 1 });
        s.join(1, mix(-1, 1), 0, ph === raft ? -1.5 : -4, 0);
        const p = s.players[0],
          b = s.balls[0],
          somewhere = { x: mix(-7, 7), y: mix(0.2, 6), z: -7 },
          // one in eight straight at the other person, who stands still for it, so that every move meets somebody
          aim = k % 8 === 7 ? { x: s.players[1].x, y: 1, z: s.players[1].z } : somewhere,
          wind = 12 + ((rnd() * 55) | 0),
          // rewind takes the ball home before it meets anybody, unless it is late
          at = 4 + ((rnd() * 70) | 0) + (id === 'rewind' ? 45 : 0);
        let since = -1,
          lit = 0;
        for (let t = 0; t < 600; t++) {
          if (t === 1) p.meter = 1;
          if (b.mode === BALL.FLY && since < 0) since = t;
          s.step([
            pack({
              b:
                t === 2 ||
                (since > 0 && (id === 'volley' ? b.n && catchDist(p, b) < 1.1 && t % 4 === 0 : t === since + at))
                  ? BTN.SIG
                  : t > 3 && t < 4 + wind
                    ? BTN.THROW
                    : 0,
              yaw: Math.PI + Math.sin(t / 30),
              aim: t % 90 < 45 ? aim : { x: -aim.x, y: aim.y, z: -7 },
              mx: Math.sin(t / 9 + k),
              mz: Math.cos(t / 13),
            }),
            pack({ yaw: 0, mx: k % 8 === 7 ? 0 : Math.sin(t / 40) }),
          ]);
          for (const e of s.events) {
            if (e.slot) continue;
            if (e.type === 'sig') {
              on++;
              lit = s.tick;
            }
            if (e.type === 'wet') wet++;
            if (e.type === 'hit' && e.e.s === 'bus') met++;
            if (e.type === 'hit' && e.e.s === 'p1') person++;
          }
          if (t % 5 === 0 && !s.save().every(Number.isFinite)) nan++;
          if (b.mode !== BALL.FLY) continue;
          fast = Math.max(fast, len(b));
          if (b.wet) break;
          const h = ph.near(b.x, b.y, b.z, s.t, b.skip, true);
          if (!h.m && !(id === 'ghost' && b.sigN === 2)) deep = Math.max(deep, b.r - h.d);
        }
        // a move that began just before the end still gets its own time. None is allowed more than ten seconds
        const left = b.sig ? `${id} began ${s.tick - lit} ticks before the end, ${b.sigT.toFixed(2)} s left` : '';
        s.step([]);
        for (let t = 0; t < 600 && b.sig; t++) s.step([]);
        if (b.sig) {
          hung++;
          console.log('     ' + left);
        }
      }
    ok(
      id.padEnd(8),
      !nan && deep < 0.006 && on >= (id === 'volley' ? 25 : 60) && !hung && met && person,
      `on ${on} times, never ended ${hung}; hit the bus ${met}, a person ${person}, the sea ${wet}; at most ${(deep * 1000).toFixed(1)} mm inside something; fastest ${fast.toFixed(0)} m/s`,
    );
  }
});

part('preview', () => {
  console.log('\n-- the preview is the real throw, with every stat at 1, 6 and 10');
  for (const v of [1, 6, 10]) {
    let worst = 0,
      n = 0;
    for (const id of ['none', ...IDS])
      for (let k = 0; k < 14; k++) {
        let q = null;
        const g = game({
          ph: town,
          sig: id,
          arm: id === 'none' ? 0 : 1,
          height: k % 3 ? 1.74 : k % 2 ? 0.85 : 1.05,
          stats: { arm: v, aim: v, hands: v, speed: v, jump: v, spin: v },
          ball: { curve: 1.7, kind: k % 9, lvl: 0.7 },
          at: [mix(-2, 2), 0, mix(-1, 2)],
          aim: { x: mix(-5, 8), y: mix(0.4, 5), z: -7 },
          wind: 15 + ((rnd() * 50) | 0),
          lob: k % 4 === 0,
          ticks: 115,
          before(s) {
            const { aimx: x, aimy: y, aimz: z } = s.players[0];
            g0.ball = { ...s.balls[0] };
            g0.aim = { x, y, z }; // as they point. After the throw it has been moved off the wall, and twice is not the same as once
          },
          watch(i, b, p, s) {
            // from the ball as it was in the hand while winding up, which is what the aim dots are drawn from
            if (!i)
              q = preview(town, {
                ball: g0.ball,
                hand: handOf(p, p.look),
                aim: g0.aim,
                power: b.pow,
                lob: p.lob,
                t: s.t0 + (s.tick - 1) / 60,
                bounces: 99,
                time: 2.1,
                p,
              });
            if (b.mode !== BALL.FLY || !q.points[i + 1]) return;
            worst = Math.max(worst, dist(q.points[i + 1], [b.x, b.y, b.z]));
            n++;
          },
        });
        void g;
      }
    ok(`every stat at ${v}`.padEnd(17), worst < 1e-6, `at most ${(worst * 100).toFixed(6)} cm apart in ${n} ticks`);
  }
  console.log('\n-- once a move is on, the preview from there is what happens');
  for (const id of IDS) {
    let worst = 0,
      n = 0;
    for (let k = 0; k < 40; k++) {
      const at = 5 + ((rnd() * 40) | 0),
        // a magnet ball flies to where you walk, which no preview can know: stand still for that one
        kind = (id === 'steer' || id === 'zip') && k % 9 === 7 ? 0 : k % 9,
        walk = kind === 7 || id === 'rewind' ? 0 : 1,
        press = go1(id, at),
        hold = { mx: walk * mix(-1, 1), mz: walk * mix(-1, 1), aim: { x: mix(-5, 5), y: mix(0.5, 4), z: -7 } },
        on = at + 1 + ((rnd() * 30) | 0);
      let q = null,
        from = 0,
        lit = 0;
      game({
        ph: town,
        sig: id,
        stats: { spin: 1 + (k % 10), arm: 1 + ((k * 3) % 10) },
        ball: { kind, lvl: 1, curve: 2 },
        at: [mix(-2, 2), 0, mix(-1, 2)],
        ticks: 160,
        ...(id === 'volley' ? { aim: { x: mix(-1, 1), y: 1.8, z: -7 }, wind: 42 } : {}),
        watch(i, b, p) {
          if (b.sig && !lit) lit = i;
          if (!q && b.sig && i >= (id === 'volley' || id === 'rewind' ? lit + 1 : on)) {
            q = preview(town, { now: true, ball: b, p, bounces: 99, time: 2 });
            from = i;
          } else if (q && b.mode === BALL.FLY && q.points[i - from]) {
            worst = Math.max(worst, dist(q.points[i - from], [b.x, b.y, b.z]));
            n++;
          }
        },
        press: (i, b, p) => ({ ...hold, b: press(i, b, p) }),
      });
    }
    if (['swap', 'portal', 'corner', 'echo'].includes(id))
      ok(id.padEnd(8), true, 'over within one tick: nothing to show');
    else
      ok(
        id.padEnd(8),
        worst < (id === 'rewind' ? 0.02 : 1e-6) && n > 200,
        `at most ${(worst * 100).toFixed(6)} cm apart in ${n} ticks`,
      );
  }
});

/** 40 throws with each move, the thrower walking and somebody in the way. The sum of every tick of each of them */
function album() {
  const out = [];
  let s0 = 4242;
  const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647,
    m = (a, b) => a + r() * (b - a);
  for (const id of ['none', ...IDS])
    for (let k = 0; k < 40; k++) {
      town.movers.length = 0;
      const s = new Sim(town, { t0: 5 }),
        aim = { x: m(-5, 8), y: m(0.3, 5), z: m(-7, 4) },
        yaw = Math.atan2(aim.x, aim.z),
        wind = 15 + ((r() * 45) | 0),
        at = wind + 12 + ((r() * 70) | 0),
        walk = [m(-1, 1), m(-1, 1)];
      s.join(0, m(-2, 2), 0, m(-1, 2), yaw);
      s.join(1, m(-3, 3), 0, -4, 0);
      setPlayer(s, 0, {
        sig: id,
        height: k % 3 ? 1.74 : 1.05,
        stats: { arm: 1 + (k % 10), aim: 10 - (k % 10), spin: k % 11 },
      });
      s.give(0, { kind: k % 9, lvl: 1, curve: 1.7 });
      let h = 0;
      for (let t = 0; t < 200; t++) {
        if (t === 1) s.players[0].meter = 1;
        const b =
          (id !== 'none' && (t === 2 || t === at || t === at + 25) ? BTN.SIG : 0) |
          (t > 3 && t < 4 + wind ? BTN.THROW : 0) |
          (t > at + 40 && t % 20 === 0 ? BTN.CATCH : 0) |
          (t === at + 10 ? BTN.JUMP | BTN.ABILITY : 0);
        s.step([pack({ b, yaw, aim, mx: walk[0], mz: walk[1] }), pack({ mx: 0.5 })]);
        h = (Math.imul(h, 31) + s.hash()) | 0;
      }
      out.push(h);
    }
  return out;
}
if (only === 'album') {
  console.log(album().join());
  process.exit(0);
}
part('memory', () => {
  console.log('\n-- the same throws on a fresh computer, and on one that has played for an hour');
  const fresh = execFileSync(process.execPath, [process.argv[1], 'album'], { encoding: 'utf8' }).trim().split(','),
    first = album().map(String);
  // an hour of ticks: everybody at once, all moves, abilities, stats, heights, walking and jumping about, with previews in between
  let ticks = 0;
  for (let g = 0; ticks < 216000; g++) {
    town.movers.length = 0;
    const s = new Sim(town, { t0: 5 + g });
    for (let i = 0; i < 4; i++) {
      s.join(i, mix(-4, 4), 0, mix(-3, 3), mix(0, 6));
      setPlayer(s, i, {
        sig: IDS[(g + i) % IDS.length],
        height: mix(0.8, 1.9),
        stats: {
          arm: mix(1, 10),
          aim: mix(1, 10),
          hands: mix(1, 10),
          speed: mix(1, 10),
          jump: mix(1, 10),
          spin: mix(1, 10),
        },
      });
      s.give(i, { kind: (g + i) % 9, lvl: rnd(), r: mix(0.05, 0.09) });
    }
    const aim = { x: mix(-7, 7), y: mix(0, 6), z: mix(-7, 7) };
    for (let t = 0; t < 1800; t++, ticks++) {
      const u = t % 180;
      if (!u)
        for (let i = 0; i < 4; i++) {
          s.players[i].meter = 1;
          if (s.balls[i].mode !== BALL.HAND) s.give(i, {});
        }
      s.step(
        [0, 1, 2, 3].map((i) =>
          pack({
            b:
              (u === 2 || u === 60 + i * 9 ? BTN.SIG : 0) |
              (u > 4 && u < 40 + i ? BTN.THROW : 0) |
              (u % 37 === 36 ? BTN.JUMP : 0),
            yaw: t / 50 + i,
            aim,
            mx: Math.sin(t / 40 + i),
            mz: Math.cos(t / 60),
          }),
        ),
      );
      if (u === 50) {
        const b = s.balls[0],
          p = s.players[0];
        if (b.mode === BALL.FLY) preview(town, { now: true, ball: b, p, time: 1 });
      }
    }
  }
  const later = album().map(String),
    names = ['none', ...IDS],
    off = (l) => l.flatMap((h, n) => (h === fresh[n] ? [] : [names[(n / 40) | 0]]));
  ok(
    'second time round in the same game',
    fresh.length === names.length * 40 && !off(first).length,
    `${first.length} throws ${off(first)}`,
  );
  ok(
    'after an hour of other throws',
    !off(later).length,
    `${(ticks / 3600).toFixed(0)} minutes, 4 players ${off(later)}`,
  );
});

part('back', () => {
  console.log('\n-- going back 12 ticks and on again, everybody with a signature throw');
  T.sig.volleyMore = 9; // so that there are enough of them
  const N = 1800,
    ROUND = 200,
    start = () => {
      const s = new Sim(new Physics(place, {}), { t0: 5 });
      for (let i = 0; i < 8; i++) s.join(i, -3 + i * 0.9, 0, i % 2, Math.PI);
      return s;
    },
    turn = (s, i) => {
      if (s.tick % ROUND === 0)
        for (const p of s.players) {
          // the moves go round, so that everybody has had each of them
          setPlayer(s, p.slot, {
            sig: IDS[(p.slot + (s.tick / ROUND) * 8) % IDS.length],
            height: p.slot === 3 ? 1.05 : 1.74,
            stats: { arm: 1 + p.slot, aim: 10 - p.slot, hands: 2 + p.slot, speed: 6, jump: 4, spin: 3 + (p.slot % 5) },
          });
          p.meter = 1;
          s.give(p.slot, { kind: (p.slot + s.tick / ROUND) % 9, lvl: 1 });
          p.wind = p.thr = 0;
        }
      s.step(i);
    },
    tape = Array.from({ length: N }, (_, t) =>
      Array.from({ length: 8 }, (_, i) => {
        const u = t % ROUND;
        return pack({
          b:
            (u === 2 || u === 56 + i || u === 72 + i * 2 || u === 110 + i ? BTN.SIG : 0) |
            (u > 4 && u < 34 + i * 2 ? BTN.THROW : 0) |
            (u > 120 && rnd() < 0.1 ? BTN.CATCH : 0) |
            (rnd() < 0.05 ? BTN.ABILITY : 0) |
            (u > 60 && rnd() < 0.02 ? BTN.JUMP : 0),
          mx: Math.sin(t / 40 + i),
          mz: Math.cos(t / 55 + i),
          yaw: Math.PI + Math.sin(t / 60 + i),
          aim: { x: 6 * Math.sin(t / 70 + i), y: 2, z: -7 },
        });
      }),
    ),
    a = start(),
    sum = [],
    saves = [],
    seen = {},
    cost = [];
  for (let t = 0; t < N; t++) {
    saves.push(a.save());
    const t0 = performance.now();
    turn(a, tape[t]);
    cost.push(performance.now() - t0);
    for (const e of a.events) if (e.type === 'sig') seen[e.id] = (seen[e.id] || 0) + 1;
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
  ok('exact', !wrong, `${wrong} wrong of ${n}`);
  ok(
    'every move was on',
    IDS.every((id) => seen[id] >= 2),
    IDS.map((id) => `${id} ${seen[id] || 0}`).join(', '),
  );
  cost.sort((x, y) => x - y);
  ok('cheap', cost[(N / 10) | 0] < 1.2, `${cost[(N / 10) | 0].toFixed(3)} ms a tick with 8 players`);
});

part('stats', () => {
  console.log('\n-- stats: 6 is the ordinary game, 1 and 10 you can feel');
  ok(
    '6 changes nothing',
    ['arm', 'fine', 'fill', 'reach', 'timing', 'speed', 'jump', 'air', 'spin'].every((n) => stat(6, n) === 1),
  );
  const row = (n, f, unit, d = 2) => {
      const v = [1, 6, 10].map((q) => f({ [n]: q }));
      console.log(`     ${n.padEnd(6)} at 1, 6, 10: ${v.map((x) => x.toFixed(d)).join('  ')} ${unit}`);
      return v;
    },
    up = (v) => v[0] < v[1] && v[1] < v[2],
    pc = (v) => `${((v[0] / v[1] - 1) * 100).toFixed(0)}% and +${((v[2] / v[1] - 1) * 100).toFixed(0)}%`;
  const arm = row('arm', (st) => game({ stats: st, arm: 0, wind: 90, ticks: 1 }).path[0][3], 'm/s at full power');
  ok('arm throws faster', up(arm) && arm[2] / arm[1] < 1.25 && arm[0] / arm[1] > 0.75, pc(arm));
  // how long you may hold too long before the throw is 1 m/s too fast, in the middle of the meter
  const aim = row(
    'aim',
    ({ aim }) =>
      ((0.01 * T.throw.fill * stat(aim, 'fill')) /
        (speedOf(0.505, 0, { sAim: aim, sArm: 6 }) - speedOf(0.495, 0, { sAim: aim, sArm: 6 }))) *
      1000,
    'ms of holding too long for 1 m/s too fast',
    0,
  );
  ok('aim forgives a late release', up(aim) && aim[2] / aim[1] < 1.5, pc(aim));
  const spin = row(
    'spin',
    (st) =>
      game({ stats: st, arm: 0, aim: { x: 3, y: 2.4, z: -7 }, wind: 40, ticks: 400 }).ev.filter(
        (e) => e.type === 'hit',
      )[2]?.e.x ?? 0,
    'm to the side at the third bounce',
  );
  ok(
    'spin bends it',
    Math.abs(spin[2] - spin[0]) > 0.3,
    `${(Math.abs(spin[2] - spin[0]) * 100).toFixed(0)} cm between 1 and 10`,
  );
});
part('hand', () => {
  console.log('\n-- where the ball leaves the hand');
  // looking along z: ahead is z, and the throwing hand is on the side of -x
  for (const [tall, high] of [
    [1.05, 0.96],
    [0.85, 0.72],
  ]) {
    const at = (back) => handOf({ x: 0, y: 0, z: 0, tall, arm: 1 }, 0, back),
      near = (a, x, y, z) => dist([a.x, a.y, a.z], [x, y, z]) < 1e-9;
    ok(
      `${tall} m: beside the head, on the other side behind the back`,
      near(at(0), -0.19, high, 0.12) && near(at(1), 0.19, high, 0),
      `${at(0).y.toFixed(2)} m up`,
    );
  }
  ok('1.74 m: as ever', handOf({ x: 0, y: 0, z: 0, arm: 1 }, 0, 0).y === 1.62);
  // the aim line in the game starts at leaveHand. So does the ball?
  for (const height of [1.74, 1.05, 0.85]) {
    const worst = [0, 0];
    let wall = 0,
      n = 0;
    for (let k = 0; k < 120; k++) {
      // running on open ground: somebody who bumps into something is not where they were going to be
      const runs = k % 2 && k % 4 ? 1 : 0,
        s = new Sim(runs ? Y : town, { t0: 5 }),
        x = mix(-4, 4),
        z = runs ? 15 : k % 4 ? mix(-2, 3) : -6.55, // every fourth close to a wall, where the arm is short
        yaw = k % 4 ? mix(0, 6.28) : Math.PI + mix(-0.5, 0.5),
        aim = { x: x + Math.sin(yaw) * 6, y: mix(0.4, 4), z: z + Math.cos(yaw) * 6 },
        keep = k % 3 ? 0 : BTN.BACK,
        run = runs ? { mx: 0, mz: mix(0.3, 1) } : {};
      town.movers.length = Y.movers.length = 0;
      s.join(0, x, 0, z, yaw);
      setPlayer(s, 0, { height });
      s.give(0, {});
      const p = s.players[0],
        b = s.balls[0];
      for (let i = 0; i < 40; i++) s.step([pack({ b: BTN.THROW | keep, yaw, aim, ...run })]);
      const h = leaveHand(p, p.look, p.back);
      if (p.arm < 0.99) wall++;
      let out = null;
      for (let i = 0; i < 20 && !out; i++) {
        s.step([pack({ b: keep, yaw, aim, ...run })]);
        if (s.events.some((e) => e.type === 'hit')) break; // it touched the wall within that very tick: no telling where it began
        if (s.events.some((e) => e.type === 'throw')) out = [b.x - b.vx / 60, b.y - b.vy / 60, b.z - b.vz / 60]; // one tick has gone by
      }
      if (!out) continue;
      n++;
      worst[runs] = Math.max(worst[runs], dist(out, [h.x, h.y, h.z]));
    }
    ok(
      `${height} m: the aim line starts where the ball does`,
      n > 100 && worst[0] < 0.01 && worst[1] < 0.03,
      `at most ${worst.map((v) => (v * 100).toFixed(2)).join(' cm standing and ')} cm running, ${n} throws, some behind the back, ${wall} with the arm short at a wall`,
    );
  }
});
console.log(bad ? `\n${bad} WRONG` : '\nSIGNATURE OK');
process.exit(bad ? 1 : 0);
