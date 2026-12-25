// The paint, on a still life: three distances, three suns, next to nothing else. Also measures shimmer and cost.
//   node tools/look.mjs tools/scenes/light.mjs --out previews/light --url none        [ONLY=near,mid,...]
const HTML = `<!DOCTYPE html><html><head><style>body{margin:0;overflow:hidden}canvas{width:100vw;height:100vh;display:block}</style>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js"}}</script></head>
<body><canvas id="c"></canvas></body></html>`;
const VIEWS = {
  near: [[0.6, 1.5, 4.3], [1.9, 1.1, 0], 46],
  mid: [[-4.2, 1.7, 7.6], [0.4, 1.35, -1.6], 50],
  far: [[-10, 5, 17], [1, 2, -5], 52],
  face: [[2.35, 1.72, 2.2], [1.72, 1.45, 0.9], 40],
  car: [[-5.6, 1.3, 2.9], [-1.6, 0.75, -0.6], 46],
};
const SUNS = { side: [-52, 34], front: [-20, 48], back: [112, 26] };
export default async ({ page, shot, log }) => {
  await page.goto('/css/style.css');
  const { frameTree } = await page.send('Page.getFrameTree');
  await page.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: HTML });
  await page.eval(`(async()=>{ const r = await import('/js/render.js'), s = await import('/js/paint/stage.js'), k = await import('/js/paint/sky.js');
    const R = window.R = new r.Renderer(document.getElementById('c')); window.THREE = r.THREE; window.SKIES = k.SKIES; R.setLens(50, 0); R.u.uExpo.value = 1.75;
    const t0 = performance.now(); R.setSky('gold'); window.skyMs = performance.now() - t0; window.set = s.stage(R);
    window.look = (p, q, f) => { R.cam.position.set(...p); R.cam.lookAt(...q); R.setLens(f, 0); R.shadows.fresh = 2; for (let i = 0; i < 4; i++) R.render(0.016, null); }; })()`);
  log('sky painted in ' + (await page.eval('Math.round(skyMs)')) + ' ms');
  const only = process.env.ONLY?.split(','),
    want = (n) => !only || only.includes(n);
  for (const [n, sun] of Object.entries(SUNS)) {
    if (!Object.keys(VIEWS).some((v) => want(v + '-' + n) || want(v) || want(n))) continue;
    await page.eval(`R.setSky({ ...SKIES.gold, sun: ${JSON.stringify(sun)} })`);
    for (const [v, a] of Object.entries(VIEWS)) {
      if (!(want(v + '-' + n) || (only?.includes(v) && n === 'side') || only?.includes(n) || !only)) continue;
      if (!only && n !== 'side' && (v === 'car' || v === 'far')) continue;
      await page.eval(`look(...${JSON.stringify(a)})`);
      await shot(v + '-' + n);
    }
  }
  if (want('hooks')) {
    await page.eval(
      `R.setSky('gold'); look(...${JSON.stringify(VIEWS.near)}); g1 = R.setGrade({ streaks: 1, in: 0, hold: 9 }); R.render(0.016, null)`,
    );
    await shot('hook-streaks');
    await page.eval(
      `g1.stop(); R.render(1, null); R.render(1, null); g2 = R.setGrade({ impact: 1, in: 0, hold: 9 }); R.render(0.016, null)`,
    );
    await shot('hook-impact');
    await page.eval(
      `g2.stop(); R.render(1, null); R.render(1, null); R.setGrade({ vignette: 1, sat: 0.5, exposure: 0.8, in: 0, hold: 9 }); R.render(0.016, null)`,
    );
    await shot('hook-vignette');
  }
  if (want('cost')) {
    await page.eval(`R.setSky('gold')`);
    log(
      await page.eval(`(() => { look(...${JSON.stringify(VIEWS.mid)}); const gl = R.r.getContext(), px = new Uint8Array(4), t = [];
      for (let i = 0; i < 60; i++) { const a = performance.now(); R.render(0.016, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); }
      t.sort((a, b) => a - b); return 'frame ' + t[30].toFixed(2) + ' ms (p90 ' + t[54].toFixed(2) + '), draws ' + R.r.info.render.calls + ', triangles ' + R.r.info.render.triangles; })()`),
    );
  }
};
