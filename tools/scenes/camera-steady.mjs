// The everyday camera: does it stay behind you over the same shoulder on a run, beside walls on either side, and winding up?
//   LOOK_FIRST=1 node tools/look.mjs tools/scenes/camera-steady.mjs --out previews/run/steady
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  // how far to the right of the body the camera is, in metres, over a run with the view turning
  await page.eval(`(() => { const G = game; G.persist = () => {}; window.sides = [];
    window.go = (s, keys, turn = 0) => { G.keys = keys; window.still = false; for (let i = 0; i < s * 60; i++) { G.yaw += turn / 60; G.frame(1 / 60); const c = G.R.cam.position, p = G.me.a.pos; sides.push(-(c.x - p.x) * Math.cos(G.yaw) + (c.z - p.z) * Math.sin(G.yaw)); } G.keys = {}; window.still = true; }; })()`);
  let n = 0;
  for (const [s, turn] of [
    [1.2, 0],
    [1.2, 1.6],
    [1.2, -2.2],
    [1.2, 2.4],
    [1.2, -1.2],
    [1.2, 3],
  ]) {
    await page.eval(`go(${s}, { KeyW: true }, ${turn})`);
    await shot('run-' + ++n);
  }
  log(
    'side',
    JSON.stringify(
      await page.eval(
        `({ least: +Math.min(...sides).toFixed(2), most: +Math.max(...sides).toFixed(2), wrong: sides.filter((q) => q < -.1).length, of: sides.length })`,
      ),
    ),
  );
};
