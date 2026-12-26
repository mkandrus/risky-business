// All sixteen by name. PART=row: side by side through the game's own camera and lens. PART=play: each as the player sees them, from behind.
// PART=select: everybody's page on the select screen.
import { setup } from './mover-lib.mjs';
import { become } from './motion-hang.mjs';
import { POSES } from '../body/poses.js';
const IDS = '04 15 16 08 14 02 12 10 09 11 01 07 13 06 05 03'.split(' ').map((n) => 'p' + n);
export default async (o) => {
  const { page, shot, log, wait } = o,
    part = process.env.PART || 'row',
    ids = process.env.WHO?.split(',') || IDS;
  if (part === 'select') {
    await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
    await page.eval(`game.persist=()=>{}; game.save.who=undefined`);
    const key = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 };
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', text: '\r', ...key });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
    await page.until(
      `!!document.querySelector('.pick') && !!game.stage && document.querySelectorAll('.face.drawn').length>=16`,
    );
    for (const id of ids) {
      await page.eval(`document.querySelector('.names [data-who=${id}]').focus()`);
      await page.until(`game.stage.figure?.person.id==='${id}'`);
      await wait(1300);
      await shot('select-' + id);
    }
  } else {
    await setup(o);
    await page.eval('at(0,0,-1,0); game.keys={}; run(1.2)');
    if (part === 'play')
      for (const id of ids) {
        await page.eval(become, id);
        await page.eval('at(0,0,-1,0); game.keys={}; run(1.4)');
        await shot('play-' + id);
      }
    else {
      await page.eval(
        `(async () => {
        const B = await import('/js/body/body.js'), P = ${JSON.stringify(POSES)}.stand, R = game.R;
        await B.bodyReady;
        for (const k of game.kids) { k.a.root.visible = false; if (k.ball) k.ball.visible = false; }
        window.C = {};
        for (const id of ${JSON.stringify(ids)}) {
          const b = (C[id] = B.makeBody((await import('/js/cast/' + id + '.js')).default.look)), h = b.bones.by.hips, at = h.position.clone();
          for (const q of b.bones.list) q.quaternion.set(...(P[q.name] || [0, 0, 0, 1]));
          if (P.at) h.position.set(at.x + P.at[0], at.y + P.at[1] * (at.y / .97), at.z + P.at[2]);
        }
        const cam = R.cam, f = cam.getWorldDirection(cam.position.clone()), l = Math.hypot(f.x, f.z), fx = f.x / l, fz = f.z / l, me = game.me.p, d0 = (me.x - cam.position.x) * fx + (me.z - cam.position.z) * fz;
        window.row = (names, gap, back) => {
          for (const id in C) R.scene.remove(C[id].root);
          names.forEach((id, i) => { const r = C[id].root, u = (i - (names.length - 1) / 2) * gap, d = d0 + back;
            r.position.set(cam.position.x + fx * d - fz * u, me.y, cam.position.z + fz * d + fx * u); r.rotation.y = Math.atan2(-fx, -fz); R.scene.add(r); });
          return 'camera ' + d.toFixed?.(1);
        };
      })()`.replace("return 'camera ' + d.toFixed?.(1);", 'return +(d0 + back).toFixed(2);'),
      );
      const draw = async (n) => {
        await page.eval(`for(let i=0;i<4;i++) game.R.render(.016,null)`);
        await shot(n);
      };
      const half = Math.ceil(ids.length / 2);
      log('metres from the camera', await page.eval(`row(${JSON.stringify(ids.slice(0, half))}, .95, .9)`));
      await draw('row-1');
      await page.eval(`row(${JSON.stringify(ids.slice(half))}, .95, .9)`);
      await draw('row-2');
      log('all', await page.eval(`row(${JSON.stringify(ids)}, .86, 4.2)`));
      await draw('row-all');
    }
  }
  log('errors ' + JSON.stringify(page.errors));
};
