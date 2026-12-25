// Your own person (cast/mine.js): nothing that comes in from outside gets through as it is, and nobody has more points than the cast.
import { clean, person, roll, dye, own, fromTheirs, seen, see, spare, HAVE, POINTS } from '../game/js/cast/mine.js';
import { CAST, SIGS } from '../game/js/cast/index.js';
import { fill, WARDROBE } from '../game/js/body/wardrobe.js';
let bad = 0;
const ok = (t, v) => (v || bad++, console.log(`${v ? 'ok  ' : 'BAD '} ${t}`));
const sum = (s) => Object.values(s).reduce((a, b) => a + b, 0);
ok(
  'everybody has as many points',
  CAST.every((p) => sum(p.stats) === POINTS),
);
ok('rubbish becomes somebody', [{}, { stats: 'x', name: {}, hair: '<b>', topA: 'red' }, { stats: { arm: 99, aim: 99, hands: 99 } }].every((o) => { const m = clean(o); return sum(m.stats) <= POINTS && HAVE.hair.includes(m.hair) && /^#/.test(m.topA) && m.name.length <= 12; })); // prettier-ignore
ok('nothing is nobody', clean(null) === null && clean('me') === null);
ok('clean twice is the same', (() => { const a = roll(); return JSON.stringify(clean(a)) === JSON.stringify(a); })()); // prettier-ignore
const slots = { hair: 'hair', top: 'top', bottom: 'bottom', shoes: 'shoes' };
ok('every piece is on our shelves', Object.entries(slots).every(([k, s]) => HAVE[k].every((id) => WARDROBE[s].some((q) => q.id === id)))); // prettier-ignore
ok('and every move has a name', seen({ seen: Object.keys(SIGS) }).length === Object.keys(SIGS).length);
let whole = true;
for (let i = 0; i < 300; i++) {
  const p = person(roll()),
    l = fill(p.look);
  for (const s of ['top', 'bottom', 'shoes']) {
    const want = Object.entries(WARDROBE[s].find((q) => q.id === l[s].id).colors).filter(([, v]) => v);
    if (!want.every(([k]) => /^#[0-9a-f]{6}$/.test(l[s].colors[k]))) (whole = false), console.log(s, l[s]);
  }
}
ok('300 rolled people have a colour for every part', whole);
ok('a dyed piece keeps its first colour', HAVE.top.every((id) => dye('top', id, '#123456', '#ffffff').main === '#123456' && own('top', id)[0])); // prettier-ignore
const theirs = fromTheirs({ name: 'Sora', fit: 'juno', hair: 'buzz', hairCol: '#c9934c', teeCol: '#26242b', teeAcc: '#6edec0', pantsMat: 'denim', pantsCol: '#363942', brows: 'winged' }); // prettier-ignore
ok('somebody from the other wardrobe', theirs.hair === 'fuzz' && theirs.bottom === 'jeans' && theirs.topA === '#26242b' && theirs.brows === 'arch'); // prettier-ignore
const save = {};
ok('a move is seen once', see(save, 'zip') && !see(save, 'zip') && !see(save, 'nope') && seen(save).join() === 'zip');
ok('points left', spare(clean({ stats: { arm: 2, aim: 6, hands: 6, speed: 6, jump: 6, spin: 6 } })) === 4);
console.log(bad ? `${bad} FAILED` : 'MINE OK');
process.exit(bad ? 1 : 0);
