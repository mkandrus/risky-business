// Can you learn a shot and do it again? Everything here is about that.
//   node assets-src/ball.test.mjs            all of it, about a minute
//   ROOT=<another copy> node assets-src/ball.test.mjs --measure      only the numbers, no judging, so two versions can be compared
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const measure = process.argv.includes('--measure'),
  root = process.env.ROOT ? pathToFileURL(process.env.ROOT + '/').href : new URL('../', import.meta.url).href,
  { Physics, newBall, MATS } = await import(root + 'game/js/physics.js'),
  X = await import(root + 'game/js/sim/throw.js'),
  { BF } = await import(root + 'game/js/sim/state.js'),
  { T } = await import(root + 'game/js/tuning.js'),
  { PLACES } = await import(root + 'game/js/places.js');
const old = !X.fitAim, // the version before
  TICK = 1 / 60;
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v && !measure) bad++;
  console.log((v ? 'ok   ' : measure ? 'no   ' : 'FAIL ') + n, x);
};
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  mix = (a, b) => a + rnd() * (b - a);
const pc = (l, q) => l.sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))] ?? 0,
  cm = (v) => (v * 100).toFixed(2) + ' cm';
const R = old ? 0.033 : 0.045;
const tick = (ph, b, on) => X.stepBall(ph, b, TICK, on);
const ball = (o = {}) => ({ ...BF, r: R, ...o });
const box = (s, c, h, r = [0, 0, 0]) => ({ t: 'box', s, c, h, r });
const world = (col, mat = 'stone') => new Physics({ surf: { g: { mat }, w: { mat } }, seaY: -90, col });
const room = (mat) => world([box('g', [0, -1, 0], [40, 1, 40]), box('w', [0, 5, -8], [40, 6, 1])], mat); // floor at 0, wall face at z = -7

// ---- 1. a tiny change of input gives a tiny change of result ----
/** where bounces 1 to n of a throw land */
const bounces = (ph, b, n) => {
  const h = [];
  for (let i = 0; i < 360 && h.length < n; i++) tick(ph, b, (e) => e.v > 0.6 && h.length < n && h.push([e.x, e.y, e.z]));
  return h;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** throws that differ by at most half a per cent: how far from the plain one do the bounces land? 90% are within this */
const spread = (ph, v0, n, amt = 0.005, N = 240, spec = {}) => {
  const at = { x: 0.3, y: 1.62, z: 0.2 },
    base = bounces(ph, ball({ ...spec, ...at, vx: v0[0], vy: v0[1], vz: v0[2] }), n),
    d = base.map(() => []);
  for (let i = 0; i < N; i++) {
    const w = v0.map((v) => v * (1 + mix(-amt, amt)));
    bounces(ph, ball({ ...spec, ...at, vx: w[0], vy: w[1], vz: w[2] }), n).forEach((h, k) => base[k] && d[k].push(dist(h, base[k])));
  }
  return d.map((l) => pc(l, 0.9));
};
{
  const shots = [
      [1.5, 2.2, -11],
      [3, 1, -14],
      [-2, 4.5, -8],
      [2, -5, -6],
    ],
    row = (mat) => {
      const ph = room(mat),
        L = shots.map((v) => spread(ph, v, 4));
      return [1, 2, 3].map((k) => Math.max(...L.map((l) => l[k] ?? 0)));
    };
  console.log('\nHalf a per cent of change in the throw moves bounce 2, 3 and 4 by at most (90% of throws, worst of 4 shots):');
  let worst = 0;
  for (const m of ['marble', 'stone', 'plaster', 'pave', 'asphalt', 'wet', 'brick', 'cobble', 'rough', 'ribbed', 'slats', 'tiles', 'planks', 'wood', 'tin']) {
    const r = row(m);
    worst = Math.max(worst, r[1]);
    console.log('  ' + m.padEnd(10), r.map((v) => cm(v).padStart(10)).join(' '));
  }
  ok('nearly the same throw gives nearly the same shot on every surface', worst < 0.15, 'third bounce, worst surface: ' + cm(worst));
  // is it in proportion? ten times less change must give about ten times less difference. Chaos would not
  let prop = 0;
  for (const m of ['stone', 'cobble', 'brick'])
    for (const v of shots) {
      const a = spread(room(m), v, 3, 0.005, 120)[2] || 0,
        b = spread(room(m), v, 3, 0.0005, 120)[2] || 0;
      prop = Math.max(prop, (b * 10) / Math.max(a, 1e-9));
    }
  ok('ten times less change, ten times less difference', prop < 2, 'worst ratio ' + prop.toFixed(2) + ' (1 is perfect)');
  const lop = spread(room('stone'), [1.5, 2.2, -11], 4, 0.005, 240, { lop: 0.035 });
  ok('a lopsided ball is lopsided the same way every time', lop[2] < 0.15, lop.slice(1).map(cm).join(', '));
}

// ---- 2. seams: a floor made of pieces is the same floor ----
{
  const one = world([box('g', [0, -1, 0], [12, 1, 12])]),
    tiles = [],
    v = [],
    ix = [];
  for (let x = -12; x < 12; x += 0.75) for (let z = -12; z < 12; z += 0.75) tiles.push(box('g', [x + 0.375, -0.5, z + 0.375], [0.375, 0.5, 0.375]));
  const n = 33;
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) v.push(-12 + i * 0.75, 0, -12 + k * 0.75);
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < n - 1; k++) {
      const a = i * n + k;
      ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  const boxes = world(tiles),
    mesh = world([{ t: 'mesh', s: 'g', v, i: ix }]);
  for (const [name, ph] of [
    ['separate boxes', boxes],
    ['triangles', mesh],
  ]) {
    let far = 0,
      up = 0;
    for (let i = 0; i < 160; i++) {
      const o = { x: mix(-2, 2), y: i % 2 ? R + 0.0005 : mix(0.5, 2.5), z: mix(-2, 2), vx: mix(-6, 6), vy: i % 2 ? 0 : mix(-6, 3), vz: mix(-6, 6) },
        a = ball(o),
        b = ball(o);
      for (let t = 0; t < 90; t++) {
        tick(one, a);
        tick(ph, b);
        if (i % 2) up = Math.max(up, b.y - R);
      }
      far = Math.max(far, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
    }
    ok('a floor of ' + name + ' plays like one floor', far < 0.002, `after 1.5 s at most ${cm(far)} apart; a rolling ball hops ${cm(up)}`);
  }
}

// ---- 3. coming to rest ----
{
  const ph = room('stone'),
    b = ball({ y: 1.5, vx: 2, vz: 0.7 });
  let last = 0,
    t = 0;
  for (; t < 40 * 60; t++) {
    const p = [b.x, b.y, b.z];
    tick(ph, b);
    if (dist(p, [b.x, b.y, b.z]) > 1e-9) last = t;
  }
  ok('a ball on flat ground stops completely', b.vx === 0 && b.vy === 0 && b.vz === 0, `still after ${(last / 60).toFixed(1)} s, at height ${b.y.toFixed(4)}`);
}

// ---- 4. through the real places, at top speed: no tunnelling, no free energy, nothing stuck moving ----
const load = process.env.ROOT
  ? (n) => JSON.parse(fs.readFileSync(new URL(root + `game/data/${n}.json`)))
  : (await import('./mapfile.mjs')).readPlace; // the towns people play in
for (const [name, N] of [
  ['valparaiso', 900],
  ['bangkok', 350],
  ['perugia', 250],
]) {
  const place = await load(name),
    cf = PLACES[name],
    ph = new Physics(place, cf),
    [x0, x1, z0, z1] = cf.play;
  let deep = 0,
    steps = 0,
    through = 0,
    gain = 0,
    moving = 0,
    slow = 0,
    n = 0;
  if (ph.sweep) {
    // look over its shoulder: after every little move, measure the whole way it went against everything near, the slow and certain way
    const sweep = ph.sweep;
    ph.sweep = function (b, dx, dy, dz, dt, t) {
      const start = this.near(b.x, b.y, b.z, 0, null, true).d,
        f = sweep.call(this, b, dx, dy, dz, dt, t);
      if (steps++ % 3 === 0 && start > b.r - 0.002) {
        const l = Math.hypot(dx, dy, dz) * Math.min(1, f),
          C = { ...this.con };
        for (let a = 0; a <= l; a += 0.01) {
          const k = a / (Math.hypot(dx, dy, dz) || 1),
            q = b.r - this.near(b.x + dx * k, b.y + dy * k, b.z + dz * k, 0, null, true).d;
          if (q > deep) deep = q;
          if (q > b.r) through++;
        }
        Object.assign(this.con, C);
      }
      return f;
    };
  }
  const spots = [...cf.spots, ...cf.homes, ...(cf.posts || [])],
    t0 = performance.now();
  for (; n < N; n++) {
    const s = spots[n % spots.length],
      f = s[2] || 0,
      gy = ph.ground(s[0], f + 1.5, s[1]),
      a = rnd() * 6.283,
      up = mix(-0.6, 1.1),
      v = mix(18, 40),
      b = ball({ x: s[0], y: gy + 1.62, z: s[1], vx: Math.sin(a) * Math.cos(up) * v, vy: Math.sin(up) * v, vz: Math.cos(a) * Math.cos(up) * v });
    if (ph.near(b.x, b.y, b.z).d < R) continue;
    const E = () => 9.81 * b.y + 0.5 * (b.vx ** 2 + b.vy ** 2 + b.vz ** 2) + 0.2 * b.r ** 2 * (b.wx ** 2 + b.wy ** 2 + b.wz ** 2);
    let e = E(),
      t = 0,
      quiet = 0;
    for (; t < 45 * 60 && quiet < 60; t++) {
      const p = [b.x, b.y, b.z];
      tick(ph, b);
      const q = E();
      gain = Math.max(gain, q - e);
      e = q;
      quiet = dist(p, [b.x, b.y, b.z]) < 2e-4 ? quiet + 1 : 0;
      if (b.wet || Math.abs(b.x) > cf.bounds[0] + 5 || Math.abs(b.z) > cf.bounds[1] + 5 || b.y < -40) break;
    }
    slow = Math.max(slow, t / 60);
    if (t >= 45 * 60) moving++;
  }
  console.log(`\n${name}: ${N} throws at 18 to 40 m/s, followed until they lie still (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  if (ph.sweep) ok('never inside anything', deep < R / 10 && !through, `deepest ${(deep * 1000).toFixed(2)} mm in ${(steps / 3) | 0} looks, middle of the ball through a surface: ${through}`);
  ok('never gains energy', gain < 0.05, gain.toFixed(4) + ' J per kg in one tick, at most');
  ok('nothing moves for ever', moving === 0, `${moving} still moving after 45 s; the longest took ${slow.toFixed(1)} s`);
}

// ---- 5. the throw goes where you point ----
{
  const ph = room('stone'),
    air = world([]),
    err = { flat: [], lob: [], wall: [] };
  let steeper = 0,
    n = 0,
    shorts = 0,
    past = 0,
    ms = 0;
  for (let i = 0; i < 4000; i++) {
    const hand = { x: 0, y: 1.62, z: 0 },
      a = rnd() * 6.283,
      far = mix(1, 14),
      aim = { x: Math.sin(a) * far, y: mix(-2, 6), z: Math.cos(a) * far },
      pw = rnd(),
      spec = { r: mix(old ? 0.025 : 0.05, old ? 0.041 : 0.09), grav: old ? 1 : mix(0.6, 1.5), drag: old ? 1 : mix(0, 4), curve: mix(0, 4) },
      top = {};
    for (const lob of [0, 1]) {
      const b = ball(spec),
        t0 = performance.now();
      X.launchFrom(b, hand, aim, pw, lob, 0);
      ms += performance.now() - t0;
      n++;
      const can = old ? (b.vx ** 2 + b.vy ** 2 + b.vz ** 2) ** 2 - (9.81 * spec.grav) * (9.81 * spec.grav * far * far + 2 * (aim.y - 1.62) * (b.vx ** 2 + b.vy ** 2 + b.vz ** 2)) > 0 : X.reaches(b, hand, aim, pw, lob);
      let near = 1e9;
      top[lob] = -99;
      for (let t = 0; t < 400 && b.y > -30; t++) {
        const p = [b.x, b.y, b.z];
        tick(air, b);
        top[lob] = Math.max(top[lob], b.y);
        const d = [b.x - p[0], b.y - p[1], b.z - p[2]],
          l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2,
          k = Math.max(0, Math.min(1, ((aim.x - p[0]) * d[0] + (aim.y - p[1]) * d[1] + (aim.z - p[2]) * d[2]) / l));
        near = Math.min(near, dist([p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k], [aim.x, aim.y, aim.z]));
      }
      if (can) err[lob ? 'lob' : 'flat'].push(near);
      else shorts++;
      top['r' + lob] = can;
    }
    if (top.r0 && top.r1 && pw > 0.35 && pw < 0.75) {
      past++;
      if (top[1] > top[0] + 0.5) steeper++;
    }
  }
  const s = (l) => `half within ${cm(pc(l, 0.5))}, 99% within ${cm(pc(l, 0.99))}, worst ${cm(Math.max(...l))} of ${l.length}`;
  console.log('');
  ok('a flat throw passes through the aim point', pc(err.flat, 0.99) < 0.02, s(err.flat));
  ok('a lob passes through the same point', pc(err.lob, 0.99) < 0.02, s(err.lob));
  ok('a lob is clearly higher', steeper / past > 0.88, `at least 50 cm higher in ${((steeper / past) * 100).toFixed(0)}% of throws`);
  console.log(`     ${shorts} of ${n} throws were too soft to get there. Working out one throw takes ${((ms / n) * 1000).toFixed(0)} microseconds`);
  // on a wall: the ball TOUCHES the spot you point at, whatever the angle
  for (let i = 0; i < 1500; i++) {
    const hand = { x: 0, y: 1.62, z: 0 },
      aim = { x: mix(-9, 9), y: mix(0.3, 5), z: -7 },
      b = ball(),
      pw = mix(0.5, 1);
    if (!old && !X.reaches(b, hand, aim, pw, 0)) continue;
    if (old) X.launchFrom(b, hand, aim, pw, 0, 0);
    else Object.assign(b, X.throwAt(ph, b, hand, aim, pw, 0, 0));
    let hit = null;
    for (let t = 0; t < 200 && !hit; t++) tick(ph, b, (e) => (hit ||= e));
    if (hit?.s === 'w') err.wall.push(dist([hit.x, hit.y, hit.z], [aim.x, aim.y, aim.z]));
  }
  ok('the ball touches the wall exactly where you point', pc(err.wall, 0.99) < 0.02, s(err.wall));
  // turning the power up a hair never makes the throw jump
  let jump = 0;
  for (let i = 0; i < 40; i++) {
    const aim = { x: mix(-4, 4), y: mix(0, 5), z: -mix(2, 12) };
    let was = null;
    for (let p = 0; p <= 1; p += 1 / 400) {
      const b = X.launchFrom(ball(), { x: 0, y: 1.62, z: 0 }, aim, p, 0, 0),
        th = Math.atan2(b.vy, Math.hypot(b.vx, b.vz)) * 57.3;
      if (was !== null) jump = Math.max(jump, Math.abs(th - was));
      was = th;
    }
  }
  ok('more power bends the throw gradually', jump < 8, `at most ${jump.toFixed(1)} degrees for a quarter of a per cent of power`);
  const v = [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1];
  console.log('     power ' + v.map((p) => `${(p * 100) | 0}%`.padStart(5)).join(' '));
  console.log('     m/s   ' + v.map((p) => X.speedOf(p).toFixed(1).padStart(5)).join(' ') + `   one tick of holding at half power: ${((X.speedOf(0.5 + 1 / 60 / T.throw.fill) - X.speedOf(0.5)) * 1).toFixed(2)} m/s`);
}

// ---- 6. bins: a ball that goes in stays in ----
{
  const out = [];
  for (const [name, id] of [
    ['valparaiso', 'trash'],
    ['valparaiso', 'barrel'],
    ['bangkok', 'trash'],
    ['bangkok', 'bigjar'],
    ['bangkok', 'hoop'],
    ['perugia', 'basin'],
    ['perugia', 'well'],
    ['chapel', 'tub'],
  ]) {
    const place = await load(name),
      ph = new Physics(place, PLACES[name]),
      c = place.col.find((q) => q.t === 'cup' && q.s === id);
    let n = 0,
      stay = 0;
    for (let i = 0; i < 120; i++) {
      const a = rnd() * 6.283,
        q = Math.sqrt(rnd()) * (c.r - R - 0.02),
        b = ball({ x: c.c[0] + Math.cos(a) * q, y: c.c[1] + c.h + R + 0.02, z: c.c[2] + Math.sin(a) * q, vx: mix(-1.5, 1.5), vy: mix(-7, -2), vz: mix(-1.5, 1.5) });
      if (ph.near(b.x, b.y, b.z).d < R - 0.01) continue;
      n++;
      let slow = false;
      for (let t = 0; t < 420 && !slow; t++) {
        tick(ph, b);
        slow = Math.hypot(b.x - c.c[0], b.z - c.c[2]) < c.r && b.y < c.c[1] + c.h - 0.05 && b.y > c.c[1] - c.h && Math.hypot(b.vx, b.vy, b.vz) < 2.5 && t > 6;
      }
      if (slow) stay++;
    }
    out.push(`${name} ${id} ${((stay / Math.max(1, n)) * 100).toFixed(0)}%`);
  }
  console.log('\nballs dropped into the mouth of a bin that count as in: ' + out.join(', '));
}
console.log(measure ? 'MEASURED' : bad ? `${bad} WRONG` : 'BALL OK');
process.exit(bad ? 1 : 0);
