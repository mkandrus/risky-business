// Our two dogs through the cameras the originals were photographed with, so the pictures can lie one above the other. ONLY=ichi for one
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(
    `(async () => { await game.travel('snowhouse'); await loaded(60000); game.persist = () => {}; if (!game.you.data) game.you.equip(game.save.balls.at(-1)); run(.5); })()`,
  );
  log(
    await page.eval(`(async () => {
    const { DogBody, dogsReady } = await import('/js/dogs/body.js'); if (!(await dogsReady)) return 'no dogs';
    const G = game, S = document.createElement('style'); S.textContent = '#ui,#hud,#pops,body>div{visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(S);
    const p = G.you.a.pos.clone(); for (const k of G.kids) k.a.pos.set(p.x - 9, p.y, p.z + 2); run(.3); for (const k of G.kids) k.a.root.visible = false;
    window.dogs = ['ichi', 'luna'].map((id) => { const d = new DogBody(id); G.R.scene.add(d.root); d.floor = (a, b, c) => G.phys.ground(a, b + .5, c, G.phys.now, 'crew'); return d; });
    for (const c of document.querySelectorAll('canvas')) if (c !== G.R.r.domElement) c.style.setProperty('visibility', 'hidden', 'important'); G.R.tfx?.cut?.stop?.();
    const f = G.R.cam, L = (await import('/js/render.js')).G?.sun?.value || { x: 1, z: 1 }, sun = Math.atan2(L.x, L.z), X = ${process.env.X || 26}, Z = ${process.env.Z || 8.7}; G.frame = () => {}; const draw = G.R.render; G.R.render = () => {};
    window.snap = (i, a, D, y, up, fov) => { const d = dogs[i], w = d.yaw + a; dogs.forEach((q) => (q.root.visible = q === d)); f.position.set(d.pos.x + Math.sin(w) * D, d.pos.y + y + up, d.pos.z + Math.cos(w) * D); f.lookAt(d.pos.x, d.pos.y + y, d.pos.z); G.R.lens.fov = fov; G.R.lens.fish = 0; f.updateMatrixWorld(true); draw.call(G.R, 0, { position: d.pos }); };
    // the lowest point of each paw over the ground, and of everything else, in millimetres
    window.low = (i) => { const d = dogs[i], m = d.mesh, g = m.geometry, V = d.pos.clone(), J = g.attributes.skinIndex, K = g.attributes.skinWeight, B = m.skeleton.bones, o = { rest: 1e9 }; d.root.updateMatrixWorld(true);
      for (let k = 0; k < J.count; k++) { let b = 0; for (let q = 1; q < 4; q++) if (K.getComponent(k, q) > K.getComponent(k, b)) b = q; const n = B[J.getComponent(k, b)].name, key = /^[FH][LR]d/.test(n) ? n : 'rest'; m.getVertexPosition(k, V); V.applyMatrix4(m.matrixWorld); if (!(V.y < 9)) { o['broken ' + n] = 0; continue; } const h = (V.y - d.floor(V.x, d.pos.y, V.z)) * 1e3; if (!(h > o[key])) o[key] = h; }
      return Object.entries(o).map(([k, v]) => k + ' ' + Math.round(v)).join(', '); };
    window.stand = (i, v = 0, pose = 'stand', x = {}, ph = -1) => { const d = dogs[i], T = 2.5, yaw = sun - 0.95; d.pose = pose; d.extra = x; d.v = v; d.ph = 0; d.place(X - Math.sin(yaw) * v * T, p.y, Z - Math.cos(yaw) * v * T, yaw); for (let t = 0; t < T; t += 1 / 60) { d.pos.x += Math.sin(yaw) * v / 60; d.pos.z += Math.cos(yaw) * v / 60; d.pos.y = d.floor(d.pos.x, p.y, d.pos.z); d.blink = 1; d.update(1 / 60); if (ph >= 0 && t > T - .6 && Math.abs(((d.ph - ph + 1.5) % 1) - .5) < .5 / 60 / d.T + .001) break; } };
    return dogs.map((d) => d.mesh.geometry.index.count / 3).join(' and ') + ' triangles, sun ' + JSON.stringify(L) + ' ' + p.y + ' ' + dogs[0].floor(X, p.y, Z); })()`),
  );
  if (process.env.WIDE) await page.eval('stand(0); snap(0, .8, 7, .5, 2.5, 50)'), await shot('wide');
  const D = 2.4;
  for (const i of [0, 1]) {
    if (process.env.ONLY && (process.env.ONLY === 'ichi') !== !i) continue;
    const h = i ? 0.24 : 0.2,
      pic = async (n, js) => {
        await page.eval(js);
        await shot(`n-${i}-${n}`);
        if (!/^(threeq|front|back|face)$/.test(n)) log(i ? 'luna' : 'ichi', n, await page.eval(`low(${i})`));
      };
    if (process.env.STRIP) {
      for (let k = 0; k < 8; k++) await pic('s' + k, `stand(${i}, ${process.env.STRIP}, 'stand', {}, ${k / 8}); snap(${i}, 1.57, ${D}, ${h}, .12, 17)`);
      continue;
    }
    await page.eval(`stand(${i})`);
    for (const [n, a] of [
      ['side', 1.57],
      ['threeq', 0.7],
      ['front', 0.05],
      ['back', 2.5],
    ])
      await pic(n, `snap(${i}, ${a}, ${D}, ${h}, .12, 17)`);
    await pic('face', `snap(${i}, .6, 1.4, ${i ? 0.36 : 0.38}, .06, 17)`);
    for (const p of ['sit', 'lie', 'bow', 'belly'])
      await pic(p, `stand(${i}, 0, '${p}'); snap(${i}, .9, ${D}, ${h - 0.04}, .3, 17)`);
    await pic('run', `stand(${i}, 5, 'stand', {}, .31); snap(${i}, 1.57, ${D}, ${h}, .12, 17)`);
  }
};
