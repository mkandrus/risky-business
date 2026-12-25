// The dogs in the simulation: the same on every computer, never stuck, never in the way of a ball or a shot.
//   node assets-src/dogs.test.mjs     stays under 400 MB: others work on this computer too
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { Physics } from '../game/js/physics.js';
import { Sim } from '../game/js/sim/sim.js';
import { BALL, DOG, DK } from '../game/js/sim/state.js';
import { BTN, blank } from '../game/js/sim/input.js';
import { wakeDogs, restDogs, nearest } from '../game/js/sim/dogs.js';
import { LOOKS } from '../game/js/dogs/looks.js';
import { fast, sane, differ } from '../game/js/net/snap.js';
import { PLACES } from '../game/js/places.js';
import { readPlace } from './mapfile.mjs';
// again, with little memory to spread out in: that can only be said when node starts
if (!process.env.SMALL) {
  const l = ['--max-semi-space-size=4', '--max-old-space-size=360', fileURLToPath(import.meta.url)];
  process.exit(spawnSync(process.execPath, l, { stdio: 'inherit', env: { ...process.env, SMALL: 1 } }).status ?? 1);
}
let bad = 0;
const ok = (n, v, x = '') => {
    if (!v) bad++;
    console.log((v ? 'ok   ' : 'FAIL ') + n, x);
  },
  f2 = (v) => +v.toFixed(2),
  NAMES = Object.fromEntries(Object.entries(DOG).map(([k, v]) => [v, k.toLowerCase()]));
// One place and one simulation for everything: a place takes a lot of memory. Every part starts again from the same saved moment.
const cf = PLACES.snowhouse,
  t0 = performance.now(),
  phys = new Physics(await readPlace('snowhouse'), cf),
  sim = new Sim(phys, { clamp: cf.walk, respawn: cf.respawn });
cf.start.slice(0, 2).forEach(([x, z], i) => {
  sim.join(i, x, phys.ground(x, 3, z, 0, 'crew'), z);
  sim.give(i, { r: 0.045 });
});
const loaded = performance.now(),
  most = () => Math.round(process.resourceUsage().maxRSS / 1024),
  mb0 = most();
wakeDogs(sim, cf.dogs);
/** everybody in the garden, where the dogs are */
const garden = (s) => {
  s.players.slice(0, 2).forEach((p, i) => {
    const a = s.yard.close(s.dogs[i].x - 3, s.dogs[i].z + 1.5);
    Object.assign(p, { x: s.yard.x[a], y: s.yard.y[a], z: s.yard.z[a], gy: s.yard.y[a] });
  });
  return s;
};
const Y = sim.yard,
  first = garden(sim).save(),
  again = (dogs = true) => {
    sim.yard = dogs ? Y : null;
    sim.load(first);
    if (!dogs) for (const d of sim.dogs) d.on = 0;
    return sim;
  },
  D = sim.dogs,
  P = sim.players;
console.log(`${Y.n} places to stand. The place took ${Math.round(loaded - t0)} ms, the dogs' yard ${Math.round(performance.now() - loaded)} ms`); // prettier-ignore
// ---- a ball bounces where you see a dog: every corner of the drawn one is close to what it bounces off, and that is nowhere bigger
{
  const b = zlib.inflateRawSync(fs.readFileSync(new URL('../game/data/dogs.bin', import.meta.url))),
    n = b.readUInt32LE(0),
    head = JSON.parse(b.toString('utf8', 4, 4 + n)),
    from = Math.ceil((4 + n) / 4) * 4;
  for (const d of head.dogs) {
    const { size, head: big = 1 } = LOOKS[d.id],
      own = new Set(head.bones.flatMap((v, i) => (/^(head|jaw|tongue|lid|fold|eye|ear)/.test(v) ? [i] : []))),
      skip = new Set(head.bones.flatMap((v, i) => (/^(tail|ear)/.test(v) ? [i] : []))),
      col = sim.pack.find((q) => q.id === d.id).col,
      room = col.map(() => [1, 1, 1, 1, 1, 1]);
    let out = 0;
    for (let i = 0; i < d.P[1] / 3; i++) {
      const bone = b[from + d.J[0] + i * 4],
        at = [0, 1, 2].map((k) => {
          const v = b.readInt16LE(from + d.P[0] + (i * 3 + k) * 2) / 1e4,
            h = d.joints.head[k];
          return (own.has(bone) ? h + (v - h) * big : v) * size;
        });
      if (skip.has(bone)) continue; // ears and the tail give way
      const far = col.map(([c, h]) => Math.hypot(...at.map((v, k) => Math.max(0, Math.abs(v - c[k]) - h[k]))));
      out = Math.max(out, Math.min(...far));
      col.forEach(([c, h], q) => {
        if (far[q] > 0.06) return;
        at.forEach((v, k) => {
          room[q][k] = Math.min(room[q][k], c[k] + h[k] - v);
          room[q][k + 3] = Math.min(room[q][k + 3], v - c[k] + h[k]);
        });
      });
    }
    const air = Math.max(...room.flat());
    ok(`${d.id}: what a ball bounces off is the dog you see`, out < 0.06 && air < 0.03, `${f2(out)} m of it stand out, ${f2(air)} m of air`); // prettier-ignore
  }
}
/** a player who runs about, throws, drops, pets: always the same */
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const script = Array.from({ length: 60 * 240 }, (_, t) => t).map(
  (() => {
    let i = blank(),
      left = 0;
    return () => {
      if (left-- <= 0) {
        left = 20 + rnd() * 70;
        const r = rnd();
        i = { ...blank(), yaw: Math.floor(rnd() * 65535), pitch: 1500, mx: 0, mz: r < 0.5 ? 127 : 0 };
        i.b = r > 0.5 && r < 0.75 ? BTN.THROW : r > 0.9 ? BTN.USE : 0;
      }
      return [i, blank()];
    };
  })(),
);
/** every tick of this test goes through here: a dog may only ever take a ball that was lying about */
let taken = 0;
const stolen = [],
  FREE = (b) => b.mode === BALL.LOOSE && !b.tossed && !b.wet;
const tick = (s, i = []) => {
  const was = s.balls.map((b) => [b.mode, FREE(b)]);
  s.step(i);
  s.balls.forEach((b, k) => {
    if (b.mode !== BALL.MOUTH) return;
    if (was[k][0] !== BALL.MOUTH) taken++;
    if (was[k][0] !== BALL.MOUTH && !was[k][1]) stolen.push(was[k][0]);
    if (s.dogs.filter((d) => d.ball === k + 1).length !== 1) stolen.push('two mouths');
  });
};
// what the rules of the game do: a throw is over some time after it began, and the ball lies about
const drop = (t) => {
  const b = sim.balls[0];
  if (t % 240 === 239 && b.mode === BALL.FLY && b.n) b.mode = BALL.LOOSE;
};
// ---- four minutes: where are they, what do they do?
{
  const seen = {},
    run = [0, 0],
    from = D.map((d) => ({ x: d.x, z: d.z }));
  let off = 0,
    jump = 0,
    inside = 0,
    far = 0,
    slide = 0;
  again();
  for (const [t, i] of script.entries()) {
    const was = D.map((d) => ({ ...d }));
    drop(t);
    tick(sim, i);
    D.forEach((d, k) => {
      seen[NAMES[d.act]] = (seen[NAMES[d.act]] || 0) + 1;
      if (Y.at(d.x, d.z) < 0) off++;
      const l = Math.hypot(d.x - was[k].x, d.z - was[k].z);
      run[k] += l;
      jump = Math.max(jump, l, Math.abs(d.y - was[k].y));
      far = Math.max(far, Math.hypot(d.x - from[k].x, d.z - from[k].z));
      if (sim.phys.near(d.x, d.y + 0.3, d.z, sim.t, 'crew').d < 0.05) inside++;
      // sideways: a dog goes the way it looks
      if (l > 0.03 && Math.abs(Math.sin(Math.atan2(d.x - was[k].x, d.z - was[k].z) - d.yaw)) > 0.5) slide++;
    });
  }
  ok('they stay where a dog can stand', !off && !inside, `${off} ticks off the yard, ${inside} in something`);
  ok('they walk, they do not jump', jump < 0.15, `at most ${f2(jump)} m in a tick`);
  ok('they go the way they look', slide < 60, `${slide} ticks of ${script.length * 2} sideways`);
  ok(
    'they get about',
    run[0] > 60 && run[1] > 40,
    `${run.map(Math.round)} m walked, ${Math.round(far)} m from the start`,
  );
  console.log(
    '     ' +
      Object.entries(seen)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${k} ${Math.round((v / script.length / 2) * 100)}%`)
        .join(', '),
  );
}
// ---- the same inputs again, this time going back fifteen ticks now and then: the same to the last bit?
{
  const marks = [];
  again();
  let mouth = 0;
  for (let t = 0; t < 3600; t++) {
    drop(t);
    tick(sim, script[t]);
    if (sim.balls[0].mode === BALL.MOUTH) mouth++;
    if (t % 300 === 299) marks.push(sim.hash());
  }
  again();
  Y.ways.clear();
  const at = sim.save();
  let same = true;
  for (let t = 0; t < 3600; t++) {
    drop(t);
    sim.step(script[t]);
    if (t % 300 !== 299 && !(sim.balls[0].mode === BALL.MOUTH && t % 7 === 0)) continue;
    if (t % 300 === 299 && sim.hash() !== marks[(t - 299) / 300]) same = false;
    sim.save(at);
    for (let q = 1; q <= 15; q++) sim.step(script[t - q]);
    sim.load(at);
  }
  ok(
    'the same inputs give the same dogs, going back again and again included',
    same && mouth > 60,
    `${marks.length} moments compared, a ball in a mouth for ${mouth} ticks`,
  );
}
// ---- a loose ball
const lay = (s, d, dist) => {
  // somewhere near the dog where a ball can lie
  for (let k = 0; k < 40; k++) {
    const x = d.x + Math.sin(k) * dist,
      z = d.z + Math.cos(k) * dist;
    const a = s.yard.close(x, z, 0.3);
    if (a < 0 || Math.abs(s.phys.ground(x, d.y + 1, z, 0, 'crew') - s.yard.y[a]) > 0.15) continue; // on the table is for later
    Object.assign(s.balls[0], { mode: BALL.LOOSE, x, y: s.phys.ground(x, d.y + 1, z, 0, 'crew') + 0.05, z, vx: 0, vy: 0, vz: 0 }); // prettier-ignore
    return true;
  }
};
/** somebody stands that far from the ball, in the yard */
const stand = (s, dist, k = 0) => {
  const b = s.balls[0],
    p = s.players[k];
  for (let q = 0; q < 60; q++) {
    const a = s.yard.close(b.x + Math.sin(q * 2.4) * dist, b.z + Math.cos(q * 2.4) * dist, 0.4);
    if (a < 0 || Math.hypot(s.yard.x[a] - b.x, s.yard.z[a] - b.z) < dist - 0.6) continue;
    return Object.assign(p, {
      x: s.yard.x[a],
      y: s.yard.y[a],
      z: s.yard.z[a],
      gy: s.yard.y[a],
      vx: 0,
      vy: 0,
      vz: 0,
      mode: 0,
    });
  }
};
/** a dog with the ball of player 0 in its mouth, picked up the proper way. null: it did not get it */
const carrying = (k, n = 0) => {
  const s = again(),
    d = s.dogs[k];
  for (let t = 0; t < n * 37; t++) tick(s);
  s.dogs[1 - k].bored = 99;
  Object.assign(d, { wind: 1, bored: 0, wary: 0 });
  lay(s, d, k ? 2.5 : 5);
  stand(s, 6);
  let t = 0;
  while (t++ < 600 && !d.ball) tick(s);
  return d.ball === 1 ? { s, d, b: s.balls[0], p: s.players[0], t } : null;
};
const back = (b) => b.mode === BALL.HAND || (b.mode === BALL.LOOSE && b.tossed === 1);
for (const k of [0, 1]) {
  const name = ['ichi', 'luna'][k];
  let got = 0,
    slowest = 0,
    longest = 0,
    home = 0,
    hands = 0,
    off = 0,
    jump = 0,
    near = 0;
  for (let n = 0; n < 20; n++) {
    const c = carrying(k, n);
    if (!c) continue;
    const { s, d, b, q = s.pack[k] } = c;
    got++;
    slowest = Math.max(slowest, c.t / 60);
    let t = 0,
      was = { ...b };
    while (b.mode === BALL.MOUTH && t < 1200) {
      tick(s);
      t++;
      if (b.mode !== BALL.MOUTH) break;
      jump = Math.max(jump, Math.hypot(b.x - was.x, b.y - was.y, b.z - was.z));
      if (t > 20) off = Math.max(off, Math.hypot(b.x - d.x - Math.sin(d.yaw) * q.mouth[0], b.y - d.y - q.mouth[1], b.z - d.z - Math.cos(d.yaw) * q.mouth[0])); // prettier-ignore
      was = { ...b };
    }
    longest = Math.max(longest, t / 60);
    if (back(b)) home++;
    if (Math.hypot(d.x - c.p.x, d.z - c.p.z) < 1.6) near++;
    for (let i = 0; i < 180 && b.mode !== BALL.HAND; i++) tick(s);
    if (b.mode === BALL.HAND) hands++;
  }
  ok(`${name} finds a ball and picks it up`, got === 20, `${got} of 20, after ${f2(slowest)} s at most`);
  ok(`${name} gives it back without being asked, within 12 s`, home === got && longest <= 12.05, `${home} of ${got}, ${f2(longest)} s at most, ${near} times standing in front of you, ${hands} caught without pressing anything`); // prettier-ignore
  ok(`${name} has it at the mouth, and it never jumps`, off < 0.02 && jump < 0.2, `${f2(off)} m off, ${f2(jump)} m in a tick at most`); // prettier-ignore
}
{
  const use = { ...blank(), b: BTN.USE },
    all = (f) => [0, 1].flatMap((k) => [1, 5, 9].map((n) => ((c) => c && f(c, k))(carrying(k, n)))),
    list = (l) => l.map((v) => (typeof v === 'number' ? f2(v) : v)).join(' ');
  const recall = all(({ s, b }) => (tick(s, [{ ...blank(), b: BTN.RECALL }]), back(b)));
  ok(
    'the button for a lost ball: at once',
    recall.every((v) => v === true),
    list(recall),
  );
  const by = all(({ s, d, b, p }) => {
    Object.assign(p, { x: d.x, y: d.y, z: d.z - 1.2 });
    tick(s, [use]);
    return back(b);
  });
  ok(
    'asked with the hand next to it: at once',
    by.every((v) => v === true),
    list(by),
  );
  const call = all(({ s, b }) => {
    let t = 0;
    while (b.mode === BALL.MOUTH && t++ < 900) tick(s, [use]);
    return back(b) ? t / 60 : 99;
  });
  ok(
    'asked from six metres away: it comes and gives it',
    call.every((v) => v < 6),
    list(call) + ' s',
  );
  const run = all(({ s, b }) => {
    // the owner runs about all the time
    let t = 0;
    while (b.mode === BALL.MOUTH && t++ < 900)
      tick(s, [{ ...blank(), mz: 127, b: BTN.SPRINT, yaw: ((t >> 6) * 14000) & 65535 }]);
    return back(b) ? t / 60 : 99;
  });
  ok(
    'you run about: still back within 12 s',
    run.every((v) => v <= 12.05),
    list(run) + ' s',
  );
  const aim = all(({ s, b, d }) => {
    // somebody else aims at it the whole time, so it only ever steps aside
    let t = 0;
    const p = s.players[1];
    while (b.mode === BALL.MOUTH && t++ < 900) {
      Object.assign(p, { x: d.x, y: d.y, z: d.z - 2 });
      tick(s, [blank(), { ...blank(), b: BTN.THROW }]);
    }
    return back(b) ? t / 60 : 99;
  });
  ok(
    'whatever else it is doing: back within 12 s',
    aim.every((v) => v <= 12.05),
    list(aim) + ' s',
  );
  const horse = all(({ s, b }) => (restDogs(s, 1), tick(s), back(b)));
  ok(
    'HORSE begins: at once',
    horse.every((v) => v === true),
    list(horse),
  );
  const gone = all(({ s, b, d }) => (s.leave(0), tick(s), b.mode === BALL.NONE && !d.ball && !d.held));
  ok(
    'its owner leaves: the mouth is empty in the same tick',
    gone.every((v) => v === true),
    list(gone),
  );
  const other = all(({ s, b, d }) => (s.give(0, { r: 0.04 }), tick(s), b.mode === BALL.HAND && !d.ball));
  ok(
    'somebody hands them a new ball: the mouth is empty in the same tick',
    other.every((v) => v === true),
    list(other),
  );
  const lone = all(({ s, b, d }) => ((d.ball = 0), tick(s), b.mode === BALL.LOOSE));
  ok(
    'a ball in no mouth at all lies about again',
    lone.every((v) => v === true),
    list(lone),
  );
  // the friend it belongs to may ask as well
  const friend = all(({ s, b }) => ((b.own = 2), tick(s, [blank(), { ...blank(), b: BTN.RECALL }]), back(b)));
  ok(
    'whoever the ball belongs to can call it back too',
    friend.every((v) => v === true),
    list(friend),
  );
}
// ---- which balls: only one that lies about
{
  const kinds = {
      'in a hand': { mode: BALL.HAND },
      'in the air': { mode: BALL.FLY },
      'with the sea or a bird': { mode: BALL.HELD },
      'on its way to its owner': { mode: BALL.LOOSE, tossed: 1 },
      'in the water': { mode: BALL.LOOSE, wet: 1 },
      'as big as a dog': { mode: BALL.LOOSE, big: 3, r: 0.14 },
      'lying about in HORSE': { mode: BALL.LOOSE, rest: 1 },
    },
    out = [];
  for (const [n, { rest, ...how }] of Object.entries(kinds))
    for (const k of [0, 1]) {
      const s = again(),
        d = s.dogs[k];
      Object.assign(d, { wind: 1, bored: 0 });
      if (rest) restDogs(s, 1);
      for (let t = 0; t < 420; t++) {
        // held under its nose the whole time
        const at = { x: d.x + Math.sin(d.yaw) * 0.45, y: d.y + 0.05, z: d.z + Math.cos(d.yaw) * 0.45 };
        Object.assign(s.balls[0], how, at, { vx: 0, vy: 0, vz: 0 });
        tick(s);
        if (s.balls[0].mode === BALL.MOUTH || d.ball) {
          out.push(`${n}: ${d.id ?? k}`);
          break;
        }
      }
    }
  ok('no dog takes a ball that is not lying about', !out.length, out.join(', ') || Object.keys(kinds).join(', '));
}
// ---- a hand held out
{
  const s = again(),
    out = [];
  for (const k of [0, 1]) {
    const d = s.dogs[k],
      p = s.players[0];
    d.act = DOG.SIT;
    d.v = 0;
    d.dur = 99;
    Object.assign(p, { x: d.x + 0.9, y: d.y, z: d.z, vx: 0, vz: 0 });
    const i = { ...blank(), b: BTN.USE };
    let on = 0;
    for (let t = 0; t < 180; t++) s.step([i]), (on += d.act === DOG.PET);
    s.step([blank()]);
    out.push(on, NAMES[d.act], f2(d.trust));
    for (let t = 0; t < 200; t++) s.step([]);
  }
  ok('both let themselves be petted, as long as you hold the button', out[0] > 170 && out[3] > 170 && out[1] === 'bow' && out[4] === 'bow', out.join(' ')); // prettier-ignore
}
// ---- somebody aims: nobody walks through the picture, wherever the dogs were
{
  let late = 0,
    back = 0,
    n = 0;
  for (let q = 0; q < 40; q++) {
    const s = again(),
      p = s.players[0],
      // a person somewhere in the yard, looking at a dog
      a = Math.floor(rnd() * s.yard.n),
      c = s.yard.close(s.yard.x[a] + (rnd() - 0.5) * 12, s.yard.z[a] + (rnd() - 0.5) * 12),
      d = s.dogs[q % 2];
    Object.assign(p, { x: s.yard.x[a], y: s.yard.y[a], z: s.yard.z[a], vx: 0, vz: 0 });
    Object.assign(d, { x: s.yard.x[c], y: s.yard.y[c], z: s.yard.z[c] });
    const l = Math.hypot(d.x - p.x, d.z - p.z);
    if (l < 1 || Math.abs(d.y - p.y) > 2) continue;
    n++;
    const yaw = Math.round((Math.atan2(d.x - p.x, d.z - p.z) * 65536) / 6.283185307) & 65535,
      i = { ...blank(), b: BTN.THROW, yaw };
    for (let t = 0; t < 240; t++) {
      s.step([i]);
      for (const o of s.dogs) {
        const x = o.x - p.x,
          z = o.z - p.z,
          along = x * Math.sin(p.look) + z * Math.cos(p.look),
          side = Math.abs(x * Math.cos(p.look) - z * Math.sin(p.look));
        if (along < -3 || along > 14 || side > 0.9 || Math.abs(o.y - p.y) > 1.5) continue;
        if (t === 60) late++;
        if (t > 90) back++;
      }
    }
  }
  ok('a dog in the line of an aim is out of it within a second, and stays out', late <= 1 && !back, `${n} times, ${late} later than a second, ${back} ticks in the way after a second and a half`); // prettier-ignore
}
// ---- HORSE: they lie out of the way, no ball touches them, and nothing of a throw changes
{
  // one number for everybody's body and ball in this tick
  const bits = new Float64Array(1),
    word = new Uint32Array(bits.buffer),
    mark = () => {
      let h = 2166136261;
      for (const l of [P, sim.balls])
        for (const q of l.slice(0, 2))
          for (const f in q) {
            if (typeof q[f] !== 'number') continue;
            bits[0] = q[f];
            h = Math.imul(Math.imul(h ^ word[0], 16777619) ^ word[1], 16777619);
          }
      return h;
    },
    N = 7200,
    marks = new Int32Array(N);
  again();
  restDogs(sim, true);
  for (let t = 0; t < N; t++) sim.step(script[t]), (marks[t] = mark());
  const l = D.map((d, i) => Math.hypot(d.x - Y.x[sim.pack[i].rest], d.z - Y.z[sim.pack[i].rest]));
  ok('they lie in their place', D.every((d) => d.act === DOG.REST && d.v === 0) && Math.max(...l) < 0.6, `${l.map(f2)} m off`); // prettier-ignore
  restDogs(sim, false);
  for (let q = 0; q < 900; q++) sim.step([]);
  ok(
    'after it they get up again',
    D.some((d) => d.act !== DOG.REST && !d.rest),
  );
  again(false);
  let t = 0;
  while (t < N) {
    sim.step(script[t]);
    if (mark() !== marks[t]) break;
    t++;
  }
  ok('while they rest every ball and body is exactly as without dogs', t === N, `${t} of ${N} ticks`);
}
// ---- what it costs
{
  // the fastest of many goes, in turns: whatever else the computer is doing only makes one slower
  const best = [1e9, 1e9];
  for (let n = 0; n < 240; n++) {
    const k = n % 2,
      s = again(!!k);
    for (let q = 0; q < 60; q++) s.step(script[q]);
    const t = performance.now();
    for (let q = 60; q < 75; q++) s.step(script[q]);
    if (n > 20) best[k] = Math.min(best[k], performance.now() - t);
  }
  const [b, a] = best;
  ok('fifteen ticks cost at most 0.3 ms more', a - b < 0.3, `${f2(b)} ms without, ${f2(a)} with`);
}
again();
{
  // the quick copy the online game uses has to hold the dogs too, and put them back. Every tenth tick for twenty seconds
  const f = fast(sim);
  let no = 0,
    odd = 0;
  for (let q = 0; q < 1200; q++) {
    sim.step(script[q % script.length]);
    if (q % 10) continue;
    const a = sim.save(),
      b = new Float64Array(a.length).fill(7);
    f.save(b);
    no += differ(a, b).length;
    odd += sane(a) ? 0 : 1;
    for (const d of D) for (const k of DK) d[k] = 0;
    f.load(b);
    no += differ(a, sim.save()).length;
  }
  ok('the copy for the online game has the dogs in it', !no && !odd, `${no} numbers different, ${odd} states refused`);
  const s = sim.save(),
    t = Float64Array.from(s);
  t[t.length - 5 - DK.length] = 99;
  ok(
    'a difference in a dog is called by its name',
    differ(s, t)[0]?.field.startsWith('dog 0 '),
    differ(s, t)[0]?.field,
  );
}
again();
ok(
  'every ball a dog took was lying about, and only one dog had it',
  taken > 60 && !stolen.length,
  `${taken} taken ${stolen.slice(0, 5)}`,
);
ok('this test stays small', most() < 400, `${most()} MB at most, ${mb0} of it to read the place`);
ok(
  'all of it is in the state',
  DK.length * 2 === D.length * Object.keys(D[0]).length && nearest(sim, P[0]) !== undefined,
);
console.log(bad ? `DOGS BROKEN (${bad})` : 'DOGS OK');
process.exit(bad ? 1 : 0);
