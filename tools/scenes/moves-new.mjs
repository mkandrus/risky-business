// Portal and anchor in the running game, with the real buttons: ready the move, throw, press in flight. What happened, and pictures of it.
// Then the dares with a bus and a bell from every standing spot, for the smallest player. SECS: how long for that
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  await page.eval(`(async () => {
    const S = await import('/js/sim/signature.js'), G = game; window.sigs = S; window.seen = [];
    const e0 = G.tfx.begin; G.tfx.begin = function (e, s) { if (/^sig|^hit|^catch/.test(e.type) && e.slot === 0) seen.push([e.type, e.id || e.e?.s || '', e.why || '', G.sim.tick]); return e0.call(this, e, s); };
    window.move = (id, aim, power, wait, to) => {
      stand(0, 2); call(null); const p = G.you.p; S.setPlayer(G.sim, 0, { sig: id, height: id === 'anchor' ? 0.85 : 1.68 }); p.meter = 1; aimAt(...aim); seen.length = 0;
      G.press({ code: 'KeyR' }); go(.05); G.unpress({ code: 'KeyR' }); const on = p.sigOn;
      wind(power, aim); letgo(); go(.12 + wait); aimAt.quick(...to);
      const b = G.you.b, v0 = Math.hypot(b.vx, b.vy, b.vz), y0 = b.y; G.press({ code: 'KeyR' }); go(1 / 60); G.unpress({ code: 'KeyR' });
      return { ready: on, before: +v0.toFixed(2), after: +Math.hypot(b.vx, b.vy, b.vz).toFixed(2), jumped: +Math.hypot(b.y - y0).toFixed(2), sig: b.sig };
    };
    aimAt.quick = (x, y, z) => { const c = G.R.cam.position; G.yaw = Math.atan2(x - c.x, z - c.z); G.pitch = Math.atan2(y - c.y, Math.hypot(x - c.x, z - c.z)); };
  })()`);
  const inside = `(() => { const b = game.you.b, h = game.phys.near(b.x, b.y, b.z, game.sim.t, 'crew'); return { gap: +((h.d - b.r) * 1000).toFixed(1), at: [b.x, b.y, b.z].map((v) => +v.toFixed(2)), st: game.you.st }; })()`;
  for (const [id, aim, pw, wait, to] of [
    ['portal', [-1.6, 4, -9], 0.6, 0.25, [2.5, 2.6, -9]],
    ['anchor', [-1.6, 4, -9], 0.6, 0.35, [-1.6, 4, -9]],
  ]) {
    log(
      id +
        ' ' +
        JSON.stringify(await page.eval(`move('${id}', ${JSON.stringify(aim)}, ${pw}, ${wait}, ${JSON.stringify(to)})`)),
    );
    await shot(id + '-1');
    await page.eval(`go(.25)`);
    log(' then ' + JSON.stringify(await page.eval(inside)));
    await shot(id + '-2');
    await page.eval(`go(2.6)`);
    log(' end ' + JSON.stringify(await page.eval(inside)) + ' ' + JSON.stringify(await page.eval(`seen`)));
  }
  log('errors ' + JSON.stringify(page.errors));
};
