// Play a moment in every place and travel on from there: through all of them and back. Fails if one trip gets stuck or anything goes wrong.
export default async ({ page, shot, log }) => {
  await page.play();
  for (const to of ['snowhouse', 'bangkok', 'perugia', 'chapel', 'valparaiso', 'snowhouse', 'valparaiso']) {
    await page.eval(`(async () => {
      game.persist = () => {};
      if (!game.you.data) game.you.equip(game.save.balls[0]);
      game.yaw = 2.6;
      run(0.6, () => { game.keys = { KeyW: 1 } });
      game.keys = {};
      game.press({ code: 'Act' }); run(0.4); game.unpress({ code: 'Act' }); run(1);
    })()`);
    const was = page.errors.length,
      r = await page.eval(`(async () => {
        const t = performance.now();
        try { await game.travel('${to}'); await loaded(60000); } catch (e) { return 'STUCK ' + (e.stack || e); }
        run(0.5);
        const m = game.R.r.info.memory;
        return Math.round(performance.now() - t) + ' ms, textures ' + m.textures + ', shapes ' + m.geometries + ', programs ' + game.R.r.info.programs.length;
      })()`);
    log(to + ': ' + r);
    for (const e of page.errors.slice(was)) log('  ERROR ' + String(e).slice(0, 900));
    await shot('travel-' + to);
    if (String(r).startsWith('STUCK') || page.errors.length > was) process.exitCode = 1;
  }
};
