// Freeplay has a save of its own: whatever happens in it, the real one only hears about names, characters and settings
import assert from 'node:assert/strict';
import { fresh } from '../game/js/saves.js';
import { homeOf } from '../game/js/places.js';
import { family } from '../game/js/balls/family.js';
import { freeSave, bringBack } from '../game/js/freeplay.js';
const ball = (id, o) => ({
  ...structuredClone(family()[3]),
  house: undefined,
  id,
  name: id,
  bond: 20,
  state: 'pocket',
  story: { bounces: 3 },
  ...o,
});
const real = {
  ...fresh(),
  coins: 5,
  who: 'p2',
  at: 'perugia',
  cur: 'b',
  balls: [ball('a'), ball('b'), ball('gone', { state: 'sea' }), ball('away', { state: 'left' })],
};
const was = structuredClone(real);
const s = freeSave(real, { at: 'bangkok', who: 'p5', ball: 'a' });
assert(s.free && s.at === 'bangkok' && s.who === 'p5' && s.cur === 'a' && s.coins === 0);
assert.deepEqual(
  s.balls.filter((b) => b.copy).map((b) => b.id),
  ['a', 'b'],
  'only balls you have with you',
);
assert(s.balls.every((b) => b.house && b.state === 'pocket') && s.balls.length === family().length + 2);
/* wreck everything */
for (const b of s.balls.filter((b) => b.copy)) Object.assign(b, { bond: 0, state: 'sea' }), (b.story.bounces = 99);
Object.assign(s, { coins: 99, dares: { x: 1 }, tokens: [1] });
s.stats.landed = 50;
s.text = 1.2;
(s.people ||= []).push({ name: 'Dax', set: {} });
bringBack(s, real);
assert.deepEqual(real, {
  ...was,
  text: 1.2,
  people: [{ name: 'Dax', set: {} }],
  freeplay: { at: 'bangkok', who: 'p5', ball: 'a' },
});
/* several people at one computer: as you are, where you are, and it isn't remembered */
delete real.freeplay;
const l = freeSave(real);
assert(l.at === 'perugia' && l.who === 'p2' && l.cur === 'b');
bringBack(l, real);
assert(!real.freeplay);
/* somebody who has nothing yet, or whose picked ball is gone */
assert(freeSave(fresh()).cur.startsWith('fam-'));
assert.equal(freeSave(real, { ball: 'gone' }).cur, 'b');
/* the season of the snow house is picked with it, remembered with it, and your own story stays in the season it was */
const h = { ...fresh(), at: 'snowhouse', season: 'snowhouse' },
  f = freeSave(h, { at: 'snowhouse', season: 'wedding' });
assert.equal(homeOf(f), 'wedding');
bringBack(f, h);
assert(h.freeplay.season === 'wedding' && h.freeplay.at === 'snowhouse' && homeOf(h) === 'snowhouse');
assert.equal(homeOf(freeSave({ ...h, season: 'wedding' })), 'wedding', 'several people: where you are');
console.log('FREEPLAY OK');
