// Top Shot (game/js/net/top.js): the scoring, everybody being taken to the spot, the ends of the phases, going back, people coming
// and going, a state saved and loaded, and several computers on a bad network.
//   node assets-src/top.test.mjs
import assert from 'node:assert/strict';
import { Sim } from '../game/js/sim/sim.js';
import { Physics } from '../game/js/physics.js';
import { PLACES } from '../game/js/places.js';
import { BALL, MAXP } from '../game/js/sim/state.js';
import { blank, pack, BTN } from '../game/js/sim/input.js';
import { wakeDogs } from '../game/js/sim/dogs.js';
import { sigIndex } from '../game/js/sim/signature.js';
import { Rules, LAG } from '../game/js/net/rules.js';
import { enact } from '../game/js/net/rollback.js';
import { TOP, ranked } from '../game/js/net/top.js';
import { spotFor } from '../game/js/net/land.js';
import { risk } from '../game/js/shots.js';
import { command, act as cleanAct } from '../game/js/net/clean.js';
import { readPlace } from './mapfile.mjs';
import { Table, Party, place, cf, IDS, FOLK, SPEC } from './net-table.mjs';

const ok = (n, v, x = '') => {
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
  if (!v) process.exitCode = 1;
};
Object.assign(TOP, { set: 600, show: 60, copy: 900, result: 30 });
const NEUTRAL = Array.from({ length: MAXP }, blank);
const make = (pl = place, c = cf) => {
  const phys = new Physics(pl, c);
  for (const i of IDS) phys.surf[i] = { label: i, mat: 'body', call: false, risk: 2 };
  const sim = new Sim(phys, { ids: IDS, clamp: c.walk, respawn: c.respawn, floorY: -14 });
  wakeDogs(sim, c.dogs);
  return { sim, phys, place: pl, cf: c };
};
const town = make();
const wall = Object.keys(town.phys.surf).find((s) => s === 'mural') || 'wall';

/** one computer without a network: the simulation and the rules, tick by tick. Throws are made up, the bodies are real */
class World {
  constructor(n, w = town, at = [0, 0, 1]) {
    // over: things a body or ball is doing, as the rules are to see them: 'p1.wind': 1
    Object.assign(this, { ...w, acts: new Map(), said: [], air: new Set(), queue: [], over: {} });
    this.sim.players.forEach((p, i) => this.sim.leave(i));
    this.sim.tick = 0;
    this.rules = new Rules({ surf: this.phys.surf, place: this.place, cf: this.cf, phys: this.phys });
    for (let i = 0; i < n; i++) this.join(i, at);
    this.step();
    this.cmd({ type: 'start', mode: 'top', who: [...Array(n).keys()], persons: Array(n).fill(0), specs: Array(n).fill(SPEC), picks: Array(n).fill(FOLK[0].id) }); // prettier-ignore
  }
  join(slot, at = [0, 0, 1], key = 100 + slot) {
    this.cmd({ type: 'join', slot, x: at[0] + slot * 0.7 - 2, y: at[1], z: at[2], yaw: 3, share: 0, ball: true, spec: SPEC, pick: FOLK[0].id, key }, false); // prettier-ignore
  }
  cmd(c, now = true) {
    const q = command({ ...c, tick: this.sim.tick, seq: 1 });
    assert(q, 'a command that would not get past clean.js: ' + c.type);
    this.queue.push(q);
    if (now) this.step();
  }
  step(events = []) {
    const { sim } = this,
      t = sim.tick,
      cmds = this.queue.splice(0);
    for (const c of [...cmds, ...(this.acts.get(t) || [])]) enact(sim, c);
    this.acts.delete(t);
    sim.step(NEUTRAL);
    const S = {
      p: (s, f) => this.over[`p${s}.${f}`] ?? sim.players[s][f],
      b: (s, f) =>
        this.over[`b${s}.${f}`] ??
        (f === 'mode' && this.air.has(s) ? BALL.FLY : f === 'vx' && this.air.has(s) ? 9 : sim.balls[s][f]),
      d: (i, f) => sim.dogs[i][f],
    };
    this.rules.tick(
      t,
      cmds,
      events,
      S,
      (type, slot, more) => {
        const c = cleanAct({ type, slot, tick: t + LAG, ...more });
        assert(c, 'an order that would not get past clean.js: ' + type);
        (this.acts.get(c.tick) || this.acts.set(c.tick, []).get(c.tick)).push(c);
      },
      (what, slot, more) => this.said.push({ what, slot, ...more }),
    );
  }
  run(ticks) {
    for (let i = 0; i < ticks; i++) this.step();
  }
  until(f, most = 20000) {
    while (!f(this.rules.s) && most--) this.step();
    assert(most > 0, 'it never happened: ' + this.rules.s.phase);
  }
  get top() {
    return this.rules.s.top;
  }
  get phase() {
    return this.rules.s.phase;
  }
  p(k) {
    return this.sim.players[k];
  }
  stand(k, x, z, y = 0) {
    Object.assign(this.p(k), { x, y, z, gy: y, vx: 0, vy: 0, vz: 0, mode: 0 });
  }
  call(k, c) {
    this.cmd({ type: 'call', slot: k, call: c });
  }
  throws(k, back = false) {
    this.air.add(k);
    this.step([{ type: 'throw', slot: k, back }]);
  }
  bounce(k, s, v = 6) {
    this.step([{ type: 'hit', slot: k, e: { s, v, t: this.sim.t } }]);
  }
  catches(k, air = false) {
    this.air.delete(k);
    this.step([{ type: 'catch', slot: k, air }]);
  }
  drops(k) {
    this.air.delete(k);
    this.step([{ type: 'wet', slot: k }]);
  }
  /** a throw from where they are, off these, and back */
  shot(k, hits, o = {}) {
    if (o.call) this.call(k, { hits: o.call, back: !!o.back });
    this.throws(k, o.back);
    for (const s of hits) this.bounce(k, s), this.run(4);
    this.catches(k, o.air);
    this.run(2);
  }
  last(what) {
    return this.said.filter((e) => e.what === what).pop();
  }
}
const floor = 'ground';

// ---------- scoring ----------
{
  const W = new World(3),
    style = (c) => risk({ hits: [], ...c }, W.phys.surf);
  ok(
    'the match begins with the set phase',
    W.phase === 'set' && W.top.round === 1 && Object.keys(W.top.pts).length === 3,
  );
  W.shot(0, []);
  ok('a plain throw and catch is nothing', !W.top.best);
  W.shot(0, [wall]);
  const un = W.top.best;
  ok('a bounce nobody called counts as what it was, at three quarters', un?.slot === 0 && un.call.hits.join() === wall && !un.call.air && un.style === Math.round(style({ hits: [wall] }) * 7.5) / 10, JSON.stringify(un)); // prettier-ignore
  W.shot(1, [wall], { call: [wall] });
  ok('the same shot called is worth more', W.top.best.slot === 1 && W.top.best.style > un.style, `${W.top.best.style}`);
  W.shot(1, [wall], { call: [wall], back: true });
  ok('more style takes the lead', W.top.best.slot === 1 && W.top.best.call.back, `${W.top.best.style}`);
  W.shot(2, [wall], { call: [wall], back: true });
  ok('level: the earlier one keeps it', W.top.best.slot === 1);
  /* what just happens on the way is nobody's to copy */
  W.shot(0, [wall, floor, wall]);
  ok('the ground is no part of a shot nobody called', W.top.best.slot === 1 && W.last('shot').call.hits.join() === wall, W.last('shot').call.hits.join()); // prettier-ignore
  W.shot(0, [wall], { air: true });
  ok('nor a jump, a spin or an early catch', !['jump', 'spin', 'air'].some((f) => W.last('shot').call[f]));
  const n = () => W.said.filter((e) => e.what === 'shot').length;
  let n0 = n();
  W.throws(0);
  W.bounce(0, wall, 1);
  W.catches(0);
  ok('nor a wall it only grazed', n() === n0);
  /* twice on the ground in a row */
  const flies = (k, call, hits) => {
    if (call) W.call(k, { hits: call });
    W.throws(k);
    for (const s of hits) W.bounce(k, s), W.run(4);
    W.catches(k);
    W.run(2);
  };
  flies(0, null, [wall, floor, floor]);
  ok('two bounces on the ground end a shot nobody called', n() === n0 && !!W.last('twice'));
  flies(0, [wall], [wall, floor, floor]);
  ok('and one that was', n() === n0 && W.last('missed').why === 'twice', W.last('missed').why);
  flies(0, [floor, wall], [floor, floor, wall]);
  ok('also before the target', n() === n0);
  flies(0, [wall], [wall, floor, wall, floor]);
  ok('with a wall in between it goes on', n() === ++n0);
  flies(0, [wall, floor, floor], [wall, floor, floor]);
  ok('unless it was called', n() === ++n0);
  ok('and then it is worth one bounce', style({ hits: [wall, floor, floor] }) === style({ hits: [wall, floor] }) && style({ hits: [floor, floor, floor] }) === style({ hits: [floor] })); // prettier-ignore
  W.call(2, { hits: ['lamp'] });
  W.throws(2);
  W.bounce(2, wall);
  W.catches(2);
  ok('a called shot that was missed counts for nothing', W.top.best.slot === 1 && W.last('missed').slot === 2);
  ok('and the call is over', !W.rules.s.calls[2]);
  const was = W.top.best.style;
  W.call(2, { hits: [wall, floor, wall], spin: false, back: true, jump: true });
  W.over['p2.mvx'] = 3;
  W.air.add(2);
  W.step([{ type: 'throw', slot: 2, back: true }]);
  for (const s of [wall, floor, wall]) W.bounce(2, s), W.run(4);
  W.catches(2, true);
  ok('a throw from something that moves cannot be the set shot', W.top.best.style === was && !!W.last('moving'));
  delete W.over['p2.mvx'];
  // a ball in the air at the bell
  W.run(W.top.till - W.sim.tick - 30);
  W.stand(2, 1, 2);
  W.call(2, { hits: [wall, floor], back: true });
  W.throws(2, true);
  W.run(60);
  ok('a ball in the air at the bell keeps the phase open', W.phase === 'set');
  W.bounce(2, wall);
  W.run(4);
  W.bounce(2, floor);
  W.catches(2);
  W.run(2);
  ok('and it counts', W.top.best.slot === 2 && W.phase === 'show', `${W.top.best.style} ${W.phase}`);
}

// ---------- nobody ----------
{
  const W = new World(2);
  W.until((s) => s.top.again);
  ok('nobody made one: the set phase runs once more', W.phase === 'set');
  W.until((s) => s.phase === 'result');
  ok('then the round ends without a winner', W.top.result.none && Object.values(W.top.pts).every((n) => !n));
  W.until((s) => s.phase === 'set');
  ok('and the next one begins by itself', W.top.round === 2 && !W.top.again);
  W.until((s) => s.phase === 'over', 40000);
  ok('after five rounds it is over', W.top.round === 5 && W.last('top').winner === -1);
}

// ---------- to the spot, points, ends ----------
/** eight people set up, person 0 sets from (x,y,z), and on to the copy phase */
const toCopy = (W, hits = [wall], o = { call: [wall] }) => {
  // the setter has their move ready, so that it is lent with the shot
  Object.assign(W.p(0), { meter: 1, sigOn: 1 });
  W.sim.balls[0].sigR = W.p(0).sig;
  W.shot(0, hits, o);
  W.until((s) => s.phase === 'show');
  W.run(LAG + 2);
  return W;
};
/** is everybody somewhere good round the spot */
const landed = (W, n) => {
  const [x, y, z] = W.top.spot,
    l = [...Array(n).keys()].map((k) => W.p(k)),
    d = l.map((p) => Math.hypot(p.x - x, p.z - z));
  let near = 9;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) near = Math.min(near, Math.hypot(l[i].x - l[j].x, l[i].z - l[j].z));
  const inside = l.filter((p) =>
    [0.6, 1.2].some((h) => W.phys.near(p.x, p.y + h, p.z, W.sim.t, 'crew').d < 0.15),
  ).length;
  return { far: Math.max(...d), near, inside, off: Math.max(...l.map((p) => Math.abs(p.y - y))) };
};
{
  const W = new World(8);
  W.stand(0, 0, 1);
  W.p(0).yaw = 1.5;
  for (let k = 1; k < 8; k++) W.stand(k, -4 + k, 3 + (k % 2));
  W.sim.balls[3].mode = BALL.LOOSE;
  W.sim.balls[3].x += 3;
  W.p(5).wind = 1;
  toCopy(W);
  const l = landed(W, 8);
  ok('eight people come to the spot, apart, within reach of it, in nothing', l.far <= TOP.near && l.near > 0.45 && !l.inside && l.off < 0.4, JSON.stringify(l)); // prettier-ignore
  ok('the setter on the very spot, all facing the way they did', Math.hypot(W.p(0).x - W.top.spot[0], W.p(0).z - W.top.spot[2]) < 0.05 && [...Array(8).keys()].every((k) => Math.abs(W.p(k).yaw - 1.5) < 0.01)); // prettier-ignore
  ok(
    'who had their ball elsewhere has it in the hand again',
    W.sim.balls.slice(0, 8).every((b) => b.mode === BALL.HAND) && !W.p(5).wind,
  );
  ok(
    'everybody is lent what the shot was made with',
    [...Array(8).keys()].every((k) => W.p(k).lent),
  );
  W.throws(1);
  W.bounce(1, wall);
  W.catches(1);
  ok('nothing counts while it is being shown', !W.top.done[1]);
  W.until((s) => s.phase === 'copy');
  const base = Math.round(W.top.best.style * 10);
  W.shot(1, [wall]);
  ok(
    'the first to do it: the style, and half again',
    W.top.pts[1] === base + Math.round(base / 2),
    `${W.top.pts[1]} of ${base}`,
  );
  W.shot(2, [wall]);
  ok('the second: the style', W.top.pts[2] === base);
  W.shot(2, [wall]);
  ok('only once', W.top.pts[2] === base);
  W.shot(0, [wall]);
  ok('the setter doing it too: a quarter more', W.top.pts[0] === base + Math.round(base / 4));
  const [sx, , sz] = W.top.spot;
  W.stand(3, sx + 4, sz);
  W.throws(3);
  ok('a throw from somewhere else does not count', !W.rules.s.shots[3].due && W.last('notfrom').slot === 3);
  W.drops(3);
  for (let k = 3; k < 7; k++) W.stand(k, sx + 0.5, sz), W.shot(k, [wall]);
  ok('still running with one to go', W.phase === 'copy');
  W.stand(7, sx, sz + 0.5);
  W.shot(7, [wall]);
  ok('everybody has done it: the phase ends early', W.phase === 'result' && W.sim.tick < W.top.till + TOP.copy);
  W.run(LAG + 2);
  ok(
    'what was lent goes back',
    W.sim.players.every((p) => !p.lent),
  );
  W.until((s) => s.phase === 'set');
  ok('round two', W.top.round === 2);
}
{
  // time runs out, with a ball in the air
  const W = toCopy(new World(3));
  W.until((s) => s.phase === 'copy');
  W.run(W.top.till - W.sim.tick - 20);
  W.stand(1, W.top.spot[0], W.top.spot[2]);
  W.throws(1);
  W.run(60);
  ok('time up with a try in the air: wait for it', W.phase === 'copy');
  W.bounce(1, wall);
  W.catches(1);
  W.run(2);
  ok('and it counts', W.phase === 'result' && W.top.done[1] > 0);
  const base = Math.round(W.top.best.style * 10);
  ok(
    'the setter who did not do it again gets nothing',
    W.top.pts[0] === 0 && W.top.pts[1] === base + Math.round(base / 2),
  );
}
{
  // nobody else manages it
  const W = toCopy(new World(3));
  W.until((s) => s.phase === 'copy');
  W.shot(0, [wall]);
  const base = Math.round(W.top.best.style * 10);
  W.until((s) => s.phase === 'result');
  ok('the setter alone: a quarter, and a quarter again', W.top.pts[0] === base + 2 * Math.round(base / 4), `${W.top.pts[0]} of ${base}`); // prettier-ignore
}
{
  // one person on their own
  const W = toCopy(new World(1));
  W.until((s) => s.phase === 'copy');
  W.shot(0, [wall]);
  ok('one person can play it', W.phase === 'result' && W.top.pts[0] > 0);
}

// ---------- cramped places ----------
const cramped = (name, W, spot, yaw = 0) => {
  const [x, y, z] = spot,
    at = [...Array(8).keys()].map((i) => spotFor(W.sim, x, y, z, yaw, i)),
    d = at.map((p) => Math.hypot(p.x - x, p.z - z));
  let near = 9;
  for (let i = 0; i < 8; i++)
    for (let j = i + 1; j < 8; j++) near = Math.min(near, Math.hypot(at[i].x - at[j].x, at[i].z - at[j].z));
  const floors = at.map((p) => W.phys.ground(p.x, p.y + 0.5, p.z, 0, 'crew') - y),
    inside = at
      .slice(1)
      .filter((p) => [0.6, 1.2].some((h) => W.phys.near(p.x, p.y + h, p.z, 0, 'crew').d < 0.15)).length;
  ok(name, d.every((v) => v <= TOP.near) && near > 0.45 && !inside && floors.every((f) => f > -0.45 && f < 0.45), `furthest ${Math.max(...d).toFixed(2)}, closest ${near.toFixed(2)}, ${inside} in something, floor ${Math.min(...floors).toFixed(2)}..${Math.max(...floors).toFixed(2)}`); // prettier-ignore
};
/** somewhere up high with little room: walk a grid and take the floor with the fewest free metres round it that still has some */
const roof = (W) => {
  let best = null;
  for (let x = -20; x <= 20; x += 1)
    for (let z = -20; z <= 20; z += 1) {
      const y = W.phys.ground(x, 14, z, 0, 'crew');
      if (!(y > 2.5) || W.phys.near(x, y + 1, z, 0, 'crew').d < 0.3) continue;
      let room = 0;
      for (let a = -2; a <= 2; a += 0.5)
        for (let b = -2; b <= 2; b += 0.5)
          if (Math.abs(W.phys.ground(x + a, y + 1, z + b, 0, 'crew') - y) < 0.2) room++;
      // some room for eight, but not much
      if (room > 25 && (!best || room < best.room)) best = { at: [x, y, z], room };
    }
  return best;
};
{
  const big = make(await readPlace('valparaiso'), PLACES.valparaiso);
  const r = roof(big);
  cramped(`eight on a roof with little room (${r?.at.map((n) => n.toFixed(1))})`, big, r.at, 1);
  const house = make(await readPlace('house'), PLACES.house);
  const [hx, hz] = PLACES.house.start[0];
  for (const [i, [x, z]] of [PLACES.house.start[0], PLACES.house.start[3] || [hx + 2, hz]].entries())
    cramped(`eight inside the snow house (${i + 1})`, house, [x, house.phys.ground(x, 1.5, z, 0, 'crew'), z], 2);
}

// ---------- going back ----------
{
  const W = toCopy(new World(3));
  W.until((s) => s.phase === 'copy');
  const [x, , z] = W.top.spot,
    away = () => (W.stand(1, x + 6, z + 2), Math.hypot(W.p(1).x - x, W.p(1).z - z)),
    dist = () => Math.hypot(W.p(1).x - x, W.p(1).z - z),
    ask = () => (W.cmd({ type: 'spot', slot: 1 }), W.run(LAG + 2));
  away();
  W.sim.balls[1].mode = BALL.LOOSE;
  ask();
  ok('asked: back at the spot, the ball in the hand', dist() < TOP.near && W.sim.balls[1].mode === BALL.HAND);
  away();
  W.over['p1.wind'] = 1;
  W.cmd({ type: 'spot', slot: 1 });
  ok('not while winding up', W.top.moved[1] < W.sim.tick);
  delete W.over['p1.wind'];
  away();
  W.over['b1.mode'] = BALL.FLY;
  W.cmd({ type: 'spot', slot: 1 });
  ok('not while the ball flies', W.top.moved[1] < W.sim.tick);
  delete W.over['b1.mode'];
  away();
  W.cmd({ type: 'spot', slot: 1 });
  W.run(5);
  W.sim.balls[1].mode = BALL.FLY;
  W.sim.balls[1].y = 4;
  W.run(LAG);
  ok('thrown before it happened: it does not happen', dist() > 3);
  W.until((s) => s.phase === 'result');
  away();
  ask();
  ok('not after the phase', dist() > 3);
}

// ---------- people ----------
{
  const W = new World(3);
  W.shot(1, [wall], { call: [wall] });
  W.cmd({ type: 'leave', slot: 2 });
  ok('leaving while setting', !(2 in W.top.pts) && W.phase === 'set');
  W.join(5);
  W.step();
  ok('coming late: in the running phase with no points', W.top.pts[5] === 0);
  W.until((s) => s.phase === 'show');
  W.join(6);
  W.run(LAG + 3);
  ok('coming while it is shown: taken there, and lent the same', W.p(6).lent && Math.hypot(W.p(6).x - W.top.spot[0], W.p(6).z - W.top.spot[2]) <= TOP.near); // prettier-ignore
  W.until((s) => s.phase === 'copy');
  const [x, , z] = W.top.spot;
  W.stand(0, x, z);
  W.shot(0, [wall]);
  const pts = W.top.pts[0];
  W.cmd({ type: 'leave', slot: 0 });
  W.join(3, [x, 0, z], 100); // the same name, another seat
  W.run(LAG + 3);
  ok(
    'who comes back has their points, and cannot do it twice',
    W.top.pts[3] === pts && W.top.done[3] > 0,
    `${W.top.pts[3]} ${pts}`,
  );
  // dropped out: nobody waits for them
  W.cmd({ type: 'away', slot: 6, away: true });
  for (const k of [1, 5]) W.stand(k, x, z), W.shot(k, [wall]);
  ok('somebody who dropped out does not hold the phase up', W.phase === 'result');
  W.cmd({ type: 'away', slot: 6, away: false });
  W.join(2);
  W.step();
  ok('joining on the result screen', W.top.pts[2] === 0 && !W.p(2).lent);
  W.until((s) => s.phase === 'set');
  W.until((s) => s.top.again);
  W.cmd({ type: 'leave', slot: 1 });
  W.until((s) => s.phase === 'result');
  ok('everybody who matters can go and it runs on', !(1 in W.top.pts));
}
{
  // the setter goes, and somebody changes character in the middle of a try
  const W = toCopy(new World(3));
  W.until((s) => s.phase === 'copy');
  const sig = () => W.p(1).sig,
    lent = sig(),
    bits = W.p(1).lent,
    other = FOLK.find((c) => sigIndex(c.sig) !== lent);
  W.p(1).meter = 0;
  W.stand(1, W.top.spot[0], W.top.spot[2]);
  W.throws(1);
  W.drops(1);
  W.run(LAG + 2);
  ok(
    'a try that used the lent move gives it back',
    W.top.best.use.sig === lent && W.p(1).meter === 1,
    `${W.p(1).meter}`,
  );
  W.cmd({ type: 'pick', slot: 1, pick: other.id });
  ok('a new character in the middle keeps what was lent', sig() === lent && W.p(1).lent === bits && bits > 0);
  W.cmd({ type: 'leave', slot: 0 });
  ok('the setter can go', W.phase === 'copy');
  for (const k of [1, 2]) W.stand(k, W.top.spot[0], W.top.spot[2]), W.shot(k, [wall]);
  W.run(LAG + 2);
  ok('and the rest finish, with their own things back, those of the new character', W.phase === 'result' && !W.p(1).lent && sig() === sigIndex(other.sig)); // prettier-ignore
}
{
  // broken off in the middle: nothing stays lent
  const W = toCopy(new World(2));
  W.cmd({
    type: 'start',
    mode: 'free',
    who: [0, 1],
    persons: [0, 0],
    specs: [SPEC, SPEC],
    picks: [FOLK[0].id, FOLK[0].id],
  });
  W.run(LAG + 2);
  ok('another game in the middle: nothing stays lent, no top shot left', W.sim.players.every((p) => !p.lent) && !W.rules.s.top && !W.rules.mark); // prettier-ignore
}
{
  // dogs lie down for the tries and get up after
  const snow = make(await readPlace('snowhouse'), PLACES.snowhouse);
  const [x, z] = PLACES.snowhouse.start[0];
  const W = new World(2, snow, [x + 2, snow.phys.ground(x, 2, z, 0, 'crew'), z]);
  const up = snow.sim.dogs.filter((d) => d.on).length;
  W.shot(0, [wall], { call: [wall] });
  W.until((s) => s.phase === 'copy');
  W.run(LAG);
  ok('the dogs lie down while it is being tried', up > 0 && snow.sim.dogs.every((d) => !d.on || d.rest), `${up} dogs`);
  W.until((s) => s.phase === 'result');
  W.run(LAG + 2);
  ok(
    'and get up again',
    snow.sim.dogs.every((d) => !d.rest),
  );
}

// ---------- saved and loaded ----------
{
  const trail = (load) => {
    const W = new World(4),
      out = [];
    const swap = () => {
      if (!load) return;
      const r = new Rules({ surf: W.phys.surf, place: W.place, cf: W.cf, phys: W.phys });
      r.load(W.rules.save());
      W.rules = r;
    };
    const at = (k) => W.stand(k, W.top.spot[0], W.top.spot[2]);
    W.shot(1, [wall], { call: [wall] });
    W.throws(2);
    swap(); // set, with a ball in the air
    W.bounce(2, wall);
    W.catches(2);
    W.until((s) => s.phase === 'show');
    swap();
    W.until((s) => s.phase === 'copy');
    at(0);
    W.throws(0);
    swap(); // copy, with a try in the air
    W.bounce(0, wall);
    W.catches(0);
    at(3), W.shot(3, [wall]);
    W.until((s) => s.phase === 'result');
    swap();
    W.until((s) => s.phase === 'set');
    swap();
    W.until((s) => s.top.again);
    swap();
    W.until((s) => s.phase === 'over', 60000);
    swap();
    W.run(10);
    out.push(W.rules.save(), W.said.length, W.sim.hash());
    return out;
  };
  const a = trail(false),
    b = trail(true);
  ok('loaded in every phase, it goes on the same', JSON.stringify(a) === JSON.stringify(b), a[0] === b[0] ? '' : `\n${a[0]}\n${b[0]}`); // prettier-ignore
}

// ---------- several computers, a bad network ----------
Object.assign(TOP, { rounds: 2, set: 900, show: 120, copy: 900, result: 120 });
for (const o of [
  { peers: 2, ping: 40, jitter: 10, loss: 0, seed: 3 },
  { peers: 4, ping: 160, jitter: 60, loss: 5, seed: 11 },
  { peers: 8, ping: 100, jitter: 30, loss: 3, seed: 7 },
]) {
  const T = new Table({ ...o, twice: 1 }),
    s0 = T.seats[0].s,
    seen = new Set(),
    q = () => T.seats[0].rules.s;
  T.run(2);
  s0.issue({
    type: 'start',
    mode: 'top',
    who: T.seats.map((s) => s.slot),
    persons: T.seats.map(() => 0),
    specs: T.seats.map(() => SPEC),
    picks: T.seats.map((s) => FOLK[s.slot].id),
  });
  const counts = {};
  s0.on((e, sure) => sure && e.type === 'rule' && (counts[e.what] = (counts[e.what] || 0) + 1));
  let moved = 0;
  for (let i = 0; i < 140 && q().phase !== 'over'; i++) {
    T.run(1);
    seen.add(q().phase);
    if (q().phase === 'copy') moved = Math.max(moved, Object.keys(q().top.moved).length);
  }
  T.run(3); // the last confirmed ticks reach everybody
  const sets = [...seen];
  ok(
    `${o.peers} computers, ${o.ping} ms, ${o.loss}% lost: a whole match, everybody the same`,
    q().phase === 'over' &&
      T.wrong === 0 &&
      T.compared > 50 &&
      T.seats.every((s) => s.s.stats.desync === 0 && s.rules.s.phase === 'over'),
    `${T.compared} compared, ${T.wrong} different; phases ${sets.join(' ')}; points ${JSON.stringify(q().top.pts)}, ${moved} sent, ${counts.shot || 0} set, ${counts.did || 0} matched, desyncs ${T.seats.map((s) => s.s.stats.desync).join('')}${process.env.COUNTS ? ' ' + JSON.stringify(counts) + JSON.stringify(q().top.best) : ''}`,
  );
}

// Throws that really fly, through the network: somebody sets an easy one (off the ground and back), somebody else copies it from where
// they were taken to. Nothing is made up here
{
  Object.assign(TOP, { rounds: 1, set: 600, show: 120, copy: 900, result: 120 });
  const T = new Table({ peers: 3, ping: 120, jitter: 30, loss: 3, seed: 5 }),
    s0 = T.seats[0].s,
    did = [];
  s0.on((e, sure) => sure && e.type === 'rule' && (e.what === 'did' || e.what === 'shot') && did.push(e));
  /** throws at the floor a little ahead, again and again, and runs after the ball */
  const thrower = (turn) => {
    let t = 0,
      said = 0,
      yaw = 3;
    return {
      aim: [0, 0, 0],
      input(s, dt) {
        const p = s.sim.players[s.slot],
          b = s.sim.balls[s.slot],
          g = s.rules.s;
        t += dt;
        let k = 0,
          mz = 0;
        const mine = turn(g);
        if (b.mode === BALL.HAND) {
          // the ground only counts for who says so
          if (mine && g.phase === 'set' && !g.calls[s.slot] && t > (said || 0) + 1) (said = t), s.ask({ type: 'call', call: { hits: ['ground'] } }); // prettier-ignore
          if (mine && t % 2 < 0.25) k |= BTN.THROW;
        } else {
          if (Math.hypot(b.x - p.x, b.z - p.z) > 0.5) (yaw = Math.atan2(b.x - p.x, b.z - p.z)), (mz = 1);
          if (t % 0.2 < 0.1) k |= BTN.CATCH;
        }
        const aim = { x: p.x + Math.sin(yaw) * 1.6, y: 0, z: p.z + Math.cos(yaw) * 1.6 };
        return pack({ b: k, mz, mx: 0, yaw, pitch: 0, aim });
      },
    };
  };
  T.seats[0].bot = thrower((g) => g.phase === 'set');
  T.seats[1].bot = thrower((g) => g.phase === 'copy' && !g.top.done[1]);
  T.seats[2].bot = thrower((g) => g.phase === 'copy' && !g.top.done[2]);
  T.run(1);
  s0.issue({ type: 'start', mode: 'top', who: [0, 1, 2], persons: [0, 0, 0], specs: [SPEC, SPEC, SPEC], picks: [FOLK[0].id, FOLK[0].id, FOLK[0].id] }); // prettier-ignore
  T.run(40);
  const pts = T.seats[0].rules.s.top.pts;
  ok(
    'real throws over a bad network: a shot is set, others do it from the spot, everybody counts the same',
    did.some((e) => e.what === 'shot') && did.some((e) => e.what === 'did' && e.slot !== 0) && T.wrong === 0,
    `points ${JSON.stringify(pts)}, ${did.length} events, ${T.compared} compared, ${T.wrong} different`,
  );
}

// ---------- rooms: dropping out, coming back, leaving ----------
{
  Object.assign(TOP, { rounds: 2, set: 1800, show: 60, copy: 1800, result: 120 });
  const P = new Party({ peers: 3, ping: 60, jitter: 10, loss: 1, seed: 21, mode: 'top' });
  await P.run(1);
  await P.host.room.start('valparaiso', 'top');
  await P.run(5);
  const rules = () => P.host.room.session.rules.s,
    guest = P.guests[2],
    slot = guest.room.slot;
  ok('a room starts Top Shot', rules().mode === 'top' && Object.keys(rules().top.pts).length === 3, rules().mode);
  P.kill(guest);
  await P.run(14);
  ok('somebody who drops out is marked, not waited for', rules().away[slot] === 1, JSON.stringify(rules().away));
  P.guests[1].room.leave?.();
  P.guests[1].off = true;
  await P.run(3);
  ok(
    'somebody who leaves is gone from the board',
    Object.keys(rules().top.pts).length === 2,
    JSON.stringify(rules().top.pts),
  );
  const late = P.person(false);
  await P.run(6);
  ok('a late one joins the running phase and has the same state', late.room.session?.ready && late.room.session.rules.s.phase === rules().phase && P.wrong === 0, `${rules().phase}, ${P.compared} compared, ${P.wrong} different`); // prettier-ignore
}
console.log(process.exitCode ? 'TOP SHOT BROKEN' : 'TOP SHOT OK');
process.exit(process.exitCode || 0);
