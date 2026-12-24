// The paint on the real places. PLACES=valparaiso,bangkok,perugia,chapel   node tools/look.mjs tools/scenes/light-map.mjs --out previews/light
const CAMS = {
  valparaiso: [['square', [0, 1.5, 6], [-1, 1.8, -8]], ['up', [6, 1.6, 2], [-8, 3, 6]], ['wide', [9, 5, 10], [-4, 2, -8]]], // prettier-ignore
};
export default async ({ page, shot, log, wait }) => {
  await page.play();
  const cost = `(async () => { const R = game.R, gl = R.r.getContext(), X = gl.getExtension('EXT_disjoint_timer_query_webgl2'), f = (R.real ||= R.render.bind(R)), px = new Uint8Array(4), cpu = [], gpu = []; R.render = () => {};
    for (let i = 0; i < 24; i++) { const q = X && gl.createQuery(); if (X) gl.beginQuery(X.TIME_ELAPSED_EXT, q); const a = performance.now(); f(0.016, game.focusBall); cpu.push(performance.now() - a); if (X) gl.endQuery(X.TIME_ELAPSED_EXT); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (X) { for (let k = 0; k < 50 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); k++) await new Promise((r) => setTimeout(r, 4)); gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); } }
    R.render = f; const m = (t) => t.length ? t.sort((a, b) => a - b)[t.length >> 1].toFixed(2) : '?'; return 'gpu ' + m(gpu) + ' ms, cpu ' + m(cpu) + ' ms, draws ' + R.r.info.render.calls + ', triangles ' + R.r.info.render.triangles + ', textures ' + R.r.info.memory.textures; })()`;
  for (const p of (process.env.PLACES || 'valparaiso').split(',')) {
    if (p !== 'valparaiso')
      await page.eval(`(async()=>{ await game.travel('${p}'); await loaded(60000); game.persist=()=>{}; run(.5) })()`),
        await wait(1800);
    await shot(p + '-play');
    await page.eval(`game.yaw += 1.9; run(.6)`);
    await shot(p + '-turn');
    log(p + ': ' + (await page.eval(cost)));
    for (const [n, a, b] of CAMS[p] || []) {
      await page.eval(
        `(() => { const R = game.R; R.cam.position.set(${a}); R.cam.lookAt(${b}); R.setLens(62, .2); R.shadows.fresh = 3; const f = (R.real ||= R.render.bind(R)); for (let i = 0; i < 3; i++) f(0.016, null); R.render = () => {}; document.querySelector('#ui').style.display = 'none'; })()`,
      );
      await shot(p + '-' + n);
      await page.eval(`game.R.render = game.R.real; document.querySelector('#ui').style.display = ''`);
    }
  }
};
