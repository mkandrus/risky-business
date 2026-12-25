// A dog with a ball in its mouth: from the side and through the game's own camera, each dog, small and big balls, and how it gives it back
//   LOOK_FIRST=1 node tools/look.mjs tools/scenes/dogs-carry.mjs --out previews/run/dogs
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  await page.eval(
    `(async () => { await game.travel('snowhouse'); await loaded(60000); game.persist = () => {}; if (!game.you.data) game.you.equip(game.save.balls.at(-1)); window.still = false; run(.5); window.still = true; })()`,
  );
  await page.eval(`(() => { const G = game, f = Object.getPrototypeOf(G).frame; G.frame = function (dt) { if (!window.still) f.call(this, dt); };
    window.D = () => G.sim.dogs;
    window.step = (s, each) => { window.still = false; for (let i = 0; i < s * 60; i++) { G.frame(1 / 60); if (each?.(i)) break; } window.still = true; };
    window.me = (x, z, yaw) => { const k = G.you; G.keys = {}; k.a.pos.set(x, G.phys.ground(x, 3, z, 0, 'crew'), z); G.session.cut?.(0); G.yaw = yaw; G.pitch = -.12; k.a.yaw = k.a.face = yaw; G.rig?.snap?.(); step(.2); };
    // dog i is here, the other one lies far away, the ball in front of its nose, and me some way off
    window.lay = (i, r, far = 4) => { const Y = G.sim.yard, d = D()[i], o = D()[1 - i], b = G.sim.balls[0], k = G.you, at = (d, x, z) => { const n = Y.close(x, z, 3); Object.assign(d, { x: Y.x[n], y: Y.y[n], z: Y.z[n], v: 0, act: 3, actT: 0, dur: 60, wind: 1, bored: 0, trust: 1, wary: 0, ball: 0, held: 0 }); };
      at(o, 36, 18); o.bored = 99; at(d, 25, 9); d.act = 0; d.dur = 0; d.yaw = 1.5; b.mode = 1; k.st = 'hand'; me(25 + far, 11 + (far > 3 ? 1 : 0), -2.6);
      b.mode = 3; k.st = 'loose'; if (r) { b.r = r; k.ball.scale.setScalar(r); }
      Object.assign(b, { x: d.x + 1.2, y: d.y + b.r, z: d.z, vx: 0, vy: 0, vz: 0, tossed: 0, wet: 0, sig: 0 }); };
    window.cam = (i, a, far = .9, up = .25) => { const q = G.dogs.list[i].body, h = q.headPoint(0, 0, .06), c = G.R.cam, s = q.yaw + a; c.position.set(h.x + Math.sin(s) * far, h.y + up, h.z + Math.cos(s) * far); c.lookAt(h.x, h.y - .04, h.z); c.updateMatrixWorld(); G.R.render(0, G.focusBall); };
    window.size = (r) => { G.you.b.r = r; G.sim.balls[0].r = r; G.you.ball.scale.setScalar(r); }; window.told = (i) => { const d = D()[i], b = G.dogs.list[i].body; return { act: d.act, ball: d.ball, held: +d.held.toFixed(2), v: +d.v.toFixed(2), st: G.you.st, hand: G.dogs.hand, hint: document.getElementById('hint')?.textContent, r: +G.you.ball.scale.x.toFixed(3), fromSim: +G.you.ball.position.distanceTo(G.sim.balls[0]).toFixed(3) }; }; })()`);
  await page.eval(
    `new Promise((r) => { const t = setInterval(() => game.dogs.list.length && (clearInterval(t), r()), 50); setTimeout(() => (clearInterval(t), r()), 8000); })`,
  );
  await page.eval(
    `document.querySelectorAll('style').forEach((s) => (s.textContent = s.textContent.replace('#hint,', ''))); 1`,
  );
  for (const [i, n] of [
    [0, 'ichi'],
    [1, 'luna'],
  ]) {
    await page.eval(
      `lay(${i}); step(8, () => D()[${i}].ball); step(1.1, () => { const d = D()[${i}], p = game.you.a.pos; game.yaw = Math.atan2(d.x - p.x, d.z - p.z) + .12; game.pitch = -.2; })`,
    );
    log(n, JSON.stringify(await page.eval(`told(${i})`)));
    await shot(`c-${n}-game`);
    await page.eval(`cam(${i}, 1.57)`);
    await shot(`c-${n}-side`);
    await page.eval(`cam(${i}, .5, .8, .15)`);
    await shot(`c-${n}-front`);
    for (const r of [0.033, 0.064]) {
      await page.eval(
        `lay(${i}, ${r}); step(8, () => D()[${i}].ball); size(${r}); step(.8, () => size(${r})); cam(${i}, 1.2, .7, .12)`,
      );
      log(n, r, JSON.stringify(await page.eval(`told(${i})`)));
      await shot(`c-${n}-${r}`);
    }
    await page.eval(
      `lay(${i}); step(8, () => D()[${i}].ball); step(11, () => D()[${i}].v < .05 && D()[${i}].held > 1.5); step(.4); cam(${i}, .9, 1.3, .3)`,
    );
    log(n, 'stands', JSON.stringify(await page.eval(`told(${i})`)));
    await shot(`c-${n}-stands`);
    // asked for, with the key itself, and how far the drawn ball moves in one picture meanwhile
    log(
      n + ' asked',
      JSON.stringify(
        await page.eval(`(() => { lay(${i}, .045, 6); const g = game, p = g.you.ball.position, l = p.clone(); step(1 / 60); l.copy(p); let most = 0, at = '', slide = 0, off = null, was = null;
          const each = () => { const m = l.distanceTo(p); if (m > most) (most = m), (at = g.you.st + ' ' + D()[${i}].held.toFixed(2)); l.copy(p);
            if (D()[${i}].held > .4) { const b = g.dogs.list[${i}].body, q = b.headPoint(0, 0, 0).distanceTo(p); if (was !== null) slide = Math.max(slide, Math.abs(q - was)); was = q; } };
          step(8, () => (each(), D()[${i}].held > 1)); const hand = g.dogs.hand; g.press({ code: 'KeyE' }); g.keys.KeyE = 1; let t = 0; step(6, () => (each(), t++, g.you.st === 'hand')); g.keys.KeyE = 0; g.unpress({ code: 'KeyE' });
          return { hand, 'seconds until it is in the hand': +(t / 60).toFixed(2), 'most in one picture, m': +most.toFixed(3), at, 'slides in the mouth, m': +slide.toFixed(4), st: g.you.st }; })()`),
      ),
    );
  }
  log('errors', JSON.stringify(await page.eval('window.errs || []')));
};
