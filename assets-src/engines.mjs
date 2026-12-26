// What one engine works out for a place, piece by piece. engines.test.mjs runs this in Chrome's engine (node) and in Safari's (jsc) and
// compares. No imports from node in here: jsc has none.
const ROOT = globalThis.ROOT;
const read = globalThis.READ,
  say = globalThis.print || console.log;
const { PLACES } = await import(ROOT + 'js/places.js'),
  { Physics } = await import(ROOT + 'js/physics.js'),
  { Sim } = await import(ROOT + 'js/sim/sim.js'),
  { digest } = await import(ROOT + 'js/net/digest.js'),
  { hashOf, fast } = await import(ROOT + 'js/net/snap.js'),
  { SIZE, BF } = await import(ROOT + 'js/sim/state.js'),
  { BTN, pack } = await import(ROOT + 'js/sim/input.js'),
  { sin, cos, hash } = await import(ROOT + 'js/sim/dmath.js'),
  { all, become } = await import(ROOT + 'js/net/cast.js'),
  { assemble } = await import(ROOT + 'js/map/core.js'),
  { movers } = await import(ROOT + 'js/map/life.js'),
  { goto } = await import(ROOT + 'js/net/land.js'),
  { LOCAL } = await import(ROOT + 'js/local.js');
const IDS = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'];
/** every number in a thing, in a fixed order */
const nums = (o, out = [], deep = 0) => {
  if (typeof o === 'number') out.push(o);
  else if (o && typeof o === 'object' && deep < 9)
    for (const k of Array.isArray(o) || ArrayBuffer.isView(o) ? Object.keys(o) : Object.keys(o).sort())
      nums(o[k], out, deep + 1);
  return out;
};
const h = (o) => hashOf(Float64Array.from(nums(o)), 7).toString(36);
for (const name of globalThis.TOWNS_ || ['valparaiso', 'bangkok', 'perugia', 'snowhouse']) {
  const cf = PLACES[name],
    dir = LOCAL[name] ? 'snowhouse/' : 'data/';
  let place, doc;
  if (cf.make)
    place = await cf.make(); // built in code, as the game does it
  else if (cf.map) {
    doc = JSON.parse(read('data/maps/' + name + '.json'));
    place = assemble(doc).place;
  } else place = JSON.parse(read(dir + name + '.json'));
  try {
    place.holds = JSON.parse(read(dir + 'holds_' + name + '.json'));
  } catch {}
  say(name, 'walls', h(place.col), place.col.length);
  const phys = new Physics(place, cf);
  phys.now = 0;
  say(name, 'shapes', h(phys.cols), phys.cols.length);
  say(name, 'holds', h(phys.holds?.a || []));
  if (doc) movers(phys, place, doc);
  say(name, 'things that move', h(phys.movers.map((m) => m.parts)), phys.movers.length);
  say(name, 'where they are', h(phys.movers.map((m) => [0, 0.7, 3.1, 11.9, 40.3, 77.7].map((t) => m.pose(t)))));
  for (const i of IDS) phys.surf[i] = { label: 'somebody', mat: 'body', call: false, risk: 2 };
  const sim = new Sim(phys, { ids: IDS, clamp: cf.walk, respawn: cf.respawn, floorY: Math.max(-14, cf.seaY - 2) });
  say(name, 'digest', digest(sim, name));
  /* and a long game: everybody runs, jumps, throws, catches and uses their moves. Nothing here may depend on the engine either */
  const [x, y, z] = cf.respawn;
  for (let i = 0; i < 8; i++) {
    sim.join(i, x + (i % 3) * 0.8, y, z + i * 0.5, i);
    become(sim, i, all().at(-1 - i)?.id);
    sim.give(i, { r: BF.r, e: BF.e, ex: BF.ex, kind: i, lvl: 0.6 });
  }
  const s = fast(sim),
    at = new Float64Array(SIZE);
  for (let t = 1; t <= 1500; t++) {
    /* everybody is taken to where one of them stands, as in Top Shot */
    if (t % 400 === 0) {
      const p = sim.players[(t / 400) % 8],
        to = { x: p.x, y: p.gy, z: p.z, yaw: p.yaw };
      for (let i = 0; i < 8; i++) goto(sim, { ...to, slot: i, i });
      say(name, 'taken', t, hashOf(s.save(at), 7).toString(36));
    }
    sim.step(
      Array.from({ length: 8 }, (_, i) => {
        const r = hash(t >> 4, i, 5),
          a = hash(t >> 6, i, 9) * 6.283;
        let b = 0;
        if ((t + i * 13) % 90 < 34) b |= BTN.THROW;
        if (r < 0.12) b |= BTN.JUMP;
        if (r > 0.6) b |= BTN.SPRINT || 0;
        if (r > 0.94) b |= BTN.SIG;
        if ((t + i) % 7 === 0) b |= BTN.CATCH;
        if (t % 300 === 0) sim.players[i].meter = 1;
        return pack({
          b,
          mz: r > 0.2 ? 1 : 0,
          mx: r > 0.8 ? 1 : 0,
          yaw: a,
          aim: { x: x + 9 * sin(a), y: y + 2 + r * 4, z: z + 9 * cos(a) },
        });
      }),
    );
    if (t % 250 === 0) say(name, 'game', t, hashOf(s.save(at), 7).toString(36));
  }
}
