// The ball in a hand and in the air at its real size, and the path each ability makes (drawn as dots, seen from above and behind).
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(`(async () => {
    window.requestAnimationFrame = () => 0; // the game's own loop stops here, so what we draw stays on screen
    game.ui.say = () => {}; document.querySelector('#sub')?.remove();
    window.P = await import('/js/sim/preview.js'); window.X = await import('/js/sim/throw.js'); window.A = await import('/js/sim/abilities.js');
    const G = game, k = G.you, V = k.a.pos.constructor;
    window.stand = (x, z, yaw) => { G.yaw = yaw; k.a.pos.set(x, 0, z); k.st = 'hand'; k.a.hold = 1; k.call = G.call = null; G.keys = {}; run(.6); };
    window.eye = (p, q, fov = 50) => { const R = G.R; R.cam.position.set(...p); R.cam.lookAt(new V(...q)); R.setLens(fov, 0); for (const c of G.kids) c.ball.visible && c.ball.frame(0, R.cam, R.H); R.render(0, G.focusBall); };
    window.path = (id, lvl, aim, power, lob, press) => { const s = { ...G.sim.balls[0], kind: A.abilityIndex(id), lvl }; const g = P.preview(G.phys, { ball: s, hand: X.handOf(k.p, G.yaw), aim, power, lob, t: G.phys.now, bounces: 5, time: 3, p: k.p, press }); G.world.setDots(g.points.filter((q, i) => i % 2 === 0).map((q) => [q[0], q[1], q[2]]).concat(g.hits.map((h) => [h.x + h.n[0] * .05, h.y + h.n[1] * .05, h.z + h.n[2] * .05, 1])), '#ffffff', .07); return { bounces: g.hits.length, miss: +(g.miss * 100).toFixed(2), short: g.short }; };
  })()`);
  await page.eval(`stand(0, 0, Math.PI - .1); (() => { const p = game.you.a.pos, h = game.you.a.hand; const y = game.you.a.yaw; eye([p.x + Math.sin(y - .5) * 1.7, 1.6, p.z + Math.cos(y - .5) * 1.7], [p.x, 1.25, p.z], 45) })()`);
  await shot('ball-hand');
  log('r in hand ' + (await page.eval(`JSON.stringify([game.you.b.r, game.you.ball.scale.x])`)));
  await page.eval(`(() => { stand(0, 0, Math.PI - .1); game.press({ code: 'Act' }); run(.5); game.unpress({ code: 'Act' }); run(.25); const b = game.sim.balls[0]; eye([b.x + 1.6, b.y + .5, b.z + 3.2], [b.x, b.y, b.z], 40) })()`);
  await shot('ball-fly');
  await page.eval(`(() => { const c = game.place.col.find((c) => c.t === 'cup' && c.s === 'trash'), b = game.sim.balls[0]; Object.assign(b, { x: c.c[0], y: c.c[1] + c.h + .5, z: c.c[2], vx: 0, vy: 0, vz: 0 }); run(1.2); window.binned = [b.x - c.c[0], b.y - c.c[1], b.z - c.c[2], c.r, c.h]; eye([c.c[0] + .05, c.c[1] + c.h + 1.5, c.c[2] + .3], [c.c[0], c.c[1] + c.h * .5, c.c[2]], 45) })()`);
  log('in the bin ' + (await page.eval(`JSON.stringify(window.binned)`)));
  await shot('ball-bin');
  // for real: throw with the button, then press Q in the air
  for (const id of ['hop', 'slam', 'feather', 'sticky'])
    log('Q with ' + id + ': ' + (await page.eval(`(() => { const G = game, got = [], was = G.sim.emit; G.sim.emit = function (p, t, o) { if (t === 'ability' || t === 'throw') got.push(t + ' ' + (o?.what || '')); return was.call(this, p, t, o); };
      stand(0, 1, Math.PI - .1); G.sim.give(0, { ...G.you.spec(), kind: A.abilityIndex('${id}'), lvl: 1 }); run(.1); G.press({ code: 'Act' }); run(.5); G.unpress({ code: 'Act' }); run('${id}' === 'sticky' ? .95 : .4); G.keys.KeyQ = 1; run(.3); G.keys.KeyQ = 0; run(1); G.sim.emit = was; return got.join(', ') })()`)));
  await page.eval(`for (const k of game.kids) if (k !== game.you) k.a.root.visible = k.ball.visible = false`);
  // [ability, level, what the button does, aim, power, lob]
  const M = { x: 0.9, y: 2.6, z: -7 };
  for (const [id, lvl, press, aim = M, pw = 0.6, lob = 0] of [
    ['none', 0],
    ['boomerang', 1, null, { x: 4, y: 2.6, z: -7 }],
    ['sticky', 1],
    ['feather', 1, '(i, b) => b.n > 0 && b.vy < 0'],
    ['comet', 1],
    ['slam', 1, '(i) => i > 26', { x: 0.9, y: 0.1, z: -5 }, 0.5, 1],
    ['hop', 1, '(i, b) => !b.n && b.y < .8 && b.vy < 0', { x: 0.9, y: 0.1, z: -5 }, 0.5, 1],
    ['mirror', 1],
  ]) {
    const r = await page.eval(`(() => { stand(0, 0, Math.PI - .1); const r = path('${id}', ${lvl}, ${JSON.stringify(aim)}, ${pw}, ${lob}, ${press || 'null'}); document.querySelector('#stamp').innerHTML = ''; eye([-7.5, 3, 0.4], [0.5, 1.9, -3], 58); return JSON.stringify(r) })()`);
    log(id + ' ' + r);
    await shot('ball-' + id);
  }
};
