// On the ground: down and up the long steps, a slide, a wall behind you, the ball in flight, winding up, a camera request.
import { setup } from './mover-lib.mjs';
export default async (o) => {
  const { seq, say } = await setup(o),
    { page, shot } = o;
  await page.eval(`at(6.95,-10,29,Math.PI)`);
  await seq('up', { KeyW: 1 }, 0.6, 2);
  await page.eval(`at(0,0,1,1.2); go(.5,{KeyW:1,sprint:1})`);
  await seq('slide', { KeyW: 1, slide: 1 }, 0.25, 1);
  await page.eval(`at(-8.5,0,6.4,1.57); run(.5)`);
  await shot('wallbehind');
  await say('wallbehind');
  await page.eval(`at(0,0,1,2.6); game.press({code:'Act'}); run(.45)`);
  await shot('aim');
  await page.eval(`game.unpress({code:'Act'}); run(.6)`);
  await shot('ball');
  await page.eval(
    `import('/js/camera.js').then((m) => { const p = game.me.p; window.q = m.camera.request({ from: [p.x + 2, p.y + 1, p.z + 2], look: [p.x, p.y + 1.2, p.z], fov: 40, maxTime: 3 }); run(.7) })`,
  );
  await shot('request');
  await page.eval(`game.turnCam(20, 0); run(.4)`);
  await shot('back');
  await say('back');
};
