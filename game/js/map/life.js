// What moves in Valparaíso: the 802, the funicular, the two gates and the chapel's bell. The first half is pure (the tests use it), the second draws.
import { make } from './core.js';
import { Waits } from '../sim/waits.js';
import { solidCats, dressAnimals } from './animals.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const smooth = (e) => e * e * (3 - 2 * e),
  clamp = (v) => Math.max(0, Math.min(1, v));
const WHEELS = [
  [1.02, 2.65],
  [-1.02, 2.65],
  [1.02, -2.55],
  [-1.02, -2.55],
];
const BUS = { every: 34, speed: 8.6, from: 52 };
/** the 802 comes up from the port, drives north and is gone. t: its own time, which stands still while it waits for somebody */
const busAt = (t) => {
  const z = BUS.from - BUS.speed * (t % BUS.every);
  return z < -BUS.from ? null : { x: -11, y: -0.15, z, yaw: Math.PI, vx: 0, vy: 0, vz: -BUS.speed };
};
const NOSE = 4.28; // from the middle of the bus to its bumper
/** is somebody in the lane in front of the bus, or against its side? Right before the bumper it brakes at once. On its roof you ride along */
const inTheLane = (players, own) => {
  const b = busAt(own);
  if (!b) return 0;
  let brake = 0;
  for (const p of players) {
    if (!p.on) continue;
    const x = p.x < b.x ? b.x - p.x : p.x - b.x,
      up = p.y - b.y,
      ahead = b.z - NOSE - p.z; // metres between them and the bumper
    if (up > 2.1 || up < -1.3 || ahead > 4.6 || ahead < -2 * NOSE - 0.2) continue;
    if (x < (ahead > 0 ? 1.6 : 1.3)) brake = ahead > 0 && ahead < 1.6 ? 8 : brake || 1;
  }
  return brake;
};
// The cable car, from the quay to the mouth of its station. There it stops in front of the lintel, so whoever is on its roof stays there
const A = [-10, 30],
  B = [4.8, -14.9],
  TURN = 46;
const carAt = (t) => {
  const k = ((t % TURN) / TURN) * 2,
    m = k < 1 ? k : 2 - k,
    e = clamp((m - 0.12) / 0.76),
    s = smooth(e),
    ds = ((e > 0 && e < 1 ? (6 * e * (1 - e)) / 0.76 : 0) * (k < 1 ? 1 : -1) * 2) / TURN;
  return {
    x: 13.4,
    y: A[0] + (B[0] - A[0]) * s,
    z: A[1] + (B[1] - A[1]) * s,
    yaw: 0,
    vx: 0,
    vy: (B[0] - A[0]) * ds,
    vz: (B[1] - A[1]) * ds,
  };
};
/**
 * Is somebody on the rails in front of the car? own: the car's own time. On its roof you ride along, and beside it or behind it you are not
 * in its way. The rails climb 1 in 3
 */
const inTheWay = (players, own) => {
  const c = carAt(own),
    way = c.vz ? (c.vz < 0 ? -1 : 1) : c.z > 0 ? -1 : 1;
  for (const p of players) {
    if (!p.on || p.x - c.x > 1.35 || c.x - p.x > 1.35) continue;
    const z = p.z - c.z,
      up = p.y - c.y,
      over = up + z / 3; // how high over the rails their feet are
    if (over > 2.6 || over < -1.4 || up > 2.6) continue; // up there: on its roof
    if (z * way > -1.75 && z * way < 3.4) return true;
  }
  return false;
};
const W = 2.75,
  HIGH = 2.25;
/** a gate over the bus lane at each end of the street, beside what closes the rest of it. It swings away from the square when the 802 comes */
const gatePose = (busPose, z, out) => (t) => {
  const b = busPose(t),
    d = b ? Math.abs(b.z - z) : 99;
  return { x: -9.72, y: -0.15, z, yaw: -out * smooth(clamp((13 - d) / 5)) * 1.5, vx: 0, vy: 0, vz: 0 };
};
const gatesOf = (doc) => [
  ['gate', doc.ends.gate, -1],
  ['gate2', doc.ends.gate2, 1],
];
/** the bars across the rails at the top. They open for the cable car */
const boomPose = (doc, carPose) => (t) => {
  const [x, y, z] = doc.ends.gate3;
  return { x, y, z, yaw: smooth(clamp((6.5 - Math.abs(carPose(t).z - z)) / 3)) * 1.5, vx: 0, vy: 0, vz: 0 };
};
const cols = (item) => {
  const o = make({ at: [0, 0, 0], ...item });
  return [...o.col, ...o.more];
};
const flatten = (c) => {
  delete c.of;
  return c;
};
/** give the physics everything that moves, and the bell. Gives back where they are at any time */
export function movers(phys, place, doc) {
  phys.surf['bus.wheel'] = { label: 'a wheel of the 802', call: true, risk: 5.5, size: 0.9 };
  phys.surf.bus = { label: 'the 802', mat: 'tin', call: true, risk: 4 };
  phys.surf.ascensor = { label: 'the funicular', mat: 'tin', call: true, risk: 4 };
  phys.surf.gate = { label: 'the bus gate', mat: 'metal', call: false, risk: 3 };
  const turnX = (x, y, z) => ({
    t: 'rod',
    s: 'bus',
    p: 'bus.wheel',
    c: [x, y, z],
    a: [x - 0.15, y, z],
    b: [x + 0.15, y, z],
    r: 0.44,
    h: [0.18, 0.44, 0.44],
  });
  // the bus and the car wait for whoever stands in their way. Their clocks are part of the simulation
  const lane = new Waits(inTheLane, { brake: 2.2, start: 0.55 }),
    busPose = (t) => {
      const b = busAt(lane.at(t));
      if (b) b.vz *= lane.go;
      return b;
    };
  phys.addMover({
    id: 'bus',
    pose: busPose,
    col: [...cols({ kind: 'trolley' }).map(flatten), ...WHEELS.map(([x, z]) => turnX(x, 0.44, z))],
  });
  const rope = new Waits(inTheWay),
    carPose = (t) => {
      const c = carAt(rope.at(t));
      c.vy *= rope.go;
      c.vz *= rope.go;
      return c;
    };
  phys.clocks.push(rope, lane);
  solidCats(phys, doc);
  phys.addMover({ id: 'car', pose: carPose, col: cols({ kind: 'ascensor', at: [0, -0.2, 0] }).map(flatten) });
  for (const [id, z, out] of gatesOf(doc))
    phys.addMover({
      id,
      pose: gatePose(busPose, z, out),
      col: [{ t: 'box', s: 'gate', c: [-W / 2, HIGH / 2 + 0.06, 0], h: [W / 2, HIGH / 2 - 0.06, 0.035], r: [0, 0, 0] }],
    });
  if (doc.ends.gate3)
    phys.addMover({ id: 'gate3', pose: boomPose(doc, carPose), col: cols({ kind: 'boom' }).map(flatten) });
  if (doc.bell) {
    phys.surf.bell = { label: 'the church bell', mat: 'bell', call: true, risk: 4 };
    const o = make({ kind: 'bell', at: doc.bell, ...doc.bellIs });
    for (const c of [...o.col, ...o.more]) phys.add(flatten(c));
    place.col.push(...o.col);
  }
  return { bus: busPose, ascensor: carPose, rope, lane };
}
/** draw them. model(item, casts) -> a group for one piece */
export function dress(world, doc, model) {
  const { phys, place, g } = world,
    poses = movers(phys, place, doc),
    bus = (world.bus = model({ kind: 'trolley' }));
  bus.wheels = WHEELS.map(([x, z]) => {
    const w = model({ kind: 'wheel' });
    w.position.set(x, 0.44, z);
    bus.add(w);
    return w;
  });
  bus.loud = 1;
  world.lane = poses.lane;
  world.busPose = world.poses.bus = poses.bus;
  world.carPose = world.poses.ascensor = poses.ascensor;
  const car = (world.car = model({ kind: 'ascensor' }));
  g.add(bus, car);
  world.riders.push(bus);
  for (const [, z, out] of gatesOf(doc)) {
    const m = model({ kind: 'gate' });
    m.pose = gatePose(poses.bus, z, out);
    g.add(m);
    world.riders.push(m);
  }
  if (doc.ends.gate3) {
    const m = model({ kind: 'boom' });
    m.pose = boomPose(doc, poses.ascensor);
    g.add(m);
    world.riders.push(m);
  }
  coins(world, doc, model);
  dressAnimals(world, doc, model, poses);
  if (doc.bell) {
    const b = model({ kind: 'bell', ...doc.bellIs });
    b.position.set(...doc.bell);
    b.a = b.v = 0;
    g.add(b);
    world.bells.push(b);
  }
}
const NEAR = 1.1;
/** coins for those who climb. Each is worth one coin, once: which ones you have is kept with the save, by place */
function coins(world, doc, model) {
  const L = (doc.coins || []).map((at, i) => {
    const m = model({ kind: 'coin' });
    m.pose = (t) =>
      m.gone ? null : { x: at[0], y: at[1] + 0.75 + exact.sin(t * 2.2 + i) * 0.06, z: at[2], yaw: t * 2.6 + i };
    m.at = at;
    world.g.add(m);
    world.riders.push(m);
    return m;
  });
  /** called every frame by the game. Gives back how many were picked up */
  world.pick = (game) => {
    /* where nothing is earned they aren't there */
    if (!game.rules.coins) return L.forEach((m) => (m.gone = true)), 0;
    const had = ((game.save.found ||= {})[doc.id] ||= []),
      p = game.me.p;
    let n = 0;
    L.forEach((m, i) => {
      if (had.includes(i)) return void (m.gone = true);
      if (exact.hypot(p.x - m.at[0], p.z - m.at[2]) > NEAR || Math.abs(p.y - m.at[1]) > 1.3) return;
      had.push(i);
      m.gone = true;
      n++;
    });
    if (n) game.coins(n);
    return n;
  };
}
export { W as GATE };
