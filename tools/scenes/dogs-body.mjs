// A whole dog from all round, standing, sitting and walking, in the sun and in the shade of the yard: DOG=1 Luna, 0 Ichi
import look from './dogs-head.mjs';
export default async (o) => {
  const { page, shot, only } = o;
  await look({ ...o, shot: async () => {}, only: [] });
  await page.eval(`window.go = (turn, pose, v) => { put(turn, pose); const d = window.d; if (!v) return; const x = d.pos.x, z = d.pos.z; d.pos.x -= Math.sin(d.yaw) * v * 2.5; d.pos.z -= Math.cos(d.yaw) * v * 2.5;
    for (let t = 0; t < 150; t++) { d.v = v; d.blink = 1; d.pos.x += (Math.sin(d.yaw) * v) / 60; d.pos.z += (Math.cos(d.yaw) * v) / 60; d.pos.y = d.floor(d.pos.x, d.pos.y, d.pos.z); d.update(1 / 60); } }`);
  for (const [n, turn, pose, v, a, D, h, up] of [
    ['stand', -0.6, 'stand', 0, 0.75, 2.4, 0.27, 0.2],
    ['side', -1.1, 'stand', 0, 1.5, 2.4, 0.27, 0.1],
    ['front', -0.25, 'stand', 0, 0, 2.4, 0.27, 0.12],
    ['back', 2.4, 'stand', 0, 2.5, 2.4, 0.27, 0.3],
    ['sit', -0.6, 'sit', 0, 0.75, 2.4, 0.27, 0.2],
    ['walk', -1.1, 'stand', 0.9, 1.3, 2.4, 0.27, 0.15],
    ['shade', 2.6, 'stand', 0, 0.75, 2.4, 0.27, 0.2],
    ['far', -0.6, 'stand', 0, 0.65, 5, 0.3, 1.2],
  ].filter((q) => !only || only.includes(q[0]))) {
    await page.eval(`go(${turn}, '${pose}', ${v}); snap(${a}, ${D}, ${h}, ${up}, ${n === 'far' ? 30 : 19})`);
    await shot('b-' + n);
  }
};
