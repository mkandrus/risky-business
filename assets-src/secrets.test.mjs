// Dreams: can every kind be put together from a ball's history, does the right thing make it come true, and do goodbyes tell the truth?
//   node assets-src/secrets.test.mjs          add `list` to read a page of dreams
import assert from 'node:assert';
import fs from 'node:fs';
const { options, dreamUp, met, wantsToGo, dreamOf, notYetDone, isRelic, ELSEWHERE, RIDE } = await import(
    '../game/js/secrets.js'
  ),
  { story, how, last } = await import('../game/js/goodbyes.js'),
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
/* goodbyes */
const say = (d, c, k) => [how(d, k), story(d, c), last(d, k)].join(' ');
const stroll = say(lived(), { how: 'sea', place: 'valparaiso' }, { kind: 'stroll', n: 9, danger: 0 });
assert(/walking along together/.test(stroll), stroll);
assert(
  /off the drum and catch it/.test(
    say(lived(), { how: 'sea', place: 'bangkok' }, { kind: 'throw', danger: 6, shot: 'off the drum and catch it' }),
  ),
);
assert(/three times/.test(story(lived({ saved: 3 }), { how: 'sea', place: 'bangkok' })));
assert(!/out of the water/.test(story(lived({ saved: 3 }), { how: 'bus', place: 'bangkok' })), 'only where it is true');
assert(
  /hadn't told you yet\. It keeps looking up\./.test(
    story(lived({ secret: { t: 'x' }, said: 1, hint: 'It keeps looking up.' }), { how: 'bus', place: 'bangkok' }),
  ),
);
assert(
  /Pa was lost here too/.test(
    story(lived(), { how: 'sea', place: 'bangkok', parent: { name: 'Pa', state: 'sea', lostAt: 'bangkok' } }),
  ),
);
assert(/only just got it/.test(story(ball({ bond: 0 }), { how: 'sea', place: 'bangkok' })));
/* what docs/WRITING.md asks for: nothing that could be said about any ball, no comfort, no verdict */
for (const place of ['valparaiso', 'bangkok', 'perugia'])
  for (const q of [
    ball({ bond: 0 }),
    ball({ bond: 12 }),
    lived(),
    lived({ saved: 2, days: 6, waited: 'perugia', long: 40 }),
  ])
    for (const kind of ['stroll', 'dare', 'match', 'throw'])
      for (const danger of [0, 6]) {
        const t = say(q, { how: 'sea', place }, { kind, danger, n: 9, touched: 'the mural' });
        assert(!/undefined|NaN|null|knew the risk|other balls|the point|Nobody|always|\.\./i.test(t), t);
      }
console.log(
  say(
    lived({ saved: 3 }),
    { how: 'sea', place: 'bangkok' },
    { kind: 'throw', danger: 6, shot: 'off the fruit boat and catch it' },
  ),
);
console.log(stroll);
console.log('SECRETS OK');
