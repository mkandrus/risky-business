// The ball leaves the hand some ticks after the button is let go, and by then a running thrower is somewhere else. The green on the
// meter and the preview start at leaveHand(). Here people throw while standing, running, sprinting, jumping and sliding, and that
// guess, made just before letting go, is compared with where the ball really left and what it really hit first.
//   node assets-src/leave.test.mjs
import { newSim } from './net-table.mjs';
import { preview } from '../game/js/sim/preview.js';
import { handOf, leaveHand, swingOf } from '../game/js/sim/throw.js';
import { BTN, pack } from '../game/js/sim/input.js';
const at = (l, p) => l.sort((a, b) => a - b)[Math.floor((l.length - 1) * p)] ?? 0,
  far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * 100;
let bad = 0;
const ok = (n, v, x) => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
ok('6 ticks, 7 behind the back', swingOf(0) === 6 && swingOf(1) === 7, `${swingOf(0)}, ${swingOf(1)}`);
for (const [how, most] of Object.entries({ stand: 0.1, back: 5, run: 5, sprint: 5, jump: 15, slide: 15 })) {
  const start = [],
    old = [],
    hit = [];
  let ticks = 0;
  for (let i = 0; i < 24; i++) {
    const s = newSim();
    s.join(0, (i % 7) - 3, 0, 2 + (i % 3), 3);
    s.give(0, { r: 0.045, e: 0.88, ex: 0.6 });
    const p = s.players[0],
      b = s.balls[0],
      back = how === 'back',
      aim = { x: -3 + (i % 5) * 1.4, y: 1.4 + (i % 4) * 0.7, z: -7 },
      way = i * 0.785,
      yaw = () => Math.atan2(aim.x - p.x, aim.z - p.z);
    let guess, hand;
    for (let t = 0; t < 120; t++) {
      let k = t >= 30 && t < 60 ? BTN.THROW : 0;
      if (back) k |= BTN.BACK;
      if ((how === 'sprint' && t < 34) || (how === 'slide' && t < 50)) k |= BTN.SPRINT;
      if (how === 'slide' && t >= 28) k |= BTN.SLIDE;
      if (how === 'jump' && t >= 52 && t < 70) k |= BTN.JUMP;
      const o = (h) => ({ ball: b, hand: h, aim, power: p.power, lob: back ? 1 : 0, t: s.t, time: 2, bounces: 0, p });
      if (t === 60) {
        guess = preview(s.phys, o(leaveHand(p, yaw(), back)));
        hand = handOf(p, yaw(), back);
      }
      s.step({
        0: pack({
          b: k,
          mx: how === 'stand' ? 0 : Math.cos(way),
          mz: how === 'stand' ? 0 : Math.sin(way),
          yaw: yaw(),
          aim,
        }),
      });
      if (!s.events.some((e) => e.type === 'throw')) continue;
      ticks = t - 60;
      const real = handOf(p, p.look, back),
        g = preview(s.phys, o(real)),
        [x, y, z] = guess.points[0];
      start.push(far({ x, y, z }, real));
      old.push(far(hand, real));
      if (guess.hits[0] && g.hits[0]) hit.push(far(guess.hits[0], g.hits[0]));
      break;
    }
  }
  const f = (l, p) => at(l, p).toFixed(1);
  ok(
    how.padEnd(7),
    start.length > 20 && ticks === swingOf(how === 'back' ? 1 : 0) && at(start, 0.5) <= most,
    `leaves ${f(start, 0.5)} cm from the guess (95%: ${f(start, 0.95)}), the hand itself was ${f(old, 0.5)} off. First hit ${f(hit, 0.5)} (95%: ${f(hit, 0.95)})`,
  );
}
console.log(bad ? 'LEAVE BROKEN' : 'LEAVE OK');
process.exit(bad ? 1 : 0);
