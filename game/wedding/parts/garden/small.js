// What one finds on stopping: a snail, ladybirds, a trowel and a pair of gloves that somebody will look for, the watering can, a wren at the bath.
// Butterflies and bees over the flowers. And lighten(): plants far from the player are drawn without their finest leaves
import { D } from '../../../js/detail.js';
import { BED, BOX_RIM, KINDS, cos, hypot, piece, shapeOf, sin } from '../../kit/index.js';
export const surf = {
  can2: { label: 'the watering can', mat: 'tin', call: true, risk: 4 },
  trowel: { label: 'the forgotten trowel', mat: 'metal', call: true, risk: 5 },
  gloves: { label: 'the garden gloves', mat: 'cloth', call: true, risk: 4 },
  snail: { label: 'a snail', mat: 'plastic', call: true, risk: 5 },
  ladybird: { label: 'a ladybird', mat: 'plastic', call: true, risk: 5 },
  wren: { label: 'the bird on the bird bath', mat: 'cloth', call: true, risk: 5 },
};
const can = piece('garden watering can', [21.7, BED, -1.75], 200, (out) => {
  const c = '#5f9a8c',
    o = { m: 'metal', c, s: 'can2', d: 1 };
  out.lathe(
    [0, 0, 0],
    [
      [0.15, 0],
      [0.17, 0.02],
      [0.15, 0.3],
      [0.13, 0.34],
      [0.12, 0.31],
    ],
    { ...o, seg: 12, s: null },
  );
  out.hard({ t: 'cup', c: out.P(0, 0.17, 0), r: 0.155, h: 0.17 }, { s: 'can2' });
  out.rod([0.13, 0.08, 0], [0.46, 0.38, 0], 0.03, { ...o, r2: 0.02, seg: 7 });
  out.rod([0.44, 0.365, 0], [0.5, 0.42, 0], 0.03, { ...o, r2: 0.07, seg: 9, c: '#d9a441' });
  out.tube([[-0.13, 0.08, 0], [-0.27, 0.16, 0], [-0.27, 0.34, 0], [-0.12, 0.42, 0], [0.04, 0.42, 0], [0.12, 0.33, 0]], 0.014, { ...o, seg: 5 }); // prettier-ignore
});
/** on the rim of the near box, beside where she stands (shifted along the rim so both trowel and gloves rest on the wood) */
const tools = piece('garden trowel', [20.08, BOX_RIM + 0.005, 0.65], 82, (out) => {
  out.rod([-0.02, 0.022, 0], [0.13, 0.022, 0.01], 0.019, { c: '#c8452f', s: 'trowel', d: 1, seg: 7 });
  out.rod([-0.09, 0.03, 0], [-0.02, 0.022, 0], 0.007, { m: 'metal', c: '#9a9da3', s: 'trowel', d: 1, seg: 5 });
  out.poly([[-0.09, 0.03, -0.035], [-0.09, 0.012, 0], [-0.09, 0.03, 0.035], [-0.19, 0.025, 0.035], [-0.27, 0.012, 0], [-0.19, 0.025, -0.035]], { m: 'metal', c: '#b6b9bf', s: 'trowel', d: 1, two: 1 }); // prettier-ignore
  for (const [x, a, y] of [
    [0.42, 0.3, 0.012],
    [0.5, -0.5, 0.034],
  ])
    out.in(x, y, 0, a, (q) => {
      const o = { c: '#e7c35a', s: 'gloves', d: 1 };
      q.box([0, 0, 0], [0.1, 0.024, 0.095], o);
      q.box([-0.075, 0, 0], [0.06, 0.028, 0.085], { ...o, c: '#5f8f5a' });
      for (let i = 0; i < 4; i++) q.box([0.085, 0, -0.036 + i * 0.024], [0.075 - (i % 3) * 0.012, 0.02, 0.02], o);
      q.box([0.02, 0, 0.065], [0.06, 0.02, 0.022], { ...o, yaw: 0.6 });
    });
});
const snail = (out, [x, y, z], a, c) =>
  out.in(x, y, z, a, (q) => {
    q.lathe([0, 0.03, 0], [[0.031, -0.014], [0.034, 0], [0.024, 0.012], [0, 0.016]], { c, tilt: [0, 1.571, 0], seg: 10, s: 'snail' }); // prettier-ignore
    q.lathe(
      [0, 0.03, 0.012],
      [
        [0.018, 0],
        [0, 0.008],
      ],
      { c: '#f0d3a4', tilt: [0, 1.571, 0], seg: 8, s: null },
    );
    q.rod([-0.045, 0.007, 0], [0.05, 0.009, 0], 0.008, { r2: 0.01, c: '#c9ad84', s: 'snail', d: 1, seg: 5 });
    for (const k of [-1, 1])
      q.rod([0.05, 0.012, 0], [0.066, 0.036, k * 0.012], 0.0025, { c: '#c9ad84', s: null, seg: 3 });
  });
const ladybird = (out, [x, y, z], a) =>
  out.in(x, y, z, a, (q) => {
    q.lathe(
      [0, 0, 0],
      [
        [0.021, 0],
        [0.017, 0.012],
        [0, 0.018],
      ],
      { c: '#d92a1f', seg: 9, s: 'ladybird', d: 1 },
    );
    q.lathe(
      [0.02, 0, 0],
      [
        [0.01, 0],
        [0, 0.011],
      ],
      { c: '#1f1a20', seg: 7, s: null },
    );
    for (const [u, v] of [[-0.006, 0.009], [-0.006, -0.009], [0.006, 0.011], [0.006, -0.011]]) q.drum([u, 0.0125, v], 0.0036, 0.0035, { c: '#1f1a20', seg: 5, s: null }); // prettier-ignore
  });
const beasts = piece('garden beasts', [0, 0, 0], 0, (out) => {
  snail(out, [7.55, 0.045, 15.42], 2.2, '#b9743c');
  snail(out, [22.0, 0.2, 4.06], 0.8, '#d8a24e');
  ladybird(out, [20.12, BOX_RIM + 0.004, 1.32], 1.1);
  ladybird(out, [6.62, 0.94, 15.66], 2.4);
  // a wren on the upper bowl, tail up
  out.in(6.25, 1.215, 15.35, 0.6, (q) => {
    const o = { c: '#9a6a44', s: 'wren', d: 1 };
    q.lathe([0.2, 0.045, 0], [[0, -0.05], [0.032, -0.03], [0.042, 0], [0.03, 0.035], [0, 0.05]], { ...o, tilt: [0, 0, -1.1], seg: 8 }); // prettier-ignore
    q.ball([0.245, 0.085, 0], 0.028, { ...o, c: '#a87950', seg: 8, rings: 5 });
    q.rod([0.268, 0.085, 0], [0.297, 0.082, 0], 0.006, { r2: 0.001, c: '#4a3a30', s: null, seg: 4 });
    q.box([0.155, 0.085, 0], [0.014, 0.075, 0.03], { ...o, roll: 0.5, c: '#7d5436' });
  });
});
export const items = [can, tools, beasts];
/** where they fly: over [x, y, z], how far round, colours */
const WINGS = [
  [[6.9, 1.75, 16.0], 1.5, '#f28a24', '#3a2420'], [[8.6, 1.9, 16.9], 1.1, '#f7f2e2', '#c9c2b0'], [[19.6, 1.15, 2.2], 1.4, '#f3cf3e', '#d8a020'], [[19.2, 1.4, -3.2], 1.1, '#f28a24', '#3a2420'],
  [[30.2, 1.0, -1.3], 1.6, '#7f9be8', '#4a5bb8'], [[36.0, 2.1, 2.2], 1.3, '#f7f2e2', '#c9c2b0'], [[41.0, 1.3, 13.0], 1.0, '#f28a24', '#3a2420'],
], // prettier-ignore
  BEES = [
    [[4.7, 0.75, 15.2], 0.55],
    [[21.6, 0.75, 2.2], 0.6],
    [[19.0, 1.15, 0.5], 0.45],
    [[31.0, 0.65, -0.6], 0.6],
    [[7.2, 1.5, 16.6], 0.7],
  ];
export const life = (L) => {
  for (const [i, [p, R, c, e]] of WINGS.entries()) {
    const g = L.put((q) => {
      const o = { m: 'wall', s: null, two: 1 };
      for (const s of [1, -1]) {
        const W = (pts) => pts.map(([x, z]) => [x * s, 0.002, z]);
        q.poly(W([[0.004, 0.01], [0.055, 0.052], [0.07, 0.03], [0.05, -0.004], [0.004, -0.004]]), { ...o, c });
        q.poly(W([[0.004, -0.004], [0.045, -0.008], [0.042, -0.045], [0.014, -0.04]]), { ...o, c });
        q.poly(W([[0.055, 0.053], [0.072, 0.03], [0.062, 0.03], [0.05, 0.045]]).map((v) => [v[0], 0.004, v[2]]), { ...o, c: e }); // prettier-ignore
      }
      q.rod([0, 0, -0.03], [0, 0.002, 0.03], 0.005, { c: '#2a2022', s: null, seg: 4 });
    }, p); // prettier-ignore
    let a = i * 2;
    L.each((dt, t) => {
      // it flies in loops and rests now and then with its wings half shut
      const w = sin(t * 0.23 + i * 1.9),
        fly = w > -0.55 ? 1 : 0;
      a += dt * fly * (0.55 + 0.25 * sin(t * 0.7 + i));
      const r = R * (0.65 + 0.35 * sin(a * 2.3 + i));
      g.position.set(
        p[0] + sin(a) * r,
        p[1] + 0.22 * sin(a * 3.1) + fly * 0.05 * sin(t * 9),
        p[2] + cos(a * 1.3) * r * 0.8,
      );
      g.rotation.y = a + 1.6;
      g.rotation.x = 0.25 * fly;
      g.scale.x = fly ? 0.25 + 0.75 * Math.abs(sin(t * 11 + i)) : 0.35 + 0.15 * sin(t * 1.3);
    });
  }
  for (const [i, [p, R]] of BEES.entries()) {
    const g = L.put((q) => {
      const o = { s: null, seg: 6 };
      for (const [z, c, r] of [[-0.022, '#33251c', 0.009], [-0.011, '#f0b428', 0.0135], [0, '#33251c', 0.0145], [0.011, '#f0b428', 0.013]]) q.rod([0, 0, z], [0, 0, z + 0.011], r, { ...o, c }); // prettier-ignore
      for (const s of [1, -1]) q.poly([[0, 0.012, 0.004], [s * 0.03, 0.024, 0.012], [s * 0.032, 0.022, -0.008]], { s: null, two: 1, c: '#e9f1f4' }); // prettier-ignore
    }, p); // prettier-ignore
    L.each((dt, t) => {
      // from flower to flower: quick, then a moment on the spot
      const k = t * 0.5 + i * 3,
        n = Math.floor(k),
        f = Math.min(1, (k - n) * 2.6),
        s = f * f * (3 - 2 * f),
        at = (m) => [sin(m * 2.4 + i) * R, 0.12 * sin(m * 1.7), cos(m * 2.4 + i) * R * 0.7],
        [u, v] = [at(n), at(n + 1)];
      g.position.set(...[0, 1, 2].map((q) => p[q] + u[q] + (v[q] - u[q]) * s + (q === 1 ? 0.1 * sin(s * 3.14) + 0.008 * sin(t * 23) : 0))); // prettier-ignore
      g.rotation.y = n * 2.4 + i + 1.57 + 0.3 * sin(t * 3);
    });
  }
  lighten(L);
};
/** four times a second: what is far from the player is drawn without the leaves nobody can tell from there. Every place where a kind grows for itself */
function lighten(L) {
  const near = D.light ? 0.55 : 1; // a phone goes rough sooner, and leaves out the ground cover far away
  const beds = L.group.getObjectByName('flowers')?.children || [],
    TINY = /^(petal|husk|moss)$/,
    list = beds.map((mesh) => {
      const kind = mesh.name.slice(8).split('|')[0];
      return { mesh, kind, all: shapeOf(kind).i.length, far: shapeOf(kind).far || 0, s: mesh.boundingSphere, tall: KINDS[kind].h }; // prettier-ignore
    });
  let wait = 0;
  L.each((dt) => {
    if ((wait -= dt) > 0) return;
    wait = 0.25;
    const p = L.me();
    for (const q of list) {
      const c = q.s.center,
        d = hypot(p.x - c.x, p.y - c.y, p.z - c.z) - q.s.radius;
      q.mesh.visible = !(d > 18 * near && TINY.test(q.kind)) && !(D.light && d > 16 && q.tall < 0.2);
      const n = d < 7 * near ? q.all : d < 24 * near || !q.far ? q.far || q.all : Math.floor((q.far * 0.75) / 3) * 3;
      q.mesh.geometry.setDrawRange(0, n);
    }
  });
}
