// Close pictures of the flag, the side window with its sign, the arbour and the planting of the snow house. ONLY=flag,sign picks
import { setup } from './throwfx-lib.mjs';
const K = 1.35; // the place is this much bigger than the numbers it was measured in
export const VIEWS = {
  flag: [[-2.6, 1.9, -10.4], [-3.3, 3.1, -7], 40],
  flagwide: [[-1.5, 1.75, -12.6], [-2.2, 2.4, -7], 58],
  sign: [[-13.9, 1.45, -0.35], [-11.75, 1.65, 0.1], 48],
  signpath: [[-13.6, 1.5, -3.6], [-12, 1.35, 0.6], 58],
  sideback: [[-14.2, 0.6, 3.6], [-12.4, 0.9, 0], 58],
  arbour: [[17.6, 1.7, -0.6], [14.4, 1.3, -4.8], 58],
  arbourin: [[14.5, 1.5, -2.1], [14.5, 1.35, -7], 62],
  arbourlawn: [[20.4, 1.7, 0.8], [13.6, 1.3, -4], 50],
  shrubs: [[-4.6, 1.6, -12.4], [-2.4, 0.9, -8.2], 55],
  bush: [[0.4, 1.6, -10.6], [-3.4, 0.4, -10], 55],
  red: [[-1.5, -0.3, 12.6], [3, 0.4, 9], 55],
  redtop: [[8.3, 1.8, 9.3], [4.9, 0.7, 10.6], 58],
  birch: [[19.5, 1.6, 3], [24.5, 2.2, 0], 62],
  beds: [[19, 1.8, 3.6], [12.6, 0.4, -0.6], 58],
  lawn: [[16, 1.7, 6], [27, 0.8, 8], 62],
}; // prettier-ignore
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(`game.travel('snowhouse')`);
  await page.until(`game.place.name === 'snowhouse' && game.mode === 'play'`, 90000);
  await setup({ ...page, play: async () => {} });
  await page.eval(`(async()=>{ go(1); await new Promise(r=>setTimeout(r,1500)); })()`);
  await page.eval(
    `game.frame=()=>{}; { const s=document.createElement('style'); s.textContent='#ui,#say,#hint,#task,#ball,#hud{display:none!important}'; document.head.append(s) } for (const k of game.kids){k.a.root.visible=false; k.ball.visible=false} 0`,
  );
  for (const k of (process.env.ONLY || Object.keys(VIEWS).join()).split(',')) {
    const [a, b, f] = VIEWS[k];
    await page.eval(
      `(async()=>{ const R=game.R; R.cam.position.set(${a.map((q) => q * K)}); R.cam.up.set(0,1,0); R.cam.lookAt(${b.map((q) => q * K)}); R.setLens?.(${f},0); R.render(.0001,null); await new Promise(r=>setTimeout(r,700)); R.render(.0001,null); })()`,
    );
    await shot('side-' + k);
    if (k !== 'flag') continue;
    // the same again a moment later: the flag has moved
    await page.eval(
      `(async()=>{ window.still = false; game.R.render(.7,null); await new Promise(r=>setTimeout(r,500)); game.R.render(.0001,null); })()`,
    );
    await shot('side-flag2');
  }
  log('page errors', page.errors.length, page.errors.slice(0, 4));
};
