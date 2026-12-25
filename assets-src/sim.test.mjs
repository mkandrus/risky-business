// The simulation must be exact: same inputs, same bits; loading an old state and playing on again changes nothing.
import fs from 'node:fs';
import { Physics } from '../game/js/physics.js';
import { readPlace } from './mapfile.mjs'; // the town people play in
import { Sim } from '../game/js/sim/sim.js';
import { BTN, pack, write, read, same, BYTES } from '../game/js/sim/input.js';
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
const place = await readPlace('valparaiso');
const make = () => {
  const s = new Sim(new Physics(place, {}), { t0: 5 });
  for (let i = 0; i < 4; i++) {
    s.join(i, i * 1.5 - 2, 0, 1, i);
    s.give(i, { r: 0.033, e: 0.88, ex: 0.6 });
  }
  return s;
};
/** one tick, and a fresh ball for whoever lost theirs. Depends only on the state, so replays do the same */
const turn = (s, i) => {
  s.step(i);
  for (const b of s.balls)
    if (s.players[b.slot].on && (b.wet || b.tt > 1.5)) s.give(b.slot, { r: 0.033, e: 0.88, ex: 0.6 });
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const N = 600,
  tape = Array.from({ length: N }, (_, t) =>
    [0, 1, 2, 3].map((i) =>
      pack({
        b: (((t + i * 9) % 90 < 40 && BTN.THROW) | (rnd() < 0.04 && BTN.JUMP) | (rnd() < 0.1 && BTN.CATCH)) >>> 0,
        mx: Math.sin(t / 40 + i),
        mz: Math.cos(t / 55 + i),
        yaw: t / 60 + i,
        pitch: 0.1,
        aim: { x: 6 * Math.sin(t / 70 + i), y: 2, z: -7 },
      }),
    ),
  );
const a = make(),
  sum = [];
let n = { throw: 0, hit: 0, catch: 0, jump: 0 };
const saves = [];
const cost = [];
for (let t = 0; t < N; t++) {
  saves.push(a.save());
  const t0 = performance.now();
  turn(a, tape[t]);
  cost.push(performance.now() - t0);
  for (const e of a.events) if (e.type in n) n[e.type]++;
  sum.push(a.hash());
}
const ms = cost.sort((x, y) => x - y)[N >> 1]; // the middle one, so that a busy computer does not fail the test
ok('things happen', n.throw > 10 && n.hit > 5 && n.jump > 10, JSON.stringify(n));
const b = make();
ok(
  'twice the same',
  tape.every((i, t) => (turn(b, i), b.hash() === sum[t])),
);
let r = 0;
for (let t = 20; t < N; t += 37) {
  // another computer has looked at other things last: nothing left over in the physics may matter
  Object.assign(b.phys.hit, { d: 0.01, nx: 0.6, ny: 0, nz: 0.8, s: 'mural', m: null });
  b.load(saves[t - 12]);
  for (let k = t - 12; k <= t; k++) turn(b, tape[k]);
  if (b.hash() !== sum[t]) r++;
}
ok('going back 12 ticks and playing on changes nothing', r === 0, r + ' wrong');
const v = new DataView(new ArrayBuffer(BYTES));
ok(
  'inputs survive the wire',
  tape.every((l) => l.every((i) => (write(v, 0, i), same(read(v, 0), i)))),
);
ok('cheap enough for rollback', ms < 1.2, ms.toFixed(3) + ' ms a tick with 4 players; 10 ticks must fit in a frame');
const src = [
  'physics.js',
  ...fs
    .readdirSync(new URL('../game/js/sim/', import.meta.url))
    .filter((f) => f !== 'dmath.js')
    .map((f) => 'sim/' + f),
];
const banned = /Math\.(random|sin|cos|tan|atan2?|asin|acos|exp|log|pow|hypot)\b|\*\*\s*[\d.]*\.|Date\.|performance\./;
for (const f of src) {
  const t = fs
    .readFileSync(new URL('../game/js/' + f, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  ok('nothing banned in ' + f, !banned.test(t), t.match(banned)?.[0] || '');
}
console.log(bad ? 'SIM BROKEN' : 'SIM OK');
process.exit(bad ? 1 : 0);
