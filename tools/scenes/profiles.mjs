// Every face from the side, from the front and in between: the fourteen and the nine, big enough to see a wrong mark.
//   node tools/look.mjs tools/scenes/profiles.mjs --size 400x440 --out previews/wear/side        'low' is close and from below, where the last pass draws its line under chins. WHO=p07,rosa: only these. SHADE=1: seen from the shady side. OFF=1: without that line
const ids = Array.from({ length: 14 }, (_, i) => 'p' + String(i + 1).padStart(2, '0')),
  town = ['rosa', 'ines', 'nico', 'marta', 'lucho', 'tito', 'carmen', 'raul', 'pilar'],
  all = [...ids, ...town];
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(`(async () => {
    const B = await import('/js/body/body.js'), { L } = await import('/js/paint/light.js'), { LOCALS: LOOKS } = await import('/js/cast/locals.js'), R = game.R;
    await B.bodyReady;
    R.real ||= R.render.bind(R); R.render = () => {}; R.scale = 1; R.size(); document.querySelector('#ui').style.display = 'none';
    R.r.setClearColor('#b6bac2', 1); window.H23 = {};
    for (const o of R.scene.children) { let lit = 0; o.traverse((c) => { if (c.isLight) lit = 1; }); if (!lit) o.visible = false; }
    for (const id of ${JSON.stringify(all)}) H23[id] = B.makeBody(LOOKS[id] || (await import('/js/cast/' + id + '.js')).default.look);
    const s = L.uSunDir.value, sun = Math.atan2(s.x, s.z), P = H23.p01.root.position.clone();
    window.line = (names, yaw, D, y) => {
      for (const id in H23) R.scene.remove(H23[id].root);
      const a = sun - 0.5 + (window.shade ? Math.PI : 0), n = names.length;
      names.forEach((id, i) => { const b = H23[id], r = b.root, x = (i - (n - 1) / 2) * 0.4; R.scene.add(r); r.position.set(0, 0, 0); r.rotation.y = a + yaw; r.updateWorldMatrix(true, true);
        const h = b.bones.by.head.getWorldPosition(P.clone()); r.position.set(Math.cos(a) * x - h.x, 1.6 - h.y, -Math.sin(a) * x - h.z); r.visible = true; });
      R.setLens(D > 1.5 ? 17 : 27, 0); R.cam.position.set(Math.sin(a) * D, y, Math.cos(a) * D); R.cam.lookAt(0, 1.67, 0); R.cam.updateMatrixWorld();
      for (let i = 0; i < 4; i++) R.real(0.016, null);
    };
  })()`);
  if (process.env.OFF)
    await page.eval(
      `(() => { const u = game.R.fin.material?.uniforms || game.R.fin.uniforms; Object.defineProperty(u.uCam.value, 'w', { get: () => 0, set() {} }); })()`,
    );
  await page.eval(`(() => { window.shade = ${process.env.SHADE ? 1 : 0}; })()`);
  for (const [k, yaw, D, y] of [
    ['side', 1.2, 1.2, 1.62],
    ['low', 0.95, 0.9, 1.45],
    ['front', 0, 1.7, 1.7],
  ])
    if (!process.env.KIND || process.env.KIND.includes(k))
      for (const id of all.filter((n) => !process.env.WHO || process.env.WHO.split(',').includes(n))) {
        await page.eval(`line(['${id}'], ${yaw}, ${D}, ${y})`);
        await shot(k + '-' + id + (process.env.TAG || ''));
      }
  log(JSON.stringify(page.errors));
};
