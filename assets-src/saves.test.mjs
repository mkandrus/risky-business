// Saved games: slots, and moving in what was saved before there were any. Nothing may get lost.   node assets-src/saves.test.mjs
import { openSaves, best, started, toFile, fromFile, nameFor, clean } from '../game/js/saves.js';
let bad = 0;
const ok = (name, v) => {
  if (!v) bad++;
  console.log(`${v ? 'ok  ' : 'FAIL'} ${name}`);
};
/** a browser's storage. room: how many letters fit */
const box = (o = {}, room = 1e9) => {
  const m = new Map(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  return {
    m,
    getItem: (k) => m.get(k) ?? null,
    setItem(k, v) {
      const sum = [...m].reduce((a, [q, t]) => a + (q === k ? 0 : t.length), 0);
      if (sum + String(v).length > room) throw new Error('QuotaExceededError');
      m.set(k, String(v));
    },
    json: (k) => JSON.parse(m.get(k)),
  };
};
const ball = (id, bond, o = {}) => ({ id, seed: 5, kind: 'swirl', col: ['#fff', '#000', '#f00'], trait: 'bouncy', from: 'Chile', name: 'Ball ' + id, bond, scuffs: [{ x: 1 }], log: ['one'], best: 3, landed: 4, dropped: 1, dream: null, state: 'pocket', got: 1, thumb: 'data:image/webp;base64,UklGRg==', ...o }); // prettier-ignore
// ours, from before slots: who you are, art styles, settings
const OURS = { v: 1, coins: 7, balls: [ball('a1', 12), ball('a2', 40), ball('a3', 90, { state: 'sea', lostAt: 'valparaiso' })], cur: 'a1', dares: { pot: 1 }, stats: { landed: 21, bails: 8, wins: 2, lost: 1 }, tut: 9, at: 'bangkok', who: 'p08', looks: { valparaiso: 'first' }, text: 1.2, prefs: { aim: 2 }, netName: 'Somebody' }; // prettier-ignore
// theirs, from before slots: a person from the wardrobe, balls and a town we do not have
const THEIRS = { v: 1, coins: 4, balls: [ball('t1', 33, { kind: 'galaxy' }), ball('t2', 5, { proto: 'inspo-3' })], cur: 't2', dares: { bell: 1 }, stats: { landed: 11, bails: 3, wins: 0 }, tut: 3, at: 'winter', look: { id: 'custom', name: 'Milo', hair: 'curly', teeCol: '#c92e3b' }, updated: 1700000000000 }; // prettier-ignore
const THREE = { 'slot-1': THEIRS, 'slot-2': null, 'slot-3': { ...THEIRS, balls: [ball('u1', 2)], coins: 9 } };
/** everything in a is also in b */
const inside = (a, b) =>
  a && typeof a === 'object' ? !!b && Object.keys(a).every((k) => inside(a[k], b[k])) : Object.is(a, b);

for (const [name, old] of Object.entries({ OURS, THEIRS })) {
  const B = box({ 'risky-business': old }),
    raw = B.getItem('risky-business'),
    S = openSaves(B);
  ok(`${name}: into slot 1, every word of it`, inside(old, S.slots[0]) && inside(old, B.json('risky-business-slots')['slot-1'])); // prettier-ignore
  ok(`${name}: it is the one you play`, S.active === 0 && S.save === S.slots[0] && !S.slots[1] && !S.slots[2]);
  ok(`${name}: the old one still lies there, untouched`, B.getItem('risky-business') === raw);
  const T = openSaves(B);
  ok(`${name}: opened again: still once`, inside(old, T.slots[0]) && !T.slots[1]);
  T.save.coins = 99;
  T.write(0, T.save);
  ok(`${name}: played on, opened again: still once`, openSaves(B).save.coins === 99 && !openSaves(B).slots[1]);
  T.erase(0);
  ok(`${name}: erased, and it does not come back`, openSaves(B).slots.every((s) => !s)); // prettier-ignore
}
{
  const S = openSaves(box({ 'risky-business-slots': THREE, 'risky-business-active': 'slot-3' }));
  ok('their three slots open as they are', inside(THEIRS, S.slots[0]) && !S.slots[1] && S.slots[2].coins === 9 && S.active === 2); // prettier-ignore
}
{
  // they moved it, and people played on
  const later = structuredClone(THEIRS);
  later.balls[0].bond = 60;
  later.balls.push(ball('t3', 1));
  const S = openSaves(box({ 'risky-business': THEIRS, 'risky-business-slots': { 'slot-1': later } }));
  ok('moved by their version and played on: not twice', S.slots[0].balls.length === 3 && !S.slots[1]);
}
{
  const S = openSaves(
    box({ 'risky-business': OURS, 'risky-business-slots': THREE, 'risky-business-active': 'slot-1' }),
  );
  ok('their slots and our old save: ours takes the empty one', inside(THEIRS, S.slots[0]) && inside(OURS, S.slots[1]) && S.slots[2].coins === 9); // prettier-ignore
  const later = structuredClone(THEIRS);
  later.balls[0].bond = 34;
  const T = openSaves(box({ 'risky-business': later, 'risky-business-slots': { 'slot-1': THEIRS } }));
  ok('the old one got further: both stay', T.slots[0].balls[0].bond === 33 && T.slots[1].balls[0].bond === 34);
}
{
  const full = { ...THREE, 'slot-2': { ...THEIRS, balls: [ball('w1', 2)] } },
    B = box({ 'risky-business': OURS, 'risky-business-slots': full }),
    S = openSaves(B);
  ok('three full slots: the old one waits', inside(OURS, S.waiting) && B.json('risky-business').who === 'p08' && inside(full, B.json('risky-business-slots'))); // prettier-ignore
  S.erase(2);
  ok('until there is room', !S.waiting && inside(OURS, S.slots[2]) && inside(OURS, openSaves(B).slots[2]));
}
{
  const B = box({ 'risky-business-slots': { 'slot-1': { v: 2, coins: 5, future: true }, 'slot-2': THEIRS } }),
    S = openSaves(B);
  ok('a save from the future: not opened, not overwritten', S.unread[0] && S.active === 1 && !S.write(0, {}) && !S.erase(0) && B.json('risky-business-slots')['slot-1'].future); // prettier-ignore
  const C = box({ 'risky-business-slots': '{"slot-1": oops', 'risky-business': OURS }),
    T = openSaves(C);
  ok('spoiled slots: put aside, not thrown away', [...C.m.values()].includes('{"slot-1": oops') && inside(OURS, T.slots[0])); // prettier-ignore
  const D = box({ 'risky-business': { ...OURS, balls: [...OURS.balls, { id: 'x', name: 'Half a ball' }] } });
  openSaves(D).write(0, openSaves(D).save);
  ok('a ball we cannot read stays in the save', openSaves(D).save.balls.length === 3 && openSaves(D).save.odd[0].id === 'x' && openSaves(D).save.odd.length === 1); // prettier-ignore
  ok('nonsense in the old place', ['null', '[1', '{}'].every((t) => !openSaves(box({ 'risky-business': t })).slots[0])); // prettier-ignore
}
{
  const n = JSON.stringify(OURS).length,
    B = box({ 'risky-business': OURS }, n * 1.5),
    S = openSaves(B);
  ok(
    'no room to move in: it is still there, and still played',
    inside(OURS, B.json('risky-business')) && S.save.who === 'p08',
  );
  S.save.coins = 8;
  S.write(S.active, S.save);
  ok('and what you do is still kept', openSaves(B).save.coins === 8 && openSaves(B).save.balls.length === 3); // prettier-ignore
}
{
  const B = box(),
    one = openSaves(B),
    two = openSaves(B);
  one.use(0).coins = 5;
  one.write(0, one.save);
  two.use(1).coins = 6;
  two.write(1, two.save);
  one.write(0, one.save);
  const S = openSaves(B),
    none = { getItem: () => { throw 1; }, setItem: () => { throw 1; } }; // prettier-ignore
  ok('two tabs, two slots: neither wipes the other', S.slots[0].coins === 5 && S.slots[1].coins === 6);
  ok('a browser that keeps nothing still plays', openSaves(none).save.coins === 1);
  ok('the best ball: one they still have', best(openSaves(box({ 'risky-business': OURS })).save).id === 'a2');
  ok('only lost ones: the best of those', best({ balls: [ball('q', 1, { state: 'sea' }), ball('r', 2, { state: 'sea' })] }).id === 'r'); // prettier-ignore
  ok('an untouched save is an empty slot', !started(openSaves(box()).save));
}
{
  // ---------- a copy outside the browser ----------
  const S = openSaves(box({ 'risky-business': OURS })),
    t = toFile(S.save),
    back = fromFile(t);
  const dif = (a, b, at = '') => (a && typeof a === 'object' ? [...new Set([...Object.keys(a), ...Object.keys(b || {})])].flatMap((k) => dif(a[k], b?.[k], at + '.' + k)) : Object.is(a, b) ? [] : [at]);
  ok('a copy comes back whole', !dif(S.save, back).length, dif(S.save, back).join());
  const T = openSaves(box());
  ok('and goes into another browser', T.put(1, back) && T.use(1).balls.length === 3 && !T.slots[0]);
  ok('a file with a name one can read', /^risky-[\p{L}\p{N}-]+-\d{4}-\d\d-\d\d\.json$/u.test(nameFor(S.save)), nameFor(S.save));
  ok('something else is not a save', [null, '', 'x', '{}', '[]', JSON.stringify(S.save), toFile({ v: 2 }), toFile({})].every((q) => fromFile(q) === null)); // prettier-ignore
  ok('nor is one nobody played', fromFile(toFile(openSaves(box()).save)) === null);
  const evil = structuredClone(S.save);
  Object.assign(evil.balls[0], { name: 'A<img src=x onerror=alert(1)>', thumb: 'x" onerror="alert(1)' });
  evil.balls[1].id = 'q" onclick="alert(1)';
  evil.balls[2].story = { pic: 'javascript:alert(1)' };
  evil.free = true;
  const g = fromFile(toFile(evil).replace('"coins"', '"__proto__":{"bad":1},"coins"'));
  ok('nothing in it becomes part of the page', !/[<>]|javascript:/.test(JSON.stringify(g)) && g.balls.every((b) => /^[\w.:-]+$/.test(b.id)) && !g.balls[0].thumb && g.balls.length === 3 && !g.balls[2].story.pic && !g.free && g.bad === undefined && !Object.hasOwn(g, '__proto__')); // prettier-ignore
}
console.log(bad ? `${bad} FAILED` : 'SAVES OK');
process.exit(bad ? 1 : 0);
