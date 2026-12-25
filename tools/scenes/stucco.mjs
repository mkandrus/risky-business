// The plaster of the snow house, from the drive and from close by. ONLY=sign,close: just these.   node tools/look.mjs tools/scenes/stucco.mjs [--out dir]
const K = 1.35, // metres of the plan to metres of the game
  VIEWS = {
    drive: [-10.5, 1.7, -15.5, -6.5, 2.6, -5],
    garage: [-10, 1.6, -9.5, -8.2, 3.1, -5],
    sign: [-13.6, 1.7, -6.8, -11.9, 2.3, 0],
    close: [-13.7, 1.7, -2.6, -11.7, 1.7, -0.6],
    gable: [-1.5, 3, -14, -1, 5.6, -5],
    porch: [0.9, 2.2, -6.9, -1.2, 2.2, -5],
    east: [15.5, 1.8, -2, 7, 2.8, 0.5],
  };
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(`game.travel('snowhouse')`);
  await page.until(`game.place.name === 'snowhouse' && game.mode === 'play'`, 90000);
  await page.eval(
    `(async () => { for (let i = 0; i < 20; i++) game.frame(1 / 60); await new Promise((r) => setTimeout(r, 1500)); })()`,
  );
  await page.eval(
    `game.frame = () => {}; document.head.append(Object.assign(document.createElement('style'), { textContent: '#ui,#say,#hint,#task,#ball,#hud{display:none!important}' })); for (const k of game.kids) (k.a.root.visible = false), (k.ball.visible = false); 0`,
  );
  for (const [name, v] of Object.entries(VIEWS).filter(([k]) => !process.env.ONLY || process.env.ONLY.includes(k))) {
    const [a, b] = [v.slice(0, 3), v.slice(3)].map((p) => p.map((n) => n * K));
    const draws = await page.eval(
      `(async () => { const R = game.R; R.cam.position.set(${a}); R.cam.up.set(0, 1, 0); R.cam.lookAt(${b}); R.setLens?.(55, 0); await new Promise((r) => setTimeout(r, 500)); R.render(0.0001, null); return R.r.info.render.calls })()`,
    );
    log(name, draws, 'draws');
    await shot('stucco-' + name);
    // TIME=1: what a picture costs, waiting for the card each time
    if (process.env.TIME)
      log(
        name,
        'ms',
        await page.eval(
          `(() => { const R = game.R, gl = R.r.getContext(), px = new Uint8Array(4), t = []; for (let i = 0; i < 60; i++) { const a = performance.now(); R.render(0.0001, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a) } return t.sort((a, b) => a - b)[30].toFixed(2) })()`,
        ),
      );
  }
};
