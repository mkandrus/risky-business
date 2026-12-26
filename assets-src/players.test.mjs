// Is everybody worth playing as? Every player does the same dares, for real: in the simulation, with the hands of a person.
//   node assets-src/players.test.mjs town [dare,dare | all] [player,player | all] [throws] [searches]
// First each of them looks for the best place and throw for a dare, the way you would by trying. Then they throw it again and again: pointing
// a little off, letting go a little early or late, seeing the ball a moment later, running to it with their own legs, closing their own hands.
// Everybody makes the same mistakes. What differs is what they are good at. The meter is empty: no signature moves.
import { Physics } from '../game/js/physics.js';
import { PLACES } from '../game/js/places.js';
import { readPlace } from './mapfile.mjs';
import { Judge, solve, simulate } from '../game/js/shots.js';
import { Sim } from '../game/js/sim/sim.js';
import { BTN, pack } from '../game/js/sim/input.js';
import { BALL } from '../game/js/sim/state.js';
import { setPlayer } from '../game/js/sim/signature.js';
import { combine, k as stat } from '../game/js/sim/stats.js';
import { handHigh, leaveHand, passing, catchOf, throwAt } from '../game/js/sim/throw.js';
import { T } from '../game/js/tuning.js';
// arm aim hands speed jump spin, and their move. 36 together. The same numbers as in game/js/cast/, which has the last word
export const WHO = {
  six: [6, 6, 6, 6, 6, 6, ''],
  p01: [5, 8, 6, 5, 4, 8, 'steer'],
  p02: [4, 5, 7, 8, 7, 5, 'swap'],
  p03: [6, 8, 8, 4, 4, 6, 'freeze'],
  p04: [8, 6, 6, 6, 6, 4, 'giant'],
  p05: [7, 5, 5, 7, 8, 4, 'zip'],
  p06: [9, 6, 7, 3, 3, 8, 'pinball', 1.88],
  p07: [3, 5, 7, 7, 7, 7, 'volley', 1.05],
  p08: [6, 4, 6, 6, 5, 9, 'roller'],
  p09: [9, 8, 8, 2, 2, 7, 'rewind', 1.98],
  p10: [4, 8, 9, 5, 4, 6, 'bubble'],
  p11: [5, 4, 5, 8, 8, 6, 'ghost'],
  p12: [6, 7, 4, 6, 6, 7, 'wall'],
  p13: [7, 7, 6, 6, 4, 6, 'portal', 1.68],
  p14: [4, 5, 10, 2, 6, 9, 'anchor', 0.85],
  p15: [6, 6, 5, 8, 7, 4, 'corner', 1.87],
  p16: [5, 7, 8, 6, 5, 5, 'echo', 1.7],
};
export const person = (id) => {
  const [arm, aim, hands, speed, jump, spin, sig, height] = WHO[id];
  return { stats: { arm, aim, hands, speed, jump, spin }, sig, height };
};
export const HAND = {
  point: 2, // degrees off, up and down and to the sides
  release: 0.06, // seconds too early or too late
  see: 0.3, // seconds until they start to run
  close: 0.06, // seconds too early or too late with the hands
};
/** the same numbers every time, whoever asks: a bell curve */
const bell = (seed) => {
  let s = (seed * 7919 + 13) % 2147483647;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  r();
  return () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.2832 * r());
};
/** one throw at a dare. plan: { x, y, z, aim, power, lob }. -> did it work? */
export function attempt(town, who, call, plan, n) {
  const { ph, cf } = town,
    g = bell(n + 1);
  ph.movers.length = 0;
  const s = new Sim(ph, { t0: 5, clamp: cf.walk, respawn: cf.respawn, floorY: Math.max(-14, (cf.seaY ?? -11.9) - 2) }),
    p = s.join(0, plan.x, plan.y, plan.z, 0),
    b = s.balls[0],
    judge = new Judge(call),
    bin = call.into && town.place.col.find((c) => c.s === call.into);
  setPlayer(s, 0, person(who));
  s.give(0, {});
  let yaw = Math.atan2(plan.aim.x - p.x, plan.aim.z - p.z);
  const far = Math.hypot(plan.aim.x - p.x, plan.aim.y - p.y - 1.6, plan.aim.z - p.z),
    off = [g(), g()].map((v) => (v * far * HAND.point) / 57.3),
    aim = { x: plan.aim.x - Math.cos(yaw) * off[0], y: plan.aim.y + off[1], z: plan.aim.z + Math.sin(yaw) * off[0] },
    full = T.throw.fill * stat(p.sAim, 'fill'),
    hold = Math.max(5, Math.round((plan.power * full + g() * HAND.release) * 60)),
    wrong = g() * HAND.close,
    keep = (plan.lob ? BTN.LOB : 0) | (call.back ? BTN.BACK : 0);
  s.step([pack({ yaw, aim })]);
  // holding the button does nothing but fill the meter: skip to the end of that
  s.step([pack({ b: BTN.THROW | keep, yaw, aim })]);
  p.windT = (hold - 2) / 60;
  p.power = Math.min(1, (hold - 2) / 60 / full);
  for (let i = 0; i < 2; i++) s.step([pack({ b: BTN.THROW | keep, yaw, aim })]);
  for (let i = 0; i < 20 && b.mode === BALL.HAND; i++) s.step([pack({ b: keep, yaw, aim })]);
  let go = null,
    pressed = 0;
  for (let i = 0; i < 330 && b.mode === BALL.FLY; i++) {
    if (bin) {
      if (judge.ready && b.tt > 0.4 && Math.hypot(b.x - bin.c[0], b.z - bin.c[2]) < bin.r)
        if (b.y < bin.c[1] + bin.h - 0.05 && b.y > bin.c[1] - bin.h) return true;
    } else if (i / 60 >= HAND.see && i % 6 === 0) {
      // where can I be before the ball is? As they run, they see better and better where it goes
      go = null;
      let best = 1e9;
      const j = Object.assign(Object.create(Judge.prototype), judge, { events: [] }),
        v = T.move.sprint * stat(p.sSpeed, 'speed') * 0.85;
      simulate(
        ph,
        { ...b, t: s.t },
        3,
        (e) => void j.feed(e),
        (q, k) => {
          if (k % 2 || !j.ready || j.fail) return;
          const h = q.y - p.gy;
          if (h < 0.4 || h > 1.95) return;
          const late = Math.max(0, Math.hypot(q.x - p.x, q.z - p.z) - 0.3) / v - k / 60;
          if (late < best) {
            best = late;
            go = { x: q.x, z: q.z, at: s.tick + k };
          }
          if (late <= 0) return false;
        },
      );
    }
    let mx = 0,
      mz = 0,
      btn = 0;
    if (go) {
      const dx = go.x - p.x,
        dz = go.z - p.z,
        l = Math.hypot(dx, dz);
      yaw = Math.atan2(b.x - p.x, b.z - p.z);
      if (l > 0.3) {
        const k = Math.min(1, l / 0.9) / l;
        mx = (-Math.cos(yaw) * dx + Math.sin(yaw) * dz) * k;
        mz = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) * k;
        if (l > 1.5) btn |= BTN.SPRINT;
      }
      if (judge.ready && !pressed) {
        const w = passing(p, b, 0, 0.12);
        if (w.best < catchOf(p.sHands).reach && w.off < 0.03 + Math.max(-0.02, wrong)) {
          btn |= BTN.CATCH;
          pressed = 1;
        }
      }
    }
    s.step([pack({ b: btn, yaw, aim, mx, mz })]);
    for (const e of s.events) {
      if (e.slot) continue;
      if (e.type === 'hit') judge.feed(e.e);
      if (e.type === 'catch') return !bin && judge.ready && !judge.fail;
    }
    if (judge.fail || b.wet) return false;
  }
  return false;
}
/** a place the way the game plays it. alive: with the bus, the boat and whatever else moves in it */
export async function load(name, alive = false) {
  const cf = PLACES[name],
    place = await readPlace(name),
    ph = new Physics(place, cf);
  if (alive) place.life?.(ph, place);
  ph.now = 0;
  return { name, cf, place, ph, spots: [...cf.spots, ...cf.homes, ...(cf.posts || [])] };
}
/** the throws this player would settle on for a dare: the best from each place, tried out a few times, and of those the best few */
export function plans(town, who, call, tries = 400, luck = 0) {
  const { ph, place, spots } = town,
    P = person(who),
    ball = combine(
      { sArm: P.stats.arm, sAim: P.stats.aim, sSpin: P.stats.spin, sigOn: 0 },
      { r: 0.045, e: 0.88, ex: 0.6 },
    ),
    all = [];
  spots.forEach(([x, z, f = 0], n) => {
    ph.movers.length = 0;
    let seed = 101 + n + luck * 997;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      y = ph.ground(x, f + 1.5, z),
      g = solve(ph, place, {}, { x, y, z }, { x, y: y + handHigh(P.height, call.back), z }, ball, {
        call,
        tries: call.into && call.hits.length ? tries * 5 : tries,
        enough: 1e9,
        rnd,
      });
    let r;
    do r = g.next();
    while (!r.done);
    const L = r.value,
      many = Math.min(L.length, 16);
    for (let i = 0; i < many; i++) {
      const { aim, power, lob } = L[Math.floor((i * L.length) / many)];
      all.push({ x, y, z, aim, power, lob });
    }
  });
  // the more promising, the more often they try it
  const go = (q, from, n) => {
      q.won = q.won || 0;
      q.n = (q.n || 0) + n;
      for (let i = 0; i < n; i++) q.won += attempt(town, who, call, q, from + i);
    },
    sort = (L) => L.sort((a, b) => b.won / b.n - a.won / a.n);
  for (const q of all) go(q, 900, 4);
  let top = sort(all).slice(0, 14);
  for (const q of top) go(q, 1900, 15);
  top = sort(top).slice(0, 3);
  for (const q of top) go(q, 2900, 40);
  // then they change it a little, and keep what is better
  const g = bell(77 + luck);
  for (let r = 0; r < 3 && top.length; r++) {
    const [b] = sort(top),
      near = Array.from({ length: 5 }, () => ({
        ...b,
        won: 0,
        n: 0,
        aim: { x: b.aim.x + g() * 0.12, y: b.aim.y + g() * 0.12, z: b.aim.z + g() * 0.12 },
        power: Math.max(0.05, Math.min(1, b.power + g() * 0.05)),
      }));
    for (const q of near) go(q, 2900, 40);
    top = sort([...top, ...near]).slice(0, 3);
  }
  for (const q of top) go(q, 3900, 80);
  return sort(top);
}
/** share of throws that do the dare, from their favourite throw */
export function rate(town, who, call, N = 60, searches = 1) {
  // a hard dare has few good throws, and one search can miss them. More searches: less luck in it
  const L = Array.from({ length: searches }, (_, k) => plans(town, who, call, 400, k)[0]).filter((q) => q),
    won1 = (q) => {
      let w = 0;
      for (let n = 0; n < 150; n++) w += attempt(town, who, call, q, 5000 + n);
      return w;
    },
    best = L.length > 1 ? L.map((q) => [won1(q), q]).sort((a, b) => b[0] - a[0])[0][1] : L[0];
  if (!best) return 0;
  let won = 0;
  for (let n = 0; n < N; n++) won += attempt(town, who, call, best, 9000 + n);
  return won / N;
}
if (process.argv[1]?.endsWith('players.test.mjs')) {
  for (const kv of (process.env.TUNE || '').split(',').filter(Boolean)) {
    const [g, k, v] = kv.split(/[.=]/); // TUNE=throw.hop=30: hundredths, to try something out
    if (g === 'hand') HAND[k] = v / 100;
    else T[g][k] = v / 100;
  }
  const [, , name = 'valparaiso', ds = 'all', ws = 'all', n = '60', searches = '1'] = process.argv,
    town = await load(name),
    dares = town.cf.dares.filter(
      ([id, , c]) => (ds === 'all' || ds.split(',').includes(id)) && c.hits.every((h) => town.ph.surf[h]),
    ),
    who = ws === 'all' ? Object.keys(WHO) : ws.split(',');
  console.log(name.padEnd(8) + dares.map((d) => d[0].padStart(5)).join('') + '   mean');
  for (const w of who) {
    const r = dares.map((d) => rate(town, w, d[2], +n, +searches) * 100);
    console.log(
      w.padEnd(8) +
        r.map((v) => v.toFixed(0).padStart(5)).join('') +
        (r.reduce((a, b) => a + b, 0) / r.length).toFixed(1).padStart(7),
    );
  }
}
