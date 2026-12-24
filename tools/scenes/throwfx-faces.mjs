// Everybody's face in the cut-in, looking right, left, eyes shut and snapped open:
//   node tools/look.mjs tools/scenes/throwfx-faces.mjs --size 1600x860 --out previews/throwfx
export default async ({ page, shot, log, wait }) => {
  await page.play();
  const r =
    await page.eval(`(async()=>{ const T = await import('three'), { CutIn } = await import('/js/throwfx/cutin.js'), { bodyReady } = await import('/js/body/body.js'); await bodyReady;
    const R = game.R; R.real ||= R.render.bind(R); R.render = () => {}; R.scale = 1; R.size(); document.querySelector('#ui').style.display = 'none';
    window.looks = {}; for (let i = 1; i <= 14; i++) { const id = 'p' + String(i).padStart(2, '0'); looks[id] = (await import('/js/cast/' + id + '.js')).default.look; }
    const { Portrait } = await import('/js/throwfx/portrait.js'); window.P = new Portrait(R); const t0 = performance.now(); while (!P.open) await new Promise((r) => setTimeout(r, 20)); const open = Math.round(performance.now() - t0);
    const ms = []; for (const id in looks) for (const f of [1, -1]) { const a = performance.now(); P.ready(looks[id], f); R.r.getContext().finish(); ms.push(Math.round(performance.now() - a)); } 
    // each strip read back, through the same film curve the picture gets
    window.sheet = (row, flip) => { const W = 800, H = 224, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 3 * 640; c.height = 5 * 200; x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height);
      Object.keys(looks).forEach((id, i) => { const s = P.ready(looks[id], flip), px = new Uint8Array(W * H * 4); R.r.readRenderTargetPixels(s, 0, row * H, W, H, px);
        const k = document.createElement('canvas'), y = k.getContext('2d'), im = y.createImageData(W, H), bg = [[232,68,122],[63,75,209],[242,85,44]][i % 3]; k.width = W; k.height = H;
        for (let j = 0; j < H; j++) for (let q = 0; q < W; q++) { const a = ((H - 1 - j) * W + q) * 4, b = (j * W + q) * 4, w = px[a + 3] / 255; for (let n = 0; n < 3; n++) { const v = (px[a + n] / 255) ** 2 * 2, g = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - .055); im.data[b + n] = g * w + bg[n] * (1 - w); } im.data[b + 3] = 255; }
        y.putImageData(im, 0, 0); x.drawImage(k, (i % 3) * 640 + 4, ((i / 3) | 0) * 200 + 20, 632, 632 * H / W); x.fillStyle = '#fff'; x.font = '700 16px sans-serif'; x.fillText(id, (i % 3) * 640 + 6, ((i / 3) | 0) * 200 + 16); });
      document.querySelector('#sheet')?.remove(); c.id = 'sheet'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100vw;height:100vh;margin:0;transform:none'; document.body.append(c); };
    return 'open after ' + open + ', then ' + ms.join(' '); })()`);
  log('ms per strip', r);
  for (const [n, row, flip] of [
    ['cutins', 2, 1],
    ['cutins-left', 2, -1],
    ['cutins-shut', 0, 1],
    ['cutins-wide', 1, 1],
  ]) {
    await page.eval(`sheet(${row}, ${flip})`);
    await shot(n);
  }
  log(JSON.stringify(page.errors));
};
