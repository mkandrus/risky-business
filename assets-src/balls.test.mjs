// The ball machine tells the truth, bad luck ends, every ball is safe to throw, and old friends still load.
//   node assets-src/balls.test.mjs [--table]
import fs from 'node:fs';
import {
  BALLS,
  BY,
  RETIRED,
  RARITIES,
  TRICKS,
  KINDS,
  TRAITS,
  OWN,
  entryOf,
  statsOf,
  specOf,
  abilityOf,
  worth,
  fxOf,
  colsOf,
} from '../game/js/balls/catalogue.js';
import { oddsNow, pull, newLuck, fixLuck, change, makeBall, metOf, freshness } from '../game/js/balls/odds.js';
import { LOOKS } from '../game/js/balls/looks.js';
import { openSaves } from '../game/js/saves.js';
import { createHash } from 'node:crypto';
import { NAMES } from '../game/js/lines.js';
import { T } from '../game/js/tuning.js';
import { rng } from '../game/js/util.js';
import { Physics } from '../game/js/physics.js';
import { readPlace } from './mapfile.mjs'; // the town people play in
import { Sim } from '../game/js/sim/sim.js';
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
const pct = (x) => (x * 100).toFixed(1) + '%';
const Q = ['bounce', 'grip', 'curve', 'speed'],
  mean = (a) => a.reduce((x, y) => x + y, 0) / a.length,
  qOf = (b) => mean(Q.map((k) => b.stats[k]));

// ---- the list ----
ok(
  'about 40 balls',
  BALLS.length >= 40,
  `${BALLS.length}: ` + RARITIES.map((r) => `${BALLS.filter((b) => b.rarity === r.id).length} ${r.id}`).join(', '),
);
ok(
  'ids and names are all different',
  new Set(BALLS.map((b) => b.id)).size === BALLS.length && new Set(BALLS.map((b) => b.name)).size === BALLS.length,
);
ok(
  'everyone has a line, a manner and colours',
  BALLS.every(
    (b) =>
      !b.line &&
      !/^The /.test(b.name) &&
      b.name.split(' ').length < 3 &&
      b.cols.every((c) => c.length === 4 && c.every((h) => /^#[0-9a-f]{6}$/.test(h))),
  ),
);
{
  // without a drawing a ball is shown as the old ribbon swirl, and nobody notices
  const drawn = (id) => !!LOOKS[id]?.f?.trim() && LOOKS[id] !== LOOKS['old-swirl'],
    not = BALLS.filter((b) => !drawn(b.look.id)).map((b) => b.id);
  ok('every ball has a drawing of its own', !not.length && !drawn('nobody'), not.join(', '));
  const taps = BALLS.flatMap((b) => b.names || []);
  ok(
    'the names to tap fit the box, and no two balls share one',
    new Set(taps).size === taps.length &&
      [...taps, ...NAMES].every((n) => n.trim() === n && n.length > 0 && n.length <= 22),
    taps.join(', '),
  );
  ok(
    'and no ball ever starts with one',
    BALLS.every((b) => !makeBall(b).name),
  );
}
ok(
  'every ball has a trick: uncommon and up a strong one, commons a small one',
  BALLS.every((b) =>
    b.rarity === 'common'
      ? b.ability === 'none' && TRICKS[b.learns]
      : TRICKS[b.ability] && b.ability !== 'none' && b.level > 0,
  ),
);
ok(
  'no trick before the dream has come true, however close you are, and always one after',
  BALLS.every((b) => {
    const d = makeBall(b),
      far = { ...d, bond: 999 },
      a = abilityOf(far);
    return (
      a.id === 'none' &&
      a.later &&
      specOf(far).kind === 0 &&
      specOf(d).lvl === 0 &&
      abilityOf({ ...d, dreamed: true }).id === a.later &&
      specOf({ ...d, dreamed: true }).kind > 0
    );
  }),
);
for (const [i, r] of RARITIES.entries()) {
  const of = BALLS.filter((b) => b.rarity === r.id),
    off = of.filter((b) => Math.abs(qOf(b) - r.mean) > 2.01);
  ok(`${r.id}: quality sits at ${r.mean}`, !off.length, off.map((b) => `${b.id} ${qOf(b)}`).join(', '));
  if (i)
    ok(
      `  and its tricks are stronger than ${RARITIES[i - 1].id}`,
      mean(of.map((b) => b.level)) > mean(BALLS.filter((b) => b.rarity === RARITIES[i - 1].id).map((b) => b.level)),
    );
}
ok(
  'every ball gives something up',
  BALLS.every((b) => Math.max(...Q.map((k) => b.stats[k])) - Math.min(...Q.map((k) => b.stats[k])) >= 14),
);

// ---- safe to throw ----
const q = T.balls,
  inside = (o) =>
    o.r >= q.rLo &&
    o.r <= q.rHi &&
    o.e >= q.eLo &&
    o.e <= q.eHi &&
    o.ex >= q.exLo &&
    o.ex <= q.exHi &&
    o.lop >= 0 &&
    o.lop <= 0.05 &&
    o.curve >= q.curveLo &&
    o.curve <= q.curveHi &&
    o.grav >= q.gravLo &&
    o.grav <= q.gravHi &&
    o.drag >= q.dragLo &&
    o.drag <= q.dragHi &&
    o.lvl >= 0 &&
    o.lvl <= 1 &&
    Object.values(o).every(Number.isFinite);
const all = BALLS.flatMap((e) => [0, 10, 30, 70, 140, 1e9].map((bond) => ({ ...makeBall(e), bond })));
ok(
  'every ball at every bond is inside the limits',
  all.every((b) => inside(specOf(b))),
);
ok(
  'nonsense from a broken save is safe too',
  [
    {},
    { kind: 'x' },
    { kind: 'koi', trait: OWN, bond: NaN },
    { kind: 'koi', trait: OWN, bond: '9' },
    { bond: -5, trait: 'own' },
    null,
  ].every((b) => inside(specOf(b))),
);
const place = await readPlace('valparaiso');
{
  let worst = 0,
    fast = 0,
    lost = 0;
  const up = new Set();
  const s = new Sim(new Physics(place, {}), { t0: 0 });
  s.join(0, 0, 0, 1, 0);
  for (const e of BALLS) {
    const b = s.give(0, specOf({ ...makeBall(e), bond: 999, dreamed: true }));
    Object.assign(b, { mode: 3, x: 0, y: 2, z: 1, vx: 3, vy: 6, vz: -14, wx: 60, wy: 30 });
    const E0 = 0.5 * (9 + 36 + 196) + 9.81 * 1.15 * 2;
    for (let i = 0; i < 360; i++) {
      s.step([]);
      const E = 0.5 * (b.vx ** 2 + b.vy ** 2 + b.vz ** 2) + 9.81 * b.y;
      if (!Number.isFinite(E)) lost++;
      // a comet is meant to speed up on every bounce, up to its own top speed. Nobody else may
      if (abilityOf({ ...makeBall(e), bond: 999, dreamed: true }).id === 'comet') {
        if (b.y > -2) fast = Math.max(fast, Math.hypot(b.vx, b.vy, b.vz)); // below that it has left town, and is only falling
      } else worst = Math.max(worst, E / E0);
      if (E > E0 * 1.03) up.add(e.id);
    }
  }
  ok(
    'nobody gains energy out of nothing or blows up',
    !lost && worst < 1.15,
    `most energy after 6 s of bouncing: x${worst.toFixed(2)}. Gained some: ${[...up].join(', ') || 'nobody'}`,
  );
  // falling back down adds a little to the ability's own limit
  ok(
    'comets speed up, but only to their limit',
    fast > 16 && fast < T.abil.cometMax * 1.2,
    `${fast.toFixed(1)} m/s, limit ${T.abil.cometMax}`,
  );
}
const fresh = (r) => mean(BALLS.filter((b) => b.rarity === r).map((b) => worth(makeBall(b)))),
  family = mean(BALLS.filter((b) => b.rarity === 'common').map((b) => worth({ ...makeBall(b), bond: 140 })));
ok(
  'a common that is family beats a legendary you just met',
  family > fresh('legendary'),
  `${family.toFixed(0)} against ${fresh('legendary').toFixed(0)}`,
);
ok(
  'but a common that is only a travel buddy does not',
  mean(BALLS.filter((b) => b.rarity === 'common').map((b) => worth({ ...makeBall(b), bond: 30 }))) < fresh('rare'),
);
ok(
  'trails and glows for everyone',
  all.every((b) => fxOf(b).trail.colors.length >= 2),
);

// ---- the odds ----
{
  const N = 100000,
    r = rng(1234),
    luck = newLuck(),
    got = {},
    said = {};
  let dry = 0,
    wait = 0,
    maxDry = 0,
    maxWait = 0;
  const ids = {};
  for (let i = 0; i < N; i++) {
    const p = oddsNow(luck);
    for (const k in p) said[k] = (said[k] || 0) + p[k];
    const g = pull(r, luck);
    got[g.rarity] = (got[g.rarity] || 0) + 1;
    ids[g.entry.id] = (ids[g.entry.id] || 0) + 1;
    dry = g.step >= 2 ? 0 : dry + 1;
    wait = g.step === 4 ? 0 : wait + 1;
    maxDry = Math.max(maxDry, dry);
    maxWait = Math.max(maxWait, wait);
  }
  for (const R of RARITIES) {
    const p = said[R.id] / N,
      f = got[R.id] / N,
      sd = Math.sqrt((p * (1 - p)) / N);
    ok(
      `100k pulls, ${R.id}`,
      Math.abs(p - f) < 4 * sd,
      `the card promised ${pct(p)} over all of them, the machine gave ${pct(f)}. First pull: ${pct(oddsNow()[R.id])}`,
    );
  }
  ok(
    'odds always add up to 1',
    [0, 5, 6, 20, 28, 29, 50].every((w) =>
      [0, 6, 9].every((d) => Math.abs(Object.values(oddsNow({ dry: d, wait: w })).reduce((a, b) => a + b) - 1) < 1e-9),
    ),
  );
  ok('a rare or better at least every ' + T.odds.rareBy, maxDry < T.odds.rareBy, `longest wait seen: ${maxDry + 1}`);
  ok('a legendary at least every ' + T.odds.legendBy, maxWait < T.odds.legendBy, `longest wait seen: ${maxWait + 1}`);
  ok(
    'all of them can come out',
    BALLS.every((b) => ids[b.id] > 0),
    `least often: ${Math.min(...Object.values(ids))}`,
  );
}
{
  // how it goes for real players: when do they meet their first legendary, and the whole family?
  const first = [],
    done = [],
    twice = { 10: 0, 20: 0, 40: 0 },
    gave = {},
    said = {};
  for (let s = 0; s < 2000; s++) {
    const r = rng(s + 9),
      luck = newLuck(),
      seen = new Set();
    let n = 0,
      f = 0,
      again = 0;
    while (seen.size < BALLS.length && n < 5000) {
      n++;
      const p = oddsNow(luck);
      for (const k in p) said[k] = (said[k] || 0) + p[k];
      const g = pull(r, luck, seen);
      gave[g.rarity] = (gave[g.rarity] || 0) + 1;
      if (seen.has(g.entry.id)) again++;
      if (n in twice) twice[n] += again / 2000;
      if (!f && g.step === 4) f = n;
      seen.add(g.entry.id);
    }
    first.push(f);
    done.push(n);
  }
  const at = (a, k) => [...a].sort((x, y) => x - y)[Math.floor(a.length * k)];
  ok(
    'first legendary',
    at(first, 0.99) <= T.odds.legendBy,
    `half of players by ball ${at(first, 0.5)}, nine in ten by ${at(first, 0.9)}, nobody after ${Math.max(...first)}`,
  );
  ok(
    'somebody new hardly ever gets the same kind twice',
    twice[10] < 0.2 && twice[20] < 0.6 && twice[40] < 3,
    `on average ${twice[10].toFixed(1)} times in 10 balls, ${twice[20].toFixed(1)} in 20, ${twice[40].toFixed(1)} in 40`,
  );
  {
    const all = Object.values(gave).reduce((a, b) => a + b);
    ok(
      'and that changes nothing about the rarities on the card',
      RARITIES.every((R) => Math.abs(gave[R.id] - said[R.id]) / all < 0.003),
      RARITIES.map((R) => `${pct(gave[R.id] / all)} of ${pct(said[R.id] / all)}`).join(', '),
    );
    ok(
      'the favour fades, and never turns round',
      freshness({ n: 0 }) === T.odds.first &&
        freshness({ n: 9999 }) === T.odds.fresh &&
        freshness({}) >= T.odds.fresh &&
        T.odds.fresh > 1,
    );
  }
  console.log(`     meeting all ${BALLS.length}: half by ball ${at(done, 0.5)}, nine in ten by ${at(done, 0.9)}`);
}
{
  const r = rng(5),
    c = Array.from({ length: 20000 }, () => change(r));
  ok(
    'a big pull always gives a coin back',
    Math.min(...c) === 1 && Math.max(...c) === 3,
    `${mean(c).toFixed(2)} on average`,
  );
}
ok(
  'a broken luck record is repaired',
  JSON.stringify(fixLuck({ dry: 'x', wait: -4, n: 7.5 })) === '{"dry":0,"wait":0,"n":7}',
);

// ---- old saves ----
{
  const old = JSON.parse(
      `{"v":1,"coins":2,"balls":[{"seed":9,"kind":"swirl","col":["#ff3d6e","#ffd23f","#e8fbff"],"trait":"grippy","from":"Chile","name":"Pickle","bond":32,"scuffs":[{"p":[0,1,0],"r":0.2,"s":"the wall"}],"best":7,"landed":12,"state":"pocket","id":"bx1"}]}`,
    ),
    b = old.balls[0],
    before = JSON.stringify(b),
    s = specOf(b),
    t = TRAITS.find((q) => q.id === 'grippy');
  ok(
    'an old ball keeps its feel',
    s.r === t.r && s.e >= t.e && s.e < t.e + 0.01 && s.curve === t.curve && s.grav === 1,
  );
  ok(
    'and its name, bond and scuffs',
    JSON.stringify(b) === before && entryOf(b).old && entryOf(b).name === 'Ribbon Swirl',
  );
  ok(
    'every kind of old ball loads, with every temper',
    KINDS.every((k) =>
      TRAITS.every(
        (t) => inside(specOf({ kind: k.id, trait: t.id, bond: 0 })) && specOf({ kind: k.id, trait: t.id }).e === t.e,
      ),
    ),
  );
  const n = makeBall(BY.koi);
  ok(
    'new balls pass the check the save loader makes',
    n.kind && n.col && n.id && JSON.parse(JSON.stringify(n)).trait === OWN,
  );
  ok('who you have met', metOf({ met: ['egg'], balls: [n, b] }).size === 2);
}

// ---- a ball in somebody's bag never changes ----
{
  // what each ball looks like: its drawing and its colours. Redrawing one is not allowed once people have it. Give the new drawing a new id,
  // and move the old one to `retired` in catalogue.js. A new ball is added to the file with --keep
  const file = new URL('./fixtures/looks-kept.json', import.meta.url),
    mark = (id) =>
      createHash('sha256')
        .update(
          JSON.stringify([LOOKS[id].f, LOOKS[id].v || '', LOOKS[id].glass || 0, BY[id].cols]).replace(/\\n|\s/g, ''),
        )
        .digest('hex')
        .slice(0, 12);
  const kept = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (process.argv.includes('--keep')) {
    for (const id in BY) kept[id] ||= mark(id);
    fs.writeFileSync(file, JSON.stringify(kept, null, 1) + '\n');
  }
  const gone = Object.keys(kept).filter((id) => !BY[id]),
    other = Object.keys(kept).filter((id) => BY[id] && mark(id) !== kept[id]),
    loose = Object.keys(BY).filter((id) => !kept[id]);
  ok('no ball was taken away', !gone.length, gone.join(', '));
  ok('no ball was redrawn: a new drawing needs a new id', !other.length, other.join(', '));
  ok('every ball is on that list (--keep adds new ones)', !loose.length, loose.join(', '));
  const r = rng(3),
    luck = newLuck(),
    got = new Set(Array.from({ length: 20000 }, () => pull(r, luck).entry.id));
  ok(
    'balls that left the machine cannot be pulled, and still open as themselves',
    RETIRED.length >= 3 &&
      RETIRED.every(
        (e) => !got.has(e.id) && !BALLS.includes(e) && entryOf({ kind: e.id, trait: OWN }) === e && LOOKS[e.id],
      ),
    RETIRED.map((e) => e.name).join(', '),
  );
}

// ---- saves from the other half's version, origin/main 9ad840c: made with its own code, every kind and temper, every face and colour ----
{
  const F = JSON.parse(fs.readFileSync(new URL('./fixtures/save-9ad840c.json', import.meta.url), 'utf8')),
    text = JSON.stringify({ 'slot-1': F.save, 'slot-2': null, 'slot-3': null }),
    m = new Map([
      ['risky-business-slots', text],
      ['risky-business-active', 'slot-1'],
    ]),
    s = openSaves({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }).save,
    wrong = { missing: [], changed: [], kind: [], drawing: [], colours: [], feel: [] },
    KIND = { starry: 'starfoil', grid: 'grid', baseball: 'miniball', soccer: 'soccer', bball: 'hoops', vball: 'volley', melon: 'rind', smiley: 'pinksmile biggrin bugeyes', skull: 'skull', heart: 'heart', mosaic: 'shards puzzle', frosted: 'coralcore neonblocks pinkweb', critter: 'bear', marble: 'strata lavender citrus limecream', tennis: 'greentennis', cloud: 'old-cloud cherry' }; // prettier-ignore
  for (const b of F.save.balls) {
    const q = s.balls.find((x) => x.id === b.id),
      who = `${b.name} (${b.kind}, ${b.trait})`;
    if (!q) {
      wrong.missing.push(who);
      continue;
    }
    const was = JSON.stringify(b),
      e = entryOf(q),
      sp = specOf(q),
      t = F.tempers.find((x) => x.id === b.trait),
      ours = TRAITS.find((x) => x.id === b.trait),
      c = colsOf(q);
    if (Object.keys(b).some((k) => JSON.stringify(b[k]) !== JSON.stringify(q[k]))) wrong.changed.push(who);
    if (!e.old || e.id !== 'old-' + b.kind || !KINDS.some((k) => k.id === b.kind) || !e.name) wrong.kind.push(who);
    if (!LOOKS[e.look.id] || !(KIND[b.kind] || 'old-' + b.kind).split(' ').includes(e.look.id)) wrong.drawing.push(who);
    if (!Array.isArray(c) || c.length < 3 || c.some((h) => !/^#[0-9a-f]{6}$/i.test(h))) wrong.colours.push(who);
    // bond only ever adds, as for every old ball. The temper is theirs
    if (ours.e !== t.e || ours.ex !== t.ex || (ours.lop || 0) !== (t.lop || 0) || (ours.curve || 1) !== (t.curve || 1) || ours.label !== t.label || sp.e < t.e || sp.e > t.e + 0.02 || sp.ex < t.ex || sp.curve !== (t.curve || 1) || sp.lop !== (t.lop || 0) || !inside(sp)) wrong.feel.push(who); // prettier-ignore
    if (JSON.stringify(b) !== was) wrong.changed.push(who + ', by looking at it');
  }
  const n = F.save.balls.length;
  ok('a save from their version: every ball is there', n > 150 && !wrong.missing.length && s.balls.length === n && s.cur === F.save.cur, `${n} balls, ${F.kinds.length} kinds`); // prettier-ignore
  ok('  name, bond, scuffs, story: every word as it was', !wrong.changed.length, wrong.changed.join('; '));
  ok('  every one opens as the kind it was', !wrong.kind.length && F.kinds.every((k) => KINDS.some((q) => q.id === k)), wrong.kind.join('; ')); // prettier-ignore
  ok('  and is drawn as that', !wrong.drawing.length && !wrong.colours.length, [...wrong.drawing, ...wrong.colours].join('; ')); // prettier-ignore
  ok('  bounce, grip, curve and lean are what they were', !wrong.feel.length, wrong.feel.join('; '));
  const same = F.first.map((name) => {
    const q = s.balls.find((b) => b.name === name),
      e = BALLS.find((x) => x.names?.includes(name));
    return entryOf(q).look.id === e.id && colsOf(q).join() === e.cols[0].join() ? '' : name;
  });
  ok('  the 24 of 2015 look exactly like ours of the same name', same.length === 24 && !same.some(Boolean), same.filter(Boolean).join(', ')); // prettier-ignore
}
if (process.argv.includes('--table')) {
  const bar = (v) => '#'.repeat(Math.round(v / 10)).padEnd(10, '.');
  for (const R of RARITIES) {
    console.log(`\n${R.name}  (quality ${R.mean})`);
    for (const b of BALLS.filter((q) => q.rarity === R.id)) {
      const s = b.stats;
      console.log(
        `  ${b.name.padEnd(26)}bounce ${bar(s.bounce)} grip ${bar(s.grip)} curve ${bar(s.curve)} speed ${bar(s.speed)}  weight ${String(s.weight).padStart(2)} size ${String(s.size).padStart(2)}  ${(b.ability === 'none' ? `(learns ${b.learns})` : `${b.ability} ${b.level}`).padEnd(20)} ${worth(makeBall(b))} new, ${worth({ ...makeBall(b), bond: 140 })} as family`,
      );
    }
  }
}
console.log(bad ? `${bad} FAILED` : 'ALL GOOD');
process.exit(bad ? 1 : 0);
