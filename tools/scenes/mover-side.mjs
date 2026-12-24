// Each parkour move from the side, eight pictures in a row, so the whole movement can be judged. Which one: MOVES=vault,slide
import { setup } from './mover-lib.mjs';
const SPOT = {
  // x, z, yaw, the tick it starts, the tick of the jump, seconds between pictures, which side to look from, slide key
  vault: [0, 1.2, 0, 44, 999, 0.075, 1],
  mantle: [-4.6, -2.2, 3.884, 40, 63, 0.075, 1],
  wallrun: [-4.6, -2.2, 2.491, 50, 39, 0.1, -1],
  slide: [0, 1, 1.2, 36, 999, 0.13, 1, 1],
};
export default async (o) => {
  await setup(o);
  const { page, shot, log } = o;
  for (const n of (process.env.MOVES || Object.keys(SPOT).join()).split(',')) {
    const [x, z, yaw, tick, jump, step, side, slide] = SPOT[n];
    await page.eval(`(async()=>{ const m = await import('/js/camera.js'); window.n = 0; at(${x},0,${z},${yaw});
      window.stepOne = () => { const i = window.n++; game.keys = { KeyW: 1, sprint: i > 12 ? 1 : 0, jump: i >= ${jump} && i < ${jump + 20} ? 1 : 0, slide: ${slide ? `i > ${tick}` : 0} ? 1 : 0 } };
      const s = Math.sin(${yaw}), c = Math.cos(${yaw}), k = ${side} * 3.4, who = () => game.me.a.pos;
      window.shot = m.camera.request({ from: () => [who().x - c * k, who().y + 1.1, who().z + s * k], look: () => [who().x, who().y + 0.85, who().z], fov: 42, fish: 0, blend: 0.001, maxTime: 9, priority: 9 });
      stepOne(); run(${(tick - 8) / 60}, stepOne); })()`);
    for (let i = 0; i < 8; i++) {
      await page.eval(`run(${step},stepOne)`);
      await shot(`side-${n}-${i}`);
      log(
        `${n} ${i} ` +
          JSON.stringify(
            await page.eval(`[game.me.p.mode,+game.me.p.modeT.toFixed(2),+game.me.p.y.toFixed(2),window.shot.alive]`),
          ),
      );
    }
    await page.eval('game.keys={};game.rig.yield(.001);run(.2)');
  }
};
