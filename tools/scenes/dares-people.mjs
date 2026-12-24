// The dares that need the running game (bus, boat, bells, the guard's hat: TOWN=chapel): can a small child do them as easily as an ordinary player? The same random throws,
// at the same moments, from every standing spot. Both towns in one run. SECS: how long in each. BABY=1: the smallest player of all, 0.85 m
export default async ({ page, log }) => {
  await page.play();
  for (const town of (process.env.TOWN || 'valparaiso,bangkok').split(',')) {
    if (town !== 'valparaiso')
      await page.eval(
        `(async()=>{ await game.travel('${town}'); await loaded(40000); game.persist=()=>{}; run(.5); return 1 })()`,
      );
    log(
      town +
        ' ' +
        JSON.stringify(
          await page.eval(`(async () => {
    const S = await import('/js/shots.js'), { PLACES } = await import('/js/places.js'), { setPlayer } = await import('/js/sim/signature.js'), { handHigh } = await import('/js/sim/throw.js');
    const G = game, cf = PLACES['${town}'], out = {}, W = { ordinary: {}, child: ${process.env.BABY ? '{ height: 0.85, stats: { arm: 4, aim: 5, hands: 10, speed: 2, jump: 6, spin: 9 } }' : '{ height: 1.05, stats: { arm: 3, aim: 5, hands: 7, speed: 7, jump: 7, spin: 7 } }'} };
    if (!G.you.data) G.you.equip(G.save.balls.at(-1));
    const spots = [...cf.spots, ...cf.homes], ids = cf.dares.filter((d) => ['d7', 'd8', 'b7', 'b8', 'r6'].includes(d[0])), t0 = performance.now();
    let moments = 0;
    for (const d of ids) out[d[0]] = { ordinary: spots.map(() => 0), child: spots.map(() => 0) };
    while (performance.now() - t0 < ${process.env.SECS || 30} * 1000) {
      run(1.1); moments++;
      for (const [id, , c] of ids) for (const w in W) {
        setPlayer(G.sim, 0, W[w]);
        const spec = { ...G.you.spec(), sArm: G.sim.players[0].sArm, sAim: G.sim.players[0].sAim, sSpin: G.sim.players[0].sSpin };
        spots.forEach(([x, z, f = 0], n) => {
          let seed = 1 + moments * 100 + n; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
          const y = G.phys.ground(x, f + 1.5, z), g = S.solve(G.phys, G.place, G.movers, { x, y, z }, { x: x + .1, y: y + handHigh(W[w].height), z }, spec, { call: { hits: [], back: false, spin: false, jump: false, into: null, ...c }, tries: 42, enough: 99, rnd });
          let r; do r = g.next(); while (!r.done);
          out[id][w][n] += r.value.length;
        });
      }
    }
    // and one real throw by the child: does the ball leave from over the head?
    setPlayer(G.sim, 0, W.child);
    const p = G.sim.players[0], b = G.sim.balls[0], left = [];
    const off = G.sim.emit.bind(G.sim); G.sim.emit = (q, t, o) => { if (t === 'throw') left.push(b.y - q.y, Math.hypot(b.x - q.x, b.z - q.z)); off(q, t, o); };
    G.press({ code: 'Act' }); run(.5); G.unpress({ code: 'Act' }); run(.3); G.sim.emit = off;
    const t = moments * 42, say = {};
    for (const id in out) for (const w in W) { const L = out[id][w]; say[id + ' ' + w] = { best: +(Math.max(...L) / t * 100).toFixed(2), all: +(L.reduce((a, q) => a + q, 0) / t / L.length * 100).toFixed(2) }; }
    return { moments, throws: t * spots.length, percent: say, left };
  })()`),
        ),
    );
  }
  if (page.errors.length) log('ERRORS ' + JSON.stringify(page.errors));
};
