// Everybody in other places on the new bodies: a match with Juno, a replay, the chapel with its guards, Bangkok.
const near = (expr, d = 2.6) =>
  `(() => { game.camera = () => {}; game.frame = () => {}; const a = ${expr}, c = game.R.cam, s = a.face + 0.5; c.position.set(a.pos.x + Math.sin(s) * ${d}, a.pos.y + 1.4, a.pos.z + Math.cos(s) * ${d}); c.lookAt(a.pos.x, a.pos.y + 1, a.pos.z); c.updateMatrixWorld(); game.R.render(0, game.focusBall) })()`;
export default async ({ page, shot, log }) => {
  await page.play();
  const back = () => page.eval(`delete game.camera; delete game.frame`);
  const j = async (n, c) => log(n + ': ' + JSON.stringify(await page.eval(c)).slice(0, 700));
  await j(
    'match',
    `(() => { game.you.a.pos.set(0,0,1); game.startMatch([game.juno]); run(3); return playMatch(2, []) })()`,
  );
  await page.eval(near('game.juno.a'));
  await shot('match');
  await back();
  await j(
    'replay',
    `(() => { game.match = null; game.you.a.pos.set(0,0,1); run(.5); toss1({ hits: ['mural'] }); fly(6); run(1); game.press({ code: 'KeyT' }); const m = game.mode; run(1); return [m, game.mode, game.rec.length] })()`,
  );
  await shot('replay');
  await page.eval(`run(3.2)`);
  await shot('replay2');
  for (const p of ['chapel', 'bangkok']) {
    await page.eval(
      `(async () => { if (game.mode === 'replay') game.endReplay(); await game.travel('${p}'); await new Promise((r) => setTimeout(r, 300)); await loaded(40000); for (let i = 0; i < 80 && +getComputedStyle(document.querySelector('#load')).opacity > 0.01; i++) await new Promise((r) => setTimeout(r, 100)); game.persist = () => {}; run(2.5) })()`,
    );
    await j(
      p,
      `[game.place.name, game.mode, (game.sneak?.guards || []).map((G) => [G.id, +G.a.pos.x.toFixed(1), +G.a.pos.z.toFixed(1), +G.a.speed.toFixed(2), +G.a.sad.toFixed(1)])]`,
    );
    await shot(p);
    if (p === 'chapel')
      for (const i of [0, 3]) {
        await page.eval(near(`(game.sneak.guards[${i}] || game.sneak.guards.at(-1)).a`));
        await shot('guard' + i);
        await back();
        await page.eval(`run(0.4)`);
      }
    else {
      await page.eval(near('game.teo.a'));
      await shot('bangkok-teo');
    }
  }
  log('errors: ' + JSON.stringify(page.errors));
};
