// The older Valparaíso, the look called "First version", still opens and plays.
export default async ({ page, shot, log }) => {
  await page.play();
  log('painted: ' + (await page.eval(`(game.place.doc || game.world.place.doc) ? 'has its document' : 'keys ' + Object.keys(game.place).join()`)));
  log(await page.eval(`(async () => { const { loadPlace } = await import('/js/render.js'); const p = await loadPlace(game.R, 'valparaiso', ''); return 'first: ' + p.col.length + ' colliders, light map ' + !!p.lm; })()`));
  // a coin on the mural roof: stand there, it goes, the purse grows by one
  log(await page.eval(`(() => { const c = game.place.doc.coins[1], was = game.save.coins, p = game.me.p; p.x = c[0]; p.y = c[1]; p.z = c[2]; p.vx = p.vy = p.vz = 0; run(.3); return 'coins ' + was + ' -> ' + game.save.coins + ', found ' + JSON.stringify(game.save.found) + ', at height ' + game.me.p.y.toFixed(2); })()`));
  await shot('roof');
};
