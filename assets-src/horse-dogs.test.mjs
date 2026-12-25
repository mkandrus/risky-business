// HORSE in the garden of the snow house, every game twice: with the dogs and without. The dogs must not change anything about it.
// Two people share one computer, so that one simulation is enough. They throw at random and call what they like.
//   node assets-src/horse-dogs.test.mjs              12 games, about a minute
//   node assets-src/horse-dogs.test.mjs 100 250      250 games, from number 100 on
process.env.TOWN = 'snow';
const { newSim, spot, specFor, rng, FOLK, Bot, place, cf } = await import('./net-table.mjs'),
  { OnlineSession } = await import('../game/js/net/rollback.js'),
  { Rules } = await import('../game/js/net/rules.js'),
  { pack } = await import('../game/js/sim/input.js'),
  { BALL, DOG } = await import('../game/js/sim/state.js');
const from = +process.argv[2] || 0,
  count = +process.argv[3] || 12,
  LONG = 120 * 60, // a game that is not over by then is compared up to there
  CALLS = ['ground', 'ground', 'ground', 'bank', 'table', 'chair', 'bench', 'tree', 'house', 'snowman', 'fire'];
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
const flat = (o) => ({ ...o });
/** one game. with: are there dogs? begin: how the other one of the pair stood when the match began */
function game(n, dogs, begin) {
  const r = rng(n * 7919 + 5),
    sim = newSim();
  if (!dogs) {
    sim.yard = null;
    for (const d of sim.dogs) d.on = 0;
    sim.phys.movers = sim.phys.movers.filter((m) => !m.crew);
  }
  let clock = 0;
  const s = new OnlineSession(sim, {
      slot: 0,
      host: true,
      clock: () => clock,
      rules: new Rules({ surf: place.surf, place, cf }),
      safe: cf.safe,
      send() {},
      tell() {},
    }),
    said = [],
    trace = [];
  let took = 0,
    began = false,
    over = false;
  const picks = [0, 1].map((i) => FOLK[(n + i) % FOLK.length].id),
    specs = [specFor(n), specFor(n + 3)];
  s.addPeer(0, { ...spot(Math.floor(r() * 6)), spec: specs[0], pick: picks[0] });
  s.on((e, sure) => {
    if (!sure) return;
    if (began && e.type !== 'start') said.push([e.tick, e.type, e.what, e.slot, e.e?.s, e.why, e.n, e.person].join());
    if (e.type === 'rule' && e.what === 'win') over = true;
  });
  const step = (i) => {
    clock += 1000 / 60;
    s.advance(1 / 60, [i]);
  };
  for (let i = 0; i < 20; i++) step(pack({}));
  // before the match: the dogs are up and about. In every second game a ball lies there, and often a dog has it when the match begins
  const wait = 30 + Math.floor(r() * 300),
    a = r() * 6.28;
  if (n % 2 && dogs) {
    const p = sim.players[0],
      d = sim.dogs[(n >> 1) % 2],
      k = sim.yard.close(p.x + Math.sin(a) * 3, p.z + Math.cos(a) * 3, 4);
    if (k >= 0) {
      Object.assign(d, {
        x: sim.yard.x[k],
        y: sim.yard.y[k],
        z: sim.yard.z[k],
        v: 0,
        act: DOG.SIT,
        actT: 0,
        dur: 0,
        wind: 1,
        trust: 1,
      });
      Object.assign(sim.balls[0], { mode: BALL.LOOSE, x: d.x + Math.sin(d.yaw) * 0.8, y: d.y + 0.05, z: d.z + Math.cos(d.yaw) * 0.8, vx: 0, vy: 0, vz: 0, tossed: 0 }); // prettier-ignore
    }
  }
  for (let i = 0; i < wait; i++) step(pack({}));
  const mouth = sim.dogs.some((d) => d.ball);
  s.issue({ type: 'start', mode: 'horse', who: [0, 0], persons: [0, 1], specs, picks });
  const bot = new Bot(n * 31 + 7);
  bot.lazy = false;
  bot.seen = 'ground';
  // nobody moves until the match has begun, a few ticks from now. Both already have three or four letters, so that games come to an end
  for (let i = 0; i < 60 && s.rules.s.mode !== 'horse'; i++) step(pack({}));
  // the pair is compared from the same moment on: the one in which the match begins
  const at = begin || { p: flat(sim.players[0]), b: flat(sim.balls[0]), mouth };
  if (begin) Object.assign(sim.players[0], at.p), Object.assign(sim.balls[0], at.b);
  began = true;
  for (const q of s.rules.s.n) q.letters = r() < 0.4 ? 3 : 4;
  let t = 0;
  for (; t < LONG && !over; t++) {
    if (r() < 0.01) bot.seen = CALLS[Math.floor(r() * CALLS.length)];
    step(bot.input(s, 1 / 60));
    const b = sim.balls[0],
      p = sim.players[0];
    if (b.mode === BALL.MOUTH || sim.dogs.some((d) => d.ball || (d.on && !d.rest && !over))) took++;
    trace.push(b.mode, b.x, b.y, b.z, b.vx, b.vy, b.vz, b.r, p.x, p.y, p.z, p.yaw, p.meter, p.wind, p.thr);
  }
  const letters = s.rules.s.n.map((q) => q.letters).join('-');
  return { said, trace, took, over, letters, at, t };
}
const t0 = performance.now();
let ended = 0,
  verdicts = 0,
  ticks = 0,
  mouths = 0,
  touched = 0,
  other = 0,
  moved = 0,
  first = '',
  made = 0;
for (let n = from; n < from + count; n++) {
  const a = game(n, true),
    b = game(n, false, a.at);
  ended += a.over;
  mouths += a.at.mouth;
  touched += a.took;
  ticks += a.t;
  const calls = a.said.filter((e) => /,rule,(made|missed|letter|win)/.test(e));
  verdicts += calls.length;
  made += calls.filter((e) => e.includes(',made')).length;
  if (a.said.join('|') !== b.said.join('|') || a.letters !== b.letters || a.t !== b.t) {
    other++;
    first ||= `game ${n}: ${a.letters} and ${b.letters}, ${a.said.find((e, i) => e !== b.said[i])} | ${b.said.find((e, i) => e !== a.said[i])}`;
  }
  const i = a.trace.findIndex((v, i) => !Object.is(v, b.trace[i]));
  if (i >= 0) {
    moved++;
    first ||= `game ${n}, tick ${Math.floor(i / 15)}, number ${i % 15}`;
  }
  if ((n - from + 1) % 25 === 0)
    console.log(
      `     ${n - from + 1} games, ${Math.round((performance.now() - t0) / 1000)} s, ${other + moved} different`,
    );
}
ok(`${count} games of HORSE, with dogs and without: the same verdicts`, !other && verdicts > count, `${verdicts} verdicts (${made} shots made), ${ended} games played to the end, ${other} games different ${first}`); // prettier-ignore
ok('every ball and every body was in the same place in every tick', !moved, `${ticks} ticks, ${moved} games different`);
ok(
  'no dog took a ball or got up during a match',
  !touched,
  `${touched} ticks. In ${mouths} games one had the ball when the match began`,
);
console.log(bad ? `${bad} FAILED` : 'HORSE WITH DOGS OK', Math.round((performance.now() - t0) / 1000) + ' s');
process.exit(bad ? 1 : 0);
