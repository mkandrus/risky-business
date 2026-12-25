// The dogs in the game itself: at home, after a loose ball, petted, out of the line, and lying down in HORSE. TIME: what a picture costs
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  await page.eval(
    `(async () => { await game.travel('snowhouse'); await loaded(60000); game.persist = () => {}; if (!game.you.data) game.you.equip(game.save.balls.at(-1)); window.still = false; run(.5); window.still = true; })()`,
  );
  // the page's own helpers hold on to the game of the first town
  await page.eval(`(() => { const G = game, f = Object.getPrototypeOf(G).frame; G.frame = function (dt) { if (!window.still) f.call(this, dt); };
    window.D = () => G.sim.dogs; window.say = () => D().map((d) => ({ act: d.act, x: +d.x.toFixed(1), z: +d.z.toFixed(1), v: +d.v.toFixed(1) }));
    window.step = (s, each) => { window.still = false; for (let i = 0; i < s * 60; i++) { G.frame(1 / 60); each?.(i); } window.still = true; };
    window.me = (x, z, yaw) => { const k = G.you; G.keys = {}; k.a.pos.set(x, G.phys.ground(x, 3, z, 0, 'crew'), z); G.session.cut?.(0); G.yaw = yaw; G.pitch = -.12; k.a.yaw = k.a.face = yaw; G.rig?.snap?.(); step(.3); };
    // beside a dog, with the dog in the picture
    window.beside = (i, far = 1) => { const d = D()[i]; for (let q = 0; q < 24; q++) { const a = q * .26 + 2.2, x = d.x + Math.sin(a) * far, z = d.z + Math.cos(a) * far; if (G.sim.yard.at(x, z) >= 0) { me(x, z, a + Math.PI); return; } } }; })()`);
  await page.eval(
    `new Promise((r) => { const t = setInterval(() => game.dogs.list.length && (clearInterval(t), r()), 50); setTimeout(() => (clearInterval(t), r()), 8000); })`,
  );
  log(
    'awake',
    JSON.stringify(await page.eval(`({ bodies: game.dogs.list.length, places: game.sim.yard?.n, dogs: say() })`)),
  );
  await page.eval(`beside(0, 3.2)`);
  await shot('1-home');
  // a ball of mine lies about
  await page.eval(`(() => { const G = game, k = G.you, d = D()[0]; k.p.wind = 0; d.wind = 1; d.act = 0; beside(0, 3); G.sim.balls[0].mode = 3; k.st = 'loose'; const b = G.sim.balls[0]; let a = 0; for (; a < 6.2; a += .3) if (G.sim.yard.close(d.x + Math.sin(a) * 4, d.z + Math.cos(a) * 4, .3) >= 0 && G.sim.yard.close(d.x + Math.sin(a) * 2, d.z + Math.cos(a) * 2, .3) >= 0) break;
    Object.assign(b, { x: d.x + Math.sin(a) * 4, y: d.y + .3, z: d.z + Math.cos(a) * 4, vx: 0, vy: 0, vz: 0, tossed: 0, wet: 0 }); G.yaw = Math.atan2(b.x - k.p.x, b.z - k.p.z); step(.55); })()`);
  log('loose ball', JSON.stringify(await page.eval(`({ st: game.you.st, dogs: say() })`)));
  await shot('2-chase');
  await page.eval(`step(1.3)`);
  log(
    'a moment later',
    JSON.stringify(await page.eval(`({ st: game.you.st, mode: game.sim.balls[0].mode, dogs: say() })`)),
  );
  await shot('3-found');
  // petting, with the key itself
  for (const [i, n] of [
    [0, 'ichi'],
    [1, 'luna'],
  ]) {
    await page.eval(`(() => { const G = game; stand0(); beside(${i}, .85); D()[${i}].act = 0; D()[${i}].v = 0; D()[${i}].dur = 9; step(.1); })()`.replace('stand0();', `const k = G.you; k.st = 'hand'; k.a.hold = 1; G.sim.balls[0].mode = 1;`)); // prettier-ignore
    const hand = await page.eval(`(() => { const h = game.dogs.hand; game.press({ code: 'KeyE' }); game.keys.KeyE = 1; step(${i ? 1.2 : 2.6}); return { hand: h, dogs: say(), match: !!game.match, hint: document.getElementById('hint')?.textContent }; })()`); // prettier-ignore
    log(n, JSON.stringify(hand));
    await shot(`4-pet-${n}`);
    await page.eval(`(() => { game.keys.KeyE = 0; game.unpress({ code: 'KeyE' }); step(.8); })()`);
    log(n + ' let go', JSON.stringify(await page.eval('say()')));
  }
  // what they cost
  log(
    'cost',
    JSON.stringify(
      await page.eval(`(() => { const G = game, t = (f) => { const l = []; for (let i = 0; i < 200; i++) { const a = performance.now(); f(); l.push(performance.now() - a); } return +l.sort((a, b) => a - b)[100].toFixed(3); };
    return { 'drawing both, ms a picture': t(() => G.dogs.update(1 / 60)) }; })()`),
    ),
  );
  await page.eval(`(() => { game.startMatch([game.juno]); step(9); })()`);
  log('HORSE', JSON.stringify(await page.eval(`({ match: !!game.match, rest: D().map((d) => d.rest), dogs: say() })`)));
  await page.eval(
    `(() => { const d = D()[0], c = game.R.cam; window.still = true; const p = c.position; p.set(d.x + 1.6, d.y + 1.1, d.z + 2); c.lookAt(d.x, d.y + .2, d.z); game.R.render(0, game.focusBall); })()`,
  );
  await shot('5-horse');
};
