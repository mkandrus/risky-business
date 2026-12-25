// The paint a ball leaves on a wall: nine throws at the mural, never more than six marks on it, and gone after eight seconds.
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  const count = `(() => { const l = game.world.dabs || []; return { 'on the walls': l.filter((d) => d.t < 8).length, made: l.length }; })()`;
  await page.eval(`(() => { game.juno.a.pos.set(-4, 0, -2.5); game.teo.a.pos.set(4.5, 0, -2.5); stand(0, 1); aimAt(-.5, 2.6, -9); go(.5);
    // the wall itself, asked where the ball would hit it
    const p = game.R.cam.position.clone(), ph = game.phys;
    window.dabs = () => { for (let i = 0; i < 9; i++) { const d = p.clone().set(-1.9 + i * .42, 2.2 + (i * 7 % 4) * .5, -9).sub(p).normalize(), s = ph.ray(p.x, p.y, p.z, d.x, d.y, d.z, 40);
      const h = ph.near(p.x + d.x * s, p.y + d.y * s, p.z + d.z * s); game.world.mark({ x: p.x + d.x * s, y: p.y + d.y * s, z: p.z + d.z * s, n: [h.nx, h.ny, h.nz], v: 9 }, ['#ff3d6e', '#1fa2ff', '#29c98a'][i % 3], .045); } }; dabs(); go(.6); })()`);
  log('after nine', JSON.stringify(await page.eval(count)));
  await shot('marks');
  await page.eval('go(9)');
  log('nine seconds later', JSON.stringify(await page.eval(count)));
  await shot('marks-later');
};
