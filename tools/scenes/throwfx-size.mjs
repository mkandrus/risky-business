// How big the ball in the air is drawn: never under 13 pixels, its own size in the hand and just before a catch, never inside a wall.
// Measures every frame of a few throws, also one by somebody far away, and takes two pictures: before a pale wall and a dark blue one.
//   R=0.045 the size of the ball, if this branch does not have the small one yet    PHONE=1 only the upright phone
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log, size }) => {
  await setup(page);
  await page.eval(`(() => {
    const G = game, F = G.tfx, R = ${+process.env.R || 0};
    const V = G.you.ball.position.clone();
    game.juno.a.pos.set(-4, 0, -2.5); game.teo.a.pos.set(4.5, 0, -2.5);
    window.small = () => { if (R) for (const k of G.kids) if (k.b) k.b.r = k.b.r0 = R; };
    window.log0 = () => (window.seen = { least: 1e9, own: 1e9, deep: 0, jump: 0, shrink: 0, n: 0, rim: 0, end: null });
    let last = null;
    window.look = (k = G.you) => {
      const S = window.seen;
      if (k.st !== 'fly') { if (last && !S.end) S.end = last; last = null; return; }
      const p = k.ball.position, far = p.distanceTo(G.R.cam.position), px = (r) => (2 * r) / (far * F.px) * F.s, big = k.ball.scale.x,
        v = G.session.view(k.slot), h = G.phys.near(p.x, p.y, p.z, G.phys.now, 'view'), body = Math.hypot(p.x - k.p.x, p.y - k.p.y - 1, p.z - k.p.z);
      S.n++; S.deep = Math.max(S.deep, big - h.d);
      if (body > 1.9) { S.least = Math.min(S.least, px(big)); S.own = Math.min(S.own, px(k.b.r)); }
      if (F.sig.rims?.[k.slot]?.visible) S.rim++;
      if (last) { S.shrink = Math.max(S.shrink, Math.abs(px(big) - last.px)); }
      last = { px: +px(big).toFixed(1), 'times its own size': +(big / k.b.r).toFixed(2), 'from the hand': +p.distanceTo(k.a.hand).toFixed(2) };
      S.jump = Math.max(S.jump, Math.hypot(p.x - v.bx, p.y - v.by, p.z - v.bz) * (k.tt > .4 ? 1 : 0));
    };
    window.tell = () => { const o = { ...window.seen }; for (const q in o) if (typeof o[q] === 'number') o[q] = +o[q].toFixed(3); return o; };
  })()`);
  // from, at, power
  const go = async (n, at, power, stop) => {
    await page.eval(`(() => { stand(0, 1); game.call = game.you.call = null; aimAt(${at}); wind(${power}, [${at}]); small(); log0(); letgo();
      let i = 0; const k = game.you; while (k.st !== 'fly' && i++ < 40) go(1 / 60); small();
      i = 0; while (${stop} && i++ < 200) go(1 / 60, () => look()); })()`);
    await page.eval('game.R.render(0, game.focusBall)');
    log(`${n} so far`, JSON.stringify(await page.eval('tell()')));
    await shot(n);
    await page.eval(`go(4, () => { look(); const f = game.tfx.flight.plan; if (game.you.st === 'fly' && f.in >= 0 && f.in <= .03) { game.press({ code: 'Act' }); game.unpress({ code: 'Act' }); } })`); // prettier-ignore
    log(n, JSON.stringify(await page.eval('tell()')), await page.eval('game.you.st'));
  };
  const all = async (p) => {
    await go(p + 'pale', [-1.2, 6.2, -9], 0.75, 'k.st === "fly" && !k.b.n');
    await go(p + 'blue', [6.6, 3.4, -9], 0.75, 'k.st === "fly" && !k.b.n');
    await go(p + 'cat', [-1.5, 2.2, -9], 0.6, 'k.st === "fly" && !(k.b.n && k.b.tt > .75)');
  };
  if (!process.env.PHONE) {
    await all('size-');
    // the very moment of tools/scenes/ui-quiet.mjs
    await page.eval(`(() => { stand(0, 1); game.yaw = Math.PI - .2; game.pitch = .03; go(1); log0(); call(['mural']); fire({ hits: ['mural'] }); small(); go(.55, () => { small(); look(); }); game.R.render(0, game.focusBall); })()`); // prettier-ignore
    log('now-3', JSON.stringify(await page.eval('tell()')));
    await shot('now-3');
    await page.eval('go(4)');
    // somebody else, far away
    await page.eval(`(() => { log0(); const k = game.juno; k.a.pos.set(-4, 0, -6); stand(0, 8); go(1); })()`);
  }
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await page.eval(`dispatchEvent(new Event('resize')); go(.2)`);
  await all('phone-');
  await page.send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false }); // prettier-ignore
};
