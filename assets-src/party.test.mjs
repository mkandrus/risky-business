// Adventure with friends (net/room.js with `roam`, ghost.js, duel.js) on made-up computers with a bad connection between them: what is passed on, how
// a friend's walk looks from here, and a whole match between two of them through a third.   node assets-src/party.test.mjs
import { Party, FOLK } from './net-table.mjs';
import { ALL, Room } from '../game/js/net/room.js';
import { putGhost, getGhost, Trail, ST } from '../game/js/net/ghost.js';
import { Duels, WALK, MATCH } from '../game/js/net/duel.js';
import { PF, BF } from '../game/js/sim/state.js';
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
// ---------- how a friend looks ----------
{
  const g = { place: 'wedding', t: 65500, st: ST.FLY, by: null, p: { ...PF, x: 1.25, y: 0.5, z: -3, yaw: 2, vx: 3, mode: 1, tall: 1.9 }, b: { ...BF, mode: 2, x: 4, y: 2, z: 1, vy: -3 } }, // prettier-ignore
    a = putGhost(g),
    q = getGhost(a);
  ok('a friend in a few bytes', q.p.x === 1.25 && q.p.mode === 1 && Math.abs(q.p.tall - 1.9) < 1e-6 && q.b.vy === -3 && q.st === ST.FLY && q.p.sig === undefined, a.length + ' bytes'); // prettier-ignore
  let through = 0;
  for (let i = 0; i < 20000; i++) {
    const c = a.slice(0, Math.random() < 0.3 ? Math.floor(Math.random() * a.length) : a.length);
    for (let k = 0; k < 1 + Math.random() * 4; k++) c[Math.floor(Math.random() * c.length)] = Math.random() * 256;
    try {
      const w = getGhost(c);
      if (![...Object.values(w.p), ...Object.values(w.b)].every((v) => Math.abs(v) < 2000)) through++;
    } catch (e) {
      if (e.constructor.name !== 'Bad') through++;
    }
  }
  ok('nonsense never gets through', !through);
  const t = new Trail();
  let far = 0,
    back = 0,
    was = -1e9;
  for (let ms = 0; ms < 9000; ms += 8) {
    const at = (q) => ({ place: 'wedding', t: (q + 64000) & 65535, st: ST.HAND, by: null, p: { ...PF, x: q * 0.004, yaw: (q * 0.003) % 6.28 }, b: { ...BF, mode: 1 } }); // prettier-ignore
    if (ms % 48 === 0 && Math.random() > 0.05) t.add(getGhost(putGhost(at(ms))), ms + 40 + Math.random() * 25);
    const o = ms > 400 && t.at(ms + 70);
    if (!o) continue;
    far = Math.max(far, Math.abs(ms * 0.004 - o.p.x));
    back = Math.max(back, was - o.p.x);
    was = o.p.x;
  }
  ok('they walk evenly, over a bad line and round the clock', far < 1.4 && back < 0.02, `at most ${far.toFixed(2)} m behind`); // prettier-ignore
}
// ---------- the room ----------
const talk = (P) => {
  for (const q of P.guests) {
    q.got = [];
    q.walked = [];
    q.room.onvia = (from, m) => q.duel?.hear(from, m) || q.got.push([from, m]);
    q.room.onfast = (from, a) => (a[0] === MATCH ? q.duel?.fast(from, a) : q.walked.push([from, a[1]]));
    q.room.onbulk = (from, a) => q.duel?.bulk(from, a);
  }
};
{
  const P = new Party({ peers: 4, roam: true, ping: 80, jitter: 20, loss: 3, seed: 5 });
  talk(P);
  await P.run(2);
  P.host.room.start();
  await P.run(2);
  const [h, a, b, c] = P.guests;
  ok('everybody is in, and nobody has a shared game', P.guests.every((q) => q.said.some((s) => s[0] === 'roam') && !q.room.session && q.room.roam)); // prettier-ignore
  a.room.via(ALL, { k: 'hi' });
  a.room.via(b.room.slot, { k: 'you' });
  h.room.via(ALL, { k: 'host' });
  await P.run(1);
  const heard = (q, k) => q.got.filter((g) => g[1].k === k).map((g) => g[0]).join(); // prettier-ignore
  ok(
    'a word to all reaches the others',
    [h, b, c].every((q) => heard(q, 'hi') === '' + a.room.slot) && !heard(a, 'hi'),
  );
  ok('a word to one reaches only them', heard(b, 'you') === '' + a.room.slot && !heard(h, 'you') && !heard(c, 'you'));
  ok(
    'and the host is heard by all',
    [a, b, c].every((q) => heard(q, 'host') === '0'),
  );
  h.room.hears = (from, to) => to !== c.room.slot;
  for (let i = 0; i < 40; i++) a.room.fast(ALL, new Uint8Array([WALK, i])), await P.run(0.05);
  ok('steps go to those who can see them', h.walked.length > 30 && b.walked.length > 28 && !c.walked.length, [h, b, c].map((q) => q.walked.length).join()); // prettier-ignore
  const late = P.person(false);
  talk(P);
  await P.run(3);
  ok('somebody comes later', late.room.roam && late.said.some((s) => s[0] === 'roam') && h.room.people.length === 5);
  // ---------- a match between two guests, through the host ----------
  for (const q of P.guests) {
    q.on = [];
    q.duel = new Duels({
      room: q.room,
      clock: q.clock,
      me: () => q.room.mine(),
      free: () => !q.shy,
      place: () => q.town || 'wedding',
      load: (id) => q.room.o.load(id),
      on: (what, d) => q.on.push([what, d]),
    });
  }
  const beat = (sec) => P.run(sec / 12);
  const live = async (sec, stop) => {
    for (let t = 0; t < sec && !stop?.(); t += 1 / 60) {
      await P.run(1 / 60);
      for (const q of P.guests) {
        if (q.off) continue;
        const s = q.duel.match?.session;
        if (s) {
          const i = [];
          i[s.slot] = s.ready ? q.bot.input(s, 1 / 60) : 0;
          if (s.ready) s.advance(1 / 60, i);
          if (!q.heardAll) {
            q.heardAll = true;
            q.rule = [];
            s.on((e, sure) => sure && e.type === 'rule' && q.rule.push(e.what));
            s.onCheck = (d) => (q.sums ||= new Map()).set(d.tick, d.hash);
          }
        }
        if (!((q.d = (q.d || 0) + 1) % 6)) q.duel.tick();
      }
    }
  };
  void beat;
  c.shy = true;
  late.town = 'bangkok';
  a.duel.ask([b, c, late].map((q) => q.room.slot), 'horse'); // prettier-ignore
  await live(1);
  const said = (q, w) => q.on.filter((s) => s[0] === w).map((s) => s[1]);
  ok('whoever is busy or elsewhere is not disturbed', !said(c, 'asked').length && !said(late, 'asked').length && said(a, 'answer').map((s) => s.why).sort().join() === 'busy,far'); // prettier-ignore
  ok('the other one is asked', said(b, 'asked')[0]?.from === a.room.slot && said(b, 'asked')[0].mode === 'horse');
  b.duel.answer(true);
  await live(12, () => a.rule?.includes('turn') && b.rule?.includes('turn'));
  ok(
    'they say yes, and it begins',
    a.duel.match?.session?.ready && b.duel.match?.session?.ready && a.rule.includes('turn'),
  );
  await live(25);
  const same = [...a.sums].filter(([t]) => b.sums.has(t)),
    off = same.filter(([t, s]) => b.sums.get(t) !== s);
  ok('both computers play the same match', same.length > 20 && !off.length, `${same.length} sums compared, ${off.length} differ`); // prettier-ignore
  ok('the adventure room does not notice', P.guests.every((q) => !q.room.session && !q.room.over && q.room.people.length === 5)); // prettier-ignore
  b.duel.stop();
  await live(4);
  ok('one leaves: it is over for both', !a.duel.match && !b.duel.match && said(a, 'end').length === 1 && said(b, 'end').length === 1); // prettier-ignore
  a.duel.ask([b.room.slot], 'top');
  await live(1);
  b.duel.answer(false);
  await live(1);
  ok('no means no', !a.duel.busy && !b.duel.busy && said(a, 'off').length === 1);
  a.duel.ask([b.room.slot], 'top');
  await live(24);
  ok('and nobody waits for ever', !a.duel.busy && !b.duel.busy);
  // ---------- the host leaves ----------
  h.room.leave();
  h.off = true;
  await P.run(9);
  const rest = [a, b, c, late].filter((q) => !q.room.over);
  ok('the host leaves, the others stay together', rest.length === 4 && rest.filter((q) => q.room.hosting).length === 1 && rest.every((q) => q.room.people.length === 4), rest.map((q) => q.room.people.length).join()); // prettier-ignore
  for (const q of rest) q.got = [];
  b.room.via(ALL, { k: 'still here' });
  await P.run(1.5);
  ok(
    'and still hear each other',
    rest.filter((q) => q !== b).every((q) => heard(q, 'still here') === '' + b.room.slot),
  );
}
void FOLK;
void Room;
console.log(bad ? `${bad} FAILED` : 'PARTY OK');
process.exit(bad ? 1 : 0);
