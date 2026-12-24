// Has everything a ball can touch got a name, a material and a yes or no to calling it? With what moves, in all four towns, as the game has it.
//   node tools/look.mjs tools/scenes/surfaces.mjs
export default async ({ page, log }) => {
  await page.play();
  for (const t of ['valparaiso', 'bangkok', 'perugia', 'chapel']) {
    if (t !== 'valparaiso') await page.eval(`(async()=>{ await game.travel('${t}'); await loaded(40000); game.persist=()=>{}; run(.5) })()`);
    const r = await page.eval(`(async()=>{ const { nameless } = await import('/js/map/names.js'); const p = game.phys;
      return { at: game.save.at || '${t}', movers: p.movers.length, no: nameless(game.place, p) } })()`);
    log(`${t}: ${r.movers} moving things. ${r.no.length ? 'WITHOUT A NAME: ' + r.no.join(' | ') : 'all have a name'}`);
  }
  log('page errors: ' + (page.errors.length ? page.errors.join(' | ') : 'none'));
};
