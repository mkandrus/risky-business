// The two dogs beside one of our people: standing, running, with a ball in the mouth.   TOWN=snowhouse for the snow
export default async ({ page, shot, log, only }) => {
  await page.play();
  const town = process.env.TOWN || 'snowhouse';
  if (town !== 'valparaiso')
    await page.eval(
      `(async () => { await game.travel('${town}'); await loaded(60000); game.persist = () => {}; if (!game.you.data) game.you.equip(game.save.balls.at(-1)); run(.5); })()`,
    );
  log(
    await page.eval(`(async () => {
    const { DogBody, dogsReady } = await import('/js/dogs/body.js'); if (!(await dogsReady)) return 'no dogs';
    const G = game, S = document.createElement('style'); S.textContent = '#ui,#hud,#pops,body>div{visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(S);
    window.dogs = ['ichi', 'luna'].map((id) => new DogBody(id)); for (const d of dogs) G.R.scene.add(d.root);
    // into the sun, and the third one out of the picture
    // in the snow house: the yard, everything turned so that the sun comes over the shoulder of the camera
    let turn = 0;
    if ('${town}' === 'snowhouse') {
      const L = (await import('/js/render.js')).G.sun.value, a = G.you.a, y = G.phys.ground(26, a.pos.y + .5, 8.7, G.phys.now, 'crew'); turn = Math.atan2(L.x, L.z) - .85;
      for (const k of G.kids) if (k !== G.you) k.a.root.visible = false, k.a.pos.set(26, y, 40);
      a.pos.set(26, y, 8.7); run(.8); a.root.rotation.y = a.yaw = turn + .5; a.root.updateMatrixWorld(true);
    }
    const p = G.you.a.pos, f = G.R.cam;
    // a camera of my own: the person at the origin of a small stage, looking the way the light likes
    const spot = (x, z) => [p.x + x * Math.cos(turn) + z * Math.sin(turn), p.z + z * Math.cos(turn) - x * Math.sin(turn)];
    window.stage = (o) => { const a = (o.yaw ?? .6) + turn, D = o.dist ?? 3, [x, z] = spot(o.x || 0, o.z || 0), y = p.y + (o.y ?? .55); f.position.set(x + Math.sin(a) * D, y + (o.up ?? .5), z + Math.cos(a) * D); f.lookAt(x, y, z); G.R.lens.fov = o.fov ?? 34; G.R.lens.fish = 0; f.updateMatrixWorld(true); };
    window.still = true; G.frame = () => {}; const draw = G.R.render;
    window.snap = (o) => { stage(o); draw.call(G.R, 0, { position: p }); };
    G.R.render = () => {};
    window.at = (i, x, z, yaw, o = {}) => { const d = dogs[i]; d.floor = (a, b, c) => G.phys.ground(a, b + .5, c, G.phys.now, 'crew'); const [X, Z] = spot(x, z); yaw += turn; d.pose = o.pose || 'stand'; d.extra = o.extra || {}; d.v = o.v || 0; d.look = o.look || null;
      const run = o.v ? 1.4 : 0, T = o.t || 1.4; let sx = X - Math.sin(yaw) * (o.v || 0) * T, sz = Z - Math.cos(yaw) * (o.v || 0) * T; d.place(sx, p.y, sz, yaw); for (let t = 0; t < T - 1e-6; t += 1 / 60) { d.pos.x += Math.sin(yaw) * d.v / 60; d.pos.z += Math.cos(yaw) * d.v / 60; d.pos.y = d.floor(d.pos.x, p.y, d.pos.z); d.blink = 1; d.update(1 / 60); } };
    window.hold = (i, on) => { const d = dogs[i], b = d.ball ||= (() => { const m = new (G.you.ball.constructor)(G.R, G.you.data); m.visible = true; G.R.scene.add(m); return m; })(); b.visible = on; b.position.y = -99; if (on) { d.headPoint(...d.c.bite, b.position.set(0, 0, 0)); b.scale.setScalar(G.you.b.r || .045); } };
    return JSON.stringify({ r: G.you.b.r, tris: dogs.map((d) => d.mesh.geometry.index.count / 3), head: dogs.map((d) => d.headPoint(0, 0, 0).toArray().map((v) => +v.toFixed(2))) }); })()`),
  );
  const pic = async (n, js) => {
    if (only && !only.includes(n)) return;
    await page.eval(`(() => { ${js} })()`);
    await shot(`${town}-${n}`);
  };
  await pic('stand', `at(0, .75, .3, .9, { extra: { ear: .3 } }); at(1, -.75, .45, .2); snap({ dist: 4.4, y: .82 })`);
  await pic('stand-close', `snap({ dist: 1.9, y: .3, x: .1, z: .5, up: .35 })`);
  await pic(
    'faces',
    `at(0, .35, .6, .75, { extra: { jaw: .5, tongue: .7 } }); at(1, -.25, .7, .45); snap({ dist: 1.35, y: .38, x: .05, z: .7, up: .12, fov: 32 })`,
  );
  await pic(
    'run',
    `at(0, .7, .9, 1.9, { v: 5.2, t: 1.42 }); at(1, -.7, 1, 1.9, { v: 3.4, t: 1.3 }); snap({ dist: 3.2, y: .45, z: .6 })`,
  );
  await pic(
    'run2',
    `at(0, .7, .9, 1.9, { v: 5.2, t: 1.55 }); at(1, -.7, 1, 1.9, { v: 1.9, t: 1.3 }); snap({ dist: 3.2, y: .45, z: .6 })`,
  );
  await pic(
    'ball',
    `at(0, .6, .7, .9, { extra: { jaw: .75, ear: .5, tail: .6 } }); at(1, -.5, .8, .3, { extra: { jaw: .75 } }); hold(0, 1); hold(1, 1); snap({ dist: 2, y: .33, z: .6, up: .3 })`,
  );
  await pic(
    'poses',
    `hold(0, 0); hold(1, 0); at(0, .6, .7, .9, { pose: 'sit' }); at(1, -.6, .8, .3, { pose: 'bow' }); snap({ dist: 2.4, y: .33, z: .6 })`,
  );
  await pic(
    'poses2',
    `at(0, .6, .7, .9, { pose: 'lie' }); at(1, -.6, .8, .9, { pose: 'belly' }); snap({ dist: 2.4, y: .33, z: .6 })`,
  );
};
