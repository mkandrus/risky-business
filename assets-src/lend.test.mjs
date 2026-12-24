// HORSE: whoever copies a set shot gets its move and its ball trick (sim/loan.js), and keeps the rest of their own. Is that enough?
//   node assets-src/lend.test.mjs                  the quick part: lending, giving back, the same numbers for everybody, going back in time
//   node assets-src/lend.test.mjs shots 40 out.txt  each of the fourteen really makes 40 shots, in all five places: plain ones, with their move, with
//        ball tricks. The smallest (p14), the tallest (p09) and the left-hander (p11) copy each one. SEEK=p14 BY=p07 (environment): only these.
//        Where a copy is not found it looks again with all the setter's numbers. Found then: the numbers alone are in the way. Still not: it is
//        a hard shot for anybody, or the search is too short. Nothing in the game looks for anything: this is only for us
import fs from 'node:fs';
import { load, person, WHO } from './players.test.mjs';
import { Sim } from '../game/js/sim/sim.js';
import { BALL, PF, BF, EVEN } from '../game/js/sim/state.js';
import { ABILITIES } from '../game/js/sim/abilities.js';
import { SIGS, setPlayer, sigIndex } from '../game/js/sim/signature.js';
import { AIM, BTN, YAW, pack } from '../game/js/sim/input.js';
import { fit } from '../game/js/sim/throw.js';
import { NAMES, lend, numbersOf, tidy, useOf } from '../game/js/sim/loan.js';
import { Range, dice, ENOUGH, shotOf } from './range.mjs';
import { Judge } from '../game/js/shots.js';
const [, , part = 'quick', N = '40', out = ''] = process.argv,
  PEOPLE = Object.keys(WHO).filter((w) => w !== 'six'),
  BY = process.env.BY?.split(',') || PEOPLE,
  SEEK = process.env.SEEK?.split(',') || ['p14', 'p09', 'p11'];
let bad = 0;
const ok = (name, yes, more = '') => {
  if (!yes) bad++;
  console.log(`${yes ? 'ok  ' : 'FAIL'} ${name.padEnd(52)} ${more}`);
};
/** an ordinary ball out of the machine, or one with an ability */
const ballOf = (r, kind = 0) =>
  fit({
    ...BF,
    r: 0.035 + r() * 0.022,
    e: 0.75 + r() * 0.2,
    ex: r() * 0.8,
    curve: r() * 2.5,
    grav: 0.8 + r() * 0.4,
    kind,
    lvl: r(),
  });
const spec = (b) => ({
  r: b.r,
  e: b.e,
  ex: b.ex,
  lop: b.lop,
  curve: b.curve,
  grav: b.grav,
  drag: b.drag,
  kind: b.kind,
  lvl: b.lvl,
});
const seat = (s, slot, who) => setPlayer(s, slot, person(who));

if (part === 'quick') {
  const town = await load('valparaiso', true),
    make = () => {
      town.ph.movers = town.ph.movers.filter((m) => !m.crew);
      const s = new Sim(town.ph, { t0: 5 }),
        r = dice(3);
      s.join(0, 0, 0, 0, 0);
      s.join(1, 2, 0, 1, 0);
      seat(s, 0, 'p06');
      seat(s, 1, 'p14');
      s.give(0, spec(ballOf(r, 4)));
      s.give(1, spec(ballOf(r, 7)));
      s.players[1].meter = 0.43;
      return s;
    };
  let s = make();
  const was = s.save(),
    loan = tidy({ ...numbersOf(s.players[0], s.balls[0]), sig: sigIndex('zip') });
  lend(s, 1, loan);
  const [p, b] = [s.players[1], s.balls[1]];
  ok('a lent player has the lent numbers', NAMES.every((n) => numbersOf(p, b)[n] === loan[n]) && p.meter === 1);
  lend(s, 1, null);
  ok(
    'given back: every number as it was, the meter too',
    s.save().every((v, i) => Object.is(v, was[i])),
  );
  lend(s, 1, { arm: 9 });
  lend(s, 1, { sig: 3, r: 0.08 });
  ok('a second loan takes the place of the first', p.sArm === 4 && p.sig === 3 && b.r === 0.08);
  const mine = ballOf(dice(9), 2);
  s.give(1, spec(mine));
  ok('another ball in the hand: still lent', b.r === 0.08 && b.kind === 2 && b.e === mine.e);
  lend(s, 1, null);
  ok('and theirs once it is given back', b.r === mine.r && p.meter === 0.43 && p.sig === sigIndex('anchor'));
  lend(s, 1, loan);
  seat(s, 1, 'p02');
  ok(
    'somebody else sits down: nothing is left of a loan',
    p.lent === 0 && p.sArm === 4 && p.sSpeed === 8 && b.kind === 2,
  );
  const t = tidy({ arm: 99, sig: 2.4, kind: -3, r: NaN, lvl: Infinity, x: 5, e: '1' });
  ok(
    'nonsense from outside is cut to size',
    t.arm === 10 && t.sig === 2 && t.kind === 0 && !('r' in t) && !('lvl' in t) && !('x' in t) && !('e' in t),
  );
  // lend in the middle of a game, go back to before it, play it again
  const play = (s, from, to, snaps) => {
    for (let k = from; k < to; k++) {
      if (snaps) snaps[k] = s.save();
      if (k === 20) lend(s, 1, loan);
      if (k === 130) lend(s, 1, null);
      const u = k % 100;
      s.step([
        pack({ b: u < 40 ? BTN.THROW : 0, aim: { x: 3, y: 2, z: -7 } }),
        pack({
          b: (u > 5 && u < 45 ? BTN.THROW : 0) | (k === 24 || k === 75 ? BTN.SIG : 0),
          aim: { x: -3, y: 3, z: -7 },
          mx: 0.5,
        }),
      ]);
    }
    return s.hash();
  };
  s = make();
  const snaps = [],
    end = play(s, 0, 240, snaps);
  let wrong = 0;
  for (let k = 0; k < 230; k += 7) {
    s.load(snaps[k]);
    if (play(s, k, 240) !== end) wrong++;
  }
  ok('going back over a loan and on again', !wrong, `${wrong} of 33 wrong`);
  // several people at one computer: the same numbers for everybody, and in a copy turn the move and the trick on top
  s = make();
  const a = s.save();
  for (const k of [0, 1]) lend(s, k, EVEN);
  const n0 = numbersOf(s.players[0], s.balls[0]),
    n1 = numbersOf(s.players[1], s.balls[1]),
    keep = new Set(['tall', 'sig', 'kind']);
  ok(
    'the same numbers for everybody',
    NAMES.every((n) => keep.has(n) || (n0[n] === n1[n] && n0[n] === EVEN[n])),
  );
  ok(
    'height, move and trick stay their own',
    n0.tall !== n1.tall && n0.sig !== n1.sig && n0.kind === 4 && n1.kind === 7,
  );
  const use = useOf({}, { sigR: 5, sig: 0, kind: 0, lvl: 0.7 });
  lend(s, 1, { ...EVEN, ...use });
  const [p1, b1] = [s.players[1], s.balls[1]];
  ok(
    "a copy turn: the setter's move, full meter, no trick",
    p1.sig === 5 && p1.meter === 1 && b1.kind === 0 && b1.lvl === 0.7,
  );
  lend(s, 1, EVEN);
  ok(
    'after it: the same as everybody again, own move and meter',
    p1.sig === sigIndex('anchor') && p1.meter === 0.43 && b1.kind === 7,
  );
  for (const k of [0, 1]) lend(s, k, null);
  ok(
    'after the match: every number as it was',
    s.save().every((v, i) => Object.is(v, a[i])),
  );
}

/** these are for getting to the ball. The others have to come before the last hit that was called, or the shot does not need them */
const CATCHING = new Set(['rewind', 'swap', 'zip', 'boomerang', 'magnet', 'feather', 'bubble', 'sticky', 'hop']);
/** throws somebody really made: the inputs, the state they began in, what was called */
function* made(town, who, what, want, seed) {
  const move = sigIndex(what),
    kind = ABILITIES.findIndex((a) => a.id === what),
    r = dice(seed),
    ids = Object.keys(town.ph.surf).filter(
      (s) =>
        town.ph.surf[s].call && !['juno', 'teo', 'you', 'ground', 'railing', 'steps'].includes(s) && !s.includes('.'),
    ),
    called = (s) => town.ph.surf[s]?.call;
  for (let n = 0, tries = 0; n < want && tries < 3000; tries++) {
    const at = town.spots[(r() * town.spots.length) | 0],
      x = at[0] + (r() - 0.5) * 2,
      z = at[1] + (r() - 0.5) * 2,
      spot = { x, y: town.ph.ground(x, (at[2] || 0) + 1.5, z), z };
    if (!Number.isFinite(spot.y) || town.ph.near(x, spot.y + 0.7, z, 0, 'crew').d < 0.35) continue;
    const ball = ballOf(r, move > 0 ? 0 : kind),
      s0 = { on: 1, sArm: 6, tall: 1.74 };
    const P = person(who),
      me = { ...numbersOf({ ...PF, ...s0 }, ball), ...P.stats, tall: P.height || 1.74, sig: move > 0 ? move : 0 };
    // what would it hit? That is what they call
    for (let k = 0; k < 12; k++) {
      const some = [ids[(r() * ids.length) | 0], ids[(r() * ids.length) | 0]],
        R = new Range(town.ph, { place: town.place, cf: town.cf, spot, call: { hits: some } }),
        c = R.think(me, 5, r, null);
      if (!c) continue;
      const seq = [],
        j = Judge.prototype.feed;
      Judge.prototype.feed = function (e) {
        if (e.v > 0.5 && seq[seq.length - 1] !== e.s) seq.push(e.s);
      };
      R.o.call = { hits: ['nothing at all'] };
      R.quick(me, c);
      Judge.prototype.feed = j;
      const hits = seq.slice(0, 1 + ((r() * 3) | 0));
      if (!hits.length || !hits.every(called) || hits.every((h) => h === 'ground')) continue;
      const call = { hits, back: false, spin: false, air: false, jump: false, into: null, sac: r() < 0.08 };
      R.o.call = call;
      c.got = R.quick(me, c);
      if (!c.got) continue;
      // now for real, and write down every input
      const mine = new Judge(call),
        step = R.sim.step;
      const log = [];
      let helped = false,
        shot = null;
      R.sim.step = function (i) {
        const q = this.balls[0]; // what the game writes down too (noteTrick)
        if (shot && q.mode === BALL.FLY) log.push({ t: q.tt, ...i[0] });
        step.call(this, i);
        for (const e of this.events) {
          if (e.type === 'hit') mine.feed(e.e);
          // before the last thing that was called, or after it, when it could only help the catch?
          if (e.type === 'sig' || e.type === 'sigturn' || e.type === 'ability')
            helped ||= !mine.ready || CATCHING.has(what);
          if (e.type === 'throw')
            shot = { ...shotOf(this.players[0], this.balls[0]), use: useOf(this.players[0], this.balls[0]) };
        }
      };
      if (!R.attempt(me, c, (r() * 1000) | 0)) continue;
      // it has to be the move or the ability that did something. A giant one is always giant
      if ((move > 0 || kind > 0) && !helped) continue;
      n++;
      yield { town, who, what, call, spot, shot, me, c, log, end: { ...R.sim.players[0] }, tt: R.sim.balls[0].tt };
      break;
    }
  }
}
const all = (g) => {
  let o;
  do o = g.next();
  while (!o.done);
  return o.value;
};
if (part === 'shots') {
  const places = process.env.PLACE?.split(',') || ['valparaiso', 'bangkok', 'perugia', 'chapel', 'snowhouse'],
    tricks = ABILITIES.slice(1).map((a) => a.id),
    sum = {},
    move = {},
    say = (l) => {
      console.log(l);
      if (out) fs.appendFileSync(out, l + '\n');
    },
    table = (n) => {
      say(`up to ${n}: who copies, asked, found, numbers in the way, hard for anybody`);
      for (const [w, o] of Object.entries(sum))
        say(`  ${w} ${o.n} ${o.yes} ${o.numbers} ${o.hard}   ${JSON.stringify(o.why)}`);
      say(
        '  by move or trick, found of asked: ' +
          Object.entries(move)
            .map(([k, [a, b]]) => `${k} ${b}/${a}`)
            .join(', '),
      );
    };
  const each = Math.ceil(N / 5); // one place after the other: only one of them is in memory
  for (const name of places) {
    const town = await load(name, true),
      first = ['valparaiso', 'bangkok', 'perugia', 'chapel', 'snowhouse'].indexOf(name) * each;
    for (let n = first; n < first + each; n++)
      for (const who of BY) {
        const i = PEOPLE.indexOf(who),
          // one plain, one with their move, one with a trick, and so on
          what = [0, WHO[who][6], tricks[(((n / 3) | 0) * 5 + i) % tricks.length]][n % 3] || 'none';
        for (const q of made(town, who, what, 1, 1000 * n + i * 31 + 5))
          for (const w of SEEK) {
            if (w === who) continue;
            const P = person(w),
              r = dice(n * 77 + i),
              t0 = Date.now(),
              R = new Range(town.ph, { place: town.place, cf: town.cf, spot: q.spot, call: q.call }),
              me = { ...numbersOf({ ...PF }, ballOf(r)), ...P.stats, tall: P.height || 1.74, sig: 0, ...q.shot.use },
              o = (sum[w] ||= { n: 0, yes: 0, numbers: 0, hard: 0, why: {} }),
              look = (m) => {
                const a = R.near(m, q.c, r, 160);
                return a?.odds >= ENOUGH ? a : all(R.search(m, 5, r, q.shot, 800)) || a;
              };
            o.n++;
            const m = (move[what] ||= [0, 0]);
            m[0]++;
            const got = look(me);
            if (got?.odds >= ENOUGH) {
              o.yes++;
              m[1]++;
              continue;
            }
            // the setter's numbers in the copier's place
            const his = look({ ...q.me, ...q.shot.use, tall: me.tall }),
              why = his?.odds >= ENOUGH ? 'numbers' : 'hard';
            o[why]++;
            if (why === 'numbers') o.why[who] = (o.why[who] || 0) + 1;
            say(
              `${why} ${town.name} ${who} ${what} -> ${w}: ${Math.round((got?.odds || 0) * 100)}% of theirs, ${Math.round((his?.odds || 0) * 100)}% with the setter's numbers, ${((Date.now() - t0) / 1000).toFixed(0)} s ${JSON.stringify(q.call.hits)} from ${q.spot.x.toFixed(1)}, ${q.spot.z.toFixed(1)}`,
            );
          }
      }
    table(name);
  }
}
// Is any set shot impossible to copy? N shots by each of the fourteen, copied by the smallest arm (p14) and the slowest legs (p09). A copy stops at
// the first throw that really does it, in the whole simulation: at first a clean hand, then one with human mistakes. So this says that a throw
// exists, not how easy it is (that is what `shots` measures):  node assets-src/lend.test.mjs first 5 out.txt
if (part === 'first') {
  const places = process.env.PLACE?.split(',') || ['valparaiso', 'snowhouse'],
    seek = process.env.SEEK ? SEEK : ['p14', 'p09'],
    tricks = ABILITIES.slice(1).map((a) => a.id),
    sum = {},
    say = (l) => {
      console.log(l);
      if (out) fs.appendFileSync(out, l + '\n');
    };
  for (const [k, name] of places.entries()) {
    const town = await load(name, true);
    for (let n = +(process.env.FROM || 0); n < +N; n++) {
      if (places.length > 1 && (n < Math.ceil(+N / 2) ? 0 : 1) !== k) continue; // the first ones in the first place, the rest in the second
      for (const who of BY) {
        const i = PEOPLE.indexOf(who),
          what = [0, WHO[who][6], tricks[(n + i) % 8], WHO[who][6], tricks[(n + i + 3) % 8]][n % 5] || 'none';
        let q = null;
        for (let s = 0; s < 3 && !q; s++) [q] = made(town, who, what, 1, 1000 * n + i * 31 + 5 + s * 7777);
        if (!q) {
          say(`---- ${name} ${who} ${what}: no set shot made`);
          continue;
        }
        for (const w of seek) {
          if (w === who) continue;
          const P = person(w),
            r = dice(n * 77 + i),
            t0 = Date.now(),
            R = new Range(town.ph, { place: town.place, cf: town.cf, spot: q.spot, call: q.call }),
            me = { ...numbersOf({ ...PF }, ballOf(r)), ...P.stats, tall: P.height || 1.74, sig: 0, ...q.shot.use },
            got = R.first(me, q.c, 5, r, q.shot, +(process.env.TRIES || 6000)),
            o = (sum[w] ||= { shots: 0, copied: 0, tries: [] });
          o.shots++;
          if (got.c) o.copied++, o.tries.push(got.n);
          say(
            `${got.c ? 'ok  ' : 'NONE'} ${name} ${who} ${what} -> ${w}: ${got.c ? `throw ${got.n}, ${got.clean ? 'clean hand' : 'human hand'}` : `nothing in ${got.n} throws, ${got.near} did it on paper`}, ${((Date.now() - t0) / 1000).toFixed(0)} s ${JSON.stringify(q.call.hits)}${q.call.sac ? ' sac' : ''} from ${q.spot.x.toFixed(1)}, ${q.spot.z.toFixed(1)}`,
          );
          if (!got.c) bad++;
          // a long search: was it luck for the setter too? Each does their own throw 200 times, with a human hand
          if (got.c && got.n > 200) {
            const again = (me, c) => {
              c.got = R.quick(me, c);
              let k = 0;
              if (c.got) for (let m = 0; m < 200; m++) if (R.attempt(me, c, m)) k++;
              return k;
            };
            say(`       again, of 200: ${who} ${again(q.me, { ...q.c })}, ${w} ${again(me, got.c)}. ${((got.c.got?.i || 0) / 60).toFixed(1)} s in the air, ${JSON.stringify(Object.fromEntries(Object.entries(q.call).filter(([, v]) => v === true)))}`); // prettier-ignore
          }
        }
      }
    }
  }
  for (const [w, o] of Object.entries(sum))
    say(`${w}: ${o.copied} of ${o.shots} copied. Throws needed, sorted: ${o.tries.sort((a, b) => a - b).join(' ')}`);
}
// set shots for tools/scenes/lend-kids.mjs: node assets-src/lend.test.mjs kids 3 previews/kids.json
if (part === 'kids') {
  const town = await load('valparaiso', true),
    list = [],
    PRESS = BTN.SIG | BTN.ABILITY;
  // and `bus`: plain throws at something that drives. One in many hits it, so these are looked for
  for (const s of [...SIGS.slice(1), { id: 'bus' }])
    for (let n = 0; n < +N; n++)
      for (const q of (function* () {
        const who = BY[(n * 5 + s.id.length) % BY.length],
          seed = 77 * n + s.id.length * 13 + s.id.charCodeAt(1);
        if (s.id !== 'bus') return yield* made(town, who, s.id, 1, seed);
        for (let k = 0; k < 400; k++)
          for (const o of made(town, who, 'none', 1, seed + k * 1009))
            if (o.call.hits.some((h) => h === 'bus' || h === 'ascensor')) return yield o;
      })()) {
        const { shot, call, spot, end } = q,
          marks = {};
        for (const k of ['kn', 'k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8']) if (k in shot) marks[k] = shot[k];
        const how = { aim: { x: shot.ax, y: shot.ay, z: shot.az }, power: shot.pow, lob: shot.lob, back: 0, marks },
          log = q.log.map((i) => ({
            t: i.t,
            b: i.b & PRESS,
            yaw: i.yaw / YAW,
            mx: i.mx / 127,
            mz: i.mz / 127,
            aim: { x: i.ax / AIM, y: i.ay / AIM, z: i.az / AIM },
          }));
        list.push({
          id: s.id,
          who: q.who,
          call,
          spot,
          use: shot.use,
          how,
          log,
          end: { x: end.x, y: end.y, z: end.z },
          tt: q.tt,
          t: q.c.t,
        });
        console.log(s.id, q.who, call.hits.join(' '), 'presses', log.filter((i) => i.b).length);
        // SEEK=p14,p09: and can people copy these?
        for (const w of process.env.SEEK ? SEEK : []) {
          const P = person(w),
            r = dice(n * 77),
            R = new Range(town.ph, { place: town.place, cf: town.cf, spot, call }),
            me = { ...numbersOf({ ...PF }, ballOf(r)), ...P.stats, tall: P.height || 1.74, sig: 0, ...shot.use },
            got = R.first(me, q.c, 5, r, shot, +(process.env.TRIES || 6000));
          console.log(`   ${got.c ? 'ok  ' : 'NONE'} -> ${w}: throw ${got.n}`);
          if (!got.c) bad++;
        }
      }
  fs.writeFileSync(out, JSON.stringify(list));
}
console.log(bad ? '\nLEND FAILED' : '\nLEND OK');
process.exit(bad ? 1 : 0);
