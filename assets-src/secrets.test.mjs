// Dreams: can every kind be put together from a ball's history, does the right thing make it come true, and do goodbyes tell the truth?
//   node assets-src/secrets.test.mjs          add `list` to read a page of dreams
import assert from 'node:assert';
import fs from 'node:fs';
const { options, dreamUp, met, wantsToGo, dreamOf, notYetDone, isRelic, ELSEWHERE, RIDE } = await import(
    '../game/js/secrets.js'
  ),
  { story, how, last, facts, kind } = await import('../game/js/goodbyes.js'),
  { STORY, EXTRA, HOW, LAST } = await import('../game/js/goodbye-lines.js'),
  { PLACES } = await import('../game/js/places.js');
const world = (id, o = {}) => {
  const p = JSON.parse(fs.readFileSync(new URL(`../game/data/${id}.json`, import.meta.url))),
    cf = PLACES[id],
    here = [...new Set(p.col.map((c) => c.s))],
    surf = { ...p.surf };
  for (const m of cf.moving) surf[m] ||= { label: 'the ' + m, call: true, risk: 4 };
  return {
    place: id,
    surf,
    here,
    moving: cf.moving,
    cups: [...new Set(p.col.filter((c) => c.t === 'cup').map((c) => c.s))],
    roofs: (cf.posts || []).some((q) => q[2] >= 4),
    stairs: true,
    water: cf.seaY > -20,
    rides: Object.keys(cf.ride),
    marks: [],
    parent: null,
    wins: 0,
    ...o,
  };
};
const W = { valparaiso: world('valparaiso'), bangkok: world('bangkok'), perugia: world('perugia') };
const ball = (o = {}) => ({
  id: 'me',
  name: 'Gub',
  kind: 'swirl',
  seed: 0,
  bond: 40,
  born: 'valparaiso',
  scuffs: [],
  ...o,
});
const lived = (o = {}) =>
  ball({
    story: {
      bounces: 90,
      places: { valparaiso: {} },
      shots: [{ t: 'off the telescope and catch it', h: ['scope'], danger: 5.2, place: 'valparaiso' }],
      recent: [],
      close: [],
      brave: 0,
      seen: {
        valparaiso: { mural: 9, scope: 1, bench: 2, kiosk: 3 },
        bangkok: { cart: 2, drum: 1 },
        perugia: { cafe: 1, well: 2 },
      },
      far: 13,
      rhythm: 14,
      ...o,
    },
  });
/* every dream reads well and can be recognised */
const deeds = new Set(),
  texts = new Set();
for (const [id, w] of Object.entries(W))
  for (let i = 0; i < 60; i++) {
    const c = {
      ...w,
      marks: [
        { kind: 'lost', id: 'x', name: 'Pickle', place: id },
        { kind: 'left', id: 'me', name: 'Gub', place: id },
      ],
      parent: { id: 'pa', name: 'Pa' },
    };
    for (const o of options(lived(), c)) {
      deeds.add(o.deed || o.cost);
      texts.add(o.t);
      assert(
        /^to /.test(o.t) && !/off something|undefined|NaN/.test(o.t + o.why + o.hints.join()),
        o.t + ' | ' + o.why + ' | ' + o.hints,
      );
      assert.equal(o.hints.length, 2);
      assert(o.hints.every((h) => !/undefined/.test(h)) && o.w > 0);
    }
  }
console.log(deeds.size, 'kinds of dream,', texts.size, 'different ones from one ball in three towns');
assert(deeds.size >= 20 && texts.size > 150);
/* only the right thing counts */
const shot = { type: 'shot', place: 'valparaiso', hits: [], far: 3, steps: 0, from: 0 };
assert(met({ deed: 'touch', id: 'scope', place: 'valparaiso' }, { ...shot, hits: ['scope'] }));
assert(!met({ deed: 'touch', id: 'scope', place: 'valparaiso' }, { ...shot, hits: ['scope'], place: 'bangkok' }));
assert(!met({ deed: 'touch', id: 'scope', back: 1 }, { ...shot, hits: ['scope'] }));
assert(met({ deed: 'touch', id: 'mural' }, { ...shot, hits: ['mural.eye'] }), 'a part of it is it');
assert(!met({ deed: 'pair', ids: ['mural', 'bench'] }, { ...shot, hits: ['mural'] }));
assert(
  met({ deed: 'again', ids: ['mural', 'bench'] }, { ...shot, hits: ['mural', 'bench'] }) &&
    !met({ deed: 'again', ids: ['mural', 'bench'] }, { ...shot, hits: ['bench', 'mural'] }),
);
assert(
  met({ deed: 'far', n: 14 }, { ...shot, far: 14.2 }) && !met({ deed: 'far', n: 14 }, { type: 'walk', n: 99, m: 999 }),
);
assert(
  met({ deed: 'stroll', m: 80 }, { type: 'walk', n: 40, m: 81 }) &&
    met({ deed: 'walk', n: 25 }, { type: 'walk', n: 25, m: 5 }),
);
assert(!met({ cost: 'sea' }, shot));
/* the kinds that cost a ball */
const sea = ball({ dream: 'sea', wish: { cost: 'sea', t: 'x' } }),
  bus = ball({ dream: 'bus', wish: { cost: 'bus', ride: 'larder', t: 'x' } });
assert(
  wantsToGo(sea, 'sea') &&
    !wantsToGo(sea, 'bus') &&
    wantsToGo(bus, 'larder') &&
    !wantsToGo(bus, 'bus') &&
    !wantsToGo(bus, 'sea'),
);
/* saves from before: one word */
for (const id of ['bell', 'steps', 'far', 'funi', 'three', 'sea', 'bus', 'chapel'])
  assert(dreamOf(ball({ dream: id })).t);
assert(wantsToGo(ball({ dream: 'bus' }), 'chute'));
assert.notEqual(
  notYetDone({ deed: 'see', place: 'bangkok' }, lived({ places: { valparaiso: {}, bangkok: {} } }), 'bangkok').place,
  'bangkok',
);
for (const w of [
  { deed: 'walk', n: 25 },
  { deed: 'far', n: 14 },
  { deed: 'stroll', m: 80 },
  { deed: 'found', secs: 30 },
]) {
  const d = lived({ rhythm: 56, far: 17, stroll: 90, long: 41 }),
    q = notYetDone(w, d, 'bangkok');
  assert(q.n > 17 || q.m > 90 || q.secs > 41, JSON.stringify(q));
  assert(q.deed !== 'walk' || q.n > 56);
}
/* names and nature pull, but don't decide */
const count = (o, f, n = 1500) => {
  let k = 0;
  for (let i = 0; i < n; i++) if (f(dreamUp({ ...lived(), ...o }, W.valparaiso))) k++;
  return k / n;
};
const row = (name, f) => {
  const a = count({ name: 'Gub' }, f),
    b = count({ name }, f);
  console.log(name.padEnd(13), 'pull', a.toFixed(2), '->', b.toFixed(2));
  assert(b > a * 1.8 && b < 0.97, name);
};
row('Michelangelo', (o) => o.cost === 'chapel');
row('Nemo', (o) => o.cost === 'sea');
row('Moon Two', (o) => ['high', 'far'].includes(o.deed));
row('Pickle', (o) => o.key === 'food' || o.ride === 'larder');
row('La Jefa', (o) => o.key === 'bell' || o.key === 'look');
row('Casper', (o) => o.deed === 'found');
const quiet = (o) => ['walk', 'stroll', 'home', 'found', 'see', 'mark'].includes(o.deed);
assert(count({ seed: 2 }, quiet) > count({ seed: 1 }, quiet) + 0.1, 'a homely ball dreams quieter than a daring one');
/* things in other towns: really there, fairly common but not everything, and met only there */
for (const [p, things] of Object.entries(ELSEWHERE))
  for (const [id, it, why, ...hints] of things) {
    const w = W[p];
    assert(w.here.includes(id) || w.moving.includes(id), `${id} is not in ${p}`);
    assert(w.surf[id]?.call && !w.surf[id].shy && (w.surf[id].risk ?? 1) <= 5, `${id} can't be called in ${p}`);
    assert(it && why && hints.length === 2, id);
  }
assert.deepEqual(Object.keys(RIDE).sort(), Object.keys(W).sort());
const far = (o, p) => o.key === 'there' || o.key === 'ocean' || (o.key === 'rode' && o.place !== p);
for (const p of Object.keys(W)) {
  const L = Array.from({ length: 2000 }, () => dreamUp(lived(), W[p])),
    part = L.filter((o) => far(o, p)).length / L.length;
  console.log(p.padEnd(13), 'dreams about somewhere else', part.toFixed(2));
  assert(part > 0.15 && part < 0.45, `${p}: ${part}`);
  assert(L.filter((o) => o.key === 'there' || o.key === 'ocean').every((o) => o.place !== p));
}
const tuk = options(lived(), W.valparaiso).find((o) => o.key === 'there' && o.id === 'tuk');
assert.equal(tuk.t, 'to bounce off a tuk-tuk, in Bangkok');
assert(met(tuk, { ...shot, place: 'bangkok', hits: ['tuk'] }) && !met(tuk, { ...shot, hits: ['tuk'] }));
const old = lived();
old.story.seen.bangkok.tuk = 1;
assert(!options(old, W.valparaiso).some((o) => o.key === 'there' && o.id === 'tuk'), 'it has met that one');
const ocean = options(lived(), W.bangkok).find((o) => o.key === 'ocean');
assert(
  met(ocean, { type: 'near', what: 'ocean', place: 'valparaiso' }) &&
    !met(ocean, { type: 'near', what: 'ocean', place: 'bangkok' }) &&
    !met(ocean, { type: 'near', what: 'machine', place: 'valparaiso' }) &&
    !wantsToGo(ball({ dream: 'wish', wish: ocean }), 'sea'),
);
const ride = options(lived(), W.valparaiso).find((o) => o.key === 'rode' && o.place === 'bangkok');
assert(met(ride, { type: 'rode', place: 'bangkok' }) && !met(ride, { type: 'rode', place: 'perugia' }));
/* somebody taking it home is not leaving on a bus */
const rider = ball({ dream: 'bus', dreamed: true, wish: { cost: 'bus', ride: 'tuk', t: 'x' } });
assert(isRelic({ ...rider, state: 'tuk' }) && !isRelic({ ...rider, state: 'claimed' }));
if (process.argv.includes('list'))
  for (const [n, id] of [
    ['Gub', 'valparaiso'],
    ['Nemo', 'valparaiso'],
    ['Pickle', 'bangkok'],
    ['La Jefa', 'perugia'],
    ['Moon Two', 'bangkok'],
    ['Tiny Tim', 'perugia'],
    ['Casper', 'valparaiso'],
    ['Gerald', 'bangkok'],
    ['Plum', 'perugia'],
    ['Contessa', 'bangkok'],
  ])
    for (let i = 0; i < 2; i++) {
      const o = dreamUp({ ...lived(), name: n }, W[id]);
      console.log(`${n}: "I have a dream. It is ${o.t}. ${o.why}"\n     ${o.hints.join(' ')}`);
    }
/* goodbyes: every line there is, said by a ball with a thin history and by one with a rich one */
const ago = (i) => ({ first: i }),
  thrown = (place = 'bangkok') => ({ t: 'off the drum and catch it', h: ['drum'], danger: 6, place }),
  friend = (bond, st = {}, o = {}) =>
    ball({
      bond,
      story: { bounces: 0, places: { valparaiso: ago(1) }, shots: [], close: [], recent: [], ...st },
      ...o,
    });
const all3 = { valparaiso: ago(1), bangkok: ago(2), perugia: ago(3) },
  rich = { bounces: 900, days: 41, stroll: 214, rhythm: 40, shots: [thrown()], places: all3 };
/* for each kind of time: histories that have only what makes it that kind, and histories that have more */
const KINDS_OF = {
  great: [
    friend(40, { bounces: 30, days: 3, places: all3, stroll: 90, shots: [thrown()] }),
    friend(60, { ...rich, saved: 3, long: 40, waited: 'valparaiso', quiet: { grate: { t: 'x' } } }),
    friend(60, { ...rich, bounces: 0, saved: 1, waited: 'perugia' }),
  ],
  rescued: [
    friend(20, { saved: 1 }),
    friend(20, { saved: 4 }),
    friend(20, { long: 38 }),
    friend(20, { quiet: { grate: { t: 'x' } } }),
    friend(20, { saved: 2, long: 60, waited: 'bangkok', quiet: { grate: { t: 'x' } } }),
  ],
  walked: [friend(20, { stroll: 61 }), friend(20, { stroll: 300, rhythm: 56, bounces: 400 })],
  dared: [friend(20, { shots: [thrown()] }), friend(20, { shots: [thrown('perugia')], bounces: 90 })],
  travelled: [friend(20, { places: { valparaiso: ago(1), perugia: ago(2) } }), friend(20, { places: all3 })],
  days: [friend(20, { days: 2 }), friend(20, { days: 30, bounces: 500 })],
  begun: [friend(12), friend(12, { bounces: 70, days: 1 })],
  wanted: [friend(0, { like: 0.95 }), friend(0, { like: 0.95, bounces: 40 })],
  few: [friend(0, { bounces: 2 }), friend(2, { bounces: 29 }), friend(2, { bounces: 60 }, { scuffs: [{ s: 'x' }] })],
  hardly: [friend(0), friend(0, { bounces: 1 }, { scuffs: [{ s: 'x' }] })],
};
const HOWS = ['sea', 'gutter', 'abandoned', 'claimed', 'relic'],
  child = { id: 'pa', name: 'Pa' };
const seen = new Set();
/** nothing broken, and nothing named that didn't happen */
const sound = (id, t, x) => {
  seen.add(id);
  const at = `${id}: ${t}`;
  assert(t && !/undefined|NaN|null|\[object|  |\.\.|^ | $/.test(t), at);
  const own = x.wish ? t.replace(x.wish, '') : t;
  assert(x.sea || !/\b(water|sea|canal|river|wet|swim|puddle)\b/i.test(own), at);
  assert(x.machine || !/\b(machine|coin|chute|button|glass|pressing|pressed)\b/i.test(own), at);
  assert(x.parent || !/\btoken\b/i.test(own), at);
  assert(x.grate || !/\b(hook|grate)\b/i.test(own), at);
  assert(x.saved || !/looked gone/i.test(own), at);
  assert(x.search || !/seconds you|seconds once/i.test(own), at);
  assert(x.walked || !/metres/i.test(own), at);
};
const say1 = (l, x) => {
  if (!l[2] || l[2](x)) sound(l[0], l[1](x), x);
};
const ids = [STORY, EXTRA, HOW, LAST].flatMap((g) => Object.values(g).flatMap((p) => p.map((l) => l[0])));
assert.equal(new Set(ids).size, ids.length, 'every line has its own id');
assert.deepEqual(Object.keys(KINDS_OF).sort(), Object.keys(STORY).sort());
for (const [name, balls] of Object.entries(KINDS_OF)) {
  assert(STORY[name].length >= 6, name);
  for (const d of balls)
    for (const how of HOWS)
      for (const parent of [null, child])
        for (const house of [false, true]) {
          const q = { ...d, parent, house },
            c = { how, place: 'bangkok', parent };
          assert.equal(kind(q, c), name, `${name} is ${kind(q, c)}`);
          for (const l of STORY[name]) say1(l, facts(q, c));
        }
}
const heart = friend(40, { ...rich, like: 0.05, said: 2, hint: 'It keeps looking up.', secret: { t: 'x' }, tries: 3 });
for (const [group, pool] of Object.entries(EXTRA)) {
  assert(pool.length >= 4, group);
  for (const l of pool)
    for (const how of HOWS)
      for (const hint of ['', 'It keeps looking up.'])
        for (const tries of [0, 3]) {
          const parent = group === 'again' || group === 'child' ? child : null,
            d = { ...heart, parent, story: { ...heart.story, hint, tries }, dreamed: group === 'reached' };
          if (group === 'reached') Object.assign(d, { dream: 'wish', wish: { t: 'to fly 20 metres and come home' } });
          const c = { how, place: 'bangkok', parent, dream: group === 'told' ? 'to ride the 802 with you' : null };
          say1(l, facts(d, c));
        }
}
const base = facts(friend(20, { bounces: 9 }), { how: 'sea', place: 'bangkok' });
for (const [which, pool] of Object.entries(HOW)) {
  assert(pool.length >= 4, which);
  for (const l of pool) for (const k of [0, 14]) say1(l, { ...base, k, shot: 'off the drum and catch it' });
}
for (const [which, pool] of Object.entries(LAST)) {
  assert(pool.length >= 4, which);
  for (const l of pool) say1(l, { ...base, touched: 'the mural' });
}
assert.deepEqual(
  ids.filter((id) => !seen.has(id)),
  [],
  'every line can be said',
);
/* the whole thing, joined up, and the same ball hears the same */
const whole = (d, c, k, heard) =>
  [how(d, { ...k, heard }), story(d, { ...c, heard }), last(d, { ...k, heard })].filter(Boolean).join(' ');
for (const balls of Object.values(KINDS_OF))
  for (const d of balls)
    for (const kind of ['stroll', 'dare', 'match', 'throw'])
      for (const danger of [0, 6])
        for (const how of ['sea', 'abandoned']) {
          const k = { kind, danger, n: 9, touched: 'the mural' },
            c = { how, place: 'bangkok', fav: true },
            t = whole(d, c, k, []);
          assert(!/undefined|NaN|null|  |\.\./.test(t), t);
          assert.equal(t, whole(d, c, k, []), 'no dice');
          assert.equal(whole(d, c, k), whole(d, c, k), 'and none without a list of what was heard');
        }
/* what you were doing */
const k9 = { kind: 'throw', danger: 6, shot: 'off the drum and catch it' };
for (let i = 0; i < 20; i++) assert(/off the drum and catch it/i.test(how(friend(20, {}, { id: 'b' + i }), k9)));
/* ten losses in a row: never the same passage, and no line twice where there are ten to choose from */
for (const [name, balls] of Object.entries(KINDS_OF)) {
  const heard = [],
    told = [];
  for (let i = 0; i < 10; i++) told.push(story({ ...balls[1], id: 'n' + i }, { how: 'sea', place: 'bangkok', heard }));
  const n = STORY[name].filter((l) => !l[2] || l[2](facts(balls[1], { how: 'sea', place: 'bangkok' }))).length;
  assert.equal(new Set(told).size, Math.min(10, n), `${name}: ${n} to choose from`);
  if (['rescued', 'days', 'begun', 'few'].includes(name))
    for (const d of balls) {
      const h = [],
        t = Array.from({ length: 10 }, (_, i) => story({ ...d, id: 'm' + i }, { how: 'sea', place: 'bangkok', heard: h }));
      assert.equal(new Set(t).size, 10, `${name} repeats`);
    }
}
const heard = [];
for (let i = 0; i < 40; i++) whole({ ...KINDS_OF.days[1], id: 'z' + i }, { how: 'sea', place: 'bangkok' }, k9, heard);
assert(heard.length === 60, 'the list of what was heard stays short');
/* a sample to read */
for (const [name, balls] of Object.entries(KINDS_OF))
  console.log(`[${name}]`, whole(balls.at(-1), { how: 'sea', place: 'bangkok' }, k9, []));
console.log('SECRETS OK');
