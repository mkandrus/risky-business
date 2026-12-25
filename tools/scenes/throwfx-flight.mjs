// One called shot from the hand to the catch, a picture every few ticks. Then a miss and a fumble.
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  // CALL='mural' or 'ledge,mural' or '' for none. STEP: ticks between pictures
  const call = (process.env.CALL ?? 'mural').split(',').filter(Boolean),
    step = +(process.env.STEP || 6);
  const r =
    await page.eval(`(() => { stand(${process.env.AT || '0, 1'}); call(${call.length ? JSON.stringify(call) : 'null'}); go(.2);
    const c = game.call; const v = fire(c); game.yaw = Math.atan2(game.you.b.vx, game.you.b.vz); game.pitch = .05;
    ${process.env.TIER ? `game.tfx.show.t[0].tier = ${+process.env.TIER}; if (${+process.env.TIER} > 1) game.tfx.cut.eyes(game.you, game.tfx.show.t[0].first, game.tfx.show.t[0].nrm, game.tfx.show.t[0].has, ${+process.env.TIER}, 'x');` : ''}
    game.yaw += ${process.env.TURN || 0}; game.you.p.yaw = game.you.a.yaw = game.yaw; game.R.render(1/60, game.focusBall); return v })()`);
  log('risk ' + r);
  if (r === 'none') return;
  for (let i = 0; i < 26; i++) {
    const s = await page.eval(`(() => { const k = game.you, f = game.tfx.flight; let caught = 0;
      go(${step} / 60, () => { if (k.st !== 'fly') return; const m = f.plan; game.keys = {};
        if (m.on && Math.hypot(m.x - k.p.x, m.z - k.p.z) > .25 ) { const w = Math.atan2(m.x - k.p.x, m.z - k.p.z) - game.yaw; game.keys = { KeyW: Math.cos(w) > .38 ? 1 : 0, KeyS: Math.cos(w) < -.38 ? 1 : 0, KeyA: Math.sin(w) > .38 ? 1 : 0, KeyD: Math.sin(w) < -.38 ? 1 : 0 }; }
        if (f.hot && m.in <= 0.02) { game.press({ code: 'Act' }); game.unpress({ code: 'Act' }); caught = 1; } });
      game.keys = {};
      return { st: k.st, n: k.b.n, tier: game.tfx.show.t[0].tier, in: +f.plan.in.toFixed(2), t: +f.plan.t.toFixed(2), on: f.plan.on, caught } })()`);
    log(i + ' ' + JSON.stringify(s));
    await shot('f' + String(i).padStart(2, '0'));
    if (s.st !== 'fly' && (globalThis.done = (globalThis.done || 0) + 1) > 3) break;
  }
};
