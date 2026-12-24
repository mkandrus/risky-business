// The eyes of a dog as they close, a quarter at a time, from the front, three quarters, the side and above: DOG=1 Luna, 0 Ichi
import head from './dogs-head.mjs';
export default async (o) => {
  await head({ ...o, shot: async () => {}, only: [] });
  const i = +(process.env.DOG ?? 1),
    views = { front: [-0.25, 0, 0.05], threeq: [-0.3, 0.65, 0.1], side: [-0.9, 1.45, 0.04], above: [-0.3, 0.45, 0.9] };
  await o.page.eval(
    `window.eye = (a, up, lid) => { d.extra = { lid }; for (let t = 0; t < 40; t++) { d.blink = 1; d.update(1 / 60); } snap(a, 1.5, d.toWorld(d.headAt.clone()).y - d.pos.y + ${[0.03, 0.02][i]}, up, a ? 7 : 9, a ? .12 : 0); }`,
  );
  for (const v of (process.env.VIEWS || 'front,threeq,side,above').split(',')) {
    const [turn, a, up] = views[v];
    await o.page.eval(`put(${turn})`);
    for (const l of (process.env.LIDS || '0,25,50,75,100').split(',')) {
      await o.page.eval(`eye(${a}, ${up}, ${l / 100})`);
      await o.shot(`eye-${['ichi', 'luna'][i]}-${v}-${l}`);
    }
  }
};
