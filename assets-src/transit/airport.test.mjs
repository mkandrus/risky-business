// The airport's rules, without the screen: what becomes of balls you left, what the board says, who you can put up.
//   node assets-src/transit/airport.test.mjs          add `list` to read some boards
import { strangerFor } from '../../game/js/transit/strangers.js';
import assert from 'node:assert';
const B = await import('../../game/js/transit/baggage.js'),
  { options } = await import('../../game/js/secrets.js'),
  { PLACES } = await import('../../game/js/places.js');
let h = 7;
const rnd = () => (h = (h * 48271) % 2147483647) / 2147483647,
  /* the next answers, then a half */
  say =
    (...l) =>
    () =>
      l.length ? l.shift() : 0.5;
let n = 0;
const ball = (o = {}) => ({
    id: 'b' + n++,
    name: 'Gub',
    kind: 'swirl',
    col: ['#fff'],
    seed: 0,
    bond: 40,
    scuffs: [],
    state: 'pocket',
    ...o,
  }),
  left = (o = {}, w = {}) => ball({ state: 'left', wait: { at: 'bangkok', p: [0, 0, 0], ...w }, ...o }),
  save = (...balls) => ({ v: 1, balls, fav: null, at: 'valparaiso', stats: {} });

/* what can have become of it. Draws: is it still there? is somebody at the carousel with one? which? */
let b = left(),
  S = save(b),
  r = B.setOut(S, 'bangkok', say(0.1));
assert(r.stays[0] === b && b.state === 'left' && !b.wait.away);
const two = [left(), left()];
r = B.setOut(save(...two), 'bangkok', say(0.9, 0.9, 0.99));
assert(r.moved.length === 2 && two.every((q) => q.wait.away && q.state === 'left') && !r.claimed.length, 'missing this time');
B.setOut(save(...two), 'perugia', say(0.99, 0.99));
assert(!two[0].wait.away, 'back in its place once you are somewhere else');
r = B.setOut(S, 'bangkok', say(0.9, 0.1));
assert(r.claimed[0] === b && !r.moved.length && b.state === 'left', 'somebody has it, and nothing is settled yet');
assert(strangerFor(b).name);
B.claim(S, b);
assert(b.state === 'claimed' && b.lostAt === 'bangkok' && b.left && !b.wait);
assert(/picked it up\. /.test(b.bye) && !/undefined|NaN/.test(b.bye), b.bye);
assert(B.lostForGood(b) && B.stakes(S).length === 0);
/* a ball in another town can be the one too, and then the balls where you are going have nothing to do with it */
b = left({}, { at: 'perugia' });
r = B.setOut(save(b), 'bangkok', say(0.1));
assert(r.claimed[0] === b);
/* not one you left a minute ago. From the next trip on it can be */
b = left({}, { at: 'valparaiso', fresh: true });
S = save(b);
r = B.setOut(S, 'bangkok', say(0.1));
assert(!r.claimed.length && !b.wait.fresh, 'nobody has found it yet');
r = B.setOut(S, 'bangkok', say(0.1));
assert(r.claimed[0] === b);
/* never: a grate's or a lost property's, wherever it is */
for (const w of [{ grate: 'g1' }, { office: 1, p: null }, { grate: 'g1', at: 'perugia' }, { office: 1, at: 'perugia' }]) {
  b = left({}, w);
  for (let i = 0; i < 300; i++) {
    r = B.setOut(save(b), 'bangkok', rnd);
    assert(b.state === 'left' && !b.wait.away && !r.claimed.length && !r.moved.length, JSON.stringify(w));
  }
}
/* 70% are where you left them, whatever else happens. 40% of the trips somebody has one. Only with a single ball, left exactly where you go, it is 30% */
const away = () => left({}, { at: 'perugia' });
for (const [what, make, keeps] of [
  ['one, where you go', () => [left()], 0.3],
  ['two, where you go', () => [left(), left()], 0.4],
  ['five, where you go', () => [left(), left(), left(), left(), left()], 0.4],
  ['one, somewhere else', () => [away()], 0.4],
  ['one here, one there', () => [left(), away()], 0.4],
  ['one here, one under a grate', () => [left(), left({}, { grate: 'g1' })], 0.3],
]) {
  let stays = 0,
    of = 0,
    met = 0;
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const l = make();
    r = B.setOut(save(...l), 'bangkok', rnd);
    assert(r.claimed.length < 2);
    of += l.filter((q) => q.wait.at === 'bangkok' && !q.wait.grate).length;
    stays += r.stays.filter((q) => !q.wait.grate).length;
    met += r.claimed.length;
  }
  console.log(`${what}: ${of ? `${Math.round((100 * stays) / of)}% still there, ` : ''}somebody has one on ${Math.round((100 * met) / N)}% of the trips`);
  assert(!of || Math.abs(stays / of - 0.7) < 0.015, what);
  assert(Math.abs(met / N - keeps) < 0.015, what);
}
/* who passes by: only what is gone, that you knew, and can still roll */
const gone = (state, o) => ball({ state, lostAt: 'valparaiso', ...o });
assert(B.lostForGood(gone('sea')) && B.lostForGood(gone('bus')) && B.lostForGood(gone('claimed')));
for (const q of [
  gone('sea', { bond: 2 }),
  gone('sea', { puddle: {} }),
  gone('crushed'),
  gone('relic'),
  gone('abandoned'),
  gone('chapel'),
  left(),
  ball(),
])
  assert(!B.lostForGood(q), q.state);
assert(
  !B.lostForGood(gone('sea', { dreamed: true, dream: 'sea', wish: { cost: 'sea', t: 'to x' } })),
  'a relic stays in Rome',
);
for (let i = 0; i < 500; i++)
  assert(B.setOut(save(gone('sea'), gone('bus'), gone('tuk'), gone('sea')), 'perugia', rnd).passing.length <= 2);
/* only a ball that knows you */
assert.equal(B.stakes(save(ball({ bond: 3 }), left(), ball({ bond: 12 }))).length, 1);

/* every dream there is has somewhere to fly to */
const surf = new Proxy({}, { get: (_, id) => ({ label: `the ${String(id)}`, call: true, risk: 2 }) }),
  seen = new Set();
for (const place of ['valparaiso', 'bangkok', 'perugia']) {
  const c = {
      place,
      surf,
      here: ['mural', 'bell', 'boombox', 'cart', 'cat', 'well'],
      moving: ['tuk'],
      cups: ['well'],
      roofs: 1,
      stairs: 1,
      water: 1,
      rides: Object.keys(PLACES[place].ride),
      marks: [{ kind: 'lost', id: 'x', name: 'Pa', place }],
      parent: { id: 'p', name: 'Pa' },
      wins: 0,
    },
    d = ball({
      born: 'valparaiso',
      story: {
        places: {},
        shots: [{ t: 'off it', h: ['mural'], danger: 4, place }],
        recent: [],
        close: [],
        seen: { [place]: { mural: 1, bell: 5, cart: 4 } },
      },
    });
  for (const o of options(d, c)) {
    const t = B.destination(o);
    seen.add(t);
    assert(t && t.length < 48 && !/undefined|^To /.test(t), `${o.t} -> ${t}`);
    if (['touch', 'into', 'rode'].includes(o.deed))
      assert(t.endsWith(PLACES[o.place].title) && t.includes(', '), `${o.t} -> ${t}`);
  }
}
for (const id of ['bell', 'steps', 'far', 'funi', 'three', 'sea', 'bus', 'chapel'])
  assert(B.flights(save(ball({ dream: id })), 'perugia', rnd)[1].to, id);
console.log(seen.size, 'places to fly to');
/* the board */
S = save(
  ball({ name: 'Nemo', dream: 'sea' }),
  ball({
    name: 'Shy',
    story: { said: 1, secret: { t: 'to be FAMOUS' }, places: {}, shots: [], close: [], recent: [] },
  }),
  gone('sea', { name: 'Pickle' }),
);
const rows = B.flights(S, 'bangkok', rnd, { h: 9, m: 5 });
assert.equal(rows[0].to, 'Bangkok');
assert.equal(rows[0].time, '09:05');
assert(rows.some((q) => q.who === 'Nemo' && q.to === 'The sea'));
assert(rows.some((q) => q.who === 'Pickle' && q.status === 'Departed'));
assert(
  rows.some((q) => q.who === 'Shy' && q.to === 'Somewhere') && !JSON.stringify(rows).includes('FAMOUS'),
  'an untold dream stays untold',
);
assert(
  B.flights(save(...Array.from({ length: 12 }, () => ball({ dream: 'sea' })), gone('sea')), 'bangkok', rnd).length <= 6,
);
assert.equal(B.flights(save(), 'bangkok', rnd).length, 1);
/* the loudspeaker, and empty pockets */
for (let i = 0; i < 200; i++) assert(!/undefined/.test(B.announcement(S, { passing: [S.balls[2]] }, rnd)));
assert(B.announcement(save(), null, rnd));
/* what is told about a ball */
assert.equal(
  B.scuffs(ball({ scuffs: [{ s: 'the mural' }, { s: 'the lamp' }, { s: 'the mural' }] })),
  'Scuffed by the mural and the lamp.',
);
assert.deepEqual(B.memories(ball()), []);
assert.equal(
  B.memories(
    ball({
      story: { shots: [{ t: 'off the mural', place: 'valparaiso' }], close: [{ t: 'Nearly', place: 'bangkok' }] },
    }),
  )[0].t,
  'Off the mural.',
);
if (process.argv.includes('list')) console.log([...seen].join('\n'), '\n', rows);
console.log('AIRPORT OK');
