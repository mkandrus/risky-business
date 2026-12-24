// One ordinary throw from press to catch, eight pictures, to show to somebody who has never played.
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  const [X, Y, Z] = (process.env.AIM || '-1.6, 3.4, -9').split(',').map(Number);
  await page.eval(`(() => { stand(${process.env.AT || '0, 3'}); call(null); aimAt(${X}, ${Y}, ${Z}); const k = game.you, F = game.tfx, f = F.flight;
    const c = () => { const c = game.R.cam.position, x = ${X} - c.x, y = ${Y} - c.y, z = ${Z} - c.z; game.yaw = Math.atan2(x, z); game.pitch = Math.atan2(y, Math.hypot(x, z)); };
    // walk to where the ring is, press when it closes. No other help
    const pilot = () => { game.keys = {}; const m = f.plan; if (k.st !== 'fly') return;
      if (m.on && Math.hypot(m.x - k.p.x, m.z - k.p.z) > .2) { const w = Math.atan2(m.x - k.p.x, m.z - k.p.z) - game.yaw; game.keys = { KeyW: Math.cos(w) > .38, KeyS: Math.cos(w) < -.38, KeyA: Math.sin(w) > .38, KeyD: Math.sin(w) < -.38 }; }
      if (f.hot && m.in <= .03) { game.press({ code: 'Act' }); game.unpress({ code: 'Act' }); } };
    window.until = (q, max) => { let n = 0; window.still = false; while (n++ < max * 60 && !q()) { if (k.st === 'hand') c(); pilot(); game.frame(1 / 60); } game.keys = {}; window.still = true; game.R.render(1 / 60, game.focusBall); return n; }; })()`);
  await shot('1');
  await page.eval(`game.press({ code: 'Act' }); until(() => game.pw >= .24, 2)`);
  await shot('2');
  log(
    JSON.stringify(
      await page.eval(
        `until(() => (game.tfx.gauge.hot && game.pw > .5) || game.pw >= .8, 2); until(() => 0, .05); ({ pw: game.pw, hot: game.tfx.gauge.hot, best: game.tfx.gauge.best })`,
      ),
    ),
  );
  await shot('3');
  await page.eval(`game.unpress({ code: 'Act' }); until(() => game.you.st === 'fly', 1); until(() => 0, .1)`);
  await shot('4');
  await page.eval(`until(() => 0, .35)`);
  await shot('5');
  await page.eval(`until(() => game.tfx.show.t[0].n > 0 || game.you.st !== 'fly', 3); until(() => 0, .07)`);
  await shot('6');
  await page.eval(`until(() => game.tfx.flight.hot || game.you.st !== 'fly', 3)`);
  await shot('7');
  log(
    await page.eval(
      `until(() => game.you.st !== 'fly', 2); until(() => 0, .08); game.you.st + ' tier ' + game.tfx.show.t[0].tier`,
    ),
  );
  await shot('8');
};
