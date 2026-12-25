// Hanging, as the player sees it: jump at an edge in the full-size Valparaiso, along it, let go; and up onto a chimney on the roofs.
// WHO=p09,p07: a tall and a small one.
// VIEW=side looks from beside the body instead, to judge the pose
import { setup } from './mover-lib.mjs';
import { WAYS } from '../../game/js/anim/poses.js';
const SPOT = {
  // where, which way, jump this far along; then keys, seconds before each picture, and its name
  band: [
    [-14.9, 0, 3.9, -Math.PI / 2, 'p.x < -16.35'],
    [{ KeyW: 1 }, 0, 'jump'],
    [{}, 0.5, 'hang'],
    [{ KeyA: 1 }, 0.35, 'along'],
    [{ KeyA: 1 }, 0.45, 'further'],
    [{ slide: 1 }, 0.25, 'letgo'],
  ],
  roof: [
    [-22.6, 7.6, 25.6, 0, 'p.z > 26.6'], // any earlier and whoever jumps high pulls straight up
    [{}, 0.4, 'hang'],
    [{ KeyW: 1 }, 0.2, 'up1'],
    [{ KeyW: 1 }, 0.17, 'up2'],
    [{}, 0.5, 'top'],
  ],
};
const become = async (id, moves) => {
  const { default: who } = await import(`/js/cast/${id}.js`),
    { Actor } = await import('/js/anim/actor.js'),
    { setPlayer } = await import('/js/sim/signature.js'),
    g = game,
    k = g.you,
    was = k.a,
    a = new Actor({ look: who.look, id, moves, hand: who.hand });
  a.phys = g.phys;
  a.pos.copy(was.pos);
  a.yaw = a.face = was.yaw;
  g.R.scene.remove(was.root);
  g.R.scene.add(a.root);
  k.a = a;
  setPlayer(g.sim, k.slot, { ...who, height: who.look.body.height });
  return `${id} ${who.look.body.height} m`;
};
export default async (o) => {
  await setup(o);
  const { page, shot, log } = o,
    side = process.env.VIEW === 'side';
  for (const who of (process.env.WHO || 'p09,p07').split(',')) {
    log(await page.eval(become, who, WAYS[who]));
    await rows(who);
  }
  async function rows(who) {
    for (const [n, [[x, y, z, yaw, when], ...steps]] of Object.entries(SPOT)) {
      if (process.env.ONLY && !process.env.ONLY.includes(n)) continue;
      log(
        n +
          ' ' +
          JSON.stringify(
            await page.eval(`(async()=>{ const m = await import('/js/camera.js'); at(${x},${y},${z},${yaw}); const p = game.me.p;
      if (${side}) { const s = Math.sin(${yaw}), c = Math.cos(${yaw}), who = () => game.me.a.pos;
        m.camera.request({ from: () => [who().x - c * 2.6 - s * 1.7, who().y + 1.3, who().z + s * 2.6 - c * 1.7], look: () => [who().x, who().y + 1, who().z], fov: 46, fish: 0, blend: 0.001, maxTime: 99, priority: 9 }); }
      let t = 0, j = 0; for (; t < 90 && p.mode !== 6; t++) { if (${when}) j = 1; game.keys = { KeyW: 1, jump: j }; run(1 / 60); }
      return [t, p.mode, p.hold, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)]; })()`),
          ),
      );
      log('says: ' + (await page.eval(`run(.05), document.querySelector('#hint,#hints,.hint')?.innerText || ''`)));
      if ((await page.eval('game.me.p.mode')) !== 6)
        page.errors.push(`${who} ${n}: does not hang`), log(`FAIL ${who} ${n}: does not hang`);
      for (const [keys, s, name] of steps) {
        if (s) await page.eval(`go(${s}, ${JSON.stringify(keys)})`);
        await shot(`climb-${who}-${n}-${name}`);
        log(
          `${n} ${name} ` +
            JSON.stringify(
              await page.eval(
                `(()=>{const p=game.me.p;return [p.mode,p.hold,...[p.modeT,p.x,p.y,p.z,game.rig.len.x, game.me.lift].map((v)=>+v.toFixed(2))]})()`,
              ),
            ),
        );
      }
      await page.eval('game.keys={};game.rig.yield?.(.001);run(.2)');
    }
  }
  log('errors: ' + JSON.stringify(page.errors));
};
