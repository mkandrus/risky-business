// The same throw by hand, dressed as each tier of ceremony, at the moments that matter: let go, cut-in, bounce, coming down, catch.
// TIERS=0,1,2,3  MISS=1: let it drop instead. AIM='x,y,z' P=power AT='x, z' CALL='mural'
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  const aim = process.env.AIM || '-3.2, 4.2, -9',
    hits = (process.env.CALL ?? 'mural').split(',').filter(Boolean),
    miss = !!process.env.MISS;
  for (const tier of (process.env.TIERS || '0,1,2,3').split(',')) {
    const pic = (n) => shot(`t${tier}-${n}`);
    log(
      tier +
        ' ' +
        JSON.stringify(
          await page.eval(`(() => { const F = game.tfx, S = F.show; S.old ||= S.measure; S.measure = function (k) { const o = S.old.call(S, k); window.natural = o.tier; if ('${tier}' !== 'x') o.tier = ${+tier || 0}; return o; };
      F.cut.last = -99; F.cut.stop(); stand(${process.env.AT || '0, 2'}); call(${hits.length ? JSON.stringify(hits) : 'null'}); aimAt(${aim}); 
      window.pilot = (o = {}) => { const k = game.you, f = F.flight, m = f.plan; game.keys = {}; if (k.st !== 'fly' || o.idle) return;
        if (m.on && Math.hypot(m.x - k.p.x, m.z - k.p.z) > .2) { const w = Math.atan2(m.x - k.p.x, m.z - k.p.z) - game.yaw; game.keys = { KeyW: Math.cos(w) > .38, KeyS: Math.cos(w) < -.38, KeyA: Math.sin(w) > .38, KeyD: Math.sin(w) < -.38 }; }
        if (f.hot && m.in <= .03) { game.press({ code: 'Act' }); game.unpress({ code: 'Act' }); } };
      window.until = (f, max, o) => { let n = 0; window.still = false; while (n++ < max * 60 && !f()) { pilot(o); game.frame(1 / 60); } game.keys = {}; window.still = true; game.R.render(1/60, game.focusBall); return n; };
      wind(${process.env.P || 0.62}, [${aim}]); letgo(); until(() => game.you.st === 'fly', 1); go(1/60); const o = S.t[0]; return { len: o.len.toFixed(1), hits: o.hits.join('>'), natural } })()`),
        ),
    );
    await pic('1-go');
    await page.eval(`until(() => 0, .15, ${miss ? '{idle:1}' : '{}'})`);
    await pic('2-cut');
    log(
      await page.eval(`until(() => game.tfx.show.t[0].n > 0 || game.you.st !== 'fly', 3, ${miss ? '{idle:1}' : '{}'})`),
    );
    await pic('3-hit');
    await page.eval(`until(() => 0, .07, ${miss ? '{idle:1}' : '{}'})`);
    await pic('4-hit2');
    if (miss) {
      await page.eval(`until(() => game.you.st !== 'fly', 6, {idle:1}); go(.1)`);
      await pic('5-miss');
      await page.eval(`go(.4)`);
      await pic('6-miss');
      continue;
    }
    await page.eval(`until(() => game.tfx.flight.hot || game.you.st !== 'fly', 3)`);
    await pic('5-press');
    log(await page.eval(`(() => { until(() => game.you.st !== 'fly', 2); return game.you.st })()`));
    await pic('6-catch');
    await page.eval(`go(.06)`);
    await pic('7-catch');
    await page.eval(`go(.2)`);
    await pic('8-catch');
  }
};
