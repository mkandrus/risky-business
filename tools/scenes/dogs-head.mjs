// A dog's head from close by, in the sun and in the shade of the yard: DOG=1 Luna, 0 Ichi. And once from where the player stands
export default async ({ page, shot, only }) => {
  await page.play();
  await page.eval(
    `(async () => { await game.travel('snowhouse'); await loaded(60000); game.persist = () => {}; run(.3); })()`,
  );
  await page.eval(`(async () => {
    const { DogBody, dogsReady } = await import('/js/dogs/body.js'); await dogsReady;
    const G = game, S = document.createElement('style'); S.textContent = '#ui,#hud,#pops,body>div{visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(S);
    for (const c of document.querySelectorAll('canvas')) if (c !== G.R.r.domElement) c.style.setProperty('visibility', 'hidden', 'important'); G.R.tfx?.cut?.stop?.();
    const p = G.you.a.pos.clone(); for (const k of G.kids) k.a.pos.set(p.x - 9, p.y, p.z + 2); run(.3); for (const k of G.kids) k.a.root.visible = false;
    const d = (window.d = new DogBody(['ichi', 'luna'][${process.env.DOG ?? 1}])); G.R.scene.add(d.root); d.floor = (a, b, c) => G.phys.ground(a, b + .5, c, G.phys.now, 'crew');
    const f = G.R.cam, L = (await import('/js/render.js')).G.sun.value, sun = Math.atan2(L.x, L.z), draw = G.R.render; G.frame = () => {}; G.R.render = () => {};
    window.put = (turn, pose = 'stand', x = {}) => { d.pose = pose; d.extra = x; d.v = 0; d.place(26, p.y, 8.7, sun + turn); d.pos.y = d.floor(26, p.y, 8.7); for (let t = 0; t < 150; t++) { d.blink = 1; d.update(1 / 60); } };
    window.snap = (a, D, y, up, fov, side = 0) => { const w = d.yaw + a; f.position.set(d.pos.x + Math.sin(w) * D, d.pos.y + y + up, d.pos.z + Math.cos(w) * D); f.lookAt(d.pos.x + Math.sin(d.yaw + side) * (side ? .3 : .12), d.pos.y + y, d.pos.z + Math.cos(d.yaw + side) * (side ? .3 : .12)); G.R.lens.fov = fov; G.R.lens.fish = 0; f.updateMatrixWorld(true); draw.call(G.R, 0, { position: d.pos }); }; })()`);
  const y = +(process.env.Y || 0.38);
  for (const [n, turn, a, D, h, up, fov, x] of [
    ['threeq', -0.6, 0.65, 1.5, y, 0.12, 19],
    ['front', -0.25, 0, 1.5, y, 0.08, 19],
    ['side', -0.95, 1.57, 1.5, y, 0.06, 19],
    ['shade', 2.6, 0.5, 1.5, y, 0.12, 19],
    ['whole', -0.6, 0.75, 2.4, 0.25, 0.15, 18],
    ['far', -0.6, 0.65, 5, 0.3, 1.2, 38],
  ].filter((q) => !only || only.includes(q[0]))) {
    await page.eval(`put(${turn}); snap(${a}, ${D}, ${h}, ${up}, ${fov})`);
    await shot('h-' + n);
  }
};
