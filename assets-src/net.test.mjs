// Online play, proved without a browser: whole tables of 2, 4 and 8 computers through a bad network, people dropping out and coming back,
// the host leaving, wrong states, and rubbish on the wire. No part talks to another machine.
//   node assets-src/net.test.mjs            all parts, side by side (about a minute on a quiet laptop). JOBS=1: one at a time
//   node assets-src/net.test.mjs people     one part, by name or number: people rubbish play cost swap each
//   node assets-src/net.test.mjs 4,120,2    one kind of table: people, ping, percent lost
//   node assets-src/net.test.mjs table      only the measurements
//   node assets-src/net.test.mjs each       every signature move until it was done a few times, on one bad network. Part of the full run
//   node assets-src/net.test.mjs lend       a match for letters: whoever copies gets the shot's move and trick for one turn. Several people at one computer
//   node assets-src/net.test.mjs bus        the big town: people walk about in the lane of the 802 and throw at it. It waits, and its hits count, the same for all
//   node assets-src/net.test.mjs dogs       (dogs2, dogs3: worse networks) the garden of the snow house: everybody sees the same dogs with the same ball. Late joiners, HORSE, leaving
//   node assets-src/net.test.mjs moves      every signature move on every kind of bad network, compared tick by tick. moves,swap: one of them
import { spawn } from 'node:child_process';
import http from 'node:http';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
const arg = process.argv[2];
const PARKOUR = ['jump', 'slide', 'vault', 'mantle', 'wallrun', 'walljump', 'roll'];
const COMBOS = [];
for (const peers of [2, 4, 8])
  for (const ping of [0, 60, 120, 200]) for (const loss of [0, 2, 10]) COMBOS.push([peers, ping, loss]);
const by = (f) => COMBOS.filter(f);
const PARTS = [
  'people',
  'rubbish',
  'play',
  'cost',
  'swap',
  'each',
  'lend',
  by(([n]) => n === 2),
  by(([n, , l]) => n === 4 && l === 0),
  by(([n, , l]) => n === 4 && l === 2),
  by(([n, , l]) => n === 4 && l === 10),
  ...[0, 2, 10].flatMap((loss) => [
    by(([n, p, l]) => n === 8 && l === loss && p < 100),
    by(([n, p, l]) => n === 8 && l === loss && p > 100),
  ]),
  'bus',
  'dogs',
  'dogs2',
  'dogs3',
];
if (arg === 'bus' || PARTS[+arg] === 'bus') process.env.TOWN = 'big';
if (/^dogs/.test(arg) || /^dogs/.test(PARTS[+arg])) process.env.TOWN = 'snow';
if (arg === 'moves') {
  const { SIGS } = await import('../game/js/sim/signature.js'),
    todo = SIGS.slice(1).map((s) => s.id),
    all = [];
  let code = 0;
  await Promise.all(
    Array.from({ length: +process.env.JOBS || 2 }, async () => {
      while (todo.length)
        await new Promise((ok) => {
          const c = spawn(process.execPath, [fileURLToPath(import.meta.url), 'moves,' + todo.shift()], {
            stdio: ['ignore', 'pipe', 'inherit'],
          });
          let s = '';
          c.stdout.on('data', (d) => (s += d));
          c.on('close', (n) => {
            code ||= n;
            process.stdout.write(s.replace(/^MOVE .*\n/gm, ''));
            for (const x of s.matchAll(/^MOVE (.*)$/gm)) all.push(JSON.parse(x[1]));
            ok();
          });
        });
    }),
  );
  const cols = Object.keys(all[0] || {});
  console.log('| ' + cols.join(' | ') + ' |\n|' + cols.map(() => '---').join('|') + '|');
  for (const r of all) console.log('| ' + cols.map((c) => r[c]).join(' | ') + ' |');
  const sum = (k) => all.reduce((a, r) => a + r[k], 0);
  console.log(`${sum('done')} moves, ${sum('states')} states compared, ${sum('differ')} different`);
  console.log(code ? 'MOVES BROKEN' : 'MOVES OK');
  process.exit(code);
}
if (!arg || arg === 'table') {
  const t0 = Date.now(),
    me = fileURLToPath(import.meta.url);
  const run = (i) =>
    new Promise((ok) => {
      const c = spawn(process.execPath, [me, String(i)], { stdio: ['ignore', 'pipe', 'inherit'] });
      let s = '';
      c.stdout.on('data', (d) => (s += d));
      c.on('close', (code) => ok({ s, code }));
    });
  // a few at a time: each takes a core and some 150 MB
  const l = [],
    todo = PARTS.map((p, i) => i).filter((i) => PARTS[i] !== 'cost' && (!arg || typeof PARTS[i] !== 'string'));
  await Promise.all(
    Array.from({ length: +process.env.JOBS || Math.max(2, Math.min(7, cpus().length / 2)) }, async () => {
      while (todo.length) {
        const i = todo.shift();
        l[i] = await run(i);
      }
    }),
  );
  if (!arg) l[3] = await run(3);
  const rows = l
    .filter(Boolean)
    .flatMap((r) => r.s.split('\n').filter((x) => x.startsWith('ROW ')))
    .map((x) => JSON.parse(x.slice(4)));
  for (const r of l.filter(Boolean)) process.stdout.write(r.s.replace(/^(ROW|MOVES) .*\n/gm, ''));
  rows.sort((a, b) => a.peers - b.peers || a.ping - b.ping || a.loss - b.loss);
  const cols = Object.keys(rows[0] || {});
  console.log('| ' + cols.join(' | ') + ' |\n|' + cols.map(() => '---').join('|') + '|');
  for (const r of rows) console.log('| ' + cols.map((c) => r[c]).join(' | ') + ' |');
  // did the people in all those tables really do everything a body can do?
  const moves = {};
  for (const r of l.filter(Boolean))
    for (const x of r.s.matchAll(/^MOVES (.*)$/gm))
      for (const [k, n] of Object.entries(JSON.parse(x[1]))) moves[k] = (moves[k] || 0) + n;
  const all =
    PARKOUR.every((m) => moves[m]) && (arg || Object.entries(moves).every(([k, n]) => n >= (/^sig /.test(k) ? 3 : 1)));
  console.log((all ? 'ok   ' : 'FAIL ') + 'parkour and every signature move were really done', JSON.stringify(moves));
  console.log(
    'states compared:',
    rows.reduce((a, r) => a + r.compared, 0),
    'different:',
    rows.reduce((a, r) => a + r.differ, 0),
  );
  // once more at the end, or whoever reads only the last lines does not learn what broke
  for (const r of l.filter(Boolean)) for (const x of r.s.matchAll(/^FAIL .*$/gm)) console.log(x[0].slice(0, 200));
  const bad = !all || l.some((r) => r?.code);
  console.log(bad ? 'NET BROKEN' : 'NET OK', Math.round((Date.now() - t0) / 1000) + ' s');
  process.exit(bad ? 1 : 0);
}
let bad = 0;
const moves = {}; // how often people did each kind of parkour
const sigs = {}; // how often each signature move did something
const played = new Set(); // abilities that did something
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
const { Table, Party, newSim, place, cf, SPEC, rng, FOLK } = await import('./net-table.mjs');
const { PK, MAXP } = await import('../game/js/sim/state.js'),
  { BTN, pack } = await import('../game/js/sim/input.js'),
  { catchDist, fit } = await import('../game/js/sim/throw.js');
const { pAt, PI_, bAt, BI_ } = await import('../game/js/net/snap.js');
const { AIM } = await import('../game/js/sim/input.js'),
  { hashOf } = await import('../game/js/net/snap.js');
const { digest } = await import('../game/js/net/digest.js'),
  { use: useCast, carry, find, known } = await import('../game/js/net/cast.js');
const { SIGS, sigIndex } = await import('../game/js/sim/signature.js');
const at = (l, p) => {
  const s = Float64Array.from(l).sort();
  return s.length ? s[Math.floor((s.length - 1) * p)] : 0;
};
const { T: T_ } = await import('../game/js/tuning.js');
const f = (x, n = 1) => +x.toFixed(n);
const part = /^(throws|moves),/.test(arg)
  ? ''
  : arg.includes(',')
    ? [arg.split(',').map(Number)]
    : PARTS.includes(arg)
      ? arg
      : PARTS[+arg];
if (part === undefined) {
  console.log(`There is no part "${arg}". There are: ${PARTS.filter((p) => typeof p === 'string').join(' ')}`);
  process.exit(1);
}
if (Array.isArray(part))
  for (const [peers, ping, loss] of part) {
    matrix(peers, ping, loss);
    await new Promise((k) => setTimeout(k, 5)); // let the lines out
  }
if (Array.isArray(part) && part.length > 5)
  ok('special balls were really used', played.size >= 6, [...played].join(', '));
if (part === 'each') for (const s of SIGS.slice(1)) each(s.id);
if (Array.isArray(part) || part === 'each')
  console.log(
    'MOVES ' +
      JSON.stringify({ ...moves, ...Object.fromEntries(SIGS.slice(1).map((s) => ['sig ' + s.id, sigs[s.id] || 0])) }),
  );
if (part === 'cost') for (const n of [4, 8]) cost(n);
if (arg.startsWith('throws,')) throws(...arg.split(',').slice(1).map(Number));
if (arg.startsWith('moves,')) moveTable(arg.split(',')[1]);
if (part === 'people') await people();
if (part === 'rubbish') await rubbish();
if (part === 'play') await play();
if (part === 'lend') await lending();
if (part === 'bus') traffic(4, 120, 2);
if (/^dogs/.test(part)) await dogs();
if (part === 'swap')
  for (const [ping, loss] of [
    [60, 0],
    [120, 2],
    [200, 10],
  ])
    swap(ping, loss);
process.exit(bad ? 1 : 0);

/** one table, one kind of network */
function matrix(peers, ping, loss) {
  const sec = peers >= 8 ? 5 : 7,
    cpu = process.cpuUsage(),
    T = new Table({
      peers,
      ping,
      loss,
      jitter: ping ? 8 + ping * 0.1 : 2,
      twice: loss ? 1 : 0,
      seed: peers * 100 + ping + loss,
    }),
    jump = [],
    was = new Map(),
    path = new Map(), // tick -> where every ball really was
    drawn = [], // where other people's balls were drawn
    near = [], // the same, while it is within our reach
    fast = [], // how much faster than real they were drawn
    late = []; // ticks behind the truth while close enough for us to catch
  let known = 0;
  T.run(1);
  for (const q of T.seats) {
    Object.assign(q.s.stats, {
      out: 0,
      in: 0,
      decided: 0,
      stalled: 0,
      rolls: 0,
      ticks: 0,
      ms: 0,
      worst: 0,
      body: [],
      ball: [],
    });
    q.s.stats.depth.fill(0);
  }
  T.run(sec, (q) => {
    if (!q.slot)
      for (known = Math.max(known, q.s.sure - 20); known <= q.s.sure; known++) {
        const o = q.s.states[known % 32];
        path.set(
          known,
          T.seats.map((_, s) => {
            const j = bAt(s);
            return [o[j + BI_.mode], o[j + BI_.x], o[j + BI_.y], o[j + BI_.z]];
          }),
        );
      }
    // how far does a ball jump on screen in one frame, beyond what its speed explains?
    for (const o of T.seats) {
      if (o === q || !q.s.sim.players[o.slot].on) continue;
      const v = q.s.view(o.slot),
        key = q.slot * MAXP + o.slot,
        w = was.get(key),
        me = q.s.sim.players[q.slot],
        within = Math.hypot(v.b.x - me.x, v.b.y - me.y - 1.18, v.b.z - me.z) < T_.share.open + 0.6;
      if (v.mode > 1) {
        drawn.push([q.slot, o.slot, v.at, v.bx, v.by, v.bz, q.s.lag[o.slot]]);
        if (w && w.mode > 1 && v.mode < 4 && v.at > w.at) {
          // how far it moved on screen, against how far it really goes in that time on that bit of its path
          let real = 0;
          for (let i = Math.floor(w.at) - 1; i <= Math.min(v.at + 1, q.s.cur - 1); i++) {
            const a = q.s.states[i % 32],
              b = q.s.states[(i + 1) % 32],
              j = bAt(o.slot),
              l = Math.hypot(b[j + BI_.x] - a[j + BI_.x], b[j + BI_.y] - a[j + BI_.y], b[j + BI_.z] - a[j + BI_.z]);
            if (l < 2) real = Math.max(real, l);
          }
          const l = Math.hypot(v.bx - w.x, v.by - w.y, v.bz - w.z);
          if (real > 0.03 && l < 2)
            (within || w.within ? near : fast).push(l / real / Math.max(0.5, ((q.s.last - w.t) / 1000) * 60));
        }
        if (process.env.SIDE && w && v.at - w.at > 1.5 * 60 * ((q.s.last - w.t) / 1000))
          console.log(
            'FAST',
            q.slot,
            o.slot,
            f(w.at, 1),
            f(v.at, 1),
            'now',
            f(q.s.nowAt(), 1),
            f(q.s.last - w.t, 0) + 'ms',
            w.mode,
            v.mode,
            [w.x, w.y, w.z, v.bx, v.by, v.bz].map((x) => f(x, 2)).join(' '),
          );
        if (
          process.env.SIDE &&
          q.s.lag[o.slot] > 5 &&
          Math.hypot(v.b.x - me.x, v.b.y - me.y - 1.18, v.b.z - me.z) < 1.15
        )
          console.log(
            'LATE',
            q.slot,
            o.slot,
            f(v.at, 1),
            'now',
            f(q.s.nowAt(), 1),
            f(Math.hypot(v.b.x - me.x, v.b.y - me.y - 1.18, v.b.z - me.z), 2),
          );
        if (Math.hypot(v.b.x - me.x, v.b.y - me.y - 1.18, v.b.z - me.z) < 1.15) late.push(q.s.lag[o.slot]);
      }
      if (w && v.mode > 1 && (w.mode > 1 || (w.mode === 1 && v.at < w.at - 1))) {
        const dt = (q.s.last - w.t) / 1000,
          d =
            Math.hypot(v.bx - w.x, v.by - w.y, v.bz - w.z) -
            Math.max(w.v, Math.hypot(v.b.vx, v.b.vy, v.b.vz)) * Math.max(dt, (v.at - w.at) / 60);
        jump.push(Math.max(0, d));
        if (process.env.SIDE && d > 0.3)
          console.log(
            'JUMP',
            q.slot,
            o.slot,
            f(w.at, 1),
            f(v.at, 1),
            f(q.s.nowAt(), 1),
            f(d * 100, 0),
            w.mode,
            v.mode,
            [w.x, w.y, w.z, v.bx, v.by, v.bz].map((x) => f(x, 2)).join(' '),
          );
      }
      was.set(key, {
        x: v.bx,
        y: v.by,
        z: v.bz,
        t: q.s.last,
        at: v.at,
        within,
        mode: v.mode,
        v: Math.hypot(v.b.vx, v.b.vy, v.b.vz),
      });
    }
  });
  const used = process.cpuUsage(cpu),
    S = T.seats.map((q) => q.s),
    G = S.slice(1),
    st = (k) => S.reduce((a, s) => a + s.stats[k], 0),
    depth = new Uint32Array(20);
  for (const s of S) s.stats.depth.forEach((n, i) => (depth[i] += n));
  const rolls = depth.reduce((a, n) => a + n, 0);
  const pct = (p) => {
    let n = 0;
    for (let i = 0; i < 20; i++) if ((n += depth[i]) >= rolls * p) return i;
    return 0;
  };
  // how far from its real path was each ball drawn?
  const side = [];
  for (const [q, s, t, x, y, z, lag] of drawn) {
    let d = Infinity;
    for (let i = Math.floor(t) - 24; i < t + 24; i++) {
      const a = path.get(i)?.[s],
        b = path.get(i + 1)?.[s];
      if (!a || !b) continue;
      const e = [b[1] - a[1], b[2] - a[2], b[3] - a[3]],
        l = e[0] ** 2 + e[1] ** 2 + e[2] ** 2,
        u =
          l > 1e-9 && l < 4
            ? Math.max(0, Math.min(1, ((x - a[1]) * e[0] + (y - a[2]) * e[1] + (z - a[3]) * e[2]) / l))
            : 0;
      d = Math.min(d, Math.hypot(x - a[1] - e[0] * u, y - a[2] - e[1] * u, z - a[3] - e[2] * u));
    }
    if (d === Infinity) continue;
    side.push(d);
    if (process.env.SIDE && d > 0.05)
      console.log('SIDE', q, s, f(t, 1), f(lag, 1), f(d * 100, 0), path.get(Math.floor(t))?.[s][0]);
  }
  if (process.env.SIDE) {
    for (const [t, l] of path) l.forEach((b, s) => b[0] > 1 && console.log('PATH', s, t, ...b.map((x) => f(x, 2))));
    for (const [e, sure] of T.seats[0].events)
      if (sure) console.log('EV', e.slot, e.tick, e.type, e.id || e.what || e.e?.s || '', e.e?.k ?? '');
  }
  const balls = S.flatMap((s) => s.stats.ball),
    bodies = S.flatMap((s) => s.stats.body),
    name = `${peers} people, ${ping} ms, ${loss}% lost`;
  const events = T.seats.map((q) =>
    q.events
      .filter((e) => e[1] && e[0].type !== 'rule' && e[0].tick < Math.min(...S.map((s) => s.sure)))
      .map((e) => e[0].slot + e[0].type + (e[0].e?.s || '') + e[0].tick),
  );
  const same = events.every((l) => l.join() === events[0].join());
  // everything told must be confirmed or taken back
  const open = T.seats.some((q) => {
    const m = new Map();
    for (const [e, sure] of q.events) {
      if (e.type === 'undo') m.delete(e.key);
      else if (sure) m.delete(e.key);
      else m.set(e.key, e.tick);
    }
    return [...m.values()].some((t) => t < q.s.sure - 8);
  });
  const fine =
    T.wrong === 0 &&
    T.compared >= (peers - 1) * (sec * 2 - 2) &&
    S.every((s) => !s.stats.desync && !s.stats.bad && s.cur - s.sure <= 15 && s.cur > sec * 60);
  ok(
    name + ': everybody agrees',
    fine,
    `${T.compared} states compared, ${T.wrong} different` +
      (fine
        ? ''
        : ' ' + JSON.stringify(S.map((s) => [s.cur, s.sure, s.stats.bad, s.lastBad, s.stats.desync, s.reports[0]]))),
  );
  // agreeing is not enough: what people do has to count as well
  const lost = st('decided') / (sec * 60 * (peers - 1));
  ok(name + ': everybody is heard', lost < 0.03, f(lost * 100, 1) + '% of inputs came too late');
  ok(name + ': the same confirmed events, each once', same && !open, events[0].length);
  for (const [e, sure] of T.seats[0].events)
    if (sure) {
      if (e.type === 'ability') played.add(e.id);
      if (e.type === 'sig') sigs[e.id] = (sigs[e.id] || 0) + 1;
      if (PARKOUR.includes(e.type)) moves[e.type] = (moves[e.type] || 0) + 1;
    }
  console.log(
    'ROW ' +
      JSON.stringify({
        peers,
        ping,
        loss,
        compared: T.compared,
        differ: T.wrong,
        'input delay (ticks)': Math.max(...G.map((s) => s.delay)),
        'rollback typical': pct(0.5),
        'rollback 95%': pct(0.95),
        'ball fix cm 50%': f(at(balls, 0.5) * 100, 0),
        'ball fix cm 95%': f(at(balls, 0.95) * 100, 0),
        'person fix cm 50%': f(at(bodies, 0.5) * 100, 0),
        'person fix cm 95%': f(at(bodies, 0.95) * 100, 0),
        'jump on screen cm 95%': f(at(jump, 0.95) * 100, 1),
        '99%': f(at(jump, 0.99) * 100, 0),
        'off its path cm 95%': f(at(side, 0.95) * 100, 1),
        'path 99%': f(at(side, 0.99) * 100, 0),
        'drawn too fast x 99%': f(at(fast, 0.99), 2),
        'fastest x': f(at(fast, 1), 2),
        'fastest within reach x': f(at(near, 1) || 0, 2),
        'behind when catchable (ticks)': f(at(late, 1) || 0, 1),
        'late inputs %': f((st('decided') / (sec * 60 * (peers - 1))) * 100, 1),
        'stalled frames': st('stalled'),
        'host sends kB/s': f(S[0].stats.out / 1000 / sec, 0),
        'guest sends kB/s': f(
          at(
            G.map((s) => s.stats.out),
            0.5,
          ) /
            1000 /
            sec,
          1,
        ),
        // everything together: simulating, going back, saving, packets. On a busy machine this reads too high
        'cpu ms per frame': f((used.user + used.system) / 1000 / ((sec + 1) * 60 * peers), 2),
      }),
  );
}

/** two people who both have this move play until it was really done, by both of them together at least MIN times */
function each(id) {
  const MIN = 3,
    T = new Table({
      peers: 2,
      ping: 120,
      jitter: 20,
      loss: 2,
      twice: 1,
      seed: 500,
      pick: FOLK.find((c) => c.sig === id).id,
    }),
    done = () => T.seats[0].events.filter(([e, sure]) => sure && e.type === 'sig' && e.id === id).length;
  let sec = 0;
  while (done() < MIN && sec < 240) T.run(4), (sec += 4);
  T.run(1); // and what came of it
  sigs[id] = (sigs[id] || 0) + done();
  const fixed = T.seats.reduce((a, q) => a + q.s.stats.desync + q.s.stats.bad, 0);
  ok(
    `${id} was really done`,
    done() >= MIN && !T.wrong && !fixed && T.compared > 0,
    `${done()} times in ${sec} s of play, ${T.compared} states compared, ${T.wrong} different`,
  );
}

/** the search for a loan, for real: on a copy of the town as in the background, and by a host in the middle of a match */
/** a match for letters in which everybody throws at the ground. Whoever copies gets the move and the trick of the shot, for that turn only */
async function lending() {
  const { ROUND } = await import('../game/js/sim/loan.js');
  /** people who know what to do: call the ground, throw at it, and when it is their turn go to the X first */
  const party = async (o) => {
    const P = new Party({ peers: 4, ping: 120, jitter: 15, loss: 2, twice: 1, seed: 21, mode: 'horse', ...o });
    P.warm = o.warm;
    P.move = o.move;
    P.watch = { bad: [], seen: 0 };
    await P.run(1);
    P.host.room.start();
    await P.run(0.2);
    for (const g of P.guests) g.bot = { input: (s) => play1(P, s) };
    return P;
  };
  const play1 = (P, s) => {
    const r = s.rules.s,
      p = s.sim.players[s.slot],
      b = s.sim.balls[s.slot],
      aim = { x: p.x, y: 0, z: p.z - 3 },
      still = pack({ yaw: Math.PI }),
      ready = () => pack({ yaw: Math.PI, b: s.cur % 4 < 2 ? BTN.SIG : 0, aim }),
      fling = () => pack({ yaw: Math.PI, b: p.wind && p.power >= 0.3 ? 0 : BTN.THROW, aim });
    if (r.turn !== s.slot || P.idle || r.wait) return still;
    // P.move: shots are set with a signature move and without, by turns
    if (P.move && r.phase === 'set' && s.setAt !== r.till) (s.setAt = r.till), (s.special = !s.special);
    // P.warm: before they call, they throw one for themselves and catch it. That fills the meter
    if (P.warm && (!P.move || s.special) && r.phase === 'set' && !r.call && p.meter < 0.3 && !p.sigOn) {
      if (b.mode === 1) return pack({ yaw: Math.PI, b: p.wind && p.power >= 0.3 ? 0 : BTN.THROW, aim: { x: p.x, y: 9, z: p.z - 1 } }); // prettier-ignore
      const far = Math.hypot(b.x - p.x, b.z - p.z) > 0.6;
      return pack({ yaw: far ? Math.atan2(b.x - p.x, b.z - p.z) : Math.PI, mz: far ? 1 : 0, b: catchDist(p, b) < 0.9 && s.cur % 4 < 2 ? BTN.CATCH : 0 }); // prettier-ignore
    }
    if (b.mode !== 1) return still;
    if (r.phase === 'set' && !r.call) {
      if (s.cur % 40 === 0) s.ask({ type: 'call', call: { hits: ['ground'], sac: true } });
      return still;
    }
    if (r.phase === 'set' && P.move && s.special && p.meter >= 1 && !p.sigOn && !p.wind) return ready();
    if (r.phase === 'copy') {
      const far = Math.hypot(r.spot[0] - p.x, r.spot[2] - p.z);
      // P.astray: use the lent move, and throw from the wrong place
      if (P.astray && r.shot?.sig) {
        if (far < 2.5) return pack({ yaw: Math.PI, mz: 0.7 });
        if (!p.sigOn && p.meter >= 1 && !p.wind) return ready();
        return p.sigOn || p.wind ? fling() : still;
      }
      if (far > 0.5) return pack({ yaw: Math.atan2(r.spot[0] - p.x, r.spot[2] - p.z), mz: 0.7 });
    }
    return fling();
  };
  const F = (o, s, k) => o[pAt(s) + PI_[k]],
    B = (o, s, k) => o[bAt(s) + BI_[k]],
    own = (g, s) => (g.room.player(s) ? find(g.room.player(s).pick) : null);
  /** after every frame of everybody: does the confirmed state fit what the rules say? */
  const check = (P) => (g) => {
    const s = g.room.session,
      r = s.rules.s,
      o = s.states[s.sure % 32],
      w = (g.w ||= {}),
      now = `${r.turn} ${r.phase} ${r.till} ${r.wait > 0}`;
    if (w.now !== now) (w.now = now), (w.since = s.sure);
    for (let k = 0; k < 8; k++) {
      const c = own(g, k),
        bad = (t) => P.watch.bad.push(`seat ${k} ${t}, seen by ${g.n} at ${s.sure}`);
      if (!F(o, k, 'on') || !c) continue;
      if (r.phase === 'copy' && !r.wait && r.turn === k) {
        if (s.sure <= r.since + 1) continue;
        P.watch.seen++;
        if (!F(o, k, 'lent')) bad('has nothing');
        if (F(o, k, 'sig') !== (r.shot.sig || sigIndex(c.sig))) bad('has another move');
        if (B(o, k, 'mode') === 1 && (B(o, k, 'kind') !== r.shot.kind || B(o, k, 'lvl') !== r.shot.lvl))
          bad('has another trick');
      } else if (s.sure - w.since > 30 && (F(o, k, 'lent') || F(o, k, 'sig') !== sigIndex(c.sig))) bad('still has it');
      if (s.sure - w.since > 30 && F(o, k, 'sArm') !== c.stats.arm) bad('has another arm'); // numbers are never lent
    }
  };
  const told = (P, what) => P.guests[1].events.filter(([e]) => e.type === 'rule' && (!what || e.what === what)),
    until = async (P, f, sec) => {
      for (let i = 0; i < sec * 10 && !f(); i++) await P.run(0.1, check(P));
      return f();
    },
    fine = (P) => P.wrong === 0 && !P.watch.bad.length,
    say = (P) => `${P.compared} states compared, ${P.wrong} different ${P.watch.bad.slice(0, 2).join('; ')}`,
    copies = (Q) => told(Q, 'turn').filter(([e]) => e.phase === 'copy');
  // some shots with a move, some without
  const P = await party({ warm: true, move: true });
  await until(P, () => copies(P).some(([e]) => e.loan.sig) && copies(P).some(([e]) => !e.loan.sig), 300);
  const l = copies(P).map(([e]) => e.loan);
  ok('whoever copies a shot gets the move and the trick it was made with, and keeps their own numbers', fine(P) && l.some((q) => q.sig) && l.some((q) => !q.sig) && P.watch.seen > 50, `${l.map((q) => `${q.sig || 0}/${q.kind}`).join(' ')}, ${say(P)}`); // prettier-ignore
  const lines = P.guests.map((g) =>
      g.events
        .filter(([e]) => e.type === 'rule' && ['turn', 'made', 'missed'].includes(e.what))
        .map(([e]) => `${e.tick} ${e.slot} ${e.what} ${e.phase} ${JSON.stringify(e.loan)}`),
    ),
    most = Math.min(...lines.map((q) => q.length)) - 1;
  ok('everybody hears the same, in the same tick', most > 5 && lines.every((q) => q.slice(0, most).join() === lines[0].slice(0, most).join()), most + ' things said'); // prettier-ignore
  // somebody loses the connection in their turn, with a loan
  const rs = P.host.room.session.rules,
    theirs = () => rs.s.phase === 'copy' && rs.s.shot.sig && !rs.s.wait && rs.t > rs.s.since + 5 && P.host.room.session.sim.balls[rs.s.turn].mode === 1 && !P.host.room.session.sim.players[rs.s.turn].wind && !P.host.room.session.sim.players[rs.s.turn].thr && rs.s.till - rs.t > 40 * 60 && rs.s.turn !== P.host.room.slot && P.guests.find((g) => g.room.slot === rs.s.turn); // prettier-ignore
  await until(P, () => theirs() && (P.idle = true), 300);
  const q = theirs(),
    turn = rs.s.turn,
    lentSig = rs.s.shot?.sig;
  for (const e of [...(q?.ends || []), ...(q?.wires || [])]) e.stuck = true;
  await P.run(16, check(P));
  const s = q?.room.session,
    p = s?.sim.players[turn];
  ok(
    'whoever comes back in the middle of their turn still has it',
    q && P.host.room.seats[turn]?.here && s.ready && s.cur - s.sure < 15 && fine(P) && s.rules.s.turn === turn && s.rules.s.phase === 'copy' && p.lent && p.sig === lentSig && p.meter === 1, // prettier-ignore
    `${JSON.stringify([!!q, P.host.room.seats[turn]?.here, s?.ready, s && s.cur - s.sure, s?.rules.s.turn === turn, s?.rules.s.phase, p?.lent, p?.sig, lentSig, p?.meter])} ${say(P)}`,
  );
  P.idle = false;
  await until(P, () => rs.s.turn !== turn || rs.s.phase !== 'copy', 60);
  await P.run(1, check(P));
  ok('and gives it back afterwards', fine(P) && s && !s.sim.players[turn].lent && s.sim.players[turn].sig === sigIndex(own(P.host, turn).sig), say(P)); // prettier-ignore
  // the lent move, used up in a throw that does not count
  const A = await party({ seed: 24, warm: true, move: true });
  A.astray = true;
  const as = A.host.room.session;
  let empty = 0;
  const again = await until(
    A,
    () => {
      const r = as.rules.s,
        w = r.phase === 'copy' && r.shot.sig && as.sim.players[r.turn];
      if (w && w.lent && w.meter < 0.5) empty++;
      return empty && told(A, 'notfrom').length && w && w.lent && w.meter === 1 && !w.sigOn;
    },
    300,
  );
  ok('a throw from the wrong place does not use up the lent move', again && empty > 0 && fine(A), say(A));
  // the host goes away while somebody copies
  const H = await party({ seed: 22 });
  const g1 = H.guests[1].room;
  const copying = await until(
    H,
    () => g1.session.rules.s.phase === 'copy' && g1.session.rules.s.turn !== H.host.room.slot,
    90,
  );
  const had = copies(H).length;
  H.kill(H.host);
  await until(H, () => copies(H).length > had + 1, 90);
  ok('the host goes: the match goes on, and so does lending', copying && copies(H).length > had + 1 && H.guests.some((g) => !g.off && g.room.hosting) && fine(H), say(H)); // prettier-ignore
  // something that drives: more time
  const D = await party({ seed: 23, drives: true }),
    ds = D.host.room.session.rules;
  await until(D, () => ds.s.phase === 'copy', 90);
  const left = (ds.s.till - ds.t) / 60;
  ok('a shot with something that drives: enough time until it comes round again', left > ROUND + 14 && left <= ROUND + 15 && fine(D), f(left) + ' s'); // prettier-ignore
  // a new game while the loan is on its way, and while they have it
  const starts = [];
  for (const way of [true, false]) {
    await until(
      D,
      () => ds.s.phase === 'copy' && !ds.s.wait && (way ? ds.t < ds.s.since - 8 : ds.t > ds.s.since + 60),
      90,
    );
    const early = ds.t < ds.s.since;
    D.idle = true;
    D.host.room.deal(way ? 'free' : 'horse');
    await D.run(1.5);
    starts.push(early === way && D.guests.every((g) => g.room.session.sim.players.every((p) => !p.lent && (!p.on || p.sig === sigIndex(own(g, p.slot).sig))))); // prettier-ignore
    D.host.room.deal('horse');
    D.idle = false;
  }
  ok('a new game begins without loans', starts.every(Boolean) && D.wrong === 0, starts.join());
  // ---------- how a match begins ----------
  // somebody needs 40 s until the town is there: longer than anybody waits
  let there;
  const S = await party({ peers: 2, seed: 27, slow: (n) => n && new Promise((k) => (there = k)) });
  const sr = () => S.host.room.session.rules.s;
  await until(S, () => 0, 40);
  const alone = { mode: sr().mode, over: sr().phase === 'over' };
  there();
  const both = await until(S, () => sr().turn >= 0 && sr().n.length === 2, 15);
  ok('somebody is slow to arrive: the match waits for a second person instead of being over', both && !alone.over && fine(S), JSON.stringify(alone)); // prettier-ignore
  // the host wants to play for letters and nobody is there yet
  const N = await party({ peers: 1, seed: 28 }),
    nr = () => N.host.room.session.rules.s;
  N.host.room.deal('horse');
  await until(N, () => 0, 3);
  const over = nr().phase === 'over';
  const second = N.person(false);
  second.bot = { input: (s) => play1(N, s) };
  const begun = await until(N, () => nr().turn >= 0 && nr().n.length === 2, 20);
  ok('the host starts alone: it begins when somebody comes', begun && !over && N.wrong === 0, `${nr().mode} ${nr().n.length}`); // prettier-ignore
  // ---------- several people at one computer ----------
  // the host's computer has three, the next one two, the last one is alone
  const MINE = carry({ name: 'Zoë "x" <b>', sig: 'zip', skin: '#965338', stats: { arm: 9, aim: 3, hands: 5, speed: 9, jump: 4 } }), // prettier-ignore
    made = find(MINE);
  const extra = (n, k) => ({
    name: `Extra ${n}${k}`,
    // one of them was made in the game, not one of the cast
    pick: n === 1 ? MINE : FOLK[(5 + n * 3 + k) % FOLK.length].id,
    spec: { ...SPEC, r: 0.05 + n * 0.01 + k * 0.005, kind: 1 + ((n * 2 + k) % 8), lvl: 0.5 },
    ball: { name: `Ball ${n}${k}`, kind: 'swirl', trait: 'true', col: ['#ff0000', '#00ff00', '#0000ff'] },
  });
  const sharing = (o) =>
    party({ peers: 3, people: (n) => [2, 1, 0][n] && Array.from({ length: [2, 1, 0][n] }, (_, k) => extra(n, k + 1)), ...o }); // prettier-ignore
  const Z = await sharing({ seed: 31, warm: true }),
    zs = () => Z.host.room.session.rules.s,
    wrong = [],
    met = new Set(),
    refilled = new Set();
  /** the body is who the rules say it is, with their ball and the meter they left with */
  const bodies = (Q) => (g) => {
    check(Q)(g);
    const s = g.room.session,
      r = s.rules.s,
      o = s.states[s.sure % 32];
    if (r.turn < 0 || r.wait || s.sure <= r.since + 1) return;
    const e = r.n.find((q) => q.slot === r.turn && q.person === r.person),
      c = find(e.pick),
      k = r.turn,
      id = `${k} ${r.person}`;
    met.add(id);
    if ((r.phase === 'set' && F(o, k, 'sig') !== sigIndex(c.sig)) || F(o, k, 'sSpeed') !== c.stats.speed)
      wrong.push(`${id}: character`);
    if (
      B(o, k, 'mode') === 1 &&
      (B(o, k, 'r') !== fit({ ...e.spec }).r || (r.phase === 'set' && B(o, k, 'kind') !== e.spec.kind))
    )
      wrong.push(`${id}: ball ${B(o, k, 'r')} ${B(o, k, 'kind')}`);
    if (g === Q.host && r.phase === 'set' && s.sure < r.since + 6 && r.since > 100 && F(o, k, 'meter') !== e.meter) wrong.push(`${id}: meter ${F(o, k, 'meter')} ${e.meter}`); // prettier-ignore
    if (e.meter && s.sure < r.since + 6 && !(r.phase === 'copy' && r.shot.sig)) refilled.add(id);
  };
  const go = async (Q, f, sec) => {
    for (let i = 0; i < sec * 10 && !f(); i++) await Q.run(0.1, bodies(Q));
    return f();
  };
  await go(Z, () => met.size === 6 && refilled.size > 0, 400);
  const line = zs()
    .n.map((q) => `${q.slot}${q.person}`)
    .join(' ');
  ok(
    'several people at one computer take turns, each with their own character, ball and meter',
    met.size === 6 && refilled.size > 0 && !wrong.length && fine(Z),
    `${line}, ${refilled.size} came back to a meter, ${say(Z)} ${wrong.slice(0, 3).join('; ')}`,
  );
  const names = Z.guests.map((g) =>
    zs()
      .n.map((q) => g.room.player(q.slot, q.person).name)
      .join(),
  );
  ok(
    'and everybody knows their names',
    new Set(names).size === 1 && names[0].includes('Extra 02') && names[0].includes('Extra 11'),
    names[0],
  );
  ok(
    'somebody made in the game is the same person on every computer',
    made.stats.speed === 9 && made.sig === 'zip' && Z.guests.every((g) => { const q = g.room.session.rules.s.n.find((q) => q.slot === 1 && q.person === 1); return q.pick === MINE && g.room.player(1, 1).pick === MINE && find(q.pick).stats.arm === 9; }), // prettier-ignore
    MINE.length + ' characters',
  );
  ok(
    'and a stranger cannot make a cheat of them',
    known(MINE) === MINE && carry(JSON.parse(MINE.slice(3))) === MINE && !known('me') && !known('me:') && !known('me:{') && !known('me:[]x') && !known('me:' + ' '.repeat(3000)) && Object.values(find('me:{"stats":{"arm":1e9,"aim":99,"hands":10,"speed":10,"jump":10},"sig":"x"}').stats).reduce((a, b) => a + b, 0) <= 30, // prettier-ignore
  );
  // whoever misses gets the letter, not their neighbour
  await go(Z, () => zs().phase === 'copy' && !zs().wait, 120); // only who copies can get one
  const before = JSON.stringify(zs().n.map((q) => q.letters)),
    heard = told(Z, 'letter').length;
  Z.idle = true;
  await go(Z, () => told(Z, 'letter').length > heard, 80);
  const [late] = told(Z, 'letter').at(-1) || [{}],
    sum = (t) => JSON.parse(t).reduce((a, b) => a + b, 0),
    after = JSON.stringify(zs().n.map((q) => q.letters));
  ok(
    'a letter goes to the one who missed',
    late.slot !== undefined &&
      sum(after) === sum(before) + 1 &&
      zs().n.find((q) => q.slot === late.slot && q.person === late.person)?.letters === late.n,
    `${before} -> ${after}, seat ${late.slot} person ${late.person}`,
  );
  Z.idle = false;
  // somebody wants to join them in the middle of a match: from the next one
  Z.guests[2].room.set({ people: [extra(2, 1)] });
  await Z.run(1, bodies(Z));
  const seat2 = Z.guests[2].room.slot,
    waits = Z.guests.every((g) => !g.room.seats[seat2].people.length);
  // the host goes, with three people
  const old = Z.host.room.slot;
  Z.kill(Z.host);
  const next = await go(Z, () => Z.guests.find((g) => !g.off && g.room.hosting && g.room.session?.ready), 20);
  await Z.run(4, check(Z));
  const r = next?.room.session.rules.s;
  ok('when a computer goes, all its people go', next && r.n.length === 3 && !r.n.some((q) => q.slot === old) && fine(Z), `${r?.n.map((q) => `${q.slot}${q.person}`).join(' ')}, ${say(Z)}`); // prettier-ignore
  next?.room.deal('horse');
  await Z.run(2);
  const n2 = next?.room.session.rules.s.n || [],
    e2 = n2.find((q) => q.slot === seat2 && q.person === 1),
    e1 = n2.find((q) => q.slot === next.room.slot && q.person === 1),
    e0 = n2.find((q) => q.slot === seat2 && q.person === 0);
  ok(
    'who came during a match plays in the next one, and a new host knows the balls of everybody',
    waits && n2.length === 4 && e2?.spec.r === extra(2, 1).spec.r && e1?.spec.r === extra(1, 1).spec.r && e0?.spec.kind === Z.guests[2].room.me.spec.kind && Z.wrong === 0, // prettier-ignore
    n2.map((q) => `${q.slot}${q.person}`).join(' '),
  );
  next?.room.deal('free');
  await Z.run(1.5);
  const st = next?.room.session.sim;
  ok('playing without letters, everybody is the first one again', st && Z.wrong === 0 && [next.room.slot, seat2].every((k) => st.players[k].sig === sigIndex(find(next.room.seats[k].pick).sig))); // prettier-ignore
}

/** four people who all have this one move, on worse and worse networks. Every confirmed tick of everybody is compared, not two a second */
function moveTable(id) {
  const who = FOLK.find((c) => c.sig === id);
  for (const o of [
    { ping: 0, jitter: 2, loss: 0 },
    { ping: 60, jitter: 40, loss: 0 },
    { ping: 120, jitter: 20, loss: 2 },
    { ping: 200, jitter: 28, loss: 10 },
    { ping: 200, jitter: 80, loss: 5 },
  ]) {
    const T = new Table({ peers: 4, ...o, twice: 1, seed: 900 + o.ping + o.jitter, pick: who.id }),
      sums = new Map(),
      aims = []; // for everybody: tick -> where they pointed
    let states = 0,
      differ = 0,
      first = '',
      off = 0,
      done = 0;
    const known = [];
    const play = (sec) =>
      T.run(sec, (q) => {
        (aims[q.slot] ||= new Map()).set(q.s.made, [...q.bot.aim]);
        for (let t = known[q.slot] ?? q.s.sure; t <= q.s.sure; t++) {
          const h = hashOf(q.s.states[t % 32]),
            was = sums.get(t);
          if (was === undefined) sums.set(t, h);
          else {
            states++;
            if (was !== h && ++differ === 1) first = `person ${q.slot}, tick ${t}`;
          }
        }
        known[q.slot] = q.s.sure + 1;
      });
    for (const q of T.seats)
      q.s.on((e, sure) => {
        if (!sure || e.type !== 'sig' || e.slot !== q.slot) return;
        done++;
        // it has to go where they point now, not where they pointed when they let go
        const i = q.s.logs[q.slot].at(e.tick);
        let t = e.tick;
        while (t < q.s.made && !aims[q.slot].has(t)) t++;
        const a = aims[q.slot].get(t);
        if (
          ['volley', 'wall', 'freeze'].includes(id) &&
          T.seats[0].s.over[q.slot][e.tick & 255] !== 1 && // the host had to guess
          a &&
          !(Math.abs(a[0] - i.ax / AIM) < 0.11 && Math.abs(a[1] - i.ay / AIM) < 0.01)
        )
          off++;
      });
    // until it has been done often enough to mean something
    let sec = 0;
    while (sec < 12 || (done < 8 && sec < 60)) play(4), (sec += 4);
    const S = T.seats.map((q) => q.s),
      upto = Math.min(...S.map((s) => s.sure)),
      events = T.seats.map((q) =>
        q.events
          .filter((e) => e[1] && e[0].type !== 'rule' && e[0].tick < upto)
          .map((e) => e[0].slot + e[0].type + (e[0].id || '') + e[0].tick)
          .join(),
      ),
      same = events.every((l) => l === events[0]),
      fixed = S.reduce((a, s) => a + s.stats.desync + s.stats.bad, 0);
    ok(
      `${id}, ${o.ping} ms, jitter ${o.jitter}, ${o.loss}% lost`,
      !differ && !T.wrong && same && !fixed && done >= 8 && !off && states > (sec * 60 - 60) * 2.5,
      `${done} done, ${states} states compared, ${differ} different ${first}` +
        (same ? '' : ', events differ') +
        (fixed ? `, ${fixed} repaired` : '') +
        (off ? `, ${off} went where they no longer pointed` : ''),
    );
    console.log(
      'MOVE ' +
        JSON.stringify({
          move: id,
          ping: o.ping,
          jitter: o.jitter,
          'loss %': o.loss,
          seconds: sec,
          done,
          states,
          differ,
          'went back': S.reduce((a, s) => a + s.stats.rolls, 0),
          'furthest (ticks)': Math.max(...S.map((s) => s.stats.depth.findLastIndex((n) => n))),
        }),
    );
  }
}

/** people who change places with their ball: what does everybody else see? The jump has to be a cut, for both in the same picture */
function swap(ping, loss) {
  const T = new Table({ peers: 4, ping, loss, jitter: 8 + ping * 0.1, twice: 1, seed: 40 + ping, pick: 'f1' }),
    path = new Map(), // state -> where every body and ball really was
    drawn = [],
    len = (a, b, i = 0) => Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]);
  let known = 0;
  const watch = (q) => {
    if (!q.slot)
      for (known = Math.max(known, q.s.sure - 20); known <= q.s.sure; known++) {
        const o = q.s.states[known % 32];
        path.set(
          known,
          T.seats.map((_, s) => [
            ...['x', 'y', 'z'].map((k) => o[pAt(s) + PI_[k]]),
            ...['x', 'y', 'z'].map((k) => o[bAt(s) + BI_[k]]),
          ]),
        );
      }
    for (const o of T.seats) {
      if (o === q || !q.s.sim.players[o.slot].on) continue;
      const v = q.s.view(o.slot);
      drawn.push([q.slot, o.slot, q.s.nowAt(), v.at, [v.x, v.y, v.z, v.bx, v.by, v.bz]]);
    }
  };
  // until enough people have done it
  const done = () => T.seats[0].events.filter(([e, sure]) => sure && e.type === 'sig' && e.id === 'swap').length;
  for (let sec = 0; sec < 20 || (done() < 9 && sec < 80); sec += 4) T.run(4, watch);
  let seen = 0,
    apart = 0,
    slid = 0,
    late = 0;
  for (const [e, sure] of T.seats[0].events) {
    if (!sure || e.type !== 'sig' || e.id !== 'swap') continue;
    const L = e.tick + 1,
      s = e.slot,
      a = path.get(L - 1)?.[s],
      b = path.get(L)?.[s];
    if (!a || !b || !path.has(L + 25) || len(a, b) < 1.5) continue; // too short to tell the two places apart
    for (const w of T.seats) {
      if (w.slot === s) continue;
      const l = drawn.filter((d) => d[0] === w.slot && d[1] === s && d[2] > L - 12 && d[2] < L + 22),
        // how far from the real way, before or after? Between the two nobody ever was
        off = (p, i) => {
          let m = Infinity;
          for (let t = L - 25; t <= L + 25; t++) if (path.has(t)) m = Math.min(m, len(p, path.get(t)[s], i));
          return m;
        },
        // the picture in which it moved the furthest at once
        cut = (i) => {
          const m = l.map((d, k) => (k ? len(d[4], l[k - 1][4], i) : 0));
          return m.indexOf(Math.max(...m));
        };
      const // is the ball on the way it had before the jump, or on the one after it? After a short jump it flies back through where it
        // just was: then it is on both, and that picture says nothing
        way = (d, from, to) => {
          let m = Infinity;
          for (let t = from; t <= to; t++) m = Math.min(m, len(d[4], path.get(t)[s], 3));
          return m < 0.2;
        },
        old = (d) => way(d, L - 12, L - 1),
        next = (d) => way(d, L, L + 12);
      const body = cut(0),
        early = l.findIndex((d, k) => k > body - 5 && k < body && next(d) && !old(d)),
        late_ = l.findIndex((d, k) => k >= body && k < body + 5 && !next(d)),
        ball = early >= 0 ? early : late_ >= 0 ? late_ + 1 : body;
      seen++;
      late = Math.max(late, l[body]?.[2] - L);
      if (body !== ball) apart++;
      const wide = Math.max(...l.slice(body, body + 12).flatMap((d) => [off(d[4], 0), off(d[4], 3)]));
      if (wide > 0.75) slid++;
      if (process.env.SIDE && (body !== ball || wide > 0.5))
        console.log(
          l
            .map((d) => [f(d[2], 1), f(d[3], 1), f(off(d[4], 0), 2), f(off(d[4], 3), 2)].join('/'))
            .slice(body - 3, body + 14)
            .join(' '),
        );
      if (process.env.SIDE) console.log('SWAP', w.slot, s, L, f(len(a, b), 1), body, ball, f(wide, 2));
    }
  }
  ok(
    `changing places, ${ping} ms, ${loss}% lost: a cut for everybody, body and ball in the same picture`,
    seen > 8 && !apart && !slid && T.wrong === 0,
    `${seen} seen, ${apart} not together, ${slid} slid, at most ${f(late, 0)} ticks late, ${T.wrong} states different`,
  );
}

/** in the lane of the 802 */
function traffic(peers, ping, loss) {
  // the same four however many moves there are: who is here decides how often the bus is hit
  const picks = ['f11', 'f12', 'f13', 'f0'],
    T = new Table({ peers, ping, loss, jitter: 8 + ping * 0.1, twice: 1, seed: 11, picks }),
    r = rng(5),
    held = new Set(),
    slow = T.seats.map(() => 0);
  // two walk to and fro over the lane, not at the same time, and stand still in the middle for a moment
  for (const q of T.seats.slice(0, 2)) {
    let n = 0;
    q.bot.input = (s) => {
      const p = s.sim.players[s.slot],
        k = (n++ + s.slot * 170) % 420,
        go = [k < 60 ? -8 : k < 240 ? -11 : -8, 3 - s.slot * 6],
        d = Math.hypot(go[0] - p.x, go[1] - p.z);
      return pack({
        mz: d > 0.4 ? 1 : 0,
        yaw: Math.atan2(go[0] - p.x, go[1] - p.z),
        b: d > 0.4 && Math.hypot(p.vx, p.vz) < 0.5 && n % 30 < 12 ? BTN.JUMP : 0,
      }); // there is a barrier on the way
    };
  }
  T.run(26, (q) => {
    const { lane, bus } = q.s.sim.phys.life,
      b = bus(q.s.sim.t);
    if (lane.go < 1) slow[q.slot]++;
    if (lane.go === 0) held.add(Math.round(lane.late));
    // the others stay on the pavement and throw at it for as long as it is there
    const { x, z } = q.s.sim.players[q.slot],
      home = [-8, q.slot * 3 - 6];
    if (q.slot > 1 && Math.hypot(home[0] - x, home[1] - z) > 1.5) q.bot.go = home;
    if (b && Math.abs(b.z) < 14) {
      q.bot.aim = [b.x, 1 + r() * 1.5, b.z + r() * 4 - 2];
      if (r() < 0.1) q.bot.next = 0;
    }
  });
  T.seats.forEach((q) => (q.still = true));
  T.run(1);
  const S = T.seats.map((q) => q.s),
    upTo = Math.min(...S.map((s) => s.sure)),
    hits = T.seats.map((q) =>
      q.events
        .filter(([e, sure]) => sure && e.type === 'hit' && /^bus/.test(e.e?.s) && e.tick < upTo)
        .map(([e]) => [e.slot, e.tick, e.e.s, e.e.v].join()),
    ),
    name = `the 802, ${peers} people, ${ping} ms, ${loss}% lost`;
  ok(
    name + ': everybody agrees',
    T.wrong === 0 && T.compared > (peers - 1) * 45 && S.every((s) => !s.stats.desync && !s.stats.bad),
    `${T.compared} states compared, ${T.wrong} different`,
  );
  ok(name + ': it waited for people', slow.every((n) => n > 60), `slowed down in ${slow} pictures, stood at ${held.size} different moments`); // prettier-ignore
  ok(
    name + ': balls hit it, for all in the same tick and as hard',
    hits[0].length > 3 && hits.every((l) => l.join(' ') === hits[0].join(' ')),
    `${hits.map((l) => l.length)} hits`,
  );
}

/** joining late, dropping out, coming back, the host leaving, changing the rules of nature, and letters */
async function dogs() {
  const { dAt } = await import('../game/js/net/snap.js'),
    { DK } = await import('../game/js/sim/state.js'),
    { Yard } = await import('../game/js/sim/dogs.js'),
    Dn = Object.fromEntries(DK.map((k, i) => [k, i]));
  // two computers make the same grid from the same garden, down to the last bit
  {
    const print = () => {
      const y = new Yard(newSim().phys, cf.walk, cf.dogs);
      return [y.n, hashOf(Float64Array.from([...y.x, ...y.y, ...y.z, ...y.next, ...y.edge, ...y.grid]))].join();
    };
    const [a, b] = [print(), print()];
    ok('everybody makes the same yard', a === b && +a.split(',')[0] > 1000, `${a} ${b}`);
  }
  for (const o of [
    { peers: 3, ping: 60, jitter: 10, loss: 0, seed: 5 },
    { peers: 3, ping: 120, jitter: 20, loss: 2, seed: 6 },
    { peers: 4, ping: 200, jitter: 28, loss: 10, seed: 7 },
  ].slice(...{ dogs: [0, 1], dogs2: [1, 2], dogs3: [2, 3] }[part])) {
    const P = new Party({ twice: 1, mode: 'free', ...o }),
      name = `dogs, ${o.peers} people, ${o.ping} ms, ${o.loss}% lost`,
      sums = new Map(), // tick -> the whole state, as whoever knew it first has it
      rest = new Map(), // the same for whether the dogs rest
      slide = [];
    let states = 0,
      differ = 0,
      first = '',
      took = 0,
      gave = 0,
      stole = 0;
    const each = (q) => {
      const s = q.room.session;
      if (!s?.ready || s.sure < 1) return;
      const from = q.known === undefined || q.known < s.first() ? s.first() : q.known;
      for (let t = Math.max(from, s.old + 1); t <= s.sure; t++) {
        const o = s.states[t % 32],
          h = hashOf(o),
          was = sums.get(t);
        if (was === undefined) {
          sums.set(t, h);
          rest.set(t, o[dAt(0) + Dn.rest]);
          // once for each tick: what became of the balls
          const b4 = sums.has(t - 1) && t - 1 >= s.old && s.states[(t - 1) % 32];
          for (let k = 0; b4 && k < 8; k++) {
            const m0 = b4[bAt(k) + BI_.mode],
              m1 = o[bAt(k) + BI_.mode];
            if (m1 === 5 && m0 !== 5) took++, (stole += m0 !== 3);
            if (m0 === 5 && m1 !== 5) gave++;
          }
        } else {
          states++;
          if (was !== h && ++differ === 1) first = `person ${q.n}, tick ${t}`;
        }
      }
      q.known = s.sure + 1;
      // what is drawn: no dog jumps
      for (let i = 0; i < 2; i++) {
        const v = s.dog(i),
          l = ((q.dogs ||= [])[i] ||= { t: 0 });
        // (a page that stood still and catches up shows a later moment, that is no jump)
        if (l.t && P.t - l.t < 40 && s.cur - l.cur < 4 && s.sim.dogs[i].on) slide.push(Math.hypot(v.x - l.x, v.y - l.y, v.z - l.z) / Math.max(1, (P.t - l.t) / 16.7)); // prettier-ignore
        Object.assign(l, { x: v.x, y: v.y, z: v.z, t: P.t, cur: s.cur, act: s.sim.dogs[i].act });
      }
    };
    const all = () => P.guests.filter((g) => !g.off).map((g) => g.room.session),
      resting = () => all().every((s) => s.states[s.sure % 32][dAt(0) + Dn.rest] > 0);
    await P.run(1, each);
    P.host.room.start();
    await P.run(30, each);
    for (let i = 0; i < 20 && !took; i++) await P.run(5, each); // until a dog has carried one
    const early = took;
    const late = P.person(false);
    await P.run(10, each);
    ok(
      `${name}: whoever comes late has them too`,
      late.room.session?.ready &&
        late.room.session.sim.dogs.every((d) => d.on) &&
        late.known > 0 &&
        !differ &&
        !P.wrong,
      `${states} ticks compared, ${differ} different ${first}`,
    );
    P.host.room.deal('horse');
    await P.run(5, each);
    const lain = resting(),
      before = took;
    await P.run(5, each);
    const calm = took === before;
    // the end of a match, the way it ends by itself: nobody is left to play against
    const r = P.host.room.session.rules.s;
    ok(`${name}: HORSE sends them to lie down, on every computer in the same tick`, lain && calm && r.rest > 0, `since tick ${r.rest}`); // prettier-ignore
    // the match ends: in one tick everybody but the first is out, for all rules alike, and the rules see that it is over
    const end = Math.max(...all().map((s) => s.cur)) + 60;
    for (const { rules } of all()) {
      const tick = rules.tick;
      rules.tick = function (t, ...a) {
        tick.call(this, t, ...a);
        if (t !== end) return;
        this.s.n.forEach((q, i) => i && (q.letters = 5));
        this.over();
      };
    }
    await P.run(4, each);
    const won = all().every((s) => s.rules.s.phase === 'over'),
      up = !resting() && all().every((s) => !s.states[s.sure % 32][dAt(0) + Dn.rest]);
    ok(`${name}: the match is over, and they get up again`, won && up, `${won} ${up}`);
    // a match that is won just before another one begins must not wake them in the second
    P.host.room.deal('horse');
    await P.run(1, each);
    const soon = Math.max(...all().map((s) => s.cur)) + 20;
    for (const { rules } of all()) {
      const tick = rules.tick;
      rules.tick = function (t, ...a) {
        tick.call(this, t, ...a);
        if (t !== soon) return;
        this.s.n.forEach((q, i) => i && (q.letters = 5));
        this.over();
      };
    }
    while (P.host.room.session.sure <= soon) await P.run(0.02, each);
    P.host.room.deal('horse');
    await P.run(3, each);
    ok(`${name}: another match right after it: they stay down`, resting() && P.host.room.session.rules.s.phase !== 'over', `won in tick ${soon}, the next one began in ${P.host.room.session.rules.s.rest}`); // prettier-ignore
    P.host.room.deal('free');
    await P.run(20, each);
    // long enough to mean something
    for (let i = 0; i < 20 && took < 5; i++) await P.run(5, each);
    // somebody goes while a dog has their ball
    let left = null;
    for (let i = 0; i < 900 && !left; i++) {
      await P.run(0.1, each);
      const d = P.host.room.session.sim.dogs.find((d) => d.ball && d.ball - 1 !== P.host.room.slot && d.held < 6);
      if (d) left = P.guests.find((g) => !g.off && g.room.slot === d.ball - 1);
    }
    const slot = left?.room.slot;
    if (left) {
      left.off = true;
      left.room.leave();
    }
    let ghost = 0;
    await P.run(8, (q) => {
      each(q);
      const s = q.room.session;
      if (slot === undefined || !s) return;
      const o = s.states[s.sure % 32];
      for (let i = 0; i < 2; i++) if (!o[pAt(slot) + PI_.on] && o[dAt(i) + Dn.ball] === slot + 1) ghost++;
    });
    ok(`${name}: its owner leaves, and no dog has a ball of nobody`, left && !P.host.room.session.sim.players[slot].on && !ghost, `seat ${slot}`); // prettier-ignore
    const fixed = all().reduce((a, s) => a + s.stats.desync + s.stats.bad, 0),
      worst = at(slide, 1);
    ok(
      `${name}: every state of every tick is the same for all`,
      !differ && !P.wrong && !fixed && states > 5000,
      `${states} ticks compared, ${differ} different ${first}, ${P.compared} checked by the game itself, ${P.wrong} different, ${fixed} repaired`,
    );
    ok(`${name}: they really carry balls, only loose ones, and give them back`, early > 0 && took > 4 && !stole && took - gave <= 2, `${took} taken, ${gave} given back, ${stole} that were not lying about`); // prettier-ignore
    ok(`${name}: no dog jumps on screen`, worst < 0.35, `${f(worst * 100)} cm in a picture at most, ${f(at(slide, 0.99) * 100)} in 99 of 100`); // prettier-ignore
  }
}
async function people() {
  const P = new Party({ peers: 4, ping: 80, jitter: 12, loss: 2, twice: 1, seed: 3, mode: 'horse' }),
    rs = () => P.guests.filter((g) => !g.off).map((g) => g.room),
    live = (r) => r.session.live.map((l) => (l.from < Infinity && l.to === Infinity ? 1 : 0)).join('');
  const agree = (n) => {
    const l = rs().map((r) => r.session);
    ok(
      n,
      P.wrong === 0 && l.every((s) => s?.ready && s.cur - s.sure < 15),
      `${P.compared} compared, ${P.wrong} different, ticks ${l.map((s) => s?.cur)}`,
    );
  };
  await P.run(1);
  ok('everybody sits down', rs().every((r) => r.people.length === 4) && new Set(rs().map((r) => r.slot)).size === 4);
  P.host.room.start();
  await P.run(6);
  agree('the game starts');
  const late = P.person(false);
  await P.run(3);
  agree('somebody joins late');
  ok(
    'and is in the simulation of all',
    rs().every((r) => live(r) === '11111'.padEnd(MAXP, '0')),
    live(rs()[0]),
  );
  // pull a cable for 15 seconds, long enough to be declared away
  const q = P.guests[2],
    slot = q.room.slot,
    before = q.room.session;
  for (const e of [...q.ends, ...(q.wires || [])]) e.stuck = true;
  await P.run(3);
  ok(
    'the others play on while one is cut off',
    P.host.room.session.cur - P.host.room.session.sure < 15 && P.host.room.session.stats.stalled < 5,
  );
  ok('the one who is cut off stands still, not astray', before.cur - before.sure <= 15, before.cur - before.sure);
  await P.run(14);
  ok(
    'and is back in the same seat',
    q.room.session === before && q.room.slot === slot && P.host.room.seats[slot].here,
    'seat ' + slot,
  );
  agree('with the same state');
  const stops = before.stats.stalled;
  await P.run(6);
  ok('and plays on without stopping', before.stats.stalled - stops < 5, before.stats.stalled - stops + ' stops in 6 s');
  // everybody's computer stands still for a while: a laptop that wakes up, a slow one that loads something
  const all = P.guests.filter((g) => !g.off),
    seated = () => all.map((g) => g.room.hosting + ' ' + g.room.people.filter((s) => s.here).length).join();
  const was = seated();
  P.t += 6000;
  for (const g of all) (g.next += 6000), g.room.tick(); // timers run before what came in is read
  await P.run(4);
  ok('nobody is thrown out because our own page froze', seated() === was, `${was} then ${seated()}`);
  agree('and all agree after that');
  // the host moves a slider
  P.host.room.session.issue({ type: 'tune', path: 'move.run', v: 9 });
  await P.run(2);
  ok(
    'a changed number changes for everybody at the same tick',
    rs().every((r) => r.session.tuned.move?.run === 9) && P.wrong === 0,
    JSON.stringify(rs().map((r) => r.session.tuned)),
  );
  // one number goes wrong on one computer
  const hurt = P.guests[1].room.session;
  const old = P.wrong;
  const warn = console.warn;
  console.warn = () => {};
  hurt.sim.players[2].x += 0.01;
  for (const o of hurt.states) o[pField(2, 'x')] += 0.01;
  await P.run(4);
  console.warn = warn;
  const rep = hurt.reports[0];
  ok(
    'a computer that disagrees is noticed',
    hurt.stats.desync > 0 && !!rep,
    rep && `first difference: ${rep.first}, ${rep.fields[0]?.mine} should be ${rep.fields[0]?.theirs}`,
  );
  const wrong = P.wrong;
  await P.run(3);
  ok('and put right', P.wrong === wrong && wrong > old, `${wrong - old} wrong states before it was fixed`);
  P.wrong = 0;
  // the host pulls out without a word
  const t = P.guests[1].room.session.cur;
  P.kill(P.host);
  await P.run(9);
  const heir = rs().find((r) => r.hosting);
  ok(
    'the next one becomes the host',
    heir && rs().every((r) => r.boss === heir.slot && r.session?.ready),
    heir && 'seat ' + heir.slot,
  );
  ok('and the game goes on', heir?.session.cur > t + 200, `${heir?.session.cur - t} ticks in 9 s`);
  agree('with one truth');
  ok(
    'the old host is out of the simulation',
    rs().every((r) => live(r) === '01111'.padEnd(MAXP, '0')),
    live(rs()[0]),
  );
  const letters = rs().map((r) => JSON.stringify(r.session.rules.s.n));
  ok('everybody has the same letters', new Set(letters).size === 1, letters[0]);
  // a polite goodbye
  heir.leave();
  P.guests.find((g) => g.room === heir).off = true;
  const t2 = rs()[0].session.cur;
  await P.run(4);
  ok(
    'a host who says goodbye is replaced at once',
    rs().some((r) => r.hosting) && rs()[0].session.cur - t2 > 100,
    `${rs()[0].session.cur - t2} ticks in 4 s`,
  );
  agree('again with one truth');
  void late;
  for (const r of rs()) r.leave();
}
/** the games themselves: letters, one ball between two people, and who may not come in */
async function play() {
  // letters from start to end, without a network in the way
  const H = new Party({ peers: 3, ping: 40, jitter: 4, loss: 0, seed: 11, mode: 'horse' });
  await H.run(1);
  H.host.room.start();
  // until somebody has a letter: how soon that is depends on how the ball flies, but it has to come
  const lettered = () => H.guests[0].events.some((e) => e[0].what === 'letter');
  for (let i = 0; i < 18 && !lettered(); i++) await H.run(10);
  await H.run(5);
  const said = H.guests.map((g) =>
      g.events
        .filter((e) => e[0].type === 'rule')
        .map((e) => `${e[0].tick} ${e[0].slot} ${e[0].what}${e[0].why || ''}${e[0].n ?? ''}`),
    ),
    n = Math.min(...said.map((l) => l.length)) - 2;
  ok(
    'three people hear the same match',
    n > 8 && said.every((l) => l.slice(0, n).join() === said[0].slice(0, n).join()),
    n + ' things said',
  );
  const count = {};
  for (const s of said[0]) count[s.split(' ')[2]] = (count[s.split(' ')[2]] || 0) + 1;
  ok(
    'shots are called, made or missed, and cost letters',
    count.called && Object.keys(count).some((k) => k.startsWith('letter')) && count.turn > 2,
    JSON.stringify(count),
  );

  // one ball between two people who stand still and face each other
  const C = new Party({ peers: 2, ping: 100, jitter: 8, loss: 2, seed: 4, mode: 'catch' });
  C.guests.forEach((g) => (g.still = true));
  await C.run(1);
  C.host.room.start();
  await C.run(2);
  const passes = await playCatch(C, 14);
  ok(
    'a ball is thrown to somebody else, who catches and keeps it',
    passes >= 2,
    `${passes} passes, best row ${C.host.room.session.rules.s.best}`,
  );
  ok('and all computers agree on it', C.wrong === 0 && C.compared > 10, `${C.compared} compared`);

  // somebody with another version
  const D = new Party({ peers: 2, ping: 20, seed: 6, digest: (i) => 'v' + i });
  await D.run(1);
  D.host.room.start();
  await D.run(2);
  ok(
    'another version of the place is refused politely',
    D.guests[1].room.over && D.guests[1].said.some(([w, x]) => w === 'end' && /version/.test(x.why)),
    D.guests[1].said.at(-1)?.[1]?.why,
  );
  // characters: shown to everybody at once, the same numbers everywhere, twice the same one is fine
  const K = new Party({ peers: 4, ping: 120, jitter: 10, loss: 2, seed: 8 }),
    now = () => K.guests.filter((g) => g.room.slot >= 0),
    want = {}, // seat -> what they should be playing
    pick = (g, id) => (g.room.set({ pick: id }), (want[g.room.slot] = id)),
    // does everybody see this in the room, and has everybody's simulation got the numbers for it?
    shown = () => now().every((g) => Object.entries(want).every(([s, id]) => g.room.seats[s]?.pick === id)),
    plays = () =>
      now().every((g) =>
        Object.entries(want).every(([s, id]) => {
          const p = g.room.session.sim.players[s],
            c = FOLK.find((f) => f.id === id) || FOLK[0];
          return (
            p.sig === sigIndex(c.sig) &&
            p.sArm === c.stats.arm &&
            p.sSpeed === c.stats.speed &&
            p.tall === c.look.body.height
          );
        }),
      ),
    say = () => JSON.stringify(want);
  await K.run(1);
  K.guests.forEach((g) => (want[g.room.slot] = FOLK[g.n % FOLK.length].id));
  pick(K.guests[2], 'f1'); // like guest 1
  await K.run(0.3);
  ok('a character somebody looks at is shown to everybody, two may take the same', shown(), say());
  K.guests[1].room.set({ pick: 'nobody' });
  want[K.guests[1].room.slot] = '';
  await K.run(0.6);
  ok('one that does not exist is not', shown(), say());
  pick(K.guests[1], 'f2');
  K.host.room.start();
  await K.run(3);
  const begun = shown() && plays();
  pick(K.guests[3], 'f2');
  await K.run(1);
  const changed = shown() && plays(),
    late = K.person(false);
  await K.run(3);
  want[late.room.slot] = FOLK[late.n % FOLK.length].id;
  ok(
    'the same stats on every computer: at the start, after a change, for somebody late',
    begun && changed && shown() && plays(),
    say(),
  );
  // a match begins while balls are in the air
  for (let i = 0; i < 40 && !K.host.room.session.sim.balls.some((b) => b.mode === 2); i++) await K.run(0.1);
  const flying = K.host.room.session.sim.balls.some((b) => b.mode === 2);
  K.host.room.deal('horse');
  await K.run(1);
  const g1 = K.guests[1];
  g1.room.set({ pick: 'f0' });
  await K.run(1);
  const kept = shown() && plays();
  K.host.room.deal('horse');
  want[g1.room.slot] = 'f0';
  await K.run(1);
  ok('in a match for letters a new character waits for the next game', flying && kept && shown() && plays(), say());
  ok('all that without a difference', K.wrong === 0 && K.compared > 20, K.compared + ' compared');
  const print = digest(newSim(), 'x');
  useCast(FOLK.map((c, i) => (i ? c : { ...c, stats: { ...c.stats, arm: 6 } })));
  const other = digest(newSim(), 'x');
  useCast(FOLK);
  ok('somebody with other stats in their files does not get in', print !== other && print === digest(newSim(), 'x'));
  useCast(
    FOLK.map((c, i) => (i ? c : { ...c, look: { body: { ...c.look.body, height: c.look.body.height + 0.01 } } })),
  );
  const taller = digest(newSim(), 'x');
  useCast(FOLK);
  ok('nor with a character one centimetre taller', taller !== print);
  // however many people there are, and the real ones
  {
    const { CAST } = await import('../game/js/cast/index.js'),
      { become, heightOf, known } = await import('../game/js/net/cast.js');
    const lost = CAST.filter((c) => !SIGS.some((s, i) => i && s.id === c.sig)).map((c) => c.id + ' ' + c.sig);
    ok("every real person's move is in the simulation", !lost.length, lost.join(', '));
    for (const l of [CAST, Array.from({ length: 40 }, (_, i) => ({ ...FOLK[i % FOLK.length], id: 'm' + i }))]) {
      useCast(l);
      const s = newSim(),
        bad = l.filter((c) => {
          s.join(7, 0, 0, 0, 0);
          become(s, 7, c.id);
          const p = s.players[7];
          return (
            known(c.id) !== c.id ||
            p.sArm !== c.stats.arm ||
            p.sJump !== c.stats.jump ||
            p.tall !== heightOf(c) ||
            SIGS[p.sig].id !== c.sig
          );
        });
      ok(
        `${l.length} people can all be played`,
        !bad.length && digest(newSim(), 'x') !== print,
        bad.map((c) => c.id).join(),
      );
    }
    useCast(FOLK);
  }
  const F = new Party({ peers: 6, ping: 20, seed: 6 });
  await F.run(1);
  const seventh = F.person(false);
  await F.run(1);
  const full = seventh.room.over;
  F.host.room.choose({ size: MAXP });
  const again = F.person(false);
  await F.run(1);
  ok(`six at a table, unless the host picks ${MAXP}`, full && !again.room.over && F.host.room.people.length === 7);
  const E = new Party({ peers: MAXP, ping: 20, seed: 6, size: MAXP });
  await E.run(1);
  const extra = E.person(false);
  await E.run(1);
  ok(
    `a ${MAXP + 1}th person is told the table is full`,
    extra.room.over && extra.said.some(([w, x]) => w === 'end' && /full/.test(x.why)),
  );
}
function pField(slot, name) {
  return 2 + slot * PK.length + PK.indexOf(name);
}
/** throw to each other with nothing but inputs, a bit too well */
async function playCatch(P, sec) {
  const ids = P.guests.map((g) => g.room.session);
  const plan = {};
  for (const g of P.guests) {
    g.still = false;
    g.bot.input = (s) => {
      const p = s.sim.players[s.slot],
        o = s.sim.players[1 - s.slot],
        mine = s.sim.balls[s.slot],
        his = s.sim.balls[1 - s.slot],
        d = Math.hypot(o.x - p.x, o.z - p.z),
        yaw = Math.atan2(o.x - p.x, o.z - p.z),
        q = (plan[s.slot] ||= { hold: 0, wait: 0 });
      let b = BTN.FACE,
        mz = d > 5.4 ? 0.5 : d < 4.4 ? -0.5 : 0;
      if (mine.mode === 1) {
        if (++q.wait > 50) {
          if (p.power < 0.33 && q.wait < 160) b |= BTN.THROW;
          else q.wait = 0;
          mz = 0;
        }
      } else q.wait = 0;
      if (his.mode > 1 && catchDist(p, his) < 0.75) b |= s.cur % 2 ? BTN.CATCH : 0;
      if (his.mode > 1) mz = 0;
      return pack({ b, yaw, mz, aim: { x: o.x, y: o.y + 1.2, z: o.z } });
    };
  }
  await P.run(sec);
  void ids;
  return P.guests[0].events.filter(([e, sure]) => sure && e.type === 'steal' && e.keep).length;
}

/** everything a hostile or broken computer could send */
async function rubbish() {
  const { getTicks, putTicks, Reader, Writer, Bad, KIND, MAXPACK } = await import('../game/js/net/wire.js');
  const clean = await import('../game/js/net/clean.js'),
    snap = await import('../game/js/net/snap.js'),
    tr = await import('../game/js/net/transport.js');
  const r = rng(99),
    int = (n) => Math.floor(r() * n);
  // the codec: what goes in comes out
  const blankI = { b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ax: 0, ay: 0, az: 0 },
    any = () => ({
      b: int(65536),
      mx: int(255) - 127,
      mz: int(255) - 127,
      yaw: int(65536),
      pitch: int(65536) - 32768,
      ax: int(65536) - 32768,
      ay: int(65536) - 32768,
      az: int(65536) - 32768,
    });
  let wrong = 0,
    most = 0;
  for (let k = 0; k < 400; k++) {
    const l = [any()];
    for (let i = 1; i < 60; i++) l.push(r() < 0.5 ? l[i - 1] : r() < 0.5 ? any() : { ...l[i - 1], yaw: int(65536) });
    const w = new Writer(4000),
      last = putTicks(w, (t) => l[t], blankI, 0, 59, 4000, null),
      got = [];
    most = Math.max(most, w.n);
    getTicks(new Reader(w.done()), blankI, 0, (t, i) => void got.push({ ...i }));
    if (last !== 59 || got.length !== 60 || got.some((g, i) => Object.keys(g).some((f) => g[f] !== l[i][f]))) wrong++;
  }
  ok('inputs survive packing', wrong === 0, `400 runs, 60 random ticks take at most ${most} bytes`);
  // a table that is being shouted at
  const T = new Table({ peers: 3, ping: 40, jitter: 5, loss: 0, seed: 8 });
  const sample = { host: [], guest: [] };
  for (const [q, k] of [
    [T.seats[0], 'host'],
    [T.seats[1], 'guest'],
  ]) {
    const packet = q.s.packet.bind(q.s);
    q.s.packet = (s, a) => (sample[k].length < 200 && sample[k].push(a.slice()), packet(s, a));
    q.raw = packet;
  }
  T.run(2);
  let threw = 0,
    n = 0;
  const shout = (q, from, a) => {
    n++;
    const p = q.s.peers.get(from);
    p.count = 0; // (the limit on how many is tested below)
    try {
      q.raw(from, a);
    } catch (e) {
      threw++;
      if (threw < 4) console.log(e);
    }
  };
  const kinds = [
    [T.seats[0], 'host', 2, KIND.GUEST],
    [T.seats[1], 'guest', 0, KIND.HOST],
  ];
  // the guest being shouted at must believe it is the host talking, so its state may go wrong: what matters is that it survives
  for (let k = 0; k < 30000; k++) {
    const [q, s, from, kind] = kinds[k % 2];
    let a;
    if (k % 5 === 0) a = Uint8Array.from({ length: int(80) }, () => int(256));
    else if (k % 5 === 1) (a = Uint8Array.from({ length: 20 + int(300) }, () => int(256))), (a[0] = kind);
    else {
      a = sample[s][int(sample[s].length)].slice(0, k % 5 === 2 ? undefined : 1 + int(200));
      for (let j = 1 + int(4); j--; ) a[int(a.length)] = int(256);
    }
    shout(q, from, a);
    if (k % 1000 === 0) T.run(0.02);
  }
  ok(
    'rubbish packets never break anything',
    threw === 0,
    `${n} sent, ${T.seats[0].s.stats.bad + T.seats[1].s.stats.bad} thrown away`,
  );
  const H = T.seats[0].s;
  T.run(1);
  ok('and the host plays on with sane numbers', snap.sane(H.sim.save()) && H.cur - H.sure < 15, `tick ${H.cur}`);
  const seen = H.stats.bad;
  for (let i = 0; i < 3000; i++) T.seats[0].raw(2, sample.host[0]);
  ok('a flood is cut off', H.stats.bad - seen > 2000);
  // messages
  threw = 0;
  const words = [
    'cmd',
    'desync',
    'ask',
    'hello',
    'me',
    'room',
    'begin',
    'welcome',
    'sig',
    'know',
    'up',
    'loaded',
    'q',
    'p',
    'report',
    'no',
    'stop',
    'bye',
    '__proto__',
  ];
  const thing = (d = 0) => {
    const k = int(d > 3 ? 7 : 10),
      flat = [null, -1, 1e308, 'x'.repeat(int(50)), true, int(100), '<img src=x onerror=alert(1)>'];
    if (k < 7) return flat[k];
    const t = () => thing(d + 1);
    if (k === 7) return [t(), t()];
    if (k === 8)
      return {
        slot: t(),
        type: ['join', 'tune', 'start', 'constructor'][int(4)],
        tick: t(),
        seq: int(9),
        path: 'move.run',
        v: 3,
      };
    return { m: t(), c: t(), me: t(), seats: t() };
  };
  const P = new Party({ peers: 3, ping: 10, seed: 5 });
  await P.run(1);
  P.host.room.start();
  await P.run(2);
  const warn = console.warn;
  console.warn = () => {};
  for (let k = 0; k < 20000; k++) {
    const m = {
      ...(typeof thing(1) === 'object' ? thing(1) : {}),
      t: words[int(words.length)],
      c: thing(1),
      slot: thing(3),
      v: 1,
      to: int(9),
    };
    if (['bye', 'no', 'stop'].includes(m.t)) continue;
    const g = P.guests[1];
    try {
      const door = P.host.room.links.get(g.room.slot);
      if (door) (door.n = 0), P.host.room.fromGuest(door, m);
      P.host.room.session?.message(2, m);
      if (!g.room.over && k % 3 === 0 && !['begin', 'up'].includes(m.t)) g.room.fromHost(m, g.room.up);
    } catch (e) {
      threw++;
      if (threw < 4) console.log(JSON.stringify(m), e);
    }
  }
  console.warn = warn;
  ok('rubbish messages never break anything', threw === 0);
  await P.run(1);
  const hs = P.host.room.session;
  ok('and the host still plays', hs && snap.sane(hs.sim.save()) && hs.cur - hs.sure < 15 && {}.x === undefined);
  // pieces of a state
  const s = newSim(),
    good = s.save();
  const J = new snap.Joiner();
  let whole = null;
  for (const p of snap.pieces(1, good, { a: 1 })) whole = J.add(p) || whole;
  ok(
    'a state survives being cut in pieces',
    whole && snap.differ(whole.state, good).length === 0 && whole.info.a === 1,
  );
  let caught = 0;
  for (let k = 0; k < 500; k++) {
    const l = [...snap.pieces(2, good, { a: 1 })].map((p) => p.slice());
    for (let j = 0; j < 3; j++) {
      const p = l[int(l.length)];
      p[int(p.length)] = int(256);
    }
    try {
      for (const p of l) J.add(p);
    } catch {
      caught++;
    }
  }
  ok('a damaged state is refused or harmless', caught > 50, caught + ' of 500 refused');
  // text and looks
  const evil = JSON.parse('{"__proto__":{"x":1},"a":{"constructor":1,"b":[1,{"c":"\\u202eabc\\u0000"}]}}'),
    d = clean.data(evil);
  ok(
    'looks are plain and small',
    d.x === undefined &&
      !Object.hasOwn(d, '__proto__') &&
      d.a.b[1].c === 'abc' &&
      d.a.constructor === Object &&
      clean.data({ a: 'x'.repeat(50) }, 10) === null &&
      clean.data({ a: { b: { c: { d: { e: { f: { g: { h: 1 } } } } } } } }) === null,
  );
  ok(
    'names lose their tricks',
    clean.name(' \u202eA\u200bda\n ') === 'A da' &&
      clean.name({}) === 'Somebody' &&
      clean.name('x'.repeat(99)).length === 16,
  );
  const inv = tr.fromInvite(
    tr.toInvite({ type: 'offer', sdp: 'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n' }),
  );
  let no = 0;
  for (const x of [
    '',
    'RISKY1.',
    'RISKY1.' + 'A'.repeat(100),
    tr.toInvite({ type: 'offer', sdp: 'v=0\r\nm=audio 9 x\r\n' }),
  ])
    try {
      tr.fromInvite(x);
    } catch {
      no++;
    }
  ok('invites survive copying, and others are refused', inv.sdp.includes('m=application') && no === 4);
  void [Bad, MAXPACK, SPEC, place, cf];
  // the post office
  const { rooms } = await import('../rooms.mjs');
  const R = rooms({ wait: 300 }),
    srv = http.createServer((q, a) => R.handle(q, a));
  await new Promise((k) => srv.listen(0, '127.0.0.1', k));
  const ask = async (w, b, h = {}) => {
    const x = await fetch(`http://127.0.0.1:${srv.address().port}/net/${w}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...h },
      body: typeof b === 'string' ? b : JSON.stringify(b),
    });
    return [x.status, await x.json()];
  };
  const [, h] = await ask('host', {}),
    [, g] = await ask('join', { code: h.code.toLowerCase() }),
    [, g2] = await ask('join', { code: h.code });
  await ask('send', { ...g, to: 'host', m: { hi: 1 } });
  const [, box] = await ask('poll', { ...h });
  ok(
    'a room code brings two people together',
    /^[A-Z]{4}$/.test(h.code) && box.mail[0]?.from === g.id && box.mail[0].m.hi === 1,
  );
  const st = [];
  st.push((await ask('send', { ...g, to: g2.id, m: {} }))[0]); // guests cannot write to each other
  st.push((await ask('poll', { ...g, key: g2.key }))[0]);
  st.push((await ask('poll', { ...g, id: 'host' }))[0]);
  st.push((await ask('send', { ...g, to: 'host', m: { x: 'y'.repeat(20000) } }).catch(() => [413]))[0]);
  st.push((await ask('host', {}, { origin: 'http://elsewhere.example' }))[0]);
  st.push((await ask('host', '{', {}))[0]);
  st.push((await ask('constructor', {}))[0]);
  ok('and nothing else', st.join() === '400,403,403,413,403,400,404', st.join());
  let codes = [];
  for (let i = 0; i < 20; i++) codes.push((await ask('join', { code: 'AAAAA' }))[0]);
  ok('guessing codes is stopped', codes.includes(429), codes.join());
  // twenty side by side: one after another, a busy computer needs more than the ten seconds that are counted
  const many = [];
  for (let i = 0; i < 50 && !many.includes(429); i++)
    many.push(...(await Promise.all(Array.from({ length: 20 }, () => ask('hello', {})))).map(([x]) => x));
  ok('so is asking too often', many.includes(200) && many.includes(429));
  R.stop();
  srv.closeAllConnections?.();
  srv.close();
}

/** what going back 12 ticks costs. Runs alone, after everything else */
function cost(peers) {
  const Q = new Table({ peers, ping: 200, jitter: 5, loss: 0, seed: 12 });
  Q.run(4);
  const q = Q.seats[1].s,
    ms = [];
  q.acts.delete = () => false; // here we also replay ticks that are final, and what the rules did in them is needed again
  for (let i = 0; i < 400; i++) {
    if (i % 8 === 0) Q.run(0.05);
    const kept = q.sure;
    q.sure = 0;
    q.dirty = q.cur - 12;
    const t0 = performance.now();
    q.rollback();
    ms.push(performance.now() - t0);
    q.sure = kept;
    q.redo = undefined;
  }
  Q.run(1);
  ok(`going back so often with ${peers} people changed nothing`, Q.wrong === 0, Q.compared + ' compared');
  // the machine may be busy with other things: the fastest tenth is what the code itself costs
  ok(
    `going back 12 ticks with ${peers} people is quick enough`,
    at(ms, 0.1) < (peers > 4 ? 6 : 3),
    `${f(at(ms, 0.1), 2)} ms when nothing else is in the way, typically ${f(at(ms, 0.5), 2)}, 95%: ${f(at(ms, 0.95), 2)}`,
  );
}

/** how late do we hear that somebody let go of the ball? If that is before it leaves their hand, nothing has to be corrected */
function throws(peers, ping, loss, sec, arm) {
  if (arm) T_.throw.arm = T_.throw.armBack = arm / 60;
  const Q = new Table({
      peers,
      ping,
      loss,
      jitter: 8 + ping * 0.1,
      twice: loss ? 1 : 0,
      seed: peers * 100 + ping + loss,
    }),
    late = { one: [], two: [] }, // one hop: to or from the host. Two: from guest to guest
    gone = []; // ticks between letting go and the ball leaving, to be sure
  let exact = 0,
    n = 0;
  Q.run(sec);
  for (const q of Q.seats) {
    const let_ = new Map();
    for (const [e, sure, cur] of q.events) {
      if (e.slot === q.slot || e.tick < 120) continue;
      if (e.type === 'release' && !let_.has(e.key)) {
        let_.set(e.key, 1);
        late[q.slot && e.slot ? 'two' : 'one'].push(cur - e.tick);
      }
    }
    if (q.slot) continue;
    const r = new Map();
    for (const [e, sure] of q.events)
      if (sure && e.type === 'release') r.set(e.slot, e.tick);
      else if (sure && e.type === 'throw' && r.has(e.slot)) gone.push(e.tick - r.get(e.slot));
  }
  console.log(
    'THROWS ' +
      JSON.stringify({
        peers,
        ping,
        loss,
        arm,
        wrong: Q.wrong,
        delay: Q.seats.slice(1).map((q) => q.s.delay),
        gone: [at(gone, 0), at(gone, 1)],
        late,
      }),
  );
}
