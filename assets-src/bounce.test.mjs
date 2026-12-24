// The nonchalant bounce: does the ball come back to a walking hand on smooth ground, and do cobbles throw it off?
//   node assets-src/bounce.test.mjs
import assert from 'node:assert';
const { push, HAND, REACH, PACE } = await import('../game/js/rhythm.js'),
  { Physics, DT } = await import('../game/js/physics.js'),
  TRAITS = {
    true: { e: 0.885, ex: 0.6, r: 0.032 },
    lively: { e: 0.925, ex: 0.66, r: 0.03 },
    big: { e: 0.865, ex: 0.55, r: 0.041 },
    tiny: { e: 0.905, ex: 0.62, r: 0.0255 },
    lop: { e: 0.88, ex: 0.6, r: 0.033, lop: 0.035 },
    grippy: { e: 0.87, ex: 0.78, r: 0.033, curve: 1.8 },
    tired: { e: 0.82, ex: 0.5, r: 0.034 },
  };
const world = (mat) =>
  new Physics({
    col: [{ t: 'box', s: 'ground', c: [0, -1, 0], h: [90, 1, 90] }],
    surf: { ground: { label: '', mat } },
    dyn: [],
  });
/** how far from the hand the ball comes up, on average, and the share out of reach */
const walk = (mat, trait, v, n = 120) => {
  const p = world(mat);
  let sum = 0,
    lost = 0,
    ms = 0;
  for (let i = 0; i < n; i++) {
    const s = { lop: 0, curve: 1, ...TRAITS[trait], x: (i % 11) * 0.37, y: HAND, z: i * 0.131, t: i },
      x0 = s.x,
      z0 = s.z,
      t0 = performance.now(),
      q = push(s, (T) => ({ x: x0, z: z0 + v * T }), 0, s.e * 0.98);
    ms += performance.now() - t0;
    Object.assign(s, q);
    let top = false;
    for (let t = 0; t < 1.2 && !top; t += DT) {
      p.step(s, DT, () => {});
      top = t > q.T - 0.08 && s.vy < 0;
      if (top) {
        const off = Math.hypot(s.x - x0, s.z - z0 - v * t);
        sum += off;
        if (off > REACH || s.y < HAND - 0.3) lost++;
      }
    }
  }
  return { off: +(sum / n).toFixed(2), lost: lost / n, ms: +(ms / n).toFixed(2) };
};
const pace = 5.8 * PACE;
for (const mat of ['marble', 'pave', 'cobble'])
  for (const t of Object.keys(TRAITS)) {
    const still = walk(mat, t, 0),
      go = walk(mat, t, pace);
    console.log(
      mat.padEnd(7),
      t.padEnd(7),
      'standing',
      still.off,
      'm | walking',
      go.off,
      'm, lost',
      (go.lost * 100).toFixed(0) + '%',
      go.ms,
      'ms',
    );
    if (mat === 'marble') assert(go.off < 0.25 && still.off < 0.25, t + ' must come back on smooth ground');
    if (mat === 'cobble') assert(go.off > walk('marble', t, pace).off + 0.03, 'cobbles must matter');
  }
console.log('BOUNCE OK');
