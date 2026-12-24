// Luna's long ears in every pose that could push them through something: DOG=1 Luna, 0 Ichi
import look from './dogs-head.mjs';
export default async (o) => {
  const { page, shot } = o;
  await look({ ...o, shot: async () => {}, only: [] });
  await page.eval(`window.go = (turn, pose, v, x = {}, at) => { const d = window.d; d.pose = pose; d.extra = x; d.place(26 - Math.sin(d.yaw0 ?? d.yaw) * v * 2.8, d.pos.y, 8.7 - Math.cos(d.yaw0 ?? d.yaw) * v * 2.8, d.yaw0 ?? (d.yaw0 = d.yaw)); d.yaw = d.yaw0 + turn; d.look = at ? d.pos.clone().set(26 + Math.sin(d.yaw + at) * 3, d.pos.y + .5, 8.7 + Math.cos(d.yaw + at) * 3) : null;
    for (let t = 0; t < 170; t++) { d.v = v; d.blink = 1; if (v) d.pos.x += (Math.sin(d.yaw) * v) / 60, d.pos.z += (Math.cos(d.yaw) * v) / 60; d.update(1 / 60); } }`);
  for (const [n, pose, v, x, at, a] of [
    ['sit', 'sit', 0],
    ['sniff', 'sniff', 0],
    ['dig', 'dig', 0],
    ['lie', 'lie', 0],
    ['bow', 'bow', 0],
    ['belly', 'belly', 0],
    ['turned', 'stand', 0, {}, 1.2],
    ['back', 'sit', 0, {}, -1.2, 2.2],
    ['walk', 'stand', 0.8],
    ['trot', 'stand', 2],
    ['gallop', 'stand', 5],
    ['guilty', 'guilty', 0],
  ]) {
    await page.eval(
      `go(0, '${pose}', ${v}, ${JSON.stringify(x || {})}, ${at || 0}); snap(${a ?? 0.75}, 2.4, .24, .3, 19)`,
    );
    await shot('e-' + n);
  }
};
