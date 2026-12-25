// Do two computers have the same game? A short fingerprint of everything that decides what happens: the shape of the state, the normal
// tuning, every solid thing in the place, and a second and a half of play worked out here and now. If one browser calculated a single bit
// differently, this would show it before the game starts rather than in the middle.
import { PK, BK, DK, BF } from '../sim/state.js';
import { BTN, pack } from '../sim/input.js';
import { ABILITIES } from '../sim/abilities.js';
import { T, GROUPS } from '../tuning.js';
import { PROTO } from './wire.js';
import { hashOf, hashText, fast } from './snap.js';
import { SIZE } from '../sim/state.js';
import { print, all, become } from './cast.js';
const groups = () => Object.entries(GROUPS).filter(([, g]) => g.sim);
/** run f with the simulation numbers as they come out of the box */
function normal(f) {
  const kept = groups().map(([id]) => [id, { ...T[id] }]);
  for (const [id, g] of groups()) for (const [k, q] of Object.entries(g.fields)) T[id][k] = q.def;
  try {
    return f();
  } finally {
    for (const [id, v] of kept) Object.assign(T[id], v);
  }
}
export function digest(sim, name = '') {
  const s = fast(sim),
    was = s.save(new Float64Array(SIZE));
  const words = [
    PROTO,
    name,
    PK.join(),
    BK.join(),
    DK.join(),
    ABILITIES.map((a) => a.id).join(),
    print(),
    groups()
      .map(([id, g]) => id + ':' + Object.entries(g.fields).map(([k, q]) => k + '=' + q.def))
      .sort()
      .join(';'),
  ].join('|');
  let h = hashText(words);
  const nums = [];
  const solid = (k) => {
    h = hashText(k.t + '/' + k.s + '/' + (k.p || ''), h);
    for (const f of ['x', 'y', 'z', 'R', 'hx', 'hy', 'hz', 'rad', 'l', 'wall'])
      if (typeof k[f] === 'number') nums.push(k[f]);
    for (const f of ['r', 'e', 'f']) if (Array.isArray(k[f])) nums.push(...k[f]);
  };
  for (const k of sim.phys.cols) solid(k);
  for (const m of sim.phys.movers) for (const k of m.parts) solid(k);
  if (sim.phys.holds) nums.push(...sim.phys.holds.a);
  h = hashOf(Float64Array.from(nums), h);
  h = normal(() => {
    const [x, y, z] = sim.respawn;
    for (let i = 0; i < 2; i++) {
      sim.join(i, x + i, y, z, i);
      become(sim, i, all().at(-i)?.id);
      sim.give(i, { r: BF.r, e: BF.e, ex: BF.ex, kind: i ? 7 : 1, lvl: 0.5 });
      sim.players[i].meter = 1;
    }
    let q = h;
    for (let t = 0; t < 90; t++) {
      const i = [0, 1].map((n) =>
        pack({
          b: t === 1 || t === 62 ? BTN.SIG : t > 2 && t < 40 + n * 5 ? BTN.THROW : t === 60 ? BTN.JUMP : 0,
          mz: t % 50 > 20 ? 1 : 0,
          yaw: n * 2 + t / 25,
          aim: { x: x + 4, y: y + 1, z: z - 6 },
        }),
      );
      sim.step(i);
      if (t % 10 === 9) q = hashOf(s.save(new Float64Array(SIZE)), q);
    }
    return q;
  });
  s.load(was);
  return h.toString(36) + '.' + nums.length.toString(36);
}
