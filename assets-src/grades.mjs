// How catches are graded: real throws off the walls of Valparaiso, caught by a script with good and with bad timing.
//   node assets-src/grades.mjs [how many of each, 50]
// On the screen perfect says Perfect, clean says Clean, and snatched says Caught.
// Good: pressed within 50 ms of the moment the ball is nearest, about what a person manages who watches the ring. Bad: 60 to 150 ms
// early, or 40 to 80 ms late. You stand so that the ball passes 0 to 0.8 m from your hands.
import fs from 'node:fs';
import { Physics } from '../game/js/physics.js';
import { Sim } from '../game/js/sim/sim.js';
import { BTN, pack } from '../game/js/sim/input.js';
import { catchDist } from '../game/js/sim/throw.js';
import { BALL } from '../game/js/sim/state.js';
const N = +process.argv[2] || 50,
  place = JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url))),
  ph = new Physics(place, {});
let seed = 77;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  mix = (a, b) => a + rnd() * (b - a);
ph.movers.length = 0;
/** fly on without pressing: when is the ball nearest to the hands, and how near */
function nearest(s, yaw) {
  let best = { d: 9, t: -1 };
  for (let t = 0; t < 130; t++) {
    s.step([pack({ yaw })]);
    const b = s.balls[0];
    if (b.mode !== BALL.FLY || b.wet) break;
    const d = catchDist(s.players[0], b);
    if (d < best.d) best = { d, t, v: Math.hypot(b.vx, b.vy, b.vz) };
    else if (best.d < 1 && d > best.d + 1.2) break;
  }
  return best;
}
const rows = [];
for (const kind of ['good', 'bad'])
  for (let n = 0, tries = 0; n < N && tries < 4000; tries++) {
    const s = new Sim(ph, { t0: 5 }),
      aim = { x: mix(-1.5, 2.5), y: mix(1.2, 3.6), z: -7 };
    s.join(0, mix(-1, 2), 0, mix(-1, 1.5), Math.PI);
    s.give(0, {});
    const p = s.players[0],
      b = s.balls[0],
      yaw = Math.atan2(aim.x - p.x, aim.z - p.z),
      wind = 18 + ((rnd() * 34) | 0);
    for (let t = 0; t < 20 + wind + 12 && b.mode === BALL.HAND; t++) s.step([pack({ b: t >= 20 && t < 20 + wind ? BTN.THROW : 0, yaw, aim })]);
    if (b.mode !== BALL.FLY) continue;
    const from = s.save();
    // where does it come through at the height of the hands, on its way back?
    let at = null;
    for (let t = 0; t < 110 && !at; t++) {
      s.step([pack({ yaw })]);
      if (b.n > 0 && b.vz > 1 && b.y > 0.7 && b.y < 1.9) at = [b.x, b.z];
    }
    if (!at) continue;
    s.load(from);
    const side = mix(-0.8, 0.8);
    p.x = at[0] + side;
    p.z = at[1] + 1.4;
    const stand = s.save(),
      q = nearest(s, yaw);
    if (q.d > 0.8 || q.t < 14) continue;
    const ms = kind === 'good' ? mix(-50, 50) : rnd() < 0.6 ? -mix(60, 150) : mix(40, 80),
      press = q.t + Math.round((ms / 1000) * 60);
    s.load(stand);
    let e = null;
    for (let t = 0; t < q.t + 30 && !e; t++) {
      s.step([pack({ yaw, b: t === press ? BTN.CATCH : 0 })]);
      e = s.events.find((o) => ['catch', 'fumble', 'whiff'].includes(o.type));
    }
    rows.push({ kind, ms: ((press - q.t) / 60) * 1000, near: q.d, v: q.v, r: e ? (e.type === 'catch' ? e.grade : e.type) : 'nothing', d: e?.d ?? 9 });
    n++;
  }
const count = (l) => {
    const c = {};
    for (const r of l) c[r.r] = (c[r.r] || 0) + 1;
    return ['perfect', 'clean', 'snatched', 'fumble', 'whiff', 'nothing'].filter((k) => c[k]).map((k) => `${k} ${c[k]}`).join(', ') + `   (of ${l.length})`;
  },
  mean = (l, f) => (l.length ? l.reduce((a, r) => a + f(r), 0) / l.length : 0).toFixed(2);
for (const kind of ['good', 'bad']) {
  const l = rows.filter((r) => r.kind === kind);
  console.log(`\n${kind} timing: ${count(l)}   ball ${mean(l, (r) => r.v)} m/s`);
  console.log('  ball straight to the hands (under 0.4 m): ' + count(l.filter((r) => r.near < 0.4)));
  console.log('  ball to the side (0.4 to 0.8 m):          ' + count(l.filter((r) => r.near >= 0.4)));
  console.log('  pressed early: ' + count(l.filter((r) => r.ms < -1)));
  console.log('  on time or late: ' + count(l.filter((r) => r.ms >= -1)));
}
const s = rows.filter((r) => r.r === 'snatched');
console.log(`\nsnatched: ${s.length}. Would have passed within 0.55 m, so the distance is only there because of the moment: ${s.filter((r) => r.near <= 0.55).length}`);
console.log(`  distance when the hands closed ${mean(s, (r) => r.d)} m, nearest it would have come ${mean(s, (r) => r.near)} m`);
